import { dots, part, shade, stroke } from './helpers'
import type { Fin, FishArt, Layer } from './types'

const C = {
  back: '#8A6A24',
  saddle: '#6A4F1B',
  flank: '#F0CB58',
  belly: '#FFFDF6',
  under: '#E2EAEB',
  prickle: '#B4C1C4',
  jewel: '#6FD0C6',
  spot: '#33230F',
  fin: '#F3DC9B',
  band: '#7E5A26',
  finRay: '#BF9A4C',
  mouth: '#5B2320',
  beak: '#FFFFFF',
  gold: '#F7B51E',
  line: '#22180B',
}

type P = readonly [number, number]
const r1 = (v: number) => Math.round(v * 10) / 10
const at = (p: P) => `${r1(p[0])} ${r1(p[1])}`
const mix = (a: P, b: P, t: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))
const rad = (d: number) => (d * Math.PI) / 180

/** The profile from the nose to the tail stalk, ten stations: the same skin, slim and full. The head is the same in both. */
const TOP: Record<'calm' | 'full', readonly P[]> = {
  calm: [[149.4, 37.6], [143.6, 32], [138, 25.6], [130.4, 21.6], [120, 22.6], [105, 24], [88, 26.4], [70, 30.6], [52, 35.6], [37, 39.6]],
  full: [[149.4, 37.6], [144, 31.4], [138.4, 24.4], [130.4, 18.8], [119.4, 15.4], [103.6, 13], [86.6, 14.8], [69.6, 21.6], [53, 31], [37, 38.4]],
}
const LOW: Record<'calm' | 'full', readonly P[]> = {
  calm: [[151, 50.6], [145, 54], [137, 56.8], [127, 58.8], [115, 60.6], [101, 61.2], [86, 60], [70, 56.6], [53, 51.6], [37, 48.6]],
  full: [[151, 50.6], [150, 59.6], [144.2, 71.4], [133.6, 82.6], [118.6, 90], [101, 92.2], [82.6, 88.8], [67, 78], [57.8, 59.6], [37, 48.8]],
}

/** Edges between tones, by station: how high on the flank (0 belly line, 1 back line) slim and full. */
type Edge = readonly (readonly [number, number, number])[]
const WHITE: Edge = [[-0.3, 0.12, 0.2], [0.6, 0.2, 0.3], [1.3, 0.34, 0.46], [2.2, 0.28, 0.5], [3.2, 0.3, 0.57], [4.2, 0.34, 0.6], [5.2, 0.33, 0.61], [6.2, 0.33, 0.57], [7.1, 0.3, 0.47], [7.9, 0.26, 0.3], [9.4, 0.24, 0.24]]
const OLIVE: Edge = [[-0.3, 0.3, 0.3], [0.7, 0.44, 0.52], [1.6, 0.42, 0.6], [2.5, 0.5, 0.7], [3.3, 0.46, 0.74], [4.2, 0.6, 0.82], [5, 0.54, 0.8], [5.9, 0.62, 0.8], [6.7, 0.55, 0.72], [7.6, 0.6, 0.66], [8.4, 0.52, 0.54], [9.4, 0.56, 0.56]]
const SHADE: Edge = [[-0.3, -0.02, -0.02], [0.6, 0.08, 0.1], [1.6, 0.14, 0.17], [2.8, 0.15, 0.18], [4, 0.15, 0.19], [5.2, 0.15, 0.19], [6.4, 0.14, 0.18], [7.4, 0.11, 0.14], [8.4, -0.02, -0.02]]
/** The row of dark ovals that rides on the white: station, height slim and full, size. */
const ROW: readonly (readonly [number, number, number, number])[] = [
  [1.15, 0.3, 0.44, 0.62], [1.95, 0.27, 0.49, 0.8], [2.8, 0.28, 0.54, 0.95], [3.65, 0.31, 0.58, 1.05], [4.5, 0.34, 0.61, 1.1], [5.35, 0.34, 0.615, 1.05], [6.2, 0.33, 0.58, 0.98], [7, 0.31, 0.49, 0.88], [7.65, 0.29, 0.4, 0.76], [8.35, 0.32, 0.34, 0.6],
]

/** Darker saddles over the back, tone on tone: outlines in station and height. */
const SADDLES: readonly (readonly P[])[] = [
  [[3.3, 1.2], [3.42, 0.95], [3.62, 0.88], [3.86, 0.91], [4.06, 0.86], [4.3, 0.92], [4.46, 1.2]],
  [[5.35, 1.2], [5.42, 0.95], [5.7, 0.85], [5.98, 0.87], [6.2, 0.79], [6.52, 0.81], [6.68, 0.9], [6.9, 0.94], [7, 1.2]],
  [[7.75, 1.3], [7.8, 0.92], [8.02, 0.76], [8.26, 0.8], [8.46, 0.7], [8.7, 0.82], [8.78, 1.3]],
]
/** Where the olive breaks up into the yellow: station, height slim and full, size. */
const CRUMBS: readonly (readonly [number, number, number, number])[] = [
  [5.05, 0.47, 0.745, 1.2], [5.5, 0.5, 0.735, 1.6], [5.85, 0.47, 0.68, 0.8], [6.25, 0.52, 0.7, 1.7], [6.6, 0.45, 0.63, 0.9], [6.95, 0.49, 0.63, 1.5], [7.35, 0.44, 0.55, 1], [7.7, 0.5, 0.56, 1.3], [8.15, 0.46, 0.48, 0.9],
]
/** The sprinkle of turquoise the living fish wears on cheek and back. */
const JEWELS: readonly (readonly [number, number, number])[] = [
  [0.75, 0.74, 0.6], [1.15, 0.86, 0.7], [1.5, 0.72, 0.6], [2, 0.62, 0.7], [2.7, 0.62, 0.6], [3.5, 0.72, 0.7], [3.85, 0.86, 0.6], [5.75, 0.86, 0.7], [6.05, 0.78, 0.6], [5.9, 0.95, 0.55], [7.75, 0.8, 0.6], [7.9, 0.93, 0.55],
]

/** Catmull-Rom through the points, as cubics. */
function smooth(pts: readonly P[], closed = false): string {
  const n = pts.length
  const g = (i: number): P => (closed ? pts[(i + n) % n]! : pts[clamp(i, 0, n - 1)]!)
  let d = ''
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [a, b, c, e] = [g(i - 1), g(i), g(i + 1), g(i + 2)]
    d += `C${at([b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6])} ${at([c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6])} ${at(c)}`
  }
  return d
}
const run = (pts: readonly P[]) => `M${at(pts[0]!)}${smooth(pts)}`

/** The snout from forehead to chin: a blunt little muzzle that never swells. */
const SNOUT = 'C151.4 39 153.6 39.4 155 40.6 C156.6 42.2 156.9 44.6 156.2 46.6 C155.4 48.8 153.2 50 151 50.6'

/**
 * Baiacu-pintado (Sphoeroides spengleri, the bandtail puffer of Brazilian reefs and seagrass) at any moment of his swelling: 0 slim,
 * 1 full. Traced from a side photo of a full one: only the white belly fills, a balloon hanging under a slim spotted fish. His marks:
 * the row of dark ovals that rides the edge of the white, the two bands on the tail, the turquoise specks, the yellow eye.
 * Head and mouth never move, and every state has the same layers with the same path commands, so any two can be blended.
 */
export function puff(t: number): FishArt {
  const top = TOP.calm.map((p, i) => mix(p, TOP.full[i]!, t))
  const low = LOW.calm.map((p, i) => mix(p, LOW.full[i]!, t))
  const along = (pts: readonly P[], a: number): P => {
    const s = clamp(a, 0, 8.9999)
    const i = Math.floor(s)
    const f = s - i
    const [p, q, r, u] = [pts[Math.max(0, i - 1)]!, pts[i]!, pts[i + 1]!, pts[Math.min(9, i + 2)]!]
    const k = (j: 0 | 1) =>
      q[j] + 0.5 * ((r[j] - p[j]) * f + (2 * p[j] - 5 * q[j] + 4 * r[j] - u[j]) * f * f + (3 * q[j] - p[j] - 3 * r[j] + u[j]) * f ** 3)
    return [k(0) + (a - s) * -12, k(1)]
  }
  /** A point of the skin: station and height on the flank. */
  const skin = (a: number, h: number): P => mix(along(low, a), along(top, a), h)
  const edge = (e: Edge): P[] => e.map(([a, calm, full]) => skin(a, lerp(calm, full, t)))
  const above = (e: Edge): string => {
    const q = edge(e)
    return `M164 -6L164 ${r1(q[0]![1])}L${at(q[0]!)}${smooth(q)}L-8 ${r1(q[q.length - 1]![1])}L-8 -6Z`
  }
  const oval = (p: P, rx: number, ry: number, lean = 0): string => {
    const c = Math.cos(rad(lean))
    const s = Math.sin(rad(lean))
    const o = (x: number, y: number): P => [p[0] + x * c - y * s, p[1] + x * s + y * c]
    return `M${at(o(-rx, 0))}${smooth([o(-rx, 0), o(-rx * 0.7, -ry * 0.74), o(0, -ry), o(rx * 0.72, -ry * 0.7), o(rx, 0), o(rx * 0.68, ry * 0.74), o(0, ry), o(-rx * 0.72, ry * 0.7)], true)}Z`
  }

  const stalk: P = [37, lerp(44.1, 43.6, t)]
  const over = run([...top].reverse())
  const under = smooth(low)
  const body = `${over}${SNOUT}${under}Q${at([stalk[0] - 3.4, stalk[1]])} ${at(top[9]!)}Z`

  /** Short stiff prickles: only the white skin has them, and only when it is tight do they stand. */
  const thorns: string[] = []
  for (let a = 0.9; a < 7.9; a += 0.46) {
    const [p, q] = [along(low, a - 0.05), along(low, a + 0.05)]
    const m = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1
    const [ux, uy] = [(q[0] - p[0]) / m, (q[1] - p[1]) / m]
    const b = along(low, a)
    const o = (k: number, h: number): P => [b[0] + ux * k - uy * -h, b[1] + uy * k + ux * -h]
    const len = 0.5 + 3.3 * t
    thorns.push(`M${at(o(-1.5, -0.4))}L${at(o(0.5 + 0.6 * (1 - t), len))}L${at(o(1.5, -0.4))}Z`)
  }
  const stubble: string[] = []
  for (const [j, h] of [0.08, 0.2, 0.33, 0.46].entries()) {
    for (let a = 1.5 + j * 0.25 + (j % 2) * 0.3; a < 7.2 - j * 0.35; a += 0.62) {
      const p = skin(a, h * lerp(0.6, 1, t))
      const [dx, dy] = [(p[0] - 104) / 46, (p[1] - 58) / 34]
      const k = 0.5 + 1.5 * Math.min(1, dx * dx + dy * dy)
      const m = Math.hypot(dx, dy) || 1
      stubble.push(`M${at(p)}L${at([p[0] + lerp(-1, (dx / m) * k, t), p[1] + lerp(0, (dy / m) * k, t)])}`)
    }
  }

  /** A soft fan: `bands` are stretches of it, from the root (0) to the edge (1), painted darker. */
  const fan = (p: P, base: number, from: number, to: number, reach: readonly number[], bands: readonly P[] = []): Layer[] => {
    const n = reach.length - 1
    const m = rad((from + to) / 2)
    const foot = (i: number): P => [p[0] - Math.sin(m) * (i / n - 0.5) * 2 * base, p[1] + Math.cos(m) * (i / n - 0.5) * 2 * base]
    const tip = (i: number, k = 1): P => {
      const g = rad(from + ((to - from) * i) / n)
      const b = foot(i)
      return [b[0] + Math.cos(g) * reach[i]! * k, b[1] + Math.sin(g) * reach[i]! * k]
    }
    const row = (k: number) => reach.map((_, i) => tip(i, k))
    const rim = smooth([foot(0), tip(0, 0.5), ...row(1), tip(n, 0.5), foot(n)])
    const ray = reach.slice(1, -1).map((_, i) => `M${at(tip(i + 1, 0.15))}L${at(tip(i + 1, 0.92))}`)
    return [
      part(`M${at(foot(0))}${rim}Z`, C.fin),
      ...bands.map(([k0, k1]) => {
        const [a, b] = [row(k0), row(k1).reverse()]
        return part(`${run(a)}L${at(b[0]!)}${smooth(b)}Z`, C.band)
      }),
      stroke(ray.join(''), C.finRay, 0.75),
      stroke(`M${at(foot(0))}${rim}`, C.line, 1.5),
    ]
  }

  const dorsal = skin(7.5, 0.96)
  const anal = skin(8.2, 0.06)
  const pec = skin(lerp(4.6, 4.9, t), lerp(0.52, 0.72, t))
  const fins: Fin[] = [
    { name: 'dorsal', pivot: dorsal, under: true, layers: fan(dorsal, 2.8, 226, 280, [9, 12.4, 14, 14, 12.4, 9]) },
    { name: 'anal', pivot: anal, under: true, layers: fan(anal, 2.4, 96, 146, [8.4, 11.4, 12.8, 12.8, 11.2, 8.4]) },
    {
      name: 'pectoral',
      pivot: pec,
      layers: [
        ...fan(pec, 4.2, 122, 212, [9.4, 12.6, 14.4, 15, 14.6, 13, 10]),
        { d: oval(pec, 3.6, 6, -13), fill: C.flank },
        stroke(`M${at([pec[0] - 1.6, pec[1] - 5.6])}C${at([pec[0] - 5, pec[1] - 3])} ${at([pec[0] - 3.6, pec[1] + 4.2])} ${at([pec[0] + 1, pec[1] + 5.8])}`, C.finRay, 0.9),
      ],
    },
    {
      name: 'jaw',
      pivot: [146.6, 46],
      layers: [
        { d: 'M149.4 47.6 C150.6 45.8 152.6 45.2 156.5 45.5 C156.6 47.6 155.2 49.6 151 50.6 C149.4 50.4 148.8 48.8 149.4 47.6 Z', fill: C.belly },
        stroke('M149.4 47.6 C150.6 45.8 152.6 45.2 156.4 45.5 C156.3 47.8 155 49.6 151 50.6', C.line, 1.1),
      ],
    },
  ]

  return {
    body,
    headEnd: 112,
    tailPivot: stalk,
    tail: fan([stalk[0] + 3, stalk[1]], 4.6, 154, 206, [26, 31, 33.4, 34.4, 34.4, 33.4, 31, 26], [[0, 0.42], [0.64, 0.9]]),
    fins,
    layers: [
      part(thorns.join(''), C.belly, C.line, 0.9),
      { d: body, fill: C.belly },
      shade(`${run(edge(SHADE))}L20 110L164 110Z`, C.under),
      shade(above(WHITE), C.flank),
      shade(above(OLIVE), C.back),
      shade(CRUMBS.map(([a, calm, full, k]) => oval(skin(a, lerp(calm, full, t)), k * 1.3, k * lerp(0.7, 0.95, t), 12 * t - 8)).join(''), C.back),
      ...SADDLES.map((q) => shade(`${run(q.map(([a, h]) => skin(a, h)))}Z`, C.saddle)),
      stroke(stubble.join(''), C.prickle, 0.9),
      shade(ROW.map(([a, calm, full, k]) => oval(skin(a, lerp(calm, full, t)), k * lerp(2.3, 2.9, t), k * lerp(2.1, 4.2, t))).join(''), C.spot),
      stroke(`${over}${SNOUT}${under}`, C.line, 1.7),
      part('M149.4 47.6 C150.6 45 152.8 44.1 156.6 44.1 L156.4 47 C154 48.4 151 48.8 149.4 47.6 Z', C.mouth, C.line, 1.1),
      part('M153 45.2 C154 44.6 155.4 44.4 156.5 44.4 L156.4 45.7 C155.2 46.1 154 46 153 45.2 Z', C.beak, C.line, 0.4),
      dots([[149, 40.6, 0.7]], C.line),
      stroke(`M${at([pec[0] + 4.6, pec[1] - 5.6])}C${at([pec[0] + 6.8, pec[1] - 3])} ${at([pec[0] + 7.2, pec[1] + 0.4])} ${at([pec[0] + 6.2, pec[1] + 3.4])}`, C.saddle, 1.3),
      dots(JEWELS.map(([a, h, r]) => [...skin(a, h), r] as const), C.jewel),
      dots([[130, 31, 9]], C.line),
      dots([[130, 31, 7.9]], C.gold),
    ],
    eyes: [{ cx: 130, cy: 31, r: 5.6 }],
  }
}

/** Full of water: a white balloon with a small spotted fish on top. */
export const pufferfish: FishArt = puff(1)
/** The same fish before. */
export const pufferfishCalm: FishArt = puff(0)

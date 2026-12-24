import { dots, part, shade, stroke } from './helpers'
import type { Fin, FishArt, Layer } from './types'

const C = {
  skin: '#E3A765',
  back: '#BC7A3E',
  blotch: '#4A2918',
  belly: '#FBEEDA',
  under: '#EBD3B4',
  thorn: '#FFFEFA',
  beak: '#FFFDF4',
  mouth: '#5B2320',
  spine: '#FFF0C4',
  bellyLine: '#9C7656',
  fin: '#F4CC50',
  finRay: '#BD8722',
  gold: '#F5A81C',
  line: '#26140D',
}

type P = readonly [number, number]
const r1 = (v: number) => Math.round(v * 10) / 10
const at = (p: P) => `${r1(p[0])} ${r1(p[1])}`
const mix = (a: P, b: P, t: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))
const rad = (d: number) => (d * Math.PI) / 180
const wobble = (i: number) => (Math.sin(i * 12.9898) + Math.sin(i * 4.1414)) / 2

/** The profile from brow to tail stalk, nine stations: the same skin, deflated and full. */
const TOP: Record<'calm' | 'full', readonly P[]> = {
  calm: [[127.4, 38.6], [123.6, 32.4], [115.5, 27.8], [103, 25.6], [89, 25.6], [75, 27.6], [61, 31.4], [47, 37], [35, 42.2]],
  full: [[127.4, 38.6], [124.2, 30.8], [115.8, 22.2], [103, 15.6], [88, 13], [72, 15.2], [59.4, 22.6], [50.8, 33.6], [46.4, 45.4]],
}
const LOW: Record<'calm' | 'full', readonly P[]> = {
  calm: [[127.6, 54], [124, 58], [116, 61], [103, 63.2], [89, 63.6], [75, 62.4], [61, 59], [47, 54.6], [35, 50.8]],
  full: [[127.6, 54], [130.2, 62], [125.4, 73.6], [111.6, 84.2], [91, 88.4], [72.4, 86.2], [59, 77.8], [50.4, 66], [46.4, 55.4]],
}

/** The snout from brow to chin: a small blunt dome that hardly leaves the ball, both jaws equally long. */
const SNOUT = 'C129.2 40.4 132 41.2 133.6 43.4 C135.2 45.7 135.4 48.8 134 51 C132.6 53 130 53.2 127.6 54'
/** The mouth: a short gape whose corner hangs, dark inside, with the edge of the beak just showing at the front. */
const MOUTH: readonly Layer[] = [
  part('M125.8 50.5 C127 47.8 130.8 46.2 134.9 46.3 L134.8 49.6 C131.8 51.2 127.8 51.8 125.8 50.5 Z', C.mouth, C.line, 1.1),
  part('M131 47.2 C132.2 46.6 133.6 46.4 134.9 46.4 L135 47.9 C133.4 48.4 132 48.2 131 47.2 Z', C.beak, C.line, 0.4),
  dots([[128, 42.8, 0.7]], C.line),
]
/** The lower jaw, pale like the belly it grows from: it has no edge at the back, so it can drop without a seam. */
const JAW: Fin = {
  name: 'jaw',
  pivot: [124.4, 48.6],
  layers: [
    { d: 'M125.8 50.5 C127 48.6 129 47.8 130.8 47.9 C132.2 48.3 133.6 48.3 134.9 47.9 C135.1 49.2 134.7 50 134 51 C132.6 53 130 53.2 127.6 54 C125.8 53.4 125.2 52 125.8 50.5 Z', fill: C.belly },
    stroke('M125.8 50.5 C127 48.6 129 47.8 130.8 47.9 C132.2 48.3 133.6 48.3 134.9 47.9 C135.1 49.2 134.7 50 134 51 C132.6 53 130 53.2 127.6 54', C.line, 1.1),
  ],
}

/** The spines, row by row round the body: where a row stands (phi), its places from brow to stalk, its line. */
const ROWS: readonly (readonly [number, readonly number[], string])[] = [
  [98, [0.12, 0.215, 0.31, 0.405, 0.5, 0.595, 0.69], C.line],
  [-98, [0.19, 0.28, 0.37, 0.46, 0.55, 0.64, 0.725], C.line],
  [87, [0.07, 0.165, 0.26, 0.355, 0.45, 0.545, 0.64, 0.74], C.line],
  [50, [0.405, 0.5, 0.595, 0.7, 0.8], C.line],
  [28, [0.7, 0.8, 0.9], C.line],
  [4, [0.73, 0.84], C.line],
  [-20, [0.42, 0.545, 0.67], C.bellyLine],
  [-21, [0.785, 0.9], C.line],
  [-46, [0.3, 0.41, 0.52, 0.63], C.bellyLine],
  [-48, [0.81], C.line],
  [-87, [0.05, 0.145, 0.235, 0.325, 0.415, 0.505, 0.595, 0.685, 0.775], C.line],
]
/** The spots between them: place, phi, size. */
const SPOTS: readonly (readonly [number, number, number])[] = [
  [0.375, 36, 0.9], [0.415, 24, 0.7], [0.39, 9, 0.8], [0.385, -1, 1.1], [0.61, 13, 1], [0.655, 4, 1.4], [0.72, 17, 1], [0.8, 13, 1.2], [0.88, 8, 0.8],
  [0.13, -30, 0.9], [0.22, -37, 1.3], [0.35, -20, 0.8], [0.485, -15, 1.5], [0.6, -11, 1.3], [0.655, -14, 0.8], [0.73, -9, 1.1], [0.83, -9, 0.9],
  [0.3, -30, 0.7], [0.365, -35, 1.4], [0.47, -31, 0.9], [0.57, -33, 1.5], [0.675, -34, 1], [0.76, -31, 1.1], [0.87, -34, 0.9],
  [0.24, -58, 0.9], [0.36, -58, 1.1], [0.465, -62, 0.8], [0.575, -58, 1.1], [0.67, -62, 0.8],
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

/**
 * Baiacu-de-espinho (Diodon holocanthus, the long-spined porcupinefish; Florida to Brazil) at any moment of his swelling:
 * 0 calm, 1 full. The skin is one map: brow bar, saddles, spots and spines are placed on it once and ride along, so the pattern
 * stretches where the skin stretches. The skull does not swell: snout, beak and eye never move.
 * Every state has the same layers with the same path commands, so any two can be blended number by number.
 */
export function puff(t: number): FishArt {
  const top = TOP.calm.map((p, i) => mix(p, TOP.full[i]!, t))
  const low = LOW.calm.map((p, i) => mix(p, LOW.full[i]!, t))
  const along = (pts: readonly P[], a: number): P => {
    const s = clamp(a, 0, 0.9999) * 8
    const i = Math.floor(s)
    const f = s - i
    const [p, q, r, u] = [pts[Math.max(0, i - 1)]!, pts[i]!, pts[i + 1]!, pts[Math.min(8, i + 2)]!]
    const k = (j: 0 | 1) =>
      q[j] + 0.5 * ((r[j] - p[j]) * f + (2 * p[j] - 5 * q[j] + 4 * r[j] - u[j]) * f * f + (3 * q[j] - p[j] - 3 * r[j] + u[j]) * f ** 3)
    return [k(0), k(1)]
  }
  /** A point of the skin: a from brow (0) to stalk (1), phi from belly (-90) to back (90). The belly stretches the most. */
  const swell = (a: number, phi: number) => phi - (1 - t) * 26 * Math.max(0, Math.cos(rad(phi))) * clamp((a - 0.25) * 4, 0, 1)
  const skin = (a: number, phi: number): P => {
    const s = swell(a, phi)
    const v = Math.abs(s) > 90 ? Math.sign(s) * (1 + (Math.abs(s) - 90) / 50) : Math.sin(rad(s))
    return mix(along(low, a), along(top, a), (1 + v) / 2)
  }
  const zone = (pts: readonly P[], over?: 'back' | 'belly'): string => {
    const q = pts.map(([a, phi]) => skin(a, phi))
    const y = over === 'back' ? -6 : 104
    return over ? `M-6 ${y}L-6 ${r1(q[0]![1])}L${at(q[0]!)}${smooth(q)}L160 ${r1(q[q.length - 1]![1])}L160 ${y}Z` : `M${at(q[0]!)}${smooth(q, true)}Z`
  }

  /** One spine: `foot` is the skin drawn up into a tent, `tip` its pale end, `edge` its two sides. */
  const spine = (a: number, phi: number, len: number, lean: number, w: number) => {
    const [th, ph, l] = [a * Math.PI, rad(swell(a, phi)), rad(lean)]
    const nx = Math.cos(th) * t
    const s = Math.max(0.05, Math.sqrt(1 - nx * nx))
    const ny = s * Math.sin(ph)
    const v: P = [(nx * Math.cos(l) - s * Math.sin(l)) * len, -(ny * Math.cos(l) + ((nx * ny) / s) * Math.sin(l)) * len]
    const m = Math.hypot(v[0], v[1]) || 1
    const base = skin(a, clamp(phi, -88, 88))
    const o = (k: number, h: number): P => [base[0] + v[0] * k - (v[1] / m) * h, base[1] + v[1] * k + (v[0] / m) * h]
    const side = `C${at(o(0.24, w * 0.58))} ${at(o(0.7, w * 0.42))} ${at(o(1, 0.1))}C${at(o(0.7, -w * 0.42))} ${at(o(0.24, -w * 0.58))} ${at(o(0, -w))}`
    return {
      foot: `M${at(o(0, w))}${side}Q${at(o(-0.3, 0))} ${at(o(0, w))}Z`,
      tip: `M${at(o(0.2, w * 0.63))}C${at(o(0.4, w * 0.52))} ${at(o(0.72, w * 0.4))} ${at(o(1, 0.1))}C${at(o(0.72, -w * 0.4))} ${at(o(0.4, -w * 0.52))} ${at(o(0.2, -w * 0.63))}Q${at(o(0.08, 0))} ${at(o(0.2, w * 0.63))}Z`,
      edge: `M${at(o(0, w))}${side}`,
    }
  }

  const rows = ROWS.flatMap(([phi, places, line], i) => {
    const out = Math.abs(phi) > 60
    const all = places.map((a, k) => {
      const brow = phi > 80 && a < 0.2
      const len = ((brow ? 12.4 : 10.6) + wobble(i * 17 + k)) * (Math.abs(phi) > 90 ? 0.2 + 0.8 * t : phi < -60 ? 0.6 + 0.4 * t : 0.7 + 0.3 * t)
      const lean = (1 - t) * (brow ? 64 : 82) + t * (brow ? -4 : out ? 20 : 36)
      return spine(a, phi, len, lean, (phi < 0 ? 1.45 : 1.75) + (out ? 0.8 : 0.35) * t)
    })
    const join = (key: 'foot' | 'tip' | 'edge') => all.map((q) => q[key]).join('')
    return [
      part(join('foot'), phi > 0 ? C.skin : out ? C.under : C.thorn),
      part(join('tip'), phi > 0 ? C.spine : C.thorn),
      stroke(join('edge'), line, 0.9),
    ]
  })
  // spots are drawn out round the girth as the skin fills
  const spots = SPOTS.map(([a, phi, r]) => {
    const [x, y] = skin(a, phi)
    const [rx, ry] = [r1(r * (0.75 + 0.3 * t)), r1(r * (0.6 + 0.6 * t))]
    return `M${at([x - rx, y])}a${rx} ${ry} 0 1 0 ${r1(rx * 2)} 0a${rx} ${ry} 0 1 0 ${r1(-rx * 2)} 0`
  })

  const stalk = mix([29, 46.4], [38.6, 50.4], t)
  const rear = (x: number, y: number): P => [stalk[0] + x, stalk[1] + y]
  const over = `M${at(rear(0, -3.4))}${smooth([rear(0, -3.4), ...[...top].reverse()])}`
  const under = smooth([...low, rear(0, 3.4)])
  const body = `${over}${SNOUT}${under}Q${at(rear(-3.4, 0))} ${at(rear(0, -3.4))}Z`

  /** A soft round fan with forking rays. */
  const fan = (p: P, base: number, from: number, to: number, reach: readonly number[]): Layer[] => {
    const n = reach.length - 1
    const m = rad((from + to) / 2)
    const foot = (i: number): P => [p[0] - Math.sin(m) * (i / n - 0.5) * 2 * base, p[1] + Math.cos(m) * (i / n - 0.5) * 2 * base]
    const tip = (i: number, k = 1): P => {
      const g = rad(from + ((to - from) * i) / n)
      const b = foot(i)
      return [b[0] + Math.cos(g) * reach[i]! * k, b[1] + Math.sin(g) * reach[i]! * k]
    }
    const edge = smooth([foot(0), tip(0, 0.5), ...reach.map((_, i) => tip(i)), tip(n, 0.5), foot(n)])
    let ray = ''
    for (let i = 1; i < n; i++) {
      for (const j of [i - 1, i + 1]) ray += `M${at(tip(i, 0.2))}L${at(tip(i, 0.5))}L${at(mix(tip(i, 0.93), tip(j, 0.93), 0.22))}`
    }
    return [part(`M${at(foot(0))}${edge}Z`, C.fin, C.line, 1.4), stroke(ray, C.finRay, 0.75)]
  }

  const dorsal = skin(0.87, 74)
  const anal = skin(0.87, -72)
  const pec: P = mix([90, 43], [90, 43.6], t)
  const fins: Fin[] = [
    { name: 'dorsal', pivot: dorsal, under: true, layers: fan(dorsal, 3.2, 232 - 32 * t, 286 - 32 * t, [10.4, 13.6, 15.4, 16, 15.4, 13.4, 10]) },
    { name: 'anal', pivot: anal, under: true, layers: fan(anal, 3, 84 + 32 * t, 134 + 32 * t, [9.4, 12.4, 14, 14.6, 14, 12.4, 9.4]) },
    {
      name: 'pectoral',
      pivot: pec,
      layers: [
        ...fan([pec[0] - 1, pec[1]], 4.4, 128, 236, [8.8, 11.6, 13.2, 14, 14, 13.2, 11.6, 8.8]),
        { d: `M${at([pec[0] - 0.8, pec[1] - 6])}C${at([pec[0] - 5.4, pec[1] - 4])} ${at([pec[0] - 5.4, pec[1] + 4])} ${at([pec[0] - 0.8, pec[1] + 6])}C${at([pec[0] + 4, pec[1] + 4])} ${at([pec[0] + 4, pec[1] - 4])} ${at([pec[0] - 0.8, pec[1] - 6])}Z`, fill: C.skin },
        stroke(`M${at([pec[0] - 0.8, pec[1] - 6])}C${at([pec[0] - 5.4, pec[1] - 4])} ${at([pec[0] - 5.4, pec[1] + 4])} ${at([pec[0] - 0.8, pec[1] + 6])}`, C.finRay, 0.9),
      ],
    },
    JAW,
  ]

  return {
    body,
    headEnd: 88,
    tailPivot: stalk,
    tail: fan([stalk[0] + 3, stalk[1]], 3, 152, 208, [16.4, 20.4, 22.6, 23.6, 23.6, 22.6, 20.4, 16.4]),
    fins,
    layers: [
      ...rows.slice(0, 6),
      { d: body, fill: C.skin },
      shade(zone([[1, 40], [0.86, 36], [0.74, 47], [0.62, 40], [0.52, 50], [0.4, 44], [0.32, 53], [0.22, 48], [0.12, 58], [0, 56]], 'back'), C.back),
      shade(zone([[1, -12], [0.9, -14], [0.8, -2], [0.7, -5], [0.62, 7], [0.55, 1], [0.44, 5], [0.36, -9], [0.27, -6], [0.17, -18], [0.08, -14], [0, -40]], 'belly'), C.belly),
      shade(zone([[1, -85], [0.88, -62], [0.7, -51], [0.5, -47], [0.3, -50], [0.12, -50], [0, -42]], 'belly'), C.under),
      shade(zone([[0.2, 104], [0.19, 70], [0.2, 40], [0.215, 10], [0.24, -10], [0.29, -13], [0.32, 6], [0.33, 40], [0.335, 66], [0.33, 104]]), C.blotch),
      shade(zone([[0.43, 104], [0.42, 72], [0.44, 54], [0.49, 50], [0.53, 62], [0.55, 80], [0.54, 104]]), C.blotch),
      shade(zone([[0.55, 42], [0.6, 48], [0.67, 44], [0.7, 32], [0.65, 24], [0.58, 28]]), C.blotch),
      shade(zone([[0.74, 104], [0.73, 70], [0.77, 50], [0.84, 40], [0.92, 44], [0.95, 62], [0.95, 104]]), C.blotch),
      shade(spots.join(''), C.blotch),
      stroke(`${over}${SNOUT}${under}`, C.line, 1.6),
      ...rows.slice(6),
      // the gill slit
      part(`M${at([pec[0] + 5.6, pec[1] - 6])}C${at([pec[0] + 8.6, pec[1] - 2.4])} ${at([pec[0] + 8.4, pec[1] + 3])} ${at([pec[0] + 4.8, pec[1] + 6.2])}C${at([pec[0] + 6.4, pec[1] + 2.6])} ${at([pec[0] + 6.8, pec[1] - 2])} ${at([pec[0] + 5.6, pec[1] - 6])}Z`, C.blotch),
      ...MOUTH,
      dots([[113.5, 37.4, 7.9]], C.line),
      dots([[113.5, 37.4, 7]], C.gold),
    ],
    eyes: [{ cx: 113.5, cy: 37.4, r: 4.9 }],
  }
}

/** Full of water: a taut ball with the fish still attached to it. */
export const pufferfish: FishArt = puff(1)
/** The same fish before, spines laid back. */
export const pufferfishCalm: FishArt = puff(0)

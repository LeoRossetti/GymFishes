import { dots, part, shade, stroke } from './helpers'
import type { Colour, FishArt, Layer } from './types'

/** The wild male: red-orange with turquoise stripes. */
const SELVAGEM = {
  body: '#DA441D',
  shoulder: '#F08D2C',
  back: '#785628',
  crown: '#8F6A34',
  stripe: '#7BEBDC',
  stripeRear: '#93E2FA',
  dim: '#8DA57F',
  nick: '#2C97A6',
  breast: '#2BA6B2',
  gill: '#3CCBC8',
  cheek: '#BDE7DD',
  plum: '#4A2233',
  dorsalFront: '#1F6B7C',
  base: '#76190F',
  thread: '#FFB95E',
  ray: 'rgba(42,12,18,0.32)',
  pec: 'rgba(255,222,170,0.24)',
  pecRay: 'rgba(255,228,180,0.8)',
  ring: '#F0381B',
  mouth: '#4B0F1A',
  line: '#2A0C12',
  rear: '#B52C18',
  tail: '#B52C18',
  tailEdge: '#FF6E2C',
  tailSpot: '#93E2FA',
  maze: '#93E2FA',
  dorsal: '#B52C18',
  dorsalEdge: '#FF6E2C',
  dorsalSpot: '#7BEBDC',
  anal: '#B52C18',
  analEdge: '#FF6E2C',
  analSpot: '#93E2FA',
  analFront: '#1F6B7C',
}
type Palette = Readonly<Record<keyof typeof SELVAGEM, string>>
/** Cobalt: turquoise scales over deep blue, a violet breast, bronze edges on the fins. */
const COBALTO: Palette = {
  body: '#1B58B2',
  shoulder: '#4293DA',
  back: '#153A74',
  crown: '#1C4C8E',
  stripe: '#4DC6E8',
  stripeRear: '#45BBEC',
  dim: '#2A78B4',
  nick: '#1B78B4',
  breast: '#8A86DC',
  gill: '#4FB6E6',
  cheek: '#A9DDF3',
  plum: '#1C2550',
  dorsalFront: '#1E7ACB',
  base: '#0F2F63',
  thread: '#D9B27A',
  ray: 'rgba(9,24,64,0.3)',
  pec: 'rgba(214,240,255,0.26)',
  pecRay: 'rgba(222,244,255,0.8)',
  ring: '#7A6FC4',
  mouth: '#1B1F48',
  line: '#0B1636',
  rear: '#17489B',
  tail: '#1B60B8',
  tailEdge: '#C98B3A',
  tailSpot: '#55C6EC',
  maze: '#55C6EC',
  dorsal: '#1B60B8',
  dorsalEdge: '#C98B3A',
  dorsalSpot: '#55C6EC',
  anal: '#1B60B8',
  analEdge: '#C98B3A',
  analSpot: '#55C6EC',
  analFront: '#1E7ACB',
}
/** Coral: a flame-red body without stripes, a silver-blue head and a turquoise dorsal. */
const CORAL: Palette = {
  body: '#EE4B22',
  shoulder: '#FBA62F',
  back: '#2E6F73',
  crown: '#3B8488',
  stripe: '#F6642D',
  stripeRear: '#F25A2A',
  dim: '#3F8580',
  nick: '#D93F1C',
  breast: '#7FA9DE',
  gill: '#93BDE4',
  cheek: '#CBE0EE',
  plum: '#4A2233',
  dorsalFront: '#1C9DB4',
  base: '#7E1A10',
  thread: '#FFB95E',
  ray: 'rgba(80,10,12,0.3)',
  pec: 'rgba(255,226,180,0.26)',
  pecRay: 'rgba(255,232,190,0.8)',
  ring: '#F2B632',
  mouth: '#3A1426',
  line: '#2C0D14',
  rear: '#DB3819',
  tail: '#DC3A1A',
  tailEdge: '#FF7A35',
  tailSpot: '#EC5325',
  maze: '#EC5325',
  dorsal: '#DC3A1A',
  dorsalEdge: '#4CCBDD',
  dorsalSpot: '#63D8E4',
  anal: '#DC3A1A',
  analEdge: '#FF7A35',
  analSpot: '#EC5325',
  analFront: '#E8622B',
}
/** Honey: gold all over, the stripes a whisper, the dark throat of the courting male. */
const MEL: Palette = {
  body: '#F5A21E',
  shoulder: '#FFC03A',
  back: '#C9761A',
  crown: '#DB8D22',
  stripe: '#FBB436',
  stripeRear: '#F8AC2E',
  dim: '#D68A24',
  nick: '#E08F18',
  breast: '#6E4028',
  gill: '#E9992A',
  cheek: '#FFD36B',
  plum: '#6B3614',
  dorsalFront: '#FFD23F',
  base: '#8A4A10',
  thread: '#FFE28A',
  ray: 'rgba(110,50,8,0.28)',
  pec: 'rgba(255,240,200,0.3)',
  pecRay: 'rgba(255,244,212,0.85)',
  ring: '#B8651A',
  mouth: '#4E2410',
  line: '#33190C',
  rear: '#EC8A1C',
  tail: '#F09A22',
  tailEdge: '#FFC84A',
  tailSpot: '#F9B23C',
  maze: '#F9B23C',
  dorsal: '#FFC22E',
  dorsalEdge: '#FFE066',
  dorsalSpot: '#FFE27A',
  anal: '#F09A22',
  analEdge: '#FFC84A',
  analSpot: '#F9B23C',
  analFront: '#AD6728',
}

type P = readonly [number, number]
const r1 = (v: number) => Math.round(v * 10) / 10
const pt = (p: P) => `${r1(p[0])} ${r1(p[1])}`
const at = (a: P, b: P, t: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]

/** A smooth curve through the points (Catmull-Rom as cubics); `on` continues a path instead of starting one. */
function through(ps: readonly P[], on = false): string {
  let d = `${on ? ' L' : 'M'}${pt(ps[0]!)}`
  for (let i = 0; i + 1 < ps.length; i++) {
    const a = ps[i]!
    const b = ps[i + 1]!
    const p = ps[i - 1] ?? a
    const q = ps[i + 2] ?? b
    d += ` C${pt([a[0] + (b[0] - p[0]) / 6, a[1] + (b[1] - p[1]) / 6])} ${pt([b[0] - (q[0] - a[0]) / 6, b[1] - (q[1] - a[1]) / 6])} ${pt(b)}`
  }
  return d
}

/** The outline in runs: dark where the fish meets the water, soft under the fins and the tail, which continue the body. */
const BROW = 'C119.4 16.8 128 20 136 24.8 C141 27.8 146 31 150.6 33.2 C153.4 34.4 156 35.4 157 37 C157.8 38.6 157 40.2 155.2 40.9'
const GAPE = 'C154 41.4 152.8 42 151.6 42.8'
const THROAT = 'C143.4 57.2 137.4 61 131 64.2 C125.6 67 119 69.6 113 71.4'
const BELLY = 'C107 73.2 101 74 96 74.2 C84 74.8 72 73 61 68.6 C53 65.2 46.4 59.6 41 53.4'
const STEM = 'C38.6 51 37.4 47.6 37.4 43.4 C37.4 39 38.6 35.6 41.4 33.2'
const BACK = 'C47 28.4 55 24 64 20.6 C76 16.4 92 14.6 110.4 15.6'
/**
 * Traced from side photos laid on the art grid (iNat 10 and 8, Commons 2): twice as long as deep without the tail,
 * deepest under the dorsal, a straight profile down to a small upturned mouth, the peduncle a third as deep as the
 * body. The lower jaw is left out: it is the `jaw` fin.
 */
const BODY = `M110.4 15.6 ${BROW} ${GAPE} L153.2 43.8 C153 46.6 151.4 50.8 148.2 53.4 ${THROAT} ${BELLY} ${STEM} ${BACK} Z`
/** The lower jaw's free edge: from the corner of the gape along the lip, round its tip and down the chin. */
const JAW = 'M151.6 42.8 C152.8 42 154 41.4 155.2 40.9 C156.4 40.6 157.8 40.9 158 42.2 C158 44 156.8 45.6 155.4 47 C153.4 49.2 151 51.4 148.2 53.4'

/** Turquoise stripes traced from the photos, back to belly: they lean back, break, fork, and end in a maze at the tail. */
const STRIPES: readonly (readonly P[])[] = [
  [[115, 27.6], [112.4, 34], [110.4, 41], [109.4, 46]], [[110.4, 20.6], [106.6, 32], [104.6, 41], [102.6, 51], [101, 61]],
  [[104.2, 18.6], [100.6, 30], [98.6, 39], [96.4, 48], [94.8, 57], [94, 67]], [[98.2, 18.2], [94.6, 28.6], [93.2, 34.4], [90, 38]],
  [[92.2, 42], [90.2, 50], [88.8, 59], [88.2, 71]],
  [[92.2, 18.4], [88.8, 28], [87.4, 34], [85.6, 41], [84, 48.6], [82.4, 57], [81.6, 65], [78.6, 69.6]],
  [[86.2, 18.8], [82.8, 28.4], [81.2, 35.6], [79.4, 43], [77.4, 50], [76, 55.4], [73, 59]], [[74.6, 62], [73.4, 67], [73.6, 71.6]],
  [[80.2, 20], [76.8, 29.4], [75.2, 37], [73.2, 45], [71.2, 52.6], [69.4, 60], [66.4, 65.4]], [[74.2, 22], [70.8, 30.8], [69.2, 37], [67.4, 43]],
  [[66, 49.6], [64.8, 55], [62.4, 60.6], [59.4, 65.6]], [[68, 25], [65, 32], [63.4, 38.4], [61.6, 45], [59.4, 51], [57.4, 57]],
  [[62.2, 28], [59.6, 33.4], [58.2, 39.4], [56.6, 43.6]], [[55.4, 49.6], [53.4, 54], [51.6, 60]],
  [[56.6, 31.4], [54, 35.4], [53, 40], [51, 45.4], [49.4, 50.6], [46.4, 55]], [[42.6, 42.6], [43.4, 38.2], [46.2, 34.6], [49.4, 34.8]],
  [[48, 39.8], [46.4, 44], [43.4, 48.6], [41.8, 51]],
]
type Tooth = { x: number; y: number; w: number; tone: 'dim' | 'stripe' | 'stripeRear' }
const ROW = 3.5
/** One tooth per scale down each stripe, its point toward the tail, so the stripe's rear edge is a saw. */
const march = (stripes: readonly (readonly P[])[]) => stripes.flatMap((s, j) => {
  const out: Tooth[] = []
  const line = s.slice(1).flatMap((b, i) => Array.from({ length: 24 }, (_, k) => at(s[i]!, b, k / 24)))
  let run = ROW / 2
  line.slice(1).forEach((b, i) => {
    run += Math.hypot(b[0] - line[i]![0], b[1] - line[i]![1])
    if (run < ROW) return
    run -= ROW
    const tone = b[0] > 66 && b[1] < 24.6 + Math.max(0, 84 - b[0]) * 0.2 ? 'dim' : b[1] - b[0] * 0.55 + 4 * Math.sin(j * 1.7) > 10 ? 'stripeRear' : 'stripe'
    out.push({ x: b[0], y: b[1], w: (tone === 'dim' ? 1.25 : 1.7) + 0.35 * Math.sin(j * 2.3 + b[1] * 0.35), tone })
  })
  return out
})
const TEETH = march(STRIPES)
/** The maze runs on over the tail root: a curved column and the links that leave red islands in front of it. */
const ROOT = march([[[32.6, 31.6], [31.2, 35], [30.4, 39.4], [30.2, 44], [30.6, 48.6], [31.6, 53.4]], [[36.4, 35.6], [33.6, 37.4]], [[35.6, 43.6], [32, 45]], [[36.6, 50.2], [33.6, 51.4]]])
const tooth = ({ x, y, w }: Pick<Tooth, 'x' | 'y' | 'w'>) => {
  const p = (dx: number, dy: number) => pt([x + dx * w, y + dy * ROW])
  return `M${p(0.55, -0.76)} Q${p(-1.05, -0.74)} ${p(-1.5, 0.14)} Q${p(-0.35, 0.34)} ${p(0.3, 0.72)} Q${p(1.35, 0)} ${p(0.55, -0.76)} Z`
}
const nick = ({ x, y, w }: Tooth) => `M${pt([x - w * 1.3, y + ROW * 0.26])} Q${pt([x - w * 0.5, y + ROW * 0.42])} ${pt([x + w * 0.2, y + ROW * 0.74])}`
const teeth = (tone: Tooth['tone'], C: Palette): Layer => shade(TEETH.filter((t) => t.tone === tone).map(tooth).join(' '), C[tone])
/** The pale scales where the silver cheek breaks up over the turquoise gill cover. */
const CHEEK = ([[131.4, 42, 1.5], [127.8, 44.2, 1.3], [132.4, 46.6, 1.5], [128.8, 48.8, 1.3], [133.4, 51.2, 1.5], [130, 53.4, 1.2], [128, 39.6, 1.2]] as const)
  .map(([x, y, w]) => tooth({ x, y, w })).join(' ')

/** A fin as rays from the body (`base`) to the edge (`tip`), front to rear; `bow` bends them, `fan` spreads the bend both ways. */
type Rays = { base: readonly P[]; tip: readonly P[]; bow?: number; fan?: number }
function on(f: Rays, i: number, t: number): P {
  const k = Math.min(Math.floor(i), f.base.length - 2)
  const ray = (n: number): P => {
    const a = f.base[n]!
    const b = f.tip[n]!
    const s = (f.bow ?? 0) + (f.fan ?? 0) * (1 - (2 * n) / (f.base.length - 1))
    const c: P = [(a[0] + b[0]) / 2 + (b[1] - a[1]) * s, (a[1] + b[1]) / 2 - (b[0] - a[0]) * s]
    return at(at(a, c, t), at(c, b, t), t)
  }
  return at(ray(k), ray(k + 1), i - k)
}
const span = (a: number, b: number, step: number) => Array.from({ length: Math.floor((b - a) / step + 1e-6) + 1 }, (_, k) => a + k * step)
/** The fin's edge, ray to ray; `dip` pulls the membrane in between them (or out, when negative). */
const rim = (f: Rays, dip: (i: number) => number): string =>
  span(0, f.base.length - 2, 1).map((i) => {
    const [p, q, m] = [on(f, i, 1), on(f, i + 1, 1), on(f, i + 0.5, 1 - dip(i))]
    return ` Q${pt([m[0] * 2 - (p[0] + q[0]) / 2, m[1] * 2 - (p[1] + q[1]) / 2])} ${pt(q)}`
  }).join('')
/** The coloured field inside the fin's bright edge, from the first ray to a wavy rear limit at ray `b`. */
const field = (f: Rays, b: number, t: number, wave = 0) =>
  `${through([on(f, 0, 0), ...span(0, Math.floor(b), 1).map((i) => on(f, i, t))])}` +
  `${through([0.8, 0.62, 0.44, 0.26, 0].map((k, i) => on(f, Math.min(b + (i % 2 ? wave : -wave), f.base.length - 1), k * t)), true)} Z`
/** Rows of dashes lying along the rays, smaller toward the edge: [distance out, width]. */
const spots = (f: Rays, from: number, step: number, rows: readonly (readonly [number, number])[], color: string): Layer[] =>
  rows.map(([t, width], r) =>
    stroke(span(from + (r % 2) * step * 0.5, f.base.length - (t < 0.5 ? 2.1 : 1.3), step).map((i) => `M${pt(on(f, i, t - 0.022))} L${pt(on(f, i, t + 0.022))}`).join(' '), color, width))
const finRays = (f: Rays, from: number, color: string): Layer =>
  stroke(span(0.5, f.base.length - 1.5, 0.5).map((i) => `M${pt(on(f, i, from))} Q${pt(on(f, i, (from + 0.96) / 2))} ${pt(on(f, i, 0.96))}`).join(' '), color, 0.5)

const D: Rays = {
  base: [[109, 19], [101, 19], [93, 19.4], [85, 20.8], [77, 22.8], [69, 25.4], [61, 28.4], [54, 31.4], [49, 34], [46, 36]],
  tip: [[107.4, 11.6], [100.8, 6.8], [92.2, 3.8], [82.6, 2.6], [72.4, 2.6], [61.6, 3.6], [50, 5.8], [38.4, 9], [26, 14], [31.6, 23.4]],
  bow: -0.07,
}
const A: Rays = {
  base: [[111, 69], [104, 70], [96, 70.6], [88, 70.4], [80, 69.4], [72, 67.6], [64, 65], [57, 61.6], [51, 57.4], [46, 53]],
  tip: [[108.4, 76.6], [100, 81.4], [91, 84.4], [81.6, 86], [71.6, 86.2], [61.4, 84.8], [51.6, 82], [42.6, 77.4], [36.4, 71], [35, 63.6]],
  bow: 0.07,
}
/** The tail: a soft fan, its two rounded lobes barely parted, every ray curving out. */
const T: Rays = {
  base: [[47, 35.6], [47, 37], [47, 38.4], [47, 39.8], [47, 41.4], [47, 43.2], [47, 45], [47, 46.6], [47, 48], [47, 49.4], [47, 50.8]],
  tip: [[14.6, 21.4], [8.6, 22.8], [5, 27.2], [4.2, 32.6], [5, 38.2], [6, 43.6], [5.2, 49], [4.4, 54.6], [5.4, 60], [9.2, 64.4], [15.2, 65.6]],
  fan: 0.075,
}
const DORSAL = `M112 20 L110.2 15.4 L${pt(D.tip[0]!)}${rim(D, (i) => (i < 6 ? 0.07 : -0.012))} C35.6 27.4 40 30.2 44.6 32 L50 38 Z`
const ANAL = `M114 68 L112.6 71.6 L${pt(A.tip[0]!)}${rim(A, (i) => (i < 5 ? 0.09 : -0.02))} C36.4 59.8 39.4 56.8 42.6 54.4 L50 50 Z`
const TAIL = `M50 34 L42.6 32.6 C34 31.8 24.4 27.2 ${pt(T.tip[0]!)}${rim(T, () => -0.016)} C25 60 34 55.2 41.6 53.6 L50 52 Z`
/** A feeler: a tapering thread along the curve, `w` wide at the root. */
function thread(ps: readonly P[], w: number): string {
  const side = (s: number) =>
    ps.map((p, i): P => {
      const [a, b] = [ps[i - 1] ?? p, ps[i + 1] ?? p]
      const k = (s * w * (1 - (0.86 * i) / (ps.length - 1))) / 2 / Math.hypot(b[0] - a[0], b[1] - a[1])
      return [p[0] - (b[1] - a[1]) * k, p[1] + (b[0] - a[0]) * k]
    })
  return `${through(side(1))}${through(side(-1).reverse(), true)} Z`
}
const feeler = (ps: readonly P[], fill: string, line: string): Layer[] => [part(thread(ps, 2.2), line, line, 0.9), part(thread(ps, 1.6), fill, fill, 0.2)]
const NEAR: P[] = [[126, 60], [122.4, 72], [115, 81.6], [103, 89.4], [87, 94.4], [70, 97], [51, 97]]
const FAR: P[] = [[129, 60], [129.2, 71], [131.4, 80.4], [136, 88.6], [143, 96]]

/**
 * Colisa — the dwarf gourami (Trichogaster lalius), a breeding male: a deep, flat oval in red-orange crossed by
 * leaning turquoise stripes, one tooth per scale, that break into a maze at the tail and go on as spots over the
 * fins; the turquoise throat and gill cover, the red eye, the upturned mouth, and the two thread-like feelers.
 */
const make = (C: Palette): FishArt => ({
  body: BODY,
  headEnd: 120,
  tailPivot: [43, 43],
  tail: [
    part(TAIL, C.tailEdge),
    { d: field(T, 10, 0.85), fill: C.tail },
    finRays(T, 0.3, C.ray),
    { d: ROOT.map(tooth).join(' '), fill: C.maze },
    stroke(ROOT.map(nick).join(' '), C.nick, 0.5),
    ...spots(T, 0.7, 0.8, [[0.52, 2.1], [0.62, 1.9], [0.71, 1.6], [0.79, 1.2]], C.tailSpot),
    stroke(TAIL, C.line, 1.6),
  ],
  fins: [
    {
      name: 'dorsal',
      pivot: [109, 18],
      under: true,
      layers: [
        part(DORSAL, C.dorsalEdge),
        { d: field(D, 9, 0.86), fill: C.dorsal },
        { d: field(D, 5.4, 0.86, 0.22), fill: C.dorsalFront },
        finRays(D, 0.1, C.ray),
        ...spots(D, 0.5, 0.62, [[0.3, 2.3], [0.45, 2.1], [0.6, 1.8], [0.74, 1.4]], C.dorsalSpot),
        stroke(DORSAL, C.line, 1.6),
      ],
    },
    {
      name: 'anal',
      pivot: [111, 69.4],
      under: true,
      layers: [
        part(ANAL, C.analEdge),
        { d: field(A, 9, 0.84), fill: C.anal },
        { d: field(A, 3.6, 0.84, 0.2), fill: C.analFront },
        finRays(A, 0.1, C.ray),
        ...spots(A, 0.5, 0.62, [[0.27, 2.4], [0.42, 2.2], [0.57, 1.8], [0.72, 1.4]], C.analSpot),
        stroke(ANAL, C.line, 1.6),
      ],
    },
    { name: 'ventral', pivot: [129, 63], under: true, layers: feeler(FAR, C.thread, C.line) },
    { name: 'ventral', pivot: [125.4, 64], under: true, layers: feeler(NEAR, C.thread, C.line) },
    {
      name: 'jaw',
      pivot: [148.4, 51.4],
      layers: [
        { d: `${JAW} C146 51 146.4 46 151.6 42.8 Z`, fill: C.cheek },
        stroke(JAW, C.line, 1.6),
      ],
    },
    {
      name: 'pectoral',
      pivot: [116.4, 55],
      layers: [
        part('M117 52.4 C111.4 47 104.4 43.8 98.6 45.2 C96 46.4 95.6 48.6 94.6 50.4 C94 52.6 94.6 54.4 94.8 56.4 C95.4 58.8 97 60 98.6 61.4 C101 63 104.2 63.4 107 62.4 C111.4 60.8 115 58.8 117.2 57', C.pec, C.pecRay, 0.5),
        stroke('M115.6 53.6 L100.6 47.2 M115 54.2 L96.6 51 M115 55 L96.6 55.4 M115.2 55.6 L99.4 59.8 M115.6 56.2 L104.6 61.6', C.pecRay, 0.5),
      ],
    },
  ],
  layers: [
    part(BODY, C.body),
    // body: the deeper red rear, the amber shoulder, the turquoise breast
    shade('M66 14 C63 20 66 25 61 30 C57 35 60 40 56 45 C53 50 57 56 53 61 C51 65 53 70 50 74 L30 74 L30 14 Z', C.rear),
    shade('M126 20 C112 19 104 26 106 34 C108 39 100 41 102.6 47 C105 52 97 54 99 60 C100.6 64 95 68 97 76 L128 76 Z', C.shoulder),
    shade('M126 55 C121 56.6 119 61 114 62 C109 63 109 66.6 103 67 C98 67.4 97 71 91 71 C86 71 84 73 80 74 L84 82 L160 82 L160 54 Z', C.breast),
    // head: silver cheek, turquoise gill cover and throat, then the bronze back running down over the snout
    shade('M121.8 28 L152 28 L152 62 L130 72 C128 66 123.6 62.6 121 55.6 C118.2 48 118.2 38 121.8 28 Z', C.gill),
    shade('M127 30 C128 36 129.6 38.6 130.8 40.6 C132.8 43.8 131.4 46 133 48.6 C134.6 51 134.4 53.8 137 55 C140.4 56.6 143.4 54.8 147.4 53.8 L156 50 L156 30 Z', C.cheek),
    shade(CHEEK, C.cheek),
    shade('M44 31 C50 22 60 14 70 8 L162 8 L162 44 L151.6 42.8 C150.6 40.6 149.4 40.6 148.4 38.4 C147.2 35.6 145.2 34.2 141.4 34.2 C137 34.2 135.6 37.4 132 37.4 C128 37.4 126.6 34 122.6 33.4 C118 32.6 117 28 112 26.4 C106 24.6 104 23.4 98 23.4 C92 23.4 90 21.4 84 22 C77 22.6 74 23.6 67 24 C58 24.6 52 27.4 44 31 Z', C.back),
    shade('M92 15 C104 16 114 18.4 124 22.4 C131 25.4 137 28.6 143 31.2 C147 33 150 33.6 153.4 35.6 L158 34 L140 20 L110 10 Z', C.crown),
    // the stripes: faint on the back, greener in front, bluer toward the tail and the belly
    teeth('dim', C),
    teeth('stripe', C),
    teeth('stripeRear', C),
    { ...stroke(TEETH.filter((t) => t.tone !== 'dim').map(nick).join(' '), C.nick, 0.5), clip: true },
    // the gill edge, the dark spot at the pectoral's root
    stroke('M121.8 32.4 C118.4 39.6 118.2 48 121 55.6 C122.2 59 124 62 126.4 64.4', C.plum, 1.1),
    shade('M118.4 51 C115 51.6 113.4 55 114.8 58.2 C116 60.8 119.4 61.6 120.6 59.4 C121.6 57.4 120.6 50.8 118.4 51 Z', C.plum),
    // the mouth's inside, hidden while the jaw is closed
    { d: 'M152.2 42.6 C153 42 154 41.4 155.4 40.9 L156.6 43.4 L153 44.8 L152.2 42.6 Z', fill: C.mouth },
    // outline, nostril, iris
    stroke(`M113 71.4 ${BELLY}`, C.base, 1),
    stroke(`M41.4 33.2 ${BACK}`, C.base, 1),
    stroke(`M110.4 15.6 ${BROW} ${GAPE}`, C.line, 1.6),
    stroke(`M148.2 53.4 ${THROAT}`, C.line, 1.6),
    dots([[150.4, 37.4, 0.7]], C.line),
    part('M136.2 41 A5.2 5.2 0 1 0 146.6 41 A5.2 5.2 0 1 0 136.2 41 Z', C.ring, C.base, 0.6),
  ],
  eyes: [{ cx: 141.4, cy: 41, r: 3.5 }],
})

export const colisa = make(SELVAGEM)

export const colisaColours: readonly Colour[] = [
  { id: 'selvagem', name: 'Selvagem', art: () => colisa },
  { id: 'cobalto', name: 'Cobalto', art: () => make(COBALTO) },
  { id: 'coral', name: 'Coral', art: () => make(CORAL) },
  { id: 'mel', name: 'Mel', art: () => make(MEL) },
]

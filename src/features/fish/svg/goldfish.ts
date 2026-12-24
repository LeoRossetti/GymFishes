import { dots, part, shade, stroke } from './helpers'
import type { Colour, FishArt, Layer } from './types'

type Palette = {
  /** Flank and cheek. */
  base: string
  /** The coloured patches, and the same colour in the shade under the eye's dome. */
  patch: string
  patchDeep: string
  /** Fins: the sheet, the far side's sheet, the rays, the colour at the root and the rays over it. */
  fin: string
  finFar: string
  ray: string
  root: string
  rootRay: string
  /** A breath darker than whatever it lies on: the back, the scale marks. */
  tone: string
  /** The shade (or, on the black one, the bronze) under the belly. */
  belly: string
  gill: string
  iris: string
  lip: string
  gape: string
  line: string
  /** Freckles, only on the calico. */
  freckle?: string
}

const RED_WHITE: Palette = {
  base: '#F5EBDD', patch: '#E1421F', patchDeep: '#C23314',
  fin: '#F5EBDD', finFar: '#DECDBB', ray: '#D9C4B0', root: '#E1421F', rootRay: '#BC3113',
  tone: 'rgba(120,45,10,0.13)', belly: 'rgba(120,45,10,0.13)', gill: '#A32A10', iris: '#F5B63C', lip: '#EDB299', gape: '#4A120B', line: '#2B0F0A',
}
const ORANGE: Palette = {
  base: '#F39A32', patch: '#EF8A26', patchDeep: '#CE6614',
  fin: '#F5A53F', finFar: '#D98229', ray: '#DE8728', root: '#EF8A26', rootRay: '#CD6715',
  tone: 'rgba(150,45,0,0.17)', belly: 'rgba(255,205,110,0.4)', gill: '#B4500E', iris: '#FFDD85', lip: '#FFC583', gape: '#4A1A08', line: '#2B1307',
}
const BLACK: Palette = {
  base: '#473F44', patch: '#413A41', patchDeep: '#2A252A',
  fin: '#574C4E', finFar: '#3B3438', ray: '#9A7E5E', root: '#413A41', rootRay: '#5C4C44',
  tone: 'rgba(8,4,8,0.25)', belly: '#93703F', gill: '#1E1A1E', iris: '#F0913A', lip: '#93703F', gape: '#1C0B0A', line: '#0F0C0F',
}
const CALICO: Palette = {
  base: '#C6D0D8', patch: '#E98236', patchDeep: '#C9651F',
  fin: '#DCE1E4', finFar: '#B4BFC8', ray: '#B7C2CB', root: '#C6D0D8', rootRay: '#9FADB9',
  tone: 'rgba(40,50,80,0.13)', belly: 'rgba(40,50,80,0.13)', gill: '#8A4A24', iris: '#F5C65A', lip: '#EDB08A', gape: '#3A1512', line: '#1D1A24', freckle: '#33313D',
}

type P = readonly [number, number]
/** A fin ray: a cubic from the joint to the hem. */
type Ray = readonly [P, P, P, P]
/** A fin hung on a few guide rays; `n` rays are drawn, `root` is how far out the colour of its root reaches,
 *  `open` how far out its two sides start to carry an outline. */
type Fan = { guides: readonly Ray[]; n: number; root: number; open?: readonly [number, number] }

const r1 = (v: number) => Math.round(v * 10) / 10
const pt = (p: P) => `${r1(p[0])} ${r1(p[1])}`
const at = (a: P, b: P, t: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
const steps = (n: number, from = 0, to = 1) => Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n)
const run = (r: Ray) => `C${pt(r[1])} ${pt(r[2])} ${pt(r[3])}`
/** The first `t` of a ray. */
function upTo([a, b, c, d]: Ray, t: number): Ray {
  const [ab, bc, cd] = [at(a, b, t), at(b, c, t), at(c, d, t)]
  const [abc, bcd] = [at(ab, bc, t), at(bc, cd, t)]
  return [a, ab, abc, at(abc, bcd, t)]
}
const back = ([a, b, c, d]: Ray): Ray => [d, c, b, a]
/** The stretch of a ray between two points of the way. */
const cut = (r: Ray, from: number, to: number): Ray => back(upTo(back(upTo(r, to)), 1 - from / to))
/** A smooth run through the points; the first is where the pen already is. `loop` closes it on itself. */
const through = (ps: readonly P[], loop = false) => {
  const get = (i: number) => (loop ? ps[(i + ps.length) % ps.length]! : ps[Math.min(ps.length - 1, Math.max(0, i))]!)
  return steps(ps.length - (loop ? 1 : 2), 0, ps.length - (loop ? 1 : 2)).map((i) => {
    const [a, b, c, d] = [get(i - 1), get(i), get(i + 1), get(i + 2)]
    return run([b, [b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6], [c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6], c])
  }).join(' ')
}
const blob = (ps: readonly P[]) => `M${pt(ps[0]!)} ${through(ps, true)} Z`

/** The ray at `u` (0..1) across the fin, gliding from guide to guide. */
function ray({ guides: g }: Fan, u: number): Ray {
  const i = Math.min(g.length - 2, Math.floor(u * (g.length - 1)))
  const t = u * (g.length - 1) - i
  const [a, b, c, d] = [g[i - 1] ?? g[i]!, g[i]!, g[i + 1]!, g[i + 2] ?? g[i + 1]!]
  const w = [-t / 2 + t * t - (t * t * t) / 2, 1 - 2.5 * t * t + 1.5 * t * t * t, t / 2 + 2 * t * t - 1.5 * t * t * t, (t * t * t - t * t) / 2] as const
  const p = (j: 0 | 1 | 2 | 3): P => [0, 1].map((k) => a[j][k]! * w[0] + b[j][k]! * w[1] + c[j][k]! * w[2] + d[j][k]! * w[3]) as unknown as P
  return [p(0), p(1), p(2), p(3)]
}
/** The hem: soft, a shallow dip every other ray, the two corners rounded. */
const hem = (f: Fan) => {
  const tip = (u: number, t: number) => upTo(ray(f, u), t)[3]
  return [tip(0, 0.91), tip(0.02, 0.952), tip(0.055, 0.98), ...steps(f.n).slice(1, -1).map((u, i) => tip(u, i % 2 ? 0.988 : 1)), tip(0.945, 0.98), tip(0.98, 0.952), tip(1, 0.91)]
}
const outline = (f: Fan, [a, z]: readonly [number, number] = [0.001, 0.001]) => {
  const [first, last] = [cut(ray(f, 0), a, 0.91), cut(ray(f, 1), z, 0.91)]
  return `M${pt(first[0])} ${run(first)} ${through(hem(f))} ${run(back(last))}`
}
/** The colour at the root: one clear shape with a soft, uneven border. */
const rooted = (f: Fan) => {
  const edge = steps(4).map((u, i) => upTo(ray(f, u), f.root * [1, 1.14, 1, 1.16, 1][i]!)[3])
  return `M${pt(ray(f, 0)[0])} ${run(upTo(ray(f, 0), f.root))} ${through(edge)} ${run(back(upTo(ray(f, 1), f.root)))} Z`
}
const rayLines = (f: Fan, from: number, to: number) =>
  steps(f.n).slice(1, -1).map((u) => cut(ray(f, u), from, to)).map((r) => `M${pt(r[0])} ${run(r)}`).join(' ')
/** The calico's dashes along a few rays. */
const streaks = (f: Fan) =>
  [[0.14, 0.56, 0.2], [0.3, 0.74, 0.08], [0.46, 0.46, 0.14], [0.64, 0.7, 0.18], [0.84, 0.5, 0.1]].map(([u, t, l]) => cut(ray(f, u!), t!, t! + l!)).map((r) => `M${pt(r[0])} ${run(r)}`).join(' ')
function fin(f: Fan, K: Palette, { far = false, width = 1.6 } = {}): Layer[] {
  return [
    part(`${outline(f)} Z`, far ? K.finFar : K.fin),
    stroke(rayLines(f, 0.2, 0.9), K.ray, 0.7),
    part(rooted(f), K.root, K.root, 0.6),
    stroke(rayLines(f, 0.12, f.root * 0.92), K.rootRay, 0.7),
    ...(K.freckle && !far ? [stroke(streaks(f), K.freckle, 1.2)] : []),
    stroke(outline(f, f.open), K.line, width),
  ]
}

const TAIL_UP: Fan = { guides: [
  [[70, 39.6], [57, 27.4], [38, 23.4], [19, 33]], [[70, 43], [58, 35], [36, 33], [12, 45]], [[70, 45], [59, 42], [40, 44], [18.6, 57]], [[70, 47], [61, 47], [52, 50], [42, 56]],
], n: 10, root: 0.36, open: [0.001, 0.42] }
const TAIL_LOW: Fan = { guides: [
  [[70, 45], [62, 46], [52, 50], [42, 56]], [[70, 48], [61, 53], [43, 59], [30, 70]], [[71, 50], [66, 60], [54, 73], [39.6, 83.4]], [[72, 52], [72, 64], [67, 77], [59, 84]],
], n: 10, root: 0.36, open: [0.42, 0.001] }
const FAR_UP: Fan = { guides: [[[70.6, 37.4], [59, 23], [43, 16], [28, 21]], [[70, 42], [59, 29], [40, 24], [21, 30]], [[70, 44], [59, 36], [42, 32], [21, 40]]], n: 6, root: 0.3 }
const FAR_LOW: Fan = { guides: [[[71, 48], [69, 60], [62, 76], [53, 86]], [[72, 50], [74, 63], [70, 77], [63, 86]], [[73, 51], [78, 63], [76, 73], [71, 81]]], n: 6, root: 0.3 }
const DORSAL: Fan = { guides: [
  [[105, 22], [102, 13], [96, 6], [87, 3.6]], [[96, 22], [90, 14], [82, 9], [73, 9]], [[87, 25], [81, 19], [74, 16], [67, 17]], [[76, 33], [72, 28], [69, 26], [66, 26]],
], n: 10, root: 0.5 }
/** Skin under the dorsal's joint, hidden in the body at rest: no gap opens when the fin stands up. */
const DORSAL_ROOT = 'M105 22 L96 22 L87 25 L76 33 L84 48 L102 46 Z'
const ANAL: Fan = { guides: [[[88, 76], [88, 83], [84, 89], [78, 93]], [[83, 74], [82, 81], [78, 85], [72, 88]], [[79, 71], [78, 76], [75, 79], [71, 81]]], n: 6, root: 0.4 }
const VENTRAL: Fan = { guides: [[[104, 74], [106, 87], [101, 95], [93, 98]], [[99.6, 74], [100, 86], [93, 92], [87, 93]], [[95, 74], [95, 83], [91, 87], [87, 87.4]]], n: 6, root: 0.52 }
const FAR_VENTRAL: Fan = { guides: [[[112, 72], [115, 85], [111, 93], [104, 96]], [[108, 73], [109, 85], [105, 91], [98, 93]], [[104, 74], [104, 84], [101, 88], [97, 90]]], n: 5, root: 0.54 }
const PECTORAL: Fan = { guides: [[[111, 61], [105, 58], [97, 58], [91, 62]], [[111.6, 63], [105, 64], [98, 67], [93, 72]], [[111.6, 65], [108, 69], [104, 73], [100, 76]]], n: 7, root: 0.42 }

/** The outline in runs, from the top of the back round by the snout and the belly to the tail stock. */
const HEAD = 'C108 20 117.4 22.6 125 27.2 C132 31.4 138 35.8 141.8 40 C144.6 40.6 146.4 42.6 146.4 45 C146.4 46.4 145.4 47.2 144.2 47.4'
const JAW = 'C146.2 47.8 147 49.6 146.4 51.6 C145.4 54.6 143 57 139.6 59.4'
const BELLY = 'C133 65.4 124.6 72.4 116.4 76.6 C107.6 81 97 81.8 88.4 78 C79.6 74 73.4 66.6 69.4 57.4'
const BACK = 'C76.4 28.4 85.6 20 99 20'
/** Traced from a live telescope in side view: an egg, 0.73 as deep as long, roundest under the pelvic fins; a short blunt face and a small mouth. */
const BODY = `M99 20 ${HEAD} ${JAW} ${BELLY} C67.4 54 66.4 51 66.4 47.6 C66.4 44.4 67.4 41 69.4 37.6 ${BACK} Z`

/** The saddle, the head's cap with the gill cover: big calm patches. */
const SADDLE: P[] = [[102, 14], [104, 22], [101.6, 28.6], [97, 32.4], [96.6, 38], [98.4, 43.4], [95.4, 48.6], [90.6, 50.4], [89.4, 55.4], [86, 60], [80.8, 60.4], [77.4, 65], [72, 70], [60, 62], [58, 40], [72, 20]]
const CAP: P[] = [[113, 16], [113.8, 26], [110.8, 33], [107.4, 41], [107.6, 49.6], [110.4, 56.4], [114.8, 60], [119.4, 58.6], [120.4, 53], [123, 47], [130, 44], [135, 42.4], [138, 38.4], [146, 34], [138, 20], [124, 12]]
const BACK_TONE = 'M62 30 L62 42 C70 38.6 78 32.6 87 29.4 C96 26.4 105 26.2 113 28.2 C121 30.2 128 33.6 133.4 38 L144 38 L132 10 L82 10 Z'
const BELLY_TONE = 'M141 58.4 C133 63.4 123 70.4 110 72.4 C98 74 85 70.4 76 61 L72 84 L122 90 L144 62 Z'

/** Scale marks, on the flank only. */
const SCALES = steps(12).flatMap((_, row) => steps(12).flatMap((__, i) => {
  const [x, y] = [74 + i * 4 + (row % 2) * 2, 31 + row * 3.1]
  return ((x - 89) / 16.5) ** 2 + ((y - 49) / 19) ** 2 < 1 ? [`M${r1(x)} ${r1(y - 1.35)}a1.35 1.35 0 0 0 0 2.7`] : []
})).join(' ')

/** The calico's blotches: x, y and size. */
const FRECKLES = [
  [78, 40, 1.5], [83, 34.4, 1], [86.6, 43, 2], [91, 28.4, 1.6], [93, 37, 1], [78.4, 50, 1], [84, 54, 1.6], [96.4, 56, 1.4], [101, 46.6, 1.7], [92.4, 64.6, 1.1], [104, 30, 1.2],
  [112, 27, 1.5], [120, 28.6, 0.9], [113.4, 41, 1.2], [111.6, 52.6, 1], [133.4, 58, 1.2], [123.6, 62.6, 0.9], [105, 71, 1.2],
].map(([x, y, r], i) => blob(steps(5).map((_, k): P => {
  const [a, q] = [(k * Math.PI) / 3 + i, r! * (1.1 + 0.26 * Math.sin(i * 2.1 + k * 1.9))]
  return [x! + Math.cos(a) * q * 1.25, y! + Math.sin(a) * q]
}))).join(' ')

const disc = (x: number, y: number, r: number) => `M${r1(x - r)} ${y} A${r} ${r} 0 1 0 ${r1(x + r)} ${y} A${r} ${r} 0 1 0 ${r1(x - r)} ${y} Z`
/** The near eye's dome, back to front: skin, its shade, the outline, the iris; `eyes` sits on top. */
const dome = (K: Palette): Layer[] => [
  part(disc(125.6, 43.4, 10), K.patch),
  { d: 'M116 46.4 A10 10 0 0 0 135.2 46.4 A11.8 11.8 0 0 1 116 46.4 Z', fill: K.patchDeep },
  stroke(disc(125.6, 43.4, 10), K.line, 1.3),
  part(disc(126.8, 43.2, 7), K.iris),
]

/**
 * Kinguio — the telescope goldfish (kinguio telescópio) with a fantail: an egg of a body, big calm patches, an eye out
 * on its dome and a soft double tail, two lobes near and a hint of the far pair behind.
 */
const make = (K: Palette): FishArt => ({
  body: BODY,
  headEnd: 108,
  tailPivot: [68, 47],
  tail: [...fin(FAR_UP, K, { far: true }), ...fin(FAR_LOW, K, { far: true }), ...fin(TAIL_LOW, K), ...fin(TAIL_UP, K)],
  fins: [
    { name: 'dorsal', pivot: [104, 22], under: true, layers: [{ d: DORSAL_ROOT, fill: K.root }, ...fin(DORSAL, K)] },
    { name: 'ventral', pivot: [109, 77], under: true, layers: fin(FAR_VENTRAL, K, { far: true }) },
    { name: 'ventral', pivot: [100, 79], under: true, layers: fin(VENTRAL, K) },
    { name: 'pectoral', pivot: [111, 63], layers: fin(PECTORAL, K, { width: 1.4 }) },
    {
      name: 'jaw',
      pivot: [139.6, 57],
      layers: [part(`M139 49.4 L144.2 47.8 ${JAW} C138.4 57.6 138.4 52 139 49.4 Z`, K.base), stroke(`M144.2 47.4 ${JAW}`, K.line, 1.7)],
    },
  ],
  layers: [
    ...fin(ANAL, K),
    part(BODY, K.base),
    shade(blob(SADDLE), K.patch),
    shade(blob(CAP), K.patch),
    shade(BACK_TONE, K.tone),
    shade(BELLY_TONE, K.belly),
    ...(K.freckle ? [shade(FRECKLES, K.freckle)] : []),
    { ...stroke(SCALES, K.tone, 0.7), clip: true },
    stroke('M69.4 57.4 C67.4 54 66.4 51 66.4 47.6 C66.4 44.4 67.4 41 69.4 37.6', K.patch),
    stroke('M110.4 34 C104.8 43 105 55.4 111 64.4', K.gill, 1.3),
    shade('M140 48.2 C140.6 46 142.4 44.4 145.4 43.8 L150 45 L144.2 47.4 Z', K.lip),
    stroke(`M99 20 ${HEAD} ${JAW} ${BELLY} M68.4 39.2 L69.4 37.6 ${BACK}`, K.line, 1.7),
    part('M140.4 48.6 C141.6 48.4 143 48 144.2 47.4 C144.8 50 143.6 53 140.6 53.6 Z', K.gape),
    stroke('M144.2 47.4 C143 48.1 141.6 48.6 139.8 48.6', K.line, 1.2),
    ...dome(K),
    dots([[140.6, 42.6, 0.7]], K.line),
  ],
  eyes: [{ cx: 127, cy: 43.2, r: 5.7 }],
})

export const goldfish = make(RED_WHITE)

/** The first is the default. */
export const goldfishColours: readonly Colour[] = [
  { id: 'vermelho', name: 'Vermelho e branco', art: () => make(RED_WHITE) },
  { id: 'laranja', name: 'Laranja', art: () => make(ORANGE) },
  { id: 'preto', name: 'Telescópio preto', art: () => make(BLACK) },
  { id: 'calico', name: 'Cálico', art: () => make(CALICO) },
]

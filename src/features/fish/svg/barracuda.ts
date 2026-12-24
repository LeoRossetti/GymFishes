import { dots, part, shade, stroke } from './helpers'
import type { FishArt, Layer } from './types'

const B = {
  back: '#30444F',
  backScale: '#4F6876',
  steel: '#AFC1CD',
  steelScale: '#D3DEE6',
  sheen: '#FFFFFF',
  flank: '#DCE5EB',
  flankScale: '#BDCBD5',
  belly: '#FBFDFE',
  plate: '#8399A7',
  crease: '#4C616F',
  preop: '#9DB1BE',
  ink: '#10171C',
  fin: '#1D2A33',
  finRay: '#4B6070',
  pec: '#5B7382',
  web: '#8FA6B4',
  pecRay: '#30444F',
  pale: '#F1F6F9',
  mouth: '#1C1015',
  gum: '#8A3040',
  tooth: '#FFFFFF',
  iris: '#E3B23C',
  line: '#0B1217',
}

type P = readonly [number, number]
const r2 = (v: number) => Math.round(v * 100) / 100
const pt = (p: P) => `${r2(p[0])} ${r2(p[1])}`

/** A smooth curve through the points (Catmull-Rom), continuing from the first one; `ring` closes on itself. */
function thru(p: readonly P[], ring = false): string {
  const n = p.length
  const g = (i: number) => (ring ? p[(i + n) % n]! : p[Math.min(n - 1, Math.max(0, i))]!)
  let d = ''
  for (let i = 0; i < (ring ? n : n - 1); i++) {
    const [a, b, c, e] = [g(i - 1), g(i), g(i + 1), g(i + 2)]
    d += ` C${pt([b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6])} ${pt([c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6])} ${pt(c)}`
  }
  return d
}
const line = (p: readonly P[]) => `M${pt(p[0]!)}${thru(p)}`
/** A tone: its drawn edge, then straight on through `corners`, out of sight past the body's clip. */
const loop = (edge: readonly P[], corners: readonly P[] = []) => `${line(edge)}${corners.map((p) => ` L${pt(p)}`).join('')} Z`

/**
 * Traced from a live fish hanging in open water, side on (Commons, "Sphyraenidae - Sphyraena barracuda"): 5.5 long
 * to deep, drawn 10% deeper so it holds at tube size; the head a third of it, a flat-topped wedge; the stalk before
 * the tail half the body's depth. The lower jaw is not in the outline: it hangs in `fins`, over the open mouth.
 */
const TOP: P[] = [[33, 43.3], [41, 41.9], [48, 39.9], [55, 38], [62, 37.1], [74, 36.7], [88, 36.6], [98, 36.7], [108, 37.3], [118, 38.5], [127, 40], [135, 41.9], [142, 44], [148, 45.8], [152.2, 46.9], [154.6, 47.9], [155, 49], [153.6, 49.6]]
const BOTTOM: P[] = [[132.6, 60.85], [127, 62], [118, 62.9], [108, 63.3], [98, 63.5], [88, 63.6], [74, 63.6], [62, 63.2], [55, 62], [48, 60.1], [41, 58.1], [33, 56.7]]
const MOUTH: P[] = [[153.6, 49.6], [154.5, 50.6], [153.6, 52.6], [151.8, 54.8], [146, 57.2], [140, 59], [132.6, 60.85]]
const BODY = `M${pt(TOP[0]!)}${thru(TOP)}${thru(MOUTH)}${thru(BOTTOM)} L33.8 55 C29 54 27 52 27 50 C27 48 29 46 33.8 45 Z`

const cut = (edge: readonly P[], x: number) => {
  const e = edge[0]![0] < edge[1]![0] ? edge : [...edge].reverse()
  const i = Math.max(1, e.findIndex((p) => p[0] >= x))
  const [a, b] = [e[i - 1]!, e[i]!]
  return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0])
}
/** The point at `x`, `f` of the way down the body (0 back, 1 belly); and back again. */
const at = (x: number, f: number): P => [x, cut(TOP, x) + (cut(BOTTOM, x) - cut(TOP, x)) * f]
const depth = ([x, y]: P) => (y - cut(TOP, x)) / (cut(BOTTOM, x) - cut(TOP, x))

/** The dark back, its lower edge running from the tail to the brow; the bars hang from it, no two alike. */
const BACK: P[] = [at(33, 0.04), at(42, 0.16), at(54, 0.21), at(66, 0.23), at(80, 0.22), at(94, 0.23), at(106, 0.21), at(114, 0.2), [122, 42.9], [128, 43.2], [132, 43], [136.4, 44.6], [141, 46.6], [146, 47.6], [156, 48.4]]
const ENDS = [0.45, 0.49, 0.43, 0.5, 0.46, 0.51, 0.44, 0.48, 0.5, 0.45, 0.49, 0.46, 0.47, 0.44]
const FAT = [0.8, 1.15, 1, 1.1, 0.85, 1.2, 1, 0.9, 1.1, 1, 0.95, 0.9, 0.8, 0.7]
const barAt = (i: number) => 107 - i * 5.3
const BARS = ENDS.map((end, i) => {
  const [x, w] = [barAt(i), FAT[i]!]
  return loop([at(x - 3.6, 0.1), at(x - 2.5 * w, 0.24), at(x - 1.7 * w, end - 0.13), at(x - 1.2 * w, end - 0.03), at(x + 0.2, end), at(x + 1.5 * w, end - 0.03), at(x + 1.7 * w, end - 0.12), at(x + 0.9 * w, 0.25), at(x + 0.4, 0.1)])
}).join(' ')
/** Polished silver catching the light: the gaps between the bars are white, each down to a different rounded foot. */
const GLINTS = ENDS.slice(1).map((_, i) => {
  const [a, b] = [barAt(i + 1), barAt(i)]
  const low = 0.4 - [0.04, 0, 0.07, 0.02, 0.05][i % 5]!
  return loop([at(a - 1, 0.1), at(a + 0.6, low), at(a + 2.6, low), at(b - 0.6, low - 0.09), at(b - 2, 0.1)])
}).join(' ')

/** One crescent per scale, in staggered rows that touch; its tone comes from where it falls. */
const SCALES = Array.from({ length: 12 }, (_, row) => 38.9 + row * 2.3).flatMap((y, row) =>
  Array.from({ length: 29 }, (_, k): P => [33 + (row % 2) * 1.4 + k * 2.8, y]).filter((p) => p[0] < 111.4 && p[1] > cut(TOP, p[0]) + 1.9),
)
const arcs = (from: number, to: number) =>
  SCALES.filter((p) => depth(p) >= from && depth(p) < to).map(([x, y]) => `M${pt([x, y - 1.2])} a1.2 1.2 0 0 0 0 2.4`).join(' ')

/** Ink on wet paper: a lumpy blotch, a different one for each `seed`, leaning `tilt`. */
const LUMPS = [1, 0.9, 1.08, 0.84, 1, 1.14, 0.9, 1.05, 0.82, 1.1, 0.95]
function ink([x, y]: P, rx: number, ry: number, seed: number, tilt = 0): string {
  const p = Array.from({ length: 8 }, (_, i): P => {
    const a = (i / 8) * Math.PI * 2
    const k = LUMPS[(i * 2 + seed) % 11]!
    return [x + Math.cos(a) * rx * k - Math.sin(a) * ry * tilt, y + Math.sin(a) * ry * k]
  })
  return `M${pt(p[0]!)}${thru(p, true)} Z`
}
const BLOTCHES = [
  ink(at(48.6, 0.62), 2.6, 3.4, 0, 0.15), ink(at(52.6, 0.78), 0.7, 0.8, 4), ink(at(60.6, 0.71), 1.5, 2, 3, 0.4), ink(at(66.4, 0.63), 0.75, 0.9, 5),
  ink(at(75.4, 0.72), 1.9, 1.5, 8, -0.3), ink(at(79.6, 0.67), 0.55, 0.6, 2), ink(at(90, 0.69), 1.3, 1.7, 6, 0.4), ink(at(40, 0.69), 1.4, 1.4, 9), ink([30.6, 47.4], 1.2, 2.3, 1, -0.2), ink([29.6, 53.8], 1.4, 1.1, 6),
].join(' ')

/** The tail: two swept lobes; between the ray tips of a fin's rear edge the membrane dips `dip` toward its base. */
const T_UP: P[] = [[41, 41.9], [33, 43.3], [28.4, 42.9], [23.2, 39.5], [17, 33.6], [10.6, 27.6], [4, 22.6]]
const T_DOWN: P[] = [[4.4, 77.6], [10.8, 72.4], [17.2, 66.4], [23.4, 60.5], [28.6, 57.1], [33, 56.7], [41, 58.1]]
const T_REAR: P[] = [[4, 22.6], [6.8, 28.6], [9.2, 33.8], [11, 38.6], [11.8, 43], [12.2, 47], [14.6, 50], [12.2, 53], [11.8, 57], [11, 61.6], [9.4, 66.4], [7, 71.6], [4.4, 77.6]]
const ragged = (p: readonly P[], dip: number, base: P) =>
  p.slice(1).map((b, i) => {
    const m: P = [(p[i]![0] + b[0]) / 2, (p[i]![1] + b[1]) / 2]
    const k = dip / Math.hypot(base[0] - m[0], base[1] - m[1])
    return ` Q${pt([m[0] + (base[0] - m[0]) * k, m[1] + (base[1] - m[1]) * k])} ${pt(b)}`
  }).join('')
const TAIL = `${line(T_UP)}${ragged(T_REAR, 1.2, [30, 50])}${thru(T_DOWN)} Z`
const fan = (from: readonly P[], to: readonly P[], reach: number) =>
  to.map((t, i) => {
    const f = from[Math.min(i, from.length - 1)]!
    return `M${pt(f)} L${pt([f[0] + (t[0] - f[0]) * reach, f[1] + (t[1] - f[1]) * reach])}`
  }).join(' ')

const D1: P[] = [[90, 24.2], [85.8, 25.8], [82.4, 28.4], [80.4, 31.6], [80, 34.8]]
const D2: P[] = [[43.6, 26.6], [43.2, 30.6], [42.2, 34], [41, 37.2], [38.6, 40]]
const A2: P[] = [[42.6, 73.6], [42.4, 69.8], [41.6, 66.4], [40.4, 63.4], [38, 60.4]]
const PEC: P[] = [[94.4, 48.4], [96.2, 51], [99, 53.4], [102.4, 55.2], [106, 56.2]]
const PECTORAL = `M114.4 50.4 C108 48.2 101 47.4 ${pt(PEC[0]!)}${ragged(PEC, 0.6, [113, 52])} C109 56.2 112 55 114.4 53.6 C115.2 52.6 115.2 51.2 114.4 50.4 Z`
const PEL: P[] = [[100.6, 74.4], [97.6, 73.8], [95.2, 71.8], [93.8, 69], [94.4, 66]]

/** The upper jaw's long bony plate, its rounded end below the eye: its lower edge is the mouth. */
const PLATE_LOW: P[] = [[153.6, 49.6], [149, 50.4], [144, 52.2], [139.6, 54.7], [137.2, 55.9]]
const PLATE: P[] = [[137.2, 55.9], [135.2, 55.4], [134.9, 53.6], [137.2, 51.7], [141.6, 49.9], [147, 48.8], [152, 48.8]]
/** The lower jaw at rest: longer than the upper, blunt and heavy. Its rear end is belly white on belly white, right under the hinge, so no step shows when it drops. */
const HINGE: P = [133.8, 57.4]
const JAW_TOP: P[] = [[137.4, 56.3], [141, 55.7], [146, 54.1], [151, 52.2], [154.4, 51], [156, 49.8], [157.5, 49.9], [158.1, 51.4], [157.2, 53.6]]
const JAW_LOW: P[] = [[157.2, 53.6], [153.6, 55.6], [148.4, 57.4], [141, 59.35], [134, 60.55]]
/** Fangs: [x, y of the root, half its width, length, lean]. Upper ones hang, lower ones stand (negative). */
const fangs = (list: readonly (readonly [number, number, number, number, number])[]) =>
  list.map(([x, y, w, h, lean]) => `M${pt([x - w, y])} L${pt([x + lean, y + h])} L${pt([x + w, y])} Z`).join(' ')

const DORSAL2 = `M62 39 C57 34.4 50 29 ${pt(D2[0]!)}${ragged(D2, 0.9, [58, 38])} L42 46 Z`
const ANAL = `M61 61 C56 65.6 49.6 71 ${pt(A2[0]!)}${ragged(A2, 0.9, [57, 62])} L41 54 Z`
const REAR_FINS: Layer[] = [
  part(DORSAL2, B.fin),
  stroke(fan([[58, 38.6], [55, 39.2], [52, 40], [49, 41]], D2.slice(1), 0.88), B.finRay, 0.7),
  part('M43.6 26.6 C47 28 50.2 29.8 52.8 31.8 C50.4 31.6 48.8 32.8 47 32.2 C45.8 31.8 45 32.4 43 32 Z', B.pale),
  stroke(DORSAL2, B.line, 1.4),
  part(ANAL, B.fin),
  stroke(fan([[57, 61.4], [54, 61], [51, 60.2], [48, 59.2]], A2.slice(1), 0.88), B.finRay, 0.7),
  part('M42.6 73.6 C46.4 71.8 49.4 70 51.8 68 C49.4 68.4 47.8 67.4 46 68 C44.8 68.4 44 68 42.2 68.4 Z', B.pale),
  stroke(ANAL, B.line, 1.4),
]

/**
 * Great barracuda — a loaded spring. Gun-metal back with bars hanging from it like teeth, silver flank, white
 * belly, ink blotches low on the rear flank; the long wedge of a head with the underbite and the uneven fangs; the
 * black slash of the gill; two dorsals far apart; a black tail with a pale middle and white tips.
 */
export const barracuda: FishArt = {
  body: BODY,
  headEnd: 115,
  tailPivot: [32, 50],
  tail: [
    part(TAIL, B.flank),
    part(`M28.4 42.9 C21 37.4 14 30.6 7.4 25.4 L${pt(T_REAR[1]!)}${ragged(T_REAR.slice(1, 6), 1.2, [30, 50])} C15.6 47 19.6 45.4 28.4 42.9 Z`, B.fin),
    part(`M28.6 57.1 C21 62.6 14 69.4 7.6 74.8 L${pt(T_REAR[11]!)}${ragged(T_REAR.slice(7, 12).reverse(), 1.2, [30, 50])} C15.6 53 19.6 54.6 28.6 57.1 Z`, B.fin),
    stroke(fan([[27, 45.2], [26, 46.4], [25, 47.4], [24.6, 48.6]], T_REAR.slice(2, 6), 0.9), B.finRay, 0.7),
    stroke(fan([[24.6, 51.4], [25, 52.6], [26, 53.6], [27, 54.8]], T_REAR.slice(7, 11), 0.9), B.finRay, 0.7),
    part('M4 22.6 C7 24.8 9.8 27 12.4 29.4 C11 29.8 10.8 30.8 9.8 31 C9.4 31.2 9.4 32 8.6 32.2 C7.2 28.8 5.4 25.4 4 22.6 Z M4.4 77.6 C7.4 75.2 10.2 72.8 12.8 70.6 C11.4 70.2 11.2 69.2 10.2 69 C9.6 68.8 9.6 68 8.8 67.8 C7.6 71.2 5.8 74.8 4.4 77.6 Z', B.pale),
    stroke(TAIL, B.line, 1.6),
  ],
  fins: [
    {
      name: 'dorsal',
      pivot: [98.6, 37.4],
      under: true,
      layers: [
        part(`M99.6 38 C96.4 33 93 28.4 ${pt(D1[0]!)}${ragged(D1, 1.7, [96, 39])} L82.6 41 L98 42 Z`, B.pec, B.line, 1.3),
        stroke(fan([[96.4, 37.2], [93.6, 37.4], [90.6, 37.6], [87.6, 37.8]], D1.slice(1, 4), 0.96), B.line, 0.9),
      ],
    },
    {
      name: 'ventral',
      pivot: [107, 61.8],
      under: true,
      layers: [
        part(`M108.8 60 C107.4 65.4 104.6 70.4 ${pt(PEL[0]!)}${ragged(PEL, 0.8, [105, 62])} L98.6 60 Z`, B.pec, B.line, 1.3),
        stroke(fan([[105.4, 62.6], [104.2, 62.6], [103, 62.6]], PEL.slice(1, 4), 0.9), B.pecRay, 0.7),
      ],
    },
    {
      name: 'pectoral',
      pivot: [113.6, 52.4],
      layers: [
        part(PECTORAL, B.web),
        part(`M114.4 50.4 C108 48.2 101 47.4 ${pt(PEC[0]!)} C99.6 49.6 104.6 51.4 109 54.8 C111 55 112.8 54.4 114.4 53.6 Z`, B.pec),
        stroke(fan([[112.8, 51.4], [112.8, 52], [112.6, 52.6], [112.2, 53.2]], PEC.slice(1), 0.94), B.pecRay, 0.7),
        stroke(PECTORAL, B.line, 1.1),
      ],
    },
    {
      name: 'jaw',
      pivot: HINGE,
      layers: [
        part(fangs([[156.1, 50.2, 1, -2.9, -0.5]]), B.tooth, B.line, 0.3),
        part(fangs([[152.6, 51.9, 0.55, -2, 0], [149, 53.1, 0.6, -2.2, 0], [146.8, 54, 0.45, -1.6, 0], [144.4, 54.8, 0.5, -1.7, 0], [142.4, 55.4, 0.4, -1.3, 0]]), B.tooth),
        part(`M${pt(JAW_TOP[0]!)}${thru(JAW_TOP)}${thru(JAW_LOW)} L133.4 59.6 C132.4 59 132 58 132.2 56.8 Z`, B.belly),
        part('M156.6 52.8 C151.6 55 146 56.6 139.6 58.2 C145.6 57.6 151.4 56.4 154.8 54.8 Z', B.flankScale),
        stroke(`M139.4 56 ${thru(JAW_TOP.slice(1))}`, B.line, 0.9),
        stroke(line(JAW_LOW), B.line, 1.6),
        stroke('M154.4 51 C155 50.6 155.4 50 156 49.8 C156.6 49.6 157.2 49.6 157.5 49.9 C157.9 50.3 158.2 50.8 158.1 51.4 C158 52.2 157.7 53 157.2 53.6', B.line, 1.4),
        dots([[153.6, 53.1, 0.5], [151, 54, 0.45], [148.2, 54.9, 0.4]], B.ink),
      ],
    },
  ],
  layers: [
    ...REAR_FINS,
    part(BODY, B.flank),
    shade(loop([at(34, 0.04), at(40, 0.4), at(48, 0.53), at(60, 0.5), at(72, 0.54), at(84, 0.5), at(98, 0.54), at(110, 0.51), at(120, 0.58), at(128, 0.6), [135, 54]], [[160, 54], [160, 30], [30, 30]]), B.steel),
    shade(loop([at(34, 0.98), at(41, 0.78), at(52, 0.81), at(64, 0.77), at(78, 0.82), at(92, 0.77), at(106, 0.81), at(116, 0.76), at(125, 0.72), [131, 55.8], [137, 55.4]], [[160, 60], [160, 80], [30, 80]]), B.belly),
    shade(GLINTS, B.sheen),
    { ...stroke(arcs(0.4, 0.52), B.steelScale, 0.6), clip: true },
    { ...stroke(arcs(0.52, 0.78), B.flankScale, 0.55), clip: true },
    shade(BARS, B.back),
    shade(loop(BACK, [[160, 30], [20, 30]]), B.back),
    { ...stroke(arcs(0, 0.19), B.backScale, 0.55), clip: true },
    part(BLOTCHES, B.ink),
    // mouth: the dark inside, the gum, the upper fangs, then the bony plate over their roots
    shade(loop(PLATE_LOW, [[134, 60.6], [146, 59], [156, 55], [156, 49.6]]), B.mouth),
    shade('M137.4 57 C142 56.4 147 55 151.4 53 L150 55.6 C146 57.6 141 59 137 59.4 Z', B.gum),
    part(fangs([[152.5, 49.6, 0.8, 3, -0.3], [150.2, 50, 0.9, 3.7, -0.3], [147.8, 50.7, 0.45, 1.3, 0], [145.7, 51.4, 0.8, 3, -0.1], [143.4, 52.4, 0.5, 1.5, 0], [141.7, 53.3, 0.55, 1.7, 0], [140, 54.2, 0.4, 1, 0]]), B.tooth),
    part(`M${pt(PLATE_LOW[0]!)}${thru(PLATE_LOW)}${thru(PLATE)} Z`, B.plate),
    stroke(line(PLATE), B.crease, 0.8),
    // head: the black slash of the gill, thin toward the throat; nostril; the staring eye cut by its brow
    part('M118.8 41.2 C113.8 43.2 112.4 47.4 113.2 51.4 C113.9 55.4 117 59.8 122.4 62.4 C118.4 59 115.9 55 115.1 51.2 C114.4 47.6 115 44.2 118.8 41.2 Z', B.ink),
    shade('M121.6 43.2 C117.6 44.6 116.2 47.8 116.7 51.2 C117.3 54.4 119 57 121.4 59 C119.8 56 118.8 53.2 118.6 50.6 C118.4 47.8 119.2 45.2 121.6 43.2 Z', B.belly),
    stroke('M127.2 47 C124.8 50.4 125 55 127.8 58.2', B.preop, 0.8),
    dots([[143.6, 47.9, 0.5]], B.line),
    part('M131.2 47.7 A4.4 4.4 0 1 0 140 47.7 A4.4 4.4 0 1 0 131.2 47.7 Z', B.steelScale),
    dots([[135.6, 47.7, 3.7]], B.ink),
    dots([[135.6, 47.7, 3]], B.iris),
    part('M126.4 43 C130 42.4 133.2 43 136 44.1 C139 45.3 141 46.6 143.4 47 C142 47.4 140.6 47.3 139.6 46.8 C138 46 137 45.4 135.6 44.9 C132.8 43.9 130 43.6 126.4 43 Z', B.line),
    stroke(line(TOP), B.line, 1.6),
    stroke(line([[134.8, 60.4], ...BOTTOM]), B.line, 1.6),
  ],
  eyes: [{ cx: 135.6, cy: 47.7, r: 2.4 }],
}

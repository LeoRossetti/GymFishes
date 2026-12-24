import { dots, part, shade, stroke } from './helpers'
import type { Colour, FishArt, Layer } from './types'

/** Amphiprion ocellaris: orange with pearl bands and black margins. */
const LARANJA = {
  body: '#F4690F',
  back: '#CC4207',
  flank: '#E4560A',
  belly: '#FC8019',
  face: '#FF8517',
  crown: '#F1700D',
  snout: '#FF9A2B',
  scale: '#D9500A',
  scaleBack: '#AE3505',
  fin: '#FF9F2B',
  ray: '#DB5A0B',
  band: '#F7FBFB',
  bandScale: '#D5E4EB',
  edge: '#18100F',
  clear: 'rgba(222,240,250,0.5)',
  tick: 'rgba(255,255,255,0.7)',
  lip: '#FFB04C',
  mouth: '#48120A',
  iris: '#FFC24D',
  orbit: '#D24C08',
  line: '#2B0F08',
  rim: '#18100F',
  tail: '#FF9F2B',
  spines: '#FF9F2B',
  tailBand: '#F7FBFB',
  axil: '#F4690F',
  axilEdge: '#D9500A',
  scaleBelly: '#D9500A',
}
type Palette = Readonly<Record<keyof typeof LARANJA, string>>
/** The black ocellaris of Darwin: warm black, pearl bands, a pale rim on every fin. */
const PRETO: Palette = {
  body: '#33272A',
  back: '#1F1719',
  flank: '#2A2023',
  belly: '#403134',
  face: '#3B2D2F',
  crown: '#2A2022',
  snout: '#554244',
  scale: '#473739',
  scaleBack: '#33282B',
  fin: '#33282B',
  ray: '#54444A',
  band: '#F7FBFB',
  bandScale: '#D5E4EB',
  edge: '#120C0E',
  clear: 'rgba(214,228,242,0.8)',
  tick: 'rgba(255,255,255,0.8)',
  lip: '#6E5757',
  mouth: '#0E0809',
  iris: '#B9762E',
  orbit: '#1A1214',
  line: '#0E090B',
  rim: '#171012',
  tail: '#33282B',
  spines: '#33282B',
  tailBand: '#F7FBFB',
  axil: '#2A2023',
  axilEdge: '#4A3A3D',
  scaleBelly: '#54444A',
}
/** The gold-stripe maroon (Premnas biaculeatus): wine red with golden bands. */
const MAROON: Palette = {
  body: '#A3152B',
  back: '#6E0E22',
  flank: '#8B1126',
  belly: '#BC2032',
  face: '#C3273A',
  crown: '#9C1A2D',
  snout: '#D9404A',
  scale: '#7E0F24',
  scaleBack: '#570A1B',
  fin: '#B01E30',
  ray: '#7C0F24',
  band: '#FFD65C',
  bandScale: '#EDB93C',
  edge: '#2A0710',
  clear: 'rgba(240,150,150,0.45)',
  tick: 'rgba(255,220,214,0.6)',
  lip: '#E8656A',
  mouth: '#2E060F',
  iris: '#F0A24A',
  orbit: '#6E0E22',
  line: '#26060E',
  rim: '#3F0915',
  tail: '#B01E30',
  spines: '#B01E30',
  tailBand: '#FFD65C',
  axil: '#A3152B',
  axilEdge: '#6E0E22',
  scaleBelly: '#97142A',
}
/** Amphiprion clarkii: a black flank between white bands, a golden face and belly, yellow fins. */
const CLARKII: Palette = {
  body: '#2B2226',
  back: '#1C1519',
  flank: '#241B1F',
  belly: '#F2A324',
  face: '#F6AE2C',
  crown: '#C97A17',
  snout: '#FFCB57',
  scale: '#3B3035',
  scaleBack: '#2E2429',
  fin: '#FFC936',
  ray: '#D8930F',
  band: '#F7FBFB',
  bandScale: '#D5E4EB',
  edge: '#120D10',
  clear: 'rgba(255,221,140,0.8)',
  tick: 'rgba(255,255,255,0.7)',
  lip: '#FFDC86',
  mouth: '#3A1A08',
  iris: '#E98F1E',
  orbit: '#7A4710',
  line: '#17100F',
  rim: '#D08C14',
  tail: '#FFD23C',
  spines: '#F0A324',
  tailBand: '#F7FBFB',
  axil: '#F2A324',
  axilEdge: '#8A5310',
  scaleBelly: '#DB8A14',
}

type P = readonly [number, number]
const r1 = (v: number) => Math.round(v * 10) / 10
const pt = (p: P) => `${r1(p[0])} ${r1(p[1])}`
const at = (a: P, b: P, t: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
const steps = (n: number, from = 0, to = 1) => Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n)

/** The point `u` (0 to 1) along a smooth curve through the points (Catmull-Rom). */
function along(ps: readonly P[], u: number): P {
  const k = Math.min(Math.floor(u * (ps.length - 1)), ps.length - 2)
  const t = u * (ps.length - 1) - k
  const [a, b] = [ps[k]!, ps[k + 1]!]
  const [p, q] = [ps[k - 1] ?? a, ps[k + 2] ?? b]
  const axis = (i: 0 | 1) =>
    a[i] + 0.5 * t * (b[i] - p[i] + t * (2 * p[i] - 5 * a[i] + 4 * b[i] - q[i] + t * (3 * (a[i] - b[i]) + q[i] - p[i])))
  return [axis(0), axis(1)]
}
/** The same curve as cubics; `open` leaves out the leading M. */
function through(ps: readonly P[], open = false): string {
  let d = open ? '' : `M${pt(ps[0]!)}`
  for (let i = 0; i + 1 < ps.length; i++) {
    const [a, b] = [ps[i]!, ps[i + 1]!]
    const [p, q] = [ps[i - 1] ?? a, ps[i + 2] ?? b]
    d += ` C${pt([a[0] + (b[0] - p[0]) / 6, a[1] + (b[1] - p[1]) / 6])} ${pt([b[0] - (q[0] - a[0]) / 6, b[1] - (q[1] - a[1]) / 6])} ${pt(b)}`
  }
  return d
}
/** Small bows from point to point, `k` of the step deep: scale edges along a tone, membranes between fin rays. */
const bows = (ps: readonly P[], k: number) =>
  ps.slice(1).map((q, i) => {
    const p = ps[i]!
    const m = at(p, q, 0.5)
    return ` Q${pt([m[0] - (q[1] - p[1]) * k, m[1] + (q[0] - p[0]) * k])} ${pt(q)}`
  }).join('')

/** A line with a width of its own at every point: the black edges of the bands. */
function ribbon(ps: readonly (readonly [number, number, number])[]): string {
  const side = (s: number) =>
    ps.map((p, i): P => {
      const [a, b] = [ps[i - 1] ?? p, ps[i + 1] ?? p]
      const k = (s * p[2]) / 2 / Math.hypot(b[0] - a[0], b[1] - a[1])
      return [p[0] - (b[1] - a[1]) * k, p[1] + (b[0] - a[0]) * k]
    })
  const back = side(-1).reverse()
  return `${through(side(1))} L${pt(back[0]!)}${through(back, true)} Z`
}

/** A fin: `n` rays from `base` to `tip`, bowed by `bow`, the membrane dipping between them; `rim` is the black margin's width at `u`. */
type Fan = { base: readonly P[]; tip: readonly P[]; n: number; bow: number; dip: number; rim: (u: number) => number; soft?: boolean }
const hump = (u: number) => Math.sin(Math.PI * Math.min(1, Math.max(0, u)))
/** The clear edge outside the black one, wider in the middle. */
const clear = (u: number) => 0.5 + 1.3 * hump(u)
function spot(f: Fan, u: number, t: number): P {
  const [a, b] = [along(f.base, u), along(f.tip, u)]
  const c: P = [(a[0] + b[0]) / 2 + (b[1] - a[1]) * f.bow, (a[1] + b[1]) / 2 - (b[0] - a[0]) * f.bow]
  return at(at(a, c, t), at(c, b, t), t)
}
/** `d` units in from the edge, along the ray. */
const inset = (f: Fan, u: number, d: number): P => {
  const [a, b] = [along(f.base, u), along(f.tip, u)]
  return spot(f, u, Math.max(0, 1 - d / Math.hypot(b[0] - a[0], b[1] - a[1])))
}
/** The fin's surface, ending `d` short of its edge. */
const sheet = (f: Fan, d: (u: number) => number, dip: number) =>
  `M${pt(spot(f, 0, 0))} L${pt(inset(f, 0, d(0)))}${bows(steps(f.n).map((u) => inset(f, u, d(u))), dip)} L${steps(8, 1, 0).map((u) => pt(spot(f, u, 0))).join(' L')} Z`
/** The flesh at the root, reaching out along the rays. */
const root = (f: Fan, t: number, k: number) =>
  `M${pt(spot(f, 0, 0))} L${pt(spot(f, 0, t))}${bows(steps(f.n).map((u) => spot(f, u, t)), k)} L${steps(8, 1, 0).map((u) => pt(spot(f, u, 0))).join(' L')} Z`
/** Spines run straight; soft rays fork on the way out. */
const fan = (f: Fan, from: number) =>
  steps(f.n).slice(1, -1).map((u) => {
    const end = f.rim(u) + clear(u) + 0.8
    if (!f.soft) return `M${pt(spot(f, u, from))} L${pt(inset(f, u, end))}`
    const [w, mid] = [0.2 / f.n, pt(spot(f, u, 0.6))]
    return `M${pt(spot(f, u, from))} L${mid} L${pt(inset(f, u - w, end))} M${mid} L${pt(inset(f, u + w, end))}`
  }).join(' ')
/** Clear edge with the ray tips in it, black margin, orange field with the margin's inner edge following the rays. */
const paddle = (f: Fan, C: Palette, field = C.fin): Layer[] => [
  { d: sheet(f, () => 0, f.dip), fill: C.clear },
  stroke(steps(f.n * 2).map((u) => `M${pt(inset(f, u, 0.2))} L${pt(inset(f, u, clear(u)))}`).join(' '), C.tick, 0.35),
  part(sheet(f, clear, f.dip), C.rim, C.rim, 0.9),
  { d: sheet(f, (u) => clear(u) + f.rim(u), 0.24), fill: field },
]

const SPINES: Fan = {
  base: [[118.6, 21], [111, 22], [103, 22], [95, 22.6], [89.6, 23.4]],
  tip: [[113.8, 9], [109.8, 4.8], [102.6, 3.2], [95.4, 5], [90.6, 10.6], [89.4, 15]],
  n: 9, bow: -0.05, dip: 0.2, rim: (u) => 0.9 + 1.2 * hump(u),
}
const SOFT: Fan = {
  base: [[79, 27], [72, 31], [65, 36], [58, 41], [52, 45], [49, 47]],
  tip: [[78.4, 16.4], [70, 11.6], [59.6, 10.8], [49.8, 15.4], [43.2, 24], [42.4, 34]],
  n: 15, bow: -0.05, dip: 0.12, rim: (u) => 0.9 + 1.9 * hump(u),
}
const ANAL: Fan = {
  base: [[79, 65], [72, 61], [65, 57], [58, 53.4], [52, 51], [49, 50]],
  tip: [[78, 70.6], [70.4, 75.8], [61.4, 78], [52, 76], [45, 70], [42.6, 61.6]],
  n: 14, bow: 0.05, dip: -0.12, rim: (u) => 0.9 + 1.9 * hump(u),
}
const TAIL: Fan = {
  base: [[44, 40], [42, 43], [41, 48], [42, 53], [44, 56.6]],
  tip: [[33.6, 33.8], [25.6, 29.8], [16.8, 28.2], [9.4, 31.4], [5, 38.8], [3.4, 47.6], [4.8, 56.6], [9.2, 64.2], [16.8, 68], [25.4, 66.6], [33.2, 62.2]],
  n: 20, bow: 0, dip: 0.08, rim: (u) => 0.8 + 1.9 * hump(u), soft: true,
}
const PECTORAL: Fan = {
  base: [[114, 50.4], [116.6, 53.6], [117.6, 57.6], [116.8, 61.6], [114.6, 65]],
  tip: [[110, 43.8], [103.2, 40.6], [95.4, 41.4], [89.4, 46.4], [86.6, 54], [87.4, 62.4], [91.6, 69.6], [98.6, 73.8], [106.4, 74], [111.8, 70.6]],
  n: 17, bow: 0.04, dip: 0.1, rim: (u) => 0.6 + 1.9 * hump(u ** 0.9), soft: true,
}
const VENTRAL: Fan = {
  base: [[118, 67], [114, 66.6], [110, 66.4], [105, 66.6]],
  tip: [[119.4, 77.6], [117, 86], [111.4, 91.4], [104.6, 91.6], [98.8, 86.4], [96.6, 78.6], [99, 71.6]],
  n: 11, bow: 0.04, dip: -0.1, rim: (u) => 0.7 + 2.3 * hump(u), soft: true,
}

const BACK: P[] = [[41, 36.6], [46.8, 35.6], [55, 31], [66, 25.8], [78, 21.8], [90, 19], [104, 17], [115, 17]]
const FOREHEAD: P[] = [[115, 17], [125, 19.6], [134.4, 23.2], [143, 27.4], [150.2, 32.4], [154.8, 38], [156.9, 42.4]]
const UPPER_LIP = 'C157.6 43.9 157.8 45.6 156.8 46.5'
const LOWER_LIP: P[] = [[156.6, 48.3], [158, 50], [157.4, 53.2], [155, 56.6], [152.7, 58.7], [150.4, 60.2]]
const CHIN: P[] = [[150.4, 60.2], [146, 62.6], [137, 66.6], [125.6, 70.6], [114, 72.4]]
const BELLY: P[] = [[114, 72.4], [102, 72.6], [90, 71.4], [78, 68.6], [66, 64.8], [55, 61], [46.4, 58.6], [41, 58.4]]
/** Traced from side photos laid on the art grid (Commons 17 and 0, iNat 5): 2.2 long to deep without the tail, highest under the first dorsal, a snub profile, the stalk two fifths of the depth. The lower lip is the jaw's. */
const BODY = `${through(BACK)}${through(FOREHEAD, true)} ${UPPER_LIP} L151.4 48.2 L151.6 54 L153 58.2 L150.4 60.2${through(CHIN, true)}${through(BELLY, true)} Z`

/** The band edges, from the back down: x, y and the black line's width there. */
const EDGES = {
  headFront: [[146.4, 27.4, 0.7], [140, 32.2, 0.8], [135, 37.4, 1], [132, 43.4, 1.3], [131.6, 49.6, 1.4], [133.4, 55.6, 1.2], [137.4, 60.4, 0.9], [144.6, 65, 0.7]],
  headRear: [[133.4, 20.6, 0.9], [127.8, 26.6, 1], [123.4, 32.6, 1.3], [120.9, 39.6, 1.9], [120.5, 46.4, 2.3], [121.8, 53, 2], [124.8, 59.4, 1.5], [129, 64.6, 1.1], [135, 70.4, 1]],
  midFront: [[89.4, 14, 1], [90.2, 19, 1.1], [91.6, 24, 1.2], [95, 28.6, 1.3], [100, 32, 1.4], [104.8, 35.4, 1.9], [107.4, 40, 2.6], [106.2, 45.2, 2.6], [101.8, 50.8, 1.9], [97.4, 56, 1.4], [96, 64, 1.2], [98, 76, 1.2]],
  midRear: [[78.4, 14, 0.9], [78.8, 20, 0.9], [79.8, 26, 1], [80.6, 34.6, 1.4], [81.4, 43, 1.7], [81, 51.6, 1.5], [79.8, 59.6, 1.1], [77.4, 71, 1]],
  tailFront: [[46, 33, 1.2], [47.6, 39.4, 1.5], [49.4, 45.4, 1.9], [49, 51.6, 1.7], [46.8, 56.6, 1.3], [45.6, 62, 1.1]],
} as const
type Edge = readonly (readonly [number, number, number])[]
const xy = (e: Edge): P[] => e.map(([x, y]) => [x, y])
const band = (front: Edge, rear: Edge) => {
  const back = xy(rear).reverse()
  return `${through(xy(front))} L${pt(back[0]!)}${through(back, true)} Z`
}
const BANDS = `${band(EDGES.headFront, EDGES.headRear)} ${band(EDGES.midFront, EDGES.midRear)} ${through(xy(EDGES.tailFront))} L28 64 L28 30 Z`
/** Where the head band's rear edge breaks up over the scales: a comb of short strokes. */
const COMB = steps(19, 0.34, 0.88).map((u, i) => {
  const [p, q] = [along(xy(EDGES.headRear), u), along(xy(EDGES.headRear), u + 0.01)]
  const k = (1.5 + ((i * 7) % 5) * 0.35) / Math.hypot(q[0] - p[0], q[1] - p[1])
  return `M${pt(p)} L${pt([p[0] - (q[1] - p[1]) * k, p[1] + (q[0] - p[0]) * k])}`
}).join(' ')
/** The orange of the tail fin: an egg set into the white of the last band. */
const EGG: Edge = [[24.2, 30.4, 0.5], [31, 35.2, 1.2], [35.6, 41.4, 1.7], [36.9, 48.2, 1.9], [35.4, 55.4, 1.6], [31.4, 61.6, 1.2], [25, 66.3, 0.5]]
/** Where the darker back ends, from the nape to the stalk. */
const DARK: P[] = [[139, 24], [122, 27], [108, 27.4], [94, 28], [80, 31.4], [66, 36], [54, 41], [44, 44]]
/** Where the lighter belly begins, from the chin to the stalk. */
const LIGHT: P[] = [[136, 60], [122, 64], [108, 66], [92, 64.6], [78, 61], [64, 57.4], [50, 54.4], [43, 53]]
/** The curve's other coordinate where `axis` is closest to `v`. */
const cross = (ps: readonly P[], axis: 0 | 1, v: number) =>
  steps(50).map((u) => along(ps, u)).reduce((a, b) => (Math.abs(b[axis] - v) < Math.abs(a[axis] - v) ? b : a))[axis ? 0 : 1]
/** One grid of small scale marks over the whole flank, each in a tone of what it lies on, clear of the black edges. */
const MARKS = steps(16).flatMap((_, row) => {
  const y = 20 + row * 2.75
  const at = [EDGES.tailFront, EDGES.midRear, EDGES.midFront, EDGES.headRear, EDGES.headFront].map((e) => cross(xy(e), 1, y))
  const egg = cross(xy(EGG), 1, y)
  return steps(26).flatMap((_, i) => {
    const x = 34.2 + (row % 2) * 2.1 + i * 4.2
    const zone = at.filter((e) => e < x).length
    const stalk = x < 41.4
    if (stalk && (x < egg + 2.6 || y < 39 || y > 57)) return []
    if (zone > 4 || at.some((e, k) => x > e - (k === 3 ? 3 : 1.4) && x < e + 2.7)) return []
    const tone: 'bandScale' | 'scaleBack' | 'scale' | 'scaleBelly' = zone % 2 === 0 ? 'bandScale' : y < cross(DARK, 0, x) ? 'scaleBack' : y - 0.7 > cross(LIGHT, 0, x) ? 'scaleBelly' : 'scale'
    return [{ tone, stalk, d: `M${r1(x)} ${r1(y - 1.35)}a1.35 1.35 0 0 0 0 2.7` }]
  })
})

const tone = (ps: readonly P[], n: number, k: number, close: string) => {
  const line = steps(n).map((u) => along(ps, u))
  return `M${pt(line[0]!)}${bows(line, k)} ${close} Z`
}
/** The stalk's edges running out over the tail fin. */
const STALK: readonly Edge[] = [
  [[45, 36.1, 1.3], [41, 36.6, 1.4], [37, 35.5, 1.4], [33.2, 33.6, 1.3], [28.8, 31.2, 1], [24.2, 29.9, 0.6]],
  [[45, 58.5, 1.3], [41, 58.4, 1.4], [37, 59.9, 1.4], [33.2, 62.2, 1.3], [29.4, 64.8, 1], [25, 66.7, 0.5]],
]

/**
 * Peixe-palhaço — the clown anemonefish (Amphiprion ocellaris): a short, deep body in saturated orange, darker over
 * the back; three pearl bands in black edges of uneven width, the middle one bulging toward the head, the first
 * fraying into a comb over the gill edge; paddle fins with a black margin and a clear rim, the dorsal nearly cut in
 * two by the white; a snub face, small thick-lipped mouth just open, a raised amber-ringed eye.
 */
const make = (C: Palette): FishArt => ({
  body: BODY,
  headEnd: 121,
  tailPivot: [42, 47.6],
  tail: [
    ...paddle(TAIL, C, C.tail),
    stroke(fan(TAIL, 0.02), C.ray, 0.6),
    { d: `${through(xy(EGG))} L${xy(STALK[1]!).reverse().map(pt).join(' L')} L${xy(STALK[0]!).map(pt).join(' L')} Z`, fill: C.tailBand },
    { d: ribbon(EGG), fill: C.edge },
    stroke(MARKS.filter((m) => m.stalk).map((m) => m.d).join(''), C.bandScale, 0.45),
    ...STALK.map((e) => part(ribbon(e), C.line)),
  ],
  fins: [
    {
      name: 'dorsal',
      pivot: [114, 20],
      under: true,
      layers: [
        ...paddle(SPINES, C, C.spines),
        ...paddle(SOFT, C),
        { d: root(SPINES, 0.4, 0.25), fill: C.back },
        { d: root(SOFT, 0.56, 0.3), fill: C.back },
        stroke(`${fan(SPINES, 0.34)} ${fan(SOFT, 0.5)}`, C.ray, 0.6),
        part('M79.8 26 L78.8 20 L78.5 16.8 C81.4 18.8 86 18.2 89.5 14.9 L90.2 19 L91.6 24 Z', C.band, C.edge, 0.9),
      ],
    },
    {
      name: 'anal',
      pivot: [76, 66],
      under: true,
      layers: [...paddle(ANAL, C), { d: root(ANAL, 0.55, -0.3), fill: C.belly }, stroke(fan(ANAL, 0.5), C.ray, 0.6)],
    },
    {
      name: 'ventral',
      pivot: [114, 70],
      under: true,
      layers: [...paddle(VENTRAL, C), { d: root(VENTRAL, 0.32, -0.3), fill: C.belly }, stroke(fan(VENTRAL, 0.26), C.ray, 0.6)],
    },
    {
      name: 'jaw',
      pivot: [146.2, 52],
      layers: [
        { d: `M150.6 48.6 L156.6 48.3${through(LOWER_LIP, true)} C147.6 58 148 52 150.6 48.6 Z`, fill: C.snout },
        { d: 'M150.8 48.8 C152.6 49 154.8 48.8 156.6 48.3 C157.8 49.4 158.2 50.6 157.7 52 C155.2 52.2 152.4 51.4 150.8 48.8 Z', fill: C.lip },
        stroke(through(LOWER_LIP), C.line, 1.6),
        { d: ribbon([[150.4, 48.5, 0.5], [152.4, 48.8, 0.8], [154.6, 48.7, 0.9], [156.6, 48.3, 1]]), fill: C.line },
      ],
    },
    {
      name: 'pectoral',
      pivot: [116, 57.6],
      layers: [
        ...paddle(PECTORAL, C),
        { d: root(PECTORAL, 0.2, 0.3), fill: C.axil },
        stroke(fan(PECTORAL, 0.12), C.ray, 0.6),
        stroke(through(PECTORAL.base), C.axilEdge, 1.1),
      ],
    },
  ],
  layers: [
    part(BODY, C.body),
    shade(tone([[139, 28], [122, 31], [108, 31.4], [94, 32], [80, 35.8], [66, 40.6], [54, 45], [43, 48.4]], 24, 0.3, 'L36 10 L139 10'), C.flank),
    shade(tone(DARK, 30, 0.3, 'L36 10 L139 10'), C.back),
    shade(tone(LIGHT, 28, -0.3, 'L40 80 L134 80'), C.belly),
    shade(`${through(xy(EDGES.headFront))} L164 66 L164 20 Z`, C.face),
    shade('M137 20 L164 20 L164 37 C156 38 153.6 36.4 150.6 34.4 C146 31.4 140.6 33 136.4 38.6 C133.6 42.4 132.4 47 130 50 L130 40 Z', C.crown),
    shade('M164 37 C156.6 37.6 152.6 39.6 150.4 43 C147.8 47 148.6 50.6 146.4 54 C144.4 57.2 145.4 60.6 148 64 L164 60 Z', C.snout),
    shade(BANDS, C.band),
    // the joins with the fins under the body, each in the tone it crosses
    stroke(`${through(BACK.slice(1, 5))} ${through(BACK.slice(6))}`, C.back, 0.8),
    stroke(through(BELLY.slice(3, 7)), C.belly, 0.8),
    stroke('M80.4 21.2 C83 20.6 86.6 19.8 89 19.2 M41.4 38 L41.4 57', C.band, 1.4),
    ...[...new Set([C.bandScale, C.scaleBack, C.scale, C.scaleBelly])].map((color) => ({ ...stroke(MARKS.filter((m) => C[m.tone] === color && !m.stalk).map((m) => m.d).join(''), color, 0.45), clip: true })),
    ...Object.values(EDGES).map((e) => shade(ribbon(e), C.edge)),
    stroke('M78.7 19.4 L79 21.8 M90.1 18.2 L90.4 20', C.edge, 0.95),
    { ...stroke(COMB, C.edge, 0.6), clip: true },
    { d: 'M149.8 46.8 C151.8 45.2 154.2 43.6 157 43.2 C157.8 44.4 157.8 45.6 156.8 46.5 C154.6 46.6 152.4 47.2 150.8 48.4 C149.8 48.2 149.4 47.4 149.8 46.8 Z', fill: C.lip },
    { d: 'M150.6 48.4 C152.4 47.2 154.6 46.6 156.8 46.5 C156.2 48 156 49.8 155.8 51.6 L151.6 51.8 Z', fill: C.mouth },
    { d: ribbon([[150.4, 48.5, 0.5], [152.4, 47.3, 0.8], [154.6, 46.7, 1], [156.8, 46.5, 1.2]]), fill: C.line },
    stroke('M46.4 35.7 C44.6 36.2 43 36.5 41 36.6 M46.2 58.6 C44.4 58.5 43 58.4 41 58.4', C.line, 1.4),
    { d: ribbon([[77.9, 68.6, 0.4], [82, 69.7, 0.9], [90, 71.4, 1], [102, 72.6, 1.1], [114, 72.4, 1.2], [125.6, 70.6, 1.5], [137, 66.6, 1.6], [146, 62.6, 1.6], [150.4, 60.2, 1.6]]), fill: C.line },
    { d: ribbon([[103, 17, 0.2], [109, 16.7, 0.8], [115.6, 17.1, 1.6]]), fill: C.line },
    stroke(`${through(FOREHEAD)} ${UPPER_LIP}`, C.line, 1.6),
    dots([[151.2, 38.6, 0.6]], C.line),
    part('M136.3 39.8 A5.7 5.7 0 1 0 147.7 39.8 A5.7 5.7 0 1 0 136.3 39.8 Z', C.orbit),
    part('M137 39.8 A5 5 0 1 0 147 39.8 A5 5 0 1 0 137 39.8 Z', C.iris),
  ],
  eyes: [{ cx: 142, cy: 39.8, r: 3.9 }],
})

export const clownfish = make(LARANJA)

export const clownfishColours: readonly Colour[] = [
  { id: 'laranja', name: 'Laranja', art: () => clownfish },
  { id: 'preto', name: 'Preto', art: () => make(PRETO) },
  { id: 'maroon', name: 'Maroon', art: () => make(MAROON) },
  { id: 'clarkii', name: 'Clarkii', art: () => make(CLARKII) },
]

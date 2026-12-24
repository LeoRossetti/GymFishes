import { dots, part, shade, stroke } from './helpers'
import type { FishArt, Layer } from './types'

const M = {
  royal: '#1D45D6',
  azure: '#0A78BE',
  teal: '#0AA296',
  green: '#35C257',
  lime: '#A5DE2B',
  gold: '#FFD21C',
  lemon: '#FFEB63',
  electric: '#2B57FF',
  ice: '#7DEBFF',
  pearl: '#D3EEFF',
  ink: '#10204F',
  indigo: '#1B2AA6',
  sail: '#2A4FF0',
  bright: '#4B8CFF',
  sailRay: '#141F7C',
  amber: '#D98A08',
  gill: '#0B6B63',
  gape: '#3A0F2A',
  ring: '#FFE24A',
  soft: '#142A86',
  line: '#0A1636',
}

type P = readonly [number, number]
const r1 = (v: number) => Math.round(v * 10) / 10
const pt = (p: P) => `${r1(p[0])} ${r1(p[1])}`
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const at = (a: P, b: P, t: number): P => [mix(a[0], b[0], t), mix(a[1], b[1], t)]
const rnd = (i: number) => {
  const s = Math.sin(i * 12.9898 + 4.1) * 43758.5453
  return s - Math.floor(s)
}

/** A smooth curve through the points (Catmull-Rom as cubics); `open` leaves out the leading M. */
function through(ps: readonly P[], open = false): string {
  let d = open ? '' : `M${pt(ps[0]!)}`
  for (let i = 0; i + 1 < ps.length; i++) {
    const [a, b] = [ps[i]!, ps[i + 1]!]
    const [p, q] = [ps[i - 1] ?? a, ps[i + 2] ?? b]
    d += ` C${pt([a[0] + (b[0] - p[0]) / 6, a[1] + (b[1] - p[1]) / 6])} ${pt([b[0] - (q[0] - a[0]) / 6, b[1] - (q[1] - a[1]) / 6])} ${pt(b)}`
  }
  return d
}

/**
 * Traced from a live bull in blue water (iNaturalist, mirrored) and checked on one laid flat with its sail held open:
 * 3.7 deep to the fork, a hair deeper than the photo; deepest right behind a head that is taller than long; the crown
 * turning square into an upright forehead; the mouth two thirds of the way down, slanting back to under the eye, the
 * lower jaw a touch ahead; the back almost straight, all the taper in the belly; a thin tail stock. The jaw is cut out
 * of the body: it is a fin of its own. The outline comes in runs, soft where a fin continues the body.
 */
const BACK = 'M37 44.2 C46 43.6 54 42.6 62 41.6 C76 39.8 92 38 107 36.9 C120 35.8 132 35 143.6 35'
const BROW = 'C149.4 35 153.4 36.8 155.3 40.6 C156.8 43.8 157.2 47.6 157.1 51.4 C157.1 53.2 157.1 54.2 157.3 55.2 C157.6 56.4 157.4 57.2 156.6 57.6'
/** Crown to lip, then back along the mouth. */
const HEAD = `M143.6 35 ${BROW} C154 58.8 151.2 60.4 148.2 62.4`
const CHIN = 'M156.6 57.6 C157.8 57.6 158.5 58.4 158.4 59.8 C158.2 61.8 156.6 63.4 154 64.8 C150.6 66.6 147.2 68.1 143.6 69.2'
const BELLY = 'M143.6 69.2 C138.4 70.8 132.4 71 126 70 C112 68 99 66 86 63.8 C72 61.4 60 58.6 50 55.6 C45 54 41 52.6 37 51.8'
/** The rear end is a hand of flames that lies over the tail: the back's colours run out along the rays. */
const BODY = `${HEAD} L${BELLY.slice(1)} C33.4 52 30.6 53.2 27.6 55.6 C29.4 53 30.4 51.6 31.4 50.6 C29 50.4 27.4 50 25.4 49.4 C28.2 48.8 29.8 48.2 31 47.4 C28.8 46.6 26.8 45.4 24.6 43.6 C27.6 44 29.6 44.2 31.4 44.2 C29.4 43 27.6 41.4 26 39.6 C29.6 42.2 33 44 37 44.2 ${BACK.slice(BACK.indexOf('C'))} Z`

const EDGE: readonly (readonly [number, number, number])[] = [[26, 43, 53], [38, 44.2, 51.8], [50, 43, 55.6], [62, 41.6, 58.8], [76, 39.8, 62], [90, 38.2, 64.5], [107, 36.9, 67.4], [126, 35.4, 70], [140, 35, 70.6], [162, 35, 70.6]]
/** A point of the flank: x, and how far down from the back (0) to the belly (1). */
function flank(x: number, f: number): P {
  const i = Math.max(1, EDGE.findIndex((e) => e[0] >= x))
  const [a, b] = [EDGE[i - 1]!, EDGE[i]!]
  const t = (x - a[0]) / (b[0] - a[0])
  return [x, mix(mix(a[1], b[1], t), mix(a[2], b[2], t), f)]
}

/** Everything above a flickering line at `f`: lobes of uneven width and length, so a tone never meets the next on an edge. */
function melt(f: number, seed: number, amp: number, fill: string): Layer {
  const ps: P[] = []
  let x = 22
  for (let i = 0; x < 160; i++) {
    const down = i % 2 === 1
    const w = 1.1 + 3.4 * rnd(seed + i * 1.7 + 9) ** 1.6
    const reach = (down ? 1 : -1) * amp * (0.2 + 1.1 * rnd(seed + i)) * (0.75 + 0.45 * Math.sin(x * 0.19 + seed))
    const y = flank(x, f + reach)[1]
    ps.push([x + (down ? -0.45 : 0.35), y])
    if (w > 2.2) ps.push([x + w * 0.55 + (down ? -0.45 : 0.35), y + (rnd(seed + i * 4.1) - 0.5) * 1.6])
    x += w + 0.4
  }
  return shade(`${through([...ps, [162, flank(160, f)[1]]])} L162 0 L22 0 Z`, fill)
}

const EYE = { cx: 146.8, cy: 53.8, r: 2.9 }

/** Loose blotches torn from a tone, floating in its neighbour. */
function torn(n: number, f0: number, f1: number, seed: number, fill: string): Layer {
  const d = Array.from({ length: n }, (_, i) => {
    const [x, y] = flank(40 + ((i + rnd(seed + i)) * 112) / n, mix(f0, f1, rnd(seed + i * 2.3)))
    const r = (0.5 + 0.75 * rnd(seed + i * 3.1)) * mix(0.7, 1.15, (x - 40) / 112)
    const [lean, tall] = [rnd(seed + i * 5.3) - 0.35, 0.8 + 0.9 * rnd(seed + i * 1.9)]
    const ring = Array.from({ length: 6 }, (_, k): P => {
      const a = (k / 6) * Math.PI * 2
      const w = r * (0.7 + 0.6 * rnd(seed + i * 7 + k))
      return [x + Math.cos(a) * w - Math.sin(a) * w * lean, y + Math.sin(a) * w * tall]
    })
    return `${through([...ring, ring[0]!])} Z`
  })
  return shade(d.join(' '), fill)
}

const taken: (readonly [number, number, number])[] = []
/** Specks: crowded behind the gill cover, thin and small toward the tail, none touching, none on the eye or the lips. */
function specks(n: number, f0: number, f1: number, seed: number, size: number, fill: string): Layer {
  const mine: (readonly [number, number, number])[] = []
  for (let i = 0; i < n; i++) {
    const t = ((i + rnd(seed + i)) / n) ** 0.7
    const [x, y] = flank(44 + 108 * t, mix(f0, f1, rnd(seed + i * 3.7)))
    const r = size * (0.5 + 0.7 * rnd(seed + i * 1.3)) * mix(0.6, 1.1, t)
    if (Math.hypot(x - EYE.cx, y - EYE.cy) < 5.2 || (x > 146 && y > 56) || taken.some(([a, b, c]) => Math.hypot(x - a, y - b) < r + c + 0.35)) continue
    const dot = [r1(x), r1(y), r1(r)] as const
    taken.push(dot)
    mine.push(dot)
  }
  return dots(mine, fill, true)
}
/** Tall flames of a tone licking up through the ones above it: [x, top, foot, width], leaning a little back. */
function flames(list: readonly (readonly [number, number, number, number])[], seed: number, fill: string): Layer {
  const d = list.map(([x, f0, f1, w], j) => {
    const side = (s: number) => [0, 0.3, 0.6, 0.85, 1].map((t, k): P => {
      const [cx, y] = flank(x - 1.6 + 3 * t, mix(f0, f1, t))
      return [cx + s * w * 0.5 * Math.sin(Math.PI * t ** 0.8) * (0.78 + 0.44 * rnd(seed + j * 9 + k * 1.9 + s)), y]
    })
    return `${through([...side(1), ...side(-1).reverse()])} Z`
  })
  return shade(d.join(' '), fill)
}

type Web = { base: readonly P[]; tip: readonly P[]; bow: number }
/** A point on a fin: `i` counts rays from the front, `t` runs from the base (0) to the edge (1). */
function on(f: Web, i: number, t: number): P {
  const k = Math.min(Math.floor(i), f.base.length - 2)
  const ray = (n: number): P => {
    const [a, b] = [f.base[n]!, f.tip[n]!]
    const c: P = [(a[0] + b[0]) / 2 + (b[1] - a[1]) * f.bow, (a[1] + b[1]) / 2 - (b[0] - a[0]) * f.bow]
    return at(at(a, c, t), at(c, b, t), t)
  }
  return at(ray(k), ray(k + 1), i - k)
}
const ray = (f: Web, i: number, from: number, to: number) => `M${pt(on(f, i, from))} Q${pt(on(f, i, (from + to) / 2))} ${pt(on(f, i, to))}`
/** The fin's edge: every `step` a ray's point, the membrane dipping between. */
function rim(f: Web, from: number, to: number, step: number, dip: number): string {
  let d = `L${pt(on(f, from, 1))}`
  for (let i = from; i < to - 0.01; i += step) d += ` Q${pt(on(f, i + step * 0.45, 1 - dip))} ${pt(on(f, Math.min(to, i + step), 1))}`
  return d
}

/** The sail: from the nape, over the eye, to the tail stock; tallest a quarter of the way back. */
const D: Web = {
  base: [[147, 39], [139, 38], [131, 38], [121, 38.6], [109, 40], [97, 41], [85, 42.4], [73, 44], [61, 45], [51, 46], [44, 47]],
  tip: [[143.4, 32], [137.4, 23.6], [128.6, 17.6], [116.6, 17.2], [102.2, 22.6], [87.8, 28.4], [74.4, 32.8], [62.4, 35.4], [51, 36.8], [41.6, 37.4], [34.6, 39]],
  bow: 0.05,
}
const SAIL = `M147.6 39 ${rim(D, 0, 10, 0.4, 0.05)} L41 46 L60 47 L100 44 Z`
const steps = (a: number, b: number, s: number) => Array.from({ length: Math.floor((b - a) / s + 1.01) }, (_, k) => a + k * s)
/** A tone that fills the membranes from the edge down (or the base up), each one to its own height. */
const membranes = (f: Web, a: number, b: number, s: number, from: number, to: (i: number) => number, fill: string): Layer => ({
  d: steps(a, b - s, s).map((i) => {
    const t = to(i)
    return `M${pt(on(f, i, from))} L${pt(on(f, i, t))} Q${pt(on(f, i + s / 2, t + (t < from ? -0.06 : 0.06)))} ${pt(on(f, i + s, t))} L${pt(on(f, i + s, from))} Z`
  }).join(' '),
  fill,
})
/** The sail's own spots: short dashes along the rays, in broken rows, thinning out toward the edge. */
const SPARKS = steps(0.7, 9.5, 0.2).flatMap((i, k) => [0.3, 0.46, 0.6, 0.73].filter((_, r) => rnd(k * 5.3 + r * 1.9) > 0.28 + r * 0.12).map((t, r) => {
  const u = t + 0.1 * (rnd(k * 2.7 + r) - 0.5)
  return `M${pt(on(D, i, u))} L${pt(on(D, i, u + 0.025))}`
})).join(' ')

/** Pelvic fin: swept back, the front ray the longest, the membranes dark toward the edge. */
const V: Web = {
  base: [[131, 69], [129.8, 69], [128.4, 69], [127, 68.8], [125.6, 68.4]],
  tip: [[115.4, 87.4], [113.4, 84.4], [112.8, 80.8], [113.8, 77.2], [116, 73.8]],
  bow: 0.05,
}
const PELVIC = `M132.4 68 Q127.6 78.4 ${pt(V.tip[0]!)} ${rim(V, 0, 4, 1, 0.05)} L124 67 Z`

const OAR = 'M128 54.8 C122 51.4 114.6 49.6 106 50 C105 50.1 105 50.9 105.8 51.2 C110.8 53 114 55.4 117.4 57.8 C120.6 60 124.6 60.8 127.4 59.6 C129.4 58.6 129.8 55.8 128 54.8 Z'

/** Half of the tail: the front edge of the lobe and the hind edge, tip last; rays run between them. */
const LEAD: P[] = [[38, 44], [31, 41.8], [24.6, 36.2], [17.8, 28.4], [11, 20.4], [4, 13]]
const HIND: P[] = [[33, 48], [22.4, 47.4], [18.2, 40.4], [13.2, 32], [8.2, 23], [4, 13]]
const low = (p: P): P => [p[0], 96 - p[1]]
const TAIL = `${through(LEAD)} ${through(HIND.slice(1).reverse(), true)} ${through([HIND[1]!, ...HIND.slice(1).map(low)], true)} ${through(LEAD.map(low).reverse(), true)} L40 48 Z`
/** A ray of the lobe: `k` 0 at the front edge, 1 at the hind edge. */
const lobe = (k: number, from: number, to: number, flip = false) => {
  const ps = LEAD.map((p, i) => at(p, HIND[i]!, k)).slice(from, to)
  return through(flip ? ps.map(low) : ps)
}

/**
 * Dourado-do-mar — the mahi-mahi (Coryphaena hippurus), a bull with every light on: a royal-blue back that burns down
 * through teal, green and lime into gold, each tone licking up into the next and torn into blotches; blue and black
 * specks crowded behind the gills; the deep electric sail from the nape to the tail stock; blue sparks between the eye
 * and the pale lips; the sickle fins, and the long golden fork.
 */
export const mahimahi: FishArt = {
  body: BODY,
  headEnd: 131,
  tailPivot: [36, 48],
  tail: [
    part(TAIL, M.gold),
    stroke([0.12, 0.34, 0.56, 0.78].flatMap((k, i) => [lobe(k, 0, 4 - (i % 2)), lobe(k, 0, 3 + (i % 2), true)]).join(' '), M.lime, 1.7),
    stroke([0.23, 0.45, 0.67, 0.86].flatMap((k, i) => [lobe(k, 1, 5 - (i % 2)), lobe(k, 1, 5 - (i % 2), true)]).join(' '), M.amber, 0.6),
    stroke(TAIL, M.line, 1.6),
  ],
  fins: [
    {
      name: 'dorsal',
      pivot: [142, 38],
      under: true,
      layers: [
        part(SAIL, M.sail),
        membranes(D, 0.2, 10, 0.2, 0.97, (i) => 0.62 + 0.26 * rnd(i * 7.7 + 3), M.indigo),
        membranes(D, 0.2, 10, 0.2, 0, (i) => 0.24 + 0.2 * rnd(i * 5.1 + 8), M.bright),
        stroke(steps(0.4, 9.8, 0.2).map((i) => ray(D, i, 0.1, 0.95)).join(' '), M.sailRay, 0.4),
        stroke(SPARKS, M.ice, 1),
        stroke(SAIL, M.line, 1.5),
      ],
    },
    {
      name: 'ventral',
      pivot: [128.6, 69],
      under: true,
      layers: [
        part(PELVIC, M.gold),
        membranes(V, 0, 4, 1, 0.95, (i) => 0.42 + 0.12 * rnd(i + 2), M.indigo),
        stroke(steps(1, 3, 1).map((i) => ray(V, i, 0.1, 0.93)).join(' '), M.gold, 1),
        stroke(PELVIC, M.line, 1.4),
      ],
    },
    {
      name: 'jaw',
      pivot: [144.4, 66.4],
      layers: [
        part(`${CHIN} L143.2 68.2 L141.8 67.4 L145.4 63.6 L148 62.6 C151.1 60.5 154 58.8 156.6 57.6 Z`, M.gold),
        { d: 'M143.6 69.2 C147.2 68.1 150.6 66.6 154 64.8 C155.4 64 156.6 63.2 157.3 62.2 C153.6 63.6 148.4 65.6 141.8 67.4 L143.2 68.2 Z', fill: M.lemon },
        { d: 'M157.6 58.6 C158 59.4 157.4 60.2 156.2 60.4 C154.6 60.6 153.2 61 151.8 61.8 C153.2 60.2 155.2 59 157.6 58.6 Z', fill: M.pearl },
        stroke(CHIN, M.line, 1.6),
      ],
    },
    {
      name: 'pectoral',
      pivot: [127, 57],
      layers: [
        part(OAR, M.gold),
        { d: 'M128 54.8 C122 51.4 114.6 49.6 106 50 C112.4 51.2 119.6 52.4 126.6 56.4 Z', fill: M.sail },
        stroke('M125.6 57 C121 54.6 116.4 53 112.4 52 M125.4 58.2 C122 57 119 55.4 116 54 M125.2 59.4 C122.6 58.8 120.6 57.8 118.8 56.8', M.amber, 0.6),
        stroke(OAR, M.line, 1.2),
      ],
    },
  ],
  layers: [
    // the anal fin, sickle-fronted, low to the tail stock
    part('M91 62 C90.4 66 88 70.4 84 73 C83 73.6 82.2 72.8 82.4 71.8 C82.8 69.6 81.8 67.8 79.6 67 C66 63.6 53 59.6 39.6 52.5 L46 50 Z', M.gold, M.line, 1.3),
    { d: 'M87.6 69 C85.8 68.6 85.4 69.8 84.2 69.2 C83.4 68.8 82.6 68.4 81.6 67.8 C82.8 69 83 70.4 82.8 71.8 C82.8 72.6 83.2 73 84 72.6 C85.4 71.6 86.6 70.4 87.6 69 Z', fill: M.electric },
    stroke('M86.6 65 L84.8 69 M82 64.4 L80.4 66.6 M77 63.4 L75.2 65.4 M72 62.2 L70 64 M67 61 L65 62.6 M62 59.6 L60 61 M57 58 L55 59.2', M.amber, 0.6),
    part(BODY, M.lemon),
    melt(0.9, 62, 0.035, M.gold),
    melt(0.73, 51, 0.09, M.lime),
    melt(0.58, 41, 0.1, M.green),
    melt(0.43, 31, 0.1, M.teal),
    melt(0.27, 23, 0.09, M.azure),
    melt(0.12, 11, 0.07, M.royal),
    flames([[50, 0.26, 0.75, 1.8], [59, 0.3, 0.8, 2.6], [66, 0.24, 0.72, 2], [76, 0.3, 0.8, 2.8], [88, 0.22, 0.72, 2.6], [99, 0.32, 0.8, 3], [111, 0.22, 0.7, 2.8], [122, 0.3, 0.7, 2.8], [139, 0.3, 0.72, 3]], 5, M.lime),
    flames([[46, 0.5, 0.86, 1.8], [55, 0.42, 0.86, 2.2], [63, 0.5, 0.86, 2], [71, 0.4, 0.86, 2.8], [82, 0.48, 0.86, 2.6], [93, 0.4, 0.86, 3], [106, 0.5, 0.86, 2.8], [117, 0.44, 0.86, 2.6], [136, 0.52, 0.86, 2.6]], 9, M.gold),
    torn(24, 0.8, 0.9, 71, M.lime),
    torn(22, 0.52, 0.6, 72, M.lime),
    torn(22, 0.64, 0.74, 73, M.green),
    torn(20, 0.35, 0.44, 74, M.green),
    torn(11, 0.46, 0.56, 76, M.teal),
    torn(20, 0.2, 0.28, 75, M.teal),
    specks(34, 0.1, 0.42, 5, 0.42, M.ice),
    specks(130, 0.4, 0.86, 6, 0.72, M.electric),
    specks(60, 0.44, 0.84, 7, 0.6, M.ink),
    // the mouth's inside, seen only when the jaw drops
    { d: 'M148 62.2 C151.2 60.2 154 58.6 156.4 57.8 L155.4 61.4 L151 65 L147 64.8 Z', fill: M.gape },
    // head: the gill cover's edge; the electric marks from the eye to the lip and up the brow; the pale upper jaw
    shade('M134.8 44.6 C130.4 50.4 129.4 61 133.6 70.6 L132.2 70.8 C127.8 61 128.6 50.4 134.8 44.6 Z', M.gill),
    shade('M150.4 51.6 C152.4 49.8 155 49 157.8 49.1 L157.8 50.6 C155 50.4 152.6 50.8 150.4 51.6 Z M151 54.4 C152.8 52.8 155.2 52 157.8 52.1 L157.8 53.5 C155.2 53.3 153 53.7 151 54.4 Z', M.electric),
    shade('M142.6 48.8 C144.6 47 147.2 46.4 149.8 47 C147.6 47.8 145 48.4 142.6 48.8 Z M151.2 46 C152.2 44.8 153.4 44.2 155 44 C154 45.2 152.8 45.8 151.2 46 Z M145.8 43.8 C147 42.4 148.4 41.8 150 41.8 C149 43 147.6 43.6 145.8 43.8 Z', M.electric),
    shade('M158 56 C154.6 56.4 151.2 57.8 148.2 59.6 C146.4 60.8 146.2 62.4 147.8 62.4 C151 60.6 154 59 158 57.6 Z', M.pearl),
    stroke(BACK, M.soft, 1.2),
    stroke(HEAD, M.line, 1.6),
    stroke('M91 64.7 L86 63.8 C72 61.4 60 58.6 50 55.6 C46.4 54.5 43.4 53.5 41 52.9', M.amber, 1.1),
    stroke('M143.6 69.2 C138.4 70.8 132.4 71 126 70 C112 68 99 66 90 64.5 M40.4 52.8 C39.2 52.4 38 52.1 37 51.8', M.line, 1.6),
    part('M142.9 53.8 A3.9 3.9 0 1 0 150.7 53.8 A3.9 3.9 0 1 0 142.9 53.8 Z', M.ring),
  ],
  eyes: [EYE],
}

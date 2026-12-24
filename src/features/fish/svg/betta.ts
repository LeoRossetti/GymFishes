import { dots, part, shade, stroke } from './helpers'
import type { Colour, FishArt, Layer } from './types'

/** One colour variety. Fins run from `root` into `hem`; `fold` and `ray` are see-through darks, so they work on every tone. */
type Palette = {
  back: string
  flank: string
  sheen: string
  scale: string
  mask: string
  cheek: string
  gill: string
  lip: string
  mouth: string
  ring: string
  root: string
  hem: string
  fold: string
  ray: string
  feather: string
  featherFar: string
  tip: string
  pec: string
  pecLine: string
  line: string
}

/** The pet-shop "red-blue": royal blue with the red wash. */
const BLUE: Palette = {
  back: '#23379E',
  flank: '#3353CE',
  sheen: '#3A8DCF',
  scale: '#2F72BE',
  mask: '#2A2257',
  cheek: '#35489F',
  gill: '#1B1840',
  lip: '#5B4577',
  mouth: '#3A0A22',
  ring: '#E0663A',
  root: '#3353CE',
  hem: '#CE2742',
  fold: 'rgba(24,12,66,0.22)',
  ray: 'rgba(24,12,66,0.34)',
  feather: '#CE2742',
  featherFar: '#9A1B3A',
  tip: '#F3D9DF',
  pec: 'rgba(150,182,255,0.5)',
  pecLine: '#22358F',
  line: '#12133A',
}

type P = readonly [number, number]
const r1 = (v: number) => Math.round(v * 10) / 10
const pt = (p: P) => `${r1(p[0])} ${r1(p[1])}`
/** A steady "random" number in 0..1 for step `i`: the same uneven silk on every render. */
const odd = (i: number) => Math.abs(Math.sin(i * 12.9898 + 4.1) * 43758.5453) % 1

/** The point at `u` (0..1) of a smooth curve through `ps`. */
function along(ps: readonly P[], u: number): P {
  const f = Math.min(Math.max(u, 0), 1) * (ps.length - 1)
  const i = Math.min(Math.floor(f), ps.length - 2)
  const t = f - i
  const [b, c] = [ps[i]!, ps[i + 1]!]
  const [a, d] = [ps[i - 1] ?? b, ps[i + 2] ?? c]
  const q = (k: 0 | 1) =>
    b[k] + 0.5 * t * (c[k] - a[k] + t * (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k] + t * (3 * (b[k] - c[k]) + d[k] - a[k])))
  return [q(0), q(1)]
}
/** A smooth curve through the points; `open` leaves out the leading M. */
function through(ps: readonly P[], open = false): string {
  let d = open ? '' : `M${pt(ps[0]!)}`
  for (let i = 0; i + 1 < ps.length; i++) {
    const [a, b] = [ps[i]!, ps[i + 1]!]
    const [p, q] = [ps[i - 1] ?? a, ps[i + 2] ?? b]
    d += ` C${pt([a[0] + (b[0] - p[0]) / 6, a[1] + (b[1] - p[1]) / 6])} ${pt([b[0] - (q[0] - a[0]) / 6, b[1] - (q[1] - a[1]) / 6])} ${pt(b)}`
  }
  return d
}

/** A fin as cloth: rays listed front to back, each as [root, middle, tip]; everything on it is placed by (ray, reach). */
type Fan = readonly (readonly [P, P, P])[]
type Cloth = { fan: Fan; rays: number; hem: number; tears: Record<number, number>; seed: number }
function on({ fan: f }: Cloth, u: number, t: number): P {
  const [a, m, b] = [along(f.map((r) => r[0]), u), along(f.map((r) => r[1]), u), along(f.map((r) => r[2]), u)]
  const c: P = [2 * m[0] - (a[0] + b[0]) / 2, 2 * m[1] - (a[1] + b[1]) / 2]
  const k = 1 - t
  return [k * k * a[0] + 2 * k * t * c[0] + t * t * b[0], k * k * a[1] + 2 * k * t * c[1] + t * t * b[1]]
}
/** A line down the cloth from reach `t0` to `t1`, drifting from ray position `u0` to `u1`. */
function run(c: Cloth, u0: number, t0: number, u1: number, t1: number): string {
  const p = (k: number) => on(c, u0 + (u1 - u0) * k, t0 + (t1 - t0) * k)
  const [a, m, b] = [p(0), p(0.5), p(1)]
  return `Q${pt([2 * m[0] - (a[0] + b[0]) / 2, 2 * m[1] - (a[1] + b[1]) / 2])} ${pt(b)}`
}
/** Where the hem's point `k` falls across the fin: uneven, like silk. */
const point = ({ hem: h, seed }: Cloth, k: number) => (k <= 0 ? 0 : k >= h ? 1 : (k + 0.5 * (odd(k * 5 + seed) - 0.5)) / h)
/** The hem between two of its points: a row of soft petals, one per ray branch, and here and there a shallow tear. */
function hem(c: Cloth, k0 = 0, k1 = c.hem): string {
  let d = ''
  for (let k = k0; k < k1; k++) {
    const [u, v] = [point(c, k), point(c, k + 1)]
    const wave = (x: number) => 1 + 0.02 * Math.sin(x * 13 + c.seed)
    const end = pt(on(c, v, k === c.hem - 1 ? 1 : wave(v) - 0.01 - 0.01 * odd(k + c.seed) - (c.tears[k + 1] ?? 0)))
    d += ` C${pt(on(c, u * 0.75 + v * 0.25, wave(u) + 0.014))} ${pt(on(c, u * 0.2 + v * 0.8, wave(v) + 0.014))} ${end}`
  }
  return d
}
const outline = (c: Cloth) => `M${pt(on(c, 0, 0))} ${run(c, 0, 0, 0, 1)}${hem(c)} ${run(c, 1, 1, 1, 0)}`
/** The second colour, bleeding from the hem toward the root in `n` broad, soft tongues that reach about `from`. */
function wash(c: Cloth, from: number, lean: number, n: number): string {
  const edge: P[] = []
  for (let k = 2 * n; k >= 0; k--) {
    const inner = k > 0 && k < 2 * n
    const u = (k + (inner ? 0.5 * odd(k * 3 + c.seed) - 0.25 : 0)) / (2 * n)
    const deep = !inner ? 0 : k % 2 ? -0.04 - 0.13 * odd(k + c.seed) : 0.06 + 0.08 * odd(k + c.seed)
    edge.push(on(c, u, from + lean * u + deep))
  }
  return `M${pt(on(c, 0, from))} ${run(c, 0, from, 0, 1)}${hem(c)} ${run(c, 1, 1, 1, from + lean)}${through(edge, true)} Z`
}
/** A few rays, each forking once near the hem. */
const rays = (c: Cloth) =>
  Array.from({ length: c.rays - 1 }, (_, i) => (i + 1) / c.rays)
    .map((u, i) => {
      const t0 = 0.58 + 0.1 * odd(i * 2 + c.seed)
      const fork = [-0.2, 0.2].map((s) => `M${pt(on(c, u, t0))} ${run(c, u, t0, u + s / c.rays, 0.9 - 0.08 * odd(i * 7 + s * 9 + c.seed))}`)
      return `M${pt(on(c, u, 0.1))} ${run(c, u, 0.1, u, t0)} ${fork.join(' ')}`
    })
    .join(' ')
/** A fold: the strip between hem points `a` and `b` that slips behind the next one, closing to nothing at the root. */
const fold = (c: Cloth, a: number, b: number, t0: number) =>
  `M${pt(on(c, point(c, a), t0))} ${run(c, point(c, a), t0, point(c, a), 0.965)}${hem(c, a, b)} ${run(c, point(c, b), 0.965, point(c, a) + 0.01, t0)} Z`

const TAIL: Cloth = {
  fan: [
    [[68, 39], [46, 29.5], [22, 30]], [[68, 41], [40, 34], [11, 38.5]], [[67, 43.5], [36.5, 41], [5, 50]], [[67, 46.5], [35.5, 49.5], [4, 63]],
    [[67, 49.5], [37.5, 58.5], [7.5, 76]], [[67.5, 52], [41.5, 66], [15, 87]], [[68, 54], [47, 71.5], [27, 94]], [[69, 56], [54.5, 72], [40, 94]],
  ],
  rays: 9, hem: 17, tears: { 10: 0.07 }, seed: 3,
}
const DORSAL: Cloth = {
  fan: [
    [[99, 34], [95.6, 18], [87, 8]], [[94, 35], [87.6, 16], [75, 4.6]], [[88.5, 36.4], [78.6, 16], [62, 3.6]], [[83.4, 38], [69.6, 18], [49, 5]],
    [[78.4, 39.4], [61.6, 21.4], [37, 9]], [[74.6, 40.8], [55.6, 26], [29, 15.5]], [[71.6, 42], [55.6, 30.6], [40, 23]],
  ],
  rays: 7, hem: 12, tears: {}, seed: 11,
}
const ANAL: Cloth = {
  fan: [
    [[123, 50], [118.6, 65], [110, 78]], [[114.6, 50.6], [107.6, 69], [97, 85]], [[105.6, 51], [96.6, 73], [84.5, 90]], [[96.6, 51], [85.6, 75.4], [72.5, 93.6]],
    [[87.6, 51], [75.6, 77], [61, 95.6]], [[79.6, 51], [67, 77], [50, 96.6]], [[72, 50], [61.6, 71], [51, 85]],
  ],
  rays: 9, hem: 14, tears: { 9: 0.06 }, seed: 7,
}

/**
 * Traced from side photos laid on the art grid (Commons "Male Betta" and "Betta04"): 2.9 times as long as deep without the
 * tail, the head three tenths of it, a straight slope from the nape to a small mouth that opens upward, and a thick
 * tail stalk, more than half as deep as the body. The lower jaw is left out: it is the `jaw` fin.
 */
const NAPE = 'C129 24.2 136 26.8 142 29.6 C146 31.4 149.4 32.8 152.4 33.7 C154.8 34 156.8 34.8 156.9 36.2 C156.8 36.8 156.4 37.2 156 37.5'
const THROAT = 'C143.4 52 138.6 54.6 133 56'
const BELLY = 'C122 57.6 108 57.8 94 58 C86 58.2 78 58 70 57.2'
const REAR = 'Q66.6 58 65.6 54.8 Q61.8 54.6 62.6 51 Q59.2 49.6 61 46.8 Q59.4 43.8 62.8 42.6 Q62.4 39.2 67 37.2'
const BACK = 'C76 35 85 31.2 97 27.4 C105 25 113 24.2 121 24.2'
const BODY = `M121 24.2 ${NAPE} L154.6 41.6 C153 45 150 47.6 147.4 49.4 ${THROAT} ${BELLY} ${REAR} ${BACK} Z`
const GAPE = 'C154.8 38.8 153.6 40.4 153 42.4'
/** The lower jaw's free edge: round the lip, which juts a little past the upper one, and back along the chin. */
const JAW = 'M156 37.5 C157.4 37 158.4 37.6 158.3 38.8 C157.9 41 156.6 42.8 154.8 44.4 C152.6 46.4 150 48 147.4 49.4'

/** The point on the flank at `x`, `v` of the way from the back to the belly. */
const flank = (x: number, v: number): P => {
  const top = x > 97 ? 27.4 - (x - 97) * 0.14 : 27.4 + (97 - x) * 0.31
  return [x, top + v * (57.8 - top)]
}
/** One edge of the sheen, a small lobe per scale; `out` is up (-1) or down (1). */
const lobes = (ps: readonly P[], out: number) =>
  ps.slice(1).map((q, i) => `Q${pt([(ps[i]![0] + q[0]) / 2 - 0.5, (ps[i]![1] + q[1]) / 2 + 1.5 * out])} ${pt(q)}`).join(' ')
const COLS = Array.from({ length: 13 }, (_, k) => k)
const UPPER = COLS.map((k) => flank(121 - k * 4.2, 0.31 + 0.17 * (k / 12) ** 2.4 + 0.025 * Math.sin(k * 1.1) + (k ? 0 : 0.09)))
const LOWER = COLS.map((k) => flank(121 - k * 4.2, 0.75 - 0.16 * (k / 12) ** 2 + 0.03 * Math.sin(k * 1.3 + 2))).reverse()
/** The sheen: one long patch down the flank whose edge follows the scales, rounded off at both ends. */
const SHEEN = `M${pt(UPPER[0]!)} ${lobes(UPPER, -1)} Q67.6 ${r1((UPPER[12]![1] + LOWER[0]![1]) / 2)} ${pt(LOWER[0]!)} ${lobes(LOWER, 1)} Q125.6 ${r1((UPPER[0]![1] + LOWER[12]![1]) / 2)} ${pt(UPPER[0]!)} Z`
/** A whisper of scales: four rows of small arcs, on the sheen only. */
const SCALES = [0.4, 0.485, 0.57, 0.655]
  .flatMap((v, row) => Array.from({ length: 11 }, (_, k) => flank(119 - (row % 2) * 2.1 - k * 4.2, v)).filter(([x]) => x > [84, 78, 74, 82][row]!))
  .map(([x, y]) => `M${pt([x, y - 1.3])} a1.3 1.3 0 0 0 0 2.6`)
  .join(' ')

/** A pelvic fin: a red feather along `ps`, narrow at the root, `w` wide at its middle, drawn out to a pale thread. */
function feather(c: Palette, ps: readonly P[], w: number, fill: string): Layer[] {
  const side = (s: number, t0: number) =>
    Array.from({ length: 7 }, (_, i): P => {
      const t = t0 + ((1 - t0) * i) / 6
      const [a, b] = [along(ps, t - 0.02), along(ps, t + 0.02)]
      const wide = 0.26 + 0.74 * Math.sin(Math.PI * Math.min(1, t * 1.08) ** 0.95)
      const k = (s * w * wide * (1 - t ** 8)) / 2 / Math.hypot(b[0] - a[0], b[1] - a[1])
      const p = along(ps, t)
      return [p[0] - (b[1] - a[1]) * k, p[1] + (b[0] - a[0]) * k]
    })
  const shape = (t0: number) => {
    const back = side(-1, t0).reverse()
    return `${through(side(1, t0))} L${pt(back[0]!)}${through(back, true)} Z`
  }
  return [part(shape(0), fill), { d: shape(0.8), fill: c.tip }, stroke(through([0.08, 0.3, 0.5, 0.68].map((t) => along(ps, t))), c.ray, 0.8), stroke(shape(0), c.line, 1.3)]
}

/**
 * Betta — the male Siamese fighting fish: a dark face with a small pouting mouth and a clean gill cover, a long body in
 * three calm tones with a sheen along the flank, and wide silk fins whose colour runs from the root into the hem.
 */
function make(c: Palette): FishArt {
  const silk = (f: Cloth, from: number, lean: number, tongues: number, folds: string): Layer[] => [
    part(`${outline(f)} Z`, c.root),
    { d: wash(f, from, lean, tongues), fill: c.hem },
    { d: folds, fill: c.fold },
    stroke(rays(f), c.ray, 0.7),
    stroke(outline(f), c.line, 1.5),
  ]
  return {
    body: BODY,
    headEnd: 131,
    tailPivot: [66, 47.5],
    tail: silk(TAIL, 0.6, 0, 6, `${fold(TAIL, 5, 8, 0.24)} ${fold(TAIL, 11, 14, 0.2)}`),
    fins: [
      { name: 'ventral', pivot: [135, 54.6], under: true, layers: feather(c, [[132.4, 53], [133, 63], [130.4, 74], [124.6, 84.6], [122.4, 95.6]], 6, c.featherFar) },
      { name: 'anal', pivot: [118, 56.4], under: true, layers: silk(ANAL, 0.56, 0, 5, fold(ANAL, 10, 12, 0.24)) },
      { name: 'dorsal', pivot: [96, 28.6], under: true, layers: silk(DORSAL, 0.82, -0.24, 4, fold(DORSAL, 7, 9, 0.2)) },
      { name: 'ventral', pivot: [130.6, 55], under: true, layers: feather(c, [[130.4, 53], [128.8, 62.4], [123.8, 72.6], [116, 82], [111, 94]], 7.4, c.feather) },
      {
        name: 'jaw',
        pivot: [147.8, 48.8],
        layers: [
          { d: `${JAW} C146 46 149 43.4 153 42.4 C153.6 40.4 154.8 38.8 156 37.5 Z`, fill: c.mask },
          { d: 'M156 37.5 C157.4 37 158.4 37.6 158.3 38.8 C157.9 41 156.6 42.6 155 44 C153.6 44 152.8 43.4 153 42.4 C153.6 40.4 154.8 38.8 156 37.5 Z', fill: c.lip },
          stroke(`M156 37.5 ${GAPE}`, c.line, 0.9),
          stroke(JAW, c.line, 1.6),
        ],
      },
      {
        name: 'pectoral',
        pivot: [128.6, 47.4],
        layers: [
          part('M129.4 45 C126 41 122 38.4 118 38 C115 38.8 113.4 42 113 45.4 C112.8 49 114.4 52.2 117.4 53.6 C121.8 54.4 126.4 52.6 129.6 49.6 C130.6 48.4 130.6 46.2 129.4 45 Z', c.pec, c.pecLine, 0.9),
          stroke('M127.2 45.8 L118.6 41.4 M126.8 47 L116.4 45.8 M126.8 48 L117 50 M127.4 49 L120 52', c.pecLine, 0.6),
        ],
      },
    ],
    layers: [
      { d: BODY, fill: c.flank },
      // body: the darker back, the sheen along the flank with its few scales
      shade('M66 30 L134 14 L136 32 C128 33 121 30.6 113 31.8 C105 33.2 98 32.4 91 35.4 C84 38.2 77 38.6 66 37.4 Z', c.back),
      shade(SHEEN, c.sheen),
      { ...stroke(SCALES, c.scale, 0.55), clip: true },
      // head: the dark face, the gill cover in one calm tone and its edge
      shade('M124 18 C125.4 23.6 128.6 27.6 132.8 30.4 C131 36 131 44 134 50 C135 52.6 136.6 54.6 138.6 56.6 L162 60 L162 18 Z', c.mask),
      shade('M133.4 30.8 C130.4 36.4 130.4 43.6 133 49 C134.4 52 136.4 54 138.6 56 L147 50 C143.4 48.6 141.4 45.4 140.8 42 C140.2 38.4 140.6 35 138.4 32.4 C137 31 135.2 30.4 133.4 30.8 Z', c.cheek),
      stroke('M133.6 30.6 C130.4 36 130.2 43.4 132.8 48.8 C133.8 51 135.2 52.6 136.8 53.8', c.gill, 1.3),
      // the mouth's inside, hidden while the jaw is closed, and the upper lip over it
      { d: 'M152.4 41 L151.4 45.6 L154 44.6 L155.4 41 Z', fill: c.mask },
      { d: 'M155.6 37 L153.1 41.6 C153 42.8 153.4 43.6 154 44 L155.4 43 C156.2 41.6 156.8 40.2 157 38.8 Z', fill: c.mouth },
      shade('M153.6 33 C155.8 33.6 157.4 34.4 156.9 36.4 L156 37.5 C154.8 38.8 153.6 40.4 153 42.4 C152 40.6 152 36.8 153.4 33.8 Z', c.lip),
      // the head's outline again, over its tones; nostril; the eye's ring
      stroke(`M147.4 49.4 ${THROAT} ${BELLY} C68.4 57.1 67.2 57.6 66.1 58.7 L63.2 61.7`, c.line, 1.6),
      stroke(`M59.4 34 L63.8 36.3 C65 37 66 37.4 67 37.2 ${BACK} ${NAPE}`, c.line, 1.6),
      dots([[151.6, 35.6, 0.6]], c.line),
      dots([[146.4, 38.8, 3.8]], c.ring),
    ],
    eyes: [{ cx: 146.4, cy: 38.8, r: 2.9 }],
  }
}

/** The "mustard gas": a dark steel body and yellow fins edged in the same blue. */
const MUSTARD: Palette = {
  back: '#1B2A5C', flank: '#27437F', sheen: '#3A6C9C', scale: '#2F5688', mask: '#1A2142', cheek: '#2B3F70', gill: '#10142C', lip: '#4A4F72', mouth: '#3A0A22', ring: '#E0A23A',
  root: '#F2B632', hem: '#2F5AA8', fold: 'rgba(60,24,10,0.2)', ray: 'rgba(60,24,10,0.34)', feather: '#F2B632', featherFar: '#C58420', tip: '#2F5AA8',
  pec: 'rgba(255,226,150,0.5)', pecLine: '#17264F', line: '#12142B',
}
/** The red butterfly: a red body and fins, with a wide white band along every hem. */
const BUTTERFLY: Palette = {
  back: '#8E1F2E', flank: '#BE2B36', sheen: '#D4483F', scale: '#B63338', mask: '#6E1A2A', cheek: '#9C2632', gill: '#48101E', lip: '#8F4650', mouth: '#3A0A22', ring: '#F0B24A',
  root: '#C22B36', hem: '#F4EDE4', fold: 'rgba(70,10,34,0.16)', ray: 'rgba(70,10,34,0.3)', feather: '#F4EDE4', featherFar: '#D3C3BC', tip: '#C22B36',
  pec: 'rgba(255,226,214,0.55)', pecLine: '#7A1A28', line: '#2C0A16',
}
/** The solid white. */
const WHITE: Palette = {
  back: '#D3D6E2', flank: '#ECEDF2', sheen: '#FBFBFD', scale: '#DADDE8', mask: '#E6D9D8', cheek: '#F3E9E6', gill: '#A9A4B4', lip: '#DDB9B4', mouth: '#7A3040', ring: '#8FA6C8',
  root: '#F4F5F9', hem: '#DCE3F1', fold: 'rgba(80,96,150,0.16)', ray: 'rgba(80,96,150,0.32)', feather: '#F4F5F9', featherFar: '#C6CEDF', tip: '#FFFFFF',
  pec: 'rgba(255,255,255,0.7)', pecLine: '#8E98B4', line: '#2A3048',
}
export const betta = make(BLUE)
export const bettaColours: readonly Colour[] = [
  { id: 'azul', name: 'Azul e vermelho', art: () => make(BLUE) },
  { id: 'borboleta', name: 'Borboleta', art: () => make(BUTTERFLY) },
  { id: 'mostarda', name: 'Mostarda', art: () => make(MUSTARD) },
  { id: 'branco', name: 'Branco', art: () => make(WHITE) },
]

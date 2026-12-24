import { part, shade, stroke } from './helpers'
import type { Fin, FishArt, Layer } from './types'

const A = {
  back: '#17264F', sheen: '#2A4384', keel: '#4F67A3', blue: '#5AA9F7',
  gold: '#F2C12E', goldLow: '#E3CF7C',
  flank: '#B7C4D6', steel: '#8FA0BC', belly: '#EEF2F6', bar: '#F7FAFD',
  plate: '#CDD7E4', gill: '#5F7096', mouth: '#3A1626', ring: '#D9C67C',
  fin: '#FCBF17', tip: '#FFDA3D', ray: '#D9930B',
  sail: '#8C9DC0', sailEdge: '#E8C24A',
  pec: '#33487F', pecRay: '#5870AE',
  line: '#0B1431',
}

type P = readonly [number, number]
type Curve = readonly [P, P, P, P]
const r1 = (v: number) => Math.round(v * 10) / 10

/** The outline in runs, so the tail stock flows into the tail with no cap: back and snout, the lip, chin and belly. */
const BACK = 'C35 45.7 40.4 44.3 46 42.4 C56 38.8 66 34.8 78 31.8 C90 29.4 104 29.4 118 31 C128 32.2 138 34.9 145.8 38.6 C150.6 40.9 154.4 43.8 156.7 46.6 C157.3 47.4 157.2 48.1 156.2 48.5'
const GAPE = 'C153.4 49.5 150.8 50.5 148 51.7'
const BELLY = 'C137 62 124 66 112 67.6 C101 69 88 68.9 77 65.8 C64 62 50 55.9 36 52.2 C34 51.7 32 51.4 30 51.2'
/**
 * Traced on the art grid from a living adult and two flat side photos (iNaturalist): a spindle 3.6:1 to the fork,
 * deepest under the first dorsal, the throat full, the head 28% of the length, a pencil-thin tail stock. The lower
 * jaw is left out: it is the `jaw` fin.
 */
const BODY = `M30 46.5 ${BACK} ${GAPE} L151 53.8 C148.6 56.2 146 58.2 143 59.7 ${BELLY} L29 50 C25 49.8 21.6 49.4 19 49 C21.6 48.5 25 48 29 47.7 Z`
/** The lower jaw's free edge: the lip from the corner of the gape to the point, then the chin. */
const LIP = 'M148 51.7 C150.8 50.5 153.4 49.5 156.2 48.5'
const CHIN = 'C157.3 48.4 157.7 49 157.2 49.9 C156.4 51.4 154.8 52.9 152.6 54.4 C149.6 56.4 146.7 58.3 143 59.7'

/** The back and belly edges of BODY behind the sickles: the finlets sit on them. */
const EDGE: readonly (readonly [number, number, number])[] = [
  [28, 46.9, 50.9], [34, 45.8, 51.8], [40, 44.2, 53.3], [46, 42.4, 55], [52, 40.2, 57], [58, 38, 59.2], [64, 35.9, 61.4], [70, 33.9, 63.6], [78, 31.8, 66],
]
/** The finlets: small swept flags, each base tucked under the body. */
function finlets(xs: readonly number[], side: 1 | 2): string {
  const out = side === 1 ? -1 : 1
  const y = (x: number) => {
    const i = Math.max(1, EDGE.findIndex((e) => e[0] >= x))
    const [a, b] = [EDGE[i - 1]!, EDGE[i]!]
    return a[side] + ((b[side] - a[side]) * (x - a[0])) / (b[0] - a[0])
  }
  return xs
    .map((x) => {
      const s = 0.62 + (x - 30) / 100
      const at = (dx: number, lift: number) => `${r1(x + dx * s)} ${r1(y(x + dx * s) + out * lift * s)}`
      return `M${at(3, -1)} Q${at(0.6, 2)} ${at(-2.8, 3.1)} Q${at(-2, 1.2)} ${at(-2, -1)} Z`
    })
    .join(' ')
}

/** The pale bars of the lower flank, one dashed, one dotted: they lean back at the shoulder, stand up behind and end where the belly begins. */
const BARS: Layer[] = (() => {
  const dashes: string[] = []
  const dotted: string[] = []
  for (let i = 0; i < 18; i++) {
    const x = 114 - i * 4.2
    const lean = -0.3 + i * 0.024
    const top = 49.6 + (i % 3) * 0.5
    const end = Math.min(62, 53 + (x - 38) * 0.16)
    for (let y = top; y < end; y += i % 2 ? 1.9 : 2.7) {
      const u = r1(x + lean * (y - top) - (y - top) ** 2 * 0.012)
      if (i % 2) dotted.push(`M${u} ${r1(y)} l0 0.1`)
      else dashes.push(`M${u} ${r1(y)} l${r1(lean * 1.5)} 1.6`)
    }
  }
  return [
    { ...stroke(dashes.join(' '), A.bar, 0.65), clip: true },
    { ...stroke(dotted.join(' '), A.bar, 0.9), clip: true },
  ]
})()

/** A point of a cubic, and that point pushed `off` sideways. */
function along([a, b, c, d]: Curve, t: number, off = 0): P {
  const u = 1 - t
  const f = (i: 0 | 1) => a[i] * u ** 3 + 3 * b[i] * t * u * u + 3 * c[i] * t * t * u + d[i] * t ** 3
  const v = (i: 0 | 1) => (b[i] - a[i]) * u * u + 2 * (c[i] - b[i]) * t * u + (d[i] - c[i]) * t * t
  const k = off / Math.hypot(v(0), v(1))
  return [f(0) + v(1) * k, f(1) - v(0) * k]
}
/** Points along a curve from one place to another. */
const run = (point: (t: number) => P, from: number, to: number) => Array.from({ length: 15 }, (_, n) => point(from + ((to - from) * n) / 14))
const path = (pts: readonly P[]) => `M${pts.map(([x, y]) => `${Math.round(x * 100) / 100} ${Math.round(y * 100) / 100}`).join(' L')}`
/**
 * A yellow sickle between its front and its rear edge, both running from the root to the tip. The outline thins out
 * on the way, so the point stays yellow instead of ending in a black needle; the far half is brighter and two rays
 * run with the curve. `side`: 1 on the back, -1 under the belly.
 */
function sickle(front: Curve, rear: Curve, side: 1 | -1): Layer[] {
  const edge = (t: number) => side * (0.12 + 0.85 * Math.sqrt(1 - t))
  const mid = (k: number) => (t: number): P => {
    const [f, r] = [along(front, t), along(rear, t)]
    return [f[0] + (r[0] - f[0]) * k, f[1] + (r[1] - f[1]) * k]
  }
  return [
    { d: `${path([...run((t) => along(front, t, -edge(t)), 0, 1), ...run((t) => along(rear, t, edge(t)), 1, 0)])} Z`, fill: A.line },
    { d: `${path([...run((t) => along(front, t), 0, 1), ...run((t) => along(rear, t), 1, 0)])} Z`, fill: A.fin },
    { d: `${path([...run((t) => along(front, t), 0.3, 1), ...run((t) => along(rear, t), 1, 0.62)])} Z`, fill: A.tip },
    stroke(`${path(run(mid(0.36), 0.05, 0.6))} ${path(run(mid(0.7), 0.05, 0.48))}`, A.ray, 0.5),
  ]
}

/** First dorsal: the spines' tips, front to back, and where each one leaves the back. */
const SPINES: readonly (readonly [number, number, number])[] = [
  [108.6, 20.6, 112.6], [104.8, 21.4, 109.2], [101, 23.2, 105.6], [97.4, 24.8, 102], [93.8, 26, 98.4], [90.4, 27.1, 94.8], [87.2, 28.1, 91.4],
]
const EDGE_OF_SAIL = `M113.4 31 C112.4 27 111 23.4 108.6 20.6 ${SPINES.slice(1)
  .map(([x, y], i) => `Q${r1((x + SPINES[i]![0]) / 2 + 0.6)} ${r1((y + SPINES[i]![1]) / 2 + 1.1)} ${x} ${y}`)
  .join(' ')} L83.6 30.8 L87 37`

const TAIL = 'M34 45.8 L30 46.5 C26.6 47 24 43.2 20.4 38.6 C15.4 32.4 9.6 27.6 3.4 23.4 C7 29.4 10 35.4 11.8 41 C12.6 43.8 13 46.4 14.2 48.9 C13.2 51.4 12.8 54 12 57 C10.4 63 8 69 4.8 75 C11 70.6 16.4 65 20.6 59 C24.2 54.4 26.6 50.7 30 51.2 L34 51.8 Z'

const LINE = 1.3

const TOP_SICKLE: Fin = {
  name: 'dorsal',
  pivot: [77.6, 33],
  under: true,
  layers: sickle([[83, 34], [73.4, 24.6], [62.6, 20], [49.6, 19.4]], [[74, 36], [72.6, 27.4], [62.6, 22.4], [49.6, 19.4]], 1),
}
const LOW_SICKLE: Fin = {
  name: 'anal',
  pivot: [71, 64.6],
  under: true,
  layers: sickle([[76.6, 62.6], [70.4, 70.9], [61, 76.4], [47, 79.6]], [[67.8, 61], [66.6, 68.2], [59.4, 74.5], [47, 79.6]], -1),
}

/**
 * Atum (albacora-laje, yellowfin tuna) — the ocean sprinter. Midnight back with a steel-blue sheen, an electric line,
 * the golden band paling into the silver, pale bars in dashes and dots; the second dorsal and the anal as two
 * long, fine yellow sickles, the yellow finlets, the keeled tail stock and the tall crescent tail; the spiny first
 * dorsal that folds into its groove, the sabre pectoral, the big eye under the dark cap and the firm, closed mouth.
 */
export const tuna: FishArt = {
  body: BODY,
  headEnd: 120,
  tailPivot: [24, 49],
  tail: [
    part(TAIL, A.sheen),
    { d: 'M34 45.8 L30 46.5 C26.6 47 24 43.2 20.4 38.6 C15.4 32.4 9.6 27.6 3.4 23.4 C9.4 30.4 14.6 37.4 16.6 44 C17.4 47 17.4 51 16.4 54 C14.4 61 10 68.4 4.8 75 C11 70.6 16.4 65 20.6 59 C24.2 54.4 26.6 50.7 30 51.2 L34 51.8 Z', fill: A.back },
    stroke('M17.6 43.6 C15.4 37.4 11.6 32 7.8 27.8 M16 45 C14.6 40.6 12.8 36.6 10.8 33.2 M17.6 54.6 C15.6 60.6 12.4 66 8.8 70.6 M16 53.4 C14.8 57.4 13.4 61 11.6 64.8', A.keel, 0.55),
    stroke(TAIL, A.line, LINE),
  ],
  fins: [
    {
      name: 'dorsal',
      pivot: [112.4, 32],
      under: true,
      layers: [
        { d: `${EDGE_OF_SAIL} L113.6 36 Z`, fill: A.sailEdge },
        { d: 'M113.6 34 L113.2 30.6 C112.4 27.4 111.4 25 109.8 23 C104 24.6 94 28.4 84.2 31.6 L87 37 L113.6 36 Z', fill: A.sail },
        stroke(SPINES.slice(1).map(([x, y, b]) => `M${b} 31 L${x} ${y}`).join(' '), A.line, 0.55),
        stroke(EDGE_OF_SAIL, A.line, 1),
      ],
    },
    TOP_SICKLE,
    LOW_SICKLE,
    {
      name: 'jaw',
      pivot: [141.1, 54.7],
      layers: [part(`${LIP} ${CHIN} L143 56 Z`, A.belly), stroke(LIP, A.line, 0.9), stroke(`M156.2 48.5 ${CHIN}`, A.line, LINE)],
    },
    {
      name: 'pectoral',
      pivot: [116.8, 50],
      layers: [
        part('M118.2 48.7 C112.8 46.6 104.6 45.7 97 46.9 C90 48.1 83.4 50.8 77 54.8 C85 52.9 92 52.2 98.4 52.2 C105 52.3 112.2 52.5 117.2 51.4 C118.8 50.8 119.2 49.3 118.2 48.7 Z', A.pec, A.line, 1),
        stroke('M116.4 49.3 C109 47.6 101 47.3 91.4 49.7 M116.4 50 C108 48.9 99.4 49 88.6 51.6 M116 50.6 C109 50.4 103 50.4 95.4 51', A.pecRay, 0.5),
      ],
    },
  ],
  layers: [
    part('M116.6 65.6 C112.6 68.4 108.4 70.8 103.6 73 C106 70.6 108 68.4 109.4 66.6 Z', A.sailEdge, A.line, 1),
    part(finlets([68, 63.6, 59.3, 55.1, 51, 47, 43.2, 39.6, 36.2, 33], 1), A.tip, A.line, 0.4),
    part(finlets([62, 57.8, 53.7, 49.7, 45.8, 42, 38.4, 35, 31.8], 2), A.tip, A.line, 0.4),
    { d: BODY, fill: A.flank },
    // body: steel under the silver toward the tail, the white belly, the pale bars, the golden band, the back with its sheen and its electric edge
    shade('M20 50 C36 47 52 47.6 66 50.4 C80 53.4 92 58 112 61.8 L100 70 L14 60 Z', A.steel),
    shade('M121.4 44 C119.6 50 119.8 58 122.4 65 L136 62 C134 57 135 52 139 49 C136 46 131 45 121.4 44 Z', A.plate),
    shade('M14 51.4 C32 52 46 55.6 62 58.2 C80 61 100 63.4 116 61.8 C128 60.4 138 57 148 51.9 L160 48 L162 80 L14 80 Z', A.belly),
    ...BARS,
    shade('M34 48.6 C44 47.6 52 50.2 60 49.8 C68 49.4 76 50.6 86 49.6 C96 48.6 108 49.4 118 48.4 C126 47.6 133 45.6 139 41 L130 38 L34 46 Z', A.goldLow),
    shade('M36 48 C44 46.4 52 47.4 60 47 C70 46.6 78 47.6 88 46.6 C98 45.6 108 46.4 118 45.6 C126 45 133 43.6 140 40.6 L140.6 30 L30 30 Z', A.gold),
    shade('M46 46 C62 42.8 80 40.8 96 40.4 C112 40 128 40.2 139 40.6 L120 34 L70 34 Z', A.blue),
    // the eye's ring goes under the dark cap, which sits on it like a brow
    part('M139.1 45.3 A4.2 4.2 0 1 0 147.5 45.3 A4.2 4.2 0 1 0 139.1 45.3 Z', A.ring),
    shade('M14 52 L28 52 C34 49.4 40 47.2 48 45.4 C62 42.2 80 39.9 96 39.1 C112 38.5 128 39 139 40.3 C140.8 40.5 142 41.6 143.8 41.8 C147.6 42.2 150.6 43.6 153.4 45.7 C155.2 47 156.4 48 158 48.8 L160 20 L14 20 Z', A.back),
    shade('M60 38.8 C76 34.8 92 33.2 108 33.4 C124 33.8 138 37 150 42.8 C138 38.6 124 36.4 108 36.2 C92 36 76 37 60 38.8 Z', A.sheen),
    stroke('M30 47.6 C25 48.1 21.8 48.6 19.4 49 C21.8 49.4 25 49.7 30 50.1', A.back, 0.8),
    part('M19.4 48.9 C24 47.9 30 47.6 35.4 48.5 C30 50 24 50 19.4 48.9 Z', A.keel),
    // head: the gill cover's edge, the softer preopercle, the dark of the mouth behind the jaw
    shade('M122.8 40 C118.4 46 118.2 56 122.4 65.4 C120.8 56 120.8 47 122.8 40 Z', A.gill),
    stroke('M138.4 49.8 C135.4 52.2 134.2 56.4 135.2 60.6', A.steel, 0.8),
    part('M147.8 51.6 C150.8 50.5 153.4 49.5 155.6 48.7 L153 53 L149 54.6 C148 54 147.4 52.6 147.8 51.6 Z', A.mouth),
    stroke(`M156.2 48.5 ${GAPE}`, A.line, 0.9),
    stroke(`M30 46.5 ${BACK}`, A.line, LINE),
    stroke(`M143 59.7 ${BELLY}`, A.line, LINE),
  ],
  eyes: [{ cx: 143.3, cy: 45.3, r: 3.4 }],
}

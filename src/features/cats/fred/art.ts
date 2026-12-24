import { part, shade, stroke } from '@/features/fish/svg/helpers'
import type { Layer } from '@/features/fish/svg/types'
import type { Pt } from '../math'

const F = {
  cream: '#F3E9D5',
  fur: '#DEC7A1',
  brown: '#7C5B45',
  mask: '#3C2723',
  seal: '#412B25',
  sealRay: '#22130F',
  sheen: '#523C35',
  shine: '#6B564F',
  earIn: '#80594F',
  nose: '#130A0B',
  tongue: '#E58F92',
  iris: '#6DBDF3',
  irisLow: '#C4E7FC',
  lid: '#4F3830',
  pupil: '#0B1420',
  white: '#FFFDF8',
  line: '#1D110F',
}

/** Cream belly to seal tail: the tones one scale can take. */
const TONES = ['#FAF5EA', '#EEE1C8', '#DCC5A0', '#C2A37A', '#A17E5B', '#785742', '#553B30', '#412B25']

/** The head is drawn upright and then tilted, the "huh?" of a cat who heard his name and nothing else. */
const TILT = -7 * (Math.PI / 180)
const tiltPoint = (x: number, y: number) =>
  [120 + (x - 120) * Math.cos(TILT) - (y - 58) * Math.sin(TILT), 58 + (x - 120) * Math.sin(TILT) + (y - 58) * Math.cos(TILT)] as const
const tilt = (d: string) =>
  d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, a: string, b: string) => tiltPoint(Number(a), Number(b)).map((v) => v.toFixed(1)).join(' '))

/** A ball: as wide as it is tall, fullest at the cheeks. */
const HEAD = tilt('C104 25 112 22.8 121 22.8 C134 22.8 144.4 29.6 149 39.4 C152.6 47 153.4 55.4 151.6 63 C149 73.6 141.6 81.4 132 84 C125 85.8 117.6 85 112 82')
const BACK = 'C46 38 58 29.4 72 26.4 C82 24.4 92 25.6 98 28.6'
const BELLY = 'C110 81.6 100 86.8 88 87.4 C72 88 52 79.6'
/** Two to one, as plump as the Fih: the back arches up behind the ears, no neck, the chin a small notch ahead of the belly. */
const BODY = `M33 50.4 ${BACK} ${HEAD} ${BELLY} 33 62.6 C31.4 58.6 31.4 54.4 33 50.4 Z`
/** The same outline left open at the tail, so no seam crosses the peduncle. */
const OUTLINE = `M36.2 46.8 ${BACK} ${HEAD} ${BELLY} 36.2 65.4`

/** x, back, belly: the body's depth along its length. */
const DEPTH = [[28, 53, 60], [33, 50, 63], [44, 39.5, 72], [56, 31.6, 80.4], [72, 25.8, 86.8], [86, 24.6, 88], [100, 27, 86]] as const

function depthAt(x: number): [number, number] {
  let i = 0
  while (i < DEPTH.length - 2 && x > DEPTH[i + 1]![0]) i++
  const a = DEPTH[i]!
  const b = DEPTH[i + 1]!
  const t = (x - a[0]) / (b[0] - a[0])
  return [a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
}

const ROWS = 8
const COLS = (() => {
  const xs = [36]
  while (xs[xs.length - 1]! < 102) {
    const [t, b] = depthAt(xs[xs.length - 1]!)
    xs.push(xs[xs.length - 1]! + 1.9 + ((b - t) / ROWS) * 0.42)
  }
  return xs
})()

const at = (c: number) => {
  const i = Math.max(0, Math.min(COLS.length - 2, Math.floor(c)))
  return COLS[i]! + (COLS[i + 1]! - COLS[i]!) * (c - i)
}

/** Grid (column, row) to the box: rows follow back and belly, columns bow like a gill cover. */
function put(c: number, r: number): string {
  const x0 = at(c)
  const v = r / ROWS
  const x = x0 - (1 - (2 * v - 1) ** 2) * (x0 - 26) * 0.09
  const [t, b] = depthAt(x)
  return `${x.toFixed(1)} ${(t + (b - t) * v).toFixed(1)}`
}

/** A fixed pseudo-random number per seed, so the drawing never changes. */
const hash = (k: number) => Math.abs((Math.sin(k * 12.9) * 43758.5) % 1)

const ease = (t: number) => { const k = Math.max(0, Math.min(1, t)); return k * k * (3 - 2 * k) }

const sheen: string[] = []
const SCALES: Layer[] = (() => {
  const byTone: string[][] = TONES.map(() => [])
  const p = put
  for (let c = 1; c < COLS.length - 2; c++) {
    for (let j = 0; j <= ROWS; j++) {
      const r = j + (c % 2 ? 0.5 : 0)
      const x = at(c)
      const v = r / ROWS
      const noise = hash(c + j * 6.06)
      const level = 0.2 + ease((0.5 - v) / 0.5) * 4 + ease((60 - x) / 26) * 6 + ease((v - 0.82) / 0.3) * 0.6 + (noise - 0.5) * 1.3
      if (v > 0.16 && v < 0.62 && x > 54 && x < 90 && noise > 0.36) sheen.push(`M${p(c - 0.3, r - 0.34)} C${p(c - 0.6, r - 0.32)} ${p(c - 0.8, r - 0.2)} ${p(c - 0.8, r + 0.06)}`)
      byTone[Math.max(0, Math.min(TONES.length - 1, Math.round(level)))]!.push(
        `M${p(c, r - 0.5)} C${p(c - 0.55, r - 0.5)} ${p(c - 1, r - 0.28)} ${p(c - 1, r)} C${p(c - 1, r + 0.28)} ${p(c - 0.55, r + 0.5)} ${p(c, r + 0.5)}` +
        ` C${p(c, r + 0.22)} ${p(c + 0.45, r)} ${p(c + 1, r)} C${p(c + 0.45, r)} ${p(c, r - 0.22)} ${p(c, r - 0.5)} Z`,
      )
    }
  }
  return byTone.flatMap((d, i) => d.length ? [{ d: d.join(' '), fill: TONES[i]!, stroke: TONES[Math.min(TONES.length - 1, i + 2)]!, strokeWidth: 0.6, clip: true }] : [])
})()

/** The silver glint along the upper flank, as on the Fih's raised scales. */
const SHEEN = sheen.join(' ')

/**
 * An edge of fur: locks of hair along a guide line, each one a curved point leaning toward `dir`. Continues a path
 * from the guide's first point to its last; `len` is the length of a lock, `n` how many.
 */
function locks(guide: readonly (readonly [number, number])[], n: number, dir: readonly [number, number], len: number, seed = 1): string[] {
  const pts = Array.from({ length: n + 1 }, (_, i) => {
    const t = (i / n) * (guide.length - 1)
    const k = Math.min(guide.length - 2, Math.floor(t))
    const [a, b] = [guide[k]!, guide[k + 1]!]
    return [a[0] + (b[0] - a[0]) * (t - k), a[1] + (b[1] - a[1]) * (t - k)] as const
  })
  const f = (x: number, y: number) => `${x.toFixed(1)} ${y.toFixed(1)}`
  return pts.slice(1).map((w, i) => {
    const v = pts[i]!
    const l = len * (0.7 + 0.6 * hash(i * 3.7 + seed))
    const tx = (v[0] + w[0]) / 2 + dir[0] * l
    const ty = (v[1] + w[1]) / 2 + dir[1] * l
    const [sx, sy] = [-dir[1] * l * 0.16, dir[0] * l * 0.16]
    return `C${f(v[0] + (tx - v[0]) * 0.4 + sx, v[1] + (ty - v[1]) * 0.4 + sy)} ${f(v[0] + (tx - v[0]) * 0.8 + sx, v[1] + (ty - v[1]) * 0.8 + sy)} ${f(tx, ty)} C${f(tx + (w[0] - tx) * 0.3 + sx, ty + (w[1] - ty) * 0.3 + sy)} ${f(tx + (w[0] - tx) * 0.7 + sx, ty + (w[1] - ty) * 0.7 + sy)} ${f(w[0], w[1])}`
  })
}
const fur = (...a: Parameters<typeof locks>) => locks(...a).join(' ')

/** An ellipse as four curves, for the pupils. */
const oval = (x: number, y: number, a: number, b: number) =>
  `M${x - a} ${y} C${x - a} ${y - b * 0.56} ${x - a * 0.56} ${y - b} ${x} ${y - b} C${x + a * 0.56} ${y - b} ${x + a} ${y - b * 0.56} ${x + a} ${y} C${x + a} ${y + b * 0.56} ${x + a * 0.56} ${y + b} ${x} ${y + b} C${x - a * 0.56} ${y + b} ${x - a} ${y + b * 0.56} ${x - a} ${y} Z`

const NEAR = { x: 108.2, y: 55.6, a: 8.7, b: 8.8 }
const FAR = { x: 140, y: 55.6, a: 8, b: 8.8 }
type Ball = typeof NEAR
const EYE_NEAR = tilt(oval(NEAR.x, NEAR.y, NEAR.a, NEAR.b))
const EYE_FAR = tilt(oval(FAR.x, FAR.y, FAR.a, FAR.b))

/**
 * A lid over a ball, covering `t` of it, its edge arched while it is high and
 * sagging once it is low. The edge lies level with the water and not with his tilted head: a lid that hangs at the outer corner is what makes a cat sad.
 */
function lid(e: Ball, t: number): Layer[] {
  const [cx, cy] = tiltPoint(e.x, e.y)
  const [a, b] = [e.a + 0.8, e.b + 0.8]
  const y = 2 * b * t - b
  const q = Math.asin(y / b)
  const turn = -Math.PI - 2 * q
  const f = (px: number, py: number) => `${(cx + px).toFixed(1)} ${(cy + py).toFixed(1)}`
  const [w, bow] = [a * Math.cos(q), t * 8 - 4]
  const edge = `M${f(-w, y)} C${f(-w * 0.5, y + bow)} ${f(w * 0.5, y + bow)} ${f(w, y)}`
  const rim = Array.from({ length: 12 }, (_, i) => q + (turn * (i + 1)) / 12).map((g) => `L${f(Math.cos(g) * a, Math.sin(g) * b)}`)
  return [part(`${edge} ${rim.join(' ')} Z`, F.lid), stroke(edge, F.nose, 1.5)]
}

/** Shut: two soft smiles of lashes. Half: one eye always gets there before the other. */
const LIDS: Layer[] = [
  part(tilt(`${oval(NEAR.x, NEAR.y, NEAR.a + 0.8, NEAR.b + 0.8)} ${oval(FAR.x, FAR.y, FAR.a + 0.8, FAR.b + 0.8)}`), F.lid),
  stroke(tilt('M100 56.4 C102.8 61.2 112 61.2 114.8 56.4 M132.6 56.4 C135.2 61.2 143.6 61.2 146.2 56.4'), F.nose, 1.5),
]
const HALF: Layer[] = [...lid(NEAR, 0.2), ...lid(FAR, 0.59)]

/** The round cheek, which is also his gill cover, with one soft break of fur. */
const CHEEK = 'M94.6 39 C91.8 44.6 90.6 50.6 91 56.4 C90.4 58.8 89.2 60.6 87.4 62 C89.4 62.6 91.2 62.6 92.8 62.2 C95.4 71 102.4 79.6 112.8 83.4'

/** Everything ahead of the cheek, ears and whiskers included. */
const CHEEKS = tilt(`${CHEEK} L160 96 L170 0 L94 0 Z`)

/** A whisker: a hair with a body, tapering to nothing. */
function hair([x0, y0]: Pt, [x1, y1]: Pt, [x2, y2]: Pt, [x3, y3]: Pt, w: number): string {
  const l = Math.hypot(x3 - x0, y3 - y0)
  const [nx, ny] = [(-(y3 - y0) / l) * w * 0.5, ((x3 - x0) / l) * w * 0.5]
  const f = (...v: number[]) => v.map((n) => n.toFixed(1)).join(' ')
  return `M${f(x0 + nx, y0 + ny)} C${f(x1 + nx, y1 + ny)} ${f(x2 + nx * 0.6, y2 + ny * 0.6)} ${f(x3, y3)} C${f(x2 - nx * 0.6, y2 - ny * 0.6)} ${f(x1 - nx, y1 - ny)} ${f(x0 - nx, y0 - ny)} Z`
}
const hairs = (w: number, ...h: readonly (readonly [Pt, Pt, Pt, Pt])[]) => tilt(h.map((c) => hair(...c, w)).join(' '))

/** One of his expressions: where each pupil sits off centre, and how the mouth hangs. */
export type Look = { near: Pt; far: Pt; size: number; glint: Pt; mouth: readonly Layer[] }

const pupils = (o: Look): Layer[] => {
  const n: Pt = [NEAR.x + o.near[0], NEAR.y + o.near[1]]
  const f: Pt = [FAR.x + o.far[0], FAR.y + o.far[1]]
  const [gx, gy] = o.glint
  return [
    part(tilt(oval(n[0], n[1], o.size, o.size * 1.03)), F.pupil),
    part(tilt(oval(f[0], f[1], o.size * 0.92, o.size * 1.03)), F.pupil),
    part(tilt(`${oval(n[0] + gx, n[1] + gy, 1.2, 1.3)} ${oval(f[0] + gx, f[1] + gy, 1.1, 1.3)}`), F.white),
  ]
}

/** Close under the nose, short, level: no opinion about anything. */
const SHUT_MOUTH: readonly Layer[] = [stroke(tilt('M125 72 L125 73.8 M121.9 74 C123 74.5 124 74.4 125 73.8 C126 74.4 127 74.5 128.1 74'), F.nose, 1.1)]

const OPEN_MOUTH: readonly Layer[] = [
  part(tilt('M125 73.4 C123.6 74.4 122.4 74.6 121.4 74.4 C121.8 77.6 123.2 79.4 125 79.4 C126.8 79.4 128.2 77.6 128.6 74.4 C127.6 74.6 126.4 74.4 125 73.4 Z'), F.nose),
  part(tilt('M122.8 77.2 C123.8 75.9 126.2 75.9 127.2 77.2 C126.6 78.4 125.8 78.8 125 78.8 C124.2 78.8 123.4 78.4 122.8 77.2 Z'), F.tongue),
  stroke(tilt('M125 72 L125 73.6 C124 74.4 122.8 74.6 121.2 74.3 M125 73.6 C126 74.4 127.2 74.6 128.8 74.3'), F.nose, 1.1),
]

/** A fin in his leg colours: seal, brown where it leaves the body, rays, and an outline open at the root. */
const fin = (d: string, root: string, r: Layer): Layer[] => [part(d, F.seal), part(root, F.brown), r, stroke(d.replace(/ Z$/, ''), F.line, 1.6)]

/** A fin turns on `pivot`, where it joins the body. */
export type Fin = { name: 'dorsal' | 'anal' | 'ventral' | 'pectoral'; pivot: Pt; layers: readonly Layer[] }

/** Fred in the pieces his swim needs: the body behind his cheeks bends, his head never does and turns by itself. */
export type FredArt = {
  /** Tail and fins lie behind everything, but for the pectoral, over his cheek. */
  tail: readonly Layer[]
  fins: readonly Fin[]
  pectoral: Fin
  /** Clips the `clip` layers of `flank` and `head`. */
  body: string
  flank: readonly Layer[]
  head: readonly Layer[]
  /** Seen through `eyes`; they travel about 2 units sideways and 1 up or down. */
  pupils: readonly Layer[]
  eyes: string
  /** A blink is a swap of frames: half, shut, half, none. */
  half: readonly Layer[]
  shut: readonly Layer[]
}

/**
 * Fred — the stray siamese as the "Fih": a plump silver-cream fish with his own head. From his photos: a face as round
 * as a ball, eyes like two plates set far apart with a thin ring of blue, a short dark muzzle with next to no mouth, the
 * seal smudge combed up the forehead between fawn brows and cheeks, wide dark ears with pale tufts. The colours of his
 * legs and tail go to the fins; the round of the cheek is the gill cover.
 */
export const fredWith = (o: Look): FredArt => ({
  tail: [
    part('M46 49 C35 47.6 20 38 6 25 C8 38 14 49 20 56.4 C14 64 8 74 5 87 C19 76 35 65.4 46 63.4 Z', F.seal, F.line),
    stroke('M29 50 L12 32.6 M27.6 53 L15.6 43.6 M27 55.6 L21.6 53 M27 58 L21.6 60.6 M27.6 60.6 L15 69.6 M29 63.4 L10.6 78.6', F.sealRay, 0.9),
  ],
  fins: [
    {
      name: 'dorsal', pivot: [70, 28],
      layers: fin('M90 40 C80 25 66 11 51 8 C52 17 51 28 43 48 Z', `M89 40 L74.6 21.8 ${fur([[74.6, 21.8], [64, 22], [54.6, 27]], 5, [-0.7, -0.68], 6)} C52.6 27.4 51.4 28.4 50.4 29 L44 47 Z`, stroke('M67 24 L55.6 12 M61.4 25.4 L54 17.6 M57 28 L52.8 24', F.sealRay, 0.9)),
    },
    {
      name: 'anal', pivot: [52, 77],
      layers: fin('M62 70 C56 85 46 91 35 93 C38 86 39.4 76 44 62 Z', `M61.4 70 L55 82 ${fur([[55, 82], [48, 80], [41, 75]], 4, [-0.55, 0.83], 4.4)} L44.6 62 Z`, stroke('M50 82.6 L41.6 90 M46 81 L39.6 87.4', F.sealRay, 0.9)),
    },
    {
      name: 'ventral', pivot: [76, 86],
      layers: fin('M84 76 C79 91.6 69 96.6 58 98 C59 91 63 83 70 74 Z', `M83.4 76 L77 89.2 ${fur([[77, 89.2], [70, 88.6], [63.4, 85.4]], 4, [-0.7, 0.7], 4)} L70.4 74 Z`, stroke('M71 91 L63.4 95.6 M67 89.6 L61.4 93.4', F.sealRay, 0.9)),
    },
  ],
  pectoral: {
    name: 'pectoral', pivot: [94, 71],
    layers: [
      ...fin('M93 65.6 C85 67.6 76.4 75.6 71.4 87.4 C70.6 89.8 72 91.2 74.4 90.4 C85 87.6 94 82.6 99 75', `M93 65.6 C88 66.8 83 70.4 79 74.8 ${fur([[79, 74.8], [83.6, 79.6], [88, 84.6]], 4, [-0.72, 0.7], 6)} C93 81.8 96.6 78.8 99 75 Z`, stroke('M83 79.6 L74.6 87.4 M86 82.4 L78.6 87.4', F.sealRay, 0.9)),
      part(`M92.6 66.4 L88 68.4 ${fur([[88, 68.4], [90.4, 74], [94.4, 78.6]], 4, [-0.72, 0.7], 5, 4)} C96 77.4 98 76 98.8 74.6 C98.6 71 96 67.2 92.6 66.4 Z`, F.cream),
    ],
  },
  body: BODY,
  flank: [
    // dark only toward the tail: under pale scales it would show as a hairline where he is cut into strips
    part(BODY, TONES[3]!),
    shade('M20 20 L50 20 L50 96 L20 96 Z', F.seal),
    shade('M80 20 L160 20 L160 90 L74 90 C80 76 82 60 82 48 C82 38 82 30 80 20 Z', F.cream),
    ...SCALES,
    stroke(SHEEN, TONES[0]!, 0.8),
    stroke(OUTLINE, F.line, 1.6),
  ],
  head: [
    shade(CHEEKS, F.fur),
    { ...stroke(tilt(CHEEK), F.brown, 1.5), clip: true },
    // the mask, a smudge around nose and eyes, fading out through one brown
    shade(tilt(`M97.4 49 ${fur([[97.4, 49], [103, 44.4], [110, 42.6], [115, 38], [119, 30], [123, 26.6], [127, 30], [130.6, 38], [138, 42.6], [145, 44.4], [150.6, 49]], 12, [-0.03, -1], 3, 6)} C153 56 152.6 68 146.6 76 C138 87 126 88.6 115.6 84 ${fur([[115.6, 84], [108.6, 78], [102.4, 70], [97.8, 60], [97.4, 49]], 9, [-0.94, 0.34], 3, 9)} Z`), F.brown),
    shade(tilt(`M98.8 51 C101 46.8 105.4 45 111 45.4 ${fur([[111, 45.4], [117.6, 41.6], [123, 33], [128.4, 41.6], [135, 45.4]], 7, [-0.02, -1], 3.8, 8)} C141 45 146 46.6 148.4 51 C150.4 57 149.4 65 147 69.4 C143.8 77 137 83 129 83.4 C119.6 83.8 112.4 78 108 71 C101 67.6 96.4 59 98.8 51 Z`), F.mask),
    // the light down his nose
    shade(tilt('M121.2 67.4 C122.2 60 122.4 54 121.8 47.6 C122.8 49 123.6 48.6 124.2 46.8 C125 48.6 125.8 49 126.8 47.8 C126.6 54 127.4 60 128.8 67.4 Z'), F.sheen),
    stroke(`M98 28.6 ${HEAD}`, F.line, 1.6),
    // ears, open at the base where the fur runs up into them
    part(tilt('M95.2 40.4 C91.8 31.6 89.8 20.4 91 12 C91.4 10 93 9.4 94.6 10.4 C101 13.8 107 18.2 111 23.6'), F.seal, F.line),
    part(tilt('M97 40.6 C94.4 32.6 92.8 23.8 93.6 16 C99 19.2 103.4 22.8 107 27.2 L104 40 Z'), F.earIn),
    part(tilt(`M95.8 40.4 ${fur([[95.8, 40.4], [99, 34.6], [103.8, 29.8], [109.6, 26.2]], 5, [0.06, -0.98], 5.4, 3)} L113 30 L104 42 L98 49 L94.6 45 Z`), F.fur),
    part(tilt('M131.6 24.4 C136.4 18.4 142.4 13 149 9.4 C150.6 8.6 152 9.4 152.2 11 C153.6 20.4 153 30.6 149.6 40.6'), F.seal, F.line),
    part(tilt('M136 28 C140 22.6 144.4 18 149.2 15 C150 23.4 149.4 31.4 147.2 38.6 Z'), F.earIn),
    part(tilt(`M133 26.8 ${fur([[133, 26.8], [141, 31], [148.8, 39.8]], 4, [0.1, -0.98], 5.4, 7)} L148.4 45 L140 38 L133 32 L130.6 28 Z`), F.fur),
    // eyes: as round as they go, all pupil
    part(`${EYE_NEAR} ${EYE_FAR}`, F.iris),
    part(tilt([NEAR, FAR].map((e) => `M${e.x - e.a * 0.86} ${e.y + e.b * 0.4} C${e.x - e.a * 0.5} ${e.y + e.b * 1.2} ${e.x + e.a * 0.5} ${e.y + e.b * 1.2} ${e.x + e.a * 0.86} ${e.y + e.b * 0.4} C${e.x + e.a * 0.4} ${e.y + e.b * 0.86} ${e.x - e.a * 0.4} ${e.y + e.b * 0.86} ${e.x - e.a * 0.86} ${e.y + e.b * 0.4} Z`).join(' ')), F.irisLow),
    stroke(EYE_NEAR, F.nose, 1.5),
    stroke(EYE_FAR, F.nose, 1.5),
    // nose
    part(tilt('M121 66.8 C123 65.6 127 65.6 129 66.8 C129.2 69 127 71.4 125 72 C123 71.4 120.8 69 121 66.8 Z'), F.nose),
    stroke(tilt('M123 67.7 C124 67.3 126 67.3 127 67.7'), F.shine, 0.8),
    ...o.mouth,
    // whiskers
    part(hairs(1,
      [[115.6, 73], [108, 69], [98, 68], [89, 71]], [[115.6, 75], [108, 74.4], [100, 76.6], [93, 82]], [[117, 76.8], [111.6, 79], [106.6, 84], [104, 90.4]],
      [[134.4, 73], [142, 69], [150, 68], [156.6, 70.4]], [[134.6, 75], [142, 74], [149.6, 76], [155.4, 81]], [[133.4, 76.8], [139, 79], [144, 84], [146.6, 90]],
    ), F.white),
    part(hairs(0.8,
      [[106, 42.6], [104.6, 37], [101.6, 32.6], [97.4, 29.6]], [[108.6, 42], [108.8, 36.4], [107, 31], [103.6, 27.4]], [[140.6, 42.4], [142.4, 37], [145.6, 32.6], [150, 30]],
    ), F.white),
  ],
  pupils: pupils(o),
  eyes: `${EYE_NEAR} ${EYE_FAR}`,
  half: HALF,
  shut: LIDS,
})

/** Wide open and looking at two things at once. */
export const VAZIO: Look = { near: [-0.9, -0.4], far: [0.9, 0.1], size: 6.1, glint: [1.9, -2.5], mouth: SHUT_MOUTH }
/** He has noticed his own nose. */
export const VESGO: Look = { near: [2.1, 0.5], far: [-1.9, 0.5], size: 5, glint: [1.4, -2.1], mouth: SHUT_MOUTH }
/** All pupil, mouth forgotten open. */
export const PASMO: Look = { near: [0, -0.6], far: [0, -0.6], size: 6.4, glint: [2, -2.8], mouth: OPEN_MOUTH }

import { dots, part, shade, stroke } from './helpers'
import type { FishArt, Layer } from './types'

const D = {
  back: '#9C7C2C',
  gold: '#F0B32E',
  low: '#F8CE58',
  belly: '#FCEBB4',
  head: '#EE9C2B',
  plateau: '#F3AB37',
  cheek: '#F8BC3E',
  jaw: '#FAD877',
  lip: '#FBCB5A',
  plate: '#B5701C',
  gill: '#7A4A17',
  dash: '#4B3010',
  merge: '#3B2511',
  fin: '#F8AC2C',
  rim: '#E5522A',
  ray: '#BE5C1C',
  band: '#2A1A10',
  mouth: '#4A1812',
  tooth: '#FFF7E0',
  ring: '#FFDB52',
  line: '#2C1B0A',
}

type P = readonly [number, number]
type P3 = readonly [number, number, number]
const at = (a: P, b: P, t: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
const xy = (p: P) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`

/**
 * Traced from a live fish in clean side view and a freshly caught one: 3.4:1, the back highest over the pelvics,
 * the belly flat until the anal fin and then rising to a thick tail stalk, a straight forehead down to a blunt snout.
 * The lower jaw is its own piece (`fins`), so here the outline turns in under the lip and leaves a dark mouth.
 */
const BACK =
  'M39 43.9 C42 44.2 44.6 43.4 47.4 42.2 C54.4 39.4 62 35.4 71 32.6 C80 29.9 88 28.5 97 28.2 C109 27.9 120 28.8 129 31.4 ' +
  'C137.4 33.9 146 38.4 152.4 42.6 C155 44.3 157 45.8 157.3 47 C157.6 48 157.3 48.8 156.6 49.2'
const BELLY = 'C120 66 101 66.8 88 66.4 C80.6 66.1 74.6 65.4 69 64.2 C60 62 51 58.8 44.4 57.6 C42.6 57.3 41 57.5 39.4 58'
const BODY = `${BACK} C156.2 52 154.8 55.4 149.6 57.8 C143.6 60.3 137.4 62.2 131.6 64 ${BELLY} C33 58.4 28.4 57 28.4 54.6 C28.4 52.8 30 51.6 31.4 50.8 C30 50 28.4 48.8 28.4 47 C28.4 44.6 33 43.4 39 43.9 Z`

/** The body's top and bottom edges, sampled: the rows of dashes follow them. */
const EDGE: readonly P3[] = [
  [30, 42, 60], [38, 43.9, 57.6], [46, 42.7, 57.9], [58, 37.4, 61.4], [71, 32.6, 64.6], [84, 29.4, 66.2], [97, 28.2, 66.6],
  [112, 28.3, 66.4], [122, 29.6, 65.6], [134, 33, 63.4], [140, 36, 62],
]
/** Where the gill cover stops the scales, by height. */
const GILL: readonly P3[] = [[28, 130, 0], [36, 131, 0], [42, 125.4, 0], [47, 121.8, 0], [53, 119, 0], [58, 118.4, 0], [68, 121, 0]]
/** A smooth curve through a table's points (Catmull-Rom). */
const along = (table: readonly P3[], v: number, col: 1 | 2): number => {
  const i = Math.min(table.length - 1, Math.max(1, table.findIndex((r) => r[0] >= v)))
  const [a, b] = [table[i - 1]!, table[i]!]
  const [o, c] = [table[i - 2] ?? a, table[i + 1] ?? b]
  const w = b[0] - a[0]
  const t = (v - a[0]) / w
  const ma = ((b[col] - o[col]) / (b[0] - o[0])) * w
  const mb = ((c[col] - a[col]) / (c[0] - a[0])) * w
  return a[col] + t * (ma + t * (3 * (b[col] - a[col]) - 2 * ma - mb + t * (ma + mb - 2 * (b[col] - a[col]))))
}
const row = (f: number) => (x: number) => along(EDGE, x, 1) + (along(EDGE, x, 2) - along(EDGE, x, 1)) * f

/** Where each row begins: fewer rows on the narrow tail stalk, the middle ones running together into the black band. */
const START = [43, 58, 45, 51, 37, 38, 37, 38, 46, 53, 60]
/** One dark dash per scale, end to end along the body: heavy through the flank, fine at the back and the belly. */
const dashes = (rows: readonly number[], width: number, from = 0, to = 134, color = D.dash): Layer => {
  let d = ''
  for (const r of rows) {
    const y = row(0.075 + r * 0.075)
    for (let x = 37.1 + (r % 2) * 1.45; x < to; x += 2.9) {
      if (x + 1.6 > along(GILL, y(x), 1)) break
      // the four middle rows stretch toward the tail until the gaps close
      const end = x + 1.05 + (r > 3 && r < 8 ? 1.6 * Math.min(1, Math.max(0, (49 - x) / 11)) : 0)
      if (x >= Math.max(from, START[r]!)) d += `M${xy([x, y(x)])} L${xy([end, y(end)])} `
    }
  }
  return { d, fill: 'none', stroke: color, strokeWidth: width, clip: true }
}

/** The edge between two tones, stepped scale by scale along a row. */
const steps = (f: (x: number) => number, from: number, to: number) => {
  const y = (x: number) => row(f(x))(x)
  let d = `M${xy([from, y(from)])}`
  for (let x = from; x < to; x += 2.9) d += ` Q${xy([x + 1.45, y(x + 1.45) + 1.4])} ${xy([x + 2.9, y(x + 2.9)])}`
  return d
}

/** A fin built on its rays, front to back: the membrane dips between the tips, the red gathers at the edge. */
const fan = (base: readonly P[], tips: readonly P[], lead: P, trail?: P): Layer[] => {
  const last = tips.length - 1
  const foot = at(base[0]!, base[last]!, 0.5)
  const root = at(foot, at(tips[0]!, tips[last]!, 0.5), -0.12)
  const edge = tips.slice(1).map((p, i) => {
    const mid = at(tips[i]!, p, 0.5)
    return `Q${xy(at(mid, foot, 1.3 / Math.hypot(mid[0] - foot[0], mid[1] - foot[1])))} ${xy(p)}`
  }).join(' ')
  const skin = `M${xy(base[0]!)} Q${xy(lead)} ${xy(tips[0]!)} ${edge} ${trail ? `Q${xy(trail)}` : 'L'} ${xy(base[last]!)} Q${xy(root)} ${xy(base[0]!)} Z`
  const inner = tips.map((t, i) => at(base[i]!, t, 0.76)).reverse()
  const creep = inner.slice(1).map((p, i) => `Q${xy(at(at(inner[i]!, p, 0.5), at(tips[last - i]!, tips[last - i - 1]!, 0.5), 0.5))} ${xy(p)}`).join(' ')
  return [
    part(skin, D.fin),
    part(`M${xy(tips[0]!)} ${edge} L${xy(inner[0]!)} ${creep} Z`, D.rim),
    stroke(tips.slice(1, trail ? last : undefined).map((t, i) => `M${xy(base[i + 1]!)} L${xy(at(base[i + 1]!, t, 0.93))}`).join(' '), D.ray, 0.75),
    { d: skin, fill: 'none', stroke: D.line, strokeWidth: 1.3 },
  ]
}

const TAIL = fan(
  [[43, 45], [42, 46.8], [42, 48], [42, 49.2], [42, 50.8], [42, 52.4], [42, 53.6], [42, 54.8], [43, 56.6]],
  [[4.8, 27.6], [8.2, 34.4], [11.6, 41], [15, 47.4], [12, 51.2], [15, 54.2], [12, 61], [9.2, 68], [7, 75]],
  [27.6, 39], [28.4, 62.8],
)

/** The black band in the tail: one dark streak per middle ray, fused at the root, parting and ending unevenly. */
const BAND = ([[49.1, 20.6, 47.8], [49.8, 15.8, 49.4], [50.6, 12, 51.2], [51.4, 17.2, 52.7], [52, 22, 54]] as const)
  .map(([y, x, end]) => {
    const [c, m] = [x + (39 - x) * 0.3, end + (y - end) * 0.3]
    return `M39 ${y - 0.6} Q${c.toFixed(1)} ${(m - 0.8).toFixed(1)} ${x} ${end} Q${c.toFixed(1)} ${(m + 0.8).toFixed(1)} 39 ${y + 0.6} Z`
  }).join(' ')

/**
 * Dourado — the golden river fish of the Paraná and the Pantanal, "rei do rio". Gold with an olive back, a dark
 * dash on every scale making lines along the body, orange fins edged in red, a black band from the tail stalk
 * out through the fork; the big plated head, the jaw jutting up, the long mouth turning down under a golden eye.
 */
export const dourado: FishArt = {
  body: BODY,
  headEnd: 120,
  tailPivot: [38, 50.8],
  tail: TAIL,
  layers: [
    // the adipose, the anal fin
    part('M51 40.6 C49.4 37 45 35.2 42 36.6 C40.2 37.8 41 41 43.6 44.4 Z', D.fin, D.line, 1.3),
    ...fan([[72, 63], [66, 62], [60, 60], [54, 58], [47, 56]], [[57.6, 75], [54.6, 70.4], [51.6, 66.4], [48.4, 62.8], [44.4, 58.4]], [66.6, 70.8]),
    part(BODY, D.gold),
    // body: the paler lower flank, the belly, the olive back running over the crown to the snout
    shade(`${steps(() => 0.66, 31, 134)} L160 92 L20 92 L20 52 Z`, D.low),
    shade(`${steps((x) => Math.max(0.88, 1.02 - (x - 44) / 110), 44, 134)} L160 92 L44 92 Z`, D.belly),
    shade(`${steps((x) => Math.min(0.2, (x - 41) / 90), 41, 132)} L160 40 L160 0 L41 0 Z`, D.back),
    // head: the dark slit behind the gill cover, the gill cover and its plate, the cheek plate, the pale throat
    shade('M133.6 36 C126 41.6 120 49.4 119.6 56 C119.4 60.4 122 64.4 126.4 68 L160 68 L160 36 Z', D.gill),
    shade('M135 37 C128 42 122 49.6 121.6 55.6 C121.4 60 124 63.6 128.4 66.6 L160 68 L160 37 Z', D.head),
    shade('M130.8 44.4 C126.4 47.8 123.7 52.2 123.9 56 C124.2 59.2 126.4 61.2 129 61.4 C130.6 61.4 130.6 60 130.2 58 C129.6 54 130.2 49.8 131.7 46 C132.2 44.4 131.8 43.7 130.8 44.4 Z', D.plateau),
    shade('M145.6 42 C140 38.8 135.8 40.8 134 46.4 C132.4 52 133.2 58 137 62.4 L158 58 L158 40 Z', D.cheek),
    stroke('M141.4 40 C137.4 40 135.2 42.4 134 46.4 C132.4 52 133 57.4 136.4 61.6', D.plate, 1),
    shade('M125 68 C129.6 63.4 136 60.8 141.6 57.4 L158 50 L158 70 Z', D.jaw),
    // the golden ring round the eye, under the olive crown that hoods it
    part('M144.4 45.7 A3.4 3.4 0 1 0 151.2 45.7 A3.4 3.4 0 1 0 144.4 45.7 Z', D.ring, D.plate, 0.6),
    shade('M126 26 L160 26 L160 47 C156 45.6 153 43.9 149.6 43.3 C145.6 42.8 143.4 41.2 140.4 39.8 C138 38.6 135.8 37.8 133.4 37.6 C131 37.4 128 37 126 36 Z', D.back),
    dashes([0, 1, 2, 9, 10], 0.7),
    dashes([3, 8], 1),
    dashes([4, 5, 6, 7], 1, 50),
    dashes([4, 7], 1.1, 42, 50, D.merge),
    dashes([5, 6], 1.1, 45, 50, D.merge),
    dashes([4, 7], 1.25, 0, 42, D.band),
    dashes([5, 6], 1.25, 0, 45, D.band),
    part(BAND, D.band),
    // the mouth inside, dark, with the upper teeth: the jaw covers it but for a slit, until it opens
    shade('M157 47.8 C151 49.4 147 51.6 143.6 54.8 C142.8 56.4 143 58.6 145 60 L158 58 Z', D.mouth),
    part('M155 49.2 L154.3 51.4 L153.1 49.8 Z M152.6 50 L151.8 52.2 L150.6 50.7 Z M150.1 51 L149.2 53 L148.1 51.8 Z M147.6 52.2 L146.7 53.8 L145.8 53 Z', D.tooth),
    // the upper jaw: a long plate from the snout to behind the eye
    part('M157.2 47.4 C151.6 48.2 146.2 50.6 141.6 54.4 C140.2 55.8 139.8 57.8 141 58.2 C142 58.4 142.8 56.8 143.8 55.8 C147.6 52.8 151.6 50.8 157 49.3 Z', D.lip),
    stroke('M154.6 47.9 C150 48.8 145.8 51 141.6 54.4 C140.2 55.8 139.8 57.8 141 58.2', D.plate, 0.7),
    stroke(BACK, D.line, 1.4),
    stroke(`M131.6 64 ${BELLY}`, D.line, 1.4),
    dots([[153, 45, 0.6]], D.line),
  ],
  fins: [
    {
      name: 'dorsal',
      pivot: [94, 29.4],
      under: true,
      layers: fan([[95, 30], [90, 32], [85, 34], [80, 35], [75, 36]], [[73.4, 14], [73.6, 19], [73.2, 23.6], [72.4, 28], [71, 33]], [86, 19.4]),
    },
    {
      name: 'ventral',
      pivot: [96, 65.6],
      under: true,
      layers: fan([[99, 64.6], [96, 64], [93, 63.6], [90.6, 63]], [[84.4, 76.4], [83.8, 72.4], [85, 69], [87.6, 65.6]], [93, 73]),
    },
    {
      name: 'jaw',
      pivot: [132, 63.6],
      layers: [
        part('M157 49.6 C152.4 52 148 54.4 143.6 56.2 C141 58.2 137.4 60.8 133.4 63 L131.6 64 C137.6 62.6 143.4 61.1 149 58.9 C154.6 56.6 158 54.4 158.4 51.6 C158.6 50 158 49.2 157 49.6 Z', D.jaw),
        stroke('M131.6 64 C137.6 62.6 143.4 61.1 149 58.9 C154.6 56.6 158 54.4 158.4 51.6 C158.6 50 158 49.2 157 49.6 C152.4 52 148 54.4 143.6 56.2', D.line, 1.4),
      ],
    },
    {
      name: 'pectoral',
      pivot: [119, 60.4],
      layers: fan([[119.6, 61.8], [119.2, 60.9], [118.7, 60], [118.2, 59.2]], [[102.4, 73], [100.6, 69], [100.8, 65], [103, 61.4]], [112.4, 70.4], [111, 57.6]),
    },
  ],
  eyes: [{ cx: 147.8, cy: 45.7, r: 2.4 }],
}

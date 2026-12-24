import { dots, part, shade, stroke } from './helpers'
import type { FishArt, Layer } from './types'

const T = {
  olive: '#7E8C42',
  back: '#69783B',
  crown: '#5F6D35',
  gold: '#949B4A',
  dark: '#2A2F2A',
  cheek: '#CFBE94',
  throat: '#DED1AE',
  plate: '#8C8A4C',
  lip: '#B7A173',
  crease: '#A89970',
  gill: '#4A5426',
  striae: '#77763F',
  scale: '#5F6C31',
  scaleDark: '#3A413A',
  ring: '#D6A83C',
  fin: '#363E34',
  finWarm: '#56613C',
  ray: '#191E1A',
  mouth: '#3A1B17',
  tooth: '#EFE6CC',
  line: '#141815',
}

type P = readonly [number, number]
const at = (a: P, b: P, t: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
const xy = (p: P) => `${Math.round(p[0] * 10) / 10} ${Math.round(p[1] * 10) / 10}`

/**
 * The outline, in the two pieces that are drawn as lines. Traced over today's silhouette (Leo's fish), corrected on living
 * fish: 1.9 long to deep, highest just before the middle, the head a good third of the length, a blunt snout, thick lips, and a
 * real tail stalk, a quarter of the depth. The lower jaw is its own piece (`fins`): here the outline turns in under the lip.
 */
const BACK =
  'C39 41 42.4 39.8 45.6 38 C52 33.8 58.6 28.8 66 25 C76.4 19.8 89 16.8 102 16.8 C115.6 16.8 128 20.8 137.4 28 ' +
  'C144.8 33.8 150.6 40.2 153.8 45.2 C155 47 155.2 48 155 48.8 C156 49.8 156 51.2 154.9 51.8'
const BELLY = 'C131 75 122 79.4 111 80.9 C99 82.4 87.4 81.4 76.6 78.4 C66 75.2 56.4 69.4 49.4 63.4 C45.6 60.2 41 58.2 35.4 57.7'
/** Behind the stalk the scaled skin ends in small scallops over the root of the tail, with no line. */
const BODY =
  `M35.4 41.4 ${BACK} C152 56 146 64 138.4 69.6 ${BELLY} Q32.6 57.2 32.4 55.6 Q29.8 55.8 29.6 53.8 ` +
  'Q26.8 53.6 27.2 51.4 Q25.2 50 27 48 Q26.6 45.8 29.4 45.4 Q29.6 43.4 32.2 43.6 Q32.8 41.8 35.4 41.4 Z'

/** Soft-edged shapes from their corners, "x,y x,y …", split by "/". */
const blobs = (shapes: string) =>
  shapes.split('/').map((shape) => {
    const p = shape.trim().split(' ').map((c) => c.split(',').map(Number) as unknown as P)
    const mid = (i: number) => xy(at(p[i % p.length]!, p[(i + 1) % p.length]!, 0.5))
    return `M${mid(0)} ${p.map((_, i) => `Q${xy(p[(i + 1) % p.length]!)} ${mid(i + 1)}`).join(' ')} Z`
  }).join(' ')

/** The black of the flank, climbing in uneven tufts and leaving the breast pale; the dusky fringe that softens it; the dark back. */
const NIGHT =
  '18,50.6 26,50.6 30,49.4 33,50.2 36,48 39,48.6 41,46.6 43.4,47.4 45,45.2 48,44.8 49.4,46.2 52,46.2 53.4,44 56.4,43.4 57.6,41.6 60.2,41.4 61.4,43.4 64.6,43.2 65.8,45 68.6,44.4 69.6,42.2 72.6,41.8 74,40.2 77,40.8 78,43.6 80.2,44.4 80.8,47.6 83.4,50.4 86.4,50 87.4,51.8 90.8,52.6 94,51.4 96.2,52.2 97.2,49.6 99.4,49.2 100.8,52 101.4,55.4 104.4,56.8 107.4,56 109.4,57.4 110.2,60 112.6,61.8 116,62.4 117,65 114.4,67.6 112.4,67 111.6,70 108.4,70.4 107.6,73.2 104,72.8 102,75.6 98.6,75 96.6,78 92.6,77.6 90,80.4 86,80 84,86 84,96 18,96/' +
  '83.6,45 85.6,44.4 86.2,46.6 84.2,47.2/91.2,48.6 92.6,48.2 93,49.8 91.6,50.2/105.8,51.8 107.4,51.2 108,53 106.4,53.6/50.6,41.6 52,41.2 52.4,42.6 51,43/96.4,79.8 98,79 98.6,80.6 97,81.2'
const DUSK =
  '18,48 28,48 32,46.8 36,45.4 40,45.6 42.6,43.6 46,42 49.6,43.2 52,41.6 54.6,39.8 58.4,38.6 62,39.8 65,40.6 67.6,39.2 70.6,38.6 74.4,36.8 78.4,38 81,41.4 84.6,42 87,45.4 90.6,46.6 93.6,45.4 97,45.6 101,46 103.6,49.8 107,49.6 110,51.4 112,54.6 113.6,57.8 118,60 118,64 60,64 18,64'
const RIDGE =
  '18,42.6 30,43 36,43.6 41,42.4 44.6,42.8 47.6,40.6 51,40.4 53,37.6 57,37 59.4,34.2 63.4,33.8 65.6,31.2 70,31.4 73,28.8 77.6,29.4 81,27 86,28 89.4,26 95,27.4 99,25.6 104,27.4 107.6,26.2 111.6,28.8 115,28.4 118,31.6 122,31 128,34 140,30 140,0 18,0'

/** Straight-line lookup in a table of [where, value] pairs. */
const look = (table: readonly P[], v: number): number => {
  const i = Math.min(table.length - 1, Math.max(1, table.findIndex((r) => r[0] >= v)))
  const [a, b] = [table[i - 1]!, table[i]!]
  return a[1] + ((b[1] - a[1]) * (v - a[0])) / (b[0] - a[0])
}
/** The body's top and bottom, which the rows of scales follow; the gill cover's rear edge by height. */
const TOP: readonly P[] = [[28, 41], [38, 41.2], [45.6, 38], [55, 31.4], [66, 25], [78, 20.2], [90, 17.6], [102, 16.8], [112, 17.4], [122, 20], [130, 24]]
const LOW: readonly P[] = [[28, 58], [38, 58.4], [45.6, 60.6], [55, 67.8], [66, 74.6], [78, 78.8], [90, 80.9], [102, 81.6], [112, 80.8], [122, 78.4], [130, 75]]
const GILL: readonly P[] = [[16, 131], [28, 126], [36, 117.6], [44, 113.4], [54, 112.4], [62, 114.6], [70, 121], [82, 132]]
const ROWS = 19
type Scale = { x: number; y: number; h: number }
/** Every scale of the flank, in staggered rows that close up toward the tail. */
const SCALES: readonly Scale[] = Array.from({ length: ROWS }, (_, r) => {
  const out: Scale[] = []
  let x = 39 + (r % 2) * 1.4
  for (let k = 0; x < 128; k++) {
    const h = (look(LOW, x) - look(TOP, x)) / ROWS
    const y = look(TOP, x) + h * (r + 0.5)
    // half as many on the narrow stalk
    if (x > 50 || r % 4 < 2 === (k % 2 === 0)) out.push({ x, y, h })
    x += 1.5 + h * 0.6
  }
  return out
}).flat().filter((s) => s.x < look(GILL, s.y) - 0.8)
/** Roughly where the black begins, from above and toward the breast: the scales on it have its own tone. */
const DEEP: readonly P[] = [[20, 51], [44, 47.4], [58, 45], [66, 50], [74, 44], [84, 52], [94, 52], [104, 58], [118, 65]]
const FRONT: readonly P[] = [[40, 116], [62, 112], [67, 109.4], [70, 106.6], [73, 102.6], [76, 96.6], [78, 92.4], [80, 86.6], [84, 78]]
const inBlack = (s: Scale) => s.y - look(DEEP, s.x) > 2.2 && s.x < look(FRONT, s.y)

/** The free edge of every scale as one short crescent, a shade away from the skin under it: a whisper, never an outline. */
const scales = (keep: (s: Scale) => boolean, color: string, width: number): Layer => ({
  d: SCALES.filter(keep).map(({ x, y, h }) => `M${xy([x + h * 0.2, y - h * 0.36])} Q${xy([x - h * 0.26, y])} ${xy([x + h * 0.2, y + h * 0.36])}`).join(' '),
  fill: 'none', stroke: color, strokeWidth: width, clip: true,
})

type Fan = { roots: readonly [P, P]; tips: readonly P[]; lead: P; trail: P; dip?: number; warm?: number; width?: number; foot?: P }
/** A fin on its rays: they fan from the base in a bent sheaf, the skin dips between them, an olive tone runs out along them. */
function fan({ roots: [r0, r1], tips, lead, trail, dip = 0.7, warm = 0.5, width = 1.6, foot }: Fan): Layer[] {
  const last = tips.length - 1
  const root = tips.map((_, i) => at(r0, r1, i / last))
  const mid = (i: number) => at(root[i]!, tips[i]!, 0.5)
  const bend = tips.map((_, i): P => {
    const [m, a, b, t] = [mid(i), mid(0), mid(last), i / last]
    return [m[0] + (lead[0] - a[0]) * (1 - t) + (trail[0] - b[0]) * t, m[1] + (lead[1] - a[1]) * (1 - t) + (trail[1] - b[1]) * t]
  })
  const on = (i: number, t: number): P => at(at(root[i]!, bend[i]!, t), at(bend[i]!, tips[i]!, t), t)
  const edge = tips.slice(1).map((p, i) => {
    const [m, q] = [at(tips[i]!, p, 0.5), at(mid(i), mid(i + 1), 0.5)]
    return `Q${xy(at(m, q, (2 * dip) / Math.hypot(m[0] - q[0], m[1] - q[1])))} ${xy(p)}`
  })
  const skin = `M${xy(root[0]!)} Q${xy(bend[0]!)} ${xy(tips[0]!)} ${edge.join(' ')} Q${xy(bend[last]!)} ${xy(root[last]!)}${foot ? ` Q${xy(foot)} ${xy(root[0]!)} Z` : ''}`
  // the warm tone goes equally far along every ray, long or short
  const long = tips.map((t, i) => Math.hypot(t[0] - root[i]![0], t[1] - root[i]![1]))
  const mean = long.reduce((a, b) => a + b, 0) / long.length
  const glow = (i: number) => Math.min(0.78, (warm * mean) / long[i]!)
  const fingers = tips.flatMap((_, i) => {
    const t = glow(i)
    const tip = on(i, t * (i % 2 ? 0.9 : 1.16))
    return i < last ? [tip, at(on(i, t * 0.62), on(i + 1, glow(i + 1) * 0.62), 0.5)] : [tip]
  })
  const ray = (i: number, a: number, b: number) => `M${xy(on(i, a))} Q${xy(at(on(i, (a + b) / 2), at(on(i, a), on(i, b), 0.5), -1))} ${xy(on(i, b))}`
  const inner = tips.map((_, i) => i).slice(1, last)
  return [
    part(skin, T.fin),
    part(`M${xy(root[0]!)} L${fingers.map(xy).join(' L')} L${xy(root[last]!)} Z`, T.finWarm),
    stroke(inner.map((i) => ray(i, 0.12, 0.93)).join(' '), T.ray, 0.6),
    stroke(tips.slice(1).map((_, i) => `M${xy(at(on(i, 0.66), on(i + 1, 0.66), 0.5))} L${xy(at(on(i, 0.92), on(i + 1, 0.92), 0.5))}`).join(' '), T.ray, 0.42),
    stroke(skin, T.line, width),
  ]
}

/**
 * Tambaqui, the fruit eater of the flooded forest, still drawn off the shared cartoon face: accuracy over cuteness. A dark
 * olive back over an olive flank, the black of the belly climbing it in blotches; the big gill cover, a soft golden rim round a
 * brown plate with fine striae; olive down to the plate under the eye, then the pale cheek, heavy jaw and breast; thick lips
 * that close over the molars it cracks nuts with; an adipose fin with rays, which tells it from a pacu.
 */
export const tambaqui: FishArt = {
  body: BODY,
  headEnd: 116,
  tailPivot: [38, 49.6],
  tail: fan({
    roots: [[37, 43.4], [37, 56.2]],
    tips: [[5.6, 16], [5.2, 20.4], [6, 25.4], [8, 30.4], [11, 35.2], [14.8, 39.6], [18.2, 43.8], [20.8, 47.2], [21.8, 50.2], [20.6, 53], [17.8, 56.6], [14.4, 60.8], [10.4, 65.6], [7.2, 71], [5.2, 76.6], [4.4, 81.6], [4.8, 86]],
    lead: [23.4, 27], trail: [23, 73.6], warm: 0.5, dip: 0.45,
  }),
  layers: [
    // the adipose fin, with its rays
    part('M52.4 34.4 C50.4 30 46.4 27.8 43 29.2 C41 30.2 41.6 34 44.6 39 Z', T.fin),
    stroke('M49.4 34.6 L46.6 31.2 M47.4 36 L44.6 32', T.ray, 0.55),
    stroke('M52.4 34.4 C50.4 30 46.4 27.8 43 29.2 C41 30.2 41.6 34 44.6 39', T.line, 1.5),
    part(BODY, T.olive),
    // the back, darker; the pale breast; the black flank in its dusky fringe; then the scales, tone on tone
    shade(blobs(RIDGE), T.back),
    shade(blobs(DUSK), T.back),
    scales((s) => !inBlack(s), T.scale, 0.5),
    shade('M126 62 C121 64 114 64.4 109 66 C101 69.6 92 75 82 79 L82 96 L140 96 L140 62 Z', T.throat),
    shade(blobs(NIGHT), T.dark),
    scales(inBlack, T.scaleDark, 0.45),
    // head: smooth skin; the gill cover, its soft rim and then the bony plate; the crown; the striae
    shade('M127 27.4 C117.4 33.6 112.2 44 112.6 54 C113 63.4 118 70.6 125 73.4 C129.6 75 134.4 73.6 138.4 70.4 L164 70 L164 40 Z', T.olive),
    shade('M127 27.4 C117.4 33.6 112.2 44 112.6 54 C113 63.4 118 70.6 125 73.4 L128 60 L128 34 Z', T.gold),
    shade('M129 31.4 C121.6 36.6 117 45.4 117 54 C117.2 61.8 120.6 67.6 126 70.4 L130 62 C131.4 55 129.6 50.4 131.4 45.6 C132.6 42.2 132.4 38 129 31.4 Z', T.plate),
    shade('M127 27.4 C124.6 28.8 122.4 30.6 120.6 32.6 C121.6 35 123.4 35.6 125.8 35 C131.6 33.8 138.4 36.4 143.8 39.8 C148 42.4 152 45 158 46.6 L158 0 L127 0 Z', T.back),
    stroke('M123.8 40.4 Q121.8 41 120.6 42 M125 43 Q121.4 44.2 119.2 46 M123.2 46.4 Q120.6 47.6 118.6 49.6 M124.6 48.4 Q121 50.6 118.4 53.6 M123 52.2 Q120.6 54.2 118.8 57 M124.4 54 Q121.6 56.8 119.8 60.4 M124.2 57.6 Q122.4 59.6 121.2 62.4', T.striae, 0.45),
    // cheek and throat: pale up to the plate under the eye, up along the preopercle, ragged on the gill cover
    shade('M158 50 L147 54.2 C143.6 58.4 136.8 60.8 132.6 57.8 C131.4 56.8 130.4 55 129.6 53.4 C128.8 56.4 128.8 59 127 60.8 C125.6 62.2 124.6 61.4 123.6 63.2 C122.6 65 120.8 64.6 119.4 65.8 C118.4 66.3 117.4 66.4 116.2 66.4 C118 70 121 72 125 73.4 C129.6 75 134.4 73.6 139 69 L164 60 Z', T.cheek),
    shade('M147 54.2 C143.6 58.4 136.8 60.8 132.6 57.8 C137.4 58.4 142.6 57 147 54.2 Z', T.gold),
    shade('M129.7 53.4 C130.8 59 130.2 64.6 127.4 69.8 C128.8 64.6 129.4 59 129.7 53.4 Z', T.crease),
    stroke('M129 31.4 C121.6 36.6 117 45.4 117 54 C117.2 61.8 120.6 67.6 126 70.4', T.crown, 0.8),
    stroke('M118.6 68.8 C120.4 71 122.4 72.4 125 73.4 C128.6 74.8 132 74.2 135.4 72', T.crease, 1),
    stroke('M127 27.4 C117.4 33.6 112.2 44 112.6 54 C112.9 60 115 65 118.6 68.8', T.gill, 1.2),
    stroke(`M35.4 41.4 ${BACK}`, T.line, 1.6),
    stroke(`M138.4 69.6 ${BELLY}`, T.line, 1.6),
    dots([[149.4, 42.6, 0.9]], T.line),
    part('M138.9 47 A5.1 5.1 0 1 0 149.1 47 A5.1 5.1 0 1 0 138.9 47 Z', T.ring),
    // the mouth inside, dark, with the upper molars; the jaw covers it until it opens
    shade('M156 51.6 C152 52.3 149.6 53.1 147 54.2 L149 56.6 L156.8 57.4 Z', T.mouth),
    part('M154.6 51.8 Q154.8 53.9 153.7 53.9 Q152.6 53.9 152.7 52.3 Z M152.7 52.3 Q152.9 54.3 151.8 54.4 Q150.7 54.5 150.8 52.9 Z M150.8 52.9 Q151 54.7 150 54.9 Q149 55 149 53.6 Z', T.tooth),
    // the upper lip, thick and fleshy
    part('M155 48.8 C156 49.8 156 51.2 155 51.8 C152.2 52.3 149.6 53.2 147.2 54.2 C145.8 54.1 146.6 52.4 148.8 51.2 C151 50.2 153 49.9 155 48.8 Z', T.lip),
    stroke('M155 52 C152.2 52.4 149.6 53.3 147.2 54.2', T.line, 0.9),
  ],
  fins: [
    {
      name: 'dorsal', pivot: [87, 19], under: true,
      layers: fan({
        roots: [[90, 20], [64, 29]],
        tips: [[61.8, 4.4], [60.2, 7.8], [59.3, 11], [58.8, 13.8], [58.4, 17], [58.2, 20.2], [58.6, 23.4], [59.6, 26.4]],
        lead: [79, 8.4], trail: [62, 28], warm: 0.55, dip: 0.5,
      }),
    },
    {
      name: 'anal', pivot: [74, 76], under: true,
      layers: fan({
        roots: [[77, 76], [49, 60]],
        tips: [[60.6, 94.4], [57.2, 92], [54.2, 88.6], [51.6, 84.8], [49.4, 80.8], [47.6, 76.6], [46, 72.4], [44.8, 68.2], [44, 64.4]],
        lead: [71, 88.4], trail: [46.4, 62.4], warm: 0.46, dip: 0.55,
      }),
    },
    {
      name: 'ventral', pivot: [105, 79.6], under: true,
      layers: fan({
        roots: [[108, 79], [101, 79]],
        tips: [[88.6, 94.6], [88.2, 91.6], [89, 88.6], [90.6, 85.8], [93, 83.4]],
        lead: [101, 89], trail: [96, 81.6], warm: 0.5, dip: 0.5, width: 1.5,
      }),
    },
    {
      name: 'jaw', pivot: [139, 66],
      layers: [
        part('M147 54.4 C149.4 53.6 152 52.8 154.4 52.7 C156.8 52.6 157.7 54.4 157 56.4 C155.4 60.4 149.6 63.4 145 66 C142.6 67.4 140.8 67.9 138.4 69.6 L137.4 66.4 C141 63 144.6 59.6 147 54.4 Z', T.cheek),
        part('M147 54.4 C149.4 53.6 152 52.8 154.4 52.7 C156.8 52.6 157.7 54.4 157 56.4 C156.4 57.6 155.2 57.4 154 56.6 C151.8 55.2 149.4 56 147 54.4 Z', T.throat),
        part('M146.8 53.9 C149.4 52.9 152 52.1 154.5 51.9 C157.5 51.8 158.55 54.3 157.73 56.68 L156.27 56.12 C156.7 54.8 156.2 53.6 154.4 53.5 C152 53.5 149.6 54.2 147.3 54.9 C146.4 55.1 146.1 54.2 146.8 53.9 Z', T.line),
        stroke('M157 56.4 C155.4 60.4 149.6 63.4 145 66 C142.6 67.4 140.8 67.9 138.4 69.6 L136.6 70.88', T.line, 1.6),
      ],
    },
    {
      name: 'pectoral', pivot: [117.8, 70.2],
      layers: fan({
        roots: [[118.6, 71.4], [117.4, 69]],
        tips: [[95, 81], [94.6, 79], [95.8, 76.8], [98.2, 74.6], [101.4, 72.6]],
        lead: [108.4, 79.4], trail: [109.6, 69.4], warm: 0.42, dip: 0.4, width: 1.4, foot: [119.6, 69.6],
      }),
    },
  ],
  eyes: [{ cx: 144, cy: 47, r: 4.1 }],
}

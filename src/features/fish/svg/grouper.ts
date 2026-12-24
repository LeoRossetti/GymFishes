import { dots, part, shade, stroke } from './helpers'
import type { FishArt, Layer } from './types'

const G = {
  body: '#7C3B26',
  back: '#5C291B',
  low: '#A2592B',
  belly: '#E0A03E',
  head: '#8A432E',
  blotch: '#DDD694',
  fin: '#3B211A',
  ray: '#1F110C',
  margin: '#E9E3BC',
  hot: '#C8742C',
  flag: '#F4A92F',
  lip: '#A9573D',
  chin: '#BE6E4B',
  gill: '#43190F',
  ring: '#E2A540',
  mouth: '#35100C',
  line: '#1E0E09',
}

type P = readonly [number, number]
const at = (a: P, b: P, t: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
const xy = (p: P) => `${Math.round(p[0] * 10) / 10} ${Math.round(p[1] * 10) / 10}`

/**
 * Traced from Rabeling's big adult in side view, checked on Cassez's: 2.9 long to deep with the tail, highest just
 * behind the nape, the head two fifths of the body, a steep heavy forehead, a tail stalk a third of the depth.
 * The lower jaw is its own piece (`fins`), so here the outline turns in under the lip and leaves a dark mouth.
 */
const BACK =
  'M28 41.9 C30.6 42.8 34.8 40.5 39 37.8 C46.4 33.2 55 28.4 64.4 25 C74.4 21.6 86 19.9 97 19.8 C107.4 19.7 116 21 124 24 ' +
  'C131.8 27 138.4 32.2 143.8 37.6 C147 40.8 149.6 43.4 152 45.2 C154.6 46.4 156.4 48.2 156.2 50 C156.1 51 155.6 51.5 154.8 51.9'
const BELLY = 'M134.6 68.6 C125 70.8 116 72.6 107.6 73.4 C97 74.6 87 74.2 78 72.6 C68.6 70.6 60 67.2 52 64.4 C44.4 61.8 32 59.6 28 61'
const BODY = `${BACK} C154.4 55 151 58.6 146 61.6 C142 64 138 66.8 134.6 68.6 ${BELLY.slice(BELLY.indexOf('C'))} C26 56 26 47 28 41.9 Z`

/** Ragged shapes with their corners worn down: each one is "x,y x,y …", split by "/". */
const worn = (shapes: string) =>
  shapes.split('/').map((s) => {
    const p = s.trim().split(' ').map((c) => c.split(',').map(Number) as unknown as P)
    const n = p.length
    return `${p.map((c, i) => `${i ? 'L' : 'M'}${xy(at(c, p[(i + n - 1) % n]!, 0.32))} Q${xy(c)} ${xy(at(c, p[(i + 1) % n]!, 0.32))}`).join(' ')} Z`
  }).join(' ')

/** The marks, traced from a live fish: rough upright series that break into specks down the flank, streaks off the eye. */
const FLANK =
  '105.1,20 110.2,20.6 108,25.4 108.6,28.4 107.2,30.2 108.4,33.1 109.1,36.4 107.4,38.4 104.8,34.4 102.8,33.6 102.4,31.6 99.8,32.4 100,29.8 102.6,27.7 100.5,24 101.8,21.4/' +
  '89.3,20.4 93.2,21 93.2,26.6 91.5,27.9 92.4,32.6 89.9,32.3 88.6,32.7 90.4,34.1 88.4,36.1 90.4,37.3 90.6,40.1 88.4,40.9 90.1,42.3 90.1,44.7 88.3,45.3 85,44 86.4,40.2 86.8,36.2 83.8,35.7 84.9,33.3 84.7,31.6 86.9,27.9 84.9,27.8 86.5,22/' +
  '111,28.6 112.2,29.4 111.8,31 110.4,30.2/102,35.4 103.4,36.6 103.2,38.4 101.6,38 101,36.4/82.2,26.4 83.4,27.6 82.8,29.6 81.4,28.6/82.6,38.4 83.8,39.6 82.8,41.4 81.6,40.4/93.6,39.8 94.6,41 93.8,42.6 92.6,41.4/65,40 66,41.6 64.8,43 63.8,41.4/76.8,41.8 77.4,43.6 76.4,45.4 75.4,44/' +
  '76.8,23.8 77.1,26.3 77.5,29.6 75.8,29.7 74.6,33 73,31 71.4,33.4 70,34.4 70.4,37 68.2,36.4 69.6,32.1 68.4,26.9 70.5,25.3 73.8,24.1/' +
  '59.3,29.7 61.8,31 62,33.1 60.7,33.2 59.8,34.6 58.2,31.1/80.7,30.6 80.8,33.8 79.3,34.9 78.8,38.7 79.9,41.6 78.7,44.2 77.8,40.6 78.2,36.4 77.4,33.1/' +
  '61.9,34.8 63.6,36.2 62.3,39.9 61,40.9 61.4,43.8 60.3,46.4 61.7,51.3 62.2,56.1 61,56.7 59,51.6 60.2,49.3 59.1,48 59.5,45.1 60.6,42.3 59.5,38.2/' +
  '72.7,37.8 74.2,38.6 73.2,40.3 71,40.6 73.1,42.3 71.6,46.3 73.1,48.8 74.4,52.7 75.1,55.9 75,60.5 73.1,56.7 71.9,53.2 70.1,51.8 71.3,46.9 68.7,45.8 67.6,41.5 69.5,39.5/' +
  '96.4,27.9 97.5,30.4 99,30.2 97,33.1 94.8,30.6/65.8,33.5 66.2,36.4 65.5,37.8 65,35/97.1,38.8 100.1,40.9 98.3,42.7 96.1,40.8/88.2,46.8 90.3,50.6 86.3,51.1 85.2,49.3/' +
  '52.2,37.7 53,38.4 52.8,40.1 51.6,39.4/54.1,39.8 54.6,41.9 53.4,42.8 53.2,40.7/31.9,44 33.8,45.4 31.4,46.4 29.6,47.7 30,45.4/45.8,43.2 44.5,44.7 42.5,44.6 43.4,42.6/' +
  '38,49.3 39.2,51.2 37.8,52 37,50.8/47.8,50.3 48.5,51 48.1,52.6 44.9,54.7 45.5,52.4/33,52.8 33.6,55.4 32.6,57 31.8,55/39.9,53.9 40.5,54.9 39.1,56 38.4,54.9/53.6,52.4 54.4,55 53.4,55.8 52.6,53.7/' +
  '67,53.8 68,57 66.2,57.2 66,54.8/46.3,55.2 47.8,57 47,58.6 45.6,56.6/79.3,47.6 80.2,51 78.3,51.6 78.3,48.8/82.3,53 83.8,54 84.7,59.1 84.2,62.6 82.2,59.4 80.8,55/67.6,61.4 69.3,64.1 67.6,64.8 66.4,62.4/' +
  '78.1,62.7 79.4,64 77.8,65.8 77,64/74.1,65.2 76.4,66.6 75.4,68.4 73.7,66.6/61.7,59.3 63,61 61.9,62.6 60.8,61/58,60.6 58.8,61.8 57.6,62.4 57,61.4/50.6,58.6 51.6,59.8 50.4,60.8 49.6,59.6/101.1,46.6 103,48 101.4,51 100,48.6/94.6,45.8 95.6,46.8 94.4,48 93.6,46.8'
const FACE =
  '117.2,22.4 121.8,24 118.4,26.8 123.7,28.8 124.1,30.4 121.7,32 116.4,31.6 114.8,28.9 113.1,29.8 111.6,26.6 113.7,25.2/126.6,27.4 129.5,28.4 131.4,30.9 130,31.6 126.1,29.6/' +
  '123.8,32.4 127.2,33.9 131,34.8 136.4,37.6 134.6,40.6 131.4,39.4 128.4,38 126.6,35.6 123,33.6/119,36.4 122.7,35.6 121.4,38 123.2,40.6 118.6,43.6 114.6,42 116.2,38.4/112.4,38.4 113.6,40.4 110.9,42.6 108.6,41.4/' +
  '108.9,45 110.8,47.1 108.9,48.6 106.8,46.4/117,48 119.3,49.8 118.2,52 115.4,50.6/111.4,51 114.6,52.2 113.8,55.2 111,54.4/135.8,48.4 136.4,50 132.8,51.2 131,53.6 129.6,52.8 130.4,50.4 133,48.8/128.4,53.4 129,55 126.6,57.6 125.2,56.6 126.4,54.4/123,57.6 123.4,59.4 121.4,60.6 120.8,59/' +
  '118.9,57 119.8,59 118.2,61.8 116.6,60.6/126.8,43.6 129.2,44.2 127.6,46.2 125.6,45.4'

type Fan = { roots: readonly P[]; tips: readonly P[]; lead: P; trail: P; warm: readonly (readonly [string, number])[]; from?: number; width?: number }
/** A soft fin on its rays: dark skin, a thin pale rim, the warm colours of the base running out along the rays, which fork near the edge. The base has no line. */
function fan({ roots, tips, lead, trail, warm, from = 0.14, width = 1.4 }: Fan): Layer[] {
  const last = tips.length - 1
  const root = (i: number) => roots[Math.min(i, roots.length - 1)]!
  const skin = (cut: number) => {
    const p = tips.map((t, i) => at(t, root(i), cut / Math.hypot(t[0] - root(i)[0], t[1] - root(i)[1])))
    const edge = p.slice(1).map((q, i) => {
      const [a, b, d] = [p[i - 1] ?? lead, p[i]!, p[i + 2] ?? trail]
      return `C${xy([b[0] + (q[0] - a[0]) / 6, b[1] + (q[1] - a[1]) / 6])} ${xy([q[0] - (d[0] - b[0]) / 6, q[1] - (d[1] - b[1]) / 6])} ${xy(q)}`
    })
    return `M${xy(root(0))} Q${xy(lead)} ${xy(p[0]!)} ${edge.join(' ')} Q${xy(trail)} ${xy(root(last))}`
  }
  const between = (i: number): readonly [P, P] => [at(root(i), root(i + 1), 0.5), at(tips[i]!, tips[i + 1]!, 0.5)]
  const inner = tips.map((_, i) => i).slice(1, last)
  const fingers = (glow: number) => inner.flatMap((i) => {
    const out = [at(root(i), tips[i]!, glow * (i % 2 ? 0.9 : 1.06))]
    return i < last - 1 ? [...out, at(...between(i), glow * 0.72)] : out
  })
  /** A ray from a share of the way out to just short of the rim. */
  const ray = ([r, t]: readonly [P, P], start: number) => `M${xy(at(r, t, start))} L${xy(at(t, r, 2.3 / Math.hypot(t[0] - r[0], t[1] - r[1])))}`
  return [
    part(skin(0), G.margin),
    part(skin(1.5), G.fin),
    ...warm.map(([tone, glow], i) => part(`M${xy(root(0))} L${fingers(glow).map(xy).join(' L')} L${xy(root(last))} Q${xy(at(tips[last >> 1]!, root(last >> 1), 1 + i * 0.12))} ${xy(root(0))} Z`, tone)),
    stroke(inner.map((i) => ray([root(i), tips[i]!], from + (i % 2) * 0.07)).join(' '), G.ray, 0.65),
    stroke(inner.slice(0, -1).map((i) => ray(between(i), 0.68)).join(' '), G.ray, 0.5),
    stroke(skin(0), G.line, width),
  ]
}

const TAIL = fan({
  roots: [[34, 43], [34, 44.6], [34, 46.4], [34, 48.4], [34, 50.4], [34, 52.4], [34, 54.4], [34, 56.4], [34, 58.2], [34, 59.8]],
  tips: [[15, 33.6], [10.6, 33], [6.8, 36.2], [4.2, 41.8], [3, 48], [3, 54.4], [4.2, 60.6], [6.8, 66.4], [10.6, 69.6], [15, 69]],
  lead: [25, 42.6], trail: [25, 60.4], warm: [[G.body, 0.44]], from: 0.36, width: 1.6,
})

/** The eleven dorsal spines, base and tip, leaning back; the third the longest. */
const SPINES: readonly (readonly [P, P])[] = [
  [[113.6, 24], [108.2, 13.2]], [[109, 24], [101.8, 7.6]], [[104.2, 24], [95.4, 5]], [[99.2, 24], [89.2, 5.2]], [[94.2, 24], [83.4, 6.6]], [[89.2, 25], [78, 8.6]],
  [[84.4, 26], [73, 10.8]], [[79.6, 27], [68.4, 12.9]], [[75, 28], [64.2, 14.9]], [[70.4, 29], [60.4, 16.8]], [[66, 31], [57.2, 18.4]],
]
const notch = (i: number): P => (SPINES[i + 1] ? at(...SPINES[i + 1]!, i ? 0.6 : 0.46) : [54, 19])
/** Behind each tip the membrane falls steeply to the front of the next spine. */
const web = (i: number) => {
  const [t, n] = [SPINES[i]![1], notch(i)]
  return `Q${xy([t[0] * 0.55 + n[0] * 0.45 + 1, t[1] * 0.35 + n[1] * 0.65])} ${xy(n)}`
}
const SPINY = `M${xy(SPINES[0]![0])} ${SPINES.map(([, t], i) => `L${xy(t)} ${web(i)}`).join(' ')} L62 34 Z`
const SOFT = fan({
  roots: [[66, 30], [62, 32], [58, 34], [54, 36], [50, 37], [46, 39], [42, 41], [40, 42.4], [38, 43.6]],
  tips: [[56.6, 19.8], [51, 18.2], [45, 18.8], [39.8, 21], [35.2, 24.6], [31.6, 29.2], [29.4, 34], [28.9, 38], [30.6, 41.8]],
  lead: [60, 23], trail: [33, 43.4], warm: [[G.back, 0.62]],
})

/** The gill cover's edge: down from the nape to its blunt point, then slanting forward to the throat. */
const GILL = 'M119.6 35.6 C114 37 108.8 39.6 105.2 42.6 C103.8 43.8 103.6 45.2 104.8 46.6 C107.4 49.4 109.4 53 112 57 C115.6 62.4 120.4 66.4 126.8 69.8'
/** Where the lips meet, from the notch to the corner behind the eye. */
const GAPE = 'C150.2 54.4 145.4 58.4 139.4 62.4'

/**
 * Garoupa — the dusky grouper (Epinephelus marginatus), the one on the hundred-real note. Heavy and reddish
 * brown, broken by pale greenish marks in rough upright series, golden from the throat to the belly; a massive head with a
 * brow over the small high eye, thick lips, the mouth slanting down past the eye and the lower jaw jutting; orange
 * flags on the dorsal spines, round dark fins with a thin pale rim.
 */
export const grouper: FishArt = {
  body: BODY,
  headEnd: 104,
  tailPivot: [33, 51.4],
  tail: [
    ...TAIL,
    part(worn('24.2,45.4 25.4,46.4 24,47.6 23,46.4/21.6,43 22.6,43.8 21.4,44.8 20.6,43.8/23.4,50 24.6,51 23.2,52.2 22.2,51/20.4,47.2 21.2,48 20.2,48.8 19.4,48/24.8,56 26,57.2 24.6,58.4 23.6,57/21.4,54.6 22.4,55.4 21.2,56.4 20.4,55.4/22.6,60 23.6,60.8 22.4,61.8 21.6,60.8/18.4,51.6 19,52.2 18.2,52.8 17.6,52.2'), G.blotch),
  ],
  layers: [
    ...fan({
      roots: [[66, 66], [62, 65], [58, 64], [54, 63], [50, 62], [46, 61], [43, 60], [41, 59]],
      tips: [[58.2, 75.8], [53, 78.4], [47.4, 79.2], [42.4, 78], [38.4, 74.8], [36.4, 70.6], [36, 66.4], [37, 62.8]],
      lead: [63, 72.4], trail: [38.6, 60.6], warm: [[G.back, 0.6]],
    }),
    part(BODY, G.body),
    // body: the warm lower flank, the golden belly, the dark back running over the crown to the snout
    shade(worn('34,66 40,61.4 44.6,57.8 50.4,59 53,55.4 59.6,56.4 62,53 66,54.6 71.6,50.4 76,52.6 79,49.8 88.6,50.6 92,46.8 95,48.6 106,45 116,52 130,60 140,84 40,84'), G.low),
    shade(worn('52,70 59,66 64,67.6 66.6,65.6 74,67 78,63.6 82,65 88,61 97,62 101,58.4 106,59.6 111,55 120,62 132,70 132,84 54,84'), G.belly),
    shade(worn('36,34 41,40 44,37 50.4,37.4 53,33.6 61,33 65,29 70,30.4 77,26 83,28 88,25.4 95,27.4 101,25 109,27.4 114,25.8 121,30 127,30.8 133,35.4 139,37.6 146,43.4 153,49 162,40 140,8 60,8'), G.back),
    // head: the dark slit behind the gill cover, the gill cover, the golden cheek under it
    shade(`${GILL} L136 74 L136 40 Z`, G.gill),
    shade('M121 35.4 C115 37 110 39.6 106.6 42.6 C105.4 43.8 105.4 44.8 106.4 46 C109 49 111 52.6 113.6 56.4 C117 61.4 121.6 65.4 128 68.8 L134 72 L160 60 L156 48 C150 44.6 146 41.2 141 37.8 C135 34.6 129 33.4 121 35.4 Z', G.head),
    shade(worn('115.6,59.6 121,61.4 125,60.4 129,63 134,61.8 140,63 140,74 126,72'), G.belly),
    shade(worn(FLANK), G.blotch),
    shade(worn(FACE), G.blotch),
    stroke('M127.8 42.6 C125.4 47 124.2 52 124 56.4 C123.9 60.4 125 63.4 128 65.4', G.gill, 0.9),
    stroke(GILL, G.gill, 1.3),
    // the mouth inside: the jaw covers it until it opens
    shade('M157 50 C150.2 54.4 145.4 58.4 138.8 62.4 L141 64.4 C146 63.2 150 61 157 57.6 Z', G.mouth),
    // the upper lip: a thick fold from the snout to its blunt end behind the eye
    part(`M154.8 51.9 ${GAPE} C138 63.8 136 64.6 134.8 63.8 C133.4 62.6 134.6 60.4 137 58.2 C141.6 54.6 147 50.4 151.6 47 C153.6 46.4 155.8 48 156 49.8 C156 50.8 155.6 51.4 154.8 51.9 Z`, G.lip),
    stroke('M151.6 47 C147 50.4 141.6 54.4 137 58.2 C134.6 60.4 133.4 62.6 134.8 63.8 C136 64.6 138 63.8 139.4 62.4', G.gill, 1),
    stroke(`M154.8 51.9 ${GAPE}`, G.line, 1.2),
    stroke(BACK, G.line, 1.6),
    stroke(BELLY, G.line, 1.6),
    // the two nostrils; the eye's ring under a heavy brow
    dots([[147, 45.8, 0.75], [149, 47, 0.55]], G.line),
    part('M136.9 44.4 A3.9 3.9 0 1 0 144.7 44.4 A3.9 3.9 0 1 0 136.9 44.4 Z', G.ring),
    stroke('M136.6 39.8 C139.6 39.8 143 41 146.2 43.2', G.gill, 1.4),
  ],
  fins: [
    {
      name: 'dorsal',
      pivot: [112, 22],
      under: true,
      layers: [
        ...SOFT,
        part(SPINY, G.fin),
        part(SPINES.map(([b, t], i) => `M${xy(at(b, t, i ? 0.62 : 0.5))} L${xy(t)} ${web(i)} Z`).join(' '), G.flag),
        stroke(SPINES.map(([b, t]) => `M${xy(b)} L${xy(t)}`).join(' '), G.ray, 0.8),
        stroke(SPINY.slice(0, SPINY.lastIndexOf(' L')), G.line, 1.4),
      ],
    },
    {
      name: 'ventral',
      pivot: [100, 72],
      under: true,
      layers: fan({
        roots: [[104, 71], [102, 70.6], [100, 70.2], [98, 69.8], [96, 69.4]],
        tips: [[91, 84.6], [86.4, 85.6], [83, 83], [82, 79], [83.4, 74.8]],
        lead: [99.6, 80.4], trail: [90, 71], warm: [[G.hot, 0.66], [G.belly, 0.36]],
      }),
    },
    {
      name: 'jaw',
      pivot: [135, 67.6],
      layers: [
        part('M154.8 51.9 C157.4 51.4 158.6 53 158.4 55.2 C158.2 57.8 155.8 60.4 152.6 62.2 C147 64.8 141 67 134.6 68.6 L134 65.2 L137.6 64.4 L139.4 62.4 Z', G.belly),
        part(`M154.8 51.9 ${GAPE} C139.4 63.8 139.8 64.8 141 65 C146 63 151 60.8 155 58.4 C157.2 56.8 158.4 55.6 158.2 53.8 C157.8 52 156.6 51.4 154.8 51.9 Z`, G.chin),
        stroke(`M139.4 62.4 C145.4 58.4 150.2 54.4 154.8 51.9 C157.4 51.4 158.6 53 158.4 55.2 C158.2 57.8 155.8 60.4 152.6 62.2 C147 64.8 141 67 134.6 68.6`, G.line, 1.6),
      ],
    },
    {
      name: 'pectoral',
      pivot: [109.6, 61.6],
      layers: fan({
        roots: [[110.4, 58.4], [110.4, 59.2], [110.4, 60], [110.4, 60.8], [110.4, 61.6], [110.4, 62.4], [110.4, 63.2], [110.2, 64], [109.8, 64.8], [109.2, 65.4]],
        tips: [[93.6, 50.6], [88.6, 50.4], [84.6, 52.4], [82, 55.8], [81.2, 59.8], [82, 63.8], [84.4, 67.2], [88, 69.6], [92.4, 70.8], [97, 70.8]],
        lead: [102.6, 52.8], trail: [104.4, 69.8], warm: [[G.hot, 0.62], [G.belly, 0.34]], from: 0.26,
      }),
    },
  ],
  eyes: [{ cx: 140.8, cy: 44.4, r: 2.9 }],
}

import { dots, part, scaleRows, shade, stroke } from './helpers'
import type { FishArt } from './types'

const N = {
  silver: '#C3D2D8',
  belly: '#F4F7F5',
  dusk: '#8DA2A4',
  back: '#43544C',
  scale: '#54675D',
  fold: '#D9E4E7',
  red: '#F0252F',
  redLit: '#FF453C',
  redDeep: '#B3142A',
  redTint: 'rgba(255,104,66,0.72)',
  core: '#F2FFFB',
  glass: 'rgba(218,241,250,0.64)',
  pec: 'rgba(250,253,253,0.75)',
  pecLine: '#8CA3AA',
  ray: 'rgba(34,66,84,0.55)',
  white: '#FAFDFD',
  gill: '#6F868C',
  cheek: '#D2E6E2',
  iris: '#1F5B68',
  irisLit: '#3FE0EE',
  line: '#141F25',
}

/** The light changes colour along the line: turquoise behind the eye, cyan at mid-body, blue at the adipose fin. */
const BRIGHT = ['#3FEBD0', '#30E2E6', '#29D0FF', '#2BB2FF', '#3D8DFF'] as const
const DEEP = ['#1FA6E8', '#1C8BF5', '#1C6CF2', '#2453E0', '#3140C4'] as const

type P = readonly [number, number]
const n = (v: number) => Math.round(v * 100) / 100

/**
 * Traced from lateral photos (Commons "Paracheirodon innesi (aka)" first), not deepened: about 4:1 snout to tail tip
 * against depth, deepest at the dorsal origin, a short blunt head with the big eye 13 units behind the snout, a small
 * terminal mouth with the lower jaw a hair ahead, a slim peduncle. The outline, open at the tail stalk.
 */
const EDGE =
  'M28 43 C29.3 42.9 33 43 36 42.6 C39 42.2 42.3 41.1 46 40.4 C49.7 39.7 54 39 58 38.3 C62 37.6 66.3 36.8 70 36 ' +
  'C73.7 35.2 76.7 34.3 80 33.4 C83.3 32.5 86.7 31 90 30.6 C93.3 30.2 96.3 30.7 100 31 C103.7 31.3 108 31.8 112 32.5 ' +
  'C116 33.2 120.3 34.2 124 35.2 C127.7 36.2 130.5 37.4 134 38.6 C137.5 39.8 142 41 145 42.2 C148 43.4 150.2 44.6 152 45.9 ' +
  'C153.8 47.2 155.4 48.8 156.3 50.2 C156.9 51.2 156.9 52.1 156.3 52.7 C157 52.9 157.4 53.5 157.2 54.3 ' +
  'C156.9 55.6 156 56.9 154.6 58 C152.4 59.8 148.6 61.3 145 62.3 C142.2 63.1 138.8 63.8 135 64.6 C131.2 65.4 126.2 66.2 122 66.9 ' +
  'C117.8 67.6 113.7 68.1 110 68.5 C106.3 68.9 103.3 69.2 100 69.4 C96.7 69.6 93.3 69.7 90 69.5 ' +
  'C86.7 69.3 83 69 80 68.5 C77 68 75 67.3 72 66.6 C69 65.9 65.7 65.1 62 64.1 C58.3 63 53.7 61.4 50 60.3 ' +
  'C46.3 59.1 42.8 57.9 40 57.2 C37.2 56.5 35 56.2 33 56 C31 55.8 28.8 55.8 28 55.8'

/** The silhouette and clip: the edge closed by the round end of the tail stalk, which carries no outline so the red flows into the tail. */
const BODY = `${EDGE} C25.6 52.6 25.6 46.2 28 43 Z`

/** The light line: x, its middle, half its height. From the eye, thickest under the dorsal, out at the adipose fin. */
const LINE = [[141, 48, 2.6], [126, 45.6, 3.5], [108, 44.4, 4.2], [90, 44.1, 4.2], [74, 44, 3.6], [60, 43.8, 2.6], [50, 43.4, 1.6], [42, 42.9, 0.8]] as const

function at(x: number): P {
  const i = Math.max(1, LINE.findIndex((k) => k[0] <= x))
  const [a, b] = [LINE[i - 1] ?? LINE[0], LINE[i] ?? LINE[0]]
  const t = (a[0] - x) / (a[0] - b[0] || 1)
  return [a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
}

/** One row of the line, scale by scale from the tail up: each scale is round behind and lies over the next, and the tones take turns where they meet. */
function row(tones: readonly string[], shift: number, up: number, tall: number) {
  const [step, count] = [3.5, 28]
  const out: { d: string; tone: string }[] = []
  for (let i = count - 1; i >= 0; i--) {
    const x = 144 - shift - i * step
    const [front, rear] = [at(x), at(x - step)]
    const [y0, h0, y, h] = [front[0] + up * front[1], tall * front[1], rear[0] + up * rear[1], tall * rear[1]]
    const k = Math.floor((i / count) * tones.length + (i % 2 ? 0.45 : -0.1))
    const tone = tones[Math.min(tones.length - 1, Math.max(0, k))] ?? ''
    const [c, b] = [n(x - step * 1.25), n(x - step * 1.5)]
    const d = `M${n(x)} ${n(y0 - h0)} L${n(x - step)} ${n(y - h)} C${c} ${n(y - h * 0.9)} ${b} ${n(y - h * 0.5)} ${b} ${n(y)} C${b} ${n(y + h * 0.5)} ${c} ${n(y + h * 0.9)} ${n(x - step)} ${n(y + h)} L${n(x)} ${n(y0 + h0)} Z`
    const last = out.at(-1)
    if (last?.tone === tone) last.d += d
    else out.push({ d, tone })
  }
  return out.map((o) => shade(o.d, o.tone))
}

/** A fin's free edge: from ray tip to ray tip, the membrane dipping toward the root between them. */
const web = (tips: readonly P[], root: P, dip = 0.05) =>
  tips.slice(1).map(([x, y], i) => {
    const [px, py] = tips[i] ?? root
    const [mx, my] = [(x + px) / 2, (y + py) / 2]
    return `Q${n(mx + (root[0] - mx) * dip)} ${n(my + (root[1] - my) * dip)} ${x} ${y}`
  }).join(' ')

/** Fine rays from roots spread along the base (a → b) to each tip, and a shorter one in each gap, where the real ones fork. */
const fan = (a: P, b: P, tips: readonly P[], color = N.ray) =>
  stroke(Array.from({ length: tips.length * 2 - 1 }, (_, j) => {
    const [i, t, half] = [j >> 1, j / (tips.length * 2 - 2), j % 2]
    const [p, q] = [tips[i] ?? a, tips[i + half] ?? a]
    const [x, y] = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]
    const [rx, ry] = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
    const [from, to] = half ? [0.45, 0.9] : [i % 2 ? 0.12 : 0, 0.95]
    return `M${n(rx + (x - rx) * from)} ${n(ry + (y - ry) * from)} L${n(rx + (x - rx) * to)} ${n(ry + (y - ry) * to)}`
  }).join(' '), color, 0.42)

const DORSAL: readonly P[] = [[70.4, 12.6], [68.8, 16], [68.6, 19.8], [69.2, 23.4], [70.4, 26.8], [72, 30], [74, 33]]
const ANAL: readonly P[] = [[63.8, 82.6], [60.6, 80.4], [58.2, 77.2], [55.8, 74], [53.2, 71], [50.4, 68], [47.4, 65], [44.6, 61.8], [42, 58.8]]
const PELVIC: readonly P[] = [[90.2, 83.2], [87.2, 81.6], [85, 78.8], [83.6, 75.6], [82.8, 72.2]]
const PECTORAL: readonly P[] = [[107, 62.8], [107.8, 64.6], [109.8, 65.9], [112.8, 66.5], [116, 66.4]]
const TAIL: readonly P[] = [[5.8, 29.8], [6.4, 34], [8.6, 38], [11.4, 41.8], [14.6, 45.4], [18, 49.6], [14.4, 53.8], [11, 57.4], [8, 61.2], [5.6, 65.2], [4.8, 69.4]]

/** The tail's outline: it leaves the stalk along the body's own edge, so no step shows where they meet. */
const FAN =
  `M36 42.6 C33 43 30.4 43 28 43 C25.4 42.4 22.4 40.6 19.4 38.4 C15.2 35.2 11 31.6 7.6 28.8 C6.4 28 5.6 28.6 5.8 29.8 ${web(TAIL, [30, 49.4], 0.035)} ` +
  'C4.8 70.8 5.8 71.2 7 70.4 C10.8 67.4 15.2 63.4 19.4 60.2 C22.4 58 25.4 56.4 28 55.8 C30.4 55.8 33 55.9 36 56.4 Z'

/**
 * Neon — Paracheirodon innesi, the little Amazon tetra. Olive, half translucent back; the light line from the lit ring
 * of the eye to the adipose fin, scale by scale, with a white core; the red that starts at mid-body and runs out along
 * the rays of the tail; silver flank with the muscle folds showing through; glass fins, first anal and pelvic ray white.
 */
export const neon: FishArt = {
  body: BODY,
  headEnd: 129,
  tailPivot: [28.5, 49.4],
  tail: [
    { d: FAN, fill: N.glass },
    { d: 'M32 43.4 C28 43.6 24.4 42 20.4 39.6 Q21.4 41.6 15.6 39.6 Q20.4 43.4 14.6 43 Q19.8 45.6 15.8 46.4 Q20.4 47.6 19 49.6 Q20.4 51.6 15.6 52.8 Q19.8 53.6 14.4 56.4 Q20.4 55.6 15.4 59.8 Q21.4 57.6 20.4 59 C24.4 56.6 28 55.2 32 55.4 Z', fill: N.redTint },
    { d: 'M32 43.6 C28.6 43.8 26 43 23.4 41.6 Q24.4 43.4 20.2 42.8 Q23.8 45 19.4 45.4 Q23 46.8 20.6 47.8 Q22.6 48.6 21.8 49.6 Q22.6 50.6 20.4 51.4 Q23 52.2 19.2 54 Q23.8 54 20 56.6 Q24.4 55.6 23.4 57.2 C26 55.8 28.6 55 32 55.2 Z', fill: N.red },
    fan([24.4, 45], [24.4, 54], TAIL),
    stroke(FAN, N.line, 1.4),
  ],
  fins: [
    {
      name: 'dorsal',
      pivot: [84, 35],
      under: true,
      layers: [
        part(`M92.4 33 C87.6 26 80.4 18.4 72.6 12.2 C71.4 11.4 70.4 11.6 70.4 12.6 ${web(DORSAL, [84, 35])} L81 43 L97 43 Z`, N.glass, N.line, 1),
        fan([90, 34], [78, 36], DORSAL),
      ],
    },
    {
      name: 'anal',
      pivot: [60, 61.4],
      under: true,
      layers: [
        part(`M79 66.6 C75 72.4 70 78 65.4 82.4 C64.6 83.2 63.8 83.4 63.8 82.6 ${web(ANAL, [62, 61])} L45 50 L84 56 Z`, N.glass, N.line, 1),
        { d: 'M73 63 C71.6 66.6 70.6 68.4 69 69.2 Q68.4 67.4 65 68.2 Q64.4 65.8 60.6 66.2 Q59.8 63.8 56 63.8 Q55 61.8 51.4 61.4 Q50 59.6 46.6 58.8 L44 55 Z', fill: N.redTint },
        fan([76, 65], [43.4, 57], ANAL),
        stroke('M77 69.2 C73.4 74 69.2 78.6 65 82.2', N.white, 0.9),
      ],
    },
    {
      name: 'pectoral',
      pivot: [126.4, 61],
      layers: [
        part(`M127.6 60.2 C122 58.6 113.6 59.4 107.6 61.6 C106.8 61.9 106.6 62.2 107 62.8 ${web(PECTORAL, [126, 61])} C119.8 65.8 124.6 64 127.4 61.8 Q128.2 60.8 127.6 60.2 Z`, N.pec, N.pecLine, 0.7),
        fan([126.2, 60.9], [126.2, 61.4], PECTORAL, N.pecLine),
      ],
    },
  ],
  layers: [
    // adipose and pelvic, the pelvic's first ray white
    part('M48.2 40.8 C47.2 37.8 43.8 36.2 40.4 36.8 C39.8 38.6 40.2 40.4 41.4 41.8 Z', N.glass, N.line, 1),
    part(`M98 68 C96.4 73.2 93.8 78.4 91.2 82.8 C90.8 83.6 90.2 83.8 90.2 83.2 ${web(PELVIC, [92, 68])} L84.4 67 Z`, N.glass, N.line, 1),
    fan([95.8, 68], [86, 68], PELVIC),
    stroke('M97 71 C95.2 75.4 93 79.4 90.8 82.8', N.white, 0.8),
    part(BODY, N.silver),
    shade('M160 57 C150 58.4 141 60.8 132 61.8 C122 62.8 112 63.8 102 64.2 C92 64.6 80 64.8 66 63.6 L66 92 L160 92 Z', N.belly),
    // the muscle folds showing through the silver
    shade('M124.6 49 Q120.4 55.4 121.6 62.6 Q125 56.6 124.6 49 Z M118.4 49 Q113.8 56 114.8 63.2 Q118.6 57 118.4 49 Z M112.2 49 Q107.4 56.4 108 63.6 Q112 57.6 112.2 49 Z M106 49 Q101 57 101.2 64 Q105.4 58 106 49 Z', N.fold),
    // the shade under the light line, then the back, which comes down behind to meet the red
    shade('M130.6 44 L130.6 49.8 C124 50.6 117 50.8 111 50.6 C105 51.6 99 52.8 93 54 L80 54 L60 52 L60 42 Z', N.dusk),
    shade('M26 0 L160 0 L160 52.4 L156 52.6 C153.4 52.6 151.4 51.8 149.6 50.6 L140 50 L134 46 L108 46 C104.6 48.6 100.6 49 97.4 50.4 C95 51.6 93 52.6 90 52.6 L50 54 L30 46.4 Q28.4 44.4 26 43.4 Z', N.back),
    ...scaleRows({ x0: 52, x1: 133, y0: 32.4, rows: 5, dy: 2, dx: 3.6, r: 1.15, color: () => N.scale, width: 0.5 }),
    // the red with a ragged front, deeper where it meets the back
    shade(
      'M94.6 52 C82 51.4 66 50.4 54 48.4 C46 47 40 45 34 43.4 L20 42 L20 60 L40 62 L58 66 C64 65.8 70 65.6 74 64.8 C76.4 64.4 76.2 62.8 78.6 62.6 ' +
        'C81.4 62.4 81.6 60.4 84.6 60 C87 59.6 86.6 58 89.2 57.4 C91.4 56.8 90.6 55.6 92.8 55 C95.8 54.2 97.4 52.2 94.6 52 Z',
      N.redDeep,
    ),
    shade(
      'M90.6 53.6 C87 52.4 84 52.8 80 53 C75 53.2 72 51.8 67 51.8 C62 51.8 59 50.2 54 49.8 C49 49.4 46 47.6 42 47.2 C38 46.8 36 45 32 44.8 L20 43.6 L20 60 L40 62 L58 66 C64 65.8 70 65.6 74 64.8 ' +
        'C76.4 64.4 76.2 62.8 78.6 62.6 C81.4 62.4 81.6 60.4 84.6 60 C87 59.6 86.6 58 89.2 57.4 C91.4 56.8 90.6 55.6 92.4 55 C93.2 54.6 92 54 90.6 53.6 Z',
      N.red,
    ),
    shade('M83 60.2 C79 59.4 76 60.6 71.6 59.6 C66 58.4 62 59 57 57.2 C52 55.4 48 55.4 43 53.6 C39 52.2 35 52.2 31 51.6 C35 53.2 38.4 55.2 41 58 L58 66 C64 65.8 70 65.6 74 64.8 C76.4 64.4 76.2 62.8 78.6 62.6 C81 62.4 81.4 61 83 60.2 Z', N.redLit),
    // the gill cover, faintly mint
    shade('M130.6 50 C128 53.8 128.2 58.8 131.2 62.8 C135.4 61.8 139.4 60.2 142 57.4 L142 49 Z', N.cheek),
    // the light line: a deep row over a bright one, and the core
    ...row(DEEP, 1.7, -0.4, 0.6),
    ...row(BRIGHT, 0, 0.32, 0.68),
    shade('M142 48.3 C131 46.3 120 45.1 108 44.5 C94 44 80 44 67 44.2 C80 44.9 94 45.2 108 45.7 C120 46.2 131 47.5 142 49.6 Z', N.core),
    dots([[62.4, 44.1, 0.5], [58.4, 44, 0.42], [54.6, 43.8, 0.34]], N.core, true),
    // the red carried over the joint, so no seam shows at the end of the stalk
    { d: 'M31 46 C27.8 45.4 26 45.6 25 46.6 L24.6 49.6 L25 52.6 C26 54 27.8 54.8 31 54.8 Z', fill: N.red },
    stroke(EDGE, N.line, 1.4),
    // head: the edge of the gill cover, the short gape, nostril, and the eye's ring, lit above by the line
    stroke('M130.6 50 C128 53.8 128.2 58.8 131.2 62.8', N.gill, 1),
    stroke('M156.3 52.7 C155.4 53.1 154.5 53.4 153.6 53.6', N.line, 0.85),
    dots([[152.6, 48.8, 0.55]], N.line),
    part('M137.7 51.3 A6.6 6.6 0 1 0 150.9 51.3 A6.6 6.6 0 1 0 137.7 51.3 Z', N.iris),
    { d: 'M137.8 52.45 A6.6 6.6 0 0 1 150.42 48.83 C149.2 47.6 147 46.5 144.3 46.5 C141.4 46.5 139.6 48.7 137.8 52.45 Z', fill: N.irisLit },
  ],
  eyes: [{ cx: 144.3, cy: 51.3, r: 4.7 }],
}

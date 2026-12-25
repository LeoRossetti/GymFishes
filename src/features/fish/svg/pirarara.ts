import { dots, part, shade, stroke } from './helpers'
import { along, at, barbel, bend, mix, type Pt, type Ray } from './rayfin'
import type { FishArt, Layer } from './types'

const P = {
  back: '#675C38',
  ridge: '#4A4229',
  speck: '#211D14',
  shoulder: '#3A331F',
  belly: '#33312E',
  bellyLit: '#45423D',
  band: '#F5DA85',
  bandShade: '#E3BE62',
  cheek: '#F7F0DF',
  cheekShade: '#DCCFB6',
  rim: '#FFF9EC',
  groove: '#A3937A',
  lip: '#E9D8BC',
  gum: '#E0A794',
  mouth: '#5A2723',
  tail: '#E8481C',
  tailLit: '#F87634',
  tailRay: '#A92A10',
  fin: '#2C2925',
  finRay: '#4B4640',
  flame: '#F08A35',
  whisker: '#FAF4E6',
  whiskerDark: '#BFB49C',
  ring: '#D8B45A',
  line: '#1B1812',
}

/**
 * The outline, measured on side photos of three living fish: 4,4 long to deep, a quarter of it head, broad and
 * flat, the crown running down in one line to a blunt snout. The lower jaw, a little shorter, is its own part.
 */
const UPPER = 'M38 51.4 C43.4 53.2 51 48.6 59 46 C66 44 74 42.4 82 40.6 C89 39 95 36.4 102 36 C110 35.6 118 37.4 126 40.6 C134.6 43.8 143.4 46.4 150 50 C154.8 52.6 158 56 158 59.4 C158 61.2 157.4 62 156.4 62.3'
const LOWER = 'M131 70.8 C123 71.9 112 72.2 102 71.9 C88 71.4 74 69.6 62 67.4 C52 65.8 43.4 63.8 38 65.4'
const BODY = `${UPPER} C155.8 62.6 155 63 154.6 64 L151.6 67.4 L141 69.6 ${LOWER.replace('M', 'L')} C31.6 62 31.6 54.6 38 51.4 Z`

/** The back and the top of the pale band, read off the outline (x, back, band). */
const PROFILE = [[36, 51.8, 54.6], [48, 49.4, 55.2], [60, 45.8, 55.2], [72, 42.9, 55], [84, 40.2, 54.2], [96, 36.5, 53.4], [108, 35.8, 55], [120, 38.4, 57], [132, 43, 58], [144, 47, 59.6], [156, 54.6, 61]] as const

/** An edge that frays the way skin does: the curve runs under and over the points, never into a corner. */
const frayed = (ps: readonly Pt[]) => ps.map((p, i) => (i === 0 ? at(p) : `Q${at(p)} ${at(mix(p, ps[i + 1] ?? p, 0.5))}`)).join(' ')

/** Freckles, scattered by a rule so that no two sit in a row: fine and few on the flank, big and close on the head. */
const FRECKLES = (() => {
  const out: [number, number, number][] = []
  const noise = (k: number) => ((k * k * 37 + k * 61) % 101) / 101
  for (let x = 40, k = 1; x < 156; x += x < 104 ? 3.5 : 2.5) {
    const i = Math.min(PROFILE.length - 2, Math.floor((x - 36) / 12))
    const [a, b] = [PROFILE[i] ?? PROFILE[0], PROFILE[i + 1] ?? PROFILE[1]]
    const f = (x - a[0]) / 12
    const [top, foot] = [a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]
    const head = x > 104
    for (let y = top + 1.4 + noise(k) * 1.6; y < foot - 0.9; y += (head ? 2.4 : 3.3) + noise(k + 7) * 0.9, k++) {
      const at = x + (noise(k + 3) - 0.5) * 1.9
      // none half under the ring of the eye
      if (Math.hypot(at - 138.4, y - 54.2) < 4) continue
      out.push([at, y, (head ? 0.42 : 0.3) + noise(k + 11) * 0.3])
    }
  }
  return out
})()

/**
 * A fin as living rays: a rounded web, the rays over it, and `inner`, painted from the root as far out as `reach`: in tongues
 * that follow the rays when `deep` (how far the colour draws back between two), as a plain rim without it.
 */
function web(rays: readonly Ray[], root: string, fill: string, ray: string, inner?: { fill: string; reach: readonly number[]; deep?: number }): Layer[] {
  const edge = rays.map((r, i) => {
    const next = rays[i + 1]
    if (!next) return ''
    const mid = mix(r[1], next[1], 0.5)
    const base = mix(r[0], next[0], 0.5)
    return ` Q${at(mix(mid, base, (i === 0 || i === rays.length - 2 ? -0.7 : 0.5) / Math.hypot(mid[0] - base[0], mid[1] - base[1])))} ${at(next[1])}`
  })
  const [a, z] = [rays[0], rays[rays.length - 1]] as [Ray, Ray]
  const tongues = inner && rays.map((r, i) => {
    const next = rays[i + 1]
    const t = inner.reach[i] ?? 0.5
    if (!next) return ''
    const u = inner.reach[i + 1] ?? 0.5
    const deep = inner.deep ?? 0
    const valley = mix(along(r, t - deep), along(next, u - deep), 0.5)
    const [from, to] = [mix(along(r, t - deep * 0.7), valley, 0.3), mix(along(next, u - deep * 0.7), valley, 0.3)]
    return deep ? ` Q${at(from)} ${at(valley)} Q${at(to)} ${at(along(next, u))}` : ` L${at(along(next, u))}`
  })
  return [
    part(`M${at(a[0])} Q${at(bend(a))} ${at(a[1])}${edge.join('')} Q${at(bend(z))} ${at(z[0])} ${root} Z`, fill, P.line, 1.5),
    ...(inner && tongues ? [part(`M${at(along(a, 0.03))} L${at(along(a, inner.reach[0] ?? 0.5))}${tongues.join('')} L${at(z[0])} ${root} Z`, inner.fill, inner.fill, 0.4)] : []),
    stroke(rays.slice(1, -1).map((r) => `M${at(r[0])} Q${at(mix(r[0], bend(r), 0.92))} ${at(along(r, 0.92))}`).join(' '), ray, 0.6),
  ]
}

const DORSAL: readonly Ray[] = [
  [[100.4, 37.4], [88.6, 13.6], -2.2], [[96.6, 38], [81.8, 15.4], -1.6], [[92.4, 39], [75.4, 18.8], -1], [[88, 40], [70, 23.4], -0.4], [[83.6, 41], [66.2, 28.8], 0.2], [[79.4, 42], [64, 34.6], 0.7], [[75.8, 42.6], [64.4, 39.6], 0.8],
]
const TAIL: readonly Ray[] = [
  [[38, 51.4], [6.4, 34.8], -2.6], [[34, 53], [3.6, 37], -2.2], [[33, 54.4], [4, 42.2], -1.8], [[32, 55.6], [6.4, 47.4], -1.2], [[32, 56.8], [9.4, 52.6], -0.6],
  [[32, 58.2], [11.2, 58], 0], [[32, 59.6], [10, 63.4], 0.6], [[32, 60.8], [7.4, 68.8], 1.2], [[33, 62], [5, 74], 1.8], [[34, 63.6], [4.4, 79], 2.2], [[38, 65.4], [7.2, 81], 2.6],
]
const ANAL: readonly Ray[] = [[[59.4, 66], [50.4, 79.6], -1], [[56.4, 65.6], [46, 79.4], -0.6], [[53.2, 65.2], [42.4, 77], 0], [[50, 65], [40.2, 73.4], 0.4], [[46.8, 64.6], [40.4, 69.6], 0.5]]
const VENTRAL: readonly Ray[] = [[[84.4, 70], [73.6, 83.6], -1.2], [[81.4, 70], [68.8, 83.4], -0.6], [[78.6, 69.6], [65.2, 80.8], 0], [[76, 69], [63.6, 77], 0.4], [[73.6, 68.4], [64.4, 73], 0.5]]
const PECTORAL: readonly Ray[] = [[[114.6, 67.2], [90.6, 82.4], 1.8], [[113.2, 65.8], [86.6, 80], 1.2], [[111.8, 64.6], [84.8, 75.8], 0.7], [[110.4, 63.4], [85.6, 71.2], 0.4], [[109.2, 62.2], [89, 67], 0.3]]

/** Where the pale root of the tail ends. */
const ROOT: readonly Pt[] = [[28, 49.4], [24.6, 50.6], [26.4, 52.2], [22, 53], [24, 55], [20.4, 55.8], [22.8, 57.4], [19.8, 58.4], [22.8, 60], [20.4, 61.4], [24, 62.4], [22.2, 64.2], [26.4, 64.8], [25, 66.6], [28.4, 67.4]]
/** The foot of the dark back, tail to shoulder, and the ragged top of the black belly. */
const BACK: readonly Pt[] = [[30, 53.4], [34, 54.6], [38, 54], [42, 55.4], [45, 54.4], [49, 55.8], [52.6, 54.6], [57, 56], [61, 54.6], [65, 55.8], [69, 54.4], [73, 55.6], [77, 54], [81, 55.4], [85, 53.6], [89, 54.8], [93, 52.8], [97, 54], [101, 52.4], [105, 55.4], [107, 58.6], [111, 60.6], [116, 62]]
const BELLY: readonly Pt[] = [[56, 72], [57.4, 65.4], [60.6, 66.6], [61, 62.4], [64.2, 64.8], [65.6, 61], [68.6, 63.6], [70.4, 60], [73.4, 62.8], [75.4, 59], [78.4, 61.6], [80.8, 58.2], [83.6, 60.8], [86.4, 57.6], [89, 60], [92, 57], [94.6, 59], [98, 56.6], [101, 58.4], [103.4, 58.8], [105, 61.4], [108, 62.6], [111, 64.4], [113, 67.6], [118, 69.6], [120, 76]]
/** The top of the white of the cheek, gill to snout, close under the eye. */
const CHEEK: readonly Pt[] = [[118, 58.4], [120.4, 61], [122.6, 59], [124.6, 61.4], [127, 58.2], [129.4, 60.6], [131.6, 57.6], [134, 59.6], [137.6, 58], [142, 59.8], [147, 60.8], [160, 61]]

const GILL = 'M119.4 45.4 C114.4 48.6 112.2 53.6 113.6 58.6 C115 63.8 119.8 68.2 128 71.4'
const GAPE = 'M141 66 C144.4 66 148.4 65 151.6 63.6 C153.4 62.8 155 62.4 156.6 62.2'
const CHIN = 'C156.6 64.8 154.6 67.4 151 68.6 C145.4 70.2 138 70.2 131 70.8'

/**
 * Pirarara: Phractocephalus hemioliopterus, the redtail catfish of the Amazon and the Araguaia, named after the
 * macaw for its colours. A broad flat freckled head with a small eye, one pale band from the gill to the root of a
 * red tail, a black belly with a ragged edge, black fins edged in orange, and long white barbels.
 */
export const pirarara: FishArt = {
  body: BODY,
  headEnd: 114,
  tailPivot: [35, 58.4],
  tail: [
    ...web(TAIL, 'L38 58', P.tail, P.tailRay),
    // the pale root, fraying out along the rays, and the edge of the fin again over it
    part(`M42 53 C38 52.4 34 51 30.6 49.6 L${frayed(ROOT)} L30.6 67.2 C34 66 38 64.6 42 64 Z`, P.band),
    stroke([TAIL[0], TAIL[TAIL.length - 1]].map((r) => (r ? `M${at(r[0])} Q${at(bend(r))} ${at(r[1])}` : '')).join(' '), P.line, 1.5),
  ],
  layers: [
    // adipose
    part('M62 45.6 C57 41.6 51.4 38.6 46.6 39.4 C43 40 41.6 43.2 42.4 46.6 C42.8 48.4 43.6 49.8 44.8 51 Z', P.flame, P.line, 1.5),
    part('M61.4 46.2 C56.6 43 52 41.2 48.2 41.8 C45.6 42.2 44.6 44.2 45.2 46.8 C45.6 48.6 46 50 46.6 51 Z', P.back),
    part(BODY, P.band),
    shade('M38 66 C44 62.8 51 63.2 58 64.6 L66 68 L66 76 L38 76 Z', P.bandShade),
    // the dark back, its foot a little ragged
    shade(`M30 30 L${frayed(BACK)} L160 62 L160 30 Z`, P.back),
    shade('M56 40 L56 48.4 C68 45.8 78 44 88 42.4 C98 40.4 110 40.4 121 43.6 C133 47.2 143 51.4 151 56 L160 56 L160 30 L56 30 Z', P.ridge),
    // the black belly
    shade(`M${frayed(BELLY)} Z`, P.belly),
    shade('M66 68.4 C78 70.6 92 71.4 106 70.4 L112 72 L112 78 L66 78 Z', P.bellyLit),
    // the dark shoulder behind the gill
    shade('M117.6 43 C111.6 44.6 107.6 48 107 52 C106.6 55.6 108.6 58.8 113 60.6 C112.2 56 113.4 49.6 119.4 45.4 Z', P.shoulder),
    dots(FRECKLES, P.speck, true),
    // the white of the cheek and throat, up to the eye, and the gill cover: its pale rim over a dark groove
    shade(`M${frayed(CHEEK)} L160 78 L124 78 L126 70 Z`, P.cheek),
    shade('M124 70.4 C133 69.8 142 68.4 152 65 L154 72 L124 76 Z', P.cheekShade),
    part('M119.4 45.4 C114.4 48.6 112.2 53.6 113.6 58.6 C115 63.8 119.8 68.2 128 71.6 L133.4 71.4 C126 68.2 119.8 63.6 118 58.4 C116.6 54 117.2 49.6 119.4 45.4 Z', P.rim),
    stroke('M119.4 45.4 C117.2 49.6 116.6 54 118 58.4 C119.8 63.6 126 68.2 133.4 71.2', P.groove, 0.8),
    stroke(GILL, P.line, 1.1),
    // the lip and the dark inside of the mouth
    shade('M139.6 66 C142 63.8 146 62 150 61 C153 60.2 155 60 160 60 L160 63 L151.6 64.2 C148 65.6 143.6 66.4 139.6 66 Z', P.lip),
    shade('M141 66 C144.4 66 148.4 65 151.6 63.6 C153.4 62.8 155 62.4 158 62.2 L156 69 L141 69 Z', P.mouth),
    stroke(UPPER, P.line, 1.6),
    stroke(LOWER, P.line, 1.6),
    stroke(GAPE, P.line, 0.95),
    dots([[152.4, 56.8, 0.6], [146.6, 54, 0.55]], P.line),
    dots([[138.4, 54.2, 2.85]], P.ring),
  ],
  fins: [
    { name: 'dorsal', pivot: [99, 38.4], under: true, layers: web(DORSAL, 'L78 50 L98 48', P.flame, P.speck, { fill: P.fin, reach: [0.72, 0.62, 0.74, 0.64, 0.76, 0.7, 0.86], deep: 0.2 }) },
    { name: 'anal', pivot: [57, 65.4], under: true, layers: web(ANAL, 'L50 60 L58 60', P.flame, P.finRay, { fill: P.fin, reach: [0.95, 0.9, 0.9, 0.9, 0.94] }) },
    { name: 'ventral', pivot: [81, 69.6], under: true, layers: web(VENTRAL, 'L76 62 L84 62', P.flame, P.finRay, { fill: P.fin, reach: [0.95, 0.9, 0.9, 0.9, 0.94] }) },
    { name: 'barbels', pivot: [154.6, 61.4], under: true, layers: barbel([[155, 61], [158.4, 66], [158.8, 78], [152.6, 89]], P.whiskerDark, P.line) },
    { name: 'barbels', pivot: [151.6, 68], under: true, layers: barbel([[151.6, 67.8], [153.4, 73], [152.6, 78], [148, 83.4]], P.whisker, P.line) },
    { name: 'barbels', pivot: [141.4, 69.6], under: true, layers: barbel([[141.4, 69.4], [141.4, 75], [138.6, 79], [131, 82.4]], P.whisker, P.line) },
    { name: 'pectoral', pivot: [112.4, 65], layers: web(PECTORAL, 'C109.4 60.6 114.8 63.6 114.6 67.2', P.flame, P.finRay, { fill: P.fin, reach: [0.3, 0.9, 0.92, 0.92, 0.95] }) },
    {
      name: 'jaw', pivot: [131, 70.8],
      layers: [
        part(`${GAPE} ${CHIN} L131 68 Z`, P.cheek),
        part('M142 66.1 C145.6 65.9 148.8 65 151.6 63.6 C153.4 62.8 155 62.4 156.6 62.2 C156.4 63.8 155.2 65.2 152.6 65.8 C149 66.6 145.4 66.8 142 66.1 Z', P.gum),
        stroke(`M156.6 62.6 ${CHIN}`, P.line, 1.6),
        stroke(GAPE, P.line, 0.95),
      ],
    },
    { name: 'barbels', pivot: [148.4, 59.8], layers: barbel([[148.4, 59.6], [151.6, 73], [141, 88], [114, 92]], P.whisker, P.line) },
  ],
  eyes: [{ cx: 138.4, cy: 54.2, r: 2.1 }],
}

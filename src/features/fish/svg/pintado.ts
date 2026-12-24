import { dots, part, shade, stroke } from './helpers'
import type { FishArt, Layer } from './types'

const P = {
  ridge: '#565A49',
  back: '#74796A',
  flank: '#A9B0AA',
  belly: '#F3F0E6',
  bellyShade: '#D3CDBC',
  bar: '#E6E8D8',
  spot: '#1F211C',
  gill: '#868D7E',
  groove: '#4F5648',
  cheek: '#A3AAA0',
  lip: '#DDD2BE',
  gum: '#E3C3B1',
  mouth: '#54282B',
  fin: '#C4BEAA',
  finRay: '#8D8670',
  whisker: '#F3EEDF',
  whiskerDark: '#B9AD93',
  ring: '#CDB673',
  line: '#1E1F1A',
}

type Pt = readonly [number, number]
const n = (v: number) => Math.round(v * 100) / 100
const at = (p: Pt) => `${n(p[0])} ${n(p[1])}`
const mix = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]

/**
 * The outline, traced from a side photo of the fresh fish (and one of it swimming, for the head): the back rises to
 * the dorsal and runs down in one long flat wedge to a shovel snout, the underside is almost straight. A third of the
 * length is head. Real ones are 6 to 7 long to deep; this one is a little deeper. The lower jaw is its own part.
 */
const UPPER = 'M38 45.7 C51 42.9 69 39.3 84 37.6 C88 37.1 91 36.8 94 36.9 C101 37.2 109 39.8 116 42.2 C124 44.8 132 46.7 140 48.9 C146 50.4 151 50.7 154.8 50.9 C158.4 51.1 159.4 53.8 157.8 55.9'
const LOWER = 'M131 62.2 C124 62.7 117 63.3 110 63.9 C94 65.1 74 64.6 58 61.4 C50 59.8 44 58.4 38 57.3'
const BODY = `${UPPER} C156 56 155 56.4 154.6 57 L153.2 60.8 L140 61.8 ${LOWER.replace('M', 'L')} C32 55 32 48 38 45.7 Z`

/** The back and the belly read off the outline (x, back, belly), so the pattern can follow the body. */
const PROFILE = [[30, 47.4, 56], [40, 45.3, 57.8], [50, 43.1, 59.8], [60, 41, 61.9], [70, 39.3, 63.4], [80, 38, 64.2], [90, 37, 64.7], [100, 37.4, 64.6], [110, 40.1, 63.9], [120, 43.5, 63]] as const

/** A point on the flank: `t` runs from the back (0) to the belly (1). */
const flank = (x: number, t: number): Pt => {
  const i = Math.min(PROFILE.length - 2, Math.max(0, Math.floor((x - 30) / 10)))
  const [x0, a0, b0] = PROFILE[i] ?? PROFILE[0]
  const [, a1, b1] = PROFILE[i + 1] ?? PROFILE[1]
  const k = (x - x0) / 10
  const top = a0 + (a1 - a0) * k
  return [x, top + (b0 + (b1 - b0) * k - top) * t]
}

/** The thin pale lines: [x, how far down they run, lean, forked]. The dark back hangs down between them in tongues. */
const LINES: readonly (readonly [number, number, number, boolean])[] = [
  [38.6, 0.6, 0.5, false], [43.4, 0.66, 0.8, false], [48.8, 0.6, 0.4, true], [54.4, 0.68, 0.9, false], [60.6, 0.6, 0.6, false],
  [67, 0.66, 0.9, true], [74, 0.58, 0.4, false], [81.4, 0.64, 0.8, false], [89, 0.52, 0.5, true], [96.6, 0.56, 0.7, false],
]
const TONGUES = (() => {
  let d = `M28 30 L28 52 L${at(flank(33, 0.55))}`
  LINES.forEach(([x, , lean], i) => {
    const before = LINES[i - 1]?.[0] ?? 33
    d += ` Q${at(flank((before + x) / 2, 0.62 + ((i * 2) % 3) * 0.06))} ${at(flank(x - lean, 0.38 + (i % 2) * 0.05))}`
  })
  return `${d} Q${at(flank(101, 0.74))} ${at(flank(105, 0.6))} L${at(flank(112, 0.66))} L120 30 Z`
})()
const BARS = LINES.map(([x, t, lean, fork]) => {
  const [a, m, b] = [flank(x + lean, 0.17), flank(x, t * 0.55), flank(x - lean, t)]
  const wedge = (p: Pt, q: Pt, r: Pt, w: number) => `M${at([p[0] - w * 0.4, p[1]])} Q${at([q[0] - w, q[1]])} ${at(r)} Q${at([q[0] + w, q[1]])} ${at([p[0] + w * 0.4, p[1]])} Z`
  return wedge(a, m, b, 0.75) + (fork ? ` ${wedge(flank(x + 3, 0.2), flank(x + 1.6, 0.3), m, 0.6)}` : '')
}).join(' ')

/** The spots: [x, t, radius]. Fine along the back, big and crisp at the foot of each dark tongue, few and loose on the white. */
const SPOTS: readonly (readonly [number, number, number])[] = [
  [40.6, 0.16, 0.6], [45.6, 0.13, 0.7], [50.6, 0.15, 0.6], [55.8, 0.12, 0.8], [61.4, 0.14, 0.7], [66, 0.1, 0.8], [71.4, 0.13, 0.7], [77, 0.1, 0.9], [84, 0.12, 0.8], [90.4, 0.11, 0.9], [97.4, 0.12, 0.8], [103.4, 0.14, 0.9],
  [41.4, 0.36, 0.8], [46.4, 0.33, 0.9], [57.8, 0.31, 1], [63.6, 0.33, 0.9], [71, 0.3, 1.1], [77.6, 0.32, 1], [85, 0.29, 1.2], [93, 0.3, 1.1], [100.4, 0.29, 1.2], [103.6, 0.42, 0.9],
  [36, 0.56, 1], [41.2, 0.6, 1.3], [46, 0.55, 1.2], [51.8, 0.61, 1.6], [57.4, 0.55, 1.4], [64, 0.6, 1.8], [70.2, 0.54, 1.5], [77.8, 0.59, 2.1], [85.6, 0.53, 1.7], [92.8, 0.57, 2], [100.4, 0.52, 1.6],
  [49, 0.8, 0.8], [59.6, 0.76, 1.1], [67.4, 0.83, 1.2], [73.6, 0.75, 0.9], [81.6, 0.8, 1.4], [89.8, 0.74, 1.1], [97.6, 0.79, 1.3],
]

/** A fin as living rays: each ray is [root, tip, bow]. The first `round` gaps between tips swell into a rounded corner, the last one a little, the rest dip like a membrane; small spots sit in rows between the rays. */
type Ray = readonly [root: Pt, tip: Pt, bow: number]
const bend = ([r, t, bow]: Ray): Pt => {
  const m = mix(r, t, 0.42)
  const len = Math.hypot(t[0] - r[0], t[1] - r[1]) || 1
  return [m[0] - ((t[1] - r[1]) / len) * bow, m[1] + ((t[0] - r[0]) / len) * bow]
}
const along = (ray: Ray, t: number): Pt => mix(mix(ray[0], bend(ray), t), mix(bend(ray), ray[1], t), t)
function web(rays: readonly Ray[], root: string, first: number, size: number, round = 1): Layer[] {
  const speck: [number, number, number][] = []
  const edge = rays.map((ray, i) => {
    const next = rays[i + 1]
    if (!next) return ''
    const mid = mix(ray[1], next[1], 0.5)
    const base = mix(ray[0], next[0], 0.5)
    const len = Math.hypot(mid[0] - base[0], mid[1] - base[1])
    for (let d = first + (i % 2) * 1.5, k = 0; d < len - 2; d += 3.4, k++) {
      const t = d / len
      const p = mix(along(ray, t), along(next, t), i === 0 ? 0.72 : i === rays.length - 2 ? 0.28 : 0.5 + (((i + k) % 3) - 1) * 0.12)
      if (speck.every((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) > 2.2)) speck.push([p[0], p[1], size * (0.75 + ((i * 2 + k) % 3) * 0.25)])
    }
    return ` Q${at(mix(mid, base, (i < round ? -1.1 : i === rays.length - 2 ? -0.5 : 0.8) / len))} ${at(next[1])}`
  })
  const [a, z] = [rays[0], rays[rays.length - 1]] as [Ray, Ray]
  const inner = rays.slice(1, -1).map((ray) => `M${at(ray[0])} Q${at(mix(ray[0], bend(ray), 0.92))} ${at(along(ray, 0.92))}`)
  return [
    part(`M${at(a[0])} Q${at(bend(a))} ${at(a[1])}${edge.join('')} Q${at(bend(z))} ${at(z[0])} ${root} Z`, P.fin, P.line, 1.5),
    stroke(inner.join(' '), P.finRay, 0.55),
    dots(speck, P.spot),
  ]
}

const DORSAL: readonly Ray[] = [
  [[94.4, 38], [86, 13.4], -1.2], [[92, 38], [82.6, 17.2], -0.8], [[89.6, 38.4], [79.4, 21.4], -0.4], [[87, 38.8], [76.8, 25.8], 0], [[84.4, 39.2], [74.8, 30], 0.3], [[81.6, 39.6], [73.8, 34], 0.6],
]
const TAIL: readonly Ray[] = [
  [[38, 45.7], [13.4, 29.8], -3], [[34, 47.6], [7.8, 28.2], -2.4], [[33, 48.6], [4, 30.4], -2], [[33, 49.6], [4.6, 35.4], -1.6], [[33, 50.4], [8, 40.4], -1.2], [[33, 51], [12.4, 45.4], -0.6],
  [[33, 51.6], [17.4, 50.6], 0], [[33, 52.2], [15, 56], 0.4], [[33, 53], [11.8, 61], 0.8], [[33, 53.8], [8.8, 65.8], 1.4], [[33, 54.6], [7.2, 70.4], 1.8], [[38, 57.3], [5.8, 74], 2.6],
]
const ANAL: readonly Ray[] = [[[59.6, 61], [49.6, 71.8], -0.8], [[57, 61], [46.4, 71], -0.4], [[54, 60.4], [44, 69], 0], [[51, 60], [42.6, 66.2], 0.3], [[48, 59], [42.6, 63], 0.4]]
const VENTRAL: readonly Ray[] = [[[82, 64], [70.6, 74.8], -1], [[79.6, 64], [66.8, 74.4], -0.5], [[77.4, 64], [64, 72], 0], [[75.4, 63.6], [62.8, 69], 0.4], [[73.6, 63], [63.4, 66.4], 0.4]]
const PECTORAL: readonly Ray[] = [[[115.4, 62.6], [94.6, 75.4], 1.4], [[114.4, 62], [91.4, 73.4], 1], [[113, 61.4], [89.8, 70], 0.6], [[111.4, 60.8], [91, 66.4], 0.3]]

/** A barbel: a slim feeler along a curve, from [root, control, control, tip], thinning to a soft pale tip. Its root has no outline, so it grows out of the lip. */
function barbel([root, c1, c2, tip]: readonly [Pt, Pt, Pt, Pt], fill: string): Layer[] {
  const off = (p: Pt, a: Pt, b: Pt, w: number): Pt => {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
    return [p[0] - ((b[1] - a[1]) / len) * w, p[1] + ((b[0] - a[0]) / len) * w]
  }
  const taper = (r: Pt, a: Pt, b: Pt) => {
    const side = (s: number) => [off(r, r, a, s * 0.72), off(a, r, b, s * 0.64), off(b, a, tip, s * 0.38), off(tip, b, tip, s * 0.06)].map(at)
    const [u, v] = [side(1), side(-1)]
    return `M${u[0]} C${u[1]} ${u[2]} ${u[3]} L${v[3]} C${v[2]} ${v[1]} ${v[0]} Z`
  }
  // the outline is the same curve cut a little way down, so the pale root lies on the lip without one
  const cut = 0.04
  const [p, q, z] = [mix(root, c1, cut), mix(c1, c2, cut), mix(c2, tip, cut)]
  const [pq, qz] = [mix(p, q, cut), mix(q, z, cut)]
  return [part(taper(mix(pq, qz, cut), qz, z), P.line, P.line, 1.1), part(taper(root, c1, c2), fill, fill, 0.3), dots([[root[0], root[1], 0.86]], fill)]
}

const GILL = 'M114.6 41.6 C107.4 43 104.6 47.8 106.6 52 C108.8 56.2 115.6 58.6 119.6 62.8'
const GAPE = 'M139.6 59.5 C143.6 59.5 147.6 58.4 151.4 57 C153.4 56.3 155 56 156.4 56'
const CHIN = 'C156.8 58.2 155.4 60 152.6 60.7 C147 61.8 138 61.6 131 62.2'

/**
 * Pintado (surubim) — Pseudoplatystoma corruscans, the spotted catfish of the Pantanal, the Paraná and the São
 * Francisco. A long shovel head with a small eye on top and the upper lip overhanging, rows of round black spots
 * between thin pale lines, a white belly, spotted fins, and the long barbels it finds its food with at night.
 */
export const pintado: FishArt = {
  body: BODY,
  headEnd: 107,
  tailPivot: [34, 51.5],
  tail: [
    ...web(TAIL, 'L38 52', 14, 0.8, 3),
    // the flesh of the tail root, running out into the fin
    part('M39 57 C33 57 28.6 58 24.4 60 C26.4 56.8 26.4 54 23.8 51.4 L39 50 Z', P.belly),
    part('M39 46 C33 46 29.4 44.8 25.4 42.6 C27.6 45.8 27.4 48.8 23.8 51.4 C27 52 29 52.1 31 52.1 L39 52.1 Z', P.back),
  ],
  layers: [
    // adipose and anal
    part('M64 42 C58 37.6 50 36 44 38.2 C40.6 39.6 40 42 42 43.6 C43.6 44.8 45 45.6 45.4 47 Z', P.fin, P.line, 1.5),
    dots([[45.6, 40.6, 0.7], [49.6, 39, 0.6], [54, 39.6, 0.7], [49.6, 41.8, 0.6]], P.spot),
    ...web(ANAL, 'L52 56', 4.4, 0.65),
    part(BODY, P.flank),
    // the white belly and its shade, the back in tongues, the dark ridge that runs into the crown
    shade('M20 52.1 L33 52.1 C42 52.6 48 55.2 56 55.6 C64 55.6 68 58.2 76 57.8 C84 57.4 88 58.4 96 57.8 C102 57.4 106 56.4 112 58 L124 60 L124 80 L20 80 Z', P.belly),
    shade('M38 57 C50 59.2 70 62.9 92 62.8 C104 62.8 112 62.2 122 61.4 L122 80 L30 80 Z', P.bellyShade),
    shade(TONGUES, P.back),
    shade('M62 36 L62 41.4 C72 40.2 80 40.4 90 39.4 C98 39 103 43 108 48 L122 48 L122 36 Z', P.ridge),
    // the root of the tail again, unclipped, so no edge shows where body and tail meet
    part('M37.2 46.4 L30 46.4 L30 52.1 L35 52.1 Z', P.back),
    part('M35 52.05 L31 52.05 L31 56.6 L37.2 56.6 Z', P.belly),
    shade(BARS, P.bar),
    dots(SPOTS.map(([x, t, r]) => [...flank(x, t), r] as const), P.spot, true),
    // head: silver cheek, the gill cover with its pale rim and dark groove, pale throat, the flat dark crown
    shade(`${GILL} L131 70 L165 70 L165 40 L113 36 Z`, P.cheek),
    shade('M114.6 41.6 C107.4 43 104.6 47.8 106.6 52 C108.8 56.2 115.6 58.6 119.6 62.8 L131 60 C131.6 57 129.6 55.6 128.6 53.4 C127.6 51.4 127.4 49 125 45 Z', P.gill),
    shade('M106.2 50.4 C109 55 115 56.6 120.4 57.6 C126 58.6 131 57 136 57.4 C140 57.6 143 57 147 56 L160 58 L160 72 L118 72 L119.6 62.8 C115.6 58.6 108.8 56.2 106.2 50.4 Z', P.belly),
    shade('M106 48.6 C108 53.4 114.4 55.6 121.6 58.4 C119.6 55.6 114 53.6 111 50.4 C109.8 49 109.6 47.6 110 46 C108 46.4 106.6 47.2 106 48.6 Z', P.groove),
    shade('M114.6 41.6 L114.6 36 L160 44 L160 53 C155 53.6 151 52.6 146 53.4 C141 54.2 137 52.6 131.6 52 C126 51.4 121.6 48 116 47 C113 46.4 110 46.6 108.4 48 L105.7 48.4 C106 45 109 42.7 114.6 41.6 Z', P.ridge),
    stroke(GILL, P.line, 1),
    dots([[117, 44.8, 0.7], [121.4, 45.8, 0.55], [125.4, 48.2, 0.6], [119.4, 48.4, 0.6], [140.4, 51.2, 0.5], [144.6, 51.4, 0.4]], P.spot, true),
    // the fleshy upper lip and the dark inside of the mouth
    shade('M138.6 59.6 C142.4 57.6 146 55.4 150 54.2 C153 53.4 156 53.6 160 52.6 L160 57 L151.4 57.4 C147.6 58.6 143.6 59.8 138.6 59.6 Z', P.lip),
    shade('M139.6 59.5 C143.6 59.5 147.6 58.4 151.4 57 C153.4 56.3 155 56 158 56 L156 62.4 L139 62.4 Z', P.mouth),
    stroke(UPPER.replace('M38 45.7', 'M35.1 44.6 L38 45.7'), P.line, 1.6),
    stroke(`${LOWER} L35.1 58.3`, P.line, 1.6),
    stroke(`${GAPE} L157.8 55.9`, P.line, 0.95),
    dots([[153.4, 52.9, 0.55], [147.4, 52, 0.5]], P.line),
    dots([[133.4, 50.2, 2.8]], P.ring),
  ],
  fins: [
    { name: 'dorsal', pivot: [93, 39], under: true, layers: web(DORSAL, 'L79 52 L94 48', 6, 0.7, 0) },
    { name: 'ventral', pivot: [78, 63.4], under: true, layers: web(VENTRAL, 'L73 54 L81 54', 5, 0.65) },
    { name: 'barbels', pivot: [155, 55.6], under: true, layers: barbel([[155, 55], [160, 62], [160, 74], [152.4, 85]], P.whiskerDark) },
    { name: 'barbels', pivot: [148.6, 61], under: true, layers: barbel([[148.6, 61], [148.8, 67], [146.4, 71.6], [140, 76]], P.whisker) },
    { name: 'barbels', pivot: [142.6, 61.4], under: true, layers: barbel([[142.6, 61.4], [141.4, 67], [137, 70.4], [128, 73]], P.whisker) },
    { name: 'pectoral', pivot: [113.6, 61.6], layers: web(PECTORAL, 'C112.6 60.2 115.6 60.6 115.4 62.6', 9, 0.65) },
    {
      name: 'jaw', pivot: [131, 62.2],
      layers: [
        part(`${GAPE} ${CHIN} L130 60.6 Z`, P.belly),
        part('M140.6 59.6 C144.4 59.4 148 58.4 151.4 57 C153.4 56.3 155 56 156.4 56 C156.4 57.4 155.4 58.6 153 59 C149 59.6 145 60 140.6 59.6 Z', P.gum),
        stroke(`M156.5 56.6 ${CHIN}`, P.line, 1.6),
        stroke(GAPE, P.line, 0.95),
      ],
    },
    { name: 'barbels', pivot: [152.8, 55.6], layers: barbel([[152.8, 55.2], [157, 68], [146, 80], [121, 86]], P.whisker) },
  ],
  eyes: [{ cx: 133.4, cy: 50.2, r: 2.05 }],
}

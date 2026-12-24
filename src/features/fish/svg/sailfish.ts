import { dots, part, shade, stroke } from './helpers'
import type { Fin, FishArt, Layer } from './types'

const V = {
  back: '#1A3273',
  sheen: '#2B52A8',
  steel: '#7F9CC9',
  bronze: '#B58845',
  bronzeLow: '#D2B27A',
  flank: '#B9C9DC',
  belly: '#F1F5FA',
  plate: '#D9E4F0',
  cover: '#B4C7DF',
  gill: '#5C739A',
  lit: '#8AD6FF',
  sail: '#1E3591',
  sailMid: '#2748BE',
  sailLit: '#3E6BE8',
  ray: '#0F1C54',
  spot: '#0A1440',
  fin: '#24458F',
  finLight: '#5479C6',
  mouth: '#3A1730',
  ring: '#A9C6E6',
  line: '#0A1430',
}

type P = readonly [number, number]
const r1 = (v: number) => Math.round(v * 10) / 10
const at = (p: P) => `${r1(p[0])} ${r1(p[1])}`
const mix = (a: P, b: P, t: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]

/**
 * The outline in runs, so the tail stock flows into the tail with no cap. Measured off three living fish in side view
 * (iNaturalist): about 6 times as long as deep from the bill's point to the fork, the lower jaw ending a seventh of the way
 * back, the eye at a quarter, the gill cover's edge at a bit over a third.
 */
const BACK =
  'C38 45.8 48 43.8 60 42 C74 40 90 39.2 104 39.6 C109 39.8 112.4 40.2 115.4 41 C119 42 121.8 43.4 124.8 44.6 C128.6 46.1 131.6 46.7 135 46.9'
const BILL = 'C143 47.4 151 48 158.8 48.8 C151.6 49.4 145 50 138 50.5'
const GAPE = 'C130.6 51.7 124.4 53.6 118.6 55'
const BELLY = 'C113.6 61.2 107 62.2 99 62.2 C88 62.2 77 61 66 59 C53 56.6 40 53.6 29 51.6'
const BODY = `M29 47.2 ${BACK} ${BILL} ${GAPE} L119.8 59.6 ${BELLY} L27.6 50.4 C25 50.6 22.6 50.2 21.6 49.4 C22.6 48.6 25 48.3 27.6 48.4 Z`

/** The body's top and bottom edges: the sail's rays, the zones and the bars sit on them. */
const SIDES: readonly (readonly [number, number, number])[] = [
  [24, 48.2, 50.6], [32, 46.7, 52.1], [40, 45.4, 53.7], [50, 43.6, 55.8], [60, 42, 57.8], [70, 40.7, 59.7], [80, 39.9, 61.1], [90, 39.5, 61.9],
  [100, 39.5, 62.2], [110, 39.9, 61.7], [116, 41.2, 60.6], [124, 44.3, 58],
]
/** The point at height `f` of the body (0 the back, 1 the belly) over `x`. */
function on(x: number, f: number): P {
  const i = Math.max(1, SIDES.findIndex((s) => s[0] >= x))
  const [a, b] = [SIDES[i - 1]!, SIDES[i]!]
  const t = (x - a[0]) / (b[0] - a[0])
  return [x, (a[1] + (b[1] - a[1]) * t) * (1 - f) + (a[2] + (b[2] - a[2]) * t) * f]
}

/** The sail's edge, front to back: the front corner, a dip, the long rise to a crest past the middle, the steep fall to the last short rays. */
const EDGE: readonly (readonly [number, number, number])[] = [
  [0, 111, 16.4], [0.1, 104, 18], [0.2, 97, 15.6], [0.34, 86, 10], [0.48, 73.6, 5.8], [0.6, 62.4, 6], [0.72, 52.6, 12], [0.83, 45.8, 20.6], [0.92, 42.6, 29], [1, 42.4, 36.6],
]
const RAYS = 28
type Ray = { base: P; bend: P; tip: P }
const SAIL: readonly Ray[] = Array.from({ length: RAYS }, (_, n) => {
  const t = n / (RAYS - 1)
  const i = Math.max(1, EDGE.findIndex((e) => e[0] >= t))
  const [a, b] = [EDGE[i - 1]!, EDGE[i]!]
  const k = (t - a[0]) / (b[0] - a[0])
  const tip: P = [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]
  const base = on(113.6 - 62 * t, 0.06)
  const m = mix(base, tip, 0.5)
  return { base, tip, bend: [m[0] + 1.6 * t, m[1] - 1.2 * t] }
})
/** A point of a ray, 0 at the back and 1 at its tip. */
const along = (r: Ray, t: number) => mix(mix(r.base, r.bend, t), mix(r.bend, r.tip, t), t)
/** A fixed scatter around zero, so that nothing repeats in step. */
const noise = (n: number) => ((n * n * 37 + n * 61) % 101) / 101 - 0.5
/** Where the membrane meets a ray: at the tip in front, well below it behind, where the tips stand free. */
const free = (i: number) => 0.985 - Math.max(0, i / RAYS - 0.4) * (0.17 + noise(i + 3) * 0.16)

/** The membranes up to a part of their height, each one a little different: the colour climbs between the rays in flames. */
function flames(height: (i: number) => number): string {
  let d = `M${at(SAIL[0]!.base)}`
  for (let i = 0; i < RAYS - 1; i++) {
    const [a, b, h] = [SAIL[i]!, SAIL[i + 1]!, height(i)]
    d += ` L${at(along(a, h * 0.96))} Q${at(mix(along(a, h * 1.05), along(b, h * 1.05), 0.4))} ${at(along(b, h * 0.9))}`
  }
  return `${d} L${at(SAIL[RAYS - 1]!.base)} L60 46 L108 46 Z`
}
const SAIL_EDGE = SAIL.slice(1).reduce(
  (d, r, i) => `${d} Q${at(mix(along(SAIL[i]!, free(i) - 0.02), along(r, free(i) - 0.02), 0.5))} ${at(along(r, free(i + 1)))} L${at(r.tip)}`,
  `M${at(SAIL[0]!.base)} Q${at(SAIL[0]!.bend)} ${at(SAIL[0]!.tip)}`,
)
const SAIL_BACK = `Q${at(SAIL[RAYS - 1]!.bend)} ${at(SAIL[RAYS - 1]!.base)}`
/** Dark spots in rows along the membranes, many missing. */
const SPOTS = SAIL.slice(0, -3).flatMap((r, i) =>
  [0.16, 0.28, 0.4, 0.52, 0.64, 0.75, 0.86]
    .map((f, k) => [f + noise(i * 7 + k) * 0.03, noise(i * 11 + k * 5)] as const)
    .filter(([, luck]) => luck > -0.14)
    .map(([f, luck]) => {
      const [x, y] = mix(along(r, f), along(SAIL[i + 1]!, f), 0.5)
      return [r1(x), r1(y), Math.round((0.34 + 0.2 * f + luck * 0.3) * 100) / 100] as const
    }),
)

/** A zone of the flank from the height `f` down, its edge broken into scales; toward the tail it slides off the dark stock. */
function zone(f: number, rough: number, seed: number, slide: number, fill: string): Layer {
  const pts = Array.from({ length: 46 }, (_, i) => {
    const x = 26 + i * 1.9
    return on(x, f + noise(i * 3 + seed) * rough + Math.max(0, 48 - x) * slide)
  })
  const d = pts.slice(1).map((p, i) => `L${at(mix(pts[i]!, p, 0.35))} Q${at(mix(pts[i]!, p, 0.9))} ${at(p)}`).join(' ')
  return shade(`M26 80 L${at(pts[0]!)} ${d} L112 80 Z`, fill)
}

/** The lit bars: long behind the gill cover, then broken into dashes, then rows of dots toward the tail. */
const STEP = [6.4, 2.9, 1.75] as const
const BARS: Layer[] = (() => {
  const kinds: [string[], string[], string[]] = [[], [], []]
  for (let i = 0; i < 16; i++) {
    const x = 104.4 - i * 4.4
    const kind = i < 4 ? 0 : i < 9 ? 1 : 2
    const [top, low] = [on(x, 0.1 + noise(i) * 0.05)[1] + 0.7, on(x, 0.66 + noise(i + 5) * 0.1)[1]]
    const step = STEP[kind]
    for (let y = top; y < low - 0.8; y += step) {
      const lean = (v: number) => r1(x - 0.05 * (v - top) ** 1.5 * (1 - i / 20))
      const end = kind === 2 ? y + 0.1 : Math.min(low, y + step * (kind ? 0.62 : 0.8))
      kinds[kind].push(`M${lean(y)} ${r1(y)} L${lean(end)} ${r1(end)}`)
    }
  }
  return kinds.map((d) => ({ ...stroke(d.join(' '), V.lit), clip: true }))
})()

const TAIL =
  'M34 46.6 L29 47.2 C26 47.7 23.4 44.6 20.6 40.6 C15.8 34 10 27 3.4 21 C6 27.4 9.4 34.4 11.6 40.6 C12.8 44 13.4 46.8 14.6 49.4 C13.2 52 12.4 55 11.4 58.4 C9.6 65 7.8 71.4 5.6 78.2 C11.6 72.8 16.6 66.4 20.4 59.4 C23.2 54.4 25.8 51 29 51.6 L34 52.4 Z'
const LINE = 1.35

const ventral = (d: string, fill: string): Fin => ({ name: 'ventral', pivot: [108.6, 60.4], under: true, layers: [part(d, fill, V.line, 0.7)] })

/**
 * Agulhão-bandeira (peixe-vela, sailfish), lit up as it is when it hunts. The sail raised, half as tall again as the
 * body: its front corner, the dip, the crest past the middle, the free ray tips behind, cobalt that climbs between the
 * rays and rows of dark spots. The bill grows out of the upper jaw as one clean spear over the short, sharp lower jaw,
 * and the gape ends behind the eye. Navy back, a bronze band over silver, the electric bars, the thin keeled stock,
 * the crescent tail and the two long pelvic threads.
 * To fold the sail, squash it vertically onto the back line (scale y down to about 0.12 from the pivot's y).
 */
export const sailfish: FishArt = {
  body: BODY,
  headEnd: 108,
  tailPivot: [25, 49.4],
  tail: [
    part(TAIL, V.back),
    { d: 'M3.4 21 C6 27.4 9.4 34.4 11.6 40.6 C12.8 44 13.4 46.8 14.6 49.4 C13.2 52 12.4 55 11.4 58.4 C9.6 65 7.8 71.4 5.6 78.2 C12 70.4 17.6 60 19.6 53.4 C20.3 50.8 20.3 48 19.6 45.4 C17 38.8 10.6 28.6 3.4 21 Z', fill: V.fin },
    stroke('M20 44.6 C16.4 38.4 12 32 7.4 26.4 M18.6 45.8 C15.6 40 12.6 34.8 9.4 30 M17.6 47.2 C15.8 42.8 13.8 38.6 11.6 34.8 M20 54.4 C17 60.8 13 67.4 8.8 73.4 M18.6 53.2 C16 58.8 13.2 64.6 10.2 70 M17.6 51.8 C15.8 56 14 60.6 12 65', V.back, 0.6),
    stroke(TAIL, V.line, LINE),
  ],
  fins: [
    {
      name: 'dorsal',
      pivot: [113, 41],
      under: true,
      layers: [
        part(`${SAIL_EDGE} ${SAIL_BACK} L60 46 L108 46 Z`, V.sail),
        part(flames((i) => 0.84 - 0.24 * (i / RAYS) + noise(i) * 0.16), V.sailMid),
        part(flames((i) => 0.54 - 0.36 * (i / RAYS) + noise(i * 2 + 1) * 0.18), V.sailLit),
        stroke(SAIL.slice(1, -1).map((r) => `M${at(r.base)} Q${at(r.bend)} ${at(r.tip)}`).join(' '), V.ray, 0.45),
        dots(SPOTS, V.spot),
        stroke(`${SAIL_EDGE} ${SAIL_BACK}`, V.line, 0.85),
      ],
    },
    ventral('M106.4 60.8 C99.4 68 89.6 76 77.4 81.8 C88.4 77.8 100 70.4 108.8 61 Z', V.fin),
    ventral('M107.6 60.6 C103 70.4 95 81 83.4 90 C95 82.4 105 71.6 110.8 60.6 Z', V.finLight),
    {
      name: 'jaw',
      pivot: [119, 56],
      layers: [
        { d: 'M118.6 54.6 C124.4 53.2 130.4 51.7 138.8 51.6 C135.4 54 132 55.7 128.4 57.4 C125.6 58.7 123 59.6 120 60.3 L119.2 60.5 L119.4 59.3 L120.4 57 L119.6 55 Z', fill: V.line },
        { d: 'M118.6 55.4 C124.4 54.1 129.6 52.9 134.8 52.6 C132.4 54 130 55 127.8 56 C125.2 57.2 122.8 58.2 119.7 59 L118.4 59.2 L116.6 58 Z', fill: V.belly },
        stroke('M118.6 55 C119.8 54.7 121 54.4 122.2 54.1', V.line, 0.8),
      ],
    },
    {
      name: 'pectoral',
      pivot: [107, 55.6],
      layers: [
        part('M107.4 54.2 C100.4 53.2 91.6 54.6 80 59.8 C88.8 59 97.4 59.2 104.2 58.3 C107.2 57.8 109.2 54.8 107.4 54.2 Z', V.fin, V.line, 0.9),
        stroke('M105.4 55 C98.8 54.7 92.4 55.8 86.6 57.9 M105.4 56 C99.6 56 94.6 56.7 90 58.1 M105 57 C101 57.2 97.4 57.4 94.4 58', V.finLight, 0.45),
      ],
    },
  ],
  layers: [
    // the little second dorsal and anal, the first anal
    part('M42.6 46.4 C41 43.4 38.4 41.6 34.4 40.6 C35.6 42.4 36 44.6 35.6 47.4 Z', V.fin, V.line, 0.9),
    part('M43 53 C41 55.6 38.4 57 34.6 57.6 C35.8 56 36.2 54.2 35.8 51.8 Z', V.fin, V.line, 0.9),
    part('M67.6 58 C64.4 63 60 66.4 53.6 68.4 C55.4 65.6 56 62.4 54.8 56 Z', V.fin, V.line, 1),
    stroke('M63.6 59.4 C61.4 62.4 59 64.6 56.4 66.2 M60 58.8 C58.8 61.2 57.8 63 56.8 64.2', V.finLight, 0.45),
    part(BODY, V.back),
    shade('M38 45.8 C60 41.4 88 38.8 109 40.2 C90 41.4 64 43 38 45.8 Z', V.sheen),
    zone(0.35, 0.08, 0, 0.035, V.bronze),
    zone(0.57, 0.09, 7, 0.025, V.bronzeLow),
    zone(0.64, 0.07, 4, 0.02, V.flank),
    zone(0.84, 0.05, 9, 0.012, V.belly),
    ...BARS,
    stroke('M34 48.3 C30.4 48.5 26.6 48.2 22.8 47.2 M34 50.7 C30.4 50.4 26.6 50.6 22.8 51.6', V.finLight, 0.5),
    // head: the pale cheek and the darker gill cover behind it, the iris under the dark cap, the bill
    shade('M111.6 43.6 C108.2 48 107.9 55.4 110.7 62 L138 62 L138 50.2 C131 49 127 46 122 45.6 C118 45.4 114 44.6 111.6 43.6 Z', V.plate),
    shade('M111.6 43.6 C108.2 48 107.9 55.4 110.7 62 C116 60.6 118.2 58.6 116.4 56 C114.4 53.2 115.2 49.4 118.4 45 Z', V.cover),
    shade('M109.7 60.2 C113.4 59.4 116.4 57.2 118.8 54.6 L122 62 L110.6 64 Z', V.belly),
    part('M121 49.2 A3.3 3.3 0 1 0 127.6 49.2 A3.3 3.3 0 1 0 121 49.2 Z', V.ring),
    shade('M110 47.4 C113 47.9 117 48.4 121.4 47.6 C123 46.4 125.6 46 127.6 47.2 C130.4 48.7 134 49.6 138 50.2 L136 48 L128 45.4 L111 43.6 Z', V.steel),
    shade('M106 45.2 C111 46.2 117 47.2 121 46.8 C123 45.7 125.6 45.6 128 46.9 C131 48.3 134.4 49 139 49.6 L139 40 L106 36 Z', V.back),
    shade('M112.2 43 C107.6 47.4 106.8 55 110.8 62 C109.4 55 109.4 48.8 112.2 43 Z', V.gill),
    part('M118.6 55 C124.4 53.6 129 52.4 133 51.6 C129.4 52.9 126.8 54.4 125.4 56.4 L120.6 57.4 C119 57.2 118.2 56 118.6 55 Z', V.mouth),
    dots([[130.8, 49.3, 0.35]], V.line),
    stroke(`M138 50.5 ${GAPE}`, V.line, 0.8),
    stroke(`M29 47.2 ${BACK}`, V.line, LINE),
    { d: 'M132.6 46.1 C136 46.3 151 47.5 159.4 48.9 C151.6 50.1 145 50.6 138.8 51 C135.6 51.3 132.4 51.9 129 52.8 L128.8 52 C132 51 135 50.6 137 50 Z', fill: V.line },
    { d: 'M130 46.9 C137 47.7 147 48.1 155 48.8 C149 49.2 143.4 49.7 138 50.1 C134.4 50.1 131 49 128.4 47.2 Z', fill: V.back },
    { d: 'M129.6 47.2 C137 47.8 144 48.1 151.4 48.7 C144 48.8 136.6 48.7 129.6 47.2 Z', fill: V.sheen },
    stroke(`M119.8 59.6 ${BELLY}`, V.line, LINE),
  ],
  eyes: [{ cx: 124.4, cy: 49.2, r: 2.5 }],
}

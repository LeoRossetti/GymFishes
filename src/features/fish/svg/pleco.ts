import { dots, part, shade, stroke } from './helpers'
import type { Colour, FishArt, Layer } from './types'

/** The wild leopard: the default. */
const LEOPARD = {
  net: '#E0AE52',
  back: '#B98437',
  low: '#EBC67C',
  cellBack: '#3A2415',
  cell: '#4E301C',
  cellLow: '#6B4527',
  /** the maze on the nape */
  maze: '#4E301C',
  fin: '#D9983F',
  finCell: '#4A2C19',
  spine: '#F0C878',
  lip: '#F3D5B8',
  gape: '#54261F',
  ring: '#E8894A',
  gill: '#7A4C22',
  line: '#1E120B',
}
type Palette = Readonly<typeof LEOPARD>

/** The albino sailfin: butter and cream, the pattern a whisper, red round the eye. */
const ALBINO: Palette = {
  net: '#F6DE93',
  back: '#E9C36C',
  low: '#FCF0C9',
  cellBack: '#D8A551',
  cell: '#E8BE70',
  cellLow: '#F1D397',
  maze: '#E3B566',
  fin: '#F9E3A0',
  finCell: '#E9BC6E',
  spine: '#FFF0BE',
  lip: '#FFDFD0',
  gape: '#A84B3C',
  ring: '#DE5B4C',
  gill: '#D09A48',
  line: '#5E3A12',
}

/** The dark Hypostomus of the southern rivers: chocolate, with rusty fins behind orange spines. */
const CHOCOLATE: Palette = {
  net: '#93664A',
  back: '#6B4532',
  low: '#B88A68',
  cellBack: '#291712',
  cell: '#3D241B',
  cellLow: '#5B3A2B',
  maze: '#3D241B',
  fin: '#B4502F',
  finCell: '#431C14',
  spine: '#F0A766',
  lip: '#E8BFA4',
  gape: '#4A1E1A',
  ring: '#E8894A',
  gill: '#55331F',
  line: '#170C08',
}

/** The pale blue-grey Hypostomus: slate spots, a golden underside, orange spines before light fins. */
const BLUISH: Palette = {
  net: '#BACADC',
  back: '#8A9EBC',
  low: '#EACB92',
  cellBack: '#37456A',
  cell: '#4F6087',
  cellLow: '#76839F',
  maze: '#4F6087',
  fin: '#D6D3DA',
  finCell: '#64708E',
  spine: '#F0B672',
  lip: '#F8E0C8',
  gape: '#54261F',
  ring: '#E79A6B',
  gill: '#6A7B9C',
  line: '#131A2C',
}

type P = readonly [number, number]

/**
 * Measured off level side photos (a Pterygoplichthys pardalis and a Hypostomus) and checked against living leopard plecos:
 * about 4.2:1 without the tail fin, deepest at the dorsal origin, flat underneath, the head a wedge that ends in a blunt
 * snout over the mouth, a low brow over the small high eye.
 */
const BODY =
  'M36 44.4 C46 43.6 58 40.8 72 37.4 C86 34 98 31.8 110 31.4 C119 31.4 127 33.4 132.8 36.6 C134.4 37.2 138.4 37 141 39.4 ' +
  'C147 42 152 44.6 156 48 C158.6 50.2 159 53 157.4 55 C156.2 56.6 154.2 57.2 151.8 57.6 C147.4 58.4 143.4 59.2 139 59.8 ' +
  'C135 60.4 130 60.6 126 60.6 C110 61 92 60.4 78 58.8 C62 57 48 55.6 36 54.8 C34.4 51.4 34.4 47.8 36 44.4 Z'

/** The outline without the tail end, so no line crosses the tail's root. */
const CONTOUR = BODY.replace(/ C34\.4 51\.4.*$/, '')

/**
 * The leopard pattern, baked: a maze on the nape, small spots on the cheek and snout, one cell per bony plate along the
 * flank (five rows, dark on the back and paler below), closing up into three rows of bars on the tail stalk.
 */
const MAZE = 'M160.6 55.8Q160.6 56.9 159.4 57.2Q158.1 57.6 157.5 58.3Q156.8 59 156.4 59.2Q155.9 59.4 152.7 60.1Q149.5 60.9 144.6 61.7Q139.6 62.5 137.9 63Q136.2 63.4 134.1 63.4Q132 63.4 131.5 63.6Q131 63.8 130.1 64.5Q129.2 65.2 128.7 65.2Q128.1 65.2 127.1 64.6Q126 64 125.5 63.2Q125 62.4 124.9 61.1Q124.8 59.8 124.4 57.9Q124 56.1 124.4 53.1Q124.7 50.1 125.7 48.6Q126.6 47.1 127.7 46.3Q128.8 45.6 130.7 45Q132.6 44.5 133.1 45.2Q133.6 45.9 134.9 47Q136.1 48.1 135 48.5Q133.8 48.8 133.5 48.6Q133.3 48.4 133 47.6Q132.8 46.8 131.9 46.8Q131 46.8 130.1 47.3Q129.2 47.7 128 49.2Q126.7 50.6 126.5 52Q126.2 53.3 126.2 54.7Q126.2 56.1 126.4 57.1Q126.6 58 126.7 59.7Q126.7 61.4 127.3 62Q127.8 62.7 128.6 62.7Q129.4 62.8 130.3 62.1Q131.1 61.4 133.8 61.4Q136.5 61.4 139.9 60.8Q143.2 60.3 144.3 59.9Q145.4 59.6 148 59.3Q150.5 59 152.9 58.3Q155.4 57.6 156.3 56.9Q157.2 56.2 158.3 55.8Q159.4 55.5 160 55.1Q160.6 54.7 160.6 55.8ZM129.4 27Q142.3 27 142.5 27.7Q142.7 28.5 143.5 29Q144.3 29.5 144.3 29.9Q144.3 30.3 142.3 32Q140.3 33.7 139.4 34.9Q138.6 36 138.1 37.2Q137.7 38.3 137 38.4Q136.4 38.4 135.9 37.8Q135.4 37.2 133.8 36.5Q132.3 35.9 130.9 36.1Q129.4 36.2 128.8 36.7Q128.1 37.2 127.6 37.3Q127.1 37.5 126.3 37.4Q125.5 37.4 124.9 37Q124.3 36.6 123.1 35.2Q121.8 33.7 121.8 33.3Q121.8 32.8 122.1 32.5Q122.4 32.2 123 32.4Q123.6 32.5 124.5 33.6Q125.5 34.6 126 34.9Q126.5 35.2 127.4 35.3Q128.2 35.4 128.4 35.2Q128.6 35 128.5 34.7Q128.4 34.4 127.4 33.8Q126.3 33.3 125.4 32.3Q124.4 31.4 123.5 31.3Q122.5 31.2 122 30.9Q121.5 30.7 120.6 29.4Q119.6 28 119.2 27.9Q118.9 27.8 118 27.9Q117.1 28.1 116.8 27.5Q116.4 27 129.4 27ZM128.9 41.8Q130.8 41.1 131.8 41.2Q132.9 41.3 132.9 41.8Q133 42.3 132.8 42.6Q132.7 43 131.6 43.2Q130.4 43.4 128.4 44.2Q126.3 45.1 124.8 47.1Q123.4 49.1 122.9 52.9Q122.4 56.7 122.2 57.1Q122 57.5 121.2 58.1Q120.5 58.7 120.3 60.4Q120.1 62.1 119.6 63.2Q119.2 64.3 118.8 64.6Q118.5 64.9 117.8 65.1Q117.1 65.3 115.6 65.3Q114.1 65.3 113.6 65.1Q113.1 64.8 113 64.4Q112.9 64 113.1 63.6Q113.2 63.3 114.7 63.4Q116.3 63.5 116.8 63.2Q117.4 62.8 117.8 62.2Q118.3 61.6 118.4 59.8Q118.5 57.9 119.3 56.9Q120.1 56 120.6 54.2Q121.1 52.5 120.8 50.8Q120.6 49.1 121.1 48.5Q121.7 48 123 45.7Q124.3 43.5 124.7 43.2Q125 42.9 126 42.7Q127.1 42.6 128.9 41.8ZM129.1 38.2Q130.7 37.5 131.4 37.4Q132 37.4 132.7 37.5Q133.5 37.7 134.1 38.2Q134.7 38.6 134.8 38.9Q134.8 39.2 134.2 39.7Q133.6 40.1 132.5 39.8Q131.4 39.5 129.8 40Q128.2 40.6 126.6 41.1Q125 41.5 124.6 41Q124.3 40.5 124.4 40Q124.5 39.4 124.9 39.1Q125.3 38.9 126.4 38.9Q127.5 38.8 129.1 38.2ZM120.9 65.7Q119.6 65.7 119.7 65.4Q119.9 65 120.6 64.4Q121.2 63.8 121.5 61.6Q121.7 59.5 121.9 59Q122.1 58.5 122.3 58.4Q122.5 58.3 122.9 58.4Q123.3 58.6 123.5 59Q123.6 59.3 123.6 61.6Q123.5 63.8 123 64.4Q122.4 64.9 122.3 65.3Q122.2 65.7 120.9 65.7ZM113.8 27Q114.6 27 114.9 27.7Q115.2 28.4 116.2 28.5Q117.1 28.6 118.5 29.6Q119.8 30.6 120.2 31.5Q120.6 32.4 120.7 33.7Q120.8 35 121.9 36.1Q123 37.2 123.2 37.6Q123.4 38.1 123.2 40.5Q122.9 42.9 121.6 44.8Q120.3 46.8 120.2 47.8Q120.2 48.8 119.6 49Q119 49.2 118.5 49Q117.9 48.7 117.8 48.2Q117.7 47.7 118.1 46.6Q118.4 45.5 119.3 44.4Q120.2 43.4 120.7 41.8Q121.2 40.1 121.2 39.5Q121.1 38.9 120.9 38.3Q120.6 37.6 119.6 36.8Q118.7 35.9 118.6 34.4Q118.5 33 118.3 32.4Q118 31.9 116.9 31.2Q115.8 30.5 114.7 30.4Q113.5 30.3 113.3 30.1Q113.1 29.9 113 28.5Q113 27 113.8 27Z'
const BACK = 'M114.7 33.3L115.9 34.1L115.7 35.4L114.4 36.1L113.4 35.7L113.3 33.4ZM107.5 35.8L107.5 34.1L109.5 33.3L109.6 36L108.7 36.5ZM103.6 33.8L103.7 35.8L101.6 36.6L101 34.2ZM96.1 36.9L95.7 34.7L97.2 34.2L97.5 36.4ZM91 37.2L90.8 35.8L91.9 35.2L92.2 36.9ZM85.6 37.9L85.5 36.9L87 36L87.2 37.6ZM80.2 38.8L80.1 37.9L81.6 37.1L81.9 38.5ZM75.2 39.7L75 38.7L76.3 38.1L76.4 39.2ZM70.3 40.6L70 39.9L71.3 39.5L71.4 40.1Z'
const FLANK = 'M116.4 42L116.5 39.3L117.3 38.9L118.4 39.8L117.8 42.5ZM113 48L113 45.8L114.4 45.2L115.5 45.7L115.1 48L114.1 48.5ZM110.6 39.8L111.8 39.2L112.6 39.5L112.6 41.8L110.9 42.2ZM106.5 47.7L106.6 46L108.9 45.4L109.2 48L108.2 48.6ZM104 41.8L103.8 40L105.6 39.1L106.8 39.8L106.8 41.8L105 42.5ZM100.7 47.8L100.6 45.8L102 45.1L102.8 45.6L102.3 47.9ZM97.6 42.2L97.6 40.4L99.7 39.9L100.1 41.7L98.6 42.6ZM95.5 48.4L95.6 45.7L96.8 45.9L96.7 48.5ZM92.1 42.3L91.9 40.9L93.8 40.4L93.5 42.5ZM89.6 48L89.6 46.6L90.6 45.8L91.5 46.2L91.4 48.6ZM86.4 41.6L88.1 41.3L88.3 42.8L87.1 43.2ZM84 48.3L83.9 47.1L85.4 46.6L85.6 48.4ZM81.5 42.4L82.7 42.2L82.9 43.3L81.8 43.8ZM79.1 48.7L79 47.6L80 47.1L80 49ZM77.1 44.3L77 43.1L77.7 42.8L77.9 43.9ZM74.2 48.4L75.2 47.6L75.3 48.8L74.8 49ZM72.1 44L73.2 43.5L73.3 44.4L72.3 44.7ZM68.6 49.7L68.5 48.9L70.3 48L70.4 48.8ZM67 45.4L68.3 44.5L68.3 44.6Z'
const LOW = 'M116.2 54.1L116.5 51.6L118.3 52.2L117.8 54.5ZM113.2 60.3L113.4 58.1L114.4 57.5L115.7 58L115.7 60.9ZM109.8 54L110 52L111.2 51.3L112.3 51.8L112.4 54.3L111.5 54.8ZM107.6 60.1L107.7 57.4L109.6 58.1L109.4 60.2ZM104.4 51.1L106.2 51.9L106 54L104.8 54.3ZM101.6 60.1L101.7 58.2L102.7 57.7L103.6 58L103.9 60.7ZM98.8 54.1L98.9 51.6L100.5 51.7L100.3 54.7ZM95.6 60.1L95.8 58.1L97 57.5L97.9 58L97.8 60.2ZM92.7 54.1L93.3 51.9L94.8 52.2L95 54.2L94 54.7ZM90.3 59.6L90.6 57.4L92 58L91.9 59.7ZM87.6 53.7L87.8 51.5L89.1 52L88.8 54.1ZM85.4 58.8L85.6 57.2L86.7 57.5L86.5 59.2ZM82 53.2L82.3 52L83.8 52.1L83.7 53.9ZM80.1 58.1L80.4 56.8L81.7 57.2L81.6 58.7ZM76.5 52.8L77.3 52L78.2 52.5L78.2 53.7ZM74.9 57.6L74.9 56.6L76.4 57.2L76.3 57.9ZM71.1 52.8L72.4 52L72.8 52.2L72.7 53.3ZM69.7 57.2L70.1 56.4L71.1 56.8L71.1 57.3Z'
const REAR = 'M65.8 56.2L64.8 56.2L65.3 52.5L67.1 53.5ZM64.8 42.2L64.5 40.4L66 40.3L66.4 41.2ZM62.5 50L62.3 46.9L63.7 46.4L64.7 47.5L64.6 50.1L63.7 50.5ZM60.6 55.6L61.1 52.4L62.5 52.7L62.3 55.8ZM60.2 41.3L62.1 41.1L62.6 44.1L60.9 44.7ZM58.1 50L58 47.4L59.7 46.9L59.7 50.3ZM56.6 55.2L56.9 52.4L58.3 52.7L58.1 55.3ZM56.2 42.3L57.8 42.2L58.3 44.7L56.8 45.2ZM54 50.1L53.9 47.9L55.5 47.4L55.5 50.4ZM52.5 54.8L52.8 52.5L54.1 52.7L54.1 55ZM52.7 45.7L52.4 43.1L53.8 43.1L54.2 45.2ZM50.1 50.1L50.1 48.3L51.4 47.9L51.4 50.4ZM48.7 54.5L48.9 52.5L50.2 52.7L50.1 54.6ZM48.6 43.9L49.9 43.8L50.2 45.6L48.9 45.9ZM46.6 50.1L46.5 48.5L47.6 48.1L47.6 50.4ZM45 44.4L46.2 44.4L46.3 45.9L45.2 46.3ZM45.1 54.2L45.3 52.4L46.3 52.6L46.2 54.2ZM42.9 50.1L42.9 48.8L43.9 48.4L44 50.3ZM41.7 53.9L41.8 52.4L42.7 52.6L42.6 53.9ZM41.7 46.6L41.5 45L42.5 45L42.7 46.2ZM39.3 50L39.3 49.1L40.3 48.8L40.4 50.3ZM38.2 53.6L38.3 52.4L39.2 52.6L39.2 53.6ZM38.2 45.6L39 45.5L39.2 46.5L38.2 46.8ZM34.5 49.6L36.7 48.9L36.8 48.9L36.8 50.4ZM28.3 53.1L28.3 50.9L30.2 50.9L35.8 53.1ZM28.2 48.4L28.2 45.7L35.7 45.6L35.7 46.6L30.1 48.4Z'
const CHEEK = 'M164.4 44L165.9 44L165.9 52.2L163.1 52.4L159 50.8ZM157.8 54.1L157.8 54L158.3 53.6L158.8 53.8ZM159.8 41.7L162.9 41.7L156.8 48.8L156.1 48.9ZM154.8 53.6L154.8 53.6L154.8 53.6ZM154 50.6L154.1 50.7L154 51.1L153.8 51.2ZM154.2 47L153.7 47.9L153.7 47.9ZM151.5 46.4L151.5 46.4L151.6 46.3ZM151.8 53.3L151.9 53.4L151.9 54.3L151.3 54ZM151.3 50.2L151.6 49.7L151.4 50.3ZM150.1 57L150.5 56.5L151.2 56.7L150.5 57.1ZM154.3 37.3L156.9 37.4L156.2 38.5L149.6 44.3ZM149.2 47.7L149.5 48.1L148.9 49L148.7 48.1ZM149.3 52.3L148.9 52.2L149 51.6L149.5 52.1ZM147.5 54.5L148.5 54.8L148.2 55.1L147.4 54.8ZM149.2 35.2L152.6 35.2L147.1 42.5L147.6 37.8ZM146.2 57.8L146.2 57.3L146.4 57.2L147.5 57.7ZM146.2 52.3L145.6 51.9L145.7 51.7L146.4 51.6ZM144.9 49.2L145 48.5L145.4 48.3L146.1 48.7ZM144.8 54.5L144.7 55.2L143.8 55L144 54.3ZM144.5 40.5L144.1 42.3L143.7 42.3L143.4 41.6ZM143.8 46.2L143.1 45.9L143.3 44.9L143.9 44.9ZM142.7 58.3L142.6 57.4L143.6 57.9L143.1 58.4ZM143.1 51.3L143.1 51.8L142.5 52.1L142.2 51.7ZM141.4 49.1L140.9 48.6L141.6 48L142.3 48.6ZM146.6 31.7L148.3 31.7L145.4 36.4L141.7 39.2L140.7 38L140.8 37.1L142.3 35.1ZM140.6 54.1L141.2 54.3L141.2 55.2L140.8 55.4ZM139.3 58.9L139.1 58.2L139.8 57.9L140.1 58.8ZM139.7 51L139.6 51.7L138.9 51.9L138.8 50.4ZM137.8 56L137.3 54.6L137.8 54.3L138.1 55.8ZM135.7 59.2L136.6 58.7L136.7 59.2L136.2 59.5ZM136.2 52.2L135.6 52.6L135.2 51.2L135.9 51ZM134.8 55.2L135.2 56.4L134.7 56.6L134.7 55.3ZM132.7 51.8L133 53.1L131.7 52.8L132 52ZM131.9 58.9L133.1 58.7L133.1 59.4L131.9 59.4ZM131.3 55.3L132.1 55.5L132.1 56.2L131.3 56.4Z'

const r1 = (v: number) => Math.round(v * 10) / 10
const at = (p: P) => `${r1(p[0])} ${r1(p[1])}`
const mix = (a: P, b: P, t: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]

/** Pattern cells: small polygons that their own round-joined stroke turns into spots. */
const cells = (d: string, fill: string, round = 2.8): Layer => ({ d, fill, stroke: fill, strokeWidth: round })

/** A fin ray from the body to its tip, bowed by its control point. */
type Ray = { root: P; bow: P; tip: P }
const along = ({ root, bow, tip }: Ray, t: number): P => mix(mix(root, bow, t), mix(bow, tip, t), t)
const curve = ({ root, bow, tip }: Ray) => `M${at(root)}Q${at(bow)} ${at(tip)}`

/** The rays of a fin; the bow of the first one fades into the bow of the last. */
function rayFan(roots: readonly P[], tips: readonly P[], first: P, last: P): Ray[] {
  const n = roots.length - 1
  const mid = (k: number) => mix(roots[k]!, tips[k]!, 0.5)
  const a: P = [first[0] - mid(0)[0], first[1] - mid(0)[1]]
  const b: P = [last[0] - mid(n)[0], last[1] - mid(n)[1]]
  return roots.map((root, k) => {
    const o = mix(a, b, k / n)
    return { root, tip: tips[k]!, bow: [mid(k)[0] + o[0], mid(k)[1] + o[1]] }
  })
}

/** The membrane with its toothed edge, one dark cell per membrane and row: staggered near the body, bands at the edge. */
function web(c: Palette, rays: readonly Ray[], rows: number, from: number, round: number): Layer[] {
  const [front, back] = [rays[0]!, rays[rays.length - 1]!]
  const edge = rays.slice(1).map((ray, i) => `Q${at(mix(along(rays[i]!, 0.93), along(ray, 0.93), 0.5))} ${at(ray.tip)}`)
  const step = (0.98 - from) / rows
  const inset = round / 2 + 0.5
  const d: string[] = []
  for (let i = 1; i < rays.length; i++) {
    const [a, b] = [rays[i - 1]!, rays[i]!]
    // the outer cells leave room for the spine
    const [ta, tb] = [i === 1 ? 0.24 : 0, i === rays.length - 1 ? 0.8 : 1]
    const point = (s: number, f: number) => mix(along(a, f), along(b, f), s)
    for (let j = 0; j < rows; j++) {
      const f = from + (j + (i % 2) * 0.5 * (1 - j / (rows - 1))) * step
      const q = [point(ta, f), point(tb, f), point(tb, f + step), point(ta, f + step)]
      if (Math.hypot(q[1]![0] - q[0]![0], q[1]![1] - q[0]![1]) < inset * 2) continue
      const toward = (p: P, to: P) => mix(p, to, Math.min(0.46, inset / Math.hypot(to[0] - p[0], to[1] - p[1])))
      const spot = q.map((p, k) => {
        const [m, n] = [toward(p, q[(k + 1) % 4]!), toward(p, q[(k + 3) % 4]!)]
        return [m[0] + n[0] - p[0], m[1] + n[1] - p[1]] as P
      })
      d.push(`M${spot.map(at).join('L')}Z`)
    }
  }
  return [
    part(`${curve(front)} ${edge.join(' ')} Q${at(back.bow)} ${at(back.root)}Z`, c.fin, c.line),
    cells(d.join(''), c.finCell, round),
  ]
}

/** The heavy leading spine: a thick pale ray with dark rings. */
function spine(c: Palette, ray: Ray, width: number, rings: number): Layer[] {
  const marks = Array.from({ length: rings }, (_, i) => {
    const t = (i + 1) / (rings + 0.7)
    const [p, q] = [along(ray, t), along(ray, t + 0.01)]
    const k = (width * 0.34) / Math.hypot(q[0] - p[0], q[1] - p[1])
    const [nx, ny] = [(p[1] - q[1]) * k, (q[0] - p[0]) * k]
    return `M${at([p[0] - nx, p[1] - ny])}L${at([p[0] + nx, p[1] + ny])}`
  })
  return [stroke(curve(ray), c.line, width + 1.6), stroke(curve(ray), c.spine, width), stroke(marks.join(''), c.finCell, 1.2)]
}

const DORSAL = rayFan(
  [[111, 34], [107, 36], [102, 37], [97, 38], [92, 39], [87, 40], [82, 41], [77, 42], [71, 43]],
  [[92, 5.8], [84.6, 7.2], [77.6, 10], [71, 13.8], [65.2, 18.4], [60.6, 23.4], [57.4, 28.6], [56, 33.6], [58.6, 38]],
  [106.4, 16],
  [65, 39.4],
)
const VENTRAL = rayFan(
  [[98.6, 55], [96.4, 55], [94.2, 55], [92, 55], [89.6, 55]],
  [[83, 88], [77, 84.4], [73.4, 78.6], [72.4, 72.4], [74.6, 66.4]],
  [97, 74],
  [84, 60],
)
const PECTORAL = rayFan(
  [[125.4, 55.4], [124, 55.2], [122.4, 55.2], [120.8, 55.4], [119.2, 56]],
  [[104, 86.4], [98.8, 82.6], [96.8, 76.4], [98.2, 69.8], [102.6, 63.8]],
  [123.4, 74],
  [112, 57.8],
)
const ANAL = rayFan([[70, 56], [67, 55.6], [64, 55.4]], [[56.6, 71.4], [55, 68], [56, 63.4]], [67, 65.6], [60, 58.4])
const TAIL = rayFan(
  [[45, 45.8], [44, 46.8], [43.4, 47.9], [43, 49], [43, 50.2], [43.4, 51.3], [44, 52.4], [45, 53.4]],
  [[12.6, 24.4], [13.6, 31.6], [14.4, 38], [14.2, 44.6], [12.8, 51.4], [10.2, 58.4], [7, 65.4], [3.6, 73]],
  [31, 38],
  [25, 61.4],
)

/** A thin whisker: a dark under-stroke for the outline, the pale one on top. */
const barbel = (c: Palette, d: string, fill: string): Layer[] => [stroke(d, c.line, 2), stroke(d, fill, 0.9)]

/**
 * Cascudo (acari-bodó), the leopard sailfin pleco of the Amazon sold in every aquarium shop. Gold net over dark cells, saw
 * edges where the plate rows overlap, the sail of a dorsal, ringed spines in front of every fin, the sucker under the snout.
 */
const make = (c: Palette): FishArt => ({
  body: BODY,
  headEnd: 128,
  tailPivot: [39, 49.6],
  tail: [...web(c, TAIL, 6, 0.24, 1.7), ...spine(c, TAIL[0]!, 2, 8), ...spine(c, TAIL[7]!, 2.2, 10)],
  fins: [
    { name: 'dorsal', pivot: [111, 34], under: true, layers: [...web(c, DORSAL, 6, 0.12, 2.5), ...spine(c, DORSAL[0]!, 2.4, 9)] },
    { name: 'ventral', pivot: [98, 57], under: true, layers: [...web(c, VENTRAL, 5, 0.2, 1.7), ...spine(c, VENTRAL[0]!, 2.4, 7)] },
    { name: 'barbels', pivot: [139.4, 61.8], under: true, layers: barbel(c, 'M139.4 61.8 C138 64 135.8 65.2 132.6 65.4', c.fin) },
    { name: 'barbels', pivot: [140.6, 62.6], layers: barbel(c, 'M140.6 62.6 C140.2 65.8 138.2 68.6 134 70.2', c.spine) },
    {
      // the sucker: a thin fleshy rim flat under the snout, hinged at its back corner
      name: 'jaw',
      pivot: [138.8, 61],
      layers: [
        part('M152.8 58.3 C153.9 58.8 153.7 59.6 152.4 60.1 C148.8 61.5 145 62.7 141.4 63.4 C138.8 63.9 137.6 62.8 138.2 61.4 C143.6 61 148.2 59.9 152.8 58.3 Z', c.lip),
        stroke('M153 57.6 C154.1 58.6 153.8 59.5 152.4 60.1 C148.8 61.5 145 62.7 141.4 63.4 C138.8 63.9 137.4 62.6 138 60.6', c.line, 1.2),
      ],
    },
    { name: 'pectoral', pivot: [125.4, 55.4], layers: [...web(c, PECTORAL, 5, 0.3, 1.5), ...spine(c, PECTORAL[0]!, 3.2, 8)] },
  ],
  layers: [
    // adipose and anal, each behind its own small spine
    part('M50 44 C47.6 40.6 44 38 40 36.6 C39.4 39.6 39.8 42.4 41.6 45.6 Z', c.fin, c.line, 1.2),
    ...spine(c, { root: [50.4, 44.6], bow: [46.4, 39.4], tip: [39.8, 36.4] }, 1.4, 3),
    ...web(c, ANAL, 3, 0.3, 1.4),
    ...spine(c, ANAL[0]!, 1.4, 4),
    // the mouth behind the sucker, seen only when it opens
    { d: 'M152.2 57 C154.4 58.6 154.3 59.8 152.6 60.45 C148.6 61.7 144.8 62.7 141 63.3 L138.8 59.6 Z', fill: c.gape },
    { d: BODY, fill: c.net },
    shade('M160 30 L160 44 C150 43 143 39 135 38 C130 40 126 40.4 122.4 38.6 L117.4 37.6L112 39.5L111.5 37.3L106.1 39.6L105.6 37.4L100.2 39.9L99.7 37.8L94.3 40.4L93.8 38.4L88.7 41L88.2 39.1L83.4 41.6L82.9 39.8L78.2 42.3L77.7 40.6L73.3 43L72.8 41.9L68.6 44.1L68.1 43.4L64.1 45.4L63.6 44.6L59.8 46.4L59.3 45.7L55.7 47.3L55.2 46.1L51.7 47.6L51.2 46.6L47.9 47.9L47.4 47L44.3 48.2L43.8 47.3L40.8 48.4L40.3 47.5L37.3 48.5 L30 46 L30 30 Z', c.back),
    shade('M160 55 C150 56 140 57 121 55.6 L117.4 54.9L112 56.6L111.5 54.8L106.1 56.5L105.6 54.8L100.2 56.4L99.7 54.7L94.3 56.3L93.8 54.7L88.7 56.1L88.2 54.6L83.4 55.9L82.9 54.4L78.2 55.6L77.7 54.2L73.3 55.3L72.8 53.4L68.6 54.5L68.1 52.5L64.1 53.5L63.6 51.7L59.8 52.7L59.3 51.2L55.7 52.2L55.2 51.3L51.7 52.1L51.2 51.3L47.9 52.1L47.4 51.3L44.3 52L43.8 51.3L40.8 52L40.3 51.3L37.3 51.9 L30 53 L30 80 L160 80 Z', c.low),
    { ...cells(BACK, c.cellBack), clip: true },
    { ...cells(FLANK, c.cell), clip: true },
    { ...cells(LOW, c.cellLow), clip: true },
    { ...cells(REAR, c.cellBack, 1.6), clip: true },
    { ...cells(CHEEK, c.cell, 1.8), clip: true },
    shade(MAZE, c.maze),
    stroke(CONTOUR, c.line, 1.6),
    // over the mouth the skin and its spots run on down to the lip, with a soft fold instead of the outline
    { d: 'M150.4 56.8 C151.6 57.2 152.4 57.8 152.8 58.3 C148.2 59.9 143.6 60.8 137.8 61.5 L139.6 58.6 C143.4 58.1 147 57.5 150.4 56.8 Z', fill: c.low },
    cells('M150.1 57L150.5 56.5L151.2 56.7L150.5 57.1ZM146.2 57.8L146.2 57.3L146.4 57.2L147.5 57.7ZM142.7 58.3L142.6 57.4L143.6 57.9L143.1 58.4ZM139.3 58.9L139.1 58.2L139.8 57.9L140.1 58.8Z', c.cell, 1.8),
    stroke('M152.4 58.2 C147.8 59.8 143.4 60.7 139 61', c.back, 0.8),
    // gill edge
    stroke('M131.6 48.4 C128 50.6 127.4 54.6 128.8 58.2', c.gill, 1.2),
    part('M133.9 43.2 A3.7 3.7 0 1 0 141.3 43.2 A3.7 3.7 0 1 0 133.9 43.2 Z', c.ring),
    dots([[146.8, 45.4, 0.8]], c.line),
  ],
  eyes: [{ cx: 137.6, cy: 43.2, r: 2.7 }],
})

export const pleco = make(LEOPARD)

export const plecoColours: readonly Colour[] = [
  { id: 'leopardo', name: 'Leopardo', art: () => make(LEOPARD) },
  { id: 'albino', name: 'Albino', art: () => make(ALBINO) },
  { id: 'chocolate', name: 'Chocolate', art: () => make(CHOCOLATE) },
  { id: 'azulado', name: 'Azulado', art: () => make(BLUISH) },
]

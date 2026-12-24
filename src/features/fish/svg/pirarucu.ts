import { dots, part, rays, shade, stroke } from './helpers'
import type { FishArt, Layer } from './types'

const A = {
  body: '#56654A',
  back: '#3A4530',
  light: '#74835F',
  belly: '#A3A88E',
  red: '#D2363C',
  scale: '#2E3826',
  fin: '#3E2C27',
  finRay: '#25191A',
  cheek: '#D3CCBD',
  cheekShade: '#A59C85',
  skull: '#54532F',
  plate: '#7A7549',
  copper: '#8E7A45',
  gill: '#6C7450',
  glint: '#868C61',
  lip: '#7C764A',
  mouth: '#4A2023',
  ring: '#C99A3F',
  line: '#191C14',
}

/**
 * Traced from photos: about 4:1, a long straight body, the dorsal and anal set far back, mirrored, around a
 * rounded tail. The head is a flat wedge, 22% of the length: the crown runs down almost straight to a thick
 * upper lip. The lower jaw is its own part, so this outline stops inside the mouth.
 */
const BODY =
  'M26 42 C40 38 56 35 74 34.4 C96 33.8 112 35 124 37.2 C131 38.5 139 41 146 43.4 C149 44.5 151 45.3 152.8 45.8 ' +
  'C154.2 46.1 155.8 46.5 156.2 47.4 C156.5 48.1 156.3 48.7 155.8 48.9 C155.2 51 154.4 53 152.8 54.4 C151.6 55.6 150.6 56.5 148.8 56.9 ' +
  'C141 58.6 133 60.6 125 62.2 C122.7 62.6 120.4 63 118 63.4 C100 65.6 86 65.8 74 65.4 C56 65 40 62 26 58 Z'

/**
 * The big scales, one arc each: red and heavy toward the tail, thin red through the middle, dark at the
 * front. The two edges step forward on the lower rows (the red runs further along the belly), so no row
 * ends on a straight line.
 */
const SCALES: Layer[] = (() => {
  const heavy: string[] = []
  const thin: string[] = []
  const dark: string[] = []
  const r = 2.9
  for (let row = 0; row < 6; row++) {
    const y = 37 + row * 5.4
    for (let x = 27.2 + (row % 2 ? 3.2 : 0); x <= 127; x += 6.4) {
      const arc = `M${Math.round(x * 10) / 10} ${Math.round((y - r) * 10) / 10} a${r} ${r} 0 0 0 0 ${r * 2}`
      if (x < 60 + row * 4) heavy.push(arc)
      else if (x < 88 + row * 5) thin.push(arc)
      else dark.push(arc)
    }
  }
  return [
    { d: dark.join(' '), fill: 'none', stroke: A.scale, strokeWidth: 0.7, clip: true },
    { d: thin.join(' '), fill: 'none', stroke: A.red, strokeWidth: 0.9, clip: true },
    { d: heavy.join(' '), fill: 'none', stroke: A.red, strokeWidth: 1.5, clip: true },
  ]
})()

type Cut = readonly [x0: number, y0: number, x1: number, y1: number, bend: number, sway?: number]
const r2 = (v: number) => Math.round(v * 100) / 100

/**
 * Grooves cut in bone: slim wedges, wide at the root and running out to a point, each with a lit lower edge.
 * `bend` bows the groove; `sway` pushes its far half the other way, so it wanders like the real ones.
 */
function engrave(cuts: readonly Cut[], w: number): Layer[] {
  const cut = (dx: number, dy: number) =>
    cuts
      .map(([ax, ay, bx, by, bend, sway = bend]) => {
        const [x0, y0, x1, y1] = [ax + dx, ay + dy, bx + dx, by + dy]
        const len = Math.hypot(x1 - x0, y1 - y0)
        const [nx, ny] = [-(y1 - y0) / len, (x1 - x0) / len]
        const p = (t: number, k: number) => `${r2(x0 + (x1 - x0) * t + nx * k)} ${r2(y0 + (y1 - y0) * t + ny * k)}`
        return `M${r2(x0)} ${r2(y0)} C${p(0.3, bend + w)} ${p(0.7, sway + w * 0.5)} ${r2(x1)} ${r2(y1)} C${p(0.7, sway - w * 0.5)} ${p(0.3, bend - w)} ${r2(x0)} ${r2(y0)}Z`
      })
      .join(' ')
  return [shade(cut(0.18, 0.34), A.glint), shade(cut(0, 0), A.scale)]
}

/** The rear edge of the gill cover: every head tone stops on it. */
const GILL = 'C126.4 43 123.4 47 123.4 51.2 C123.4 55.6 126 59.6 130.8 62.6'

/** The crown just inside the outline, snout to nape: the head tones stop on it, so the outline gathers weight toward the snout. */
const CROWN = 'C151 46 149 45.2 146 44 C139.4 41.6 133 39.4 127 37.7'

/**
 * The head is armour: a bronze skull roof, bony cheek plates engraved with grooves that fan back from the eye,
 * and the big gill cover, a plate of its own with a pale rim, laid over the first scales. Pale jaw and throat.
 */
const HEAD: Layer[] = [
  shade(`M131 41 ${GILL} L131 70 L160 70 L160 50 L150 47.4 L140 43.4 Z`, A.gill),
  // pale rim of the gill cover, then the pale lower face: blotchy edge, the fold of the gill membrane, pits
  shade(`M131 41 ${GILL} L134 62 C129 59.6 125.4 56 125 51.4 C124.8 47.4 127.4 43.8 131 41 Z`, A.belly),
  shade('M124.4 54.6 C125.8 56.6 127.6 55.2 129.4 56 C131.4 57 132.8 56.8 134 55 C135 53.4 136.6 55.2 138.4 54.6 C140.4 53.8 140.4 52.2 142.4 52.4 C144 52.6 145 51.6 147 51.2 L160 48 L160 70 L133 70 L130.8 62.6 C127.6 60.6 125.2 57.8 124.4 54.6 Z', A.cheek),
  { ...stroke('M127.6 58.8 C131.2 60 135.6 59 139.2 57.8', A.cheekShade, 0.55), clip: true },
  dots([[135.4, 57.1, 0.45], [138, 56, 0.35]], A.cheekShade),
  // the edge of the gill cover and the ridge in front of it, tucked under the skull roof; copper plates
  { ...stroke(`M131 41 ${GILL}`, A.scale, 1.1), clip: true },
  shade('M132.6 41.8 C131.2 46.6 131.6 52 133.8 56 C135 55.6 135.4 54.6 135 53.6 C133.8 50 133.6 46.4 134.4 42 Z', A.plate),
  stroke('M132.6 41.8 C131.2 46.6 131.6 52 133.8 56', A.scale, 0.7),
  shade(`M127 37.7 C128 39.6 129.4 40.8 131 41.4 C132.4 42.6 134 42.2 135.6 43 C138.4 44.2 141.4 44.2 144 46 C146 47.4 149 48.6 151.4 48.6 L154.6 47 L153 46.7 ${CROWN} Z`, A.skull),
  shade('M129.8 39.6 C132 39.4 134.8 40.4 137 41.2 C139.6 42.1 142 42.6 143.8 43.9 C141.6 44 139.4 43.5 137.4 42.9 C134.6 42.1 131.8 41.4 129.8 39.6 Z', A.copper),
  shade('M144.4 47.6 C142.2 45.6 138.6 44.6 135.4 44.4 C134.8 46 135.4 47.8 137.4 47.6 C139.8 47.4 142.4 48.6 144.4 47.6 Z', A.plate),
  // the grooves: along the skull, fanned over the cheek, fanned over the gill cover
  ...engrave(
    [
      [143, 43.7, 136.6, 41.6, 0.1, -0.2],
      [137.4, 42.6, 131.4, 40.4, -0.1, 0.2],
    ],
    0.36,
  ),
  ...engrave(
    [
      [144, 47, 136, 45.4, 0.5, -0.1],
      [143.4, 48, 135.4, 47, 0.2, 0.6],
      [143.6, 49, 137.6, 48.6, -0.2, 0.3],
      [140.6, 49.7, 135.4, 49.6, 0.2, -0.3],
      [144, 50.1, 136.4, 51.1, 0.1, 0.5],
      [143.4, 51.2, 138.6, 52.3, 0.2, -0.1],
      [138, 52, 135.6, 53, 0.1],
    ],
    0.4,
  ),
  ...engrave(
    [
      [131.4, 43.4, 127, 45.6, 0.4],
      [131.1, 44.5, 125.9, 48.2, 0.8, 0.5],
      [130.9, 45.8, 127.4, 48.8, 0.5],
      [130.8, 47, 125.8, 51.8, 0.9, 0.5],
      [130.9, 48.4, 128, 51.8, 0.4],
      [131.1, 49.7, 127.2, 54.8, 0.7, 0.3],
      [131.5, 51.4, 129.6, 54.6, 0.3],
      [132, 52.8, 130.4, 56, 0.3],
    ],
    0.4,
  ),
  // upper lip, the inside of the mouth under it, the nostril tube, the iris ring under a heavy brow
  shade('M154 46.5 C152.4 47.6 149.8 49.4 147.4 51 C146.2 51.8 146.6 53.2 148 52.8 C150 50.8 152.6 49.6 155.8 49.2 C156 48.3 155.6 47 154 46.5 Z', A.lip),
  stroke('M153.8 46.9 C152 47.8 149.6 49.5 147.4 51 C146.2 51.8 146.6 53.2 148 52.8', A.scale, 0.65),
  shade('M156.4 48.9 C153 49.2 150 50.4 148 52.8 L148.6 58 L158 58 Z', A.mouth),
  dots([[150.7, 46.8, 0.75]], A.plate),
  dots([[150.8, 46.8, 0.4]], A.line),
  dots([[146.9, 47.5, 2.45]], A.ring),
  shade('M144.5 46.3 C145.2 45.6 146 45.3 147 45.4 C148.2 45.5 149 45.9 149.5 46.5 L149.4 45.5 C147.6 45 146.4 44.6 145 44.2 Z', A.skull),
  stroke('M145 45.9 C145.7 45.5 146.4 45.3 147.1 45.4 C147.8 45.4 148.5 45.7 149 46.1', A.scale, 0.55),
]

const GAPE = 'M148 52.8 C150 50.6 153 49.2 155.6 48.9 C156.6 48.4 157.4 48.2 157.9 48.5'
const CHIN = 'C155.8 55 152.6 56.1 148.8 56.9 C146.38 57.43 143.95 57.98 141.5 58.55'
/**
 * The heavy lower jaw, closing over the upper one: it drops when the fish gulps air at the surface. It hinges
 * far back, under the cheek, and its underside runs along the throat's, so the line stays whole when it opens.
 */
const JAW: Layer[] = [
  part(`${GAPE} C159.1 49.1 158.9 51 157.7 52.6 ${CHIN} L141.5 54.8 L147.2 54 Z`, A.cheek),
  stroke(`M157.9 48.5 C159.1 49.1 158.9 51 157.7 52.6 ${CHIN}`, A.line, 1.6),
  part(`${GAPE} C158.5 49.4 158.2 50.9 157.1 52.2 ${CHIN.replace('155.8 55 152.6 56.1', '155.3 54.5 152.5 55.95')} L140.6 58.75 L140.6 54.8 L147.2 54 Z`, A.cheek),
  dots([[141.4, 55.3, 0.5], [145.2, 54.6, 0.35], [149.4, 54.7, 0.45], [152.6, 53.7, 0.35], [155, 52.4, 0.5], [156.4, 50.9, 0.3]], A.cheekShade),
  stroke(GAPE, A.line, 1),
]

/**
 * Pirarucu — the arapaima of the Amazon, one of the largest river fish there is. Olive front, big
 * scales, and toward the tail every scale edged in red (pira-urucu, the red fish); the dorsal and anal
 * fins far back, dark with red spots; a small head, the eye near the snout.
 */
export const pirarucu: FishArt = {
  body: BODY,
  tailPivot: [27, 50],
  tail: [
    part('M28 40.6 C21 35.6 13 33.4 7.4 37 C2.6 40.6 2.6 59.4 7.4 63 C13 66.6 21 64.4 28 59.4 Z', A.fin, A.line),
    rays([27, 50], [[8, 39], [5.6, 45], [5, 50], [5.6, 55], [8, 61]], A.finRay, 0.85),
    part('M8 37.6 C4.6 40.4 3.8 46 3.8 50 C3.8 54 4.6 59.6 8 62.4 C6.8 58 6.4 54 6.4 50 C6.4 46 6.8 42 8 37.6 Z', A.red),
    dots([[14, 40, 1.1], [18, 46, 1.2], [13, 52, 1.1], [19, 56, 1.1], [14, 60, 1]], A.red),
  ],
  layers: [
    // dorsal and anal: long, rounded, far back
    part('M60 35.4 C54 30.4 46 27.4 37.6 27.6 C31 27.8 26.6 31 25 36.4 L24.6 44 Z', A.fin, A.line),
    dots([[48, 31, 1.2], [40, 30.4, 1.1], [33, 32.6, 1.1], [54, 34, 0.9], [44, 34.6, 1], [29.6, 37.6, 1]], A.red),
    part('M62 65.4 C56 70.4 47.6 73 39 72.6 C32 72.2 27.4 69.6 25 64 L24.6 56 Z', A.fin, A.line),
    dots([[50, 69, 1.2], [42, 69.6, 1.1], [34, 67.6, 1.1], [56, 66.4, 0.9], [46, 65.6, 1], [30, 63, 1]], A.red),
    part(BODY, A.body, A.line),
    // body: darker back, highlight, pale lower front, the dark rear half
    shade('M20 0 L160 0 L160 40 C140 39.6 118 39.4 96 40 C70 40.6 44 42 20 44.6 Z', A.back),
    shade('M64 66 C82 63.6 104 61.4 124 59.6 C138 58.4 150 57 160 55.6 L160 92 L64 92 Z', A.belly),
    // big scales: dark at the front, red-edged from the middle back, reddest at the tail
    ...SCALES,
    ...HEAD,
  ],
  fins: [
    {
      name: 'ventral',
      pivot: [82.4, 64.6],
      under: true,
      // the root runs up behind the body, so no gap opens when it swings
      layers: [part('M86 65.8 C83 69 80 71 75.6 72 C74.4 72.2 74.2 71 75 70.2 C77 68.6 78 67 78.4 65.4 L80 61 L84.6 61 Z', A.fin, A.line, 1.2)],
    },
    {
      name: 'pectoral',
      pivot: [129.6, 61.4],
      layers: [part('M131 61 C126 64.6 120 68.6 112.6 71.4 C111 72 110.6 70.6 111.6 69.6 C115.6 66.4 119.6 63.6 122.6 61.4 Z', A.fin, A.line, 1.2)],
    },
    { name: 'jaw', pivot: [141.5, 55], layers: JAW },
  ],
  headEnd: 125,
  eyes: [{ cx: 146.9, cy: 47.5, r: 1.8 }],
}

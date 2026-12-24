// A string of Christmas lights: a cable nailed at two points, a loop of bulbs on each side and a bare run
// between the nails, where the fish swims (in a tube) or the title sits (in the header). `Lights.tsx` draws it.
import { nth, r2, samplePath, type Pt, type Seg } from '../aquarium/art/prims'

/** The app's own red, yellow and green plus the hat's snow white, each with the tone it has while dim. */
const COLOURS = [
  { lit: 'var(--color-streak)', dim: '#8F7526' },
  { lit: 'var(--color-danger)', dim: '#8E3138' },
  { lit: '#F4F9FC', dim: '#8497A6' },
  { lit: 'var(--color-ok)', dim: '#3B7327' },
] as const
const TILT = [-8, 5, -3, 9, 3, -10, 7]

export type Bulb = { x: number; y: number; deg: number; lit: string; dim: string }
export type Strand = { width: number; height: number; cable: string; nails: readonly Pt[]; bulbs: readonly Bulb[]; size: number }

/** The points that cut a cable into `n` equal lengths, each in the middle of its own. */
function spread(seg: Seg, n: number): Pt[] {
  const pts = samplePath([seg], 60)
  const steps = pts.slice(1).map((p, i) => Math.hypot(p[0] - nth(pts, i)[0], p[1] - nth(pts, i)[1]))
  const total = steps.reduce((a, b) => a + b, 0)
  return Array.from({ length: n }, (_, k) => {
    let left = (total * (k + 0.5)) / n
    const i = steps.findIndex((len) => (left -= len) <= 0)
    return nth(pts, Math.max(0, i) + 1)
  })
}

type Hang = { edge: number; nail: Pt; dip: number; bulbs: number; size: number }

/** Mirrored left and right: from `edge` px down the side to `nail`, sagging to `dip`. */
function strand(width: number, height: number, { edge, nail: [nx, ny], dip, bulbs, size }: Hang): Strand {
  const left: Seg = [[-4, edge], [nx * 0.24, dip], [nx * 0.72, dip], [nx, ny]]
  const mirror = ([x, y]: Pt): Pt => [r2(width - x), y]
  const right: Seg = [mirror(left[3]), mirror(left[2]), mirror(left[1]), mirror(left[0])]
  const run: Seg = [left[3], [nx + (width - 2 * nx) * 0.3, ny + 4], [nx + (width - 2 * nx) * 0.7, ny + 4], right[0]]
  const curve = ([, b, c, d]: Seg) => ` C${[b, c, d].map(([x, y]) => `${r2(x)} ${r2(y)}`).join(' ')}`
  return {
    width,
    height,
    size,
    cable: `M${left[0].join(' ')}${[left, run, right].map(curve).join('')}`,
    nails: [left[3], right[0]],
    bulbs: [...spread(left, bulbs), ...spread(right, bulbs)].map(([x, y], k) => ({
      x: r2(x), y: r2(y), deg: nth(TILT, k % TILT.length), ...nth(COLOURS, k % COLOURS.length),
    })),
  }
}

/** The tube's, in the scene's 156 × 216 box: the nails clear a full tube's fish and its hat (x 50 to 106). */
export const TUBE_STRAND = strand(156, 216, { edge: 6, nail: [45, 3.4], dip: 29, bulbs: 4, size: 1 })

/** The header's, across the whole screen. */
export const HEADER_STRAND = strand(393, 44, { edge: 7, nail: [116, 5], dip: 35, bulbs: 6, size: 1.2 })

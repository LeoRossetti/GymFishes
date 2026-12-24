// A string of Christmas lights: a cable in even loops, with its bulbs spread along it. `Lights.tsx` draws it.
import { nth, r2, sampleSeg, type Pt, type Seg } from './curve'

/** The app's own red, yellow and green plus the hat's snow white, each with the tone it has while dim. */
const COLOURS = [
  { lit: 'var(--color-streak)', dim: '#8F7526' },
  { lit: 'var(--color-danger)', dim: '#8E3138' },
  { lit: '#F4F9FC', dim: '#8497A6' },
  { lit: 'var(--color-ok)', dim: '#3B7327' },
] as const
const TILT = [-8, 5, -3, 9, 3, -10, 7]

export type Bulb = { x: number; y: number; deg: number; lit: string; dim: string }
export type Strand = { width: number; height: number; cable: string; bulbs: readonly Bulb[]; size: number }

/** The points that cut a cable into `n` equal lengths, each in the middle of its own. */
function spread(seg: Seg, n: number): Pt[] {
  const pts = sampleSeg(seg, 60)
  const steps = pts.slice(1).map((p, i) => Math.hypot(p[0] - nth(pts, i)[0], p[1] - nth(pts, i)[1]))
  const total = steps.reduce((a, b) => a + b, 0)
  return Array.from({ length: n }, (_, k) => {
    let left = (total * (k + 0.5)) / n
    const i = steps.findIndex((len) => (left -= len) <= 0)
    return nth(pts, Math.max(0, i) + 1)
  })
}

/** Nailed all along the top of the screen, in even shallow loops. */
function garland(width: number, height: number, { loops, nail, dip, bulbs, size }: { loops: number; nail: number; dip: number; bulbs: number; size: number }): Strand {
  const step = width / loops
  const segs = Array.from({ length: loops }, (_, i): Seg => {
    const x = i * step
    return [[x, nail], [x + step * 0.28, dip], [x + step * 0.72, dip], [x + step, nail]]
  })
  const curve = ([, b, c, d]: Seg) => ` C${[b, c, d].map(([x, y]) => `${r2(x)} ${r2(y)}`).join(' ')}`
  return {
    width,
    height,
    size,
    cable: `M0 ${nail}${segs.map(curve).join('')}`,
    bulbs: segs
      .flatMap((seg) => spread(seg, bulbs))
      .map(([x, y], k) => ({ x: r2(x), y: r2(y), deg: nth(TILT, k % TILT.length), ...nth(COLOURS, k % COLOURS.length) })),
  }
}

/** The app's, under the status bar and above every tab. */
export const GARLAND = garland(393, 22, { loops: 4, nail: 1.5, dip: 11, bulbs: 4, size: 1.05 })

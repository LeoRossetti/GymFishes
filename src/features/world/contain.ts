// Keeps a fish whole in the picture.
import { extentOf, type Build } from './extent'
import type { Mind } from './swim/brain'

type Range = readonly [from: number, to: number]
export type Glass = { x: Range; y: Range }
/** Whole in the picture, and held there, sideways and up and down; one still on its way in is not. */
export type Whole = { x: boolean; y: boolean }

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))

/**
 * All of it stays inside the glass, from the nose to the hem of its fins: it slows down before the edge, and turning
 * there it pushes itself off. `was`: where it stood before this step.
 */
export function contain({ mind: { s, sp }, build, whole }: { mind: Mind; build: Build; whole: Whole }, was: { x: number; y: number }, glass: Glass, dt: number): void {
  const { left, right, up, down } = extentOf(s, sp.gait, build)
  const keep = (axis: 'x' | 'y', least: number, most: number, soft: number) => {
    // more of it than there is water: out by as much on either side
    const middle = (least + most) / 2
    const [min, max] = least > most ? [middle, middle] : [least, most]
    const off = clamp(s[axis], min, max) - s[axis]
    whole[axis] ||= off === 0
    // on its way in it does not dawdle at the edge
    if (!whole[axis]) return void (s[axis] += Math.sign(off) * Math.min(Math.abs(off), s.length * 0.8 * dt))
    const from = was[axis]
    const gap = s[axis] > from ? max - from : from - min
    s[axis] = clamp(from + (s[axis] - from) * clamp(gap / soft, 0.1, 1), min, max)
  }
  keep('x', glass.x[0] + left, glass.x[1] - right, s.length * 0.22)
  keep('y', glass.y[0] + up, glass.y[1] - down, s.length * 0.08)
}

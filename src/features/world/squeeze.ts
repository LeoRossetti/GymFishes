// The river while the shore is pulled up over it: the same water, less high, so that nobody in it is ever covered. Only
// the picture is squeezed. The fish know nothing of it and go on as they were, so nothing has to catch up with the finger.
import { depthsOf } from './depth'
import type { Shot, Swimmer } from './shot'
import { sizeOf } from './size'

/** px of water a fish keeps over and under it: the wave of the shore is 11 high. */
const BRIM = 12
/** px more under it in little water, for its name (`tagAt`). */
const NAME = 26
/** px between two side by side, half of it each one's. */
const EDGE = 4
/** How far a fish reaches back from where it turns, in its lengths: to its nose it is less, but it may face either way. */
const REACH = 0.62

/** px of river that stay in sight, fish and all, however far its ground comes up. */
export const LEAST = 120
/** How far the river makes room for ground that would come up by so much. */
export const roomFor = (px: number, { top, bottom }: Pick<Shot, 'top' | 'bottom'>) => clamp(px, 0, Math.max(0, bottom - top - LEAST))

type Spot = { x: number; y: number }
export type Squeeze = {
  /** What is left of the river. */
  shot: Shot
  /** px the ground is higher, and how much there is of the light water at the surface. */
  lift: number
  pad: number
  /** Where on the screen something of the river at rest is, and the other way round. */
  y: (y: number) => number
  back: (y: number) => number
  /** Where the middle of a fish goes that reaches `tall` px over and under it and is so long, and its size there, 1 for as it was. */
  fish: (s: Swimmer, at: Spot, tall: readonly [up: number, down: number], length: number) => Spot & { k: number }
}

/** Straight from mark to mark, as far on either side of them. */
function along(from: readonly number[], to: readonly number[]) {
  return (y: number) => {
    const last = from.length - 1
    if (y <= from[0]!) return y + to[0]! - from[0]!
    if (y >= from[last]!) return y + to[last]! - from[last]!
    const i = from.findIndex((mark) => y < mark)
    const [a, b, c, d] = [from[i - 1]!, from[i]!, to[i - 1]!, to[i]!]
    return c + ((y - a) / (b - a)) * (d - c)
  }
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))

/**
 * `lanes`: who swims at a level, from left to right. One over the other at rest, there is no room for that in little
 * water, so by then each has its own part of the `wide` px.
 */
export function squeezeOf(shot: Shot, lift: number, lanes: readonly string[] = [], wide = 0): Squeeze {
  const left = { ...shot, bottom: shot.bottom - lift }
  const [was, is] = [depthsOf(shot), depthsOf(left)]
  const marks = ({ surface, full, zero, floor }: typeof was) => [surface, full, zero, floor]
  const y = along(marks(was), marks(is))
  const [free, freeNow] = [shot.bottom - shot.top, left.bottom - left.top]
  const t = clamp(lift / (free * 0.55), 0, 1)
  const little = t * t * (3 - 2 * t)
  const aside = lanes.length > 1 ? little : 0

  function across(s: Swimmer, x: number, length: number, k: number): number {
    const [lane, part] = [lanes.indexOf(s.ghost ?? s.key), wide / lanes.length]
    if (!aside || lane < 0) return x
    const [half, now] = [length * REACH + EDGE, length * k * REACH + EDGE]
    const small = Math.min(part / 2, now)
    const along = wide > 2 * half ? clamp((x - half) / (wide - 2 * half), 0, 1) : 0.5
    // one too long for its part reaches into the other, not off the screen
    return clamp(x + (part * lane + small + along * (part - 2 * small) - x) * aside, Math.min(x, now), Math.max(x, wide - now))
  }

  return {
    shot: left,
    lift,
    pad: is.pad / was.pad,
    y,
    back: along(marks(is), marks(was)),
    fish(s, at, [up, down], length) {
      // no more air than it had at rest, or the first pixel would be a jump
      const air = (had: number, needs: number) => Math.min(BRIM, had) * (1 - little) + needs * little
      const over = air(at.y - up - shot.top, BRIM)
      const under = air(shot.bottom - at.y - down, BRIM + NAME)
      const k = Math.min(1, sizeOf(s, freeNow) / sizeOf(s, free), Math.max(8, freeNow - over - under) / (up + down))
      const [highest, lowest] = [left.top + over + up * k, left.bottom - under - down * k]
      // the more it is squeezed the more the levels share what room there is: held back at the ground, half of them would look the same
      const level = clamp((y(at.y) - is.full) / (is.zero - is.full), 0, 1)
      const shared = highest + level * (lowest - highest)
      return { k, x: across(s, at.x, length, k), y: clamp(y(at.y) + (shared - y(at.y)) * little, highest, Math.max(highest, lowest)) }
    },
  }
}

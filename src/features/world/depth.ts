// How high so much water is: one straight scale from nothing drunk, at the bottom, to `fullMl`, on top. All of it is
// always on the screen, and it is the same whoever swims.
import type { Shot } from './shot'

type Free = Pick<Shot, 'top' | 'bottom' | 'fullMl'>

/** The water of a shot, in px of the screen. */
export type Depths = {
  surface: number
  floor: number
  /** Water over the top of the scale: where the light is still that of the surface. */
  pad: number
  /** Where nothing drunk is, and where `fullMl`: the middle of a fish that drank as much. */
  zero: number
  full: number
}

/** Room for a whole fish over the scale, and for one with its name under it; a share of the water when there is little. */
const [OVER, UNDER] = [{ px: 54, share: 0.14 }, { px: 82, share: 0.2 }]

export function depthsOf({ top, bottom }: Free): Depths {
  const free = Math.max(1, bottom - top)
  const [over, under] = [OVER, UNDER].map(({ px, share }) => Math.min(px, free * share)) as [number, number]
  return { surface: top, floor: top + free, pad: over, zero: top + free - under, full: top + over }
}

/** Screen y of so many ml, where the middle of a fish that drank them swims. */
export function depthY(ml: number, shot: Free, { zero, full }: Depths = depthsOf(shot)): number {
  return zero + (full - zero) * Math.min(1, Math.max(0, ml / Math.max(1, shot.fullMl)))
}

/** The amount that stands at this height, below nothing and past the top, too. */
export function mlAt(y: number, shot: Free): number {
  const { zero, full } = depthsOf(shot)
  return (shot.fullMl * (y - zero)) / (full - zero)
}

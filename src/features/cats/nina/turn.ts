import { apply, ID, profile, swing, type Matrix, type Pt } from '../math'
import { LEGS, type LegId } from './body'

/** The masses that go round one after the other when she turns: her face first, the tail last. */
export type Group = 'skull' | 'trunk' | 'tail' | LegId
/** Which way each faces, −1…1. */
export type Turn = { skull: number; trunk: number; tail: number }

/** The point she turns on and is steered by: her shoulders. */
export const ANCHOR: Pt = [100, 56]
const NECK: Pt = [116, 48]
/** The middle of her face, of her body, and the root of her tail. */
const FACE: Pt = [129, 38]
const MIDDLE: Pt = [80, 58]
const RUMP: Pt = [51, 58]
/** Half the width of her stance, seen from the front. */
const STANCE = 8

/** How far to each side she reaches from her shoulders, her own units, with a little to spare for a stretch. */
export function spanOf({ skull, trunk, tail }: Turn): { left: number; right: number } {
  const reach = swing(trunk)
  const nose = reach * (NECK[0] - ANCHOR[0]) + swing(skull) * (FACE[0] - NECK[0]) + profile(skull, 0.86) * 43
  const tip = reach * (RUMP[0] - ANCHOR[0]) - profile(tail, 0.42) * 68
  return { left: Math.max(30, -nose, -tip), right: Math.max(30, nose, tip) }
}

/**
 * Where each mass goes in a turn, round her shoulders. She has a front: her face is nearly as wide as her profile, her
 * body narrows only to its own thickness, her legs stand side by side. What flips over does it on its own middle, on
 * the line she turns on, so nothing leaps from one side to the other.
 */
export function turnFrames({ skull, trunk, tail }: Turn, world: Readonly<Record<string, Matrix>>): Record<Group, Matrix> {
  const spot = (joint: string, p: Pt) => apply(world[joint] ?? ID, p)
  const reach = swing(trunk)
  /** Puts `x` of the drawing at `to`, `width` wide. */
  const put = (to: number, x: number, width: number): Matrix => [width, 0, 0, 1, to - width * x, -ANCHOR[1]]
  const on = (x: number, min: number, u = trunk) => put(reach * (x - ANCHOR[0]), x, profile(u, min))
  const front = Math.cos((trunk * Math.PI) / 2) * STANCE * (trunk < 0 ? -1 : 1)
  const leg = (id: LegId): Matrix => {
    const x = spot(`leg${id}u`, LEGS[id].joints[0])[0]
    return put(reach * (x - ANCHOR[0]) + (LEGS[id].far ? front : -front), x, profile(trunk, 0.6))
  }
  const [neck, face] = [spot('head', NECK)[0], spot('head', FACE)[0]]
  return {
    skull: put(reach * (neck - ANCHOR[0]) + swing(skull) * (face - neck), face, profile(skull, 0.86)),
    trunk: on(spot('root', MIDDLE)[0], 0.34),
    tail: on(spot('tail0', RUMP)[0], 0.42, tail),
    FN: leg('FN'), FF: leg('FF'), HN: leg('HN'), HF: leg('HF'),
  }
}

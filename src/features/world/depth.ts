// How deep so much water is. The scale runs from the surface to the sand; two different amounts never look alike.
import type { Shot } from './shot'

type Free = Pick<Shot, 'top' | 'bottom' | 'floorMl'>
type Column = Free & { cast?: Shot['cast'] }

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))

/** The water of a shot. Heights in px of the screen, `scale` in px under the surface. */
export type Depths = {
  surface: number
  floor: number
  /** Water over the first ml and under the last: what a whole fish needs. */
  pad: number
  /** px per ml, before different amounts are pushed apart. */
  k: number
  /** Where the amounts in the shot stand, evenly rising: [ml, px]. */
  scale: readonly (readonly [number, number])[]
}

/** The whole column, however much of it is on the screen: with little drunk the surface shows, at the full scale the sand. */
export function depthsOf({ top, bottom, floorMl, cast = [] }: Column): Depths {
  const free = Math.max(1, bottom - top)
  const pad = clamp(free * 0.11, 14, 48)
  const room = Math.max(1, free - 2 * pad)
  const full = Math.max(1, floorMl)
  const amounts = [...new Set(cast.flatMap(({ ml }) => (ml === null ? [] : [clamp(ml, 0, full)])))].sort((a, b) => a - b)
  if (!amounts.length) return { surface: top, floor: bottom, pad, k: room / full, scale: [[0, 0], [full, room]] }
  const [least, most] = [amounts[0]!, amounts.at(-1)!]
  // deeper than the screen, unless that would push one of them off it
  const k = Math.max(room / full, Math.min((1.5 * free - 2 * pad) / full, room / Math.max(1, most - least)))
  const apart = Math.min(clamp(free * 0.15, 40, 64), room / Math.max(1, amounts.length - 1))
  const at = amounts.map((ml) => ml * k)
  for (let i = 1; i < at.length; i++) {
    const short = apart - (at[i]! - at[i - 1]!)
    if (short <= 0) continue
    for (let j = 0; j < at.length; j++) at[j]! += j < i ? -short / 2 : short / 2
  }
  // pushed over an end, all of them move back
  const over = Math.max(0, -at[0]!) - Math.max(0, at.at(-1)! - full * k)
  const scale = amounts.map((ml, i) => [ml, at[i]! + over] as const)
  const column = full * k + 2 * pad
  const middle = (scale[0]![1] + scale.at(-1)![1]) / 2
  const surface = clamp(top + free / 2 - pad - middle, bottom - column, top)
  return { surface, floor: surface + column, pad, k, scale: [...(least > 0 ? [[0, 0] as const] : []), ...scale, ...(most < full ? [[full, full * k] as const] : [])] }
}

/** px under the surface (and its `pad`) of so many ml. */
function under(ml: number, { scale }: Depths): number {
  const i = Math.max(1, scale.findIndex(([at]) => at >= ml))
  const [a, b] = [scale[i - 1]!, scale[i] ?? scale.at(-1)!]
  if (ml >= scale.at(-1)![0]) return scale.at(-1)![1]
  return b[0] === a[0] ? a[1] : a[1] + ((ml - a[0]) / (b[0] - a[0])) * (b[1] - a[1])
}

/** Screen y of so many ml, where the middle of a fish that drank them swims. */
export function depthY(ml: number, shot: Column, of: Depths = depthsOf(shot)): number {
  return of.surface + of.pad + under(clamp(ml, 0, Math.max(1, shot.floorMl)), of)
}

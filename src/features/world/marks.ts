// What the thermometer says beside its bars, and the room it takes from the fish.
import type { Shot } from './shot'

/** px between two labels, where there is room for more than two or three. */
const APART = 44

/** Half a litre, then 1, 2 and 5 of everything. */
function* rounds(): Generator<number> {
  yield 500
  for (let ten = 1000; ; ten *= 10) yield* [ten, 2 * ten, 5 * ten]
}

/** The amounts on a scale up to `fullMl` that is so many px long: the ones written out, and the small marks between them. */
export function marksOf(fullMl: number, px: number): { labels: number[]; ticks: number[] } {
  let step = 0
  for (const next of rounds()) {
    // a scale says more than 0, however little room there is
    if (next > fullMl) break
    step = next
    if ((step / fullMl) * px >= APART) break
  }
  const upTo = (from: number) => Array.from({ length: Math.max(0, Math.floor((fullMl - from) / step) + 1) }, (_, i) => from + i * step)
  return { labels: upTo(0), ticks: upTo(step / 2) }
}

/** px at the right edge that belong to the bars and their numbers: nobody swims there. */
export const RAIL = 84
/** px between them and a fish, of which a turning one may take a few. */
const GAP = 8

/** How much of a screen this wide is the fish's, and how close they come to the end of it. */
export function roomOf(shot: Pick<Shot, 'scale'> | null, width: number, edge: number): { wide: number; right: number } {
  const wide = width - (shot?.scale ? RAIL : 0)
  return { wide, right: wide - (shot?.scale ? GAP : edge) }
}

import { buildOf, type Build } from './extent'

/** For tests: a fish as a box, in the 160 units of a drawing. */
export function boxed(span: number, above: number, below: number): Build {
  const [tail, axis] = [(160 - span) / 2, 50]
  const snout = tail + span
  const rim = Array.from({ length: 15 }, (_, i) => ({ x: tail + (span * i) / 14, top: axis - above, bottom: axis + below }))
  return buildOf({ snout, headEnd: snout - span / 4, still: Math.round(((snout - 0.4 * span) / 160) * 48) * (160 / 48), tail, axis }, rim)
}

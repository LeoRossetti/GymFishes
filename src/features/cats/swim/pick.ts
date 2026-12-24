import { rnd } from '../math'

/** Deals from a shuffled bag: everything once before anything again, and never the same thing twice in a row. */
export function shuffled<T>(items: readonly T[]): () => T {
  let bag: T[] = []
  let last: T | undefined
  return () => {
    if (!bag.length) bag = [...items]
    const fresh = bag.filter((v) => v !== last)
    const from = fresh.length ? fresh : bag
    const next = from[Math.floor(rnd(0, from.length))]!
    bag.splice(bag.indexOf(next), 1)
    last = next
    return next
  }
}

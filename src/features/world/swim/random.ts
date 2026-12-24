/** Seeded random (mulberry32): the same seed always swims the same swim, so tests and recordings repeat. */
export type Random = { next: () => number; between: (a: number, b: number) => number; chance: (p: number) => boolean; pick: <T>(list: readonly T[]) => T }

export function random(seed: number): Random {
  let a = seed >>> 0
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  return {
    next,
    between: (x, y) => x + (y - x) * next(),
    chance: (p) => next() < p,
    pick: (list) => list[Math.floor(next() * list.length)]!,
  }
}

/** Slow wandering in −1..1 that never repeats: three waves whose periods share no multiple. */
export function drift(t: number, seed: number): number {
  return (Math.sin(t + seed) + Math.sin(t * 1.618 + seed * 2.3) * 0.7 + Math.sin(t * 2.71 + seed * 5.1) * 0.35) / 2.05
}

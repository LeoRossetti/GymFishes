import type { Swimmer } from './shot'
import { speciesOf } from './swim/species'

/** How high Nina and Fred stand together, in her lengths. */
export const PAIR = 0.8

/** Of those with a level, so that two have room to swim about. */
const APART = 0.76

/**
 * px from nose to tail. Two alone are about as big as each other; where all of them swim, a whale is a whale. In little
 * water, `free` px of it, two are smaller: they have to stand apart on a short scale.
 */
export function sizeOf({ fish, size, ml, shadow }: Swimmer, free = Infinity): number {
  if (size) return size
  const own = speciesOf(fish).size
  return (ml === null ? 51 + own * 0.64 : Math.min(120 + own * 0.16, 40 + free * 0.36) * APART) * (shadow ? 0.62 : 1)
}

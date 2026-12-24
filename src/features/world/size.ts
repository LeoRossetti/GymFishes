import type { Swimmer } from './shot'
import { speciesOf } from './swim/species'

/** px from nose to tail. Two alone are about as big as each other; where all of them swim, a whale is a whale. */
export function sizeOf({ fish, size, ml, shadow }: Swimmer): number {
  if (size) return size
  const own = speciesOf(fish).size
  return (ml === null ? 51 + own * 0.64 : 120 + own * 0.16) * (shadow ? 0.62 : 1)
}

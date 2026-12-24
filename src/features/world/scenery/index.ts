import { STRETCH } from './ground'
import { mar } from './mar'
import { rio } from './rio'
import type { Backdrop, Biome, Layer } from './types'

export type { Backdrop, Biome, Layer } from './types'

/** The planes are only drawn when somebody asks for them. */
function backdrop(biome: Biome, home: number, paint: () => readonly Layer[]): Backdrop {
  let made: readonly Layer[] | undefined
  return {
    biome, width: STRETCH, home,
    get layers() {
      return (made ??= paint())
    },
  }
}
const BACKDROPS: Record<Biome, Backdrop> = { rio: backdrop('rio', 388, rio), mar: backdrop('mar', 388, mar) }

/** The painted planes of a biome. */
export const backdropOf = (biome: Biome): Backdrop => BACKDROPS[biome]

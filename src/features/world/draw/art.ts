// What the engine reads from a drawing beyond its flat picture.
import type { FishArt, Layer } from '@/features/fish/svg/types'

export type Drawing = FishArt & {
  /** Painted around the eye: it stays as round as the eye when the head turns. */
  iris?: readonly Layer[]
  /** The other eye, peeping over the profile. */
  farEye?: readonly Layer[]
}

/** Shapes along a change, 0 → 1, evenly. `by`: what drives it. */
export type Stages = { by: 'puff' | 'lid'; art: readonly Drawing[] }

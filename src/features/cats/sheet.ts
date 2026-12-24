import type { Layer } from '@/features/fish/svg/types'

/** One `<g>` of a drawing: everything on it moves as one, so a frame only writes its `transform`. */
export type Sheet = {
  layers: readonly Layer[]
  /** Clips the layers with `clip: true`; moves with the sheet. */
  clip?: string
  /** Only what falls in here is seen; moves with the sheet. */
  within?: string
  /** The same, but it stays with the parent while the sheet moves behind it: pupils and lids inside an eye. */
  window?: string
}

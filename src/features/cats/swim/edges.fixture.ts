import type { Pt } from '../math'
import { nina } from '../nina/sheets'

/** Her outermost points, each on the part that carries it: the nose, the ears, the paws, every piece of the tail. */
export const EDGES: readonly (readonly [Pt, string])[] = [
  [[153, 44], 'head'], [[114, 10], 'head'], [[144, 10], 'head'],
  ...nina.parts.filter((p) => /^(tail\d|paw..)$/.test(p.id)).map((p) => [p.pivot, p.id] as const),
]

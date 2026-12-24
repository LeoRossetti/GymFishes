import type { Layer } from '@/features/fish/svg/types'
import { ID, mul, RAD, type Matrix, type Pt } from '../math'

/**
 * One rigid piece of a jointed drawing, in rest-pose coordinates. `parts` in a `Rig` are in paint order, which is
 * independent of the hierarchy: a limb's outline is painted before the body and its fill after it, as two parts, so no
 * seam ever shows at a joint (the fill part is a still child of the outline part).
 */
export type RigPart = {
  id: string
  parent?: string
  pivot: Pt
  layers: readonly Layer[]
  /** Layers with `clip: true` are clipped to this path, which moves with the part. */
  clip?: string
  /** The whole part is seen only through this path, which stays with the parent: pupils and lids inside an eye. */
  window?: string
}

export type Rig = { view: readonly [number, number]; parts: readonly RigPart[] }

/** Offset from rest: degrees (clockwise, as SVG), units, factors. Anything missing is at rest. */
export type Move = { rotate?: number; dx?: number; dy?: number; sx?: number; sy?: number }

export type Eyes = { pupil: number; lid: number; lookX: number; lookY: number }

export type Pose = { parts: Readonly<Record<string, Move>>; eyes: Eyes }

export type Moves = Readonly<Record<string, Move>>

export function local([px, py]: Pt, { rotate = 0, dx = 0, dy = 0, sx = 1, sy = 1 }: Move = {}): Matrix {
  const c = Math.cos(rotate * RAD)
  const s = Math.sin(rotate * RAD)
  const [a, b, cc, d] = [c * sx, s * sx, -s * sy, c * sy]
  return [a, b, cc, d, px + dx - a * px - cc * py, py + dy - b * px - d * py]
}

/** The transform of every joint for a set of moves, parents applied. Parents come before their children in `joints`. */
export function worlds(joints: readonly RigPart[], moves: Moves): Record<string, Matrix> {
  const out: Record<string, Matrix> = {}
  for (const { id, parent, pivot } of joints) out[id] = mul((parent && out[parent]) || ID, local(pivot, moves[id]))
  return out
}

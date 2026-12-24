import type { Shot } from './shot'

/** Screen y of so many ml: the surface at `top`, the full scale at `bottom`. */
export function depthY(ml: number, { top, bottom, floorMl }: Pick<Shot, 'top' | 'bottom' | 'floorMl'>): number {
  const share = floorMl > 0 ? Math.min(1, Math.max(0, ml / floorMl)) : 0
  return top + (bottom - top) * share
}

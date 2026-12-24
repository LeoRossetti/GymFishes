/** Behind her, between her body and her face, or in front of her. */
export type Depth = 'behind' | 'mid' | 'front'

/** Is he off her outline? In her own box: over the back, under the belly, or past either end. */
export const clearOfHer = (x: number, y: number) => (y < 27 && x < 76) || y > 92 || x < -30 || (x < 14 && y > 66) || x > 176

/** He changes layer only when nobody can see him do it, or when he has waited too long. */
export const nextDepth = (now: Depth, wanted: Depth, { waited, clear, held }: { waited: number; clear: boolean; held: boolean }): Depth =>
  now !== wanted && (clear || waited > (held ? 0.7 : 2.5)) ? wanted : now

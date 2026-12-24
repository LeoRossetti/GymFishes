// The few curve helpers the lights and the snow are drawn with.

export type Pt = readonly [number, number]
/** A cubic segment: start, two controls, end. */
export type Seg = readonly [Pt, Pt, Pt, Pt]

export const r2 = (v: number) => Math.round(v * 100) / 100

/** `xs[i]` for an index the drawing knows is in range. */
export function nth<T>(xs: readonly T[], i: number): T {
  const x = xs[i]
  if (x === undefined) throw new Error(`no item at ${i}`)
  return x
}

/** `n` + 1 points along a segment. */
export function sampleSeg(s: Seg, n: number): Pt[] {
  const at = (t: number, i: 0 | 1) => {
    const u = 1 - t
    return u * u * u * s[0][i] + 3 * u * u * t * s[1][i] + 3 * u * t * t * s[2][i] + t * t * t * s[3][i]
  }
  return Array.from({ length: n + 1 }, (_, j) => [at(j / n, 0), at(j / n, 1)])
}

/** A path through every point, rounded with Catmull-Rom. It goes on from the first one. */
export function smooth(pts: readonly Pt[]): string {
  let d = ''
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = nth(pts, Math.max(0, i - 1)), p1 = nth(pts, i), p2 = nth(pts, i + 1), p3 = nth(pts, Math.min(pts.length - 1, i + 2))
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6] as const
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6] as const
    d += ` C${r2(c1[0])} ${r2(c1[1])} ${r2(c2[0])} ${r2(c2[1])} ${r2(p2[0])} ${r2(p2[1])}`
  }
  return d
}

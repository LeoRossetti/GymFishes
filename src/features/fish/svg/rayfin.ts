import { dots, part } from './helpers'
import type { Layer } from './types'

/** Shared by the two big catfish: fins drawn ray by ray, and barbels. */
export type Pt = readonly [number, number]
const n = (v: number) => Math.round(v * 100) / 100
export const at = (p: Pt) => `${n(p[0])} ${n(p[1])}`
export const mix = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]

/** One ray of a fin, bowed sideways. */
export type Ray = readonly [root: Pt, tip: Pt, bow: number]
export const bend = ([r, t, bow]: Ray): Pt => {
  const m = mix(r, t, 0.42)
  const len = Math.hypot(t[0] - r[0], t[1] - r[1]) || 1
  return [m[0] - ((t[1] - r[1]) / len) * bow, m[1] + ((t[0] - r[0]) / len) * bow]
}
export const along = (ray: Ray, t: number): Pt => mix(mix(ray[0], bend(ray), t), mix(bend(ray), ray[1], t), t)

/** A barbel: a slim feeler along a curve, from [root, control, control, tip], thinning to a soft tip. Its root has no outline, so it grows out of the lip. */
export function barbel([root, c1, c2, tip]: readonly [Pt, Pt, Pt, Pt], fill: string, line: string): Layer[] {
  const off = (p: Pt, a: Pt, b: Pt, w: number): Pt => {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
    return [p[0] - ((b[1] - a[1]) / len) * w, p[1] + ((b[0] - a[0]) / len) * w]
  }
  const taper = (r: Pt, a: Pt, b: Pt) => {
    const side = (s: number) => [off(r, r, a, s * 0.72), off(a, r, b, s * 0.64), off(b, a, tip, s * 0.38), off(tip, b, tip, s * 0.06)].map(at)
    const [u, v] = [side(1), side(-1)]
    return `M${u[0]} C${u[1]} ${u[2]} ${u[3]} L${v[3]} C${v[2]} ${v[1]} ${v[0]} Z`
  }
  // the outline is the same curve cut a little way down, so the pale root lies on the lip without one
  const cut = 0.04
  const [p, q, z] = [mix(root, c1, cut), mix(c1, c2, cut), mix(c2, tip, cut)]
  const [pq, qz] = [mix(p, q, cut), mix(q, z, cut)]
  return [part(taper(mix(pq, qz, cut), qz, z), line, line, 1.1), part(taper(root, c1, c2), fill, fill, 0.3), dots([[root[0], root[1], 0.86]], fill)]
}

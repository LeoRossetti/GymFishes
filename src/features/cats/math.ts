export type P = { x: number; y: number }
export type Pt = readonly [number, number]
/** As SVG's `matrix(a b c d e f)`. */
export type Matrix = readonly [number, number, number, number, number, number]
/** The part of the water she may use, px of the element she lives in. */
export type Water = { left: number; top: number; right: number; bottom: number }

export const TAU = Math.PI * 2
export const RAD = Math.PI / 180
export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v))
export const mix = (a: number, b: number, k: number) => a + (b - a) * k
export const smooth = (k: number) => clamp(k) ** 2 * (3 - 2 * clamp(k))
/** Closes the gap to `to` with time constant `tau`, the same at any frame rate. */
export const ease = (v: number, to: number, dt: number, tau: number) => to + (v - to) * Math.exp(-dt / tau)
export const toward = (v: number, to: number, step: number) => (Math.abs(to - v) <= step ? to : v + Math.sign(to - v) * step)

let seed = Math.floor(Math.random() * 2 ** 32)
/** For tests and films: the same swim again. */
export const reseed = (n: number) => { seed = n >>> 0 }
/** mulberry32 */
export const rnd = (a = 0, b = 1) => {
  seed = (seed + 0x6d2b79f5) >>> 0
  let t = seed
  t = Math.imul(t ^ (t >>> 15), t | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  return a + (b - a) * (((t ^ (t >>> 14)) >>> 0) / 4294967296)
}

export const ID: Matrix = [1, 0, 0, 1, 0, 0]
export const mul = (m: Matrix, n: Matrix): Matrix => [
  m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1],
  m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3],
  m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5],
]
export const apply = (m: Matrix, [x, y]: Pt): Pt => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]
/** Puts the drawing's point `from` at `to`, scaled and then turned `deg` clockwise. */
export const frame = (to: P, sx: number, sy: number, deg: number, [fx, fy]: Pt): Matrix => {
  const [c, s] = [Math.cos(deg * RAD), Math.sin(deg * RAD)]
  const [a, b, cc, d] = [c * sx, s * sx, -s * sy, c * sy]
  return [a, b, cc, d, to.x - a * fx - cc * fy, to.y - b * fx - d * fy]
}
/** Degrees a matrix turns by. */
export const angle = (m: Matrix) => Math.atan2(m[1], m[0]) / RAD
/** A direction on the stage, seen from inside a turned and mirrored part. */
export const unturn = (m: Matrix, dx: number, dy: number): Pt => {
  const det = m[0] * m[3] - m[1] * m[2] || 1e-6
  return [(m[3] * dx - m[2] * dy) / det, (m[0] * dy - m[1] * dx) / det]
}
const r3 = (v: number) => Math.round(v * 1000) / 1000
export const css = (m: Matrix) => `matrix(${r3(m[0])} ${r3(m[1])} ${r3(m[2])} ${r3(m[3])} ${r3(m[4])} ${r3(m[5])})`

/** A turn runs −1 (facing left) … 0 (facing us) … 1 (facing right). How far along the screen a length still reaches: */
export const swing = (u: number) => Math.sin((u * Math.PI) / 2)
/** the same for something with a thickness of its own, which never gets narrower than `min`. */
export const profile = (u: number, min: number) => (u < 0 ? -1 : 1) * mix(min, 1, Math.abs(swing(u)))

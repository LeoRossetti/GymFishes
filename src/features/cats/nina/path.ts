import { mix, type Pt } from '../math'

const r2 = (v: number) => Math.round(v * 100) / 100

/** A limb piece: two circles and their common tangents, so it can turn on either end without opening a gap. */
export function limb([ax, ay]: Pt, ra: number, [bx, by]: Pt, rb: number): string {
  const d = Math.hypot(bx - ax, by - ay)
  const dir = Math.atan2(by - ay, bx - ax)
  const off = Math.acos((ra - rb) / d)
  const at = (cx: number, cy: number, r: number, a: number) => `${r2(cx + r * Math.cos(a))} ${r2(cy + r * Math.sin(a))}`
  return (
    `M${at(ax, ay, ra, dir + off)} A${ra} ${ra} 0 ${off < Math.PI / 2 ? 1 : 0} 1 ${at(ax, ay, ra, dir - off)} ` +
    `L${at(bx, by, rb, dir - off)} A${rb} ${rb} 0 ${off > Math.PI / 2 ? 1 : 0} 1 ${at(bx, by, rb, dir + off)} Z`
  )
}

/** Moves a path (absolute M L C S Q Z only) drawn along +x from the origin to a joint, turned by `deg`. */
export function place(d: string, [ox, oy]: Pt, deg: number, k = 1): string {
  const c = Math.cos((deg * Math.PI) / 180) * k
  const s = Math.sin((deg * Math.PI) / 180) * k
  return d.replace(/(-?[\d.]+)[ ,]+(-?[\d.]+)/g, (_, x, y) => `${r2(ox + c * +x - s * +y)} ${r2(oy + s * +x + c * +y)}`)
}

/** A piece of a smooth tapering tube (the tail) along `knots` = [x, y, radius], from knot `i` to `i + 1`, round at both ends. */
export function tube(knots: readonly (readonly [number, number, number])[], i: number): string {
  const k = (n: number) => knots[Math.max(0, Math.min(knots.length - 1, n))]!
  const [p, a, b, q] = [k(i - 1), k(i), k(i + 1), k(i + 2)]
  const left: string[] = []
  const right: string[] = []
  const steps = 5
  for (let s = 0; s <= steps; s++) {
    const t = s / steps
    const at = (n: 0 | 1 | 2) => 0.5 * (2 * a[n] + (b[n] - p[n]) * t + (2 * p[n] - 5 * a[n] + 4 * b[n] - q[n]) * t * t + (3 * a[n] - p[n] - 3 * b[n] + q[n]) * t ** 3)
    const slope = (n: 0 | 1) => 0.5 * (b[n] - p[n] + 2 * (2 * p[n] - 5 * a[n] + 4 * b[n] - q[n]) * t + 3 * (3 * a[n] - p[n] - 3 * b[n] + q[n]) * t * t)
    const [dx, dy] = [slope(0), slope(1)]
    const len = Math.hypot(dx, dy)
    const [nx, ny, r] = [(-dy / len) * at(2), (dx / len) * at(2), at(2)]
    left.push(`${r2(at(0) + nx)} ${r2(at(1) + ny)}`)
    right.unshift(`${r2(at(0) - nx)} ${r2(at(1) - ny)}`)
    if (s === steps) left.push(`A${r2(r)} ${r2(r)} 0 0 0 ${right[0]!}`)
  }
  const arc = left.pop()!
  return `M${left.join(' L')} ${arc} L${right.slice(1).join(' L')} A${r2(a[2])} ${r2(a[2])} 0 0 0 ${left[0]!} Z`
}

/** A whisker: a hair that thins to nothing. Points: root, two controls, tip. */
export function hair(a: Pt, b: Pt, c: Pt, d: Pt, w: number): string {
  const p = ([x, y]: Pt, o = 0) => `${r2(x)} ${r2(y + o)}`
  return `M${p(a, -w / 2)} C${p(b, -w / 2)} ${p(c, -w / 3)} ${p(d)} C${p(c, w / 3)} ${p(b, w / 2)} ${p(a, w / 2)} Z`
}

const hash = (k: number) => Math.abs((Math.sin(k * 12.9) * 43758.5) % 1)

/**
 * An edge of fur, as on Fred: `n` curved locks of hair along `guide`, leaning toward `dir`, `len` long. Continues a path
 * from the guide's first point to its last.
 */
export function fur(guide: readonly Pt[], n: number, [ux, uy]: Pt, len: number, seed = 1): string {
  const at = (t: number): Pt => {
    const k = Math.min(guide.length - 2, Math.floor(t))
    const [a, b] = [guide[k]!, guide[k + 1]!]
    return [mix(a[0], b[0], t - k), mix(a[1], b[1], t - k)]
  }
  let v = at(0)
  let d = ''
  for (let i = 1; i <= n; i++) {
    const w = at((i / n) * (guide.length - 1))
    const l = len * (0.7 + 0.6 * hash(i * 3.7 + seed))
    const tip: Pt = [(v[0] + w[0]) / 2 + ux * l, (v[1] + w[1]) / 2 + uy * l]
    const bow = (p: Pt, q: Pt, k: number) => `${r2(mix(p[0], q[0], k) - uy * l * 0.16)} ${r2(mix(p[1], q[1], k) + ux * l * 0.16)}`
    d += `C${bow(v, tip, 0.4)} ${bow(v, tip, 0.8)} ${r2(tip[0])} ${r2(tip[1])} C${bow(tip, w, 0.3)} ${bow(tip, w, 0.7)} ${r2(w[0])} ${r2(w[1])} `
    v = w
  }
  return d.trim()
}

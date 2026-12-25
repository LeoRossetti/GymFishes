// A drawn path as points, by arithmetic alone. The browser could say the same, but only by painting it and reading the
// pixels back, and that waits for everything the water has asked of the graphics chip.
/** x, y, x, y… of one piece: a drawing has thousands of points, too many for an array each. */
export type Line = readonly number[]

/** Numbers each command takes at a time. */
const TAKES: Record<string, number> = { M: 2, L: 2, T: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, A: 7 }

/** Every piece of it; a closed one ends where it began. */
export function linesOf(d: string): Line[] {
  const lines: number[][] = []
  let line: number[] | null = null
  let [x, y, x0, y0] = [0, 0, 0, 0]
  /** What pulled the end of the last curve, for one that goes on smoothly. */
  let [px, py, smooth] = [0, 0, '']
  const to = (ax: number, ay: number) => {
    if (!line) lines.push((line = [x, y]))
    line.push(ax, ay)
    x = ax
    y = ay
  }
  const curve = (ax: number, ay: number, bx: number, by: number, ex: number, ey: number) => {
    const [sx, sy] = [x, y]
    const long = Math.hypot(ax - sx, ay - sy) + Math.hypot(bx - ax, by - ay) + Math.hypot(ex - bx, ey - by)
    // an even number, so that the middle of it is among them
    const n = 2 * Math.min(12, Math.ceil(Math.sqrt(long)))
    for (let i = 1; i < n; i++) {
      const t = i / n
      const u = 1 - t
      const a = u * u * u
      const b = 3 * u * u * t
      const c = 3 * u * t * t
      const e = t * t * t
      to(a * sx + b * ax + c * bx + e * ex, a * sy + b * ay + c * by + e * ey)
    }
    to(ex, ey)
  }
  for (const [, cmd = '', rest = ''] of d.matchAll(/([A-Za-z])([^A-Za-z]*)/g)) {
    let up = cmd.toUpperCase()
    const here = cmd !== up
    if (up === 'Z') {
      if (line) to(x0, y0)
      line = null
      smooth = ''
      continue
    }
    const n = rest.match(/-?(?:\d+\.?\d*|\.\d+)/g)?.map(Number) ?? []
    const size = TAKES[up] ?? n.length + 1
    for (let i = 0; i + size <= n.length; i += size) {
      const [fx, fy] = here ? [x, y] : [0, 0]
      const at = (k: number) => n[i + k]! + (k % 2 ? fy : fx)
      if (up === 'M') {
        ;[x, y] = [at(0), at(1)]
        ;[x0, y0] = [x, y]
        lines.push((line = [x, y]))
        up = 'L'
      } else if (up === 'L') to(at(0), at(1))
      else if (up === 'H') to(at(0), y)
      else if (up === 'V') to(x, n[i]! + fy)
      else if (up === 'A') arc(n.slice(i, i + 5), x, y, n[i + 5]! + fx, n[i + 6]! + fy, to)
      else if (up === 'C' || up === 'S') {
        const own = up === 'C' ? 2 : 0
        const [ax, ay] = own ? [at(0), at(1)] : smooth === 'C' ? [2 * x - px, 2 * y - py] : [x, y]
        ;[px, py] = [at(own), at(own + 1)]
        curve(ax, ay, px, py, at(own + 2), at(own + 3))
      } else {
        const [qx, qy] = up === 'Q' ? [at(0), at(1)] : smooth === 'Q' ? [2 * x - px, 2 * y - py] : [x, y]
        const [ex, ey] = up === 'Q' ? [at(2), at(3)] : [at(0), at(1)]
        ;[px, py] = [qx, qy]
        curve(x + (2 * (qx - x)) / 3, y + (2 * (qy - y)) / 3, ex + (2 * (qx - ex)) / 3, ey + (2 * (qy - ey)) / 3, ex, ey)
      }
      smooth = up === 'S' ? 'C' : up === 'T' ? 'Q' : up
    }
  }
  return lines
}

/** From (x, y) to (ex, ey) along an ellipse, as SVG has it: by its middle, and the angles it goes through. */
function arc([rx = 0, ry = 0, tilt = 0, large = 0, sweep = 0]: readonly number[], x: number, y: number, ex: number, ey: number, to: (x: number, y: number) => void): void {
  const [cos, sin] = [Math.cos((tilt * Math.PI) / 180), Math.sin((tilt * Math.PI) / 180)]
  const [hx, hy] = [(cos * (x - ex) + sin * (y - ey)) / 2, (cos * (y - ey) - sin * (x - ex)) / 2]
  // one too small for its way grows until it reaches
  const reach = Math.hypot(hx / rx, hy / ry)
  if (!(reach > 0) || !Number.isFinite(reach)) return to(ex, ey)
  const grow = Math.max(1, reach)
  const [a, b] = [rx * grow, ry * grow]
  const k = Math.sqrt(Math.max(0, 1 / (reach / grow) ** 2 - 1)) * (large === sweep ? -1 : 1)
  const [mx, my] = [(k * a * hy) / b, (-k * b * hx) / a]
  const [cx, cy] = [cos * mx - sin * my + (x + ex) / 2, sin * mx + cos * my + (y + ey) / 2]
  const from = Math.atan2((hy - my) / b, (hx - mx) / a)
  let turn = Math.atan2((-hy - my) / b, (-hx - mx) / a) - from
  if (sweep && turn < 0) turn += 2 * Math.PI
  if (!sweep && turn > 0) turn -= 2 * Math.PI
  const n = 2 * Math.ceil(Math.abs(turn) * Math.sqrt(Math.max(a, b)) * 0.8)
  for (let i = 1; i < n; i++) {
    const t = from + (turn * i) / n
    const u = a * Math.cos(t)
    const v = b * Math.sin(t)
    to(cx + cos * u - sin * v, cy + sin * u + cos * v)
  }
  to(ex, ey)
}

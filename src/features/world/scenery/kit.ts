// The scenery's pencil: hand-placed points in, closed shapes out. Same language as the fish (a silhouette, flat tones
// clipped to it, an outline in its darkest tone), quieter.

/** A point; a third value of 1 makes it a sharp corner. */
export type P = readonly [x: number, y: number, corner?: number]
/** A point of a band, with the band's width there. */
export type W = readonly [x: number, y: number, w: number]
export type Tone = { base: string; shade: string; light: string; line: string }

export const n1 = (v: number) => String(Math.round(v * 10) / 10)
const xy = (x: number, y: number) => `${n1(x)} ${n1(y)}`

/** `xs[i]` for an index the drawing knows is in range. */
function nth<T>(xs: readonly T[], i: number): T {
  const x = xs[i]
  if (x === undefined) throw new Error(`no point ${i}`)
  return x
}

function segs(ps: readonly P[], closed: boolean): string {
  const n = ps.length
  const at = (i: number) => nth(ps, closed ? (i + n) % n : Math.min(n - 1, Math.max(0, i)))
  let d = ''
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = at(i - 1), b = at(i), c = at(i + 1), e = at(i + 2)
    const [ux, uy] = b[2] ? [(c[0] - b[0]) / 3, (c[1] - b[1]) / 3] : [(c[0] - a[0]) / 6, (c[1] - a[1]) / 6]
    const [vx, vy] = c[2] ? [(c[0] - b[0]) / 3, (c[1] - b[1]) / 3] : [(e[0] - b[0]) / 6, (e[1] - b[1]) / 6]
    d += `C${xy(b[0] + ux, b[1] + uy)} ${xy(c[0] - vx, c[1] - vy)} ${xy(c[0], c[1])}`
  }
  return d
}
/** A smooth closed shape through the points. */
export const shape = (ps: readonly P[]) => `M${xy(nth(ps, 0)[0], nth(ps, 0)[1])}${segs(ps, true)}Z`
/** A smooth open line through the points. */
export const curve = (ps: readonly P[]) => `M${xy(nth(ps, 0)[0], nth(ps, 0)[1])}${segs(ps, false)}`

/** The points of `ps` resampled along a smooth curve, `per` to a span. */
export function along(ps: readonly W[], per = 3): W[] {
  const out: W[] = []
  for (let i = 0; i < ps.length - 1; i++) {
    const a = nth(ps, Math.max(0, i - 1)), b = nth(ps, i), c = nth(ps, i + 1), e = nth(ps, Math.min(ps.length - 1, i + 2))
    for (let j = i ? 1 : 0; j <= per; j++) {
      const t = j / per
      const f = (k: 0 | 1 | 2) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - e[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + e[k]) * t * t * t)
      out.push([f(0), f(1), Math.max(0.2, f(2))])
    }
  }
  return out
}
/** Two points `from` and `to` of the half width across a band: −1 its left edge going forward, 1 its right. */
function edges(ps: readonly W[], from: number, to: number): [P[], P[]] {
  const L: P[] = [], R: P[] = []
  ps.forEach((p, i) => {
    const a = nth(ps, Math.max(0, i - 1)), b = nth(ps, Math.min(ps.length - 1, i + 1))
    const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1, h = p[2] / 2
    const on = (k: number): P => [p[0] + (dy / len) * -k * h, p[1] + (dx / len) * k * h]
    L.push(on(from)); R.push(on(to))
  })
  return [L, R]
}
/** A band of changing width along a curve: trunks, roots, blades, tentacles. `from`…`to` keeps a strip of it. */
export function band(ps: readonly W[], from = -1, to = 1, per = 3): string {
  const [L, R] = edges(along(ps, per), from, to)
  const first = nth(L, 0), end = nth(R, R.length - 1), last = nth(L, L.length - 1)
  const wide = Math.hypot(end[0] - last[0], end[1] - last[1])
  const cap = wide < 3 ? '' : `L${xy(end[0], end[1])}`
  return `M${xy(first[0], first[1])}${segs(L, false)}${cap}${segs(R.reverse(), false)}Z`
}

/**
 * A lumpy outline through the points: coral rock, the scalloped edge of a gorgonian. Each lump is `from` to `to` px long
 * and swells by `swell` of its length to the left of the way (outward, going clockwise on the screen).
 */
export function lumps(ps: readonly P[], seed: number, from: number, to: number, swell = 0.3): string {
  const r = dice(seed), pts = along(ps.map(([x, y]) => [x, y, 1] as const), 8)
  let [px, py] = nth(pts, 0), want = from + r() * (to - from), d = ''
  pts.forEach(([x, y], i) => {
    const dx = x - px, dy = y - py, len = Math.hypot(dx, dy)
    if (len < want && i < pts.length - 1) return
    const k = swell * (0.7 + r() * 0.6), lead = 0.1 + r() * 0.3
    d += `C${xy(px + dx * lead + dy * k * 1.2, py + dy * lead - dx * k * 1.2)} ${xy(x - dx * 0.14 + dy * k, y - dy * 0.14 - dx * k)} ${xy(x, y)}`
    ;[px, py] = [x, y]
    want = from + r() * (to - from)
  })
  return `M${xy(nth(ps, 0)[0], nth(ps, 0)[1])}${d}`
}

export const fill = (d: string, f: string, extra = '') => `<path d="${d}" fill="${f}"${extra}/>`
export const stroke = (d: string, c: string, w = 1, extra = '') =>
  `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${extra}/>`
export const put = (s: string, x: number, y: number, k = 1, deg = 0, flip = false) =>
  `<g transform="translate(${n1(x)} ${n1(y)})${deg ? ` rotate(${n1(deg)})` : ''}${k !== 1 || flip ? ` scale(${flip ? -k : k} ${k})` : ''}">${s}</g>`

/** A sheet of paper: its own clip ids, its own size. */
export class Sheet {
  readonly width: number
  readonly height: number
  private readonly left: number
  private readonly top: number
  private n = 0
  private defs = ''
  /** `left`, `top`: the corner of the sheet in the drawing's own coordinates. */
  constructor({ width, height }: { width: number; height: number }, left = 0, top = 0) {
    this.width = width
    this.height = height
    this.left = left
    this.top = top
  }
  /** Something for `<defs>`; its id comes back. */
  def(make: (id: string) => string): string {
    const id = `d${++this.n}`
    this.defs += make(id)
    return id
  }
  clip(body: string, inside: string): string {
    return `<g clip-path="url(#${this.def((id) => `<clipPath id="${id}"><path d="${body}"/></clipPath>`)})">${inside}</g>`
  }
  /** A colour from top to bottom of the sheet: `[y, colour, opacity]`. */
  fade(...stops: readonly (readonly [y: number, colour: string, opacity: number])[]): string {
    const { height, top } = this
    return `url(#${this.def((id) => `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" y1="${top}" x2="0" y2="${top + height}">${stops
      .map(([y, c, o]) => `<stop offset="${n1(((y - top) / height) * 1000)}e-3" stop-color="${c}" stop-opacity="${o}"/>`).join('')}</linearGradient>`)})`
  }
  /** Fades a whole drawing: `[y, opacity]`. */
  veil(inside: string, ...stops: readonly (readonly [y: number, opacity: number])[]): string {
    const g = this.fade(...stops.map(([y, o]) => [y, '#fff', o] as const))
    return `<g mask="url(#${this.def((id) => `<mask id="${id}" maskUnits="userSpaceOnUse" x="${this.left}" y="${this.top}" width="${this.width}" height="${this.height}"><rect x="${this.left}" y="${this.top}" width="${this.width}" height="${this.height}" fill="${g}"/></mask>`)})">${inside}</g>`
  }
  /** Lets a drawing run out toward the right edge of the sheet, from `x` on. */
  runOut(x: number, inside: string): string {
    const { left, top, width, height } = this
    const g = this.def((id) => `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${x}" y1="0" x2="${left + width}" y2="0"><stop stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>`)
    return `<g mask="url(#${this.def((id) => `<mask id="${id}" maskUnits="userSpaceOnUse" x="${left}" y="${top}" width="${width}" height="${height}"><rect x="${left}" y="${top}" width="${width}" height="${height}" fill="url(#${g})"/></mask>`)})">${inside}</g>`
  }
  /** A silhouette in its base tone, `inside` clipped to it, and its outline over everything. */
  piece(body: string, c: { base: string; line: string }, inside = '', w = 1.2): string {
    return fill(body, c.base) + (inside ? this.clip(body, inside) : '') + (w ? stroke(body, c.line, w) : '')
  }
  svg(body: string): string {
    const { width: w, height: h } = this
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${this.left} ${this.top} ${w} ${h}"><defs>${this.defs}</defs>${body}</svg>`
  }
}

/** The same dice every time. */
export function dice(seed: number): () => number {
  let r = seed
  return () => (r = (r * 9301 + 49297) % 233280) / 233280
}

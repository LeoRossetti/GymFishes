import { stroke } from '@/features/fish/svg/helpers'
import type { Layer } from '@/features/fish/svg/types'
import type { Pt } from '../math'
import type { RigPart } from './rig'

/** Nina's coat is one colour, a dark blue-grey: a step darker where the light does not reach, a step lighter where it slides over her. */
export const N = {
  coat: '#657082',
  shade: '#505A6C',
  deep: '#3E4555',
  soft: '#6D788A',
  sheen: '#768295',
  light: '#8A95A7',
  toe: '#929DAF',
  rim: '#9AA6B9',
  line: '#181A25',
  ear: '#897F92',
  earDeep: '#5B5665',
  nose: '#2A2C3A',
  noseShine: '#5C6176',
  pad: '#33364A',
  iris: '#D5C54E',
  irisTop: '#A09036',
  irisLow: '#EEE59C',
  pupil: '#0B0D15',
  glint: '#FFFDF8',
  whisker: '#F6F7FB',
}

/** Painted under the fills, so half of it shows. */
export const LINE = 2.5

export const clip = (d: string, fill: string): Layer => ({ d, fill, clip: true })
export const clipLine = (d: string, color: string, width: number): Layer => ({ ...stroke(d, color, width), clip: true })
export const outline = (d: string, width = LINE): Layer => ({ d, fill: N.line, stroke: N.line, strokeWidth: width })

/**
 * A piece of a leg: round at both joints, so it turns on either without opening a gap, and full of muscle between them.
 * `up` and `down` are how far the flesh swells on each side, seen from the first joint to the second lying to the right.
 */
export function bone(a: Pt, ra: number, b: Pt, rb: number, up: number, down: number): string {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1])
  const [ux, uy] = [(b[0] - a[0]) / d, (b[1] - a[1]) / d]
  const p = (along: number, off: number) => `${(a[0] + ux * along - uy * off).toFixed(2)} ${(a[1] + uy * along + ux * off).toFixed(2)}`
  return (
    `M${p(0, -ra)} C${p(d * 0.32, -ra - up)} ${p(d * 0.62, -rb - up * 0.4)} ${p(d, -rb)} A${rb} ${rb} 0 0 1 ${p(d, rb)} ` +
    `C${p(d * 0.62, rb + down * 0.4)} ${p(d * 0.32, ra + down)} ${p(0, ra)} A${ra} ${ra} 0 0 1 ${p(0, -ra)} Z`
  )
}

/** The shade in a fold: a crescent from `a` to `b`, nothing at both ends, `w` thick in the middle. */
export function fold(a: Pt, c1: Pt, c2: Pt, b: Pt, w: number): string {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1])
  const [nx, ny] = [(-(b[1] - a[1]) / d) * w * 1.33, ((b[0] - a[0]) / d) * w * 1.33]
  const p = ([x, y]: Pt, k = 0) => `${(x + nx * k).toFixed(2)} ${(y + ny * k).toFixed(2)}`
  return `M${p(a)} C${p(c1)} ${p(c2)} ${p(b)} C${p(c2, 1)} ${p(c1, 1)} ${p(a)} Z`
}

/**
 * Loose fur that breaks the outline: `n` locks along `guide` (in the direction the hair lies), each swelling off the body
 * and ending in a point `out` units clear of it. The dark contour is a larger copy, not a stroke, so the tips stay sharp.
 * `lift` raises it over an outline that would show through. Returns [contour, fill]; `root` closes the shape inside the body.
 */
export function tuft(id: string, parent: string, pivot: Pt, fill: string, o: { guide: readonly Pt[]; root: readonly Pt[]; n: number; out: number; side?: 1 | -1; lift?: number }): [RigPart, RigPart] {
  const { side = 1, lift = 0 } = o
  const at = (t: number): Pt => {
    const k = Math.min(o.guide.length - 2, Math.floor(t))
    const [a, b] = [o.guide[k]!, o.guide[k + 1]!]
    return [a[0] + (b[0] - a[0]) * (t - k), a[1] + (b[1] - a[1]) * (t - k)]
  }
  const path = (grow: number, extra: number) => {
    const span = o.guide.length - 1
    const to = (p: Pt, along: number, off: number, [ux, uy]: Pt) => `${(p[0] + ux * along - uy * off * side).toFixed(2)} ${(p[1] + uy * along + ux * off * side).toFixed(2)}`
    let d = ''
    for (let i = 0; i < o.n; i++) {
      const [v, w] = [at((i / o.n) * span), at(((i + 1) / o.n) * span)]
      const s = Math.hypot(w[0] - v[0], w[1] - v[1])
      const u: Pt = [(w[0] - v[0]) / s, (w[1] - v[1]) / s]
      const [from, till] = [i ? lift : 0, i === o.n - 1 ? 0 : lift] // the first lock leaves the outline, the last returns to it
      const h = o.out * (i % 2 ? 0.75 : 1) + grow
      d += `${i ? 'L' : `M${o.root[0]!.join(' ')} L`}${to(v, 0, from + grow * 0.7, u)} C${to(v, s * 0.3, lift + grow + h * 0.35, u)} ${to(v, s * 0.7, lift + grow + h * 0.5, u)} ${to(w, s * 0.16 + extra, lift + h, u)} C${to(w, extra, lift + h * 0.62, u)} ${to(w, extra - s * 0.06, till + grow * 0.6 + h * 0.2, u)} ${to(w, extra - s * 0.04, till + grow * 0.7, u)} `
    }
    return `${d}${o.root.slice(1).map((q) => `L${q.join(' ')}`).join(' ')} Z`
  }
  return [
    { id, parent, pivot, layers: [{ d: path(LINE / 2, 0.9), fill: N.line }] },
    { id: `${id}.fill`, parent: id, pivot, layers: [{ d: path(0, 0), fill }] },
  ]
}

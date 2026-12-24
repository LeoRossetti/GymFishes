import { stroke } from '@/features/fish/svg/helpers'
import type { Layer } from '@/features/fish/svg/types'
import type { Pt } from '../math'
import type { RigPart } from './rig'

/** Nina's coat: slate, a warm grey in the middle, darker on crown, back and tail, silver on muzzle, chest and toes. */
export const N = {
  coat: '#707482',
  ghost: '#5B5E6C',
  dark: '#4B4E5C',
  deep: '#3D404C',
  sheen: '#828797',
  soft: '#787C8B',
  light: '#9BA1B0',
  muzzle: '#ABB1C0',
  silver: '#CFD7E3',
  rim: '#8C93A6',
  line: '#1D1E27',
  ear: '#A9A4B6',
  earMid: '#7F798B',
  earDeep: '#494552',
  nose: '#4A4A56',
  pad: '#3A3B46',
  iris: '#DFD24C',
  irisRim: '#A0952F',
  pupil: '#0C0F16',
  glint: '#F2F7FB',
  whisker: '#F4F6FA',
}

/** Painted under the fills, so half of it shows. */
export const LINE = 2.5

export const clip = (d: string, fill: string): Layer => ({ d, fill, clip: true })
export const clipLine = (d: string, color: string, width: number): Layer => ({ ...stroke(d, color, width), clip: true })
export const outline = (d: string, width = LINE): Layer => ({ d, fill: N.line, stroke: N.line, strokeWidth: width })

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

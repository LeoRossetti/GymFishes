import type { Layer } from '@/features/fish/svg/types'
import { mul, RAD, type Matrix, type Pt } from '../math'
import type { Sheet } from '../sheet'
import { cut, JOINTS } from './bend'
import type { Fin } from './art'
import { fred } from './index'

/** Which strip of his spine a sheet rides on, and the fin that turns on it. */
export type FredSheet = Sheet & { strip: number; fin?: Fin }

const line = (l: Layer) => !l.clip && !!l.stroke && (l.strokeWidth ?? 1) >= 1.6
/** Beside Nina's heavier line he needs a thicker outline: his own again, wider, behind all of him. */
const thick = (layers: readonly Layer[]): Layer[] => layers.filter(line).map((l) => ({ d: l.d, fill: 'none', stroke: l.stroke, strokeWidth: (l.strokeWidth ?? 1) + 2.2 }))

/** The strips lap by a hair, so no seam shows between them. */
const LAP = 0.7
const strips = (layers: readonly Layer[], first: number, last: number, x1: number, x0: number, clip?: string): FredSheet[] =>
  Array.from({ length: last - first + 1 }, (_, i) => {
    const strip = first + i
    const from = strip === first ? x1 : JOINTS[strip - 1]! + LAP
    const to = strip === last ? x0 : JOINTS[strip]! - LAP
    return {
      strip, clip,
      within: `M${to} -30 L${from} -30 L${from} 130 L${to} 130 Z`,
      layers: layers.flatMap((l) => { const d = cut(l.d, to, from); return d ? [{ ...l, d }] : [] }),
    }
  })
const tail = (layers: readonly Layer[]) => strips(layers, 4, 6, 60, -10)
const body = (layers: readonly Layer[]) => strips(layers, 1, 4, 140, 20, fred.body)
/** The strip each fin is rooted on. */
const ROOT: Record<Fin['name'], number> = { dorsal: 2, ventral: 1, pectoral: 1, anal: 3 }
const on = (fin: Fin, layers = fin.layers) => ({ strip: ROOT[fin.name], fin, layers })

export const FRED: readonly FredSheet[] = [
  ...tail(thick(fred.tail)), ...fred.fins.map((f) => on(f, thick(f.layers))), ...body(thick(fred.flank)), { strip: 0, layers: thick(fred.head) },
  on(fred.pectoral, thick(fred.pectoral.layers)),
  ...tail(fred.tail), ...fred.fins.map((f) => on(f)), ...body(fred.flank),
]
const withoutHairlines = (sheet: FredSheet): FredSheet => ({
  ...sheet, layers: sheet.layers.map((l) => (l.fill !== 'none' && (l.strokeWidth ?? 1) < 1 ? { ...l, stroke: undefined } : l)),
})
const SMALL_FRED = FRED.map(withoutHairlines)
/** Px from her nose to her tail under which the outline of each of his scales is thinner than the screen can show. */
const FINE = 90
export const fredFor = (size: number) => (size < FINE ? SMALL_FRED : FRED)

/** The first strip, and all that rides on it. */
export const HEAD: Sheet = { layers: fred.head, clip: fred.body }
/** Over his cheek; it folds away while he faces us. */
export const PECTORAL = on(fred.pectoral)
export const PUPILS: Sheet = { layers: fred.pupils, window: fred.eyes }
export const HALF: Sheet = { layers: fred.half }
export const SHUT: Sheet = { layers: fred.shut }

export type FinAngles = Record<'pectoral' | 'dorsal' | 'under', number>
export function finFrame(strip: Matrix, { name, pivot: [x, y] }: { name: Fin['name']; pivot: Pt }, angles: FinAngles): Matrix {
  const deg = angles[name === 'pectoral' || name === 'dorsal' ? name : 'under']
  const [c, s] = [Math.cos(deg * RAD), Math.sin(deg * RAD)]
  return mul(strip, [c, s, -s, c, x - c * x + s * y, y - s * x - c * y])
}

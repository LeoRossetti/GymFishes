// Stones with a flat, dark face turned to us, where the app writes a white "?".
import { fill, lumps, shape, Sheet, stroke, type P } from './kit'
import { moss } from './rio-madeira'
import { CRUST, REEF } from './palette'
import type { Biome } from './types'

export type Stone = { id: string; biome: Biome; width: number; height: number; svg: string; /** Middle of the face. */ face: readonly [number, number] }

const RIVER = { base: '#566E70', shade: '#33474C', face: '#3E5558', light: '#83A09B', line: '#14262A' }
const CORAL = { ...REEF, face: '#47525D' }
const shadow = (w: number, h: number) => fill(`M2 ${h - 5}C${w * 0.25} ${h - 12} ${w * 0.75} ${h - 12} ${w - 2} ${h - 5}C${w * 0.8} ${h + 1} ${w * 0.2} ${h + 1} 2 ${h - 5}Z`, '#0B1A20', ' opacity=".5"')

function round(id: string, w: number, h: number, body: P[], face: P[], extra = ''): Stone {
  const s = new Sheet({ width: w, height: h }), d = shape(body), f = shape(face)
  const top = fill(shape([[-4, h * 0.42], [w * 0.2, h * 0.17], [w * 0.5, h * 0.09], [w * 0.8, h * 0.18], [w + 4, h * 0.4], [w, -9], [0, -9]]), RIVER.light, ' opacity=".9"')
  return { id, biome: 'rio', width: w, height: h, face: [w * 0.5, h * 0.52], svg: s.svg(shadow(w, h) + s.piece(d, RIVER, top + fill(shape([[-4, h * 0.66], [w * 0.3, h * 0.8], [w * 0.7, h * 0.78], [w + 4, h * 0.6], [w, h + 4], [0, h + 4]]), RIVER.shade) + fill(f, RIVER.face), 1.6) + extra) }
}
function reef(): Stone {
  const w = 82, h = 64, s = new Sheet({ width: w, height: h })
  const d = `${lumps([[5, 58], [4, 40], [10, 22], [24, 9], [42, 5], [60, 9], [73, 22], [78, 40], [77, 58]], 4, 9, 24, 0.17)}C60 63 20 63 5 58Z`
  const face = shape([[16, 40], [20, 24], [34, 16], [52, 17], [65, 27], [67, 42], [58, 53], [40, 56], [23, 52]])
  return { id: 'recife', biome: 'mar', width: w, height: h, face: [41, 36], svg: s.svg(shadow(w, h) + s.piece(d, CORAL, fill('M0 0H82V26C60 6 24 6 0 28Z', CORAL.light) + fill(`${lumps([[2, 34], [12, 28], [18, 40], [14, 54], [2, 56], [2, 34]], 3, 5, 11, 0.3)}Z`, CRUST, ' opacity=".7"') + fill('M0 54C30 60 60 60 82 52V66H0Z', CORAL.shade) + fill(face, CORAL.face), 1.6) + stroke('M69 34a2 1.3 0 1 0 4 0a2 1.3 0 1 0 -4 0M66 47a1.6 1 0 1 0 3.2 0a1.6 1 0 1 0 -3.2 0', CORAL.line, 1, ' opacity=".5"')) }
}
export const STONES: readonly Stone[] = [
  round('seixo', 80, 58, [[4, 46], [6, 28], [20, 11], [42, 5], [62, 10], [75, 26], [77, 44], [66, 54], [40, 56], [14, 54]], [[13, 38], [18, 22], [34, 14], [52, 15], [66, 26], [68, 40], [56, 49], [34, 50], [19, 47]]),
  round('musgo', 74, 62, [[4, 52], [4, 32], [14, 13], [34, 5], [54, 8], [68, 24], [71, 46], [62, 58], [36, 60], [12, 58]], [[12, 42], [15, 26], [28, 16], [46, 16], [59, 27], [62, 42], [52, 53], [32, 54], [17, 51]], moss([[4, 34, 2], [8, 22, 4], [18, 11, 5], [32, 6, 4], [44, 6, 2]], 3)),
  reef(),
]

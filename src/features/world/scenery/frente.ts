// The nearest things, low in the corners: no light on them, no detail. They grow out of the page's own dark ground.
import { band, fill, lumps, Sheet, type W } from './kit'
import { NEAR } from './palette'

export const FOLHAGEM = { width: 210, height: 120 }
/** Broad leaves close to the eye, arching out of one root. */
export function folhagem(): string {
  const s = new Sheet(FOLHAGEM)
  const leaf = (x: number, dx: number, h: number, w: number): W[] => [[x, 126, 8], [x + dx * 0.12, 126 - h * 0.5, w * 0.6], [x + dx * 0.36, 126 - h * 0.86, w], [x + dx * 0.68, 126 - h, w * 0.86], [x + dx, 126 - h * 0.8, 1]]
  const leaves = [leaf(98, -92, 62, 26), leaf(108, 96, 74, 28), leaf(104, 40, 112, 26), leaf(98, -46, 98, 24)]
  return s.svg(s.veil(fill(leaves.map((l) => band(l, -1, 1, 5)).join(''), NEAR), [0, 0.7], [120, 0.96]))
}

export const PEDRA_NEGRA = { width: 240, height: 90 }
/** A dark head of reef with two sea whips, for the sea. */
export function pedraNegra(): string {
  const s = new Sheet(PEDRA_NEGRA)
  const rock = `${lumps([[0, 96], [20, 72], [58, 54], [104, 46], [150, 52], [196, 70], [240, 96]], 7, 14, 50, 0.16)}Z`
  const whips = band([[146, 60, 6], [156, 36, 5.4], [176, 18, 4.6], [182, 4, 2]]) + band([[158, 62, 6], [176, 46, 5], [200, 36, 4.4], [214, 22, 2]])
  return s.svg(s.veil(fill(rock + whips, NEAR), [0, 0.7], [90, 0.96]))
}

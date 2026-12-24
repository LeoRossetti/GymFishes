// The reef behind: chapeirões, the mushroom-shaped pillars that only Abrolhos has, sinking into the open blue.
import { OVER } from './ground'
import { curve, fill, lumps, Sheet, type P } from './kit'

const DEEP = '#020E22'

type Pillar = readonly [x: number, top: number, w: number, stalk: number, foot: number, tilt?: number]
/** The left side, over the hat and down the right side, clockwise. */
const side = ([x, top, w, stalk, foot, tilt = 0]: Pillar): P[] => {
  const h = foot - top, thick = Math.min(h * 0.4, w * 0.34)
  return [
    [x - stalk * 0.8, foot + 8], [x - stalk * 0.5, foot - h * 0.2], [x - stalk * 0.56, top + thick * 1.5], [x - w * 0.36, top + thick * 1.05 + tilt],
    [x - w * 0.5, top + thick * 0.66 + tilt], [x - w * 0.42, top + thick * 0.2 + tilt], [x - w * 0.14, top], [x + w * 0.2, top + thick * 0.02 - tilt * 0.4], [x + w * 0.45, top + thick * 0.24 - tilt],
    [x + w * 0.5, top + thick * 0.64 - tilt], [x + w * 0.32, top + thick * 1.02], [x + stalk * 0.52, top + thick * 1.4], [x + stalk * 0.42, foot - h * 0.24], [x + stalk * 0.8, foot + 8],
  ]
}
const pillars = (list: readonly Pillar[], from: number, to: number) => list.map((p, i) => `${lumps(side(p), 5 + i * 7, from, to, 0.13)}Z`).join('')

export const RECIFE_LONGE = { width: 780 + OVER, height: 440 }
export function recifeLonge(): string {
  const s = new Sheet(RECIFE_LONGE, -OVER)
  const ground: P[] = [[-250, 362], [-120, 352], [-10, 356], [70, 350], [180, 360], [290, 356], [370, 372], [440, 404], [490, 450]]
  const body = pillars([[-150, 250, 96, 40, 360, 3], [40, 136, 176, 74, 360, 6], [180, 222, 100, 42, 364], [282, 172, 128, 50, 364, -5], [378, 276, 76, 34, 380, 4]], 20, 46) + `${curve(ground)}L-250 450Z`
  const last = `${curve([[470, 450], [530, 420], [576, 404], [610, 408], [680, 394], [740, 404], [790, 418]])}L790 450Z`
  return s.svg(fill(last, DEEP, ' opacity=".16"') + fill(body, s.fade([90, DEEP, 0.12], [260, DEEP, 0.2], [440, DEEP, 0.3])))
}

export const RECIFE_MEIO = { width: 700 + OVER, height: 560 }
/** Nearer pillars, with the light only on their hats. */
export function recifeMeio(): string {
  const s = new Sheet(RECIFE_MEIO, -OVER)
  const ground: P[] = [[-250, 470], [-120, 458], [-10, 462], [90, 456], [200, 466], [330, 458], [420, 474], [490, 500], [540, 536], [570, 580]]
  const list: Pillar[] = [[258, 196, 224, 92, 466, 10], [70, 330, 128, 52, 462, -4], [-150, 380, 110, 46, 466, 4], [432, 372, 96, 44, 490, 5]]
  const body = pillars(list, 22, 58) + `${curve(ground)}L-250 580Z`
  const under = list.map(([x, top, w, stalk, foot, tilt = 0]) => {
    const thick = Math.min((foot - top) * 0.4, w * 0.34)
    return `${lumps([[x - w * 0.4, top + thick * 0.94 + tilt], [x - w * 0.1, top + thick * 0.78], [x + w * 0.2, top + thick * 0.72], [x + w * 0.44, top + thick * 0.7 - tilt]], 3, 40, 80, 0.08)}L${x + w * 0.3} ${top + thick}L${x + stalk * 0.5} ${top + thick * 1.5}L${x + stalk * 0.6} ${foot}L${x - stalk * 0.1} ${foot}L${x - stalk * 0.4} ${top + thick * 1.5}Z`
  }).join('')
  return s.svg(fill(body, s.fade([100, DEEP, 0.16], [330, DEEP, 0.28], [560, DEEP, 0.42])) + s.clip(body, fill(under, DEEP, ' opacity=".2"')))
}

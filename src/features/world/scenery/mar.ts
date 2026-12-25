// The sea: Abrolhos. A coral pillar, open sand, an arch, and then the ground falls away and there is only blue.
import { AGUA_VIVA, aguaViva, CAVALO, cavalo, SARGENTOS, sargentos } from './bichos'
import { PEDRA_NEGRA, pedraNegra } from './frente'
import { RECIFE_LONGE, recifeLonge, RECIFE_MEIO, recifeMeio } from './mar-longe'
import { ARCO, arco, AREIA, areia, CABECO, cabeco, ESPONJAS, esponjas } from './mar-recife'
import { ANEMONA, anemona, CHICOTES, chicotes, CORAIS, corais, GORGONIAS, gorgonias } from './mar-vida'
import { OVER } from './ground'
import type { Layer } from './types'

/** Where Hoje stands. */
const HOME = 388

export function mar(): readonly Layer[] {
  const front = pedraNegra()
  return [
    { id: 'mar-longe', parallax: 0.25, anchor: 'floor', x: -OVER, ...RECIFE_LONGE, soft: true, svg: recifeLonge() },
    { id: 'mar-meio', from: 2500, parallax: 0.5, anchor: 'floor', x: -OVER, ...RECIFE_MEIO, soft: true, svg: recifeMeio() },
    { id: 'mar-gorgonias', from: 2000, parallax: 1, anchor: 'floor', x: 176, lift: 336, ...GORGONIAS, haze: 0.22, sway: { amp: 4, hz: 0.1 }, svg: gorgonias() },
    { id: 'mar-cabeco', from: 2000, parallax: 1, anchor: 'floor', x: 10, lift: 98, ...CABECO, haze: 0.2, svg: cabeco() },
    { id: 'mar-arco', from: 1000, parallax: 1, anchor: 'floor', x: 630, lift: 98, ...ARCO, haze: 0.24, svg: arco() },
    { id: 'mar-chicotes', parallax: 1, anchor: 'floor', x: 962, lift: 84, ...CHICOTES, haze: 0.2, sway: { amp: 6, hz: 0.08 }, svg: chicotes() },
    { id: 'dia-corais', from: 2000, daily: true, parallax: 1, anchor: 'floor', x: HOME - 8, lift: 96, ...CORAIS, haze: 0.16, svg: corais() },
    { id: 'mar-areia', parallax: 1, anchor: 'floor', x: -OVER, ...AREIA, haze: 0.14, svg: areia() },
    { id: 'dia-sargentos', from: 3000, daily: true, parallax: 1, anchor: 'floor', x: HOME + 120, lift: 214, ...SARGENTOS, haze: 0.06, roam: { x: 20, y: 6, hz: 0.045 }, svg: sargentos() },
    { id: 'dia-agua-viva', from: 3000, daily: true, parallax: 1, anchor: 'floor', x: HOME + 26, lift: 236, ...AGUA_VIVA, haze: 0.12, roam: { x: 9, y: 16, hz: 0.07 }, svg: aguaViva() },
    { id: 'dia-gorgonias', from: 1500, daily: true, parallax: 1, anchor: 'floor', x: HOME + 118, lift: 84, ...GORGONIAS, width: 168, height: 139, haze: 0.18, sway: { amp: 4, hz: 0.1 }, svg: gorgonias() },
    { id: 'dia-cavalo', from: 3000, daily: true, parallax: 1, anchor: 'floor', x: HOME + 268, lift: 128, ...CAVALO, haze: 0.08, roam: { x: 3, y: 7, hz: 0.12 }, svg: cavalo() },
    { id: 'mar-anemona', from: 500, parallax: 1, anchor: 'floor', x: 396, lift: 62, ...ANEMONA, haze: 0.1, sway: { amp: 2, hz: 0.12 }, svg: anemona() },
    { id: 'mar-esponjas', parallax: 1, anchor: 'floor', x: 890, lift: 66, ...ESPONJAS, haze: 0.12, svg: esponjas() },
    { id: 'mar-frente-1', from: 2500, parallax: 1.3, anchor: 'floor', x: -40, lift: -20, ...PEDRA_NEGRA, svg: front },
    { id: 'mar-frente-2', from: 2500, parallax: 1.3, anchor: 'floor', x: 790, lift: -34, ...PEDRA_NEGRA, svg: front },
  ]
}

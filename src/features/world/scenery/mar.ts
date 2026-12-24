// The sea: Abrolhos. A coral pillar, open sand, an arch, and then the ground falls away and there is only blue.
import { PEDRA_NEGRA, pedraNegra } from './frente'
import { RECIFE_LONGE, recifeLonge, RECIFE_MEIO, recifeMeio } from './mar-longe'
import { ARCO, arco, AREIA, areia, CABECO, cabeco, ESPONJAS, esponjas } from './mar-recife'
import { ANEMONA, anemona, CHICOTES, chicotes, GORGONIAS, gorgonias } from './mar-vida'
import { OVER } from './ground'
import type { Layer } from './types'

export function mar(): readonly Layer[] {
  const front = pedraNegra()
  return [
    { id: 'mar-longe', parallax: 0.25, anchor: 'floor', x: -OVER, ...RECIFE_LONGE, soft: true, svg: recifeLonge() },
    { id: 'mar-meio', parallax: 0.5, anchor: 'floor', x: -OVER, ...RECIFE_MEIO, soft: true, svg: recifeMeio() },
    { id: 'mar-gorgonias', parallax: 1, anchor: 'floor', x: 176, lift: 336, ...GORGONIAS, haze: 0.22, sway: { amp: 4, hz: 0.1 }, svg: gorgonias() },
    { id: 'mar-cabeco', parallax: 1, anchor: 'floor', x: 10, lift: 98, ...CABECO, haze: 0.2, svg: cabeco() },
    { id: 'mar-arco', parallax: 1, anchor: 'floor', x: 630, lift: 98, ...ARCO, haze: 0.24, svg: arco() },
    { id: 'mar-chicotes', parallax: 1, anchor: 'floor', x: 962, lift: 84, ...CHICOTES, haze: 0.2, sway: { amp: 6, hz: 0.08 }, svg: chicotes() },
    { id: 'mar-areia', parallax: 1, anchor: 'floor', x: -OVER, ...AREIA, haze: 0.14, svg: areia() },
    { id: 'mar-anemona', parallax: 1, anchor: 'floor', x: 396, lift: 62, ...ANEMONA, haze: 0.1, sway: { amp: 2, hz: 0.12 }, svg: anemona() },
    { id: 'mar-esponjas', parallax: 1, anchor: 'floor', x: 890, lift: 66, ...ESPONJAS, haze: 0.12, svg: esponjas() },
    { id: 'mar-frente-1', parallax: 1.3, anchor: 'floor', x: -40, lift: -20, ...PEDRA_NEGRA, svg: front },
    { id: 'mar-frente-2', parallax: 1.3, anchor: 'floor', x: 790, lift: -34, ...PEDRA_NEGRA, svg: front },
  ]
}

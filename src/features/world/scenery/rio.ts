// The river: an igapó. From left to right a great sumaúma, a clearing, a fallen log, the mangrove where it meets the sea.
import { FOLHAGEM, folhagem } from './frente'
import { broto, BROTO, chao, CHAO, espada, ESPADA, FITAS, fitas } from './rio-chao'
import { LONGE, longe, MARGEM, margem, MEIO, meio } from './rio-longe'
import { MANGUE, mangue, SUMAUMA, sumauma, TRONCO, tronco } from './rio-madeira'
import { AGUAPE, aguape, VITORIA, vitoria } from './rio-tona'
import type { Layer } from './types'

export function rio(): readonly Layer[] {
  const front = folhagem()
  return [
    { id: 'rio-longe', parallax: 0.25, anchor: 'fill', x: 0, ...LONGE, soft: true, svg: longe() },
    { id: 'rio-meio', parallax: 0.55, anchor: 'fill', x: 0, ...MEIO, soft: true, svg: meio() },
    { id: 'rio-margem', parallax: 0.72, anchor: 'floor', x: 0, ...MARGEM, soft: true, svg: margem() },
    { id: 'rio-vitoria', parallax: 0.85, anchor: 'surface', x: 20, ...VITORIA, haze: 0.2, svg: vitoria() },
    { id: 'rio-aguape', parallax: 0.85, anchor: 'surface', x: 775, ...AGUAPE, haze: 0.2, svg: aguape() },
    { id: 'rio-mangue', parallax: 1, anchor: 'fill', x: 970, ...MANGUE, haze: 0.14, svg: mangue() },
    { id: 'rio-fitas', parallax: 1, anchor: 'floor', x: 856, lift: 96, ...FITAS, haze: 0.18, sway: { amp: 7, hz: 0.09 }, svg: fitas() },
    { id: 'rio-chao', parallax: 1, anchor: 'floor', x: 0, ...CHAO, haze: 0.12, through: true, svg: chao() },
    { id: 'rio-sumauma', parallax: 1, anchor: 'fill', x: -70, ...SUMAUMA, haze: 0.16, svg: sumauma() },
    { id: 'rio-espada', parallax: 1, anchor: 'floor', x: 568, lift: 84, ...ESPADA, haze: 0.16, sway: { amp: 3, hz: 0.12 }, svg: espada() },
    { id: 'rio-tronco', parallax: 1, anchor: 'floor', x: 620, lift: 52, ...TRONCO, haze: 0.12, svg: tronco() },
    { id: 'rio-broto', parallax: 1, anchor: 'floor', x: 950, lift: 62, ...BROTO, haze: 0.12, sway: { amp: 2, hz: 0.14 }, svg: broto() },
    { id: 'rio-frente-1', parallax: 1.3, anchor: 'floor', x: -70, lift: -22, ...FOLHAGEM, svg: front },
    { id: 'rio-frente-2', parallax: 1.3, anchor: 'floor', x: 790, lift: -30, ...FOLHAGEM, svg: front },
    { id: 'rio-frente-3', parallax: 1.3, anchor: 'floor', x: 1420, lift: -36, ...FOLHAGEM, svg: front },
  ]
}

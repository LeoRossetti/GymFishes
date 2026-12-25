// The river: an igapó. From left to right a great sumaúma, a clearing, a fallen log, the mangrove where it meets the sea.
import { CAMARAO, camarao, CARANGUEJO, caranguejo, NEONS, neons } from './bichos'
import { FOLHAGEM, folhagem } from './frente'
import { broto, BROTO, chao, CHAO, espada, ESPADA, FITAS, fitas } from './rio-chao'
import { LONGE, longe, MARGEM, margem, MEIO, meio } from './rio-longe'
import { MANGUE, mangue, SUMAUMA, sumauma, TRONCO, tronco } from './rio-madeira'
import { AGUAPE, aguape, VITORIA, vitoria } from './rio-tona'
import type { Layer } from './types'

/** Where Hoje stands. */
const HOME = 388

export function rio(): readonly Layer[] {
  const front = folhagem()
  return [
    { id: 'rio-longe', parallax: 0.25, anchor: 'fill', x: 0, ...LONGE, soft: true, svg: longe() },
    { id: 'rio-meio', from: 2500, parallax: 0.55, anchor: 'fill', x: 0, ...MEIO, soft: true, svg: meio() },
    { id: 'rio-margem', from: 2500, parallax: 0.72, anchor: 'floor', x: 0, ...MARGEM, soft: true, svg: margem() },
    { id: 'rio-vitoria', parallax: 0.85, anchor: 'surface', x: 20, ...VITORIA, haze: 0.2, svg: vitoria() },
    { id: 'rio-aguape', parallax: 0.85, anchor: 'surface', x: 775, ...AGUAPE, haze: 0.2, svg: aguape() },
    { id: 'rio-mangue', parallax: 1, anchor: 'fill', x: 970, ...MANGUE, haze: 0.14, svg: mangue() },
    { id: 'rio-fitas', parallax: 1, anchor: 'floor', x: 856, lift: 96, ...FITAS, haze: 0.18, sway: { amp: 7, hz: 0.09 }, svg: fitas() },
    { id: 'dia-fitas', from: 1500, daily: true, parallax: 1, anchor: 'floor', x: HOME + 4, lift: 96, ...FITAS, width: 128, height: 222, haze: 0.16, sway: { amp: 7, hz: 0.09 }, svg: fitas() },
    { id: 'rio-chao', parallax: 1, anchor: 'floor', x: 0, ...CHAO, haze: 0.12, through: true, svg: chao() },
    { id: 'rio-sumauma', from: 2500, parallax: 1, anchor: 'fill', x: -70, ...SUMAUMA, haze: 0.16, svg: sumauma() },
    { id: 'dia-neons', from: 3000, daily: true, parallax: 1, anchor: 'floor', x: HOME + 112, lift: 196, ...NEONS, haze: 0.06, roam: { x: 20, y: 6, hz: 0.045 }, svg: neons() },
    { id: 'dia-aguape', from: 2000, daily: true, parallax: 1, anchor: 'surface', x: HOME - 46, ...AGUAPE, haze: 0.14, svg: aguape() },
    { id: 'rio-espada', from: 500, parallax: 1, anchor: 'floor', x: 568, lift: 84, ...ESPADA, haze: 0.16, sway: { amp: 3, hz: 0.12 }, svg: espada() },
    { id: 'rio-tronco', from: 1000, parallax: 1, anchor: 'floor', x: 620, lift: 52, ...TRONCO, haze: 0.12, svg: tronco() },
    { id: 'dia-caranguejo', from: 3000, daily: true, parallax: 1, anchor: 'floor', x: HOME + 150, lift: 58, ...CARANGUEJO, haze: 0.08, roam: { x: 16, y: 0, hz: 0.07 }, svg: caranguejo() },
    { id: 'dia-camarao', from: 3000, daily: true, parallax: 1, anchor: 'floor', x: HOME + 78, lift: 34, ...CAMARAO, haze: 0.08, roam: { x: 5, y: 3, hz: 0.16 }, svg: camarao() },
    { id: 'rio-broto', parallax: 1, anchor: 'floor', x: 950, lift: 62, ...BROTO, haze: 0.12, sway: { amp: 2, hz: 0.14 }, svg: broto() },
    { id: 'rio-frente-1', from: 2500, parallax: 1.3, anchor: 'floor', x: -70, lift: -22, ...FOLHAGEM, svg: front },
    { id: 'rio-frente-2', from: 2500, parallax: 1.3, anchor: 'floor', x: 790, lift: -30, ...FOLHAGEM, svg: front },
    { id: 'rio-frente-3', from: 2500, parallax: 1.3, anchor: 'floor', x: 1420, lift: -36, ...FOLHAGEM, svg: front },
  ]
}

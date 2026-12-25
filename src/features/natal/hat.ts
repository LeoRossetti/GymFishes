// The santa hat's drawing and where each fish wears it. Same language as the fish art: flat tones and an
// outline in the darkest one. Drawn around (0, 0), the middle of the brim, for a head that faces right:
// the crown leans back, folds over at the top and hangs behind, so the pompom swings on the tail side.
import type { DrawnFish } from '../fish/svg'

export const RED = { base: '#E5383B', shade: '#B0232B', light: '#F4544F', line: '#4A0E15' }
export const SNOW = { base: '#F4F9FC', shade: '#C3D5E3', line: '#3E5468' }

export type HatShape = { d: string; fill: string; line?: string }

/** The hanging end, drawn first: it turns around `HAT_FOLD`, hidden behind the crown, so no gap opens. */
export const HAT_FOLD = [-6, -14.5] as const
export const HAT_END: readonly HatShape[] = [
  { d: 'M-3 -18.6 C-11 -20.4 -17.6 -16.4 -19.4 -8.6 C-20 -6 -20.2 -3.6 -20 -1.6 L-16.6 -2 C-15.6 -6.4 -12.6 -9.6 -6 -10 Z', fill: RED.base, line: RED.line },
  { d: 'M-17.9 -9 C-16.6 -12.6 -13.4 -14.6 -9 -14.6 L-7 -10.6 C-12.4 -9.8 -15.4 -6.8 -16.8 -2.8 L-18.6 -2.6 C-18.6 -5 -18.4 -7.2 -17.9 -9 Z', fill: RED.shade },
  {
    d: 'M-18.4 -3.2 A1.8 1.8 0 0 1 -15.9 -2.1 A1.8 1.8 0 0 1 -14.8 0.4 A1.8 1.8 0 0 1 -15.9 2.9 A1.8 1.8 0 0 1 -18.4 4.0 A1.8 1.8 0 0 1 -20.9 2.9 A1.8 1.8 0 0 1 -22.0 0.4 A1.8 1.8 0 0 1 -20.9 -2.1 A1.8 1.8 0 0 1 -18.4 -3.2 Z',
    fill: SNOW.base,
    line: SNOW.line,
  },
  { d: 'M-21.6 1.4 C-20 2.8 -16.8 2.8 -15.2 1.2 C-15.4 3.2 -16.8 4.2 -18.4 4.2 C-20 4.2 -21.4 3.2 -21.6 1.4 Z', fill: SNOW.shade },
]

/** The crown and the fluffy brim, over the hanging end. */
export const HAT_CROWN: readonly HatShape[] = [
  { d: 'M9.8 -1 C9.6 -8 6.4 -14.6 0.4 -17.6 C-4.6 -20 -9.6 -18.8 -12 -15.4 C-10.4 -13.6 -9.8 -11 -9.8 -8 L-9.8 -1 Z', fill: RED.base, line: RED.line },
  { d: 'M-9 -1.4 L-9 -8 C-9 -11 -9.6 -13.2 -10.9 -15.2 C-7 -14.4 -4.6 -11.6 -4 -7.6 C-3.7 -5.4 -3.8 -3.2 -4 -1.4 Z', fill: RED.shade },
  { d: 'M-3 -17.6 C3 -16.6 8 -10.6 8.7 -3.4 C6.4 -9.4 2.2 -13.6 -3 -17.6 Z', fill: RED.light },
  {
    d: 'M-11.5 -0.8 A2.4 2.4 0 0 1 -7.7 -2.3 A2.4 2.4 0 0 1 -3.8 -2.7 A2.4 2.4 0 0 1 0 -2.9 A2.4 2.4 0 0 1 3.8 -2.7 A2.4 2.4 0 0 1 7.7 -2.3 A2.4 2.4 0 0 1 11.5 -0.8 A2.9 2.9 0 0 1 11.1 3.8 A3.2 3.2 0 0 1 6.7 3.2 A3.2 3.2 0 0 1 2.2 2.8 A3.2 3.2 0 0 1 -2.2 2.8 A3.2 3.2 0 0 1 -6.7 3.2 A3.2 3.2 0 0 1 -11.1 3.7 A2.9 2.9 0 0 1 -11.5 -0.8 Z',
    fill: SNOW.base,
    line: SNOW.line,
  },
  { d: 'M-12.4 2 C-8 1.2 -4 0.9 0 0.9 C4 0.9 8 1.2 12.4 2 A2.6 2.6 0 0 1 11 3.3 A3.4 3.4 0 0 1 6.7 2.6 A3.4 3.4 0 0 1 2.2 2.3 A3.4 3.4 0 0 1 -2.2 2.3 A3.4 3.4 0 0 1 -6.7 2.6 A3.4 3.4 0 0 1 -11 3.3 A2.6 2.6 0 0 1 -12.4 2 Z', fill: SNOW.shade },
]

/** Where the brim's middle sits on the head's outline, its tilt (the slope there) and its size, by eye per species. */
export type HatFit = { x: number; y: number; rotate: number; scale: number }

export const HAT_FIT: Record<DrawnFish, HatFit> = {
  guppy: { x: 132.5, y: 40.6, rotate: 9, scale: 0.92 },
  betta: { x: 132, y: 25.9, rotate: 14, scale: 1 },
  goldfish: { x: 114, y: 22.4, rotate: 17, scale: 1 },
  neon: { x: 130, y: 37.2, rotate: 18, scale: 0.95 },
  clownfish: { x: 128, y: 20.7, rotate: 21, scale: 1.1 },
  pufferfish: { x: 117, y: 15.4, rotate: 13, scale: 1.05 },
  tucunare: { x: 122.5, y: 27.2, rotate: 18, scale: 1 },
  tambaqui: { x: 129, y: 23.2, rotate: 27, scale: 1.1 },
  dourado: { x: 133.5, y: 32.9, rotate: 19, scale: 1 },
  barracuda: { x: 121, y: 39.1, rotate: 9, scale: 0.95 },
  mahimahi: { x: 142.5, y: 34.8, rotate: 5, scale: 0.88 },
  grouper: { x: 126, y: 25.1, rotate: 23, scale: 1 },
  pintado: { x: 117.5, y: 42.7, rotate: 16, scale: 0.95 },
  pirarucu: { x: 133, y: 39.4, rotate: 15, scale: 0.95 },
  tuna: { x: 129.5, y: 33.2, rotate: 13, scale: 1 },
  sailfish: { x: 115, y: 41.3, rotate: 13, scale: 0.85 },
  shark: { x: 132.5, y: 40.2, rotate: 15, scale: 1 },
  whale: { x: 113.5, y: 26.6, rotate: 4, scale: 1.05 },
  corydora: { x: 119, y: 32.8, rotate: 14, scale: 0.95 },
  colisa: { x: 128, y: 20.6, rotate: 23, scale: 1 },
  pleco: { x: 121, y: 32.6, rotate: 11, scale: 0.95 },
  pirarara: { x: 125.5, y: 40.4, rotate: 21, scale: 1 },
}

/** What the hat adds to a fish seen from the side, in the fish's units: from its brow to where the pompom hangs. */
export function hatRim(fish: DrawnFish): { x: number; top: number; bottom: number }[] {
  const { x, y, scale } = HAT_FIT[fish]
  return [-16, -4, 9].map((at) => ({ x: x + at * scale, top: y - 21 * scale, bottom: y }))
}

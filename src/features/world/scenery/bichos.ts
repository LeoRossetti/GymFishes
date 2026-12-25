// The animals that only come on a day of 3 L, small and at their own business: they are met nowhere else in the app.
import { band, dice, fill, put, Sheet, stroke, type Tone } from './kit'
import { CRAB, HORSE, INK, JELLY, SHRIMP } from './palette'

export const CARANGUEJO = { width: 48, height: 34 }
/** A small red crab of the igapó. */
export function caranguejo(): string {
  const s = new Sheet(CARANGUEJO), c = CRAB
  const claw = s.piece('M-1.5 3.5C-3.2 1 -1 -.8 1.2 .4C.2 1.4 -.4 2.4 1 3.4C0 4.6 -1 4.6 -1.5 3.5Z', { base: c.light, line: c.line }, '', 0.55)
  const body = s.piece('M2 6C2 2.6 6 1 9 1C12 1 16 2.6 16 6C16 8.6 13 10 9 10C5 10 2 8.6 2 6Z', c, fill('M2 6.6C6 8 12 8 16 6.6L16 11L2 11Z', c.shade) + fill('M4.4 3.4C6.4 2.2 8.4 1.9 10 2C8 2.6 6.2 3.2 5 4.4Z', c.light), 0.7)
  return s.svg(put(
    stroke('M3 7L-.4 10.4M4.2 8.2L1.6 12M14 8.2L16.6 12M15 7L18.4 10.4M3.6 6L.2 3.4M14.4 6L17.8 3.4', c.line, 0.9) + claw + put(claw, 18, 0, 1, 0, true) +
    stroke('M7 1.8L6.4 -.6M11 1.8L11.6 -.6', c.line, 0.6) + body + stroke('M6.4 -.8h0M11.6 -.8h0', INK, 1.9), 6.5, 5.5, 1.9))
}

export const CAMARAO = { width: 54, height: 26 }
/** A river shrimp, feelers forward. */
export function camarao(): string {
  const s = new Sheet(CAMARAO), c = SHRIMP
  const body = s.piece('M3 4.6C4.2 2 8 1 12 2C15 2.8 17.2 4.6 17.4 6.8C15.4 6 13.2 6.1 11 6.6C8 7.6 5 7.4 3 4.6Z', c, fill('M3 5.6C7 7 12 6.4 18 6L18 9L3 9Z', c.shade) + stroke('M8 2.2C7.6 4 7.8 5.6 8.4 7M10.6 2.3C10.4 4 10.6 5.4 11.2 6.6M13.2 3C13 4.4 13.2 5.4 13.8 6.3', c.shade, 0.5), 0.6)
  return s.svg(put(
    stroke('M3.5 4.2C1 2.4 -3 2 -7 3.6M3.5 4.6C1.2 6.2 -2 7.4 -5 9.2M6 7L5 9.2M8.2 7.2L7.4 9.4M10.4 7L9.8 9.2M3.2 4L.6 3.4L3 3.4', c.line, 0.5) + body +
    s.piece('M16.8 6.4L19.4 4.3L20 8.6Z', c, '', 0.5) + stroke('M4.6 3.5h0', INK, 1.6), 14, 3, 1.85))
}

/** Little fish that keep together, all facing left: `one` draws a fish of 16 px with its nose at 0, 0. */
function school(size: { width: number; height: number }, seed: number, many: number, one: (s: Sheet) => string): string {
  const s = new Sheet(size), r = dice(seed), { width: w, height: h } = size
  const fish = one(s), at: [x: number, y: number, k: number][] = []
  for (let tries = 0; at.length < many && tries < 600; tries++) {
    // a drop lying on its side, the crowd in front
    const [u, v] = [r(), r() * 2 - 1]
    const [x, y] = [4 + u * (w - 28), h / 2 + v * (h / 2 - 8) * Math.sin(Math.PI * (0.16 + 0.8 * u)) - (u - 0.5) * 8]
    if (at.every(([a, b]) => Math.abs(a - x) > 15 || Math.abs(b - y) > 7.5)) at.push([x, y, 0.8 + r() * 0.3])
  }
  return s.svg(at.sort((a, b) => a[2] - b[2]).map(([x, y, k]) => put(fish, x, y, k, (r() - 0.5) * 12)).join(''))
}
const LITTLE = 'M0 0C2.4 -2.9 7.4 -3.3 11.4 -.9L15.6 -3.1L14.8 0L15.6 3.1L11.4 .9C7.4 3.3 2.4 2.9 0 0Z'

export const NEONS = { width: 150, height: 62 }
/** Cardinal tetras of the Rio Negro: a line of light over red. */
export const neons = () => school(NEONS, 21, 15, (s) => s.piece(LITTLE, { base: '#3C5A57', line: '#10262B' }, fill('M4 .5C8 1.2 10 .6 16 .4L16 4L3 4Z', '#C4473F') + stroke('M1.6 -.5C5 -1.5 8 -1.3 11.6 -.3', '#5FE3EE', 1.5), 0.7) + stroke('M2.2 -.3h0', INK, 1.3))

export const SARGENTOS = { width: 150, height: 78 }
/** Sergeant majors of Abrolhos: yellow backs, five bars. */
export const sargentos = () => school(SARGENTOS, 33, 13, (s) => put(
  s.piece('M0 .4C1.6 -3.4 5.8 -5.2 11 -1L15.4 -3.6L14.6 0L15.4 3.6L11 1.2C6 5.2 1.8 4 0 .4Z', { base: '#A9C2C4', line: '#152634' }, fill('M0 -6H16V-.8C10 -.6 5 -.4 0 .2Z', '#D9BF4A') + stroke('M3.4 -5V5M5.6 -5V5M7.8 -5V5M10 -4V4', '#25384A', 1), 0.7) + stroke('M1.9 -.4h0', INK, 1.3), 0, 0, 1.1))

export const CAVALO = { width: 40, height: 58 }
/** A seahorse, upright and in no hurry. */
export function cavalo(): string {
  const s = new Sheet(CAVALO), c = HORSE
  const tail = s.piece(band([[5.4, 12.6, 2.6], [4.9, 15.6, 2.2], [6.3, 18.2, 1.7], [8.3, 17.8, 1.3], [8.2, 16.2, 0.9], [7, 16.4, 0.6]]), c, '', 0.5)
  const body = s.piece('M5.2 1.2C7 .2 9 .6 9.6 2.4L13.6 3.2C14 3.5 14 4.4 13.6 4.6L9.8 5.2C10.8 7.4 10.6 10.4 8.8 12.6C7.6 14 5.6 14.2 4.4 13C3.4 11.6 4 9.8 4.2 8.4C3.2 7.6 2.8 6 3.2 4.6C3.4 3 4 1.8 5.2 1.2Z', c,
    fill('M3 6C5 8 6 11 5 14L2 14L2 6Z', c.shade) + stroke('M5.2 8.8L8.8 9.4M5 10.4L8.4 10.8M5.4 12L7.8 12.2', c.shade, 0.5), 0.55)
  return s.svg(put(tail + s.piece('M4.2 8.6C2.4 8.4 1.8 10 2.2 11.4L4 10.8Z', { base: c.light, line: c.line }, '', 0.4) + body + stroke('M5.6 1.4L5.2 .2M6.8 .7L6.8 -.4M8 .8L8.4 -.2', c.line, 0.6) + stroke('M8.1 2.9h0', INK, 1.5), -2, 3, 2.7))
}

export const AGUA_VIVA = { width: 56, height: 84 }
/** A moon jellyfish, see-through. */
export function aguaViva(): string {
  const s = new Sheet(AGUA_VIVA), c = JELLY
  const bell = 'M4 25C4 -5 52 -5 52 25C47 29 42 24 36 28C31 24 25 29 20 26C14 29 9 24 4 25Z'
  const arms = [[16, -3, 40], [24, 4, 52], [33, -4, 48], [41, 4, 38]].map(([x, lean, long]) => `M${x} 26C${x! - lean! * 2} ${26 + long! * 0.3} ${x! + lean! * 2} ${26 + long! * 0.65} ${x! - lean!} ${26 + long!}`).join('')
  const lace: Tone = { base: c.base, shade: c.shade, light: c.light, line: c.line }
  return s.svg(stroke(arms, c.light, 1.3, ' opacity=".55"') + fill(band([[22, 26, 5], [20, 38, 6], [24, 50, 1]]) + band([[34, 26, 5], [36, 40, 6], [32, 54, 1]]), lace.base, ' opacity=".6"') +
    `<g opacity=".82">${s.piece(bell, lace, fill('M0 27C10 14 46 14 56 27L56 34L0 34Z', lace.shade) + fill('M12 13C17 5 26 3 32 4C26 6 20 9 16 15Z', lace.light), 1.2)}</g>` +
    [[18, 15], [28, 10.5], [38, 15]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="4.2" ry="3.2" fill="none" stroke="${c.ring}" stroke-width="1.8"/>`).join(''))
}

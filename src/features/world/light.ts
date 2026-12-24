// The water's colours as the shader wants them, and the same sums for what is tinted by them.
import { mixOklab } from '@/features/aquarium/color'
import { THEMES, type ThemeId } from '@/features/theme/themes'
import { rgb, type Rgb } from './draw/gl'
import { COLOURS } from './draw/water'
import type { Biome } from './shot'
import { waterColours, WATER_AT } from './water'

const N = WATER_AT.length

/** River, sea, the air over them and the lit skin between: `COLOURS` × rgb. */
export function lightOf(theme: ThemeId): Float32Array {
  const [rio, mar] = [waterColours(theme, 'rio'), waterColours(theme, 'mar')]
  const { bg } = THEMES[theme]
  const over = (w: readonly string[]) => mixOklab(bg, w[1] ?? bg, 0.26)
  const lit = (w: readonly string[]) => mixOklab(w[0] ?? bg, '#DBFFF0', 0.5)
  const all = [...rio, ...mar, bg, over(rio), over(mar), lit(rio), lit(mar)]
  const out = new Float32Array(COLOURS * 3)
  all.forEach((c, i) => out.set(rgb(c), i * 3))
  return out
}

const step = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

/** The water's colour at `ml`, as the shader mixes it. */
export function waterAt(light: Float32Array, biome: Biome, ml: number): Rgb {
  const from = biome === 'rio' ? 0 : N * 3
  const channel = (c: number) => {
    let v = light[from + c]!
    for (let i = 0; i < N - 1; i++) v += (light[from + (i + 1) * 3 + c]! - v) * step(WATER_AT[i]!, WATER_AT[i + 1]!, ml)
    return v
  }
  return [channel(0), channel(1), channel(2)]
}

/** The lit skin's colour: motes, bubbles, the ring. */
export const skinOf = (light: Float32Array, biome: Biome): Rgb => {
  const at = (N * 2 + 3 + (biome === 'rio' ? 0 : 1)) * 3
  return [light[at]!, light[at + 1]!, light[at + 2]!]
}

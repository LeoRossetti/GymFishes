import { mixOklab } from '@/features/aquarium/color'
import { THEMES, type ThemeId } from '@/features/theme/themes'
import type { Biome } from './shot'

/** Depths of the water's colours, in ml drunk; the last ones are only reached by the totals of Ranking. */
export const WATER_AT = [0, 180, 560, 1050, 1550, 2100, 3000, 4600, 7000] as const

const WATER: Record<Biome, readonly string[]> = {
  rio: ['#2C9A86', '#1F8482', '#176B79', '#13576D', '#10455F', '#0F3850'],
  mar: ['#2C86CE', '#2170B8', '#195C9E', '#154B86', '#123D6E', '#10325A'],
}
/** What a theme lends to the water; the default theme leaves it as it is. */
const TINT: Record<ThemeId, string | null> = {
  'fundo-do-mar': null,
  aquario: '#0C8A8C',
  'meia-noite': '#3D4FB0',
  areia: '#7C7A55',
  breu: '#55636F',
}

/** The water from the surface down, one colour per `WATER_AT`: it starts in the biome's and ends near the theme's own dark. */
export function waterColours(theme: ThemeId, biome: Biome): readonly string[] {
  const { bg } = THEMES[theme]
  const tint = TINT[theme]
  const upper = WATER[biome].map((c, i) => (tint ? mixOklab(c, mixOklab(tint, bg, i * 0.13), 0.34) : c))
  const last = upper[upper.length - 1] ?? bg
  return [...upper, ...[0.24, 0.5, 0.72].map((t) => mixOklab(last, bg, t))]
}

/** The same as a CSS gradient: theme samples, and the still picture. */
export const waterCss = (theme: ThemeId, biome: Biome) =>
  `linear-gradient(${waterColours(theme, biome).filter((_, i) => i % 2 === 0).join(', ')})`

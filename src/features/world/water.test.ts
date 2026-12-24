import { describe, expect, it } from 'vitest'
import { THEME_IDS } from '@/features/theme/themes'
import { luminance } from '@/lib/contrast'
import { waterColours, waterCss, WATER_AT } from './water'

const both = ['rio', 'mar'] as const

describe('waterColours', () => {
  it('gets darker all the way down, in every theme and both waters', () => {
    for (const theme of THEME_IDS)
      for (const biome of both) {
        const light = waterColours(theme, biome).map(luminance)
        expect(light, `${theme} ${biome}`).toEqual([...light].sort((a, b) => b - a))
      }
  })

  it('has a colour for every depth it marks', () => {
    expect(waterColours('fundo-do-mar', 'rio')).toHaveLength(WATER_AT.length)
  })

  it('tells the themes and the waters apart', () => {
    const seen = THEME_IDS.flatMap((t) => both.map((b) => waterCss(t, b)))
    expect(new Set(seen).size).toBe(seen.length)
  })
})

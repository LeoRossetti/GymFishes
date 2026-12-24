import { describe, expect, it } from 'vitest'
import { FISH_IDS, fishOf } from './catalog'
import { colourOf, coloursOf, variantOf } from './colours'

describe('colours', () => {
  it('lists the varieties of a fish by name, the default first', () => {
    expect(coloursOf('guppy')).toEqual([
      { id: 'cobra', name: 'Cobra' },
      { id: 'vermelho', name: 'Vermelho' },
      { id: 'azul', name: 'Azul' },
      { id: 'tuxedo', name: 'Tuxedo' },
    ])
  })

  it('has nothing to choose for a fish with one colour', () => {
    expect(coloursOf('shark')).toEqual([])
    expect(colourOf('shark')).toBeUndefined()
    expect(colourOf('shark:azul')).toBeUndefined()
  })

  it('reads the colour of a stored variant, the default when it has none or one we do not draw', () => {
    expect(colourOf('guppy:azul')).toBe('azul')
    expect(colourOf('guppy')).toBe('cobra')
    expect(colourOf('guppy:roxo')).toBe('cobra')
    expect(colourOf('dragon:azul')).toBe('cobra')
    expect(colourOf('')).toBe('cobra')
  })

  it('stores the plain fish for the default colour, and the colour otherwise', () => {
    expect(variantOf('guppy', 'azul')).toBe('guppy:azul')
    expect(variantOf('guppy', 'cobra')).toBe('guppy')
    expect(variantOf('guppy')).toBe('guppy')
    expect(variantOf('guppy', 'roxo')).toBe('guppy')
    expect(variantOf('shark', 'azul')).toBe('shark')
  })

  it('reads back every variant it writes', () => {
    for (const fish of FISH_IDS) {
      for (const { id } of coloursOf(fish)) {
        expect(fishOf(variantOf(fish, id)), `${fish} ${id}`).toBe(fish)
        expect(colourOf(variantOf(fish, id)), `${fish} ${id}`).toBe(id)
      }
    }
  })
})

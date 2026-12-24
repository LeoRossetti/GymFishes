import { describe, expect, it } from 'vitest'
import { resultText } from './result'

describe('resultText', () => {
  it('says who is ahead while the day or the period still runs', () => {
    expect(resultText(1800, 2300, 'Ana', false)).toBe('Ana está 500 ml na frente')
    expect(resultText(2300, 1800, 'Ana', false)).toBe('Você está 500 ml na frente')
  })

  it('says who won once it is over', () => {
    expect(resultText(1800, 2300, 'Ana', true)).toBe('Ana venceu por 500 ml')
    expect(resultText(43_200, 41_000, 'Ana', true)).toBe('Você venceu por 2,2 L')
    expect(resultText(2000, 2000, 'Ana', true)).toBe('Empate')
  })

  it('has nothing to say when nobody drank', () => {
    expect(resultText(0, 0, 'Ana', true)).toBeNull()
    expect(resultText(0, 0, 'Ana', false)).toBeNull()
  })
})

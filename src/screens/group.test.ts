import { describe, expect, it } from 'vitest'
import type { Member } from '@/features/group/queries'
import { inTheWater, resultLine } from './group'

const leo: Member = { id: 'u1', display_name: 'Leo', fish_variant: 'betta', accent: 'blue', joined_at: '2' }
const ana: Member = { id: 'u2', display_name: 'Ana', fish_variant: 'clownfish:preto', accent: 'pink', joined_at: '1' }

describe('inTheWater', () => {
  it('puts you first, in the placar and in the water, each with their own amount', () => {
    const { people, cast } = inTheWater([ana, leo], 'u1', new Map([['u2', 700]]))
    expect(people).toEqual([
      { id: 'u1', name: 'Você', accent: 'blue', ml: 0 },
      { id: 'u2', name: 'Ana', accent: 'pink', ml: 700 },
    ])
    expect(cast).toEqual([
      { key: 'u1', fish: 'betta', colour: 'azul', ml: 0, name: 'Você', accent: 'blue' },
      { key: 'u2', fish: 'clownfish', colour: 'preto', ml: 700, name: 'Ana', accent: 'pink' },
    ])
  })

  it('is the water your own fish lives in', () => {
    expect(inTheWater([leo, ana], 'u1', new Map()).biome).toBe('rio')
    expect(inTheWater([leo, ana], 'u2', new Map()).biome).toBe('mar')
  })
})

describe('resultLine', () => {
  const you = { id: 'u1', name: 'Você', accent: 'blue', ml: 1000 }
  const her = { id: 'u2', name: 'Ana', accent: 'pink', ml: 1500 }

  it('compares you with your partner', () => {
    expect(resultLine([you, her], true)).toBe('Ana venceu por 500 ml')
    expect(resultLine([you, her], false)).toBe('Ana está 500 ml na frente')
  })

  it('compares nobody while you are alone', () => {
    expect(resultLine([you], true)).toBeNull()
  })
})

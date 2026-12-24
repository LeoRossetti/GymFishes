import { describe, expect, it } from 'vitest'
import type { Shot, Swimmer } from './shot'
import { slotOf } from './slot'

const on = (left: number, ...fish: Swimmer['fish'][]): Swimmer[] => fish.map((f) => ({ key: f, fish: f, ml: null, tank: { left, right: left + 393, lift: 68 } }))
const cast = [...on(0, 'corydora', 'guppy', 'betta'), ...on(554, 'whale')]
const at = (key: string, of: Shot['cast'] = cast) => slotOf(of, of.find((s) => s.key === key)!)

describe('the heights on a page', () => {
  it('are shared out evenly, whoever lives on the bed at the bottom', () => {
    expect(cast.slice(0, 3).map((s) => at(s.key)).sort()).toEqual([1 / 6, 3 / 6, 5 / 6])
    expect(at('corydora')).toBe(5 / 6)
  })
  it('is the middle for one alone', () => expect(at('whale')).toBe(0.5))
  it('stays the same for one that comes to the glass, or is worn', () => {
    const now = cast.map((s) => (s.key === 'betta' ? { ...s, key: 'me', ml: 1000 } : s))
    expect(at('me', now)).toBe(at('betta'))
  })
})

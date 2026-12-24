import { describe, expect, it } from 'vitest'
import { whatOf } from './ledger'

const copo = (qty: number) => ({ kind: 'bottle', name: 'Copo', volume_ml: 250, qty }) as const

describe('whatOf', () => {
  it('names one bottle by its name alone, and counts from two up', () => {
    expect(whatOf([copo(1)])).toBe('Copo')
    expect(whatOf([copo(2)])).toBe('2 × Copo')
  })
  it('adds the loose water to the bottles', () => {
    expect(whatOf([copo(1), { kind: 'loose', amount_ml: 300 }])).toBe('Copo + 300 ml')
  })
  it('says nothing about loose water alone: the amount already did', () => {
    expect(whatOf([{ kind: 'loose', amount_ml: 300 }])).toBeNull()
    expect(whatOf([])).toBeNull()
  })
})

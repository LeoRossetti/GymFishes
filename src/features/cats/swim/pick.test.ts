import { describe, expect, it } from 'vitest'
import { shuffled } from './pick'

describe('shuffled', () => {
  it('goes through everything before anything comes back', () => {
    const next = shuffled(['a', 'b', 'c', 'd'])
    for (let round = 0; round < 20; round++) expect(new Set([next(), next(), next(), next()]).size).toBe(4)
  })

  it('never does the same thing twice in a row, not even from one round to the next', () => {
    const next = shuffled(['a', 'b', 'c'])
    let last = next()
    for (let i = 0; i < 300; i++) {
      const now = next()
      expect(now).not.toBe(last)
      last = now
    }
  })

  it('has no choice with a single thing', () => {
    const next = shuffled(['a'])
    expect([next(), next()]).toEqual(['a', 'a'])
  })
})

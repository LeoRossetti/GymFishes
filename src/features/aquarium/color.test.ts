import { describe, expect, it } from 'vitest'
import { mixOklab } from './color'

describe('mixOklab', () => {
  it('returns the ends at t=0 and t=1, in uppercase hex', () => {
    expect(mixOklab('#1cb0f6', '#2a9c80', 0)).toBe('#1CB0F6')
    expect(mixOklab('#1cb0f6', '#2a9c80', 1)).toBe('#2A9C80')
  })

  it('matches the reference mix at the midpoint', () => {
    expect(mixOklab('#1CB0F6', '#2A9C80', 0.5)).toBe('#20A7BB')
  })
})

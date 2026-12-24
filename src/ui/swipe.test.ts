import { describe, expect, it } from 'vitest'
import { swipeStep } from './swipe'

describe('swipeStep', () => {
  it('pulls the next one in from the right and the previous one from the left', () => {
    expect(swipeStep(-90, 0)).toBe(1)
    expect(swipeStep(90, 0)).toBe(-1)
  })

  it('lets go of a short, slow drag', () => {
    expect(swipeStep(-30, 0)).toBe(0)
    expect(swipeStep(30, -0.05)).toBe(0)
  })

  it('takes a short flick by where it was going', () => {
    expect(swipeStep(-24, -0.6)).toBe(1)
    expect(swipeStep(24, 0.6)).toBe(-1)
  })

  it('stays when the finger comes back before letting go', () => {
    expect(swipeStep(-80, 0.6)).toBe(0)
  })
})

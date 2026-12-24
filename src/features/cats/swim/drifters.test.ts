import { describe, expect, it } from 'vitest'
import { Drifters } from './drifters'

describe('bubbles and crumbs', () => {
  it('drift, fade and give their place back', () => {
    const some = new Drifters(3)
    some.add({ x: 10, y: 100 }, { r: 3, rise: 50, life: 1 })
    some.update(0.5)
    expect(some.slots[0]?.y).toBeCloseTo(75)
    expect(some.slots[0]?.shown).toBeGreaterThan(0.5)
    some.update(0.6)
    expect(some.slots[0]?.shown).toBe(0)
  })

  it('never makes more of them than it has: the oldest gives way', () => {
    const some = new Drifters(2)
    some.add({ x: 1, y: 0 }, { r: 1, rise: 0, life: 9 })
    some.update(0.1)
    some.add({ x: 2, y: 0 }, { r: 1, rise: 0, life: 9 })
    some.update(0.1)
    some.add({ x: 3, y: 0 }, { r: 1, rise: 0, life: 9 })
    expect(some.slots.map((s) => Math.round(s.x)).sort()).toEqual([2, 3])
  })

  it('pops when it is hit, once', () => {
    const some = new Drifters(1)
    const b = some.add({ x: 0, y: 0 }, { r: 2, rise: 0, life: 9 })
    b.pop()
    some.update(0.05)
    expect(some.slots[0]?.burst).toBeGreaterThan(0)
    some.update(0.4)
    expect(some.slots[0]?.shown).toBe(0)
  })
})

import { beforeEach, describe, expect, it } from 'vitest'
import { reseed, type Water } from '../math'
import { Cat } from './cat'

const water: Water = { left: 0, top: 150, right: 393, bottom: 640 }
const make = (at = { x: 200, y: 400 }, size = 110) => new Cat({ water, size, at })
const swim = (cat: Cat, seconds: number, each?: () => void) => {
  for (let t = 0; t < seconds; t += 1 / 60) { cat.update(1 / 60); each?.() }
}
beforeEach(() => reseed(7))

describe('Nina swims', () => {
  it('goes where she is told, facing the way she goes', () => {
    const cat = make()
    cat.goal = { x: 90, y: 440 }
    swim(cat, 5)
    expect(cat.dir).toBe(-1)
    expect(cat.arrived).toBe(true)
    expect(Math.hypot(cat.pos.x - 90, cat.pos.y - 440)).toBeLessThan(9)
  })

  it('does not turn for something right by her', () => {
    const cat = make()
    cat.goal = { x: 194, y: 400 }
    swim(cat, 1)
    expect(cat.dir).toBe(1)
  })

  it('turns face first and tail last, and arrives', () => {
    const cat = make()
    cat.dir = -1
    let led = false
    swim(cat, 0.4, () => { led ||= cat.turn.skull < cat.turn.trunk - 0.1 && cat.turn.trunk < cat.turn.tail - 0.1 })
    expect(led).toBe(true)
    swim(cat, 1.5)
    expect(cat.turn.tail).toBeCloseTo(-1, 2)
  })

  it('leaves a zoomies through one side and comes back through the other, to where she was', () => {
    const cat = make()
    cat.play('zoomies')
    const xs: number[] = []
    swim(cat, 4.4, () => xs.push(cat.pos.x))
    expect(Math.max(...xs)).toBeGreaterThan(water.right)
    expect(Math.min(...xs)).toBeLessThan(water.left)
    expect(Math.abs(cat.pos.x - 200)).toBeLessThan(40)
  })

  it('stays inside when the water is wide: a dash, not a lap', () => {
    const cat = new Cat({ water: { ...water, right: 1400 }, size: 110, at: { x: 300, y: 400 } })
    cat.play('zoomies')
    const xs: number[] = []
    swim(cat, 4.4, () => xs.push(cat.pos.x))
    expect(Math.min(...xs)).toBeGreaterThan(290)
    expect(Math.max(...xs)).toBeGreaterThan(550)
    expect(Math.max(...xs)).toBeLessThan(1400)
  })

  it('grows to a new size instead of popping to it', () => {
    const cat = make()
    cat.size = 220
    cat.update(1 / 60)
    expect(cat.k).toBeLessThan(0.8)
    swim(cat, 3)
    expect(cat.k).toBeCloseTo(220 / 160, 2)
  })
})

describe('touching her', () => {
  it('knows her body from the water round it, whichever way she faces', () => {
    const cat = make()
    expect(cat.covers({ x: 200, y: 400 })).toBe(true)
    expect(cat.covers({ x: 140, y: 400 })).toBe(true) // her tail
    expect(cat.covers({ x: 200, y: 460 })).toBe(false)
    cat.dir = -1
    expect(cat.covers({ x: 260, y: 400 })).toBe(true)
    expect(cat.covers({ x: 140, y: 400 })).toBe(false)
  })

  it('is never harder to hit than a finger is wide', () => {
    const cat = make({ x: 200, y: 400 }, 40)
    expect(cat.covers({ x: 197, y: 420 })).toBe(true)
  })
})

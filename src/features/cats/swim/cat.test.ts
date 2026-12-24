import { beforeEach, describe, expect, it } from 'vitest'
import { reseed, type Water } from '../math'
import { Cat } from './cat'
import { EDGES } from './edges.fixture'

const water: Water = { left: 0, top: 150, right: 393, bottom: 640 }
const make = (at = { x: 200, y: 400 }, size = 110) => new Cat({ water, size, at })
const swim = (cat: Cat, seconds: number, each?: () => void) => {
  for (let t = 0; t < seconds; t += 1 / 60) { cat.update(1 / 60); each?.() }
}
beforeEach(() => reseed(7))

/** px from the outermost point of her to the nearest side of the glass. */
const room = (cat: Cat) =>
  Math.min(...EDGES.map(([p, part]) => cat.at(p, part).x).flatMap((x) => [x - water.left, water.right - x]))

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

  it.each([110, 146, 200])('shoots from wall to wall in a zoomies, %d px long, and never leaves the picture', (size) => {
    const cat = make(undefined, size)
    cat.play('zoomies')
    const xs: number[] = []
    let turns = 0
    let [dir, out] = [cat.dir, Infinity]
    swim(cat, 4.4, () => {
      xs.push(cat.pos.x)
      if (cat.dir !== dir) [dir, turns] = [cat.dir, turns + 1]
      out = Math.min(out, room(cat))
    })
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(0.75 * (393 - 1.1 * size))
    expect(turns).toBeGreaterThan(0)
    expect(out).toBeGreaterThan(0)
  })

  it('makes room for her tail when she turns at a wall', () => {
    const cat = make({ x: 200, y: 400 }, 146)
    cat.goal = { x: 380, y: 400 }
    swim(cat, 4)
    let [out, was] = [room(cat), cat.pos.x]
    cat.goal = { x: 100, y: 400 }
    swim(cat, 2, () => {
      out = Math.min(out, room(cat))
      expect(Math.abs(cat.pos.x - was)).toBeLessThan(9)
      was = cat.pos.x
    })
    expect(out).toBeGreaterThan(0)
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

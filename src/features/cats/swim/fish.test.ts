import { beforeEach, describe, expect, it } from 'vitest'
import { apply, reseed } from '../math'
import { Cat } from './cat'
import { clearOfHer } from './depth'
import { Fish } from './fish'

const water = { left: 0, top: 150, right: 393, bottom: 640 }
const make = () => {
  const cat = new Cat({ water, size: 110, at: { x: 200, y: 400 } })
  return { cat, fish: new Fish(cat) }
}
const swim = ({ cat, fish }: ReturnType<typeof make>, seconds: number, each?: () => void) => {
  for (let t = 0; t < seconds; t += 1 / 60) { cat.update(1 / 60); fish.update(1 / 60); each?.() }
}
beforeEach(() => reseed(3))

describe('Fred', () => {
  it('starts at her shoulder, a good deal smaller than her', () => {
    const { cat, fish } = make()
    expect(fish.size).toBeLessThan(cat.size * 0.45)
    expect(Math.hypot(fish.pos.x - cat.pos.x, fish.pos.y - cat.pos.y)).toBeLessThan(cat.size * 0.6)
  })

  it('keeps her company wherever she goes', () => {
    const both = make()
    both.cat.goal = { x: 100, y: 480 }
    swim(both, 40, () => { if (both.cat.arrived) both.cat.goal = { x: both.cat.pos.x < 200 ? 300 : 90, y: 420 } })
    expect(Math.hypot(both.fish.pos.x - both.cat.pos.x, both.fish.pos.y - both.cat.pos.y)).toBeLessThan(1.4 * 110)
  })

  it('passes in front of her or behind only where he is clear of her outline', () => {
    const both = make()
    const { cat, fish } = both
    let changes = 0
    let was = fish.depth
    swim(both, 1.5)
    for (const layer of ['front', 'behind', 'front', 'behind'] as const) {
      fish.layer = layer
      swim(both, 2.4, () => {
        if (fish.depth === was) return
        was = fish.depth
        changes++
        const [x, y] = cat.box(fish.pos)
        expect(clearOfHer(x, y)).toBe(true)
      })
    }
    expect(changes).toBeGreaterThan(2)
  })

  it('takes fright away from the finger, and is back before long', () => {
    const both = make()
    const { fish } = both
    swim(both, 1)
    const from = { x: fish.pos.x - 20, y: fish.pos.y + 10 }
    const was = { ...fish.pos }
    fish.startle(from)
    swim(both, 0.5)
    expect(fish.pos.x).toBeGreaterThan(was.x + 10)
    fish.release('ombro')
    swim(both, 5)
    expect(Math.hypot(fish.pos.x - both.cat.pos.x, fish.pos.y - both.cat.pos.y)).toBeLessThan(110)
  })

  it('is knocked about by a bonk and settles', () => {
    const both = make()
    swim(both, 1)
    const width = () => Math.hypot(both.fish.place[0], both.fish.place[1])
    const rest = width()
    both.fish.bonk()
    let most = 0
    swim(both, 0.3, () => { most = Math.max(most, Math.abs(width() / rest - 1)) })
    expect(most).toBeGreaterThan(0.1)
    swim(both, 2)
    expect(width()).toBeCloseTo(rest, 2)
  })

  it('blinks now and then, and never keeps his eyes shut', () => {
    const both = make()
    const lids = { open: 0, half: 0, shut: 0 }
    swim(both, 60, () => { lids[both.fish.lid]++ })
    expect(lids.shut).toBeGreaterThan(0)
    expect(lids.open).toBeGreaterThan(50 * (lids.shut + lids.half) / 10)
  })

  it('turns round with his face to us, never as a sheet of paper', () => {
    const both = make()
    swim(both, 1)
    both.fish.face = -1
    let narrowest = 9
    swim(both, 1, () => { narrowest = Math.min(narrowest, Math.abs(both.fish.strips[0]![0])) })
    expect(narrowest).toBeGreaterThan(0.85)
    expect(apply(both.fish.strips[6]!, [6, 56])[0]).toBeGreaterThan(50)
  })
})

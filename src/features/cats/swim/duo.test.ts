import { beforeEach, describe, expect, it } from 'vitest'
import { reseed, rnd, type P } from '../math'
import { Duo } from './duo'
import { EDGES } from './edges.fixture'

const water = { left: 0, top: 150, right: 393, bottom: 640 }
const target = { x: 200, y: 400 }
const make = (size = 110, place: P | undefined = target) => new Duo({ water, size, target, place })
const run = (duo: Duo, seconds: number, each?: (t: number) => void) => {
  for (let t = 0; t < seconds; t += 1 / 60) { duo.step(1 / 60); each?.(t) }
}
beforeEach(() => reseed(11))

describe('left alone', () => {
  it.each([60, 110, 200])('swims for four minutes at %i px without getting lost', (size) => {
    const duo = make(size)
    const { cat, fish } = duo
    const [modes, off, xs]: [Set<string>, number[], number[]] = [new Set(), [], []]
    run(duo, 240, () => {
      if (![...cat.place, ...fish.place, ...fish.strips.flat()].every(Number.isFinite)) throw new Error('not a number')
      modes.add(cat.mode)
      off.push(Math.abs(cat.pos.y - target.y) / size)
      if (cat.mode !== 'zoomies') xs.push(cat.pos.x)
    })
    expect([...modes].sort()).toEqual(['bat', 'blink', 'float', 'paddle', 'stare', 'zoomies'])
    // how deep she swims says how much was drunk, so she keeps to it
    expect(off.reduce((a, b) => Math.max(a, b))).toBeLessThan(0.55)
    expect(xs.reduce((a, b) => Math.min(a, b))).toBeGreaterThan(water.left - 0.7 * size)
    expect(xs.reduce((a, b) => Math.max(a, b))).toBeLessThan(water.right + 0.7 * size)
  }, 20_000)

  it.each([110, 146, 236])('at %i px nothing of the two leaves the glass, whatever they do and wherever they are touched', (size) => {
    for (const y of [150, 400, 640]) {
      const duo = make(size, { x: 200, y })
      const { cat, fish } = duo
      let [least, t] = [Infinity, 0]
      run(duo, 100, (now) => {
        if (Math.floor(now / 6) > t) {
          t++
          if (t % 3 === 0) duo.tap(cat.pos.x, cat.pos.y)
          else if (t % 3 === 1) duo.tap(rnd(0, 393), rnd(150, 640))
          else duo.tap(fish.pos.x, fish.pos.y)
          if (t % 5 === 0) duo.eat()
        }
        for (const [p, part] of EDGES) {
          const at = cat.at(p, part)
          least = Math.min(least, at.x - water.left, water.right - at.x, at.y - water.top, water.bottom - at.y)
        }
        const half = fish.size * 0.4
        least = Math.min(least, fish.pos.x - half - water.left, water.right - fish.pos.x - half)
      })
      expect(least).toBeGreaterThan(0)
    }
  }, 30_000)

  it('swims in from the side the first time, Fred after her', () => {
    const duo = new Duo({ water, size: 110, target })
    expect(duo.cat.pos.x).toBeLessThan(water.left)
    run(duo, 1.5)
    expect(duo.fish.pos.x).toBeLessThan(duo.cat.pos.x)
    run(duo, 5)
    expect(duo.cat.pos.x).toBeGreaterThan(80)
  })

  it('goes to a new depth when the amount changes', () => {
    const duo = make()
    run(duo, 3)
    duo.set({ water, size: 110, target: { x: 200, y: 540 } })
    run(duo, 6)
    expect(duo.cat.pos.y).toBeGreaterThan(500)
  })

  it.each([90, 110, 146])('at %i px keeps to a half when somebody swims at her level, and changes it now and then', (size) => {
    const tight = { ...water, right: 301 }
    const middle = 150
    const duo = new Duo({ water: tight, size, target, place: { x: 100, y: 400 }, shares: true })
    const { cat } = duo
    let [over, calm, changes, side] = [0, 0, 0, -1]
    run(duo, 240, () => {
      // a zoomies is a zoomies
      if (cat.mode === 'zoomies') return
      calm++
      const now = Math.sign(cat.pos.x - middle)
      if (now !== side && Math.abs(cat.pos.x - middle) > 10) { side = now; changes++ }
      const [nose, tail] = [cat.pos.x + cat.dir * 62 * cat.k, cat.pos.x - cat.dir * 85 * cat.k]
      if ((side < 0 ? Math.max(nose, tail) - middle : middle - Math.min(nose, tail)) > size * 0.3) over++
    })
    expect(over / calm).toBeLessThan(0.2)
    expect(changes).toBeGreaterThan(1)
    expect(changes).toBeLessThan(14)
  }, 20_000)

  it('stays in her half when the amount changes', () => {
    const duo = new Duo({ water: { ...water, right: 301 }, size: 110, target: { x: 100, y: 500 }, place: { x: 230, y: 500 }, shares: true })
    run(duo, 0.5)
    duo.set({ water: { ...water, right: 301 }, size: 110, target: { x: 100, y: 400 }, shares: true })
    run(duo, 4, () => expect(duo.cat.pos.x).toBeGreaterThan(150))
    expect(Math.abs(duo.cat.pos.y - 400)).toBeLessThan(25)
  })

  it.each([400, 480])('a register takes her up to %i first, in a hurry, and there she eats', (y) => {
    const duo = make(90, { x: 200, y: 540 })
    const { cat } = duo
    run(duo, 3)
    // the meal is heard a moment before the new amount
    duo.eat()
    run(duo, 0.1)
    duo.set({ water, size: 90, target: { x: 200, y } })
    run(duo, 3)
    expect(Math.abs(cat.pos.y - y)).toBeLessThan(22)
    const meals: number[] = []
    run(duo, 7, () => { if (cat.mode === 'eat') meals.push(Math.abs(cat.pos.y - y)) })
    expect(meals.length).toBeGreaterThan(20)
    expect(Math.max(...meals)).toBeLessThan(30)
  })
})

describe('a finger on the glass', () => {
  it('on her: she slaps back at it, or bolts', () => {
    const seen = new Set<string>()
    for (let i = 0; i < 8; i++) {
      const duo = make()
      run(duo, 1)
      expect(duo.tap(duo.cat.pos.x, duo.cat.pos.y)).toBe(true)
      run(duo, 1.2, () => seen.add(duo.cat.mode))
    }
    expect(seen).toContain('bat')
    expect(seen).toContain('zoomies')
  })

  it('near her: she stares at the spot, comes and puts a paw on it', () => {
    const duo = make()
    const { cat } = duo
    run(duo, 1)
    const at = { x: 320, y: 470 }
    expect(duo.tap(at.x, at.y)).toBe(false)
    run(duo, 0.4)
    expect(cat.look).toEqual(at)
    let nearest = Infinity
    run(duo, 6, () => {
      if (cat.mode !== 'bat') return
      const paw = cat.at([140, 78], 'pawFN')
      nearest = Math.min(nearest, Math.hypot(paw.x - at.x, paw.y - at.y))
    })
    expect(nearest).toBeLessThan(14)
    run(duo, 12)
    expect(Math.abs(cat.pos.y - target.y)).toBeLessThan(60)
  })

  it('far from her: she only looks', () => {
    const duo = make(60)
    run(duo, 1)
    const { x } = duo.cat.pos
    duo.tap(x > 200 ? 20 : 380, 630)
    run(duo, 0.5)
    expect(duo.cat.look).not.toBeNull()
    expect(duo.cat.mode).not.toBe('bat')
    expect(Math.abs(duo.cat.pos.x - x)).toBeLessThan(20)
  })

  it('gives Fred a fright, half a second late, and then he has forgotten', () => {
    const duo = make()
    const { fish, cat } = duo
    run(duo, 1)
    const was = { ...fish.pos }
    expect(duo.tap(fish.pos.x, fish.pos.y)).toBe(true)
    run(duo, 0.4)
    expect(Math.hypot(fish.pos.x - was.x, fish.pos.y - was.y)).toBeLessThan(6)
    run(duo, 0.6)
    expect(Math.hypot(fish.pos.x - was.x, fish.pos.y - was.y)).toBeGreaterThan(25)
    run(duo, 10)
    expect(Math.hypot(fish.pos.x - cat.pos.x, fish.pos.y - cat.pos.y)).toBeLessThan(160)
  })

  it('does not call her back from the middle of a zoomies', () => {
    const duo = make()
    duo.cat.play('zoomies', 1.5)
    duo.step(1 / 60)
    duo.tap(200, 600)
    run(duo, 0.3)
    expect(duo.cat.mode).toBe('zoomies')
  })

  it('survives a toddler', () => {
    const duo = make()
    for (let i = 0; i < 200; i++) {
      if (rnd() < 0.1) duo.eat()
      else duo.tap(rnd(0, 393), rnd(150, 640))
      run(duo, rnd(0.02, 1.2))
      expect([...duo.cat.place, ...duo.fish.place].every(Number.isFinite)).toBe(true)
    }
  })
})

describe('feeding time', () => {
  it('eats what comes down, and nothing is left over', () => {
    const duo = make()
    run(duo, 1)
    duo.eat()
    const falling = () => duo.crumbs.slots.filter((s) => s.shown > 0).length
    run(duo, 0.5)
    expect(falling()).toBeGreaterThan(2)
    let ate = false
    run(duo, 9, () => { ate ||= duo.cat.mode === 'eat' })
    expect(ate).toBe(true)
    expect(falling()).toBe(0)
  })
})

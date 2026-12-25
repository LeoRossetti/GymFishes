import { describe, expect, it } from 'vitest'
import { newLiquid, runFor, SIZES, sizeOfPour } from './liquid'
import { random } from './swim/random'

const DT = 1 / 60
const [W, SURFACE] = [393, 200]
const open = (seed = 1) => {
  const water = newLiquid(random(seed))
  const run = (seconds: number, each: (t: number) => void = () => {}) => {
    for (let t = 0; t < seconds; t += DT) {
      water.step(DT, W, SURFACE)
      each(t)
    }
  }
  run(0.1)
  return { water, run }
}
const EVERY = [100, 200, 350, 500, 750, 1000, 1500, 2000]

describe('the sizes of a pour', () => {
  it('are eight, each wider than the last', () => {
    expect(EVERY.map((ml) => sizeOfPour(ml))).toEqual([...SIZES])
    for (const [i, s] of SIZES.entries()) if (i) expect(s.wide).toBeGreaterThan(SIZES[i - 1]!.wide * 1.1)
  })

  it('pour equally long up to 600 ml, and longer and longer past that', () => {
    expect(new Set([50, 150, 250, 400, 600].map(runFor)).size).toBe(1)
    const long = [600, 750, 1000, 1500, 2000].map(runFor)
    expect(long).toEqual([...long].sort((a, b) => a - b))
    expect(new Set(long).size).toBe(5)
  })

  it('and the first four are easy to tell apart: in how wide they are, how hard they hit and how much air they take down', () => {
    const [waves, airs] = [[] as number[], [] as number[]]
    for (const ml of EVERY.slice(0, 4)) {
      const { water, run } = open()
      water.pour(ml)
      let [wave, air] = [0, 0]
      run(2, () => {
        wave = Math.max(wave, ...[...water.skin].map(Math.abs))
        air = Math.max(air, water.air().count)
      })
      waves.push(wave)
      airs.push(air)
    }
    for (let i = 1; i < 4; i++) {
      expect(waves[i]!).toBeGreaterThan(waves[i - 1]! * 1.15)
      expect(airs[i]!).toBeGreaterThan(airs[i - 1]! * 1.3)
    }
  })
})

describe('water falling in', () => {
  it.each(EVERY)('%d ml touches the river when it said it would, and not before', (ml) => {
    const { water, run } = open()
    const lands = water.pour(ml)
    let touched = 0
    run(1.5, (t) => { if (!touched && [...water.skin].some((h) => Math.abs(h) > 0.2)) touched = t })
    expect(Math.abs(touched * 1000 - lands)).toBeLessThan(40)
  })

  it.each(EVERY)('%d ml: the skin stays skin, and is flat again soon after', (ml) => {
    const { water, run } = open()
    water.pour(ml)
    let most = 0
    run(7 + runFor(ml), () => (most = Math.max(most, ...[...water.skin].map(Math.abs))))
    expect(most).toBeLessThanOrEqual(48)
    expect(water.still).toBe(true)
    expect(Math.max(...water.skin.map(Math.abs))).toBe(0)
    expect([water.drops().count, water.air().count]).toEqual([0, 0])
  })

  it('is a flat river that costs nothing until something falls in', () => {
    const { water, run } = open()
    run(3)
    expect(water.still).toBe(true)
    water.pour(300)
    expect(water.still).toBe(false)
  })

  it('takes a second one while the first still pours: that one lands and runs out, too', () => {
    const { water, run } = open()
    water.pour(2000)
    run(1.2)
    const lands = water.pour(500)
    let boiled = 0
    run(lands / 1000 + 0.3, () => (boiled = water.boil.on))
    expect(boiled).toBeGreaterThan(0.5)
    run(8)
    expect(water.still).toBe(true)
  })

  it('never asks the painter for more than it has room for', () => {
    const { water, run } = open()
    for (const ml of [2000, 2000, 2000]) {
      water.pour(ml)
      run(0.9, () => {
        for (const { count, data } of [water.drops(), water.air()]) {
          expect(count * 4).toBeLessThanOrEqual(data.length)
          expect(data.every(Number.isFinite)).toBe(true)
        }
      })
    }
  })
})

describe('whoever swims there', () => {
  it('does not rock anybody with the hit of a pour nobody saw the end of', () => {
    const { water, run } = open()
    water.pour(2000)
    run(1)
    water.drain()
    water.pour(100)
    run(DT)
    expect(water.shove(W / 2 + 60, SURFACE + 60)).toEqual({ x: 0, y: 0 })
  })

  it('is rocked by it, the near before the far and more than the far, and comes to rest', () => {
    const { water, run } = open()
    expect(water.shove(100, 400)).toEqual({ x: 0, y: 0 })
    water.pour(1000)
    const felt = { near: 0, far: 0 }
    const when = { near: 0, far: 0 }
    run(4, (t) => {
      for (const [k, x, y] of [['near', 190, 260], ['far', 340, 600]] as const) {
        const by = water.shove(x, y)
        const much = Math.hypot(by.x, by.y)
        if (much > 1 && !when[k]) when[k] = t
        felt[k] = Math.max(felt[k], much)
      }
    })
    expect(when.near).toBeLessThan(when.far)
    expect(felt.near).toBeGreaterThan(felt.far * 1.3)
    expect(felt.near).toBeLessThan(260)
    run(4)
    expect(water.shove(190, 260)).toEqual({ x: 0, y: 0 })
  })
})

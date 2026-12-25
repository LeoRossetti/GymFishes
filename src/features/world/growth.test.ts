import { describe, expect, it } from 'vitest'
import { due, newGrowth, notYet, type Stage } from './growth'

const DT = 1 / 60
const [plant, log, crab] = [{ from: 500 }, { from: 1000 }, { from: 3000, daily: true }]

/** One piece on its own, frame by frame. */
function piece(layer: { from?: number; daily?: boolean }) {
  const growth = newGrowth()
  const stage: Stage = notYet()
  let started = 0
  const live = (drunk: number | undefined, seconds: number, pouring = false, each: () => void = () => {}) => {
    for (let t = 0; t < seconds; t += DT) {
      growth.step(drunk)
      if (growth.piece(stage, layer, { pouring, dt: DT })) started++
      each()
    }
  }
  return { stage, live, started: () => started }
}

describe('when a piece of the river is due', () => {
  it('by what both drank together', () => {
    expect([0, 499, 500, 2000].map((ml) => due(plant, ml))).toEqual([false, false, true, true])
    expect(due({}, 0)).toBe(true)
  })

  it('on every other screen: all of it but what only a day has', () => {
    expect([due(plant), due(log), due(crab)]).toEqual([true, true, false])
  })
})

describe('how it comes', () => {
  it('up out of the ground when the river gets enough, once, in about a second', () => {
    const p = piece(plant)
    p.live(300, 1)
    expect(p.stage.plain).toBe(0)
    let last = 0
    p.live(600, 0.5, false, () => {
      expect(p.stage.up).toBeGreaterThanOrEqual(last)
      last = p.stage.up
    })
    expect(p.stage.up).toBeGreaterThan(0.2)
    expect(p.stage.up).toBeLessThan(0.8)
    p.live(600, 1)
    expect(p.stage).toMatchObject({ up: 1, plain: 1 })
    p.live(900, 1)
    expect(p.started()).toBe(1)
  })

  it('waits for the pour to be over', () => {
    const p = piece(plant)
    p.live(300, 0.5)
    p.live(600, 2, true)
    expect(p.stage.plain).toBe(0)
    p.live(600, 1.5)
    expect(p.stage.up).toBe(1)
  })

  it('still comes up when more is poured before it had its turn', () => {
    const p = piece(plant)
    p.live(300, 0.5)
    p.live(600, 0.5, true)
    p.live(1200, 0.5, true)
    p.live(1200, 0.3)
    expect(p.started()).toBe(1)
    expect(p.stage.up).toBeLessThan(0.6)
  })

  it('is simply there on the first look, and on the way back from another screen', () => {
    const p = piece(plant)
    p.live(800, 1)
    expect(p.stage).toMatchObject({ up: 1, plain: 1 })
    p.live(undefined, 1)
    p.live(800, 1)
    expect(p.started()).toBe(0)
  })

  it('gets to its height even when it was not due for a moment on its way up', () => {
    const p = piece(plant)
    p.live(300, 0.5)
    p.live(600, 0.4)
    p.live(300, 0.2)
    expect(p.stage.plain).toBeGreaterThan(0)
    p.live(600, 2)
    expect(p.stage).toMatchObject({ up: 1, plain: 1 })
  })

  it('fades in, whole, on a screen that shows all of it', () => {
    const p = piece(log)
    p.live(200, 1)
    p.live(undefined, 0.2)
    expect(p.stage.up).toBe(1)
    expect(p.stage.plain).toBeGreaterThan(0.1)
    expect(p.stage.plain).toBeLessThan(0.9)
  })

  it('fades out on a new day or when a register goes, and comes up again after the next one', () => {
    const p = piece(plant)
    p.live(800, 1)
    p.live(0, 0.2)
    expect(p.stage.up).toBe(1)
    expect(p.stage.plain).toBeGreaterThan(0.2)
    p.live(0, 1)
    expect(p.stage.plain).toBe(0)
    p.live(600, 2)
    expect(p.started()).toBe(1)
    expect(p.stage).toMatchObject({ up: 1, plain: 1 })
  })
})

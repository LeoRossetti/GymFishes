import { describe, expect, it } from 'vitest'
import { newPace, paced, RATIOS } from './pace'

const run = (p: ReturnType<typeof newPace>, ms: (ratio: number) => number, frames: number) => {
  for (let i = 0; i < frames; i++) paced(p, ms(p.ratio))
}

describe('the picture gives way before the movement does', () => {
  it('stays sharp while frames are on time, whatever single one is late', () => {
    const p = newPace(3)
    for (let i = 0; i < 40; i++) {
      run(p, () => 16.7, 30)
      paced(p, 120)
    }
    expect(p.ratio).toBe(3)
  })

  it('does not take a burst of work for a slow screen', () => {
    const p = newPace(3)
    const changed = Array.from({ length: 360 }, (_, i) => paced(p, i % 6 ? 16.7 : 120))
    expect(changed).not.toContain(true)
  })

  it('steps down until the frames are on time again, and stays there', () => {
    const p = newPace(3)
    run(p, (ratio) => (ratio > 2 ? 20 + ratio * 4 : 16.7), 900)
    expect(p.ratio).toBe(2)
  })

  it('goes back to sharp when it does not help: low power mode simply shows 30 a second', () => {
    const p = newPace(3)
    run(p, () => 33.3, 1200)
    expect(p.ratio).toBe(3)
  })

  it('never starts above the screen, nor above 3', () => {
    expect(newPace(2).ratio).toBe(2)
    expect(newPace(4).ratio).toBe(3)
    expect(newPace(1).ratio).toBe(1)
    expect(Math.min(...RATIOS)).toBeGreaterThanOrEqual(1)
  })
})

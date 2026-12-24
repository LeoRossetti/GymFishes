import { describe, expect, it } from 'vitest'
import { Pompom } from './pompom'

const run = (pom: Pompom, seconds: number, pace: number, nod = 0) => { for (let t = 0; t < seconds; t += 1 / 60) pom.update(1 / 60, pace, nod) }

describe('the end of a hat', () => {
  it('trails in a sprint, overshoots at the stop, and hangs still again', () => {
    const pom = new Pompom()
    run(pom, 1, 3)
    expect(pom.angle).toBeGreaterThan(15)
    let low = 0
    for (let i = 0; i < 60; i++) { pom.update(1 / 60, 0, 0); low = Math.min(low, pom.angle) }
    expect(low).toBeLessThan(-2)
    run(pom, 4, 0)
    expect(pom.angle).toBeCloseTo(0, 1)
  })

  it('never swings over the face, however far she tips', () => {
    const pom = new Pompom()
    run(pom, 3, 0, 170)
    expect(pom.angle).toBeGreaterThan(-45)
  })
})

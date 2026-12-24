import { describe, expect, it } from 'vitest'
import { apply } from '../math'
import { ninaPose } from './modes'
import { movesOf, STILL } from './pose'
import { worlds } from './rig'
import { nina } from './sheets'
import { turnFrames } from './turn'

const still = worlds(nina.parts, movesOf(STILL))
const at = (u: number) => turnFrames({ skull: u, trunk: u, tail: u }, still)

describe('a turn', () => {
  it('leaves the drawing alone when she swims sideways, her shoulders on the origin', () => {
    for (const m of Object.values(at(1))) expect(m.map((v) => Math.round(v * 1e6) / 1e6 + 0)).toEqual([1, 0, 0, 1, -100, -56])
  })

  it('mirrors her the other way', () => {
    expect(apply(at(-1).skull, [129, 38])[0]).toBeCloseTo(-29)
    expect(apply(at(-1).trunk, [80, 58])[0]).toBeCloseTo(20)
  })

  it('goes round without a jump: what flips, flips on its own middle', () => {
    const [before, after] = [at(0.01), at(-0.01)]
    const gap = (group: 'skull' | 'trunk' | 'tail', x: number, y: number, joint: string) => {
      const p = apply(still[joint]!, [x, y])
      return Math.abs(apply(before[group], p)[0] - apply(after[group], p)[0])
    }
    expect(gap('skull', 129, 38, 'head')).toBeLessThan(3)
    expect(gap('trunk', 80, 58, 'root')).toBeLessThan(3)
    expect(gap('tail', 51, 58, 'tail0')).toBeLessThan(3)
  })

  it('never makes paper of her: a cat has a front', () => {
    for (let u = -1; u <= 1; u += 0.05) {
      const f = at(u)
      expect(Math.abs(f.skull[0])).toBeGreaterThan(0.85)
      expect(Math.abs(f.trunk[0])).toBeGreaterThan(0.3)
      expect(Math.abs(f.FN[0])).toBeGreaterThan(0.55)
    }
    const f = at(0)
    const [near, far] = [apply(f.FN, [107, 60])[0], apply(f.FF, [111, 60])[0]]
    expect(Math.abs(near - far)).toBeGreaterThan(12)
  })

  it('works upside down too', () => {
    const world = worlds(nina.parts, movesOf(ninaPose(2, 'float')))
    for (const m of Object.values(turnFrames({ skull: 0.2, trunk: 0.1, tail: 0 }, world))) expect(m.every(Number.isFinite)).toBe(true)
  })
})

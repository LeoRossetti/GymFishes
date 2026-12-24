import { describe, expect, it } from 'vitest'
import { apply, TAU, type Matrix } from '../math'
import { bend, cut, JOINTS, type Swim } from './bend'

const straight: Swim = { turn: [1, 1, 1, 1, 1, 1, 1], beat: 0, effort: 0, curl: 0 }
const swims: Swim[] = [
  straight,
  { ...straight, beat: 1.1, effort: 1 },
  { ...straight, beat: 4, effort: 0.6, curl: 34 },
  { ...straight, beat: 2, effort: 1, curl: 80 },
  { turn: [-0.6, -0.2, 0.1, 0.4, 0.7, 0.9, 1], beat: 3, effort: 0.8, curl: -20 },
]

describe('Fred on his spine', () => {
  it('is the drawing itself when he hangs still, his middle on the origin', () => {
    for (const m of bend(straight)) {
      const [x, y] = apply(m, [100, 40])
      expect(x).toBeCloseTo(22)
      expect(y).toBeCloseTo(-16)
    }
  })

  it.each(swims)('never comes apart at a joint: %o', (swim) => {
    const frames = bend(swim)
    JOINTS.forEach((x, i) => {
      for (const y of [20, 56, 90]) {
        const [a, b] = [apply(frames[i]!, [x, y]), apply(frames[i + 1]!, [x, y])]
        // the head keeps its width in a turn, so it meets the body only on its own middle line
        expect(a[0]).toBeCloseTo(b[0], 6)
        expect(a[1]).toBeCloseTo(b[1], 6)
      }
    })
  })

  it('beats with the tail, not with the head', () => {
    const at = (beat: number, i: number) => bend({ ...straight, beat, effort: 1 })[i]!
    const reach = (i: number) => {
      const xs = Array.from({ length: 40 }, (_, n) => apply(at((n / 40) * TAU, i), [JOINTS[i - 1]! - 8, 56])[0])
      return Math.max(...xs) - Math.min(...xs)
    }
    expect(at(1, 0)).toEqual(at(4, 0))
    expect(reach(6)).toBeGreaterThan(3 * reach(2))
  })

  it('shows us his face in the middle of a turn, at nearly full width, while the tail still points the old way', () => {
    const width = (m: Matrix) => Math.abs(m[0])
    const mid = bend({ ...straight, turn: [0, 0.3, 0.5, 0.65, 0.8, 0.9, 0.95] })
    expect(width(mid[0]!)).toBeGreaterThan(0.85)
    expect(apply(mid[6]!, [6, 56])[0]).toBeLessThan(-25)
  })
})

describe('cut', () => {
  it('keeps the pieces of a path that touch the strip', () => {
    const d = 'M0 0 L4 0 L4 4 Z M10 0 C12 0 14 4 16 4 Z M30 0 L34 0'
    expect(cut(d, 11, 20)).toBe('M10 0 C12 0 14 4 16 4 Z')
    expect(cut(d, 0, 40)).toBe(d)
    expect(cut(d, 20, 28)).toBe('')
  })
})

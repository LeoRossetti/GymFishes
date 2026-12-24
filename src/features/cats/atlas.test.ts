import { afterEach, describe, expect, it, vi } from 'vitest'
import { boxOf, celOf, newAtlas } from './atlas'
import { stubCanvas } from './canvas.fixture'

afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals() })

describe('the box of a path', () => {
  it('holds its points and the control points of its curves', () => {
    expect(boxOf('M10 20 L-4.5 30 C0 0 50 60.5 12 20 Z')).toEqual([-4.5, 0, 50, 60.5])
  })
  it('follows a line drawn from where the pen is, and a curve with one point that pulls', () => {
    expect(boxOf('M10 20 l5 -8 l-20 0 Z')).toEqual([-5, 12, 15, 20])
    expect(boxOf('M0 0 Q40 -9 20 5')).toEqual([0, -9, 40, 5])
  })
  it('holds a whole arc, also one drawn from where the pen is', () => {
    const [left, top, right, bottom] = boxOf('M10 10 a5 5 0 1 0 10 0 a5 5 0 1 0 -10 0 Z')
    expect(left).toBeLessThanOrEqual(10)
    expect(top).toBeLessThanOrEqual(5)
    expect(right).toBeGreaterThanOrEqual(20)
    expect(bottom).toBeGreaterThanOrEqual(15)
  })
  it('is not blown up by a gentle arc of a huge circle', () => {
    const [left, top, right, bottom] = boxOf('M0 0 A500 500 0 0 1 20 0')
    expect([left, right]).toEqual([0, 20])
    expect(top).toBeGreaterThanOrEqual(-10)
    expect(bottom).toBeLessThanOrEqual(10)
  })
})

describe('the atlas', () => {
  it('gives every piece a place of its own', () => {
    stubCanvas()
    const cels = Array.from({ length: 30 }, (_, i) => ({ cel: celOf([{ layers: [{ d: `M0 0 L${40 + i * 3} ${90 - i * 2} Z`, fill: '#fff' }] }]), scale: 2 }))
    const { canvas, sprites } = newAtlas(cels)
    const all = [...sprites.values()].map(({ at: [x, y], px: [w, h] }) => ({ x, y, w, h }))
    expect(all).toHaveLength(30)
    for (const [i, a] of all.entries()) {
      expect(a.x + a.w).toBeLessThanOrEqual(canvas.width)
      expect(a.y + a.h).toBeLessThanOrEqual(canvas.height)
      for (const b of all.slice(i + 1)) expect(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y).toBe(true)
    }
  })
})

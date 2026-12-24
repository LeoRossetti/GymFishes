import { describe, expect, it } from 'vitest'
import { homeOf, MOUTH, PANORAMA } from '@/features/world/camera'
import { biomeAt, clampScroll, stonesFor } from './panorama'

const SCREEN = 393

describe('the panorama', () => {
  it('is the river, then the sea', () => {
    expect(biomeAt(0, SCREEN)).toBe('rio')
    expect(biomeAt(PANORAMA - SCREEN, SCREEN)).toBe('mar')
  })

  it('changes water when the middle of the screen crosses the mouth of the river', () => {
    expect(biomeAt(MOUTH - SCREEN / 2 - 1, SCREEN)).toBe('rio')
    expect(biomeAt(MOUTH - SCREEN / 2, SCREEN)).toBe('mar')
  })

  it('stays inside while iOS stretches the scroller past an end', () => {
    expect(clampScroll(-40, SCREEN)).toBe(0)
    expect(clampScroll(99_999, SCREEN)).toBe(PANORAMA - SCREEN)
    expect(clampScroll(700, SCREEN)).toBe(700)
  })
})

describe('stonesFor', () => {
  const ids = ['corydora', 'colisa', 'pleco', 'nina'] as const

  it('one stone each, apart, whole inside the river', () => {
    const at = stonesFor(ids, SCREEN).map((s) => s.x)
    expect(at).toHaveLength(4)
    const sorted = [...at].sort((a, b) => a - b)
    sorted.slice(1).forEach((x, i) => expect(x - sorted[i]!).toBeGreaterThan(120))
    expect(sorted[0]).toBeGreaterThan(50)
    expect(sorted[3]).toBeLessThan(MOUTH - 50)
  })

  it.each([375, 393, 430])('on a %d px screen the easiest one is there when the river opens, clear of the plus and the chest', (screen) => {
    const x = stonesFor(ids, screen)[0]!.x - homeOf('rio')
    expect(x).toBeGreaterThan(50)
    expect(x).toBeLessThan(screen / 2 - 70)
  })

  // The chest and the plus stay on the screen while the stones go by.
  it.each([375, 393, 430])('on a %d px screen every one can be brought clear of the plus and the chest', (screen) => {
    for (const { x } of stonesFor(ids, screen)) {
      const scroll = clampScroll(x - screen * 0.24, screen)
      expect(x - scroll).toBeGreaterThan(50)
      expect(x - scroll).toBeLessThan(screen / 2 - 70)
    }
  })

  it('a stone keeps its place and its look when another is earned', () => {
    const all = stonesFor(ids, SCREEN)
    expect(stonesFor(['pleco', 'nina'], SCREEN)).toEqual(all.slice(2))
  })
})

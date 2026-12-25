import { describe, expect, it } from 'vitest'
import { FISH_IDS, habitatOf, isMystery } from '@/features/fish/catalog'
import { MOUTH, PANORAMA } from '@/features/world/camera'
import { biomeAt, clampScroll, firstOf, pageAt, pageOf, PAGES, stonesFor, stopOf, tankOf } from './panorama'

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

describe('the pages', () => {
  it('have every fish once, in its own water', () => {
    expect(PAGES.flat().sort()).toEqual([...FISH_IDS].sort())
    for (const id of FISH_IDS) expect(biomeAt(stopOf(pageOf(id), SCREEN), SCREEN)).toBe(habitatOf(id) === 'fresh' ? 'rio' : 'mar')
  })

  it.each([320, 375, 393, 430])('on a %d px screen lie side by side, none reaching into the next, from one end to the other', (screen) => {
    const stops = PAGES.map((_, i) => stopOf(i, screen))
    expect(stops[0]).toBe(0)
    expect(stops.at(-1)).toBe(PANORAMA - screen)
    stops.slice(1).forEach((x, i) => expect(x - stops[i]!).toBeGreaterThanOrEqual(screen))
    // and none is half river, half sea
    for (const x of stops) expect(x + screen <= MOUTH || x >= MOUTH).toBe(true)
  })

  it('knows the page in front, also half-way through a swipe', () => {
    PAGES.forEach((_, i) => expect(pageAt(stopOf(i, SCREEN), SCREEN)).toBe(i))
    expect(pageAt(stopOf(1, SCREEN) + 200, SCREEN)).toBe(1)
    expect(pageAt(stopOf(2, SCREEN) - 200, SCREEN)).toBe(2)
    expect([firstOf('rio'), firstOf('mar')]).toEqual([0, 3])
  })

  it('give each fish the screen it is on, above the chest', () => {
    const left = stopOf(4, SCREEN)
    expect(tankOf('tuna', SCREEN)).toEqual({ left, right: left + SCREEN, lift: 68 })
  })
})

describe('stonesFor', () => {
  const ids = ['corydora', 'colisa', 'pleco', 'pirarara', 'nina'] as const

  it.each([375, 393, 430])('on a %d px screen each lies whole on the page of its fish, apart from the others, clear of the plus and the chest', (screen) => {
    const stones = stonesFor(ids, screen)
    expect(stones.map((s) => s.id)).toEqual(FISH_IDS.filter(isMystery))
    for (const { id, x, up } of stones) {
      const at = x - stopOf(pageOf(id), screen)
      expect(at).toBeGreaterThan(46)
      expect(at).toBeLessThan(screen - 46)
      // on the shore in front only the corner left of the plus is free
      if (up < 40) expect(at).toBeLessThan(screen / 2 - 70)
    }
    for (const a of stones) for (const b of stones) if (a !== b) expect(Math.hypot(a.x - b.x, a.up - b.up)).toBeGreaterThan(90)
  })

  it('a stone keeps its place when another is earned', () => {
    const all = stonesFor(ids, SCREEN)
    expect(stonesFor(['pleco', 'nina'], SCREEN)).toEqual(all.filter((s) => s.id === 'pleco' || s.id === 'nina'))
  })
})

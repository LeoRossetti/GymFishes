import { describe, expect, it } from 'vitest'
import { RAIL } from './marks'
import { insideOf, pressOf, waterOf } from './Nina'
import type { Shot, Swimmer } from './shot'
import { squeezeOf } from './squeeze'

const nina: Swimmer = { key: 'me', fish: 'nina', ml: 1000 }
const hoje: Shot = { biome: 'rio', top: 210, bottom: 640, fullMl: 2000, cast: [nina] }

describe('the water Nina gets', () => {
  it('is the free water of the screen, and her height is what was drunk', () => {
    const at = (ml: number) => waterOf(hoje, { ...nina, ml }, 393).target.y
    expect(waterOf(hoje, nina, 393).water).toEqual({ left: 6, top: 210, right: 387, bottom: 640 })
    expect(at(2000)).toBeLessThan(at(1000))
    expect(at(1000)).toBeLessThan(at(0))
  })

  it('keeps her whole, with Fred, at both ends', () => {
    for (const ml of [0, 2000]) {
      const { size, target } = waterOf(hoje, { ...nina, ml }, 393)
      expect(target.y - size * 0.4).toBeGreaterThanOrEqual(210)
      expect(target.y + size * 0.4).toBeLessThanOrEqual(640)
      expect(size * 1.4).toBeLessThan(393)
    }
  })

  it('ends before the numbers of the thermometer', () => {
    const { water, target } = waterOf({ ...hoje, scale: true }, nina, 393)
    expect(water.right).toBe(393 - RAIL - 8)
    expect(Math.abs(target.x - (water.left + water.right) / 2)).toBeLessThan(2)
  })

  it('always has a size, however little water there is', () => {
    const tank = { left: 0, right: 393, lift: 68 }
    for (const bottom of [0, 100, 160, 200, 260]) {
      expect(waterOf({ ...hoje, top: 100, bottom, scroll: 0, scale: false, cast: [{ ...nina, ml: null, tank }] }, { ...nina, ml: null, tank }, 393).size).toBeGreaterThanOrEqual(40)
      expect(waterOf({ ...hoje, top: 100, bottom }, nina, 393).size).toBeGreaterThanOrEqual(40)
    }
  })

  it('leans away from another Nina at the same amount, and only then', () => {
    const y = (one: number, two: number) => {
      const cast: Swimmer[] = [{ ...nina, ml: one }, { key: 'ana', fish: 'nina', ml: two }]
      return cast.map((s) => waterOf({ ...hoje, cast }, s, 393).target.y) as [number, number]
    }
    const [up, down] = y(1000, 1000)
    expect(down - up).toBeCloseTo(40, 0)
    const [low, high] = y(1000, 1100)
    expect(low - high).toBeGreaterThan(40)
    expect(y(0, 2000)[0]).toBe(waterOf({ ...hoje, cast: [{ ...nina, ml: 0 }] }, { ...nina, ml: 0 }, 393).target.y)
    // a betta makes room for her by itself
    const betta: Swimmer = { key: 'ana', fish: 'betta', ml: 1000 }
    expect(waterOf({ ...hoje, cast: [nina, betta] }, nina, 393).target.y).toBe(waterOf(hoje, nina, 393).target.y)
  })

  it('shares the water with a fish at her level, unless that one never stops', () => {
    const shares = (o: Partial<Swimmer>, shot: Partial<Shot> = {}) => waterOf({ ...hoje, scale: true, cast: [nina, { key: 'ana', fish: 'colisa', ml: 1000, ...o }], ...shot }, nina, 393).shares
    expect(shares({})).toBe(true)
    expect(shares({ ml: 1250 })).toBe(true)
    expect(shares({ ml: 2000 })).toBe(false)
    expect(shares({ fish: 'tuna' })).toBe(false)
    expect(shares({ fish: 'nina' })).toBe(false)
    expect(shares({ ml: null }, { scroll: 0 })).toBe(false)
    expect(waterOf(hoje, nina, 393).shares).toBe(false)
  })

  it('shows where she would land inside the water, wherever she is just now', () => {
    const area = { top: 210, bottom: 640 }
    expect(insideOf(400, -60, 50, area)).toBe(0)
    expect(insideOf(270, -60, 50, area)).toBe(50)
    expect(insideOf(560, 60, 50, area)).toBe(-30)
  })

  it('stands beside the other fish when nothing moves', () => {
    const at = (cast: Swimmer[]) => waterOf({ ...hoje, cast }, nina, 393).target.x
    const ana: Swimmer = { key: 'ana', fish: 'betta', ml: 1000 }
    expect(at([nina, ana])).toBeLessThan(393 * 0.4)
    expect(at([ana, nina, { ...nina, key: 'pouso', ghost: 'me' }])).toBeGreaterThan(393 * 0.6)
  })

  it('is her page in the Aquário, and the screen again when she comes to the glass', () => {
    const tank = { left: 1107, right: 1500, lift: 68 }
    const wide = { ...hoje, scroll: 1107 }
    expect(waterOf(wide, { ...nina, ml: null, tank }, 393)).toMatchObject({ page: 1107, water: { left: 6, right: 387, bottom: 572 }, target: { x: 196.5 } })
    expect(waterOf(wide, { ...nina, size: 250, tank }, 393)).toMatchObject({ page: null, size: 250, water: { left: 6, right: 387, bottom: 640 } })
  })

  it('takes the size a screen gives, unless the water is too small for it', () => {
    expect(waterOf(hoje, { ...nina, size: 110 }, 393).size).toBe(110)
    expect(waterOf({ ...hoje, bottom: 300 }, { ...nina, size: 250 }, 393).size).toBeLessThan(110)
  })
})

describe('Nina while the shore is pulled up', () => {
  it('goes up with the river, whole, and is back as she was', () => {
    for (const ml of [0, 1000, 2000])
      for (const lift of [0, 60, 200, 310]) {
        const swimmer = { ...nina, ml }
        const { size, target } = waterOf(hoje, swimmer, 393)
        const p = pressOf(squeezeOf(hoje, lift), swimmer, size, target)
        if (!lift) expect(p).toEqual({ k: 1, ...target })
        expect(p.y - size * p.k * 0.4).toBeGreaterThanOrEqual(210)
        expect(p.y + size * p.k * 0.4).toBeLessThanOrEqual(640 - lift)
      }
  })
})

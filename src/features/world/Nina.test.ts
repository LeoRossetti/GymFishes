import { describe, expect, it } from 'vitest'
import { RAIL } from './marks'
import { waterOf } from './Nina'
import type { Shot, Swimmer } from './shot'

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

import { describe, expect, it } from 'vitest'
import { waterOf } from './Nina'
import type { Shot, Swimmer } from './shot'

const nina: Swimmer = { key: 'me', fish: 'nina', ml: 1000 }
const hoje: Shot = { biome: 'rio', top: 210, bottom: 640, floorMl: 2000, cast: [nina] }

describe('the water Nina gets', () => {
  it('is the free water of the screen, and her depth is what was drunk', () => {
    const at = (ml: number) => waterOf(hoje, { ...nina, ml }, 393).target.y
    expect(waterOf(hoje, nina, 393).water).toEqual({ left: 0, top: 210, right: 393, bottom: 640 })
    expect(at(2000)).toBeGreaterThan(at(1000))
    expect(at(1000)).toBeGreaterThan(at(0))
  })

  it('keeps her whole, with Fred, at both ends', () => {
    for (const ml of [0, 2000]) {
      const { size, target } = waterOf(hoje, { ...nina, ml }, 393)
      expect(target.y - size * 0.4).toBeGreaterThanOrEqual(210)
      expect(target.y + size * 0.4).toBeLessThanOrEqual(640)
      expect(size * 1.4).toBeLessThan(393)
    }
  })

  it('is a corner of the river in the Aquário, and the screen again when she comes to the glass', () => {
    const wide = { ...hoje, scroll: 900 }
    expect(waterOf(wide, { ...nina, ml: null }, 393)).toMatchObject({ roams: true, water: { left: 300, right: 960 } })
    expect(waterOf(wide, { ...nina, size: 250 }, 393)).toMatchObject({ roams: false, size: 250, water: { left: 0, right: 393 } })
  })

  it('takes the size a screen gives, unless the water is too small for it', () => {
    expect(waterOf(hoje, { ...nina, size: 110 }, 393).size).toBe(110)
    expect(waterOf({ ...hoje, bottom: 300 }, { ...nina, size: 250 }, 393).size).toBeLessThan(110)
  })
})

import { describe, expect, it } from 'vitest'
import { backdropOf, type Layer } from '.'
import { CHEST, chestSvg, lidAt } from './chest'
import { STONES } from './stone'

const both = ['rio', 'mar'] as const
/** The phones it is made for, narrow to wide. */
const SCREENS = [375, 393, 430]

/** Parses, is as large as it says, and every number in it is one. */
function sound(svg: string, width: number, height: number): void {
  const doc = new DOMParser().parseFromString(svg, 'image/svg+xml')
  expect(doc.querySelector('parsererror')).toBeNull()
  const root = doc.documentElement
  expect([root.tagName, root.getAttribute('width'), root.getAttribute('height')]).toEqual(['svg', String(width), String(height)])
  expect(svg).not.toMatch(/NaN|undefined|Infinity/)
  const ids = [...doc.querySelectorAll('[id]')].map((e) => e.id)
  expect(new Set(ids).size).toBe(ids.length)
  for (const [, id] of svg.matchAll(/url\(#([^)]+)\)/g)) expect(ids).toContain(id)
}

const left = (l: Layer, scroll: number) => l.x - scroll * l.parallax

describe.each(both)('the scenery of %s', (biome) => {
  const { width, home, layers } = backdropOf(biome)

  it('is made of sound drawings', () => {
    expect(new Set(layers.map((l) => l.id)).size).toBe(layers.length)
    for (const l of layers) sound(l.svg, l.width, l.height)
  })

  it('stands at home on every phone, without a leaf in the way of the numbers', () => {
    for (const screen of SCREENS) {
      expect(home + screen).toBeLessThanOrEqual(width)
      const floating = layers.filter((l) => l.anchor === 'surface' && left(l, home) < screen && left(l, home) + l.width > 0)
      expect(floating.map((l) => l.id)).toEqual([])
    }
  })

  it('never shows more than 12 planes at once', () => {
    for (const screen of SCREENS)
      for (let scroll = 0; scroll <= width - screen; scroll += 10)
        expect(layers.filter((l) => left(l, scroll) < screen && left(l, scroll) + l.width > 0).length).toBeLessThanOrEqual(12)
  })

  it('has far planes and ground from one end of its water to the other', () => {
    const wide = layers.filter((l) => l.soft || /-(chao|areia)$/.test(l.id))
    expect(wide.length).toBeGreaterThanOrEqual(3)
    for (const l of wide)
      for (const screen of SCREENS) {
        expect(left(l, 0), l.id).toBeLessThanOrEqual(0)
        // the sea's ground and its nearer pillars end at the lip of the reef: past it there is only blue
        if (!/areia|mar-meio/.test(l.id)) expect(left(l, width - screen) + l.width, l.id).toBeGreaterThanOrEqual(screen)
      }
  })

  it('goes back to front, and what fills the water is taller than a phone', () => {
    const near = layers.map((l) => l.parallax)
    expect(near).toEqual([...near].sort((a, b) => a - b))
    for (const l of layers) if (l.anchor === 'fill') expect(l.height, l.id).toBeGreaterThanOrEqual(900)
  })
})

describe('the chest', () => {
  it('is sound shut, half open and open', () => {
    for (const open of [0, 0.4, 1, true, false]) sound(chestSvg(open), CHEST.width, CHEST.height)
    expect(chestSvg(true)).toBe(chestSvg(1))
  })

  it('turns its lid on a hinge inside its own box', () => {
    for (const [x, y] of [CHEST.hinge, CHEST.mouth]) {
      expect(x > 0 && x < CHEST.width && y > 0 && y < CHEST.height).toBe(true)
    }
    expect(lidAt(0)).toEqual({ lid: expect.any(String), inside: null })
    expect(lidAt(1).inside).not.toBeNull()
  })
})

describe('the stones', () => {
  it('have room for a "?" on a face of their own', () => {
    for (const s of STONES) {
      sound(s.svg, s.width, s.height)
      const [x, y] = s.face
      expect(Math.min(x, s.width - x, y, s.height - y), s.id).toBeGreaterThan(24)
    }
    expect(new Set(STONES.map((s) => s.biome))).toEqual(new Set(both))
  })
})

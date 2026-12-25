import { describe, expect, it } from 'vitest'
import { backdropOf, type Layer } from '.'
import { CHEST, chestSvg, lidAt } from './chest'
import { STONES } from './stone'

const both = ['rio', 'mar'] as const
/** The phones it is made for, narrow to wide. */
const SCREENS = [375, 393, 430]

/** Parses, has the proportions of the box it is put in, and every number in it is one. */
function sound(svg: string, width: number, height: number): void {
  const doc = new DOMParser().parseFromString(svg, 'image/svg+xml')
  expect(doc.querySelector('parsererror')).toBeNull()
  const root = doc.documentElement
  const [w, h] = [Number(root.getAttribute('width')), Number(root.getAttribute('height'))]
  expect(root.tagName).toBe('svg')
  expect(Math.abs((w * height) / (h * width) - 1)).toBeLessThan(0.01)
  expect(svg).not.toMatch(/NaN|undefined|Infinity/)
  const ids = [...doc.querySelectorAll('[id]')].map((e) => e.id)
  expect(new Set(ids).size).toBe(ids.length)
  for (const [, id] of svg.matchAll(/url\(#([^)]+)\)/g)) expect(ids).toContain(id)
}

const left = (l: Layer, scroll: number) => l.x - scroll * l.parallax
const inSight = (l: Layer, scroll: number, screen: number) => left(l, scroll) < screen && left(l, scroll) + l.width > 0

describe.each(both)('the scenery of %s', (biome) => {
  const { width, home, layers } = backdropOf(biome)
  /** What every screen but Hoje shows. */
  const always = layers.filter((l) => !l.daily)

  it('is made of sound drawings', () => {
    expect(new Set(layers.map((l) => l.id)).size).toBe(layers.length)
    for (const l of layers) sound(l.svg, l.width, l.height)
  })

  it('stands at home on every phone, without a leaf in the way of the numbers', () => {
    for (const screen of SCREENS) {
      expect(home + screen).toBeLessThanOrEqual(width)
      const floating = always.filter((l) => l.anchor === 'surface' && inSight(l, home, screen))
      expect(floating.map((l) => l.id)).toEqual([])
    }
  })

  it('never shows more than 12 planes at once', () => {
    for (const screen of SCREENS)
      for (let scroll = 0; scroll <= width - screen; scroll += 10)
        expect(always.filter((l) => inSight(l, scroll, screen)).length).toBeLessThanOrEqual(12)
  })

  it('on a day, has something new in sight for each half litre up to 3 L, and most of it stands on the ground', () => {
    const steps = [500, 1000, 1500, 2000, 2500, 3000]
    for (const screen of SCREENS)
      for (const ml of steps) {
        // enough of it to be noticed
        const news = layers.filter((l) => l.from === ml && Math.min(screen, left(l, home) + l.width) - Math.max(0, left(l, home)) > 24)
        expect(news.map((l) => l.id), `${ml} ml at ${screen} px`).not.toEqual([])
      }
    expect(new Set(layers.map((l) => l.from ?? 0))).toEqual(new Set([0, ...steps]))
  })

  it('on a full day, is light enough for a phone and leaves the thermometer alone', () => {
    for (const screen of SCREENS) {
      const there = layers.filter((l) => inSight(l, home, screen))
      // the animals are a few hundred px each
      expect(there.filter((l) => !l.roam).length).toBeLessThanOrEqual(12)
      for (const l of there) if (l.anchor === 'surface') expect(left(l, home) + l.width, l.id).toBeLessThan(screen - 72)
    }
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

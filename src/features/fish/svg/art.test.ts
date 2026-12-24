import { beforeAll, describe, expect, it } from 'vitest'
import { FISH_IDS } from '../catalog'
import { coloursOf, variantOf } from '../colours'
import { artNow, DRAWINGS, isDrawn, loadArt, onArt, preloadArt } from '.'
import type { FishArt } from './types'

const DRAWN = FISH_IDS.filter(isDrawn)

describe('loading the art', () => {
  // first, while nothing is loaded yet
  it('has nothing until a fish is asked for, then keeps it and says so', async () => {
    expect(artNow('betta')).toBeUndefined()
    let news = 0
    const quiet = onArt(() => news++)
    const art = await loadArt('betta')
    expect(news).toBe(1)
    expect(artNow('betta')).toBe(art)
    expect(await loadArt('betta')).toBe(art)
    expect(news).toBe(1)
    quiet()
    await loadArt('neon')
    expect(news).toBe(1)
    expect(artNow('pirarucu')).toBeUndefined()
  })

  it('builds a colour once, and draws the default for one it does not have', async () => {
    const blue = await loadArt('guppy', 'azul')
    expect(artNow('guppy', 'azul')).toBe(blue)
    expect(await loadArt('guppy', 'azul')).toBe(blue)
    expect(blue).not.toEqual(await loadArt('guppy'))
    expect(await loadArt('guppy', 'roxo')).toBe(await loadArt('guppy'))
    expect(await loadArt('guppy', 'cobra')).toBe(await loadArt('guppy'))
  })
})

describe('the art', () => {
  beforeAll(() => preloadArt())

  const drawn = (): [string, FishArt][] =>
    DRAWN.flatMap((fish) => {
      const colours = coloursOf(fish).map((c) => c.id)
      return (colours.length ? colours : [undefined]).map((colour): [string, FishArt] => {
        const art = artNow(fish, colour)
        if (!art) throw new Error(`no art for ${variantOf(fish, colour)}`)
        return [variantOf(fish, colour), art]
      })
    })

  it('is there for every fish in every colour, no two alike', async () => {
    await Promise.all(DRAWN.flatMap((fish) => coloursOf(fish).map((c) => loadArt(fish, c.id))))
    const all = drawn()
    expect(all).toHaveLength(21 + 7 * 3)
    expect(new Set(all.map(([, art]) => JSON.stringify(art))).size).toBe(all.length)
    for (const [name, art] of all) {
      expect(art.body, name).toMatch(/^M/)
      expect(art.tail.length, name).toBeGreaterThan(0)
      expect(art.layers.length, name).toBeGreaterThan(0)
      expect(art.eyes.length, name).toBeGreaterThan(0)
      expect(art.fins.some((f) => f.name === 'pectoral'), name).toBe(true)
    }
  })

  it('stays inside the 160×100 box, but for what the body clips', () => {
    for (const [name, art] of drawn()) {
      const layers = [...art.tail, ...art.layers, ...art.fins.flatMap((f) => f.layers)].filter((l) => !l.clip)
      // absolute commands only: the numbers of a relative one are steps, not places
      const places = [art.body, ...layers.map((l) => l.d)].flatMap((d) => d.match(/[A-Z][^A-Za-z]*/g) ?? [])
      const at = places.flatMap((p) => p.match(/-?\d*\.?\d+/g) ?? []).map(Number)
      expect(Math.min(...at), name).toBeGreaterThanOrEqual(-8)
      expect(Math.max(...at), name).toBeLessThanOrEqual(166)
    }
  })

  it('has a rigid head and fins that join the body inside the box', () => {
    for (const [name, art] of drawn()) {
      expect(art.headEnd, name).toBeGreaterThan(art.tailPivot[0])
      expect(art.headEnd, name).toBeLessThan(160)
      for (const { pivot } of art.fins) {
        expect(pivot[0], name).toBeGreaterThan(0)
        expect(pivot[0], name).toBeLessThan(160)
      }
    }
  })

  it('offers exactly the colours the catalog names, the default first', async () => {
    for (const fish of DRAWN) {
      const { art, colours = [] } = await DRAWINGS[fish]()
      expect(colours.map(({ id, name }) => ({ id, name })), fish).toEqual(coloursOf(fish))
      if (colours[0]) expect(colours[0].art(), fish).toEqual(art)
    }
  })
})

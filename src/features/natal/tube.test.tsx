import { afterEach, describe, expect, it, vi } from 'vitest'
import { render } from '@testing-library/react'
import { buildScene } from '@/features/aquarium/scene'
import { TUBE_STYLE_KEY } from '@/features/aquarium/tubeStyle'
import { MemberTube } from '@/screens/hoje/MemberTube'
import { pinToday } from './natal.fixture'
import { TUBE_STRAND } from './strand'

const START = { fill: '#1CB0F6', hi: '#62CDFF' }
const scene = (habitat: 'fresh' | 'salt', ml: number, natal: boolean, prefix = 't') =>
  buildScene(habitat, ml, 2000, START, prefix, natal)
const piecesIn = (s: string) => [...s.matchAll(/data-piece="(natal-[\w-]+)"/g)].map((m) => m[1])
const idsIn = (s: string) => [...s.matchAll(/ id="([^"]*)"/g)].map((m) => m[1] ?? '')

const base = { name: 'Ana', isSelf: false, accent: 'pink', scaleMl: 2000 }
const tube = (fishVariant: string, totalMl: number) =>
  render(<MemberTube {...base} fishVariant={fishVariant} totalMl={totalMl} />).container
const lightsIn = (root: ParentNode) => [...root.querySelectorAll('[data-natal="luzes"]')]

afterEach(() => {
  vi.useRealTimers()
  localStorage.clear()
})

describe('the Christmas pieces of a tube', () => {
  it.each([
    ['fresh', 500, []],
    ['fresh', 667, ['natal-rock-snow']],
    ['fresh', 1000, ['natal-rock-snow', 'natal-pine', 'natal-log-snow']],
    ['fresh', 2000, ['natal-rock-snow', 'natal-pine', 'natal-log-snow', 'natal-gift', 'natal-crab-hat', 'natal-root-lights']],
    ['salt', 500, []],
    ['salt', 667, ['natal-gift']],
    ['salt', 1000, ['natal-gift', 'natal-coral-tree']],
    ['salt', 2000, ['natal-gift', 'natal-coral-tree', 'natal-wreath', 'natal-seahorse-hat']],
  ] as const)('%s at %i ml', (habitat, ml, names) => {
    expect(piecesIn(scene(habitat, ml, true).scene)).toEqual(names)
  })

  it.each(['fresh', 'salt'] as const)('only add to the %s scene, and are gone when the event is off', (habitat) => {
    const off = scene(habitat, 2000, false)
    const on = scene(habitat, 2000, true)
    expect(piecesIn(off.scene + off.air)).toEqual([])
    expect(on.scene.startsWith(off.scene)).toBe(true)
    expect(on.bubbles).toBe(off.bubbles)
    // asked again with the event off, the memo must not answer with the Christmas scene
    expect(scene(habitat, 2000, false)).toBe(off)
  })

  it.each(['fresh', 'salt'] as const)('draw valid markup with ids of their own (%s)', (habitat) => {
    const a = scene(habitat, 2000, true, 'a')
    const b = scene(habitat, 2000, true, 'b')
    expect(a.scene + a.air).not.toMatch(/NaN|undefined/)
    const ids = idsIn(a.scene + a.air)
    expect(new Set(ids).size).toBe(ids.length)
    expect(ids.filter((id) => idsIn(b.scene + b.air).includes(id))).toEqual([])
  })
})

describe('the lights of a tube', () => {
  it('hang in an empty tube in December', () => {
    pinToday('natal')
    expect(lightsIn(tube('betta', 0)).length).toBeGreaterThan(0)
  })

  it.each(['betta', 'clownfish'])('and every piece paint behind the fish (%s)', (fish) => {
    pinToday('natal')
    const root = tube(fish, 2000)
    const swimmer = root.querySelector('svg[data-fish]')
    const decor = [...lightsIn(root), ...root.querySelectorAll('.natal-brilho, [data-piece^="natal-"]')]
    expect(swimmer).not.toBeNull()
    expect(decor.length).toBeGreaterThan(4)
    for (const el of decor) {
      expect(swimmer!.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_PRECEDING).toBeTruthy()
    }
  })

  it('leave the middle of the tube clear, where a full tube holds its fish', () => {
    for (const bulb of TUBE_STRAND.bulbs) expect(bulb.x < 48 || bulb.x > 108).toBe(true)
  })

  it('are gone in January, empty or full', () => {
    pinToday('janeiro')
    for (const ml of [0, 2000]) {
      expect(tube('betta', ml).querySelector('[data-natal], .natal-brilho, [data-piece^="natal-"]')).toBeNull()
    }
  })

  it('stay out of a tube set to plain water', () => {
    pinToday('natal')
    localStorage.setItem(TUBE_STYLE_KEY, 'agua')
    expect(lightsIn(tube('betta', 2000))).toEqual([])
  })
})

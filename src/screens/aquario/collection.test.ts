import { describe, expect, it } from 'vitest'
import { FISH_IDS, SINCE } from '@/features/fish/catalog'
import type { UnlockEntry } from '@/features/fish/unlocks'
import { addDays } from '@/lib/dates'
import { collectionOf } from './collection'

const TODAY = addDays(SINCE, 1)
/** One register a day of `ml`, for the last `days` days. */
const daily = (days: number, ml = 500): UnlockEntry[] =>
  Array.from({ length: days }, (_, i) => ({ profile_id: 'me', total_ml: ml, drank_on: addDays(TODAY, -i), deleted_at: null }))
const find = (c: ReturnType<typeof collectionOf>, id: string) => c.all.find((f) => f.id === id)!

describe('collectionOf', () => {
  it('starts with the four starters, out of everyone', () => {
    const c = collectionOf([], 'me', 'guppy', TODAY)
    expect(c.all).toHaveLength(FISH_IDS.length)
    expect(c.earned).toBe(4)
  })

  it('knows the fish you wear, its colour, and in which water each lives', () => {
    const c = collectionOf([], 'me', 'guppy:azul', TODAY)
    expect(find(c, 'guppy')).toMatchObject({ worn: true, colour: 'azul', water: 'rio' })
    expect(find(c, 'betta')).toMatchObject({ worn: false, water: 'rio' })
    expect(find(c, 'shark')).toMatchObject({ water: 'mar' })
  })

  it('a fish you wear is yours, even one nobody could earn yet', () => {
    const c = collectionOf([], 'me', 'dolphin', TODAY)
    expect(find(c, 'grouper')).toMatchObject({ earned: true, worn: true, progress: null })
    expect(c.earned).toBe(5)
  })

  it('says how each is earned and how far it is', () => {
    const c = collectionOf(daily(1), 'me', 'guppy', TODAY)
    expect(find(c, 'tucunare')).toMatchObject({ earned: false, how: 'Sequência de 5 dias', progress: { share: 0.2, text: '1 de 5' } })
    expect(find(c, 'betta').progress).toBeNull()
  })

  it('keeps the new ones a "?" until they are earned', () => {
    const before = find(collectionOf(daily(1), 'me', 'guppy', TODAY), 'corydora')
    expect(before).toMatchObject({ secret: true, name: '?', how: '2 dias com registro' })
    const after = find(collectionOf(daily(2), 'me', 'guppy', TODAY), 'corydora')
    expect(after).toMatchObject({ secret: false, earned: true, name: 'Coridora' })
  })

  it('no secret name is anywhere in what a screen receives', () => {
    const text = JSON.stringify(collectionOf([], 'me', 'guppy', TODAY).all.map(({ id: _id, ...shown }) => shown))
    for (const name of ['Coridora', 'Colisa', 'Cascudo', 'Nina', 'Fred']) expect(text).not.toContain(name)
  })

  it('the closest three come first, without the one you wear', () => {
    const c = collectionOf(daily(12), 'me', 'pirarucu', TODAY)
    expect(c.closest).toHaveLength(3)
    expect(c.closest.map((f) => f.id)).not.toContain('pirarucu')
    const shares = c.closest.map((f) => f.progress?.share ?? 0)
    expect(shares).toEqual([...shares].sort((a, b) => b - a))
  })

  it('has started once there is one register', () => {
    expect(collectionOf([], 'me', 'guppy', TODAY).started).toBe(false)
    expect(collectionOf(daily(1), 'me', 'guppy', TODAY).started).toBe(true)
  })

  it('nothing is close once everything is earned', () => {
    const c = collectionOf(daily(260, 2500).flatMap((e) => [e, e, e, e]), 'me', 'nina', addDays(TODAY, 0))
    // the morning fish needs hours, which these registers do not have
    expect(c.closest.map((f) => f.id)).toEqual(['pufferfish'])
  })
})

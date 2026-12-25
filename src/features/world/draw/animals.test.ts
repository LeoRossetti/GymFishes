import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { FishId } from '@/features/fish/catalog'
import { newAnimals } from './animals'
import type { Gl } from './gl'

/** ms, moved on by whatever is made. */
let clock = 0
/** What was finished, in order. */
const made: string[] = []
const freed: string[] = []
vi.mock('@/features/fish/svg', () => ({ isDrawn: () => true, loadArt: (fish: string) => Promise.resolve({ fish }) }))
vi.mock('./eyes', () => ({ withEye: (art: unknown) => art }))
vi.mock('../swim/species', () => ({ speciesOf: () => ({}) }))
vi.mock('./animal', () => ({
  // five pieces of 2 ms each
  *makeShape(_g: unknown, { fish }: { fish: string }) {
    for (let i = 0; i < 5; i++) {
      clock += 2
      yield
    }
    made.push(fish)
    return { fish }
  },
  animalOf: ([shape]: { fish: string }[]) => shape,
  freeAnimal: (_g: unknown, { fish }: { fish: string }) => freed.push(fish),
  freeShapes: () => {},
}))

beforeEach(() => {
  clock = 0
  made.length = freed.length = 0
  vi.spyOn(performance, 'now').mockImplementation(() => clock)
})
afterEach(() => void vi.restoreAllMocks())

const arrive = () => new Promise((done) => setTimeout(done, 0))
/** Everybody who is asked for, with how far out of view each is. */
async function water(wanted: readonly (readonly [FishId, number])[]) {
  const arrived = vi.fn()
  const animals = newAnimals({} as Gl, arrived)
  const ask = (now = 0) => wanted.map(([fish, away]) => animals.get(fish, undefined, 2, now, away))
  ask()
  await arrive()
  return { animals, ask, arrived }
}

it('makes a drawing a little at a time: no frame waits for a whole one', async () => {
  const { animals, ask } = await water([['guppy', 0]])
  const frames: number[] = []
  while (made.length === 0) {
    const from = clock
    expect(animals.build(0, 4)).toBe(true)
    frames.push(clock - from)
  }
  expect(Math.max(...frames)).toBeLessThanOrEqual(4)
  expect(frames.length).toBeGreaterThan(1)
  expect(ask()[0]).toBeTruthy()
  expect(animals.build(0, 4)).toBe(false)
})

it('begins with the ones in view, then those nearest to it', async () => {
  const { animals } = await water([['whale', 2100], ['tuna', 1500], ['guppy', 0], ['betta', 0], ['colisa', 160]])
  while (animals.build(0, 4));
  expect(made).toEqual(['guppy', 'betta', 'colisa', 'tuna', 'whale'])
})

it('finishes the one at hand before it turns to another that came into view', async () => {
  const { animals } = await water([['tuna', 1500], ['whale', 2100]])
  animals.build(0, 4)
  animals.get('whale', undefined, 2, 0, 0)
  while (animals.build(0, 4));
  expect(made).toEqual(['tuna', 'whale'])
})

it('has all of them in one go while nobody is looking yet', async () => {
  const { animals } = await water([['guppy', 0], ['betta', 0]])
  animals.build(0, 100)
  expect(made).toEqual(['guppy', 'betta'])
})

it('gives back what nobody has worn for a while', async () => {
  const { animals, ask } = await water([['guppy', 0]])
  while (animals.build(0, 4));
  animals.build(39, 4)
  expect(freed).toEqual([])
  animals.build(41, 4)
  expect(freed).toEqual(['guppy'])
  expect(ask(41)[0]).toBeNull()
})

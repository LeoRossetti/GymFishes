// Every fish turned into pixels and a mesh once, at the size it is shown: loaded when first wanted, made a little in each
// frame, made again if it grows much, given back when nobody has worn it for a while.
import { variantOf } from '@/features/fish/colours'
import type { FishId } from '@/features/fish/catalog'
import { isDrawn, loadArt } from '@/features/fish/svg'
import { GULPS } from '../swim/feats'
import { speciesOf } from '../swim/species'
import { animalOf, freeAnimal, freeShapes, makeShape, type Animal, type Shape } from './animal'
import type { Drawing, Stages } from './art'
import { withEye } from './eyes'
import type { Gl } from './gl'

type Held = { /** Goes for its drawing; null once somebody has. */ load: (() => Promise<void>) | null; drawing: Drawing | null; stages?: Stages; animal: Animal | null; /** Device px per art unit it was built for, and is wanted at. */ scale: number; wanted: number; seen: number; /** px it is out of view. */ away: number }
/** The one being made, and its stages so far, for one of several. */
type Making = { held: Held; scale: number; steps: Generator<void>; shapes: Shape[] }
export type Animals = ReturnType<typeof newAnimals>

/** A little finer than the screen, so that a moving fish stays crisp; a big one has pixels enough. */
const finer = (scale: number) => Math.max(scale, Math.min(5.2, scale * 1.25))
/** Seconds without being shown after which its pixels go. */
const FORGOTTEN = 40

async function drawingOf(fish: FishId, colour?: string): Promise<{ drawing: Drawing; stages?: Stages } | null> {
  if (!isDrawn(fish)) return null
  if (fish !== 'pufferfish') return { drawing: withEye(await loadArt(fish, colour)) }
  const { puff } = await import('@/features/fish/svg/pufferfish')
  const art = Array.from({ length: GULPS + 1 }, (_, i) => withEye(puff(i / GULPS)))
  return { drawing: art[GULPS]!, stages: { by: 'puff', art } }
}

/** `arrived`: a drawing is here that somebody was waiting for. */
export function newAnimals(g: Gl, arrived: () => void) {
  const all = new Map<string, Held>()
  let closed = false
  let making: Making | null = null
  /** Drawings on their way here. */
  let coming = 0

  /** The animal, if it is ready. `scale`: device px per art unit; `away`: px it is out of view. */
  function get(fish: FishId, colour: string | undefined, scale: number, now: number, away = 0): Animal | null {
    const variant = variantOf(fish, colour)
    let held = all.get(variant)
    if (!held) {
      const load = async () => {
        coming++
        // offline and never seen: the next one to ask tries again
        const d = await drawingOf(fish, colour).catch(() => void all.delete(variant))
        coming--
        if (closed || !d) return
        Object.assign(fresh, d)
        arrived()
      }
      const fresh: Held = { load, drawing: null, animal: null, scale: 0, wanted: 0, seen: now, away }
      held = fresh
      all.set(variant, fresh)
    }
    held.seen = now
    held.wanted = finer(scale)
    held.away = away
    return held.animal
  }

  /** Goes for the drawings: of whoever is in view at once, of the others one by one, those nearest first. Each that arrives holds up the picture a little. */
  function fetchNext(): void {
    for (const held of [...all.values()].filter((h) => h.load).sort((a, b) => a.away - b.away)) {
      if (held.away && coming) return
      void held.load?.()
      held.load = null
    }
  }

  /** What there is to make next: whoever is in view, then whoever is nearest to it. */
  function next(): Making | null {
    let first: [string, Held] | null = null
    for (const one of all) {
      const h = one[1]
      if (h.drawing && h.wanted > 0 && (!h.animal || h.wanted > h.scale * 1.3) && h.away < (first?.[1].away ?? Infinity)) first = one
    }
    if (!first?.[1].drawing) return null
    const [variant, held] = first
    const [art, species, scale, shapes] = [held.stages?.art ?? [first[1].drawing], speciesOf(variant.split(':')[0]!), held.wanted, [] as Shape[]]
    function* steps(): Generator<void> {
      for (const one of art) shapes.push(yield* makeShape(g, one, species, scale))
    }
    return { held, scale, shapes, steps: steps() }
  }

  function finish({ held, scale, shapes: [first, ...rest] }: Making): void {
    if (!first) return
    const old = held.animal
    Object.assign(held, { scale, animal: animalOf([first, ...rest], held.stages?.by) })
    if (old) freeAnimal(g, old)
    else arrived()
  }

  /** Works on them for about `slice` ms: a whole one would hold up the picture, and all of them stop it. Returns whether it did anything: there may be more. */
  function build(now: number, slice: number): boolean {
    if (closed) return false
    for (const h of all.values()) {
      if (!h.animal || now - h.seen <= FORGOTTEN || making?.held === h) continue
      freeAnimal(g, h.animal)
      Object.assign(h, { animal: null, wanted: 0 })
      return false
    }
    fetchNext()
    const until = performance.now() + slice
    let did = false
    do {
      making ??= next()
      if (!making) break
      did = true
      if (!making.steps.next().done) continue
      const done = making
      making = null
      finish(done)
    } while (performance.now() < until)
    return did
  }

  return {
    get,
    build,
    close() {
      closed = true
      if (making) freeShapes(g, making.shapes)
      for (const { animal } of all.values()) if (animal) freeAnimal(g, animal)
      all.clear()
    },
  }
}

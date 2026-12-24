// Every fish turned into pixels and a mesh once, at the size it is shown: loaded when first wanted, built one per frame,
// built again if it grows much, given back when nobody has worn it for a while.
import { variantOf } from '@/features/fish/colours'
import type { FishId } from '@/features/fish/catalog'
import { isDrawn, loadArt } from '@/features/fish/svg'
import { GULPS } from '../swim/feats'
import { speciesOf } from '../swim/species'
import { animalOf, freeAnimal, freeShapes, makeShape, type Animal, type Shape } from './animal'
import type { Drawing, Stages } from './art'
import { withEye } from './eyes'
import type { Gl } from './gl'

type Held = { drawing: Drawing | null; stages?: Stages; animal: Animal | null; /** Device px per art unit it was built for, and is wanted at. */ scale: number; wanted: number; seen: number; /** Its stages so far, for one of several. */ making: { scale: number; shapes: Shape[] } | null }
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

  /** The animal, if it is ready. `scale`: device px per art unit. */
  function get(fish: FishId, colour: string | undefined, scale: number, now: number): Animal | null {
    const variant = variantOf(fish, colour)
    let held = all.get(variant)
    if (!held) {
      const fresh: Held = { drawing: null, animal: null, scale: 0, wanted: 0, seen: now, making: null }
      held = fresh
      all.set(variant, fresh)
      drawingOf(fish, colour)
        .then((d) => {
          if (closed || !d) return
          Object.assign(fresh, d)
          arrived()
        })
        // offline and never seen: the next one to ask tries again
        .catch(() => all.delete(variant))
    }
    held.seen = now
    held.wanted = finer(scale)
    return held.animal
  }

  function drop({ animal, making }: Held): void {
    if (animal) freeAnimal(g, animal)
    if (making) freeShapes(g, making.shapes)
  }

  /** At most one shape a frame: seven sizes of a puffer at once stop the picture. Returns whether it made one: there may be more. */
  function build(now: number): boolean {
    if (closed) return false
    for (const [variant, h] of all) {
      if (h.animal && now - h.seen > FORGOTTEN) {
        drop(h)
        all.delete(variant)
        return false
      }
    }
    const next = [...all].find(([, h]) => h.making || (h.drawing && h.wanted > 0 && (!h.animal || h.wanted > h.scale * 1.3)))
    if (!next?.[1].drawing) return false
    const [variant, h] = next
    const art = h.stages?.art ?? [next[1].drawing]
    const { scale, shapes } = (h.making ??= { scale: h.wanted, shapes: [] })
    const made = makeShape(g, art[shapes.length]!, speciesOf(variant.split(':')[0]!), scale)
    if (shapes.push(made) < art.length) return true
    const old = h.animal
    Object.assign(h, { scale, making: null, animal: animalOf([shapes[0] ?? made, ...shapes.slice(1)], h.stages?.by) })
    if (old) freeAnimal(g, old)
    else arrived()
    return true
  }

  return {
    get,
    build,
    close() {
      closed = true
      all.forEach(drop)
      all.clear()
    },
  }
}

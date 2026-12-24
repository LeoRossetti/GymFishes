// Every fish turned into pixels and a mesh once, at the size it is shown: loaded when first wanted, built one per frame,
// built again if it grows much, given back when nobody has worn it for a while.
import { variantOf } from '@/features/fish/colours'
import type { FishId } from '@/features/fish/catalog'
import { isDrawn, loadArt } from '@/features/fish/svg'
import { GULPS } from '../swim/feats'
import { speciesOf } from '../swim/species'
import { freeAnimal, makeAnimal, type Animal } from './animal'
import type { Drawing, Stages } from './art'
import { withEye } from './eyes'
import type { Gl } from './gl'

type Held = { drawing: Drawing | null; stages?: Stages; animal: Animal | null; /** Device px per art unit it was built for, and is wanted at. */ scale: number; wanted: number; seen: number }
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
      const fresh: Held = { drawing: null, animal: null, scale: 0, wanted: 0, seen: now }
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

  /** At most one of them a frame. Returns whether it made one: there may be more. */
  function build(now: number): boolean {
    if (closed) return false
    for (const [variant, h] of all) {
      if (h.animal && now - h.seen > FORGOTTEN) {
        freeAnimal(g, h.animal)
        all.delete(variant)
        return false
      }
    }
    const next = [...all].find(([, h]) => h.drawing && h.wanted > 0 && (!h.animal || h.wanted > h.scale * 1.3))
    if (!next?.[1].drawing) return false
    const [variant, h] = next
    const old = h.animal
    h.scale = h.wanted
    h.animal = makeAnimal(g, next[1].drawing, speciesOf(variant.split(':')[0]!), h.scale, h.stages)
    if (old) freeAnimal(g, old)
    else arrived()
    return true
  }

  return {
    get,
    build,
    close() {
      closed = true
      for (const h of all.values()) if (h.animal) freeAnimal(g, h.animal)
      all.clear()
    },
  }
}

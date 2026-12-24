import { FISH_IDS, fishOf, habitatOf, isMystery, shownName, unlockLabel, UNLOCKS, type FishId } from '@/features/fish/catalog'
import { colourOf } from '@/features/fish/colours'
import { progressText } from '@/features/fish/progress'
import { availableFish, nextFish, unlockFacts, unlockProgress, type UnlockEntry } from '@/features/fish/unlocks'
import type { Biome } from '@/features/world/shot'
import type { DayKey } from '@/lib/dates'

export type Item = {
  id: FishId
  water: Biome
  earned: boolean
  worn: boolean
  /** New and still to be earned: nobody may learn its name or its shape. */
  secret: boolean
  /** Safe to show and to read out. */
  name: string
  /** The achievement. */
  how: string
  colour?: string
  progress: { share: number; text: string } | null
}

export type Collection = {
  all: readonly Item[]
  earned: number
  /** The three nearest to being earned. */
  closest: readonly Item[]
  /** Anything registered yet? Before that, nothing is "close". */
  started: boolean
}

/** How many of the nearest ones the list opens with. */
const NEAREST = 3

/** The fish you wear is yours, so a choice made while every fish was open never shows locked. */
export function collectionOf(entries: readonly UnlockEntry[], userId: string, variant: string, today?: DayKey): Collection {
  const wornId = fishOf(variant)
  const open = availableFish(entries, userId).add(wornId)
  const facts = unlockFacts(entries, userId, today)

  const item = (id: FishId): Item => {
    const earned = open.has(id)
    const done = earned ? null : unlockProgress(UNLOCKS[id], facts)
    return {
      id,
      water: habitatOf(id) === 'salt' ? 'mar' : 'rio',
      earned,
      worn: id === wornId,
      secret: isMystery(id) && !earned,
      name: shownName(id, earned),
      how: unlockLabel(UNLOCKS[id]),
      colour: id === wornId ? colourOf(variant) : undefined,
      progress: done && { share: done.current / done.target, text: progressText(UNLOCKS[id], done) },
    }
  }

  return {
    all: FISH_IDS.map(item),
    earned: open.size,
    closest: nextFish(facts).filter((id) => !open.has(id)).slice(0, NEAREST).map(item),
    started: facts.registers > 0,
  }
}

import { fishOf, habitatOf } from '@/features/fish/catalog'
import { colourOf } from '@/features/fish/colours'
import type { Member } from '@/features/group/queries'
import { memberName, selfFirst } from '@/features/group/useGroupData'
import type { Biome, Swimmer } from '@/features/world/shot'
import { accentOf } from '@/lib/accents'
import { resultText } from '@/lib/result'
import type { Person } from '@/ui/Placar'

/**
 * The group as the screens over the water show it, you first: `people` for the placar and `cast` for the water, in the
 * biome of your own fish. The same keys and the same water on every tab, so the fish travel instead of changing.
 */
export function inTheWater(members: readonly Member[], userId: string, totals: ReadonlyMap<string, number>) {
  const all = selfFirst(members, userId)
  const people: Person[] = all.map((m) => ({
    id: m.id,
    name: memberName(members, userId, m.id),
    accent: m.accent,
    ml: totals.get(m.id) ?? 0,
  }))
  const cast: Swimmer[] = all.map((m) => ({
    key: m.id,
    fish: fishOf(m.fish_variant),
    colour: colourOf(m.fish_variant),
    ml: totals.get(m.id) ?? 0,
    name: memberName(members, userId, m.id),
    accent: accentOf(m.accent),
  }))
  const biome: Biome = habitatOf(fishOf(all[0]?.fish_variant ?? '')) === 'fresh' ? 'rio' : 'mar'
  return { people, cast, biome }
}

/** Who is ahead, or who won once it is `over`: you against whoever else drank most. Nothing while you are alone. */
export function resultLine([me, ...others]: readonly Person[], over: boolean): string | null {
  const rival = others.reduce<Person | undefined>((best, p) => (best && best.ml >= p.ml ? best : p), undefined)
  return me && rival ? resultText(me.ml, rival.ml, rival.name, over) : null
}

import type { Entry } from '@/features/entries/cache'
import type { Member } from '@/features/group/queries'
import type { Swimmer } from '@/features/world/shot'
import { dayKey } from '@/lib/dates'
import { formatVolume } from '@/lib/format'
import { totalsForDay } from '@/lib/rankings'
import { STRINGS } from '@/lib/strings'
import { inTheWater, resultLine } from '@/screens/group'
import type { Person } from '@/ui/Placar'

type Input = {
  members: readonly Member[]
  userId: string
  entries: readonly Entry[]
  /** When it was drunk; the placar is that day's. */
  at: Date
  now: Date
  /** What the register would hold. */
  ml: number
  /** The register being edited: its amount gives way to `ml`. */
  entry: Entry | undefined
}

/** Where a register would leave everyone: your number with it, the sentence that follows, and your ghost at that depth. */
export function landing({ members, userId, entries, at, now, ml, entry }: Input) {
  const day = dayKey(at)
  const totals = totalsForDay(entries, day)
  const mine = totals.get(userId) ?? 0
  const after = mine - (entry?.drank_on === day ? entry.total_ml : 0) + ml
  const { cast, biome } = inTheWater(members, userId, totals)
  const { people } = inTheWater(members, userId, new Map(totals).set(userId, after))
  const me = cast[0]
  const moves = ml > 0 && after !== mine && me !== undefined
  const ghost: Swimmer[] = moves ? [{ ...me, key: 'pouso', ml: after, ghost: me.key }] : []
  return { people, cast: [...cast, ...ghost], biome, line: moves ? futureLine(people) : resultLine(people, day !== dayKey(now)) }
}

function futureLine([me, ...others]: readonly Person[]): string | null {
  const rival = others.reduce<Person | undefined>((best, p) => (best && best.ml >= p.ml ? best : p), undefined)
  if (!me || !rival) return null
  if (me.ml === rival.ml) return STRINGS.registrar.ficamEmpatados
  return STRINGS.registrar.fica(me.ml > rival.ml ? me.name : rival.name, formatVolume(Math.abs(me.ml - rival.ml)))
}

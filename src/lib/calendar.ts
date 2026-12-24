import { weekdayMon0, type DayKey } from './dates'
import { containsDay, daysOf, type Period } from './periods'
import { lastRegisterDay, type RankableEntry } from './rankings'

/** What fills one half of a day's glass. */
export const GLASS_ML = 2000

/** How full a day's glass is, in proportion to 2 L; past that it stays full and `over` says there was more. */
export function glassLevel(ml: number): { level: number; over: boolean } {
  return { level: Math.min(1, ml / GLASS_ML), over: ml > GLASS_ML }
}

/** `open` days can be looked at: from the first register ever to today. */
export type DayKind = 'before' | 'open' | 'future'

export function dayKind(day: DayKey, { firstDay, today }: { firstDay: DayKey | undefined; today: DayKey }): DayKind {
  if (day > today) return 'future'
  return day >= (firstDay ?? today) ? 'open' : 'before'
}

/** The day a month opens on: its last one with a register, or its end when it has none. */
export function landingDay(entries: readonly RankableEntry[], month: Period, today: DayKey): DayKey {
  const last = lastRegisterDay(entries.filter((e) => containsDay(month, e.drank_on)))
  return last ?? (month.end < today ? month.end : today)
}

/** A month laid out Monday-first: leading nulls pad the first week, then every day in order. */
export function monthCells(month: Period): (DayKey | null)[] {
  return [...Array<null>(weekdayMon0(month.start)).fill(null), ...daysOf(month)]
}

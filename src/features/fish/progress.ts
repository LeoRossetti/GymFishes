import { STRINGS } from '@/lib/strings'
import type { Unlock } from './catalog'
import type { Progress } from './unlocks'

/** Litres in steps of `step` ml, rounded down: 99 999 ml is "99", never a litre not yet drunk. */
const litres = (ml: number, step: number) => String((Math.floor(ml / step) * step) / 1000).replace('.', ',')

/** "12 de 30" under a locked fish (spec §5.2): numbers only, the unit is in the condition above it. */
export function progressText(u: Unlock, { current, target }: Progress): string {
  const step = target < 10_000 ? 100 : 1000
  const fmt = u.kind === 'volume' ? (ml: number) => litres(ml, step) : String
  return STRINGS.peixes.progressoDe(fmt(current), fmt(target))
}

import { formatVolume } from '@/lib/format'
import { STRINGS } from '@/lib/strings'
import type { Person } from '@/ui/Placar'

/** The month in one line: who won more days, and how much each one drank. */
export function MonthLine({ people: [me, partner], won }: { people: readonly Person[]; won: ReadonlyMap<string, number> }) {
  const S = STRINGS.historico
  if (!me) return null
  const days = partner ? S.diasVencidos(won.get(me.id) ?? 0, partner.name, won.get(partner.id) ?? 0) : null
  return (
    <p className="mb-3 flex flex-wrap justify-between gap-x-4 text-[15px] leading-5 font-bold">
      {days ? <span>{days}</span> : null}
      <span className="text-ink-2 tabular-nums">
        {partner ? S.totaisDoMes(formatVolume(me.ml), formatVolume(partner.ml)) : S.totalDoMes(formatVolume(me.ml))}
      </span>
    </p>
  )
}

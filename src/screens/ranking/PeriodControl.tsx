import type { DayKey } from '@/lib/dates'
import { formatPeriodLabel } from '@/lib/format'
import { containsDay, currentPeriod, stepPeriod, type Period } from '@/lib/periods'
import { STRINGS } from '@/lib/strings'
import { Segmented } from '@/ui/Segmented'
import { Stepper } from '@/ui/Stepper'

const KINDS = ['week', 'month', 'all'] as const

type Props = {
  period: Period
  today: DayKey
  firstDay: DayKey
  onChange: (period: Period) => void
}

/** The period `delta` away, or null past today, before the first register, or in Total. */
export function neighbour(period: Period, delta: -1 | 1, today: DayKey, firstDay: DayKey): Period | null {
  if (period.kind === 'all' || containsDay(period, delta < 0 ? firstDay : today)) return null
  return stepPeriod(period, delta)
}

/** `Semana | Mês | Total` over the arrows (spec §5.3); a single day is Hoje's and Histórico's. */
export function PeriodControl({ period, today, firstDay, onChange }: Props) {
  const prev = neighbour(period, -1, today, firstDay)
  const next = neighbour(period, 1, today, firstDay)
  return (
    <div>
      <Segmented
        label={STRINGS.ranking.periodo}
        options={KINDS.map((k) => ({ value: k, label: STRINGS.ranking.periodos[k] }))}
        value={KINDS.find((k) => k === period.kind) ?? 'month'}
        onChange={(kind) => onChange(currentPeriod(kind, today, firstDay))}
      />
      <Stepper
        label={formatPeriodLabel(period, today)}
        prevLabel={STRINGS.ranking.anterior}
        nextLabel={STRINGS.ranking.proximo}
        prevDisabled={!prev}
        nextDisabled={!next}
        onPrev={() => prev && onChange(prev)}
        onNext={() => next && onChange(next)}
      />
    </div>
  )
}

import { dayKind, GLASS_ML, glassLevel, monthCells } from '@/lib/calendar'
import { parseDayKey, type DayKey } from '@/lib/dates'
import { formatDayLong, formatVolume } from '@/lib/format'
import type { Period } from '@/lib/periods'
import { STRINGS } from '@/lib/strings'
import { DayGlass } from './DayGlass'

/** Somebody's month: ml by day, days without a register left out. */
export type Drinker = { id: string; name: string; accent: string; days: ReadonlyMap<DayKey, number> }

type Props = {
  month: Period
  /** You first: the left half of every glass. */
  people: readonly Drinker[]
  today: DayKey
  firstDay: DayKey | undefined
  selected: DayKey
  onSelect: (day: DayKey) => void
}

/** The number's pill: solid on the chosen day, a ring on today. */
function pill(selected: boolean, today: boolean): string {
  if (selected) return 'bg-ink text-bg'
  return today ? 'text-ink ring-[1.5px] ring-inset ring-ink' : ''
}

/** The month, Monday first: a glass for every day up to today, a dot before the first register, a number for what is to come. */
export function MonthCalendar({ month, people, today, firstDay, selected, onSelect }: Props) {
  const S = STRINGS.historico
  const cells = monthCells(month)
  // Six weeks take about the room of five, so the last one is in sight too.
  const tall = cells.length > 35 ? 'h-11' : 'h-[50px] pt-0.5'
  const over = people.some((p) => [...p.days.values()].some((ml) => glassLevel(ml).over))
  const full = formatVolume(GLASS_ML)
  return (
    <>
      <div className="-mx-1.5 grid grid-cols-7">
        {S.diasSemana.map((d, i) => (
          <span key={i} aria-hidden="true" className="pb-1 text-center text-[13px] leading-4 font-bold text-ink-2">
            {d}
          </span>
        ))}
        {cells.map((day, i) => {
          if (!day) return <span key={`blank-${i}`} />
          const kind = dayKind(day, { firstDay, today })
          const open = kind === 'open'
          const pours = people.map((p) => ({ ...p, ml: p.days.get(day) ?? 0 }))
          const who = pours.some((p) => p.ml > 0)
            ? pours.map((p) => S.quemQuanto(p.name, formatVolume(p.ml))).join(', ')
            : S.semRegistro
          return (
            <button
              key={day}
              type="button"
              data-day={kind}
              disabled={!open}
              aria-label={open ? S.diaCom(formatDayLong(day), who) : formatDayLong(day)}
              aria-pressed={open ? day === selected : undefined}
              aria-current={day === today ? 'date' : undefined}
              onClick={() => onSelect(day)}
              className={`flex ${open ? tall : 'h-7'} flex-col items-center rounded-key text-[13px] font-bold transition-transform duration-100 ease-out active:scale-95 ${
                open ? 'text-ink' : 'text-ink-3'
              } ${day === selected ? 'bg-surface-2' : ''}`}
            >
              <span className={`flex h-[17px] min-w-[26px] items-center justify-center rounded-full tabular-nums ${pill(day === selected, day === today)}`}>
                {parseDayKey(day).d}
              </span>
              {open ? <DayGlass pours={pours} selected={day === selected} /> : null}
              {kind === 'before' ? <span className="mt-1 size-1 rounded-full bg-line" /> : null}
            </button>
          )
        })}
      </div>
      <p className="mt-0.5 flex items-center justify-center gap-4 text-[13px] leading-[18px] font-semibold text-ink-2">
        <span>{S.copoCheio(full)}</span>
        {over ? (
          <span className="flex items-center gap-1.5">
            <span aria-hidden="true" className="h-[2.5px] w-3.5 rounded-full bg-ink-2" />
            <span>{S.passouDe(full)}</span>
          </span>
        ) : null}
      </p>
    </>
  )
}

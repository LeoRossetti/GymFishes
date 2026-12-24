import { Fragment } from 'react'
import type { MemberStats } from '@/lib/averages'
import { formatDayShort, formatVolume } from '@/lib/format'
import { STRINGS } from '@/lib/strings'

export type StatsColumn = { id: string; name: string; stats: MemberStats }

type Row = {
  label: string
  value: (s: MemberStats) => number
  text: (s: MemberStats) => string
  /** The smaller words after the number. */
  detail?: (s: MemberStats) => string | null
}

const S = STRINGS.ranking
const ROWS: readonly Row[] = [
  { label: S.mediaPorDia, value: (s) => s.averageMl, text: (s) => formatVolume(s.averageMl) },
  {
    label: S.melhorDia,
    value: (s) => s.bestDay?.ml ?? 0,
    text: (s) => (s.bestDay ? formatVolume(s.bestDay.ml) : S.semDados),
    detail: (s) => (s.bestDay ? formatDayShort(s.bestDay.day) : null),
  },
  {
    label: S.diasRegistrados,
    value: (s) => s.daysRegistered,
    text: (s) => String(s.daysRegistered),
    detail: (s) => S.de(s.daysElapsed),
  },
  { label: S.registros, value: (s) => s.registers, text: (s) => String(s.registers) },
]

function Value({ row, stats, best, right }: { row: Row; stats: MemberStats; best: number; right: boolean }) {
  const better = best > 0 && row.value(stats) === best
  const detail = row.detail?.(stats)
  return (
    <td className={`py-2 align-baseline whitespace-nowrap ${right ? 'text-right' : ''}`}>
      <span
        data-better={better || undefined}
        className={`text-[19px] leading-7 tabular-nums ${better ? 'font-extrabold text-ink' : 'font-bold text-ink-2'}`}
      >
        {row.text(stats)}
        {detail ? <span className="text-[14px] font-bold text-ink-2"> {detail}</span> : null}
      </span>
    </td>
  )
}

/** You on the left like in the placar, what is compared in the middle; the better one of each row is white and heavier. */
export function StatsCompare({ columns }: { columns: readonly StatsColumn[] }) {
  const label = columns.length > 1 ? 'px-2 text-center' : 'pl-2 text-right'
  return (
    <table aria-label={S.mediasERecordes} className="mt-1 w-full">
      <thead className="sr-only">
        <tr>
          {columns.map((c, i) => (
            <Fragment key={c.id}>
              <th scope="col">{c.name}</th>
              {i === 0 ? <td /> : null}
            </Fragment>
          ))}
        </tr>
      </thead>
      <tbody>
        {ROWS.map((row) => {
          const best = Math.max(...columns.map((c) => row.value(c.stats)))
          return (
            <tr key={row.label}>
              {columns.map((c, i) => (
                <Fragment key={c.id}>
                  <Value row={row} stats={c.stats} best={best} right={i > 0} />
                  {i === 0 ? (
                    <th scope="row" className={`align-baseline text-[15px] leading-5 font-semibold text-ink-2 ${label}`}>
                      {row.label}
                    </th>
                  ) : null}
                </Fragment>
              ))}
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}

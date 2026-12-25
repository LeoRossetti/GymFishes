import { useState } from 'react'
import { useOutletContext } from 'react-router'
import type { ShellContext } from '@/app/AppShell'
import { useGroupData } from '@/features/group/useGroupData'
import { useLanded } from '@/features/world/pour'
import { GLASS_ML, landingDay } from '@/lib/calendar'
import { addDays, dayKey, type DayKey } from '@/lib/dates'
import { formatMonthTitle, formatPeriodLabel } from '@/lib/format'
import { containsDay, dayPeriod, monthPeriod, stepPeriod } from '@/lib/periods'
import { daysWon, firstRegisterDay, lastRegisterDay, totalsByDay, totalsForDay, totalsForPeriod } from '@/lib/rankings'
import { STRINGS } from '@/lib/strings'
import { inTheWater, resultLine } from '@/screens/group'
import { DayLedger } from '@/screens/hoje/DayLedger'
import { SyncPill } from '@/screens/hoje/SyncPill'
import { Placar } from '@/ui/Placar'
import { Stepper } from '@/ui/Stepper'
import { Waterside } from '@/ui/Waterside'
import { MonthCalendar } from './MonthCalendar'
import { MonthLine } from './MonthLine'
import { MonthPhotos } from './MonthPhotos'

/** Hoje for any day, with its month underneath (Mergulho §2): who won Tuesday is one tap away. */
export function Historico() {
  const { userId, groupId, members, ...group } = useGroupData()
  // the day changes when the water that was poured lands
  const entries = useLanded(group.entries)
  const { openRegister, covered = false } = useOutletContext<ShellContext>()
  const today = dayKey(new Date())
  const [chosen, setChosen] = useState<DayKey | null>(null)
  // Opens on the last day with a register. A newer one moves it on; losing that register does not move it back.
  const last = lastRegisterDay(entries)
  const [latest, setLatest] = useState<DayKey | undefined>(undefined)
  if (last !== undefined && last <= today && (latest === undefined || last > latest)) setLatest(last)
  if (!userId || !groupId) return null

  const S = STRINGS.historico
  const firstDay = firstRegisterDay(entries)
  const day = chosen ?? latest ?? today
  const month = monthPeriod(day)
  const title = formatMonthTitle(day, today)
  const { people, cast, biome } = inTheWater(members, userId, totalsForDay(entries, day))
  const registers = entries.filter((e) => e.drank_on === day)
  const isFirst = day <= (firstDay ?? today)
  const isLast = day >= today
  const line = registers.length > 0 ? resultLine(people, day < today) : firstDay ? S.nenhumRegistro : S.primeiraAgua
  const monthTotals = totalsForPeriod(entries, month)
  const ids = people.map((p) => p.id)

  function step(delta: -1 | 1) {
    if (delta < 0 ? !isFirst : !isLast) setChosen(addDays(day, delta))
  }
  const toMonth = (delta: -1 | 1) => setChosen(landingDay(entries, stepPeriod(month, delta), today))

  return (
    <Waterside
      water={{ biome, cast, fullMl: Math.max(GLASS_ML, ...people.map((p) => p.ml)), scale: true }}
      shorePx={370}
      onSwipe={step}
      head={
        <>
          <h1 className="sr-only">{S.titulo}</h1>
          <Placar
            people={people}
            line={line}
            still={covered}
            status={<SyncPill groupId={groupId} />}
          />
          <div className="px-5">
            <Stepper
              label={formatPeriodLabel(dayPeriod(day), today)}
              prevLabel={S.diaAnterior}
              nextLabel={S.proximoDia}
              prevDisabled={isFirst}
              nextDisabled={isLast}
              onPrev={() => step(-1)}
              onNext={() => step(1)}
            />
          </div>
        </>
      }
    >
      <Stepper
        title
        label={title}
        prevLabel={S.mesAnterior}
        nextLabel={S.proximoMes}
        prevDisabled={containsDay(month, firstDay ?? today)}
        nextDisabled={containsDay(month, today)}
        onPrev={() => toMonth(-1)}
        onNext={() => toMonth(1)}
      />
      {firstDay ? (
        <MonthLine
          people={people.map((p) => ({ ...p, ml: monthTotals.get(p.id) ?? 0 }))}
          won={daysWon(entries, month, ids, today)}
        />
      ) : null}
      <MonthCalendar
        month={month}
        people={people.map((p) => ({ ...p, days: totalsByDay(entries, month, p.id) }))}
        today={today}
        firstDay={firstDay}
        selected={day}
        onSelect={setChosen}
      />
      {registers.length > 0 ? (
        <div className="mt-5">
          <DayLedger
            userId={userId}
            groupId={groupId}
            members={members}
            entries={registers}
            openRegister={openRegister}
            empty={S.nenhumRegistro}
          />
        </div>
      ) : null}
      <MonthPhotos
        title={S.fotosDe(title.toLowerCase())}
        entries={entries.filter((e) => e.photo_path && containsDay(month, e.drank_on))}
        members={members}
        userId={userId}
      />
    </Waterside>
  )
}

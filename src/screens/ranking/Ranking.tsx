import { useState } from 'react'
import { useOutletContext } from 'react-router'
import type { ShellContext } from '@/app/AppShell'
import { useGroupData } from '@/features/group/useGroupData'
import { useLanded } from '@/features/world/pour'
import { statsFor } from '@/lib/averages'
import { GLASS_ML } from '@/lib/calendar'
import { dayKey } from '@/lib/dates'
import { allPeriod, monthPeriod, type Period } from '@/lib/periods'
import { firstRegisterDay, totalsForPeriod } from '@/lib/rankings'
import { STRINGS } from '@/lib/strings'
import { inTheWater, resultLine } from '@/screens/group'
import { SyncPill } from '@/screens/hoje/SyncPill'
import { Placar } from '@/ui/Placar'
import { Waterside } from '@/ui/Waterside'
import { MonthWrapUp, useWrapUp } from './MonthWrapUp'
import { neighbour, PeriodControl } from './PeriodControl'
import { StatsCompare } from './StatsCompare'

/** Answers "who is winning" and nothing else (spec §5.3): the leader swims higher. Everything is derived from the mirror. */
export function Ranking() {
  const { userId, groupId, members, ...group } = useGroupData()
  // the day changes when the water that was poured lands
  const entries = useLanded(group.entries)
  const { covered = false } = useOutletContext<ShellContext>()
  const today = dayKey(new Date())
  const [period, setPeriod] = useState<Period>(() => monthPeriod(today))
  const { wrap, dismiss } = useWrapUp(entries, members, today)
  if (!userId) return null

  const firstDay = firstRegisterDay(entries) ?? today
  const shown = period.kind === 'all' ? allPeriod(firstDay, today) : period
  const { people, cast, biome } = inTheWater(members, userId, totalsForPeriod(entries, shown))
  const most = Math.max(0, ...people.map((p) => p.ml))

  return (
    <Waterside
      water={{ biome, cast, fullMl: Math.max(GLASS_ML, most), scale: true }}
      shorePx={wrap ? 390 : 306}
      onSwipe={(delta) => {
        const to = neighbour(shown, delta, today, firstDay)
        if (to) setPeriod(to)
      }}
      head={
        <>
          <h1 className="sr-only">{STRINGS.ranking.titulo}</h1>
          <Placar
            people={people}
            line={most === 0 ? STRINGS.ranking.nadaRegistrado : resultLine(people, shown.end < today)}
            still={covered}
            status={<SyncPill groupId={groupId} />}
          />
        </>
      }
    >
      {wrap ? <MonthWrapUp wrap={wrap} members={members} userId={userId} today={today} onDismiss={dismiss} /> : null}
      <PeriodControl period={shown} today={today} firstDay={firstDay} onChange={setPeriod} />
      <StatsCompare columns={people.map(({ id, name }) => ({ id, name, stats: statsFor(entries, shown, today, id) }))} />
    </Waterside>
  )
}

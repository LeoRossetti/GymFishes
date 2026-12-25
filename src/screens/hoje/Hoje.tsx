import { useOutletContext } from 'react-router'
import type { ShellContext } from '@/app/AppShell'
import { useCelebrations } from '@/features/celebrations/CelebrationProvider'
import { useGroupData } from '@/features/group/useGroupData'
import { useLanded } from '@/features/world/pour'
import { GLASS_ML } from '@/lib/calendar'
import { dayKey } from '@/lib/dates'
import { formatDateLong } from '@/lib/format'
import { totalsForDay } from '@/lib/rankings'
import { registeredDays, streakOf } from '@/lib/streaks'
import { STRINGS } from '@/lib/strings'
import { inTheWater, resultLine } from '@/screens/group'
import { Flame } from '@/ui/icons'
import { Placar } from '@/ui/Placar'
import { Waterside } from '@/ui/Waterside'
import { DayLedger } from './DayLedger'
import { LAST_PX, LastRegister } from './LastRegister'
import { SyncPill } from './SyncPill'

/** Today: who drank how much, both fish at their level, and the day's registers ashore (Mergulho §4.1). */
export function Hoje() {
  const { userId, groupId, members, loaded, ...group } = useGroupData()
  // the day changes when the water that was poured lands
  const entries = useLanded(group.entries)
  const { openRegister, covered = false } = useOutletContext<ShellContext>()
  const inline = useLanded(useCelebrations().inline)

  const now = new Date()
  const today = dayKey(now)
  const todays = entries.filter((e) => e.drank_on === today)
  const { people, cast, biome } = inTheWater(members, userId ?? '', totalsForDay(entries, today))
  // before the history is here nobody knows, and a river that grew from nothing would come up all at once
  const drunk = loaded ? people.reduce((sum, p) => sum + p.ml, 0) : undefined
  const streak = streakOf(registeredDays(entries, userId ?? ''), today)
  const line = inline ?? (todays.length === 0 ? STRINGS.hoje.convite : resultLine(people, false))

  return (
    <Waterside
      shorePx={LAST_PX}
      water={{ biome, cast, fullMl: Math.max(GLASS_ML, ...people.map((p) => p.ml)), scale: true, drunk }}
      head={
        <>
          <h1 className="sr-only">{STRINGS.hoje.titulo}</h1>
          <Placar people={people} line={line} still={covered} status={<SyncPill groupId={groupId} />} />
          <p className="mt-1 flex justify-center gap-3 pb-3 text-[15px] leading-5 font-medium">
            {formatDateLong(now)}
            {streak.days > 0 ? (
              <span className={`inline-flex items-center gap-1 font-extrabold text-streak ${streak.atRisk ? 'opacity-70' : ''}`}>
                <Flame size={16} filled />
                <span className="sr-only">{STRINGS.hoje.streakPrefixo}</span>
                {STRINGS.hoje.streak(streak.days)}
              </span>
            ) : null}
          </p>
        </>
      }
    >
      <LastRegister entry={todays[0]} members={members} userId={userId ?? ''} />
      {userId && groupId && todays.length > 0 ? (
        <div className="mt-5">
          <DayLedger userId={userId} groupId={groupId} members={members} entries={todays} openRegister={openRegister} empty={STRINGS.hoje.vazio} />
        </div>
      ) : null}
    </Waterside>
  )
}

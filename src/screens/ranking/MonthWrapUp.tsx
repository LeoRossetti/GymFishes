import { useState } from 'react'
import type { Entry } from '@/features/entries/cache'
import type { Member } from '@/features/group/queries'
import { memberName } from '@/features/group/useGroupData'
import { ACCENT_TEXT, accentOf } from '@/lib/accents'
import type { DayKey } from '@/lib/dates'
import { formatMonthTitle, formatVolume } from '@/lib/format'
import { STRINGS } from '@/lib/strings'
import { monthWrapUp, wrapUpStorageKey, type WrapUp } from '@/lib/wrapup'
import { Close, Trophy } from '@/ui/icons'

function isDismissed(key: string): boolean {
  try {
    return localStorage.getItem(key) === '1'
  } catch {
    return false
  }
}

function remember(key: string): void {
  try {
    localStorage.setItem(key, '1')
  } catch {
    // storage blocked (private mode): the card simply returns on the next open — harmless
  }
}

/**
 * Last month's result during the month after it, until dismissed on this device (spec §5.3). Not synced on purpose.
 */
export function useWrapUp(entries: Entry[], members: Member[], today: DayKey): { wrap: WrapUp | null; dismiss: () => void } {
  const [dismissed, setDismissed] = useState<string | null>(null)
  // alone there is nobody to beat
  const wrap = members.length > 1 ? monthWrapUp(entries, members.map((m) => m.id), today) : null
  const key = wrap && wrapUpStorageKey(wrap.period)
  return {
    wrap: key === null || dismissed === key || isDismissed(key) ? null : wrap,
    dismiss: () => {
      if (!key) return
      remember(key)
      setDismissed(key)
    },
  }
}

type Props = { wrap: WrapUp; members: Member[]; userId: string; today: DayKey; onDismiss: () => void }

/** The first thing ashore on Ranking while it is news. */
export function MonthWrapUp({ wrap, members, userId, today, onDismiss }: Props) {
  const winner = members.find((m) => m.id === wrap.winnerId)
  const result = winner ? STRINGS.ranking.venceu(memberName(members, userId, winner.id)) : STRINGS.ranking.empate

  return (
    <section className="mt-1 mb-2 flex items-center gap-3">
      <span className={winner ? ACCENT_TEXT[accentOf(winner.accent)] : 'text-ink-2'}>
        <Trophy size={30} filled />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[17px] leading-6 font-extrabold text-balance">
          {STRINGS.ranking.encerrado(formatMonthTitle(wrap.period.start, today), result)}
        </p>
        <p className="text-[15px] leading-5 font-bold text-ink-2 tabular-nums">
          {wrap.rows
            .map((r) => `${memberName(members, userId, r.profileId)} ${formatVolume(r.ml)}`)
            .join(STRINGS.ranking.versus)}
        </p>
      </div>
      <button
        type="button"
        aria-label={STRINGS.ranking.fechar}
        onClick={onDismiss}
        className="-mr-3 flex size-11 shrink-0 items-center justify-center self-start text-ink-2 transition-transform duration-100 ease-out active:scale-90"
      >
        <Close size={20} />
      </button>
    </section>
  )
}

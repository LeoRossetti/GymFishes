import type { Entry } from '@/features/entries/cache'
import { useEntryOps } from '@/features/entries/mutations'
import { useOutboxStatus } from '@/features/entries/outboxStore'
import type { Member } from '@/features/group/queries'
import { memberName, selfFirst } from '@/features/group/useGroupData'
import { ACCENT_TEXT, accentOf } from '@/lib/accents'
import { STRINGS } from '@/lib/strings'
import { LedgerRow } from './LedgerRow'

type Props = {
  userId: string
  groupId: string
  members: Member[]
  /** The registers of one day, newest first. */
  entries: Entry[]
  openRegister: (entry: Entry) => void
  /** What a day nobody registered on says. */
  empty: string
}

/** One day's registers in two columns, yours on the left like in the Placar: Hoje's shore and Histórico (Mergulho §2). */
export function DayLedger({ userId, groupId, members, entries, openRegister, empty }: Props) {
  const ops = useEntryOps(groupId, userId)
  const status = useOutboxStatus()

  if (entries.length === 0) return <p className="py-3 text-[15px] font-bold text-ink-2">{empty}</p>
  // Whoever left the group keeps a column on the days they registered.
  const ids = new Set([...selfFirst(members, userId).map((m) => m.id), ...entries.map((e) => e.profile_id)])
  return (
    <div tabIndex={-1} data-testid="registros" className="grid grid-cols-2 gap-x-5 gap-y-4 outline-none">
      {[...ids].map((id) => {
        const name = memberName(members, userId, id)
        const accent = members.find((m) => m.id === id)?.accent
        const theirs = entries.filter((e) => e.profile_id === id)
        return (
          <section key={id} aria-label={name} className="min-w-0">
            <h3 className={`truncate text-[15px] leading-5 font-extrabold ${accent ? ACCENT_TEXT[accentOf(accent)] : 'text-ink-2'}`}>{name}</h3>
            {theirs.length === 0 ? (
              <p className="py-2 text-[15px] leading-5 font-bold text-ink-2">{STRINGS.registros.nenhum}</p>
            ) : (
              <ul className="mt-1">
                {theirs.map((entry) => (
                  <LedgerRow
                    key={entry.id}
                    entry={entry}
                    isOwn={id === userId}
                    pending={status.pending.has(entry.id)}
                    failed={status.failed.has(entry.id)}
                    onEdit={() => openRegister(entry)}
                    onDelete={() => ops.remove(entry)}
                    onRetry={() => ops.retry(entry.id)}
                  />
                ))}
              </ul>
            )}
          </section>
        )
      })}
    </div>
  )
}

import { useSyncStatus } from '@/features/entries/queries'
import { STRINGS } from '@/lib/strings'

/** Yellow is attention without alarm; red stays reserved for deleting (spec §8). On its own ground, so it reads on any water. */
export function SyncPill({ groupId }: { groupId: string | null | undefined }) {
  const { offline, stale } = useSyncStatus(groupId)
  if (!offline && !stale) return null
  return (
    <span
      role="status"
      className="inline-flex h-7 shrink-0 items-center rounded-full bg-bg px-3 text-[13px] font-extrabold text-streak"
    >
      {offline ? STRINGS.erro.semConexao : STRINGS.sync.desatualizado}
    </span>
  )
}

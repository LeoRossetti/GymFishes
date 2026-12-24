import { useGroup, useMembers } from '@/features/group/queries'
import { STRINGS } from '@/lib/strings'
import { Button } from '@/ui/Button'
import { useCopy } from './useCopy'

/** Who drinks with you, and the code that lets somebody in. */
export function GroupInfo({ groupId }: { groupId: string | null | undefined }) {
  const group = useGroup(groupId)
  const members = useMembers(groupId)
  const { copied, copy } = useCopy(group.data?.invite_code ?? '')

  if (!group.data) return null

  return (
    <section>
      <h2 className="text-[22px] leading-7 font-extrabold">{STRINGS.perfil.grupo}</h2>
      <p className="mt-2 text-[17px] leading-6 font-extrabold break-words">{group.data.name}</p>
      <p className="text-[15px] leading-5 font-semibold break-words text-ink-2">
        {(members.data ?? []).map((m) => m.display_name).join(', ')}
      </p>
      <p className="mt-4 text-[15px] leading-5 font-bold text-ink-2">{STRINGS.grupo.codigoDoConvite}</p>
      <div className="mt-1 flex items-center justify-between gap-4">
        <p className="text-[26px] leading-8 font-extrabold tracking-[3px] select-text">{group.data.invite_code}</p>
        {copy ? (
          <div className="w-[156px] shrink-0">
            <Button variant="ghost" onClick={copy}>
              {copied ? STRINGS.grupo.copiado : STRINGS.grupo.copiarCodigo}
            </Button>
          </div>
        ) : null}
      </div>
    </section>
  )
}

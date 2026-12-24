import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { BottleForm } from '@/features/bottles/BottleForm'
import { createBottle } from '@/features/bottles/mutations'
import type { Bottle } from '@/features/bottles/queries'
import { STRINGS } from '@/lib/strings'
import { ChevronLeft } from '@/ui/icons'
import { useToast } from '@/ui/Toast'

/** A bottle made on the way to a register: it takes the panel over, and comes back already chosen. */
export function NewBottle({ userId, onBack, onCreated }: { userId: string; onBack: () => void; onCreated: (b: Pick<Bottle, 'name' | 'volume_ml'>) => void }) {
  const client = useQueryClient()
  const toast = useToast()
  const [busy, setBusy] = useState(false)
  return (
    <>
      <div className="mb-2 grid grid-cols-[44px_1fr_44px] items-center">
        <button type="button" aria-label={STRINGS.registrar.voltar} onClick={onBack} className="-ml-2.5 flex size-11 items-center justify-center rounded-control text-ink-2 active:bg-surface-2">
          <ChevronLeft />
        </button>
        <h2 className="text-center text-[17px] font-extrabold">{STRINGS.registrar.novaGarrafa}</h2>
      </div>
      <BottleForm
        busy={busy}
        onSave={(input) => {
          setBusy(true)
          createBottle(userId, input)
            .then((created) => {
              onCreated(created)
              return client.invalidateQueries({ queryKey: ['bottles'] })
            })
            .catch(() => toast(STRINGS.erro.generico))
            .finally(() => setBusy(false))
        }}
      />
    </>
  )
}

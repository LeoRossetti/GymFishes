import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useBottles } from '@/features/bottles/queries'
import { archiveBottle, createBottle, updateBottle } from '@/features/bottles/mutations'
import { BottleForm } from '@/features/bottles/BottleForm'
import { formatVolume } from '@/lib/format'
import { STRINGS } from '@/lib/strings'
import { Button } from '@/ui/Button'
import { ChevronUp } from '@/ui/icons'

export function BottleManager({ userId }: { userId: string | undefined }) {
  const bottles = useBottles(userId)
  const client = useQueryClient()
  const [editing, setEditing] = useState<string | 'nova' | null>(null)
  const [confirmando, setConfirmando] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function selectEditing(target: string | 'nova' | null) {
    setEditing(target)
    setConfirmando(null)
    setError(null)
  }

  async function run(op: () => Promise<unknown>) {
    setBusy(true)
    try {
      await op()
      await client.invalidateQueries({ queryKey: ['bottles'] })
      setEditing(null)
      setConfirmando(null)
      setError(null)
    } catch {
      setError(STRINGS.erro.generico)
    } finally {
      setBusy(false)
    }
  }

  const list = bottles.data ?? []

  return (
    <section>
      <h2 className="text-[22px] leading-7 font-extrabold">{STRINGS.garrafas.titulo}</h2>

      {error ? (
        <p role="alert" className="mt-2 text-[15px] font-bold text-danger">
          {error}
        </p>
      ) : null}

      {list.length === 0 ? (
        <p className="mt-2 text-[15px] leading-5 font-semibold text-ink-2">{STRINGS.garrafas.vazio}</p>
      ) : (
        <ul className="mt-1">
          {list.map((bottle) => (
            <li key={bottle.id}>
              <button
                type="button"
                aria-expanded={editing === bottle.id}
                className="flex min-h-[52px] w-full items-center gap-3 py-2 text-left text-[17px] leading-6"
                onClick={() => selectEditing(editing === bottle.id ? null : bottle.id)}
              >
                {bottle.emoji ? <span className="w-7 shrink-0 text-center text-[22px]">{bottle.emoji}</span> : null}
                <span className="min-w-0 flex-1 font-bold break-words">{bottle.name}</span>
                <span className="shrink-0 font-bold text-ink-2 tabular-nums">{formatVolume(bottle.volume_ml)}</span>
                <ChevronUp
                  size={20}
                  strokeWidth={2.6}
                  className={`shrink-0 text-ink-2 transition-transform duration-200 ease-out ${editing === bottle.id ? '' : 'rotate-180'}`}
                />
              </button>

              {editing === bottle.id ? (
                <div className="pt-2 pb-5">
                  <BottleForm
                    initial={{ name: bottle.name, volume_ml: bottle.volume_ml, emoji: bottle.emoji }}
                    busy={busy}
                    onSave={(input) => void run(() => updateBottle(bottle.id, input))}
                  />
                  <Button
                    className="mt-3"
                    variant={confirmando === bottle.id ? 'armed' : 'danger'}
                    disabled={busy}
                    onClick={() => {
                      if (confirmando !== bottle.id) return setConfirmando(bottle.id)
                      void run(() => archiveBottle(bottle.id))
                    }}
                  >
                    {confirmando === bottle.id
                      ? STRINGS.garrafas.arquivarMesmo
                      : STRINGS.garrafas.arquivar}
                  </Button>
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      )}

      {editing === 'nova' ? (
        <div className="pt-4">
          <BottleForm
            busy={busy}
            onSave={(input) => void run(() => createBottle(userId!, input))}
          />
        </div>
      ) : (
        <Button variant="ghost" className="mt-3" onClick={() => selectEditing('nova')}>
          {STRINGS.garrafas.adicionar}
        </Button>
      )}
    </section>
  )
}

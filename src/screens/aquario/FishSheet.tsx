import type { Ref } from 'react'
import { STRINGS } from '@/lib/strings'
import { Button } from '@/ui/Button'
import { Check, Close } from '@/ui/icons'
import type { Item } from './collection'
import { Colours } from './Colours'
import { Progress } from './Progress'
import { Sheet } from './Sheet'
import { Stone } from './Stone'

type Props = {
  ref: Ref<HTMLDivElement>
  item: Item
  /** The colour being tried on. */
  colour: string | undefined
  onColour: (colour: string) => void
  busy: boolean
  error: string | null
  onUse: () => void
  onClose: () => void
}

/** One fish: it comes to the glass (the screen's shot does that) and the shore says who it is. */
export function FishSheet({ ref, item, colour, onColour, busy, error, onUse, onClose }: Props) {
  const { secret, earned, worn, progress } = item
  const t = STRINGS.aquario
  const how = earned && item.how === STRINGS.peixes.inicial ? t.desdeOComeco : item.how
  return (
    <Sheet
      ref={ref}
      label={secret ? t.segredo : item.name}
      onClose={onClose}
      crown={
        secret ? (
          <span className="-mb-4 flex justify-center">
            <Stone fish={item.id} width={176} />
          </span>
        ) : undefined
      }
      className="pt-5 pb-[calc(20px+env(safe-area-inset-bottom))]"
    >
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <h2 className="text-[26px] leading-8 font-extrabold text-balance">{secret ? t.quemMora : item.name}</h2>
          <p className="mt-1 flex items-center gap-1.5 text-[17px] leading-6 font-semibold text-ink-2">
            {earned ? <Check size={20} strokeWidth={3.2} className="shrink-0 text-ok" /> : null}
            {how}
          </p>
        </div>
        <button
          type="button"
          aria-label={t.fechar}
          onClick={onClose}
          className="-mt-1.5 -mr-2.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ink-2 transition-colors duration-100 active:bg-surface-2"
        >
          <Close size={24} strokeWidth={2.4} />
        </button>
      </div>

      {progress ? (
        <div className="mt-5 mb-1">
          <Progress {...progress} />
        </div>
      ) : null}

      {earned ? (
        <>
          <Colours fish={item.id} water={item.water} value={colour} onChange={onColour} />
          <div className="mt-5">
            {worn && colour === item.colour ? (
              <p className="flex min-h-[52px] items-center justify-center text-[17px] font-extrabold text-ok">{t.seuPeixe}</p>
            ) : (
              <Button disabled={busy} aria-busy={busy || undefined} onClick={onUse}>
                {busy ? t.salvando : worn ? t.usarCor : t.usar}
              </Button>
            )}
          </div>
          {error ? (
            <p role="alert" className="mt-3 text-center text-[15px] font-bold text-danger">
              {error}
            </p>
          ) : null}
        </>
      ) : null}
    </Sheet>
  )
}

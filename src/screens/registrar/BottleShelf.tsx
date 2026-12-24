import type { Bottle } from '@/features/bottles/queries'
import { formatVolume } from '@/lib/format'
import { STRINGS } from '@/lib/strings'
import { Minus, Plus } from '@/ui/icons'
import { qtyOf, type Draft, type DraftAction } from './draft'
import { Vessel } from './Vessel'

type Props = { bottles: Bottle[]; draft: Draft; dispatch: (a: DraftAction) => void; onNew: () => void }

const STEP = 'flex h-11 w-9 items-center justify-center rounded-control text-ink active:bg-line transition-colors duration-100'

/** Your bottles standing in a row: a tap drinks one, and the ones you chose say how many. */
export function BottleShelf({ bottles, draft, dispatch, onNew }: Props) {
  return (
    <ul
      aria-label={STRINGS.registrar.garrafas}
      className="-mx-5 flex h-[136px] overflow-x-auto overscroll-x-contain px-5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      {bottles.map((b) => {
        const qty = qtyOf(draft, b.name, b.volume_ml)
        return (
          <li key={b.id} className="max-w-[156px] min-w-[100px] flex-[1_0_auto]">
            <button
              type="button"
              onClick={() => dispatch({ type: 'tapBottle', name: b.name, volume_ml: b.volume_ml })}
              className={`flex w-full flex-col items-center rounded-control transition-opacity duration-100 active:opacity-60 ${qty > 0 ? '' : 'h-full'}`}
            >
              <Vessel ml={b.volume_ml} emoji={b.emoji} />
              <span className="mt-1.5 max-w-full truncate px-2 text-center text-[15px] leading-5 font-bold">{b.name}</span>
              {qty > 0 ? null : <span className="mt-1.5 text-[15px] leading-5 font-medium text-ink-2">{formatVolume(b.volume_ml)}</span>}
            </button>
            {qty > 0 ? (
              <div className="mx-auto flex h-11 w-[98px] items-center justify-between rounded-control bg-surface-2">
                <button
                  type="button"
                  aria-label={STRINGS.registrar.menosUm(b.name)}
                  onClick={() => dispatch({ type: 'decBottle', name: b.name, volume_ml: b.volume_ml })}
                  className={STEP}
                >
                  <Minus size={18} strokeWidth={2.6} />
                </button>
                <span className="text-[17px] font-extrabold tabular-nums">{qty}</span>
                <button
                  type="button"
                  aria-label={STRINGS.registrar.maisUm(b.name)}
                  onClick={() => dispatch({ type: 'tapBottle', name: b.name, volume_ml: b.volume_ml })}
                  className={STEP}
                >
                  <Plus size={18} strokeWidth={2.6} />
                </button>
              </div>
            ) : null}
          </li>
        )
      })}
      <li className="min-w-[100px] flex-[1_0_auto]">
        <button type="button" onClick={onNew} className="flex h-full w-full flex-col items-center text-ink-2 transition-opacity duration-100 active:opacity-60">
          <span className="flex h-16 items-end">
            <span className="flex h-[46px] w-[34px] items-center justify-center rounded-key border-[1.6px] border-dashed border-ink-3">
              <Plus size={18} />
            </span>
          </span>
          <span className="mt-1.5 text-[15px] leading-5 font-bold">{STRINGS.registrar.novaGarrafa}</span>
        </button>
      </li>
    </ul>
  )
}

import type { KeypadKey } from '@/lib/keypad'
import { STRINGS } from '@/lib/strings'
import { Backspace } from '@/ui/icons'
import type { DraftAction } from './draft'

const QUICK = [100, 200, 250, 500]
const KEYS: KeypadKey[] = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '00', '0', 'back']
const KEY = 'flex min-h-11 items-center justify-center rounded-control bg-surface font-extrabold text-ink transition-colors duration-100 active:bg-surface-2'

type Props = { dispatch: (a: DraftAction) => void }

function Key({ value, dispatch, className }: Props & { value: KeypadKey; className: string }) {
  return (
    <button type="button" aria-label={value === 'back' ? STRINGS.registrar.apagar : value} onClick={() => dispatch({ type: 'key', key: value })} className={`${KEY} ${className}`}>
      {value === 'back' ? <Backspace size={24} /> : value}
    </button>
  )
}

/** The usual sips, under the bottles. ⌫ takes back the last tap, whatever it was. */
export function QuickAmounts({ dispatch }: Props) {
  return (
    <div className="flex gap-1.5">
      {QUICK.map((amount) => (
        <button key={amount} type="button" onClick={() => dispatch({ type: 'pill', amount })} className={`${KEY} flex-1 text-[17px]`}>
          +{amount}
        </button>
      ))}
      <Key value="back" dispatch={dispatch} className="flex-1" />
    </div>
  )
}

export function Keypad({ dispatch }: Props) {
  return (
    <div className="grid h-full grid-cols-3 grid-rows-4 gap-1.5">
      {KEYS.map((key) => (
        <Key key={key} value={key} dispatch={dispatch} className="text-[22px]" />
      ))}
    </div>
  )
}

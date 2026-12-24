import type { CSSProperties } from 'react'
import { Fish } from '@/features/fish/Fish'
import type { FishId } from '@/features/fish/catalog'
import { STRINGS } from '@/lib/strings'
import type { Item } from './collection'
import { Progress } from './Progress'
import { Stone } from './Stone'

type Props = { items: readonly Item[]; water: (item: Item) => string; onOpen: (id: FishId) => void }

/** The ones about to be earned, in full width: what the list is opened for. */
export function Closest({ items, water, onOpen }: Props) {
  return (
    <ul className="space-y-1">
      {items.map((item) => (
        <li key={item.id}>
          <button
            type="button"
            onClick={() => onOpen(item.id)}
            className="flex min-h-[84px] w-full items-center gap-4 rounded-card py-1.5 text-left transition-transform duration-150 ease-out active:scale-[0.98]"
          >
            <span
              className="flex h-[72px] w-[104px] shrink-0 items-center justify-center rounded-control"
              style={{ background: water(item), '--color-ink-3': 'color-mix(in oklab, var(--color-bg) 78%, #000)' } as CSSProperties}
            >
              {item.secret ? (
                <Stone fish={item.id} width={72} />
              ) : (
                <Fish variant={item.id} size={88} state="locked" />
              )}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[17px] leading-[22px] font-extrabold">{item.secret ? STRINGS.aquario.segredo : item.name}</span>
              <span className="mb-2 block text-[15px] leading-5 font-semibold text-ink-2">{item.how}</span>
              {item.progress ? <Progress {...item.progress} /> : null}
            </span>
          </button>
        </li>
      ))}
    </ul>
  )
}

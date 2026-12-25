import type { Ref } from 'react'
import { STRINGS } from '@/lib/strings'
import type { Item } from './collection'
import { stonesFor } from './panorama'
import { Stone, stoneOf } from './Stone'

type Props = { secrets: readonly Item[]; screen: number; layer: Ref<HTMLDivElement>; onOpen: (item: Item) => void }

/** The secrets, each on the river bed under its own stone. Pinned, and moved by hand to where the canvas has the bed. */
export function Stones({ secrets, screen, layer, onOpen }: Props) {
  return (
    <div className="sticky left-0 h-full overflow-clip" style={{ width: screen }}>
      <div ref={layer} className="absolute inset-0">
        {stonesFor(secrets.map((s) => s.id), screen).map(({ id, x, up }) => {
          const secret = secrets.find((s) => s.id === id)
          if (!secret) return null
          return (
            <button
              key={id}
              type="button"
              aria-label={[STRINGS.aquario.segredo, secret.how, secret.progress?.text].join(', ')}
              onClick={() => onOpen(secret)}
              className="group absolute p-2"
              style={{ bottom: up, left: x - (stoneOf(id)?.width ?? 0) / 2 - 8 }}
            >
              <span className="block origin-bottom transition-transform duration-150 ease-out group-active:scale-[0.96]">
                <Stone fish={id} />
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

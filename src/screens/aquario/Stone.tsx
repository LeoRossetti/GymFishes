import type { FishId } from '@/features/fish/catalog'
import { STONES, type Stone as Drawn } from '@/features/world/scenery/stone'
import { STRINGS } from '@/lib/strings'
import { SECRETS } from './panorama'

const RIVER = STONES.filter((s) => s.biome === 'rio')

/** Two drawings, each facing both ways. */
export const stoneOf = (id: FishId): Drawn | undefined => RIVER[SECRETS.indexOf(id) % RIVER.length]

/** A stone with its "?": all anybody may see of a secret. */
export function Stone({ fish, width }: { fish: FishId; width?: number }) {
  const drawn = stoneOf(fish)
  if (!drawn) return null
  const k = (width ?? drawn.width) / drawn.width
  const flip = SECRETS.indexOf(fish) % 4 > 1
  return (
    <span aria-hidden="true" className="relative block shrink-0" style={{ width: drawn.width * k, height: drawn.height * k }}>
      <img
        src={`data:image/svg+xml,${encodeURIComponent(drawn.svg)}`}
        alt=""
        draggable={false}
        className={`block h-full w-full ${flip ? '-scale-x-100' : ''}`}
      />
      <span
        className="absolute -translate-x-1/2 -translate-y-1/2 leading-none font-extrabold"
        style={{ left: (flip ? drawn.width - drawn.face[0] : drawn.face[0]) * k, top: drawn.face[1] * k, fontSize: 30 * k }}
      >
        {STRINGS.peixes.misterio}
      </span>
    </span>
  )
}

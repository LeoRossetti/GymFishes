import type { FishId } from '@/features/fish/catalog'
import { coloursOf } from '@/features/fish/colours'
import { Fish } from '@/features/fish/Fish'
import { waterCss } from '@/features/world/water'
import type { Biome } from '@/features/world/shot'
import { useTheme } from '@/features/theme/useTheme'
import { STRINGS } from '@/lib/strings'

type Props = { fish: FishId; water: Biome; value: string | undefined; onChange: (colour: string) => void }

/** The varieties, each a small one of itself in its own water; the big one in front of you wears what you touch. */
export function Colours({ fish, water, value, onChange }: Props) {
  const { theme } = useTheme()
  const all = coloursOf(fish)
  if (all.length < 2) return null
  const chosen = all.find((c) => c.id === value) ?? all[0]
  return (
    <div role="group" aria-label={STRINGS.aquario.cores} className="mt-5">
      <p aria-live="polite" className="text-[15px] leading-5 font-bold">
        {chosen?.name}
      </p>
      <div className="mt-2 grid grid-cols-4 gap-2.5">
        {all.map((c) => (
          <button
            key={c.id}
            type="button"
            aria-label={c.name}
            aria-pressed={c === chosen}
            onClick={() => onChange(c.id)}
            className={`flex h-14 items-center justify-center rounded-control outline-offset-2 transition-transform duration-150 ease-out active:scale-[0.96] ${
              c === chosen ? 'ring-[3px] ring-ink' : ''
            }`}
            style={{ background: waterCss(theme, water) }}
          >
            <Fish variant={fish} colour={c.id} size={64} />
          </button>
        ))}
      </div>
    </div>
  )
}

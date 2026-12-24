import type { FishId } from '@/features/fish/catalog'
import { useTheme } from '@/features/theme/useTheme'
import type { Biome } from '@/features/world/shot'
import { waterColours } from '@/features/world/water'
import { STRINGS } from '@/lib/strings'
import { Close } from '@/ui/icons'
import { Closest } from './Closest'
import type { Collection } from './collection'
import { Sheet } from './Sheet'
import { Tile } from './Tile'

type Props = {
  collection: Collection
  /** Lowered while one of its fish is at the glass. */
  away: boolean
  onOpen: (id: FishId) => void
  onClose: () => void
}

/** What the chest holds: every fish of the river and of the sea, with what is still missing for each. */
export function Album({ collection, away, onOpen, onClose }: Props) {
  const { theme } = useTheme()
  const t = STRINGS.aquario
  const at = (water: Biome, i: number) => waterColours(theme, water)[i] ?? 'transparent'
  const lit = (water: Biome) => `linear-gradient(${at(water, 0)}, ${at(water, 1)} 45%, ${at(water, 3)})`
  const dark = (water: Biome) => `linear-gradient(${at(water, 3)}, ${at(water, 5)} 55%, ${at(water, 6)})`
  const head = (
    <div className="flex items-center gap-3 pt-3 pb-2">
      <h2 className="text-[26px] leading-8 font-extrabold">{t.conquistas}</h2>
      <p className="flex-1 pt-1 text-[17px] leading-6 font-bold text-ink-2 tabular-nums">{t.contagem(collection.earned, collection.all.length)}</p>
      <button
        type="button"
        aria-label={t.fechar}
        onClick={onClose}
        className="-mr-2.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ink-2 transition-colors duration-100 active:bg-surface-2"
      >
        <Close size={24} strokeWidth={2.4} />
      </button>
    </div>
  )
  const nearest = collection.started ? t.quaseLa : t.paraComecar
  return (
    <Sheet label={t.conquistas} onClose={onClose} away={away} delay={0.26} scrim head={head} className="flex h-[calc(100dvh-env(safe-area-inset-top)-14px)] flex-col">
      <div className="-mx-5 min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-[calc(28px+env(safe-area-inset-bottom))]">
        {collection.closest.length > 0 ? (
          <section aria-label={nearest} className="pt-3">
            <h3 className="mb-1 text-[22px] leading-7 font-extrabold">{nearest}</h3>
            <Closest items={collection.closest} water={(item) => dark(item.water)} onOpen={onOpen} />
          </section>
        ) : (
          <p className="pt-3 text-[22px] leading-7 font-extrabold text-ok">{t.completa}</p>
        )}
        {(['rio', 'mar'] as const).map((water) => (
          <section key={water} aria-label={t[water]} className="pt-8">
            <h3 className="mb-3 text-[22px] leading-7 font-extrabold">{t[water]}</h3>
            <ul className="grid grid-cols-2 gap-3">
              {collection.all
                .filter((item) => item.water === water)
                .map((item) => (
                  <Tile key={item.id} item={item} lit={lit(water)} dark={dark(water)} onOpen={() => onOpen(item.id)} />
                ))}
            </ul>
          </section>
        ))}
      </div>
    </Sheet>
  )
}

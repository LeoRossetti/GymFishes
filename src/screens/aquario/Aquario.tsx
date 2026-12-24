import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router'
import { AnimatePresence } from 'motion/react'
import type { FishId } from '@/features/fish/catalog'
import { colourOf, variantOf } from '@/features/fish/colours'
import { preloadArt } from '@/features/fish/svg'
import type { UnlockEntry } from '@/features/fish/unlocks'
import { useGroupData } from '@/features/group/useGroupData'
import { useBootstrap } from '@/features/profile/useBootstrap'
import { PANORAMA } from '@/features/world/camera'
import { useShot, useWorldTap, type Swimmer } from '@/features/world/shot'
import { STRINGS } from '@/lib/strings'
import { SyncPill } from '@/screens/hoje/SyncPill'
import { useSaveProfile } from '@/screens/perfil/useSaveProfile'
import { useFreeWater } from '@/ui/useFreeWater'
import { Album } from './Album'
import './aquario.css'
import { Chest } from './Chest'
import { collectionOf, type Item } from './collection'
import { FishSheet } from './FishSheet'
import { Gear } from './Gear'
import { Stones } from './Stones'
import { useHeight } from './useHeight'
import { usePanorama } from './usePanorama'

/** A roaming fish has no depth of its own; the one at the glass stands in the middle of the water. */
const FLOOR_ML = 2000

export function Aquario() {
  const { userId, groupId, entries } = useGroupData()
  const profile = useBootstrap(userId).data?.profile
  if (!userId || !profile) return null
  return <Tank userId={userId} groupId={groupId} variant={profile.fish_variant} entries={entries} />
}

type Props = { userId: string; groupId: string | null | undefined; variant: string; entries: readonly UnlockEntry[] }
type Near = { id: FishId; colour: string | undefined }

function Tank({ userId, groupId, variant, entries }: Props) {
  const collection = useMemo(() => collectionOf(entries, userId, variant), [entries, userId, variant])
  const { save, busy, error, clearError } = useSaveProfile(userId)
  const mine = collection.all.find((f) => f.worn)
  const { scroller, layer, scroll, opensAt, screen, biome, onScroll, goTo } = usePanorama(mine?.water ?? 'rio')
  const { headRef, shoreRef, top, bottom } = useFreeWater()
  const [near, setNear] = useState<Near | null>(null)
  const [list, setList] = useState(false)
  const [sheetRef, sheetHeight] = useHeight()
  const item = near ? collection.all.find((f) => f.id === near.id) : undefined
  const t = STRINGS.aquario
  // Offline and never seen before: that one stays away, the others swim.
  useEffect(() => void preloadArt().catch(() => {}), [])

  const show = (found: Item | undefined) => {
    clearError()
    setNear(found ? { id: found.id, colour: found.colour ?? colourOf(found.id) } : null)
    // from the list, which hides the jump
    if (found && found.water !== biome) goTo(found.water, false)
  }
  const swimmer = (f: Item): Swimmer => ({
    key: f.worn ? userId : f.id,
    fish: f.id,
    colour: f.colour,
    ml: null,
    ...(f.earned ? {} : { shadow: true }),
    ...(near?.id === f.id ? { ml: FLOOR_ML / 2, size: Math.round(screen * 0.64), colour: near.colour } : {}),
  })
  const comes = item && !item.secret
  useShot({
    biome,
    top,
    bottom: comes && sheetHeight ? Math.min(bottom, window.innerHeight - sheetHeight) : bottom,
    floorMl: FLOOR_ML,
    cast: collection.all.filter((f) => !f.secret).map(swimmer),
    scroll,
  })
  useWorldTap((key) => {
    if (list) return
    show(collection.all.find((f) => (f.worn ? userId : f.id) === key && !f.secret))
  })

  return (
    <div className="relative min-h-0 flex-1 overflow-hidden">
      <div inert={Boolean(item) || list} className="absolute inset-0">
        <h1 className="sr-only">{t.titulo}</h1>
        <p className="sr-only">{t.paraOuvir}</p>
        <div ref={headRef} className="pointer-events-none absolute inset-x-0 top-0 z-10 px-5 pt-1 pb-2">
          <div className="flex items-center">
            <div role="group" aria-label={t.aguas} className="-ml-2 flex">
              {(['rio', 'mar'] as const).map((water) => (
                <button
                  key={water}
                  type="button"
                  aria-pressed={biome === water}
                  onClick={() => goTo(water)}
                  className="pointer-events-auto min-h-11 px-2 text-[22px] leading-7 font-extrabold"
                >
                  <span
                    className={`border-b-[3px] pb-0.5 transition-[border-color,opacity] duration-200 ease-out ${
                      biome === water ? 'border-ink' : 'border-transparent opacity-75'
                    }`}
                  >
                    {t[water]}
                  </span>
                </button>
              ))}
            </div>
            <p className="ml-auto text-[17px] leading-6 font-bold tabular-nums">
              {STRINGS.peixes.colecao(collection.earned, collection.all.length)}
            </p>
            <Link
              to="/aquario/ajustes"
              aria-label={t.ajustes}
              className="pointer-events-auto -mr-2.5 ml-1 flex h-11 w-11 items-center justify-center rounded-full transition-transform duration-150 ease-out active:scale-[0.94]"
            >
              <Gear />
            </Link>
          </div>
          <SyncPill groupId={groupId} />
        </div>

        <div
          ref={scroller}
          onScroll={onScroll}
          className={`panorama absolute inset-0 overflow-y-hidden overscroll-x-contain ${item ? 'overflow-x-hidden' : 'overflow-x-auto'}`}
        >
          <div className="h-full" style={{ width: PANORAMA }}>
            <Stones secrets={collection.all.filter((f) => f.secret)} screen={screen} opensAt={opensAt} layer={layer} onOpen={show} />
          </div>
        </div>

        <Chest open={list} onOpen={() => setList(true)} />
        <div ref={shoreRef} className="absolute inset-x-0 bottom-0" />
      </div>

      <AnimatePresence>
        {list ? (
          <Album
            key="lista"
            collection={collection}
            away={Boolean(item)}
            onOpen={(id) => show(collection.all.find((f) => f.id === id))}
            onClose={() => setList(false)}
          />
        ) : null}
      </AnimatePresence>
      <AnimatePresence>
        {item ? (
          <FishSheet
            key="peixe"
            ref={sheetRef}
            item={item}
            colour={near?.colour}
            onColour={(colour) => setNear({ id: item.id, colour })}
            busy={busy}
            error={error}
            onUse={() => void save({ fish_variant: variantOf(item.id, near?.colour) })}
            onClose={() => show(undefined)}
          />
        ) : null}
      </AnimatePresence>
    </div>
  )
}

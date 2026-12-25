import { FISH_IDS, isMystery, type FishId } from '@/features/fish/catalog'
import { MOUTH, PANORAMA } from '@/features/world/camera'
import type { Biome, Swimmer } from '@/features/world/shot'

/** The water at the middle of the screen. */
export const biomeAt = (scroll: number, screen: number): Biome => (scroll + screen / 2 < MOUTH ? 'rio' : 'mar')

export const clampScroll = (scroll: number, screen: number) => Math.min(PANORAMA - screen, Math.max(0, scroll))

/** The panorama comes to rest on pages of one screen. A fish always lives on the same one, whole: three of the river, three of the sea. */
export const PAGES: readonly (readonly FishId[])[] = [
  ['guppy', 'betta', 'goldfish', 'neon', 'corydora', 'colisa'],
  ['tucunare', 'dourado', 'tambaqui', 'pirarara'],
  ['pleco', 'pintado', 'pirarucu', 'nina'],
  ['clownfish', 'pufferfish', 'mahimahi', 'grouper'],
  ['barracuda', 'tuna', 'sailfish'],
  ['shark', 'whale'],
]
/** Pages in each water. */
export const EACH = PAGES.length / 2

export const pageOf = (id: FishId) => PAGES.findIndex((page) => page.includes(id))
export const firstOf = (water: Biome) => (water === 'rio' ? 0 : EACH)

/** Where a page begins, in panorama px: evenly from one end of its water to the other. */
export function stopOf(page: number, screen: number): number {
  const [from, wide] = page < EACH ? [0, MOUTH] : [MOUTH, PANORAMA - MOUTH]
  return from + ((page % EACH) * (wide - screen)) / (EACH - 1)
}

/** The page most in view. */
export const pageAt = (scroll: number, screen: number) =>
  PAGES.reduce((best, _, i) => (Math.abs(stopOf(i, screen) - scroll) < Math.abs(stopOf(best, screen) - scroll) ? i : best), 0)

/** px over the shore: a fish on the sand lies behind the chest and the stones, not under them. */
const SAND = 68

export function tankOf(id: FishId, screen: number): NonNullable<Swimmer['tank']> {
  const left = stopOf(pageOf(id), screen)
  return { left, right: left + screen, lift: SAND }
}

export type Place = { id: FishId; /** Its middle, in panorama px. */ x: number; /** How far up the bed it lies, px. */ up: number }

/** The easiest one first. */
export const SECRETS = FISH_IDS.filter(isMystery)

/** Each on the page where its fish will swim, left of the plus; the second of a page behind it. It keeps its place while the others are earned. */
export function stonesFor(ids: readonly FishId[], screen: number): Place[] {
  return SECRETS.filter((id) => ids.includes(id)).map((id) => {
    const back = SECRETS.find((o) => pageOf(o) === pageOf(id)) !== id
    return { id, x: Math.round(stopOf(pageOf(id), screen) + screen * (back ? 0.5 : 0.24)), up: back ? 48 : 0 }
  })
}

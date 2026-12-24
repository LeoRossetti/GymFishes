import { mlAt } from '@/features/world/depth'
import type { Shot, Swimmer } from '@/features/world/shot'

/** px of water beyond the screen, over it and under it: more below, where rocks and plants stand up from the sand. */
const [OVER, UNDER] = [160, 320]
/** ml on top of the scale, which here only says how dark it is. Far more than anybody drinks; a day's worth while there is a shadow to tell from it. */
const DARK_ML = 60_000
const DUSK_ML = 1800

/** Open water with no surface and no sand on the screen, and the guest in the middle of its free part, at `y`. */
export function deep(y: number, height: number, guests: readonly Omit<Swimmer, 'ml'>[], dark = true): Omit<Shot, 'biome'> {
  const water = { top: -OVER, bottom: height + UNDER, fullMl: dark ? DARK_ML : DUSK_ML }
  return { ...water, cast: guests.map((g) => ({ ...g, ml: mlAt(y, water) })) }
}

import type { Shot, Swimmer } from '@/features/world/shot'

/** px of water beyond the screen, over it and under it: more below, where rocks and plants stand up from the sand. */
const [OVER, UNDER] = [160, 320]
/** `depthsOf`'s water over the first ml and under the last. */
const PAD = 48
/** ml at the bottom. Far more than anybody drinks, so it is dark; a day's worth while there is a shadow to tell from it. */
const DARK_ML = 60_000
const DUSK_ML = 1800

/** Open water with no surface and no sand on the screen, and the guest in the middle of its free part, at `y`. */
export function deep(y: number, height: number, guests: readonly Omit<Swimmer, 'ml'>[], dark = true): Omit<Shot, 'biome'> {
  const [surface, floor, floorMl] = [-OVER, height + UNDER, dark ? DARK_ML : DUSK_ML]
  if (!guests.length) return { top: surface, bottom: floor, floorMl, cast: [] }
  // for somebody at a depth the column is half as tall again as the water asked for
  const half = (floor - surface) / 3
  const ml = (floorMl * (y - surface - PAD)) / (floor - surface - 2 * PAD)
  return { top: y - half, bottom: y + half, floorMl, cast: guests.map((g) => ({ ...g, ml })) }
}

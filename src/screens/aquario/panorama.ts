import { FISH_IDS, isMystery, type FishId } from '@/features/fish/catalog'
import { homeOf, MOUTH, PANORAMA } from '@/features/world/camera'
import type { Biome } from '@/features/world/shot'

/** The water at the middle of the screen. */
export const biomeAt = (scroll: number, screen: number): Biome => (scroll + screen / 2 < MOUTH ? 'rio' : 'mar')

export const clampScroll = (scroll: number, screen: number) => Math.min(PANORAMA - screen, Math.max(0, scroll))

export type Place = { id: FishId; /** Its middle, in panorama px. */ x: number }

/** The easiest one first. */
export const SECRETS = FISH_IDS.filter(isMystery)

/**
 * Where each secret lies on the river bed, on open ground between the big pieces. The easiest one is on the screen the
 * river opens with, left of the plus; the others follow downstream. Each keeps its place while the others are earned.
 */
export function stonesFor(ids: readonly FishId[], screen: number): Place[] {
  const places = [homeOf('rio') + screen * 0.24, MOUTH * 0.57, MOUTH * 0.73, MOUTH * 0.9]
  return SECRETS.flatMap((id, nth) => (ids.includes(id) ? [{ id, x: Math.round(places[nth] ?? MOUTH / 2) }] : []))
}

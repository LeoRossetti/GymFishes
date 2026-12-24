// What Christmas adds to a tube's scene, on the scene's own ladder: at every step from 0,67 L to 1,67 L a drink
// brings one more Christmas piece along with the river's or the reef's. `buildScene` paints them over the scene.
import type { IdSpace } from '../aquarium/art/prims'
import type { TubeWater } from '../aquarium/color'
import type { Habitat } from '../fish/catalog'
import { coralTree, gift, logSnow, pine, rockSnow, rootLights, tinyHat, wreath } from './tube-art'

type NatalPiece = { at: number; name: string; draw: (ids: IdSpace, water: TubeWater) => string }

/** The river's bed and the reef's sand (their `bed` and `sand` tones), for the heap at a present's foot. */
const BED = { base: '#4F6A4E', line: '#1E3024' }
const SAND = { base: '#9C9E8F', line: '#3A3C36' }

const PIECES: Record<Habitat, readonly NatalPiece[]> = {
  fresh: [
    { at: 667, name: 'natal-rock-snow', draw: rockSnow },
    { at: 1000, name: 'natal-pine', draw: pine },
    { at: 1000, name: 'natal-log-snow', draw: logSnow },
    { at: 1333, name: 'natal-gift', draw: (ids, water) => gift(ids, water, 33, 206, 9, 'river', BED) },
    { at: 1333, name: 'natal-crab-hat', draw: () => tinyHat(126, 189, 4, 0.3) },
    { at: 1667, name: 'natal-root-lights', draw: rootLights },
  ],
  salt: [
    { at: 667, name: 'natal-gift', draw: (ids, water) => gift(ids, water, 21, 205.5, -8, 'reef', SAND) },
    { at: 1000, name: 'natal-coral-tree', draw: coralTree },
    { at: 1333, name: 'natal-wreath', draw: wreath },
    { at: 1667, name: 'natal-seahorse-hat', draw: () => tinyHat(16.4, 98.8, 4, 0.36) },
  ],
}

/** The Christmas pieces a tube holding `ml` shows, each in its own `<g data-piece>` so it fades in like the rest. */
export function natalScene(habitat: Habitat, ml: number, water: TubeWater, ids: IdSpace): string {
  return PIECES[habitat].filter((p) => ml >= p.at).map((p) => `<g data-piece="${p.name}">${p.draw(ids, water)}</g>`).join('')
}

/** The part above the water: the lights go up the mangrove's root with it (compare `riverInAir`). */
export function natalInAir(habitat: Habitat, ml: number): string {
  return habitat === 'fresh' && ml >= 1667 ? `<g data-piece="natal-root-lights">${rootLights()}</g>` : ''
}

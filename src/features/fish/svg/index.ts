import { FISH_IDS, type FishId } from '../catalog'
import { variantOf } from '../colours'
import type { Colour, FishArt } from './types'

export type { FishArt } from './types'

/** Everyone but the cat, who is drawn in `features/cats`. */
export type DrawnFish = Exclude<FishId, 'nina'>

export function isDrawn(id: FishId): id is DrawnFish {
  return id !== 'nina'
}

type Drawing = { art: FishArt; colours?: readonly Colour[] }

/**
 * One file per fish, fetched when it is first drawn: together they weigh more than the rest of the app's own code.
 * The worker precaches every file, so a fish never seen before still appears offline.
 */
export const DRAWINGS: Record<DrawnFish, () => Promise<Drawing>> = {
  guppy: () => import('./guppy').then((m) => ({ art: m.guppy, colours: m.guppyColours })),
  betta: () => import('./betta').then((m) => ({ art: m.betta, colours: m.bettaColours })),
  goldfish: () => import('./goldfish').then((m) => ({ art: m.goldfish, colours: m.goldfishColours })),
  neon: () => import('./neon').then((m) => ({ art: m.neon })),
  corydora: () => import('./corydora').then((m) => ({ art: m.corydora, colours: m.corydoraColours })),
  colisa: () => import('./colisa').then((m) => ({ art: m.colisa, colours: m.colisaColours })),
  pleco: () => import('./pleco').then((m) => ({ art: m.pleco, colours: m.plecoColours })),
  clownfish: () => import('./clownfish').then((m) => ({ art: m.clownfish, colours: m.clownfishColours })),
  tucunare: () => import('./tucunare').then((m) => ({ art: m.tucunare })),
  pufferfish: () => import('./pufferfish').then((m) => ({ art: m.pufferfish })),
  pirarara: () => import('./pirarara').then((m) => ({ art: m.pirarara })),
  dourado: () => import('./dourado').then((m) => ({ art: m.dourado })),
  tambaqui: () => import('./tambaqui').then((m) => ({ art: m.tambaqui })),
  mahimahi: () => import('./mahimahi').then((m) => ({ art: m.mahimahi })),
  grouper: () => import('./grouper').then((m) => ({ art: m.grouper })),
  pintado: () => import('./pintado').then((m) => ({ art: m.pintado })),
  barracuda: () => import('./barracuda').then((m) => ({ art: m.barracuda })),
  pirarucu: () => import('./pirarucu').then((m) => ({ art: m.pirarucu })),
  tuna: () => import('./tuna').then((m) => ({ art: m.tuna })),
  whale: () => import('./whale').then((m) => ({ art: m.whale })),
  sailfish: () => import('./sailfish').then((m) => ({ art: m.sailfish })),
  shark: () => import('./shark').then((m) => ({ art: m.shark })),
}

/** What was drawn so far, by stored variant: `guppy`, `guppy:azul`. */
const drawn = new Map<string, FishArt>()
const heard = new Set<() => void>()

/** The art if it is already here. */
export function artNow(fish: DrawnFish, colour?: string): FishArt | undefined {
  return drawn.get(variantOf(fish, colour))
}

export async function loadArt(fish: DrawnFish, colour?: string): Promise<FishArt> {
  const { art, colours } = await DRAWINGS[fish]()
  const variant = variantOf(fish, colour)
  const known = drawn.get(variant)
  if (known) return known
  const picked = variant === fish ? art : (colours?.find((c) => c.id === colour)?.art() ?? art)
  drawn.set(variant, picked)
  heard.forEach((f) => f())
  return picked
}

/** Every fish in its default colour, ahead of time: for a page about to show them all, and for tests. */
export async function preloadArt(): Promise<void> {
  await Promise.all(FISH_IDS.filter(isDrawn).map((fish) => loadArt(fish)))
}

/** Calls back whenever a drawing arrives. */
export function onArt(f: () => void): () => void {
  heard.add(f)
  return () => void heard.delete(f)
}

import type { DayKey } from '@/lib/dates'
import { formatVolume } from '@/lib/format'
import { STRINGS } from '@/lib/strings'

/**
 * The four starters, then the achievements from the quickest to the slowest for the regular user of
 * `regularUser.fixture.ts`. It is the gallery order and the priority among fish unlocked by the same register.
 * The last one is a cat.
 */
export const FISH_IDS = [
  'guppy',
  'betta',
  'goldfish',
  'neon',
  'corydora',
  'colisa',
  'pleco',
  'clownfish',
  'tucunare',
  'pufferfish',
  'pirarara',
  'dourado',
  'tambaqui',
  'mahimahi',
  'grouper',
  'pintado',
  'barracuda',
  'pirarucu',
  'tuna',
  'whale',
  'sailfish',
  'shark',
  'nina',
] as const

export type FishId = (typeof FISH_IDS)[number]

/**
 * The day version 2 goes live: set it at the release. The new fish count registers from this day on, so nobody
 * opens the app and finds them already earned.
 */
export const SINCE: DayKey = '2026-12-25'

/**
 * An achievement: every kind is an all-time fact of your own registers, so a fish never re-locks.
 * `recent` leaves out the registers before `SINCE`.
 */
export type Unlock = (
  | { kind: 'starter' }
  | { kind: 'streak'; days: number }
  | { kind: 'mornings'; before: number; days: number }
  | { kind: 'goalDays'; ml: number; days: number }
  | { kind: 'days'; days: number }
  | { kind: 'count'; registers: number }
  | { kind: 'volume'; ml: number }
) & { recent?: true }

/**
 * The ladder (M10 spec §3, eased 2026-11-13 and 2026-12-24): the first new fish on day 2, nothing that asks for
 * more than 2 L in a day, and someone who misses about a day a week and drinks about 1,7 L has every fish by day
 * 100 and Nina two weeks later.
 */
export const UNLOCKS: Record<FishId, Unlock> = {
  guppy: { kind: 'starter' },
  betta: { kind: 'starter' },
  goldfish: { kind: 'starter' },
  neon: { kind: 'starter' },
  corydora: { kind: 'days', days: 2, recent: true },
  colisa: { kind: 'count', registers: 6, recent: true },
  pleco: { kind: 'volume', ml: 4000, recent: true },
  clownfish: { kind: 'streak', days: 3 },
  tucunare: { kind: 'streak', days: 5 },
  pufferfish: { kind: 'mornings', before: 10, days: 5 },
  pirarara: { kind: 'volume', ml: 20_000, recent: true },
  dourado: { kind: 'count', registers: 75 },
  tambaqui: { kind: 'goalDays', ml: 2000, days: 5 },
  mahimahi: { kind: 'days', days: 30 },
  grouper: { kind: 'volume', ml: 60_000 },
  pintado: { kind: 'days', days: 50 },
  barracuda: { kind: 'streak', days: 10 },
  pirarucu: { kind: 'streak', days: 14 },
  tuna: { kind: 'goalDays', ml: 2000, days: 15 },
  whale: { kind: 'days', days: 75 },
  sailfish: { kind: 'count', registers: 250 },
  shark: { kind: 'volume', ml: 150_000 },
  nina: { kind: 'days', days: 100 },
}

/** Shown as a "?" until earned: neither the shape nor the name may appear anywhere before that. */
const MYSTERIES: ReadonlySet<FishId> = new Set<FishId>(['corydora', 'colisa', 'pleco', 'pirarara', 'nina'])

export function isMystery(id: FishId): boolean {
  return MYSTERIES.has(id)
}

/** Where it lives: the river or the sea. */
export type Habitat = 'fresh' | 'salt'

export const HABITAT: Record<FishId, Habitat> = {
  guppy: 'fresh',
  betta: 'fresh',
  goldfish: 'fresh',
  neon: 'fresh',
  clownfish: 'salt',
  pufferfish: 'salt',
  tucunare: 'fresh',
  tambaqui: 'fresh',
  dourado: 'fresh',
  barracuda: 'salt',
  mahimahi: 'salt',
  grouper: 'salt',
  pintado: 'fresh',
  pirarucu: 'fresh',
  tuna: 'salt',
  sailfish: 'salt',
  shark: 'salt',
  whale: 'salt',
  corydora: 'fresh',
  colisa: 'fresh',
  pleco: 'fresh',
  pirarara: 'fresh',
  nina: 'fresh',
}

export function habitatOf(id: FishId): Habitat {
  return HABITAT[id]
}

export const STARTERS: readonly FishId[] = FISH_IDS.filter((id) => UNLOCKS[id].kind === 'starter')

/**
 * The gate. `true` offered every fish (thirteen then) from 2026-09-24 until the achievements arrived
 * the same day; it stays as the one-line switch should Leo ever want every fish open again.
 */
export const ALL_FISH_AVAILABLE = false

/** 3, 5, 10, 14: read off the catalog so the streak celebration and the streak fish can never disagree. */
export const STREAK_MILESTONES: readonly number[] = FISH_IDS.flatMap((id) => {
  const u = UNLOCKS[id]
  return u.kind === 'streak' ? [u.days] : []
})

/**
 * The fish M10 dropped, each shown as the fish that took its place (M10 spec §3): the four of the old set, and
 * the swordfish drawn first for the octopus's slot, which Leo turned into the sailfish.
 */
const REPLACED = new Map<string, FishId>([
  ['seahorse', 'barracuda'],
  ['octopus', 'sailfish'],
  ['swordfish', 'sailfish'],
  ['turtle', 'mahimahi'],
  ['dolphin', 'grouper'],
])

/**
 * `profiles.fish_variant` is free text in the DB, `guppy` or `guppy:azul` (the colour is `colourOf`'s): a dropped
 * fish becomes its replacement, anything else we don't draw the default guppy.
 */
export function fishOf(value: string): FishId {
  const [name = ''] = value.split(':')
  return FISH_IDS.find((id) => id === name) ?? REPLACED.get(name) ?? 'guppy'
}

/** The real name: only for a fish that is earned. Anywhere a locked one can appear, use `shownName`. */
export function fishName(id: FishId): string {
  return STRINGS.peixes.nomes[id]
}

/** The name to show or to read out: "?" while a mystery is locked. */
export function shownName(id: FishId, unlocked: boolean): string {
  return isMystery(id) && !unlocked ? STRINGS.peixes.misterio : fishName(id)
}

/** The achievement's name: under a locked fish in the gallery (spec §5.5) and on the unlock screen (§7). */
export function unlockLabel(u: Unlock): string {
  switch (u.kind) {
    case 'starter':
      return STRINGS.peixes.inicial
    case 'streak':
      return STRINGS.peixes.sequenciaDias(u.days)
    case 'mornings':
      return STRINGS.peixes.antesDasEmDias(u.before, u.days)
    case 'goalDays':
      return STRINGS.peixes.diasCom(u.days, formatVolume(u.ml))
    case 'days':
      return STRINGS.peixes.diasComRegistro(u.days)
    case 'count':
      return STRINGS.peixes.registros(u.registers)
    case 'volume':
      return STRINGS.peixes.acumulados(formatVolume(u.ml))
  }
}

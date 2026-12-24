import { STRINGS } from '@/lib/strings'
import { fishOf, type FishId } from './catalog'

export type NamedColour = { id: string; name: string }

const NAMES: Partial<Record<FishId, Readonly<Record<string, string>>>> = STRINGS.peixes.cores

/** The colours to choose from, the default first; none for a fish that has only one. */
export function coloursOf(fish: FishId): NamedColour[] {
  return Object.entries(NAMES[fish] ?? {}).map(([id, name]) => ({ id, name }))
}

const known = (fish: FishId, colour: string | undefined) => {
  const all = coloursOf(fish)
  return all.find((c) => c.id === colour) ?? all[0]
}

/** The colour in a stored variant (`guppy:azul`): the default when it names none or one we don't draw. */
export function colourOf(value: string): string | undefined {
  const fish = fishOf(value)
  const [name, colour] = value.split(':')
  return known(fish, name === fish ? colour : undefined)?.id
}

/** What `profiles.fish_variant` stores: the plain fish for the default colour, else `guppy:azul`. */
export function variantOf(fish: FishId, colour?: string): string {
  const id = known(fish, colour)?.id
  return id === undefined || id === coloursOf(fish)[0]?.id ? fish : `${fish}:${id}`
}

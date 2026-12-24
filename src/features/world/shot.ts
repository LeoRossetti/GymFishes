import { useEffect, useLayoutEffect, useRef } from 'react'
import type { FishId } from '@/features/fish/catalog'

export type Biome = 'rio' | 'mar'

export type Swimmer = {
  /** Who it is across screens: the same key keeps swimming and goes to its new depth. */
  key: string
  fish: FishId
  colour?: string
  /** How deep it swims, as water drunk; `null` roams its whole biome. */
  ml: number | null
  /** px from nose to tail; the species' own size at that place if left out. */
  size?: number
  /** See-through: where you would land. */
  ghost?: boolean
  /** Far away and dark: a locked fish. */
  shadow?: boolean
}

/** What a screen asks to see. Lengths are CSS px of the visible water. */
export type Shot = {
  biome: Biome
  /** The water left free by the page: under the placar, above the shore. */
  top: number
  bottom: number
  cast: readonly Swimmer[]
  /** ml at the floor. */
  floorMl: number
  /** Depths marked on the right edge, in ml. */
  ticks?: readonly number[]
  /** Aquário: how far the panorama is scrolled, px. */
  scroll?: number
}

/** One listener list per kind of news: the canvas lives outside React. */
function channel<T extends unknown[]>() {
  const heard = new Set<(...news: T) => void>()
  return {
    on: (f: (...news: T) => void) => {
      heard.add(f)
      return () => void heard.delete(f)
    },
    say: (...news: T) => heard.forEach((f) => f(...news)),
  }
}

const shots = channel<[]>()
const taps = channel<[key: string | null, x: number, y: number]>()
const meals = channel<[key: string]>()

/** Every mounted `useShot`, the newest last: a sheet over a screen has the water until it closes. */
const held: { shot: Shot }[] = []
let shot: Shot | null = null
let written = ''

export const currentShot = () => shot
export const subscribeShot = shots.on
export const onFeed = meals.on
/** A register: that fish comes up to eat. */
export const feed = meals.say
/** The world's side of `useWorldTap`. */
export const emitTap = taps.say

function show(next: Shot): void {
  const text = JSON.stringify(next)
  if (text === written) return
  shot = next
  written = text
  shots.say()
}

/** For tests: an empty sea. */
export function clearShot(): void {
  held.length = 0
  shot = null
  written = ''
}

/** The screen's only way in. The last view stays when a screen leaves, so the next one glides from it. */
export function useShot(next: Shot): void {
  const slot = useRef({ shot: next }).current
  useLayoutEffect(() => {
    held.push(slot)
    return () => {
      const at = held.indexOf(slot)
      if (at >= 0) held.splice(at, 1)
      const top = held.at(-1)
      if (top) show(top.shot)
    }
  }, [slot])
  useLayoutEffect(() => {
    slot.shot = next
    if (held.at(-1) === slot) show(next)
  })
}

/** A tap on the water: the key of the fish under the finger, or `null`. */
export function useWorldTap(on: (key: string | null, x: number, y: number) => void): void {
  const latest = useRef(on)
  latest.current = on
  useEffect(() => taps.on((...tap) => latest.current(...tap)), [])
}

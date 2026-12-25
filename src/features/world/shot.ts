import { useEffect, useLayoutEffect, useRef } from 'react'
import type { FishId } from '@/features/fish/catalog'
import type { Accent } from '@/lib/accents'

export type Biome = 'rio' | 'mar'

export type Swimmer = {
  /** Who it is across screens: the same key keeps swimming and goes to its new level. */
  key: string
  fish: FishId
  colour?: string
  /** What it drank, which is how high it swims; `null` roams its whole biome. */
  ml: number | null
  /** px from nose to tail; the species' own size at that place if left out. */
  size?: number
  /** Whose it is, on the thermometer and under the fish; without them it is nobody's. */
  name?: string
  accent?: Accent
  /** See-through: where a fish would land, by the key of that fish. */
  ghost?: string
  /** Far away and dark: a locked fish. */
  shadow?: boolean
  /** Its own water in a panorama: from where to where, px, and how far over the floor it ends. Without one the screen holds it. */
  tank?: { left: number; right: number; lift: number }
}

/** What a screen asks to see. Lengths are CSS px of the visible water. */
export type Shot = {
  biome: Biome
  /** The water left free by the page: under the placar, above the shore. */
  top: number
  bottom: number
  cast: readonly Swimmer[]
  /** ml on top of the scale; nothing drunk is at the bottom. */
  fullMl: number
  /** The thermometer at the right edge, and a name under each fish. */
  scale?: boolean
  /** The river of a day: ml both drank together, which is how much of the scenery has grown. Without it all of it is there. */
  drunk?: number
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
/** Where the finger has scrolled the panorama to, until a shot says something new about it. */
let panned: number | null = null
/** How far the ground at `bottom` is pulled up, and by what: the shore of a screen, or the add sheet over it. */
const lifted: { shore?: Lift; sheet?: Lift } = {}
type Lift = { px: number; bottom: number }

export const currentShot = () => shot
export const subscribeShot = shots.on
export const onFeed = meals.on
/** A register: that fish comes up to eat. */
export const feed = meals.say
/** The world's side of `useWorldTap`. */
export const emitTap = taps.say

function show(next: Shot): void {
  // a screen that has not been measured yet: the last view stays
  if (next.bottom < next.top) return
  const text = JSON.stringify(next)
  if (text === written) return
  if (next.scroll !== shot?.scroll) panned = null
  shot = next
  written = text
  shots.say()
}

/** For tests: an empty sea. */
export function clearShot(): void {
  held.length = 0
  shot = null
  written = ''
  panned = view = null
  lifted.shore = lifted.sheet = undefined
  covered = false
}

/** The panorama under a finger: straight from the scroll event, without a render. The shot's own `scroll` only has to be right when it changes. */
export function setScroll(px: number): void {
  panned = px
  pans.say()
}
const pans = channel<[]>()
export const onScroll = pans.on
/** Where the panorama is now; nothing for a screen that stands still. */
export const scrollNow = () => (shot?.scroll === undefined ? undefined : (panned ?? shot.scroll))

/** Where the picture has the camera in the panorama, which glides in from another tab before it stands where the scroll is. For whoever lies on the bed. */
export function setView(x: number): void {
  if (x === view) return
  view = x
  views.say()
}
let view: number | null = null
const views = channel<[]>()
export const onView = views.on
export const viewNow = () => view

/** The ground on its way up, px over the `bottom` of its shot: straight from the scroll or the animation, like `setScroll`. Null when it leaves. */
export function setLift(by: 'shore' | 'sheet', px: null): void
export function setLift(by: 'shore' | 'sheet', px: number, bottom: number): void
export function setLift(by: 'shore' | 'sheet', px: number | null, bottom = 0): void {
  lifted[by] = px === null ? undefined : { px, bottom }
  lifts.say()
}
const lifts = channel<[]>()
export const onLift = lifts.on
/** How far up the ground of this view is; null for one whose ground nobody pulls. A sheet that keeps the ground of its screen has it, too. */
export function liftNow(): number | null {
  const all = [lifted.shore, lifted.sheet].flatMap((l) => (l && l.bottom === shot?.bottom ? [l.px] : []))
  return all.length ? Math.max(...all) : null
}

/** A sheet covers all of the water but its rim: nothing in it has to move. */
export const setCovered = (on: boolean) => void (covered = on)
let covered = false
export const isCovered = () => covered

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

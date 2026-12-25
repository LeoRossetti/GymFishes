import { useReducedMotion } from 'motion/react'
import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import { homeOf } from './camera'
import type { Water } from './engine'
import { moveTags, NameTags, type Place } from './NameTags'
import { Nina, type Pets } from './Nina'
import { currentShot, emitTap, onScroll, scrollNow, setView, subscribeShot } from './shot'
import { StillWater } from './StillWater'
import type { Squeeze } from './squeeze'
import { moveMarks, Thermometer } from './Thermometer'
import { onGlass } from './touch'

/** What the living water needs. Without it (and in tests) the still picture stays. */
const canLive = () => typeof WebGL2RenderingContext !== 'undefined'

/** The water behind the whole app. The page lies over it; screens say with `useShot` what they want to see. */
export function World() {
  const shot = useSyncExternalStore(subscribeShot, currentShot)
  const reduced = useReducedMotion() ?? false
  const root = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const strip = useRef<HTMLDivElement>(null)
  const tags = useRef<HTMLDivElement>(null)
  const marks = useRef<HTMLDivElement>(null)
  const pressed = useRef<Squeeze | null>(null)
  const drawn = useRef(false)
  const places = useRef<readonly Place[]>([])
  // asking the window on every frame makes the page lay everything out; a new width is a new shot anyway
  const wide = useRef(0)
  const water = useRef<Water | null>(null)
  const pets = useRef<Pets>(new Map())
  const x = useRef(0)
  const cameraX = useCallback(() => x.current, [])
  const [living, setLiving] = useState(false)
  /** The canvas has faded in: nothing under it can be seen any more. */
  const [covered, setCovered] = useState(false)

  const pan = useCallback((to: number) => {
    // straight to where the panorama stands: while the camera glides in from another tab, she stays in the picture
    const at = scrollNow()
    x.current = at ?? to
    setView(to)
    if (strip.current) strip.current.style.transform = at === undefined ? '' : `translateX(${-at}px)`
  }, [])

  /** The names go along with their fish, and with Nina, who swims over the canvas. */
  const name = useCallback((fish: readonly Place[] = places.current) => {
    places.current = fish
    const now = pressed.current?.shot ?? currentShot()
    if (!tags.current || !now?.scale) return
    const cats = [...pets.current].flatMap(([key, pet]) => {
      const cat = pet.seen()
      return cat ? [{ key, x: cat.x, y: cat.y, down: cat.tall * 0.34 }] : []
    })
    moveTags(tags.current, [...fish, ...cats], now, wide.current)
  }, [])

  /** Whatever stands over the canvas goes up with the river, without a render. */
  const press = useCallback((to: Squeeze | null) => {
    const was = pressed.current
    // one frame after the marks are back: with it they would lose what keeps them from gliding there
    if (!to && !was) return void root.current?.removeAttribute('data-pulled')
    pressed.current = to
    // she swims on under it, and the river goes with her
    pets.current.forEach((pet) => pet.press(to))
    if (to?.lift === was?.lift && !drawn.current) return
    drawn.current = false
    const now = to?.shot ?? currentShot()
    root.current?.setAttribute('data-pulled', '')
    if (marks.current && now) moveMarks(marks.current, now)
  }, [])
  // a render puts everything where it is in a river nobody pulls
  useEffect(() => void (drawn.current = true))

  useEffect(() => {
    const el = canvas.current
    if (!el || !canLive()) return
    let gone = false
    const moved = (to: number, fish: readonly Place[] | null, squeeze: Squeeze | null) => {
      pan(to)
      press(squeeze)
      if (fish) name(fish)
    }
    const start = async () => {
      const { startWater } = await import('./engine')
      if (gone || water.current) return
      const made = await startWater(el, { moved, living: () => setLiving(true), cat: () => pets.current.values().next().value?.at() ?? null, rock: (by, dt) => pets.current.forEach((pet) => pet.rock(by, dt)), visit: (px, py) => pets.current.get(currentShot()?.cast[0]?.key ?? '')?.visit(px, py) }, reduced)
      if (gone || water.current) made?.stop()
      else water.current = made
    }
    const stop = () => {
      water.current?.stop()
      water.current = null
      press(null)
      press(null)
      setLiving(false)
      setCovered(false)
    }
    const lost = (e: Event) => {
      e.preventDefault()
      stop()
    }
    // without the engine (offline, never loaded) the still picture is the picture
    const back = () => void start().catch(() => {})
    el.addEventListener('webglcontextlost', lost)
    el.addEventListener('webglcontextrestored', back)
    back()
    return () => {
      gone = true
      el.removeEventListener('webglcontextlost', lost)
      el.removeEventListener('webglcontextrestored', back)
      stop()
    }
  }, [reduced, pan, name, press])

  // who is not on the canvas follows the panorama without it, too
  useEffect(() => {
    if (living) return
    const follow = () => pan(scrollNow() ?? homeOf(currentShot()?.biome ?? 'rio'))
    follow()
    const off = [onScroll(follow), subscribeShot(follow)]
    return () => off.forEach((f) => f())
  }, [living, pan])

  // without the canvas the fish stand still, and only Nina has to be followed
  const cat = shot?.cast.some((s) => s.fish === 'nina') ?? false
  useLayoutEffect(() => {
    const el = root.current
    if (living || !shot?.scale || !el) return
    let raf = 0
    const follow = () => {
      name(stillPlaces(el))
      if (cat && !reduced) raf = requestAnimationFrame(follow)
    }
    follow()
    return () => cancelAnimationFrame(raf)
  }, [living, shot, cat, reduced, name])

  useEffect(() => {
    const el = root.current
    if (!el) return
    return onGlass(el, {
      tap(px, py) {
        const pet = [...pets.current].find(([, p]) => p.tap(px, py))?.[0]
        const fish = water.current ? water.current.tap(px, py) : stillAt(el, px, py)
        emitTap(pet ?? fish, px, py)
      },
      hold: (at) => water.current?.hold(at),
    })
  }, [])

  const width = screenWidth()
  wide.current = width
  return (
    <div ref={root} aria-hidden="true" className="absolute inset-0 overflow-hidden">
      {covered ? null : <StillWater shot={shot} />}
      <canvas ref={canvas} onTransitionEnd={() => setCovered(living)} className="absolute inset-0 block size-full transition-opacity duration-300" style={{ opacity: living ? 1 : 0 }} />
      <div ref={strip} className="absolute inset-0">
        {/* by their place: she swims on when she becomes somebody's, who has another key */}
        {shot?.cast.filter((s) => s.fish === 'nina' && !s.ghost).map((s, i) => (
          <Nina key={i} shot={shot} swimmer={s} width={width} still={reduced} pets={pets} x={cameraX} onReady={name} />
        ))}
      </div>
      {shot ? <NameTags ref={tags} shot={shot} /> : null}
      {shot?.scale ? <Thermometer ref={marks} shot={shot} still={reduced} /> : null}
    </div>
  )
}

const screenWidth = () => Math.min(430, window.innerWidth)

/** Where the still fish are: the drawing's box has water over and under the body. */
function stillPlaces(root: Element): Place[] {
  const { left, top } = root.getBoundingClientRect()
  return [...root.querySelectorAll<HTMLElement>('[data-swimmer]:has([data-fish]:not([data-fish=nina]))')].map((el) => {
    const box = el.getBoundingClientRect()
    return { key: el.dataset.swimmer ?? '', x: box.left - left + box.width / 2, y: box.top - top + box.height / 2, down: box.width * 0.24 }
  })
}

/** Whose still picture is there. */
function stillAt(root: Element, x: number, y: number): string | null {
  const box = root.getBoundingClientRect()
  const hit = [...root.querySelectorAll<HTMLElement>('[data-swimmer]:not(:has([data-fish="nina"]))')].findLast((s) => {
    const r = s.getBoundingClientRect()
    return x + box.left > r.left && x + box.left < r.right && y + box.top > r.top && y + box.top < r.bottom
  })
  return hit?.dataset.swimmer ?? null
}

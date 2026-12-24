import { useReducedMotion } from 'motion/react'
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { formatVolume } from '@/lib/format'
import { homeOf } from './camera'
import { depthY } from './depth'
import type { Water } from './engine'
import { Nina, type Pets } from './Nina'
import { currentShot, emitTap, onScroll, scrollNow, subscribeShot } from './shot'
import { StillWater } from './StillWater'
import { onGlass } from './touch'

/** What the living water needs. Without it (and in tests) the still picture stays. */
const canLive = () => typeof WebGL2RenderingContext !== 'undefined'

/** The water behind the whole app. The page lies over it; screens say with `useShot` what they want to see. */
export function World() {
  const shot = useSyncExternalStore(subscribeShot, currentShot)
  const reduced = useReducedMotion() ?? false
  const root = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const marks = useRef<HTMLDivElement>(null)
  const strip = useRef<HTMLDivElement>(null)
  const water = useRef<Water | null>(null)
  const pets = useRef<Pets>(new Map())
  const x = useRef(0)
  const cameraX = useCallback(() => x.current, [])
  const [living, setLiving] = useState(false)

  const pan = useCallback((to: number) => {
    // straight to where the panorama stands: while the camera glides in from another tab, she stays in the picture
    const at = scrollNow()
    x.current = at ?? to
    if (strip.current) strip.current.style.transform = at === undefined ? '' : `translateX(${-at}px)`
  }, [])

  useEffect(() => {
    const el = canvas.current
    if (!el || !canLive()) return
    let gone = false
    const moved = (ys: readonly number[], to: number) => {
      pan(to)
      const now = currentShot()
      ys.forEach((y, i) => {
        const mark = marks.current?.children[i]
        if (!(mark instanceof HTMLElement) || !now) return
        mark.style.transform = `translateY(${y.toFixed(1)}px)`
        mark.style.opacity = y > now.top + 12 && y < now.bottom - 12 ? '1' : '0'
      })
    }
    const start = async () => {
      const { startWater } = await import('./engine')
      if (gone || water.current) return
      const made = await startWater(el, { moved, living: () => setLiving(true), cat: () => pets.current.values().next().value?.at() ?? null }, reduced)
      if (gone || water.current) made?.stop()
      else water.current = made
    }
    const stop = () => {
      water.current?.stop()
      water.current = null
      setLiving(false)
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
  }, [reduced, pan])

  // who is not on the canvas follows the panorama without it, too
  useEffect(() => {
    if (living) return
    const follow = () => pan(scrollNow() ?? homeOf(currentShot()?.biome ?? 'rio'))
    follow()
    const off = [onScroll(follow), subscribeShot(follow)]
    return () => off.forEach((f) => f())
  }, [living, pan])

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

  const width = Math.min(430, window.innerWidth)
  return (
    <div ref={root} aria-hidden="true" className="absolute inset-0 overflow-hidden">
      {living ? null : <StillWater shot={shot} />}
      <canvas ref={canvas} className="absolute inset-0 block size-full transition-opacity duration-300" style={{ opacity: living ? 1 : 0 }} />
      <div ref={strip} className="absolute inset-0">
        {shot?.cast.map((s) =>
          s.fish === 'nina' ? <Nina key={s.key} shot={shot} swimmer={s} width={width} still={reduced} pets={pets} x={cameraX} /> : null,
        )}
      </div>
      <div ref={marks} className="absolute inset-y-0 right-3">
        {shot?.ticks?.map((ml) => (
          <span
            key={ml}
            data-tick={ml}
            className="absolute right-0 top-[-10px] whitespace-nowrap text-[14px] font-bold leading-5 text-white/75 transition-opacity duration-200"
            style={{ transform: `translateY(${depthY(ml, shot)}px)` }}
          >
            {formatVolume(ml)}
          </span>
        ))}
      </div>
    </div>
  )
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

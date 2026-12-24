import { useMemo, useRef, type PointerEvent } from 'react'
import { animate, useMotionValue, useReducedMotion, type MotionValue } from 'motion/react'

/** px the finger must go, or be on its way to, before the neighbour comes in. */
const FAR = 60
/** How far ahead a flick is read, ms. */
const AHEAD = 150
/** px before a touch counts as a sideways drag. */
const SLACK = 10
/** How much what is under the finger follows it. */
const FOLLOW = 0.3

/** What a sideways drag of `dx` px let go at `vx` px/ms asks for: 1 the next one, -1 the previous, 0 nothing. */
export function swipeStep(dx: number, vx: number): -1 | 0 | 1 {
  const end = dx + vx * AHEAD
  if (Math.abs(end) < FAR || Math.sign(end) !== Math.sign(dx)) return 0
  return end < 0 ? 1 : -1
}

type Drag = { id: number; x: number; y: number; sideways: boolean; trail: { x: number; t: number }[] }

/**
 * Sideways swipes on the water: handlers for the whole screen, and `x` for what should follow the finger. A drag that
 * starts on a button or ashore is not one; give the water `touch-action: pan-y`, so up and down stay the browser's.
 */
export function useSwipe(onSwipe?: (delta: -1 | 1) => void): {
  x: MotionValue<number>
  on: Partial<Record<'onPointerDown' | 'onPointerMove' | 'onPointerUp' | 'onPointerCancel', (e: PointerEvent) => void>>
} {
  const x = useMotionValue(0)
  const still = useReducedMotion() ?? false
  const latest = useRef(onSwipe)
  latest.current = onSwipe
  const enabled = onSwipe !== undefined

  const on = useMemo(() => {
    if (!enabled) return {}
    let drag: Drag | null = null
    const letGo = () => {
      drag = null
      animate(x, 0, { type: 'spring', duration: 0.3, bounce: 0 })
    }
    return {
      onPointerDown: (e: PointerEvent) => {
        if (!e.isPrimary || !(e.target instanceof Element) || e.target.closest('[data-ashore], button')) return
        drag = { id: e.pointerId, x: e.clientX, y: e.clientY, sideways: false, trail: [] }
      },
      onPointerMove: (e: PointerEvent) => {
        if (!drag || e.pointerId !== drag.id) return
        const dx = e.clientX - drag.x
        if (!drag.sideways) {
          const dy = Math.abs(e.clientY - drag.y)
          if (Math.max(Math.abs(dx), dy) < SLACK) return
          if (dy > Math.abs(dx)) return void (drag = null)
          drag.sideways = true
        }
        drag.trail = [...drag.trail.filter((p) => e.timeStamp - p.t < 100), { x: e.clientX, t: e.timeStamp }]
        if (!still) x.set(dx * FOLLOW)
      },
      onPointerUp: (e: PointerEvent) => {
        if (!drag || e.pointerId !== drag.id) return
        const first = drag.trail[0]
        const time = first ? e.timeStamp - first.t : 0
        const step = drag.sideways ? swipeStep(e.clientX - drag.x, first && time > 0 ? (e.clientX - first.x) / time : 0) : 0
        letGo()
        if (step) latest.current?.(step)
      },
      onPointerCancel: letGo,
    }
  }, [enabled, still, x])

  return { x, on }
}

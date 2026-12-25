import { useCallback, useLayoutEffect, useRef, type ReactNode } from 'react'
import { motion } from 'motion/react'
import { setLift, useShot, type Shot } from '@/features/world/shot'
import { Shore } from './Shore'
import { useSwipe } from './swipe'
import { useFreeWater } from './useFreeWater'

/** `Shore`'s waved edge, held where the last of the river ends: a shore pulled all the way up ends in the wave, not in a cut. */
const WAVE = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 430 14' preserveAspectRatio='none'%3E%3Cpath d='M0 9C52 2 96 3 150 7s98 6 150 1 86-6 130 1v5H0Z'/%3E%3C/svg%3E")`
const UNDER_THE_WAVE = `${WAVE} 0 0 / 100% 14px no-repeat, linear-gradient(#000, #000) 0 13px / 100% calc(100% - 13px) no-repeat`

/** px of river that stay in sight, fish and all, however far the shore is pulled up: what is ashore goes on under its edge. */
const LEAST = 120

type Props = {
  /** What stays over the water, never scrolled away: the placar and what says which day or period it is. */
  head: ReactNode
  water: Omit<Shot, 'top' | 'bottom'>
  /** How much of the shore is in sight before any scrolling, px; the water gets the rest, and at least 168. */
  shorePx: number
  /** A sideways swipe on the water: 1 is the next one. */
  onSwipe?: (delta: -1 | 1) => void
  children: ReactNode
}

/**
 * A screen with water above and ground below: the head is pinned over the water, and the shore is pulled up by
 * scrolling. The river makes room for it with the same movement, so it never covers a fish. It fills `main`, which itself never scrolls.
 */
export function Waterside({ head, water, shorePx, onSwipe, children }: Props) {
  const { headRef, shoreRef, top, bottom } = useFreeWater()
  const { x, on } = useSwipe(onSwipe)
  useShot({ ...water, top, bottom })
  const scroller = useRef<HTMLDivElement>(null)
  const pull = useCallback(() => setLift(Math.max(0, Math.min(scroller.current?.scrollTop ?? 0, bottom - top - LEAST)), bottom), [top, bottom])
  useLayoutEffect(() => {
    pull()
    return () => setLift(null)
  }, [pull])
  const depth = (over = 0) => `max(${168 - over}px, calc(100% - ${shorePx}px))`

  return (
    <div className="relative flex min-h-0 flex-1 flex-col" {...on}>
      <div ref={headRef} className="shrink-0" style={{ touchAction: 'pan-y' }}>
        <motion.div style={{ x }}>{head}</motion.div>
      </div>
      <div className="relative min-h-0 flex-1">
        {/* Where the shore lies before any scrolling: what the fish go by. */}
        <div ref={shoreRef} aria-hidden="true" className="absolute inset-x-0 bottom-0" style={{ top: depth() }} />
        <div
          ref={scroller}
          onScroll={pull}
          className="absolute inset-x-0 bottom-0 flex scroll-pt-3.5 flex-col overflow-x-hidden overflow-y-auto overscroll-contain"
          style={{ top: LEAST, mask: UNDER_THE_WAVE, WebkitMask: UNDER_THE_WAVE }}
        >
          <div aria-hidden="true" className="shrink-0" style={{ height: depth(LEAST), touchAction: 'pan-y' }} />
          {/* The shadow is more ground, for when iOS bounces past the end. */}
          <Shore className="shrink-0 grow pb-7 shadow-[0_50vh_0_0_var(--color-bg)]">{children}</Shore>
        </div>
      </div>
    </div>
  )
}

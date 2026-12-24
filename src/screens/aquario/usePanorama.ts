import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useReducedMotion } from 'motion/react'
import { setScroll } from '@/features/world/shot'
import { mouseScroll } from './mouse'
import { clampScroll, pageAt, PAGES, stopOf } from './panorama'

/** ms without a scroll event: the finger and its glide are over. */
const RESTED = 120
/** How far a finger goes before the page lets go of it, in screens. Half the way to the next page is more than a thumb can do. */
const LEAVES = 0.18

/**
 * The sideways scroll of the Aquário: a native scroller over the canvas that comes to rest on pages. While it moves, the
 * water and `layer` (what lies on the bed) hear of it straight from the event; React only learns which page is in front,
 * and where it came to rest.
 */
export function usePanorama(start: number) {
  const scroller = useRef<HTMLDivElement>(null)
  const layer = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion() ?? false
  const [screen, setScreen] = useState(() => Math.min(430, window.innerWidth))
  const [page, setPage] = useState(start)
  const [scroll, setRest] = useState(() => stopOf(start, screen))
  const front = useRef(start)
  /** The page it last came to rest on. */
  const from = useRef(start)
  const rest = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  // the same page, however wide the screen turns out to be
  useLayoutEffect(() => {
    const el = scroller.current
    if (!el) return
    const measure = () => setScreen((was) => el.clientWidth || was)
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const watch = new ResizeObserver(measure)
    watch.observe(el)
    return () => watch.disconnect()
  }, [])
  useLayoutEffect(() => {
    from.current = front.current
    const at = stopOf(front.current, screen)
    if (scroller.current) scroller.current.scrollLeft = at
    if (layer.current) layer.current.style.transform = `translate3d(${-at}px, 0, 0)`
    setRest(at)
  }, [screen])
  useEffect(() => () => clearTimeout(rest.current), [])

  const onScroll = useCallback(() => {
    const el = scroller.current
    if (!el) return
    const at = clampScroll(el.scrollLeft, screen)
    setScroll(at)
    if (layer.current) layer.current.style.transform = `translate3d(${-at}px, 0, 0)`
    front.current = pageAt(at, screen)
    setPage(front.current)
    if (Math.abs(at - stopOf(front.current, screen)) < 2) from.current = front.current
    // without this stop the browser's own snapping has only the next page left to go to
    const left = Math.abs(at - stopOf(from.current, screen)) > screen * LEAVES
    el.querySelectorAll('[data-stop]').forEach((stop, i) => stop.classList.toggle('snap-start', !left || i !== from.current))
    clearTimeout(rest.current)
    rest.current = setTimeout(() => setRest(at), RESTED)
  }, [screen])

  const goTo = useCallback(
    (to: number, smooth = true) =>
      scroller.current?.scrollTo({ left: stopOf(to, screen), behavior: smooth && !reduced ? 'smooth' : 'instant' }),
    [reduced, screen],
  )

  useEffect(() => {
    if (!scroller.current) return
    return mouseScroll(scroller.current, (by, from) => goTo(Math.min(PAGES.length - 1, Math.max(0, pageAt(from, screen) + by))))
  }, [goTo, screen])

  return { scroller, layer, screen, scroll, page, onScroll, goTo }
}

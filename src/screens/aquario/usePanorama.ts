import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useReducedMotion } from 'motion/react'
import { onView, setScroll, viewNow } from '@/features/world/shot'
import { mouseScroll } from './mouse'
import { clampScroll, pageAt, PAGES, stopOf } from './panorama'

/** ms without a scroll event: the finger and its glide are over. */
const RESTED = 120
/** How far a finger goes before the page lets go of it, in screens. Half the way to the next page is more than a thumb can do. */
const LEAVES = 0.18
/** px back after which it is on its way back. */
const TURNS = 8

/**
 * The sideways scroll of the Aquário: a native scroller over the canvas that comes to rest on pages. While it moves, the
 * water hears of it straight from the event, and `layer`, what lies on the bed, goes where the water has the camera;
 * React only learns which page is in front, and where it came to rest.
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
  /** Which way the finger goes, seen from there: the furthest it was, or on the way back the nearest. */
  const way = useRef({ at: 0, back: false })
  /** It glides to a page by itself, with no finger on it. */
  const led = useRef(false)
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
  const lay = useCallback(() => {
    const at = viewNow() ?? clampScroll(scroller.current?.scrollLeft ?? 0, screen)
    if (layer.current) layer.current.style.transform = `translate3d(${-at}px, 0, 0)`
  }, [screen])
  useLayoutEffect(() => onView(lay), [lay])
  useLayoutEffect(() => {
    from.current = front.current
    const at = stopOf(front.current, screen)
    if (scroller.current) scroller.current.scrollLeft = at
    lay()
    setRest(at)
  }, [screen, lay])
  useEffect(() => () => clearTimeout(rest.current), [])

  const onScroll = useCallback(() => {
    const el = scroller.current
    if (!el) return
    const at = clampScroll(el.scrollLeft, screen)
    setScroll(at)
    lay()
    front.current = pageAt(at, screen)
    setPage(front.current)
    if (Math.abs(at - stopOf(front.current, screen)) < 2) from.current = front.current
    const gone = Math.abs(at - stopOf(from.current, screen))
    const w = way.current
    w.at = w.back ? Math.min(w.at, gone) : Math.max(w.at, gone)
    if (Math.abs(gone - w.at) > TURNS) way.current = { at: gone, back: !w.back }
    // Without this stop the browser's own snapping has only the next page left to go to. While it glides by itself all of
    // them stay: any change to them ends the glide at the nearest one.
    const left = !led.current && !way.current.back && gone > screen * LEAVES
    el.querySelectorAll('[data-stop]').forEach((stop, i) => stop.classList.toggle('snap-start', !left || i !== from.current))
    clearTimeout(rest.current)
    rest.current = setTimeout(() => {
      led.current = false
      setRest(at)
    }, RESTED)
  }, [screen, lay])

  const goTo = useCallback(
    (to: number, smooth = true) => {
      const el = scroller.current
      if (!el) return
      led.current = true
      el.querySelectorAll('[data-stop]').forEach((stop) => stop.classList.add('snap-start'))
      el.scrollTo({ left: stopOf(to, screen), behavior: smooth && !reduced ? 'smooth' : 'instant' })
    },
    [reduced, screen],
  )

  useEffect(() => {
    const el = scroller.current
    const taken = () => void (led.current = false)
    el?.addEventListener('pointerdown', taken)
    return () => el?.removeEventListener('pointerdown', taken)
  }, [])
  useEffect(() => {
    if (!scroller.current) return
    return mouseScroll(scroller.current, (by, from) => goTo(Math.min(PAGES.length - 1, Math.max(0, pageAt(from, screen) + by))))
  }, [goTo, screen])

  return { scroller, layer, screen, scroll, page, onScroll, goTo }
}

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useReducedMotion } from 'motion/react'
import { homeOf } from '@/features/world/camera'
import { setScroll, type Biome } from '@/features/world/shot'
import { mouseScroll } from './mouse'
import { biomeAt, clampScroll } from './panorama'

/** ms without a scroll event: the finger and its glide are over. */
const RESTED = 120

/**
 * The sideways scroll of the Aquário: a native scroller over the canvas. While it moves, the water and `layer` (what
 * lies on the bed) hear of it straight from the event; React only learns which water it is, and where it came to rest.
 */
export function usePanorama(start: Biome) {
  const scroller = useRef<HTMLDivElement>(null)
  const layer = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion() ?? false
  const opensAt = useRef(homeOf(start)).current
  const [screen, setScreen] = useState(() => window.innerWidth)
  const [scroll, setRest] = useState(opensAt)
  const [biome, setBiome] = useState(start)
  const rest = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  useLayoutEffect(() => {
    const el = scroller.current
    if (!el) return
    el.scrollLeft = opensAt
    const measure = () => setScreen((was) => el.clientWidth || was)
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const watch = new ResizeObserver(measure)
    watch.observe(el)
    return () => watch.disconnect()
  }, [opensAt])
  useEffect(() => () => clearTimeout(rest.current), [])
  useEffect(() => (scroller.current ? mouseScroll(scroller.current) : undefined), [])

  const onScroll = useCallback(() => {
    const el = scroller.current
    if (!el) return
    const at = clampScroll(el.scrollLeft, screen)
    setScroll(at)
    if (layer.current) layer.current.style.transform = `translate3d(${-at}px, 0, 0)`
    setBiome(biomeAt(at, screen))
    clearTimeout(rest.current)
    rest.current = setTimeout(() => setRest(at), RESTED)
  }, [screen])

  const goTo = useCallback(
    (to: Biome, smooth = true) =>
      scroller.current?.scrollTo({ left: homeOf(to), behavior: smooth && !reduced ? 'smooth' : 'instant' }),
    [reduced],
  )

  return { scroller, layer, screen, scroll, opensAt, biome, onScroll, goTo }
}

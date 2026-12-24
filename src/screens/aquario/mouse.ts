/** px a mouse pulls before it is no click, and before the page turns. */
const [PULL, ENOUGH] = [5, 50]
/** ms: one spin of a wheel is one page; the way to a page. */
const [SPIN, GLIDE] = [500, 600]

/**
 * A finger scrolls sideways by itself; a mouse has a wheel that only goes up and down, and dragging does nothing.
 * `turn`: to the page after or before the one at `from` (scroll px), or (0) back to it.
 */
export function mouseScroll(el: HTMLElement, turn: (by: 1 | 0 | -1, from: number) => void): () => void {
  let from: { x: number; at: number; pulled: boolean } | null = null
  let spun = -Infinity
  let landing: ReturnType<typeof setTimeout> | undefined
  const snapAgain = () => void (el.style.scrollSnapType = '')

  const wheel = (e: WheelEvent) => {
    if (Math.abs(e.deltaY) <= Math.abs(e.deltaX) || Date.now() - spun < SPIN) return
    spun = Date.now()
    turn(e.deltaY > 0 ? 1 : -1, el.scrollLeft)
  }
  const down = (e: PointerEvent) => {
    from = e.pointerType === 'mouse' && e.button === 0 && !(e.target as Element).closest('button') ? { x: e.clientX, at: el.scrollLeft, pulled: false } : null
  }
  const move = (e: PointerEvent) => {
    if (!from || (!from.pulled && Math.abs(from.x - e.clientX) < PULL)) return
    from.pulled = true
    clearTimeout(landing)
    // or the browser would snap back to the page under the hand
    el.style.scrollSnapType = 'none'
    el.scrollLeft = from.at + from.x - e.clientX
  }
  const up = (e: PointerEvent) => {
    const was = from
    from = null
    if (!was?.pulled) return
    const pull = was.x - e.clientX
    turn(pull > ENOUGH ? 1 : pull < -ENOUGH ? -1 : 0, was.at)
    landing = setTimeout(snapAgain, GLIDE)
  }
  el.addEventListener('wheel', wheel, { passive: true })
  el.addEventListener('pointerdown', down)
  window.addEventListener('pointermove', move)
  window.addEventListener('pointerup', up)
  window.addEventListener('pointercancel', up)
  return () => {
    clearTimeout(landing)
    el.removeEventListener('wheel', wheel)
    el.removeEventListener('pointerdown', down)
    window.removeEventListener('pointermove', move)
    window.removeEventListener('pointerup', up)
    window.removeEventListener('pointercancel', up)
  }
}

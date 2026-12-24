/** A finger scrolls sideways by itself; a mouse has a wheel that only goes up and down, and dragging does nothing. */
export function mouseScroll(el: HTMLElement): () => void {
  let from: { x: number; at: number } | null = null
  const wheel = (e: WheelEvent) => {
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) el.scrollLeft += e.deltaY
  }
  const down = (e: PointerEvent) => {
    from = e.pointerType === 'mouse' && e.button === 0 && !(e.target as Element).closest('button') ? { x: e.clientX, at: el.scrollLeft } : null
  }
  const move = (e: PointerEvent) => {
    if (from) el.scrollLeft = from.at + from.x - e.clientX
  }
  const up = () => void (from = null)
  el.addEventListener('wheel', wheel, { passive: true })
  el.addEventListener('pointerdown', down)
  window.addEventListener('pointermove', move)
  window.addEventListener('pointerup', up)
  window.addEventListener('pointercancel', up)
  return () => {
    el.removeEventListener('wheel', wheel)
    el.removeEventListener('pointerdown', down)
    window.removeEventListener('pointermove', move)
    window.removeEventListener('pointerup', up)
    window.removeEventListener('pointercancel', up)
  }
}

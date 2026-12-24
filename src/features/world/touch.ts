// The glass: the page lies over the canvas, so touches are heard on the document and only what falls on water counts.
/** What floats or stands over the water and is not water. */
const ASHORE = 'button, a, input, textarea, select, label, summary, nav, dialog, [role="dialog"], [role="button"], [role="switch"], [role="radio"], [role="tab"], [contenteditable], [data-ashore]'
/** px a finger may slip and still be tapping. */
const SLIP = 10
/** ms after which it is resting there. */
const RESTING = 450

export type Glass = { tap: (x: number, y: number) => void; hold: (at: { x: number; y: number } | null) => void }

/** x, y in CSS px of `root`, which fills the screen behind everything. */
export function onGlass(root: Element, { tap, hold }: Glass): () => void {
  let down: { x: number; y: number; timer: number; resting: boolean } | null = null
  const at = (e: PointerEvent) => {
    const box = root.getBoundingClientRect()
    return { x: e.clientX - box.left, y: e.clientY - box.top }
  }
  const end = () => {
    if (!down) return
    clearTimeout(down.timer)
    if (down.resting) hold(null)
    down = null
  }
  const start = (e: PointerEvent) => {
    end()
    if (!e.isPrimary || !(e.target instanceof Element) || e.target.closest(ASHORE)) return
    const finger = { ...at(e), resting: false, timer: 0 }
    finger.timer = window.setTimeout(() => {
      finger.resting = true
      hold({ x: finger.x, y: finger.y })
    }, RESTING)
    down = finger
  }
  const move = (e: PointerEvent) => {
    if (!down) return
    const now = at(e)
    if (down.resting) hold(now)
    else if (Math.hypot(now.x - down.x, now.y - down.y) > SLIP) end()
  }
  const up = () => {
    const was = down
    end()
    if (was && !was.resting) tap(was.x, was.y)
  }
  const all = [['pointerdown', start], ['pointermove', move], ['pointerup', up], ['pointercancel', end]] as const
  for (const [type, f] of all) document.addEventListener(type, f, { passive: true })
  return () => {
    end()
    for (const [type, f] of all) document.removeEventListener(type, f)
  }
}

type Step = (dt: number) => void

/** Shorter than this and the screen runs at more than 60: her swim does not need it. */
const SHORTEST = 12
const running = new Set<Step>()
let frame = 0
let last = 0

const tick = (now: number) => {
  frame = requestAnimationFrame(tick)
  if (now - last < SHORTEST) return
  const dt = Math.min((now - last) / 1000, 0.05)
  last = now
  for (const step of running) step(dt)
}
const sleep = () => {
  cancelAnimationFrame(frame)
  frame = 0
}
const wake = () => {
  if (frame || !running.size || document.hidden) return
  last = performance.now()
  frame = requestAnimationFrame(tick)
}
const look = () => (document.hidden ? sleep() : wake())

/** One `requestAnimationFrame` for however many pairs there are; it sleeps with the page. Returns the way out. */
export function onFrame(step: Step): () => void {
  if (!running.size) document.addEventListener('visibilitychange', look)
  running.add(step)
  wake()
  return () => {
    running.delete(step)
    if (running.size) return
    sleep()
    document.removeEventListener('visibilitychange', look)
  }
}

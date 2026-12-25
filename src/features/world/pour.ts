// The way in for a register, and back out: the page says how much, the living water lets it fall, and the day waits for it.
import { useEffect, useReducer, useRef } from 'react'

/** `lands`: ms until it touches the river. `runs`: seconds it pours from there. */
type Falls = (ml: number) => { lands: number; runs: number } | null
let falls: Falls | null = null
/** When the last water touched the river, or will, in ms of `performance.now()`; and for how many seconds it goes on. */
let [lands, runs] = [-Infinity, 0]

/** The living water's side. It returns null when nothing falls (still, asleep). */
export function onPour(f: Falls): () => void {
  falls = f
  return () => {
    if (falls === f) falls = null
  }
}

/** Lets it fall. False when there is nobody to do it. */
export function pour(ml: number): boolean {
  const it = falls?.(ml)
  if (!it) return false
  ;[lands, runs] = [performance.now() + it.lands, it.runs]
  return true
}

/** How the numbers and the bars run along with a big pour: evenly, until just after the last of it. Null: at their own pace. */
export function alongPour(): { seconds: number; ease: readonly [number, number, number, number] } | null {
  const left = runs - Math.max(0, performance.now() - lands) / 1000
  return left > 0.7 ? { seconds: left + 0.25, ease: [0.3, 0.55, 0.45, 1] } : null
}

/** `value` as it was until the water that changed it has landed. */
export function useLanded<T>(value: T): T {
  const held = useRef(value)
  const [, again] = useReducer((n: number) => n + 1, 0)
  const wait = value === held.current ? 0 : lands - performance.now()
  const now = wait > 0 ? held.current : value
  useEffect(() => {
    held.current = now
    if (wait <= 0) return
    const timer = setTimeout(again, wait + 1)
    return () => clearTimeout(timer)
  })
  return now
}

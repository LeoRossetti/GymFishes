import { useEffect, useRef, useState } from 'react'
import { animate } from 'motion'
import { alongPour } from '@/features/world/pour'

/**
 * Animates `value` changes over 1 s ease-out (spec §8 "Number count-up"), or for as long as a big register pours. A retarget mid-count
 * continues from the number on screen. `from` is where the first render starts — the tube leaves
 * it at `value` (no jump on mount), the record screen passes 0 so the number climbs. `still`,
 * reduced motion, or no matchMedia (tests), snaps.
 */
export function useCountUp(value: number, from: number = value, still = false): number {
  const [shown, setShown] = useState(from)
  const shownRef = useRef(from)
  useEffect(() => {
    const reduced =
      still ||
      typeof window.matchMedia !== 'function' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const start = shownRef.current
    if (reduced || start === value) {
      shownRef.current = value
      setShown(value)
      return
    }
    const along = alongPour()
    const controls = animate(start, value, {
      duration: along?.seconds ?? 1,
      ease: along?.ease ?? [0.23, 1, 0.32, 1],
      onUpdate: (v) => {
        shownRef.current = Math.round(v)
        setShown(shownRef.current)
      },
    })
    return () => controls.stop()
  }, [value, still])
  return shown
}

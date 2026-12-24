import { useCallback, useState } from 'react'

/** An element's height while it is on the page, 0 before and after. */
export function useHeight(): [ref: (el: HTMLElement | null) => (() => void) | void, height: number] {
  const [height, setHeight] = useState(0)
  const ref = useCallback((el: HTMLElement | null) => {
    if (!el) return
    const measure = () => setHeight(el.offsetHeight)
    measure()
    const watch = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure)
    watch?.observe(el)
    return () => {
      watch?.disconnect()
      setHeight(0)
    }
  }, [])
  return [ref, height]
}

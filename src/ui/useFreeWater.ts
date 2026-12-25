import { useLayoutEffect, useRef, useState } from 'react'

/** The water a screen leaves free, in screen px: from the foot of `headRef` to the top of `shoreRef`. Before it is measured the bottom is over the top, which `useShot` takes for not yet. */
export function useFreeWater() {
  const headRef = useRef<HTMLDivElement>(null)
  const shoreRef = useRef<HTMLElement & HTMLDivElement>(null)
  const [water, setWater] = useState({ top: 0, bottom: -1 })

  useLayoutEffect(() => {
    const measure = () => {
      const top = headRef.current?.getBoundingClientRect().bottom ?? 0
      const bottom = shoreRef.current?.getBoundingClientRect().top ?? window.innerHeight
      setWater((was) => (was.top === top && was.bottom === bottom ? was : { top, bottom }))
    }
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const watch = new ResizeObserver(measure)
    // what the shore lies in as well: a bar under the screen moves a shore that stays as tall
    for (const el of [headRef.current, shoreRef.current, shoreRef.current?.parentElement, document.documentElement]) if (el) watch.observe(el)
    return () => watch.disconnect()
  }, [])

  return { headRef, shoreRef, ...water }
}

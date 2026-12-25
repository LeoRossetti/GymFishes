import { startTransition, useEffect, useRef, useState } from 'react'

/** True from the moment the element is about to be scrolled into view, and for good. */
export function useNear<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const [near, setNear] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el || near) return
    const watch = new IntersectionObserver(
      ([seen]) => {
        // a whole drawing: the scroll goes first
        if (seen?.isIntersecting) startTransition(() => setNear(true))
      },
      { rootMargin: '400px 0px' },
    )
    watch.observe(el)
    return () => watch.disconnect()
  }, [near])
  return { ref, near }
}

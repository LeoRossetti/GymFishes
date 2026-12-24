import { useEffect, useRef, useState } from 'react'

/** Copies a text and says so for two seconds. `copy` is null where the browser has no clipboard. */
export function useCopy(text: string) {
  const [copied, setCopied] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])

  const clipboard = typeof navigator === 'undefined' ? undefined : navigator.clipboard
  if (!clipboard) return { copied, copy: null }
  return {
    copied,
    copy: () =>
      void clipboard
        .writeText(text)
        .then(() => {
          setCopied(true)
          clearTimeout(timer.current)
          timer.current = setTimeout(() => setCopied(false), 2000)
        })
        .catch(() => {}),
  }
}

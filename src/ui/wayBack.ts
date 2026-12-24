/** Puts the focus back on `from`, or, if it has left the page, on the nearest thing around it that takes focus. Ask before it goes. */
export function wayBack(from: Element | null): () => void {
  const path: HTMLElement[] = []
  for (let el = from; el; el = el.parentElement) {
    if (el instanceof HTMLElement && el !== document.body && (el === from || el.hasAttribute('tabindex'))) path.push(el)
  }
  return () => path.find((el) => el.isConnected)?.focus({ preventScroll: true })
}

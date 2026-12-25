// The way in for a register: the page says how much, the living water lets it fall.
type Falls = (ml: number) => number | null
let falls: Falls | null = null

/** The living water's side: it returns the ms until the water lands, or null when nothing falls (still, asleep). */
export function onPour(f: Falls): () => void {
  falls = f
  return () => {
    if (falls === f) falls = null
  }
}

/** Lets it fall. False when there is nobody to do it. */
export const pour = (ml: number): boolean => (falls?.(ml) ?? null) !== null

// How sharp the water may be: when frames run late the picture gets coarser, unless that does not help.
export const RATIOS = [3, 2.5, 2, 1.5, 1.25] as const

export type Pace = {
  ratio: number
  best: number
  spent: number
  frames: number
  /** ms per frame at full sharpness, and the steps taken since. */
  first: number | null
  steps: number
  settled: boolean
}

export function newPace(dpr: number): Pace {
  const ratio = Math.min(3, dpr)
  return { ratio, best: ratio, spent: 0, frames: 0, first: null, steps: 0, settled: false }
}

const WINDOW = 90
/** ms: slower than this on average is late for a 60 Hz screen. */
const LATE = 21

/** One frame took `ms`. True when the ratio changed. */
export function paced(p: Pace, ms: number): boolean {
  if (p.settled) return false
  // a slow screen is late often; one long frame was work of our own
  p.spent += Math.min(ms, 34)
  if (++p.frames < WINDOW) return false
  const mean = p.spent / p.frames
  p.spent = p.frames = 0
  if (mean < LATE) return false
  p.first ??= mean
  // two steps coarser and hardly faster: the screen itself is slow, so be sharp again
  if (p.steps >= 2 && mean > p.first * 0.88) {
    p.settled = true
    p.ratio = p.best
    return true
  }
  const next = RATIOS.find((r) => r < p.ratio)
  if (!next) return false
  p.steps++
  p.ratio = next
  return true
}

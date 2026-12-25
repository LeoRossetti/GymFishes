// The river of the day: a piece of the scenery is there once the two have drunk enough for it together, and comes up out
// of the ground the moment they have.
import type { Layer } from './scenery/types'

type Terms = Pick<Layer, 'from' | 'daily'>
/** `up`: how much of it has come up, 0..1. `plain`: 0 not to be seen .. 1. */
export type Stage = { up: number; plain: number; /** It is its turn to come up. */ rises: boolean }
export const notYet = (): Stage => ({ up: 0, plain: 0, rises: false })

/** Without an amount, on every screen but Hoje: all of the scenery, and nothing that only a day has. */
export const due = ({ from = 0, daily }: Terms, drunk?: number) => (drunk === undefined ? !daily : drunk >= from)

/** Seconds: a piece coming up, one that is simply there or no longer. */
const [RISE, FADE] = [1.25, 0.5]

export function newGrowth() {
  let was: number | undefined
  let grew = false
  return {
    /** Once a frame, before the pieces: what both drank on the day of this river. */
    step(drunk: number | undefined): void {
      grew = was !== undefined && drunk !== undefined && drunk > was
      was = drunk
    },
    /** True in the frame in which it begins to come up. */
    piece(s: Stage, layer: Terms, { pouring, dt }: { pouring: boolean; dt: number }): boolean {
      if (!due(layer, was)) {
        s.plain = Math.max(0, s.plain - dt / FADE)
        s.rises = false
        return false
      }
      if (s.plain === 0 && !s.rises) Object.assign(s, { rises: grew, up: grew ? 0 : 1 })
      if (!s.rises) {
        // it may have been stopped on its way up
        s.up = Math.min(1, s.up + dt / RISE)
        s.plain = Math.min(1, s.plain + dt / FADE)
        return false
      }
      if (s.up === 0 && pouring) return false
      const begins = s.up === 0
      s.up = Math.min(1, s.up + dt / RISE)
      s.plain = Math.min(1, s.up * 3)
      s.rises = s.up < 1
      return begins
    },
  }
}

/** A little past its height, and back. */
export const sprout = (up: number) => 1 + 2.2 * (up - 1) ** 3 + 1.2 * (up - 1) ** 2

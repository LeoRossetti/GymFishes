import type { Move, Pose } from './rig'
import { wave } from './timing'

/** Seconds. */
export const LAG = 0.1
/** Which joints turn each bit of loose fur, and how far it trails. */
const LOOSE: Readonly<Record<string, readonly [chain: readonly string[], gain: number]>> = {
  ruff: [['root', 'chest'], 2.6],
  pouch: [['root', 'hips'], 1.6],
  breech: [['root', 'hips', 'legHNu'], 0.35],
  whiskN: [['root', 'chest', 'head'], 0.8],
  whiskF: [['root', 'chest', 'head'], 0.8],
  brush1: [['root', 'hips', 'tail0', 'tail1'], 0.6],
  brush4: [['root', 'hips', 'tail0', 'tail1', 'tail2', 'tail3', 'tail4'], 0.4],
  brush5: [['root', 'hips', 'tail0', 'tail1', 'tail2', 'tail3', 'tail4', 'tail5'], 0.4],
}
/** Fur and whiskers arrive late: each is still where its joint was a tenth of a second ago, and sways in the water. */
export const drift = (now: Pose['parts'], before: Pose['parts'], t: number): Record<string, Move> => {
  const turn = (parts: Pose['parts'], chain: readonly string[]) =>
    chain.reduce((sum, id) => sum + (parts[id]?.rotate ?? 0), 0)
  return Object.fromEntries(Object.entries(LOOSE).map(([id, [chain, gain]], i) => {
    const late = gain * (turn(before, chain) - turn(now, chain)) + 2 * wave(t, 1.2, i * 0.17)
    return [id, { ...now[id], rotate: (now[id]?.rotate ?? 0) + 14 * Math.tanh(late / 14) }]
  }))
}

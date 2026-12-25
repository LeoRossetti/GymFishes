import { mix } from '../math'
import { SHUT } from './head'
import { legs, REST } from './legs'
import { EYES, headLevel, PITCH } from './modes'
import type { Eyes, Move, Pose } from './rig'
import { ring } from './timing'

/** The picture pose: reaching stroke, a small tilt of the head, the stare. */
export const STILL: Pose = {
  parts: { ...legs({ ...REST, HF: [10, 132, 158] }), root: { rotate: PITCH, dy: 0.8 }, head: headLevel(PITCH, 0, -4), earN: { rotate: 2 } },
  eyes: { ...EYES, pupil: 0.7 },
}

const NEUTRAL: Required<Move> = { rotate: 0, dx: 0, dy: 0, sx: 1, sy: 1 }

/** `a` at 0, `b` at 1. Ease `k` outside. */
export function blendPose(a: Pose, b: Pose, k: number): Pose {
  const parts: Record<string, Move> = {}
  for (const id of new Set([...Object.keys(a.parts), ...Object.keys(b.parts)])) {
    const [p, q] = [{ ...NEUTRAL, ...a.parts[id] }, { ...NEUTRAL, ...b.parts[id] }]
    parts[id] = { rotate: mix(p.rotate, q.rotate, k), dx: mix(p.dx, q.dx, k), dy: mix(p.dy, q.dy, k), sx: mix(p.sx, q.sx, k), sy: mix(p.sy, q.sy, k) }
  }
  const e = (key: keyof Eyes) => mix(a.eyes[key], b.eyes[key], k)
  return { parts, eyes: { pupil: e('pupil'), lid: e('lid'), lookX: e('lookX'), lookY: e('lookY') } }
}

/** What the world gets out of her in the middle of anything: eyes that follow him (−1…1), pupils that grow, an ear flick. */
export type Reaction = {
  look?: readonly [number, number]
  wide?: number
  flick?: number
  /** 0…1: she holds her near foreleg out like a shelf, for him to lie on. */
  arm?: number
  /** Degrees she tips her head by, + toward the way she swims. */
  tilt?: number
}
const ARM = ['bladeN', 'legFNu', 'legFNl', 'pawFN']
const SHELF = legs({ ...REST, FN: [64, 20, 16] })

/** Lays a reaction over a pose. `flick` is seconds since the touch. */
export function react(pose: Pose, { look, wide = 0, flick, arm = 0, tilt = 0 }: Reaction): Pose {
  const f = flick === undefined ? 0 : ring(flick, 0, 0.24, 0.16)
  const turn = (id: string, by: number): Move => ({ ...pose.parts[id], rotate: (pose.parts[id]?.rotate ?? 0) + by })
  const { eyes } = pose
  const held = blendPose(pose, { parts: SHELF, eyes }, arm).parts
  const reach = arm ? Object.fromEntries(ARM.map((id) => [id, held[id]!])) : {}
  return {
    parts: { ...pose.parts, ...reach, head: turn('head', tilt), earN: turn('earN', 27 * f), earF: turn('earF', -14 * f) },
    eyes: { ...eyes, pupil: mix(eyes.pupil, 1, wide), lookX: look?.[0] ?? eyes.lookX, lookY: look?.[1] ?? eyes.lookY },
  }
}

/** A pose as moves for every part, the eyes included: what `worlds` takes. */
export function movesOf({ parts, eyes: { pupil, lid, lookX, lookY } }: Pose): Record<string, Move> {
  const iris: Move = { dx: 1.7 * lookX, dy: 1.3 * lookY, sx: 0.28 + 1.2 * pupil, sy: 0.82 + 0.3 * pupil }
  const glint: Move = { dx: 0.7 * lookX, dy: 0.5 * lookY }
  // shut from both sides at once, the lower lid ahead and bulging: a smile, then a line
  const upper: Move = { dy: lid < 0.04 ? -40 : 0, sy: 1.5 - 1.33 * lid ** 0.8 }
  const lower: Move = { dy: 8.5 * (1 - Math.sin((Math.PI / 2) * lid)) }
  const shut: Move = { dy: lid > 0.9 ? SHUT : 0 }
  return { ...parts, 'bladeN.skin': parts.bladeN ?? {}, pupilN: iris, pupilF: iris, glintN: glint, glintF: glint, lidN: upper, lidF: upper, underN: lower, underF: lower, shutN: shut, shutF: shut }
}

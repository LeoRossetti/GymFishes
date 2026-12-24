import { clamp, profile, RAD, swing, type Matrix } from '../math'

/**
 * Fred bends without a path being rewritten: he is cut across into strips, and each strip is only scaled along the
 * body and sheared. Two such strips agree on every point of the line between them, so the cuts never open.
 */
export type Swim = {
  /** Which way each strip faces, −1…1, head first: the rest of him follows a moment later. */
  turn: readonly number[]
  /** Phase of the tail beat, radians, and how hard he beats, 0…1. */
  beat: number
  effort: number
  /** Degrees the tail end curls down (+) or up (−): draped over a paw, or folded away from a fright. */
  curl: number
}

/** x of the cuts, from the middle of his face to the fan of the tail: head | chest | waist | loin | stalk | fan | tip. */
export const JOINTS = [122, 70, 55, 42, 28, 16] as const
/** Ahead of this nothing bends. */
const STIFF = 86
/** His middle, the point he is steered by. */
export const MIDDLE = [78, 56] as const
const TIP = 4

/** One matrix per strip, head first, round his middle. */
export function bend({ turn, beat, effort, curl }: Swim): Matrix[] {
  const facing = (i: number) => turn[i] ?? 1
  const [face] = JOINTS
  let x = swing(facing(0)) * (face - MIDDLE[0])
  let y = -MIDDLE[1]
  const width = profile(facing(0), 0.88)
  const out: Matrix[] = [[width, 0, 0, 1, x - width * face, y]]
  JOINTS.forEach((from, i) => {
    const to = JOINTS[i + 1] ?? TIP
    const s = clamp((STIFF - (from + to) / 2) / STIFF)
    const wave = beat - 2 * s
    const yaw = Math.cos(effort * 62 * s ** 1.2 * Math.sin(wave) * RAD)
    const tip = clamp(curl * Math.min(1, s * 1.5) + effort * 6 * s * Math.sin(wave + 0.8), -50, 50) * RAD
    const along = swing(facing(i + 1)) * yaw * Math.cos(tip)
    const down = -Math.sin(tip) * yaw
    out.push([along, down, 0, 1, x - along * from, y - down * from])
    x += along * (to - from)
    y += down * (to - from)
  })
  return out
}

/** The pieces of a compound path that touch the strip `x0…x1`. */
export function cut(d: string, x0: number, x1: number): string {
  return d
    .split(/(?=M)/)
    .filter((piece) => {
      const xs = [...piece.matchAll(/(-?[\d.]+)[ ,]+-?[\d.]+/g)].map((m) => Number(m[1]))
      return Math.max(...xs) >= x0 && Math.min(...xs) <= x1
    })
    .join('')
    .trim()
}

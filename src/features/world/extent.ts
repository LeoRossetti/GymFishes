// How much of the water an animal takes right now: its whole drawing, fins and all, bent and tipped as it swims.
import { bendSpine, newSpine, project, type Frame, type Gait } from './swim/spine'
import type { Swimmer } from './swim/swimmer'

/** The top and the bottom of everything painted in a slice of the drawing around `x`, in its 160 units. */
export type Slice = { x: number; top: number; bottom: number }

/** What the drawing says of the animal, in its 160 units: how high it stands over its spine and under it, nose to tail. */
export type Build = { frame: Frame; rim: readonly Slice[]; span: number; above: number; below: number }

export function buildOf(frame: Frame, rim: readonly Slice[]): Build {
  const above = Math.max(...rim.map((r) => frame.axis - r.top))
  const below = Math.max(...rim.map((r) => r.bottom - frame.axis))
  return { frame, rim, span: frame.snout - frame.tail, above, below }
}

/** px from its still point. */
export type Extent = { left: number; right: number; up: number; down: number }

/** The outline drawn round a body that is bent. */
const LINE = 2
const spine = newSpine()

export function extentOf(s: Pick<Swimmer, 'pose' | 'size' | 'pop'>, gait: Gait, { frame, rim }: Build): Extent {
  bendSpine(spine, frame, gait, s.pose)
  const out = { left: 0, right: 0, up: 0, down: 0 }
  for (const { x, top, bottom } of rim) {
    for (const y of [top, bottom]) {
      const p = project(spine, frame.axis, s.pose.roll, x, y)
      out.left = Math.max(out.left, -p.x)
      out.right = Math.max(out.right, p.x)
      out.up = Math.max(out.up, -p.y)
      out.down = Math.max(out.down, p.y)
    }
  }
  const k = (s.size / 160) * (1 + 0.03 * s.pop)
  return { left: out.left * k + LINE, right: out.right * k + LINE, up: out.up * k + LINE, down: out.down * k + LINE }
}

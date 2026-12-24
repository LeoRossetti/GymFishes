import { describe, expect, it } from 'vitest'
import { bendSpine, COLS, envelope, JOINTS, newPose, newSpine, project, runs, type Frame, type Gait } from './spine'

const frame: Frame = { snout: 150, headEnd: 110, still: 100, tail: 10, axis: 50 }
const gait: Gait = { amp: 0.14, wave: 1, from: 0.4 }
const bent = (set: (p: ReturnType<typeof newPose>) => void, g: Gait = gait) => {
  const pose = newPose()
  set(pose)
  const spine = newSpine()
  bendSpine(spine, frame, g, pose)
  return spine
}

describe('spine', () => {
  it('at rest puts every point of the drawing where the drawing has it', () => {
    const spine = bent(() => {})
    for (const [x, y] of [[10, 50], [80, 20], [150, 63]] as const) {
      const p = project(spine, frame.axis, 0, x, y, 7)
      expect(p.x).toBeCloseTo(x - frame.still, 3)
      expect(p.y).toBeCloseTo(y - frame.axis, 3)
      expect(p.scale).toBeCloseTo(1, 5)
    }
  })

  it('facing the other way is the mirror image', () => {
    const spine = bent((p) => p.yaw.fill(Math.PI))
    const p = project(spine, frame.axis, 0, 140, 40)
    expect(p.x).toBeCloseTo(-(140 - frame.still), 2)
    expect(p.y).toBeCloseTo(40 - frame.axis, 2)
  })

  it('never stretches or shrinks the body, however it bends', () => {
    const spine = bent((p) => {
      for (let j = 0; j < JOINTS; j++) p.yaw[j] = 2 - j * 0.25
      p.beat = 1
      p.phase = 1.3
    }, { ...gait, vertical: true })
    for (let i = 0; i < COLS; i++) {
      const step = Math.hypot(spine.x[i + 1]! - spine.x[i]!, spine.y[i + 1]! - spine.y[i]!, spine.z[i + 1]! - spine.z[i]!)
      expect(step).toBeCloseTo(160 / COLS, 1)
    }
  })

  it('waves along the whole body: little at the head, a still point near a quarter, most at the tail', () => {
    const at = (s: number) => Math.abs(envelope(s, gait))
    expect(at(1)).toBeCloseTo(gait.amp, 5)
    expect(at(0.25)).toBeLessThan(at(0) * 0.6)
    expect(at(0.75)).toBeGreaterThan(gait.amp * 0.4)
    expect(at(0)).toBeGreaterThan(gait.amp * 0.1)
  })

  it('draws a fold from far to near, and covers every column once', () => {
    const spine = bent((p) => {
      for (let j = 0; j < JOINTS; j++) p.yaw[j] = Math.PI - (j / (JOINTS - 1)) * 2.4
    })
    const order = runs(spine)
    expect(order.length).toBeGreaterThan(1)
    expect(order.map((r) => r.depth)).toEqual([...order.map((r) => r.depth)].sort((a, b) => a - b))
    const covered = order.flatMap((r) => Array.from({ length: r.to - r.from }, (_, k) => r.from + k)).sort((a, b) => a - b)
    expect(covered).toEqual(Array.from({ length: COLS }, (_, k) => k))
  })
})

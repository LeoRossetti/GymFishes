import { describe, expect, it } from 'vitest'
import { apply } from '../math'
import { MODES, ninaPose, ninaThrust, type NinaMode } from './modes'
import { blendPose, movesOf, react, STILL } from './pose'
import type { Pose } from './rig'
import { worlds } from './rig'
import { nina } from './sheets'

const modes = Object.keys(MODES) as NinaMode[]
const frames = (mode: NinaMode) => Array.from({ length: Math.ceil(MODES[mode].duration * 60) }, (_, i) => i / 60)
const flat = ({ parts, eyes }: Pose) => [...Object.values(parts).flatMap((m) => Object.values(m)), ...Object.values(eyes)]

describe('her pose', () => {
  it.each(modes)('stays in range all through %s', (mode) => {
    const [xs, ys, lids]: [number[], number[], number[]] = [[], [], []]
    for (const t of frames(mode)) {
      const pose = ninaPose(t, mode)
      if (!flat(pose).every(Number.isFinite)) throw new Error(`not a number at ${t}`)
      lids.push(pose.eyes.lid)
      const world = worlds(nina.parts, movesOf(pose))
      for (const p of nina.parts) {
        if (p.window) continue // a lid waits out of sight
        const [x, y] = apply(world[p.id]!, p.pivot)
        xs.push(x)
        ys.push(y)
      }
    }
    expect(Math.min(...lids)).toBeGreaterThanOrEqual(0)
    expect(Math.max(...lids)).toBeLessThanOrEqual(1)
    // what the world has to leave free around her box
    expect(Math.min(...xs)).toBeGreaterThan(-20)
    expect(Math.max(...xs)).toBeLessThan(180)
    expect(Math.min(...ys)).toBeGreaterThan(-14)
    expect(Math.max(...ys)).toBeLessThan(128)
  })

  it.each(modes)('is a function of time alone in %s', (mode) => {
    expect(ninaPose(1.3, mode)).toEqual(ninaPose(1.3, mode))
  })

  it.each(modes.filter((m) => MODES[m].loop))('joins its end to its start in %s', (mode) => {
    const [a, b] = [flat(ninaPose(0, mode)), flat(ninaPose(MODES[mode].duration - 1e-6, mode))]
    a.forEach((v, i) => expect(b[i]).toBeCloseTo(v, 1))
  })

  it('keeps one firm body while she paddles: the legs and the tail work, the trunk does not give', () => {
    const at: Record<string, [x: number, y: number][]> = { head: [[121, 21]], chest: [[104, 42], [108, 78]], hips: [[62, 46], [84, 82]] }
    const spots = frames('paddle').filter((t) => t < 3).map((t) => {
      const pose = ninaPose(t, 'paddle')
      expect([pose.parts.root?.sx ?? 1, pose.parts.root?.sy ?? 1]).toEqual([1, 1])
      const world = worlds(nina.parts, movesOf(pose))
      return Object.entries(at).flatMap(([id, points]) => points.map((p) => apply(world[id]!, p)))
    })
    const pairs = spots[0]!.flatMap((_, i) => spots[0]!.slice(i + 1).map((_, j) => [i, i + 1 + j] as const))
    for (const [i, j] of pairs) {
      const apart = spots.map((s) => Math.hypot(s[i]![0] - s[j]![0], s[i]![1] - s[j]![1]))
      expect(Math.max(...apart) - Math.min(...apart)).toBeLessThan(1.2)
    }
  })

  it('travels only when the mode does', () => {
    expect(ninaThrust(0, 'paddle')).toBe(1)
    expect(ninaThrust(2, 'stare')).toBeLessThan(0.2)
    expect(ninaThrust(1, 'zoomies')).toBeLessThan(0.2)
    expect(ninaThrust(2, 'zoomies')).toBeGreaterThan(2)
  })
})

describe('blendPose', () => {
  const [a, b] = [ninaPose(1, 'paddle'), ninaPose(2, 'float')]
  it('is one end, the other end, and halfway in the middle', () => {
    expect(blendPose(a, b, 0).parts.root?.rotate).toBeCloseTo(a.parts.root?.rotate ?? NaN)
    expect(blendPose(a, b, 1).parts.root?.rotate).toBeCloseTo(b.parts.root?.rotate ?? NaN)
    expect(blendPose(a, b, 0.5).eyes.pupil).toBeCloseTo((a.eyes.pupil + b.eyes.pupil) / 2)
  })
  it('brings a joint only one of them moves back to rest', () => {
    const only: Pose = { parts: { earN: { rotate: 20, sx: 0.5 } }, eyes: STILL.eyes }
    expect(blendPose(only, { parts: {}, eyes: STILL.eyes }, 1).parts.earN).toEqual({ rotate: 0, dx: 0, dy: 0, sx: 1, sy: 1 })
  })
})

describe('react', () => {
  it('looks, opens her eyes and tips her head over whatever she was doing', () => {
    const was = ninaPose(1, 'paddle')
    const now = react(was, { look: [0.5, -0.5], wide: 1, tilt: 10 })
    expect(now.eyes).toMatchObject({ lookX: 0.5, lookY: -0.5, pupil: 1 })
    expect(now.parts.head?.rotate).toBeCloseTo((was.parts.head?.rotate ?? 0) + 10)
    expect(now.parts.legHNu).toEqual(was.parts.legHNu)
  })
})

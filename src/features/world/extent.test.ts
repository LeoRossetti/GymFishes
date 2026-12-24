import { describe, expect, it } from 'vitest'
import { extentOf } from './extent'
import { newPose } from './swim/spine'
import { speciesOf } from './swim/species'
import { boxed } from './testing'

const { gait } = speciesOf('tambaqui')
const build = boxed(140, 32, 30)
/** One px per unit of the drawing. */
const at = (yaw: number, climb = 0) => {
  const pose = newPose(yaw)
  pose.pitch.fill(climb)
  return extentOf({ pose, size: 160, pop: 0 }, gait, build)
}

describe('what a fish takes of the water', () => {
  it('is its drawing when it swims level, nose first', () => {
    const { left, right, up, down } = at(0)
    expect(right).toBeCloseTo(56, -1)
    expect(left).toBeCloseTo(84, -1)
    expect(up).toBeCloseTo(32, -1)
    expect(down).toBeCloseTo(30, -1)
  })

  it('is the other way round when it faces left', () => {
    const [a, b] = [at(0), at(Math.PI)]
    expect(b.left).toBeCloseTo(a.right, 0)
    expect(b.right).toBeCloseTo(a.left, 0)
  })

  it('is higher and lower with the nose up, and short when it comes toward us', () => {
    expect(at(0, 0.6).up).toBeGreaterThan(50)
    expect(at(0, 0.6).down).toBeGreaterThan(60)
    expect(at(Math.PI / 2).left + at(Math.PI / 2).right).toBeLessThan(60)
  })

  it('counts what hangs below the body and stands above it', () => {
    const feelers = { ...build, rim: [...build.rim, { x: 100, top: 20, bottom: 98 }] }
    expect(extentOf({ pose: newPose(0), size: 160, pop: 0 }, gait, feelers).down).toBeGreaterThan(45)
  })
})

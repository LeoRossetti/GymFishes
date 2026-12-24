import { describe, expect, it } from 'vitest'
import { aimAt, homeOf, MOUTH, newCamera, PANORAMA, settleCamera, steer } from './camera'
import { depthsOf, depthY, mlAt } from './depth'
import { backdropOf } from './scenery'
import type { Shot, Swimmer } from './shot'

const pair = (me: number, ana: number): Swimmer[] => [
  { key: 'me', fish: 'tambaqui', ml: me },
  { key: 'ana', fish: 'betta', ml: ana },
]
const hoje = (me: number, ana: number, o: Partial<Shot> = {}): Shot => ({ biome: 'rio', top: 170, bottom: 620, fullMl: 2000, cast: pair(me, ana), ...o })
const run = (cam: ReturnType<typeof newCamera>, shot: Shot, seconds: number, each: () => void = () => {}) => {
  for (let i = 0; i < seconds * 60; i++) {
    steer(cam, aimAt(shot), 1 / 60)
    each()
  }
}

describe('where the water is', () => {
  it('has nothing drunk at the bottom and 2 L on top', () => {
    const y = (ml: number) => depthY(ml, hoje(0, 0))
    expect(y(0)).toBeGreaterThan(y(1000))
    expect(y(1000)).toBeCloseTo((y(0) + y(2000)) / 2, 5)
  })

  it('is the same scale whatever they drank', () => expect(depthY(500, hoje(0, 1500))).toBe(depthY(500, hoje(1900, 250))))

  it('always shows the whole column', () => {
    const v = depthsOf(hoje(250, 1900))
    expect([v.surface, v.floor]).toEqual([170, 620])
  })

  it('leaves a whole fish over the top mark, and a fish with its name under the lowest', () => {
    const v = depthsOf(hoje(0, 0))
    expect(v.full - 170).toBeCloseTo(54, 0)
    expect(620 - v.zero).toBeCloseTo(82, 0)
  })

  it('shrinks that room in little water', () => {
    const v = depthsOf(hoje(0, 0, { top: 200, bottom: 320 }))
    expect(v.zero - v.full).toBeGreaterThan(70)
  })

  it('keeps whoever is past the top of the scale at its end', () => expect(depthY(9000, hoje(0, 0))).toBe(depthsOf(hoje(0, 0)).full))

  it('finds the amount of a height', () => expect(mlAt(depthY(1300, hoje(0, 0)), hoje(0, 0))).toBeCloseTo(1300, 5))

  it('shows all of it, surface to sand, where everyone roams', () => {
    const v = depthsOf(hoje(0, 0, { cast: [{ key: 'a', fish: 'neon', ml: null }] }))
    expect([v.surface, v.floor]).toEqual([170, 620])
  })
})

describe('the camera', () => {
  it('knows the panorama as it was painted', () => {
    const [rio, mar] = [backdropOf('rio'), backdropOf('mar')]
    expect([MOUTH, PANORAMA, homeOf('rio'), homeOf('mar')]).toEqual([rio.width, rio.width + mar.width, rio.home, rio.width + mar.home])
  })

  it('stands at home in the river, and at home in the sea beyond it', () => {
    expect(aimAt(hoje(0, 0)).x).toBe(homeOf('rio'))
    expect(aimAt(hoje(0, 0, { biome: 'mar' })).x).toBe(homeOf('mar'))
    expect(homeOf('mar')).toBeGreaterThan(homeOf('rio'))
  })

  it('glides to the next view without jumping or overshooting', () => {
    const sea = hoje(2000, 1900, { biome: 'mar' })
    const cam = newCamera(aimAt(hoje(0, 0)))
    const goal = aimAt(sea)
    let [last, furthest, biggest] = [cam.x, 0, 0]
    run(cam, sea, 3, () => {
      biggest = Math.max(biggest, Math.abs(cam.x - last))
      last = cam.x
      furthest = Math.max(furthest, cam.x)
    })
    expect(cam.x).toBeCloseTo(goal.x, 0)
    expect(cam.surface).toBeCloseTo(goal.surface, 0)
    expect(furthest).toBeLessThanOrEqual(goal.x + 0.5)
    expect(biggest).toBeLessThan((goal.x - homeOf('rio')) * 0.06)
  })

  it('follows a finger to the pixel while the panorama scrolls', () => {
    const at = (scroll: number) => aimAt(hoje(0, 0, { cast: [], scroll }))
    const cam = newCamera(at(300))
    steer(cam, at(340), 1 / 60)
    expect(cam.x).toBe(340)
  })

  it('glides into the panorama, and even then the finger moves it one to one', () => {
    const at = (scroll: number) => aimAt(hoje(0, 0, { cast: [], scroll }))
    const cam = newCamera(aimAt(hoje(500, 500)))
    steer(cam, at(0), 1 / 60)
    expect(cam.x).toBeGreaterThan(homeOf('rio') * 0.9)
    const before = cam.x
    steer(cam, at(50), 1 / 60)
    expect(cam.x - before).toBeGreaterThan(35)
    for (let i = 0; i < 180; i++) steer(cam, at(50), 1 / 60)
    expect(cam.x).toBeCloseTo(50, 0)
  })

  it('rests: once there it says so', () => {
    const cam = newCamera(aimAt(hoje(0, 0)))
    const small = hoje(0, 0, { bottom: 440 })
    run(cam, small, 0.1)
    expect(cam.still).toBe(false)
    run(cam, small, 4)
    expect(cam.still).toBe(true)
  })

  it('is there at once for a still picture', () => {
    const cam = newCamera(aimAt(hoje(0, 0)))
    const goal = aimAt(hoje(2000, 2000))
    settleCamera(cam, goal)
    expect([cam.surface, cam.floor, cam.x]).toEqual([goal.surface, goal.floor, goal.x])
  })
})

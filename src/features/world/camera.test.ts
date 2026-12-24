import { describe, expect, it } from 'vitest'
import { aimAt, homeOf, MOUTH, newCamera, PANORAMA, settleCamera, steer } from './camera'
import { depthsOf, depthY } from './depth'
import { backdropOf } from './scenery'
import type { Shot, Swimmer } from './shot'

const pair = (me: number, ana: number): Swimmer[] => [
  { key: 'me', fish: 'tambaqui', ml: me },
  { key: 'ana', fish: 'betta', ml: ana },
]
const hoje = (me: number, ana: number, o: Partial<Shot> = {}): Shot => ({ biome: 'rio', top: 170, bottom: 620, floorMl: 2000, cast: pair(me, ana), ...o })
const run = (cam: ReturnType<typeof newCamera>, shot: Shot, seconds: number, each: () => void = () => {}) => {
  for (let i = 0; i < seconds * 60; i++) {
    steer(cam, aimAt(shot), 1 / 60)
    each()
  }
}

describe('where the water is', () => {
  it('starts at the surface: nothing drunk shows the waterline under the placar', () => {
    expect(depthsOf(hoje(0, 0)).surface).toBe(170)
  })

  it('dives as they drink: the surface leaves over the top, the sand comes up from below', () => {
    const [early, late] = [depthsOf(hoje(250, 250)), depthsOf(hoje(1900, 2000))]
    expect(late.surface).toBeLessThan(early.surface)
    expect(early.floor).toBeGreaterThan(620)
    expect(late.floor).toBe(620)
  })

  it.each([[0, 2000], [0, 0], [250, 500], [1250, 1500], [2000, 2000], [1000, 1900]])('%d and %d ml are both whole in the free water', (me, ana) => {
    const shot = hoje(me, ana)
    for (const ml of [me, ana]) {
      expect(depthY(ml, shot)).toBeGreaterThanOrEqual(170 + 40)
      expect(depthY(ml, shot)).toBeLessThanOrEqual(620 - 40)
    }
  })

  it.each([[1250, 1300], [100, 150], [1950, 2000], [500, 2600]])('%d against %d ml: the one who drank more is clearly deeper', (me, ana) => {
    const shot = hoje(me, ana, { floorMl: Math.max(2000, ana) })
    expect(depthY(ana, shot) - depthY(me, shot)).toBeGreaterThanOrEqual(56)
  })

  it('says clearly who leads a whole month too, and in little water', () => {
    const month = hoje(38_000, 39_500, { floorMl: 39_500 })
    expect(depthY(39_500, month) - depthY(38_000, month)).toBeGreaterThanOrEqual(56)
    const low = hoje(1250, 1300, { top: 180, bottom: 380 })
    expect(depthY(1300, low) - depthY(1250, low)).toBeGreaterThanOrEqual(40)
    expect(depthY(1300, low)).toBeLessThanOrEqual(380 - 20)
  })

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
    run(cam, hoje(1000, 1000), 0.1)
    expect(cam.still).toBe(false)
    run(cam, hoje(1000, 1000), 4)
    expect(cam.still).toBe(true)
  })

  it('is there at once for a still picture', () => {
    const cam = newCamera(aimAt(hoje(0, 0)))
    const goal = aimAt(hoje(2000, 2000))
    settleCamera(cam, goal)
    expect([cam.surface, cam.floor, cam.x]).toEqual([goal.surface, goal.floor, goal.x])
  })
})

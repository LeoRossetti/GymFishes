import { describe, expect, it } from 'vitest'
import { random } from './random'
import { speciesOf } from './species'
import { JOINTS } from './spine'
import { newSwimmer, restDrive, swim, type Drive, type Swimmer } from './swimmer'

const DT = 1 / 60
const fish = (id: string, dir: 1 | -1 = 1): Swimmer => {
  const sp = speciesOf(id)
  return newSwimmer(200, 200, 0, dir, sp.size, sp.size * 0.9, random(4))
}
/** Swims for some seconds with one wish, and tells every moment. */
function live(s: Swimmer, id: string, wish: Partial<Drive>, seconds: number, each: (s: Swimmer, t: number) => void = () => {}): Swimmer {
  const rnd = random(9)
  const d = { ...restDrive(Math.cos(s.heading) >= 0 ? 1 : -1, 0), ...wish }
  for (let t = 0; t < seconds; t += DT) {
    swim(s, speciesOf(id), d, DT, 90, rnd)
    each(s, t)
  }
  return s
}

describe('swimming backwards', () => {
  it.each(['betta', 'neon', 'tambaqui', 'pufferfish'])('%s backs up on its fins, tail first, and does not turn round for it', (id) => {
    for (const dir of [1, -1] as const) {
      const s = live(fish(id, dir), id, { speed: -0.25 }, 3)
      expect((s.x - 200) * dir).toBeLessThan(-s.length * 0.2)
      expect(s.speed).toBeLessThan(-0.15)
      expect(Math.sign(Math.cos(s.heading))).toBe(dir)
    }
  })

  it('comes to rest again, and then swims on', () => {
    const s = live(fish('betta'), 'betta', { speed: -0.25 }, 2)
    live(s, 'betta', { speed: 0 }, 3)
    expect(Math.abs(s.speed)).toBeLessThan(0.05)
    live(s, 'betta', { speed: 0.4 }, 2)
    expect(s.speed).toBeGreaterThan(0.2)
  })

  it('backing up is no reason to beat and stop at every frame', () => {
    let [changes, last] = [0, true]
    live(fish('goldfish'), 'goldfish', { speed: -0.2 }, 4, (s) => {
      changes += s.beating === last ? 0 : 1
      last = s.beating
    })
    expect(changes).toBeLessThan(12)
  })
})

describe('a turn at its ease', () => {
  const seconds = (id: string, wish: Partial<Drive>) => {
    const s = live(fish(id), id, { speed: 0.4 }, 1.5)
    let done = 0
    live(s, id, { dir: -1, speed: 0.4, ...wish }, 9, (now, t) => {
      if (Math.cos(now.pose.yaw[JOINTS - 1]!) > -0.9) done = t
    })
    return done
  }

  it.each(['neon', 'guppy', 'betta', 'tambaqui', 'shark'])('%s takes its time over it, and is quicker in a fright', (id) => {
    const calm = seconds(id, {})
    expect(calm).toBeGreaterThan(0.75)
    expect(seconds(id, { speed: 3, effort: 1.4 })).toBeLessThan(calm * 0.8)
  })

  it('looks where it is going before it goes there', () => {
    const s = live(fish('goldfish'), 'goldfish', { speed: 0.3 }, 1.5)
    live(s, 'goldfish', { dir: -1, speed: 0.3 }, 0.16)
    expect(Math.cos(s.heading)).toBeGreaterThan(0.9)
    expect(s.gaze[0]).toBeLessThan(-0.1)
  })
})

import { describe, expect, it } from 'vitest'
import { room } from './acts'
import { heed, newMind, notice, settle, startled, think, type Birth, type Mind, type Stage } from './brain'
import { HABITS, type Habit } from './habits'
import { speciesOf } from './species'
import type { Pond } from './pond'
import { calmed, quick, waveAngle } from './spine'

const ALL = ['guppy', 'betta', 'goldfish', 'neon', 'clownfish', 'pufferfish', 'tucunare', 'tambaqui', 'dourado', 'barracuda', 'mahimahi', 'grouper', 'pintado', 'pirarucu', 'tuna', 'sailfish', 'shark', 'whale', 'corydora', 'colisa', 'pleco', 'pirarara', 'fred']
const DT = 1 / 60
const tube = (): Pond => ({ left: 0, right: 156, surface: 60, floor: 206, depth: 60, sights: [{ x: 40, y: 178 }] })
const birth = (o: Partial<Birth> = {}): Birth => ({ x: 78, y: 130, dir: 1, size: 60, length: 56, tall: [14, 14], lane: 0, seed: 7, ...o })
const stage = (): Stage => ({ now: 0, freeAt: 0, gap: [2, 4], quiet: 0 })

function live(id: string, seconds: number, o: { pond?: Pond; seed?: number; each?: (me: Mind, t: number) => void } = {}): Mind {
  const me = newMind(speciesOf(id), o.pond ?? tube(), birth({ seed: o.seed ?? 7 }), () => {})
  const st = stage()
  for (let i = 0; i < seconds / DT; i++) {
    st.now += DT
    think(me, DT, st)
    o.each?.(me, i * DT)
  }
  return me
}

describe('a fish in a tube', () => {
  it.each(ALL)('%s stays in the water for two minutes, and never jumps', (id) => {
    let before: { x: number; y: number; heading: number } | null = null
    live(id, 120, {
      each: (me) => {
        const { s, pond } = me
        expect(Number.isFinite(s.x + s.y + s.heading + s.pose.phase)).toBe(true)
        // seen from the side its snout is inside the glass, give or take a nudge
        const snout = s.x + Math.cos(s.heading) * s.length * 0.4
        expect(snout).toBeGreaterThan(pond.left - s.length * 0.16)
        expect(snout).toBeLessThan(pond.right + s.length * 0.16)
        expect(s.y).toBeGreaterThan(pond.surface)
        expect(s.y).toBeLessThan(pond.floor + 4)
        if (before) {
          expect(Math.hypot(s.x - before.x, s.y - before.y)).toBeLessThan(6)
          expect(Math.abs(s.heading - before.heading)).toBeLessThan(0.35)
        }
        before = { x: s.x, y: s.y, heading: s.heading }
      },
    })
  })

  it('swims the same way again with the same seed, and another way with another', () => {
    const path = (seed: number) => {
      const out: number[] = []
      live('neon', 20, { seed, each: (me) => out.push(me.s.x) })
      return out
    }
    expect(path(3)).toEqual(path(3))
    expect(path(3)).not.toEqual(path(4))
  })

  it.each(['betta', 'tambaqui', 'shark'])('%s does not repeat itself: no two stretches of its life are alike', (id) => {
    const xs: number[] = []
    live(id, 90, { each: (me) => xs.push(me.s.x) })
    const [first, ...rest] = [0, 1, 2].map((k) => xs.slice(k * 1800, k * 1800 + 1800))
    for (const later of rest) expect(first!.reduce((sum, x, i) => sum + Math.abs(x - later[i]!), 0) / 1800).toBeGreaterThan(2)
  })

  it.each(ALL)('%s never faces us: it turns with its back to the glass, and looks our way at three quarters at most', (id) => {
    let most = 0
    const see = ({ s }: Mind) => (most = Math.max(most, Math.asin(Math.sin(s.pose.yaw[0]!))))
    live(id, 120, { pond: { left: 0, right: 390, surface: 60, floor: 460, depth: 90, sights: [] }, each: see })
    live(id, 60, { seed: 3, each: see })
    // past this the mouth slides across the face: there is no drawing of it from the front
    expect(most).toBeLessThan(0.47)
  })

  it.each(Object.keys(HABITS) as Habit[])('nor does it in "%s"', (habit) => {
    let most = 0
    for (const id of ['goldfish', 'pufferfish', 'sailfish'])
      for (const seed of [3, 4, 5, 6]) {
        const me = live(id, 2, { seed })
        const act = (me.act = HABITS[habit](me))
        for (let t = 0; me.act === act && t < 12; t += DT) {
          think(me, DT, stage())
          most = Math.max(most, Math.asin(Math.sin(me.s.pose.yaw[0]!)))
        }
      }
    expect(most).toBeLessThan(0.47)
  })

  it('turns round head first: the tail points the old way for a moment', () => {
    let widest = 0
    live('pirarucu', 60, { each: ({ s }) => (widest = Math.max(widest, Math.abs(s.pose.yaw[0]! - s.pose.yaw.at(-1)!))) })
    expect(widest).toBeGreaterThan(0.8)
    expect(widest).toBeLessThan(Math.PI)
  })

  it.each(ALL)('%s never shows a head from the side with its tail edge-on: the tail comes round with it', (id) => {
    let [alone, longest] = [0, 0]
    live(id, 120, {
      pond: { left: 0, right: 390, surface: 60, floor: 460, depth: 90, sights: [] },
      each: ({ s: { pose, toss }, sp }) => {
        // as it is drawn
        const wave = sp.gait.vertical ? 0 : waveAngle(0.95, sp.gait, pose.phase, pose.beat * calmed(pose))
        const wide = (j: number) => Math.abs(Math.cos(j ? quick(pose.yaw[j]!, 1) + wave : pose.yaw[0]!))
        const tail = (wide(6) + wide(7) + wide(8)) / 3
        alone = Math.abs(toss) < 0.05 && wide(0) > 0.8 && tail < 0.4 ? alone + DT : 0
        longest = Math.max(longest, alone)
      },
    })
    // three frames, or a moment of the slow turn of the very big
    expect(longest).toBeLessThan(Math.max(0.055, speciesOf(id).turn.seconds * 0.04))
  })

  it('beats in step with its speed: about two thirds of a length per beat, never faster than it can', () => {
    let [phase, way] = [0, 0]
    let last: number | null = null
    live('shark', 60, {
      each: ({ s, d }) => {
        if (last !== null && s.speed > 0.3 && d.effort <= 1.2) {
          phase += s.pose.phase - last
          way += s.speed * DT
          expect((s.pose.phase - last) / DT / (2 * Math.PI)).toBeLessThan(speciesOf('shark').burst * 1.15)
        }
        last = s.pose.phase
      },
    })
    const stride = way / (phase / (2 * Math.PI))
    expect(stride).toBeGreaterThan(0.45)
    expect(stride).toBeLessThan(0.8)
  })

  it.each(['tuna', 'sailfish', 'shark', 'mahimahi'])('%s never stops', (id) => {
    let still = 0
    live(id, 60, { each: ({ s }, t) => (still += t > 2 && s.speed < 0.03 ? 1 : 0) })
    expect(still).toBe(0)
  })

  it.each(['tuna', 'shark', 'whale', 'mahimahi'])('%s does not lean on the glass: it turns before it gets there', (id) => {
    let [stuck, worst] = [0, 0]
    live(id, 120, {
      each: ({ s, pond }) => {
        const snout = s.x + Math.cos(s.heading) * s.length * 0.4
        stuck = snout < pond.left || snout > pond.right ? stuck + DT : 0
        worst = Math.max(worst, stuck)
      },
    })
    expect(worst).toBeLessThan(1)
  })

  it('moves along as the water rises and falls', () => {
    const pond = tube()
    const me = live('betta', 30, {
      pond,
      each: (_, t) => {
        pond.surface = t < 10 ? 150 : t < 20 ? 20 : 150
      },
    })
    expect(me.s.y).toBeGreaterThan(150)
  })

  it('settles inside the water at once for a still picture', () => {
    const pond = tube()
    const me = live('neon', 1, { pond })
    pond.surface = 150
    settle(me)
    expect(me.s.y).toBeGreaterThan(150 + 14)
    expect(me.s.y).toBeLessThan(pond.floor)
  })

  it('waits at the bottom of a tube with hardly any water, without breaking', () => {
    const me = live('tambaqui', 20, { pond: { ...tube(), surface: 196 } })
    expect(me.s.y).toBeLessThan(206 - 12)
    expect(me.s.y).toBeGreaterThan(180)
  })
})

describe('what reaches it', () => {
  it('flees a finger, and gets over it', () => {
    const me = live('neon', 5)
    startled(me, me.s.x - 10)
    const st = stage()
    let top = 0
    for (let i = 0; i < 60 * 12; i++) {
      think(me, DT, st)
      top = Math.max(top, me.s.speed)
    }
    expect(top).toBeGreaterThan(1.2)
    expect(me.act.name).not.toBe('foge')
  })

  it('a betta spreads out instead of fleeing, a puffer lets the water out and fills up again', () => {
    const betta = live('betta', 3)
    startled(betta, 0)
    const puffer = live('pufferfish', 3)
    startled(puffer, 0)
    const st = stage()
    let [spread, slim] = [0, 1]
    for (let i = 0; i < 60 * 16; i++) {
      think(betta, DT, st)
      think(puffer, DT, st)
      spread = Math.min(spread, betta.s.fold)
      slim = Math.min(slim, puffer.s.puff)
    }
    expect(spread).toBeLessThan(-0.8)
    expect(slim).toBeLessThan(0.05)
    expect(puffer.s.puff).toBeGreaterThan(0.95)
  })

  it('new water is feeding time: up to the surface and a bite', () => {
    const me = live('goldfish', 3)
    notice(me, { kind: 'food', x: 78 })
    const st = stage()
    let [highest, bite] = [Infinity, 0]
    for (let i = 0; i < 60 * 8; i++) {
      think(me, DT, st)
      highest = Math.min(highest, me.s.y)
      bite = Math.max(bite, me.s.mouth)
    }
    expect(highest).toBeLessThan(room(me, 1).y0 + 14)
    expect(bite).toBeGreaterThan(0.6)
  })

  it.each(Object.keys(HABITS) as Habit[])('"%s" comes to an end by itself', (habit) => {
    const me = live('tambaqui', 2)
    const act = (me.act = HABITS[habit](me))
    const st = stage()
    let t = 0
    while (me.act === act && t < 40) {
      think(me, DT, st)
      t += DT
    }
    expect(t).toBeLessThan(40)
  })
})

describe('a fish whose depth means something', () => {
  const sea = (): Pond => ({ left: 0, right: 393, surface: -40, floor: 640, depth: 90, sights: [] })
  const bound = (id: string, y: number, seconds: number, each: (me: Mind, t: number) => void) => {
    const me = newMind(speciesOf(id), sea(), birth({ x: 190, y, size: 150, length: 140, tall: [30, 30], band: { y, slack: 14 } }), () => {})
    const st = stage()
    for (let i = 0; i < seconds / DT; i++) {
      st.now += DT
      think(me, DT, st)
      each(me, i * DT)
    }
    return me
  }

  it.each(ALL)('%s keeps to it, whatever it does', (id) => {
    let [off, far] = [0, 0]
    bound(id, 300, 60, ({ s }) => {
      const away = Math.abs(s.y - 300)
      far = Math.max(far, away)
      off += away > 34 ? DT : 0
    })
    expect(far).toBeLessThan(75)
    expect(off).toBeLessThan(6)
  })

  it('dives to a new one within two seconds', () => {
    const me = bound('tambaqui', 200, 3, () => {})
    me.band = { y: 440, slack: 14 }
    heed(me)
    const st = stage()
    for (let i = 0; i < 2 / DT; i++) think(me, DT, st)
    expect(Math.abs(me.s.y - 440)).toBeLessThan(30)
  })
})

// The bigger manoeuvres that several habits share: filling with water, leaning over, going up for air.
import { calm, depthAt, goTo, room, sequence, timed, type Act, type Self } from './acts'
import { facing } from './swimmer'

const { sin, PI, min, max } = Math
/** Up, held, and down again: 0 → 1 → 0. */
export const swell = (t: number, rise = 0.2, fall = 0.25) => min(1, t / rise, (1 - t) / fall)
export const smooth = (t: number) => t * t * (3 - 2 * t)

/** Where the snout is, for bubbles and bites. */
export function snout(me: Self): { x: number; y: number } {
  const { s } = me
  const reach = s.length * 0.4
  return { x: s.x + reach * Math.cos(s.heading), y: s.y - reach * sin(s.climb) }
}

/** Six gulps of water, each one a size bigger with a little overshoot, and then it bobs there with tiny useless fins. */
export const GULPS = 6
export function inflate(me: Self): Act {
  const [GULPING, WHOLE] = [1.6, 4]
  return timed('incha', WHOLE, (t) => {
    calm(me)
    const now = t * WHOLE
    const gulp = min(GULPS, (now / GULPING) * GULPS)
    const swallowing = now < GULPING
    Object.assign(me.d, {
      puff: min(1, Math.ceil(gulp) / GULPS),
      pop: swallowing && gulp % 1 < 0.35 ? 1 : 0,
      mouth: swallowing ? 0.8 * max(0, sin((gulp % 1) * PI)) : 0,
      lift: 0.05 * sin(now * 2.3),
      aside: 0.12 + 0.2 * sin(now * 0.9),
    })
  })
}

/** Swims on across the tank, tipped on its side. */
export function rolled(me: Self, name: string, lean: number, spread: number): Act {
  const side = me.rnd.chance(0.5) ? 1 : -1
  const cross = (dir: number) => goTo(me, dir * 1e4, depthAt(me, me.rnd.next()), { keep: true })
  let inner = cross(facing(me.s))
  const long = 1.6 + me.s.size / 70
  let t = 0
  return {
    name,
    step(dt) {
      t += dt
      // at the glass it turns and goes on, still leaning
      if (inner.step(dt)) inner = cross(-me.d.dir)
      const k = max(0, swell(min(1, t / long), 0.3, 0.12))
      me.d.roll = side * lean * k
      me.d.fold = -spread * k
      return t > long
    },
  }
}

/** Up to the film, something there, and down again on a different line. */
export function surface(me: Self, name: string, o: { bites: number; air: number; wait?: number; steep?: number; speed?: number }): Act {
  const { s, rnd, sp } = me
  const dir = ahead(me)
  const r = room(me, dir)
  const x = min(r.x1, max(r.x0, s.x + dir * s.length * rnd.between(0.3, 0.7)))
  const steep = o.steep ?? max(0.5, sp.climb)
  const touchdown = r.y0 - me.tall[0] * 0.75
  return sequence(
    name,
    () => goTo(me, x, touchdown, { steep, near: 0.25, patience: 4.5, speed: o.speed ?? max(0.5, sp.speed * 1.3) }),
    () => timed('espera', o.wait ?? 0.05, () => { calm(me); me.d.climb = 0.25; me.d.gaze = [0.05, -0.25] }),
    ...Array.from({ length: o.bites }, () => () =>
      timed('engole', 0.6, (t) => {
        calm(me)
        Object.assign(me.d, { climb: steep * (1 - t * 0.7), lift: 0.15 * (1 - t), mouth: t < 0.5 ? smooth(min(1, t / 0.18)) : 0 })
      })),
    () => {
      if (o.air) me.blow({ ...snout(me), count: o.air })
      return goTo(me, x + dir * s.length * rnd.between(0.3, 0.9), depthAt(me, rnd.between(0.4, 0.9)), { steep: steep * 0.9, speed: max(0.5, sp.speed * 1.2) })
    },
  )
}

/** The way with water in it. */
export function ahead(me: Self): 1 | -1 {
  const dir = facing(me.s)
  const r = room(me, dir)
  const left = dir > 0 ? r.x1 - me.s.x : me.s.x - r.x0
  return left > me.s.length * 0.7 ? dir : dir > 0 ? -1 : 1
}

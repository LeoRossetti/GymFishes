// A finger on the glass: who runs, who comes, and how each one takes it.
import { calm, dart, goTo, hover, room, sequence, timed, type Act, type Self } from './swim/acts'
import { startled, type Mind } from './swim/brain'
import { HABITS, type Habit } from './swim/habits'
import { OUR_WAY } from './swim/swimmer'

/** Panorama x, screen y. */
export type Finger = { x: number; y: number }

/** Knocks not long ago, and how wary they made everybody, 0..1. */
export type Knocks = { at: number[]; wary: number }
export const noKnocks = (): Knocks => ({ at: [], wary: 0 })

export function knock(k: Knocks, now: number): void {
  k.at = [...k.at.filter((t) => t > now - 2.4), now]
  if (k.at.length >= 4) k.wary = 1
}

/** What a tame one does once it is at the finger. */
const GREETINGS: readonly Habit[] = ['beg', 'touch', 'waggle', 'shimmy', 'flare', 'shake', 'yawn', 'blink']
const greet = (me: Mind): (() => Act) | null => {
  const known = GREETINGS.find((h) => me.sp.habits.includes(h))
  return known ? () => HABITS[known](me) : null
}

const { sin, max, abs, sign, hypot } = Math
const clamp = (v: number, a: number, b: number) => Math.min(b, max(a, v))
const sideOf = (me: Self, f: Finger): 1 | -1 => (me.s.x < f.x ? -1 : 1)

/** Comes up to the finger, sniffs at it, and says hello in its own way. */
function comeAndSee(me: Mind, f: Finger): Act {
  const { s, sp, rnd } = me
  const side = sideOf(me, f)
  const hello = rnd.chance(0.6) ? greet(me) : null
  return sequence(
    'vem ver',
    () => goTo(me, f.x + side * s.length * 0.45, f.y, { speed: max(0.7, sp.speed * 1.6), steep: max(0.6, sp.climb), near: 0.2, patience: 3.5 }),
    () => timed('cheira', rnd.between(0.9, 1.6), (t) => {
      calm(me)
      Object.assign(me.d, { dir: -side, mouth: max(0, sin(t * 12)) * 0.4, speed: 0.04, gaze: [0.2, 0] })
    }),
    ...(hello ? [hello] : []),
  )
}

/** Backs off and keeps an eye on it from there. */
function keepAway(me: Mind, f: Finger): Act {
  const { s, rnd } = me
  const side = sideOf(me, f)
  const r = room(me, side)
  const cornered = side > 0 ? r.x1 - s.x < s.length * 0.5 : s.x - r.x0 < s.length * 0.5
  return sequence(
    'desconfia',
    () => dart(me, cornered ? (-side as 1 | -1) : side, { lengths: 1 }),
    () => {
      const look = hover(me, rnd.between(3, 5), { aside: OUR_WAY })
      return { name: 'vigia', step: (dt) => { me.d.dir = sideOf(me, f) > 0 ? -1 : 1; me.d.lane = -0.7; me.d.fold = 0.3; return look.step(dt) } }
    },
  )
}

/** Turns its eyes to it and goes on. */
function glance(me: Mind, f: Finger): Act {
  const look = hover(me, me.rnd.between(0.7, 1.3), { aside: OUR_WAY })
  return { name: 'olha', step: (dt) => { me.d.dir = sideOf(me, f) > 0 ? -1 : 1; me.d.gaze = [0.22, clamp((f.y - me.s.y) / me.s.length, -1, 1) * 0.22]; return look.step(dt) } }
}

/** A tap somewhere near. Returns the act it answers with, or null if it does not mind. */
export function answer(me: Mind, f: Finger, wary: number): Act | null {
  const { s, sp, rnd } = me
  const far = hypot(f.x - s.x, f.y - s.y)
  const near = far < 110 + s.length
  if (wary > 0.4) return far < 420 ? keepAway(me, f) : null
  if (sp.bold < 0.45) {
    if (!near) return null
    startled(me, f.x)
    return me.act
  }
  // the bold come from anywhere on the screen, the lukewarm only look up
  if (far < 480 && rnd.chance(sp.bold * (near ? 1 : 0.6))) return comeAndSee(me, f)
  return near && sp.still > 0 ? glance(me, f) : null
}

/** Round a finger that stays: each at a side of its own, nibbling, until it lifts (`finger` answers null). */
export function drawn(me: Mind, finger: () => Finger | null, side: 1 | -1, up: number): Act {
  const { s, d, sp } = me
  let t = 0
  return {
    name: 'atraído',
    step(dt) {
      const f = finger()
      t += dt
      if (!f || t > 14) return true
      calm(me)
      const [tx, ty] = [f.x + side * (s.length * 0.42 + 16), f.y + up * me.tall[0]]
      const [dx, dy] = [tx - s.x, ty - s.y]
      const away = hypot(dx, dy) / s.length
      const there = abs(dx) < s.length * 0.35
      const dir = there ? (-side as 1 | -1) : sign(dx) > 0 ? 1 : -1
      const ahead = (dx * dir) / s.length
      Object.assign(d, {
        dir, aside: OUR_WAY, gaze: [0.2, clamp((f.y - s.y) / s.length, -0.2, 0.2)], lane: 0.5,
        speed: there ? clamp(ahead * 1.6, -0.25, 0.35) : clamp(away * 1.8, 0.35, max(1.4, sp.speed * 1.8)),
        climb: there ? 0 : clamp(Math.atan2(-dy, abs(dx)), -0.9, 0.9),
        lift: clamp((-dy / s.length) * 1.4, -0.45, 0.45),
        mouth: there ? 0.35 * max(0, sin(t * 11 + s.seed)) : 0,
        fold: there ? -0.3 : 0,
      })
      return false
    },
  }
}

/** Can a finger draw it at all? */
export const curious = (me: Mind) => me.sp.bold >= 0.5 && me.sp.still > 0

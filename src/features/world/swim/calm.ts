// How a fish spends its day where its depth means something: it floats, swims a few strokes on, and turns when there is
// no more ahead, or now and then. Always where the other one is not.
import { calm, goTo, room, type Act } from './acts'
import type { Mind } from './brain'
import { braking, facing } from './swimmer'
import type { Species } from './species'

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))

/** The same animal at its ease: here even those that never stop float, and nobody needs half the water for a turn. */
export const atEase = (sp: Species): Species => ({ ...sp, still: Math.max(sp.still, 0.4), turn: { ...sp.turn, carry: Math.min(sp.turn.carry, 0.3), slide: false } })

/** Everybody else, and where they would land; not where it would itself. */
const others = (me: Mind) => me.others.filter((o) => o !== me.spot && o.of !== me.spot)
const tallOf = ({ tall }: Mind) => tall[0] + tall[1]

/** Where it is up and down, and where it would land: it needs room there, too. */
const levels = (me: Mind, y: number) => [y, ...me.others.flatMap((o) => (o.of === me.spot ? [o.y] : []))]
const level = (me: Mind) => me.band?.y ?? me.s.y

/** Somebody is on top of it, or nearly. */
const crowded = (me: Mind) => others(me).some((o) => levels(me, me.s.y).some((y) => Math.abs(o.y - y) < tallOf(me)) && Math.abs(o.x - me.s.x) < (me.s.length * 0.5 + o.r) * 0.95)

/** Where it may be content, x: a hand's breadth off the glass, or it would row against it. */
function berth(me: Mind, dir: 1 | -1): [number, number] {
  const { x0, x1 } = room(me, dir)
  const off = Math.min(me.s.length * 0.07, (x1 - x0) / 2)
  return [x0 + off, x1 - off]
}

/** Floats where it is, never quite still, and rises or sinks to its level with the nose only a little up or down. */
export function linger(me: Mind, seconds: number, dir = me.d.dir): Act {
  const { s, d, rnd } = me
  calm(me)
  let [left, glance] = [seconds, 0.6]
  // where it already was, or where its slide ends: one float after the other must not creep up on somebody
  const home = clamp(Math.abs(me.spot.x - s.x) < s.length * 0.35 ? me.spot.x : s.x + Math.cos(s.heading) * Math.max(0, s.speed) * braking(s) * s.length, ...berth(me, dir))
  Object.assign(me.spot, { x: home, y: level(me) })
  return {
    name: 'paira',
    step(dt) {
      left = crowded(me) ? Math.min(left - dt, 0.25) : left - dt
      glance -= dt
      const off = ((home + Math.sin(s.clock * 0.5 + s.seed) * s.length * 0.05 - s.x) * dir) / s.length
      const up = me.band ? (s.y - me.band.y) / s.length : 0
      Object.assign(d, {
        dir, aside: 0.16 + 0.07 * Math.sin(s.clock * 0.5), effort: 1, tempo: 0.8, mouth: 0, fold: 0,
        speed: clamp(off * 0.9 + Math.min(0.12, Math.abs(up) * 0.25), -0.16, 0.5), climb: clamp(up * 0.95, -0.4, 0.4), lift: clamp(up * 0.75, -0.36, 0.36),
      })
      if (glance <= 0) {
        glance = rnd.between(1.4, 3.4)
        d.gaze = rnd.chance(0.6) ? [0.12, 0] : [rnd.between(-0.18, 0.2), rnd.between(-0.12, 0.14)]
      }
      return left <= 0
    },
  }
}

/** Those at the level where it belongs, or where it would land. */
const near = (me: Mind) => others(me).filter((o) => levels(me, level(me)).some((y) => Math.abs(o.y - y) < tallOf(me) * 0.5 + o.r * 0.6 + 8))

/** Seconds it goes on the same way after a turn. */
const COMMITTED = 16

/** Another place at its level where nobody is or is going: mostly on ahead, now and then back the way it came. */
function elsewhere(me: Mind, tight: boolean): number | null {
  const { s, rnd } = me
  const [x0, x1] = berth(me, 1)
  const there = near(me)
  let best: { x: number; k: number } | null = null
  for (let i = 0; i < 16; i++) {
    const x = rnd.between(x0, x1)
    const way = Math.abs(x - s.x) / s.length
    const on = (x - s.x) * facing(s) > 0
    if (way < (on ? 0.25 : 0.4) || (!on && !tight && s.clock < me.turned + COMMITTED)) continue
    // nor past somebody at its own level: that would be right through them
    const taken = there.some((o) => {
      const [then, now] = [Math.abs(x - o.x), Math.abs(s.x - o.x)]
      return (then < (s.length * 0.5 + o.r) * 0.86 && then < now + s.length * 0.25) || (x - o.x) * (s.x - o.x) < 0
    })
    if (taken) continue
    const gap = Math.min(1.4, ...there.map((o) => Math.abs(x - o.x) / s.length))
    const k = tight ? gap + (on ? 0.1 : 0) : (on ? 1 + Math.max(0, 0.6 - Math.abs(way - 0.6)) : 0.2 + 0.2 * Math.min(1.5, way)) * rnd.between(0.7, 1)
    if (!best || k > best.k) best = { x, k }
  }
  return best?.x ?? null
}

/** Over to something new at `x`, nose down toward it for a moment. Not when somebody is in the way. */
export function visit(me: Mind, x: number): Act | null {
  const { s, d } = me
  const side = x > s.x ? 1 : -1
  const to = clamp(Math.abs(x - s.x) < s.length * 0.75 ? s.x : x - side * s.length * 0.6, ...berth(me, side))
  if (near(me).some((o) => (o.x - s.x) * side > 0 && (o.x - s.x) * side < Math.abs(to - s.x) + s.length * 0.5 + o.r)) return null
  const go = goTo(me, to, level(me), { speed: 0.7, near: 0.25, patience: 3.4, steep: 0.7 })
  let left = 1.6
  return {
    name: 'olha a novidade',
    step(dt) {
      if (!go.step(dt)) return false
      Object.assign(d, { dir: side, speed: 0.02, climb: -0.16, gaze: [0.2, 0.16] })
      return (left -= dt) <= 0
    },
  }
}

/** What it does next: first to its level, then a while here, a few strokes there. */
export function roam(me: Mind): Act {
  const { s, sp, rnd, band } = me
  const off = band ? Math.abs(s.y - band.y) / s.length : 0
  const tight = crowded(me)
  const rested = me.recent.at(-1) === 'paira'
  const x = tight || (off <= 0.3 && rested) ? elsewhere(me, tight) : null
  if (x === null && rested && off <= 0.3 && s.clock > me.turned + COMMITTED * 1.5) {
    // two large ones have no water left to swim in, but they need not stare at each other for ever
    me.turned = s.clock
    return linger(me, 5, facing(s) > 0 ? -1 : 1)
  }
  me.recent = [x === null ? 'paira' : 'nada']
  // many short rests, a few long ones
  if (x === null) return linger(me, off > 0.3 ? 1.1 : tight ? 0.5 : 2.6 + 5.4 * rnd.next() ** 2.2)
  if ((x - s.x) * facing(s) < 0) me.turned = s.clock
  return goTo(me, x, level(me) + rnd.between(-0.7, 0.7) * (band?.slack ?? 0), {
    speed: tight ? 0.8 : rnd.between(0.34, 0.56), near: 0.12, steep: tight ? 0.6 : sp.climb, lane: clamp(me.lane + rnd.between(-0.3, 0.3), -1, 1),
  })
}

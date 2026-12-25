// What a fish can do, one act at a time. An act writes the `Drive` every step and says when it is over; it can be cut
// short at any moment, because the body (swimmer.ts) never jumps.
import { drift, type Random } from './random'
import type { Species } from './species'
import { braking, facing, OUR_WAY, turning, type Drive, type Swimmer } from './swimmer'
import type { Bubble, Spot, Pond } from './pond'

export type Self = {
  s: Swimmer
  sp: Species
  d: Drive
  pond: Pond
  rnd: Random
  /** Height of the drawing over its spine and under it, in px. */
  tall: readonly [number, number]
  /** Its place in the depth of the tank. */
  lane: number
  /** Where it is going, and where all the others are (this one's included, the same object). */
  spot: Spot
  others: readonly Spot[]
  /** The depth it belongs to when that means something (water drunk): it stays within `slack` px of `y`. */
  band?: { y: number; slack: number }
  /** Its own water in a full tank: the height it started at, and how strictly it keeps to it (0 alone .. 1). */
  home: { t: number; hold: number }
  blow: (b: Bubble) => void
}
export type Act = { name: string; step: (dt: number) => boolean }

const clamp = (v: number, a: number, b: number) => Math.min(Math.max(a, b), Math.max(Math.min(a, b), v))

/** Where the still point may be when the fish faces `dir`, so that it fits whole. */
export function room(me: Self, dir: 1 | -1): { x0: number; x1: number; y0: number; y1: number } {
  const { left, right, surface, floor } = me.pond
  const [ahead, behind] = [me.s.length * 0.4 + 3, me.s.length * 0.52]
  const [a, b] = dir > 0 ? [behind, ahead] : [ahead, behind]
  const mid = (left + right) / 2
  // in water too shallow for it a fish lies on the sand, back in the air
  const y1 = floor - me.tall[1] - 2
  return { x0: Math.min(mid, left + a), x1: Math.max(mid, right - b), y0: Math.min(y1, surface + me.tall[0] + 4), y1 }
}

/** A height in its part of the water: 0 is the top of its range, 1 the bottom. In a full tank everyone has a floor of their own. */
export function depthAt(me: Self, t: number): number {
  const { y0, y1 } = room(me, 1)
  if (me.band) return clamp(me.band.y + (t * 2 - 1) * me.band.slack, y0, y1)
  const [a, b] = me.sp.roam
  const { home } = me
  const anywhere = a + (b - a) * t
  const near = clamp(home.t + (t - 0.5) * 0.2, 0, 1)
  return y0 + (y1 - y0) * (anywhere + (near - anywhere) * home.hold)
}

export function timed(name: string, seconds: number, run: (t: number, dt: number) => void): Act {
  let t = 0
  return {
    name,
    step(dt) {
      t += dt
      run(Math.min(1, t / seconds), dt)
      return t >= seconds
    },
  }
}

export function sequence(name: string, ...acts: readonly (() => Act)[]): Act {
  let i = 0
  let now = acts[0]?.()
  return {
    name,
    step(dt) {
      if (!now) return true
      if (now.step(dt)) now = acts[++i]?.()
      return !now
    },
  }
}

/** Back to quiet: what every act starts from. */
export function calm(me: Self): void {
  const { s, sp, d } = me
  // four of them never stop, they breathe by moving: whatever they are doing, at the glass they turn
  if (sp.still === 0) {
    const r = room(me, d.dir)
    if ((d.dir > 0 ? r.x1 - s.x : s.x - r.x0) < s.length * 0.08) d.dir = d.dir > 0 ? -1 : 1
  }
  Object.assign(d, { speed: sp.still > 0 ? 0 : cruise(me) * 0.7, aside: 0.24, climb: 0, lift: 0, effort: 1, tempo: 1, fold: 0, puff: sp.puffed, pop: 0, mouth: 0, roll: 0, lid: 0, reach: 0, toss: 0, lane: me.lane })
}

/** Its everyday speed; in a small tank the fast ones take it easy, or they would only ever turn. */
export const cruise = (me: Self) => Math.min(me.sp.speed, (me.pond.right - me.pond.left) / (3.4 * me.s.length))

/** Elbow room around a place: 1 is just touching, below that they overlap. */
export const space = (me: Self, p: { x: number; y: number }) =>
  me.others.reduce((least, o) => (o === me.spot ? least : Math.min(least, Math.hypot(p.x - o.x, (p.y - o.y) * 1.6) / (o.r + me.spot.r))), 3)

/** The emptiest of a few places. */
export function roomiest(me: Self, places: readonly { x: number; y: number }[]): { x: number; y: number } {
  const free = (p: { x: number; y: number }) => space(me, p)
  return places.reduce((best, p) => (free(p) > free(best) ? p : best))
}

type Going = { speed?: number; near?: number; patience?: number; lane?: number; steep?: number; keep?: boolean }

/** Swim to a point: face it, climb or dive toward it as steeply as the species does, ease in at the end. */
export function goTo(me: Self, x: number, y: number, o: Going = {}): Act {
  const { s, sp, d } = me
  const pace = o.speed ?? cruise(me) * me.rnd.between(0.75, 1.15)
  Object.assign(me.spot, { x: clamp(x, me.pond.left, me.pond.right), y })
  let left = o.patience ?? 3 + Math.abs(x - s.x) / (pace * s.length) + Math.abs(y - s.y) / (0.35 * s.length)
  calm(me)
  const dir0 = Math.abs(x - s.x) > s.length * 0.3 ? (x > s.x ? 1 : -1) : facing(s)
  d.dir = dir0
  d.gaze = [0.12, clamp((y - s.y) / s.length, -1, 1) * 0.12]
  if (o.lane !== undefined) d.lane = o.lane
  // one that turns while swimming needs its radius of water before the wall
  const radius = o.keep ? (sp.turn.carry * pace * s.length * sp.turn.seconds) / Math.PI : 0
  return {
    name: 'nada',
    step(dt) {
      left -= dt
      const r = room(me, d.dir)
      const [tx, ty] = [clamp(x, r.x0, r.x1), clamp(y, r.y0, r.y1)]
      const [dx, dy] = [(tx - s.x) * d.dir, ty - s.y]
      const far = Math.hypot(dx, dy) / s.length
      const steep = o.steep ?? sp.climb
      d.climb = turning(s) > 1 ? 0 : clamp(Math.atan2(-dy, Math.max(dx, s.length * 0.25)), -steep, steep)
      // those that hover well rise and sink level for the rest
      d.lift = clamp((-dy / s.length) * 1.2, -1, 1) * 0.22 * (1 - sp.turn.carry)
      const ahead = clamp(dx / s.length, 0, 1)
      d.speed = pace * (o.keep ? 1 : clamp(0.25 + Math.max(ahead, Math.abs(dy) / s.length) * 1.2, 0, 1))
      const done = o.keep ? dx < radius + s.length * 0.1 : far < (o.near ?? 0.2) || dx < -s.length * 0.1
      return done || left <= 0
    },
  }
}

/** Stay about: rowing with the pectorals, never frozen, correcting, looking around. */
export function hover(me: Self, seconds: number, o: { aside?: number; climb?: number; y?: number } = {}): Act {
  const { s, sp, d, rnd } = me
  if (sp.still === 0) return goTo(me, facing(s) > 0 ? 1e4 : -1e4, s.y, { keep: true, speed: cruise(me) * 0.8 })
  calm(me)
  Object.assign(me.spot, { x: s.x, y: s.y })
  const y = o.y ?? (me.band ? clamp(s.y, me.band.y - me.band.slack, me.band.y + me.band.slack) : s.y)
  // where its slide ends, not where it stops beating: or it would back up after every trip
  const x = s.x + Math.cos(s.heading) * Math.max(0, s.speed) * braking(s) * s.length
  const aside = o.aside ?? rnd.between(0.12, OUR_WAY) * (rnd.chance(0.75) ? 1 : -1)
  let glance = rnd.between(0.4, 1.4)
  return timed('paira', seconds, (_, dt) => {
    const r = room(me, d.dir)
    d.aside = aside + drift(s.clock * 0.35, s.seed) * 0.12
    d.climb = (o.climb ?? 0) + drift(s.clock * 0.5, s.seed + 2) * 0.05
    d.lift = clamp((s.y - clamp(y, r.y0, r.y1)) / s.length, -0.4, 0.4) * 0.8
    // drifting off, it pulls itself back with the fins, tail first if need be
    const off = ((clamp(x, r.x0, r.x1) - s.x) * d.dir) / s.length
    d.speed = Math.abs(off) > 0.06 ? clamp(off * 1.4, -0.22, 0.25) : 0
    glance -= dt
    if (glance <= 0) {
      glance = rnd.between(0.8, 2.6)
      d.gaze = rnd.chance(0.5) ? [0.1, 0] : [rnd.between(-0.22, 0.2), rnd.between(-0.16, 0.16)]
    }
  })
}

/** Turn round on the spot (or through it, as the species does). */
export function turnRound(me: Self, dir: 1 | -1 = facing(me.s) === 1 ? -1 : 1): Act {
  calm(me)
  me.d.dir = dir
  me.d.gaze = [-0.2, 0]
  let t = 0
  return {
    name: 'vira',
    step(dt) {
      t += dt
      me.d.speed = me.sp.speed * (0.25 + 0.6 * me.sp.turn.carry)
      return t > me.s.turn.seconds * 1.6 || (t > 0.15 && turning(me.s) < 0.25)
    },
  }
}

/** Off like a shot, then a long slide. `away` is the direction to go. */
export function dart(me: Self, dir: 1 | -1, o: { lengths?: number; climb?: number } = {}): Act {
  const { s, sp, d, rnd } = me
  calm(me)
  d.dir = dir
  const top = Math.max(2.2, sp.speed * 3) * rnd.between(0.85, 1.15)
  const climb = o.climb ?? rnd.between(-0.25, 0.25)
  let covered = 0
  let t = 0
  return {
    name: 'dispara',
    step(dt) {
      t += dt
      covered += Math.max(0, s.speed) * dt
      const r = room(me, dir)
      const left = ((dir > 0 ? r.x1 - s.x : s.x - r.x0) / s.length)
      const go = covered < (o.lengths ?? 1.4) && left > 0.1 + Math.max(0, s.speed) * braking(s) && t < 1.2
      d.climb = go ? climb : 0
      d.speed = go ? top : 0.2
      d.effort = go ? 1.15 : 0.2
      return !go && (s.speed < 0.5 || t > 2.4)
    },
  }
}

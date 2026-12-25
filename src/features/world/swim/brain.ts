// Which act comes next. A fish draws from its own temperament with its own random, avoids what it has just done, and
// drops everything for a tap or for new water. Nothing here is a loop: every length, place and pause is drawn again.
import { calm, cruise, dart, depthAt, goTo, hover, room, roomiest, sequence, space, timed, turnRound, type Act, type Self } from './acts'
import { ahead, inflate } from './feats'
import { HABITS, type Habit } from './habits'
import { random, type Random } from './random'
import type { Species } from './species'
import { facing, newSwimmer, restDrive, swim, type Swimmer } from './swimmer'
import type { Bubble, Ripple, Spot, Pond } from './pond'

export type Mind = Self & { act: Act; recent: string[]; until: number }

export type Birth = { x: number; y: number; dir: 1 | -1; size: number; length: number; tall: readonly [number, number]; lane: number; seed: number; /** 0 alone .. 1 a full tank */ hold?: number; band?: Self['band'] }

/** `others`: everybody's place in this tank; the newcomer adds its own. */
export function newMind(sp: Species, pond: Pond, b: Birth, blow: (b: Bubble) => void, others: Spot[] = []): Mind {
  const rnd: Random = random(b.seed)
  const s: Swimmer = newSwimmer(b.x, b.y, b.lane, b.dir, b.size, b.length, rnd)
  const spot = { x: b.x, y: b.y, r: b.length * 0.5 }
  others.push(spot)
  const me: Mind = { s, sp, d: restDrive(b.dir, b.lane), pond, rnd, tall: b.tall, lane: b.lane, spot, others, home: { t: 0, hold: b.hold ?? 0 }, blow, act: { name: '', step: () => true }, recent: [], until: 0 }
  if (b.band) me.band = b.band
  s.puff = sp.puffed
  const { y0, y1 } = room(me, b.dir)
  me.home.t = (b.y - y0) / Math.max(1, y1 - y0)
  // begun at the first step: its water may only be measured by then, and in none at all it would never get anywhere
  let first: Act | undefined
  me.act = { name: 'paira', step: (dt) => (first ??= hover(me, rnd.between(0.2, 1.6))).step(dt) }
  me.until = rnd.between(3, 14)
  return me
}

/** A trip: across its water, not to where it already is; the restless keep their speed through the turn. */
function wander(me: Mind): Act {
  const { s, sp, rnd } = me
  const dir = facing(s)
  const r = room(me, dir)
  const left = (dir > 0 ? r.x1 - s.x : s.x - r.x0) / s.length
  // up and down come with the way forward: a long gentle slope, never a climb on the spot
  const level = (x: number) => {
    const reach = Math.abs(Math.min(r.x1, Math.max(r.x0, x)) - s.x) * Math.tan(sp.climb) * 0.8 + s.length * 0.12
    return s.y + Math.min(reach, Math.max(-reach, depthAt(me, rnd.next()) - s.y))
  }
  const lane = clampLane(me.lane + rnd.between(-0.4, 0.4))
  if (sp.turn.carry > 0.6) {
    const x = (left > 0.6 ? dir : -dir) * 1e4
    const { y } = roomiest(me, [0, 1, 2].map(() => ({ x: x > 0 ? r.x1 : r.x0, y: level(x) })))
    return goTo(me, x, y, { keep: true, lane })
  }
  const on = left > 0.5 && rnd.chance(0.6) ? dir : left < 0.8 || rnd.chance(0.75) ? -dir : dir
  const q = room(me, on > 0 ? 1 : -1)
  const { x, y } = roomiest(me, [0, 1, 2, 3].map(() => {
    const x = on > 0 ? Math.max(s.x, q.x0) + (q.x1 - Math.max(s.x, q.x0)) * rnd.between(0.25, 1) : Math.min(s.x, q.x1) - (Math.min(s.x, q.x1) - q.x0) * rnd.between(0.25, 1)
    return { x, y: level(x) }
  }))
  return goTo(me, x, y, { lane })
}

/** Round a rock or a plant as fish do: up to it, a look with the nose down, backing off on the fins, on past behind it. */
function visit(me: Mind): Act {
  const { s, rnd, pond } = me
  if (!pond.sights.length) return wander(me)
  const spot = rnd.pick(pond.sights)
  const from = spot.x > s.x ? 1 : -1
  const stop = spot.x - from * s.length * 0.55
  return sequence(
    'visita',
    () => goTo(me, stop, spot.y, { lane: clampLane(me.lane + 0.4), near: 0.15 }),
    () =>
      timed('examina', rnd.between(1, 2.2), (t) => {
        calm(me)
        Object.assign(me.d, { climb: -0.3 * me.sp.climb * 2 * (0.6 + 0.4 * Math.sin(t * 14)), mouth: Math.max(0, Math.sin(t * 14)) * 0.35, gaze: [0.2, 0.1], speed: 0.03 })
      }),
    () => timed('recua', 0.7, () => Object.assign(me.d, { climb: 0.05, mouth: 0, speed: -0.3 })),
    () => goTo(me, spot.x + from * s.length, spot.y - s.length * 0.35, { lane: clampLane(me.lane - 0.6) }),
  )
}

const clampLane = (z: number) => Math.min(1, Math.max(-1, z))

/** Many short, a few long: how living things pause. */
const skewed = (rnd: Random, from: number, to: number) => from + (to - from) * rnd.next() ** 2.2

/** Whoever performs has the stage; in a full tank the rest keep calm until it is free again. */
export type Stage = { freeAt: number; now: number; gap: readonly [number, number]; /** 0 alone .. 1 a full house, where most of them just hang about */ quiet: number }

/** What needs the surface or the sand waits until it is there. */
const AT: Partial<Record<Habit, 'surface' | 'floor'>> = { gulp: 'surface', fruit: 'surface', peck: 'surface', sip: 'surface', forage: 'floor', settle: 'floor', graze: 'floor' }
function fits({ band, pond, s }: Mind, habit: Habit): boolean {
  const at = AT[habit]
  return !band || !at || Math.abs(pond[at] - band.y) < s.length * 0.45
}

/** Back to the depth it belongs to: the further, the steeper and the faster. */
function toBand(me: Mind): Act {
  const { s, sp, rnd } = me
  const y = me.band?.y ?? s.y
  const far = Math.abs(y - s.y) / s.length
  const dir = ahead(me)
  return goTo(me, s.x + dir * s.length * Math.max(0.5, far * rnd.between(0.5, 0.8)), y, { speed: Math.max(sp.speed, Math.min(2.6, 0.5 + far * 1.5)), steep: Math.max(sp.climb, Math.min(1.1, 0.3 + far)), near: 0.08, patience: 2.6 })
}

/** Its depth changed: off it goes, unless it is eating. */
export function heed(me: Mind): void {
  if (me.act.name !== MEAL) me.act = toBand(me)
}
const MEAL = 'hora de comer'
/** What may take it from its depth. */
const AWAY: ReadonlySet<string> = new Set([MEAL, 'vem ver', 'atraído'])

export function decide(me: Mind, stage: Stage): Act {
  const { s, sp, rnd, recent } = me
  const { band } = me
  if (band && Math.abs(s.y - band.y) > band.slack * 1.6) return toBand(me)
  const habits = sp.habits.filter((h) => fits(me, h))
  const showtime = habits.length > 0 && stage.now > stage.freeAt && stage.now > me.until
  if (showtime) {
    const fresh = habits.filter((h) => h !== me.recent.at(-1))
    const habit = rnd.pick(fresh.length ? fresh : habits)
    stage.freeAt = stage.now + rnd.between(...stage.gap)
    me.until = stage.now + 9 + skewed(rnd, 0, 26)
    me.recent = [...recent.slice(-2), habit]
    return HABITS[habit](me)
  }
  // somebody on top of it is a reason to move, even for those that hardly ever do
  const crowded = space(me, s) < 0.75 ? 1.5 : 0
  const options: { name: string; weight: number; make: () => Act }[] = [
    { name: 'nada', weight: 1.5 * (1 - sp.still) * (1 - 0.4 * stage.quiet) + crowded, make: () => wander(me) },
    { name: 'paira', weight: 1.1 * sp.still, make: () => hover(me, skewed(rnd, 1.2, (4 + 6 * sp.still) * (1 + stage.quiet))) },
    { name: 'vira', weight: 0.3 * sp.still, make: () => turnRound(me) },
    { name: 'visita', weight: me.pond.sights.length ? 0.3 * sp.bold * Math.min(1, sp.still * 3) : 0, make: () => visit(me) },
    { name: 'olha', weight: 0.12 * sp.bold * Math.min(1, sp.still * 2), make: () => HABITS.peer(me) },
  ]
  const weigh = (o: { name: string; weight: number }) => o.weight * (recent.at(-1) === o.name ? 0.35 : recent.includes(o.name) ? 0.7 : 1)
  let at = rnd.next() * options.reduce((sum, o) => sum + weigh(o), 0)
  const choice = options.find((o) => (at -= weigh(o)) <= 0) ?? options[0]!
  me.recent = [...recent.slice(-2), choice.name]
  return choice.make()
}

export function think(me: Mind, dt: number, stage: Stage): void {
  if (me.act.step(dt)) me.act = decide(me, stage)
  swim(me.s, me.sp, me.d, dt, me.pond.depth, me.rnd)
  // the glass, the surface and the sand push softly; the water may be rising under it
  const r = room(me, facing(me.s))
  const k = 1 - Math.exp(-dt / 0.35)
  const over = Math.min(r.x1, Math.max(r.x0, me.s.x)) - me.s.x
  // one that is far out swims back by itself, it is not dragged
  me.s.x += Math.min(Math.abs(over * k), me.s.length * 0.35 * dt) * Math.sign(over)
  // swimming on against the glass costs it its way
  if (over * me.s.vx < 0) me.s.speed *= Math.exp((-dt * 30 * Math.abs(over)) / me.s.length)
  // its own depth holds it gently, whatever it is doing
  if (me.band && !AWAY.has(me.act.name)) {
    const off = me.band.y - me.s.y
    me.s.y += Math.sign(off) * Math.max(0, Math.abs(off) - me.band.slack) * (1 - Math.exp(-dt / (me.sp.still === 0 ? 0.6 : 0.9)))
  }
  me.s.y += (Math.min(r.y1, Math.max(r.y0 - me.tall[0] * 0.6, me.s.y)) - me.s.y) * k
}

/** For a still picture: puts it where it may be, at once. */
export function settle(me: Mind): void {
  const { x0, x1, y0, y1 } = room(me, facing(me.s))
  me.s.x = Math.min(x1, Math.max(x0, me.s.x))
  me.s.y = Math.min(y1, Math.max(y0, me.s.y))
}

/** Fish give each other room: up or down, a little forward or back, and out of each other's lane. */
export function mingle(all: readonly Mind[], dt: number): void {
  for (let i = 0; i < all.length; i++) {
    for (let j = i + 1; j < all.length; j++) {
      const [a, b] = [all[i]!.s, all[j]!.s]
      const wide = (a.length + b.length) * 0.42
      const high = (all[i]!.tall[0] + all[i]!.tall[1] + all[j]!.tall[0] + all[j]!.tall[1]) * 0.42
      const [dx, dy] = [b.x - a.x, b.y - a.y]
      if (Math.abs(dx) > wide || Math.abs(dy) > high) continue
      const near = (1 - Math.abs(dx) / wide) * (1 - Math.abs(dy) / high)
      const share = b.length / (a.length + b.length)
      const push = near * 26 * dt * (dy >= 0 ? 1 : -1)
      a.y -= push * share
      b.y += push * (1 - share)
    }
  }
}

/** A tap on the fish itself. */
export function startled(me: Mind, fromX: number): void {
  const { s, sp, rnd } = me
  const away = s.x >= fromX ? 1 : -1
  const r = room(me, away)
  const open = away > 0 ? r.x1 - s.x > s.length * 0.5 : s.x - r.x0 > s.length * 0.5
  const dir = open ? away : away > 0 ? -1 : 1
  const back = () => goTo(me, fromX, s.y, { speed: cruise(me) * 0.7, near: 0.6 })
  if (sp.startle === 'puff') me.act = s.puff < 0.5 ? inflate(me) : HABITS.puff(me)
  else if (sp.startle === 'flare') me.act = sequence('se arma', () => HABITS.flare(me), () => HABITS.peer(me))
  else if (sp.startle === 'shrug') me.act = sequence('sacode', () => dart(me, facing(s), { lengths: 0.5 }), () => hover(me, rnd.between(0.6, 1.4)))
  else me.act = sequence('foge', () => dart(me, dir, { lengths: 1.6 }), () => hover(me, rnd.between(0.5, 1.2)), rnd.chance(sp.bold) ? back : () => wander(me))
  me.recent = ['susto']
}

/** Something happened in the water. Returns whether this fish cares. */
export function notice(me: Mind, what: Ripple): boolean {
  const { s, sp, rnd } = me
  if (what.kind === 'tap') {
    const far = Math.hypot(what.x - s.x, what.y - s.y) / s.length
    if (!rnd.chance(sp.bold * (far < 4 ? 1 : 0.5))) return false
    const side = s.x < what.x ? -1 : 1
    me.act = sequence(
      'vem ver',
      () => goTo(me, what.x + side * s.length * 0.45, what.y, { speed: sp.speed * 1.6, near: 0.2, patience: 4 }),
      () => timed('cheira', rnd.between(0.9, 1.6), (t) => { calm(me); Object.assign(me.d, { dir: -side as 1 | -1, mouth: Math.max(0, Math.sin(t * 12)) * 0.4, speed: 0.04, gaze: [0.2, 0] }) }),
    )
    me.recent = ['visita']
    return true
  }
  // new water: feeding time. Up to the surface, a few bites, a happy lap.
  const bites = Math.round(rnd.between(2, 4))
  const up = () => {
    const r = room(me, 1)
    return goTo(me, what.x + rnd.between(-0.8, 0.8) * s.length, what.y ?? r.y0 - me.tall[0] * 0.7, { speed: Math.max(1.2, sp.speed * 1.7), steep: Math.max(0.5, sp.climb), near: 0.3, patience: 2.6 })
  }
  const bite = () => timed('come', 0.42, (t) => { calm(me); Object.assign(me.d, { climb: 0.35, mouth: t < 0.6 ? 1 : 0, speed: 0.2, tempo: 1.3 }) })
  me.act = sequence(MEAL, () => hover(me, rnd.between(0, 0.35)), ...Array.from({ length: bites }, () => [up, bite]).flat(), () => wander(me))
  me.recent = ['nada']
  return true
}

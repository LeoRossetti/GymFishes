// Everybody in the water right now: who arrives, who stays (the same key keeps swimming), who leaves, and what a finger
// does to them. x is the panorama's, y the screen's. No pixels here.
import type { Camera } from './camera'
import { contain, type Glass, type Whole } from './contain'
import { depthsOf, depthY, type Depths } from './depth'
import type { Build } from './extent'
import { answer, curious, drawn, knock, noKnocks, type Finger } from './glass'
import type { Shot, Swimmer } from './shot'
import { roomOf } from './marks'
import { giveWay, leanApart, nextSwap, partWays, shareOut, swapSides, type Cat, type Sided } from './sides'
import { PAIR, sizeOf } from './size'
import { acrossOf, slotOf } from './slot'
import { goTo } from './swim/acts'
import { heed, mingle, newMind, notice, settle, startled, think, type Mind, type Stage } from './swim/brain'
import type { Bubble, Pond, Spot } from './swim/pond'
import { random } from './swim/random'
import { speciesOf } from './swim/species'

export type Actor = Sided & {
  key: string
  swimmer: Swimmer
  build: Build
  /** px a ghost is under its own fish. */
  off: number
  /** 0 not there yet .. 1. */
  shown: number
  whole: Whole
}

const clamp = (v: number, a: number, b: number) => Math.min(Math.max(a, b), Math.max(Math.min(a, b), v))
const ease = (from: number, to: number, dt: number, tau: number) => to + (from - to) * Math.exp(-dt / tau)
/** Seconds to come out of the haze, and to go back into it. */
const [COMING, GOING] = [0.45, 0.3]
/** px of water between a worn fish and the edge of the screen, and over and under it: the wave of the shore is 11 high. */
const [EDGE, BRIM] = [12, 12]
/** px it leaves between Nina's half and itself: her head comes up to the middle. */
const CLEAR = 16
/** px a fish may stray from the level of what it drank, one that never stops and climbs as it goes, and those they have for it at the ends of the scale. */
const [SLACK, TIGHT, EASE] = [13, 3, 6]

/** Seconds from one little show to the next, whoever puts it on. */
const GAP = [2, 5] as const

const seedOf = (key: string) => [...key].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) | 0, 7)

export type Shoal = ReturnType<typeof newShoal>

/** `buildOf`: null while its drawing is on the way; call `sync` again when it is there. */
export function newShoal(buildOf: (s: Swimmer) => Build | null, seed = Math.floor(Math.random() * 1e9), blow: (b: Bubble) => void = () => {}) {
  const rnd = random(seed)
  const spots: Spot[] = []
  const stage: Stage = { now: 0, freeAt: 1.5, gap: GAP, quiet: 0 }
  const knocks = noKnocks()
  const later: { at: number; run: () => void }[] = []
  const shoal = { actors: [] as Actor[], /** Where Nina is, for the screens that hold her. */ cat: null as Cat | null, sync, step, rest, under, tap, hold, feed, calm: () => stage.quiet }
  let [shot, depths, width, x0]: [Shot | null, Depths | null, number, number] = [null, null, 1, 0]
  /** What the thermometer leaves of the screen. */
  const room = () => roomOf(shot, width, EDGE)
  let swap = nextSwap(rnd)
  let last = { x: 0, surface: 0, floor: 1 }
  let finger: Finger | null = null

  /** In a panorama those without a depth of their own keep to their tank; the others are held by the screen. */
  const tankOf = ({ swimmer: { ml, tank } }: Pick<Actor, 'swimmer'>) => (shot?.scroll === undefined || ml !== null ? undefined : tank)

  /** The water it may swim in: its tank's, or the screen's. */
  function water(a: Actor, cam: Camera): void {
    const { mind: { pond, s, sp }, side } = a
    const tank = tankOf(a)
    const { wide, right } = room()
    Object.assign(pond, { left: (tank?.left ?? cam.x) + EDGE, right: tank ? tank.right - EDGE : cam.x + right, surface: cam.surface, floor: cam.floor - (tank?.lift ?? 0) })
    if (!tank && side && sp.still > 0) pond[side < 0 ? 'right' : 'left'] = cam.x + wide / 2 - side * (shoal.cat ? -CLEAR : s.length * 0.03)
  }
  function glassOf(a: Actor, { x }: Camera, { top, bottom }: Shot): Glass {
    const tank = tankOf(a)
    return { x: tank ? [tank.left + EDGE, tank.right - EDGE] : [x + EDGE, x + room().right], y: [top + BRIM, bottom - (tank?.lift ?? 0) - BRIM] }
  }

  /** At once in the water, all of it. */
  function whole(a: Actor, cam: Camera, view: Shot): void {
    a.whole = { x: true, y: true }
    contain(a, { x: a.mind.s.x, y: a.mind.s.y }, glassOf(a, cam, view), 0)
  }

  /** A ghost is its own fish once more, as far over or under it as the register would take it. */
  function follow(a: Actor, cam: Camera, dt: number): void {
    const own = shoal.actors.find((o) => o.key === a.swimmer.ghost && !o.leaving)?.mind
    if (!own || !shot) return
    a.off = ease(a.off, (a.mind.band?.y ?? 0) - (own.band?.y ?? 0), dt, 0.2)
    Object.assign(a.mind.s, own.s, { y: own.s.y + a.off, z: own.s.z - 0.01 })
    whole(a, cam, shot)
  }

  const fits = (a: Actor) => {
    const free = shot ? shot.bottom - shot.top : 400
    return Math.min(sizeOf(a.swimmer, free), room().wide - 2 * EDGE - 8, ((free - 12) / (a.build.above + a.build.below)) * a.build.span)
  }
  function grow({ mind, build }: Actor, length: number): void {
    const k = length / build.span
    Object.assign(mind.s, { length, size: 160 * k })
    mind.tall = [build.above * k, build.below * k]
    mind.spot.r = length * 0.5
  }

  function place(s: Swimmer, build: Build, cam: Camera, was?: Actor): Actor {
    const own = random(seedOf(s.key) ^ seed)
    const sp = speciesOf(s.fish)
    const pond: Pond = { left: 0, right: 1, surface: 0, floor: 1, depth: 90, sights: [] }
    const twin = was ?? (s.ghost ? shoal.actors.find((a) => a.key === s.ghost && !a.leaving) : undefined)
    const nth = shoal.actors.filter((a) => !a.leaving && !a.swimmer.ghost).length
    const lane = s.shadow ? -1 : s.ml === null ? own.between(-0.8, 0.9) : nth % 2 ? -0.35 : 0.35
    const mind = newMind(sp, pond, { x: 0, y: 0, dir: nth % 2 ? -1 : 1, size: 160, length: build.span, tall: [build.above, build.below], lane, seed: own.next() * 1e9, hold: s.tank ? 1 : 0.8 }, blow, s.ghost ? [] : spots)
    const actor: Actor = { key: s.key, swimmer: s, mind, build, off: 0, shown: 0, whole: { x: false, y: false }, leaving: false, side: 0 }
    grow(actor, fits(actor))
    // the camera may still be on its way from less water
    water(actor, depths ? { ...cam, surface: depths.surface, floor: depths.floor } : cam)
    const { s: body, tall } = mind
    if (twin) Object.assign(body, { x: twin.mind.s.x, y: twin.mind.s.y, heading: twin.mind.s.heading, goal: twin.mind.s.goal })
    else {
      const free = (x: number, y: number) => spots.reduce((least, o) => (o === mind.spot ? least : Math.min(least, Math.hypot(x - o.x, (y - o.y) * 1.6) - o.r)), 900)
      const at = Array.from({ length: s.ml === null ? 24 : 1 }, () => {
        const x = s.ml === null ? own.between(pond.left + body.length * 0.62, pond.right - body.length * 0.62) : pond.left + room().wide * (nth % 2 ? 0.68 : 0.32)
        const y = pond.surface + tall[0] + (pond.floor - pond.surface - tall[0] - tall[1]) * (s.tank && shot ? clamp(slotOf(shot.cast, s) + own.between(-0.05, 0.05), 0, 1) : own.between(...sp.roam))
        return { x, y }
      }).reduce((best, p) => (free(p.x, p.y) > free(best.x, best.y) ? p : best))
      Object.assign(body, at)
      if (s.ml !== null && shot && depths) body.y = depthY(s.ml, shot, depths)
      mind.home.t = clamp((body.y - pond.surface - tall[0]) / Math.max(1, pond.floor - pond.surface - tall[0] - tall[1]), 0, 1)
    }
    body.pose.yaw.fill(body.heading)
    Object.assign(mind.spot, { x: body.x, y: body.y })
    return actor
  }

  /** Everybody to the level of what they drank. */
  function level(fresh: ReadonlySet<Actor>): void {
    const [view, scale] = [shot, depths]
    if (!view || !scale) return
    const nth = (s: Swimmer) => view.cast.findIndex((o) => o.key === s.key)
    // Nina swims over the canvas, but at a level as well
    const ninas = view.cast.flatMap((s) => (s.fish === 'nina' && s.ml !== null && !s.ghost ? [{ s, y: depthY(s.ml, view, scale), height: sizeOf(s, view.bottom - view.top) * PAIR, nina: true }] : []))
    const actors = shoal.actors.flatMap((a) => {
      if (a.leaving || a.swimmer.ml === null) return []
      const [up, down] = a.mind.tall.map((h) => (h * fits(a)) / a.mind.s.length) as [number, number]
      return [{ a, s: a.swimmer, up, down, y: depthY(a.swimmer.ml, view, scale), height: up + down, restless: a.mind.sp.still === 0, ghost: a.swimmer.ghost }]
    })
    const held = [...actors, ...ninas].sort((one, two) => nth(one.s) - nth(two.s))
    leanApart(held).forEach((at, i) => {
      const it = held[i]!
      if (!('a' in it)) return
      const { a: { mind }, a, up, down } = it
      // where all of it fits: against the glass it would never be content
      const y = clamp(at, view.top + up + BRIM + EASE, view.bottom - down - BRIM - EASE)
      const moved = !mind.band || Math.abs(mind.band.y - y) > 6 || Math.abs(mind.s.y - y) > 60
      mind.band = { y, slack: mind.sp.still === 0 ? TIGHT : SLACK }
      if (moved && !(fresh.has(a) && Math.abs(mind.s.y - y) < 6)) heed(mind)
    })
  }

  function leave(a: Actor): void {
    a.leaving = true
    const i = spots.indexOf(a.mind.spot)
    if (i >= 0) spots.splice(i, 1)
  }

  /** In the panorama every fish is there once. The one you put on, and the one you take off, change their key and swim on. */
  function rename(cast: readonly Swimmer[]): void {
    const here = shoal.actors.filter((a) => !a.leaving)
    const found = cast.map((s) => here.find((a) => a.swimmer.fish === s.fish))
    for (const [i, a] of found.entries()) if (a) a.key = cast[i]!.key
  }

  function sync(next: Shot, cam: Camera, w: number): void {
    const early = shot === null
    if (shot?.scroll !== undefined && next.scroll !== undefined) rename(next.cast)
    // another view: whoever is outside it swims in
    if (shot && (shot.top !== next.top || shot.bottom !== next.bottom || (shot.scroll === undefined) !== (next.scroll === undefined))) for (const a of shoal.actors) a.whole = { x: false, y: false }
    ;[shot, depths, width] = [next, depthsOf(next), w]
    if (early) last = { x: cam.x, surface: cam.surface, floor: cam.floor }
    for (const a of shoal.actors) if (!a.leaving && !next.cast.some((s) => s.key === a.key)) leave(a)
    const fresh = new Set<Actor>()
    for (const s of next.cast) {
      const now = shoal.actors.find((a) => a.key === s.key && !a.leaving)
      const same = now && now.swimmer.fish === s.fish && now.swimmer.colour === s.colour && !now.swimmer.shadow === !s.shadow
      if (same) {
        now.swimmer = s
        if (s.ml === null) now.mind.band = undefined
        continue
      }
      const build = buildOf(s)
      if (!build) {
        // Nina never has one: she swims over the canvas. Anybody else's drawing is on its way, and until then the last fish stays
        if (now && s.fish === 'nina') leave(now)
        continue
      }
      const actor = place(s, build, cam, now)
      if (now) leave(now)
      shoal.actors.push(actor)
      if (!now && !s.ghost) fresh.add(actor)
    }
    level(fresh)
    for (const a of fresh) whole(a, cam, next)
    if (shot.scroll === undefined) shareOut(shoal.actors, cam.x + room().wide / 2)
    else for (const a of shoal.actors) a.side = 0
    stage.quiet = clamp((shoal.actors.length - 2) / 10, 0, 1)
  }

  /** Further out than a nudge brings it back. */
  const outside = ({ s, pond }: Mind) => s.x < pond.left - s.length * 0.2 || s.x > pond.right + s.length * 0.2
  const visible = ({ mind: { s } }: Actor, x: number) => s.x + s.length * 0.6 > x && s.x - s.length * 0.6 < x + width
  /** On a page of the panorama that nobody sees: it rests at home until somebody does. */
  function resting(a: Actor, { x }: Camera): boolean {
    const tank = tankOf(a)
    return tank !== undefined && (tank.right < x || tank.left > x + width) && !visible(a, x)
  }

  function step(dt: number, cam: Camera, w: number): void {
    width = w
    x0 = cam.x
    stage.now += dt
    knocks.wary = Math.max(0, knocks.wary - dt / 7)
    for (const l of later.splice(0)) if (l.at <= stage.now) l.run(); else later.push(l)
    const cat = shot?.scroll === undefined ? shoal.cat : null
    if (cat) giveWay(shoal.actors, cat, room().wide)
    swap -= dt
    if (swap < 0 && !cat) {
      swap = nextSwap(rnd)
      swapSides(shoal.actors)
    }
    partWays(shoal.actors, dt)
    const [dx, dy, tall] = [cam.x - last.x, cam.surface - last.surface, (cam.floor - cam.surface) / Math.max(1, last.floor - last.surface)]
    const before = new Map<Actor, { x: number; y: number }>()
    const away = new Set(shoal.actors.filter((a) => resting(a, cam)))
    // those take their turn to show off all the same, or the ones in view would do nothing else
    const share = shoal.actors.length / Math.max(1, shoal.actors.length - away.size)
    stage.gap = [GAP[0] * share, GAP[1] * share]
    for (const a of shoal.actors) {
      const { mind } = a
      const { s } = mind
      a.shown = a.leaving ? Math.max(0, a.shown - dt / GOING) : Math.min(1, a.shown + dt / COMING)
      if (a.swimmer.ghost) continue
      // the camera takes along whom the screen holds; one that was out of sight comes in at the nearer side
      const near = visible(a, last.x) ? s.x + dx : s.x
      if (!tankOf(a)) s.x = clamp(near, cam.x - s.length * 0.7, cam.x + width + s.length * 0.7)
      // on the way to its tank, too
      else if (s.x < mind.pond.left || s.x > mind.pond.right) s.x = near
      s.y = mind.band ? s.y + dy * 0.35 : cam.surface + (s.y - last.surface) * tall
      grow(a, ease(s.length, fits(a), dt, 0.28))
      water(a, cam)
      if (away.has(a)) {
        s.x = clamp(s.x, mind.pond.left + s.length * 0.5, mind.pond.right - s.length * 0.5)
        continue
      }
      if (outside(mind) && mind.act.name !== 'nada') mind.act = goTo(mind, (mind.pond.left + mind.pond.right) / 2, mind.band?.y ?? s.y, { speed: Math.max(1.2, mind.sp.speed) })
      before.set(a, { x: s.x, y: s.y })
      think(mind, dt, stage)
    }
    mingle(shoal.actors.filter((a) => !a.swimmer.ghost && !a.leaving && !away.has(a)).map((a) => a.mind), dt)
    if (shot) for (const [a, was] of before) contain(a, was, glassOf(a, cam, shot), dt)
    for (const a of shoal.actors) if (!a.leaving) follow(a, cam, dt)
    shoal.actors = shoal.actors.filter((a) => a.shown > 0 || !a.leaving)
    last = { x: cam.x, surface: cam.surface, floor: cam.floor }
  }

  /** For a still picture: everybody whole, side by side, at their depth. */
  function rest(cam: Camera, w: number): void {
    width = w
    x0 = cam.x
    shoal.actors = shoal.actors.filter((a) => !a.leaving)
    for (const a of shoal.actors) {
      a.shown = 1
      if (shot && !tankOf(a)) a.mind.s.x = cam.x + room().wide * acrossOf(shot, a.key)
      water(a, cam)
      grow(a, fits(a))
      const { band, home, pond, tall } = a.mind
      if (band) a.mind.s.y = band.y
      // a sheet may have pushed it up
      else if (tankOf(a)) a.mind.s.y = pond.surface + tall[0] + home.t * (pond.floor - pond.surface - tall[0] - tall[1])
      settle(a.mind)
      if (shot) whole(a, cam, shot)
    }
    for (const a of shoal.actors) follow(a, cam, Infinity)
  }

  /** Who is under this point of the screen, the nearest to the glass first. */
  function under(x: number, y: number): Actor | undefined {
    const on = ({ mind: { s, tall } }: Actor) => {
      const [halfX, halfY] = [Math.max(24, s.length * 0.52), Math.max(24, (tall[0] + tall[1]) * 0.5)]
      return ((x + x0 - s.x) / halfX) ** 2 + ((y - s.y - (tall[1] - tall[0]) / 2) / halfY) ** 2 < 1
    }
    return shoal.actors.filter((a) => !a.leaving && !a.swimmer.ghost && on(a)).sort((a, b) => b.mind.s.z - a.mind.s.z)[0]
  }

  function tap(x: number, y: number): string | null {
    knock(knocks, stage.now)
    const hit = under(x, y)
    const at = { x: x + x0, y }
    if (hit) startled(hit.mind, at.x)
    for (const a of shoal.actors) {
      if (a === hit || a.leaving || a.swimmer.ghost || a.swimmer.shadow || !visible(a, x0)) continue
      // the knock takes a moment to reach them, and nobody answers in step with the others
      const reach = Math.hypot(a.mind.s.x - at.x, a.mind.s.y - y) / 900 + rnd.between(0.03, 0.2)
      const wary = knocks.wary
      later.push({ at: stage.now + reach, run: () => (a.mind.act = answer(a.mind, at, wary) ?? a.mind.act) })
    }
    return hit?.key ?? null
  }

  /** A finger resting on the glass, where it is now, or null when it lifts. */
  function hold(at: Finger | null): void {
    const first = finger === null && at !== null
    finger = at && { x: at.x + x0, y: at.y }
    if (!first || !finger) return
    const to = finger
    const near = (a: Actor) => Math.hypot(a.mind.s.x - to.x, a.mind.s.y - to.y)
    shoal.actors
      .filter((a) => !a.leaving && !a.swimmer.ghost && !a.swimmer.shadow && curious(a.mind) && near(a) < 520)
      .sort((a, b) => near(a) - near(b))
      .slice(0, 4)
      .forEach((a, i) => {
        const side = i % 2 ? 1 : -1
        later.push({ at: stage.now + rnd.between(0.05, 0.35) * (i + 1), run: () => (a.mind.act = drawn(a.mind, () => finger, side, i < 2 ? 0 : i === 2 ? -1.6 : 1.6)) })
      })
  }

  /** Something to eat for whoever just drank. Returns where it falls in, on the screen. */
  function feed(key: string): { x: number; y: number } | null {
    const eater = shoal.actors.find((a) => a.key === key && !a.leaving)
    if (!eater || !shot) return null
    const { s, tall } = eater.mind
    const y = Math.max(eater.mind.pond.surface + tall[0] * 0.3, shot.top + tall[0] * 0.8)
    const x = clamp(s.x, x0 + s.length * 0.6, x0 + room().wide - s.length * 0.6)
    notice(eater.mind, { kind: 'food', x, y })
    return { x: x - x0, y }
  }

  return shoal
}

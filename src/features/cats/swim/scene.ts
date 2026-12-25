import { clamp, mix, rnd, type P } from '../math'
import type { Cat } from './cat'
import type { Loose } from './drifters'
import type { Fish } from './fish'
import { wait, type Act } from './script'

export type Scene = {
  cat: Cat
  fish: Fish
  /** Where she belongs: how deep says how much was drunk, so she never strays far from it. */
  home: P
  /** Somebody else swims at her level: she has one half of the water and leaves the other to them. */
  shares: boolean
  /** Sizes in her units, speeds in her units a second. */
  bubble(at: P, r?: number, rise?: number): Loose
  crumb(at: P, sink: number): Loose
}
export type Script = (s: Scene) => Act

/** Puts them back to swimming, whatever was going on. */
export function settle({ cat, fish }: Scene) {
  cat.goal = null
  cat.haste = 1
  cat.look = null
  cat.want = { wide: 0, arm: 0, tilt: 0 }
  cat.play('paddle')
  if (fish.hold || fish.face || fish.drape) fish.release()
}

/** Where along the water she can be with `ahead` of her own units free in front of her nose side. */
export const lane = ({ cat: { k, water } }: Scene, dir: number, ahead = 66): [number, number] => {
  const [behind, front] = [106 * k, ahead * k]
  const [a, b] = dir > 0 ? [water.left + behind, water.right - front] : [water.left + front, water.right - behind]
  return a < b ? [a, b] : [(a + b) / 2, (a + b) / 2]
}
/** The same in the half she is in; her tail may reach over the middle, her head not. */
export function ours(s: Scene, dir: number): [number, number] {
  const { k, pos, water } = s.cat
  const [a, b] = lane(s, dir)
  const middle = (water.left + water.right) / 2
  return pos.x < middle ? [a, Math.max(a, middle - (dir > 0 ? 66 : 80) * k)] : [Math.min(b, middle + (dir > 0 ? 80 : 66) * k), b]
}
export function* swimTo({ cat }: Scene, to: P, limit = 6): Act {
  cat.play('paddle')
  cat.goal = to
  for (let t = 0; t < limit && !cat.arrived; ) t += yield
  cat.goal = null
}
/** Turns to the emptier side and makes sure there is water ahead. */
export function* room(s: Scene, ahead: number): Act {
  const { cat, home } = s
  const side = cat.pos.x < (cat.water.left + cat.water.right) / 2 ? 1 : -1
  yield* swimTo(s, { x: clamp(cat.pos.x, ...lane(s, side, ahead)), y: cat.inside(home).y }, 2.5)
  if (cat.dir !== side) { cat.dir = side; yield* wait(0.5) }
}
/** A little this way or that in her half, or over to the other one: whoever is there comes over here. */
function* stroll(s: Scene): Act {
  const { cat, home } = s
  const over = rnd() < 0.25
  const dir = over ? (cat.pos.x < (cat.water.left + cat.water.right) / 2 ? 1 : -1) : rnd() < 0.3 ? -cat.dir : cat.dir
  const [a, b] = over ? lane(s, dir) : ours(s, dir)
  const x = over ? (dir > 0 ? b : a) : rnd(a, b)
  if (!over) cat.dir = dir > 0 ? 1 : -1
  yield* swimTo(s, cat.inside({ x, y: home.y + rnd(-0.12, 0.12) * cat.size }))
  yield* wait(rnd(1.6, 3.4))
}
/** Two laps at her own depth, with a breather after each. */
export const swim: Script = function* (s) {
  const { cat, home } = s
  if (s.shares) return yield* stroll(s)
  for (let i = 0; i < 2; i++) {
    const dir = rnd() < 0.55 ? -cat.dir : cat.dir
    const [a, b] = lane(s, dir)
    let x = dir > 0 ? mix(a, b, rnd(0.5, 1)) : mix(a, b, rnd(0, 0.5))
    if (Math.abs(x - cat.pos.x) < 70 * cat.k) x = cat.pos.x < (a + b) / 2 ? b : a
    yield* swimTo(s, cat.inside({ x, y: home.y + rnd(-0.16, 0.16) * cat.size }))
    yield* wait(rnd(0.8, 2.2))
  }
}

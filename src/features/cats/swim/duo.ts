import { rnd, type P, type Water } from '../math'
import { ACTS, arrive, go } from './acts'
import { startle } from './acts-fred'
import { feast, hurry } from './acts-food'
import { alarm, bolt, glance, slap, visit } from './acts-touch'
import { Cat } from './cat'
import { Drifters } from './drifters'
import { Fish } from './fish'
import { shuffled } from './pick'
import { Pompom } from './pompom'
import { settle, swim, type Scene } from './scene'
import type { Act } from './script'

export type Setting = { water: Water; size: number; target: P; /** Somebody else swims at her level. */ shares?: boolean }

/** Nina and Fred and what they are up to: all of it but the drawing. */
export class Duo {
  readonly cat: Cat
  readonly fish: Fish
  readonly bubbles = new Drifters(9)
  readonly crumbs = new Drifters(4)
  readonly poms = { nina: new Pompom(), fred: new Pompom() }
  private readonly scene: Scene
  private readonly next = shuffled(ACTS)
  private act: Act
  private bolted = false
  /** Busy with a finger or with food: a new amount can wait. */
  private busy = false

  /** `place`: where she already is; without it she swims in from the left. */
  constructor({ water, size, target, place, shares = false }: Setting & { place?: P }) {
    const { cat } = this.scene = this.stage(water, size, target, place)
    this.scene.shares = shares
    this.cat = cat
    this.fish = this.scene.fish
    this.act = this.follow(place ? undefined : arrive(this.scene))
    this.act.next()
  }
  private stage(water: Water, size: number, target: P, place?: P): Scene {
    const cat = new Cat({ water, size, at: { x: water.left - 0.44 * size, y: target.y } })
    const fish = new Fish(cat)
    if (place) {
      cat.rest(cat.inside(place))
      fish.rest()
    } else fish.pos = { x: water.left - fish.size, y: target.y - 0.1 * size }
    return {
      cat, fish, home: { ...target }, shares: false,
      bubble: (at, r = 3, rise = 46) => this.bubbles.add(at, { r: r * cat.k, rise: rise * cat.k, life: 5 }),
      crumb: (at, sink) => this.crumbs.add(at, { r: 4.5 * cat.k, rise: -sink * cat.k, life: 9 }),
    }
  }

  set({ water, size, target, shares = false }: Setting) {
    const { scene, cat } = this
    cat.water = water
    cat.size = size
    const moved = Math.hypot(target.x - scene.home.x, target.y - scene.home.y) > 0.15 * size
    scene.home = { ...target }
    scene.shares = shares
    if (moved && !this.busy) this.start(go(scene))
  }
  /** They are there at once, in their picture pose: for water that does not move. */
  rest() {
    this.start()
    this.cat.rest(this.cat.inside(this.scene.home))
    this.fish.rest()
  }
  step(dt: number) {
    this.act.next(dt)
    this.cat.update(dt)
    this.fish.update(dt)
    this.bubbles.update(dt)
    this.crumbs.update(dt)
    this.poms.nina.update(dt, this.cat.pace, this.cat.nod)
    this.poms.fred.update(dt, this.fish.pace, this.fish.nod)
  }

  /** Who is under the finger. */
  under(x: number, y: number): 'nina' | 'fred' | null {
    const { cat, fish } = this
    const off = Math.hypot(x - fish.pos.x, y - fish.pos.y)
    const onHer = cat.covers({ x, y })
    if (off < fish.size * 0.36 || (!onHer && off < 22)) return 'fred'
    return onHer ? 'nina' : null
  }
  /** A finger on the glass. True if it is on one of them. */
  tap(x: number, y: number): boolean {
    const { scene, cat } = this
    const at = { x, y }
    const who = this.under(x, y)
    if (cat.mode === 'zoomies') return !!who // nothing calls her back from that
    if (who === 'fred') this.start(startle(scene, { x, y: y + 10 }), true)
    else if (who === 'nina') {
      this.bolted = !this.bolted && rnd() < 0.4
      this.start(alarm(scene, at, this.bolted ? bolt(scene, at) : slap(scene, at)), true)
    } else if (Math.hypot(x - cat.pos.x, y - cat.pos.y) < 2.2 * cat.size) this.start(alarm(scene, at, visit(scene, at)), true)
    else this.start(glance(scene, at), true)
    return !!who
  }
  /** The water takes them along, that many px. */
  push(dx: number, dy: number) {
    for (const { pos } of [this.cat, this.fish]) {
      pos.x += dx
      pos.y += dy
    }
  }
  visit(x: number, y: number) { this.start(visit(this.scene, { x, y }), true) }
  eat() { this.start(this.meal(), true) }
  private *meal(): Act {
    yield* hurry(this.scene)
    yield* feast(this.scene)
  }

  private start(act?: Act, busy = false) {
    settle(this.scene)
    this.act = this.follow(act)
    this.busy = busy
    this.act.next()
  }
  /** One thing, and then life goes on: a swim, and every other time something comes over her. */
  private *follow(first?: Act): Act {
    const { scene, cat } = this
    if (first) yield* first
    settle(scene)
    this.busy = false
    if (Math.abs(cat.pos.y - cat.inside(scene.home).y) > 0.3 * cat.size) yield* go(scene)
    for (;;) {
      yield* swim(scene)
      settle(scene)
      yield* this.next()(scene)
      settle(scene)
    }
  }
}

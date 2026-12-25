import { clamp, ease, frame, ID, rnd, smooth, swing, TAU, toward, type Matrix, type P, type Pt } from '../math'
import { bend } from '../fred/bend'
import type { FinAngles } from '../fred/sheets'
import type { Cat } from './cat'
import { clearOfHer, nextDepth, type Depth } from './depth'
import { Gaze, LATE } from './gaze'
import { Lids } from './lids'

/**
 * Fred beside Nina: stations instead of an orbit, bursts and glides instead of a constant wag. There is nothing in his
 * head. His eyes stay wide open, and whatever happens reaches him half a second later.
 */
export type Station = 'ombro' | 'barriga' | 'esteira' | 'piloto'
/** Where his middle sits, in Nina's own units, and how often he picks it. */
const STATIONS: Record<Station, { at: Pt; often: number }> = {
  ombro: { at: [55, 11], often: 45 },
  barriga: { at: [88, 95], often: 20 },
  esteira: { at: [-36, 56], often: 20 },
  piloto: { at: [204, 52], often: 15 },
}
const NAMES = ['ombro', 'barriga', 'esteira', 'piloto'] as const
/** His length on Nina's scale. */
export const LENGTH = 63

export class Fish {
  pos: P = { x: 0, y: 0 }
  vel: P = { x: 0, y: 0 }
  dir: 1 | -1 = 1
  station: Station = 'ombro'
  depth: Depth = 'behind'
  /** The layer he is on his way to. */
  layer: Depth = 'behind'
  /** A scripted place he keeps to instead of his station, and how loosely (seconds). */
  hold: (() => P) | null = null
  grip = 0.1
  face: 1 | -1 | null = null
  /** Lying limp: how much he tips and droops, degrees. */
  drape: { pitch: number; curl: number } | null = null
  /** What a frame draws: his place in the water, his strips head first, his fins, the near fin's strength. */
  place: Matrix = ID
  strips: Matrix[] = []
  fins: FinAngles = { pectoral: 0, dorsal: 0, under: 0 }
  pectoral = 1
  readonly gaze = new Gaze()
  private readonly eyelids = new Lids()
  private crossing = 0
  private turn = [1, 1, 1, 1, 1, 1, 1]
  private pitch = 0
  private curl = 0
  private effort = 0
  private beat = 0
  private age = 0
  private stay = 9
  private whole = false
  private gait = { burst: false, left: 0.6 }
  private flight = 0
  private limp = false
  private jolt = { x: 0, v: 0 }
  private follows: 1 | -1 = 1
  private notice = 0
  private readonly cat: Cat

  constructor(cat: Cat) {
    this.cat = cat
    this.rest()
  }
  /** At her shoulder, or anywhere in her box, right away. */
  rest(at: Pt = STATIONS.ombro.at) {
    this.pos = this.cat.at(at)
    this.vel = { x: 0, y: 0 }
    this.follows = this.cat.dir
    this.turn = this.turn.map(() => this.cat.dir)
    this.pitch = this.curl = this.effort = 0
    this.draw()
  }
  /** Px. */
  get size() { return LENGTH * this.cat.k }
  get lid() { return this.eyelids.state }
  /** How fast he goes forward, 1 at a good clip, and how far he is tipped, degrees. */
  get pace() { return ((this.vel.x - this.cat.vel.x * 0.5) * this.dir) / this.size }
  get nod() { return this.pitch }
  /** What he looks at; nothing means whatever crosses his mind. */
  set look(at: P | null) { this.gaze.at = at }

  release(station: Station = 'ombro', stay = rnd(6, 14)) {
    this.hold = null
    this.face = null
    this.look = null
    this.drape = null
    this.eyelids.wide = false
    this.layer = 'behind'
    this.station = station
    this.stay = stay
    this.gait = { burst: true, left: 0.4 }
  }
  blink(times = 1) { this.eyelids.blink(times) }
  /** Something hit him: he squashes and wobbles like a jelly. His face does not change. */
  bonk() { this.jolt.v = 9 }
  /** He swam into something: bonk, and he drifts back, still facing it. */
  bounce(back: 1 | -1) {
    this.bonk()
    this.hold = null
    this.vel = { x: back * this.size * 4.2, y: -this.size * 1.1 }
    this.flight = 0.4
    this.limp = true
  }
  /** Folded away from `from` within two frames, then gone. */
  startle(from: P) {
    const [dx, dy] = [this.pos.x - from.x, Math.min(this.pos.y - from.y, 0) - this.size * 1.1]
    const d = Math.hypot(dx, dy) || 1
    this.hold = null
    this.eyelids.wide = true
    this.curl = 50
    this.vel = { x: (dx / d) * this.size * 15, y: (dy / d) * this.size * 15 }
    this.flight = 0.75
    this.limp = false
    this.face = dx > 0 ? 1 : -1
  }

  private inside({ x, y }: P): P {
    const { water: { left, right, top, bottom } } = this.cat
    return { x: clamp(x, left + this.size * 0.6, right - this.size * 0.6), y: clamp(y, top + this.size * 0.62, bottom - this.size * 0.45) }
  }
  private target(): P {
    const { cat, size } = this
    const [x, y] = STATIONS[this.station].at
    return this.inside({ x: cat.pos.x + this.follows * (x - 100) * cat.k, y: cat.pos.y + (y - 56) * cat.k + Math.sin(this.age * 1.7) * size * 0.05 })
  }
  private pick() {
    const { cat, size } = this
    const fits = (s: Station) => {
      const x = cat.pos.x + cat.dir * (STATIONS[s].at[0] - 100) * cat.k
      return x > cat.water.left + size * 0.4 && x < cat.water.right - size * 0.4
    }
    const open = NAMES.filter((s) => s !== this.station && fits(s))
    let roll = rnd(0, open.reduce((sum, s) => sum + STATIONS[s].often, 0))
    this.station = open.find((s) => (roll -= STATIONS[s].often) <= 0) ?? 'ombro'
    this.stay = rnd(6, 14)
  }

  update(dt: number) {
    this.age += dt
    const { cat, size } = this
    this.crossing = this.depth === this.layer ? 0 : this.crossing + dt
    this.depth = nextDepth(this.depth, this.layer, { waited: this.crossing, clear: clearOfHer(...cat.box(this.pos)), held: !!this.hold })
    // she turned: he goes on the way he was going until it reaches him, so he swings wide or crosses behind her
    if (cat.dir !== this.follows) {
      if (this.notice <= 0) this.notice = [LATE, 0.9, 0.7][Math.floor(rnd(0, 3))]!
      this.notice -= dt
      if (this.notice <= 0) { this.follows = cat.dir; this.gait = { burst: true, left: 0.4 } }
    }
    const want = this.flight > 0 ? this.fly(dt) : this.hold ? this.keep(this.hold(), dt) : this.cruise(dt)
    const free = this.inside(this.pos)
    // on his way in from the side he is not held yet
    this.whole ||= free.x === this.pos.x
    this.pos = this.whole ? free : { x: this.pos.x, y: free.y }

    const pace = this.vel.x / size
    this.dir = this.face ?? (Math.abs(pace) > 1.1 ? (pace > 0 ? 1 : -1) : this.follows)
    this.turn = this.turn.reduce<number[]>((led, u, i) => [...led, i ? ease(u, led[i - 1]!, dt, 0.045) : toward(u, this.dir, dt / 0.15)], [])
    this.effort = ease(this.effort, want, dt, want > this.effort ? 0.05 : 0.22)
    this.beat += dt * TAU * (0.9 + 4.6 * this.effort)
    const tip = this.drape?.pitch ?? clamp((this.vel.y / size / (Math.abs(pace) + 0.8)) * 26, -26, 26)
    this.pitch = ease(this.pitch, tip, dt, 0.16)
    this.curl = ease(this.curl, this.drape?.curl ?? 0, dt, this.flight > 0.68 ? 9 : 0.16)
    this.jolt.v += (-520 * this.jolt.x - 9 * this.jolt.v) * dt
    this.jolt.x += this.jolt.v * dt
    this.eyelids.update(dt)
    this.gaze.update(dt, this, cat.at([124.8, 46], 'head'))
    this.draw()
  }
  /** Each way of moving says how hard he beats, 0…1. */
  private fly(dt: number) {
    const { pos, vel } = this
    this.flight -= dt
    vel.x = ease(vel.x, 0, dt, 0.13)
    vel.y = ease(vel.y, 0, dt, 0.13)
    pos.x += vel.x * dt
    pos.y += vel.y * dt
    return this.limp ? 0 : clamp(Math.hypot(vel.x, vel.y) / this.size / 3)
  }
  private keep(to: P, dt: number) {
    const { pos, cat } = this
    const [x, y] = [ease(pos.x, to.x, dt, this.grip), ease(pos.y, to.y, dt, this.grip)]
    this.vel = { x: (x - pos.x) / Math.max(dt, 1e-3), y: (y - pos.y) / Math.max(dt, 1e-3) }
    this.pos = { x, y }
    return this.drape ? 0 : clamp(Math.hypot(this.vel.x - cat.vel.x, this.vel.y - cat.vel.y) / this.size / 2.2, 0.06)
  }
  private cruise(dt: number) {
    const { pos, vel, cat, size, gait } = this
    this.stay -= dt
    if (this.stay < 0) this.pick()
    const to = this.target()
    const [ex, ey] = [to.x - pos.x, to.y - pos.y]
    const far = Math.hypot(ex, ey) / size
    gait.left -= dt
    if (gait.left < 0) this.gait = gait.burst ? { burst: false, left: rnd(0.5, 1.1) / (1 + 2 * far) } : { burst: far > 0.1, left: far > 0.1 ? 0.4 : 0.3 }
    const reach = Math.min(1, (5 * size) / (Math.hypot(ex, ey) * 3 + 1))
    const [tau, pull] = gait.burst ? [0.12, 3 * reach] : [0.7, 0.5]
    vel.x = ease(vel.x, cat.vel.x + ex * pull, dt, tau)
    vel.y = ease(vel.y, cat.vel.y + ey * pull, dt, tau)
    pos.x += vel.x * dt
    pos.y += vel.y * dt
    return gait.burst ? 1 : 0.1
  }

  private draw() {
    const { turn, beat, effort, curl, age } = this
    const k = this.size / 160
    this.place = frame(this.pos, k * (1 - this.jolt.x), k * (1 + 0.6 * this.jolt.x), this.pitch * swing(turn[0]!), [0, 0])
    this.strips = bend({ turn, beat, effort, curl })
    const scull = Math.sin(age * TAU * 1.6)
    this.fins = this.drape
      ? { pectoral: 16, dorsal: -18, under: 8 }
      : { pectoral: 14 * scull * (1 - effort) + 30 * effort - 4, dorsal: -16 * effort + 2 * scull, under: 7 * Math.sin(beat - 1) * (0.3 + effort) }
    this.pectoral = smooth((Math.abs(swing(turn[1]!)) - 0.35) / 0.4)
  }
}

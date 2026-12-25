import { angle, apply, clamp, ease, frame, ID, mix, mul, smooth, swing, toward, unturn, type Matrix, type P, type Pt, type Water } from '../math'
import { MODES, ninaPose, ninaThrust, type NinaMode } from '../nina/modes'
import { blendPose, movesOf, react, STILL } from '../nina/pose'
import { local, worlds, type Moves, type Pose } from '../nina/rig'
import { groupOf, JOINTS, type NinaRun } from '../nina/sheets'
import { ANCHOR, spanOf, turnFrames, type Group, type Turn } from '../nina/turn'

/** Her cruising speed, in her own units a second. */
const PACE = 62
/** The dash of a zoomies at full gallop: how much of the water she crosses in a second. */
const DASH = 0.8
/** What she takes of the water from her shoulders, her units: to the nose, up to the hat, down to the paws. */
const [NOSE, UP, DOWN] = [72, 70, 62]
const EYE: Pt = [124.8, 46]
/** In the middle when there is no room. */
const within = (v: number, a: number, b: number) => (a > b ? (a + b) / 2 : clamp(v, a, b))

/** Nina in the water: where she is, which way she faces and what she is doing, from one frame to the next. */
export class Cat {
  water: Water
  /** Px, nose to tail tip: the 160 units of her drawing. */
  size: number
  k = 1
  pos: P = { x: 0, y: 0 }
  vel: P = { x: 0, y: 0 }
  dir: 1 | -1 = 1
  /** Where each part of her faces, on the way to `dir`. */
  turn: Turn = { skull: 1, trunk: 1, tail: 1 }
  mode: NinaMode = 'paddle'
  t = 0
  goal: P | null = null
  /** How many times her cruising speed. */
  haste = 1
  /** What her eyes follow; nothing means us. */
  look: P | null = null
  want = { wide: 0, arm: 0, tilt: 0 }
  private soft = { wide: 0, arm: 0, tilt: 0, look: 0, lx: 0, ly: 0 }
  private touched = 99
  private leap = { to: { x: 0, y: 0 }, left: 0 }
  /** Whole in the glass, and kept there; not yet while she swims in from the side. */
  private whole = false
  private pitch = 0
  private shown: Pose = STILL
  private from: Pose = STILL
  private fade = 0
  private fadeFor = 0.35
  private moves: Moves = {}
  private world: Record<string, Matrix> = {}
  private groups: Record<Group, Matrix> = turnFrames(this.turn, this.world)
  /** From her own units, round her shoulders, to the water. */
  place: Matrix = ID

  constructor({ water, size, at }: { water: Water; size: number; at: P }) {
    this.water = water
    this.size = size
    this.rest(at)
  }
  /** In her picture pose, right there. The next step swims on from it. */
  rest(at: P) {
    this.pos = { ...at }
    this.k = this.size / 160
    this.vel = { x: 0, y: 0 }
    this.pitch = 0
    this.fade = 0
    this.from = this.shown = STILL
    this.turn = { skull: this.dir, trunk: this.dir, tail: this.dir }
    this.pose(STILL)
    this.whole = at.x > this.water.left && at.x < this.water.right
    this.stay()
    this.put()
  }

  /** `from`: seconds into the mode, to skip its wind-up. */
  play(mode: NinaMode, from = 0) {
    if (mode === this.mode && MODES[mode].loop) return
    this.from = this.shown
    this.fade = 0
    this.fadeFor = mode === 'float' || this.mode === 'float' ? 0.75 : 0.35
    this.mode = mode
    this.t = from
  }
  flick() { this.touched = 0 }
  /** One spring through the water, all four feet at once. */
  hop(to: P) { this.leap = { to: this.inside(to), left: 0.42 } }
  get arrived() { return !this.goal || Math.hypot(this.goal.x - this.pos.x, this.goal.y - this.pos.y) < 9 * this.k }
  /** Where a place in the water has to be for all of her to fit, nose first. */
  inside({ x, y }: P): P {
    const { left, right, top, bottom } = this.water
    return { x: within(x, left + NOSE * this.k, right - NOSE * this.k), y: within(y, top + UP * this.k, bottom - DOWN * this.k) }
  }
  /** How far left and how far right her shoulders can be, turned as she is now. */
  private get walls(): [number, number] {
    const { left, right } = spanOf(this.turn)
    return [this.water.left + left * this.k, this.water.right - right * this.k]
  }
  /** All of her stays in the glass. */
  private stay() {
    const x = within(this.pos.x, ...this.walls)
    // tipped, she is taller at both ends
    const tip = (Math.abs(this.pitch) / 57) * 40 * this.k
    const { top, bottom } = this.water
    const y = within(this.pos.y, top + UP * this.k + tip, bottom - DOWN * this.k - tip)
    this.whole ||= x === this.pos.x
    if (this.whole) this.pos = { x, y }
  }

  /** A point of the water in her own box, as if she were not tipping. */
  box({ x, y }: P): Pt { return [ANCHOR[0] + ((x - this.pos.x) * this.dir) / this.k, ANCHOR[1] + (y - this.pos.y) / this.k] }
  /** Is a finger there on her? Never smaller than a finger. */
  covers(p: P) {
    const [x, y] = this.box(p)
    const slack = Math.max(0, 22 / this.k - 48)
    return x > 2 - slack && x < 152 + slack && y > 4 - slack && y < 98 + slack
  }
  /** Where a point of the drawing is in the water: on the body as a whole, or riding on one part. */
  at(p: Pt, part?: string): P {
    const m = part ? mul(this.place, mul(this.groups[groupOf(part)], this.world[part] ?? ID)) : frame(this.pos, this.k * this.dir, this.k, this.pitch * this.dir, ANCHOR)
    const [x, y] = apply(m, p)
    return { x, y }
  }
  /** How fast she goes forward, 1 at her usual paddle, and how far her head is tipped, degrees. */
  get pace() { return this.mode === 'zoomies' ? ninaThrust(this.t, 'zoomies') : (this.vel.x * this.dir) / (PACE * this.k) }
  get nod() { return angle(this.world.head ?? ID) + this.pitch }
  /** Where a joint of her drawing is. */
  joint({ joint, group }: Pick<NinaRun, 'joint' | 'group'>): Matrix {
    return mul(this.groups[group], this.world[joint] ?? ID)
  }
  /** The transforms of a run of sheets: its joint, then each thing that moves behind a window. */
  ride(run: NinaRun): [Matrix, Matrix[]] {
    return [this.joint(run), run.sheets.flatMap(({ own }) => (own ? [local(own.pivot, this.moves[own.id])] : []))]
  }

  update(dt: number) {
    this.t += dt
    this.touched += dt
    this.fade = toward(this.fade, 1, dt / this.fadeFor)
    this.k = ease(this.k, this.size / 160, dt, 0.25)
    this.steer(dt)
    const now = ninaPose(this.t, this.mode)
    this.shown = this.fade < 1 ? blendPose(this.from, now, smooth(this.fade)) : now
    this.pose(this.feel(this.shown, dt))
    const { turn, dir } = this
    const skull = toward(turn.skull, dir, dt / 0.24)
    const trunk = ease(turn.trunk, skull, dt, 0.11)
    this.turn = { skull, trunk, tail: ease(turn.tail, trunk, dt, 0.13) }
    this.stay()
    this.put()
  }
  private put() {
    this.groups = turnFrames(this.turn, this.world)
    this.place = frame(this.pos, this.k, this.k, this.pitch * swing(this.turn.trunk), [0, 0])
  }

  private pose(pose: Pose) {
    this.moves = movesOf(pose)
    this.world = worlds(JOINTS, this.moves)
  }

  private feel(pose: Pose, dt: number): Pose {
    const { soft, want } = this
    soft.wide = ease(soft.wide, want.wide, dt, 0.1)
    soft.arm = ease(soft.arm, want.arm, dt, 0.2)
    soft.tilt = ease(soft.tilt, want.tilt, dt, 0.18)
    soft.look = ease(soft.look, this.look ? 1 : 0, dt, 0.08)
    if (this.look) {
      const eye = this.at(EYE, 'head')
      const [x, y] = unturn(mul(this.place, mul(this.groups.skull, this.world.head ?? ID)), this.look.x - eye.x, this.look.y - eye.y)
      soft.lx = ease(soft.lx, Math.tanh(x / 45), dt, 0.06)
      soft.ly = ease(soft.ly, Math.tanh(y / 45), dt, 0.06)
    }
    const { lookX, lookY } = pose.eyes
    return react(pose, {
      look: [mix(lookX, soft.lx, soft.look), mix(lookY, soft.ly, soft.look)],
      wide: soft.wide, arm: soft.arm, tilt: soft.tilt,
      flick: this.touched < 1.5 ? this.touched : undefined,
    })
  }

  private steer(dt: number) {
    const { pos, vel, goal, k, leap, turn } = this
    const push = ninaThrust(this.t, this.mode)
    if (leap.left > 0) {
      leap.left -= dt
      const [x, y] = [ease(pos.x, leap.to.x, dt, 0.09), ease(pos.y, leap.to.y, dt, 0.09)]
      this.vel = { x: ((x - pos.x) / dt) * 0.3, y: ((y - pos.y) / dt) * 0.3 }
      this.pos = { x, y }
    } else if (this.mode === 'zoomies') {
      // from wall to wall: she brakes for the glass, whips round and goes on where her face points
      const [a, b] = this.walls
      const ahead = this.dir > 0 ? b - pos.x : pos.x - a
      const pace = Math.max(0, push - 0.15) / 2.9
      if (pace > 0.3 && ahead < 0.06 * this.size && turn.skull === this.dir) this.dir = this.dir > 0 ? -1 : 1
      pos.x += turn.skull * DASH * (this.water.right - this.water.left) * pace * clamp(ahead / (0.4 * this.size), 0.25, 1) * dt
      vel.x = ease(vel.x, 0, dt, 0.2)
      vel.y = ease(vel.y, 0, dt, 0.2)
    } else {
      const [gx, gy] = goal ? [goal.x - pos.x, goal.y - pos.y] : [0, 0]
      const far = Math.hypot(gx, gy)
      if (goal && Math.abs(gx) > 14 * k) this.dir = gx > 0 ? 1 : -1
      const speed = goal ? PACE * this.haste * k * push * smooth(far / (34 * k)) : 0
      vel.x = ease(vel.x, far ? (gx / far) * speed : 0, dt, 0.45)
      vel.y = ease(vel.y, far ? (gy / far) * speed : 0, dt, 0.45)
    }
    this.pos.x += this.leap.left > 0 ? 0 : this.vel.x * dt
    this.pos.y += this.leap.left > 0 ? 0 : this.vel.y * dt
    this.pitch = ease(this.pitch, clamp(this.vel.y / k / 3.2, -13, 11), dt, 0.3)
  }
}

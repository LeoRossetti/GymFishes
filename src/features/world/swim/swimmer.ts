// The animal's body in the water: it takes what the brain wants (`Drive`) and moves as its species can. Speeds ease,
// the head leads and the tail follows, the beat's tempo comes from the speed. Pure: numbers in, a `Look` out.
import { drift, type Random } from './random'
import type { Species } from './species'
import { JOINTS, newPose, waveAngle, type Pose } from './spine'

/** What the brain wants right now. Lengths are body lengths, angles radians. */
export type Drive = {
  /** Facing right or left, plus how far toward the viewer (+) or away (−). */
  dir: 1 | -1
  aside: number
  /** Lengths per second along the body; negative backs up on the pectorals. */
  speed: number
  /** Nose up (+) or down, and rising (+) or sinking level, lengths per second. */
  climb: number
  lift: number
  /** Extra beat: 1 normal, 2 a tremble, 0 leaves the tail still. `tempo` multiplies its rate. */
  effort: number
  tempo: number
  /** Where in the depth of the tank, −1 back to 1 front. */
  lane: number
  /** Dorsal and anal, added to what the speed does: −1 spread .. 1 lying flat. */
  fold: number
  puff: number
  /** A beat bigger than it is: the overshoot of a gulp of water. */
  pop: number
  mouth: number
  roll: number
  gaze: readonly [number, number]
  /** Eyelids, for the few that have them: 0 open, 1 shut. */
  lid: number
  /** Feelers swung forward, 0..1. */
  reach: number
  /** The head alone thrown to one side, radians: a slash of the bill. */
  toss: number
}

export const restDrive = (dir: 1 | -1, lane: number): Drive => ({
  dir, aside: 0.22, speed: 0, climb: 0, lift: 0, effort: 1, tempo: 1, lane, fold: 0, puff: 0, pop: 0, mouth: 0, roll: 0, gaze: [0, 0], lid: 0, reach: 0, toss: 0,
})

/** One turn is never quite the next: its seconds, how long the tail waits for the head, how far it banks, and whether it climbs over (+) or ducks under. */
export type Turn = { seconds: number; bend: number; bank: number; arch: number }

export type Swimmer = {
  x: number
  y: number
  z: number
  vx: number
  vy: number
  /** Along the body, lengths per second. */
  speed: number
  heading: number
  spin: number
  goal: number
  /** The turn it is in, or was in last. */
  turn: Turn
  climb: number
  lean: number
  pose: Pose
  /** px of one body length and of the whole drawing. */
  length: number
  size: number
  clock: number
  seed: number
  /** Beating or coasting, and when that changes. */
  beating: boolean
  rhythm: number
  kink: number
  /** Its own clock: no two fish beat alike. */
  pulse: number
  row: number
  scull: number
  brake: number
  flowPhase: number
  stir: number
  breathPhase: number
  fold: number
  puff: number
  pop: number
  mouth: number
  /** The hems, still on their way round after a turn; the tail fin, bent back as the tail itself comes round; the tail fan, closing in a glide. */
  drag: number
  sweep: number
  close: number
  gaze: [number, number]
  lid: number
  reach: number
  toss: number
}

const ease = (from: number, to: number, dt: number, tau: number) => to + (from - to) * Math.exp(-dt / tau)
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
const TURN = Math.PI
/** Lengths a fish advances with each beat of the tail while travelling (PESQUISA §0.3). */
const STRIDE = 0.66

export function newSwimmer(x: number, y: number, z: number, dir: 1 | -1, size: number, length: number, rnd: Random): Swimmer {
  const heading = dir > 0 ? 0.2 : TURN - 0.2
  return {
    x, y, z, vx: 0, vy: 0, speed: 0, heading, spin: 0, goal: heading, turn: { seconds: 1, bend: 0.5, bank: 0, arch: 0 }, climb: 0, lean: 0, pose: newPose(heading), length, size,
    clock: rnd.between(0, 60), seed: rnd.between(0, 100), beating: true, rhythm: rnd.between(0.3, 1.5), kink: 0, pulse: rnd.between(0.92, 1.09), row: rnd.between(0, 6), scull: 0.5, brake: 0,
    flowPhase: rnd.between(0, 6), stir: 0, breathPhase: rnd.between(0, 6), fold: 0, puff: 0, pop: 0, mouth: 0, drag: 0, sweep: 0, close: 0, gaze: [0, 0], lid: 0, reach: 0, toss: 0,
  }
}

/** Seconds in which most of its way is gone once it brakes; times its speed, the lengths it still slides. */
export const braking = (s: Swimmer) => clamp(0.3 + s.size / 300, 0.35, 1.1)

export const facing = (s: Swimmer): 1 | -1 => (Math.cos(s.heading) >= 0 ? 1 : -1)
/** Mid-turn: how far the head still is from where it wants to point, radians. */
export const turning = (s: Swimmer) => Math.abs(s.goal - s.heading)

const yawAt = (s: Swimmer, joint: number) => s.pose.yaw[joint]!

/** Some turn wide, some flip; frightened, all of them flip. */
function newTurn(sp: Species, hurry: boolean, rnd: Random): Turn {
  const pace = hurry ? 0.55 : rnd.chance(0.25) ? rnd.between(0.62, 0.75) : rnd.between(0.9, 1.25)
  // quicker than this it is no turn to the eye, only a flicker from one side to the other
  return { seconds: Math.max(hurry ? 0.5 : 0.66, sp.turn.seconds * pace), bend: sp.turn.bend * rnd.between(0.88, 1.12), bank: sp.turn.bank * rnd.between(0.6, 1.2), arch: sp.turn.arch * rnd.between(-0.5, 1) }
}

/** The most it looks our way, radians: about three quarters. Past this its side has to pass for a face, and the mouth slides across it. */
export const OUR_WAY = 0.34

/** The heading that means `dir`, always reached by turning its back to us. */
function aim(s: Swimmer, sp: Species, d: Drive, rnd: Random): number {
  let half = Math.round(s.goal / TURN)
  const right = half % 2 === 0
  if (right !== d.dir > 0) {
    // we are at +90° of one facing right, at −90° of one facing left
    half += right ? -1 : 1
    s.turn = newTurn(sp, d.effort > 1.1 || d.speed > sp.speed * 2, rnd)
  }
  const aside = Math.min(d.aside, OUR_WAY)
  return half * TURN + (half % 2 === 0 ? aside : -aside)
}

/** What it takes of the water sideways right now, bent as it is: px from its still point to its left and to its right. */
export function reach({ pose, length }: Swimmer): readonly [number, number] {
  const nose = 0.4 * Math.cos(pose.yaw[0]!)
  let [x, left, right] = [0, Math.min(0, nose), Math.max(0, nose)]
  const STEPS = 6
  for (let k = 0; k < STEPS; k++) {
    // the joints begin at the gills, a quarter of the way back
    const at = ((0.4 + (0.6 * (k + 0.5)) / STEPS - 0.25) / 0.75) * (JOINTS - 1)
    x -= (0.6 / STEPS) * Math.cos(pose.yaw[Math.round(at)]!)
    left = Math.min(left, x)
    right = Math.max(right, x)
  }
  return [left * length, right * length]
}

/**
 * How far the tail may hang behind the head, radians, by how far the head is past pointing away from us (below 0: not
 * yet). A deep C while it goes round, nearly straight by the time the head is in side view. One smooth hill: at a step
 * in it the whole back would jump.
 */
const slack = (past: number) => 0.6 + 0.6 * Math.exp(-((past / 0.8) ** 2))

/** One moment of swimming. `depth` is the tank's half-depth in px. */
export function swim(s: Swimmer, sp: Species, d: Drive, dt: number, depth: number, rnd: Random): void {
  s.clock += dt
  // turning: quick to start, easing out; the bigger the turn the faster
  s.goal = aim(s, sp, d, rnd)
  const rest = s.goal - s.heading
  const { seconds } = s.turn
  const fastest = (TURN / seconds) * 2.3
  const wanted = clamp((rest * 5.5) / seconds, -fastest, fastest)
  s.spin = ease(s.spin, wanted, dt, 0.1 * seconds)
  s.heading += s.spin * dt
  const bend = clamp(Math.abs(rest) / 1.2, 0, 1)
  // how much of a C the body is in, tail still pointing the old way
  const curled = clamp(Math.abs(yawAt(s, 0) - yawAt(s, JOINTS - 1)) / 1.4, 0, 1)

  // burst and coast: a few beats, then the straight body slides. Going down is mostly a slide, going up costs beats.
  const down = s.climb < -0.09 && sp.still < 0.3
  const glide = clamp(down ? Math.max(sp.glide, 0.85) : s.climb > 0.12 ? sp.glide * 0.5 : sp.glide, 0, 0.95)
  s.rhythm -= dt
  // a slide ends when it has lost half its way
  if (!s.beating && s.speed < d.speed * 0.5) s.rhythm = 0
  if (s.rhythm <= 0) {
    s.beating = !s.beating || glide < 0.04
    // long bouts for the big, short ones for the small: two to four beats each
    const beat = STRIDE / Math.max(0.1, sp.speed / (1 - sp.glide))
    const bout = beat * (1.6 + 2.4 * rnd.next())
    s.rhythm = clamp(s.beating ? bout : (bout * glide) / Math.max(0.1, 1 - glide), 0.22, 6)
    // small fish steer in kinks: each flick sets off on a slightly different line
    if (s.beating && sp.glide >= 0.45) s.kink = rnd.between(-0.16, 0.16)
  }
  const kick = sp.turn.slide ? 0 : curled * (1 - bend)
  const urge = d.speed > sp.speed * 1.5 || d.effort > 1.2 || curled > 0.5
  const sliding = sp.turn.slide === true && bend > 0.3
  const beats = d.speed >= 0 && !sliding && (s.beating || urge || bend > 0.4)
  const along = d.speed / (urge ? 1 : 1 - sp.glide * 0.7)
  // nothing with a tail turns on the spot: it swims into the turn and kicks itself out of it
  const push = d.speed < 0 ? 0 : (sp.turn.bend * 1.5 * curled) / seconds ** 0.5
  const top = Math.max(along * (1 - bend * (1 - sp.turn.carry)), push)
  const gaining = Math.abs(top) > Math.abs(s.speed)
  if (gaining && (beats || d.speed < 0)) s.speed = ease(s.speed, top, dt, urge ? 0.09 : clamp(0.1 + s.size / 420, 0.12, 0.7))
  else if (gaining) s.speed = ease(s.speed, 0, dt, clamp(0.5 + s.size / 130, 0.6, 3))
  else s.speed = ease(s.speed, top, dt, top < s.speed * 0.4 ? braking(s) : 0.8)
  s.brake = ease(s.brake, !gaining && s.speed > top + 0.3 ? 1 : bend > 0.35 && s.speed < 0.9 ? 0.6 : 0, dt, 0.09)

  // the wave: locked to the travel, about two thirds of a length per beat, less when it only potters about
  const pace = clamp(s.speed / Math.max(0.15, sp.speed), 0, 1)
  const over = clamp((s.speed - sp.speed * 1.5) / (sp.speed + 1), 0, 1)
  const stride = 0.36 + (STRIDE - 0.36) * pace
  const locked = Math.max(0, s.speed) / stride
  const trim = Math.min(clamp(1.7 - s.size / 160, 0.25, 1.4), 0.12 + sp.speed / STRIDE)
  const hz = Math.min(sp.burst, 6.5, d.effort > 1.2 ? Math.max(locked, d.tempo * 1.9) : Math.max(locked, beats ? trim : trim * 0.6))
  s.pose.phase += 2 * Math.PI * hz * s.pulse * dt
  // about its business the tail still sways, slowly: nothing alive is ever a board
  const idle = 0.3 + 0.12 * drift(s.clock * 0.4, s.seed + 6)
  const work = beats ? clamp(idle + (1 - idle) * Math.max(pace, bend * 0.6) + over * 0.15 + kick * 0.5, 0, 1.3) : pace > 0.3 ? 0.08 : idle * 0.6
  // wider than this and the tail would fold away at every stroke
  s.pose.beat = ease(s.pose.beat, Math.min(1.35, work * d.effort), dt, beats ? 0.14 : 0.26 + 0.1 / Math.max(0.4, hz))

  // posture
  const wish = clamp(d.climb + s.kink * pace + s.turn.arch * bend * curled, -1.2, 1.2)
  s.climb = ease(s.climb, wish + drift(s.clock * 0.7, s.seed) * 0.035, dt, 0.28 + sp.turn.seconds * 0.12)
  s.lean = ease(s.lean, d.roll + s.turn.bank * clamp(s.spin * 0.3, -1, 1), dt, 0.12 + 0.12 * seconds)
  s.pose.roll = s.lean + sp.waddle * Math.sin(s.pose.phase - 0.6) * s.pose.beat
  // the head goes first and the tail waits; when the head is nearly there, the tail is let go and whips round
  // never folded flat on itself: near a half turn the tail comes along
  const torn = Math.abs(yawAt(s, 0) - yawAt(s, JOINTS - 1))
  const wait = seconds * s.turn.bend * (0.4 + 0.6 * bend) * clamp((3 - torn) / 0.6, 0, 1)
  // through, it falls into line, sooner and sooner: what still trails is only the cloth
  const through = clamp(3 * Math.cos(yawAt(s, 0)) * Math.cos(yawAt(s, JOINTS - 1)), 0, 1) * clamp((1 - bend) * 3, 0, 1)
  const late = sp.follow + Math.max(0, wait - sp.follow) * Math.max(bend, curled)
  const pass = 1 - Math.exp((-dt * (JOINTS - 1)) / (late + (sp.follow * 0.45 - late) * through))
  const { yaw, pitch } = s.pose
  s.toss = ease(s.toss, d.toss, dt, 0.035)
  const was = yaw[JOINTS - 1]!
  yaw[0] = s.heading + s.toss
  pitch[0] = s.climb
  for (let j = JOINTS - 1; j > 0; j--) {
    yaw[j] = yaw[j]! + (yaw[j - 1]! - yaw[j]!) * pass
    pitch[j] = pitch[j]! + (pitch[j - 1]! - pitch[j]!) * pass
  }

  // the head pulls the back after it: softly, so that it starts moving before it has to
  const lag = yaw[0]! - yaw[JOINTS - 1]!
  const swept = yaw[0]! * Math.sign(lag) - Math.PI / 2
  const soft = 0.06 * seconds
  const most = Math.max(0.15, slack(swept - Math.round(swept / Math.PI) * Math.PI) - Math.max(0, s.spin * Math.sign(lag)) * soft)
  if (Math.abs(lag) > most) {
    const pulled = (1 - most / Math.abs(lag)) * (1 - Math.exp(-dt / soft))
    for (let j = 1; j < JOINTS; j++) yaw[j] = yaw[j]! + (yaw[0]! - yaw[j]!) * pulled
  }

  s.sweep = ease(s.sweep, clamp((0.3 * seconds * (yaw[JOINTS - 1]! - was)) / Math.max(dt, 1e-3), -1.6, 1.6), dt, 0.06 * seconds)

  // where that takes it: it goes where the front of its body points
  const course = yaw[1]!
  const way = s.speed * s.length
  const level = drift(s.clock * 0.9, s.seed + 9) * 0.035
  s.vx = way * Math.cos(course) * Math.cos(s.climb) + drift(s.clock * 0.6, s.seed + 4) * 0.03 * s.length
  s.vy = ease(s.vy, -(way * Math.sin(s.climb) + (d.lift + level) * s.length), dt, 0.18)
  s.x += s.vx * dt
  s.y += s.vy * dt
  s.z += ((way * Math.sin(course)) / depth) * dt
  s.z = ease(s.z, clamp(d.lane, -1, 1), dt, 1.6)

  // the small life of the fins
  const slow = 1 - clamp(s.speed / Math.max(0.3, sp.speed * 0.9), 0, 1)
  s.scull = ease(s.scull, Math.max(slow, d.speed < 0 ? 1 : 0), dt, 0.3)
  s.row += 2 * Math.PI * sp.row.hz * (0.75 + 0.5 * s.scull + (Math.abs(d.lift) + (d.speed < 0 ? 0.4 : 0)) * 0.6) * dt
  s.stir = ease(s.stir, clamp(Math.abs(s.spin) * 0.25 + s.speed * 0.35 + Math.abs(d.lift) * 0.5, 0, 1), dt, 0.5)
  s.flowPhase += (1.5 + 3.2 * s.stir + 1.2 * d.effort * (d.tempo - 1)) * dt
  s.breathPhase += (2.4 + 1.6 * clamp(s.speed / sp.speed - 1, 0, 1.5)) * dt * clamp(110 / s.size, 0.55, 1.5)
  // folding takes its time; showing off, the fins snap open
  const spread = clamp(d.fold + (bend > 0.3 ? -0.6 : sp.lay * pace + (1 - sp.lay) * Math.max(over, sp.flow * 0.8 * s.close)), -1, 1)
  s.fold = ease(s.fold, spread, dt, d.fold < -0.7 && spread < s.fold ? 0.06 : 0.16)
  s.puff = ease(s.puff, d.puff, dt, 0.02)
  s.pop = ease(s.pop, d.pop, dt, 0.05)
  s.mouth = ease(s.mouth, d.mouth, dt, 0.07)
  // cloth: the hems leave late and arrive last; sliding, the big fins close
  s.drag = ease(s.drag, clamp(s.spin * 0.35, -1.6, 1.6), dt, 0.2 + 0.25 * sp.flow)
  s.close = ease(s.close, s.beating || bend > 0.3 ? 0 : pace, dt, 0.35)
  s.gaze[0] = ease(s.gaze[0], d.gaze[0], dt, 0.05)
  s.gaze[1] = ease(s.gaze[1], d.gaze[1], dt, 0.05)
  s.lid = ease(s.lid, d.lid, dt, 0.06)
  s.reach = ease(s.reach, d.reach, dt, 0.12)
}

/** The phase of the beat where the tail fin begins (90 % of the way back), for the cloth of the tail. */
export const tailPhase = (s: Swimmer, sp: Species) => (2 * Math.PI * 0.9) / sp.gait.wave - s.pose.phase

/** For tests and captions: the steepest angle of the wave at the tail right now. */
export const tailAngle = (s: Swimmer, sp: Species) => waveAngle(1, sp.gait, s.pose.phase, s.pose.beat)

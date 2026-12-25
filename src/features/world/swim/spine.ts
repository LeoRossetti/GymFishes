// The spine: a curve in the glass's space (x along the glass, y up, z toward the viewer), in art units. The side
// drawing stands on it like cloth on a wire: every column of the drawing takes the position and the direction the
// spine has there. Pure: no DOM, no clock.

/** Columns of the drawing from the tail end (x = 0) to the snout end (x = 160): COLS + 1 knots. */
export const COLS = 48
export const ART_W = 160
export const ART_H = 100
export const colX = (i: number) => (i * ART_W) / COLS

/** Followers from the back of the head to the tail tip: each copies the one ahead a moment later. */
export const JOINTS = 9

/**
 * The camera looks down on the tank a little, and nearer things are a little bigger: depth becomes visible. `wave`: the
 * swimming wave is seen from higher up than the rest, or from the side its S would not show at all.
 */
export const CAMERA = { drop: 0.12, near: 0.3, wave: 0.36 } as const

/**
 * What the drawing says about the animal: x of the snout, of the gill edge, of the point it turns about (on a column)
 * and of the tail tip, and the spine's height.
 */
export type Frame = { snout: number; headEnd: number; still: number; tail: number; axis: number }

/** How it swims: half-amplitude and wavelength in body lengths, where the wave starts (0 snout, 1 tail tip). */
export type Gait = { amp: number; wave: number; from: number; vertical?: boolean }

/**
 * This instant: heading and pitch of every joint (radians, head first), the wave's phase and strength, roll. `rise`: how
 * far the nose stands up where the body points away from us.
 */
export type Pose = { yaw: Float32Array; pitch: Float32Array; phase: number; beat: number; roll: number; rise: number }

export type Spine = {
  x: Float32Array
  y: Float32Array
  z: Float32Array
  yaw: Float32Array
  pitch: Float32Array
}

export function newSpine(): Spine {
  const knots = () => new Float32Array(COLS + 1)
  return { x: knots(), y: knots(), z: knots(), yaw: knots(), pitch: knots() }
}

/**
 * How far it points away from us, 0 (from the side, or toward us) to 1. There its nose goes up (`Pose.rise`), as a real
 * fish's does in an easy turn: level, one that points away is only a line; nose up, it shows its back.
 */
export function away(yaw: number): number {
  const s = Math.max(0, -Math.sin(yaw))
  // it starts gently and then goes with the turn: gathered in the middle of it, up and down is a hop
  return (1.15 * s * s) / (s + 0.15)
}
/** The nose at the top of a turn, radians: enough to show its back, not enough to jump. */
export const RISE = 0.24
/** How much of the body goes up as one piece; the rest follows the way it bends. */
const WHOLE = 0.35

export function newPose(yaw = 0): Pose {
  return { yaw: new Float32Array(JOINTS).fill(yaw), pitch: new Float32Array(JOINTS), phase: 0, beat: 0, roll: 0, rise: RISE }
}

function along(joints: Float32Array, t: number): number {
  const at = Math.min(1, Math.max(0, t)) * (JOINTS - 1)
  const i = Math.min(JOINTS - 2, Math.floor(at))
  const f = at - i
  return joints[i]! * (1 - f) + joints[i + 1]! * f
}

/**
 * Half-amplitude of the wave at s (0 snout, 1 tail tip), in body lengths: the curve measured on real fish (PESQUISA
 * §0.1), 0.2 of the tail's at the snout, a still point at a quarter of the way, half of it at 0.75. The whole body
 * waves; `from` only moves the weight of it back (a tuna) or forward (a pintado).
 */
export function envelope(s: number, gait: Gait): number {
  const x = Math.max(0, s) ** weight(gait)
  return gait.amp * (0.2 - 0.825 * x + 1.625 * x * x)
}
const weight = (gait: Gait) => 1 + (gait.from - 0.4) * 1.2

/** However hard it beats, a stroke never folds the tail further than this out of our sight. */
const WIDEST = 0.85

/** The sideways angle the travelling wave adds at s: the slope of envelope times sine. The head only takes its small recoil. */
export function waveAngle(s: number, gait: Gait, phase: number, beat: number): number {
  const [w, k] = [weight(gait), (2 * Math.PI) / gait.wave]
  const q = Math.max(1e-3, s)
  const x = q ** w
  const wide = 0.2 - 0.825 * x + 1.625 * x * x
  const wider = ((3.25 * x - 0.825) * x * w) / q
  const at = k * q - phase
  return WIDEST * Math.tanh((gait.amp * (wider * Math.sin(at) + wide * k * Math.cos(at)) * beat) / WIDEST)
}

/** Edge-on is no way to be seen: the back half goes through it at twice the speed of the turn. */
export const quick = (yaw: number, much: number) => yaw - 0.5 * much * Math.sin(2 * yaw) * Math.sin(yaw) ** 4

/** While the body is bent into a turn the wave gives way to the bend: together they would fold the tail away. */
export const calmed = ({ yaw }: Pose) => 1 - 0.85 * Math.min(1, Math.max(0, Math.abs(yaw[0]! - yaw[JOINTS - 1]!) - 0.08) / 0.3)

/** The pitch it would have without its nose going up: only `bendSpine` uses it, within one call. */
const level = new Float32Array(COLS + 1)

/** Lays the spine for this pose. The still point, a little behind the gills, stays at the origin. */
export function bendSpine(out: Spine, frame: Frame, gait: Gait, pose: Pose): void {
  const len = frame.snout - frame.tail
  const headS = (frame.snout - frame.headEnd) / len
  const beat = pose.beat * calmed(pose)
  const middle = pose.yaw[JOINTS >> 1]!
  // most of the time it is seen from the side, and there is no turn to work out
  const turned = pose.yaw.some((yaw) => Math.sin(yaw) < -0.02 || Math.sin(yaw) > 0.18)
  for (let i = 0; i <= COLS; i++) {
    const s = (frame.snout - colX(i)) / len
    const joint = (s - headS) / (1 - headS)
    // ahead of the gills the skull is one piece: it takes the wave's angle of the gill edge
    const wave = waveAngle(Math.min(1.02, Math.max(headS * 0.6, s)), gait, pose.phase, beat)
    let [yaw, pitch] = [along(pose.yaw, joint), along(pose.pitch, joint)]
    if (turned) {
      yaw = quick(yaw, Math.min(1, Math.max(0, joint * 1.6)))
      level[i] = pitch
      pitch += (pose.rise - pitch) * away(yaw + (middle - yaw) * WHOLE)
    }
    out.yaw[i] = yaw + (gait.vertical ? 0 : wave)
    out.pitch[i] = pitch + (gait.vertical ? wave : 0)
  }
  const still = Math.round((frame.still / ART_W) * COLS)
  out.x[still] = out.y[still] = out.z[still] = 0
  const step = ART_W / COLS
  for (let dir = -1; dir <= 1; dir += 2) {
    for (let i = still; dir < 0 ? i > 0 : i < COLS; i += dir) {
      const yaw = (out.yaw[i]! + out.yaw[i + dir]!) / 2
      const pitch = (out.pitch[i]! + out.pitch[i + dir]!) / 2
      out.x[i + dir] = out.x[i]! + dir * step * Math.cos(yaw) * Math.cos(pitch)
      out.y[i + dir] = out.y[i]! + dir * step * Math.sin(pitch)
      out.z[i + dir] = out.z[i]! + dir * step * Math.sin(yaw) * Math.cos(pitch)
    }
  }
  if (turned) {
    // it goes up and down about its own middle, not about its gills: a body that rises and sinks in a turn is a hop
    let [sum, many] = [0, 0]
    for (let dir = -1; dir <= 1; dir += 2) {
      let up = 0
      for (let i = still; dir < 0 ? i > 0 : i < COLS; i += dir) {
        up += dir * step * (Math.sin((out.pitch[i]! + out.pitch[i + dir]!) / 2) - Math.sin((level[i]! + level[i + dir]!) / 2))
        const x = colX(i + dir)
        if (x < frame.tail || x > frame.snout) continue
        sum += up
        many++
      }
    }
    for (let i = 0; i <= COLS; i++) out.y[i]! -= sum / (many + 1)
  }
  if (gait.vertical) return
  // facing right the flank toward us is the wave's far side, facing left its near side: the S mirrors with the fish
  const side = CAMERA.wave * len * beat
  const swing = (s: number) => envelope(s, gait) * Math.sin((2 * Math.PI * s) / gait.wave - pose.phase)
  const zero = swing((frame.snout - frame.still) / len)
  for (let i = 0; i <= COLS; i++) out.y[i]! += side * (swing(Math.min(1.05, (frame.snout - colX(i)) / len)) - zero) * Math.cos(out.yaw[i]!)
}

/** `scale`: nearer is bigger. The flank's own bulge does not count, so that the resting fish is exactly the drawing. */
export type Point = { x: number; y: number; scale: number }

/**
 * Where a point of the drawing lands: (artX, artY) lifted `lateral` art units off the spine's plane (positive is the
 * flank that faces the viewer when the fish faces right). In art units from the still point, y down like the screen.
 */
export function project(spine: Spine, axis: number, roll: number, artX: number, artY: number, lateral = 0): Point {
  const at = Math.min(COLS - 1e-4, Math.max(0, (artX / ART_W) * COLS))
  const i = Math.floor(at)
  const f = at - i
  const mix = (a: Float32Array) => a[i]! * (1 - f) + a[i + 1]! * f
  const yaw = mix(spine.yaw)
  const pitch = mix(spine.pitch)
  const up = (axis - artY) * Math.cos(roll) + lateral * Math.sin(roll)
  const side = lateral * Math.cos(roll) - (axis - artY) * Math.sin(roll)
  const z = mix(spine.z)
  const near = 1 + (CAMERA.near * z) / ART_W
  const x = mix(spine.x) - Math.cos(yaw) * Math.sin(pitch) * up - Math.sin(yaw) * side
  const y = mix(spine.y) + Math.cos(pitch) * up
  return { x: x * near, y: -y * near + CAMERA.drop * z, scale: near }
}

/** A run of columns [from, to) with no fold inside, and whether depth grows toward the snout. `fold`: runs of one unfolded stretch share it. */
export type Run = { from: number; to: number; headNear: boolean; depth: number; fold: number }

/**
 * The columns split where the body folds over itself on the screen (mid-turn), far runs first: painting them in this
 * order, and each from its far end to its near end, is right without a depth buffer.
 */
export function runs(spine: Spine): Run[] {
  const out: Run[] = []
  let [from, fold] = [0, 0]
  const facing = (i: number) => spine.x[i + 1]! >= spine.x[i]!
  const rising = (i: number) => spine.z[i + 1]! >= spine.z[i]!
  for (let i = 1; i <= COLS; i++) {
    if (i < COLS && facing(i) === facing(i - 1) && rising(i) === rising(i - 1)) continue
    out.push({ from, to: i, headNear: rising(i - 1), depth: (spine.z[from]! + spine.z[i]!) / 2, fold })
    from = i
    if (i < COLS && facing(i) !== facing(i - 1)) fold++
  }
  return out.sort((a, b) => a.depth - b.depth)
}

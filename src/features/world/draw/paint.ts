// Draws one animal, every stretch of it from far to near: its far fins, its runs (the dark hull first, so an outline
// appears wherever the body turns away; the jaw and the eyes with the run they sit on), its near fins.
import type { Eye } from '@/features/fish/svg/types'
import type { Girth } from '../swim/species'
import type { Model, Rgb } from './gl'
import { drawEye, drawFins, type Scene } from './parts'
import { SKIN_B } from './shaders'
import { CAMERA, COLS, runs, type Pose, type Spine } from '../swim/spine'
import type { FinSprite, Sprite } from './sprite'

/** How a hinged fin stands now: turned in the plane, opened off the body, rippling. */
export type FinPose = { turn: number; open: number; ripple: number; phase: number }

/** Everything that changes from frame to frame. x, y: the still point behind the gills, in px. */
export type Look = {
  x: number
  y: number
  /** px of the whole 160-unit drawing. */
  size: number
  pose: Pose
  /** Soft fins: how much they float, and where in their wave; swept back by speed. */
  flow: number
  flowPhase: number
  trail: number
  /** Dorsal and anal: how far they lean back (radians, below 0 they rise), and how flat they lie, 0..1. */
  lean: readonly [dorsal: number, anal: number]
  flat: number
  /** The tail fin: how much its edge curls behind the stalk, and the phase of the beat where it begins. */
  curl: number
  tailPhase: number
  /** The hems of soft fins still coming round after a turn, and the tail fan closing. */
  drag: number
  /** The tail fin, bent back by the water of a turn: however stiff, it is never a board. */
  sweep: number
  close: number
  /** Breathing: how far the throat sinks, in art units; and the jaw's angle. */
  breath: number
  jaw: number
  puff: number
  fin: (f: FinSprite, far: boolean) => FinPose
  gaze: readonly [number, number]
  lid: number
  /** 0..1 of the water behind it painted over it, and how light that water is: darker makes it a shadow. */
  haze: number
  shade: number
}

/**
 * A piece of the head's own skin that moves, the jaw: it turns with the head because it hangs on the same columns.
 * `hidden`: how far the head points away from us (the sine) when its own cheeks cover the mouth.
 */
export type Patch = { model: Model; pivot: readonly [number, number]; at: readonly [number, number]; hidden: number }

export type Body = {
  sprite: Sprite
  model: Model
  jaw: Patch | null
  girth: Girth
  eyes: readonly Eye[]
  line: Rgb
  lid: Rgb
  belly: Rgb
  axis: number
  tailX: number
  headEnd: number
  puff: readonly [number, number]
  blunt: readonly [number, number]
}

/** Something it wears, painted right after the stretch of head it sits on (art x). */
export type Worn = { x: number; draw: (scene: Scene, b: Body, spine: Spine, look: Look) => void }

const HULL = 0.9
const cols = new Float32Array((COLS + 1) * 8)
const skinB = new Float32Array(SKIN_B * 4)
const PATCH = (SKIN_B - 1) * 4
const knotOf = (x: number) => Math.min(COLS - 1, Math.round((x / 160) * COLS))

export function drawBody(scene: Scene, b: Body, spine: Spine, look: Look, worn?: Worn): void {
  const { g, view } = scene
  const { gl, skin: p } = g
  const { sprite } = b
  for (let i = 0; i <= COLS; i++) {
    const [yaw, pitch] = [spine.yaw[i]!, spine.pitch[i]!]
    cols.set([spine.x[i]!, spine.y[i]!, spine.z[i]!, 0, Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)], i * 8)
  }
  gl.bindTexture(gl.TEXTURE_2D, b.model.texture)
  skinB.set([
    look.x, look.y, look.size / 160, b.axis,
    ...view, sprite.w, sprite.h,
    look.shade, look.sweep, 0, look.haze,
    Math.cos(look.pose.roll), Math.sin(look.pose.roll), CAMERA.drop, CAMERA.near / 160,
    look.flow, look.flowPhase, Math.tan(look.lean[0]), Math.tan(look.lean[1]),
    b.tailX, 1 / Math.max(12, b.tailX - sprite.outline.box.x), look.curl, look.tailPhase,
    b.headEnd, sprite.outline.to, look.breath, look.trail,
    look.puff, ...b.puff, look.flat,
    look.drag, look.close, ...b.blunt,
    0, 0, 0, 0,
  ])
  /** The dark hull: everything a little bigger and inside out, so that only its rim shows once the skin covers it. */
  const hull = (on: boolean) => {
    gl.cullFace(on ? gl.FRONT : gl.BACK)
    gl.uniform1f(p.at('u_hull'), on ? HULL : 0)
    gl.uniform4f(p.at('u_line'), ...(on ? b.line : ([0, 0, 0] as const)), on ? 1 : 0)
  }
  const jaw = ({ pivot, at, model }: Patch) => {
    skinB.set([...pivot, look.jaw, 1], PATCH)
    gl.uniform4fv(p.at('u_b'), skinB)
    gl.uniform2f(p.at('u_patch'), ...at)
    gl.bindVertexArray(model.vao)
    g.patch()
    skinB.fill(0, PATCH)
    gl.uniform4fv(p.at('u_b'), skinB)
  }
  const headAt = Math.round(((b.jaw?.pivot[0] ?? b.headEnd) / 160) * COLS)
  const mouth = b.jaw && -Math.sin(spine.yaw[headAt]!) < b.jaw.hidden ? b.jaw : null
  const order = runs(spine)
  /** The columns of a stretch: from fold to fold. */
  const stretch = (fold: number) => {
    const own = order.filter((r) => r.fold === fold)
    return [Math.min(...own.map((r) => r.from)), Math.max(...own.map((r) => r.to))] as const
  }
  order.forEach((r, i) => {
    if (order.findIndex((o) => o.fold === r.fold) === i) drawFins(scene, b, spine, look, false, ...stretch(r.fold))
    gl.useProgram(p.id)
    gl.uniform4fv(p.at('u_col'), cols)
    gl.uniform4fv(p.at('u_b'), skinB)
    gl.uniform3f(p.at('u_plain'), ...b.belly)
    gl.enable(gl.CULL_FACE)
    // both hulls before both skins: the jaw's own would lie on the face
    for (const dark of [true, false]) {
      hull(dark)
      gl.bindVertexArray(b.model.vao)
      g.columns(r.from, r.to, COLS, r.headNear)
      if (mouth && headAt >= r.from && headAt < r.to) jaw(mouth)
    }
    gl.disable(gl.CULL_FACE)
    for (const e of b.eyes) {
      const at = Math.round((e.cx / 160) * COLS)
      if (at >= r.from && at < r.to) drawEye(scene, b, spine, look, e)
    }
    if (worn && knotOf(worn.x) >= r.from && knotOf(worn.x) < r.to) {
      worn.draw(scene, b, spine, look)
      gl.bindTexture(gl.TEXTURE_2D, b.model.texture)
    }
    if (order.findLastIndex((o) => o.fold === r.fold) === i) drawFins(scene, b, spine, look, true, ...stretch(r.fold))
  })
}

// The parts that sit on the body: hinged fins, eyes, air bubbles. Each finds its joint on the bent body on the CPU and
// goes to the GPU as one small array.
import type { Eye } from '@/features/fish/svg/types'
import type { Gl, Rgb } from './gl'
import { bulge } from './mesh'
import type { Body, FinPose, Look } from './paint'
import { EYE_B, FIN_B } from './shaders'
import { CAMERA, COLS, project, type Spine } from '../swim/spine'
import type { FinSprite } from './sprite'

const { cos, sin, min, max, abs, sign, round, exp } = Math
/** Fish look a little forward: the eye's side of the head slants this much (radians). */
const CHEEK = 0.42
const finB = new Float32Array(FIN_B * 4)
const joint = new Float32Array(8)
const eyeB = new Float32Array(EYE_B * 4)

/** `view`: the canvas in its own pixels. */
export type Scene = { g: Gl; view: readonly [number, number] }

/** A point of the flank on the screen, in art units from the still point. */
function onFlank(b: Body, spine: Spine, look: Look, x: number, y: number, side: number, lift = 0) {
  const k = 1 + look.puff * exp(-(((x - b.puff[0]) / b.puff[1]) ** 2))
  const wide = bulge(b.sprite.outline, b.girth, x, y) * (1 + (k - 1) * 1.6) + lift
  return project(spine, b.axis, look.pose.roll, x, b.axis + (y - b.axis) * k, side * wide)
}

/** As dark as the skin it sits on (SKIN_VS). */
const shadeOf = (yaw: number, side: number) => {
  const t = min(1, max(0, (abs(sin(yaw)) - 0.35) / 0.6))
  return t * t * (3 - 2 * t) * (0.18 - 0.07 * side * sin(yaw))
}

/** How much of a fin's face shows, 0 edge-on: thinner than a hair it fades, or it would hang there as a loose thread. By `joint`, as FIN_VS lays it. */
function sheetOf(ax: number, ay: number, { turn, open }: FinPose): number {
  const [c, s] = [cos(turn), sin(turn)]
  const [lx, ly] = [ax * c - ay * s, ax * s + ay * c]
  const at = (i: number) => [(joint[2 + i]! * lx + joint[4 + i]! * ly) * cos(open) + joint[6 + i]! * sin(open), -joint[2 + i]! * ly + joint[4 + i]! * lx] as const
  const [[x, u], [y, v]] = [at(0), at(1)]
  return abs(x * v - y * u)
}

const knot = (x: number) => min(COLS, max(0, round((x / 160) * COLS)))

/** The hinged fins whose joint lies in [from, to): the far ones (and all that the body covers) before that stretch of it, the near ones after. */
export function drawFins({ g, view }: Scene, b: Body, spine: Spine, look: Look, after: boolean, from: number, to: number): void {
  const { gl, fin: p } = g
  let bound = false
  for (const f of b.sprite.fins) {
    const [px, py] = f.fin.pivot
    if (min(COLS - 1, knot(px)) < from || min(COLS - 1, knot(px)) >= to) continue
    const [yaw, pitch] = [spine.yaw[knot(px)]!, spine.pitch[knot(px)]!]
    const paired = f.sides !== 'middle'
    for (const side of paired ? [-1, 1] : [1]) {
      const ours = side * cos(yaw) >= 0
      if (f.sides === (ours ? 'far' : 'near')) continue
      const over = !f.fin.under && (!paired || side * cos(yaw) > 0.05)
      if (over !== after) continue
      // a far eye over the profile sinks behind the head as the real one comes round
      const pose = f.fin.name === 'eye' ? { turn: 0, open: 1.5 * abs(sin(yaw)), ripple: 0, phase: 0 } : look.fin(f, paired && !ours)
      const o = onFlank(b, spine, look, px, py, side)
      const [cx, cyy] = [f.box.x + f.box.w / 2 - px, f.box.y + f.box.h / 2 - py]
      const len = Math.hypot(cx, cyy) || 1
      // seen from the front a pair of fins splays out to both sides instead of thinning to two hairs
      const splay = paired ? 0.34 * (1 - abs(cos(yaw))) ** 2 * sign(-sin(yaw) * side * cx) : 0
      const [cy, sy, cp, sp, cr, sr] = [cos(yaw) + splay, sin(yaw), cos(pitch), sin(pitch), cos(look.pose.roll), sin(look.pose.roll)]
      // the joint's forward, down and outward on the screen, the animal's roll included
      const [ux, uy] = [-cy * sp, -cp - CAMERA.drop * sy * sp]
      const [nx, ny] = [-sy, CAMERA.drop * cy]
      // (edge-on it does not ripple either: a feeler would break into a zigzag)
      const k = o.scale
      const off = f.fin.name === 'eye' ? 0 : side * k
      if (!bound) {
        gl.useProgram(p.id)
        gl.bindVertexArray(g.gridVao)
        finB.set([look.x, look.y, look.size / 160, b.axis, ...view, b.sprite.w, b.sprite.h, look.shade, 0, 0, look.haze])
        bound = true
      }
      joint.set([o.x, o.y, cy * cp * k, (-sp + CAMERA.drop * sy * cp) * k, -(ux * cr - nx * sr) * k, -(uy * cr - ny * sr) * k, (nx * cr + ux * sr) * off, (ny * cr + uy * sr) * off])
      const thin = paired ? min(0, (sheetOf(cx / len, cyy / len, pose) - 0.16) / 0.12) : 0
      finB.set([f.box.x, f.box.y, f.box.w, f.box.h, f.box.x - px, f.box.y - py, cx / len, cyy / len, pose.turn, pose.open, pose.ripple * abs(cos(yaw)), pose.phase, f.at[0], f.at[1], shadeOf(yaw, side), max(-1, thin)], 12)
      gl.uniform4fv(p.at('u_b'), finB)
      gl.uniform4fv(p.at('u_j'), joint)
      gl.drawArrays(gl.TRIANGLES, 0, g.gridCount)
    }
  }
}

/** The rings: a sheet on the eye's own axes. */
function drawIris({ g, view }: Scene, b: Body, look: Look, f: FinSprite, on: readonly [number, number, number, number, number, number], r: number): void {
  const { gl, fin: p } = g
  const [x, y, ax, ay, bx, by] = on
  finB.set([look.x, look.y, look.size / 160, b.axis, ...view, b.sprite.w, b.sprite.h, look.shade, 0, 0, look.haze])
  finB.set([f.box.x, f.box.y, f.box.w, f.box.h, f.box.x - f.fin.pivot[0], f.box.y - f.fin.pivot[1], 1, 0, 0, 0, 0, 0, f.at[0], f.at[1], 0, 0], 12)
  joint.set([x, y, ax / r, ay / r, bx / r, by / r, 0, 0])
  gl.useProgram(p.id)
  gl.bindVertexArray(g.gridVao)
  gl.uniform4fv(p.at('u_b'), finB)
  gl.uniform4fv(p.at('u_j'), joint)
  gl.drawArrays(gl.TRIANGLES, 0, g.gridCount)
}

export function drawEye(scene: Scene, b: Body, spine: Spine, look: Look, e: Eye): void {
  const { g, view } = scene
  const { gl, eye: p } = g
  const [yaw, pitch] = [spine.yaw[knot(e.cx)]!, spine.pitch[knot(e.cx)]!]
  for (const side of [-1, 1]) {
    const toUs = side * cos(yaw) * cos(CHEEK) + sin(yaw) * sin(CHEEK)
    const open = min(1, max(0, (toUs - 0.24) / 0.3))
    if (open === 0) continue
    const o = onFlank(b, spine, look, e.cx, e.cy, side, e.r * 0.25 * open)
    const raw = cos(yaw) + side * sin(yaw) * Math.tan(CHEEK)
    // however slanted, an eye stays an eye
    const wide = sign(raw || 1) * min(1, max(0.5, abs(raw))) * open
    const k = e.r * o.scale
    const lean = pitch * sign(raw || 1)
    // what is painted around the eye stays as round as the eye
    if (b.sprite.iris) drawIris(scene, b, look, b.sprite.iris, [o.x, o.y, wide * k * cos(lean), -sin(pitch) * k, sin(pitch) * wide * k, k * cos(lean)], e.r)
    eyeB.set([look.x, look.y, look.size / 160, b.axis, ...view, 0, 0, look.shade, 0, 0, look.haze])
    eyeB.set([o.x, o.y, wide * k * cos(lean), -sin(pitch) * k, sin(pitch) * wide * k, k * cos(lean), look.gaze[0], look.gaze[1], ...b.lid, look.lid, 0, 0, 0, 0], 12)
    gl.useProgram(p.id)
    gl.bindVertexArray(g.gridVao)
    gl.uniform4fv(p.at('u_b'), eyeB)
    gl.drawArrays(gl.TRIANGLES, 0, g.gridCount)
  }
}

export type Speck = { kind: 'bubble' | 'ring' | 'crumb'; x: number; y: number; r: number; colour: Rgb; alpha: number; /** A ring's stroke, px. */ width?: number }
const SPECKS = { bubble: 1, ring: 2, crumb: 3 } as const

export function drawSpeck({ g, view }: Scene, { kind, x, y, r, colour, alpha, width = 0 }: Speck): void {
  eyeB.fill(0)
  eyeB.set([x, y, 1, 0, ...view])
  eyeB.set([0, 0, r, 0, 0, r, 0, 0, alpha, kind === 'ring' ? width / r : 0.28, 0, 0, ...colour, SPECKS[kind]], 12)
  g.gl.useProgram(g.eye.id)
  g.gl.bindVertexArray(g.gridVao)
  g.gl.uniform4fv(g.eye.at('u_b'), eyeB)
  g.gl.drawArrays(g.gl.TRIANGLES, 0, g.gridCount)
}

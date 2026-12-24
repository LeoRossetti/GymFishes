// The santa hat as a solid: every slice of the drawing is a disc as wide as the drawing is there, so from the side it is
// the drawing itself. It sits on the head's own frame; the end that hangs comes after it on a spring.
import type { DrawnFish } from '@/features/fish/svg'
import { HAT_CROWN, HAT_END, HAT_FIT, HAT_FOLD, type HatShape } from '@/features/natal/hat'
import { CAMERA, COLS, colX, project, type Spine } from '../swim/spine'
import { rgb, type Gl, type Model, type Rgb } from './gl'
import { bulge } from './mesh'
import type { Body, Look, Worn } from './paint'
import type { Scene } from './parts'
import { SKIN_B } from './shaders'

/** The sheet, in the hat's units; the middle of the brim is at (AT, AT). */
const [WIDE, TALL, AT] = [48, 32, 25] as const
/** Pixels per unit: enough for the largest fish on the finest screen. */
const FINE = 8
const [ROWS, ACROSS] = [16, 12]
const LINE = 1.4

type Part = { model: Model; pivot: readonly [number, number]; line: Rgb }

function sheet(shapes: readonly HatShape[]): HTMLCanvasElement {
  const canvas = Object.assign(document.createElement('canvas'), { width: WIDE * FINE, height: TALL * FINE })
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) throw new Error('no 2d context')
  ctx.setTransform(FINE, 0, 0, FINE, AT * FINE, AT * FINE)
  ctx.lineJoin = 'round'
  ctx.lineWidth = LINE
  for (const s of shapes) {
    const path = new Path2D(s.d)
    ctx.fillStyle = s.fill
    ctx.fill(path)
    if (!s.line) continue
    ctx.strokeStyle = s.line
    ctx.stroke(path)
  }
  return canvas
}

type Row = { left: number; right: number }

/** First and last painted column of each row, in the hat's units. */
function edges(canvas: HTMLCanvasElement): Row[] {
  const data = canvas.getContext('2d')?.getImageData(0, 0, canvas.width, canvas.height).data ?? new Uint8ClampedArray()
  return Array.from({ length: canvas.height }, (_, y) => {
    const row = { left: Infinity, right: -Infinity }
    for (let x = 0; x < canvas.width; x++) {
      if ((data[(y * canvas.width + x) * 4 + 3] ?? 0) < 100) continue
      row.left = Math.min(row.left, x / FINE)
      row.right = (x + 1) / FINE
    }
    return row
  })
}

/** The same numbers per vertex as the fish's skin has. */
function solid(canvas: HTMLCanvasElement): Float32Array<ArrayBuffer> {
  const rows = edges(canvas)
  const [first, last] = [rows.findIndex((r) => r.right > 0), rows.findLastIndex((r) => r.right > 0)]
  const at = (y: number): Row => rows[Math.min(last, Math.max(first, y))] ?? { left: 0, right: 0 }
  const out: number[] = []
  for (let side = -1; side <= 1; side += 2) {
    for (let i = 0; i <= ACROSS; i++) {
      const s = Math.sin((Math.PI / 2) * ((2 * i) / ACROSS - 1))
      for (let j = 0; j <= ROWS; j++) {
        // closer together at the top and at the brim, where it rounds off
        const t = -Math.cos((Math.PI * j) / ROWS)
        const y = Math.round(first + ((last - first) * (t + 1)) / 2)
        const { left, right } = at(y)
        const half = (right - left) / 2
        // which way is inside, from the slope of the nearer edge
        const slope = ((s < 0 ? at(y + 6).left - at(y - 6).left : at(y + 6).right - at(y - 6).right) * FINE) / 12
        const n = Math.hypot(1, slope)
        const [ix, iy] = [(s < 0 ? 1 : -1) / n, (s < 0 ? -slope : slope) / n - t * Math.abs(t) * 0.8]
        const m = Math.max(Math.abs(s), t ** 4)
        out.push((((left + right) / 2 + s * half) / 160) * COLS, y / FINE, half * Math.sqrt(1 - s * s) * side, side, t, iy > 0 ? -m : m, 2 + Math.atan2(-ix, Math.abs(iy)), 0)
      }
    }
  }
  return new Float32Array(out)
}

function solidIndex(): Uint16Array<ArrayBuffer> {
  const out: number[] = []
  const tall = ROWS + 1
  for (let side = 0; side < 2; side++)
    for (let j = 0; j < ROWS; j++)
      for (let i = 0; i < ACROSS; i++) {
        const a = (side * (ACROSS + 1) + i) * tall + j
        const [b, d, e] = [a + 1, a + tall, a + tall + 1]
        out.push(...(side ? [a, b, d, d, b, e] : [a, d, b, d, e, b]))
      }
  return new Uint16Array(out)
}

/** The hanging end: which way it points, and how fast that changes. */
type Swing = { yaw: number; turning: number; tilt: number; tilting: number }
export type Hats = ReturnType<typeof newHats>

const cols = new Float32Array((COLS + 1) * 8)
const skinB = new Float32Array(SKIN_B * 4)

export function newHats(g: Gl) {
  const { gl, skin: p } = g
  const part = (shapes: readonly HatShape[], pivot: readonly [number, number]): Part => {
    const canvas = sheet(shapes)
    const model = g.model(solid(canvas), canvas)
    canvas.width = 0
    return { model, pivot: [AT + pivot[0], AT + pivot[1]], line: rgb(shapes[0]?.line ?? '#000000') }
  }
  const [crown, end] = [part(HAT_CROWN, [0, 0]), part(HAT_END, HAT_FOLD)]
  const index = solidIndex()
  const indexed = gl.createBuffer()
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexed)
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW)
  const swings = new WeakMap<object, Swing>()

  /** x, y: where the pivot is on the canvas; `unit`: px per unit there; `thin`: how deep it is for its width. */
  function draw({ view }: Scene, { model, pivot, line }: Part, look: Look, x: number, y: number, unit: number, yaw: number, pitch: number, thin: number): void {
    const [cy, sy, cp, sp] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)]
    for (let i = 0; i <= COLS; i++) {
      const along = colX(i) - pivot[0]
      cols.set([along * cy * cp, along * sp, along * sy * cp, 0, cy, sy, cp, sp], i * 8)
    }
    skinB.set([
      x, y, unit, pivot[1],
      ...view, WIDE, TALL,
      look.shade, 0, 0, look.haze,
      Math.cos(look.pose.roll), Math.sin(look.pose.roll), CAMERA.drop, CAMERA.near / 160,
      0, 0, 0, 0,
      -1e3, 0, 0, 0,
      1e3, 2e3, 0, 0,
      0, 0, 1, 0,
      0, 0, 0, 0,
      0, 0, thin, -1,
    ])
    gl.useProgram(p.id)
    gl.bindTexture(gl.TEXTURE_2D, model.texture)
    gl.uniform4fv(p.at('u_col'), cols)
    gl.uniform4fv(p.at('u_b'), skinB)
    gl.bindVertexArray(model.vao)
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexed)
    gl.enable(gl.CULL_FACE)
    for (const dark of [true, false]) {
      gl.cullFace(dark ? gl.FRONT : gl.BACK)
      gl.uniform1f(p.at('u_hull'), dark ? 0.9 : 0)
      gl.uniform4f(p.at('u_line'), ...line, dark ? 1 : 0)
      gl.drawElements(gl.TRIANGLES, index.length, gl.UNSIGNED_SHORT, 0)
    }
    gl.disable(gl.CULL_FACE)
    gl.bindVertexArray(null)
  }

  /** It hangs: it keeps its slope when the head tips, streams back with speed, and comes round late. */
  function swing(who: object, yaw: number, goal: number, dt: number): Swing {
    const s = swings.get(who) ?? { yaw, turning: 0, tilt: goal, tilting: 0 }
    swings.set(who, s)
    for (let left = Math.min(dt, 0.1); left > 1e-4; left -= 0.016) {
      const h = Math.min(left, 0.016)
      s.turning += (Math.atan2(Math.sin(yaw - s.yaw), Math.cos(yaw - s.yaw)) * 70 - s.turning * 9) * h
      s.tilting += ((goal - s.tilt) * 60 - s.tilting * 8) * h
      s.yaw += s.turning * h
      s.tilt += s.tilting * h
    }
    return s
  }

  /** The hat this fish wears now. `who`: whose swing it is; `speed` in lengths a second. */
  function on(who: object, fish: DrawnFish, speed: number, dt: number, time: number): Worn {
    const fit = HAT_FIT[fish]
    const worn = (-fit.rotate * Math.PI) / 180
    return {
      x: fit.x,
      draw(scene: Scene, b: Body, spine: Spine, look: Look) {
        const knot = Math.round((fit.x / 160) * COLS)
        const [yaw, own, roll] = [spine.yaw[knot] ?? 0, spine.pitch[knot] ?? 0, look.pose.roll]
        // it is worn aslant, seen from the side; from behind it sits level, or we would look up into it
        const turned = Math.min(1, Math.max(0, (Math.abs(Math.sin(yaw)) - 0.35) / 0.55))
        const slope = worn * (1 - turned * turned * (3 - 2 * turned))
        const pitch = own + slope
        const swell = 1 + look.puff * Math.exp(-(((fit.x - b.puff[0]) / b.puff[1]) ** 2))
        const o = project(spine, b.axis, roll, fit.x, b.axis + (fit.y - b.axis) * swell)
        const px = look.size / 160
        const unit = px * fit.scale * o.scale
        const s = swing(who, yaw, slope + own * 0.35 - Math.min(0.5, Math.max(0, speed) * 0.22) + 0.07 * Math.sin(time * 2.1 + fit.x), dt)
        const head = bulge(b.sprite.outline, b.girth, fit.x, fit.y + 9)
        const thin = Math.min(1, Math.max(0.62, (head * 1.35) / (12 * fit.scale)))
        // the fold, on the crown's own axes
        const [up, out] = [-HAT_FOLD[1] * Math.cos(roll), HAT_FOLD[1] * Math.sin(roll)]
        const [cy, sy, cp, sp] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)]
        const fx = cy * cp * HAT_FOLD[0] - cy * sp * up - sy * out
        const fy = sp * HAT_FOLD[0] + cp * up
        const fz = sy * cp * HAT_FOLD[0] - sy * sp * up + cy * out
        const [x, y] = [look.x + o.x * px, look.y + o.y * px]
        const hang = () => draw(scene, end, look, x + fx * unit, y + (-fy + CAMERA.drop * fz) * unit, unit, s.yaw, s.tilt, thin)
        // facing away, the end hangs on our side of the crown
        const behind = Math.sin(s.yaw) > -0.25
        if (behind) hang()
        draw(scene, crown, look, x, y, unit, yaw, pitch, thin)
        if (!behind) hang()
      },
    }
  }

  return {
    on,
    close() {
      for (const { model } of [crown, end]) g.free(model)
      gl.deleteBuffer(indexed)
    },
  }
}

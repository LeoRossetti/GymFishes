// A drawing turned into pixels once per size: the skin (tail, body and everything painted on it) and each moving fin
// apart, side by side in one texture; and the outline of the body measured off the drawing, which the mesh inflates.
import type { Eye, Fin, FishArt, Layer } from '@/features/fish/svg/types'
import { boxOf, type Box as Edges } from '@/features/cats/atlas'
import type { Drawing } from './art'
import type { Slice } from '../extent'
import { ART_H, ART_W } from '../swim/spine'

/** Room around each fin in the texture, in art units, so neighbours never bleed. */
const GAP = 2

type Piece = Omit<Fin, 'name'> & { name: Fin['name'] | 'iris' | 'eye' }

export type FinSprite = {
  fin: Piece
  /** Which one of its name: a tuna has two dorsals that behave differently. */
  nth: number
  /** Which flank wears it: a pair drawn once stands on both, a pair drawn twice (far one, near one) on one each. */
  sides: 'both' | 'far' | 'near' | 'middle'
  /** The fin's box in the drawing. */
  box: Box
  /** Its top left corner in the texture, in art units. */
  at: readonly [number, number]
}
export type Box = { x: number; y: number; w: number; h: number }

export type Sprite = {
  image: HTMLCanvasElement
  /** The texture's size in art units: the skin at 0,0, the fins on shelves below it. */
  w: number
  h: number
  fins: readonly FinSprite[]
  jaw: FinSprite | null
  iris: FinSprite | null
  outline: Outline
}

/** Measured off the drawing at half-unit steps (index = 2x): the body's edges, the skin with its own fins (`box`), and everything there is, slice by slice (`rim`). */
export type Outline = { top: Float32Array; bottom: Float32Array; from: number; to: number; deepest: number; box: Box; rim: readonly Slice[]; line: string; lid: string; belly: string }

/** Every layer is painted three times, and again at another size: its path is read once. */
const paths = new WeakMap<Layer, Path2D>()
function pathOf(l: Layer): Path2D {
  const path = paths.get(l) ?? new Path2D(l.d)
  paths.set(l, path)
  return path
}

function paint(ctx: CanvasRenderingContext2D, layers: readonly Layer[], body: Path2D): void {
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  for (const l of layers) {
    const path = pathOf(l)
    if (l.clip) {
      ctx.save()
      ctx.clip(body)
    }
    if (l.fill !== 'none') {
      ctx.fillStyle = l.fill
      ctx.fill(path)
    }
    if (l.stroke) {
      ctx.strokeStyle = l.stroke
      ctx.lineWidth = l.strokeWidth ?? 1
      ctx.stroke(path)
    }
    if (l.clip) ctx.restore()
  }
}

function sheet(w: number, h: number, scale: number, read = false): CanvasRenderingContext2D {
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(w * scale)
  canvas.height = Math.ceil(h * scale)
  const ctx = canvas.getContext('2d', { willReadFrequently: read })
  if (!ctx) throw new Error('no 2d context')
  ctx.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0)
  return ctx
}

const MEASURE = 2

/** Pixels read back from a measuring sheet, and which of its corners they begin at. */
type Pixels = { data: Uint8ClampedArray; width: number; height: number; left: number; top: number }

/** Always the same sheet, one drawing after the other. `over`: on top of the last one. `within`: read no more than this. */
let table: CanvasRenderingContext2D | null = null
function pixelsOf(draw: (ctx: CanvasRenderingContext2D) => void, { over = false, within = [0, 0, ART_W, ART_H] }: { over?: boolean; within?: Edges } = {}): Pixels {
  table ??= sheet(ART_W, ART_H, MEASURE, true)
  if (!over) table.clearRect(0, 0, ART_W, ART_H)
  draw(table)
  const [left, top] = [Math.max(0, Math.floor(within[0] * MEASURE)), Math.max(0, Math.floor(within[1] * MEASURE))]
  const [right, bottom] = [Math.min(ART_W * MEASURE, Math.ceil(within[2] * MEASURE)), Math.min(ART_H * MEASURE, Math.ceil(within[3] * MEASURE))]
  const { data, width, height } = table.getImageData(left, top, Math.max(1, right - left), Math.max(1, bottom - top))
  return { data, width, height, left, top }
}

/** Where these layers can be at all: their points, those that pull their curves, and half a line more. */
function reach(layers: readonly Layer[]): Edges {
  const all = layers.map((l) => [boxOf(l.d), (l.stroke ? (l.strokeWidth ?? 1) : 0) / 2 + 1] as const)
  return [Math.min(...all.map(([b, by]) => b[0] - by)), Math.min(...all.map(([b, by]) => b[1] - by)), Math.max(...all.map(([b, by]) => b[2] + by)), Math.max(...all.map(([b, by]) => b[3] + by))]
}

/** The box of everything painted on a measuring sheet, and the first and last painted row of each column. `solid`: from which alpha on it counts. */
function measure({ data, width, height, left, top: high }: Pixels, solid = 100): { top: Float32Array; bottom: Float32Array; box: Box } {
  const [wide, tall] = [ART_W * MEASURE, ART_H * MEASURE]
  const top = new Float32Array(wide).fill(NaN)
  const bottom = new Float32Array(wide).fill(NaN)
  let [x0, x1, y0, y1] = [wide, 0, tall, 0]
  for (let y = high, at = 3; y < high + height; y++) {
    for (let x = left; x < left + width; x++, at += 4) {
      if (data[at]! < solid) continue
      if (Number.isNaN(top[x]!)) top[x] = y / MEASURE
      bottom[x] = (y + 1) / MEASURE
      if (x < x0) x0 = x
      if (x >= x1) x1 = x + 1
      if (y < y0) y0 = y
      y1 = y + 1
    }
  }
  return { top, bottom, box: { x: x0 / MEASURE, y: y0 / MEASURE, w: (x1 - x0) / MEASURE, h: (y1 - y0) / MEASURE } }
}

/** A drawing in slices of this many units: enough to say where a bent fish ends. */
const SLICE = 8

function slices({ top, bottom }: { top: Float32Array; bottom: Float32Array }): Slice[] {
  return Array.from({ length: ART_W / SLICE }, (_, i) => {
    const [from, to] = [i * SLICE * MEASURE, (i + 1) * SLICE * MEASURE]
    const [tops, bottoms] = [top.slice(from, to).filter((v) => v >= 0), bottom.slice(from, to).filter((v) => v >= 0)]
    return { x: (i + 0.5) * SLICE, top: Math.min(...tops), bottom: Math.max(...bottoms) }
  }).filter((r) => r.bottom > r.top)
}

/** Feelers longer than this swing: they may hang straight down. */
const LONG = 30

function dangling({ name, pivot: [x, y] }: Piece, box: Box): Slice[] {
  const length = Math.hypot(Math.max(x - box.x, box.x + box.w - x), box.y + box.h - y)
  return name === 'ventral' && length > LONG ? [{ x, top: y, bottom: y + length }] : []
}

/** The colour of the line around the body: the art draws it as the stroke of the body path or of its edge. */
function lineOf(art: FishArt): string {
  const own = art.layers.find((l) => l.stroke && !l.clip && l.d.startsWith(art.body.slice(0, 40)))
  const heavy = art.layers.find((l) => l.stroke && !l.clip && (l.strokeWidth ?? 0) >= 1.5)
  return own?.stroke ?? heavy?.stroke ?? '#0B1431'
}

/** The colour most of the skin around the eye has, for the lid: rings outside the iris, the outline and the water left out. */
function skinAround(seen: Pixels, eye: Eye | undefined, line: string): string {
  if (!eye) return '#000000'
  return most(seen, line, Array.from({ length: 48 }, (_, k) => {
    const [a, r] = [(k / 16) * 2 * Math.PI, eye.r * (1.7 + 0.35 * Math.floor(k / 16))]
    return [eye.cx + r * Math.cos(a), eye.cy + r * Math.sin(a)] as const
  }))
}

/** The colour found at most of these places of the drawing, its line and the water left out. */
function most({ data, width }: Pixels, line: string, places: readonly (readonly [number, number])[]): string {
  const seen = new Map<string, number>()
  for (const [x, y] of places) {
    const at = (Math.round(y * MEASURE) * width + Math.round(x * MEASURE)) * 4
    if (!(data[at + 3]! >= 250)) continue
    const hex = `#${[data[at]!, data[at + 1]!, data[at + 2]!].map((v) => v.toString(16).padStart(2, '0')).join('')}`
    if (hex !== line.toLowerCase()) seen.set(hex, (seen.get(hex) ?? 0) + 1)
  }
  return [...seen].sort((a, b) => b[1] - a[1])[0]?.[0] ?? '#000000'
}

function sidesOf(fin: Piece, all: readonly Piece[]): FinSprite['sides'] {
  if (growsOnBack(fin)) return 'middle'
  if (fin.name === 'eye') return 'far'
  const same = all.filter((f) => f.name === fin.name)
  if (same.some((f) => f.under) && same.some((f) => !f.under)) return fin.under ? 'far' : 'near'
  // both behind the body (a gourami's feelers): the first drawn is the far one
  if (same.length === 2 && fin.name !== 'barbels') return same[0] === fin ? 'far' : 'near'
  return 'both'
}

/** How high the mouth is. */
export const mouthOf = (rig: Drawing) => rig.fins.find((f) => f.name === 'jaw')?.pivot[1] ?? rig.tailPivot[1]

/** Dorsal and anal fins have a long base: they belong to the skin, whose fin rows ripple, fold and spread in place. */
const growsOnBack = (f: Piece) => f.name === 'dorsal' || f.name === 'anal'

type Measured = { boxes: readonly Box[]; outline: Outline }
/** Reading pixels back is the dear part, and says the same at every size: once for each drawing. */
const known = new WeakMap<Drawing, Measured>()

function* measured(rig: Drawing, body: Path2D, skin: readonly Layer[], hinged: readonly Piece[]): Generator<void, Measured> {
  const boxes: Box[] = []
  for (const fin of hinged) {
    // clear fins count too, down to the faintest film
    boxes.push(measure(pixelsOf((ctx) => paint(ctx, fin.layers, body), { within: reach(fin.layers) }), 6).box)
    yield
  }
  const edges = measure(pixelsOf((ctx) => ctx.fill(body)))
  yield
  const all = pixelsOf((ctx) => paint(ctx, skin, body))
  yield
  const whole = pixelsOf((ctx) => paint(ctx, hinged.flatMap((f) => f.layers), body), { over: true })
  yield
  const outline = {
    top: edges.top,
    bottom: edges.bottom,
    from: edges.box.x,
    to: edges.box.x + edges.box.w,
    deepest: edges.top.reduce((most, top, i) => Math.max(most, (edges.bottom[i]! - top) / 2 || 0), 0),
    box: measure(all, 6).box,
    rim: [...slices(measure(whole, 60)), ...hinged.flatMap((f, i) => dangling(f, boxes[i]!))],
    line: lineOf(rig),
    lid: skinAround(all, rig.eyes[0], lineOf(rig)),
    // a patch behind the chin
    belly: most(all, lineOf(rig), Array.from({ length: 64 }, (_, k) => [edges.box.x + edges.box.w - 12 - (k % 8) * 1.5, mouthOf(rig) + 7 + Math.floor(k / 8) * 1.2] as const)),
  }
  return { boxes, outline }
}

/** Rasterizes the art so that one art unit is `scale` pixels, in small steps, and only one drawing at a time: they share the measuring sheet. `hinges`: which of the dorsal and anal fins turn on their pivot instead (`nth` of its name). */
export function* makeSprite(rig: Drawing, scale: number, hinges: (name: string, nth: number) => boolean = () => false): Generator<void, Sprite> {
  const body = new Path2D(rig.body)
  const eye = rig.eyes[0]
  const at: Piece['pivot'] = eye ? [eye.cx, eye.cy] : [0, 0]
  const parts: Piece[] = [...rig.fins]
  if (rig.iris) parts.push({ name: 'iris', pivot: at, layers: rig.iris })
  if (rig.farEye) parts.push({ name: 'eye', pivot: at, under: true, layers: rig.farEye })
  const nth = (fin: Piece) => parts.filter((f) => f.name === fin.name).indexOf(fin)
  const hinged = parts.filter((f) => !growsOnBack(f) || hinges(f.name, nth(f)))
  const rooted = parts.filter((f) => !hinged.includes(f))
  const skin = [...rig.tail, ...rooted.filter((f) => f.under).flatMap((f) => f.layers), ...rig.layers, ...rooted.filter((f) => !f.under).flatMap((f) => f.layers)]
  const { boxes, outline } = known.get(rig) ?? (yield* measured(rig, body, skin, hinged))
  known.set(rig, { boxes, outline })
  // the skin's fin rows look a little past the drawing's edge: keep the shelves well clear of it
  let [x, y, shelf] = [GAP, ART_H + 3 * GAP, 0]
  const fins = hinged.map((fin, i): FinSprite => {
    const b = boxes[i]!
    const box = { x: b.x - 1, y: b.y - 1, w: b.w + 2, h: b.h + 2 }
    if (x + box.w + GAP > ART_W) {
      x = GAP
      y += shelf + GAP
      shelf = 0
    }
    const at = [x, y] as const
    x += box.w + GAP
    shelf = Math.max(shelf, box.h)
    return { fin, nth: nth(fin), sides: sidesOf(fin, parts), box, at }
  })
  const h = fins.length ? Math.ceil(y + shelf + GAP) : ART_H
  const ctx = sheet(ART_W, h, scale)
  const base = ctx.getTransform()
  paint(ctx, skin, body)
  for (const f of fins) {
    ctx.setTransform(base)
    ctx.translate(f.at[0] - f.box.x, f.at[1] - f.box.y)
    paint(ctx, f.fin.layers, body)
  }
  yield

  const one = (name: Piece['name']) => fins.find((f) => f.fin.name === name) ?? null
  const [jaw, iris] = [one('jaw'), one('iris')]
  return { image: ctx.canvas, w: ART_W, h, fins: fins.filter((f) => f !== jaw && f !== iris), jaw, iris, outline }
}

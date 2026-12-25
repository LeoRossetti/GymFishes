// A drawing turned into pixels once per size: the skin (tail, body and everything painted on it) and each moving fin
// apart, side by side in one texture.
import type { Layer } from '@/features/fish/svg/types'
import { ART_H, ART_W } from '../swim/spine'
import type { Drawing } from './art'
import { measureOf, type Box, type Outline, type Piece } from './measure'

/** Room around each fin in the texture, in art units, so neighbours never bleed. */
const GAP = 2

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

/** A layer is painted again at another size: its path is read once. */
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

function sheet(w: number, h: number, scale: number): CanvasRenderingContext2D {
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(w * scale)
  canvas.height = Math.ceil(h * scale)
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('no 2d context')
  ctx.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0)
  return ctx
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

/** Dorsal and anal fins have a long base: they belong to the skin, whose fin rows ripple, fold and spread in place. */
const growsOnBack = (f: Piece) => f.name === 'dorsal' || f.name === 'anal'

/** It says the same at every size: once for each drawing. */
const known = new WeakMap<Drawing, ReturnType<typeof measureOf>>()

/** Rasterizes the art so that one art unit is `scale` pixels, in small steps. `hinges`: which of the dorsal and anal fins turn on their pivot instead (`nth` of its name). */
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
  const { boxes, outline } = known.get(rig) ?? measureOf(rig, skin, hinged)
  known.set(rig, { boxes, outline })
  yield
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

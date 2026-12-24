import type { Layer } from '@/features/fish/svg/types'
import type { Pt } from './math'
import type { Sheet } from './sheet'

export type Box = readonly [left: number, top: number, right: number, bottom: number]
const NOTHING: Box = [Infinity, Infinity, -Infinity, -Infinity]
const both = (a: Box, b: Box): Box => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])]
const shared = (a: Box, b: Box): Box => [Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.min(a[2], b[2]), Math.min(a[3], b[3])]
const wider = ([l, t, r, b]: Box, by: number): Box => [l - by, t - by, r + by, b + by]

/** A box a path surely fits in: its points, those that pull its curves, and the disc round each arc. It knows what the animals are drawn with: M L l C Q A a Z. */
export function boxOf(d: string): Box {
  let box = NOTHING
  let [x, y] = [0, 0]
  const add = (px: number, py: number, r = 0) => {
    box = both(box, [px - r, py - r, px + r, py + r])
  }
  for (const [, cmd, rest = ''] of d.matchAll(/([A-Za-z])([^A-Za-z]*)/g)) {
    const n = rest.match(/-?(?:\d+\.?\d*|\.\d+)/g)?.map(Number) ?? []
    const arc = cmd === 'A' || cmd === 'a'
    const from = cmd === 'a' || cmd === 'l'
    for (let i = 0; i + (arc ? 6 : 1) < n.length; i += arc ? 7 : 2) {
      const [ex, ey] = [n[i + (arc ? 5 : 0)]! + (from ? x : 0), n[i + (arc ? 6 : 1)]! + (from ? y : 0)]
      if (arc) {
        const [rx, ry, , large] = n.slice(i)
        // the short way round never leaves the disc that has the chord across it
        if (large) add(ex, ey, 2 * Math.max(rx!, ry!))
        else add((x + ex) / 2, (y + ey) / 2, (Math.hypot(ex - x, ey - y) / 2) * (Math.max(rx!, ry!) / Math.min(rx!, ry!)))
      }
      add(ex, ey)
      ;[x, y] = [ex, ey]
    }
  }
  return box
}

/** Something painted once and then only moved. */
export type Cel = { box: Box; draw: (ctx: CanvasRenderingContext2D) => void }

const widthOf = (l: Pick<Layer, 'stroke' | 'strokeWidth'>) => (l.stroke ? (l.strokeWidth ?? 1) : 0)
export function shape(ctx: CanvasRenderingContext2D, l: Layer): void {
  const path = new Path2D(l.d)
  if (l.fill !== 'none') {
    ctx.fillStyle = l.fill
    ctx.fill(path)
  }
  if (!l.stroke) return
  ctx.strokeStyle = l.stroke
  ctx.lineWidth = widthOf(l)
  ctx.stroke(path)
}
function sheet(ctx: CanvasRenderingContext2D, { layers, clip, within }: Sheet): void {
  ctx.save()
  if (within) ctx.clip(new Path2D(within))
  for (const l of layers) {
    if (!l.clip || !clip) {
      shape(ctx, l)
      continue
    }
    ctx.save()
    ctx.clip(new Path2D(clip))
    shape(ctx, l)
    ctx.restore()
  }
  ctx.restore()
}
/** Sheets that always move together, as one. A window is not painted: it stays behind when they move. */
export const celOf = (sheets: readonly Sheet[]): Cel => ({
  box: sheets.map(({ layers, within }) => {
    const all = layers.map((l) => wider(boxOf(l.d), widthOf(l) / 2)).reduce(both, NOTHING)
    return within ? shared(all, boxOf(within)) : all
  }).reduce(both, NOTHING),
  draw: (ctx) => sheets.forEach((s) => sheet(ctx, s)),
})

export type Sprite = { box: Box; at: Pt; px: Pt }
const WIDE = 1024
const GAP = 2

/** Paints every cel on one canvas, on shelves, the tall ones first. `scale`: device px for each unit of its drawing. */
export function newAtlas(cels: readonly { cel: Cel; scale: number }[]): { canvas: HTMLCanvasElement; sprites: Map<Cel, Sprite> } {
  const sprites = new Map<Cel, Sprite>()
  let [x, y, shelf] = [0, 0, 0]
  const placed = cels
    .map(({ cel, scale }) => ({ cel, scale, box: wider(cel.box, 1 / scale) }))
    .sort((a, b) => (b.box[3] - b.box[1]) * b.scale - (a.box[3] - a.box[1]) * a.scale)
    .map(({ cel, scale, box }) => {
      const px = [Math.ceil((box[2] - box[0]) * scale), Math.ceil((box[3] - box[1]) * scale)] as const
      if (x && x + px[0] > WIDE) [x, y, shelf] = [0, y + shelf + GAP, 0]
      const at = [x, y] as const
      x += px[0] + GAP
      shelf = Math.max(shelf, px[1])
      sprites.set(cel, { box: [box[0], box[1], box[0] + px[0] / scale, box[1] + px[1] / scale], at, px })
      return { cel, scale, box, at }
    })
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(WIDE, ...[...sprites.values()].map((s) => s.at[0] + s.px[0]))
  canvas.height = y + shelf
  const ctx = canvas.getContext('2d')
  if (!ctx) return { canvas, sprites }
  ctx.lineJoin = ctx.lineCap = 'round'
  for (const { cel, scale, box, at } of placed) {
    ctx.setTransform(scale, 0, 0, scale, at[0] - box[0] * scale, at[1] - box[1] * scale)
    cel.draw(ctx)
  }
  return { canvas, sprites }
}

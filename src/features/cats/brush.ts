import { HAT_CROWN, HAT_END, HAT_FOLD, type HatFit, type HatShape } from '@/features/natal/hat'
import { celOf, newAtlas, shape, type Cel, type Sprite } from './atlas'
import { frameOf, type Frame, type Runs } from './frame'
import { fredFor, HALF, HEAD, PECTORAL, PUPILS, SHUT } from './fred/sheets'
import { FRED_HAT, NINA_HAT } from './hats'
import { frame as put, mul, type Matrix } from './math'
import { ARM, BACK, FACE, type NinaRun } from './nina/sheets'
import type { Drifter } from './swim/drifters'
import type { Duo } from './swim/duo'
import { LENGTH } from './swim/fish'

/** One picture to put down; behind a window it moves and the window stays. */
type Step = { cel: Cel; window?: string }
const step = (sheets: Parameters<typeof celOf>[0]): Step => ({ cel: celOf(sheets), window: sheets[0]?.window })
/** Neighbours on the same joint become one picture; what is behind a window stays by itself. */
const stepsOf = ({ sheets }: NinaRun): Step[] => {
  const groups: (typeof sheets[number])[][] = []
  for (const s of sheets) {
    const last = groups.at(-1)
    if (last && !s.window && !last[0]?.window) last.push(s)
    else groups.push([s])
  }
  return groups.map(step)
}
const NINA = { back: BACK.map(stepsOf), face: FACE.map(stepsOf), arm: ARM.map(stepsOf) }
const FACE_OF_FRED = { head: step([HEAD]), pupils: step([PUPILS]), half: step([HALF]), shut: step([SHUT]), pectoral: step([PECTORAL]) }
const hat = (shapes: readonly HatShape[]) => step([{ layers: shapes.map(({ d, fill, line }) => ({ d, fill, stroke: line, strokeWidth: 1.4 })) }])
const HAT = () => ({ end: hat(HAT_END), crown: hat(HAT_CROWN) })
type Hat = ReturnType<typeof HAT> & { fit: HatFit }

/** Where it hangs, from the head it is on. */
const fitted = ({ x, y, rotate, scale }: HatFit) => put({ x, y }, scale, scale, rotate, [0, 0])
const turned = (deg: number) => put({ x: HAT_FOLD[0], y: HAT_FOLD[1] }, 1, 1, deg, HAT_FOLD)

/** How many times its own size a bubble's drops fly. */
const BURST_REACH = 3
const FOAM = '#D5F1FF'
const DROPS = Array.from({ length: 7 }, (_, i) => [Math.cos(i * 0.9), Math.sin(i * 0.9)] as const)
/** A biscuit in the shape of a fish, as in the bag at home. */
const BISCUIT = { d: 'M1.1 0 C0.7 -0.62 -0.1 -0.62 -0.52 -0.16 L-1.1 -0.6 L-1.1 0.6 L-0.52 0.16 C-0.1 0.62 0.7 0.62 1.1 0 Z', fill: '#D9A15B', stroke: '#5A3418', strokeWidth: 0.24 }

/** Beyond three device px for each of the page's nobody sees a difference. */
const SHARPEST = 3
/** Seconds without a frame after which the browser may have thrown the pictures away. */
const STALE = 1

/**
 * Paints the pair on a canvas no bigger than the two of them, that follows them through the water. Every piece of the
 * drawing is painted once, on an atlas; a frame only puts the pieces where they are now.
 */
export class Brush {
  private readonly canvas: HTMLCanvasElement
  private readonly ctx: CanvasRenderingContext2D | null
  private readonly ratio = Math.min(SHARPEST, window.devicePixelRatio || 1)
  private readonly hats: { nina: Hat; fred: Hat } | null
  private readonly windows = new Map<string, Path2D>()
  private fred: Step[] = []
  private sprites = new Map<Cel, Sprite>()
  private atlas: HTMLCanvasElement | null = null
  private size = 0
  private last = 0

  constructor(canvas: HTMLCanvasElement, hats: boolean) {
    this.canvas = canvas
    this.ctx = canvas.getContext('2d')
    this.hats = hats ? { nina: { ...HAT(), fit: NINA_HAT }, fred: { ...HAT(), fit: FRED_HAT } } : null
  }

  paint(duo: Duo) {
    const { ctx } = this
    const now = performance.now() / 1000
    if (duo.cat.size !== this.size || now - this.last > STALE) this.prepare(duo.cat.size)
    this.last = now
    const [left, top] = this.follow(duo)
    if (!ctx || !this.atlas) return
    const f = frameOf(duo.cat, duo.fish)
    const water: Matrix = [this.ratio, 0, 0, this.ratio, -left * this.ratio, -top * this.ratio]
    const nina = mul(water, f.nina)
    const fred = () => this.drawFred(f, mul(water, f.fred), duo.poms.fred.angle)
    if (f.depth === 'behind') fred()
    this.runs(NINA.back, f.back, nina)
    if (f.depth === 'mid') fred()
    this.runs(NINA.face, f.face, nina)
    if (this.hats) this.drawHat(this.hats.nina, mul(nina, f.skull), duo.poms.nina.angle)
    this.runs(NINA.arm, f.arm, nina)
    if (f.depth === 'front') fred()
    for (const crumb of duo.crumbs.slots) this.loose(crumb, water, () => shape(ctx, BISCUIT))
    for (const bubble of duo.bubbles.slots) this.loose(bubble, water, () => (bubble.burst ? this.drops() : this.bubble()))
    ctx.globalAlpha = 1
  }

  /** Paints the atlas for this size. */
  private prepare(size: number) {
    this.size = size
    this.fred = fredFor(size).map((s) => step([s]))
    const [hers, his] = [(size / 160) * this.ratio, ((LENGTH * size) / 160 / 160) * this.ratio]
    const at = (scale: number, steps: readonly Step[]) => steps.map(({ cel }) => ({ cel, scale }))
    const hat = (h: Hat | undefined, scale: number) => (h ? at(scale * h.fit.scale, [h.end, h.crown]) : [])
    const { canvas, sprites } = newAtlas([
      ...at(hers, [...NINA.back, ...NINA.face, ...NINA.arm].flat()), ...hat(this.hats?.nina, hers),
      ...at(his, [...this.fred, ...Object.values(FACE_OF_FRED)]), ...hat(this.hats?.fred, his),
    ])
    this.atlas = canvas
    this.sprites = sprites
  }

  /** Puts the canvas round everything there is to see, and wipes it. Its corner, px of the water. */
  private follow({ cat, fish, bubbles, crumbs }: Duo): [number, number] {
    const [w, h] = [cat.k * 160 * 0.8, cat.k * 160 * 0.62]
    const near = fish.size * 0.85
    const box = [cat.pos.x - w, cat.pos.y - h, cat.pos.x + w, cat.pos.y + h] as [number, number, number, number]
    const add = (x: number, y: number, r: number) => {
      ;[box[0], box[1], box[2], box[3]] = [Math.min(box[0], x - r), Math.min(box[1], y - r), Math.max(box[2], x + r), Math.max(box[3], y + r)]
    }
    add(fish.pos.x, fish.pos.y, near)
    for (const s of [...bubbles.slots, ...crumbs.slots]) if (s.shown) add(s.x, s.y, s.r * (BURST_REACH + 2))
    const [left, top] = [Math.floor(box[0]), Math.floor(box[1])]
    const { canvas, ctx, ratio } = this
    // it only grows, in steps, so a bubble does not cost a new canvas every frame
    const fit = (had: number, px: number) => (had >= px ? had : Math.ceil(px / 96) * 96)
    const [cw, ch] = [fit(canvas.width, (box[2] - left) * ratio), fit(canvas.height, (box[3] - top) * ratio)]
    if (cw !== canvas.width || ch !== canvas.height) {
      Object.assign(canvas, { width: cw, height: ch })
      Object.assign(canvas.style, { width: `${cw / ratio}px`, height: `${ch / ratio}px` })
    }
    if (ctx) {
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.clearRect(0, 0, cw, ch)
      ctx.lineJoin = ctx.lineCap = 'round'
    }
    canvas.style.transform = `translate(${left}px, ${top}px)`
    return [left, top]
  }

  private put({ cel, window }: Step, at: Matrix, own?: Matrix) {
    const { ctx, atlas } = this
    const sprite = this.sprites.get(cel)
    if (!ctx || !atlas || !sprite) return
    const { box, at: [sx, sy], px: [sw, sh] } = sprite
    if (window) {
      ctx.save()
      ctx.setTransform(...at)
      ctx.clip(this.pane(window))
    }
    ctx.setTransform(...(own ? mul(at, own) : at))
    ctx.drawImage(atlas, sx, sy, sw, sh, box[0], box[1], box[2] - box[0], box[3] - box[1])
    if (window) ctx.restore()
  }
  private pane(d: string): Path2D {
    const path = this.windows.get(d) ?? new Path2D(d)
    this.windows.set(d, path)
    return path
  }
  private runs(steps: readonly Step[][], at: Runs, from: Matrix) {
    steps.forEach((run, i) => {
      const [joint, owns] = at[i] ?? []
      if (!joint) return
      const place = mul(from, joint)
      let own = 0
      for (const s of run) this.put(s, place, s.window ? owns?.[own++] : undefined)
    })
  }
  private drawFred(f: Frame, at: Matrix, swing: number) {
    const { head, pupils, half, shut, pectoral } = FACE_OF_FRED
    this.fred.forEach((s, i) => f.strips[i] && this.put(s, mul(at, f.strips[i])))
    const face = mul(at, f.head)
    this.put(head, face)
    this.put(pupils, face, f.pupils)
    if (f.lid !== 'open') this.put(f.lid === 'half' ? half : shut, face)
    if (this.hats) this.drawHat(this.hats.fred, face, swing)
    if (!this.ctx) return
    this.ctx.globalAlpha = f.pectoral[1]
    this.put(pectoral, mul(at, f.pectoral[0]))
    this.ctx.globalAlpha = 1
  }
  private drawHat({ end, crown, fit }: Hat, head: Matrix, swing: number) {
    const at = mul(head, fitted(fit))
    this.put(end, mul(at, turned(swing)))
    this.put(crown, at)
  }

  /** A bubble or a crumb, drawn round 0 with radius 1. */
  private loose({ x, y, r, shown, burst }: Drifter, water: Matrix, draw: () => void) {
    if (!shown || !this.ctx) return
    this.ctx.globalAlpha = burst ? 1 - burst : shown
    const size = r * (burst ? 1 + burst * BURST_REACH : 1)
    this.ctx.setTransform(...mul(water, [size, 0, 0, size, x, y]))
    draw()
  }
  private bubble() {
    this.ring(0, 0, 1, 0.42)
    this.dot(0.35, -0.35, 0.19)
  }
  private drops() {
    for (const [x, y] of DROPS) this.dot(x, y, 0.16)
  }
  private ring(x: number, y: number, r: number, width: number) {
    const { ctx } = this
    if (!ctx) return
    ctx.beginPath()
    ctx.arc(x, y, r, 0, 7)
    ctx.strokeStyle = FOAM
    ctx.lineWidth = width
    ctx.stroke()
  }
  private dot(x: number, y: number, r: number) {
    const { ctx } = this
    if (!ctx) return
    ctx.beginPath()
    ctx.arc(x, y, r, 0, 7)
    ctx.fillStyle = FOAM
    ctx.fill()
  }
}

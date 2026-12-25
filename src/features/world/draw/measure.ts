// What the water has to know of a drawing beyond its pixels: where its body begins and ends, how far each of its parts
// reaches, and the colours it is drawn with. Worked out from its paths, once for each drawing.
import type { Fin, FishArt, Layer } from '@/features/fish/svg/types'
import type { Slice } from '../extent'
import { ART_H, ART_W } from '../swim/spine'
import type { Drawing } from './art'
import { linesOf, type Line } from './path'

export type Box = { x: number; y: number; w: number; h: number }
/** At half-unit steps (index = 2x): the body's edges, the skin with its own fins (`box`), and everything there is, slice by slice (`rim`). */
export type Outline = { top: Float32Array; bottom: Float32Array; from: number; to: number; deepest: number; box: Box; rim: readonly Slice[]; line: string; lid: string; belly: string }
/** A fin, or what is round the eye. */
export type Piece = Omit<Fin, 'name'> & { name: Fin['name'] | 'iris' | 'eye' }

const STEPS = 2
type Edges = readonly [left: number, top: number, right: number, bottom: number]
type Place = readonly [x: number, y: number]
type Paint = readonly [r: number, g: number, b: number, a: number]
/** A layer as points: `half` its line on either side of them. */
type Shape = { layer: Layer; lines: readonly Line[]; half: number; edges: Edges }

const lineOver = (l: Layer) => (l.stroke ? (l.strokeWidth ?? 1) / 2 : 0)
function shapeOf(layer: Layer): Shape {
  const [lines, half] = [linesOf(layer.d), lineOver(layer)]
  let [l, t, r, b] = [Infinity, Infinity, -Infinity, -Infinity]
  for (const line of lines) {
    for (let i = 0; i < line.length; i += 2) {
      l = Math.min(l, line[i]!)
      t = Math.min(t, line[i + 1]!)
      r = Math.max(r, line[i]!)
      b = Math.max(b, line[i + 1]!)
    }
  }
  return { layer, lines, half, edges: [l - half, t - half, r + half, b + half] }
}

/** Any other way of writing one counts as solid, and as no colour to go by. */
function paintOf(colour: string): Paint | null {
  const hex = /^#([\da-f]{3}|[\da-f]{6})$/i.exec(colour)?.[1]
  if (hex) {
    const [r = 0, g = 0, b = 0] = (hex.length === 3 ? [...hex].map((c) => c + c) : hex.match(/../g)!).map((c) => parseInt(c, 16))
    return [r, g, b, 1]
  }
  const [r, g, b, a = 1] = /^rgba?\((.+)\)$/.exec(colour)?.[1]?.split(/[ ,/]+/).map(Number) ?? []
  return r === undefined || g === undefined || b === undefined ? null : [r, g, b, a]
}
const solid = (colour: string | undefined) => (!colour || colour === 'none' ? 0 : (paintOf(colour)?.[3] ?? 1))

/** The box all of these fit in; what is cut off at the body goes no further than it does. */
function boxOf(shapes: readonly Shape[], body: Edges): Box {
  let [l, t, r, b] = [Infinity, Infinity, -Infinity, -Infinity]
  for (const { layer, edges: e } of shapes) {
    const c = layer.clip ? body : e
    l = Math.min(l, Math.max(e[0], c[0]))
    t = Math.min(t, Math.max(e[1], c[1]))
    r = Math.max(r, Math.min(e[2], c[2]))
    b = Math.max(b, Math.min(e[3], c[3]))
  }
  ;[l, t, r, b] = [Math.max(0, l), Math.max(0, t), Math.min(ART_W, r), Math.min(ART_H, b)]
  return { x: l, y: t, w: r - l, h: b - t }
}

/** The highest and the lowest of these lines in each of `count` columns `wide` units wide; `at` of the column, or all of it. */
function columns(shapes: readonly Shape[], count: number, wide: number, at?: number): { top: Float32Array; bottom: Float32Array } {
  const [top, bottom] = [new Float32Array(count).fill(NaN), new Float32Array(count).fill(NaN)]
  for (const { lines, half } of shapes) {
    for (const line of lines) {
      for (let i = 2; i < line.length; i += 2) {
        const on = line[i - 2]! < line[i]! ? 2 : 0
        const [ax, ay, bx, by] = [line[i - on]!, line[i - on + 1]!, line[i - 2 + on]!, line[i - 1 + on]!]
        const [from, to] = [ax - half, bx + half]
        const yAt = (x: number) => (bx > ax ? ay + ((by - ay) * Math.min(1, Math.max(0, (x - ax) / (bx - ax)))) : ay)
        for (let c = Math.max(0, Math.floor(from / wide)); c < count && c * wide <= to; c++) {
          const x = (c + (at ?? 0)) * wide
          if (at !== undefined && (x < from || x > to)) continue
          const ends = at === undefined ? [yAt(x), yAt(x + wide)] : [yAt(x)]
          if (bx === ax) ends.push(by)
          for (const y of ends) {
            if (!(y - half >= top[c]!)) top[c] = y - half
            if (!(y + half <= bottom[c]!)) bottom[c] = y + half
          }
        }
      }
    }
  }
  return { top, bottom }
}

/** A drawing in slices of this many units: enough to say where a bent fish ends. */
const SLICE = 8
/** How solid a film has to be to be seen touching the edge of the picture. */
const SEEN = 60 / 255

function rimOf(shapes: readonly Shape[]): Slice[] {
  const { top, bottom } = columns(shapes.filter(({ layer: l }) => !l.clip && Math.max(solid(l.fill), solid(l.stroke)) >= SEEN), ART_W / SLICE, SLICE)
  return [...top].map((t, i) => ({ x: (i + 0.5) * SLICE, top: t, bottom: bottom[i]! })).filter((r) => r.bottom > r.top)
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

/** How high the mouth is. */
export const mouthOf = (rig: Drawing) => rig.fins.find((f) => f.name === 'jaw')?.pivot[1] ?? rig.tailPivot[1]

/** Inside the lines, whichever way round they go. */
function inside(lines: readonly Line[], x: number, y: number): boolean {
  let round = 0
  for (const line of lines) {
    let ax = line.at(-2)!
    let ay = line.at(-1)!
    for (let i = 0; i < line.length; i += 2) {
      const bx = line[i]!
      const by = line[i + 1]!
      if (ay > y !== by > y && x < ax + ((y - ay) / (by - ay)) * (bx - ax)) round += by > ay ? 1 : -1
      ax = bx
      ay = by
    }
  }
  return round !== 0
}
function onLine(lines: readonly Line[], half: number, x: number, y: number): boolean {
  for (const line of lines) {
    let ax = line[0]!
    let ay = line[1]!
    for (let i = 0; i < line.length; i += 2) {
      const dx = line[i]! - ax
      const dy = line[i + 1]! - ay
      // most of them are nowhere near
      if (Math.abs(ax - x) < half + Math.abs(dx) && Math.abs(ay - y) < half + Math.abs(dy)) {
        const t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)))
        if (Math.hypot(ax + dx * t - x, ay + dy * t - y) < half) return true
      }
      ax += dx
      ay += dy
    }
  }
  return false
}

/** Of the half unit it is in: places on the edge between two colours are for one of them, whatever the rounding. */
const middle = (v: number) => (Math.round(v * STEPS) + 0.5) / STEPS

/** The colour that shows at a place, through whatever is see-through there; null in the water. */
function colourAt(shapes: readonly Shape[], body: readonly Line[], x: number, y: number): string | null {
  const [sum, within] = [[0, 0, 0], inside(body, x, y)]
  let left = 1
  const under = (colour: string | undefined) => {
    const paint = colour && colour !== 'none' ? paintOf(colour) : null
    if (!paint) return
    for (let i = 0; i < 3; i++) sum[i]! += left * paint[3] * paint[i]!
    left *= 1 - paint[3]
  }
  for (let i = shapes.length - 1; i >= 0 && left > 0.02; i--) {
    const { layer: l, lines, half, edges: [x0, y0, x1, y1] } = shapes[i]!
    if (x < x0 || x > x1 || y < y0 || y > y1 || (l.clip && !within)) continue
    if (l.stroke && onLine(lines, half, x, y)) under(l.stroke)
    if (left > 0.02 && l.fill !== 'none' && inside(lines, x, y)) under(l.fill)
  }
  return left > 0.02 ? null : `#${sum.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`
}

/** The colour found at most of these places of the drawing, its line and the water left out. */
function most(at: (x: number, y: number) => string | null, line: string, places: readonly Place[]): string {
  const seen = new Map<string, number>()
  for (const [x, y] of places) {
    const colour = at(x, y)
    if (colour && colour !== line.toLowerCase()) seen.set(colour, (seen.get(colour) ?? 0) + 1)
  }
  return [...seen].sort((a, b) => b[1] - a[1])[0]?.[0] ?? '#000000'
}

/** `skin`: all that is painted as one with the body, from the back to the front; `hinged`: what moves apart from it. */
export function measureOf(rig: Drawing, skin: readonly Layer[], hinged: readonly Piece[]): { boxes: readonly Box[]; outline: Outline } {
  const body = shapeOf({ d: rig.body, fill: '#000000' })
  const painted = skin.map(shapeOf)
  const fins = hinged.map((f) => f.layers.map(shapeOf))
  const boxes = fins.map((shapes) => boxOf(shapes, body.edges))
  const { top, bottom } = columns([body], ART_W * STEPS, 1 / STEPS, 0.5)
  const [first, last] = [top.findIndex((v) => v >= 0), top.findLastIndex((v) => v >= 0)]
  const [from, to, line] = [first / STEPS, (last + 1) / STEPS, lineOf(rig)]
  const at = (x: number, y: number) => colourAt(painted, body.lines, middle(x), middle(y))
  const [eye, chin] = [rig.eyes[0], mouthOf(rig) + 7]
  return {
    boxes,
    outline: {
      top,
      bottom,
      from,
      to,
      deepest: top.reduce((deep, t, i) => Math.max(deep, (bottom[i]! - t) / 2 || 0), 0),
      box: boxOf(painted, body.edges),
      rim: [...rimOf([...painted, ...fins.flat()]), ...hinged.flatMap((f, i) => dangling(f, boxes[i]!))],
      line,
      // the skin around the eye, for the lid: rings outside the iris
      lid: eye ? most(at, line, Array.from({ length: 48 }, (_, k): Place => {
        const [a, r] = [(k / 16) * 2 * Math.PI, eye.r * (1.7 + 0.35 * Math.floor(k / 16))]
        return [eye.cx + r * Math.cos(a), eye.cy + r * Math.sin(a)]
      })) : '#000000',
      // a patch behind the chin
      belly: most(at, line, Array.from({ length: 64 }, (_, k): Place => [to - 12 - (k % 8) * 1.5, chin + Math.floor(k / 8) * 1.2])),
    },
  }
}

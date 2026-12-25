// One animal ready to be painted: its pixels, its mesh, the frame of its spine; and, for those that change shape (a
// pufferfish filling up, a cat closing its eyes), one of each per stage of the change.
import { rgb, type Gl } from './gl'
import { buildMesh, buildPatch, halfWidth } from './mesh'
import type { Body, Patch } from './paint'
import { ART_W, COLS, colX, type Frame } from '../swim/spine'
import type { Drawing, Stages } from './art'
import { mouthOf } from './measure'
import { makeSprite, type FinSprite } from './sprite'
import type { Species } from '../swim/species'

/** A turning fish pivots about here, in lengths from the snout: its centre of mass. */
const STILL = 0.4

export type Shape = { body: Body; frame: Frame }
export type Animal = Shape & { stages: { by: Stages['by']; shapes: readonly Shape[] } | null }

/** In small steps. `scale`: device pixels per art unit. The texture is a little finer than the screen, so a moving fish stays crisp. */
export function* makeShape(g: Gl, rig: Drawing, species: Species, scale: number): Generator<void, Shape> {
  const sprite = yield* makeSprite(rig, scale, (name, nth) => species.oars || (species.groove > 0 && name === 'dorsal' && nth === 0))
  const { outline } = sprite
  const frame: Frame = {
    snout: outline.to,
    headEnd: rig.headEnd,
    still: colX(Math.round(((outline.to - STILL * (outline.to - outline.box.x)) / ART_W) * COLS)),
    tail: outline.box.x,
    axis: rig.tailPivot[1],
  }
  const model = g.model(buildMesh(outline, species.girth) as Float32Array<ArrayBuffer>, sprite.image)
  // the pixels live on the GPU now
  sprite.image.width = 0
  const patch = (f: FinSprite | null): Patch | null =>
    f && {
      model: g.model(buildPatch(outline, species.girth, f.box) as Float32Array<ArrayBuffer>, model.texture),
      pivot: f.fin.pivot,
      at: [f.at[0] - f.box.x, f.at[1] - f.box.y],
      hidden: Math.cos(Math.atan2(halfWidth(outline, species.girth, f.fin.pivot[0]), outline.to - f.fin.pivot[0])),
    }
  const body: Body = {
    sprite,
    model,
    jaw: patch(sprite.jaw),
    girth: species.girth,
    eyes: rig.eyes,
    line: rgb(outline.line),
    lid: rgb(species.lid ?? outline.lid),
    belly: rgb(outline.belly),
    axis: frame.axis,
    tailX: rig.tailPivot[0],
    headEnd: frame.headEnd,
    blunt: [species.girth.calm ?? 0, mouthOf(rig)],
    puff: [outline.from * 0.35 + outline.to * 0.65, (outline.to - outline.from) * 0.26],
  }
  return { body, frame }
}

/** One shape, or all the stages of a change: at rest a puffer is full, an eye is open. */
export function animalOf(shapes: readonly [Shape, ...Shape[]], by?: Stages['by']): Animal {
  const rest = by === 'puff' ? shapes.at(-1)! : shapes[0]
  return { ...rest, stages: by ? { by, shapes } : null }
}

/** The shape for this moment. */
export function shapeAt(a: Animal, now: { puff: number; lid: number }): Shape {
  if (!a.stages) return a
  const { by, shapes } = a.stages
  return shapes[Math.round(Math.min(1, Math.max(0, now[by])) * (shapes.length - 1))] ?? a
}

export const freeAnimal = (g: Gl, a: Animal) => freeShapes(g, a.stages?.shapes ?? [a])
export function freeShapes(g: Gl, shapes: readonly Shape[]): void {
  for (const { body } of shapes) {
    if (body.jaw) g.free(body.jaw.model)
    g.free(body.model)
  }
}

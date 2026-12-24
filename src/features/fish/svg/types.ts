/** The art box: 160×100, facing right (spec M7 §9.2). Same 1.6:1 as the old 64×40, so layout math holds. */
export const VIEW_W = 160
export const VIEW_H = 100

/**
 * One drawn shape. `fill` and `stroke` are any CSS colour: species palettes are hex (the
 * documented exception to tokens-only); `tone()` stays available for art that wants a token.
 * `clip: true` clips the layer to the body silhouette — shading, scales and markings use it
 * so they never spill past the fish.
 */
export type Layer = {
  d: string
  fill: string
  stroke?: string
  strokeWidth?: number
  clip?: boolean
}

export type Eye = { cx: number; cy: number; r: number }

/**
 * A fin that moves by itself, drawn at rest: it turns or folds around `pivot`, where it joins the body. The body is
 * complete under it. `jaw` is the lower jaw: at rest it closes the mouth, turned about 8° down it shows the inside.
 */
export type Fin = {
  name: 'pectoral' | 'ventral' | 'dorsal' | 'anal' | 'barbels' | 'jaw'
  pivot: readonly [number, number]
  layers: readonly Layer[]
  /** Painted before the body: the far side. */
  under?: boolean
}

/**
 * Every fish is: the body silhouette (also the clip path), the tail layers (rotated by the idle wag around
 * `tailPivot`), the fins `under` the body, the remaining layers in paint order, the other fins, then the eyes. A
 * fish can be redrawn without touching `Fish.tsx`.
 */
export type FishArt = {
  body: string
  tailPivot: readonly [number, number]
  tail: readonly Layer[]
  layers: readonly Layer[]
  fins: readonly Fin[]
  eyes: readonly Eye[]
  /** x of the gill edge: from here to the snout the head is rigid, behind it the body bends as it swims. */
  headEnd: number
}

/** A colour variety. A function, so that only the one in use is ever built. */
export type Colour = { id: string; name: string; art: () => FishArt }

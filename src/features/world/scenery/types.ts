/**
 * One painted plane of the world. Lengths in CSS px, never stretched; a layer stands at
 * screen x = `x` − scroll × `parallax`, `x` being its left edge.
 * `surface`: its top edge is on the waterline.
 * `floor`: its bottom edge is on the bottom of the visible water, `lift` px above it if given.
 * `fill`: like `floor`, and tall enough to run out of the top of any phone.
 */
export type Layer = {
  id: string
  /** 0 far, 1 with the fish, more than 1 in front of them. */
  parallax: number
  anchor: 'surface' | 'floor' | 'fill'
  /** A complete standalone SVG, `width` × `height`. */
  svg: string
  x: number
  width: number
  height: number
  lift?: number
  repeat?: boolean
  /** Leans from its bottom edge: the top moves `amp` px to each side. */
  sway?: { amp: number; hz: number }
  /** How much of the water's own colour lies over it, 0 to 1. Without it the haze is already in the drawing's alpha. */
  haze?: number
  /** Goes on under the other water where the two meet: the World does not fade it there. */
  through?: boolean
  /** The river of the day: ml both drank together before it is there. Without one it always is. */
  from?: number
  /** Only in the river of a day; the whole scenery that every other screen shows does without it. */
  daily?: boolean
  /** An animal: it goes to and fro by `x` and `y` px, once in 1 / `hz` seconds, and comes in from the side. */
  roam?: { x: number; y: number; hz: number }
  /** A far, hazy plane: a texture at ratio 1 is enough. */
  soft?: boolean
}
export type Biome = 'rio' | 'mar'
export type Backdrop = {
  biome: Biome
  /** Scroll goes from 0 to `width` − screen width. */
  width: number
  /** The scroll at which Hoje, Ranking and Histórico stand. */
  home: number
  /** Back to front. */
  layers: readonly Layer[]
}

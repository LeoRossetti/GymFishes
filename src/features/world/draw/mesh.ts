// The drawing inflated: a grid over the 160 × 100 art, two flanks, each bulging off the middle plane as far as the
// animal is thick there. Seen from the side it is the flat drawing; seen from the front it is an animal. Fins stay
// flat sheets. Pure numbers; gl.ts uploads them.
import { ART_H, ART_W, COLS, colX } from '../swim/spine'
import type { Girth } from '../swim/species'
import type { Box, Outline } from './measure'

const FIN_ROWS = 4
const BODY_ROWS = 12
const ROWS = FIN_ROWS + BODY_ROWS + FIN_ROWS
/** Vertices down a column: the rim appears twice, once as fin base and once as skin. */
const DOWN = ROWS + 3
export const FLOATS = 8
/** Indices per column, both flanks. */
export const PER_COL = ROWS * 6 * 2

/** Half-width of the body at x, in art units: a fish seen from above, blunt at the front, drawn out to the tail. */
export function halfWidth(o: Outline, g: Girth, x: number): number {
  if (x <= o.from || x >= o.to) return 0
  const s = (o.to - x) / (o.to - o.from)
  const shape = s < g.widest ? Math.sin(((s / g.widest) * Math.PI) / 2) ** 0.62 : 1 - 0.94 * ((s - g.widest) / (1 - g.widest)) ** 1.5
  // lips and the stalk of the tail are about as wide as they are high, whatever the belly is
  const { top, bottom } = edgeAt(o, x)
  const beak = g.beak ? 4 + ((o.to - x) / g.beak) ** 2 * 10 : Infinity
  return Math.min(o.deepest * g.width * shape, ((bottom - top) / 2) * Math.max(1.15, g.width * 1.2), beak)
}

export function edgeAt(o: Outline, x: number): { top: number; bottom: number } {
  const i = Math.round(Math.min(o.to - 0.5, Math.max(o.from, x)) * 2)
  return { top: o.top[i] ?? ART_H / 2, bottom: o.bottom[i] ?? ART_H / 2 }
}

/** Half-width of the body at a point of its flank: full in the middle, nothing at the back and the belly line. */
export function bulge(o: Outline, g: Girth, x: number, y: number): number {
  const { top, bottom } = edgeAt(o, x)
  const t = Math.min(1, Math.abs((2 * y - top - bottom) / Math.max(0.1, bottom - top)))
  return halfWidth(o, g, x) * (1 - t * t) ** g.full
}

/** Which way is inside from the edge of the body, as an angle from straight down (back) or up (belly), plus 2; 0 where the tail begins and there is no outline to hide. */
function inward(o: Outline, x: number, t: number): number {
  if (x < o.from + 4) return 0
  const [l, r] = [edgeAt(o, x - 1.5), edgeAt(o, Math.min(o.to, x + 1.5))]
  return 2 + Math.atan((t < 0 ? r.top - l.top : l.bottom - r.bottom) / 3)
}

/** Per vertex: column, art y, distance off the middle plane, flank (±1), the rim it hangs from, height on the body (−1..1), which way is inside, fin (−1 above, 1 below, 0 body). */
export function buildMesh(o: Outline, g: Girth): Float32Array {
  const out = new Float32Array(2 * (COLS + 1) * DOWN * FLOATS)
  const above = o.box.y - 1.5
  const below = o.box.y + o.box.h + 1.5
  let at = 0
  for (let side = -1; side <= 1; side += 2) {
    for (let c = 0; c <= COLS; c++) {
      const x = colX(c)
      const edge = edgeAt(o, x)
      const nose = x > o.to ? (edge.top + edge.bottom) / 2 : 0
      const { top, bottom } = nose ? { top: nose, bottom: nose } : edge
      const wide = halfWidth(o, g, x)
      const put = (y: number, n: number, rim: number, t: number, fin: number) => {
        out.set([c, y, n * side, side, rim, t, inward(o, x, fin || t), fin], at)
        at += FLOATS
      }
      for (let r = 0; r <= FIN_ROWS; r++) put(above + ((top - above) * r) / FIN_ROWS, 0, top, 0, -1)
      for (let r = 0; r <= BODY_ROWS; r++) {
        // closer together near the back and the belly line, where the flank curves away
        const t = Math.sin((Math.PI / 2) * ((2 * r) / BODY_ROWS - 1))
        put((top + bottom) / 2 + (t * (bottom - top)) / 2, wide * (1 - t * t) ** g.full, 0, t, 0)
      }
      for (let r = 0; r <= FIN_ROWS; r++) put(bottom + ((below - bottom) * r) / FIN_ROWS, 0, bottom, 0, 1)
    }
  }
  return out
}

/** Columns in order, tail first or head first: one of the two is always far to near. Wound so that the flank toward the viewer is the front. */
export function buildIndex(headFirst: boolean): Uint16Array {
  const out = new Uint16Array(COLS * PER_COL)
  let at = 0
  for (let k = 0; k < COLS; k++) {
    const c = headFirst ? COLS - 1 - k : k
    for (let side = 0; side < 2; side++) {
      for (let r = 0; r < DOWN - 1; r++) {
        if (r === FIN_ROWS || r === FIN_ROWS + 1 + BODY_ROWS) continue
        const a = side * (COLS + 1) * DOWN + c * DOWN + r
        const [b, d] = [a + 1, a + DOWN]
        const e = d + 1
        out.set(side ? [a, b, d, d, b, e] : [a, d, b, d, e, b], at)
        at += 6
      }
    }
  }
  return out
}

/** A patch: steps along, and down the flank; one more strip above and below it holds the outer half of the drawn line. */
const [ALONG, ACROSS] = [10, 8]
const STRIP = ACROSS + 5
const MARGIN = 2.5

/** A box of the drawing as a patch of the same skin, both flanks: the jaw. It ends where the body ends, like the skin. */
export function buildPatch(o: Outline, g: Girth, box: Box): Float32Array {
  const out = new Float32Array(2 * (ALONG + 1) * STRIP * FLOATS)
  let at = 0
  for (let side = -1; side <= 1; side += 2) {
    for (let i = 0; i <= ALONG; i++) {
      const x = box.x + ((box.w + MARGIN) * i) / ALONG
      const edge = edgeAt(o, x)
      const nose = (edge.top + edge.bottom) / 2
      const { top, bottom } = x > o.to ? { top: nose, bottom: nose } : edge
      const into = (y: number) => Math.min(bottom, Math.max(top, y))
      const put = (y: number, rim: number, fin: number) => {
        const t = fin || Math.min(1, Math.max(-1, (2 * y - top - bottom) / Math.max(0.1, bottom - top)))
        out.set([(x / ART_W) * COLS, y, fin ? 0 : side * bulge(o, g, x, y), side, rim, t, inward(o, x, t), fin], at)
        at += FLOATS
      }
      const [from, to] = [into(box.y), into(box.y + box.h)]
      put(Math.min(from, box.y - MARGIN), top, -1)
      put(from, top, -1)
      for (let j = 0; j <= ACROSS; j++) put(from + ((to - from) * j) / ACROSS, 0, 0)
      put(to, bottom, 1)
      put(Math.max(to, box.y + box.h + MARGIN), bottom, 1)
    }
  }
  return out
}

export function buildPatchIndex(): Uint16Array<ArrayBuffer> {
  const out: number[] = []
  for (let side = 0; side < 2; side++) {
    for (let i = 0; i < ALONG; i++) {
      for (let j = 0; j < STRIP - 1; j++) {
        if (j === 1 || j === STRIP - 3) continue
        const a = (side * (ALONG + 1) + i) * STRIP + j
        const [b, d, e] = [a + 1, a + STRIP, a + STRIP + 1]
        out.push(...(side ? [a, b, d, d, b, e] : [a, d, b, d, e, b]))
      }
    }
  }
  return new Uint16Array(out)
}

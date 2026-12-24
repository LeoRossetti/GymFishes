import { vi } from 'vitest'
import type { Matrix, Pt } from './math'

export type Mark = { what: 'image' | 'fill'; style: string; /** Of an image: its px for each unit of the drawing. */ fine: number; /** The four corners, px of the canvas. */ corners: Pt[]; /** Behind a window, which hides what sticks out. */ clipped: boolean }

/** A 2D canvas for jsdom, which has none: it writes down what lands on the canvases of the page, not on an atlas. */
export function stubCanvas(): { marks: Mark[] } {
  const seen: { marks: Mark[] } = { marks: [] }
  vi.stubGlobal('Path2D', class {})
  const twoD = function (this: HTMLCanvasElement) {
    let at: Matrix = [1, 0, 0, 1, 0, 0]
    let clipped = false
    const note = (what: Mark['what'], style: string, [x, y, w, h]: readonly [number, number, number, number], fine = 0) => {
      const on = (px: number, py: number): Pt => [at[0] * px + at[2] * py + at[4], at[1] * px + at[3] * py + at[5]]
      if (this.isConnected) seen.marks.push({ what, style, fine, clipped, corners: [on(x, y), on(x + w, y), on(x, y + h), on(x + w, y + h)] })
    }
    const ctx = {
      fillStyle: '', strokeStyle: '', lineWidth: 1, lineJoin: '', lineCap: '', globalAlpha: 1,
      setTransform: (...m: Matrix) => { at = m },
      clearRect: () => { seen.marks = [] },
      drawImage: (_i: unknown, _sx: number, _sy: number, sw: number, _sh: number, x: number, y: number, w: number, h: number) => note('image', '', [x, y, w, h], sw / w),
      fill: () => note('fill', String(ctx.fillStyle), [-1, -1, 2, 2]),
      stroke: () => {}, beginPath: () => {}, arc: () => {}, save: () => {},
      clip: () => { clipped = true },
      restore: () => { clipped = false },
    }
    return ctx as unknown as CanvasRenderingContext2D
  }
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(twoD as unknown as HTMLCanvasElement['getContext'])
  return seen
}

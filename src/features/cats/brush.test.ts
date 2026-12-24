import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Brush } from './brush'
import { stubCanvas } from './canvas.fixture'
import { reseed } from './math'
import type { Depth } from './swim/depth'
import { Duo } from './swim/duo'

let seen: ReturnType<typeof stubCanvas>
let canvas: HTMLCanvasElement
beforeEach(() => {
  reseed(3)
  seen = stubCanvas()
  canvas = document.body.appendChild(document.createElement('canvas'))
})
afterEach(() => {
  canvas.remove()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

const swim = () => new Duo({ water: { left: 0, top: 0, right: 393, bottom: 700 }, size: 110, target: { x: 196, y: 300 }, place: { x: 196, y: 300 } })
/** A minute of their life, with a finger and a meal in it. */
function live(duo: Duo, each: () => void, seconds = 60) {
  for (let i = 0; i < seconds * 60; i++) {
    if (i === 600) duo.tap(300, 330)
    if (i === 1500) duo.eat()
    duo.step(1 / 60)
    if (i % 7 === 0) each()
  }
}

describe('Nina and Fred on their canvas', () => {
  it('are never cut by its edge, whatever they do', () => {
    const duo = swim()
    const brush = new Brush(canvas, true)
    live(duo, () => {
      brush.paint(duo)
      for (const { corners, clipped } of seen.marks) if (!clipped) for (const [x, y] of corners) {
        if (x < -2 || y < -2 || x > canvas.width + 2 || y > canvas.height + 2) throw new Error(`${duo.cat.mode}: ${x.toFixed(0)} ${y.toFixed(0)} of ${canvas.width} ${canvas.height}`)
      }
    })
    expect(seen.marks.length).toBeGreaterThan(40)
  })

  it('keeps the canvas about as big as the two of them', () => {
    const duo = swim()
    const brush = new Brush(canvas, false)
    live(duo, () => brush.paint(duo), 9)
    expect(canvas.width).toBeLessThan(393 * 1.2)
    expect(canvas.height).toBeLessThan(400)
  })

  it('has Fred behind her, between her body and her face, or before her', () => {
    const duo = swim()
    const brush = new Brush(canvas, false)
    const order = (depth: Depth) => {
      duo.fish.depth = depth
      brush.paint(duo)
      // his pieces are painted smaller than hers
      return seen.marks.map(({ fine }) => (fine < (duo.cat.size / 160) * 0.6 ? 'f' : 'n')).join('').replace(/(.)\1+/g, '$1')
    }
    expect(order('behind')).toBe('fn')
    expect(order('mid')).toBe('nfn')
    expect(order('front')).toBe('nf')
  })

  it('paints the pieces again after a pause: a sleeping page may have lost them', () => {
    const made = vi.spyOn(document, 'createElement')
    let now = 1000
    vi.spyOn(performance, 'now').mockImplementation(() => now)
    const duo = swim()
    const brush = new Brush(canvas, false)
    const atlases = () => made.mock.calls.filter(([tag]) => tag === 'canvas').length
    brush.paint(duo)
    now += 16
    brush.paint(duo)
    expect(atlases()).toBe(1)
    now += 60_000
    brush.paint(duo)
    expect(atlases()).toBe(2)
  })
})

import { createRef } from 'react'
import { act, render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { stubCanvas } from './canvas.fixture'
import { reseed } from './math'
import { NinaEFred, type NinaHandle, type NinaProps } from './NinaEFred'

let frames: Map<number, FrameRequestCallback>
let id = 0
let now = 0
let seen: ReturnType<typeof stubCanvas>
beforeEach(() => {
  seen = stubCanvas()
  reseed(5)
  frames = new Map()
  now = 0
  vi.stubGlobal('requestAnimationFrame', (f: FrameRequestCallback) => { frames.set(++id, f); return id })
  vi.stubGlobal('cancelAnimationFrame', (n: number) => void frames.delete(n))
  vi.spyOn(performance, 'now').mockImplementation(() => now)
})
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks() })

const run = (seconds: number) => act(() => {
  for (let i = 0; i < seconds * 60; i++) {
    now += 1000 / 60
    const due = [...frames.values()]
    frames.clear()
    due.forEach((f) => f(now))
  }
})
const water = { left: 0, top: 100, right: 393, bottom: 640 }
const show = (more: Partial<NinaProps> = {}) => {
  const ref = createRef<NinaHandle>()
  const ui = (now: Partial<NinaProps> = {}) => <NinaEFred ref={ref} water={water} size={110} target={{ x: 200, y: 400 }} place={{ x: 200, y: 400 }} {...more} {...now} />
  const { container, rerender, unmount } = render(ui())
  const canvas = container.querySelector('canvas')!
  /** The middle of the canvas that follows her, near enough to where she is. */
  const where = () => {
    const [x, y] = canvas.style.transform.match(/-?[\d.]+/g)!.map(Number)
    return { x: x! + canvas.width / 2, y: y! + canvas.height / 2 }
  }
  return { container, ref, where, unmount, change: (now: Partial<NinaProps>) => rerender(ui(now)) }
}

describe('Nina and Fred in the water', () => {
  const near = ({ x, y }: { x: number; y: number }, to: [number, number]) => Math.hypot(x - to[0], y - to[1]) < 60

  it('are rocked by the water, and never out of it', () => {
    const { ref } = show()
    run(1)
    const was = ref.current!.at()
    act(() => ref.current!.push(9, 12))
    expect(ref.current!.at()).toEqual({ x: was.x + 9, y: was.y + 12 })
    act(() => ref.current!.push(900, 900))
    run(0.1)
    expect(ref.current!.at().x).toBeLessThan(water.right)
    expect(ref.current!.at().y).toBeLessThan(water.bottom)
  })

  it('are there from the first paint, before any frame has run', () => {
    const { where } = show()
    expect(near(where(), [200, 400])).toBe(true)
    expect(seen.marks.length).toBeGreaterThan(40)
    expect(seen.marks.flatMap((m) => m.corners.flat()).every(Number.isFinite)).toBe(true)
  })

  it('swim by themselves', () => {
    show()
    const was = JSON.stringify(seen.marks)
    run(3)
    expect(JSON.stringify(seen.marks)).not.toBe(was)
    expect(seen.marks.flatMap((m) => m.corners.flat()).every(Number.isFinite)).toBe(true)
  })

  it('hold still when asked to, and are simply there when the amount changes', () => {
    const { where, change } = show({ still: true })
    expect(frames.size).toBe(0)
    change({ still: true, target: { x: 120, y: 500 } })
    expect(near(where(), [120, 500])).toBe(true)
    expect(frames.size).toBe(0)
    change({ still: false })
    expect(frames.size).toBe(1)
  })

  it('wear hats in December, and take them off without losing their place', () => {
    const { change, where } = show({ hats: true })
    run(1)
    const [was, dressed] = [where(), seen.marks.length]
    change({ hats: false })
    expect(seen.marks.length).toBe(dressed - 4)
    const { x, y } = where()
    expect(near(was, [x, y])).toBe(true)
  })

  it('answer a finger: true on one of them, false beside them', () => {
    const { ref } = show()
    run(0.5)
    expect(ref.current?.tap(200, 400)).toBe(true)
    expect(ref.current?.tap(20, 620)).toBe(false)
  })

  it('eat what comes down', () => {
    const { ref } = show()
    run(0.2)
    ref.current?.eat()
    run(0.3)
    const crumbs = () => seen.marks.filter((m) => m.style === '#D9A15B')
    expect(crumbs().length).toBeGreaterThan(2)
    run(10)
    expect(crumbs()).toHaveLength(0)
  })

  it('are scenery to a screen reader, and let the water have the finger', () => {
    const { container } = show()
    expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true')
    expect(container.firstElementChild).toHaveClass('pointer-events-none')
  })

  it('leave nothing running behind them', () => {
    const [on, off] = [vi.spyOn(document, 'addEventListener'), vi.spyOn(document, 'removeEventListener')]
    const { unmount } = show()
    run(0.5)
    const added = on.mock.calls.filter(([name]) => name === 'visibilitychange')
    unmount()
    expect(frames.size).toBe(0)
    expect(off.mock.calls.filter(([name]) => name === 'visibilitychange')).toEqual(added)
  })

  it('share one loop when both of you have chosen her', () => {
    show()
    show()
    run(0.1)
    expect(frames.size).toBe(1)
  })
})

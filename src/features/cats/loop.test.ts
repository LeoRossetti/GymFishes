import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { onFrame } from './loop'

let frames: Map<number, FrameRequestCallback>
let id = 0
let hidden = false
const tick = (now: number) => { const due = [...frames.values()]; frames.clear(); due.forEach((f) => f(now)) }

beforeEach(() => {
  frames = new Map()
  hidden = false
  vi.stubGlobal('requestAnimationFrame', (f: FrameRequestCallback) => { frames.set(++id, f); return id })
  vi.stubGlobal('cancelAnimationFrame', (n: number) => void frames.delete(n))
  vi.spyOn(performance, 'now').mockReturnValue(1000)
  vi.spyOn(document, 'hidden', 'get').mockImplementation(() => hidden)
})
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks() })
const show = (on: boolean) => { hidden = !on; document.dispatchEvent(new Event('visibilitychange')) }

describe('the one loop', () => {
  it('asks for one frame however many listen, and none once they are gone', () => {
    const [a, b] = [vi.fn(), vi.fn()]
    const stops = [onFrame(a), onFrame(b)]
    expect(frames.size).toBe(1)
    tick(1016)
    expect(a).toHaveBeenCalledWith(expect.closeTo(0.016, 5))
    expect(b).toHaveBeenCalledTimes(1)
    expect(frames.size).toBe(1)
    stops.forEach((stop) => stop())
    expect(frames.size).toBe(0)
  })

  it('sleeps while the page is hidden and does not leap ahead when it comes back', () => {
    const seen: number[] = []
    const stop = onFrame((dt) => seen.push(dt))
    tick(1016)
    show(false)
    expect(frames.size).toBe(0)
    vi.spyOn(performance, 'now').mockReturnValue(90_000)
    show(true)
    tick(90_016)
    expect(seen).toHaveLength(2)
    expect(seen[1]).toBeCloseTo(0.016)
    stop()
  })

  it('never hands over more than a twentieth of a second, and skips the extra frames of a fast screen', () => {
    const seen: number[] = []
    const stop = onFrame((dt) => seen.push(dt))
    tick(1500)
    tick(1508)
    tick(1517)
    expect(seen).toEqual([0.05, expect.closeTo(0.017, 5)])
    stop()
  })

  it('leaves no listener behind', () => {
    const [on, off] = [vi.spyOn(document, 'addEventListener'), vi.spyOn(document, 'removeEventListener')]
    onFrame(() => {})()
    expect(on).toHaveBeenCalledTimes(1)
    expect(off.mock.calls).toEqual(on.mock.calls)
  })
})

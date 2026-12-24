import { createRef } from 'react'
import { act, render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { reseed } from './math'
import { NinaEFred, type NinaHandle, type NinaProps } from './NinaEFred'

let frames: Map<number, FrameRequestCallback>
let id = 0
let now = 0
beforeEach(() => {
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
  const part = (name: string) => container.querySelector(`[data-set="${name}"]`)
  const where = (name: string) => part(name)?.getAttribute('transform') ?? ''
  return { container, ref, where, part, unmount, change: (now: Partial<NinaProps>) => rerender(ui(now)) }
}

describe('Nina and Fred in the water', () => {
  it('are there from the first paint, before any frame has run', () => {
    const { where, container } = show()
    expect(where('back')).toContain('200 400')
    expect(container.innerHTML).not.toMatch(/NaN|undefined/)
  })

  it('swim by themselves', () => {
    const { where, container } = show()
    const was = where('back')
    run(3)
    expect(where('back')).not.toBe(was)
    expect(where('front')).toBe(where('back'))
    expect(container.innerHTML).not.toMatch(/NaN|undefined/)
  })

  it('hold still when asked to, and are simply there when the amount changes', () => {
    const { where, change } = show({ still: true })
    expect(frames.size).toBe(0)
    change({ still: true, target: { x: 120, y: 500 } })
    expect(where('back')).toContain('120 500')
    expect(frames.size).toBe(0)
    change({ still: false })
    expect(frames.size).toBe(1)
  })

  it('wear hats in December, and take them off without losing their place', () => {
    const { container, change, where } = show({ hats: true })
    expect(container.querySelectorAll('[data-natal="gorro"]')).toHaveLength(2)
    run(1)
    const was = where('back')
    change({ hats: false })
    expect(container.querySelector('[data-natal="gorro"]')).toBeNull()
    expect(where('back')).toBe(was)
    run(1)
    expect(where('back')).not.toBe(was)
  })

  it('answer a finger: true on one of them, false beside them', () => {
    const { ref } = show()
    run(0.5)
    expect(ref.current?.tap(200, 400)).toBe(true)
    expect(ref.current?.tap(20, 620)).toBe(false)
  })

  it('eat what comes down', () => {
    const { ref, container } = show()
    run(0.2)
    ref.current?.eat()
    run(0.3)
    const crumbs = () => [...container.querySelectorAll('[data-crumb]')].filter((c) => c.getAttribute('opacity') !== '0.00' && c.getAttribute('opacity') !== '0')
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

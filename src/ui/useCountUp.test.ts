import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import { animate } from 'motion'
import { onPour, pour } from '@/features/world/pour'
import { useCountUp } from './useCountUp'

vi.mock('motion', () => ({ animate: vi.fn(() => ({ stop: vi.fn() })) }))

beforeEach(() => {
  vi.stubGlobal('matchMedia', () => ({ matches: false }))
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.mocked(animate).mockClear()
})

it('a retarget mid-count starts from the number on screen, not the previous target', () => {
  const { rerender } = renderHook(({ v }) => useCountUp(v, 0), { initialProps: { v: 250 } })
  const first = vi.mocked(animate).mock.calls[0]
  expect(first?.[0]).toBe(0)
  expect(first?.[1]).toBe(250)
  const opts = first?.[2] as { onUpdate: (v: number) => void }
  act(() => opts.onUpdate(120))
  rerender({ v: 500 })
  const second = vi.mocked(animate).mock.calls[1]
  expect(second?.[0]).toBe(120)
  expect(second?.[1]).toBe(500)
})

it('counts over a full second, easing out', () => {
  renderHook(() => useCountUp(500, 0))
  const opts = vi.mocked(animate).mock.calls[0]?.[2] as unknown as { duration: number; ease: number[] }
  expect(opts.duration).toBe(1)
  expect(opts.ease).toEqual([0.23, 1, 0.32, 1])
})

it('runs for as long as the water does', () => {
  const off = onPour(() => ({ lands: 0, runs: 2 }))
  pour(2000)
  renderHook(() => useCountUp(2000, 0))
  const opts = vi.mocked(animate).mock.calls[0]?.[2] as unknown as { duration: number; ease: number[] }
  expect(opts.duration).toBeCloseTo(2.25, 1)
  // evenly, as the water falls: not nearly all of it in the first moment
  expect(opts.ease).toEqual([0.3, 0.55, 0.45, 1])
  off()
})

it('snaps while it must stay still, and does not count what it missed afterwards', () => {
  const { result, rerender } = renderHook(({ v, still }) => useCountUp(v, v, still), { initialProps: { v: 250, still: true } })
  rerender({ v: 900, still: true })
  expect(result.current).toBe(900)
  rerender({ v: 900, still: false })
  expect(result.current).toBe(900)
  expect(animate).not.toHaveBeenCalled()
})

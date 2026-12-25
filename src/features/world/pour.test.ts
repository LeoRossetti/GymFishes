import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { alongPour, onPour, pour, useLanded } from './pour'

/** A river in which whatever is poured lands after half a second. */
const river = (runs = 0.6) => onPour(() => ({ lands: 500, runs }))

describe('the day waits for the water', () => {
  let off: () => void
  beforeEach(() => {
    vi.useFakeTimers()
    off = river()
    // each test has a clock of its own, and the last water of the one before must be behind it
    pour(1)
    vi.advanceTimersByTime(5000)
  })
  afterEach(() => {
    off()
    vi.useRealTimers()
  })
  const day = (first: string) => renderHook(({ v }) => useLanded(v), { initialProps: { v: first } })

  it('and changes when it lands', () => {
    const { result, rerender } = day('300 ml')
    expect(pour(200)).toBe(true)
    rerender({ v: '500 ml' })
    expect(result.current).toBe('300 ml')
    act(() => void vi.advanceTimersByTime(480))
    expect(result.current).toBe('300 ml')
    act(() => void vi.advanceTimersByTime(40))
    expect(result.current).toBe('500 ml')
  })

  it('changes at once when nothing falls', () => {
    const { result, rerender } = day('300 ml')
    rerender({ v: '500 ml' })
    expect(result.current).toBe('500 ml')
    off()
    expect(pour(200)).toBe(false)
    rerender({ v: '700 ml' })
    expect(result.current).toBe('700 ml')
  })

  it('with a second register on top of the first, both arrive', () => {
    const { result, rerender } = day('0')
    pour(200)
    rerender({ v: '200 ml' })
    act(() => void vi.advanceTimersByTime(300))
    pour(500)
    rerender({ v: '700 ml' })
    act(() => void vi.advanceTimersByTime(300))
    expect(result.current).toBe('0')
    act(() => void vi.advanceTimersByTime(250))
    expect(result.current).toBe('700 ml')
  })

  it('is not held up by water that landed long ago', () => {
    const { result, rerender } = day('0')
    pour(200)
    act(() => void vi.advanceTimersByTime(3000))
    rerender({ v: '200 ml' })
    expect(result.current).toBe('200 ml')
  })

  it('a screen opened while it falls shows the day as it is', () => {
    pour(200)
    expect(day('200 ml').result.current).toBe('200 ml')
  })
})

describe('what runs along with the water', () => {
  beforeEach(() => void vi.useFakeTimers())
  afterEach(() => void vi.useRealTimers())

  it('takes as long as a big pour, and no longer when it starts late', () => {
    const off = river(2)
    pour(2000)
    vi.advanceTimersByTime(500)
    expect(alongPour()?.seconds).toBeCloseTo(2.25)
    vi.advanceTimersByTime(1000)
    expect(alongPour()?.seconds).toBeCloseTo(1.25)
    vi.advanceTimersByTime(1000)
    expect(alongPour()).toBeNull()
    off()
  })

  it('keeps its own pace with a small one', () => {
    const off = river()
    pour(200)
    vi.advanceTimersByTime(500)
    expect(alongPour()).toBeNull()
    off()
  })
})

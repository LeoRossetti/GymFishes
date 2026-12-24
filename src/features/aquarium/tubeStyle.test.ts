import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import { TUBE_STYLE_KEY, readTubeStyle, sceneryOn, storeTubeStyle, subscribeScenery } from './tubeStyle'
import { useTubeStyle } from './useTubeStyle'

describe('tube style storage', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    storeTubeStyle('cenario') // a write that lands clears the pick kept in memory
    localStorage.clear()
  })

  it('defaults to Com cenário with nothing stored', () => {
    expect(readTubeStyle()).toBe('cenario')
  })

  it('defaults to Com cenário on an unknown value', () => {
    localStorage.setItem(TUBE_STYLE_KEY, 'xyz')
    expect(readTubeStyle()).toBe('cenario')
  })

  it('defaults to Com cenário when storage is blocked', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    expect(readTubeStyle()).toBe('cenario')
  })

  it('reads a stored Só água', () => {
    localStorage.setItem(TUBE_STYLE_KEY, 'agua')
    expect(readTubeStyle()).toBe('agua')
  })

  it('stores the pick, and does not throw when storage is blocked', () => {
    storeTubeStyle('agua')
    expect(localStorage.getItem(TUBE_STYLE_KEY)).toBe('agua')
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    expect(() => storeTubeStyle('cenario')).not.toThrow()
  })

  it('keeps a pick that storage refused for the rest of the session', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    storeTubeStyle('agua')
    expect(readTubeStyle()).toBe('agua')
  })

  it('says whether the scenery shows, and tells whoever listens when that changes', () => {
    const heard = vi.fn()
    const stop = subscribeScenery(heard)
    expect(sceneryOn()).toBe(true)
    storeTubeStyle('agua')
    expect(sceneryOn()).toBe(false)
    expect(heard).toHaveBeenCalledTimes(1)
    stop()
    storeTubeStyle('cenario')
    expect(heard).toHaveBeenCalledTimes(1)
  })

  it('every component that shows it follows the same pick', () => {
    const here = renderHook(() => useTubeStyle())
    const there = renderHook(() => useTubeStyle())
    act(() => here.result.current.setStyle('agua'))
    expect(there.result.current.style).toBe('agua')
  })
})

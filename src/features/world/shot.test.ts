import { renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { clearShot, currentShot, emitTap, feed, liftNow, onFeed, onLift, scrollNow, setLift, setScroll, subscribeShot, useShot, useWorldTap, type Shot } from './shot'

const hoje: Shot = {
  biome: 'rio',
  top: 150,
  bottom: 700,
  fullMl: 2000,
  cast: [{ key: 'me', fish: 'tambaqui', ml: 1250 }],
}

afterEach(clearShot)

describe('useShot', () => {
  it('tells the world what the screen wants to see', () => {
    renderHook(() => useShot(hoje))
    expect(currentShot()).toEqual(hoje)
  })

  it('stays quiet when a render asks for the same thing again', () => {
    const heard = vi.fn()
    const { rerender } = renderHook(() => useShot({ ...hoje, cast: [...hoje.cast] }))
    const stop = subscribeShot(heard)
    rerender()
    expect(heard).not.toHaveBeenCalled()
    stop()
  })

  it('announces a change', () => {
    const heard = vi.fn()
    const { rerender } = renderHook(({ ml }) => useShot({ ...hoje, cast: [{ key: 'me', fish: 'tambaqui', ml }] }), {
      initialProps: { ml: 1250 },
    })
    const stop = subscribeShot(heard)
    rerender({ ml: 1500 })
    expect(heard).toHaveBeenCalledTimes(1)
    expect(currentShot()?.cast[0]?.ml).toBe(1500)
    stop()
  })

  it('keeps the last view until the next screen has been measured', () => {
    renderHook(() => useShot(hoje)).unmount()
    const next = renderHook(({ bottom }) => useShot({ ...hoje, top: bottom < 0 ? 0 : 90, bottom }), { initialProps: { bottom: -1 } })
    expect(currentShot()).toEqual(hoje)
    next.rerender({ bottom: 500 })
    expect(currentShot()).toMatchObject({ top: 90, bottom: 500 })
  })

  it('keeps the last view when a screen leaves, so the next one can glide from it', () => {
    renderHook(() => useShot(hoje)).unmount()
    expect(currentShot()).toEqual(hoje)
  })
})

describe('a sheet over a screen', () => {
  const sheet: Shot = { ...hoje, bottom: 400 }

  it('holds the water while it is open, whatever the screen below does, and gives it back', () => {
    const screen = renderHook(({ ml }) => useShot({ ...hoje, cast: [{ key: 'me', fish: 'tambaqui', ml }] }), {
      initialProps: { ml: 1250 },
    })
    const over = renderHook(() => useShot(sheet))
    screen.rerender({ ml: 1500 })
    expect(currentShot()).toEqual(sheet)
    over.unmount()
    expect(currentShot()?.cast[0]?.ml).toBe(1500)
  })

  it('stays when the screen below is the one that leaves', () => {
    const screen = renderHook(() => useShot(hoje))
    renderHook(() => useShot(sheet))
    screen.unmount()
    expect(currentShot()).toEqual(sheet)
  })
})

describe('taps and food', () => {
  it('hands a tap on a fish to the screen, and stops when the screen leaves', () => {
    const tapped = vi.fn()
    const { unmount } = renderHook(() => useWorldTap(tapped))
    emitTap('me', 10, 20)
    expect(tapped).toHaveBeenCalledWith('me', 10, 20)
    unmount()
    emitTap(null, 1, 2)
    expect(tapped).toHaveBeenCalledTimes(1)
  })

  it('tells the world whom to feed', () => {
    const eats = vi.fn()
    const stop = onFeed(eats)
    feed('me')
    expect(eats).toHaveBeenCalledWith('me')
    stop()
    feed('me')
    expect(eats).toHaveBeenCalledTimes(1)
  })
})

describe('setScroll', () => {
  const aquario = (scroll: number): Shot => ({ biome: 'rio', top: 90, bottom: 700, fullMl: 2000, cast: [], scroll })

  it('moves the panorama without a render, and nothing at all elsewhere', () => {
    const { rerender } = renderHook(({ scroll }) => useShot(aquario(scroll)), { initialProps: { scroll: 0 } })
    const heard = vi.fn()
    const off = subscribeShot(heard)
    setScroll(120)
    expect(scrollNow()).toBe(120)
    expect(heard).not.toHaveBeenCalled()
    rerender({ scroll: 0 })
    expect(scrollNow()).toBe(120)
    rerender({ scroll: 1400 })
    expect(scrollNow()).toBe(1400)
    off()
  })

  it('means nothing to a screen that stands still', () => {
    renderHook(() => useShot({ biome: 'mar', top: 90, bottom: 700, fullMl: 2000, cast: [] }))
    setScroll(300)
    expect(scrollNow()).toBeUndefined()
  })
})

describe('setLift', () => {
  it('pulls the ground up without a render, for the shot it belongs to and a sheet over it, and nobody else', () => {
    renderHook(() => useShot(hoje))
    const [news, pulled] = [vi.fn(), vi.fn()]
    const off = [subscribeShot(news), onLift(pulled)]
    expect(liftNow()).toBeNull()
    setLift('shore', 120, hoje.bottom)
    expect(liftNow()).toBe(120)
    expect(news).not.toHaveBeenCalled()
    expect(pulled).toHaveBeenCalledTimes(1)
    const sheet = renderHook(() => useShot({ ...hoje, cast: [] }))
    expect(liftNow()).toBe(120)
    sheet.unmount()
    const party = renderHook(() => useShot({ ...hoje, bottom: 400 }))
    expect(liftNow()).toBeNull()
    party.unmount()
    expect(liftNow()).toBe(120)
    setLift('shore', null)
    expect(liftNow()).toBeNull()
    off.forEach((f) => f())
  })

  it('a sheet rising over a shore that is up takes over where it is higher, and gives it back', () => {
    renderHook(() => useShot(hoje))
    setLift('shore', 90, hoje.bottom)
    const seen = [0, 60, 200, 60].map((px) => (setLift('sheet', px, hoje.bottom), liftNow()))
    expect(seen).toEqual([90, 90, 200, 90])
    setLift('sheet', null)
    expect(liftNow()).toBe(90)
  })
})

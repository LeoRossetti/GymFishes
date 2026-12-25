import { act, fireEvent, render, renderHook, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { clearShot, useShot, useWorldTap, type Shot } from './shot'
import { World } from './World'

const hoje: Shot = {
  biome: 'rio',
  top: 150,
  bottom: 700,
  fullMl: 2000,
  cast: [
    { key: 'me', fish: 'tambaqui', ml: 1250 },
    { key: 'ana', fish: 'betta', ml: 1500 },
  ],
}

afterEach(clearShot)

describe('World without WebGL', () => {
  it('shows who swims, the one who drank more higher', () => {
    const { container } = render(<World />)
    act(() => void renderHook(() => useShot(hoje)))
    const top = (key: string) => Number.parseFloat(container.querySelector<HTMLElement>(`[data-swimmer="${key}"]`)?.style.top ?? 'NaN')
    expect(container.querySelector('[data-swimmer="me"] [data-fish="tambaqui"]')).not.toBeNull()
    expect(top('ana')).toBeLessThan(top('me'))
  })

  it('is scenery to a screen reader', () => {
    const { container } = render(<World />)
    expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true')
  })

  it('shows where Nina would land as her own picture once more, over or under her', async () => {
    const off = async (ml: number) => {
      const { container, unmount } = render(<World />)
      act(() => void renderHook(() => useShot({ ...hoje, scale: true, cast: [{ key: 'me', fish: 'nina', ml: 1000 }, { key: 'pouso', fish: 'nina', ml, ghost: 'me' }] })))
      // her file is loaded for real here, which takes a busy computer more than a second
      await waitFor(() => expect(container.querySelectorAll('[data-fish="nina"]')).toHaveLength(1), { timeout: 4500 })
      const y = parseFloat(container.querySelector<HTMLElement>('[data-swimmer="me"] [data-copy]')!.style.getPropertyValue('--off'))
      unmount()
      return y
    }
    expect(await off(1500)).toBeLessThan(-60)
    expect(await off(500)).toBeGreaterThan(60)
  })

  it('has Nina on the screen at the glass, wherever the panorama stands, and the same Nina once she is worn', async () => {
    const { container } = render(<World />)
    const view = (o: Partial<Shot>, key = 'nina') => ({ ...hoje, scroll: 900, cast: [{ key, fish: 'nina', ml: null, tank: { left: 900, right: 1293, lift: 68 }, ...o.cast?.[0] }] }) as Shot
    const { rerender } = renderHook((shot: Shot) => useShot(shot), { initialProps: view({}) })
    const own = () => container.querySelector<HTMLElement>('[data-swimmer]')!
    const across = () => Number.parseFloat(own().style.left) + Number(/translateX\((-?[\d.]+)px/.exec(own().parentElement!.style.transform)?.[1] ?? 0)
    expect(across()).toBe(0)
    act(() => rerender(view({ cast: [{ key: 'nina', fish: 'nina', ml: 1000, size: 250 }] })))
    expect(across()).toBe(0)
    const before = own()
    act(() => rerender(view({}, 'me')))
    expect(own()).toBe(before)
    expect(own().dataset.swimmer).toBe('me')
  })

  it('says whose each fish is, beside a thermometer', () => {
    const named = { ...hoje, scale: true, cast: [
      { ...hoje.cast[0]!, name: 'Você', accent: 'blue' },
      { ...hoje.cast[1]!, name: 'Ana', accent: 'pink' },
      { key: 'neon', fish: 'neon', ml: 300 },
      { key: 'pouso', fish: 'tambaqui', ml: 1900, name: 'Você', accent: 'blue', ghost: 'me' },
    ] } satisfies Shot
    const { container } = render(<World />)
    const names = () => [...container.querySelectorAll('[data-tag]')].map((t) => t.textContent)
    act(() => void renderHook(() => useShot(named)))
    expect(names()).toEqual(['Você', 'Ana'])
    act(() => void renderHook(() => useShot({ ...named, scale: undefined, scroll: 0 })))
    expect(names()).toEqual([])
  })

  it('has a thermometer where a screen asks for it', () => {
    const { container } = render(<World />)
    act(() => void renderHook(() => useShot(hoje)))
    expect(container.querySelector('[data-label]')).toBeNull()
    act(() => void renderHook(() => useShot({ ...hoje, scale: true })))
    expect(container.querySelectorAll('[data-label]').length).toBeGreaterThan(2)
  })

  it('takes the size a screen gives, nose to tail', () => {
    const { container } = render(<World />)
    act(() => void renderHook(() => useShot({ ...hoje, cast: [{ key: 'me', fish: 'tambaqui', ml: 1000, size: 260 }] })))
    expect(Number(container.querySelector('[data-fish="tambaqui"]')?.getAttribute('width'))).toBeGreaterThan(260)
  })

  it('still says whose fish a finger is on', () => {
    const heard = vi.fn()
    const { container } = render(<World />)
    act(() => {
      renderHook(() => useShot(hoje))
      renderHook(() => useWorldTap(heard))
    })
    const me = container.querySelector('[data-swimmer="me"]')!
    me.getBoundingClientRect = () => new DOMRect(100, 300, 150, 90)
    const tap = (x: number, y: number) => {
      for (const type of ['pointerdown', 'pointerup']) {
        const e = new MouseEvent(type, { bubbles: true, clientX: x, clientY: y })
        Object.defineProperty(e, 'isPrimary', { value: true })
        fireEvent(document.body, e)
      }
    }
    tap(160, 340)
    expect(heard).toHaveBeenLastCalledWith('me', 160, 340)
    tap(20, 500)
    expect(heard).toHaveBeenLastCalledWith(null, 20, 500)
  })
})

import { act, fireEvent, render, renderHook } from '@testing-library/react'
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

import { act, render, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { clearShot, useShot, type Shot } from './shot'
import { World } from './World'
import { depthY } from './depth'

const hoje: Shot = {
  biome: 'rio',
  top: 150,
  bottom: 700,
  floorMl: 2000,
  cast: [
    { key: 'me', fish: 'tambaqui', ml: 1250 },
    { key: 'ana', fish: 'betta', ml: 1500 },
  ],
}

afterEach(clearShot)

describe('depthY', () => {
  it('puts nothing drunk under the surface and the full scale on the floor', () => {
    expect(depthY(0, hoje)).toBe(150)
    expect(depthY(2000, hoje)).toBe(700)
    expect(depthY(1000, hoje)).toBe(425)
  })

  it('stays in the water whatever the number', () => {
    expect(depthY(9000, hoje)).toBe(700)
    expect(depthY(100, { ...hoje, floorMl: 0 })).toBe(150)
  })
})

describe('World without WebGL', () => {
  it('shows who swims, the one who drank more deeper', () => {
    const { container } = render(<World />)
    act(() => void renderHook(() => useShot(hoje)))
    const top = (key: string) => Number.parseFloat(container.querySelector<HTMLElement>(`[data-swimmer="${key}"]`)?.style.top ?? 'NaN')
    expect(container.querySelector('[data-swimmer="me"] [data-fish="tambaqui"]')).not.toBeNull()
    expect(top('ana')).toBeGreaterThan(top('me'))
  })

  it('is scenery to a screen reader', () => {
    const { container } = render(<World />)
    expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true')
  })
})

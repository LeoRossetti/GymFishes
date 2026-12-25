import { act, fireEvent, render, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Host } from './engine'
import { clearShot, useShot, type Shot } from './shot'
import { World } from './World'

const engine = vi.hoisted(() => ({ host: null as unknown }))
vi.mock('./engine', () => ({
  startWater: async (_canvas: HTMLCanvasElement, host: Host) => {
    engine.host = host
    return { tap: () => null, hold() {}, stop() {} }
  },
}))

const hoje: Shot = { biome: 'rio', top: 150, bottom: 700, fullMl: 2000, scale: true, cast: [{ key: 'me', fish: 'tambaqui', ml: 1250, name: 'Você', accent: 'blue' }] }

beforeEach(() => vi.stubGlobal('WebGL2RenderingContext', class {}))
afterEach(() => {
  vi.unstubAllGlobals()
  clearShot()
})

async function living() {
  const { container } = render(<World />)
  act(() => void renderHook(() => useShot(hoje)))
  await act(async () => vi.waitFor(() => expect(engine.host).not.toBeNull()))
  const host = engine.host as Host
  engine.host = null
  return { root: container.firstElementChild as HTMLElement, canvas: container.querySelector('canvas')!, host }
}

describe('World with the living water', () => {
  it('keeps the still picture under the canvas until that is all there: never a dark river', async () => {
    const { root, canvas, host } = await living()
    const still = () => root.querySelector('[data-fish="tambaqui"]')
    expect(still()).not.toBeNull()
    act(() => host.living())
    expect(canvas.style.opacity).toBe('1')
    expect(still()).not.toBeNull()
    fireEvent.transitionEnd(canvas)
    expect(still()).toBeNull()
    // the graphics go and come back
    fireEvent(canvas, new Event('webglcontextlost', { cancelable: true }))
    expect(still()).not.toBeNull()
    act(() => host.living())
    expect(still()).not.toBeNull()
  })
})

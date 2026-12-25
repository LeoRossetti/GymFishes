import { act, fireEvent, render, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Host } from './engine'
import { clearShot, onView, useShot, viewNow, type Shot } from './shot'
import { squeezeOf } from './squeeze'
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

  it('says where the camera is, for whoever lies on the bed', async () => {
    const { host } = await living()
    act(() => host.living())
    const heard = vi.fn()
    const off = onView(heard)
    host.moved(250, [], null)
    expect(viewNow()).toBe(250)
    host.moved(250, [], null)
    expect(heard).toHaveBeenCalledTimes(1)
    off()
  })

  it('lets go of the scale only once it is back in its place: it does not glide after the shore', async () => {
    const { root, host } = await living()
    act(() => host.living())
    const zero = () => root.querySelector<HTMLElement>('[data-label="0"]')!.style.transform
    const rest = zero()
    host.moved(0, [], squeezeOf(hoje, 180))
    expect(root).toHaveAttribute('data-pulled')
    expect(zero()).not.toBe(rest)
    host.moved(0, [], null)
    expect(zero()).toBe(rest)
    expect(root).toHaveAttribute('data-pulled')
    host.moved(0, [], null)
    expect(root).not.toHaveAttribute('data-pulled')
  })
})

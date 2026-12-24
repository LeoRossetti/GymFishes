// Reduced motion is read once for the whole page, so it has a file to itself.
import { act, render, renderHook, waitFor } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { useShot } from './shot'
import { World } from './World'

it('has the name under Nina once she is there, though nothing moves and her file came late', async () => {
  vi.stubGlobal('matchMedia', (media: string) => ({ matches: media.includes('reduce'), media, addEventListener: () => {}, removeEventListener: () => {}, addListener: () => {}, removeListener: () => {} }))
  const { container } = render(<World />)
  act(() => void renderHook(() => useShot({ biome: 'rio', top: 150, bottom: 700, fullMl: 2000, scale: true, cast: [{ key: 'me', fish: 'nina', ml: 1000, name: 'Você', accent: 'blue' }] })))
  const tag = () => container.querySelector<HTMLElement>('[data-tag="me"]')!.style.opacity
  expect(tag()).toBe('0')
  // her file is loaded for real here, which takes a busy computer more than a second
  await waitFor(() => expect(tag()).toBe('1'), { timeout: 4500 })
})

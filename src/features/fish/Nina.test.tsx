import { render, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { Fish } from './Fish'

const paths = (el: HTMLElement) => el.querySelectorAll('path').length

describe('Nina among the fish', () => {
  it('holds her place from the start and then shows the cat, not a stand-in', async () => {
    const { container } = render(<Fish variant="nina" size={56} />)
    const place = container.querySelector('[data-fish="nina"]')
    expect(place).toHaveAttribute('width', '56')
    expect(place).toHaveAttribute('height', '35')
    // her drawing is a file of its own, slow to arrive when the whole suite runs at once
    await waitFor(() => expect(paths(container)).toBeGreaterThan(40), { timeout: 4000 })
    expect(container.querySelectorAll('[data-fish="nina"]')).toHaveLength(1)
    expect(container.querySelector('[data-fish="nina"]')).toHaveAttribute('width', '56')
  })

  it('leaves the place empty when her drawing cannot be fetched', async () => {
    vi.resetModules()
    vi.doMock('@/features/cats/NinaStill', () => {
      throw new Error('offline')
    })
    const fresh = await import('./Nina')
    const { container } = render(<fresh.Nina size={56} state="still" />)
    await new Promise((done) => setTimeout(done, 50))
    expect(container.querySelector('[data-fish="nina"]')).toHaveAttribute('width', '56')
    expect(paths(container)).toBe(0)
    vi.doUnmock('@/features/cats/NinaStill')
  })
})

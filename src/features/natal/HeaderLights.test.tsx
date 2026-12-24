import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { ScreenHeader } from '@/ui/ScreenHeader'
import { pinToday } from './natal.fixture'

afterEach(() => void vi.useRealTimers())

describe('the lights over a tab title', () => {
  it('hang in the header in December, out of the way of touch and of screen readers', () => {
    pinToday('natal')
    render(<ScreenHeader title="Ranking" />)
    const box = screen.getByRole('banner').querySelector('[data-natal="luzes"]')?.parentElement
    expect(box).toHaveClass('absolute', 'pointer-events-none')
    expect(box).toHaveAttribute('aria-hidden', 'true')
    expect(screen.getByRole('heading', { level: 1, name: 'Ranking' })).toBeInTheDocument()
  })

  it('are gone in January', () => {
    pinToday('janeiro')
    render(<ScreenHeader title="Ranking" />)
    expect(screen.getByRole('banner').querySelector('[data-natal]')).toBeNull()
  })
})

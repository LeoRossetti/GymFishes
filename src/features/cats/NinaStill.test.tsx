import { render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { pinToday } from '@/features/natal/natal.fixture'
import { NinaStill } from './NinaStill'

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals() })

describe('the pair as a picture', () => {
  it('fits the box every fish has, and is scenery to a screen reader', () => {
    const { container } = render(<NinaStill size={56} />)
    const svg = container.querySelector('svg')
    expect(svg).toHaveAttribute('width', '56')
    expect(svg).toHaveAttribute('height', '35')
    expect(svg).toHaveAttribute('aria-hidden', 'true')
    expect(svg).toHaveAttribute('data-fish', 'nina')
    expect(container.querySelector('[data-set="fred"]')).not.toBeNull()
    expect(container.innerHTML).not.toMatch(/NaN|undefined/)
  })

  it('asks for no frame', () => {
    const raf = vi.fn()
    vi.stubGlobal('requestAnimationFrame', raf)
    render(<NinaStill />)
    expect(raf).not.toHaveBeenCalled()
  })

  it('is one dark shape while she is locked', () => {
    const { container } = render(<NinaStill state="locked" />)
    expect(container.querySelector('svg')).toHaveClass('fish-locked')
  })

  it('has hats in December only', () => {
    pinToday('natal')
    expect(render(<NinaStill />).container.querySelectorAll('[data-natal="gorro"]')).toHaveLength(2)
    pinToday('janeiro')
    expect(render(<NinaStill />).container.querySelector('[data-natal="gorro"]')).toBeNull()
  })

  it('does not mix up two of them on one page', () => {
    const { container } = render(<><NinaStill /><NinaStill /></>)
    const ids = [...container.querySelectorAll('clipPath')].map((c) => c.id)
    expect(new Set(ids).size).toBe(ids.length)
  })
})

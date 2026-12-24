import { afterEach, describe, expect, it, vi } from 'vitest'
import { render } from '@testing-library/react'
import { HeaderLights } from './HeaderLights'
import { pinToday } from './natal.fixture'

afterEach(() => void vi.useRealTimers())

describe('the lights along the top edge', () => {
  it('hang in a strip of their own in December, out of the way of touch and of screen readers', () => {
    pinToday('natal')
    const { container } = render(<HeaderLights />)
    const strip = container.firstElementChild
    expect(strip).toHaveClass('shrink-0', 'pointer-events-none')
    expect(strip).toHaveAttribute('aria-hidden', 'true')
    expect(strip?.querySelector('[data-natal="luzes"]')).not.toBeNull()
  })

  it('leave no gap in January', () => {
    pinToday('janeiro')
    expect(render(<HeaderLights />).container).toBeEmptyDOMElement()
  })
})

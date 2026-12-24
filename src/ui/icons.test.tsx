import { describe, expect, it } from 'vitest'
import { render } from '@testing-library/react'
import { Backspace, Calendar, Camera, Check, ChevronLeft, ChevronUp, Clear, Clock, Close, Drop, FishIcon, Flame, Glass, Keys, Minus, Note, Plus, Trophy } from './icons'

const ALL = { Drop, Trophy, Calendar, FishIcon, Plus, Minus, Flame, Camera, Note, Clock, Check, Close, Clear, ChevronUp, ChevronLeft, Backspace, Keys, Glass }

describe('icons', () => {
  it('every icon is a hidden svg sized by the size prop, drawn in currentColor', () => {
    for (const [name, Icon] of Object.entries(ALL)) {
      const { container, unmount } = render(<Icon size={18} />)
      const svg = container.querySelector('svg')
      expect(svg, name).toHaveAttribute('aria-hidden', 'true')
      expect(svg, name).toHaveAttribute('width', '18')
      expect(svg, name).toHaveAttribute('height', '18')
      expect(svg, name).toHaveAttribute('viewBox', '0 0 24 24')
      expect(svg?.getAttribute('data-icon'), name).toBeTruthy()
      unmount()
    }
  })

  it('defaults to 24px', () => {
    const { container } = render(<Drop />)
    expect(container.querySelector('svg')).toHaveAttribute('width', '24')
  })

  it('the four tab icons are outlines until their tab is open, then solid', () => {
    for (const [name, Icon] of Object.entries({ Drop, Trophy, Calendar, FishIcon })) {
      const { container, rerender } = render(<Icon />)
      const shape = () => container.querySelector('svg > :first-child')
      expect(shape(), name).toHaveAttribute('fill', 'none')
      rerender(<Icon filled />)
      expect(shape(), name).toHaveAttribute('fill', 'currentColor')
    }
  })

  it('what is drawn inside a tab icon is cut out of the solid one', () => {
    const cut = 'var(--color-bg)'
    const drop = render(<Drop filled />)
    expect(drop.container.querySelectorAll('path')[1]).toHaveAttribute('stroke', cut)
    const calendar = render(<Calendar filled />)
    expect(calendar.container.querySelector('path')).toHaveAttribute('stroke', cut)
    const fish = render(<FishIcon filled />)
    expect(fish.container.querySelector('circle')).toHaveAttribute('fill', cut)
    fish.rerender(<FishIcon />)
    expect(fish.container.querySelector('circle')).toHaveAttribute('fill', 'currentColor')
  })

  it('stroke-only icons ignore the filled prop', () => {
    const strokeIcons = [Plus, Camera, Note, Clock, Check, Close]
    for (const Icon of strokeIcons) {
      const hollow = render(<Icon />)
      const solid = render(<Icon filled />)
      expect(hollow.container.innerHTML).toBe(solid.container.innerHTML)
      expect(solid.container.querySelector('svg')).not.toHaveAttribute('filled')
      hollow.unmount()
      solid.unmount()
    }
  })

  it('the flame is always solid', () => {
    const { container } = render(<Flame />)
    expect(container.querySelector('path')).toHaveAttribute('fill', 'currentColor')
  })

  it('passes stroke width through for heavier active states', () => {
    const { container } = render(<Plus strokeWidth={2.6} />)
    expect(container.querySelector('svg')).toHaveAttribute('stroke-width', '2.6')
  })
})

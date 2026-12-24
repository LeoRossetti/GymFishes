import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { TabBar } from '@/app/TabBar'
import { pinToday } from './natal.fixture'

const renderBar = (onRegister = vi.fn()) =>
  render(
    <MemoryRouter initialEntries={['/hoje']}>
      <TabBar onRegister={onRegister} />
    </MemoryRouter>,
  )
const snow = () => [...screen.getByRole('navigation', { name: 'Abas' }).querySelectorAll('[data-natal="neve"]')]

afterEach(() => void vi.useRealTimers())

describe('the snow on the tab bar', () => {
  it('lies on the bar and on the round button in December, and lets every touch through', async () => {
    pinToday('natal')
    const onRegister = vi.fn()
    renderBar(onRegister)
    const button = screen.getByRole('button', { name: 'Registrar água' })
    expect(snow()).toHaveLength(2)
    expect(button).toContainElement(snow()[1] as unknown as SVGElement)
    for (const el of snow()) {
      expect(el).toHaveClass('pointer-events-none', 'absolute')
      expect(el).toHaveAttribute('aria-hidden', 'true')
    }
    await userEvent.click(button)
    expect(onRegister).toHaveBeenCalledOnce()
  })

  it('has melted in January', () => {
    pinToday('janeiro')
    renderBar()
    expect(snow()).toEqual([])
  })
})

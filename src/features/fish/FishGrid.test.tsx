import { describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { FISH_IDS, type FishId } from './catalog'
import { FishGrid } from './FishGrid'

const unlocked: ReadonlySet<FishId> = new Set<FishId>(['guppy', 'betta', 'goldfish', 'neon', 'pufferfish'])

describe('FishGrid', () => {
  it('lists every fish by name, marking the selected one', () => {
    render(<FishGrid variants={FISH_IDS} unlocked={unlocked} selected="betta" onSelect={vi.fn()} />)
    expect(screen.getAllByRole('listitem')).toHaveLength(22)
    expect(screen.getByRole('button', { name: 'Betta' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Guppy' })).toHaveAttribute('aria-pressed', 'false')
  })

  it('locked fish are silhouettes with their condition and cannot be picked', () => {
    render(<FishGrid variants={FISH_IDS} unlocked={unlocked} selected={null} onSelect={vi.fn()} />)
    const shark = screen.getByRole('button', { name: 'Tubarão' })
    expect(shark).toHaveAttribute('aria-disabled', 'true')
    expect(shark).toHaveTextContent('150 L acumulados')
    expect(shark.querySelector('svg')).toHaveAttribute('data-state', 'locked')
    expect(screen.getByRole('button', { name: 'Baiacu' })).toBeEnabled()
  })

  it('a locked mystery shows "?" and how to earn it, and no trace of its name', () => {
    render(<FishGrid variants={FISH_IDS} unlocked={unlocked} selected={null} onSelect={vi.fn()} />)
    const mysteries = screen.getAllByRole('button', { name: '?' })
    expect(mysteries.map((card) => card.textContent)).toEqual([
      '?2 dias com registro',
      '?6 registros',
      '?4 L acumulados',
      '?100 dias com registro',
    ])
    expect(screen.queryByRole('button', { name: /Coridora|Colisa|Cascudo|Nina/ })).toBeNull()
  })

  it('an earned mystery has its name', () => {
    render(<FishGrid variants={['colisa']} unlocked={new Set<FishId>(['colisa'])} selected={null} onSelect={vi.fn()} />)
    expect(screen.getByRole('button', { name: 'Colisa' })).toBeEnabled()
  })

  it('picking an unlocked fish reports its id', async () => {
    const onSelect = vi.fn()
    render(<FishGrid variants={FISH_IDS} unlocked={unlocked} selected={null} onSelect={onSelect} />)
    await userEvent.click(screen.getByRole('button', { name: 'Baiacu' }))
    expect(onSelect).toHaveBeenCalledWith('pufferfish')
  })

  it('clicking a locked fish does not report a pick', async () => {
    const onSelect = vi.fn()
    render(<FishGrid variants={FISH_IDS} unlocked={unlocked} selected={null} onSelect={onSelect} />)
    await userEvent.click(screen.getByRole('button', { name: 'Tubarão' }))
    expect(onSelect).not.toHaveBeenCalled()
  })

  it('the 5-day fish is the tucunaré; the fish M10 dropped are gone', () => {
    render(<FishGrid variants={FISH_IDS} unlocked={unlocked} selected={null} onSelect={vi.fn()} />)
    expect(screen.getByRole('button', { name: 'Tucunaré' })).toHaveTextContent('Sequência de 5 dias')
    for (const name of ['Peixe-anjo', 'Polvo', 'Cavalo-marinho', 'Tartaruga', 'Golfinho']) {
      expect(screen.queryByRole('button', { name })).toBeNull()
    }
  })

  it('shows the fish large in two columns so the drawing can be seen (spec M7 §9.4)', () => {
    render(<FishGrid variants={FISH_IDS} unlocked={unlocked} selected={null} onSelect={vi.fn()} />)
    expect(screen.getByRole('list', { name: 'Galeria de peixes' })).toHaveClass('grid-cols-2')
    expect(screen.getByRole('button', { name: 'Guppy' }).querySelector('svg')).toHaveAttribute('width', '140')
  })

  describe('progress', () => {
    const progress = (id: FishId) =>
      id === 'pirarucu'
        ? { current: 12, target: 14 }
        : id === 'shark'
          ? { current: 84_500, target: 150_000 }
          : id === 'mahimahi'
            ? { current: 23, target: 30 }
            : id === 'pufferfish'
              ? { current: 5, target: 5 }
              : null

    function renderWithProgress() {
      render(<FishGrid variants={FISH_IDS} unlocked={unlocked} selected={null} onSelect={vi.fn()} progress={progress} />)
    }

    it('a locked streak fish shows the run so far, and a screen reader hears the condition and the run', () => {
      renderWithProgress()
      const card = screen.getByRole('button', { name: 'Pirarucu' })
      expect(card).toHaveTextContent('12 de 14')
      expect(card).toHaveAccessibleDescription('Sequência de 14 dias 12 de 14')
      // the bar only repeats the numbers: hidden from screen readers
      expect(within(card).queryByRole('progressbar')).toBeNull()
    })

    it('volume shows whole litres', () => {
      renderWithProgress()
      const card = screen.getByRole('button', { name: 'Tubarão' })
      expect(card).toHaveTextContent('84 de 150')
      expect(card).toHaveAccessibleDescription('150 L acumulados 84 de 150')
    })

    it('days with a register show whole days', () => {
      renderWithProgress()
      const card = screen.getByRole('button', { name: 'Mahi-mahi' })
      expect(card).toHaveTextContent('23 de 30')
      expect(card).toHaveAccessibleDescription('30 dias com registro 23 de 30')
    })

    it('an unlocked fish shows no progress', () => {
      renderWithProgress()
      const card = screen.getByRole('button', { name: 'Baiacu' })
      expect(card).not.toHaveTextContent(/\d+ de \d+/)
      expect(card).not.toHaveAccessibleDescription()
    })

    it('without a progress prop (onboarding) nothing is shown, and a locked fish is described by its condition', () => {
      render(<FishGrid variants={FISH_IDS} unlocked={unlocked} selected={null} onSelect={vi.fn()} />)
      expect(screen.queryByText(/^\d+ de \d+$/)).toBeNull()
      expect(screen.getByRole('button', { name: 'Tubarão' })).toHaveAccessibleDescription('150 L acumulados')
    })
  })
})

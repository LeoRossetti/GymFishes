import { beforeEach, describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ThemePicker } from './ThemePicker'
import { THEME_STORAGE_KEY } from './theme'

describe('ThemePicker (spec M7 §7.4)', () => {
  beforeEach(() => {
    localStorage.clear()
    document.documentElement.removeAttribute('data-theme')
  })

  it('offers the five themes by name with the current one pressed', () => {
    render(<ThemePicker water="rio" />)
    expect(screen.getByRole('heading', { name: 'Tema' })).toBeInTheDocument()
    const names = ['Fundo do mar', 'Aquário', 'Meia-noite', 'Areia', 'Breu']
    for (const name of names) expect(screen.getByRole('button', { name })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Fundo do mar' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getAllByRole('button', { pressed: true })).toHaveLength(1)
  })

  it('tapping a tile applies and stores that theme at once, no save step', async () => {
    render(<ThemePicker water="rio" />)
    await userEvent.click(screen.getByRole('button', { name: 'Areia' }))
    expect(screen.getByRole('button', { name: 'Areia' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Fundo do mar' })).toHaveAttribute('aria-pressed', 'false')
    expect(document.documentElement.dataset.theme).toBe('areia')
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('areia')
  })

  it('each sample is its own theme, in your water, not the current one', () => {
    const { rerender } = render(<ThemePicker water="rio" />)
    const samples = () => screen.getAllByRole('button').map((b) => b.querySelector('[data-preview]')?.getAttribute('style'))
    const river = samples()
    expect(new Set(river).size).toBe(5)
    rerender(<ThemePicker water="mar" />)
    expect(samples()[0]).not.toBe(river[0])
  })

  it('says the name of the one that is on', async () => {
    render(<ThemePicker water="rio" />)
    expect(screen.getByText('Fundo do mar')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Breu' }))
    expect(screen.getByText('Breu')).toBeInTheDocument()
  })
})

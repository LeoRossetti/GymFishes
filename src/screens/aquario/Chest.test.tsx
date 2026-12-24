import { render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { THEMES } from '@/features/theme/themes'
import { Chest } from './Chest'

describe('the chest', () => {
  afterEach(() => localStorage.clear())

  it('is sunk in the ground of the chosen theme', () => {
    localStorage.setItem('gymfishes:theme', 'areia')
    render(<Chest open={false} onOpen={() => {}} />)
    expect(screen.getByRole('button', { name: 'Conquistas' }).innerHTML).toContain(THEMES.areia.bg)
  })
})

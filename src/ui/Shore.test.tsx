import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Shore } from './Shore'

describe('Shore', () => {
  it('holds what you read and press, and is not water to the finger', () => {
    render(<Shore><button type="button">Semana</button></Shore>)
    expect(screen.getByRole('button', { name: 'Semana' }).closest('[data-ashore]')).not.toBeNull()
  })
})

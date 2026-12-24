import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { allPeriod, monthPeriod, weekPeriod, type Period } from '@/lib/periods'
import { PeriodControl } from './PeriodControl'

const today = '2026-08-10'

function setup(period: Period = monthPeriod(today)) {
  const onChange = vi.fn()
  render(<PeriodControl period={period} today={today} firstDay="2026-06-12" onChange={onChange} />)
  return onChange
}
const button = (name: string) => screen.getByRole('button', { name })

describe('PeriodControl', () => {
  it('offers week, month and total; today belongs to Hoje', () => {
    setup()
    expect(screen.getAllByRole('button').map((b) => b.textContent).filter(Boolean)).toEqual(['Semana', 'Mês', 'Total'])
    expect(screen.getByRole('button', { name: 'Mês', pressed: true })).toBeInTheDocument()
    expect(button('Próximo período')).toBeDisabled()
  })

  it('steps back a month', async () => {
    const onChange = setup()
    await userEvent.click(button('Período anterior'))
    expect(onChange).toHaveBeenCalledWith(monthPeriod('2026-07-01'))
  })

  it('switches to the current week', async () => {
    const onChange = setup()
    await userEvent.click(button('Semana'))
    expect(onChange).toHaveBeenCalledWith(weekPeriod(today))
  })

  it('labels a past week and enables the forward arrow', () => {
    setup(weekPeriod('2026-08-03'))
    expect(screen.getByText('Semana de 3–9 de agosto')).toBeInTheDocument()
    expect(button('Próximo período')).toBeEnabled()
  })

  it('stops at the period of the first register', () => {
    setup(monthPeriod('2026-06-01'))
    expect(button('Período anterior')).toBeDisabled()
  })

  it('has nowhere to step in Total', () => {
    setup(allPeriod('2026-06-12', today))
    expect(screen.getByText('Desde 12 de junho')).toBeInTheDocument()
    expect(button('Período anterior')).toBeDisabled()
    expect(button('Próximo período')).toBeDisabled()
  })
})

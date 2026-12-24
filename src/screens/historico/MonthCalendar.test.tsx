import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { monthPeriod } from '@/lib/periods'
import { MonthCalendar, type Drinker } from './MonthCalendar'

const eu: Drinker = { id: 'u1', name: 'Você', accent: 'blue', days: new Map([['2026-08-03', 1500], ['2026-08-07', 3200]]) }
const ana: Drinker = { id: 'u2', name: 'Ana', accent: 'pink', days: new Map([['2026-08-03', 500], ['2026-08-08', 2000]]) }

function setup(people: Drinker[] = [eu, ana], selected = '2026-08-07') {
  const onSelect = vi.fn()
  render(
    <MonthCalendar
      month={monthPeriod('2026-08-01')}
      people={people}
      today="2026-08-10"
      firstDay="2026-08-02"
      selected={selected}
      onSelect={onSelect}
    />,
  )
  return onSelect
}
const day = (name: string | RegExp) => screen.getByRole('button', { name })
/** Heights of the fills in a day's glass, by person. */
const fills = (el: HTMLElement) =>
  Object.fromEntries([...el.querySelectorAll('[data-fill]')].map((f) => [f.getAttribute('data-fill'), Number(f.getAttribute('data-level'))]))

describe('MonthCalendar', () => {
  it('names each day with what both drank', () => {
    setup()
    expect(day('segunda, 3 de agosto: Você 1,5 L, Ana 500 ml')).toBeEnabled()
    expect(day('sexta, 7 de agosto: Você 3,2 L, Ana 0 ml')).toBeEnabled()
    expect(day('terça, 4 de agosto: sem registro')).toBeEnabled()
  })

  it('fills each half by how much that person drank', () => {
    setup()
    expect(fills(day(/^segunda, 3 de agosto/))).toEqual({ u1: 0.75, u2: 0.25 })
    expect(fills(day(/^sábado, 8 de agosto/))).toEqual({ u2: 1 })
  })

  it('marks the half that went over 2 L, and only that one', () => {
    setup()
    expect(day(/^sexta, 7 de agosto/).querySelectorAll('[data-over]')).toHaveLength(1)
    expect(day(/^sábado, 8 de agosto/).querySelectorAll('[data-over]')).toHaveLength(0)
  })

  it('tells an empty day, a day before the first register and a day to come apart', () => {
    setup()
    expect(day(/^terça, 4 de agosto/)).toHaveAttribute('data-day', 'open')
    expect(day('sábado, 1 de agosto')).toHaveAttribute('data-day', 'before')
    expect(day('sábado, 1 de agosto')).toBeDisabled()
    expect(day('terça, 11 de agosto')).toHaveAttribute('data-day', 'future')
    expect(day('terça, 11 de agosto')).toBeDisabled()
  })

  it('marks the chosen day and today', () => {
    setup()
    expect(screen.getAllByRole('button', { pressed: true })).toEqual([day(/^sexta, 7 de agosto/)])
    expect(day(/^segunda, 10 de agosto/)).toHaveAttribute('aria-current', 'date')
  })

  it('says what a full glass is, and the line over it only when there is one', () => {
    setup()
    expect(screen.getByText('Copo cheio: 2 L')).toBeInTheDocument()
    expect(screen.getByText('passou de 2 L')).toBeInTheDocument()
  })

  it('leaves the line out of a month nobody went over', () => {
    setup([{ ...eu, days: new Map([['2026-08-03', 2000]]) }])
    expect(screen.getByText('Copo cheio: 2 L')).toBeInTheDocument()
    expect(screen.queryByText('passou de 2 L')).toBeNull()
  })

  it('reports the tapped day', async () => {
    const onSelect = setup()
    await userEvent.click(day(/^segunda, 3 de agosto/))
    expect(onSelect).toHaveBeenCalledWith('2026-08-03')
  })

  it('is one whole glass for somebody still alone', () => {
    setup([eu])
    expect(day('segunda, 3 de agosto: Você 1,5 L')).toBeEnabled()
    expect(fills(day(/^segunda, 3 de agosto/))).toEqual({ u1: 0.75 })
  })
})

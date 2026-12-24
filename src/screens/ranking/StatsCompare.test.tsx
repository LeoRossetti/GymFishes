import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import type { MemberStats } from '@/lib/averages'
import { StatsCompare } from './StatsCompare'

const eu = { id: 'u1', name: 'Você' }
const ana = { id: 'u2', name: 'Ana' }
const mine: MemberStats = {
  totalMl: 21_600,
  averageMl: 2400,
  bestDay: { day: '2026-08-07', ml: 4200 },
  daysRegistered: 10,
  daysElapsed: 10,
  registers: 41,
}
const hers: MemberStats = {
  totalMl: 29_000,
  averageMl: 2900,
  bestDay: { day: '2026-08-02', ml: 3800 },
  daysRegistered: 10,
  daysElapsed: 10,
  registers: 58,
}
const none: MemberStats = { totalMl: 0, averageMl: 0, bestDay: null, daysRegistered: 0, daysElapsed: 7, registers: 0 }

const row = (label: string) => screen.getByRole('row', { name: new RegExp(label) })
const better = (label: string) => [...row(label).querySelectorAll('[data-better]')].map((e) => e.closest('td')?.textContent)

describe('StatsCompare', () => {
  it('sets the two side by side, you first', () => {
    render(<StatsCompare columns={[{ ...eu, stats: mine }, { ...ana, stats: hers }]} />)
    expect(screen.getAllByRole('columnheader').map((h) => h.textContent).filter(Boolean)).toEqual(['Você', 'Ana'])
    expect(row('Média por dia')).toHaveTextContent('2,4 LMédia por dia2,9 L')
    expect(row('Melhor dia')).toHaveTextContent('4,2 L 7 agoMelhor dia3,8 L 2 ago')
    expect(row('Dias registrados')).toHaveTextContent('10 de 10Dias registrados10 de 10')
    expect(row('^\\d+ Registros')).toHaveTextContent('41Registros58')
  })

  it('brings out the better one of each row, both on a tie', () => {
    render(<StatsCompare columns={[{ ...eu, stats: mine }, { ...ana, stats: hers }]} />)
    expect(better('Média por dia')).toEqual(['2,9 L'])
    expect(better('Melhor dia')).toEqual(['4,2 L 7 ago'])
    expect(better('Dias registrados')).toHaveLength(2)
  })

  it('keeps every row in a period nobody registered in, with nobody better', () => {
    render(<StatsCompare columns={[{ ...eu, stats: none }, { ...ana, stats: none }]} />)
    expect(row('Melhor dia')).toHaveTextContent('—Melhor dia—')
    expect(row('Dias registrados')).toHaveTextContent('0 de 7')
    expect(document.querySelectorAll('[data-better]')).toHaveLength(0)
  })

  it('is one column for somebody still alone', () => {
    render(<StatsCompare columns={[{ ...eu, stats: mine }]} />)
    expect(row('Média por dia')).toHaveTextContent('2,4 LMédia por dia')
  })
})

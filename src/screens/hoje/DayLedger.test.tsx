import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useState } from 'react'
import { act, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { Entry } from '@/features/entries/cache'
import type { Member } from '@/features/group/queries'
import { renderWithProviders } from '@/test/utils'
import { DayLedger } from './DayLedger'

const ops = vi.hoisted(() => ({ insert: vi.fn(), update: vi.fn(), remove: vi.fn(), retry: vi.fn() }))
const status = vi.hoisted(() => ({ pending: new Set<string>(), failed: new Set<string>(), queued: new Set<string>() }))
vi.mock('@/features/entries/mutations', () => ({ useEntryOps: () => ops }))
vi.mock('@/features/entries/outboxStore', () => ({ useOutboxStatus: () => status }))

const members: Member[] = [
  { id: 'u2', display_name: 'Ana', fish_variant: 'betta', accent: 'pink', joined_at: '1' },
  { id: 'u1', display_name: 'Leo', fish_variant: 'guppy', accent: 'blue', joined_at: '2' },
]
const row = (id: string, profile_id: string, total_ml: number, at: string): Entry => ({
  id, profile_id, group_id: 'g1', total_ml, composition: [{ kind: 'loose', amount_ml: total_ml }], note: null, photo_path: null, thumb_path: null,
  drank_at: `2026-09-01T${at}:00+00:00`, drank_on: '2026-09-01', created_at: '', updated_at: '', deleted_at: null,
})
const entries = [row('e3', 'u1', 300, '18:00'), row('e2', 'u2', 1000, '15:00'), row('e1', 'u1', 500, '14:00')]
const openRegister = vi.fn()
const show = (list: Entry[] = entries, who = members) =>
  renderWithProviders(<DayLedger userId="u1" groupId="g1" members={who} entries={list} openRegister={openRegister} empty="Nenhum registro neste dia" />)

describe('DayLedger', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    status.pending.clear()
  })

  it('gives each person a column, yours first', () => {
    show()
    const [mine, hers] = screen.getAllByRole('region')
    expect(mine).toHaveAccessibleName('Você')
    expect(within(mine!).getAllByText(/ml$/).map((e) => e.textContent)).toEqual(['300 ml', '500 ml'])
    expect(hers).toHaveAccessibleName('Ana')
    expect(within(hers!).getByText('1 L')).toBeInTheDocument()
  })

  it('says so in the column of whoever has none', () => {
    show([row('e1', 'u1', 500, '14:00')])
    expect(within(screen.getByRole('region', { name: 'Ana' })).getByText('Nenhum registro')).toBeInTheDocument()
  })

  it('a day without registers says it once', () => {
    show([])
    expect(screen.getByText('Nenhum registro neste dia')).toBeInTheDocument()
    expect(screen.queryByRole('region')).toBeNull()
  })

  it('takes the focus of a row that goes away', async () => {
    let list = entries
    let drop = () => {}
    const Day = () => {
      const [, redraw] = useState(0)
      drop = () => redraw((n) => n + 1)
      return <DayLedger userId="u1" groupId="g1" members={members} entries={list} openRegister={openRegister} empty="" />
    }
    renderWithProviders(<Day />)
    await userEvent.click(screen.getByText('15:00'))
    await userEvent.click(screen.getByRole('button', { name: 'Excluir' }))
    expect(screen.getByRole('button', { name: 'Excluir mesmo?' })).toHaveFocus()
    list = entries.slice(1)
    await act(async () => drop())
    expect(screen.getByTestId('registros')).toHaveFocus()
  })

  it('edits and deletes your own rows', async () => {
    show()
    await userEvent.click(screen.getByText('15:00'))
    await userEvent.click(screen.getByRole('button', { name: 'Editar' }))
    expect(openRegister).toHaveBeenCalledWith(entries[0])
    await userEvent.click(screen.getByRole('button', { name: 'Excluir' }))
    await userEvent.click(screen.getByRole('button', { name: 'Excluir mesmo?' }))
    expect(ops.remove).toHaveBeenCalledWith(entries[0])
  })

  it('marks what still waits to be sent', () => {
    status.pending.add('e1')
    show()
    expect(screen.getAllByRole('img', { name: 'Aguardando envio' })).toHaveLength(1)
  })

  it('keeps the registers of somebody who left the group', () => {
    show([row('e1', 'u1', 500, '14:00'), row('e9', 'u9', 700, '13:00')])
    expect(within(screen.getByRole('region', { name: 'Alguém' })).getByText('700 ml')).toBeInTheDocument()
  })

  it('works for somebody still alone in the group', () => {
    show([row('e1', 'u1', 500, '14:00')], members.slice(1))
    expect(screen.getAllByRole('region')).toHaveLength(1)
  })
})

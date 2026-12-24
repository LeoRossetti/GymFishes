import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClientProvider, type QueryClient } from '@tanstack/react-query'
import { MemoryRouter, Outlet, Route, Routes } from 'react-router'
import { currentShot, clearShot } from '@/features/world/shot'
import { renderWithProviders } from '@/test/utils'
import { Historico } from './Historico'

vi.mock('@/features/auth/AuthProvider', () => ({
  useSession: () => ({ session: { user: { id: 'u1' } }, loading: false }),
}))
vi.mock('@/features/profile/useBootstrap', () => ({
  useBootstrap: () => ({ data: { profile: { id: 'u1' }, groupId: 'g1' } }),
}))
const group = vi.hoisted(() => ({ members: [] as unknown[], entries: [] as unknown[] }))
vi.mock('@/features/group/queries', () => ({ useMembers: () => ({ data: group.members }) }))
vi.mock('@/features/entries/mutations', () => ({
  useEntryOps: () => ({ insert: vi.fn(), update: vi.fn(), remove: vi.fn(), retry: vi.fn() }),
}))
vi.mock('@/features/entries/outboxStore', () => ({
  useOutboxStatus: () => ({ pending: new Set(), failed: new Set(), queued: new Set() }),
}))
vi.mock('@/features/entries/photos', () => ({
  useSignedUrl: (path: string | null) => ({ data: path ? `https://fotos.test/${path}` : undefined }),
}))
const syncStatus = vi.hoisted(() => ({ offline: false, stale: false }))
vi.mock('@/features/entries/queries', () => ({
  useEntries: () => ({ data: group.entries }),
  useSyncStatus: () => ({ ...syncStatus }),
}))

const leo = { id: 'u1', display_name: 'Leo', fish_variant: 'guppy', accent: 'blue', joined_at: '1' }
const ana = { id: 'u2', display_name: 'Ana', fish_variant: 'betta', accent: 'pink', joined_at: '2' }
const row = (id: string, profile_id: string, total_ml: number, drank_on: string, photo_path: string | null = null) => ({
  id,
  profile_id,
  group_id: 'g1',
  total_ml,
  composition: [],
  note: null,
  photo_path,
  thumb_path: photo_path,
  drank_at: `${drank_on}T15:00:00+00:00`,
  drank_on,
  created_at: `${drank_on}T15:00:00+00:00`,
  updated_at: `${drank_on}T15:00:00+00:00`,
  deleted_at: null,
})
const twoMonths = [
  row('e2', 'u2', 2300, '2026-08-08', 'copo.jpg'),
  row('e1', 'u1', 1800, '2026-08-08'),
  row('e3', 'u1', 3000, '2026-08-03'),
  row('e4', 'u2', 500, '2026-07-15'),
]

/** A new tree each time: React skips a rerender of the very same element. */
const routed = () => (
  <Routes>
    <Route element={<Outlet context={{ openRegister: vi.fn() }} />}>
      <Route path="/" element={<Historico />} />
    </Route>
  </Routes>
)
const renderHistorico = () => renderWithProviders(routed())
/** The same tree `renderWithProviders` made, for a rerender. */
const again = (client: QueryClient) => (
  <QueryClientProvider client={client}>
    <MemoryRouter>{routed()}</MemoryRouter>
  </QueryClientProvider>
)
const side = (name: string) => screen.getByRole('group', { name })
const button = (name: string | RegExp) => screen.getByRole('button', { name })

describe('Historico', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-08-10T15:00:00Z')) // segunda, meio-dia em São Paulo
    group.members = [ana, leo]
    group.entries = twoMonths
    syncStatus.offline = false
    clearShot()
  })
  afterEach(() => vi.useRealTimers())

  it('opens on the last day with a register, with who won it', () => {
    renderHistorico()
    expect(screen.getByRole('heading', { level: 1, name: 'Histórico' })).toBeInTheDocument()
    expect(screen.getByText('sábado, 8 de agosto', { selector: 'p' })).toBeInTheDocument()
    expect(side('Você: 1,8 L')).toBeInTheDocument()
    expect(side('Ana: 2,3 L')).toBeInTheDocument()
    expect(screen.getByText('Ana venceu por 500 ml')).toBeInTheDocument()
  })

  it('a tap on another day changes the placar and the fish', async () => {
    renderHistorico()
    expect(currentShot()?.cast.map((s) => [s.key, s.ml])).toEqual([['u1', 1800], ['u2', 2300]])
    await userEvent.click(button(/^segunda, 3 de agosto/))
    expect(screen.getByText('Você venceu por 3 L')).toBeInTheDocument()
    expect(currentShot()?.cast.map((s) => [s.key, s.ml])).toEqual([['u1', 3000], ['u2', 0]])
    expect(currentShot()?.fullMl).toBe(3000)
    expect(currentShot()?.scale).toBe(true)
  })

  it('steps day by day, no further than today', async () => {
    renderHistorico()
    await userEvent.click(button('Próximo dia'))
    expect(screen.getByText('Ontem')).toBeInTheDocument()
    expect(screen.getByText('Nenhum registro neste dia')).toBeInTheDocument()
    await userEvent.click(button('Próximo dia'))
    expect(screen.getByText('Hoje')).toBeInTheDocument()
    expect(button('Próximo dia')).toBeDisabled()
  })

  it('a day of the month before turns the calendar too', async () => {
    renderHistorico()
    await userEvent.click(button(/^segunda, 3 de agosto/))
    await userEvent.click(button('Dia anterior'))
    await userEvent.click(button('Dia anterior'))
    await userEvent.click(button('Dia anterior'))
    expect(screen.getByRole('heading', { name: 'Julho' })).toBeInTheDocument()
    expect(button('sexta, 31 de julho: sem registro')).toHaveAttribute('aria-pressed', 'true')
  })

  it('a swipe on the water changes the day', () => {
    renderHistorico()
    const water = screen.getByText('Ana venceu por 500 ml')
    const at = (clientX: number) => ({ clientX, clientY: 100, pointerId: 1, isPrimary: true })
    fireEvent.pointerDown(water, at(300))
    fireEvent.pointerMove(water, at(200))
    fireEvent.pointerUp(water, at(150))
    expect(screen.getByText('Ontem')).toBeInTheDocument()
  })

  it('another month opens on its own last day with a register, and stops at the first one', async () => {
    renderHistorico()
    await userEvent.click(button('Mês anterior'))
    expect(screen.getByRole('heading', { name: 'Julho' })).toBeInTheDocument()
    expect(screen.getByText('Ana venceu por 500 ml')).toBeInTheDocument()
    expect(screen.getByText('quarta, 15 de julho', { selector: 'p' })).toBeInTheDocument()
    expect(button('Mês anterior')).toBeDisabled()
    expect(button('Dia anterior')).toBeDisabled()
    await userEvent.click(button('Próximo mês'))
    expect(screen.getByText('sábado, 8 de agosto', { selector: 'p' })).toBeInTheDocument()
    expect(button('Próximo mês')).toBeDisabled()
  })

  it('sums the month up in one line', () => {
    renderHistorico()
    expect(screen.getByText('Você venceu 1 dia, Ana 1')).toBeInTheDocument()
    expect(screen.getByText('4,8 L a 2,3 L')).toBeInTheDocument()
  })

  it('goes month, calendar, the day, photos', () => {
    renderHistorico()
    const order = [
      screen.getByText('Você venceu 1 dia, Ana 1'),
      button(/^segunda, 3 de agosto/),
      screen.getByRole('region', { name: 'Você' }),
      screen.getByRole('region', { name: 'Fotos de agosto' }),
    ]
    for (const [i, el] of order.slice(1).entries()) {
      expect(order[i]!.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    }
  })

  it('lists the registers of the chosen day only', () => {
    renderHistorico()
    expect(screen.getAllByRole('listitem').filter((li) => !li.closest('[data-photos]'))).toHaveLength(2)
  })

  it("shows the month's photos and opens one large", async () => {
    renderHistorico()
    const strip = screen.getByRole('region', { name: 'Fotos de agosto' })
    await userEvent.click(within(strip).getByRole('button', { name: 'Foto de Ana, sábado, 8 de agosto' }))
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('has no photo strip in a month without photos', async () => {
    renderHistorico()
    await userEvent.click(button('Mês anterior'))
    expect(screen.queryByRole('region', { name: /^Fotos de/ })).toBeNull()
  })

  it('stays on its day when the last register of it goes away', () => {
    const { rerender, client } = renderHistorico()
    group.entries = twoMonths.slice(2)
    rerender(again(client))
    expect(screen.getByText('sábado, 8 de agosto', { selector: 'p' })).toBeInTheDocument()
  })

  it('before the first register it opens on today and says what to do', () => {
    group.entries = []
    renderHistorico()
    expect(screen.getByText('Hoje')).toBeInTheDocument()
    expect(screen.getByText('Toque no + para registrar a primeira água')).toBeInTheDocument()
    expect(button('Dia anterior')).toBeDisabled()
    expect(button('Mês anterior')).toBeDisabled()
  })

  it('works for somebody still alone in the group', () => {
    group.members = [leo]
    group.entries = twoMonths.filter((e) => e.profile_id === 'u1')
    renderHistorico()
    expect(side('Você: 1,8 L')).toBeInTheDocument()
    expect(screen.queryByText(/venceu/)).toBeNull()
    expect(screen.getByText('4,8 L no mês')).toBeInTheDocument()
  })

  it('shows the offline pill', () => {
    syncStatus.offline = true
    renderHistorico()
    expect(screen.getByText('Sem conexão')).toBeInTheDocument()
  })
})

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Outlet, Route, Routes } from 'react-router'
import { clearShot, currentShot } from '@/features/world/shot'
import { renderWithProviders } from '@/test/utils'
import { Ranking } from './Ranking'

const mirror = vi.hoisted(() => ({ entries: [] as unknown[], members: [] as unknown[] }))

vi.mock('@/features/auth/AuthProvider', () => ({
  useSession: () => ({ session: { user: { id: 'u1' } }, loading: false }),
}))
vi.mock('@/features/profile/useBootstrap', () => ({
  useBootstrap: () => ({ data: { profile: { id: 'u1' }, groupId: 'g1' } }),
}))
vi.mock('@/features/group/queries', () => ({ useMembers: () => ({ data: mirror.members }) }))

const leo = { id: 'u1', display_name: 'Leo', fish_variant: 'guppy', accent: 'blue', joined_at: '1' }
const ana = { id: 'u2', display_name: 'Ana', fish_variant: 'guppy', accent: 'pink', joined_at: '2' }
const row = (id: string, profile_id: string, total_ml: number, drank_on: string) => ({
  id,
  profile_id,
  group_id: 'g1',
  total_ml,
  composition: [],
  note: null,
  photo_path: null,
  thumb_path: null,
  drank_at: `${drank_on}T15:00:00+00:00`,
  drank_on,
  created_at: `${drank_on}T15:00:00+00:00`,
  updated_at: `${drank_on}T15:00:00+00:00`,
  deleted_at: null,
})
const syncStatus = vi.hoisted(() => ({ offline: false, stale: false }))
vi.mock('@/features/entries/queries', () => ({
  useEntries: () => ({ data: mirror.entries }),
  useSyncStatus: () => ({ ...syncStatus }),
}))

/** A new tree each time: React skips a rerender of the very same element. */
const routed = () => (
  <Routes>
    <Route element={<Outlet context={{ openRegister: vi.fn() }} />}>
      <Route path="/" element={<Ranking />} />
    </Route>
  </Routes>
)
const side = (name: string) => screen.getByRole('group', { name })
const button = (name: string) => screen.getByRole('button', { name })
/** How high on the scale, 0 to 1. */
const height = (key: string) => (currentShot()?.cast.find((s) => s.key === key)?.ml ?? NaN) / (currentShot()?.fullMl ?? NaN)

describe('Ranking', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-08-10T15:00:00Z')) // segunda, 10 de agosto, meio-dia em São Paulo
    localStorage.clear()
    clearShot()
    syncStatus.offline = false
    mirror.members = [ana, leo]
    mirror.entries = [
      row('e1', 'u1', 1800, '2026-08-10'),
      row('e2', 'u2', 2300, '2026-08-10'),
      row('e3', 'u1', 3000, '2026-08-03'),
      row('e4', 'u2', 500, '2026-07-15'),
    ]
  })
  afterEach(() => vi.useRealTimers())

  it('shows the offline pill', () => {
    syncStatus.offline = true
    renderWithProviders(routed())
    expect(screen.getByText('Sem conexão')).toBeInTheDocument()
  })

  it('opens on this month, with who is ahead and by how much', () => {
    renderWithProviders(routed())
    expect(screen.getByRole('heading', { level: 1, name: 'Ranking' })).toBeInTheDocument()
    expect(screen.getByText('Agosto')).toBeInTheDocument()
    expect(side('Você: 4,8 L')).toBeInTheDocument()
    expect(side('Ana: 2,3 L')).toBeInTheDocument()
    expect(screen.getByText('Você está 2,5 L na frente')).toBeInTheDocument()
  })

  it('the leader swims on top of the scale', async () => {
    renderWithProviders(routed())
    expect(currentShot()?.scale).toBe(true)
    expect(height('u1')).toBe(1)
    expect(height('u2')).toBeLessThan(1)
    await userEvent.click(button('Semana'))
    expect(height('u2')).toBeGreaterThan(height('u1'))
  })

  it('a finished week has a winner', async () => {
    renderWithProviders(routed())
    await userEvent.click(button('Semana'))
    await userEvent.click(button('Período anterior'))
    expect(screen.getByText('Semana de 3–9 de agosto')).toBeInTheDocument()
    expect(screen.getByText('Você venceu por 3 L')).toBeInTheDocument()
  })

  it('a swipe on the water changes the period too', () => {
    renderWithProviders(routed())
    const water = screen.getByText('Você está 2,5 L na frente')
    const at = (clientX: number) => ({ clientX, clientY: 100, pointerId: 1, isPrimary: true })
    fireEvent.pointerDown(water, at(100))
    fireEvent.pointerMove(water, at(200))
    fireEvent.pointerUp(water, at(260))
    expect(screen.getByText('Julho')).toBeInTheDocument()
  })

  it('shows the July wrap-up over the comparison', () => {
    renderWithProviders(routed())
    expect(screen.getByText('Julho encerrado: Ana venceu')).toBeInTheDocument()
    expect(screen.getByRole('table', { name: 'Médias e recordes' })).toBeInTheDocument()
  })

  it('says so when nobody registered in the period, and keeps the rows', async () => {
    renderWithProviders(routed())
    await userEvent.click(button('Semana'))
    await userEvent.click(button('Período anterior'))
    await userEvent.click(button('Período anterior'))
    expect(screen.getByText('Nada registrado neste período')).toBeInTheDocument()
    expect(screen.getByRole('table')).toBeInTheDocument()
  })

  it('recomputes Total when the mirror hydrates after the tap', async () => {
    mirror.entries = []
    const { rerender, client } = renderWithProviders(routed())
    await userEvent.click(button('Total'))
    expect(screen.getByText('Desde 10 de agosto')).toBeInTheDocument()

    mirror.entries = [row('e4', 'u2', 500, '2026-07-15')]
    rerender(
      <QueryClientProvider client={client}>
        <MemoryRouter>{routed()}</MemoryRouter>
      </QueryClientProvider>,
    )
    expect(screen.getByText('Desde 15 de julho')).toBeInTheDocument()
    expect(side('Ana: 500 ml')).toBeInTheDocument()
  })
})

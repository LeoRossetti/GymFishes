import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Outlet, Route, Routes } from 'react-router'
import type { Entry } from '@/features/entries/cache'
import { onPour, pour } from '@/features/world/pour'
import { clearShot, currentShot } from '@/features/world/shot'
import { renderWithProviders } from '@/test/utils'
import { Hoje } from './Hoje'

vi.mock('@/features/auth/AuthProvider', () => ({
  useSession: () => ({ session: { user: { id: 'u1' } }, loading: false }),
}))
vi.mock('@/features/profile/useBootstrap', () => ({
  useBootstrap: () => ({ data: { profile: { id: 'u1' }, groupId: 'g1' } }),
}))
vi.mock('@/features/group/queries', () => ({
  useMembers: () => ({
    data: [
      { id: 'u1', display_name: 'Leo', fish_variant: 'guppy', accent: 'blue', joined_at: '1' },
      { id: 'u2', display_name: 'Ana', fish_variant: 'clownfish', accent: 'pink', joined_at: '2' },
    ],
  }),
}))
vi.mock('@/features/entries/mutations', () => ({
  useEntryOps: () => ({ insert: vi.fn(), update: vi.fn(), remove: vi.fn(), retry: vi.fn() }),
}))
vi.mock('@/features/entries/outboxStore', () => ({
  useOutboxStatus: () => ({ pending: new Set(), failed: new Set(), queued: new Set() }),
}))
const sync = vi.hoisted(() => ({ offline: false, stale: false }))
const mirror = vi.hoisted(() => ({ entries: [] as unknown[] | undefined }))
vi.mock('@/features/entries/queries', () => ({
  useEntries: () => ({ data: mirror.entries }),
  useSyncStatus: () => sync,
}))
const party = vi.hoisted(() => ({ inline: null as string | null }))
vi.mock('@/features/celebrations/CelebrationProvider', () => ({ useCelebrations: () => ({ inline: party.inline, celebrate: vi.fn() }) }))

/** 24 December, 18:00 in São Paulo. */
const NOW = new Date('2026-12-24T21:00:00Z')
const row = (id: string, profile_id: string, total_ml: number, hhmmZ: string, day = '2026-12-24'): Entry => ({
  id, profile_id, group_id: 'g1', total_ml, composition: [{ kind: 'loose', amount_ml: total_ml }], note: null, photo_path: null, thumb_path: null,
  drank_at: `${day}T${hhmmZ}:00Z`, drank_on: day, created_at: '', updated_at: '', deleted_at: null,
})
const openRegister = vi.fn()

function renderHoje(entries: Entry[] = [row('e2', 'u2', 2300, '18:10'), row('e1', 'u1', 1800, '14:00')]) {
  mirror.entries = entries
  return renderWithProviders(tree())
}
const tree = () => (
  <Routes>
    <Route element={<Outlet context={{ openRegister }} />}>
      <Route path="/" element={<Hoje />} />
    </Route>
  </Routes>
)

describe('Hoje', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: NOW })
    clearShot()
    openRegister.mockClear()
    sync.offline = false
    party.inline = null
  })
  afterEach(() => void vi.useRealTimers())

  it('opens on the placar: how much each one drank and who is ahead', () => {
    renderHoje()
    expect(screen.getByRole('group', { name: 'Você: 1,8 L' })).toBeInTheDocument()
    expect(screen.getByRole('group', { name: 'Ana: 2,3 L' })).toBeInTheDocument()
    expect(screen.getByText('Ana está 500 ml na frente')).toBeInTheDocument()
  })

  it('invites you to drink while nobody has', () => {
    renderHoje([])
    expect(screen.getByRole('group', { name: 'Você: 0 ml' })).toBeInTheDocument()
    expect(screen.getByText('Beba água e seu peixe sobe')).toBeInTheDocument()
    expect(screen.getByText('Nenhum registro hoje')).toBeInTheDocument()
  })

  it('gives the sentence to the round litre you have just reached', () => {
    party.inline = '2 L hoje'
    renderHoje()
    expect(screen.getByText('2 L hoje')).toBeInTheDocument()
    expect(screen.queryByText('Ana está 500 ml na frente')).toBeNull()
  })

  it('swims both fish at their depth in the water of your own', () => {
    renderHoje()
    const shot = currentShot()
    expect(shot?.biome).toBe('rio')
    expect(shot?.cast.map(({ key, fish, ml }) => [key, fish, ml])).toEqual([['u1', 'guppy', 1800], ['u2', 'clownfish', 2300]])
    expect(shot?.scale).toBe(true)
  })

  it('keeps 2 L at the floor until somebody drinks more', () => {
    const { unmount } = renderHoje([row('e1', 'u1', 500, '14:00')])
    expect(currentShot()?.fullMl).toBe(2000)
    unmount()
    renderHoje()
    expect(currentShot()?.fullMl).toBe(2300)
  })

  it('is headed by the day, and by nothing else', () => {
    renderHoje()
    expect(screen.getByRole('heading', { level: 1, name: 'Hoje' })).toBeInTheDocument()
    expect(screen.getByText('quinta, 24 de dezembro')).toBeInTheDocument()
  })

  it('counts your streak, dimmed while today still owes a register', () => {
    const { unmount } = renderHoje()
    expect(screen.getByText('1 dia')).toHaveTextContent('Sequência de 1 dia')
    expect(screen.getByText('1 dia')).not.toHaveClass('opacity-70')
    unmount()
    renderHoje([row('e0', 'u1', 500, '14:00', '2026-12-23')])
    expect(screen.getByText('1 dia')).toHaveClass('opacity-70')
  })

  it('says it is offline under the sentence', () => {
    sync.offline = true
    renderHoje()
    expect(screen.getByRole('status')).toHaveTextContent('Sem conexão')
  })

  it('sums up the shore in the last register, and lays the whole day under it', async () => {
    renderHoje()
    const last = screen.getByRole('button', { name: /Ana bebeu 2,3 L às 15:10/ })
    expect(last).toHaveAttribute('aria-expanded', 'false')
    expect(screen.getByRole('region', { name: 'Ana' })).toBeInTheDocument()
    await userEvent.click(screen.getByText('11:00'))
    await userEvent.click(screen.getByRole('button', { name: 'Editar' }))
    expect(openRegister).toHaveBeenCalledWith(expect.objectContaining({ id: 'e1' }))
  })

  it('a tap on the last register brings the day up, and another puts it away', async () => {
    const into = vi.spyOn(HTMLElement.prototype, 'scrollIntoView').mockImplementation(() => {})
    const to = vi.fn()
    HTMLElement.prototype.scrollTo = to
    renderHoje()
    const last = screen.getByRole('button', { name: /Ana bebeu/ })
    await userEvent.click(last)
    expect(into).toHaveBeenCalledTimes(1)
    const scroller = last.closest('[data-ashore]')!.parentElement!
    scroller.scrollTop = 200
    scroller.dispatchEvent(new Event('scroll'))
    await vi.waitFor(() => expect(last).toHaveAttribute('aria-expanded', 'true'))
    await userEvent.click(last)
    expect(to).toHaveBeenCalledWith(expect.objectContaining({ top: 0 }))
  })

  it('grows its river with what both drank together', () => {
    renderHoje()
    expect(currentShot()?.drunk).toBe(4100)
  })

  it('does not take a history that is still on its way for a day without water', () => {
    mirror.entries = undefined
    const { rerender } = renderWithProviders(tree())
    expect(currentShot()?.drunk).toBeUndefined()
    mirror.entries = [row('e1', 'u1', 1800, '14:00')]
    rerender(tree())
    expect(currentShot()?.drunk).toBe(1800)
  })

  it('says the round litre once the water that made it has landed', async () => {
    const off = onPour(() => ({ lands: 60, runs: 0.6 }))
    const { rerender } = renderHoje()
    party.inline = '2 L hoje'
    pour(500)
    rerender(tree())
    expect(screen.queryByText('2 L hoje')).not.toBeInTheDocument()
    expect(await screen.findByText('2 L hoje')).toBeInTheDocument()
    off()
  })

  it('waits with the whole day until the water has landed', async () => {
    const off = onPour(() => ({ lands: 60, runs: 0.6 }))
    const { rerender } = renderHoje([row('e1', 'u1', 300, '14:00')])
    pour(500)
    mirror.entries = [row('e2', 'u1', 500, '18:10'), ...(mirror.entries as Entry[])]
    rerender(tree())
    expect(screen.getByRole('group', { name: 'Você: 300 ml' })).toBeInTheDocument()
    expect(currentShot()).toMatchObject({ drunk: 300, cast: [{ ml: 300 }, { ml: 0 }] })
    expect(await screen.findByRole('group', { name: 'Você: 800 ml' })).toBeInTheDocument()
    expect(currentShot()).toMatchObject({ drunk: 800, cast: [{ ml: 800 }, { ml: 0 }] })
    off()
  })
})

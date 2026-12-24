import { describe, expect, it, vi, beforeEach } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { clearShot, currentShot } from '@/features/world/shot'
import { renderWithProviders } from '@/test/utils'
import { Ajustes } from './Ajustes'

const updateProfile = vi.fn()
const signOut = vi.fn()

vi.mock('@/features/auth/AuthProvider', () => ({
  useSession: () => ({ session: { user: { id: 'u1' } }, loading: false }),
}))
vi.mock('@/features/profile/useBootstrap', () => ({
  useBootstrap: () => ({
    data: {
      profile: { id: 'u1', display_name: 'Leo', fish_variant: 'guppy', accent: 'blue' },
      groupId: 'g1',
    },
  }),
}))
vi.mock('@/features/profile/mutations', () => ({
  updateProfile: (...args: unknown[]) => updateProfile(...args),
}))
vi.mock('@/features/group/queries', () => ({
  useGroup: () => ({ data: { id: 'g1', name: 'Casa', invite_code: 'ABC234' } }),
  useMembers: () => ({
    data: [
      { id: 'u1', display_name: 'Leo', fish_variant: 'guppy', accent: 'blue', joined_at: '1' },
      { id: 'u2', display_name: 'Ana', fish_variant: 'guppy', accent: 'pink', joined_at: '2' },
    ],
  }),
}))
vi.mock('@/lib/supabase', () => ({
  supabase: { auth: { signOut: (...args: unknown[]) => signOut(...args) } },
}))
vi.mock('@/features/bottles/queries', () => ({ useBottles: () => ({ data: [] }) }))
vi.mock('@/features/bottles/mutations', () => ({
  createBottle: vi.fn(),
  updateBottle: vi.fn(),
  archiveBottle: vi.fn(),
}))
const installMock = vi.hoisted(() => vi.fn())
vi.mock('@/features/pwa/useInstallPrompt', () => ({ useInstallPrompt: () => installMock() }))
const syncStatus = vi.hoisted(() => ({ offline: false, stale: false }))
vi.mock('@/features/entries/queries', () => ({
  useEntries: () => ({ data: [] }),
  useSyncStatus: () => ({ ...syncStatus }),
}))

describe('Ajustes', () => {
  beforeEach(() => {
    localStorage.clear()
    clearShot()
    updateProfile.mockReset().mockResolvedValue(undefined)
    signOut.mockReset().mockResolvedValue({ error: null })
    syncStatus.offline = false
    syncStatus.stale = false
    installMock.mockReset().mockReturnValue({ install: null, iphone: false })
  })

  it('shows group name, invite code and members', () => {
    renderWithProviders(<Ajustes />)
    expect(screen.getByText('Casa')).toBeInTheDocument()
    expect(screen.getByText('ABC234')).toBeInTheDocument()
    expect(screen.getByText('Leo, Ana')).toBeInTheDocument()
  })

  it('saves an edited name', async () => {
    renderWithProviders(<Ajustes />)
    const field = screen.getByLabelText('Nome')
    await userEvent.clear(field)
    await userEvent.type(field, 'Leonardo')
    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }))
    expect(updateProfile).toHaveBeenCalledWith('u1', { display_name: 'Leonardo' })
  })

  it('changes the accent color', async () => {
    renderWithProviders(<Ajustes />)
    await userEvent.click(screen.getByRole('button', { name: 'Rosa' }))
    expect(updateProfile).toHaveBeenCalledWith('u1', { accent: 'pink' })
  })

  it('marks the chosen accent swatch as pressed', () => {
    renderWithProviders(<Ajustes />)
    expect(screen.getByRole('button', { name: 'Azul', pressed: true })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Rosa', pressed: false })).toBeInTheDocument()
  })

  it('shows an error when saving the name fails', async () => {
    updateProfile.mockRejectedValueOnce(new Error('down'))
    renderWithProviders(<Ajustes />)
    const field = screen.getByLabelText('Nome')
    await userEvent.clear(field)
    await userEvent.type(field, 'Leonardo')
    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }))
    expect(await screen.findByText('Algo deu errado. Tente de novo.')).toBeInTheDocument()
  })

  it('says why the name cannot be saved yet', async () => {
    renderWithProviders(<Ajustes />)
    const field = screen.getByLabelText('Nome')
    await userEvent.clear(field)
    await userEvent.type(field, 'L')
    expect(screen.getByText('Use pelo menos 2 caracteres')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Salvar' })).not.toBeInTheDocument()
  })

  it('shows the offline pill in the header', () => {
    syncStatus.offline = true
    renderWithProviders(<Ajustes />)
    expect(screen.getByText('Sem conexão')).toBeInTheDocument()
  })

  it('hides the copy button when the clipboard API is unavailable', () => {
    renderWithProviders(<Ajustes />)
    expect(screen.queryByRole('button', { name: 'Copiar código' })).not.toBeInTheDocument()
  })

  it('signs out only on the second tap', async () => {
    renderWithProviders(<Ajustes />)
    await userEvent.click(screen.getByRole('button', { name: 'Sair' }))
    expect(signOut).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: 'Sair mesmo?' }))
    expect(signOut).toHaveBeenCalled()
  })

  it('shows the app version and build date under Sair', () => {
    renderWithProviders(<Ajustes />)
    expect(screen.getByText(/^Versão \d+\.\d+\.\d+ · \d{2}\/\d{2}\/\d{4}$/)).toBeInTheDocument()
  })

  it('has a way back to the Aquário, and your own fish in the water', () => {
    renderWithProviders(<Ajustes />)
    expect(screen.getByRole('heading', { level: 1, name: 'Ajustes' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Fechar' })).toHaveAttribute('href', '/aquario')
    expect(currentShot()).toMatchObject({ biome: 'rio', cast: [{ key: 'u1', fish: 'guppy' }] })
  })

  it('offers the themes, and says which one is on', async () => {
    renderWithProviders(<Ajustes />)
    expect(screen.getByRole('heading', { name: 'Tema' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Areia' }))
    expect(screen.getByText('Areia')).toBeInTheDocument()
  })

  it('turns the scenery off and on, per device', async () => {
    renderWithProviders(<Ajustes />)
    const scenery = screen.getByRole('switch', { name: /Cenário/ })
    expect(scenery).toBeChecked()
    await userEvent.click(scenery)
    expect(scenery).not.toBeChecked()
    expect(localStorage.getItem('gymfishes:tube')).toBe('agua')
    await userEvent.click(scenery)
    expect(localStorage.getItem('gymfishes:tube')).toBe('cenario')
  })

  it('offers Instalar o app only when the browser can install', async () => {
    const { unmount } = renderWithProviders(<Ajustes />)
    expect(screen.queryByRole('button', { name: 'Instalar o app' })).toBeNull()
    unmount()
    const install = vi.fn().mockResolvedValue(undefined)
    installMock.mockReturnValue({ install, iphone: false })
    renderWithProviders(<Ajustes />)
    await userEvent.click(screen.getByRole('button', { name: 'Instalar o app' }))
    expect(install).toHaveBeenCalledTimes(1)
  })

  it('shows the iPhone hint instead on an iPhone browser', () => {
    installMock.mockReturnValue({ install: null, iphone: true })
    renderWithProviders(<Ajustes />)
    expect(screen.getByText(/Adicionar à Tela de Início/)).toBeInTheDocument()
  })
})

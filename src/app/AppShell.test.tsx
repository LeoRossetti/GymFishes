import { afterEach, describe, expect, it, vi } from 'vitest'
import { screen, waitForElementToBeRemoved, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Routes, useOutletContext } from 'react-router'
import { pinToday } from '@/features/natal/natal.fixture'
import { renderWithProviders } from '@/test/utils'
import { AppShell, type ShellContext } from './AppShell'

vi.mock('@/features/auth/AuthProvider', () => ({
  useSession: () => ({ session: { user: { id: 'u1' } }, loading: false }),
}))
vi.mock('@/features/profile/useBootstrap', () => ({
  useBootstrap: () => ({ data: { profile: { id: 'u1' }, groupId: 'g1' } }),
}))
vi.mock('@/features/entries/realtime', () => ({ useRealtimeEntries: () => {} }))
vi.mock('@/features/group/queries', () => ({ useMembers: () => ({ data: [] }) }))
vi.mock('@/features/entries/queries', () => ({ useEntries: () => ({ data: [] }) }))

const update = vi.hoisted(() => ({ ready: false, apply: vi.fn(() => Promise.resolve()) }))
vi.mock('@/features/pwa/registerSW', () => ({
  useAppUpdate: () => ({ ready: update.ready, apply: update.apply }),
}))

function Boom(): never {
  throw new Error('boom')
}

describe('AppShell', () => {
  afterEach(() => {
    vi.useRealTimers()
    update.ready = false
  })

  it('resets the error boundary when the route changes', async () => {
    renderWithProviders(
      <Routes>
        <Route element={<AppShell />}>
          <Route path="/hoje" element={<Boom />} />
          <Route path="/aquario" element={<p>aquario ok</p>} />
        </Route>
      </Routes>,
      { route: '/hoje' },
    )
    expect(screen.getByText('Algo quebrou nesta aba')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('link', { name: /Aquário/ }))
    expect(screen.getByText('aquario ok')).toBeInTheDocument()
  })

  it('replaces the main element when the route changes so tabs open at the top', async () => {
    renderWithProviders(
      <Routes>
        <Route element={<AppShell />}>
          <Route path="/hoje" element={<p>hoje ok</p>} />
          <Route path="/aquario" element={<p>aquario ok</p>} />
        </Route>
      </Routes>,
      { route: '/hoje' },
    )
    const before = document.querySelector('main')
    await userEvent.click(screen.getByRole('link', { name: /Aquário/ }))
    expect(screen.getByText('aquario ok')).toBeInTheDocument()
    expect(document.querySelector('main')).not.toBe(before)
  })

  it('shows the update bar inside the shell when a new build is waiting', () => {
    update.ready = true
    renderWithProviders(
      <Routes>
        <Route element={<AppShell />}>
          <Route path="/hoje" element={<p>hoje ok</p>} />
        </Route>
      </Routes>,
      { route: '/hoje' },
    )
    expect(screen.getByRole('status')).toHaveTextContent('Nova versão disponível')
  })

  it('scrolls the screen inside a scroll region and keeps the tab bar as a sibling below it', () => {
    renderWithProviders(
      <Routes>
        <Route element={<AppShell />}>
          <Route path="/hoje" element={<p>hoje ok</p>} />
        </Route>
      </Routes>,
      { route: '/hoje' },
    )
    const main = screen.getByRole('main')
    // A flex column, so a screen of water and shore can fill it to the tab bar.
    expect(main).toHaveClass('scroll-region', 'flex', 'flex-col')
    expect(main).toContainElement(screen.getByText('hoje ok'))
    const nav = screen.getByRole('navigation', { name: 'Abas' })
    expect(nav).not.toHaveClass('fixed')
    expect(main.compareDocumentPosition(nav) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('the update bar is a row between the screen and the tab bar, not a floating box', () => {
    update.ready = true
    renderWithProviders(
      <Routes>
        <Route element={<AppShell />}>
          <Route path="/hoje" element={<p>hoje ok</p>} />
        </Route>
      </Routes>,
      { route: '/hoje' },
    )
    const bar = screen.getByRole('status')
    expect(bar).not.toHaveClass('fixed')
    const main = screen.getByRole('main')
    const nav = screen.getByRole('navigation', { name: 'Abas' })
    expect(main.compareDocumentPosition(bar) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(bar.compareDocumentPosition(nav) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('puts the screen out of reach while the add sheet is over it, and gives it back', async () => {
    renderWithProviders(
      <Routes>
        <Route element={<AppShell />}>
          <Route path="/hoje" element={<p>hoje ok</p>} />
        </Route>
      </Routes>,
      { route: '/hoje' },
    )
    const main = screen.getByRole('main')
    expect(main.closest('[inert]')).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Registrar água' }))
    expect(main.closest('[inert]')).not.toBeNull()
    expect(screen.getByRole('navigation', { name: 'Abas', hidden: true }).closest('[inert]')).not.toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Fechar' }))
    expect(main.closest('[inert]')).toBeNull()
  })

  it('hangs the Christmas lights once, above the screen, and takes them down in January', () => {
    pinToday('natal')
    const shell = () =>
      renderWithProviders(
        <Routes>
          <Route element={<AppShell />}>
            <Route path="/hoje" element={<p>hoje ok</p>} />
          </Route>
        </Routes>,
        { route: '/hoje' },
      )
    const { container, unmount } = shell()
    const lights = container.querySelectorAll('[data-natal="luzes"]')
    expect(lights).toHaveLength(1)
    expect(lights[0]!.compareDocumentPosition(screen.getByRole('main')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(lights[0]!.closest('.pointer-events-none')).not.toBeNull()
    unmount()
    pinToday('janeiro')
    expect(shell().container.querySelector('[data-natal="luzes"]')).toBeNull()
  })

  it('keeps what you had typed when the sheet closes by accident', async () => {
    renderWithProviders(
      <Routes>
        <Route element={<AppShell />}>
          <Route path="/hoje" element={<p>hoje ok</p>} />
        </Route>
      </Routes>,
      { route: '/hoje' },
    )
    await userEvent.click(screen.getByRole('button', { name: 'Registrar água' }))
    await userEvent.click(screen.getByRole('button', { name: '+250' }))
    await userEvent.click(screen.getByRole('button', { name: 'Fechar' }))
    await userEvent.click(screen.getByRole('button', { name: 'Registrar água' }))
    const dialogs = await screen.findAllByRole('dialog', { name: 'Registrar água' })
    expect(within(dialogs.at(-1)!).getByRole('button', { name: 'Registrar 250 ml' })).toBeEnabled()
  })

  it('gives the focus back to what opened the sheet, or to the screen when that is gone', async () => {
    let gone = false
    const Day = () => {
      const { openRegister } = useOutletContext<ShellContext>()
      return gone ? <p>dia vazio</p> : <button onClick={() => openRegister()}>Editar</button>
    }
    renderWithProviders(
      <Routes>
        <Route element={<AppShell />}>
          <Route path="/hoje" element={<Day />} />
        </Route>
      </Routes>,
      { route: '/hoje' },
    )
    await userEvent.click(screen.getByRole('button', { name: 'Editar' }))
    await userEvent.keyboard('{Escape}')
    expect(screen.getByRole('button', { name: 'Editar' })).toHaveFocus()
    await waitForElementToBeRemoved(() => screen.queryByRole('dialog'))
    expect(screen.getByRole('button', { name: 'Editar' })).toHaveFocus()

    await userEvent.click(screen.getByRole('button', { name: 'Editar' }))
    gone = true
    await userEvent.keyboard('{Escape}')
    expect(screen.getByText('dia vazio')).toBeInTheDocument()
    expect(screen.getByRole('main')).toHaveFocus()
  })

  it('reopening the sheet gives a fresh dialog instance', async () => {
    renderWithProviders(
      <Routes>
        <Route element={<AppShell />}>
          <Route path="/hoje" element={<p>hoje ok</p>} />
        </Route>
      </Routes>,
      { route: '/hoje' },
    )
    await userEvent.click(screen.getByRole('button', { name: 'Registrar água' }))
    const first = await screen.findByRole('dialog', { name: 'Registrar água' })
    await userEvent.click(screen.getByRole('button', { name: 'Fechar' }))
    await userEvent.click(screen.getByRole('button', { name: 'Registrar água' }))
    const dialogs = await screen.findAllByRole('dialog', { name: 'Registrar água' })
    expect(dialogs[dialogs.length - 1]).not.toBe(first)
  })
})

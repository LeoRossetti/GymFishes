import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router'
import { SHELL_ROUTES, TAB_ROUTES } from './routes'

function Where() {
  return <p>{useLocation().pathname}</p>
}

describe('the routes inside the shell', () => {
  it('has four tabs, and the settings are not one of them', () => {
    expect(TAB_ROUTES.map((r) => r.label)).toEqual(['Hoje', 'Ranking', 'Histórico', 'Aquário'])
    expect(SHELL_ROUTES.map((r) => r.path)).toContain('/aquario/ajustes')
  })

  it('sends the old Perfil address to the Aquário', () => {
    const old = SHELL_ROUTES.find((r) => r.path === '/perfil')
    render(
      <MemoryRouter initialEntries={['/perfil']}>
        <Routes>
          <Route path="/perfil" element={old?.element} />
          <Route path="*" element={<Where />} />
        </Routes>
      </MemoryRouter>,
    )
    expect(screen.getByText('/aquario')).toBeInTheDocument()
  })
})

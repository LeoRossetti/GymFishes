import '@fontsource/nunito/latin-500.css'
import '@fontsource/nunito/latin-700.css'
import '@fontsource/nunito/latin-800.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Navigate, Route, Routes, useNavigate } from 'react-router'
import { useQueryClient } from '@tanstack/react-query'
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client'
import { newQueryClient, persistOptions } from '@/lib/queryClient'
import { applyTheme, readStoredTheme } from '@/features/theme/theme'
import './styles/tokens.css'
import './styles/globals.css'
import { AuthProvider } from '@/features/auth/AuthProvider'
import { AppShell } from '@/app/AppShell'
import { AuthFrame } from '@/app/AuthFrame'
import { Guard } from '@/app/Guard'
import { RedirectIfAuthed } from '@/app/RedirectIfAuthed'
import { SHELL_ROUTES } from '@/app/routes'
import { Login } from '@/screens/auth/Login'
import { SignUp } from '@/screens/auth/SignUp'
import { Onboarding } from '@/screens/onboarding/Onboarding'

const queryClient = newQueryClient()

function OnboardingRoute() {
  const navigate = useNavigate()
  const client = useQueryClient()
  return (
    <Onboarding
      onDone={async () => {
        await client.invalidateQueries({ queryKey: ['bootstrap'] })
        navigate('/hoje', { replace: true })
      }}
    />
  )
}

applyTheme(readStoredTheme())

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <PersistQueryClientProvider
      client={queryClient}
      persistOptions={persistOptions}
    >
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            <Route
              path="/entrar"
              element={
                <RedirectIfAuthed>
                  <AuthFrame>
                    <Login />
                  </AuthFrame>
                </RedirectIfAuthed>
              }
            />
            <Route
              path="/criar-conta"
              element={
                <RedirectIfAuthed>
                  <AuthFrame>
                    <SignUp />
                  </AuthFrame>
                </RedirectIfAuthed>
              }
            />
            <Route
              path="/inicio"
              element={
                <Guard>
                  <AuthFrame>
                    <OnboardingRoute />
                  </AuthFrame>
                </Guard>
              }
            />
            <Route
              element={
                <Guard>
                  <AppShell />
                </Guard>
              }
            >
              {SHELL_ROUTES.map((route) => (
                <Route key={route.path} path={route.path} element={route.element} />
              ))}
            </Route>
            <Route path="*" element={<Navigate to="/hoje" replace />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </PersistQueryClientProvider>
  </StrictMode>,
)

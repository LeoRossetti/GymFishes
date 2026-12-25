import { useEffect, useRef, useState } from 'react'
import { Outlet, useLocation } from 'react-router'
import { AnimatePresence } from 'motion/react'
import { useSession } from '@/features/auth/AuthProvider'
import { CelebrationProvider, useCelebrations } from '@/features/celebrations/CelebrationProvider'
import type { Entry } from '@/features/entries/cache'
import { useRealtimeEntries } from '@/features/entries/realtime'
import { useOutboxFlush } from '@/features/entries/flush'
import { HeaderLights } from '@/features/natal/HeaderLights'
import { useAppUpdate } from '@/features/pwa/registerSW'
import { UpdatePrompt } from '@/features/pwa/UpdatePrompt'
import { useBootstrap } from '@/features/profile/useBootstrap'
import { World } from '@/features/world/World'
import { RegisterSheet } from '@/screens/registrar/RegisterSheet'
import type { Kept } from '@/screens/registrar/useDraft'
import { ToastProvider, useToast } from '@/ui/Toast'
import { wayBack } from '@/ui/wayBack'
import { ErrorBoundary } from './ErrorBoundary'
import { TabBar } from './TabBar'

/** ms the sheet takes to come: a second tap in that time was meant for what was there before. */
const COMING = 500

export type ShellContext = {
  openRegister: (entry?: Entry) => void
  /** The add sheet is over the screen, or still on its way out. */
  covered?: boolean
}

export function AppShell() {
  return (
    <ToastProvider>
      <CelebrationProvider>
        <Shell />
      </CelebrationProvider>
    </ToastProvider>
  )
}

/**
 * The frame (spec M7 §4): a flex column filling `#root`. The water lies behind every tab and never
 * unmounts; the screen fills `<main>` above it, and the update bar and the tab bar are ordinary
 * siblings below, so nothing is fixed to the window and iOS standalone has no document to
 * rubber-band.
 */
function Shell() {
  const [sheet, setSheet] = useState<{ entry?: Entry; id: number } | null>(null)
  const [covered, setCovered] = useState(false)
  const opened = useRef(0)
  const openedAt = useRef(-COMING)
  const toast = useToast()
  const kept = useRef<Kept>(null)
  const goBack = useRef<(() => void) | null>(null)
  const { celebrating } = useCelebrations()
  const location = useLocation()
  const { session } = useSession()
  const bootstrap = useBootstrap(session?.user.id)
  useRealtimeEntries(bootstrap.data?.groupId)
  useOutboxFlush()
  const update = useAppUpdate()

  // What the sheet and a celebration cover is inert, and an inert thing loses the focus and takes none.
  const over = sheet !== null || celebrating
  useEffect(() => {
    if (over) return
    goBack.current?.()
    goBack.current = null
  }, [over])

  function openRegister(entry?: Entry) {
    goBack.current = wayBack(document.activeElement)
    openedAt.current = performance.now()
    toast(null)
    setSheet({ entry, id: ++opened.current })
    setCovered(true)
  }

  return (
    <div className="relative isolate flex min-h-0 flex-1 flex-col">
      {/* It runs up under the status bar. */}
      <div className="absolute inset-x-0 -top-[env(safe-area-inset-top)] bottom-0 -z-10">
        <World />
        {/* The surface is the lightest water, and the placar stands on it: this keeps every name's colour readable. */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[calc(env(safe-area-inset-top)+200px)] bg-linear-to-b from-bg/55 from-45% to-transparent" />
      </div>
      <HeaderLights />
      <div
        className="relative flex min-h-0 flex-1 flex-col"
        onClickCapture={(e) => {
          if (!sheet || performance.now() - openedAt.current > COMING) return
          e.stopPropagation()
          e.preventDefault()
        }}
      >
        <div inert={over} className={`flex min-h-0 flex-1 flex-col transition-opacity duration-200 ease-out ${celebrating ? 'opacity-0' : ''}`}>
          {/* Keyed by route: a tab opens at the top (M9). The remount also resets the error boundary. */}
          <main key={location.pathname} tabIndex={-1} className={`scroll-region flex flex-col outline-none transition-opacity duration-200 ease-out ${over ? 'opacity-0' : ''}`}>
            <ErrorBoundary>
              <Outlet context={{ openRegister, covered } satisfies ShellContext} />
            </ErrorBoundary>
          </main>
          {/* A waiting build applies itself on the next cold open anyway, so the login screen needs no bar. */}
          <UpdatePrompt {...update} />
          <TabBar onRegister={() => openRegister()} />
        </div>
        <AnimatePresence onExitComplete={() => setCovered(false)}>
          {sheet ? <RegisterSheet key={sheet.id} entry={sheet.entry} kept={kept} onClose={() => setSheet(null)} /> : null}
        </AnimatePresence>
      </div>
    </div>
  )
}

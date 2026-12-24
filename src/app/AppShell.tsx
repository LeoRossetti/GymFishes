import { useRef, useState } from 'react'
import { Outlet, useLocation } from 'react-router'
import { AnimatePresence } from 'motion/react'
import { useSession } from '@/features/auth/AuthProvider'
import { CelebrationProvider } from '@/features/celebrations/CelebrationProvider'
import type { Entry } from '@/features/entries/cache'
import { useRealtimeEntries } from '@/features/entries/realtime'
import { useOutboxFlush } from '@/features/entries/flush'
import { useAppUpdate } from '@/features/pwa/registerSW'
import { UpdatePrompt } from '@/features/pwa/UpdatePrompt'
import { useBootstrap } from '@/features/profile/useBootstrap'
import { World } from '@/features/world/World'
import { RegisterSheet } from '@/screens/registrar/RegisterSheet'
import { ToastProvider } from '@/ui/Toast'
import { ErrorBoundary } from './ErrorBoundary'
import { TabBar } from './TabBar'

export type ShellContext = { openRegister: (entry?: Entry) => void }

/**
 * The frame (spec M7 §4): a flex column filling `#root`. The screen scrolls inside `<main>`;
 * the update bar and the tab bar are ordinary siblings below it, so nothing is fixed to the
 * window and iOS standalone has no document to rubber-band. Sheets and celebrations stay
 * fixed overlays on top.
 */
export function AppShell() {
  const [sheet, setSheet] = useState<{ entry?: Entry; id: number } | null>(null)
  const counter = useRef(0)
  const location = useLocation()
  const { session } = useSession()
  const bootstrap = useBootstrap(session?.user.id)
  useRealtimeEntries(bootstrap.data?.groupId)
  useOutboxFlush()
  const update = useAppUpdate()
  return (
    <ToastProvider>
      <CelebrationProvider>
        {/* The water lies behind every tab and never unmounts; it runs up under the status bar. */}
        <div className="relative isolate flex min-h-0 flex-1 flex-col">
          <div className="absolute inset-x-0 -top-[env(safe-area-inset-top)] bottom-0 -z-10">
            <World />
          </div>
          {/* Keyed by route: a tab opens at the top (M9). The remount also resets the error boundary.
              pb-8: the plus rises 18px over the region, so the last card ends 14px clear of it. */}
          <main key={location.pathname} className="scroll-region pb-8">
            <ErrorBoundary>
              <Outlet
                context={{ openRegister: (entry?: Entry) => setSheet({ entry, id: ++counter.current }) } satisfies ShellContext}
              />
            </ErrorBoundary>
          </main>
          {/* A waiting build applies itself on the next cold open anyway, so the login screen needs no bar. */}
          <UpdatePrompt {...update} />
          <AnimatePresence>
            {sheet ? <RegisterSheet key={sheet.id} entry={sheet.entry} onClose={() => setSheet(null)} /> : null}
          </AnimatePresence>
          <TabBar onRegister={() => setSheet({ id: ++counter.current })} />
        </div>
      </CelebrationProvider>
    </ToastProvider>
  )
}

import type { ReactNode } from 'react'
import { World } from '@/features/world/World'

/** The frame for routes outside the tab shell (spec M7 §4.1): the same water behind, no tab bar. */
export function AuthFrame({ children }: { children: ReactNode }) {
  return (
    <div className="relative isolate flex min-h-0 flex-1 flex-col">
      {/* It runs up under the status bar. */}
      <div className="absolute inset-x-0 -top-[env(safe-area-inset-top)] bottom-0 -z-10">
        <World />
      </div>
      <main className="scroll-region flex flex-col">{children}</main>
    </div>
  )
}

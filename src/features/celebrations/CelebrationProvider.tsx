import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { AnimatePresence } from 'motion/react'
import { useQueryClient } from '@tanstack/react-query'
import type { Entry } from '@/features/entries/cache'
import { ALL_FISH_AVAILABLE, fishOf, type FishId } from '@/features/fish/catalog'
import { colourOf } from '@/features/fish/colours'
import { useGroupData } from '@/features/group/useGroupData'
import { updateProfile } from '@/features/profile/mutations'
import { dayKey } from '@/lib/dates'
import { STRINGS } from '@/lib/strings'
import { useToast } from '@/ui/Toast'
import { CelebrationScreen } from './CelebrationScreen'
import { dayStateOf } from './dayState'
import { celebrationText, celebrationsFor, present, type FullScreenCelebration } from './engine'
import { loadSeenUnlocks, saveSeenUnlocks } from './seenUnlocks'

type Celebrations = {
  /** Call with the entries mirror before and after one of *your* inserts (spec §7). True if it takes the whole screen. */
  celebrate: (before: readonly Entry[], after: readonly Entry[]) => boolean
  /** The round-litre caption while it is showing — Hoje puts it on the gap line. */
  inline: string | null
  /** The full screen is up: the shell clears the water for it. */
  celebrating: boolean
}

const CelebrationContext = createContext<Celebrations>({ celebrate: () => false, inline: null, celebrating: false })

export function useCelebrations(): Celebrations {
  return useContext(CelebrationContext)
}

/** How long "2 L hoje" replaces the gap line, from the tap: the longest pour runs out in just under 3 s. */
const INLINE_MS = 4000

/**
 * Runs the engine after each of your registers and owns what it shows: at most one full screen,
 * the rest as one joined toast, the lone round litre inline. `seen_unlocks` (per device) is what
 * makes "exactly once" hold across sessions; it seeds itself the first time it is needed, so a
 * fresh device never re-celebrates fish you already have.
 */
export function CelebrationProvider({ children }: { children: ReactNode }) {
  const { userId, members, loaded } = useGroupData()
  const client = useQueryClient()
  const toast = useToast()
  const [full, setFull] = useState<{ celebration: FullScreenCelebration; lead: boolean } | null>(null)
  const [inline, setInline] = useState<string | null>(null)
  const inlineTimer = useRef<number | undefined>(undefined)

  useEffect(() => () => window.clearTimeout(inlineTimer.current), [])

  const celebrate = useCallback(
    (before: readonly Entry[], after: readonly Entry[]) => {
      // before the history is there every fish would look new, and the ones seen would be forgotten
      if (!userId || !loaded) return false
      const today = dayKey(new Date())
      const ids = members.map((m) => m.id)
      const b = dayStateOf(before, ids, userId, today)
      const a = dayStateOf(after, ids, userId, today)
      // A fish counts as seen only if it was unlocked before this register: the phones stored all
      // thirteen while every fish was open (2026-09-24), and that must not silence the achievements.
      // While every fish is available there is nothing new to celebrate at all.
      const stored = loadSeenUnlocks() ?? b.unlocked
      const seen = ALL_FISH_AVAILABLE ? a.unlocked : new Set([...stored].filter((f) => b.unlocked.has(f)))
      const shown = present(celebrationsFor({ ...b, unlocked: seen }, a))
      // only the fish that got the screen is spent; outranked ones are celebrated at the next register
      saveSeenUnlocks(new Set([...seen, ...(shown.fullScreen?.kind === 'unlock' ? [shown.fullScreen.fish] : [])]))
      if (shown.fullScreen) setFull({ celebration: shown.fullScreen, lead: shown.lead })
      if (shown.toasts.length > 0) toast(shown.toasts.map(celebrationText).join(STRINGS.celebracoes.separador))
      if (shown.inline) {
        setInline(celebrationText(shown.inline))
        window.clearTimeout(inlineTimer.current)
        inlineTimer.current = window.setTimeout(() => setInline(null), INLINE_MS)
      }
      return shown.fullScreen !== null
    },
    [userId, members, loaded, toast],
  )

  const close = useCallback(() => setFull(null), [])

  async function choose(fish: FishId) {
    setFull(null)
    if (!userId) return
    try {
      await updateProfile(userId, { fish_variant: fish })
      await client.invalidateQueries({ queryKey: ['bootstrap'] })
      await client.invalidateQueries({ queryKey: ['members'] })
    } catch {
      toast(STRINGS.erro.generico)
    }
  }

  const celebrating = full !== null
  const value = useMemo(() => ({ celebrate, inline, celebrating }), [celebrate, inline, celebrating])
  const mine = members.find((m) => m.id === userId)
  const me = mine && { key: mine.id, fish: fishOf(mine.fish_variant), colour: colourOf(mine.fish_variant) }
  return (
    <CelebrationContext.Provider value={value}>
      {children}
      <AnimatePresence>
        {full ? (
          <CelebrationScreen key="celebration" celebration={full.celebration} me={me} lead={full.lead} onClose={close} onChoose={choose} />
        ) : null}
      </AnimatePresence>
    </CelebrationContext.Provider>
  )
}

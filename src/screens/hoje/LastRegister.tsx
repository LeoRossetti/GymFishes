import { useEffect, useRef, useState } from 'react'
import type { Entry } from '@/features/entries/cache'
import type { Member } from '@/features/group/queries'
import { memberName } from '@/features/group/useGroupData'
import { formatTime, formatVolume } from '@/lib/format'
import { STRINGS } from '@/lib/strings'
import { ChevronUp } from '@/ui/icons'
import { Wave } from '@/ui/Shore'

/** How much of the shore Hoje shows at rest: this line, clear of the plus that rises over it. */
export const LAST_PX = 68

const LINE = 'flex min-h-12 w-full items-center text-left text-[17px] leading-6 font-bold'
const smooth = (): ScrollBehavior => (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth')

type Props = { entry: Entry | undefined; members: Member[]; userId: string }

/** The day in one line, the first thing ashore. The shore is pulled up like any scroll; a tap here does it for you, and back. */
export function LastRegister({ entry, members, userId }: Props) {
  const ref = useRef<HTMLButtonElement>(null)
  const [up, setUp] = useState(false)
  const scroller = () => ref.current?.closest('[data-ashore]')?.parentElement ?? null

  useEffect(() => {
    const el = scroller()
    if (!el) return
    const on = () => setUp(el.scrollTop > 24)
    el.addEventListener('scroll', on, { passive: true })
    return () => el.removeEventListener('scroll', on)
  }, [entry === undefined])

  if (!entry) return <p className={`${LINE} text-ink-2`}>{STRINGS.hoje.vazio}</p>
  return (
    // it stays at the top of the list, which fades out under it: the way back is always there
    <div className="sticky top-3.5 z-1 -mx-5 bg-bg px-5 after:pointer-events-none after:absolute after:inset-x-0 after:top-full after:h-4 after:bg-linear-to-b after:from-bg after:to-transparent">
      <Wave />
      <button
        ref={ref}
        type="button"
        aria-expanded={up}
        onClick={() => (up ? scroller()?.scrollTo({ top: 0, behavior: smooth() }) : ref.current?.scrollIntoView({ block: 'start', behavior: smooth() }))}
        className={`${LINE} transition-opacity duration-100 active:opacity-60`}
      >
        <span className="truncate">{memberName(members, userId, entry.profile_id)}</span>{' '}
        <span className="mr-2 ml-[0.27em] shrink-0">{STRINGS.hoje.bebeu(formatVolume(entry.total_ml), formatTime(new Date(entry.drank_at)))}</span>
        <ChevronUp size={22} className={`ml-auto shrink-0 text-ink-2 transition-transform duration-200 ease-out motion-reduce:transition-none ${up ? 'rotate-180' : ''}`} />
      </button>
    </div>
  )
}

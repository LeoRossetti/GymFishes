import { useEffect, useRef, type ReactNode } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { fishName, habitatOf, isMystery, unlockLabel, UNLOCKS, type FishId } from '@/features/fish/catalog'
import type { Swimmer } from '@/features/world/shot'
import { STRINGS } from '@/lib/strings'
import { Amount } from '@/ui/Amount'
import { Button } from '@/ui/Button'
import { Check, Flame, Trophy } from '@/ui/icons'
import { useCountUp } from '@/ui/useCountUp'
import { useFreeWater } from '@/ui/useFreeWater'
import { Water } from '@/ui/Water'
import { deep } from './deep'
import { celebrationText, type FullScreenCelebration } from './engine'
import { NinaArrives } from './NinaArrives'
import { useMet } from './useMet'

export const AUTO_DISMISS_MS = 4000

type Props = {
  celebration: FullScreenCelebration
  /** Your own fish: it goes down with a record or a streak. */
  me: Omit<Swimmer, 'ml'> | undefined
  /** The register also took the lead: the unlock screen says it. */
  lead?: boolean
  onClose: () => void
  onChoose: (fish: FishId) => void
}

const OUT = [0.23, 1, 0.32, 1] as const

/**
 * The one full screen a register may earn (spec §7): the water goes deep and dark under it. A record and a streak take
 * your own fish down, and leave after 4 s or on a tap. An unlock starts from what the collection showed, the shadow or
 * the "?", and turns it into the fish; touches are for the fish then, and it waits for an answer.
 */
export function CelebrationScreen({ celebration, me, lead = false, onClose, onChoose }: Props) {
  const reduced = useReducedMotion() ?? false
  const ref = useRef<HTMLDivElement>(null)
  const { headRef, shoreRef, top, bottom } = useFreeWater()
  const fish = celebration.kind === 'unlock' ? celebration.fish : null
  const { met, named } = useMet(fish, reduced)
  const guests = fish ? newcomer(fish, met) : me ? [{ ...me, size: 210 }] : []

  useEffect(() => {
    if (fish) return
    const t = window.setTimeout(onClose, AUTO_DISMISS_MS)
    return () => window.clearTimeout(t)
  }, [fish, onClose])

  useEffect(() => {
    ref.current?.focus({ preventScroll: true })
  }, [])

  return (
    <motion.div
      ref={ref}
      role="dialog"
      aria-modal="true"
      aria-label={celebrationText(celebration)}
      tabIndex={-1}
      onClick={fish ? undefined : onClose}
      onKeyDown={(e) => {
        if (e.key === 'Escape') onClose()
      }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: reduced ? 0.12 : 0.2, ease: 'easeOut' } }}
      transition={{ duration: reduced ? 0.12 : 0.35, ease: 'easeOut' }}
      className={`fixed inset-0 z-50 mx-auto flex max-w-[430px] flex-col overflow-hidden px-5 text-center outline-none ${fish ? 'pointer-events-none' : ''}`}
    >
      <Water biome={habitatOf(fish ?? me?.fish ?? 'guppy') === 'fresh' ? 'rio' : 'mar'} {...deep((top + bottom) / 2, window.innerHeight, guests, !fish || met)} />
      <p role="status" className="sr-only">
        {celebrationText(celebration)}
      </p>
      <div ref={headRef} className="shrink-0 pt-[calc(env(safe-area-inset-top,0px)+44px)]">
        <Head celebration={celebration} lead={lead} />
      </div>
      <div className="flex min-h-0 flex-1 items-center justify-center">
        {fish && isMystery(fish) ? (
          <span
            aria-hidden="true"
            className={`text-[150px] leading-none font-extrabold transition-[opacity,scale] duration-300 ease-out ${met ? 'scale-110 opacity-0 motion-reduce:scale-100' : ''}`}
          >
            {STRINGS.peixes.misterio}
          </span>
        ) : null}
      </div>
      {fish === 'nina' && met ? <NinaArrives top={top} bottom={bottom} still={reduced} /> : null}
      <div ref={shoreRef} className="relative shrink-0 pb-[calc(env(safe-area-inset-bottom,0px)+16px)]">
        {fish ? (
          <Rise on={named} reduced={reduced}>
            <p className="text-[17px] leading-6 font-bold">{fish === 'nina' ? STRINGS.celebracoes.olhaQuem : STRINGS.celebracoes.novoPeixe}</p>
            <h2 className="mt-1 text-[44px] leading-[1.04] font-extrabold tracking-[-0.02em] text-balance">{unbroken(fishName(fish))}</h2>
            <Button className="mt-7" onClick={() => onChoose(fish)}>
              {STRINGS.celebracoes.escolherAgora}
            </Button>
            <Button variant="ghost" className="mt-3" onClick={onClose}>
              {STRINGS.celebracoes.depois}
            </Button>
          </Rise>
        ) : null}
      </div>
    </motion.div>
  )
}

/** "Nina (Big Bilba) e Fred" may break before its bracket or after it, never inside. */
const unbroken = (name: string) => name.replace(/\([^)]*\)/, (inside) => inside.replaceAll(' ', '\u00a0'))

/** Before and after it is met: the same key, so the water turns one into the other where it swims. */
function newcomer(fish: FishId, met: boolean): Omit<Swimmer, 'ml'>[] {
  // Nina is not drawn by the water: `NinaArrives`
  if (fish === 'nina' || (isMystery(fish) && !met)) return []
  return [{ key: 'novo', fish, size: 235, ...(met ? {} : { shadow: true }) }]
}

/** Its room is kept from the start, so nothing moves when it comes; until then nobody can press what is in it. */
function Rise({ on, reduced, children }: { on: boolean; reduced: boolean; children: ReactNode }) {
  return (
    <motion.div
      initial={false}
      animate={on ? { opacity: 1, y: 0 } : { opacity: 0, y: reduced ? 0 : 14 }}
      transition={{ duration: reduced ? 0.12 : 0.45, ease: OUT }}
      className="pointer-events-auto"
      style={{ visibility: on ? 'visible' : 'hidden' }}
    >
      {children}
    </motion.div>
  )
}

function Head({ celebration, lead }: { celebration: FullScreenCelebration; lead: boolean }) {
  switch (celebration.kind) {
    case 'unlock':
      return (
        <>
          <p className="flex items-center justify-center gap-2 text-[22px] leading-7 font-extrabold text-streak">
            <Check size={24} strokeWidth={3} />
            <span className="sr-only">{STRINGS.celebracoes.conquista}: </span>
            {unlockLabel(UNLOCKS[celebration.fish])}
          </p>
          {lead ? (
            <p className="mt-2 flex items-center justify-center gap-1.5 text-[17px] leading-6 font-bold">
              <Trophy size={20} filled />
              {STRINGS.celebracoes.naFrente}
            </p>
          ) : null}
        </>
      )
    case 'record':
      return (
        <>
          <p className="text-[26px] leading-8 font-extrabold">{STRINGS.celebracoes.recorde}</p>
          <Record ml={celebration.ml} />
        </>
      )
    case 'streak':
      return (
        <>
          <p className="flex items-center justify-center gap-1 text-[96px] leading-none font-extrabold tracking-[-0.04em] text-streak">
            <Flame size={76} className="-mr-2" />
            <span>{celebration.days}</span>
          </p>
          <p className="mt-1 text-[26px] leading-8 font-extrabold">{STRINGS.celebracoes.dias}</p>
        </>
      )
  }
}

function Record({ ml }: { ml: number }) {
  return (
    <p className="mt-1 text-[96px] leading-none font-extrabold tracking-[-0.04em] tabular-nums">
      <Amount ml={useCountUp(ml, 0)} unit={0.45} />
    </p>
  )
}

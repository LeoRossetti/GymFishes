import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { habitatOf } from '@/features/fish/catalog'
import { useTheme } from '@/features/theme/useTheme'
import { THEMES } from '@/features/theme/themes'
import { CHEST, chestSvg } from '@/features/world/scenery/chest'
import type { Swimmer } from '@/features/world/shot'
import { STRINGS } from '@/lib/strings'
import { Gear } from '@/screens/aquario/Gear'
import { Stone } from '@/screens/aquario/Stone'
import { Button } from '@/ui/Button'
import { Calendar, ChevronUp } from '@/ui/icons'
import { Shore } from '@/ui/Shore'
import { swipeStep } from '@/ui/swipe'
import { useFreeWater } from '@/ui/useFreeWater'
import { Water } from '@/ui/Water'

type Props = {
  /** Your own fish, by the key it has on every screen: it stays when the welcome goes. */
  me: Omit<Swimmer, 'ml'>
  onClose: (toAquario: boolean) => void
}

/** Whoever is shown swims in the middle of the free water. */
const FULL_ML = 2000

/** The first open of this version: the new things on their own water, one at a time, and out into the Aquário. */
export function Welcome({ me, onClose }: Props) {
  const reduced = useReducedMotion() ?? false
  const ref = useRef<HTMLDivElement>(null)
  const down = useRef<{ x: number; y: number; t: number } | null>(null)
  const { headRef, shoreRef, top, bottom } = useFreeWater()
  const [at, setAt] = useState(0)
  const t = STRINGS.boasVindas
  const pages: { title: string; body: ReactNode; stands?: ReactNode }[] = [
    { title: t.titulo, body: t.agua },
    { title: t.pedras, body: t.pedrasComo, stands: <SecretStones /> },
    { title: t.trocar, body: t.trocarComo, stands: <ShutChest /> },
    { title: t.resto, body: <Places /> },
  ]
  const last = at === pages.length - 1
  const stones = at === 1
  const guest: Omit<Swimmer, 'ml'> = stones ? { key: 'escuro', fish: 'pintado', shadow: true, size: 190 } : { ...me, size: 210 }

  useEffect(() => {
    ref.current?.focus({ preventScroll: true })
  }, [])

  function onPointerDown(e: PointerEvent) {
    const onButton = e.target instanceof Element && e.target.closest('button')
    down.current = e.isPrimary && !onButton ? { x: e.clientX, y: e.clientY, t: e.timeStamp } : null
  }

  function onPointerUp(e: PointerEvent) {
    const from = down.current
    down.current = null
    if (!from) return
    const dx = e.clientX - from.x
    if (Math.abs(dx) <= Math.abs(e.clientY - from.y)) return
    const step = swipeStep(dx, dx / Math.max(1, e.timeStamp - from.t))
    setAt((was) => Math.min(pages.length - 1, Math.max(0, was + step)))
  }

  return (
    <motion.div
      ref={ref}
      role="dialog"
      aria-modal="true"
      aria-label={t.novidades}
      tabIndex={-1}
      onKeyDown={(e) => {
        if (e.key === 'Escape') onClose(false)
      }}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onPointerCancel={() => (down.current = null)}
      exit={{ opacity: 0, transition: { duration: reduced ? 0.12 : 0.2, ease: 'easeOut' } }}
      className="fixed inset-0 z-50 mx-auto flex max-w-[430px] touch-none flex-col overflow-hidden outline-none select-none"
    >
      <Water
        biome={stones || habitatOf(me.fish) === 'fresh' ? 'rio' : 'mar'}
        top={top}
        bottom={bottom}
        fullMl={FULL_ML}
        cast={[{ ...guest, ml: FULL_ML / 2 }]}
      />
      <div ref={headRef} className="shrink-0 pt-[calc(env(safe-area-inset-top,0px)+28px)]" />
      <div className="relative min-h-0 flex-1">
        {pages.map(({ stands }, i) =>
          stands ? (
            <div key={i} className={`absolute inset-x-0 -bottom-1.5 flex items-end justify-center ${turning(i, at)}`}>
              {stands}
            </div>
          ) : null,
        )}
      </div>
      <Shore ref={shoreRef} className="shrink-0 pt-5 pb-[calc(env(safe-area-inset-bottom,0px)+16px)]">
        {/* All in one cell, so the ground is as high for each and nothing jumps. */}
        <div aria-live="polite" className="grid">
          {pages.map(({ title, body }, i) => (
            <div key={i} aria-hidden={i !== at || undefined} className={`col-start-1 row-start-1 ${turning(i, at)}`}>
              <h2 className="text-[26px] leading-8 font-extrabold text-balance">{title}</h2>
              <div className="mt-2 text-[17px] leading-6 font-semibold text-pretty text-ink-2">{body}</div>
            </div>
          ))}
        </div>
        <div className="mt-3 flex min-h-11 items-center justify-between">
          <span aria-hidden="true" className="flex gap-1.5">
            {pages.map((_, i) => (
              <span key={i} className={`h-[3px] w-6 rounded-full transition-colors duration-200 ease-out ${i === at ? 'bg-ink' : 'bg-ink/30'}`} />
            ))}
          </span>
          <button
            type="button"
            onClick={() => onClose(false)}
            className="-mr-3 min-h-11 px-3 text-[17px] font-extrabold text-ink-2 transition-colors duration-100 active:text-ink"
          >
            {last ? t.fechar : t.pular}
          </button>
        </div>
        <Button className="mt-1" onClick={() => (last ? onClose(true) : setAt(at + 1))}>
          {last ? t.irParaOAquario : t.proximo}
        </Button>
      </Shore>
    </motion.div>
  )
}

/** Where a page stands while another is up: to the side it came from, or will come from. */
function turning(i: number, at: number): string {
  const turn = 'transition-[opacity,translate,visibility] duration-200 ease-out motion-reduce:translate-x-0'
  if (i === at) return turn
  return `${turn} invisible opacity-0 ${i < at ? '-translate-x-6' : 'translate-x-6'}`
}

function SecretStones() {
  return (
    <>
      <Stone fish="corydora" width={164} />
      <span className="-ml-4">
        <Stone fish="nina" width={132} />
      </span>
    </>
  )
}

function ShutChest() {
  const ground = THEMES[useTheme().theme].bg
  return (
    <span aria-hidden="true" className="ml-auto flex flex-col items-center pr-6 pb-2.5">
      <span style={{ width: CHEST.width, height: CHEST.height }} dangerouslySetInnerHTML={{ __html: chestSvg(0, ground) }} />
    </span>
  )
}

function Places() {
  const t = STRINGS.boasVindas
  const places = [
    { icon: <ChevronUp size={24} strokeWidth={2.4} />, text: t.seta },
    { icon: <Calendar size={24} />, text: t.historico },
    { icon: <Gear />, text: t.engrenagem },
  ]
  return (
    <ul className="flex flex-col gap-1.5">
      {places.map(({ icon, text }) => (
        <li key={text} className="flex items-start gap-3">
          <span className="flex w-[26px] shrink-0 justify-center text-ink">{icon}</span>
          {text}
        </li>
      ))}
    </ul>
  )
}

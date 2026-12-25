import { useEffect, useRef, type PointerEvent, type ReactNode, type Ref } from 'react'
import { createPortal } from 'react-dom'
import { motion, useDragControls, useReducedMotion } from 'motion/react'
import { shouldCloseSheet } from '@/screens/registrar/sheetGesture'
import { Shore } from '@/ui/Shore'

const RISE = { duration: 0.42, ease: [0.32, 0.72, 0, 1] } as const
const LEAVE = { duration: 0.26, ease: [0.32, 0.72, 0, 1] } as const
const FADE = { duration: 0.12 } as const

type Props = {
  label: string
  onClose: () => void
  /** Its outside, whose height decides how much water stays free. */
  ref?: Ref<HTMLDivElement>
  /** Mounted but lowered: another sheet is up for a moment. */
  away?: boolean
  /** Seconds before it rises. */
  delay?: number
  /** Covers the water; a tap there closes it. Without it the water stays alive and hears its own taps. */
  scrim?: boolean
  /** Only `head` drags it, because the rest scrolls. */
  head?: ReactNode
  /** Stands on the sheet's edge, in the water. */
  crown?: ReactNode
  className?: string
  children: ReactNode
}

/** A piece of shore that rises over the water: dragged down, Escape or the water close it. */
export function Sheet({ label, onClose, ref, away = false, delay = 0, scrim = false, head, crown, className = '', children }: Props) {
  const reduced = useReducedMotion() ?? false
  const drag = useDragControls()
  const panel = useRef<HTMLDivElement>(null)
  /** A finger came down on the scrim: the click of a tap that lifted another sheet off it is not one of its own. */
  const pressed = useRef(false)
  const close = useRef(onClose)
  close.current = onClose

  useEffect(() => {
    if (away) return
    const before = document.activeElement
    panel.current?.focus({ preventScroll: true })
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close.current()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      if (before instanceof HTMLElement) before.focus({ preventScroll: true })
    }
  }, [away])

  const down = reduced ? { opacity: 0 } : { y: '100%' }
  const up = reduced ? { opacity: 1 } : { y: 0 }
  const grab = (e: PointerEvent) => drag.start(e)

  return createPortal(
    <div ref={ref} inert={away} className="pointer-events-none fixed inset-x-0 bottom-0 z-40 mx-auto max-w-[430px]">
      {scrim ? (
        <motion.div
          aria-hidden="true"
          onPointerDown={() => (pressed.current = true)}
          onClick={() => {
            if (pressed.current) onClose()
            pressed.current = false
          }}
          initial={{ opacity: 0 }}
          animate={{ opacity: away ? 0 : 1, transition: { duration: 0.2, delay } }}
          exit={{ opacity: 0, transition: { duration: 0.2 } }}
          className={`fixed inset-0 bg-bg/60 ${away ? '' : 'pointer-events-auto'}`}
        />
      ) : null}
      <motion.div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        initial={down}
        animate={away ? { ...down, transition: reduced ? FADE : LEAVE } : { ...up, transition: reduced ? FADE : { ...RISE, delay } }}
        exit={{ ...down, transition: reduced ? FADE : LEAVE }}
        drag={reduced ? false : 'y'}
        dragListener={!head}
        dragControls={drag}
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0, bottom: 0.9 }}
        dragMomentum={false}
        onDragEnd={(_e, info) => {
          if (shouldCloseSheet(info.offset.y, info.velocity.y)) onClose()
        }}
        className="relative pt-[14px] outline-none!"
      >
        {crown}
        <Shore className={`pointer-events-auto ${className}`}>
          {head ? (
            <div onPointerDown={grab} className="touch-none">
              {head}
            </div>
          ) : null}
          {children}
        </Shore>
      </motion.div>
    </div>,
    document.body,
  )
}

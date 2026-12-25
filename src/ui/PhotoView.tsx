import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'motion/react'
import { STRINGS } from '@/lib/strings'
import { Close } from './icons'

/** A photo on the whole screen. A tap anywhere, or Escape, puts it away; `src` null closes it. */
export function PhotoView({ src, onClose }: { src: string | null; onClose: () => void }) {
  return createPortal(<AnimatePresence>{src ? <Photo key="photo" src={src} onClose={onClose} /> : null}</AnimatePresence>, document.body)
}

function Photo({ src, onClose }: { src: string; onClose: () => void }) {
  const close = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    const before = document.activeElement
    close.current?.focus({ preventScroll: true })
    return () => {
      if (before instanceof HTMLElement) before.focus({ preventScroll: true })
    }
  }, [])
  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label={STRINGS.registros.fotoDoRegistro}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18, ease: 'easeOut' }}
      onClick={onClose}
      onKeyDown={(e) => {
        if (e.key === 'Escape') onClose()
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-bg"
    >
      <img src={src} alt="" className="max-h-full max-w-full object-contain" />
      <button
        ref={close}
        type="button"
        aria-label={STRINGS.registros.fecharFoto}
        className="absolute top-[calc(env(safe-area-inset-top,0px)+8px)] right-3 flex size-11 items-center justify-center rounded-full bg-bg text-ink"
      >
        <Close size={24} />
      </button>
    </motion.div>
  )
}

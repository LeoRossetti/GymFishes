import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react'

const ToastContext = createContext<(msg: string | null) => void>(() => {})

/** Says it for 4 s; `null` takes back what is there. */
export function useToast() {
  return useContext(ToastContext)
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [msg, setMsg] = useState<string | null>(null)
  const reduced = useReducedMotion() ?? false
  const timer = useRef<number | undefined>(undefined)
  const show = useCallback((m: string | null) => {
    setMsg(m)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setMsg(null), 4000)
  }, [])
  return (
    <ToastContext.Provider value={show}>
      {children}
      <AnimatePresence>
        {msg ? (
          <motion.div
            key="toast"
            role="status"
            initial={{ opacity: 0, y: reduced ? 0 : 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: reduced ? 0 : 8 }}
            transition={{ duration: 0.15, ease: 'easeOut' }}
            // over the water of Hoje: clear of the tab bar and of the line with the last register
            className="pointer-events-none fixed bottom-[calc(env(safe-area-inset-bottom,0px)+136px)] left-1/2 z-50 w-max max-w-[calc(100%-40px)] -translate-x-1/2
                       rounded-control border border-line bg-surface-2 px-4 py-2.5 text-center text-[15px] leading-5 font-bold text-ink"
          >
            {msg}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </ToastContext.Provider>
  )
}

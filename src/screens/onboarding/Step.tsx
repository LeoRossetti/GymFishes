import { useEffect, useRef, type ReactNode } from 'react'
import { STRINGS } from '@/lib/strings'
import { Button } from '@/ui/Button'

/** One question on the shore. Its title takes the focus, so a screen reader hears that the step changed. */
export function Step({ title, first = false, children }: { title: string; first?: boolean; children: ReactNode }) {
  const ref = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    if (!first) ref.current?.focus({ preventScroll: true })
  }, [first])
  return (
    <>
      <h1 ref={ref} tabIndex={-1} className="mb-4 text-[26px] leading-8 font-extrabold text-balance outline-none!">
        {title}
      </h1>
      {children}
    </>
  )
}

type AskProps = {
  title: string
  first?: boolean
  busy: boolean
  onSubmit: () => void
  onBack?: () => void
  /** The field. */
  children: ReactNode
}

/** A step with a field: the keyboard's own return key answers it too. */
export function Ask({ title, first, busy, onSubmit, onBack, children }: AskProps) {
  const t = STRINGS.onboarding
  return (
    <Step title={title} first={first}>
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault()
          onSubmit()
        }}
      >
        {children}
        <Button type="submit" disabled={busy} aria-busy={busy || undefined}>
          {busy ? t.salvando : t.continuar}
        </Button>
        {onBack ? (
          <Button type="button" variant="ghost" className="mt-3" disabled={busy} onClick={onBack}>
            {t.voltar}
          </Button>
        ) : null}
      </form>
    </Step>
  )
}

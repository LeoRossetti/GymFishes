import { useState } from 'react'
import { ACCENTS, ACCENT_BG, accentOf } from '@/lib/accents'
import { STRINGS } from '@/lib/strings'
import { Button } from '@/ui/Button'
import { Field } from '@/ui/Field'
import type { useSaveProfile } from './useSaveProfile'

type Props = { name: string; accent: string; saving: ReturnType<typeof useSaveProfile> }

/** Your name, written in the colour it has on every screen. */
export function NameAndColour({ name, accent, saving: { save, busy, error } }: Props) {
  const [typed, setTyped] = useState<string | null>(null)
  const shown = typed ?? name
  const trimmed = shown.trim()
  const changed = trimmed !== name
  const wrong = !changed
    ? undefined
    : trimmed.length < 2
      ? STRINGS.onboarding.nomeCurto
      : trimmed.length > 20
        ? STRINGS.onboarding.nomeLongo
        : undefined
  const mine = accentOf(accent)

  return (
    <section>
      <Field
        label={STRINGS.perfil.nome}
        value={shown}
        maxLength={20}
        autoComplete="nickname"
        error={wrong}
        onChange={(e) => setTyped(e.target.value)}
        style={{ color: `var(--color-accent-${mine})`, fontSize: 17, fontWeight: 800 }}
      />
      {changed && !wrong ? (
        <Button className="mb-5" variant="ghost" disabled={busy} aria-busy={busy || undefined} onClick={() => void save({ display_name: trimmed })}>
          {busy ? STRINGS.perfil.salvando : STRINGS.perfil.salvar}
        </Button>
      ) : null}
      <div role="group" aria-label={STRINGS.perfil.cor}>
        <p aria-hidden="true" className="mb-2.5 text-[15px] leading-5 font-bold text-ink-2">
          {STRINGS.perfil.cor}
        </p>
        <div className="flex justify-between">
          {ACCENTS.map((id) => (
            <button
              key={id}
              type="button"
              aria-label={STRINGS.perfil.cores[id]}
              aria-pressed={id === mine}
              disabled={busy}
              onClick={() => void save({ accent: id })}
              className={`h-11 w-11 rounded-full outline-offset-4 transition-transform duration-150 ease-out active:scale-[0.94] ${ACCENT_BG[id]} ${
                id === mine ? 'ring-[3px] ring-ink ring-offset-[3px] ring-offset-bg' : ''
              }`}
            />
          ))}
        </div>
      </div>
      {error ? (
        <p role="alert" className="mt-4 text-[15px] font-bold text-danger">
          {error}
        </p>
      ) : null}
    </section>
  )
}

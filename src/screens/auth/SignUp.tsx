import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { STRINGS } from '@/lib/strings'
import { Button } from '@/ui/Button'
import { Field } from '@/ui/Field'
import { signUp } from '@/features/auth/api'
import { validateCredentials, type CredentialErrors } from '@/features/auth/validate'
import { Failure, Waterfront } from './Waterfront'

export function SignUp() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<CredentialErrors>({})
  const [failure, setFailure] = useState('')
  const [confirmacao, setConfirmacao] = useState(false)
  const [busy, setBusy] = useState(false)

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    setFailure('')
    setConfirmacao(false)
    const found = validateCredentials(email, password)
    setErrors(found)
    if (found.email || found.password) return

    setBusy(true)
    try {
      const { data, error } = await signUp(email.trim(), password)
      if (error) setFailure(STRINGS.erro.generico)
      else if (!data.session) setConfirmacao(true)
    } catch {
      setFailure(STRINGS.erro.generico)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Waterfront title={STRINGS.app.nome}>
      <form onSubmit={onSubmit} noValidate>
        <Field
          label={STRINGS.auth.email}
          type="email"
          autoComplete="email"
          value={email}
          error={errors.email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <Field
          label={STRINGS.auth.senha}
          type="password"
          autoComplete="new-password"
          value={password}
          error={errors.password}
          onChange={(e) => setPassword(e.target.value)}
        />
        {failure ? <Failure>{failure}</Failure> : null}
        {confirmacao ? (
          <p role="status" className="mb-4 text-[15px] leading-5 font-bold text-ok">
            {STRINGS.auth.confirmeEmail}
          </p>
        ) : null}
        <Button type="submit" disabled={busy} aria-busy={busy || undefined}>
          {busy ? STRINGS.auth.criandoConta : STRINGS.auth.criarConta}
        </Button>
        <Link
          to="/entrar"
          className="mt-2 flex min-h-[48px] items-center justify-center text-[17px] font-bold text-ink-2"
        >
          {STRINGS.auth.jaTenhoConta}
        </Link>
      </form>
    </Waterfront>
  )
}

import { useState } from 'react'
import { useSession } from '@/features/auth/AuthProvider'
import { STARTERS, type FishId } from '@/features/fish/catalog'
import { createGroup, joinGroup } from '@/features/group/mutations'
import { createProfile, updateProfile } from '@/features/profile/mutations'
import { useWorldTap } from '@/features/world/shot'
import { STRINGS } from '@/lib/strings'
import { EVERYONE, Failure, Waterfront } from '@/screens/auth/Waterfront'
import { Button } from '@/ui/Button'
import { Field } from '@/ui/Field'
import { InviteCode } from './InviteCode'
import { StarterPicker } from './StarterPicker'
import { Ask, Step } from './Step'

type Stage = 'nome' | 'peixe' | 'grupo' | 'criar' | 'entrar' | 'codigo'

/** The first run: a name, a fish out of the four in the water, and the group you compete in. */
export function Onboarding({ onDone }: { onDone: () => void }) {
  const { session } = useSession()
  const userId = session?.user.id
  const [stage, setStage] = useState<Stage>('nome')
  const [name, setName] = useState('')
  const [fish, setFish] = useState<FishId | null>(null)
  const [group, setGroup] = useState('')
  const [code, setCode] = useState('')
  const [inviteCode, setInviteCode] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const t = STRINGS.onboarding

  function go(to: Stage) {
    setError('')
    setStage(to)
  }

  async function run(op: (id: string) => Promise<void>) {
    setError('')
    if (!userId) return setError(STRINGS.erro.generico)
    setBusy(true)
    try {
      await op(userId)
    } catch (err) {
      setError(err instanceof Error && err.message.includes('invalid_code') ? t.codigoInvalido : STRINGS.erro.generico)
    } finally {
      setBusy(false)
    }
  }

  function submitName() {
    const trimmed = name.trim()
    if (trimmed.length < 2) return setError(t.nomeCurto)
    if (trimmed.length > 20) return setError(t.nomeLongo)
    void run(async (id) => {
      await createProfile(id, trimmed)
      go('peixe')
    })
  }

  function pick(chosen: FishId) {
    void run(async (id) => {
      await updateProfile(id, { fish_variant: chosen })
      setFish(chosen)
      go('grupo')
    })
  }

  function submitGroup() {
    if (group.trim().length < 1) return setError(STRINGS.erro.generico)
    void run(async (id) => {
      setInviteCode((await createGroup(group, id)).inviteCode)
      go('codigo')
    })
  }

  useWorldTap((key) => {
    const touched = STARTERS.find((id) => id === key)
    if (stage === 'peixe' && !busy && touched) pick(touched)
  })

  return (
    <Waterfront cast={fish ? EVERYONE.filter((s) => s.fish === fish) : EVERYONE}>
      {stage === 'nome' ? (
        <Ask title={t.tituloNome} first busy={busy} onSubmit={submitName}>
          <Field label={t.campoNome} value={name} maxLength={20} autoComplete="nickname" error={error} onChange={(e) => setName(e.target.value)} />
        </Ask>
      ) : null}

      {stage === 'peixe' ? (
        <Step title={t.tituloPeixe}>
          {error ? <Failure>{error}</Failure> : null}
          <StarterPicker busy={busy} onPick={pick} />
        </Step>
      ) : null}

      {stage === 'grupo' ? (
        <Step title={t.tituloGrupo}>
          <Button onClick={() => go('criar')}>{t.criarGrupo}</Button>
          <Button variant="ghost" className="mt-3" onClick={() => go('entrar')}>
            {t.entrarComCodigo}
          </Button>
        </Step>
      ) : null}

      {stage === 'criar' ? (
        <Ask title={t.criarGrupo} busy={busy} onSubmit={submitGroup} onBack={() => go('grupo')}>
          <Field label={t.campoGrupo} value={group} maxLength={40} autoComplete="off" error={error} onChange={(e) => setGroup(e.target.value)} />
        </Ask>
      ) : null}

      {stage === 'entrar' ? (
        <Ask
          title={t.entrarComCodigo}
          busy={busy}
          onSubmit={() =>
            void run(async () => {
              await joinGroup(code)
              onDone()
            })
          }
          onBack={() => go('grupo')}
        >
          <Field
            label={t.campoCodigo}
            value={code}
            maxLength={6}
            autoCapitalize="characters"
            autoCorrect="off"
            autoComplete="off"
            error={error}
            onChange={(e) => setCode(e.target.value)}
          />
        </Ask>
      ) : null}

      {stage === 'codigo' ? <InviteCode code={inviteCode} onDone={onDone} /> : null}
    </Waterfront>
  )
}

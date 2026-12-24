import { STRINGS } from '@/lib/strings'
import { useCopy } from '@/screens/perfil/useCopy'
import { Button } from '@/ui/Button'
import { Step } from './Step'

/** The code for whoever comes next. */
export function InviteCode({ code, onDone }: { code: string; onDone: () => void }) {
  const { copied, copy } = useCopy(code)
  return (
    <Step title={STRINGS.grupo.codigoDoConvite}>
      <p className="text-[44px] leading-[48px] font-extrabold tracking-[4px] select-text">{code}</p>
      <p className="mt-1 mb-5 text-[15px] leading-5 font-semibold text-ink-2">{STRINGS.grupo.mostreEsteCodigo}</p>
      {copy ? (
        <Button className="mb-3" variant="ghost" onClick={copy}>
          {copied ? STRINGS.grupo.copiado : STRINGS.grupo.copiarCodigo}
        </Button>
      ) : null}
      <Button onClick={onDone}>{STRINGS.onboarding.continuar}</Button>
    </Step>
  )
}

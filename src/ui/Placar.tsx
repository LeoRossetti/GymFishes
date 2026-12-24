import type { Ref } from 'react'
import { ACCENT_TEXT, accentOf } from '@/lib/accents'
import { formatVolume } from '@/lib/format'
import { useCountUp } from './useCountUp'

export type Person = { id: string; name: string; accent: string; ml: number }

function Side({ person, right }: { person: Person; right: boolean }) {
  const shown = formatVolume(useCountUp(person.ml))
  const cut = shown.lastIndexOf(' ')
  return (
    <div role="group" aria-label={`${person.name}: ${formatVolume(person.ml)}`} className={`min-w-0 flex-1 ${right ? 'text-right' : ''}`}>
      <span className={`block truncate text-[17px] leading-5 font-extrabold ${ACCENT_TEXT[accentOf(person.accent)]}`}>{person.name}</span>
      <span className="block text-[44px] leading-[46px] font-extrabold tracking-[-1.2px] whitespace-nowrap tabular-nums">
        {shown.slice(0, cut)}
        <span className="text-[22px] tracking-normal"> {shown.slice(cut + 1)}</span>
      </span>
    </div>
  )
}

/**
 * How much each one drank: the first thing on Hoje, Ranking and Histórico, always in the same place
 * (Mergulho §2). `line` is the sentence under it, usually who is ahead.
 */
export function Placar({ people, line, ref }: { people: readonly Person[]; line?: string | null; ref?: Ref<HTMLDivElement> }) {
  return (
    <div ref={ref} className="px-5 pt-2">
      <div className="flex gap-4">
        {people.map((p, i) => (
          <Side key={p.id} person={p} right={i > 0 && i === people.length - 1} />
        ))}
      </div>
      {line ? <p className="mt-1 text-center text-[17px] leading-6 font-bold">{line}</p> : null}
    </div>
  )
}

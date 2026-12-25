import type { ReactNode, Ref } from 'react'
import { ACCENT_TEXT, accentOf } from '@/lib/accents'
import { formatVolume } from '@/lib/format'
import { Amount } from './Amount'
import { useCountUp } from './useCountUp'

export type Person = { id: string; name: string; accent: string; ml: number }

/**
 * px of both numbers, by the characters of the longer one: "1,25 L", "123,4 L", "3784,2 L". Two of a kind stand at
 * least 16px apart on a 320px phone, with one of them 1.2 times bigger.
 */
const sizeFor = (longest: number) => (longest > 7 ? 33 : longest > 6 ? 38 : 48)

/** What a register pours falls behind the words: a shade of the ground close around them. */
const IN_THE_POUR = '0 0 3px var(--color-bg), 0 0 8px var(--color-bg), 0 0 16px var(--color-bg)'

function Side({ person, right, ahead, size, still }: { person: Person; right: boolean; ahead: boolean; size: number; still: boolean }) {
  const shown = useCountUp(person.ml, person.ml, still)
  return (
    <div
      role="group"
      aria-label={`${person.name}: ${formatVolume(person.ml)}`}
      data-ahead={ahead || undefined}
      className={`min-w-0 flex-1 ${right ? 'text-right' : ''}`}
    >
      <span className={`block truncate text-[17px] leading-[22px] font-extrabold ${ACCENT_TEXT[accentOf(person.accent)]}`}>{person.name}</span>
      {/* Whoever drank more has the bigger number. Scaled, so both keep one baseline and nothing around them moves. */}
      <span
        className={`mt-2 block leading-none font-extrabold tracking-[-0.03em] whitespace-nowrap
                    ${still ? '' : 'transition-transform duration-250 ease-out motion-reduce:transition-none'} ${right ? 'origin-[100%_85%]' : '-ml-0.5 origin-[0%_85%]'} ${ahead ? 'scale-[1.2]' : ''}`}
        style={{ fontSize: size }}
      >
        <Amount ml={shown} />
      </span>
    </div>
  )
}

type Props = {
  people: readonly Person[]
  /** The sentence under the numbers, usually who is ahead. */
  line?: string | null
  /** The offline pill: it gets a line of its own, and none while it renders nothing. */
  status?: ReactNode
  /** New amounts land at once, without counting up or growing: for a placar nobody sees right now. */
  still?: boolean
  ref?: Ref<HTMLDivElement>
}

/**
 * How much each one drank: the first thing on Hoje, Ranking and Histórico, always in the same place
 * (Mergulho §2).
 */
export function Placar({ people, line, status, still = false, ref }: Props) {
  const most = Math.max(0, ...people.map((p) => p.ml))
  const size = sizeFor(Math.max(0, ...people.map((p) => formatVolume(p.ml).length)))
  const ahead = people.length > 1 && people.filter((p) => p.ml === most).length === 1
  return (
    <div ref={ref} className="px-5 pt-2" style={{ textShadow: IN_THE_POUR }}>
      <div className="flex gap-4">
        {people.map((p, i) => (
          <Side key={p.id} person={p} right={i > 0 && i === people.length - 1} ahead={ahead && p.ml === most} size={size} still={still} />
        ))}
      </div>
      {line ? <p className="mt-1.5 text-center text-[17px] leading-6 font-bold text-balance">{line}</p> : null}
      <div className="mt-1.5 flex justify-center empty:hidden">{status}</div>
    </div>
  )
}

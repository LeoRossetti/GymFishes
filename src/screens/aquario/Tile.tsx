import type { CSSProperties } from 'react'
import { Fish } from '@/features/fish/Fish'
import { STRINGS } from '@/lib/strings'
import { Check } from '@/ui/icons'
import type { Item } from './collection'
import { Progress } from './Progress'
import { Stone } from './Stone'
import { useNear } from './useNear'

/** The box every drawing gets, so nothing moves when one arrives. */
const FISH_W = 148
const FISH_H = 93

type Props = { item: Item; lit: string; dark: string; onOpen: () => void }

/** A fish in its own water: lit once it is yours, dark until then. */
export function Tile({ item, lit, dark, onOpen }: Props) {
  const { ref, near } = useNear<HTMLLIElement>()
  const { earned, worn, secret, progress } = item
  const t = STRINGS.aquario
  return (
    <li ref={ref} className="flex">
      <button
        type="button"
        onClick={onOpen}
        className={`relative flex w-full flex-col rounded-card px-3 pt-3 pb-3.5 text-left outline-offset-2 transition-transform duration-150 ease-out active:scale-[0.98] ${
          worn ? 'ring-[3px] ring-ink' : ''
        }`}
        style={{ background: earned ? lit : dark }}
      >
        <span
          className="flex items-center justify-center self-center"
          style={{ width: FISH_W, height: FISH_H, '--color-ink-3': 'color-mix(in oklab, var(--color-bg) 78%, #000)' } as CSSProperties}
        >
          {secret ? (
            <Stone fish={item.id} width={104} />
          ) : near ? (
            <Fish variant={item.id} colour={item.colour} size={FISH_W} state={earned ? 'still' : 'locked'} />
          ) : null}
        </span>
        {earned ? (
          <span className="absolute top-2.5 right-2.5 flex h-6 w-6 items-center justify-center rounded-full bg-ok text-ink-on-water">
            <Check size={16} strokeWidth={3.6} />
          </span>
        ) : null}
        <span className="mt-2 text-[17px] leading-[22px] font-extrabold text-balance">{secret ? t.segredo : item.name}</span>
        {earned ? <span className="sr-only">{t.conquistado}</span> : null}
        <span className="mt-0.5 text-[13px] leading-[18px] font-semibold text-pretty">{worn ? t.seuPeixe : item.how}</span>
        {progress ? (
          <span className="mt-auto pt-2.5">
            <Progress {...progress} onWater />
          </span>
        ) : null}
      </button>
    </li>
  )
}

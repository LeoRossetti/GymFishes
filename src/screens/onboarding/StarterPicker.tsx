import { STARTERS, type FishId } from '@/features/fish/catalog'
import { Fish } from '@/features/fish/Fish'
import { useTheme } from '@/features/theme/useTheme'
import { waterCss } from '@/features/world/water'
import { STRINGS } from '@/lib/strings'

/** The four that swim above, by name. */
export function StarterPicker({ busy, onPick }: { busy: boolean; onPick: (fish: FishId) => void }) {
  const { theme } = useTheme()
  return (
    <ul className="grid grid-cols-4 gap-2.5">
      {STARTERS.map((fish) => (
        <li key={fish}>
          <button
            type="button"
            disabled={busy}
            onClick={() => onPick(fish)}
            className="flex w-full flex-col items-center gap-1.5 rounded-control outline-offset-4 transition-transform duration-150 ease-out active:scale-[0.96]"
          >
            <span className="flex h-[72px] w-full items-center justify-center rounded-control" style={{ background: waterCss(theme, 'rio') }}>
              <Fish variant={fish} size={70} state="still" />
            </span>
            <span className="text-[15px] leading-5 font-extrabold">{STRINGS.peixes.nomes[fish]}</span>
          </button>
        </li>
      ))}
    </ul>
  )
}

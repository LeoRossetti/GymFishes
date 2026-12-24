import { STRINGS } from '@/lib/strings'
import { useTubeStyle } from './useTubeStyle'

/** The plants and rocks in the water, or water only (spec M10 §3.7). Per device. */
export function ScenerySwitch() {
  const { style, setStyle } = useTubeStyle()
  const on = style === 'cenario'
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={() => setStyle(on ? 'agua' : 'cenario')}
      className="flex min-h-14 w-full items-center gap-4 text-left"
    >
      <span className="min-w-0 flex-1">
        <span className="block text-[17px] leading-6 font-extrabold">{STRINGS.cenario.titulo}</span>
        <span className="block text-[15px] leading-5 font-semibold text-ink-2">{STRINGS.cenario.oQueE}</span>
      </span>
      <span
        aria-hidden="true"
        className={`flex h-8 w-[52px] shrink-0 items-center rounded-full px-1 transition-colors duration-200 ease-out ${on ? 'bg-water' : 'bg-line'}`}
      >
        <span className={`h-6 w-6 rounded-full bg-ink transition-transform duration-200 ease-out ${on ? 'translate-x-5' : ''}`} />
      </span>
    </button>
  )
}

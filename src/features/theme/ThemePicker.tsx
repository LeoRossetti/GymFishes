import type { Biome } from '@/features/world/shot'
import { waterCss } from '@/features/world/water'
import { STRINGS } from '@/lib/strings'
import { THEMES, THEME_IDS } from './themes'
import { useTheme } from './useTheme'

/**
 * "Tema": five samples of the water you swim in, each over its own ground. They are drawn from that theme's values and
 * not from the current tokens, because the sample is what the theme looks like. Tap applies at once.
 */
export function ThemePicker({ water }: { water: Biome }) {
  const { theme, setTheme } = useTheme()
  return (
    <section aria-labelledby="tema-titulo">
      <h2 id="tema-titulo" className="text-[22px] leading-7 font-extrabold">
        {STRINGS.tema.titulo}
      </h2>
      <p aria-live="polite" className="text-[15px] leading-5 font-semibold text-ink-2">
        {STRINGS.tema.nomes[theme]}
      </p>
      <div className="mt-3 grid grid-cols-5 gap-2.5">
        {THEME_IDS.map((id) => (
          <button
            key={id}
            type="button"
            aria-label={STRINGS.tema.nomes[id]}
            aria-pressed={id === theme}
            onClick={() => setTheme(id)}
            className={`rounded-control outline-offset-4 transition-transform duration-150 ease-out active:scale-[0.96] ${
              id === theme ? 'ring-[3px] ring-ink ring-offset-[3px] ring-offset-bg' : ''
            }`}
          >
            <span
              data-preview
              className="relative block h-[84px] overflow-hidden rounded-control"
              style={{ background: waterCss(id, water) }}
            >
              <svg aria-hidden="true" viewBox="0 0 60 24" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-6 w-full">
                <path d="M0 5C10 0 20 1 30 4s20 4 30 0v20H0Z" fill={THEMES[id].bg} />
              </svg>
            </span>
          </button>
        ))}
      </div>
    </section>
  )
}

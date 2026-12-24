import { ACCENT_BG } from '@/lib/accents'
import { formatVolume } from '@/lib/format'
import { depthsOf, depthY } from './depth'
import { marksOf } from './marks'
import type { Shot, Swimmer } from './shot'

/** px from the edge of the screen, of a bar, and between two of them. */
const [EDGE, BAR, APART] = [10, 6, 3]
const share = (ml: number, { fullMl }: Shot) => Math.min(1, Math.max(0, ml / Math.max(1, fullMl)))

/** The scale at the right edge of the water, with a slim bar for each one, filled up to what they drank (Mergulho §2). */
export function Thermometer({ shot, still }: { shot: Shot; still: boolean }) {
  const { zero, full } = depthsOf(shot)
  const { labels, ticks } = marksOf(shot.fullMl, zero - full)
  const people = shot.cast.flatMap((s) => (s.name && s.accent && !s.ghost && s.ml !== null ? [{ ...s, ml: s.ml, accent: s.accent }] : []))
  const beside = EDGE + people.length * (BAR + APART) + 1
  const glide = still ? '' : 'transition-[transform,height,opacity] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] starting:opacity-0'
  const at = (ml: number) => ({ transform: `translateY(${depthY(ml, shot)}px)` })
  return (
    <div className={`absolute inset-y-0 right-0 ${still ? '' : 'transition-opacity duration-300 starting:opacity-0'}`}>
      {people.map((p, i) => {
        const landing = shot.cast.find((s): s is Swimmer & { ml: number } => s.ghost === true && s.name === p.name && s.ml !== null)
        return (
          // 3px past both ends, so that the round end of a bar has its middle on the mark
          <div
            key={p.key}
            data-bar={p.key}
            className={`absolute top-[-3px] overflow-hidden rounded-full bg-bg/50 ${glide}`}
            style={{ right: EDGE + (people.length - 1 - i) * (BAR + APART), width: BAR, height: zero - full + BAR, transform: `translateY(${full}px)` }}
          >
            {landing ? <Fill data-landing colour={`${ACCENT_BG[p.accent]} opacity-45`} share={share(Math.max(p.ml, landing.ml), shot)} still={still} /> : null}
            <Fill data-fill colour={ACCENT_BG[p.accent]} share={share(landing ? Math.min(p.ml, landing.ml) : p.ml, shot)} still={still} />
          </div>
        )
      })}
      {ticks.map((ml) => (
        <span key={ml} className={`absolute top-[-1px] h-0.5 w-1 rounded-full bg-white/55 ${glide}`} style={{ right: beside, ...at(ml) }} />
      ))}
      {labels.map((ml) => (
        <span key={ml} data-label={ml} className={`absolute top-0 h-0 ${glide}`} style={{ right: beside, ...at(ml) }}>
          <span className="absolute top-[-1px] right-0 h-0.5 w-2 rounded-full bg-white" />
          <span
            className="absolute top-[-8px] right-3 text-[13px] leading-4 font-extrabold whitespace-nowrap text-white"
            style={{ textShadow: '0 0 4px color-mix(in srgb, var(--color-bg) 55%, transparent)' }}
          >
            {ml === 0 ? '0' : formatVolume(ml)}
          </span>
        </span>
      ))}
    </div>
  )
}

type FillProps = { colour: string; share: number; still: boolean; 'data-fill'?: boolean; 'data-landing'?: boolean }

/** As tall as its bar and pushed down out of it, so only a transform moves; with nothing drunk its round top is a dot. */
function Fill({ colour, share, still, ...marks }: FillProps) {
  return (
    <span
      {...marks}
      data-share={share}
      className={`absolute inset-0 rounded-full ${colour} ${still ? '' : 'transition-transform duration-700 ease-[cubic-bezier(0.23,1,0.32,1)]'}`}
      style={{ transform: `translateY(calc((100% - ${BAR}px) * ${1 - share}))` }}
    />
  )
}

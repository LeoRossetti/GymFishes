// The water as a still picture: before the living one is ready, and where there is no WebGL2.
import { useEffect, useRef, useSyncExternalStore } from 'react'
import { Fish } from '@/features/fish/Fish'
import { VIEW_H, VIEW_W } from '@/features/fish/svg/types'
import { homeOf, MOUTH, PANORAMA } from './camera'
import { depthsOf, depthY } from './depth'
import { RAIL } from './marks'
import { onScroll, scrollNow, type Shot, type Swimmer } from './shot'
import { sizeOf } from './size'
import { slotOf } from './slot'
import { onTheme, themeNow } from './theme'
import { waterCss } from './water'

/** The drawing's box for a fish so long from nose to tail. */
const boxOf = (s: Swimmer, { top, bottom }: Shot) => (sizeOf(s, bottom - top) * VIEW_W) / 140

export function StillWater({ shot }: { shot: Shot | null }) {
  const theme = useSyncExternalStore(onTheme, themeNow)
  const strip = useRef<HTMLDivElement>(null)
  const x = shot ? (shot.scroll ?? homeOf(shot.biome)) : homeOf('rio')
  useEffect(
    () =>
      onScroll(() => {
        if (strip.current) strip.current.style.transform = `translateX(${-(scrollNow() ?? x)}px)`
      }),
    [x],
  )
  const depths = shot ? depthsOf(shot) : null
  // the same waterline as the living one, which fades in over this
  const column = depths ? { top: depths.surface, height: depths.floor - depths.surface, borderTop: '2px solid rgb(255 255 255 / 0.4)' } : { top: 0, bottom: 0 }
  return (
    <>
      <div ref={strip} className="absolute inset-y-0 left-0" style={{ width: PANORAMA, transform: `translateX(${-x}px)` }}>
        <div className="absolute inset-x-0" style={{ ...column, background: waterCss(theme, 'rio') }} />
        <div
          className="absolute right-0"
          style={{ ...column, left: MOUTH - 120, background: waterCss(theme, 'mar'), maskImage: 'linear-gradient(90deg, transparent, #000 240px)' }}
        />
        {shot?.scroll === undefined
          ? null
          : [...new Set(shot.cast.flatMap((s) => (s.tank ? [s.tank.left] : [])))].map((left) => (
              <Tank key={left} shot={shot} cast={shot.cast.filter((s) => s.tank?.left === left && s.ml === null)} />
            ))}
      </div>
      {shot && depths
        ? shot.cast.flatMap((s) =>
            (shot.scroll !== undefined && s.ml === null) || s.fish === 'nina'
              ? []
              : [<Swims key={s.key} shot={shot} swimmer={s} across={0.1 + ((shot.cast.findIndex((o) => o.key === (s.ghost ?? s.key)) * 0.7) % 0.9)} middle={s.ml === null ? (shot.top + shot.bottom) / 2 : depthY(s.ml, shot, depths)} />],
          )
        : null}
    </>
  )
}

/** One page of the Aquário: everybody whole, one under the other. */
function Tank({ shot, cast }: { shot: Shot; cast: readonly Swimmer[] }) {
  const tank = cast[0]?.tank
  if (!tank) return null
  const free = shot.bottom - tank.lift - shot.top
  return (
    <div className="absolute inset-y-0" style={{ left: tank.left, width: tank.right - tank.left }}>
      {cast.map((s, i) => (s.fish === 'nina' ? null : <Swims key={s.key} shot={shot} swimmer={s} across={i % 2 ? 0.85 : 0.15} middle={shot.top + free * slotOf(shot.cast, s)} />))}
    </div>
  )
}

/** `across`: 0 at the left edge, 1 at the right one, and whole at both. */
function Swims({ shot, swimmer: s, across, middle }: { shot: Shot; swimmer: Swimmer; across: number; middle: number }) {
  const width = boxOf(s, shot)
  const height = (width * VIEW_H) / VIEW_W
  const bottom = shot.bottom - (s.ml === null ? (s.tank?.lift ?? 0) : 0)
  return (
    <span
      data-swimmer={s.key}
      className="absolute block"
      style={{ left: `calc((100% - ${shot.scale ? RAIL : 0}px) * ${across})`, transform: `translateX(${-across * 100}%)`, top: Math.min(bottom - height, Math.max(shot.top, middle - height / 2)), opacity: s.ghost ? 0.45 : undefined }}
    >
      <span className="block" style={s.shadow ? { filter: 'brightness(0)', opacity: 0.34 } : undefined}>
        <Fish variant={s.fish} colour={s.colour} size={width} />
      </span>
    </span>
  )
}

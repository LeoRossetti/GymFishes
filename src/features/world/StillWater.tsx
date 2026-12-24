// The water as a still picture: before the living one is ready, and where there is no WebGL2.
import { useEffect, useRef, useSyncExternalStore } from 'react'
import { habitatOf } from '@/features/fish/catalog'
import { Fish } from '@/features/fish/Fish'
import { VIEW_H, VIEW_W } from '@/features/fish/svg/types'
import { homeOf, MOUTH, PANORAMA } from './camera'
import { depthsOf, depthY } from './depth'
import { onScroll, scrollNow, type Shot, type Swimmer } from './shot'
import { sizeOf } from './size'
import { onTheme, themeNow } from './theme'
import { waterCss } from './water'

/** The drawing's box for a fish so long from nose to tail. */
const boxOf = (s: Swimmer) => (sizeOf(s) * VIEW_W) / 140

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
        {shot?.scroll === undefined ? null : shot.cast.flatMap((s, i) => (s.ml === null && s.fish !== 'nina' ? [<Swims key={s.key} shot={shot} swimmer={s} left={(habitatOf(s.fish) === 'fresh' ? 0 : MOUTH) + 60 + ((i * 397) % 1080)} middle={shot.top + (shot.bottom - shot.top) * (0.18 + ((i * 0.37) % 0.66))} />] : []))}
      </div>
      {shot && depths
        ? shot.cast.flatMap((s, i) => ((shot.scroll !== undefined && s.ml === null) || s.fish === 'nina' ? [] : [<Swims key={s.key} shot={shot} swimmer={s} left={`${6 + ((i * 40) % 58)}%`} middle={s.ml === null ? (shot.top + shot.bottom) / 2 : depthY(s.ml, shot, depths)} />]))
        : null}
    </>
  )
}

function Swims({ shot, swimmer: s, left, middle }: { shot: Shot; swimmer: Swimmer; left: number | string; middle: number }) {
  const width = boxOf(s)
  const height = (width * VIEW_H) / VIEW_W
  return (
    <span
      data-swimmer={s.key}
      className="absolute block"
      style={{ left, top: Math.min(shot.bottom - height, Math.max(shot.top, middle - height / 2)), opacity: s.ghost ? 0.45 : undefined }}
    >
      <span className="block" style={s.shadow ? { filter: 'brightness(0)', opacity: 0.34 } : undefined}>
        <Fish variant={s.fish} colour={s.colour} size={width} />
      </span>
    </span>
  )
}

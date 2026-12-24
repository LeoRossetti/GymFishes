// Nina (with Fred) in the water: she is not a mesh but an SVG over the canvas, and swims by herself. This gives her the
// water, the depth, the finger and the food that every other fish gets from the shoal.
import { lazy, Suspense, useEffect, useMemo, useRef, useState, type RefObject } from 'react'
import type { NinaHandle } from '@/features/cats/NinaEFred'
import { habitatOf } from '@/features/fish/catalog'
import { isNatal } from '@/features/natal/natal'
import { MOUTH } from './camera'
import { depthY } from './depth'
import type { Cat } from './sides'
import { onFeed, type Shot, type Swimmer } from './shot'
import { sizeOf } from './size'

const NinaEFred = lazy(() => import('@/features/cats/NinaEFred').then((m) => ({ default: m.NinaEFred })))

/** Her corner of the Aquário, px of the panorama: near where the river is first seen. */
const CORNER = { left: 300, right: 960 }
/** What the pair takes, in her lengths. */
const [ACROSS, DOWN] = [1.4, 0.8]

/** Where she lives in this shot: px of the panorama when it scrolls, of the screen when it does not. */
export function waterOf(shot: Shot, s: Swimmer, width: number) {
  const roams = shot.scroll !== undefined && s.ml === null
  const from = habitatOf(s.fish) === 'fresh' ? 0 : MOUTH
  const [left, right] = roams ? [from + CORNER.left, from + CORNER.right] : [0, width]
  const size = Math.min(sizeOf(s), (right - left - 16) / ACROSS, (shot.bottom - shot.top - 8) / DOWN)
  const half = (size * DOWN) / 2 + 4
  const y = s.ml === null ? shot.top + (shot.bottom - shot.top) * 0.55 : depthY(s.ml, shot)
  return { roams, size, water: { left, top: shot.top, right, bottom: shot.bottom }, target: { x: (left + right) / 2, y: Math.min(shot.bottom - half, Math.max(shot.top + half, y)) } }
}

export type Pets = Map<string, { tap: (x: number, y: number) => boolean; /** Where the screen holds her; null while she is on her way or roams. */ at: () => Cat | null }>

/** `pan` holds what moves with the panorama; `x` is where the camera is now. */
export function Nina({ shot, swimmer, width, still, pets, x }: { shot: Shot; swimmer: Swimmer; width: number; still: boolean; pets: RefObject<Pets>; x: () => number }) {
  const { key, ghost, shadow } = swimmer
  const nina = useRef<NinaHandle>(null)
  const { roams, size, water, target } = waterOf(shot, swimmer, width)
  const [asleep, setAsleep] = useState(false)
  const { left, right } = water

  useEffect(() => {
    const all = pets.current
    if (ghost) return
    all.set(key, {
      tap: (px, py) => nina.current?.tap(px + (roams ? x() : 0), py) ?? false,
      at: () => (roams || !nina.current ? null : { ...nina.current.at(), tall: size * DOWN }),
    })
    return () => void all.delete(key)
  }, [key, ghost, roams, size, pets, x])

  useEffect(() => onFeed((who) => who === key && nina.current?.eat()), [key])

  // scrolled out of sight she stops where she is
  useEffect(() => {
    const look = () => setAsleep(roams && (x() > right + 60 || x() + width < left - 60))
    look()
    if (!roams) return
    const every = window.setInterval(look, 300)
    return () => window.clearInterval(every)
  }, [roams, left, right, width, x])

  const { top, bottom } = water
  const [tx, ty] = [target.x, target.y]
  const area = useMemo(() => ({ left, top, right, bottom }), [left, top, right, bottom])
  const goal = useMemo(() => ({ x: tx, y: ty }), [tx, ty])
  return (
    <div
      data-swimmer={key}
      className="absolute inset-y-0 left-0"
      style={{ width: roams ? right : width, opacity: ghost ? 0.45 : shadow ? 0.34 : undefined, filter: shadow ? 'brightness(0)' : undefined }}
    >
      <Suspense>
        <NinaEFred ref={nina} water={area} size={size} target={goal} place={roams || ghost ? goal : undefined} still={still || asleep} hats={isNatal()} />
      </Suspense>
    </div>
  )
}

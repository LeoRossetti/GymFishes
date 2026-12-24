// Nina (with Fred) in the water: she is not a mesh but a canvas of her own over the big one, and swims by herself. This gives her the
// water, the depth, the finger and the food that every other fish gets from the shoal.
import { Suspense, useEffect, useMemo, useRef, useState, type CSSProperties, type RefObject } from 'react'
import { LivingNina } from '@/features/cats/living'
import { onFrame } from '@/features/cats/loop'
import type { NinaHandle } from '@/features/cats/NinaEFred'
import { isNatal } from '@/features/natal/natal'
import { depthY } from './depth'
import { roomOf } from './marks'
import type { Cat } from './sides'
import { onFeed, type Shot, type Swimmer } from './shot'
import { sizeOf } from './size'
import { acrossOf, slotOf } from './slot'

/** px of water between them and the side of the screen. */
const EDGE = 6
/** What the pair takes, in her lengths. */
const [ACROSS, DOWN] = [1.4, 0.8]

/** Where she lives in this shot, px of the screen; in the Aquário that is her `page`, which begins there in the panorama. */
export function waterOf(shot: Shot, s: Swimmer, width: number) {
  const tank = shot.scroll !== undefined && s.ml === null ? s.tank : undefined
  const { top } = shot
  const bottom = shot.bottom - (tank?.lift ?? 0)
  const { wide, right } = roomOf(shot, width, EDGE)
  const size = Math.min(sizeOf(s, bottom - top), (wide - 16) / ACROSS, (bottom - top - 8) / DOWN)
  const half = (size * DOWN) / 2 + 4
  const y = s.ml === null ? top + (bottom - top) * slotOf(shot.cast, s) : depthY(s.ml, shot)
  return { page: tank?.left ?? null, size, water: { left: EDGE, top, right, bottom }, target: { x: wide * (tank ? 0.5 : acrossOf(shot, s.ghost ?? s.key)), y: Math.min(bottom - half, Math.max(top + half, y)) } }
}

export type Pets = Map<string, { tap: (x: number, y: number) => boolean; /** Where the screen holds her; null while she is on her way or roams. */ at: () => Cat | null }>

/** `pan` holds what moves with the panorama; `x` is where the camera is now. */
export function Nina({ shot, swimmer, width, still, pets, x }: { shot: Shot; swimmer: Swimmer; width: number; still: boolean; pets: RefObject<Pets>; x: () => number }) {
  const { key, shadow } = swimmer
  const root = useRef<HTMLDivElement>(null)
  const nina = useRef<NinaHandle>(null)
  const { page, size, water, target } = waterOf(shot, swimmer, width)
  const next = shot.cast.find((s) => s.ghost === key)
  const to = next && waterOf(shot, next, width).target.y
  const roams = page !== null
  const [asleep, setAsleep] = useState(false)
  const { left, right } = water

  useEffect(() => {
    const all = pets.current
    all.set(key, {
      tap: (px, py) => nina.current?.tap(px + (page === null ? 0 : x() - page), py) ?? false,
      at: () => (roams || !nina.current ? null : { ...nina.current.at(), tall: size * DOWN, to }),
    })
    return () => void all.delete(key)
  }, [key, page, roams, size, to, pets, x])

  useEffect(() => onFeed((who) => who === key && nina.current?.eat()), [key])

  // scrolled out of sight she stops where she is
  useEffect(() => {
    const look = () => setAsleep(page !== null && Math.abs(x() - page) > width)
    look()
    if (page === null) return
    const every = window.setInterval(look, 300)
    return () => window.clearInterval(every)
  }, [page, width, x])

  const { top, bottom } = water
  const [tx, ty] = [target.x, target.y]
  const area = useMemo(() => ({ left, top, right, bottom }), [left, top, right, bottom])
  const goal = useMemo(() => ({ x: tx, y: ty }), [tx, ty])
  return (
    <div
      ref={root}
      data-swimmer={key}
      className="absolute inset-y-0 transition-opacity duration-300 starting:opacity-0"
      style={{ left: page ?? 0, width, opacity: shadow ? 0.34 : undefined, filter: shadow ? 'brightness(0)' : undefined }}
    >
      {to === undefined ? null : <Landing own={root} off={to - ty} still={still} />}
      <Suspense>
        <LivingNina ref={nina} water={area} size={size} target={goal} place={goal} still={still || asleep} hats={isNatal()} />
      </Suspense>
    </div>
  )
}

/** Where she would land: her own picture once more, see-through, `off` px under her. */
function Landing({ own, off, still }: { own: RefObject<HTMLElement | null>; off: number; still: boolean }) {
  const copy = useRef<HTMLCanvasElement>(null)
  useEffect(() => onFrame(() => {
    const from = own.current?.querySelector<HTMLCanvasElement>('[data-fish] canvas')
    const to = copy.current
    if (!from || !to) return
    Object.assign(to, { width: from.width, height: from.height })
    Object.assign(to.style, { width: from.style.width, height: from.style.height, transform: from.style.transform })
    to.getContext('2d')?.drawImage(from, 0, 0)
  }), [own])
  return (
    <div
      data-copy
      className={`absolute inset-0 translate-y-(--off) opacity-45 ${still ? '' : 'transition-transform duration-300 ease-out starting:translate-y-0'}`}
      style={{ '--off': `${off}px` } as CSSProperties}
    >
      <canvas ref={copy} width={1} height={1} className="absolute top-0 left-0" />
    </div>
  )
}

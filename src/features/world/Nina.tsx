// Nina (with Fred) in the water: she is not a mesh but a canvas of her own over the big one, and swims by herself. This gives her the
// water, the depth, the finger and the food that every other fish gets from the shoal.
import { Suspense, useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type RefObject } from 'react'
import { LivingNina } from '@/features/cats/living'
import { onFrame } from '@/features/cats/loop'
import type { NinaHandle } from '@/features/cats/NinaEFred'
import { isNatal } from '@/features/natal/natal'
import { depthY } from './depth'
import type { Shove } from './liquid'
import { roomOf } from './marks'
import { leanApart, type Cat } from './sides'
import { isCovered, onFeed, type Shot, type Swimmer } from './shot'
import { PAIR, sizeOf } from './size'
import { acrossOf, slotOf } from './slot'
import type { Squeeze } from './squeeze'

/** px of water between them and the side of the screen. */
const EDGE = 6
/** What the pair takes across, in her lengths. */
const ACROSS = 1.4
/** px she has at the least, also on a screen with hardly any water. */
const LEAST = 40

/** Her level, or a little off it where she would swim over another Nina. */
function levelOf(shot: Shot, s: Swimmer & { ml: number }): number {
  if (s.ghost) return depthY(s.ml, shot)
  const both = shot.cast.flatMap((o) => (o.key === s.key ? [s] : o.fish !== 'nina' || o.ml === null || o.ghost ? [] : [{ ...o, ml: o.ml }]))
  const at = leanApart(both.map((o) => ({ y: depthY(o.ml, shot), height: sizeOf(o, shot.bottom - shot.top) * PAIR })))
  return at[both.findIndex((o) => o.key === s.key)] ?? depthY(s.ml, shot)
}

/** Does a fish swim at her level? She leaves a half to it. */
function sharesOf(shot: Shot, s: Swimmer, y: number, size: number): boolean {
  if (s.ml === null || s.ghost) return false
  return shot.cast.some((o) => o.key !== s.key && !o.ghost && o.ml !== null && o.fish !== 'nina' && Math.abs(depthY(o.ml, shot) - y) < sizeOf(o, shot.bottom - shot.top) * 0.4 + (size * PAIR) / 2)
}

/** Where she lives in this shot, px of the screen; in the Aquário that is her `page`, which begins there in the panorama. `left`: where that screen begins in what goes along with the panorama. */
export function waterOf(shot: Shot, s: Swimmer, width: number) {
  const tank = shot.scroll !== undefined && s.ml === null ? s.tank : undefined
  const { top } = shot
  const bottom = shot.bottom - (tank?.lift ?? 0)
  const { wide, right } = roomOf(shot, width, EDGE)
  const size = Math.max(LEAST, Math.min(sizeOf(s, bottom - top), (wide - 16) / ACROSS, (bottom - top - 8) / PAIR))
  const half = (size * PAIR) / 2 + 4
  const y = s.ml === null ? top + (bottom - top) * slotOf(shot.cast, s) : levelOf(shot, { ...s, ml: s.ml })
  return { shares: sharesOf(shot, s, y, size), page: tank?.left ?? null, left: tank?.left ?? shot.scroll ?? 0, size, water: { left: EDGE, top, right, bottom }, target: { x: wide * (tank ? 0.5 : acrossOf(shot, s.ghost ?? s.key)), y: Math.min(bottom - half, Math.max(top + half, y)) } }
}

/** The two of them while the shore is pulled up: their middle and their size, 1 for as they were. */
export const pressOf = (squeeze: Squeeze, s: Swimmer, size: number, at: { x: number; y: number }) => squeeze.fish(s, at, [(size * PAIR) / 2, (size * PAIR) / 2], size * ACROSS)

export type Pets = Map<string, {
  tap: (x: number, y: number) => boolean
  /** Where the screen holds her; null while she is on her way or roams. */
  at: () => Cat | null
  /** The water that fell in takes her along for `dt` seconds. */
  rock: (by: Shove, dt: number) => void
  /** Something new is there. */
  visit: (x: number, y: number) => void
  /** The same on a screen whose shore is pulled up, which `press` tells her. */
  seen: () => Cat | null
  press: (squeeze: Squeeze | null) => void
}>

/** `pan` holds what moves with the panorama; `x` is where the camera is now. */
export function Nina({ shot, swimmer, width, still, pets, x, onReady }: { shot: Shot; swimmer: Swimmer; width: number; still: boolean; pets: RefObject<Pets>; x: () => number; /** She is there: her file came later than the others. */ onReady: () => void }) {
  const { key, shadow } = swimmer
  const root = useRef<HTMLDivElement>(null)
  const nina = useRef<NinaHandle>(null)
  const { page, left: begins, size, water, target, shares } = waterOf(shot, swimmer, width)
  const next = shot.cast.find((s) => s.ghost === key)
  const to = next && waterOf(shot, next, width).target.y
  const roams = page !== null
  const [tx, ty] = [target.x, target.y]
  const [asleep, setAsleep] = useState(false)
  const { left, right } = water
  const arrive = useCallback((handle: NinaHandle | null) => {
    nina.current = handle
    if (handle) onReady()
  }, [onReady])

  useEffect(() => {
    const all = pets.current
    const at = () => (roams || !nina.current ? null : { ...nina.current.at(), tall: size * PAIR, to })
    /** Where the river just now has her, wherever in it she is, and what puts the picture of her there. */
    let squeeze: Squeeze | null = null
    const pressed = () => {
      const cat = squeeze && at()
      return cat && { cat, to: pressOf(squeeze!, swimmer, size, cat) }
    }
    all.set(key, {
      tap(px, py) {
        const p = pressed()
        const [ax, ay] = p ? [(px - p.to.x) / p.to.k + p.cat.x, (py - p.to.y) / p.to.k + p.cat.y] : [px + (page === null ? 0 : x() - page), py]
        return nina.current?.tap(ax, ay) ?? false
      },
      at,
      rock(by, dt) {
        const her = at()
        const { x: vx, y: vy } = her ? by(her.x, her.y) : { x: 0, y: 0 }
        if (vx || vy) nina.current?.push(vx * dt, vy * dt)
      },
      visit: (px, py) => nina.current?.visit(px, py),
      seen() {
        const p = pressed()
        return p ? { ...p.cat, x: p.to.x, y: p.to.y, tall: p.cat.tall * p.to.k } : at()
      },
      press(now) {
        squeeze = now
        const p = pressed()
        if (!root.current) return
        root.current.style.transform = p ? `translate(${(p.to.x - tx - (p.cat.x - tx) * p.to.k).toFixed(2)}px, ${(p.to.y - ty - (p.cat.y - ty) * p.to.k).toFixed(2)}px) scale(${p.to.k.toFixed(4)})` : ''
      },
    })
    return () => void all.delete(key)
  }, [key, page, roams, size, to, pets, x, tx, ty, swimmer])

  useEffect(() => onFeed((who) => who === key && nina.current?.eat()), [key])

  // out of sight she stops where she is
  useEffect(() => {
    const look = () => setAsleep(page !== null && (isCovered() || Math.abs(x() - page) > width))
    look()
    if (page === null) return
    const every = window.setInterval(look, 300)
    return () => window.clearInterval(every)
  }, [page, width, x])

  const { top, bottom } = water
  const area = useMemo(() => ({ left, top, right, bottom }), [left, top, right, bottom])
  const goal = useMemo(() => ({ x: tx, y: ty }), [tx, ty])
  return (
    <div
      ref={root}
      data-swimmer={key}
      className="absolute inset-y-0 transition-opacity duration-300 will-change-transform starting:opacity-0"
      style={{ left: begins, width, transformOrigin: `${tx}px ${ty}px`, opacity: shadow ? 0.34 : undefined, filter: shadow ? 'brightness(0)' : undefined }}
    >
      {to === undefined ? null : <Landing own={root} at={() => nina.current?.at().y ?? ty} off={to - ty} half={(size * PAIR) / 2} water={water} still={still} />}
      <Suspense>
        <LivingNina ref={arrive} water={area} size={size} target={goal} place={goal} still={still || asleep} hats={isNatal()} shares={shares} />
      </Suspense>
    </div>
  )
}

type Column = { top: number; bottom: number }

/** px that bring somebody `half` as high back into the water, who would be `off` px under `y`. */
export const insideOf = (y: number, off: number, half: number, { top, bottom }: Column) => Math.min(bottom - half, Math.max(top + half, y + off)) - (y + off)

type LandingProps = { own: RefObject<HTMLElement | null>; /** Her middle just now. */ at: () => number; off: number; half: number; water: Column; still: boolean }

/** Where she would land: her own picture once more, see-through, `off` px under her. */
function Landing({ own, at, off, half, water, still }: LandingProps) {
  const copy = useRef<HTMLCanvasElement>(null)
  const inside = useRef<() => number>(() => 0)
  useEffect(() => void (inside.current = () => insideOf(at(), off, half, water)))
  useEffect(() => onFrame(() => {
    const from = own.current?.querySelector<HTMLCanvasElement>('[data-fish] canvas')
    const to = copy.current
    if (!from || !to) return
    // a new size costs a new canvas
    if (to.width !== from.width || to.height !== from.height) Object.assign(to, { width: from.width, height: from.height })
    Object.assign(to.style, { width: from.style.width, height: from.style.height, transform: `translateY(${inside.current()}px) ${from.style.transform}` })
    const ctx = to.getContext('2d')
    ctx?.clearRect(0, 0, to.width, to.height)
    ctx?.drawImage(from, 0, 0)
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

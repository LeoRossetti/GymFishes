import { useEffect, useId, useImperativeHandle, useLayoutEffect, useRef, useState, type Ref } from 'react'
import { frameOf } from './frame'
import { onFrame } from './loop'
import type { P, Water } from './math'
import { Painter } from './painter'
import { Pair } from './Pair'
import { Specks } from './Specks'
import { Duo } from './swim/duo'

export type NinaHandle = {
  /** A finger on the glass, in the same px as `target`. True if it is on her or on Fred. */
  tap(x: number, y: number): boolean
  /** Feeding time: crumbs come down (she brings her own), and she goes up to meet them. */
  eat(): void
  /** Her middle, in the px of `target`. */
  at(): P
}
export type NinaProps = {
  ref?: Ref<NinaHandle>
  /** The water she may use, px of the positioned parent. In a zoomies she leaves it by the sides. */
  water: Water
  /** Px from nose to tail; the pair takes about 1.4 of this across and 0.8 down. */
  size: number
  /** Where she belongs. She swims the whole width of the water, always about this deep, and goes there when it changes. */
  target: P
  /** Where she is when she first shows. Without it she swims in from the left. */
  place?: P
  /** No loop at all: she stops as she is, or poses on `target` if it is still from the start or moves. */
  still?: boolean
  hats?: boolean
}

/** Nina swimming in the world's water, with Fred. She lives by herself: React draws the pair once, a loop moves it. */
export function NinaEFred({ ref, water, size, target, place, still = false, hats = false }: NinaProps) {
  const id = `nina-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const svg = useRef<SVGSVGElement>(null)
  const painter = useRef<Painter>(null)
  const [duo] = useState(() => new Duo({ water, size, target, place: still ? target : place }))
  const [first] = useState(() => frameOf(duo.cat, duo.fish))
  const { left, top, right, bottom } = water
  const { x, y } = target

  useImperativeHandle(ref, () => ({
    tap: (tx, ty) => (still ? duo.under(tx, ty) !== null : duo.tap(tx, ty)),
    eat: () => { if (!still) duo.eat() },
    at: () => ({ ...duo.cat.pos }),
  }), [duo, still])

  useLayoutEffect(() => {
    if (!svg.current) return
    painter.current = new Painter(svg.current)
    painter.current.paint(duo)
  }, [duo, hats])

  const shown = useRef(false)
  useLayoutEffect(() => {
    const moved = shown.current
    shown.current = true
    if (!moved) return
    duo.set({ water: { left, top, right, bottom }, size, target: { x, y } })
    if (!still) return
    duo.rest()
    painter.current?.paint(duo)
    // `still` alone must not move her: it freezes her where she is
  }, [duo, left, top, right, bottom, size, x, y])

  useEffect(() => (still ? undefined : onFrame((dt) => {
    duo.step(dt)
    painter.current?.paint(duo)
  })), [duo, still])

  return (
    <div aria-hidden="true" data-fish="nina" className="pointer-events-none absolute inset-0 overflow-hidden">
      <svg ref={svg} width="100%" height="100%" className="block overflow-visible">
        <Pair id={id} size={size} hats={hats} frame={first} />
        <Specks bubbles={duo.bubbles.slots.length} crumbs={duo.crumbs.slots.length} />
      </svg>
    </div>
  )
}

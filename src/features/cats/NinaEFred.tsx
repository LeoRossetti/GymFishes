import { useEffect, useImperativeHandle, useLayoutEffect, useRef, useState, type Ref } from 'react'
import { Brush } from './brush'
import { onFrame } from './loop'
import type { P, Water } from './math'
import { Duo } from './swim/duo'

export type NinaHandle = {
  /** A finger on the glass, in the same px as `target`. True if it is on her or on Fred. */
  tap(x: number, y: number): boolean
  /** Feeding time: crumbs come down (she brings her own), and she goes up to meet them. */
  eat(): void
  /** The water takes them along, that many px. */
  push(dx: number, dy: number): void
  /** Something new is there: she goes over and gives it a paw. */
  visit(x: number, y: number): void
  /** Her middle, in the px of `target`. */
  at(): P
}
export type NinaProps = {
  ref?: Ref<NinaHandle>
  /** The water she may use, px of the positioned parent. She never leaves it. */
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
  /** Somebody else swims at her level: she keeps to a half of the water. */
  shares?: boolean
}

/** Nina swimming in the world's water, with Fred. She lives by herself: React only gives her a canvas, a loop paints it. */
export function NinaEFred({ ref, water, size, target, place, still = false, hats = false, shares = false }: NinaProps) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const brush = useRef<Brush>(null)
  const [duo] = useState(() => new Duo({ water, size, target, place: still ? target : place, shares }))
  const { left, top, right, bottom } = water
  const { x, y } = target

  useImperativeHandle(ref, () => ({
    tap: (tx, ty) => (still ? duo.under(tx, ty) !== null : duo.tap(tx, ty)),
    eat: () => { if (!still) duo.eat() },
    push: (dx, dy) => { if (!still) duo.push(dx, dy) },
    visit: (tx, ty) => { if (!still) duo.visit(tx, ty) },
    at: () => ({ ...duo.cat.pos }),
  }), [duo, still])

  useLayoutEffect(() => {
    if (!canvas.current) return
    brush.current = new Brush(canvas.current, hats)
    brush.current.paint(duo)
  }, [duo, hats])

  const shown = useRef(false)
  useLayoutEffect(() => {
    const moved = shown.current
    shown.current = true
    if (!moved) return
    duo.set({ water: { left, top, right, bottom }, size, target: { x, y }, shares })
    if (!still) return
    duo.rest()
    brush.current?.paint(duo)
    // `still` alone must not move her: it freezes her where she is
  }, [duo, left, top, right, bottom, size, x, y, shares])

  useEffect(() => (still ? undefined : onFrame((dt) => {
    duo.step(dt)
    brush.current?.paint(duo)
  })), [duo, still])

  return (
    <div aria-hidden="true" data-fish="nina" className="pointer-events-none absolute inset-0 overflow-hidden">
      <canvas ref={canvas} width={1} height={1} className="absolute top-0 left-0 will-change-transform" />
    </div>
  )
}

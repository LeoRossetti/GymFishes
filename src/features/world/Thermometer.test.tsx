import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { depthsOf, depthY } from './depth'
import { onPour, pour } from './pour'
import type { Shot, Swimmer } from './shot'
import { moveMarks, Thermometer } from './Thermometer'

const me: Swimmer = { key: 'u1', fish: 'betta', ml: 0, name: 'Você', accent: 'blue' }
const ana: Swimmer = { key: 'u2', fish: 'guppy', ml: 1500, name: 'Ana', accent: 'pink' }
const shot = (...cast: Swimmer[]): Shot => ({ biome: 'rio', top: 200, bottom: 640, fullMl: 2000, scale: true, cast })
const show = (s: Shot) => {
  const { container } = render(<Thermometer shot={s} still />)
  const root = container.firstElementChild as HTMLElement
  const all = (what: string) => [...container.querySelectorAll<HTMLElement>(what)]
  return { root, all, shares: (what: string) => all(what).map((b) => Number(b.dataset.share)) }
}

describe('the thermometer', () => {
  it('fills for as long as the water runs in', () => {
    const { container, rerender } = render(<Thermometer shot={shot(me, ana)} still={false} />)
    const fill = () => container.querySelector<HTMLElement>('[data-fill]')!.style.transitionDuration
    expect(fill()).toBe('')
    const off = onPour(() => ({ lands: 0, runs: 2 }))
    pour(2000)
    rerender(<Thermometer shot={shot({ ...me, ml: 2000 }, ana)} still={false} />)
    expect(Number.parseFloat(fill())).toBeCloseTo(2.25, 1)
    off()
  })

  it('is marked from 0 at the bottom to 2 L on top', () => {
    const { all } = show(shot(me, ana))
    expect(all('[data-label]').map((l) => l.textContent)).toEqual(['0', '500 ml', '1 L', '1,5 L', '2 L'])
    const { zero, full } = depthsOf(shot())
    expect(all('[data-label]')[0]!.style.transform).toBe(`translateY(${zero}px)`)
    expect(all('[data-label]')[4]!.style.transform).toBe(`translateY(${full}px)`)
  })

  it('has a bar for each one, in the order of the placar, as full as what they drank', () => {
    const { all, shares } = show(shot(me, ana, { ...ana, key: 'u3', name: 'Bia', ml: 2000 }))
    expect(all('[data-bar]').map((b) => b.dataset.bar)).toEqual(['u1', 'u2', 'u3'])
    expect(shares('[data-fill]')).toEqual([0, 0.75, 1])
    expect(all('[data-fill]')[1]).toHaveClass('bg-accent-pink')
  })

  it('has one bar for somebody alone, and none for a fish that is nobody\'s', () => {
    expect(show(shot(me)).all('[data-bar]')).toHaveLength(1)
    expect(show(shot(me, { key: 'neon', fish: 'neon', ml: 700 }, { ...ana, ml: null })).all('[data-bar]')).toHaveLength(1)
  })

  it('shows see-through how far a register would take you, in your own bar', () => {
    const { all, shares } = show(shot({ ...me, ml: 500 }, ana, { ...me, key: 'pouso', ml: 1000, ghost: me.key }))
    expect(all('[data-bar]')).toHaveLength(2)
    expect(shares('[data-landing]')).toEqual([0.5])
    expect(all('[data-landing]')[0]!.closest<HTMLElement>('[data-bar]')!.dataset.bar).toBe('u1')
    expect(shares('[data-fill]')).toEqual([0.25, 0.75])
  })

  it('shows see-through what a smaller register would take away', () => {
    const { shares } = show(shot({ ...me, ml: 1000 }, ana, { ...me, key: 'pouso', ml: 500, ghost: me.key }))
    expect(shares('[data-fill]')).toEqual([0.25, 0.75])
    expect(shares('[data-landing]')).toEqual([0.5])
  })
  it('goes up with the ground, bars and numbers and the marks between, without being drawn again', () => {
    const [there, squeezed] = [show(shot(me, ana)), { ...shot(me, ana), bottom: 400 }]
    moveMarks(there.root, squeezed)
    const drawn = show(squeezed)
    const { zero, full } = depthsOf(squeezed)
    expect(there.all('[data-label]')[0]!.style.transform).toBe(`translateY(${zero}px)`)
    expect(there.all('[data-label]')[4]!.style.transform).toBe(`translateY(${full}px)`)
    expect(there.all('[data-mark]')[0]!.style.transform).toBe(`translateY(${depthY(250, squeezed)}px)`)
    const bar = (w: typeof there) => [w.all('[data-bar]')[1]!.style.transform, w.all('[data-bar]')[1]!.style.height]
    expect(bar(there)).toEqual(bar(drawn))
  })
})

import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { clearShot, currentShot, subscribeShot } from '@/features/world/shot'
import { Waterside } from './Waterside'

const water = { biome: 'mar', cast: [{ key: 'u1', fish: 'guppy', ml: 500 }], fullMl: 2000 } as const

function setup(onSwipe?: (delta: -1 | 1) => void) {
  render(
    <Waterside head={<p>Placar</p>} water={water} shorePx={300} onSwipe={onSwipe}>
      <p>Calendário</p>
    </Waterside>,
  )
}

function drag(el: Element, from: [number, number], to: [number, number]) {
  const at = ([clientX, clientY]: [number, number]) => ({ clientX, clientY, pointerId: 1, isPrimary: true, bubbles: true })
  fireEvent.pointerDown(el, at(from))
  fireEvent.pointerMove(el, at([(from[0] + to[0]) / 2, (from[1] + to[1]) / 2]))
  fireEvent.pointerMove(el, at(to))
  fireEvent.pointerUp(el, at(to))
}

describe('Waterside', () => {
  afterEach(() => {
    clearShot()
    vi.restoreAllMocks()
  })

  it('keeps the head out of the shore, so it never scrolls away', () => {
    setup()
    const shore = screen.getByText('Calendário').closest('[data-ashore]')
    expect(shore).not.toBeNull()
    expect(shore).not.toContainElement(screen.getByText('Placar'))
  })

  it('shows its swimmers in the water', () => {
    setup()
    expect(currentShot()?.cast.map((s) => s.key)).toEqual(['u1'])
    expect(currentShot()?.fullMl).toBe(2000)
  })

  it('slides over the river and leaves it alone: nothing in the water follows the finger', () => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      return this.getAttribute('aria-hidden') ? new DOMRect(0, 700, 393, 76) : new DOMRect(0, 59, 393, 141)
    })
    setup()
    const news = vi.fn()
    const off = subscribeShot(news)
    const scroller = screen.getByText('Calendário').closest('[data-ashore]')!.parentElement!
    for (const scrollTop of [40, 200, 900, 0]) fireEvent.scroll(scroller, { target: { scrollTop } })
    expect(news).not.toHaveBeenCalled()
    expect(currentShot()).toMatchObject({ top: 200, bottom: 700 })
    off()
  })

  it('a sideways swipe on the water asks for the neighbour', () => {
    const onSwipe = vi.fn()
    setup(onSwipe)
    drag(screen.getByText('Placar'), [300, 100], [150, 110])
    expect(onSwipe).toHaveBeenLastCalledWith(1)
    drag(screen.getByText('Placar'), [100, 100], [260, 90])
    expect(onSwipe).toHaveBeenLastCalledWith(-1)
  })

  it('leaves a vertical drag, and any drag ashore, alone', () => {
    const onSwipe = vi.fn()
    setup(onSwipe)
    drag(screen.getByText('Placar'), [200, 100], [260, 400])
    drag(screen.getByText('Calendário'), [300, 400], [100, 400])
    expect(onSwipe).not.toHaveBeenCalled()
  })
})

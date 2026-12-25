import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { clearShot, currentShot, liftNow, subscribeShot } from '@/features/world/shot'
import { Waterside } from './Waterside'

const water = { biome: 'mar', cast: [{ key: 'u1', fish: 'guppy', ml: 500 }], fullMl: 2000 } as const

function setup(onSwipe?: (delta: -1 | 1) => void) {
  return render(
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

  it('takes the river up with it pixel by pixel, without a new view, and never all of it', () => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      return this.getAttribute('aria-hidden') ? new DOMRect(0, 700, 393, 76) : new DOMRect(0, 59, 393, 141)
    })
    const { unmount } = setup()
    const news = vi.fn()
    const off = subscribeShot(news)
    const scroller = screen.getByText('Calendário').closest('[data-ashore]')!.parentElement!
    const pull = (scrollTop: number) => {
      fireEvent.scroll(scroller, { target: { scrollTop } })
      return liftNow()
    }
    expect([pull(1), pull(41), pull(200)]).toEqual([1, 41, 200])
    expect(currentShot()!.bottom - currentShot()!.top - pull(900)!).toBeGreaterThanOrEqual(120)
    // iOS bounces past the end
    expect(pull(-30)).toBe(0)
    expect(news).not.toHaveBeenCalled()
    pull(90)
    unmount()
    expect(liftNow()).toBeNull()
    off()
  })

  it('stays where it was pulled to when less lies on it, until it is let down', () => {
    let tall = 1000
    const { rerender } = setup()
    const scroller = screen.getByText('Calendário').closest('[data-ashore]')!.parentElement!
    const more = () => Number.parseFloat(scroller.querySelector<HTMLElement>('[data-hold]')!.style.height || '0')
    vi.spyOn(scroller, 'clientHeight', 'get').mockReturnValue(400)
    vi.spyOn(scroller, 'scrollHeight', 'get').mockImplementation(() => tall + more())
    const at = (scrollTop: number) => fireEvent.scroll(scroller, { target: { scrollTop } })
    at(600)
    expect(more()).toBe(0)
    tall = 850
    rerender(<Waterside head={<p>Placar</p>} water={water} shorePx={300}><p>Calendário</p></Waterside>)
    expect(more()).toBe(150)
    // iOS bounces at the end, which is not letting it down
    at(630)
    at(600)
    expect(more()).toBe(150)
    at(540)
    expect(more()).toBe(90)
    at(400)
    expect(more()).toBe(0)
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

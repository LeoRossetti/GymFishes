import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mouseScroll } from './mouse'

const pointer = (type: string, x: number, pointerType: string, on: Element) => {
  const e = new MouseEvent(type, { bubbles: true, clientX: x, clientY: 300, button: 0 })
  Object.defineProperties(e, { pointerType: { value: pointerType }, isPrimary: { value: true } })
  on.dispatchEvent(e)
}

describe('the panorama under a mouse', () => {
  let off = () => {}
  const turn = vi.fn()
  beforeEach(() => void vi.useFakeTimers())
  afterEach(() => { off(); document.body.innerHTML = ''; turn.mockReset(); vi.useRealTimers() })
  function open() {
    document.body.innerHTML = '<div><button>?</button></div>'
    const el = document.body.firstElementChild as HTMLElement
    el.scrollLeft = 553
    off = mouseScroll(el, turn)
    return el
  }
  const wheel = (el: Element, o: WheelEventInit) => el.dispatchEvent(new WheelEvent('wheel', o))

  it('turns one page with the wheel, however long it spins', () => {
    const el = open()
    for (let i = 0; i < 4; i++) wheel(el, { deltaY: 120 })
    expect(turn.mock.calls).toEqual([[1, 553]])
    vi.advanceTimersByTime(600)
    wheel(el, { deltaY: -120 })
    expect(turn.mock.calls).toEqual([[1, 553], [-1, 553]])
  })

  it('leaves a sideways wheel to the browser', () => {
    wheel(open(), { deltaX: 120, deltaY: 4 })
    expect(turn).not.toHaveBeenCalled()
  })

  it('is pulled along by a drag, and let go it comes to rest on a page', () => {
    const el = open()
    pointer('pointerdown', 300, 'mouse', el)
    pointer('pointermove', 180, 'mouse', el)
    expect(el.scrollLeft).toBe(673)
    // the page must not snap back under the hand
    expect(el.style.scrollSnapType).toBe('none')
    pointer('pointerup', 180, 'mouse', el)
    expect(turn.mock.calls).toEqual([[1, 553]])
    pointer('pointermove', 80, 'mouse', el)
    expect(el.scrollLeft).toBe(673)
    vi.advanceTimersByTime(700)
    expect(el.style.scrollSnapType).toBe('')
  })

  it('goes back to the same page after a small pull, and a click is no pull', () => {
    const el = open()
    pointer('pointerdown', 300, 'mouse', el)
    pointer('pointermove', 280, 'mouse', el)
    pointer('pointerup', 280, 'mouse', el)
    expect(turn.mock.calls).toEqual([[0, 553]])
    pointer('pointerdown', 300, 'mouse', el)
    pointer('pointermove', 302, 'mouse', el)
    pointer('pointerup', 302, 'mouse', el)
    expect(turn).toHaveBeenCalledTimes(1)
  })

  it('leaves a finger to the browser, and a "?" to be pressed', () => {
    const el = open()
    pointer('pointerdown', 300, 'touch', el)
    pointer('pointermove', 180, 'touch', el)
    pointer('pointerdown', 300, 'mouse', el.querySelector('button')!)
    pointer('pointermove', 180, 'mouse', el)
    expect(el.scrollLeft).toBe(553)
    expect(turn).not.toHaveBeenCalled()
  })
})

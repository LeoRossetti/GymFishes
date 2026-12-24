import { afterEach, describe, expect, it } from 'vitest'
import { mouseScroll } from './mouse'

const pointer = (type: string, x: number, pointerType: string, on: Element) => {
  const e = new MouseEvent(type, { bubbles: true, clientX: x, clientY: 300, button: 0 })
  Object.defineProperties(e, { pointerType: { value: pointerType }, isPrimary: { value: true } })
  on.dispatchEvent(e)
}

describe('the panorama under a mouse', () => {
  let off = () => {}
  afterEach(() => { off(); document.body.innerHTML = '' })
  function open() {
    document.body.innerHTML = '<div><button>?</button></div>'
    const el = document.body.firstElementChild as HTMLElement
    el.scrollLeft = 388
    off = mouseScroll(el)
    return el
  }

  it('goes sideways with the wheel', () => {
    const el = open()
    el.dispatchEvent(new WheelEvent('wheel', { deltaY: 120 }))
    expect(el.scrollLeft).toBe(508)
  })

  it('leaves a sideways wheel to the browser', () => {
    const el = open()
    el.dispatchEvent(new WheelEvent('wheel', { deltaX: 120, deltaY: 4 }))
    expect(el.scrollLeft).toBe(388)
  })

  it('is pulled along by a drag, until the button is let go', () => {
    const el = open()
    pointer('pointerdown', 300, 'mouse', el)
    pointer('pointermove', 180, 'mouse', el)
    expect(el.scrollLeft).toBe(508)
    pointer('pointerup', 180, 'mouse', el)
    pointer('pointermove', 80, 'mouse', el)
    expect(el.scrollLeft).toBe(508)
  })

  it('leaves a finger to the browser, and a "?" to be pressed', () => {
    const el = open()
    pointer('pointerdown', 300, 'touch', el)
    pointer('pointermove', 180, 'touch', el)
    pointer('pointerdown', 300, 'mouse', el.querySelector('button')!)
    pointer('pointermove', 180, 'mouse', el)
    expect(el.scrollLeft).toBe(388)
  })
})

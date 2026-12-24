import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { onGlass } from './touch'

const touch = (el: Element, type: string, x: number, y: number) => {
  const e = new MouseEvent(type, { bubbles: true, clientX: x, clientY: y })
  Object.defineProperty(e, 'isPrimary', { value: true })
  el.dispatchEvent(e)
}

let off = () => {}
const tap = vi.fn()
const hold = vi.fn()

beforeEach(() => {
  vi.useFakeTimers()
  document.body.innerHTML = `
    <div id="root"></div>
    <main><p id="words">água</p><button><i id="icon"></i></button><section data-ashore><p id="sand"></p></section></main>
    <div role="dialog"><p id="sheet"></p></div>`
  off = onGlass(document.querySelector('#root')!, { tap, hold })
})
afterEach(() => {
  off()
  vi.useRealTimers()
  vi.clearAllMocks()
})
const el = (id: string) => document.querySelector(`#${id}`)!

describe('a finger on the glass', () => {
  it('taps wherever there is water, through the words that float on it', () => {
    touch(el('words'), 'pointerdown', 40, 60)
    touch(el('words'), 'pointerup', 42, 61)
    expect(tap).toHaveBeenCalledExactlyOnceWith(40, 60)
    expect(hold).not.toHaveBeenCalled()
  })

  it.each(['icon', 'sand', 'sheet'])('leaves what starts on %s alone', (id) => {
    touch(el(id), 'pointerdown', 40, 60)
    vi.advanceTimersByTime(900)
    touch(el(id), 'pointerup', 40, 60)
    expect(tap).not.toHaveBeenCalled()
    expect(hold).not.toHaveBeenCalled()
  })

  it('is not a tap once it has dragged or the page scrolls', () => {
    touch(el('words'), 'pointerdown', 40, 60)
    touch(el('words'), 'pointermove', 58, 60)
    touch(el('words'), 'pointerup', 58, 60)
    touch(el('words'), 'pointerdown', 40, 60)
    touch(el('words'), 'pointercancel', 40, 60)
    touch(el('words'), 'pointerup', 40, 60)
    vi.advanceTimersByTime(900)
    expect(tap).not.toHaveBeenCalled()
    expect(hold).not.toHaveBeenCalled()
  })

  it('held still it stays, may wander a little, and lifts', () => {
    touch(el('words'), 'pointerdown', 40, 60)
    vi.advanceTimersByTime(600)
    expect(hold).toHaveBeenLastCalledWith({ x: 40, y: 60 })
    touch(el('words'), 'pointermove', 80, 90)
    expect(hold).toHaveBeenLastCalledWith({ x: 80, y: 90 })
    touch(el('words'), 'pointerup', 80, 90)
    expect(hold).toHaveBeenLastCalledWith(null)
    expect(tap).not.toHaveBeenCalled()
  })
})

import { act, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useFreeWater } from './useFreeWater'

const heights: Record<string, { top: number; bottom: number }> = { head: { top: 59, bottom: 170 }, shore: { top: 700, bottom: 776 } }
let resized: () => void = () => {}

function Probe({ say }: { say: (w: { top: number; bottom: number }) => void }) {
  const { headRef, shoreRef, top, bottom } = useFreeWater()
  say({ top, bottom })
  return (
    <>
      <div ref={headRef} data-part="head" />
      <div ref={shoreRef} data-part="shore" />
    </>
  )
}

describe('useFreeWater', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('is the water between the head and the shore, and follows them', () => {
    const watched: Element[] = []
    vi.stubGlobal('ResizeObserver', class {
      constructor(f: () => void) { resized = f }
      observe(el: Element) { watched.push(el) }
      disconnect() {}
    })
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      const { top, bottom } = heights[this.dataset.part ?? ''] ?? { top: 0, bottom: 0 }
      return new DOMRect(0, top, 393, bottom - top)
    })
    const say = vi.fn()
    const { container } = render(<Probe say={say} />)
    // before anything is measured there is no water, not a very flat one
    expect(say.mock.calls[0]![0].bottom).toBeLessThan(say.mock.calls[0]![0].top)
    expect(say).toHaveBeenLastCalledWith({ top: 170, bottom: 700 })
    // a bar comes under the screen: the shore goes up and stays as tall, only what it lies in is shorter
    expect(watched).toContain(container)
    heights.shore = { top: 500, bottom: 576 }
    act(() => resized())
    expect(say).toHaveBeenLastCalledWith({ top: 170, bottom: 500 })
  })
})

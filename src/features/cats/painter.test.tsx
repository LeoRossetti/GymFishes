import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { frameOf } from './frame'
import { reseed } from './math'
import { Painter } from './painter'
import { Pair } from './Pair'
import { Duo } from './swim/duo'

const draw = (duo: Duo, size = 110) => render(<svg><Pair id="n" size={size} hats frame={frameOf(duo.cat, duo.fish)} /></svg>).container.firstElementChild!
/** Everything that moves, in paint order. The hat ends swing by a spring that a first drawing does not know. */
const places = (svg: Element) =>
  [...svg.querySelectorAll('g')].filter((g) => !g.hasAttribute('data-pom')).map((g) => [g.getAttribute('data-set'), g.getAttribute('transform'), g.getAttribute('opacity'), g.getAttribute('visibility') === 'hidden'])

describe('what the loop writes', () => {
  it('is what a fresh drawing of the same moment would show', () => {
    reseed(3)
    const duo = new Duo({ water: { left: 0, top: 0, right: 393, bottom: 700 }, size: 110, target: { x: 196, y: 300 }, place: { x: 196, y: 300 } })
    const svg = draw(duo)
    const painter = new Painter(svg)
    const seen = new Set<string>()
    for (let i = 0; i < 40 * 60; i++) {
      if (i === 600) duo.tap(300, 330)
      if (i === 1500) duo.eat()
      duo.step(1 / 60)
      if (i % 97) continue
      painter.paint(duo)
      seen.add(duo.fish.depth)
      expect(places(svg)).toEqual(places(draw(duo)))
    }
    expect(seen.size).toBeGreaterThan(1)
  }, 20_000)

  it("leaves out the outlines of Fred's scales where they are too thin to see", () => {
    const duo = new Duo({ water: { left: 0, top: 0, right: 393, bottom: 700 }, size: 110, target: { x: 196, y: 300 }, place: { x: 196, y: 300 } })
    const hairlines = (svg: Element) => svg.querySelectorAll('[data-set="fred"] path[stroke][stroke-width="0.6"]').length
    expect(hairlines(draw(duo, 110))).toBeGreaterThan(0)
    expect(hairlines(draw(duo, 60))).toBe(0)
  })
})

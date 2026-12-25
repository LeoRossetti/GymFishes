import { describe, expect, it, vi } from 'vitest'
import { depthY } from './depth'
import { RAIL } from './marks'
import { apart, moveTags, tagAt } from './NameTags'
import type { Shot } from './shot'

const shot: Shot = { biome: 'rio', top: 200, bottom: 640, fullMl: 2000, scale: true, cast: [] }
const at = (x: number, y: number, half = 20, down = 30) => tagAt({ key: 'me', x, y, down }, half, shot, 393)

describe('two names', () => {
  const pair = (x: number, y: number, lowest = 600) => {
    // the first is of the one who drank more, or of you
    const [a, b] = apart([{ x: 150, y: 400, half: 20 }, { x: 150 + x, y: 400 + y, half: 25 }], lowest)
    return { a: 400 + a!, b: 400 + y + b! }
  }

  it('are where they belong while they do not meet', () => {
    expect(pair(80, 0)).toEqual({ a: 400, b: 400 })
    expect(pair(0, 30)).toEqual({ a: 400, b: 430 })
  })

  it('stay with their fish when who drank less swims well over the other, with no jump on the way there', () => {
    for (const y of [-30, -60, -140]) expect(pair(0, y)).toEqual({ a: 400, b: 400 + y })
    let last = pair(0, 0)
    for (let y = -0.5; y > -40; y -= 0.5) {
      const now = pair(0, y)
      expect(Math.abs(now.a - last.a)).toBeLessThan(2)
      expect(Math.abs(now.b - last.b)).toBeLessThan(2)
      last = now
    }
  })

  it('make way up and down, whichever fish is just over the other', () => {
    for (const y of [-15, 0, 12]) {
      const { a, b } = pair(10, y)
      expect(b - a).toBeCloseTo(22, 5)
      expect(400 - a).toBeCloseTo(b - 400 - y, 5)
    }
  })

  it('do it little by little as they come closer', () => {
    const gap = (x: number) => { const { a, b } = pair(x, 0); return b - a }
    expect(gap(60)).toBeLessThan(5)
    expect(gap(54)).toBeGreaterThan(gap(58))
  })

  it('leave the lower one over the shore', () => expect(pair(0, 0, 404)).toEqual({ a: 382, b: 404 }))
})

it('measures a name once, not on every frame', () => {
  const tags = document.createElement('div')
  tags.innerHTML = '<span data-tag="me">Você</span>'
  const wide = vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(44)
  const shot: Shot = { biome: 'rio', top: 200, bottom: 700, fullMl: 2000, scale: true, cast: [{ key: 'me', fish: 'betta', ml: 500 }] }
  for (const x of [100, 101, 102]) moveTags(tags, [{ key: 'me', x, y: 400, down: 20 }], shot, 393)
  expect(wide).toHaveBeenCalledTimes(1)
  tags.firstElementChild!.textContent = 'Leonardo'
  moveTags(tags, [{ key: 'me', x: 100, y: 400, down: 20 }], shot, 393)
  expect(wide).toHaveBeenCalledTimes(2)
  wide.mockRestore()
})

describe('where a name goes', () => {
  it('is right under its fish', () => expect(at(150, 400)).toEqual({ x: 150, y: 435 }))

  it('stays on the screen and off the thermometer, however long it is', () => {
    expect(at(5, 400).x).toBe(26)
    expect(at(300, 400, 60).x).toBe(393 - RAIL - 66)
  })

  it('stays over the shore, also under a fish that drank nothing', () => {
    // the wave of the shore stands 11px over its foot, and a name is 20px high
    expect(at(150, 630).y).toBeLessThanOrEqual(640 - 11 - 20)
    const low = { ...shot, bottom: 320 }
    expect(tagAt({ key: 'me', x: 150, y: depthY(0, low), down: 40 }, 20, low, 393).y).toBeLessThanOrEqual(320 - 11 - 20)
  })
})

import { describe, expect, it } from 'vitest'
import { depthY } from './depth'
import { RAIL } from './marks'
import { tagAt } from './NameTags'
import type { Shot } from './shot'

const shot: Shot = { biome: 'rio', top: 200, bottom: 640, fullMl: 2000, scale: true, cast: [] }
const at = (x: number, y: number, half = 20, down = 30) => tagAt({ key: 'me', x, y, down }, half, shot, 393)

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

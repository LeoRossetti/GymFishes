import { describe, expect, it } from 'vitest'
import type { FishArt, Layer } from '@/features/fish/svg/types'
import { measureOf } from './measure'
import type { Drawing } from './art'

const LINE = '#0B1431'
const SKIN = '#AA5522'
/** 40 long and 20 high in the middle of the art. */
const body = 'M60 40 H100 V60 H60 Z'
const drawn: Layer = { d: body, fill: SKIN, stroke: LINE, strokeWidth: 2 }
const tail: Layer = { d: 'M60 50 L40 35 V65 Z', fill: '#334455' }
const fish = (o: Partial<FishArt> = {}): Drawing => ({ body, tailPivot: [60, 50], tail: [tail], layers: [drawn], fins: [], eyes: [{ cx: 90, cy: 47, r: 2 }], headEnd: 85, ...o })
const of = (rig: Drawing, skin: readonly Layer[] = [...rig.tail, ...rig.layers]) => measureOf(rig, skin, rig.fins)

describe('what a drawing measures', () => {
  it('its body: the edges column by column, and nothing where it is not', () => {
    const { outline } = of(fish())
    expect([outline.from, outline.to, outline.deepest]).toEqual([60, 100, 10])
    for (const x of [60, 80, 99.5]) expect([outline.top[x * 2], outline.bottom[x * 2]]).toEqual([40, 60])
    expect(outline.top[59 * 2]).toBeNaN()
    expect(outline.top[100 * 2]).toBeNaN()
  })

  it('a slanted edge where it passes each column', () => {
    const { outline } = of(fish({ body: 'M60 50 L100 30 V70 Z' }))
    expect(outline.top[80 * 2]).toBeCloseTo(50 - 20.25 * 0.5, 3)
    expect(outline.bottom[80 * 2]).toBeCloseTo(50 + 20.25 * 0.5, 3)
  })

  it('all of its skin, with half of the line round it, and not what is cut off at the body', () => {
    const wild: Layer = { d: 'M0 0 H160 V100 H0 Z', fill: '#FFFFFF', clip: true }
    expect(of(fish({ layers: [drawn, wild] })).outline.box).toEqual({ x: 40, y: 35, w: 61, h: 30 })
  })

  it('a fin that moves apart: all of it, down to the faintest film', () => {
    const film: Layer = { d: 'M70 60 L75 90 L80 60 Z', fill: 'rgba(255,255,255,0.05)' }
    const rig = fish({ fins: [{ name: 'pectoral', pivot: [75, 60], layers: [film] }] })
    const { boxes, outline } = of(rig)
    expect(boxes).toEqual([{ x: 70, y: 60, w: 10, h: 30 }])
    // but nobody sees that one touch the edge of the picture
    expect(Math.max(...outline.rim.map((r) => r.bottom))).toBeLessThan(66)
  })

  it('what is cut off at the body in a fin ends there, too', () => {
    const mark: Layer = { d: 'M70 50 H80 V95 H70 Z', fill: '#112233', clip: true }
    expect(of(fish({ fins: [{ name: 'pectoral', pivot: [75, 50], layers: [mark] }] })).boxes[0]).toEqual({ x: 70, y: 50, w: 10, h: 10 })
  })

  it('slice by slice, from the tail to the nose, its fins with it', () => {
    const fin: Layer = { d: 'M72 60 L76 80 L80 60 Z', fill: '#112233' }
    const { rim } = of(fish({ fins: [{ name: 'pectoral', pivot: [76, 60], layers: [fin] }] })).outline
    expect(rim[0]).toMatchObject({ x: 44, top: 35, bottom: 65 })
    expect(rim.find((r) => r.x === 76)).toMatchObject({ top: 39, bottom: 80 })
    expect(rim.at(-1)).toMatchObject({ x: 100, top: 39, bottom: 61 })
  })

  it('long feelers hang down', () => {
    const feeler: Layer = { d: 'M80 60 L40 62', fill: 'none', stroke: '#112233', strokeWidth: 1 }
    const { rim } = of(fish({ fins: [{ name: 'ventral', pivot: [80, 60], layers: [feeler] }] })).outline
    expect(rim.at(-1)!.bottom).toBeGreaterThan(98)
  })

  it('its colours: the line, the skin round the eye and under the chin, as they show through what lies on them', () => {
    expect(of(fish()).outline).toMatchObject({ line: LINE, lid: SKIN.toLowerCase(), belly: SKIN.toLowerCase() })
    const pale: Layer = { d: 'M80 50 H100 V60 H80 Z', fill: 'rgba(255,255,255,0.5)', clip: true }
    const ring: Layer = { d: 'M86 43 H94 V51 H86 Z', fill: '#00FF00' }
    expect(of(fish({ layers: [drawn, pale, ring] })).outline).toMatchObject({ lid: '#00ff00', belly: '#d5aa91' })
  })
})

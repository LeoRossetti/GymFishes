import { expect, it } from 'vitest'
import { DRAWINGS, type DrawnFish } from '@/features/fish/svg'
import type { FishArt, Layer } from '@/features/fish/svg/types'
import { withEye } from './eyes'

const round = (x: number, y: number, r: number, fill: string): Layer => ({ d: `M${x - r} ${y} A${r} ${r} 0 1 0 ${x + r} ${y} A${r} ${r} 0 1 0 ${x - r} ${y} Z`, fill })
const body = 'M40 30 H140 V70 H40 Z'
const [skin, ring, spot, peep] = [{ d: body, fill: '#AA5522' }, round(120, 45, 5, '#FFCC00'), round(110, 45, 2, '#000000'), round(124, 40, 4, '#FFFFFF')]
const fish = (layers: Layer[]): FishArt => ({ body, tailPivot: [40, 50], tail: [], layers, fins: [], eyes: [{ cx: 120, cy: 45, r: 3 }], headEnd: 100 })

it('tells what is painted around the eye, and the other eye behind the head, from the rest', () => {
  const art = withEye(fish([peep, skin, ring, spot]))
  expect(art.iris).toEqual([ring])
  expect(art.farEye).toEqual([peep])
  expect(art.layers).toEqual([skin, spot])
})

it('leaves alone what is cut off at the body, and what only starts near the eye', () => {
  const shade: Layer = { ...ring, clip: true }
  const line: Layer = { d: 'M121 45 C100 40 80 50 60 45', fill: 'none', stroke: '#000000', strokeWidth: 1 }
  const art = withEye(fish([skin, shade, line]))
  expect([art.iris, art.farEye]).toEqual([undefined, undefined])
  expect(art.layers).toEqual([skin, shade, line])
})

it.each(['guppy', 'betta', 'tambaqui', 'pirarucu', 'shark'] satisfies DrawnFish[])('finds the ring round the eye of the %s', async (id) => {
  const { art } = await DRAWINGS[id]()
  expect(withEye(art).iris?.length).toBeGreaterThan(0)
})

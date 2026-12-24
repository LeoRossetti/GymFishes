import { describe, expect, it } from 'vitest'
import { marksOf } from './marks'

describe('the marks of the scale', () => {
  it('labels every half litre on a day', () => expect(marksOf(2000, 345)).toEqual({ labels: [0, 500, 1000, 1500, 2000], ticks: [250, 750, 1250, 1750] }))
  it('goes on past 2 L', () => expect(marksOf(2350, 345)).toEqual({ labels: [0, 500, 1000, 1500, 2000], ticks: [250, 750, 1250, 1750, 2250] }))
  it('has fewer labels in little water', () => expect(marksOf(2000, 130).labels).toEqual([0, 1000, 2000]))
  it('keeps round numbers for a month', () => expect(marksOf(40_000, 345).labels).toEqual([0, 10_000, 20_000, 30_000, 40_000]))
  it('never puts two labels closer than 44 px', () => {
    for (const full of [2000, 2350, 9700, 38_000, 412_000]) for (const px of [70, 130, 250, 345, 420]) {
      const { labels } = marksOf(full, px)
      if (labels.length > 1) expect((labels[1]! / full) * px).toBeGreaterThanOrEqual(44)
    }
  })
})

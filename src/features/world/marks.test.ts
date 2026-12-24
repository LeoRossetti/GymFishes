import { describe, expect, it } from 'vitest'
import { marksOf } from './marks'

describe('the marks of the scale', () => {
  it('labels every half litre on a day', () => expect(marksOf(2000, 345)).toEqual({ labels: [0, 500, 1000, 1500, 2000], ticks: [250, 750, 1250, 1750] }))
  it('goes on past 2 L', () => expect(marksOf(2350, 345)).toEqual({ labels: [0, 500, 1000, 1500, 2000], ticks: [250, 750, 1250, 1750, 2250] }))
  it('has fewer labels in little water', () => expect(marksOf(2000, 130).labels).toEqual([0, 1000, 2000]))
  it('keeps round numbers for a month', () => expect(marksOf(40_000, 345).labels).toEqual([0, 10_000, 20_000, 30_000, 40_000]))
  it('keeps 44 px between two labels, and has two of them even where there is less', () => {
    for (const full of [2000, 2350, 4500, 9700, 38_000, 40_000, 45_000, 412_000]) for (const px of [66, 130, 250, 345, 420]) {
      const { labels } = marksOf(full, px)
      expect(labels.length).toBeGreaterThan(1)
      expect((labels[1]! / full) * px).toBeGreaterThanOrEqual(labels.length > 3 ? 44 : 24)
    }
  })
})

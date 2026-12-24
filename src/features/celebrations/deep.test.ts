import { describe, expect, it } from 'vitest'
import { depthsOf, depthY } from '@/features/world/depth'
import { deep } from './deep'

describe('deep', () => {
  const fish = { key: 'novo', fish: 'tuna' } as const
  const phones = [{ height: 852, y: 400 }, { height: 667, y: 270 }, { height: 932, y: 520 }]

  it('puts the guest where the screen has room for it, with neither surface nor sand in sight', () => {
    for (const { height, y } of phones) {
      const shot = deep(y, height, [fish])
      expect(depthY(shot.cast[0]?.ml ?? 0, shot)).toBeCloseTo(y, 0)
      expect(depthsOf(shot).surface).toBeLessThan(-100)
      expect(depthsOf(shot).floor).toBeGreaterThan(height + 100)
    }
  })

  it('does not move the water when the guest arrives', () => {
    for (const { height, y } of phones) {
      const [before, after] = [depthsOf(deep(y, height, [])), depthsOf(deep(y, height, [fish]))]
      expect(before.surface).toBeCloseTo(after.surface, 0)
      expect(before.floor).toBeCloseTo(after.floor, 0)
    }
  })

  it('stays light enough to tell a shadow until the fish is met', () => {
    expect(deep(400, 852, [], false).floorMl).toBeLessThan(deep(400, 852, []).floorMl)
  })
})

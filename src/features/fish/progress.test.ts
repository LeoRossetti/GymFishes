import { describe, expect, it } from 'vitest'
import { progressText } from './progress'

describe('progressText', () => {
  it('a streak counts whole days', () => {
    expect(progressText({ kind: 'streak', days: 30 }, { current: 12, target: 30 })).toBe('12 de 30')
  })

  it('a volume shows whole litres, rounded down so it never claims a litre not yet drunk', () => {
    expect(progressText({ kind: 'volume', ml: 100_000 }, { current: 99_999, target: 100_000 })).toBe('99 de 100')
  })

  it('a small volume shows tenths, or the first glasses would count for nothing', () => {
    const few = { kind: 'volume', ml: 4000 } as const
    expect(progressText(few, { current: 990, target: 4000 })).toBe('0,9 de 4')
    expect(progressText(few, { current: 2000, target: 4000 })).toBe('2 de 4')
  })
})

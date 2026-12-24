import { describe, expect, it } from 'vitest'
import { dayKind, glassLevel, landingDay, monthCells } from './calendar'
import { monthPeriod } from './periods'

describe('glassLevel', () => {
  it('fills in proportion to the water, up to 2 L', () => {
    expect(glassLevel(0)).toEqual({ level: 0, over: false })
    expect(glassLevel(500)).toEqual({ level: 0.25, over: false })
    expect(glassLevel(1500)).toEqual({ level: 0.75, over: false })
    expect(glassLevel(2000)).toEqual({ level: 1, over: false })
  })

  it('stays full past 2 L and says there was more', () => {
    expect(glassLevel(2001)).toEqual({ level: 1, over: true })
    expect(glassLevel(5000)).toEqual({ level: 1, over: true })
  })
})

describe('dayKind', () => {
  const span = { firstDay: '2026-08-02', today: '2026-08-10' }

  it('tells the days before the first register from the days to come', () => {
    expect(dayKind('2026-08-01', span)).toBe('before')
    expect(dayKind('2026-08-02', span)).toBe('open')
    expect(dayKind('2026-08-10', span)).toBe('open')
    expect(dayKind('2026-08-11', span)).toBe('future')
  })

  it('opens only today while nobody has registered', () => {
    expect(dayKind('2026-08-09', { firstDay: undefined, today: '2026-08-10' })).toBe('before')
    expect(dayKind('2026-08-10', { firstDay: undefined, today: '2026-08-10' })).toBe('open')
  })
})

describe('landingDay', () => {
  const e = (drank_on: string, deleted_at: string | null = null) => ({ profile_id: 'a', total_ml: 500, drank_on, deleted_at })
  const today = '2026-08-10'

  it('is the last day of the month with a register', () => {
    const entries = [e('2026-08-04'), e('2026-07-20'), e('2026-07-15'), e('2026-07-30', '2026-07-30T20:00:00Z')]
    expect(landingDay(entries, monthPeriod('2026-08-01'), today)).toBe('2026-08-04')
    expect(landingDay(entries, monthPeriod('2026-07-01'), today)).toBe('2026-07-20')
  })

  it('is the end of a month nobody registered in, and never past today', () => {
    expect(landingDay([e('2026-06-20')], monthPeriod('2026-07-01'), today)).toBe('2026-07-31')
    expect(landingDay([e('2026-06-20')], monthPeriod('2026-08-01'), today)).toBe(today)
  })
})

describe('monthCells', () => {
  it('pads August 2026 with five blanks — it starts on a Saturday', () => {
    const cells = monthCells(monthPeriod('2026-08-01'))
    expect(cells.slice(0, 6)).toEqual([null, null, null, null, null, '2026-08-01'])
    expect(cells).toHaveLength(36)
    expect(cells.at(-1)).toBe('2026-08-31')
  })

  it('has no blanks when the month starts on a Monday', () => {
    expect(monthCells(monthPeriod('2026-06-01'))[0]).toBe('2026-06-01')
  })
})

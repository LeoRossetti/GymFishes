import { describe, expect, it } from 'vitest'
import { formatBuildDate, formatDateLong, formatDayLong, formatDayShort, formatMonthTitle, formatPeriodLabel, formatTime, formatVolume } from './format'
import { allPeriod, dayPeriod, monthPeriod, weekPeriod } from './periods'

describe('formatVolume', () => {
  it('renders millilitres below one litre', () => {
    expect(formatVolume(0)).toBe('0 ml')
    expect(formatVolume(350)).toBe('350 ml')
    expect(formatVolume(999)).toBe('999 ml')
  })

  it('renders whole litres without a decimal', () => {
    expect(formatVolume(1000)).toBe('1 L')
    expect(formatVolume(2000)).toBe('2 L')
    expect(formatVolume(10000)).toBe('10 L')
  })

  it('renders up to two decimals with a comma below 10 L, so a glass is never rounded away', () => {
    expect(formatVolume(1500)).toBe('1,5 L')
    expect(formatVolume(1250)).toBe('1,25 L')
    expect(formatVolume(2050)).toBe('2,05 L')
    expect(formatVolume(1049)).toBe('1,05 L')
    expect(formatVolume(1004)).toBe('1 L')
  })

  it('keeps one decimal from 10 L up, where a glass no longer shows', () => {
    expect(formatVolume(9994)).toBe('9,99 L')
    expect(formatVolume(9999)).toBe('10 L')
    expect(formatVolume(43_250)).toBe('43,3 L')
    expect(formatVolume(150_000)).toBe('150 L')
  })
})

describe('formatDateLong', () => {
  it('renders a short weekday and month in pt-BR', () => {
    // 2026-08-10T15:00:00Z is midday Monday in Sao Paulo (UTC-3)
    expect(formatDateLong(new Date('2026-08-10T15:00:00Z'))).toBe('segunda, 10 de agosto')
  })
})

describe('formatTime', () => {
  it('renders 24-hour time in the app timezone', () => {
    expect(formatTime(new Date('2026-08-10T17:20:00Z'))).toBe('14:20')
  })
})

describe('formatDayShort', () => {
  it('renders day and short month without the dot', () => {
    expect(formatDayShort('2026-08-07')).toBe('7 ago')
    expect(formatDayShort('2026-01-15')).toBe('15 jan')
  })
})

describe('formatDayLong', () => {
  it('renders from a DayKey', () => {
    expect(formatDayLong('2026-08-10')).toBe('segunda, 10 de agosto')
  })
})

describe('formatMonthTitle', () => {
  it('capitalises the month', () => {
    expect(formatMonthTitle('2026-07-01', '2026-08-10')).toBe('Julho')
  })

  it('adds the year outside the current one', () => {
    expect(formatMonthTitle('2025-07-01', '2026-08-10')).toBe('Julho de 2025')
  })
})

describe('formatPeriodLabel', () => {
  const today = '2026-08-10'

  it('names today, yesterday, then the full date', () => {
    expect(formatPeriodLabel(dayPeriod('2026-08-10'), today)).toBe('Hoje')
    expect(formatPeriodLabel(dayPeriod('2026-08-09'), today)).toBe('Ontem')
    expect(formatPeriodLabel(dayPeriod('2026-08-07'), today)).toBe('sexta, 7 de agosto')
  })

  it('renders a week inside one month', () => {
    expect(formatPeriodLabel(weekPeriod('2026-08-04'), today)).toBe('Semana de 3–9 de agosto')
  })

  it('renders a week across two months', () => {
    expect(formatPeriodLabel(weekPeriod('2026-07-28'), today)).toBe('Semana de 27 de julho–2 de agosto')
  })

  it('renders a month', () => {
    expect(formatPeriodLabel(monthPeriod('2026-07-15'), today)).toBe('Julho')
  })

  it('renders all-time from the first register', () => {
    expect(formatPeriodLabel(allPeriod('2026-06-12', today), today)).toBe('Desde 12 de junho')
    expect(formatPeriodLabel(allPeriod('2025-06-12', today), today)).toBe('Desde 12 de junho de 2025')
  })
})

describe('formatBuildDate', () => {
  it('formats the build stamp as dd/mm/yyyy in São Paulo time', () => {
    // 02:30 UTC on the 22nd is still the 21st in America/Sao_Paulo (UTC-3)
    expect(formatBuildDate('2026-09-22T02:30:00.000Z')).toBe('21/09/2026')
  })
})

import { vi } from 'vitest'

/** Pins today's date for the Christmas tests; timers stay real. Undo it with `vi.useRealTimers()`. */
export function pinToday(when: 'natal' | 'janeiro') {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(when === 'natal' ? '2026-12-24T15:00:00Z' : '2027-01-02T15:00:00Z'))
}

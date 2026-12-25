import { describe, expect, it } from 'vitest'
import { addDays, dayKey } from '@/lib/dates'
import { FISH_IDS, SINCE, UNLOCKS, isMystery, type Unlock } from './catalog'
import { regularUser, regularUserFacts, regularUserMl } from './regularUser.fixture'
import { availableFish, meets, nextFish, unlockFacts, unlockProgress, unlockedFish, type UnlockEntry } from './unlocks'

const STARTERS = ['guppy', 'betta', 'goldfish', 'neon']

const e = (
  profile_id: string,
  total_ml: number,
  drank_on: string,
  extra: Partial<Pick<UnlockEntry, 'deleted_at' | 'drank_at'>> = {},
): UnlockEntry => ({ profile_id, total_ml, drank_on, deleted_at: null, ...extra })

/** `n` consecutive 500 ml days for member `a`, starting at `from`. */
const run = (n: number, from = '2026-06-01') => Array.from({ length: n }, (_, i) => e('a', 500, addDays(from, i)))

/** A register of member `a` at a UTC instant; `drank_on` is its São Paulo day, as the database trigger sets it. */
const at = (drank_at: string, total_ml = 500): UnlockEntry => e('a', total_ml, dayKey(new Date(drank_at)), { drank_at })

/** One register at `time` (UTC) on each of `n` days from June 1. */
const daily = (n: number, time: string, ml = 500) =>
  Array.from({ length: n }, (_, i) => at(`${addDays('2026-06-01', i)}T${time}Z`, ml))

describe('availableFish', () => {
  it('is the earned set now that the gate is on: only the starters with no registers', () => {
    expect([...availableFish([], 'a')]).toEqual(STARTERS)
  })
})

describe('unlockedFish', () => {
  it('always includes the four starters, even with no registers', () => {
    expect([...unlockedFish([], 'a')]).toEqual(STARTERS)
  })

  it('unlocks the streak fish at exactly 3, 5, 10 and 14 consecutive days', () => {
    expect(unlockedFish(run(2), 'a').has('clownfish')).toBe(false)
    expect(unlockedFish(run(3), 'a').has('clownfish')).toBe(true)
    expect(unlockedFish(run(4), 'a').has('tucunare')).toBe(false)
    expect(unlockedFish(run(5), 'a').has('tucunare')).toBe(true)
    expect(unlockedFish(run(9), 'a').has('barracuda')).toBe(false)
    expect(unlockedFish(run(10), 'a').has('barracuda')).toBe(true)
    expect(unlockedFish(run(13), 'a').has('pirarucu')).toBe(false)
    expect(unlockedFish(run(14), 'a').has('pirarucu')).toBe(true)
  })

  it('keeps a streak fish after the streak breaks — the longest run ever counts', () => {
    expect(unlockedFish([...run(3), e('a', 500, '2026-06-20')], 'a').has('clownfish')).toBe(true)
  })

  it('unlocks the pufferfish on the fifth day with a register before 10h in São Paulo', () => {
    const mornings = (n: number) => daily(n, '12:59:00') // 09:59 in São Paulo
    expect(unlockedFish(mornings(4), 'a').has('pufferfish')).toBe(false)
    expect(unlockedFish(mornings(5), 'a').has('pufferfish')).toBe(true)
  })

  it('unlocks the tambaqui at five days of 2 L and the tuna at fifteen', () => {
    const goal = (n: number) => daily(n, '15:00:00', 2000)
    expect(unlockedFish(goal(4), 'a').has('tambaqui')).toBe(false)
    expect(unlockedFish(goal(5), 'a').has('tambaqui')).toBe(true)
    expect(unlockedFish(goal(14), 'a').has('tuna')).toBe(false)
    expect(unlockedFish(goal(15), 'a').has('tuna')).toBe(true)
  })

  it('unlocks the dourado at 75 registers and the sailfish at 250, whatever their size', () => {
    const many = (n: number) => Array.from({ length: n }, (_, i) => e('a', 100, addDays('2026-06-01', i % 5)))
    expect(unlockedFish(many(74), 'a').has('dourado')).toBe(false)
    expect(unlockedFish(many(75), 'a').has('dourado')).toBe(true)
    expect(unlockedFish(many(249), 'a').has('sailfish')).toBe(false)
    expect(unlockedFish(many(250), 'a').has('sailfish')).toBe(true)
  })

  it('unlocks the grouper at 60 L accumulated and the shark at 150 L', () => {
    const litres = (l: number) => Array.from({ length: l }, (_, i) => e('a', 1000, addDays('2026-06-01', i)))
    expect(unlockedFish(litres(59), 'a').has('grouper')).toBe(false)
    expect(unlockedFish(litres(60), 'a').has('grouper')).toBe(true)
    expect(unlockedFish(litres(149), 'a').has('shark')).toBe(false)
    expect(unlockedFish(litres(150), 'a').has('shark')).toBe(true)
  })

  it('unlocks the mahi-mahi at 30 days with a register, the pintado at 50 and the whale at 75, in a row or not', () => {
    const days = (n: number) => Array.from({ length: n }, (_, i) => e('a', 100, addDays('2026-06-01', 2 * i)))
    expect(unlockedFish(days(29), 'a').has('mahimahi')).toBe(false)
    expect(unlockedFish(days(30), 'a').has('mahimahi')).toBe(true)
    expect(unlockedFish(days(49), 'a').has('pintado')).toBe(false)
    expect(unlockedFish(days(50), 'a').has('pintado')).toBe(true)
    expect(unlockedFish(days(74), 'a').has('whale')).toBe(false)
    expect(unlockedFish(days(75), 'a').has('whale')).toBe(true)
  })

  it('unlocks the coridora at 2 days with a register, the colisa at 6 registers, the cascudo at 4 L and the pirarara at 20 L', () => {
    const nextDay = addDays(SINCE, 1)
    expect(unlockedFish(run(1, SINCE), 'a').has('corydora')).toBe(false)
    expect(unlockedFish(run(2, SINCE), 'a').has('corydora')).toBe(true)
    const glasses = (n: number) => Array.from({ length: n }, () => e('a', 100, SINCE))
    expect(unlockedFish(glasses(5), 'a').has('colisa')).toBe(false)
    expect(unlockedFish(glasses(6), 'a').has('colisa')).toBe(true)
    expect(unlockedFish([e('a', 2000, SINCE), e('a', 1999, nextDay)], 'a').has('pleco')).toBe(false)
    expect(unlockedFish([e('a', 2000, SINCE), e('a', 2000, nextDay)], 'a').has('pleco')).toBe(true)
    const litres = (n: number) => Array.from({ length: n }, (_, i) => e('a', 1000, addDays(SINCE, i)))
    expect(unlockedFish(litres(19), 'a').has('pirarara')).toBe(false)
    expect(unlockedFish(litres(20), 'a').has('pirarara')).toBe(true)
  })

  it('counts nothing from before the release toward those four, so nobody finds them already earned', () => {
    const before = Array.from({ length: 90 }, (_, i) => e('a', 2000, addDays(SINCE, -(i + 1))))
    const mysteries = (entries: UnlockEntry[]) => [...unlockedFish(entries, 'a')].filter(isMystery)
    expect(mysteries(before)).toEqual([])
    expect(mysteries([...before, ...run(2, SINCE)])).toEqual(['corydora'])
  })

  it('unlocks Nina at 100 days with a register, those before the release included', () => {
    const days = (n: number) => Array.from({ length: n }, (_, i) => e('a', 100, addDays(SINCE, -2 * i)))
    expect(unlockedFish(days(99), 'a').has('nina')).toBe(false)
    expect(unlockedFish(days(100), 'a').has('nina')).toBe(true)
  })

  it('ignores deleted rows and other members', () => {
    const noise = [
      ...run(3).map((r) => ({ ...r, deleted_at: '2026-06-09T00:00:00Z' })),
      ...run(3).map((r) => ({ ...r, profile_id: 'b' })),
    ]
    expect(unlockedFish(noise, 'a').has('clownfish')).toBe(false)
  })
})

describe('unlockFacts', () => {
  const NOTHING = {
    longestStreak: 0,
    currentStreak: 0,
    registeredDays: 0,
    dayTotalsMl: [],
    firstHours: [],
    totalMl: 0,
    registers: 0,
  }

  it('reports the all-time facts the achievements look at', () => {
    const facts = unlockFacts(
      [
        ...run(3),
        e('a', 4000, '2026-06-02', { drank_at: '2026-06-02T10:30:00Z' }),
        e('a', 100, '2026-05-01'),
      ],
      'a',
      '2026-06-03',
    )
    expect(facts).toEqual({
      longestStreak: 3,
      currentStreak: 3,
      registeredDays: 4,
      dayTotalsMl: [500, 4500, 500, 100],
      firstHours: [7],
      totalMl: 5600,
      registers: 5,
      recent: NOTHING,
    })
  })

  it('reports the registers from the release day on apart, under `recent`', () => {
    const facts = unlockFacts([e('a', 700, addDays(SINCE, -1)), ...run(2, SINCE)], 'a', addDays(SINCE, 1))
    expect(facts).toMatchObject({ registers: 3, registeredDays: 3, totalMl: 1700, currentStreak: 3 })
    expect(facts.recent).toMatchObject({ registers: 2, registeredDays: 2, totalMl: 1000, currentStreak: 2 })
  })

  it('is empty with no registers', () => {
    expect(unlockFacts([], 'a')).toEqual({ ...NOTHING, recent: NOTHING })
  })
})

describe('the counted achievements', () => {
  const MORNINGS: Unlock = { kind: 'mornings', before: 9, days: 5 }
  const GOAL_DAYS: Unlock = { kind: 'goalDays', ml: 2000, days: 10 }
  const DAYS: Unlock = { kind: 'days', days: 60 }
  const morning = (n: number) => daily(n, '11:59:00') // 08:59 in São Paulo

  it('mornings: five different days with a register before 9h in São Paulo', () => {
    expect(meets(MORNINGS, unlockFacts(morning(4), 'a'))).toBe(false)
    expect(meets(MORNINGS, unlockFacts(morning(5), 'a'))).toBe(true)
    expect(meets(MORNINGS, unlockFacts([...morning(4), ...morning(4)], 'a'))).toBe(false)
  })

  it('mornings: 09:00 in São Paulo is not before 9h', () => {
    expect(meets(MORNINGS, unlockFacts([...morning(4), at('2026-06-05T12:00:00Z')], 'a'))).toBe(false)
  })

  it('mornings: 02:30Z is 23:30 of the evening before in São Paulo, so it counts for that day, not as a morning', () => {
    const sameDay = unlockFacts([...morning(4), at('2026-06-05T02:30:00Z')], 'a') // June 4, 23:30
    expect(sameDay.registeredDays).toBe(4)
    expect(sameDay.firstHours).toEqual([8, 8, 8, 8])
    const ownDay = unlockFacts([...morning(4), at('2026-06-06T02:30:00Z')], 'a') // June 5, 23:30
    expect(ownDay.firstHours).toEqual([8, 8, 8, 8, 23])
    expect(meets(MORNINGS, ownDay)).toBe(false)
  })

  it('goalDays: ten days whose totals reach exactly 2 L', () => {
    const goal = (n: number) => [...daily(n, '13:00:00', 1000), ...daily(n, '21:00:00', 1000)]
    expect(meets(GOAL_DAYS, unlockFacts(goal(9), 'a'))).toBe(false)
    expect(meets(GOAL_DAYS, unlockFacts(goal(10), 'a'))).toBe(true)
    const deleted = goal(10).map((r, i) => (i === 0 ? { ...r, deleted_at: '2026-06-02T00:00:00Z' } : r))
    expect(meets(GOAL_DAYS, unlockFacts(deleted, 'a'))).toBe(false)
  })

  it('goalDays: 2 L inside one UTC day but split across two São Paulo days is no goal day', () => {
    const nine = [...daily(9, '13:00:00', 1000), ...daily(9, '21:00:00', 1000)] // June 1–9
    // both on June 11 in UTC; 22:00 of June 10 and noon of June 11 in São Paulo
    const split = [at('2026-06-11T01:00:00Z', 1000), at('2026-06-11T15:00:00Z', 1000)]
    expect(meets(GOAL_DAYS, unlockFacts([...nine, ...split], 'a'))).toBe(false)
  })

  it('days: counts distinct São Paulo days with a live register', () => {
    const noons = daily(59, '15:00:00') // June 1 – July 29
    const twice = [...noons, ...noons]
    const july30 = at('2026-07-30T15:00:00Z')
    expect(meets(DAYS, unlockFacts(twice, 'a'))).toBe(false)
    expect(meets(DAYS, unlockFacts([...twice, at('2026-07-30T02:00:00Z')], 'a'))).toBe(false) // July 29, 23:00
    expect(meets(DAYS, unlockFacts([...twice, { ...july30, deleted_at: '2026-07-31T00:00:00Z' }], 'a'))).toBe(false)
    expect(meets(DAYS, unlockFacts([...twice, july30], 'a'))).toBe(true)
  })
})

describe('unlockProgress', () => {
  const TODAY = '2026-07-31'
  const STREAK_30: Unlock = { kind: 'streak', days: 30 }

  it('counts the current run toward a streak fish, not the longest ever', () => {
    const facts = unlockFacts([...run(20, '2026-06-01'), ...run(12, '2026-07-20')], 'a', TODAY)
    expect(facts.longestStreak).toBe(20)
    expect(unlockProgress(STREAK_30, facts)).toEqual({ current: 12, target: 30 })
  })

  it('keeps a run that ended yesterday while today is still empty', () => {
    expect(unlockProgress(STREAK_30, unlockFacts(run(5, '2026-07-26'), 'a', TODAY))).toEqual({ current: 5, target: 30 })
  })

  it('reports volumes in ml', () => {
    const litres = unlockFacts(Array.from({ length: 84 }, (_, i) => e('a', 1000, addDays('2026-05-01', i))), 'a', TODAY)
    expect(unlockProgress({ kind: 'volume', ml: 250_000 }, litres)).toEqual({ current: 84_000, target: 250_000 })
  })

  it('reads each counted kind off the facts', () => {
    // 08:00, 10:00 and 07:00 in São Paulo
    const days = [at('2026-06-01T11:00:00Z', 2000), at('2026-06-02T13:00:00Z', 1500), at('2026-06-03T10:00:00Z', 2500)]
    const facts = unlockFacts(days, 'a', TODAY)
    expect(unlockProgress({ kind: 'mornings', before: 9, days: 5 }, facts)).toEqual({ current: 2, target: 5 })
    expect(unlockProgress({ kind: 'goalDays', ml: 2000, days: 10 }, facts)).toEqual({ current: 2, target: 10 })
    expect(unlockProgress({ kind: 'days', days: 60 }, facts)).toEqual({ current: 3, target: 60 })
    expect(unlockProgress({ kind: 'count', registers: 100 }, facts)).toEqual({ current: 3, target: 100 })
  })

  it('never passes the target', () => {
    const facts = unlockFacts(run(40), 'a', TODAY)
    expect(unlockProgress({ kind: 'count', registers: 30 }, facts)).toEqual({ current: 30, target: 30 })
  })

  it('counts a new fish from the release on', () => {
    const facts = unlockFacts([...run(20), e('a', 1500, SINCE)], 'a', SINCE)
    expect(unlockProgress(UNLOCKS.corydora, facts)).toEqual({ current: 1, target: 2 })
    expect(unlockProgress(UNLOCKS.colisa, facts)).toEqual({ current: 1, target: 6 })
    expect(unlockProgress(UNLOCKS.pleco, facts)).toEqual({ current: 1500, target: 4000 })
    expect(unlockProgress(UNLOCKS.nina, facts)).toEqual({ current: 21, target: 100 })
  })

  it('shows no progress for the starters', () => {
    expect(unlockProgress({ kind: 'starter' }, unlockFacts(run(3), 'a', TODAY))).toBeNull()
  })
})

describe('nextFish', () => {
  it('is every locked fish in catalog order when nothing was registered', () => {
    expect(nextFish(unlockFacts([], 'a'))).toEqual(FISH_IDS.slice(4))
  })

  it('puts the closest first, by the share of the way done, and leaves out the earned ones', () => {
    // 4 days in a row up to the release day: tucunaré 4/5, coridora 1/2, barracuda 4/10, pirarucu 4/14
    const next = nextFish(unlockFacts(run(4, addDays(SINCE, -3)), 'a', SINCE))
    expect(next.slice(0, 4)).toEqual(['tucunare', 'corydora', 'barracuda', 'pirarucu'])
    expect(next).not.toContain('clownfish')
    expect(next).not.toContain('guppy')
  })

  it('breaks a tie by catalog order', () => {
    // two days of 100 ml long ago: the mahi-mahi is 2 of 30, and nobody else is level with it but the untouched ones
    const next = nextFish(unlockFacts([e('a', 100, '2026-06-01'), e('a', 100, '2026-06-20')], 'a', '2026-07-31'))
    expect(next[0]).toBe('mahimahi')
    const untouched = ['corydora', 'colisa', 'pleco', 'clownfish', 'tucunare', 'pufferfish', 'pirarara', 'tambaqui', 'barracuda', 'pirarucu', 'tuna']
    expect(next.slice(-untouched.length)).toEqual(untouched)
  })
})

describe('the regular user (pacing fixture)', () => {
  /** Days 1…n with registers, by the fixture's rules. */
  const registered = (n: number) => Array.from({ length: n }, (_, i) => i + 1).filter((d) => regularUserMl(d) > 0)
  const mornings = (hours: readonly number[]) => hours.filter((h) => h < 10).length
  const goalDays = (totals: readonly number[]) => totals.filter((ml) => ml >= 2000).length

  it('drinks a seeded 1,2–2,2 L on every registered day but day 45, which is 2,6 L', () => {
    for (const d of registered(150)) {
      if (d === 45) continue
      expect(regularUserMl(d)).toBeGreaterThanOrEqual(1200)
      expect(regularUserMl(d)).toBeLessThanOrEqual(2200)
    }
    expect(regularUserMl(45)).toBe(2600)
  })

  it('on day 1: one day of three registers, the first at 11:00', () => {
    const f = regularUserFacts(1, 'a')
    expect(f.registeredDays).toBe(1)
    expect(f.longestStreak).toBe(1)
    expect(mornings(f.firstHours)).toBe(0)
    expect(goalDays(f.dayTotalsMl)).toBe(regularUserMl(1) >= 2000 ? 1 : 0)
    expect(f.registers).toBe(3)
    expect(f.totalMl).toBe(regularUserMl(1))
  })

  it('on day 140: eighteen rest days so far (7, 14 … 140 but 56 and 63) and the 20-day run of days 50–69', () => {
    const f = regularUserFacts(140, 'a')
    const days = registered(140)
    expect(days).toHaveLength(122)
    expect(f.registeredDays).toBe(122)
    expect(f.longestStreak).toBe(20)
    expect(f.currentStreak).toBe(6) // days 134–139; day 140 is a rest day
    expect(mornings(f.firstHours)).toBe(61) // the 70 even days but the nine even rest days (14, 28 … 140 but 56)
    expect(goalDays(f.dayTotalsMl)).toBe(days.filter((d) => regularUserMl(d) >= 2000).length)
    expect(f.registers).toBe(3 * 122)
    expect(f.totalMl).toBe(days.reduce((sum, d) => sum + regularUserMl(d), 0))
  })
})

describe('the ladder, for the regular user', () => {
  const earned = (n: number) => unlockedFish(regularUser(n, 'a'), 'a')

  it('gives only the four starters on day 1 and the first new fish on day 2', () => {
    expect([...earned(1)]).toEqual(STARTERS)
    expect([...earned(2)]).toEqual([...STARTERS, 'corydora', 'colisa'])
  })

  it('gives five or six fish besides the starters by day 10: a quick start, with most of the ladder still ahead', () => {
    const early = earned(10).size - STARTERS.length
    expect(early).toBeGreaterThanOrEqual(5)
    expect(early).toBeLessThanOrEqual(6)
  })

  it('is in the order they are earned, which is the order of the catalog', () => {
    const seen: string[] = [...STARTERS]
    for (let n = 1; n <= 120; n++) for (const id of earned(n)) if (!seen.includes(id)) seen.push(id)
    expect(seen).toEqual(FISH_IDS)
  })

  it('never leaves more than three weeks without a new one, gives every fish by day 100 and Nina after them all', () => {
    const days = Array.from({ length: 120 }, (_, i) => i + 1)
    const news = days.filter((n) => earned(n).size > (n > 1 ? earned(n - 1).size : STARTERS.length))
    const waits = news.map((n, i) => n - (news[i - 1] ?? 0))
    expect(Math.max(...waits)).toBeLessThanOrEqual(21)
    expect(FISH_IDS.filter((id) => !earned(100).has(id))).toEqual(['nina'])
    expect(earned(120)).toEqual(new Set(FISH_IDS))
  })
})

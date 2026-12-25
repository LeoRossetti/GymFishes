import { describe, expect, it } from 'vitest'
import {
  ALL_FISH_AVAILABLE,
  FISH_IDS,
  STARTERS,
  STREAK_MILESTONES,
  UNLOCKS,
  fishName,
  fishOf,
  habitatOf,
  isMystery,
  shownName,
  unlockLabel,
} from './catalog'

describe('catalog', () => {
  it('has twenty-two fish and a cat, four of them starters, and the gate is on', () => {
    expect(FISH_IDS).toHaveLength(23)
    expect(STARTERS).toEqual(['guppy', 'betta', 'goldfish', 'neon'])
    expect(ALL_FISH_AVAILABLE).toBe(false)
  })

  it('sets the four-month ladder, eased for someone who misses a day a week', () => {
    expect(UNLOCKS).toEqual({
      guppy: { kind: 'starter' },
      betta: { kind: 'starter' },
      goldfish: { kind: 'starter' },
      neon: { kind: 'starter' },
      corydora: { kind: 'days', days: 2, recent: true },
      colisa: { kind: 'count', registers: 6, recent: true },
      pleco: { kind: 'volume', ml: 4000, recent: true },
      pirarara: { kind: 'volume', ml: 20_000, recent: true },
      clownfish: { kind: 'streak', days: 3 },
      pufferfish: { kind: 'mornings', before: 10, days: 5 },
      tucunare: { kind: 'streak', days: 5 },
      tambaqui: { kind: 'goalDays', ml: 2000, days: 5 },
      dourado: { kind: 'count', registers: 75 },
      barracuda: { kind: 'streak', days: 10 },
      mahimahi: { kind: 'days', days: 30 },
      grouper: { kind: 'volume', ml: 60_000 },
      pintado: { kind: 'days', days: 50 },
      pirarucu: { kind: 'streak', days: 14 },
      tuna: { kind: 'goalDays', ml: 2000, days: 15 },
      sailfish: { kind: 'count', registers: 250 },
      shark: { kind: 'volume', ml: 150_000 },
      whale: { kind: 'days', days: 75 },
      nina: { kind: 'days', days: 100 },
    })
  })

  it('keeps the five new ones a mystery until they are earned', () => {
    expect(FISH_IDS.filter(isMystery)).toEqual(['corydora', 'colisa', 'pleco', 'pirarara', 'nina'])
    for (const id of FISH_IDS) {
      expect(shownName(id, false), id).toBe(isMystery(id) ? '?' : fishName(id))
      expect(shownName(id, true), id).toBe(fishName(id))
    }
  })

  it('reads the streak milestones off the catalog', () => {
    expect(STREAK_MILESTONES).toEqual([3, 5, 10, 14])
  })

  it('gives every one a habitat: fourteen in the river, nine in the sea', () => {
    const river = ['tucunare', 'tambaqui', 'dourado', 'pintado', 'pirarucu', 'corydora', 'colisa', 'pleco', 'pirarara', 'nina']
    const fresh = [...STARTERS, ...river]
    for (const id of FISH_IDS) expect(habitatOf(id), id).toBe(fresh.includes(id) ? 'fresh' : 'salt')
  })

  it('shows a dropped fish as its replacement, and any other unknown variant as the guppy', () => {
    expect(fishOf('betta')).toBe('betta')
    expect(fishOf('seahorse')).toBe('barracuda')
    expect(fishOf('octopus')).toBe('sailfish')
    expect(fishOf('swordfish')).toBe('sailfish')
    expect(fishOf('turtle')).toBe('mahimahi')
    expect(fishOf('dolphin')).toBe('grouper')
    expect(fishOf('')).toBe('guppy')
    expect(fishOf('dragon')).toBe('guppy')
    expect(fishOf('angelfish')).toBe('guppy')
  })

  it('reads the fish of a variant with a colour', () => {
    expect(fishOf('guppy:azul')).toBe('guppy')
    expect(fishOf('betta:roxo')).toBe('betta')
    expect(fishOf('dolphin:azul')).toBe('grouper')
    expect(fishOf('dragon:azul')).toBe('guppy')
  })

  it('names fish in pt-BR', () => {
    expect(fishName('goldfish')).toBe('Kinguio')
    expect(fishName('clownfish')).toBe('Peixe-palhaço')
    expect(fishName('pufferfish')).toBe('Baiacu')
    expect(fishName('tucunare')).toBe('Tucunaré')
    expect(fishName('tambaqui')).toBe('Tambaqui')
    expect(fishName('dourado')).toBe('Dourado')
    expect(fishName('barracuda')).toBe('Barracuda')
    expect(fishName('mahimahi')).toBe('Mahi-mahi')
    expect(fishName('grouper')).toBe('Garoupa')
    expect(fishName('pintado')).toBe('Pintado')
    expect(fishName('pirarucu')).toBe('Pirarucu')
    expect(fishName('tuna')).toBe('Atum')
    expect(fishName('sailfish')).toBe('Agulhão-bandeira')
    expect(fishName('shark')).toBe('Tubarão')
    expect(fishName('whale')).toBe('Baleia')
    expect(fishName('corydora')).toBe('Coridora')
    expect(fishName('colisa')).toBe('Colisa')
    expect(fishName('pleco')).toBe('Cascudo')
    expect(fishName('pirarara')).toBe('Pirarara')
    expect(fishName('nina')).toBe('Nina (Big Bilba) e Fred')
  })

  it('names every achievement in pt-BR', () => {
    expect(unlockLabel(UNLOCKS.guppy)).toBe('Inicial')
    expect(unlockLabel(UNLOCKS.clownfish)).toBe('Sequência de 3 dias')
    expect(unlockLabel(UNLOCKS.pufferfish)).toBe('Antes das 10h em 5 dias')
    expect(unlockLabel(UNLOCKS.tucunare)).toBe('Sequência de 5 dias')
    expect(unlockLabel(UNLOCKS.tambaqui)).toBe('5 dias com 2 L')
    expect(unlockLabel(UNLOCKS.dourado)).toBe('75 registros')
    expect(unlockLabel(UNLOCKS.barracuda)).toBe('Sequência de 10 dias')
    expect(unlockLabel(UNLOCKS.mahimahi)).toBe('30 dias com registro')
    expect(unlockLabel(UNLOCKS.grouper)).toBe('60 L acumulados')
    expect(unlockLabel(UNLOCKS.pintado)).toBe('50 dias com registro')
    expect(unlockLabel(UNLOCKS.pirarucu)).toBe('Sequência de 14 dias')
    expect(unlockLabel(UNLOCKS.tuna)).toBe('15 dias com 2 L')
    expect(unlockLabel(UNLOCKS.sailfish)).toBe('250 registros')
    expect(unlockLabel(UNLOCKS.shark)).toBe('150 L acumulados')
    expect(unlockLabel(UNLOCKS.whale)).toBe('75 dias com registro')
    expect(unlockLabel(UNLOCKS.corydora)).toBe('2 dias com registro')
    expect(unlockLabel(UNLOCKS.colisa)).toBe('6 registros')
    expect(unlockLabel(UNLOCKS.pleco)).toBe('4 L acumulados')
    expect(unlockLabel(UNLOCKS.pirarara)).toBe('20 L acumulados')
    expect(unlockLabel(UNLOCKS.nina)).toBe('100 dias com registro')
  })
})

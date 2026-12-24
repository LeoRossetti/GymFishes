import { describe, expect, it } from 'vitest'
import type { Entry } from '@/features/entries/cache'
import type { Member } from '@/features/group/queries'
import { landing } from './landing'

const members: Member[] = [
  { id: 'u2', display_name: 'Ana', fish_variant: 'betta', accent: 'pink', joined_at: '1' },
  { id: 'u1', display_name: 'Leo', fish_variant: 'tambaqui', accent: 'blue', joined_at: '2' },
]
const row = (id: string, profile_id: string, total_ml: number, drank_on = '2026-12-24'): Entry => ({
  id, profile_id, group_id: 'g1', total_ml, composition: [], note: null, photo_path: null, thumb_path: null,
  drank_at: `${drank_on}T15:00:00Z`, drank_on, created_at: '', updated_at: '', deleted_at: null,
})
const entries = [row('e1', 'u1', 1250), row('e2', 'u2', 1500), row('e3', 'u1', 300, '2026-12-23')]
const now = new Date('2026-12-24T19:00:00Z')
const at = (ml: number, more: Partial<Parameters<typeof landing>[0]> = {}) => landing({ members, userId: 'u1', entries, at: now, now, ml, entry: undefined, ...more })
const amounts = (l: ReturnType<typeof landing>) => l.people.map((p) => [p.name, p.ml])

describe('landing', () => {
  it('is the day as it stands while nothing is typed', () => {
    const l = at(0)
    expect(amounts(l)).toEqual([['Você', 1250], ['Ana', 1500]])
    expect(l.line).toBe('Ana está 250 ml na frente')
    expect(l.cast.some((s) => s.ghost)).toBe(false)
  })

  it('counts what you type into your number, and says who that leaves ahead', () => {
    expect(amounts(at(1000))).toEqual([['Você', 2250], ['Ana', 1500]])
    expect(at(1000).line).toBe('Você fica 750 ml na frente')
    expect(at(100).line).toBe('Ana fica 150 ml na frente')
    expect(at(250).line).toBe('Vocês ficam empatados')
  })

  it('leaves your fish where it is and puts its ghost where it will land', () => {
    const { cast } = at(1000)
    expect(cast.map(({ key, fish, ml, ghost }) => [key, fish, ml, ghost ?? false])).toEqual([
      ['u1', 'tambaqui', 1250, false],
      ['u2', 'betta', 1500, false],
      ['pouso', 'tambaqui', 2250, 'u1'],
    ])
  })

  it('swaps the amount of the register you are editing instead of adding to it', () => {
    const l = at(700, { entry: entries[0] })
    expect(amounts(l)[0]).toEqual(['Você', 700])
    expect(l.cast.find((s) => s.ghost)?.ml).toBe(700)
    expect(at(1250, { entry: entries[0] }).cast.some((s) => s.ghost)).toBe(false)
  })

  it('looks at the day the register belongs to', () => {
    const l = at(500, { at: new Date('2026-12-23T15:00:00Z') })
    expect(amounts(l)).toEqual([['Você', 800], ['Ana', 0]])
  })

  it('compares nobody while you are alone', () => {
    expect(at(500, { members: members.slice(1) }).line).toBeNull()
  })
})

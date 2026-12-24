import { describe, expect, it } from 'vitest'
import type { Entry } from '@/features/entries/cache'
import { MAX_ML } from '@/lib/keypad'
import { draftFromEntry, draftItems, draftReducer, emptyDraft, qtyOf, type Draft, type DraftAction } from './draft'

const now = new Date('2026-09-01T12:00:00Z')
const azul = { name: 'Garrafa azul', volume_ml: 1500 }
const stored = {
  composition: [
    { kind: 'bottle', name: 'Garrafa azul', volume_ml: 1500, qty: 2 },
    { kind: 'loose', amount_ml: 300 },
  ],
  note: 'pós treino',
  drank_at: '2026-09-01T11:00:00+00:00',
} as unknown as Entry

describe('draftReducer', () => {
  it('increments a bottle on tap and decrements to removal', () => {
    let d = draftReducer(emptyDraft(now), { type: 'tapBottle', ...azul })
    d = draftReducer(d, { type: 'tapBottle', ...azul })
    expect(qtyOf(d, azul.name, azul.volume_ml)).toBe(2)
    d = draftReducer(d, { type: 'decBottle', ...azul })
    d = draftReducer(d, { type: 'decBottle', ...azul })
    expect(qtyOf(d, azul.name, azul.volume_ml)).toBe(0)
    expect(d.bottles).toEqual([])
  })
  it('pills add to the loose amount; keys edit it', () => {
    let d = draftReducer(emptyDraft(now), { type: 'pill', amount: 250 })
    d = draftReducer(d, { type: 'pill', amount: 250 })
    expect(d.loose).toBe(500)
    d = draftReducer(d, { type: 'key', key: '0' })
    expect(d.loose).toBe(5000)
  })
  it('setDrankAt marks the time as edited', () => {
    const d = draftReducer(emptyDraft(now), { type: 'setDrankAt', at: new Date('2026-09-01T08:00:00Z') })
    expect(d.drankAtEdited).toBe(true)
  })
})

const act = (d: Draft, ...actions: DraftAction[]) => actions.reduce(draftReducer, d)
const amount = (d: Draft) => ({ bottles: d.bottles.map((b) => [b.volume_ml, b.qty]), loose: d.loose })

describe('⌫ takes back the last tap', () => {
  const back: DraftAction = { type: 'key', key: 'back' }

  it('a digit goes back to the number before it', () => {
    const d = act(emptyDraft(now), { type: 'key', key: '2' }, { type: 'key', key: '5' }, back)
    expect(d.loose).toBe(2)
  })
  it('a pill leaves whole, not digit by digit', () => {
    const d = act(emptyDraft(now), { type: 'pill', amount: 250 }, { type: 'pill', amount: 500 }, back)
    expect(d.loose).toBe(250)
  })
  it('a bottle tapped by mistake leaves the total', () => {
    const d = act(emptyDraft(now), { type: 'tapBottle', ...azul }, { type: 'tapBottle', ...azul }, back)
    expect(amount(d)).toEqual({ bottles: [[1500, 1]], loose: 0 })
  })
  it('walks back through mixed taps in order, down to nothing', () => {
    let d = act(emptyDraft(now), { type: 'pill', amount: 250 }, { type: 'tapBottle', ...azul }, { type: 'key', key: '0' })
    expect(amount(d)).toEqual({ bottles: [[1500, 1]], loose: 2500 })
    d = act(d, back)
    expect(amount(d)).toEqual({ bottles: [[1500, 1]], loose: 250 })
    d = act(d, back)
    expect(amount(d)).toEqual({ bottles: [], loose: 250 })
    d = act(d, back, back)
    expect(amount(d)).toEqual({ bottles: [], loose: 0 })
  })
  it('never brings back a bottle already taken off by its own minus', () => {
    const d = act(emptyDraft(now), { type: 'pill', amount: 250 }, { type: 'tapBottle', ...azul }, { type: 'decBottle', ...azul }, back)
    expect(amount(d)).toEqual({ bottles: [], loose: 0 })
  })
  it('skips a key that changed nothing', () => {
    const d = act(emptyDraft(now), { type: 'key', key: '5' }, { type: 'tapBottle', ...azul }, { type: 'pill', amount: MAX_ML }, { type: 'pill', amount: 100 }, back)
    expect(amount(d)).toEqual({ bottles: [[1500, 1]], loose: 5 })
  })
  it('on a stored register it deletes the last digit, then the last bottle', () => {
    let d = act(draftFromEntry(stored), back)
    expect(amount(d)).toEqual({ bottles: [[1500, 2]], loose: 30 })
    d = act(d, back, back, back)
    expect(amount(d)).toEqual({ bottles: [[1500, 1]], loose: 0 })
  })
})

describe('clear', () => {
  it('empties the amount and keeps the note, the time and the photo', () => {
    const photo = { blob: new Blob(), thumb: new Blob(), previewUrl: 'blob:x' }
    const d = act(
      emptyDraft(now),
      { type: 'tapBottle', ...azul },
      { type: 'pill', amount: 250 },
      { type: 'setNote', note: 'chá' },
      { type: 'setPhoto', photo },
      { type: 'clear' },
    )
    expect(amount(d)).toEqual({ bottles: [], loose: 0 })
    expect(d).toMatchObject({ note: 'chá', photo, drankAt: now })
  })
  it('leaves nothing for ⌫ to bring back', () => {
    const d = act(emptyDraft(now), { type: 'pill', amount: 250 }, { type: 'pill', amount: 250 }, { type: 'clear' }, { type: 'key', key: 'back' })
    expect(amount(d)).toEqual({ bottles: [], loose: 0 })
  })
})

describe('draftItems', () => {
  it('builds the composition from bottles and loose', () => {
    let d = draftReducer(emptyDraft(now), { type: 'tapBottle', ...azul })
    d = draftReducer(d, { type: 'pill', amount: 300 })
    expect(draftItems(d)).toEqual([
      { kind: 'bottle', name: 'Garrafa azul', volume_ml: 1500, qty: 1 },
      { kind: 'loose', amount_ml: 300 },
    ])
  })
})

describe('draftFromEntry', () => {
  it('seeds bottles, loose, note and time from a stored entry', () => {
    const d = draftFromEntry(stored)
    expect(qtyOf(d, 'Garrafa azul', 1500)).toBe(2)
    expect(d.loose).toBe(300)
    expect(d.note).toBe('pós treino')
    expect(d.drankAtEdited).toBe(true)
  })
})

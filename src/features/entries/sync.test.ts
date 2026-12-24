import { describe, expect, it, vi } from 'vitest'
import type { Entry } from './cache'
import type { OutboxOp } from './outbox'
import { fetchAllPages, runEntriesSync } from './sync'

function makeEntry(overrides: Partial<Entry>): Entry {
  return {
    id: 'e1',
    profile_id: 'u1',
    group_id: 'g1',
    total_ml: 500,
    composition: [],
    note: null,
    photo_path: null,
    thumb_path: null,
    drank_at: '2026-09-01T12:00:00+00:00',
    drank_on: '2026-09-01',
    created_at: '2026-09-01T12:00:00+00:00',
    updated_at: '2026-09-01T12:00:00+00:00',
    deleted_at: null,
    ...overrides,
  }
}

const meta = { groupId: 'g1', profileId: 'u1', createdAt: 1, attempts: 0, rev: 0 }
const update = (id: string, patch = {}): OutboxOp => ({ ...meta, type: 'update', id, patch, removePaths: [] })

describe('runEntriesSync', () => {
  it('fetches from the mirror watermark and merges, skipping queued ids', async () => {
    const prev = [
      makeEntry({ id: 'a', updated_at: '2026-09-05T10:00:00+00:00' }),
      makeEntry({ id: 'pending', updated_at: '', total_ml: 900 }),
    ]
    const fetchSince = vi.fn().mockResolvedValue([
      makeEntry({ id: 'b', drank_at: '2026-09-06T09:00:00+00:00', updated_at: '2026-09-06T09:00:01+00:00' }),
      makeEntry({ id: 'pending', total_ml: 100, updated_at: '2026-09-06T09:00:02+00:00' }),
    ])
    const merged = await runEntriesSync({
      groupId: 'g1',
      prev,
      queue: [update('pending')],
      fetchSince,
    })
    expect(fetchSince).toHaveBeenCalledWith('g1', '2026-09-05T10:00:00+00:00')
    expect(merged.find((e) => e.id === 'pending')?.total_ml).toBe(900)
    expect(merged.some((e) => e.id === 'b')).toBe(true)
  })

  it('passes undefined on first sync so everything is fetched', async () => {
    const fetchSince = vi.fn().mockResolvedValue([])
    await runEntriesSync({ groupId: 'g1', prev: [], queue: [], fetchSince })
    expect(fetchSince).toHaveBeenCalledWith('g1', undefined)
  })

  /** A new version throws the mirror away; the queue stays, and what waits in it must still be seen. */
  describe('with the mirror gone and the queue still there', () => {
    const sync = (queue: OutboxOp[], rows: Entry[]) => runEntriesSync({ groupId: 'g1', prev: [], queue, fetchSince: () => Promise.resolve(rows) })
    const insert = (id: string, groupId = 'g1'): OutboxOp => ({
      ...meta, groupId, type: 'insert', id,
      row: { id, profile_id: 'u1', group_id: groupId, total_ml: 750, composition: [], note: null, drank_at: '2026-09-02T01:00:00.000Z' },
    })

    it('shows a register that was not sent yet, on its own day', async () => {
      const [first] = await sync([insert('new'), insert('elsewhere', 'g2')], [makeEntry({ id: 'a' })])
      expect(first).toMatchObject({ id: 'new', total_ml: 750, drank_on: '2026-09-01', updated_at: '', deleted_at: null })
    })

    it('takes the server\'s row once it was sent meanwhile', async () => {
      const rows = await sync([insert('new')], [makeEntry({ id: 'new', total_ml: 750, photo_path: 'p.jpg' })])
      expect(rows).toHaveLength(1)
      expect(rows[0]?.photo_path).toBe('p.jpg')
    })

    it('shows an edit over what the server has, and leaves out what was deleted', async () => {
      const gone: OutboxOp = { ...meta, type: 'delete', id: 'b', patch: { deleted_at: '2026-09-02T00:00:00Z' }, removePaths: [] }
      const rows = await sync([update('a', { total_ml: 900 }), gone], [makeEntry({ id: 'a' }), makeEntry({ id: 'b' })])
      expect(rows.map((e) => [e.id, e.total_ml])).toEqual([['a', 900]])
    })
  })
})

describe('fetchAllPages', () => {
  it('keeps asking until a page comes back short', async () => {
    const calls: Array<[number, number]> = []
    const rows = await fetchAllPages(async (from, to) => {
      calls.push([from, to])
      return from === 0 ? [0, 1, 2] : [3]
    }, 3)
    expect(rows).toEqual([0, 1, 2, 3])
    expect(calls).toEqual([
      [0, 2],
      [3, 5],
    ])
  })

  it('stops after a single short page', async () => {
    const calls: Array<[number, number]> = []
    const rows = await fetchAllPages(async (from, to) => {
      calls.push([from, to])
      return ['a', 'b']
    }, 3)
    expect(rows).toEqual(['a', 'b'])
    expect(calls).toEqual([[0, 2]])
  })

  it('returns an empty list for an empty first page', async () => {
    expect(await fetchAllPages(async () => [], 3)).toEqual([])
  })
})

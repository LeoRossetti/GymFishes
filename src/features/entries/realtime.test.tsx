import { describe, expect, it, vi, beforeEach } from 'vitest'
import { renderHook } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { entriesKey, type Entry } from './cache'
import { useRealtimeEntries } from './realtime'

type Handler = (payload: { new: unknown }) => void
const handlers: Handler[] = []
const channel = {
  on: vi.fn((_event: string, _filter: unknown, cb: Handler) => {
    handlers.push(cb)
    return channel
  }),
  subscribe: vi.fn(() => channel),
}
const removeChannel = vi.fn()

vi.mock('@/lib/supabase', () => ({
  supabase: {
    channel: () => channel,
    removeChannel: (...args: unknown[]) => removeChannel(...args),
  },
}))

const queuedIds = vi.hoisted(() => new Set<string>())
vi.mock('./outboxStore', () => ({
  outboxStore: { getStatus: () => ({ pending: queuedIds, failed: new Set<string>(), queued: queuedIds }) },
}))

const row: Entry = {
  id: 'e9',
  profile_id: 'u2',
  group_id: 'g1',
  total_ml: 400,
  composition: [],
  note: null,
  photo_path: null,
  thumb_path: null,
  drank_at: '2026-09-01T15:00:00+00:00',
  drank_on: '2026-09-01',
  created_at: '2026-09-01T15:00:00+00:00',
  updated_at: '2026-09-01T15:00:00+00:00',
  deleted_at: null,
}

function harness() {
  const client = new QueryClient()
  client.setQueryData(entriesKey('g1'), [])
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
  return { client, wrapper }
}

describe('useRealtimeEntries', () => {
  beforeEach(() => {
    handlers.length = 0
    removeChannel.mockReset()
    queuedIds.clear()
  })

  it('patches an incoming insert into the cache', () => {
    const { client, wrapper } = harness()
    renderHook(() => useRealtimeEntries('g1'), { wrapper })
    handlers[0]?.({ new: row })
    expect(client.getQueryData<Entry[]>(entriesKey('g1'))?.map((e) => e.id)).toEqual(['e9'])
  })

  it('waits for the history: one register alone would pass for all of it', () => {
    const { client, wrapper } = harness()
    client.removeQueries()
    renderHook(() => useRealtimeEntries('g1'), { wrapper })
    handlers[0]?.({ new: row })
    expect(client.getQueryData(entriesKey('g1'))).toBeUndefined()
  })

  it('removes an incoming soft delete', () => {
    const { client, wrapper } = harness()
    client.setQueryData(entriesKey('g1'), [row])
    renderHook(() => useRealtimeEntries('g1'), { wrapper })
    handlers[0]?.({ new: { ...row, deleted_at: '2026-09-01T16:00:00Z' } })
    expect(client.getQueryData<Entry[]>(entriesKey('g1'))).toEqual([])
  })

  it('unsubscribes on unmount and ignores a missing group', () => {
    const { wrapper } = harness()
    const { unmount } = renderHook(() => useRealtimeEntries('g1'), { wrapper })
    unmount()
    expect(removeChannel).toHaveBeenCalled()
    renderHook(() => useRealtimeEntries(null), { wrapper })
    expect(handlers).toHaveLength(1) // no second subscription
  })

  it('ignores realtime rows that have a queued outbox op', () => {
    const { client, wrapper } = harness()
    const optimistic = { ...row, total_ml: 900, updated_at: '' }
    client.setQueryData(entriesKey('g1'), [optimistic])
    queuedIds.add(row.id)
    renderHook(() => useRealtimeEntries('g1'), { wrapper })
    handlers[0]?.({ new: { ...row, total_ml: 500 } })
    expect(client.getQueryData<Entry[]>(entriesKey('g1'))?.[0]?.total_ml).toBe(900)
  })
})

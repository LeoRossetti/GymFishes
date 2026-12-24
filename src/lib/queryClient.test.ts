import { afterEach, describe, expect, it, vi } from 'vitest'
import { dehydrate, hydrate, onlineManager, QueryObserver } from '@tanstack/react-query'
import { newQueryClient, persistOptions } from './queryClient'

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms))
const KEY = ['entries', 'g1']

describe('the copy of the group kept on the phone', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    onlineManager.setOnline(true)
  })

  it('is still there a moment after the app opens, before any screen has asked for it', async () => {
    const before = newQueryClient()
    before.setQueryData(KEY, [{ id: 'e1' }])
    const saved = JSON.parse(JSON.stringify(dehydrate(before, persistOptions.dehydrateOptions)))
    const after = newQueryClient()
    hydrate(after, saved)
    await wait(30)
    expect(after.getQueryData(KEY)).toEqual([{ id: 'e1' }])
  })

  it('is not lost when refreshing it fails: the network of a gym', async () => {
    const client = newQueryClient()
    client.setQueryData(KEY, [{ id: 'e1' }])
    await client.fetchQuery({ queryKey: KEY, queryFn: () => Promise.reject(new Error('sem rede')), retry: false }).catch(() => {})
    expect(client.getQueryState(KEY)?.status).toBe('error')
    expect(dehydrate(client, persistOptions.dehydrateOptions).queries.map((q) => q.state.data)).toEqual([[{ id: 'e1' }]])
  })

  it('keeps nothing of a question that never had an answer', async () => {
    const client = newQueryClient()
    await client.fetchQuery({ queryKey: KEY, queryFn: () => Promise.reject(new Error('sem rede')), retry: false }).catch(() => {})
    expect(dehydrate(client, persistOptions.dehydrateOptions).queries).toEqual([])
  })

  it('leaves out the links to the photos: they are private and die within the hour', () => {
    const client = newQueryClient()
    client.setQueryData(['signed-url', 'g1/u1/e1.jpg'], 'https://x.test/e1.jpg?token=t')
    expect(dehydrate(client, persistOptions.dehydrateOptions).queries).toEqual([])
  })

  it('opened without a connection, it waits for one instead of failing', async () => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)
    const client = newQueryClient()
    client.mount() // what its provider does
    const ask = vi.fn(() => Promise.resolve([{ id: 'e2' }]))
    const off = new QueryObserver(client, { queryKey: KEY, queryFn: ask }).subscribe(() => {})
    await wait(5)
    expect(ask).not.toHaveBeenCalled()
    onlineManager.setOnline(true)
    await vi.waitFor(() => expect(client.getQueryData(KEY)).toEqual([{ id: 'e2' }]))
    off()
    client.unmount()
  })
})

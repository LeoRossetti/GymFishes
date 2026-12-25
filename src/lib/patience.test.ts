import { afterEach, expect, it, vi } from 'vitest'
import { isTransientError } from '@/features/entries/flush'
import { patient } from './patience'

/** A connection that never answers, as a phone has after its Wi-Fi went to sleep. */
const silent = vi.fn((_: RequestInfo | URL, init?: RequestInit) => new Promise<Response>((_ok, fail) => init?.signal?.addEventListener('abort', () => fail(init.signal!.reason as Error))))
afterEach(() => vi.unstubAllGlobals())

it('gives up on an answer that never comes, as on a connection that is not there', async () => {
  vi.stubGlobal('fetch', silent)
  const error = await patient(20)('https://x.test').catch((e: unknown) => e)
  expect(error).toBeInstanceOf(Error)
  expect(isTransientError(error)).toBe(true)
})

it('leaves an answer alone, and whoever stops a request himself', async () => {
  const own = new AbortController()
  const quick = vi.fn(() => Promise.resolve(new Response('ok')))
  vi.stubGlobal('fetch', quick)
  expect(await (await patient(20)('https://x.test', { method: 'POST', signal: own.signal })).text()).toBe('ok')
  expect(quick).toHaveBeenCalledWith('https://x.test', { method: 'POST', signal: own.signal })
})

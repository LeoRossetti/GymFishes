import { onlineManager, QueryClient } from '@tanstack/react-query'
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister'
import type { PersistQueryClientProviderProps } from '@tanstack/react-query-persist-client'
import { idbStorage } from './idb'
import { APP_VERSION } from './version'

/** How long the offline mirror stays usable without a successful sync. */
const PERSIST_MAX_AGE = 30 * 24 * 60 * 60 * 1000

export function newQueryClient(): QueryClient {
  // the library takes for granted that there is a network until it hears otherwise
  onlineManager.setOnline(navigator.onLine)
  return new QueryClient({
    defaultOptions: {
      // Never collected: gcTime must outlive maxAge, and 30 days do not fit in a timer. They would run out at once and
      // take the restored mirror with them before a screen could read it.
      queries: { retry: 1, refetchOnWindowFocus: true, gcTime: Infinity },
    },
  })
}

export const persistOptions: PersistQueryClientProviderProps['persistOptions'] = {
  persister: createAsyncStoragePersister({ storage: idbStorage }),
  maxAge: PERSIST_MAX_AGE,
  // A version bump discards the persisted mirror, so a changed Entry shape can never rehydrate old rows (roadmap M6).
  // The outbox and seen_unlocks live elsewhere and survive, so a changed Entry shape still needs a migration for queued ops.
  buster: APP_VERSION,
  // What is known stays known when a refresh fails. The links to the photos stay out: private, and dead within the hour.
  dehydrateOptions: {
    shouldDehydrateQuery: ({ state, queryKey }) => state.data !== undefined && queryKey[0] !== 'signed-url',
  },
}

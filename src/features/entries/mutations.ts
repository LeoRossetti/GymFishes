import { useMemo } from 'react'
import { useQueryClient, type QueryClient } from '@tanstack/react-query'
import type { CompositionItem } from '@/lib/composition'
import type { TablesInsert } from '@/lib/database.types'
import type { EntryPatch } from './api'
import { entriesKey, optimisticRow, patchedRow, removeEntry, upsertEntry, type Entry } from './cache'
import { flushOutbox } from './flush'
import type { NewOp, OpPhoto } from './outbox'
import { outboxStore } from './outboxStore'

export type { EntryPatch }

export type NewEntry = {
  id: string
  profileId: string
  totalMl: number
  composition: CompositionItem[]
  note: string | null
  drankAt: Date
  photo: OpPhoto | null
}

function toRow(input: NewEntry, groupId: string): TablesInsert<'entries'> {
  return {
    id: input.id,
    profile_id: input.profileId,
    group_id: groupId,
    total_ml: input.totalMl,
    composition: input.composition as TablesInsert<'entries'>['composition'],
    note: input.note,
    drank_at: input.drankAt.toISOString(),
    // photo_path/thumb_path omitted: the flusher fills them in after the upload
    // drank_on omitted: DB default + trigger own it
  }
}

async function patchAndEnqueue(
  client: QueryClient,
  groupId: string,
  apply: (list: readonly Entry[]) => Entry[],
  op: NewOp,
): Promise<void> {
  await client.cancelQueries({ queryKey: entriesKey(groupId) })
  const list = client.getQueryData<Entry[]>(entriesKey(groupId))
  if (list) client.setQueryData(entriesKey(groupId), apply(list))
  await outboxStore.enqueue(op)
  // Only a whole load may start the mirror: it is asked for again, and finds this op in the queue.
  if (!list) void client.invalidateQueries({ queryKey: entriesKey(groupId) })
  void flushOutbox(client)
}

function storagePaths(entry: Entry): string[] {
  return [entry.photo_path, entry.thumb_path].filter((p): p is string => p !== null)
}

/**
 * The write path (spec §12): patch the cache, enqueue the op, kick a flush. Writes never
 * fail at call time — delivery is the outbox's job, and failures surface as row state.
 */
export function useEntryOps(groupId: string, profileId: string) {
  const client = useQueryClient()
  return useMemo(
    () => ({
      insert(input: NewEntry): Entry {
        const sent = toRow(input, groupId)
        const row = optimisticRow(sent)
        void patchAndEnqueue(client, groupId, (l) => upsertEntry(l, row), {
          type: 'insert',
          id: input.id,
          groupId,
          profileId,
          row: sent,
          ...(input.photo ? { photo: input.photo } : {}),
        })
        return row
      },
      update(entry: Entry, patch: EntryPatch, photo?: OpPhoto): void {
        const removePaths = patch.photo_path === null ? storagePaths(entry) : []
        void patchAndEnqueue(
          client,
          groupId,
          (l) => {
            const row = l.find((e) => e.id === entry.id)
            return row ? upsertEntry(l, patchedRow(row, patch)) : [...l]
          },
          { type: 'update', id: entry.id, groupId, profileId, patch, removePaths, ...(photo ? { photo } : {}) },
        )
      },
      remove(entry: Entry): void {
        void patchAndEnqueue(client, groupId, (l) => removeEntry(l, entry.id), {
          type: 'delete',
          id: entry.id,
          groupId,
          profileId,
          patch: { deleted_at: new Date().toISOString() },
          removePaths: storagePaths(entry),
        })
      },
      retry(entryId: string): void {
        void outboxStore.retry(entryId).then(() => flushOutbox(client))
      },
    }),
    [client, groupId, profileId],
  )
}

export type EntryOps = ReturnType<typeof useEntryOps>

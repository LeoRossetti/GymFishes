import type { Tables, TablesInsert } from '@/lib/database.types'
import { dayKey } from '@/lib/dates'
import type { EntryPatch } from './api'
import type { OutboxOp } from './outbox'

export type Entry = Tables<'entries'>

export const entriesKey = (groupId: string) => ['entries', groupId] as const

/** A register the server has not answered for: `updated_at` '' keeps it out of the sync watermark. */
export function optimisticRow(row: TablesInsert<'entries'>): Entry {
  return {
    photo_path: null,
    thumb_path: null,
    created_at: new Date().toISOString(),
    deleted_at: null,
    ...row,
    drank_on: dayKey(new Date(row.drank_at)),
    updated_at: '',
  } as Entry
}

/** The same for an edit. */
export function patchedRow(row: Entry, patch: EntryPatch): Entry {
  return { ...row, ...patch, drank_on: patch.drank_at ? dayKey(new Date(patch.drank_at)) : row.drank_on, updated_at: '' }
}

/** Insert or replace by id, newest-first by drank_at; soft-deleted rows are dropped. */
export function upsertEntry(list: readonly Entry[], entry: Entry): Entry[] {
  const rest = list.filter((e) => e.id !== entry.id)
  if (entry.deleted_at) return rest
  const at = rest.findIndex((e) => Date.parse(e.drank_at) <= Date.parse(entry.drank_at))
  return at === -1 ? [...rest, entry] : [...rest.slice(0, at), entry, ...rest.slice(at)]
}

export function removeEntry(list: readonly Entry[], id: string): Entry[] {
  return list.filter((e) => e.id !== id)
}

/**
 * Newest server-authored change in the mirror — the incremental-sync watermark.
 * Optimistic rows carry `updated_at: ''` and never advance it, so client clocks can't
 * hide server rows. Compared as strings on purpose: values round-trip to the server
 * verbatim, keeping microsecond precision that Date.parse would drop.
 */
export function watermarkOf(list: readonly Entry[]): string | undefined {
  let max: string | undefined
  for (const e of list) {
    if (e.updated_at !== '' && (max === undefined || e.updated_at > max)) max = e.updated_at
  }
  return max
}

/**
 * Server rows merge into the mirror; what waits in the queue keeps its optimistic state. A new version starts with an
 * empty mirror and a full queue, so that state is made again from the op when it is not there.
 */
export function mergeEntries(list: readonly Entry[], rows: readonly Entry[], queue: readonly OutboxOp[]): Entry[] {
  const ops = new Map(queue.map((op) => [op.id, op]))
  const known = new Set(list.map((e) => e.id))
  let next = [...list]
  for (const row of rows) {
    const op = ops.get(row.id)
    if (!op) next = upsertEntry(next, row)
    else if (op.type !== 'delete' && !known.has(row.id)) next = upsertEntry(next, op.type === 'update' ? patchedRow(row, op.patch) : row)
  }
  for (const op of queue) {
    if (op.type === 'insert' && !next.some((e) => e.id === op.id)) next = upsertEntry(next, optimisticRow(op.row))
  }
  return next
}

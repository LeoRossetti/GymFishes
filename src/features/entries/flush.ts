import { useEffect } from 'react'
import { onlineManager, useQueryClient, type QueryClient } from '@tanstack/react-query'
import { updateEntry, upsertEntryRow } from './api'
import { entriesKey } from './cache'
import type { OutboxOp } from './outbox'
import { outboxStore, type OutboxStore } from './outboxStore'
import { removeEntryPhotos, uploadEntryPhoto } from './photos'

/** Retry cadence after a network failure that happened while apparently online. */
const NETWORK_RETRY_MS = 30_000

let running = false
let again = false
let timer: ReturnType<typeof setTimeout> | undefined

function messageOf(e: unknown): string {
  if (e instanceof Error) return e.message
  if (e !== null && typeof e === 'object' && 'message' in e) return String(e.message)
  return String(e)
}

/** What browsers say of a lost connection (Safari: "Load failed", "cancelled") and the server of a session to renew. */
const WAITS = /typeerror|aborterror|load failed|fetch|network|offline|timed out|timeout|cancelled|jwt|401|refresh token/i

/**
 * Being offline or logged out is a wait, not a failure (spec §14): transient errors never
 * count toward the 5-attempt cap — the op just waits for the next flush trigger.
 */
export function isTransientError(e: unknown): boolean {
  if (!onlineManager.isOnline()) return true
  return e instanceof TypeError || WAITS.test(messageOf(e))
}

/** Photos upload first; the row write only ever goes out carrying their paths (spec §12). */
async function send(op: OutboxOp, client: QueryClient): Promise<void> {
  const photo = op.type !== 'delete' && op.photo
  let sent = {}
  let paths: string[] = []
  if (photo) {
    const { photoPath, thumbPath } = await uploadEntryPhoto(op.groupId, op.profileId, op.id, photo.photo, photo.thumb)
    sent = { photo_path: photoPath, thumb_path: thumbPath }
    paths = [photoPath, thumbPath]
  }
  if (op.type === 'insert') await upsertEntryRow({ ...op.row, ...sent })
  else {
    await updateEntry(op.id, { ...op.patch, ...sent })
    // a register's photo always has the same path: what was just sent is not the one to remove
    const old = op.removePaths.filter((path) => !paths.includes(path))
    if (old.length > 0) await removeEntryPhotos(old)
  }
  // and the links they had still show the old one
  for (const path of paths) void client.invalidateQueries({ queryKey: ['signed-url', path] })
}

/**
 * Drain the queue head-first. Server rejections count an attempt and skip to the next op;
 * transient errors end the pass (everything after would fail the same way). Re-entrant
 * calls coalesce into one extra pass.
 */
export async function flushOutbox(client: QueryClient, store: OutboxStore = outboxStore): Promise<void> {
  if (running) {
    again = true
    return
  }
  running = true
  if (timer !== undefined) {
    clearTimeout(timer)
    timer = undefined
  }
  const flushedGroups = new Set<string>()
  let sawNetworkError = false
  try {
    await store.ready()
    const skip = new Set<string>()
    while (onlineManager.isOnline()) {
      const op = store.claim(skip)
      if (!op) break
      try {
        await send(op, client)
        store.settle(op.id, op.rev)
        flushedGroups.add(op.groupId)
      } catch (e) {
        if (isTransientError(e)) {
          sawNetworkError = onlineManager.isOnline()
          break
        }
        store.fail(op.id, op.rev)
        skip.add(op.id)
      }
    }
    for (const groupId of flushedGroups) {
      await client.invalidateQueries({ queryKey: entriesKey(groupId) })
    }
  } catch {
    // a flush pass never throws — whatever failed here retries on the next trigger
  } finally {
    running = false
  }
  if (again) {
    again = false
    return flushOutbox(client, store)
  }
  const wait = sawNetworkError ? NETWORK_RETRY_MS : store.nextBackoffMs()
  if (wait !== undefined) {
    timer = setTimeout(() => void flushOutbox(client, store), wait)
  }
}

/**
 * Flush triggers (spec §9/§12): app start, visibilitychange → visible, online. The
 * "after each mutation" trigger lives in the enqueue path. Mounted inside Guard, so
 * the Supabase session is already restored before the first send.
 */
export function useOutboxFlush(): void {
  const client = useQueryClient()
  useEffect(() => {
    void flushOutbox(client)
    const onVisible = () => {
      if (document.visibilityState === 'visible') void flushOutbox(client)
    }
    const onOnline = () => void flushOutbox(client)
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('online', onOnline)
    return () => {
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('online', onOnline)
    }
  }, [client])
}

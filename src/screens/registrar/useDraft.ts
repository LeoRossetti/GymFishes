import { useCallback, useEffect, useReducer, useRef, type RefObject } from 'react'
import type { Entry } from '@/features/entries/cache'
import { draftFromEntry, draftItems, draftReducer, emptyDraft, type Draft, type DraftAction } from './draft'

/** What a sheet closed before saving had of a new register. The shell holds it, so it outlives the sheet and not the visit. */
export type Kept = { draft: Draft; at: number }

/** A sheet closed by accident is opened again at once; later it would only be in the way, or on the wrong day. */
const KEEP_MS = 10 * 60_000

const isBlank = (d: Draft) => draftItems(d).length === 0 && !d.note && !d.photo

function open(entry: Entry | undefined, kept: Kept | null): Draft {
  if (entry) return draftFromEntry(entry)
  const now = new Date()
  if (!kept || now.getTime() - kept.at > KEEP_MS) return emptyDraft(now)
  return kept.draft.drankAtEdited ? kept.draft : { ...kept.draft, drankAt: now }
}

/** The draft of one register: a new one is picked up where the sheet left it a moment ago, an edit given up is given up. */
export function useDraft(entry: Entry | undefined, kept: RefObject<Kept | null>) {
  const [draft, change] = useReducer(draftReducer, null, () => open(entry, kept.current))
  const opened = useRef(draft)
  const saved = useRef(false)

  useEffect(() => {
    if (entry || saved.current || draft === opened.current) return
    kept.current = isBlank(draft) ? null : { draft, at: Date.now() }
  }, [draft, entry, kept])

  /** Once saved it is closed to changes: the sheet can still be touched on its way out. */
  const dispatch = useCallback((action: DraftAction) => {
    if (!saved.current) change(action)
  }, [])
  const finish = () => {
    saved.current = true
    if (!entry) kept.current = null
  }
  return { draft, dispatch, finish }
}

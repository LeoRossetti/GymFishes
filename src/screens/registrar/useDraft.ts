import { useEffect, useReducer, useRef } from 'react'
import type { Entry } from '@/features/entries/cache'
import { draftFromEntry, draftItems, draftReducer, emptyDraft, type Draft } from './draft'

/** Drafts left behind by a sheet that closed before saving. The shell holds them, so they outlive the sheet and not the visit. */
export type Drafts = Map<string, Draft>

/** An edit is remembered for that version of the register only. */
const keyOf = (entry: Entry | undefined) => (entry ? `${entry.id} ${entry.updated_at}` : 'novo')

const isBlank = (d: Draft) => draftItems(d).length === 0 && !d.note && !d.photo && !d.drankAtEdited

function open(entry: Entry | undefined, kept: Draft | undefined): Draft {
  const now = new Date()
  if (kept) return kept.drankAtEdited ? kept : { ...kept, drankAt: now }
  return entry ? draftFromEntry(entry) : emptyDraft(now)
}

/** The draft of one register, picked up where a sheet closed by accident left it. */
export function useDraft(entry: Entry | undefined, drafts: Drafts) {
  const key = keyOf(entry)
  const [draft, dispatch] = useReducer(draftReducer, null, () => open(entry, drafts.get(key)))
  const opened = useRef(draft)

  useEffect(() => {
    if (draft === opened.current) return
    if (isBlank(draft)) drafts.delete(key)
    else drafts.set(key, draft)
  }, [draft, drafts, key])

  return { draft, dispatch, forget: () => void drafts.delete(key) }
}

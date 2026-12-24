import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import type { Entry } from '@/features/entries/cache'
import { useSignedUrl } from '@/features/entries/photos'
import { compositionChips, parseComposition } from '@/lib/composition'
import { formatTime, formatVolume } from '@/lib/format'
import { STRINGS } from '@/lib/strings'
import { PhotoView } from '@/ui/PhotoView'
import { wayBack } from '@/ui/wayBack'
import { whatOf } from './ledger'

type Props = {
  entry: Entry
  isOwn: boolean
  pending: boolean
  failed: boolean
  onEdit: () => void
  onDelete: () => void
  onRetry: () => void
}

const ACTION = 'min-h-11 flex-1 rounded-control text-[15px] font-extrabold transition-colors duration-100'
/** Everything under a register starts where its amount does, past the time. */
const INDENT = 'pl-[46px]'

/** One register in a column of `DayLedger`: the time, how much, from what. A tap opens the photo, the note and the actions. */
export function LedgerRow({ entry, isOwn, pending, failed, onEdit, onDelete, onRetry }: Props) {
  const reduced = useReducedMotion() ?? false
  const [expanded, setExpanded] = useState(false)
  const [confirmando, setConfirmando] = useState(false)
  const [photoOpen, setPhotoOpen] = useState(false)
  const items = parseComposition(entry.composition)
  const what = whatOf(items)
  const thumbUrl = useSignedUrl(entry.thumb_path)
  const photoUrl = useSignedUrl(expanded ? entry.photo_path : null)

  /** "Excluir mesmo?" is a question, not a state: it lapses after 3 s. Collapse and unmount clear it. */
  useEffect(() => {
    if (!confirmando) return
    const t = window.setTimeout(() => setConfirmando(false), 3000)
    return () => window.clearTimeout(t)
  }, [confirmando])

  // Deleted, or edited into another day: the focus it held goes to the ledger, once the row has left.
  const row = useRef<HTMLLIElement>(null)
  useLayoutEffect(
    () => () => {
      if (row.current?.contains(document.activeElement)) queueMicrotask(wayBack(row.current))
    },
    [],
  )

  function toggle() {
    setExpanded((v) => !v)
    setConfirmando(false)
  }

  const line: ReactNode = (
    <>
      <time className="w-[38px] shrink-0 text-[13px] leading-[22px] font-bold text-ink-2 tabular-nums">
        {formatTime(new Date(entry.drank_at))}
      </time>
      <span className="min-w-0 flex-1">
        <span className="block text-[17px] leading-[22px] font-extrabold whitespace-nowrap">
          <span>{formatVolume(entry.total_ml)}</span>
          {pending || failed ? (
            <span
              role="img"
              aria-label={failed ? STRINGS.sync.falhou : STRINGS.sync.pendente}
              className={`ml-1.5 inline-block size-1.5 rounded-full align-middle ${failed ? 'bg-danger' : 'bg-streak'}`}
            />
          ) : null}
        </span>
        {what ? <span className="block text-[13px] leading-[18px] font-bold text-pretty text-ink-2">{what}</span> : null}
        {entry.note ? (
          <span className={`text-[13px] leading-[18px] font-medium break-words text-ink ${expanded ? 'block' : 'line-clamp-2'}`}>{entry.note}</span>
        ) : null}
      </span>
      {thumbUrl.data ? <img src={thumbUrl.data} alt="" className="size-11 shrink-0 rounded-key object-cover" /> : null}
    </>
  )
  const box = 'flex min-h-11 w-full items-start gap-2 py-[7px] text-left'

  return (
    <li ref={row}>
      {isOwn || what || entry.note || entry.photo_path ? (
        <button type="button" onClick={toggle} aria-expanded={expanded} className={`${box} rounded-key transition-opacity duration-100 active:opacity-60`}>
          {line}
        </button>
      ) : (
        <div className={box}>{line}</div>
      )}
      {failed ? (
        <button type="button" onClick={onRetry} className={`${INDENT} min-h-11 w-full text-left text-[13px] leading-[18px] font-bold text-danger active:opacity-60`}>
          {STRINGS.sync.falhaTentarNovamente}
        </button>
      ) : null}
      <AnimatePresence initial={false}>
        {expanded ? (
          <motion.div
            key="details"
            initial={reduced ? { opacity: 0 } : { height: 0, opacity: 0 }}
            animate={reduced ? { opacity: 1 } : { height: 'auto', opacity: 1 }}
            exit={reduced ? { opacity: 0 } : { height: 0, opacity: 0 }}
            transition={{ duration: reduced ? 0.12 : 0.18, ease: 'easeOut' }}
            className="overflow-hidden"
          >
            {what ? (
              <ul className={`${INDENT} pb-2 text-[13px] leading-[18px] font-medium text-ink-2`}>
                {compositionChips(items).map((part) => (
                  <li key={part}>{part}</li>
                ))}
              </ul>
            ) : null}
            {photoUrl.data ? (
              <button type="button" aria-label={STRINGS.registros.fotoDoRegistro} onClick={() => setPhotoOpen(true)} className="mb-2 block w-full active:opacity-80">
                <img src={photoUrl.data} alt="" className="max-h-[260px] w-full rounded-control object-cover" />
              </button>
            ) : null}
            {isOwn ? (
              <div className="flex gap-2 pb-3">
                {confirmando ? null : (
                  <button type="button" onClick={onEdit} className={`${ACTION} bg-surface text-ink active:bg-surface-2`}>
                    {STRINGS.registros.editar}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => (confirmando ? onDelete() : setConfirmando(true))}
                  className={`${ACTION} ${confirmando ? 'bg-danger text-ink-on-water active:bg-danger/85' : 'bg-surface text-danger active:bg-surface-2'}`}
                >
                  {confirmando ? STRINGS.registros.excluirMesmo : STRINGS.registros.excluir}
                </button>
              </div>
            ) : null}
          </motion.div>
        ) : null}
      </AnimatePresence>
      <PhotoView src={photoOpen ? (photoUrl.data ?? null) : null} onClose={() => setPhotoOpen(false)} />
    </li>
  )
}

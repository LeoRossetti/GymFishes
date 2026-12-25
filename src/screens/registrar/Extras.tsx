import { useRef } from 'react'
import type { Entry } from '@/features/entries/cache'
import { useSignedUrl } from '@/features/entries/photos'
import { fromDatetimeLocal, toDatetimeLocal } from '@/lib/dates'
import { formatTime } from '@/lib/format'
import { processPhoto } from '@/lib/image'
import { STRINGS } from '@/lib/strings'
import { Camera, Clock, Close, Note } from '@/ui/icons'
import { useToast } from '@/ui/Toast'
import type { Draft, DraftAction } from './draft'

const MAX_NOTE = 140
const ICON = 'relative flex size-11 shrink-0 items-center justify-center rounded-control transition-colors duration-100 active:bg-surface-2'
const tone = (on: boolean) => (on ? 'text-water' : 'text-ink-2')

type Props = { draft: Draft; dispatch: (a: DraftAction) => void }
type PhotoProps = Props & {
  entry: Entry | undefined
  /** A photo is being made small: the register waits for it. */
  onDeveloping: (on: boolean) => void
}

/** Photo, note and time: none of them needed, all of them one tap from the thumb. */
export function Extras({ draft, dispatch, entry, onDeveloping, noting, onNote }: PhotoProps & { noting: boolean; onNote: () => void }) {
  return (
    <>
      <Photo draft={draft} dispatch={dispatch} entry={entry} onDeveloping={onDeveloping} />
      <button type="button" aria-label={STRINGS.registrar.nota} aria-expanded={noting} onClick={onNote} className={`${ICON} ${tone(noting || draft.note !== '')} ${noting ? 'bg-surface' : ''}`}>
        <Note />
      </button>
      {/* The phone's own date picker: the field lies unseen over the clock, and is cut to it. An iPhone makes the field
          wider than told, and it would take the taps of the button beside it. */}
      <span className={`${ICON} w-auto min-w-11 overflow-hidden ${tone(draft.drankAtEdited)} has-focus-visible:outline-2 has-focus-visible:outline-water`}>
        {draft.drankAtEdited ? <span className="px-1 text-[15px] font-extrabold tabular-nums">{formatTime(draft.drankAt)}</span> : <Clock />}
        <input
          type="datetime-local"
          aria-label={STRINGS.registrar.hora}
          value={toDatetimeLocal(draft.drankAt)}
          onClick={(e) => e.currentTarget.showPicker?.()}
          onChange={(e) => e.target.value && dispatch({ type: 'setDrankAt', at: fromDatetimeLocal(e.target.value) })}
          className="absolute inset-0 size-full cursor-pointer appearance-none text-[16px] opacity-0"
        />
      </span>
    </>
  )
}

function Photo({ draft, dispatch, entry, onDeveloping }: PhotoProps) {
  const picker = useRef<HTMLInputElement>(null)
  const toast = useToast()
  const stored = entry?.photo_path && !draft.photoRemoved ? entry.thumb_path : null
  const storedUrl = useSignedUrl(stored)
  const shown = draft.photo?.previewUrl ?? storedUrl.data

  async function pick(file: File | undefined) {
    if (!file) return
    onDeveloping(true)
    try {
      const { photo, thumb } = await processPhoto(file)
      dispatch({ type: 'setPhoto', photo: { blob: photo, thumb, previewUrl: URL.createObjectURL(photo) } })
    } catch {
      toast(STRINGS.registrar.fotoErro) // spec §14: the register proceeds without the photo
    } finally {
      onDeveloping(false)
    }
  }

  if (draft.photo || stored)
    return (
      <button
        type="button"
        aria-label={STRINGS.registrar.removerFoto}
        onClick={() => {
          if (draft.photo) URL.revokeObjectURL(draft.photo.previewUrl)
          dispatch({ type: 'clearPhoto' })
        }}
        className={`${ICON} text-water`}
      >
        {shown ? <img src={shown} alt="" className="size-9 rounded-key object-cover" /> : <Camera />}
        <span className="absolute -top-0.5 -right-0.5 flex size-5 items-center justify-center rounded-full bg-ink text-bg">
          <Close size={12} strokeWidth={3.4} />
        </span>
      </button>
    )
  return (
    <>
      <input
        ref={picker}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          void pick(e.target.files?.[0])
          e.target.value = ''
        }}
      />
      <button type="button" aria-label={STRINGS.registrar.foto} onClick={() => picker.current?.click()} className={`${ICON} text-ink-2`}>
        <Camera />
      </button>
    </>
  )
}

export function NoteField({ draft, dispatch }: Props) {
  return (
    <div className="flex h-full flex-col">
      <textarea
        autoFocus
        aria-label={STRINGS.registrar.nota}
        value={draft.note}
        maxLength={MAX_NOTE}
        onChange={(e) => dispatch({ type: 'setNote', note: e.target.value })}
        className="min-h-0 flex-1 resize-none rounded-control bg-surface p-3 text-[17px] leading-6 font-medium text-ink"
      />
      <p className="mt-1 text-right text-[13px] leading-5 font-bold text-ink-2 tabular-nums">{STRINGS.registrar.contador(draft.note.length, MAX_NOTE)}</p>
    </div>
  )
}

import { useState } from 'react'
import type { Entry } from '@/features/entries/cache'
import { useSignedUrl } from '@/features/entries/photos'
import type { Member } from '@/features/group/queries'
import { memberName } from '@/features/group/useGroupData'
import { ACCENT_BG, accentOf } from '@/lib/accents'
import { parseDayKey } from '@/lib/dates'
import { formatDayLong } from '@/lib/format'
import { STRINGS } from '@/lib/strings'
import { PhotoView } from '@/ui/PhotoView'

type TileProps = { entry: Entry; name: string; accent: string | undefined; onOpen: (src: string) => void }

/** One photo with the day it is from and, by colour, whose it is; the name says both. */
function Tile({ entry, name, accent, onOpen }: TileProps) {
  const { data: src } = useSignedUrl(entry.photo_path)
  return (
    <li className="shrink-0 snap-start">
      <button
        type="button"
        disabled={!src}
        aria-label={STRINGS.historico.fotoDe(name, formatDayLong(entry.drank_on))}
        onClick={() => src && onOpen(src)}
        className="block transition-transform duration-100 ease-out active:scale-[0.97]"
      >
        <span className="block h-[148px] w-[112px] overflow-hidden rounded-control bg-surface">
          {src ? <img src={src} alt="" loading="lazy" decoding="async" className="size-full object-cover" /> : null}
        </span>
        <span className="mt-1.5 flex items-center gap-1.5 text-[15px] leading-5 font-bold tabular-nums">
          <span className={`size-2 rounded-full ${accent ? ACCENT_BG[accentOf(accent)] : 'bg-ink-3'}`} />
          {parseDayKey(entry.drank_on).d}
        </span>
      </button>
    </li>
  )
}

type Props = { title: string; entries: readonly Entry[]; members: readonly Member[]; userId: string }

/** The month's photos in a strip, newest first; a tap opens one on the whole screen. */
export function MonthPhotos({ title, entries, members, userId }: Props) {
  const [open, setOpen] = useState<string | null>(null)
  if (entries.length === 0) return null
  return (
    <section aria-label={title} data-photos className="mt-7">
      <h2 className="text-[17px] leading-6 font-extrabold">{title}</h2>
      <ul className="-mx-5 mt-2 flex snap-x scroll-px-5 gap-3 overflow-x-auto overscroll-x-contain px-5 [scrollbar-width:none]">
        {entries.map((e) => (
          <Tile
            key={e.id}
            entry={e}
            name={memberName(members, userId, e.profile_id)}
            accent={members.find((m) => m.id === e.profile_id)?.accent}
            onOpen={setOpen}
          />
        ))}
      </ul>
      <PhotoView src={open} onClose={() => setOpen(null)} />
    </section>
  )
}

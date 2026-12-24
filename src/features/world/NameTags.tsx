import type { Ref } from 'react'
import { ACCENT_TEXT } from '@/lib/accents'
import { roomOf } from './marks'
import type { Shot } from './shot'

/** Where a fish is, px of the screen, and how far it reaches under its middle. */
export type Place = { key: string; x: number; y: number; down: number }

/** px between a fish and its name, between a name and the edges, and from the top of the lowest name to the foot of the shore's wave. */
const [UNDER, EDGE, SHORE] = [5, 6, 32]

/** Where the top middle of a name goes that is twice `half` wide: under its fish, never off the screen or ashore. */
export function tagAt({ x, y, down }: Place, half: number, shot: Shot, width: number): { x: number; y: number } {
  const { wide } = roomOf(shot, width, EDGE)
  return { x: Math.max(half + EDGE, Math.min(wide - half - EDGE, x)), y: Math.min(y + down + UNDER, shot.bottom - SHORE) }
}

/** Straight to the elements, as often as the fish move. One whose fish is not there has no name in the water. */
export function moveTags(tags: HTMLElement, fish: readonly Place[], shot: Shot, width: number): void {
  for (const tag of tags.querySelectorAll<HTMLElement>('[data-tag]')) {
    const place = fish.find((f) => f.key === tag.dataset.tag)
    const here = place !== undefined && place.x > 0 && place.x < width
    tag.style.opacity = here ? '1' : '0'
    if (!here) continue
    const { x, y } = tagAt(place, tag.offsetWidth / 2, shot, width)
    tag.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translateX(-50%)`
  }
}

/** Whose each fish is, in small, beside a thermometer (Mergulho §2). `moveTags` puts them under the fish. */
export function NameTags({ shot, ref }: { shot: Shot; ref: Ref<HTMLDivElement> }) {
  return (
    <div ref={ref} className="pointer-events-none absolute inset-0">
      {shot.cast.map(({ key, name, accent, ghost, ml }) =>
        shot.scale && name && accent && !ghost && ml !== null ? (
          <span
            key={key}
            data-tag={key}
            className={`absolute top-0 left-0 max-w-[120px] truncate rounded-lg bg-bg/75 px-1.5 py-0.5 text-[13px] leading-4 font-extrabold opacity-0 transition-opacity duration-200 ${ACCENT_TEXT[accent]}`}
          >
            {name}
          </span>
        ) : null,
      )}
    </div>
  )
}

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

type Spot = { x: number; y: number; half: number }
/** A name with the air under it, and how near two may come sideways before they make way, and until they have. */
const [HIGH, NEAR, SOON] = [22, 2, 14]
/** px the one who drank less may swim over the other, called or fed: from here on each name goes back to its own fish, by there it is with it. */
const [OVER, WELL] = [16, 30]

/** px down (or up, −) for names that would lie over each other, given from the one who drank most: that one goes up. */
export function apart(spots: readonly Spot[], lowest: number): number[] {
  const off = spots.map(() => 0)
  for (const [i, a] of spots.entries()) for (const [j, b] of spots.entries()) {
    const near = (a.half + b.half + NEAR + SOON - Math.abs(a.x - b.x)) / SOON
    const own = Math.min(1, (WELL - (a.y - b.y)) / (WELL - OVER))
    const lack = (HIGH - (b.y - a.y)) * Math.min(1, near) * own
    if (j <= i || near <= 0 || own <= 0 || lack <= 0) continue
    off[j] = Math.min(lack / 2, Math.max(0, lowest - b.y))
    off[i] = off[j] - lack
  }
  return off
}

/** Asking the page how wide a name is makes it lay everything out: once for each name. */
const halves = new WeakMap<Element, { text: string | null; half: number }>()
function halfOf(tag: HTMLElement): number {
  const known = halves.get(tag)
  if (known && known.text === tag.textContent) return known.half
  const half = tag.offsetWidth / 2
  halves.set(tag, { text: tag.textContent, half })
  return half
}

/** Straight to the elements, as often as the fish move. One whose fish is not there has no name in the water. */
export function moveTags(tags: HTMLElement, fish: readonly Place[], shot: Shot, width: number): void {
  const drank = (key: string | undefined) => shot.cast.find((s) => s.key === key)?.ml ?? 0
  const all = [...tags.querySelectorAll<HTMLElement>('[data-tag]')].sort((a, b) => drank(b.dataset.tag) - drank(a.dataset.tag))
  const here = all.flatMap((tag) => {
    const place = fish.find((f) => f.key === tag.dataset.tag)
    if (!place || place.x <= 0 || place.x >= width) return []
    const half = halfOf(tag)
    return [{ tag, half, ...tagAt(place, half, shot, width) }]
  })
  const off = apart(here, shot.bottom - SHORE)
  for (const tag of all) tag.style.opacity = here.some((h) => h.tag === tag) ? '1' : '0'
  for (const [i, { tag, x, y }] of here.entries()) tag.style.transform = `translate(${x.toFixed(1)}px, ${(y + off[i]!).toFixed(1)}px) translateX(-50%)`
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

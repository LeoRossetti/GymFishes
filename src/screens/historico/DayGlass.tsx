import { ACCENT_TEXT, accentOf } from '@/lib/accents'
import { glassLevel } from '@/lib/calendar'

const W = 32
const H = 27
/** The rim and the floor: 20 px for 2 L, so 1 px is 100 ml. */
const RIM = 6
const FLOOR = 26
/** How far the walls lean in from rim to floor. */
const LEAN = 3
/** Half the gap between two people's water. */
const GAP = 1

const wall = (y: number) => 1 + (LEAN * (y - RIM)) / (FLOOR - RIM)

/** One person's share of the glass, from the floor up to `y`. */
function share(i: number, n: number, y: number): string {
  const x = (part: number, at: number) => {
    if (part === 0) return wall(at)
    if (part === n) return W - wall(at)
    return (W * part) / n + (part === i ? GAP : -GAP)
  }
  return `M${x(i, y)} ${y}L${x(i + 1, y)} ${y}L${x(i + 1, FLOOR)} ${FLOOR}L${x(i, FLOOR)} ${FLOOR}Z`
}

export type Pour = { id: string; accent: string; ml: number }

/**
 * A day as a small glass shared by whoever drank: your water on the left, filled in proportion, full at 2 L. More
 * than 2 L leaves a line over the rim; the exact amounts are in the day's name and its placar.
 */
export function DayGlass({ pours, selected }: { pours: readonly Pour[]; selected: boolean }) {
  const n = pours.length
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} aria-hidden="true" className="block">
      {pours.map(({ id, accent, ml }, i) => {
        if (ml <= 0) return null
        const { level, over } = glassLevel(ml)
        // A sip is still something to see.
        const y = Math.min(FLOOR - 2.5, FLOOR - level * (FLOOR - RIM))
        const from = i === 0 ? 1 : (W * i) / n + GAP
        const to = i === n - 1 ? W - 1 : (W * (i + 1)) / n - GAP
        return (
          <g key={id} className={ACCENT_TEXT[accentOf(accent)]} fill="currentColor">
            <path data-fill={id} data-level={level} d={share(i, n, y)} />
            {over ? <rect data-over x={from} y={1} width={to - from} height={2.5} rx={1.25} /> : null}
          </g>
        )
      })}
      <path
        d={`M1 ${RIM}L${1 + LEAN} ${FLOOR}H${W - 1 - LEAN}L${W - 1} ${RIM}`}
        fill="none"
        stroke={selected ? 'var(--color-ink-3)' : 'var(--color-line)'}
        strokeWidth={1.5}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  )
}

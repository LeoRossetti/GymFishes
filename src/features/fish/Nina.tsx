import { isNatal } from '@/features/natal/natal'
import { SantaHat } from '@/features/natal/SantaHat'
import type { FishState } from './Fish'
import { VIEW_H, VIEW_W } from './svg/types'

/**
 * THE ONE PLACE that draws Nina outside the water. This is a stand-in: when `NinaStill` exists in
 * `@/features/cats`, return it from here and delete the shape below. Nothing else changes.
 */
export function Nina({ size, state }: { size: number; state: FishState }) {
  const natal = isNatal()
  return (
    <svg
      viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
      width={size}
      height={(size * VIEW_H) / VIEW_W}
      aria-hidden
      data-fish="nina"
      data-state={state}
      className="block"
      style={natal ? { overflow: 'visible' } : undefined}
    >
      <g>
        <path d="M40 60 C24 58 14 48 10 36 C22 40 34 46 48 48 C66 42 92 40 108 42 L108 24 L118 32 L132 32 L142 24 L144 46 C142 58 132 64 120 64 C116 78 96 82 76 80 C58 78 46 72 40 60 Z" fill="#7F8C9B" />
        {natal ? <SantaHat fish="nina" idle={state === 'idle'} /> : null}
      </g>
    </svg>
  )
}

import { useId } from 'react'
import type { FishState } from '@/features/fish/Fish'
import { VIEW_H, VIEW_W } from '@/features/fish/svg/types'
import { isNatal } from '@/features/natal/natal'
import { frameOf, type Frame } from './frame'
import { Pair } from './Pair'
import { Cat } from './swim/cat'
import { Fish } from './swim/fish'

let picture: Frame | undefined
/** Worked out once: both in their picture pose, in the 160 × 100 box of every fish. */
const still = () => {
  if (picture) return picture
  const cat = new Cat({ water: { left: -200, top: -200, right: 400, bottom: 400 }, size: VIEW_W, at: { x: 100, y: 56 } })
  const fish = new Fish(cat)
  fish.rest([52.5, 18]) // a little lower than he swims, to stay in the box
  return (picture = frameOf(cat, fish))
}

/** Nina and Fred for lists, buttons and the unlock screen. `locked` is one flat dark shape, by `.fish-locked`. */
export function NinaStill({ size = 24, state = 'still' }: { size?: number; state?: FishState }) {
  const id = `nina-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  return (
    <svg
      viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
      width={size}
      height={(size * VIEW_H) / VIEW_W}
      aria-hidden="true"
      data-fish="nina"
      data-state={state}
      className={state === 'locked' ? 'fish-locked block' : 'block'}
      style={{ overflow: 'visible' }}
    >
      <g className={state === 'idle' ? 'fish-bob' : undefined}>
        <Pair id={id} size={size} hats={isNatal()} frame={still()} />
      </g>
    </svg>
  )
}

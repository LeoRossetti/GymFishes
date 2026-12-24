import { lazy, Suspense } from 'react'
import type { FishState } from './Fish'
import { VIEW_H, VIEW_W } from './svg/types'

type Props = { size: number; state: FishState }

/** Her place while the drawing is on its way, and for good if it cannot be fetched. */
function Place({ size, state }: Props) {
  return (
    <svg
      viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
      width={size}
      height={(size * VIEW_H) / VIEW_W}
      aria-hidden
      data-fish="nina"
      data-state={state}
      className="block"
    />
  )
}

const NinaStill = lazy(() =>
  import('@/features/cats/NinaStill').then(
    (m) => ({ default: m.NinaStill }),
    () => ({ default: Place }),
  ),
)

/** Nina and Fred in lists and buttons, fetched like every other fish; the living pair is `NinaEFred`. */
export function Nina({ size, state }: Props) {
  return (
    <Suspense fallback={<Place size={size} state={state} />}>
      <NinaStill size={size} state={state} />
    </Suspense>
  )
}

import type { DrawnFish } from '../fish/svg'
import { HAT_CROWN, HAT_END, HAT_FIT, HAT_FOLD, type HatShape } from './hat'

/** Colours go inline so a locked fish's one-colour silhouette rule (`.fish-locked path`) leaves the hat red. */
function Shapes({ shapes }: { shapes: readonly HatShape[] }) {
  return shapes.map((s) => (
    <path key={s.d} d={s.d} strokeWidth={1.4} strokeLinejoin="round" style={{ fill: s.fill, stroke: s.line ?? 'none' }} />
  ))
}

/** One fish's santa hat, in the fish's own 160 × 100 box. `idle` lets the hanging end swing with the swim. */
export function SantaHat({ fish, idle }: { fish: DrawnFish; idle: boolean }) {
  const { x, y, rotate, scale } = HAT_FIT[fish]
  return (
    <g data-natal="gorro" transform={`translate(${x} ${y}) rotate(${rotate}) scale(${scale})`}>
      <g className={idle ? 'natal-pompom' : undefined} style={{ transformOrigin: `${HAT_FOLD[0]}px ${HAT_FOLD[1]}px` }}>
        <Shapes shapes={HAT_END} />
      </g>
      <Shapes shapes={HAT_CROWN} />
    </g>
  )
}

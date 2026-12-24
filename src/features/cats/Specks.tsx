import { memo } from 'react'

const DOTS = Array.from({ length: 7 }, (_, i) => [Math.cos(i * 0.9), Math.sin(i * 0.9)] as const)
/** Radius 1; `Painter` puts them where they are and scales them. The first child is the thing whole, the second its burst. */
const Bubble = () => (
  <g data-bubble opacity={0}>
    <g fill="none" stroke="#D5F1FF" strokeWidth={0.42}>
      <circle r={1} />
      <circle cx={0.35} cy={-0.35} r={0.14} fill="#D5F1FF" strokeWidth={0.1} />
    </g>
    <g opacity={0} fill="#D5F1FF">{DOTS.map(([x, y]) => <circle key={x} cx={x} cy={y} r={0.16} />)}</g>
  </g>
)
/** A biscuit in the shape of a fish, as in the bag at home. */
const Crumb = () => (
  <g data-crumb opacity={0}>
    <g fill="#D9A15B" stroke="#5A3418" strokeWidth={0.24} strokeLinejoin="round">
      <path d="M1.1 0 C0.7 -0.62 -0.1 -0.62 -0.52 -0.16 L-1.1 -0.6 L-1.1 0.6 L-0.52 0.16 C-0.1 0.62 0.7 0.62 1.1 0 Z" />
      <circle cx={0.52} cy={-0.1} r={0.06} />
    </g>
    <g />
  </g>
)

/** Everything loose in the water, drawn once: as many as `Duo` has places for. */
export const Specks = memo(function Specks({ bubbles, crumbs }: { bubbles: number; crumbs: number }) {
  return (
    <>
      {Array.from({ length: crumbs }, (_, i) => <Crumb key={i} />)}
      {Array.from({ length: bubbles }, (_, i) => <Bubble key={i} />)}
    </>
  )
})

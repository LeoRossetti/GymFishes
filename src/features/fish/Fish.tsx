import { useId, useState } from 'react'
import { isNatal } from '@/features/natal/natal'
import { SantaHat } from '@/features/natal/SantaHat'
import { isMystery, type FishId } from './catalog'
import './fish.css'
import { Nina } from './Nina'
import { isDrawn, type DrawnFish } from './svg'
import { EYE_PUPIL, EYE_WHITE } from './svg/helpers'
import { VIEW_H, VIEW_W, type Fin, type FishArt, type Layer } from './svg/types'
import { useArt } from './useArt'

export type FishState = 'idle' | 'still' | 'locked'

type Props = { variant: FishId; colour?: string; size?: number; state?: FishState }

function Layers({ layers, clipId }: { layers: readonly Layer[]; clipId: string }) {
  return layers.map((layer, i) => (
    <path
      key={i}
      d={layer.d}
      fill={layer.fill}
      stroke={layer.stroke}
      strokeWidth={layer.strokeWidth}
      strokeLinejoin="round"
      strokeLinecap="round"
      clipPath={layer.clip ? `url(#${clipId})` : undefined}
    />
  ))
}

const layersOf = (fins: readonly Fin[]) => fins.flatMap((f) => f.layers)

/**
 * The species as a still, layered illustration, facing right; the living one swims in `features/world`. `idle` wags
 * the tail and bobs via CSS keyframes: paused by a `data-waves="paused"` ancestor, off under prefers-reduced-motion.
 * `locked` paints every layer `--ink-3` with no stroke, a one-colour silhouette, or a "?" for a mystery.
 */
export function Fish({ variant, colour, size = 24, state = 'still' }: Props) {
  if (state === 'locked' && isMystery(variant)) return <Mystery size={size} />
  if (!isDrawn(variant)) return <Nina size={size} state={state} />
  return <Drawn variant={variant} colour={colour} size={size} state={state} />
}

function Drawn({ variant, colour, size, state }: Props & { variant: DrawnFish; size: number; state: FishState }) {
  const art = useArt(variant, colour)
  const [late] = useState(!art)
  const natal = isNatal()
  const classes = ['block', state === 'locked' && 'fish-locked', late && art && 'fish-in']
  return (
    <svg
      viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
      width={size}
      height={(size * VIEW_H) / VIEW_W}
      aria-hidden
      data-fish={variant}
      data-state={state}
      className={classes.filter(Boolean).join(' ')}
      // a tall fish reaches the top of the box, so its hat rises above it
      style={natal ? { overflow: 'visible' } : undefined}
    >
      {art ? <Painting art={art} idle={state === 'idle'} hat={natal ? variant : null} /> : null}
    </svg>
  )
}

function Painting({ art, idle, hat }: { art: FishArt; idle: boolean; hat: DrawnFish | null }) {
  const clipId = `fish-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  return (
    <>
      <defs>
        <clipPath id={clipId}>
          <path d={art.body} />
        </clipPath>
      </defs>
      <g className={idle ? 'fish-bob' : undefined}>
        <g
          className={idle ? 'fish-tail' : undefined}
          style={{ transformOrigin: `${art.tailPivot[0]}px ${art.tailPivot[1]}px` }}
        >
          <Layers layers={art.tail} clipId={clipId} />
        </g>
        <Layers layers={layersOf(art.fins.filter((f) => f.under))} clipId={clipId} />
        <Layers layers={art.layers} clipId={clipId} />
        <Layers layers={layersOf(art.fins.filter((f) => !f.under))} clipId={clipId} />
        {art.eyes.map((e) => (
          <g key={`${e.cx},${e.cy}`}>
            <circle cx={e.cx} cy={e.cy} r={e.r} fill={EYE_WHITE} />
            <circle cx={e.cx + e.r * 0.2} cy={e.cy} r={e.r * 0.58} fill={EYE_PUPIL} />
            <circle cx={e.cx + e.r * 0.45} cy={e.cy - e.r * 0.35} r={e.r * 0.18} fill={EYE_WHITE} />
          </g>
        ))}
        {hat ? <SantaHat fish={hat} idle={idle} /> : null}
      </g>
    </>
  )
}

/** All a locked mystery shows, whichever it is. */
function Mystery({ size }: { size: number }) {
  return (
    <svg viewBox={`0 0 ${VIEW_W} ${VIEW_H}`} width={size} height={(size * VIEW_H) / VIEW_W} aria-hidden data-state="locked" className="block">
      <g fill="none" stroke="var(--color-ink-3)" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round">
        <path d="M63 34 C64 14 97 13 97 34 C97 47 80 46 80 61 M80 80 L80 80.1" />
      </g>
    </svg>
  )
}

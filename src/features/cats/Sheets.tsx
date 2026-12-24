import type { ReactNode } from 'react'
import { HAT_CROWN, HAT_END, HAT_FOLD, type HatFit, type HatShape } from '@/features/natal/hat'
import type { Layer } from '@/features/fish/svg/types'
import type { Sheet } from './sheet'

function Shape({ d, fill, stroke, strokeWidth }: Layer) {
  return <path d={d} fill={fill} stroke={stroke} strokeWidth={stroke && (strokeWidth ?? 1)} />
}

/** Neighbours that share the clip go under it together: clipping is the dear part of painting. */
function Layers({ layers, clip }: { layers: readonly Layer[]; clip: string }) {
  const runs = layers.reduce<Layer[][]>((out, l) => {
    const last = out.at(-1)
    if (last && !!last[0]?.clip === !!l.clip) last.push(l)
    else out.push([l])
    return out
  }, [])
  return runs.map((run, i) => {
    const shapes = run.map((l, j) => <Shape key={j} {...l} />)
    return run[0]?.clip ? <g key={i} clipPath={clip}>{shapes}</g> : shapes
  })
}

/** `own` is where the thing behind the sheet's window is. */
export function SheetView({ sheet: { layers, clip, within, window }, id, own }: { sheet: Sheet; id: string; own?: string }) {
  const path = (name: string, d: string | undefined) => d && <clipPath id={`${id}-${name}`}><path d={d} /></clipPath>
  const seen = window ?? within
  const drawn = <Layers layers={layers} clip={`url(#${id}-c)`} />
  const moved = window ? <g data-own transform={own}>{drawn}</g> : drawn
  return (
    <>
      {path('w', seen)}
      {path('c', layers.some((l) => l.clip) ? clip : undefined)}
      {seen ? <g clipPath={`url(#${id}-w)`}>{moved}</g> : moved}
    </>
  )
}

/** Colours inline, as in `SantaHat`: a locked fish is one dark shape, and its hat stays red. */
const hat = (shapes: readonly HatShape[]): ReactNode =>
  shapes.map((s) => <path key={s.d} d={s.d} strokeWidth={1.4} style={{ fill: s.fill, stroke: s.line ?? 'none' }} />)

/** A santa hat that rides on a head; its end swings by `data-pom`. */
export function Hat({ fit: { x, y, rotate, scale }, at }: { fit: HatFit; at?: string }) {
  return (
    <g data-hat transform={at}>
      <g data-natal="gorro" transform={`translate(${x} ${y}) rotate(${rotate}) scale(${scale})`}>
        <g data-pom>{hat(HAT_END)}</g>
        {hat(HAT_CROWN)}
      </g>
    </g>
  )
}
export const swingHat = (deg: number) => `rotate(${deg.toFixed(1)} ${HAT_FOLD[0]} ${HAT_FOLD[1]})`

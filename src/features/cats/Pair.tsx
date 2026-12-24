import { memo } from 'react'
import type { HatFit } from '@/features/natal/hat'
import type { Frame, Runs } from './frame'
import { FRED, HALF, HEAD, PECTORAL, PUPILS, SHUT } from './fred/sheets'
import { ARM, BACK, FACE, type NinaRun } from './nina/sheets'
import type { Sheet } from './sheet'
import { Hat, SheetView } from './Sheets'

/** By eye, on the crown between the ears. */
const NINA_HAT: HatFit = { x: 128.8, y: 18, rotate: 2, scale: 0.68 }
const FRED_HAT: HatFit = { x: 118.6, y: 24, rotate: -7, scale: 0.98 }

/** Px from nose to tail under which the outline of each of Fred's scales is thinner than the screen can show. */
const FINE = 90
const withoutHairlines = (sheet: Sheet): Sheet => ({
  ...sheet, layers: sheet.layers.map((l) => (l.fill !== 'none' && (l.strokeWidth ?? 1) < 1 ? { ...l, stroke: undefined } : l)),
})
/** The same Fred for small sizes, cheaper to paint. */
const SMALL_FRED = FRED.map(withoutHairlines)

type Props = {
  id: string
  size: number
  hats: boolean
  /** Where everything is when it first shows; a `Painter` takes it from there. */
  frame: Frame
}

/** Nina in two halves with Fred before, between or after them. A `Painter` writes to these very `<g>`s, by their order. */
export const Pair = memo(function Pair({ id, size, hats, frame }: Props) {
  const nina = (name: string, runs: readonly NinaRun[], at: Runs) =>
    runs.map(({ sheets }, i) => {
      const owns = [...(at[i]?.[1] ?? [])]
      return (
        <g key={i} transform={at[i]?.[0]}>
          {sheets.map((sheet, j) => <SheetView key={j} sheet={sheet} id={`${id}-${name}${i}-${j}`} own={sheet.own && owns.shift()} />)}
        </g>
      )
    })
  const lid = (is: Frame['lid']) => (frame.lid === is ? undefined : 'hidden')
  const fred = (
    <g key="fred" data-set="fred" transform={frame.fred}>
      {(size < FINE ? SMALL_FRED : FRED).map((sheet, i) => <g key={i} transform={frame.strips[i]}><SheetView sheet={sheet} id={`${id}-s${i}`} /></g>)}
      <g key="head" transform={frame.head}>
        <SheetView sheet={HEAD} id={`${id}-h`} />
        <SheetView sheet={PUPILS} id={`${id}-p`} own={frame.pupils} />
        <g data-lid="half" visibility={lid('half')}><SheetView sheet={HALF} id={`${id}-l`} /></g>
        <g data-lid="shut" visibility={lid('shut')}><SheetView sheet={SHUT} id={`${id}-m`} /></g>
        {hats ? <Hat fit={FRED_HAT} /> : null}
      </g>
      <g key="pectoral" transform={frame.pectoral[0]} opacity={frame.pectoral[1]}><SheetView sheet={PECTORAL} id={`${id}-f`} /></g>
    </g>
  )
  const back = <g key="back" data-set="back" transform={frame.nina}>{nina('b', BACK, frame.back)}</g>
  const front = (
    <g key="front" data-set="front" transform={frame.nina}>
      <g data-set="face">{nina('n', FACE, frame.face)}</g>
      {hats ? <Hat fit={NINA_HAT} at={frame.skull} /> : null}
      <g data-set="arm">{nina('a', ARM, frame.arm)}</g>
    </g>
  )
  const order = { behind: [fred, back, front], mid: [back, fred, front], front: [back, front, fred] }
  return <g strokeLinejoin="round" strokeLinecap="round">{order[frame.depth]}</g>
})

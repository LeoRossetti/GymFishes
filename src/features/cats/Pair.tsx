import { memo } from 'react'
import type { Frame, Runs } from './frame'
import { fredFor, HALF, HEAD, PECTORAL, PUPILS, SHUT } from './fred/sheets'
import { FRED_HAT, NINA_HAT } from './hats'
import { css, ID } from './math'
import { ARM, BACK, FACE, type NinaRun } from './nina/sheets'
import { Hat, SheetView } from './Sheets'

type Props = {
  id: string
  size: number
  hats: boolean
  /** Where everything is. */
  frame: Frame
}

/** Nina in two halves with Fred before, between or after them, as a picture. In the water a `Brush` paints them. */
export const Pair = memo(function Pair({ id, size, hats, frame }: Props) {
  const nina = (name: string, runs: readonly NinaRun[], at: Runs) =>
    runs.map(({ sheets }, i) => {
      const owns = [...(at[i]?.[1] ?? [])]
      return (
        <g key={i} transform={css(at[i]?.[0] ?? ID)}>
          {sheets.map((sheet, j) => <SheetView key={j} sheet={sheet} id={`${id}-${name}${i}-${j}`} own={sheet.own && css(owns.shift() ?? ID)} />)}
        </g>
      )
    })
  const lid = (is: Frame['lid']) => (frame.lid === is ? undefined : 'hidden')
  const fred = (
    <g key="fred" data-set="fred" transform={css(frame.fred)}>
      {fredFor(size).map((sheet, i) => <g key={i} transform={css(frame.strips[i] ?? ID)}><SheetView sheet={sheet} id={`${id}-s${i}`} /></g>)}
      <g key="head" transform={css(frame.head)}>
        <SheetView sheet={HEAD} id={`${id}-h`} />
        <SheetView sheet={PUPILS} id={`${id}-p`} own={css(frame.pupils)} />
        <g data-lid="half" visibility={lid('half')}><SheetView sheet={HALF} id={`${id}-l`} /></g>
        <g data-lid="shut" visibility={lid('shut')}><SheetView sheet={SHUT} id={`${id}-m`} /></g>
        {hats ? <Hat fit={FRED_HAT} /> : null}
      </g>
      <g key="pectoral" transform={css(frame.pectoral[0])} opacity={frame.pectoral[1]}><SheetView sheet={PECTORAL} id={`${id}-f`} /></g>
    </g>
  )
  const back = <g key="back" data-set="back" transform={css(frame.nina)}>{nina('b', BACK, frame.back)}</g>
  const front = (
    <g key="front" data-set="front" transform={css(frame.nina)}>
      <g data-set="face">{nina('n', FACE, frame.face)}</g>
      {hats ? <Hat fit={NINA_HAT} at={css(frame.skull)} /> : null}
      <g data-set="arm">{nina('a', ARM, frame.arm)}</g>
    </g>
  )
  const order = { behind: [fred, back, front], mid: [back, fred, front], front: [back, front, fred] }
  return <g strokeLinejoin="round" strokeLinecap="round">{order[frame.depth]}</g>
})

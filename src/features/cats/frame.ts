import { css, ID } from './math'
import { finFrame, FRED, PECTORAL } from './fred/sheets'
import { ARM, BACK, FACE, type NinaRun } from './nina/sheets'
import type { Cat } from './swim/cat'
import type { Depth } from './swim/depth'
import type { Fish } from './swim/fish'

/** For each run of sheets, where it is, and where the things behind its windows are. */
export type Runs = readonly (readonly [at: string, owns: readonly string[]])[]
/** All that changes from one frame to the next, as attributes: the same for the first paint and for every one after. */
export type Frame = {
  depth: Depth
  nina: string
  back: Runs
  face: Runs
  arm: Runs
  /** Her head, for her hat. */
  skull: string
  fred: string
  strips: readonly string[]
  /** His head, for all that rides on it, and his pupils behind their windows. */
  head: string
  pupils: string
  pectoral: readonly [at: string, opacity: string]
  lid: 'open' | 'half' | 'shut'
}

export function frameOf(cat: Cat, fish: Fish): Frame {
  const pose = (runs: readonly NinaRun[]) => runs.map((r) => cat.ride(r))
  const strip = (i: number) => fish.strips[i] ?? ID
  return {
    depth: fish.depth,
    nina: css(cat.place),
    back: pose(BACK),
    face: pose(FACE),
    arm: pose(ARM),
    skull: cat.joint({ joint: 'head', group: 'skull' }),
    fred: css(fish.place),
    strips: FRED.map((s) => css(s.fin ? finFrame(strip(s.strip), s.fin, fish.fins) : strip(s.strip))),
    head: css(strip(0)),
    pupils: `translate(${fish.gaze.x.toFixed(2)} ${fish.gaze.y.toFixed(2)})`,
    pectoral: [css(finFrame(strip(PECTORAL.strip), PECTORAL.fin, fish.fins)), fish.pectoral.toFixed(2)],
    lid: fish.lid,
  }
}

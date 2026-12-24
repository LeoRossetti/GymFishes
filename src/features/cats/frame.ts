import { ID, type Matrix } from './math'
import { finFrame, FRED, PECTORAL } from './fred/sheets'
import { ARM, BACK, FACE, type NinaRun } from './nina/sheets'
import type { Cat } from './swim/cat'
import type { Depth } from './swim/depth'
import type { Fish } from './swim/fish'

/** For each run of sheets, where it is, and where the things behind its windows are. */
export type Runs = readonly (readonly [at: Matrix, owns: readonly Matrix[]])[]
/** All that changes from one frame to the next, for the picture (`Pair`) and for the loop (`Brush`). */
export type Frame = {
  depth: Depth
  nina: Matrix
  back: Runs
  face: Runs
  arm: Runs
  /** Her head, for her hat. */
  skull: Matrix
  fred: Matrix
  strips: readonly Matrix[]
  /** His head, for all that rides on it, and his pupils behind their windows. */
  head: Matrix
  pupils: Matrix
  pectoral: readonly [at: Matrix, opacity: number]
  lid: 'open' | 'half' | 'shut'
}

export function frameOf(cat: Cat, fish: Fish): Frame {
  const pose = (runs: readonly NinaRun[]) => runs.map((r) => cat.ride(r))
  const strip = (i: number) => fish.strips[i] ?? ID
  return {
    depth: fish.depth,
    nina: cat.place,
    back: pose(BACK),
    face: pose(FACE),
    arm: pose(ARM),
    skull: cat.joint({ joint: 'head', group: 'skull' }),
    fred: fish.place,
    strips: FRED.map((s) => (s.fin ? finFrame(strip(s.strip), s.fin, fish.fins) : strip(s.strip))),
    head: strip(0),
    pupils: [1, 0, 0, 1, fish.gaze.x, fish.gaze.y],
    pectoral: [finFrame(strip(PECTORAL.strip), PECTORAL.fin, fish.fins), fish.pectoral],
    lid: fish.lid,
  }
}

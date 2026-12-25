// From the swimmer's state to what the painter needs: how each fin, the jaw and the soft parts stand this instant.
// Restraint lives here: at rest every number is small, and only one thing leads at a time.
import type { FinPose, Look } from './paint'
import type { FinSprite } from './sprite'
import type { Species } from '../swim/species'
import { tailPhase, type Swimmer } from '../swim/swimmer'

const { sin, max, min, PI } = Math

/** Slow opening and closing, closed most of the time: 0..1. */
const breath = (phase: number) => max(0, sin(phase)) ** 2

const folded = (s: Swimmer) => min(1, max(0, s.fold))

/** Lean of dorsal and anal in radians: `fold` −1 fully spread, 0 as drawn, 1 lying down. */
export function leanOf(s: Swimmer, sp: Species): readonly [number, number] {
  const lean = (((s.fold > 0 ? sp.sail.lay : sp.sail.rise) * min(1, max(-1, s.fold))) * PI) / 180
  return [lean, lean * 0.8]
}

/** How wide the mouth stands, radians of the jaw: a breath of 2.5°, a yawn or a bite of 10°. Those that never stop breathe by moving, mouth ajar. */
export const gape = (s: Swimmer, sp: Species) => (sp.still === 0 ? 0.052 : 0.044 * breath(s.breathPhase)) * (1 - s.mouth) + 0.175 * s.mouth

/** `nth`: which one of its name, for those that have two dorsals or many barbels. */
export function finPose(s: Swimmer, sp: Species, name: string, nth: number, far: boolean): FinPose {
  const { row } = sp
  const late = far ? PI * 0.85 : 0
  switch (name) {
    case 'pectoral': {
      // hovering they row in a figure of eight, one side then the other; swimming they lie back; braking they open wide
      const p = s.row + late
      const stroke = s.scull * (1 - s.brake * 0.7)
      const float = sin(s.flowPhase * 0.7 + late) * 0.05
      return {
        turn: -row.swing * stroke * (0.35 + 0.65 * sin(p)) - 0.55 * s.brake * min(1, row.swing * 2.2) + float,
        open: row.open * (stroke * (0.55 + 0.45 * sin(p + 1.1)) + s.brake * 0.9) + 0.06,
        ripple: 0.16 * stroke + 0.05,
        phase: p - 0.6,
      }
    }
    case 'ventral': {
      const p = s.flowPhase * 0.8 + late * 0.5
      return { turn: -0.16 * s.brake + 0.07 * sin(p) + 0.12 * min(1, s.speed) - 0.75 * s.reach, open: 0.12 + 0.35 * s.brake, ripple: 0.13, phase: p }
    }
    case 'barbels': {
      const p = s.flowPhase * 0.75 + nth * 1.3 + late * 0.4
      return { turn: 0.1 * sin(p) + 0.3 * min(1, max(0, s.speed)), open: 0.1 * sin(p * 0.7), ripple: 0.3, phase: p }
    }
    default: {
      // a tuna's first dorsal folds into its groove; anything else here only breathes
      if (!sp.oars) return { turn: (-sp.groove * folded(s) * PI) / 180, open: 0, ripple: 0.06, phase: s.flowPhase }
      // the puffer's dorsal and anal beat to the same side together: they are its engine
      const p = s.row
      const drive = 0.35 + 0.65 * max(s.scull, min(1, s.speed))
      return { turn: 0.1 * sin(p * 0.5), open: 0.85 * drive * sin(p), ripple: 0.25 * drive, phase: p - 0.5 }
    }
  }
}

export function lookOf(s: Swimmer, sp: Species, scale: number, has: { jaw: boolean; stages: boolean }): Look {
  return {
    x: s.x,
    y: s.y,
    size: s.size * scale * (1 + 0.03 * s.pop),
    pose: s.pose,
    flow: 0.18 + sp.flow * (0.5 + 0.5 * s.stir),
    flowPhase: s.flowPhase,
    trail: 0.12 * min(1, max(0, s.speed)),
    lean: leanOf(s, sp),
    flat: sp.sail.flat * folded(s),
    jaw: gape(s, sp),
    drag: s.drag * sp.flow,
    sweep: s.sweep * max(0.6, sp.flow),
    close: 0.3 * sp.flow * s.close,
    // the edge of the tail never quite stops, also where the tail itself hardly moves
    curl: (0.6 + min(0.4, sp.flow * 0.5)) * (0.25 + 0.75 * s.pose.beat) + 0.12 * min(1, Math.abs(s.spin) * 0.3),
    tailPhase: tailPhase(s, sp),
    breath: 0.45 * breath(s.breathPhase - 0.5) + (has.jaw ? 0.3 : 1.9) * s.mouth,
    // art with stages changes shape by itself; without, the mesh swells
    puff: has.stages ? 0 : 0.6 * s.puff,
    fin: (f: FinSprite, far: boolean) => finPose(s, sp, f.fin.name, f.nth, far),
    gaze: s.gaze,
    lid: s.lid,
    haze: 0,
    shade: 1,
  }
}

import type { P, Pt } from '../math'
import { fright } from './acts-fred'
import { zoomies } from './acts'
import { swimTo, type Scene } from './scene'
import { both, wait, type Act } from './script'

/** Where her paw comes down in a slap, in her own units. */
const STRIKE: Pt = [142.5, 84]
/** Where she has to be for that to be `at`. */
const reach = ({ cat }: Scene, at: P, dir: number): P =>
  cat.inside({ x: at.x - dir * (STRIKE[0] - 100) * cat.k, y: at.y - (STRIKE[1] - 56) * cat.k })

/** Three quick ones on the glass, right where the finger is. */
function* paw(s: Scene, at: P): Act {
  const { cat } = s
  cat.look = at
  cat.play('bat')
  yield* wait(0.94)
  for (const [pause, r] of [[0.38, 5], [0.24, 3], [0.3, 4]] as const) {
    s.bubble(at, r).pop()
    s.bubble(at, r * 0.6)
    yield* wait(pause)
  }
  cat.look = null
  cat.want.wide = 0
  yield* wait(1.6)
}
/** Touched! One spring back, all pupils, and she gives it to the finger. */
export function* slap(s: Scene, at: P): Act {
  const { cat } = s
  cat.goal = null
  cat.look = at
  cat.want.wide = 1
  cat.flick()
  // touched on the tail, she whirls round to it
  if (cat.box(at)[0] < 62) cat.dir = cat.dir > 0 ? -1 : 1
  cat.hop(reach(s, at, cat.dir))
  yield* wait(0.34)
  yield* paw(s, at)
}
/** Touched! And she is off. */
export function* bolt(s: Scene, at: P): Act {
  const { cat } = s
  cat.goal = null
  cat.look = at
  cat.want.wide = 1
  cat.flick()
  if (Math.abs(at.x - cat.pos.x) > 24 * cat.k) cat.dir = at.x > cat.pos.x ? -1 : 1
  yield* wait(0.3)
  cat.look = null
  yield* zoomies(s, 1.05)
}
/** The glass near her: eyes first, then the stare, then the rest of her, and a paw on the spot. */
export function* visit(s: Scene, at: P): Act {
  const { cat } = s
  cat.goal = null
  cat.look = at
  yield* wait(0.22)
  cat.play('stare')
  cat.want.wide = 1
  cat.want.tilt = 9
  yield* wait(0.9)
  cat.want.tilt = 0
  const dir = Math.abs(at.x - cat.pos.x) < 20 * cat.k ? cat.dir : at.x > cat.pos.x ? 1 : -1
  cat.dir = dir
  yield* swimTo(s, reach(s, at, dir), 3.5)
  cat.dir = dir
  yield* paw(s, at)
}
/** Too far to be worth it: she turns an ear and looks. */
export function* glance({ cat }: Scene, at: P): Act {
  cat.flick()
  cat.look = at
  cat.goal = null
  yield* wait(1.6)
  cat.look = null
}

export const alarm = (s: Scene, at: P, act: Act): Act => both(act, fright(s, at))

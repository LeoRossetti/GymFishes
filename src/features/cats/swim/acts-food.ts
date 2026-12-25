import { clamp, mix, type P } from '../math'
import type { Loose } from './drifters'
import { LATE } from './gaze'
import { lane, type Scene } from './scene'
import { both, wait, type Act } from './script'

/** Units a second the crumbs sink, and how far apart they come: she needs that long to chew. */
const SINK = 17
const APART = 19
/** How far ahead of her middle hers fall, past her ear, and where Fred gets his. */
const AHEAD = 70
const HIS = 112

/** Carries a crumb to `to` in so many seconds. */
const carry = (crumb: Loose, seconds: number, to: () => P) => {
  const from = crumb.at
  return wait(seconds, (t) => { const [p, k] = [to(), clamp(t / seconds)]; crumb.move({ x: mix(from.x, p.x, k), y: mix(from.y, p.y, k * k) }) })
}

/** She goes up under them, snaps each one out of the water, and thanks us with a slow blink. */
function* dine({ cat }: Scene, crumbs: readonly Loose[], rise: number): Act {
  const mouth = () => cat.at([125.6, 57.2], 'head')
  const { dir } = cat
  for (const crumb of crumbs) {
    for (let t = 0; t < 3 && crumb.at.y < mouth().y - 16 * cat.k; ) {
      cat.look = crumb.at
      cat.goal = { x: crumb.at.x - dir * AHEAD * cat.k, y: rise }
      t += yield
      cat.dir = dir
    }
    yield* carry(crumb, 0.13, mouth)
    crumb.end()
    cat.want.wide = 0.4
    cat.play('eat')
    yield* wait(0.5)
  }
  cat.look = null
  cat.want.wide = 0
  yield* wait(0.7)
  cat.goal = null
  cat.play('blink')
  yield* wait(2.6)
}

/** Fred waits for his with his mouth shut, and gets it on the head. Half a second later he looks up. */
function* miss({ cat, fish }: Scene, crumb: Loose, at: P): Act {
  const { k } = cat
  yield* wait(LATE)
  fish.grip = 0.35
  fish.layer = 'front'
  fish.hold = () => at
  yield* wait(1.3)
  fish.face = cat.dir > 0 ? -1 : 1
  while (crumb.at.y < at.y - fish.size * 0.5) yield
  yield* carry(crumb, 0.3, () => ({ x: fish.pos.x - 4 * k, y: fish.pos.y - fish.size * 0.2 }))
  crumb.end()
  fish.bonk()
  fish.look = { x: at.x, y: at.y - 60 * k }
  yield* wait(1.4)
  fish.blink(2)
  fish.look = null
  yield* wait(0.8)
  fish.release()
}

/** She has drunk: up to where that is, and quick. She hears of the food a moment before she hears how much it was. */
export function* hurry(s: Scene): Act {
  const { cat } = s
  const { x } = cat.pos
  cat.want.wide = 1
  cat.haste = 2.4
  for (let [t, off] = [0, 0]; t < 4 && (t < 0.25 || off > 16 * cat.k); ) {
    cat.goal = { x, y: cat.inside(s.home).y }
    t += yield
    off = Math.abs(cat.goal.y - cat.pos.y)
  }
  cat.goal = null
  cat.haste = 1
}

/** Feeding time: three for her, and one for Fred a little farther on. */
export function* feast(s: Scene): Act {
  const { cat } = s
  const { k, water } = cat
  const ahead = cat.dir > 0 ? water.right - cat.pos.x : cat.pos.x - water.left
  if (ahead < (HIS + 40) * k) cat.dir = cat.pos.x < (water.left + water.right) / 2 ? 1 : -1
  const { dir } = cat
  const [here, rise] = [clamp(cat.pos.x + dir * 6 * k, ...lane(s, dir, HIS + 30)), cat.inside({ x: 0, y: cat.pos.y - 18 * k }).y]
  const top = Math.max(water.top - 10 * k, rise - 86 * k)
  cat.goal = null
  cat.flick()
  cat.want.wide = 1
  const crumbs = [0, 1, 2].map((i) => s.crumb({ x: here + dir * AHEAD * k, y: top - i * APART * k }, SINK))
  const his = { x: here + dir * HIS * k, y: rise - 14 * k }
  const last = s.crumb({ x: his.x, y: top - APART * k }, SINK)
  cat.look = { x: here + dir * AHEAD * k, y: top }
  yield* wait(0.45)
  yield* both(dine(s, crumbs, rise), miss(s, last, his))
}

import { clamp, rnd } from '../math'
import type { NinaMode } from '../nina/modes'
import { bump, forget, inspect, rest, rub } from './acts-fred'
import { ours, room, swimTo, type Scene, type Script } from './scene'
import { both, wait, type Act } from './script'

const mood = (mode: NinaMode, seconds: number): Script => function* (s) {
  s.cat.play(mode)
  yield* wait(seconds)
}

/** Belly up; Fred takes her for a raft. */
const float: Script = function* (s) {
  const { cat, fish } = s
  yield* room(s, 80)
  cat.play('float')
  yield* wait(0.9)
  fish.layer = 'mid'
  fish.grip = 0.22
  fish.hold = () => { const p = cat.at([84, 80], 'hips'); return { x: p.x, y: p.y - 15 * cat.k } }
  fish.look = cat.at([124.8, 46], 'head')
  yield* wait(1.1)
  fish.look = null
  fish.drape = { pitch: 4, curl: 22 }
  yield* wait(3.8)
  fish.release()
  yield* wait(0.25)
}

/** She bats at a passing bubble, and it bursts. */
const bat: Script = function* (s) {
  const { cat } = s
  yield* room(s, 80)
  cat.play('bat')
  const drop = s.bubble(cat.at([147, 97]), 6, 30)
  yield* wait(0.94)
  drop.pop()
  yield* wait(2.6)
}

/** Fred is not taking part: he stays where he is and watches her go by. */
function* watch({ cat, fish, cat: { k } }: Scene, seconds: number): Act {
  const spot = { x: fish.pos.x, y: Math.min(fish.pos.y, cat.pos.y - 40 * k) }
  fish.hold = () => spot
  fish.grip = 0.3
  yield* wait(seconds, () => { fish.look = cat.pos })
  fish.look = null
}
/** Out through one side of the glass, back in through the other. `from` skips the crouch. */
export function* zoomies(s: Scene, from = 0): Act {
  const { cat, fish } = s
  cat.goal = null
  cat.play('zoomies', from)
  let puff = 1.5 - from
  yield* both(watch(s, 3.5 - from), wait(3.1 - from, (t) => {
    if (t < puff) return
    puff = t + 0.13
    s.bubble(cat.at([40, rnd(70, 90)]), rnd(1.6, 3.4))
  }))
  yield* wait(0.9)
  fish.release()
}

/** What comes over her between laps. */
export const ACTS: readonly Script[] = [mood('stare', 6), mood('blink', 2.7), (s) => zoomies(s), float, bat, rub, rest, inspect, bump, forget]

/** They come in from the side: Nina first, Fred late. */
export function* arrive(s: Scene): Act {
  const { fish } = s
  const door = { ...fish.pos }
  fish.hold = () => door
  const late = function* (): Act {
    yield* wait(1.9)
    fish.release()
  }
  yield* both(swimTo(s, s.cat.inside(s.home), 9), late())
  yield* wait(0.6)
}
/** A new amount: down she goes, or up. */
export const go: Script = (s) => swimTo(s, s.cat.inside({ ...s.home, x: s.shares ? clamp(s.cat.pos.x, ...ours(s, s.cat.dir)) : s.home.x }))

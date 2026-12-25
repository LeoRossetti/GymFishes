import { describe, expect, it } from 'vitest'
import { goTo } from './acts'
import { newMind, think, type Mind } from './brain'
import { speciesOf } from './species'
import { bendSpine, COLS, colX, JOINTS, newSpine, project, type Frame } from './spine'
import { halfWidth } from '../draw/mesh'
import type { Outline } from '../draw/measure'

const ALL = ['guppy', 'betta', 'goldfish', 'neon', 'clownfish', 'pufferfish', 'tucunare', 'tambaqui', 'dourado', 'barracuda', 'mahimahi', 'grouper', 'pintado', 'pirarucu', 'tuna', 'sailfish', 'shark', 'whale', 'corydora', 'colisa', 'pleco', 'pirarara', 'fred']
const DT = 1 / 60
const TAIL = JOINTS - 1

/** A plain spindle of a fish, 140 long and 40 high. */
const frame: Frame = { snout: 150, headEnd: 112, still: 100, tail: 10, axis: 50 }
const height = (x: number) => (x < 30 || x > 150 ? 3 : 3 + 17 * Math.sin((Math.PI * (x - 30)) / 120))
const outline: Outline = {
  from: 30, to: 150, deepest: 20, box: { x: 10, y: 20, w: 140, h: 60 },
  top: Array.from({ length: 321 }, (_, i) => 50 - height(i / 2)), bottom: Array.from({ length: 321 }, (_, i) => 50 + height(i / 2)),
} as unknown as Outline
const spine = newSpine()

type Moment = {
  /** Head and tail, radians. */
  head: number
  tail: number
  /** The body on the glass, of its own length; how long it is there from snout to tail; and how much of it crosses in front of the rest. */
  wide: number
  long: number
  over: number
  /** How high the whole body and the tail tip are on the glass, of its length. */
  body: number
  tip: number
}

function look(me: Mind): Moment {
  const { pose } = me.s
  bendSpine(spine, frame, me.sp.gait, pose)
  let [left, right, back, high, many] = [Infinity, -Infinity, 0, 0, 0]
  for (let i = 0; i <= COLS; i++) {
    const x = colX(i)
    if (x < frame.tail || x > frame.snout) continue
    high -= project(spine, frame.axis, 0, x, frame.axis).y
    many++
    for (const side of [-1, 1]) {
      const p = project(spine, frame.axis, pose.roll, x, frame.axis, side * halfWidth(outline, me.sp.girth, x))
      left = Math.min(left, p.x)
      right = Math.max(right, p.x)
    }
    const step = i < COLS ? spine.x[i + 1]! - spine.x[i]! : 0
    if (step * Math.cos(pose.yaw[0]!) < 0) back++
  }
  const [snout, end] = [project(spine, frame.axis, 0, frame.snout, frame.axis), project(spine, frame.axis, 0, frame.tail, frame.axis)]
  return { head: pose.yaw[0]!, tail: pose.yaw[TAIL]!, wide: (right - left) / 140, long: Math.hypot(snout.x - end.x, snout.y - end.y) / 140, over: back / COLS, body: high / many / 140 - me.s.y / me.s.length, tip: -end.y / 140 - me.s.y / me.s.length }
}

/** Every half turn of a minute and a half in a wide tank, from the head leaving the side view to the tail arriving in it. */
function turns(id: string, seed: number): Moment[][] {
  const sp = speciesOf(id)
  const me: Mind = newMind(sp, { left: 0, right: 390, surface: 60, floor: 460, depth: 90, sights: [] }, { x: 195, y: 260, dir: 1, size: sp.size, length: sp.size * 0.9, tall: [15, 15], lane: 0, seed }, () => {})
  const stage = { now: 0, freeAt: 0, gap: [2, 4] as [number, number], quiet: 0 }
  const out: Moment[][] = []
  let now: Moment[] = []
  for (let t = 0; t < 90; t += DT) {
    stage.now += DT
    think(me, DT, stage)
    const m = look(me)
    if (Math.abs(me.s.toss) < 0.02 && (Math.abs(Math.cos(m.head)) < 0.9 || Math.abs(Math.cos(m.tail)) < 0.9)) now.push(m)
    else {
      // all the way round, not a glance aside, nor the rest of a turn in which it threw its bill
      const [a, b] = [now[0], now.at(-1)]
      if (a && b && Math.abs(Math.cos(a.head)) > 0.6 && Math.cos(a.head) * Math.cos(b.head) < 0 && Math.cos(a.tail) * Math.cos(b.tail) < 0) out.push(now)
      now = []
    }
  }
  return out
}

/** One turn at its ease and at one height: from the wish to go back until the tail has come round. */
function levelTurn(id: string, seed: number): Moment[] {
  const sp = speciesOf(id)
  const me: Mind = newMind(sp, { left: -900, right: 900, surface: -500, floor: 500, depth: 90, sights: [] }, { x: 0, y: 0, dir: 1, size: 114, length: 100, tall: [15, 15], lane: 0, seed }, () => {})
  const stage = { now: 0, freeAt: 1e9, gap: [2, 4] as [number, number], quiet: 0 }
  me.act = goTo(me, 1e4, 0, { keep: true, speed: 0.45 })
  for (let t = 0; t < 2; t += DT) think(me, DT, stage)
  me.act = goTo(me, -1e4, me.s.y, { keep: true, speed: 0.45 })
  const out = [look(me)]
  while (Math.cos(out.at(-1)!.tail) > -0.95 && out.length < 600) {
    think(me, DT, stage)
    out.push(look(me))
  }
  return out
}

const LIVES = Object.fromEntries(ALL.map((id) => [id, [1, 2, 3].flatMap((seed) => turns(id, seed))]))
const steps = (xs: number[]) => xs.slice(1).map((x, i) => x - xs[i]!)

describe('a turn', () => {
  it.each(ALL)('%s comes round in one sweep: its tail is never jerked along in a single frame', (id) => {
    expect(LIVES[id]!.length).toBeGreaterThan(5)
    for (const turn of LIVES[id]!) {
      const [head, tail] = [steps(turn.map((m) => m.head)).map(Math.abs), steps(turn.map((m) => m.tail))]
      expect(Math.max(...steps(tail).map(Math.abs))).toBeLessThan(Math.max(...head) * 0.75)
    }
  })

  it.each(ALL)('%s does not draw its head into a back that stands still: by the time it points away, the tail is on its way', (id) => {
    for (const turn of LIVES[id]!) {
      const away = turn.findIndex((m, i) => i > 0 && Math.cos(m.head) * Math.cos(turn[0]!.head) < 0)
      expect(Math.abs(turn[away]!.tail - turn[0]!.tail)).toBeGreaterThan(0.1)
    }
  })

  it.each(ALL)('%s is a body all the way round: never thinner than it is thick, never another shape from one frame to the next', (id) => {
    const thick = (2 * Math.max(...Array.from({ length: 161 }, (_, x) => halfWidth(outline, speciesOf(id).girth, x)))) / 140
    for (const turn of LIVES[id]!) {
      const wide = turn.map((m) => m.wide)
      for (const w of wide) expect(Number.isFinite(w)).toBe(true)
      expect(Math.min(...wide)).toBeGreaterThan(Math.max(0.2, thick * 0.9))
      expect(Math.max(...steps(wide).map(Math.abs))).toBeLessThan(0.28)
    }
  })

  it.each(ALL)('%s goes over the top of its turn with its nose a little up: from snout to tail it stays a fish, not a line seen from behind', (id) => {
    for (const turn of LIVES[id]!) {
      const long = turn.map((m) => m.long)
      expect(Math.min(...long)).toBeGreaterThan(0.26)
      expect(Math.max(...steps(long).map(Math.abs))).toBeLessThan(0.14)
    }
  })

  it.each(ALL)('%s goes round without a hop: its body stays at its height, and its tail does not drop and snap back', (id) => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const turn = levelTurn(id, seed)
      const body = turn.map((m) => m.body)
      expect(Math.max(...body) - Math.min(...body)).toBeLessThan(0.1)
      // of its length, in the time a turn takes
      const fastest = Math.max(...steps(turn.map((m) => m.tip)).map(Math.abs)) / DT
      expect(fastest * speciesOf(id).turn.seconds).toBeLessThan(3.6)
    }
  })

  it('holds still when no time passes', () => {
    const me = newMind(speciesOf('betta'), { left: 0, right: 390, surface: 60, floor: 460, depth: 90, sights: [] }, { x: 195, y: 260, dir: 1, size: 78, length: 70, tall: [15, 15], lane: 0, seed: 1 }, () => {})
    think(me, 0, { now: 0, freeAt: 0, gap: [2, 4], quiet: 0 })
    think(me, DT, { now: 0, freeAt: 0, gap: [2, 4], quiet: 0 })
    expect([...me.s.pose.yaw, me.s.sweep, me.s.x, me.s.y].every(Number.isFinite)).toBe(true)
  })

  it.each(ALL)('%s takes long enough to be seen turning, and its tail crosses in front of it only in passing', (id) => {
    for (const turn of LIVES[id]!) {
      expect(turn.length * DT).toBeGreaterThan(0.22)
      expect(turn.filter((m) => m.over > 0.2).length / turn.length).toBeLessThan(0.4)
    }
  })
})

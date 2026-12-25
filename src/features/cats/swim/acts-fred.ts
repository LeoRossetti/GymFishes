import { clamp, mix, rnd, smooth, type P, type Pt } from '../math'
import { LATE } from './gaze'
import { room, type Scene, type Script } from './scene'
import { both, wait, type Act } from './script'

/** B. The rub: along her flank from tail to cheek. She shuts her eyes. He tries to answer, late, and gets it wrong. */
export const rub: Script = function* (s) {
  const { cat, fish } = s
  yield* room(s, 70)
  const start = { ...fish.pos }
  const path: Pt[] = [[0, 80], [36, 64], [55, 57], [66, 54]]
  let t = 0
  const along = (): P => {
    if (t < 0.7) { const [p, k] = [cat.at(path[0]!), smooth(t / 0.7)]; return { x: mix(start.x, p.x, k), y: mix(start.y, p.y, k) } }
    const v = clamp((t - 0.7) / 1.3) ** 0.8 * 2.999
    const [i, k] = [Math.floor(v), v % 1]
    const [a, b] = [path[i]!, path[i + 1]!]
    return cat.at([mix(a[0], b[0], k), mix(a[1], b[1], k)])
  }
  fish.hold = along
  fish.grip = 0.07
  fish.face = null
  yield* wait(0.7, (n) => { t = n })
  fish.layer = 'front'
  fish.face = cat.dir
  yield* wait(0.85, (n) => { t = 0.7 + n })
  cat.play('blink')
  cat.want.tilt = -7
  yield* wait(0.45, (n) => { t = 1.55 + n })
  // cheek to cheek
  fish.drape = { pitch: -9, curl: 6 }
  yield* wait(0.95)
  fish.blink(2)
  yield* wait(0.65)
  cat.want.tilt = 0
  fish.release()
  yield* wait(0.5)
}

/** A. Lying on her paw, under her chin. */
export const rest: Script = function* (s) {
  const { cat, fish } = s
  yield* room(s, 92)
  cat.play('stare')
  cat.want.arm = 1
  fish.layer = 'mid'
  fish.grip = 0.3
  fish.hold = () => cat.at([147, 84], 'legFNl')
  fish.face = cat.dir
  yield* wait(0.8)
  fish.hold = () => cat.at([146, 61], 'legFNl')
  fish.grip = 0.22
  yield* wait(0.5)
  fish.drape = { pitch: 9, curl: 34 }
  yield* wait(0.8, (t) => { fish.grip = mix(0.22, 0.02, clamp(t)) })
  yield* wait(1.3, () => { cat.look = fish.pos })
  cat.look = null
  yield* wait(4)
  // she takes the paw away; he goes on lying there, on nothing
  cat.want.arm = 0
  cat.play('paddle')
  const left = fish.pos
  fish.hold = () => left
  yield* wait(0.75)
  fish.hold = () => ({ x: left.x, y: left.y + 26 * cat.k })
  fish.grip = 0.35
  yield* wait(0.5)
  fish.release()
}

/** D. A bonk. Half a second of nothing. Then he is folded in two and gone, looks back from up there, and hides under her. */
export function* fright(s: Scene, from: P): Act {
  const { cat, fish } = s
  const here = { ...fish.pos }
  fish.hold = () => here
  fish.bonk()
  yield* wait(LATE)
  const { x, y } = fish.pos
  fish.startle(from)
  for (const i of [0, 1, 2]) s.bubble({ x: x + (i - 1) * 9 * cat.k, y: y + (i % 2) * 7 * cat.k }, 2 + i)
  yield* wait(0.75)
  fish.hold = () => fish.pos
  fish.face = cat.pos.x > fish.pos.x ? 1 : -1
  fish.look = cat.at([124.8, 46], 'head')
  yield* wait(0.5)
  // by the time he is there he has forgotten why
  fish.release('barriga', rnd(3, 6))
}
/** She looks round for him. */
export function* concern({ cat, fish }: Scene): Act {
  yield* wait(LATE + 2.3)
  yield* wait(1, () => { cat.look = fish.pos })
  cat.look = null
  yield* wait(0.5)
}
export const startle = (s: Scene, from: P): Act => both(fright(s, from), concern(s))

/** C. What is that thing? Three hops, nose to nose, and a paw. */
export const inspect: Script = function* (s) {
  const { cat, fish } = s
  yield* room(s, 168)
  let off = 46
  fish.layer = 'front'
  // each hop also sinks a little: the last one puts his nose where the paw comes down
  fish.hold = () => cat.at([187 + off, 62 - off * 0.26])
  fish.grip = 0.28
  fish.face = null
  yield* wait(0.9)
  fish.face = cat.dir > 0 ? -1 : 1
  cat.play('stare')
  yield* wait(0.5)
  fish.grip = 0.09
  for (const [to, stop, wide] of [[26, 0.6, 0.35], [11, 0.8, 0.7], [0, 1.1, 1]] as const) {
    off = to
    cat.want.wide = wide
    yield* wait(0.25 + stop, () => { cat.look = fish.pos; fish.look = cat.at([140, 46], 'head') })
  }
  yield* wait(0.8)
  cat.look = null
  cat.want.wide = 0
  cat.play('bat')
  yield* wait(0.9)
  cat.flick()
  yield* startle(s, cat.at([150, 72]))
  yield* wait(0.4)
}

/** She is right there. He swims into the back of her head, thinks nothing of it, and does it again. */
export const bump: Script = function* (s) {
  const { cat, fish } = s
  yield* room(s, 70)
  let at: Pt = [12, 6]
  fish.release('ombro', 99)
  for (const pause of [0.9, 0.7]) {
    at = [12, 6]
    fish.hold = () => cat.at(at)
    fish.grip = 0.3
    fish.face = cat.dir
    yield* wait(1.1)
    // off he goes, looking at something else entirely
    fish.look = cat.at([90, -60])
    at = [112, 36]
    fish.grip = 0.24
    for (let t = 0; t < 1.2 && (fish.pos.x - cat.at([74, 28]).x) * cat.dir < 0; ) t += yield
    fish.bounce(cat.dir > 0 ? -1 : 1)
    cat.flick()
    cat.vel.x += cat.dir * 44 * cat.k
    cat.want.wide = 0.8
    cat.want.tilt = 13
    yield* wait(0.14)
    cat.want.tilt = 0
    yield* wait(0.26)
    const there = { ...fish.pos }
    fish.hold = () => there
    fish.look = null
    cat.look = fish.pos
    yield* wait(0.5)
    fish.blink(2)
    yield* wait(pause)
    cat.want.wide = 0
    cat.look = null
  }
  yield* wait(0.5)
  fish.release()
}

/** Off after a bubble, with great purpose. Halfway there it is gone: the bubble, and the purpose. */
export const forget: Script = function* (s) {
  const { cat, fish } = s
  yield* room(s, 112)
  s.bubble(cat.at([178, 66]), 5, 44)
  fish.look = cat.at([178, 30])
  yield* wait(0.55)
  cat.look = cat.at([178, 20])
  fish.release('ombro', 99)
  fish.face = cat.dir
  fish.grip = 0.3
  fish.hold = () => cat.at([170, 24])
  yield* wait(1.15)
  // and there he stops, right in front of her, and slowly sinks
  let sunk = 0
  const spot = { ...fish.pos }
  fish.hold = () => ({ x: spot.x, y: spot.y + sunk })
  yield* wait(1.5, (t) => { sunk = 20 * cat.k * smooth(t / 2.6); cat.look = fish.pos })
  fish.blink(2)
  yield* wait(0.6, (t) => { sunk = 20 * cat.k * smooth((t + 1.5) / 2.6); cat.look = fish.pos })
  fish.face = cat.dir > 0 ? -1 : 1
  yield* wait(0.8, () => { cat.look = fish.pos })
  fish.face = cat.dir
  yield* wait(0.7)
  cat.look = null
  fish.release()
  yield* wait(0.6)
}

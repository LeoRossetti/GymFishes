import { clamp, mix, TAU } from '../math'
import { LEGS, type LegId } from './body'
import type { Move } from './rig'

/** [upper, lower, paw] in degrees from the body: 0 forward, 90 down, 180 back. */
export type Bend = readonly [number, number, number]
export type Four = Record<LegId, Bend>
type Key = readonly [phase: number, ...bend: Bend]


const rest = (id: LegId): Bend => {
  const { joints: [a, b, c], paw } = LEGS[id]
  const deg = (p: readonly [number, number], q: readonly [number, number]) => (Math.atan2(q[1] - p[1], q[0] - p[0]) * 180) / Math.PI
  return [deg(a, b), deg(b, c), paw]
}
export const REST: Four = { FN: rest('FN'), FF: rest('FF'), HN: rest('HN'), HF: rest('HF') }

/** What a cat's joints allow: the elbow folds only forward, the knee only back, the hock only forward again. */
const joint = (id: LegId, [u, l, p]: Bend): Bend => {
  if (id[0] === 'F') {
    const low = clamp(l, u - 140, u + 6)
    return [u, low, clamp(p, low - 60, low + 110)]
  }
  const low = clamp(l, u + 8, u + 140)
  return [u, low, clamp(p, low - 110, low + 14)]
}

const bend = (id: LegId, by: Bend): Record<string, Move> => {
  const [u, l, p] = joint(id, by)
  const [ru, rl, rp] = REST[id]
  const moves: Record<string, Move> = {
    [`leg${id}u`]: { rotate: u - ru },
    [`leg${id}l`]: { rotate: l - rl - (u - ru) },
    [`paw${id}`]: { rotate: p - rp - (l - rl) },
  }
  if (id === 'FN' || id === 'FF') {
    // the shoulder blade slides forward with the reach and back with the pull
    const slide = clamp((88 - u) / 40, -1, 1)
    moves[`blade${id[1]}`] = { rotate: -2.5 * slide, dx: 0.9 * slide, dy: 0.2 * slide * slide }
  }
  return moves
}
export const legs = (set: Four): Record<string, Move> => ({ ...bend('FN', set.FN), ...bend('FF', set.FF), ...bend('HN', set.HN), ...bend('HF', set.HF) })

export const mixBend = (a: Bend, b: Bend, k: number): Bend => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)]
export const mixLegs = (a: Four, b: Four, k: number): Four => ({
  FN: mixBend(a.FN, b.FN, k), FF: mixBend(a.FF, b.FF, k), HN: mixBend(a.HN, b.HN, k), HF: mixBend(a.HF, b.HF, k),
})

/** A smooth closed curve through the keys of one stroke. */
const cycle = (keys: readonly Key[], phase: number): Bend => {
  const n = keys.length
  const x = phase - Math.floor(phase)
  const key = (i: number): Key => {
    const [ph, u, l, p] = keys[((i % n) + n) % n]!
    return [ph + Math.floor(i / n), u, l, p]
  }
  let i = n - 1
  while (i >= 0 && key(i)[0] > x) i--
  const [a, b, c, d] = [key(i - 1), key(i), key(i + 1), key(i + 2)]
  const h = c[0] - b[0]
  const s = (x - b[0]) / h
  const at = (j: 1 | 2 | 3) => {
    const m0 = ((c[j] - a[j]) / (c[0] - a[0])) * h
    const m1 = ((d[j] - b[j]) / (d[0] - b[0])) * h
    return (2 * s ** 3 - 3 * s * s + 1) * b[j] + (s ** 3 - 2 * s * s + s) * m0 + (3 * s * s - 2 * s ** 3) * c[j] + (s ** 3 - s * s) * m1
  }
  return [at(1), at(2), at(3)]
}

/**
 * The paddle, after the film studies of swimming dogs (Fish et al.): the pull is shorter than the way back, and the
 * forelegs do most of the work. A mitten goes out in front of her chin, scoops down and back, then hangs limp while the
 * elbow folds and brings it home under her chest.
 */
const FORE: readonly Key[] = [
  [0, 57, 16, 10], [0.09, 62, 32, 42], [0.2, 82, 66, 94], [0.31, 107, 98, 138], [0.41, 122, 108, 170],
  [0.54, 122, 72, 160], [0.69, 104, 16, 108], [0.82, 82, -12, 66], [0.93, 63, 2, 24],
]
/** Small kicks behind and below: gathered under the belly, out, and the toes trail. */
const HIND: readonly Key[] = [
  [0, 32, 126, 72], [0.1, 42, 126, 88], [0.21, 70, 130, 118], [0.32, 92, 138, 146], [0.42, 100, 148, 168],
  [0.58, 86, 156, 178], [0.74, 56, 152, 150], [0.89, 36, 138, 102],
]
/** Galloping: gathered under the belly at 0, flung out at 0.5. */
const GALLOP_FORE: readonly Key[] = [[0, 126, 104, 150], [0.18, 126, 52, 150], [0.34, 66, 12, 62], [0.5, 24, 6, -8], [0.68, 62, 46, 54], [0.86, 106, 92, 112]]
const GALLOP_HIND: readonly Key[] = [[0, 14, 112, 46], [0.18, 48, 116, 80], [0.34, 102, 146, 138], [0.5, 130, 162, 168], [0.68, 104, 176, 182], [0.86, 42, 148, 104]]

/** Diagonal pairs, the hind foot a moment behind its foreleg. */
export const stroke = (phase: number): Four => ({
  FN: cycle(FORE, phase), HF: cycle(HIND, phase - 0.09), FF: cycle(FORE, phase + 0.5), HN: cycle(HIND, phase + 0.41),
})
export const gallop = (p: number): Four => ({
  FN: cycle(GALLOP_FORE, p), FF: cycle(GALLOP_FORE, p - 0.12), HN: cycle(GALLOP_HIND, p + 0.04), HF: cycle(GALLOP_HIND, p - 0.08),
})
/** Gliding: forepaws tucked under her chest, hind legs trailing. */
export const LOAF: Four = { FN: [98, -14, 74], FF: [112, 0, 92], HN: [88, 146, 176], HF: [72, 142, 168] }
/** Treading water: the elbows stay folded and the paws hang limp, each leg stirring small circles at its own height. */
export const tread = (t: number, by = 1): Four => {
  const w = (phase: number) => by * Math.sin(TAU * (t / 2 - phase))
  return {
    FN: [86 + 14 * w(0), 34 + 20 * w(0.16), 104 + 24 * w(0.3)],
    FF: [102 + 14 * w(0.5), 58 + 20 * w(0.66), 126 + 24 * w(0.8)],
    HN: [58 + 12 * w(0.55), 150 + 10 * w(0.7), 122 + 18 * w(0.85)],
    HF: [38 + 12 * w(0.05), 134 + 10 * w(0.2), 96 + 18 * w(0.35)],
  }
}

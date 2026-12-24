import { stroke } from '@/features/fish/svg/helpers'
import type { Layer } from '@/features/fish/svg/types'
import { bone, clip, clipLine, fold, LINE, N, outline } from './paint'
import type { Pt } from '../math'
import { fur, limb, place, tube } from './path'
import type { RigPart } from './rig'

// Her build, from the photos: long and lean over a soft belly, a clear neck, a thick haunch, slim legs with an elbow and a
// hock in them, a very thick blunt tail. One colour all over: light on her back, shade under her.
const SPINE: Pt = [80, 58]
// Both halves of the trunk follow one circle round the spine joint where they overlap, so the back and the belly stay
// smooth however far she bends.
const CHEST = 'M80 43.8 C85.6 43.6 90 41.8 94 38.8 C98.6 35.2 100.8 30 105.6 26 C117 20 130 28 132.4 38 C134.2 46.6 133.2 54.4 129.4 61 C124.6 68.4 117 73.4 107.6 76 C99 78.4 90 79.4 80 79.4 C74.6 79.4 69.4 77.6 65.4 74 C61 67 63.4 53.8 70.6 47.2 C73.2 45 76.4 43.8 80 43.8 Z'
const OVERLAP = 'C74.6 79.4 69.4 77.6 65.4 74 C61 67 63.4 53.8 70.6 47.2'
const HIPS = 'M80 43.8 C73 44 65.6 43 57.6 45 C48 47.6 41.6 55 41.8 64 C42.2 72.4 49 77.4 58.6 78.4 C66 79.2 73 79.4 80 79.4 C85.4 79.4 90.6 77.6 94.6 74 C99 67 96.6 53.8 89.4 47.2 C86.8 45 83.6 43.8 80 43.8 Z'

// ── the light and the shade, across both halves
/** Light slides along her back, from the scruff to the root of the tail. */
const BACK = `M36 30 L118 6 L112 34 ${fur([[112, 37], [103, 43.6], [93, 48], [82, 49], [71, 49.4], [60, 51.4], [50, 56], [42, 62.4]], 13, [-0.9, 0.44], 3.2, 5)} L30 62 Z`
/** Her underside, from the throat to the groin. */
const BELLY = `M126 100 L126 68 ${fur([[124, 68.6], [114, 70.4], [104, 71.8], [94, 73], [84, 73.4], [73, 73.4], [62, 73]], 11, [-0.86, 0.5], 3, 2)} L60 100 Z`
/** The shadow her head throws on her neck. */
const CHIN = `M92 20 L144 20 L144 58 ${fur([[140, 61], [131, 61.6], [122, 60], [114, 55], [107, 48.6], [103, 41], [103, 32]], 10, [-0.5, 0.87], 1.8, 4)} Z`
/** Where the thigh leaves the flank. */
const GROIN = `M58.6 64.6 L72.6 62.6 ${fur([[74.0, 61.6], [77.6, 66.6], [77.4, 71.6], [74.0, 77.6]], 5, [-0.4, 0.9], 2.6, 3)} L59.6 83 Z`
const flesh: readonly Layer[] = [clip(BELLY, N.shade), clip(GROIN, N.shade)]
/** The coat of the front half stops inside the overlap, so its edge leaves no hairline on the belly. */
const FRONT = CHEST.replace(OVERLAP, 'C76 79 74 77.4 73 74.6 L73 47.2')
const skin = (d: string): Layer => ({ d, fill: N.coat })
/** The thin light along her back: it keeps her off dark water. */
const rim = (d: string): Layer => clipLine(d, N.rim, 1.5)

// ───────────────────────────── legs: joints at rest. The elbow points back, the knee forward, the hock back.
export type LegId = 'FN' | 'FF' | 'HN' | 'HF'
export type Leg = { id: LegId; parent: string; joints: readonly [Pt, Pt, Pt]; r: readonly [number, number, number]; paw: number; far?: boolean }
export const LEGS: Record<LegId, Leg> = {
  FN: { id: 'FN', parent: 'bladeN', joints: [[107, 60], [115.4, 74.6], [133.6, 76]], r: [7.6, 4.4, 3], paw: 4 },
  FF: { id: 'FF', parent: 'bladeF', joints: [[111, 60.6], [101.4, 73], [95.4, 87.4]], r: [7, 4.2, 2.9], paw: 136, far: true },
  HN: { id: 'HN', parent: 'hips', joints: [[57.4, 64], [64.6, 78.6], [46.8, 83.4]], r: [12, 4.9, 3], paw: 152 },
  HF: { id: 'HF', parent: 'hips', joints: [[62, 65], [76.4, 74.8], [62.6, 86.4]], r: [11, 4.8, 2.9], paw: 122, far: true },
}
/** Drawn along +x from the wrist or hock; the sole is on the +y side. */
const FORE_PAW = 'M-3 0.2 C-3.2 -2.2 -1.6 -3 0.4 -3.2 C2.6 -3.4 4.4 -4.7 7 -4.8 C9.8 -4.9 11.6 -4 12 -2.4 C13.4 -1.5 13.6 0.5 12.7 1.8 C12.8 3.6 11.2 4.9 9.4 4.7 C7.8 5.4 5.7 5.2 4.4 4.3 C2.8 3.6 1.4 3.3 0 3.2 C-1.8 3.1 -2.9 2.2 -3 0.2 Z'
const FORE_TOES = 'M12.1 -2 C10.7 -2.4 9.6 -2.1 8.7 -1.5 M12.6 1.7 C11.3 1.2 10 1.3 9.1 1.7'
const HIND_PAW = 'M-1.2 -2.9 C1.8 -3.2 4.8 -2.8 7.8 -3 C9.6 -4.4 12.2 -5 14.6 -4.4 C17 -3.9 18.2 -2.4 18 -0.8 C19 0.8 18.4 2.6 16.8 3.3 C15.6 4.6 13 4.8 11 4.1 C7.8 3.2 4.4 3 1.2 3.6 C-1 4.6 -4.2 4.9 -5 3.3 C-5.6 1.2 -3.6 -2.6 -1.2 -2.9 Z'
const HIND_TOES = 'M17.7 -0.8 C16.2 -1.2 14.9 -1 14 -0.5 M17.1 2.5 C15.7 2 14.4 2 13.5 2.4'
/** Her thigh, down to the knee. */
const THIGH = 'M57 50 C65.2 49.4 72 54.8 73 63 C73.8 69.2 72 74.6 69.6 78.8 C68.4 83.6 62.2 84.8 59.4 81.2 C55.4 77.6 47 76 44.8 68.4 C42.2 58.4 48 50.6 57 50 Z'

const deg = (a: Pt, b: Pt) => (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI
/** A limb from `t` along it, where the hair above ends in locks that lie toward the paw, to `end`: below 0 the part above, over 0 the part below. */
const sleeve = (at: Pt, turn: number, t: number, len: number, seed: number, end = -12) => place(`M${end} -10 L${t} -10 ${fur([[t, -10], [t, 10]], 7, [1, 0], len, seed)} L${end} 10 Z`, at, turn)
const fore = (l: Leg) => l.id[0] === 'F'
const upper = (l: Leg) => (l.id === 'HN' ? THIGH : bone(l.joints[0], l.r[0], l.joints[1], l.r[1], 0.6, 0.6))
/** The point of the elbow, behind the joint. */
const elbow = (l: Leg, grow = 0, shift = 0): Parameters<typeof limb> => {
  const [, b, c] = l.joints
  const r = l.r[1]
  const at = (x: number, y: number): Pt => { const [px, py] = place(`${x} ${y}`, b, deg(b, c)).split(' ').map(Number); return [px!, py!] }
  return [at(-r * 0.66 + shift, r * 0.42 + shift * 1.6), r * 0.56 + grow, at(8, 0.8 + shift), l.r[2] + grow]
}
/** The forearm with the point of the elbow behind it; the shin with its calf. */
const lower = (l: Leg, grow = 0) => {
  const [, b, c] = l.joints
  const [r, w] = [l.r[1] + grow, l.r[2] + grow]
  if (!fore(l)) return bone(b, r, c, w, -0.6, 1)
  return `${bone(b, r, c, w, 0.4, 0.8)} ${limb(...elbow(l, grow))}`
}
const pawOf = (l: Leg) => place(fore(l) ? FORE_PAW : HIND_PAW, l.joints[2], l.paw)

const legLine = (l: Leg): RigPart[] => {
  const [a, b, c] = l.joints
  return [
    { id: `leg${l.id}u`, parent: l.parent, pivot: a, layers: [outline(upper(l))] },
    { id: `leg${l.id}l`, parent: `leg${l.id}u`, pivot: b, layers: [outline(lower(l))] },
    { id: `paw${l.id}`, parent: `leg${l.id}l`, pivot: c, layers: [outline(pawOf(l))] },
  ]
}
/** The contour again, for a limb painted over the body: it swells from nothing at the joint, so it has no blunt ends. */
const overLine = (l: Leg): RigPart[] => {
  const [, b, c] = l.joints
  const at = (k: number, from: number, to: number) => from + (to - from) * k
  const knob = fore(l) ? ` ${limb(...elbow(l, 0.75, 0.42))}` : ''
  const m: Pt = [at(0.45, b[0], c[0]), at(0.45, b[1], c[1])]
  const full = at(0.45, l.r[1], l.r[2]) + LINE / 2 + 0.3
  return [
    { id: `leg${l.id}l.over`, parent: `leg${l.id}l`, pivot: b, layers: [{ d: `${limb(b, l.r[1] - 0.7, m, full)} ${limb(m, full, c, l.r[2] + LINE / 2)}${knob}`, fill: N.line }] },
    { id: `paw${l.id}.over`, parent: `paw${l.id}`, pivot: c, layers: [outline(pawOf(l))] },
  ]
}
const legFill = (l: Leg, muscle: Layer[] = []): RigPart[] => {
  const [a, b, c] = l.joints
  const shin = lower(l)
  const paw = pawOf(l)
  const [top, toe] = l.far ? [N.shade, N.coat] : [N.coat, N.light]
  return [
    { id: `leg${l.id}u.fill`, parent: `leg${l.id}u`, pivot: a, clip: upper(l), layers: [{ d: upper(l), fill: top }, ...muscle] },
    { id: `leg${l.id}l.fill`, parent: `leg${l.id}l`, pivot: b, clip: shin, layers: [{ d: shin, fill: top }] },
    { id: `paw${l.id}.fill`, parent: `paw${l.id}`, pivot: c, clip: paw, layers: [
      { d: paw, fill: top },
      clip(sleeve(c, l.paw, fore(l) ? 5.4 : 9, 2.6, 3, 26), toe),
      stroke(place(fore(l) ? FORE_TOES : HIND_TOES, c, l.paw), N.line, 0.85),
    ] },
  ]
}

// ───────────────────────────── tail
type Knot = readonly [number, number, number]
const TAIL: readonly Knot[] = [[51, 57.4, 5.6], [41.4, 61, 5.4], [32.6, 61.8, 5.4], [24.2, 59.2, 5.6], [17.2, 53.8, 5.8], [12.2, 46.4, 5.9], [9.6, 38.2, 5.6], [9.4, 30.4, 4.7]]
export const TAIL_PARTS = TAIL.length - 1
const tailIds = TAIL.slice(1).map((_, i) => i)
const joint = (i: number): Pt => [TAIL[i]![0], TAIL[i]![1]]
/** A point of tail piece `i`, `t` along it and `w` of its radius off the middle, on the curve `tube` draws; + is its back. */
const onTail = (i: number, t: number, w: number): Pt => {
  const k = (n: number) => TAIL[Math.max(0, Math.min(TAIL.length - 1, n))]!
  const [p, a, b, q] = [k(i - 1), k(i), k(i + 1), k(i + 2)]
  const at = (n: 0 | 1 | 2) => 0.5 * (2 * a[n] + (b[n] - p[n]) * t + (2 * p[n] - 5 * a[n] + 4 * b[n] - q[n]) * t * t + (3 * a[n] - p[n] - 3 * b[n] + q[n]) * t ** 3)
  const slope = (n: 0 | 1) => 0.5 * (b[n] - p[n] + 2 * (2 * p[n] - 5 * a[n] + 4 * b[n] - q[n]) * t + 3 * (3 * a[n] - p[n] - 3 * b[n] + q[n]) * t * t)
  const [dx, dy] = [slope(0), slope(1)]
  const off = (at(2) * w) / Math.hypot(dx, dy)
  return [at(0) - dy * off, at(1) + dx * off]
}
const xy = ([x, y]: Pt) => `${x.toFixed(2)} ${y.toFixed(2)}`
/** The side of the tail that is away from the light. */
const under = (i: number) => {
  const edge = (t: number) => (i === TAIL_PARTS - 1 ? -0.3 - 0.7 * Math.max(0, t) ** 2 : -0.3)
  const ts = [0, 0.25, 0.5, 0.75, 1, 1.15]
  // straight on into the round cap this piece laps the one before it with
  const [[ax, ay], [bx, by]] = [onTail(i, 0, 0), onTail(i, 0.05, 0)]
  const k = 7 / Math.hypot(bx - ax, by - ay)
  const cap = (w: number) => { const [x, y] = onTail(i, 0, w); return xy([x - (bx - ax) * k, y - (by - ay) * k]) }
  return `M${cap(-0.3)} L${ts.map((t) => xy(onTail(i, t, edge(t)))).join(' L')} L${[...ts].reverse().map((t) => xy(onTail(i, t, -1.5))).join(' L')} L${cap(-1.5)} Z`
}
const tailLine: RigPart[] = tailIds.map((i) => ({ id: `tail${i}`, parent: i ? `tail${i - 1}` : 'hips', pivot: joint(i), layers: [outline(tube(TAIL, i))] }))
const tailFill: RigPart[] = tailIds.map((i) => ({
  id: `tail${i}.fill`, parent: `tail${i}`, pivot: joint(i), clip: tube(TAIL, i), layers: [{ d: tube(TAIL, i), fill: N.coat }, clip(under(i), N.shade)],
}))

const BLADE: Pt = [104, 47]
/** The light on the shoulder blade, sliding under the skin as the foreleg reaches and pulls. */
const SHOULDER = `M99.4 57 C100.4 52 105.4 49.8 110 52 ${fur([[110, 52], [112.6, 57.4], [110, 62.8], [104, 64], [99.4, 57]], 7, [-0.6, 0.8], 2.6, 4)} Z`

/** Everything behind the head. */
export const back: RigPart[] = [
  { id: 'root', pivot: [82, 58], layers: [] },
  // joints first; the outlines of everything that merges into the body, then the fills
  { id: 'hips', parent: 'root', pivot: SPINE, layers: [] },
  { id: 'chest', parent: 'root', pivot: SPINE, layers: [] },
  { id: 'bladeN', parent: 'chest', pivot: BLADE, layers: [] },
  { id: 'bladeF', parent: 'chest', pivot: BLADE, layers: [] },
  ...legLine(LEGS.HF), ...legFill(LEGS.HF),
  ...legLine(LEGS.FF), ...legFill(LEGS.FF),
  ...tailLine,
  { id: 'hips.line', parent: 'hips', pivot: SPINE, layers: [outline(HIPS)] },
  { id: 'chest.line', parent: 'chest', pivot: SPINE, layers: [outline(CHEST)] },
  ...legLine(LEGS.HN), ...legLine(LEGS.FN),
  ...tailFill,
  { id: 'hips.fill', parent: 'hips', pivot: SPINE, clip: HIPS, layers: [skin(HIPS), ...flesh] },
  { id: 'chest.fill', parent: 'chest', pivot: SPINE, clip: CHEST, layers: [skin(FRONT), ...flesh] },
  ...legFill(LEGS.HN, [clip(fold([71.4, 56], [76.4, 63], [75.6, 71], [69, 81], -1.6), N.shade)]).slice(0, 1),
  // the light lies over thigh and shoulder, and so does the shadow of her head
  { id: 'hips.cape', parent: 'hips', pivot: SPINE, clip: HIPS, layers: [clip(BACK, N.sheen)] },
  ...legFill(LEGS.FN).slice(0, 1),
  { id: 'bladeN.skin', parent: 'chest', pivot: BLADE, window: CHEST, layers: [{ d: SHOULDER, fill: N.soft }] },
  { id: 'chest.cape', parent: 'chest', pivot: SPINE, clip: CHEST, layers: [clip(BACK, N.sheen), clip(CHIN, N.shade)] },
  { id: 'hips.rim', parent: 'hips', pivot: SPINE, clip: HIPS, layers: [rim('M80 43.8 C73 44 65.6 43 57.6 45 C50.6 47 45.4 51.6 43.2 57.6')] },
  { id: 'chest.rim', parent: 'chest', pivot: SPINE, clip: CHEST, layers: [rim('M80 43.8 C85.6 43.6 90 41.8 94 38.8 C98.6 35.2 100.8 30 105.6 26')] },
  ...overLine(LEGS.HN), ...legFill(LEGS.HN).slice(1),
]
/** Her near forearm: it passes in front of her face when she bats. */
export const front: RigPart[] = [...overLine(LEGS.FN), ...legFill(LEGS.FN).slice(1)]

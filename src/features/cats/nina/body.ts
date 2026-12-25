import { stroke } from '@/features/fish/svg/helpers'
import type { Layer } from '@/features/fish/svg/types'
import { bone, clip, clipLine, fold, LINE, N, outline } from './paint'
import type { Pt } from '../math'
import { fur, limb, place, tube } from './path'
import type { RigPart } from './rig'

// Her build: a round barrel of a body with a soft belly and no neck to speak of, a thick haunch, short legs with an elbow
// and a hock in them, big paws, a very thick blunt tail. One colour all over: light on her back, shade under her.
const SPINE: Pt = [80, 58]
// Both halves of the trunk follow one circle round the spine joint where they overlap, so the back and the belly stay
// smooth however far she bends.
const CHEST = 'M80 42.6 C88 42 95 39.6 101 35.4 C105 32.4 107 29 111 26 C120 20 132 27 135 38 C137.4 48 136.6 57 132.4 64 C127.6 72 119 77.4 109 80.6 C100 83.4 90 84.8 80 84.8 C74.4 84.8 69 82 65 76.8 C61 68 63.4 53 70.6 46.2 C73.2 44 76.4 42.6 80 42.6 Z'
const OVERLAP = 'C74.4 84.8 69 82 65 76.8 C61 68 63.4 53 70.6 46.2'
const HIPS = 'M80 42.6 C75.6 42.9 71 43.4 66 43.6 C60.4 43.9 57.4 47.4 55.2 52 C50.6 60 50.4 70.6 56.4 77 C62 82.8 71 84.8 80 84.8 C85.6 84.8 91 82 95 76.8 C99 68 96.6 53 89.4 46.2 C86.8 44 83.6 42.6 80 42.6 Z'

// ── the light and the shade, across both halves
/** Light slides along her back, from the scruff to the root of the tail. */
const BACK = `M36 30 L118 6 L112 34 ${fur([[112, 36], [103, 43], [93, 47.4], [82, 48.6], [72, 49.6], [65, 48.6], [61, 45.6], [58.6, 42]], 13, [-0.9, 0.44], 3.2, 5)} L50 30 Z`
/** Her underside, from the throat to the groin. */
const BELLY = `M128 100 L128 70 ${fur([[126, 71], [116, 73], [106, 74.8], [95, 76.6], [84, 77.4], [74, 77], [66, 76]], 11, [-0.86, 0.5], 3.4, 2)} L64 100 Z`
/** The shadow her head throws on her neck. */
const CHIN = `M92 20 L144 20 L144 58 ${fur([[142, 62], [133, 63.6], [123, 62], [113, 56.6], [104.4, 49], [100.6, 40], [102, 30]], 10, [-0.5, 0.87], 1.8, 4)} Z`
/** Where the thigh leaves the flank. */
const GROIN = `M67 66 L81 64 ${fur([[82.4, 63], [86, 68], [85.8, 73], [82.4, 79]], 5, [-0.4, 0.9], 2.6, 3)} L68 84 Z`
const flesh: readonly Layer[] = [clip(BELLY, N.shade), clip(GROIN, N.shade)]
/** The coat of the front half stops inside the overlap, so its edge leaves no hairline on the belly. */
const FRONT = CHEST.replace(OVERLAP, 'C76 82 74 80 73 77 L73 46.2')
const skin = (d: string): Layer => ({ d, fill: N.coat })
/** The thin light along her back: it keeps her off dark water. */
const rim = (d: string): Layer => clipLine(d, N.rim, 1.5)

// ───────────────────────────── legs: joints at rest. The elbow points back, the knee forward, the hock back.
export type LegId = 'FN' | 'FF' | 'HN' | 'HF'
export type Leg = { id: LegId; parent: string; joints: readonly [Pt, Pt, Pt]; r: readonly [number, number, number]; paw: number; far?: boolean }
export const LEGS: Record<LegId, Leg> = {
  FN: { id: 'FN', parent: 'bladeN', joints: [[106, 62.6], [112.4, 73.8], [124.6, 74]], r: [8.8, 6, 4.7], paw: 6 },
  FF: { id: 'FF', parent: 'bladeF', joints: [[111, 63], [102.8, 73], [97.6, 83.4]], r: [8, 5.7, 4.5], paw: 136, far: true },
  HN: { id: 'HN', parent: 'hips', joints: [[67, 65.4], [72.6, 77.6], [60, 81.8]], r: [12.6, 6.4, 4.7], paw: 154 },
  HF: { id: 'HF', parent: 'hips', joints: [[70, 66], [81.6, 74.6], [71.8, 83.4]], r: [11.4, 6.1, 4.6], paw: 120, far: true },
}
/** Drawn along +x from the wrist or hock; the sole is on the +y side. */
const FORE_PAW = 'M-3.6 0.4 C-3.8 -2.4 -1.8 -3.6 0.4 -3.8 C2.8 -4.1 4.4 -5.4 7.2 -5.5 C10.2 -5.6 12.4 -4.4 12.8 -2.6 C14.2 -1.6 14.4 0.6 13.4 2 C13.4 4 11.8 5.4 9.8 5.2 C8 6 5.8 5.8 4.4 4.9 C2.8 4.1 1.4 3.9 0 3.8 C-2 3.7 -3.5 2.6 -3.6 0.4 Z'
const FORE_TOES = 'M12.9 -2.2 C11.4 -2.6 10.2 -2.3 9.2 -1.6 M13.3 1.9 C11.9 1.4 10.6 1.4 9.6 1.9'
const HIND_PAW = 'M-1.4 -3.6 C1.6 -3.9 4.2 -3.4 7 -3.7 C8.8 -5.2 11.6 -5.9 14.2 -5.2 C16.8 -4.6 18 -2.8 17.8 -1 C18.8 0.8 18.2 2.9 16.4 3.7 C15.2 5.2 12.4 5.5 10.4 4.7 C7.4 3.8 4.2 3.6 1.4 4.3 C-1 5.4 -4.6 5.8 -5.6 4 C-6.4 1.6 -4.2 -3.2 -1.4 -3.6 Z'
const HIND_TOES = 'M17.4 -1 C15.8 -1.5 14.4 -1.2 13.4 -0.6 M16.8 2.8 C15.4 2.2 14 2.2 13 2.7'
/** Her thigh, down to the knee. */
const THIGH = 'M66 51 C74.4 50.4 81.4 55.6 82.6 63.6 C83.2 69.6 81.4 74.6 79.2 78.4 C78 84.4 70.6 85.6 67.2 81.4 C62.6 78.6 55.4 77.4 54 69.8 C51.8 59.6 57 51.6 66 51 Z'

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
const MITT = 1.2
const pawOf = (l: Leg) => place(fore(l) ? FORE_PAW : HIND_PAW, l.joints[2], l.paw, MITT)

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
      clip(sleeve(c, l.paw, fore(l) ? 6.4 : 9.6, 2.6, 3, 28), toe),
      stroke(place(fore(l) ? FORE_TOES : HIND_TOES, c, l.paw, MITT), N.line, 0.85),
    ] },
  ]
}

// ───────────────────────────── tail
type Knot = readonly [number, number, number]
const TAIL: readonly Knot[] = [[63, 50.4, 6.6], [53, 51.4, 6.4], [43.8, 50.8, 6.3], [34.8, 48, 6.4], [26.6, 43, 6.6], [20.2, 36.2, 6.8], [16.8, 28.4, 6.7], [16.8, 20.6, 6]]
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
const SHOULDER = `M99.6 58 C100.6 53 106 50.6 111 53 ${fur([[111, 53], [113.4, 58.4], [110.6, 64], [104.6, 65], [99.6, 58]], 7, [-0.6, 0.8], 2.6, 4)} Z`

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
  ...legFill(LEGS.HN, [clip(fold([80, 57], [85, 64], [84, 73], [77, 83], -1.6), N.shade)]).slice(0, 1),
  // the light lies over thigh and shoulder, and so does the shadow of her head
  { id: 'hips.cape', parent: 'hips', pivot: SPINE, clip: HIPS, layers: [clip(BACK, N.sheen)] },
  ...legFill(LEGS.FN).slice(0, 1),
  { id: 'bladeN.skin', parent: 'chest', pivot: BLADE, window: CHEST, layers: [{ d: SHOULDER, fill: N.soft }] },
  { id: 'chest.cape', parent: 'chest', pivot: SPINE, clip: CHEST, layers: [clip(BACK, N.sheen), clip(CHIN, N.shade)] },
  { id: 'hips.rim', parent: 'hips', pivot: SPINE, clip: HIPS, layers: [rim('M80 42.6 C75.6 42.9 71 43.4 66 43.6')] },
  { id: 'chest.rim', parent: 'chest', pivot: SPINE, clip: CHEST, layers: [rim('M80 42.6 C88 42 95 39.6 101 35.4 C105 32.4 107 29 111 26')] },
  ...overLine(LEGS.HN), ...legFill(LEGS.HN).slice(1),
]
/** Her near forearm: it passes in front of her face when she bats. */
export const front: RigPart[] = [...overLine(LEGS.FN), ...legFill(LEGS.FN).slice(1)]

import { stroke } from '@/features/fish/svg/helpers'
import type { Layer } from '@/features/fish/svg/types'
import { clip, clipLine, fold, LINE, N, outline, tuft } from './paint'
import type { Pt } from '../math'
import { fur, limb, place, tube } from './path'
import type { RigPart } from './rig'

// Her build, from the photos: a full barrel of a body with a soft belly, a thick haunch with fur ruffled over the flank,
// a very thick blunt tail, slim legs that pale to silver toward the toes.
const SPINE: Pt = [80, 58]
// Both halves of the trunk follow one circle round the spine joint where they overlap, so the back and the belly stay
// smooth however far she bends.
const CHEST = 'M80 43.4 C86 43.2 90 41 94 38.6 C98.6 36 101 31 106 27.6 C116 23.6 128 28 132.4 40 C135 49 134 57.4 129 63.4 C123.6 69.8 115.6 74 107.6 76.8 C99.6 79.6 90 80.8 80 80.8 C74.6 80.8 69.4 79 65.4 75.4 C61 68 63.4 53.6 70.6 46.8 C73.2 44.6 76.4 43.4 80 43.4 Z'
const HIPS = 'M80 43.4 C74 43.6 66.6 43.2 58 45.8 C48.4 48.8 42 56.6 42.4 65.6 C43 74 50.6 78.6 60 78.8 C67 79 73 80.8 80 80.8 C85.4 80.8 90.6 79 94.6 75.4 C99 68 96.6 53.6 89.4 46.8 C86.8 44.6 83.6 43.4 80 43.4 Z'

// Tone follows the muscles: the dark cape drops over the shoulder blade, lifts behind it, drops over ribs and haunch.
const edge = (guide: readonly Pt[], drop: number): Pt[] => guide.map(([x, y]) => [x, y + drop])
const CAPE: readonly Pt[] = [[126, 38], [114, 45], [104, 49.6], [96, 47], [86, 50], [75, 49.6], [65, 51.4], [55, 54.6], [47, 58], [38, 61]]
const over = (guide: readonly Pt[], n: number, len: number, seed: number) => `M28 44 L108 8 L126 30 L${guide[0]![0]} ${guide[0]![1]} ${fur(guide, n, [-0.9, 0.44], len, seed)} L28 62 Z`
const DARK = over(CAPE, 17, 3, 5)
const HALF = over(edge(CAPE, 5.4), 13, 4, 8)
const BELLY = `M120 96 L118 78 ${fur([[118, 78], [108, 73.6], [98, 71.6], [87, 72], [76, 74], [64, 78], [52, 84]], 12, [-0.84, 0.54], 3, 2)} L52 96 Z`
/** Silver along the front of the chest, in shade right under the chin. */
const BIB = `M140 40 L140 90 L110 90 L110 79 ${fur([[110, 79], [112, 71], [114, 64], [115, 54]], 5, [-0.86, 0.5], 3, 6)} Z`
const CHIN = `M96 24 L140 24 L140 60 ${fur([[140, 59], [131, 63], [122, 65], [113, 63], [104, 54], [97, 42]], 10, [-0.4, 0.92], 3, 4)} Z`
/** The hollows: behind the elbow, and where the thigh leaves the flank. */
const HOLLOW = `M112 56 L101 57 ${fur([[101, 57], [98, 64], [98.4, 72], [102, 80]], 6, [-0.86, 0.5], 2, 9)} L114 82 Z`
const GROIN = `M56 56 L70 55 ${fur([[70, 55], [76.6, 62], [77, 70], [73, 78]], 6, [-0.5, 0.86], 2.4, 3)} L60 84 Z`

const flesh: readonly Layer[] = [clip(HOLLOW, N.ghost), clip(GROIN, N.ghost), clip(BELLY, N.light), clip(BIB, N.light), clip(CHIN, N.ghost)]
/** The coat of the front half stops inside the overlap, so its edge leaves no hairline on the belly. */
const FRONT = CHEST.replace('C74.6 80.8 69.4 79 65.4 75.4 C61 68 63.4 53.6 70.6 46.8', 'C76 80.4 74 79 73 77 L73 46.8')
const skin = (d: string): Layer => ({ d, fill: N.coat })
/** The thin light along her back: on dark water it keeps the dark cape from sinking. */
const rim = (d: string): Layer => clipLine(d, N.rim, 1.7)

// ───────────────────────────── legs: joints at rest. The elbow points back, the knee forward, the hock back.
export type LegId = 'FN' | 'FF' | 'HN' | 'HF'
export type Leg = { id: LegId; parent: string; joints: readonly [Pt, Pt, Pt]; r: readonly [number, number, number]; paw: number; far?: boolean }
export const LEGS: Record<LegId, Leg> = {
  FN: { id: 'FN', parent: 'bladeN', joints: [[107, 59.5], [115, 74], [132.4, 77.4]], r: [7.6, 4.3, 3], paw: -6 },
  FF: { id: 'FF', parent: 'bladeF', joints: [[111, 60], [101.8, 72.4], [95.4, 88]], r: [7, 4.1, 2.9], paw: 146, far: true },
  HN: { id: 'HN', parent: 'hips', joints: [[58, 64.5], [63.4, 79.4], [46.8, 85.4]], r: [12, 4.9, 2.9], paw: 168 },
  HF: { id: 'HF', parent: 'hips', joints: [[62, 65.5], [76, 75.4], [62.4, 86]], r: [11, 4.8, 2.8], paw: 143, far: true },
}
/** Drawn along +x from the wrist or hock; the sole is on the +y side. */
const FORE_PAW = 'M-3 0 C-3 -2.2 -1.4 -3.1 0.4 -3.2 C2.6 -3.4 4.2 -4.9 6.8 -5.1 C9.2 -5.2 10.8 -4.2 11.2 -2.7 C12.6 -2 12.9 0 12.1 1.3 C12.3 3.2 10.8 4.7 8.9 4.5 C7.4 5.4 5.4 5.1 4.2 4.2 C2.8 3.5 1.4 3.2 0 3.1 C-1.7 3 -3 2.1 -3 0 Z'
const FORE_TOES = 'M11.4 -2.4 C10 -2.8 8.8 -2.5 8 -1.9 M12.1 1.2 C10.7 0.8 9.4 0.9 8.5 1.3'
const HIND_PAW = 'M-1 -2.8 C1.4 -3.2 4 -2.9 6.8 -3.2 C8.2 -4.4 10.4 -5 12.4 -4.6 C14.6 -4.3 15.9 -3 15.8 -1.4 C16.8 -0.2 16.6 1.8 15.2 2.7 C14.6 4.3 12.4 4.7 10.8 4.1 C7.6 3.4 4.4 3.1 1.4 3.8 C-0.8 4.5 -3.6 4.2 -4 2.2 C-4.2 0 -3 -2.4 -1 -2.8 Z'
const HIND_TOES = 'M15.6 -1.4 C14.2 -1.8 13 -1.6 12.2 -1.1 M15.6 1.6 C14.2 1.2 13 1.3 12.2 1.7'
const FORE_PAD = 'M4.6 5.6 C5.4 3.6 7.6 3.3 9.4 5 Z'
const HIND_PAD = 'M8.6 4.8 C9.6 2.7 12.6 2.5 14.6 4.4 Z'
/** Her thigh, down to the knee. */
const THIGH = 'M57 51 C64.8 50.4 71 55.8 72 63.4 C72.8 69.4 71 75.2 68.6 79.6 C67.4 84.6 61.2 86 58.4 82.6 C54.6 78.8 47.4 77 45.2 69.4 C42.4 59.4 48 51.6 57 51 Z'

const deg = (a: Pt, b: Pt) => (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI
/** A limb from `t` along it, where the hair above ends in locks that lie toward the paw, to `end`: below 0 the part above, over 0 the part below. */
const sleeve = (at: Pt, turn: number, t: number, len: number, seed: number, end = -12) => place(`M${end} -9 L${t} -9 ${fur([[t, -9], [t, 9]], 7, [1, 0], len, seed)} L${end} 9 Z`, at, turn)
const upper = (l: Leg) => (l.id === 'HN' ? THIGH : limb(l.joints[0], l.r[0], l.joints[1], l.r[1]))
const pawOf = (l: Leg) => place(l.id[0] === 'F' ? FORE_PAW : HIND_PAW, l.joints[2], l.paw)

const legLine = (l: Leg): RigPart[] => {
  const [a, b, c] = l.joints
  return [
    { id: `leg${l.id}u`, parent: l.parent, pivot: a, layers: [outline(upper(l))] },
    { id: `leg${l.id}l`, parent: `leg${l.id}u`, pivot: b, layers: [outline(limb(b, l.r[1], c, l.r[2]))] },
    { id: `paw${l.id}`, parent: `leg${l.id}l`, pivot: c, layers: [outline(pawOf(l))] },
  ]
}
/** The contour again, for a limb painted over the body: it swells from nothing at the joint, so it has no blunt ends. */
const overLine = (l: Leg): RigPart[] => {
  const [, b, c] = l.joints
  const at = (k: number, from: number, to: number) => from + (to - from) * k
  const m: Pt = [at(0.45, b[0], c[0]), at(0.45, b[1], c[1])]
  const full = at(0.45, l.r[1], l.r[2]) + LINE / 2
  return [
    { id: `leg${l.id}l.over`, parent: `leg${l.id}l`, pivot: b, layers: [{ d: `${limb(b, l.r[1] - 0.4, m, full)} ${limb(m, full, c, l.r[2] + LINE / 2)}`, fill: N.line }] },
    { id: `paw${l.id}.over`, parent: `paw${l.id}`, pivot: c, layers: [outline(pawOf(l))] },
  ]
}
const legFill = (l: Leg, muscle: Layer[] = []): RigPart[] => {
  const [a, b, c] = l.joints
  const shin = limb(b, l.r[1], c, l.r[2])
  const paw = pawOf(l)
  const fore = l.id[0] === 'F'
  const [top, low, toe] = l.far ? [N.dark, N.ghost, N.coat] : [N.coat, N.sheen, N.silver]
  return [
    { id: `leg${l.id}u.fill`, parent: `leg${l.id}u`, pivot: a, clip: upper(l), layers: [{ d: upper(l), fill: top }, ...muscle] },
    { id: `leg${l.id}l.fill`, parent: `leg${l.id}l`, pivot: b, clip: shin, layers: [{ d: shin, fill: low }, clip(sleeve(b, deg(b, c), fore ? 10 : 7, 3, l.far ? 4 : 2), top)] },
    { id: `paw${l.id}.fill`, parent: `paw${l.id}`, pivot: c, clip: paw, layers: [
      { d: paw, fill: low },
      clip(sleeve(c, l.paw, fore ? 4.6 : 7.4, 2.4, 3, 24), toe),
      clip(place(fore ? FORE_PAD : HIND_PAD, c, l.paw), N.pad),
      stroke(place(fore ? FORE_TOES : HIND_TOES, c, l.paw), N.line, 0.75),
    ] },
  ]
}

// ───────────────────────────── tail
const TAIL: readonly (readonly [number, number, number])[] = [[51, 58, 5.8], [41.4, 61.6, 5.3], [32.6, 62.4, 5], [24.2, 59.6, 5], [17.4, 54.2, 5.1], [12.4, 47, 5.2], [9.6, 39.2, 5], [9.2, 32, 4.2]]
export const TAIL_PARTS = TAIL.length - 1
const tailIds = TAIL.slice(1).map((_, i) => i)
const joint = (i: number): Pt => [TAIL[i]![0], TAIL[i]![1]]
const along = (i: number) => {
  const [[ax, ay], [bx, by, r]] = [TAIL[i]!, TAIL[i + 1]!]
  const d = Math.hypot(bx - ax, by - ay)
  return { dir: [(bx - ax) / d, (by - ay) / d] as Pt, r, at: (k: number, w: number): Pt => [ax + (bx - ax) * k - ((by - ay) / d) * w, ay + (by - ay) * k + ((bx - ax) / d) * w] }
}
const xy = ([x, y]: Pt) => `${x.toFixed(2)} ${y.toFixed(2)}`
/** Across tail piece `i`: everything behind the point `t` along it, ending in locks that lie toward the tip. */
const across = (i: number, t: number, back: number, len: number) => {
  const { dir, r, at } = along(i)
  const w = r + 1.4
  return `M${xy(at(t - back, w))} L${xy(at(t, w))} ${fur([at(t, w), at(t + 0.12, 0), at(t, -w)], 5, dir, len, i)} L${xy(at(t - back, -w))} Z`
}
/** Loose fur along the tail: `side` is which edge. */
const brush = (i: number, side: 1 | -1) => {
  const { r, at } = along(i)
  return tuft(`brush${i}`, `tail${i}`, joint(i), i > 4 ? N.dark : N.ghost, { guide: [at(0, side * (r - 0.3)), at(1, side * (r - 0.3))], root: [at(0, 0), at(1, 0)], n: 2, out: 1.9, side })
}
const BRUSHES = [brush(1, -1), brush(4, 1), brush(5, -1)]
const tailLine: RigPart[] = tailIds.map((i) => ({ id: `tail${i}`, parent: i ? `tail${i - 1}` : 'hips', pivot: joint(i), layers: [outline(tube(TAIL, i))] }))
const tailFill: RigPart[] = tailIds.map((i) => {
  const tone = i > 4 ? N.dark : N.ghost
  return {
    id: `tail${i}.fill`, parent: `tail${i}`, pivot: joint(i), clip: tube(TAIL, i), layers: [
      { d: tube(TAIL, i), fill: tone },
      ...(i < 5 ? [clip(across(i, 0.34, 0.24, 1.4), N.dark)] : i === 5 ? [clip(across(i, 0, 1, 3.4), N.ghost)] : []),
    ],
  }
})

// ───────────────────────────── loose fur in the outline: chest, belly, haunch
const [ruff, ruffFill] = tuft('ruff', 'chest', [121, 61], N.light, { guide: [[132, 54], [130.2, 61.4], [125, 67.4], [115, 73]], root: [[130.6, 53.6], [114.6, 71.8], [124, 66.4], [128.8, 60.8]], n: 2, out: 1.7, side: -1, lift: 1.1 })
const [pouch, pouchFill] = tuft('pouch', 'hips', [82, 74], N.light, { guide: [[92, 79.8], [82, 80.8], [71, 79.2]], root: [[92, 78.6], [71, 78], [82, 79.6]], n: 3, out: 0.9, side: -1, lift: 0.7 })
const [breech, breechFill] = tuft('breech', 'legHNu', [54, 70], N.coat, { guide: [[44.4, 65], [47.4, 73.6], [53, 78], [57, 81.6]], root: [[45.6, 64.6], [57.8, 80.4], [53.8, 76.8], [48.6, 72.6]], n: 3, out: 1.8, lift: 0.8 })

const BLADE: Pt = [104, 47]
/** The light on the shoulder blade, sliding under the skin as the foreleg reaches and pulls. */
const SHOULDER = `M100.4 55.4 C102 51.4 107 49.8 111 52.4 ${fur([[111, 52.4], [113, 57.4], [110.6, 62.4], [105, 63], [100.4, 55.4]], 7, [-0.6, 0.8], 2.6, 4)} Z`
const HAUNCH = `M50 59 C53 54.6 60 53.6 65 57.4 ${fur([[65, 57.4], [66, 63], [61, 67.4], [54, 67], [50, 59]], 8, [-0.7, 0.7], 2.8, 3)} Z`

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
  ...tailLine, ...BRUSHES.map(([line]) => line),
  { id: 'hips.line', parent: 'hips', pivot: SPINE, layers: [outline(HIPS)] },
  { id: 'chest.line', parent: 'chest', pivot: SPINE, layers: [outline(CHEST)] },
  ruff, pouch,
  ...legLine(LEGS.HN), breech, ...legLine(LEGS.FN),
  ...BRUSHES.map(([, fill]) => fill),
  ...tailFill,
  { id: 'hips.fill', parent: 'hips', pivot: SPINE, clip: HIPS, layers: [skin(HIPS), ...flesh] },
  { id: 'chest.fill', parent: 'chest', pivot: SPINE, clip: CHEST, layers: [skin(FRONT), ...flesh] },
  ruffFill, pouchFill,
  ...legFill(LEGS.HN, [clip(HAUNCH, N.soft), clip(fold([70.4, 57], [75, 64], [74, 73], [67, 82], -1.6), N.ghost)]).slice(0, 1), breechFill,
  // the cape lies over thigh and shoulder
  { id: 'hips.cape', parent: 'hips', pivot: SPINE, clip: HIPS, layers: [clip(HALF, N.ghost), clip(DARK, N.dark)] },
  { id: 'chest.cape', parent: 'chest', pivot: SPINE, clip: CHEST, layers: [clip(HALF, N.ghost), clip(DARK, N.dark)] },
  { id: 'hips.rim', parent: 'hips', pivot: SPINE, clip: HIPS, layers: [rim('M80 43.4 C74 43.6 66.6 43.2 58 45.8 C51 48 45.6 52.6 43.4 59')] },
  { id: 'chest.rim', parent: 'chest', pivot: SPINE, clip: CHEST, layers: [rim('M80 43.4 C86 43.2 90 41 94 38.6 C98.6 36 101 31 106 27.6')] },
  ...legFill(LEGS.FN).slice(0, 1),
  { id: 'bladeN.skin', parent: 'chest', pivot: BLADE, window: CHEST, layers: [{ d: SHOULDER, fill: N.soft }] },
  ...overLine(LEGS.HN), ...legFill(LEGS.HN).slice(1),
]
/** Her near forearm: it passes in front of her face when she bats. */
export const front: RigPart[] = [...overLine(LEGS.FN), ...legFill(LEGS.FN).slice(1)]

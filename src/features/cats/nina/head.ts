import { dots, stroke } from '@/features/fish/svg/helpers'
import type { Pt } from '../math'
import { clip, N, outline } from './paint'
import { fur, hair, place } from './path'
import type { RigPart } from './rig'

/** The face is drawn round (0, 0), ten to one; this puts it on the body. */
const FACE: { at: Pt; k: number } = { at: [121.6, 42.2], k: 0.121 }
const f = (d: string) => place(d, FACE.at, 0, FACE.k)
const fp = (x: number, y: number): Pt => [FACE.at[0] + x * FACE.k, FACE.at[1] + y * FACE.k]

// ───────────────────────────── head
const NECK: Pt = [112, 50]
/** Wide at the cheeks, a low forehead, a small round chin; no box, no corners. */
const HEAD = f(
  'M-70 -174 C-30 -188 60 -190 104 -174 C152 -158 194 -122 214 -76 C230 -38 242 4 238 48 C233 98 198 138 152 160 C116 177 78 184 36 184 ' +
    'C-8 184 -58 178 -102 160 C-158 136 -208 104 -229 58 C-246 18 -244 -32 -227 -72 C-202 -128 -130 -162 -70 -174 Z',
)
const EAR_N = f('M-218 -50 C-246 -134 -264 -210 -258 -270 C-254 -300 -228 -310 -204 -298 C-140 -268 -78 -228 -34 -176 L-60 -100 L-160 -30 Z')
const EAR_F = f('M78 -178 C124 -230 190 -272 250 -296 C276 -306 298 -294 298 -266 C298 -202 272 -138 228 -48 L160 -40 L80 -110 Z')

/** Round and wide open, with the point of the inner corner that makes it a cat's: `s` is the side of her nose. */
const almond = ([x, y]: Pt, a: number, b: number, s: 1 | -1) => {
  const p = (u: number, v: number) => `${(x + u * a * s).toFixed(2)} ${(y + v * b).toFixed(2)}`
  return `M${p(-1, -0.08)} C${p(-1, -0.6)} ${p(-0.56, -1)} ${p(-0.02, -1)} C${p(0.52, -1)} ${p(0.94, -0.58)} ${p(0.98, -0.04)} C${p(1, 0.16)} ${p(1.03, 0.3)} ${p(1.1, 0.46)} C${p(0.94, 0.48)} ${p(0.84, 0.62)} ${p(0.7, 0.75)} C${p(0.52, 0.92)} ${p(0.28, 1)} ${p(0, 1)} C${p(-0.56, 1)} ${p(-1, 0.48)} ${p(-1, -0.08)} Z`
}
/** The upper lid: the line round the eye swells over it. */
const lash = ([x, y]: Pt, a: number, b: number, s: 1 | -1) => {
  const p = (u: number, v: number) => `${(x + u * a * s).toFixed(2)} ${(y + v * b).toFixed(2)}`
  return `M${p(-1.06, -0.1)} C${p(-1.1, -0.74)} ${p(-0.62, -1.14)} ${p(-0.02, -1.14)} C${p(0.58, -1.14)} ${p(1, -0.72)} ${p(1.05, -0.04)} C${p(0.9, -0.6)} ${p(0.5, -1)} ${p(-0.02, -1)} C${p(-0.56, -1)} ${p(-0.96, -0.6)} ${p(-1.06, -0.1)} Z`
}
const oval = (x: number, y: number, a: number, b: number) =>
  `M${x - a} ${y} C${x - a} ${y - b * 0.56} ${x - a * 0.56} ${y - b} ${x} ${y - b} C${x + a * 0.56} ${y - b} ${x + a} ${y - b * 0.56} ${x + a} ${y} C${x + a} ${y + b * 0.56} ${x + a * 0.56} ${y + b} ${x} ${y + b} C${x - a * 0.56} ${y + b} ${x - a} ${y + b * 0.56} ${x - a} ${y} Z`

/** How far above the eye the line of the shut lids waits. */
export const SHUT = 30
type Ball = { id: 'N' | 'F'; c: Pt; a: number; b: number; pupil: Pt; s: 1 | -1 }
const eye = ({ id, c, a, b, pupil: [pa, pb], s }: Ball): RigPart[] => {
  const [x, y] = c
  const shape = almond(c, a, b, s)
  const socket = almond([x, y - 0.3], a * 1.1, b * 1.17, s)
  const k = b / 5.5
  const w = (v: number) => v * k
  const arc = (h: number, to: number) => `M${x - w(12)} ${y + 1.2 + to} L${x - w(12)} ${y + 1.2} L${x - w(6.3)} ${y + 1.2} C${x - w(4.9)} ${y + 1.2 + h * 0.62} ${x - w(2.8)} ${y + 1.2 + h} ${x} ${y + 1.2 + h} C${x + w(2.8)} ${y + 1.2 + h} ${x + w(4.9)} ${y + 1.2 + h * 0.62} ${x + w(6.3)} ${y + 1.2} L${x + w(12)} ${y + 1.2} L${x + w(12)} ${y + 1.2 + to} Z`
  return [
    { id: `eye${id}`, parent: 'head', pivot: c, clip: shape, layers: [
      { d: shape, fill: N.iris },
      clip(`M${x - 12} ${y - 12} L${x + 12} ${y - 12} L${x + a} ${y - b * 0.3} C${x + a * 0.5} ${y - b * 0.78} ${x - a * 0.5} ${y - b * 0.78} ${x - a} ${y - b * 0.3} Z`, N.irisTop),
      clip(`M${x - a} ${y + b * 0.36} C${x - a * 0.5} ${y + b * 0.96} ${x + a * 0.5} ${y + b * 0.96} ${x + a} ${y + b * 0.36} L${x + 12} ${y + 12} L${x - 12} ${y + 12} Z`, N.irisLow),
      stroke(shape, N.line, 1.1),
      { d: lash(c, a, b, s), fill: N.line },
    ] },
    { id: `pupil${id}`, parent: `eye${id}`, pivot: c, window: shape, layers: [{ d: oval(x, y, pa, pb), fill: N.pupil }] },
    { id: `glint${id}`, parent: `eye${id}`, pivot: c, window: shape, layers: [{ d: `${oval(x + 2.4, y - 3.1, 2, 2.2)} ${oval(x - 2.5, y + 3, 0.95, 1)}`, fill: N.glint }] },
    // each lid is hung from the corners of the eye
    { id: `under${id}`, parent: `eye${id}`, pivot: [x, y + 1.2], window: socket, layers: [{ d: arc(w(1.1), 90), fill: N.coat, stroke: N.line, strokeWidth: 1.2 }] },
    { id: `lid${id}`, parent: `eye${id}`, pivot: [x, y + 1.2], window: socket, layers: [{ d: arc(w(-8.4), -140), fill: N.coat, stroke: N.line, strokeWidth: 1.6 }] },
    // the line that is left when they meet; it waits above, out of sight
    { id: `shut${id}`, parent: `eye${id}`, pivot: c, window: socket, layers: [
      { d: `M${x - 12} ${y - 41} L${x + 12} ${y - 41} L${x + 12} ${y - 18} L${x - 12} ${y - 18} Z`, fill: N.coat },
      stroke(`M${x - s * a * 0.9} ${y - 29.6} C${x - s * a * 0.5} ${y - 27} ${x + s * a * 0.45} ${y - 26.6} ${x + s * a * 0.94} ${y - 28.4}`, N.line, 1.5),
    ] },
  ]
}

const hairs = (pts: readonly (readonly number[])[], w: number) =>
  pts.map(([a, b, c, d, e, g, h, i]) => hair(fp(a!, b!), fp(c!, d!), fp(e!, g!), fp(h!, i!), w)).join(' ')

export const head: RigPart[] = [
  { id: 'head', parent: 'chest', pivot: NECK, layers: [outline(HEAD)] },
  // the hair that runs up into each ear turns with it
  { id: 'earN', parent: 'head', pivot: fp(-130, -120), clip: EAR_N, layers: [
    outline(EAR_N), { d: EAR_N, fill: N.coat },
    clip(f('M-198 -56 C-220 -132 -234 -198 -230 -248 C-172 -224 -118 -192 -84 -150 L-100 -40 Z'), N.ear),
    clip(f('M-231 -188 C-198 -150 -152 -138 -92 -160 L-100 -40 L-198 -56 C-210 -98 -224 -142 -231 -188 Z'), N.earDeep),
    clip(f(`M-206 -56 ${fur([[-206, -56], [-176, -112], [-126, -152], [-70, -168]], 5, [-0.2, -0.98], 44, 4)} L-60 -130 L-130 -104 L-196 -86 Z`), N.shade),
  ] },
  { id: 'earF', parent: 'head', pivot: fp(160, -120), clip: EAR_F, layers: [
    outline(EAR_F), { d: EAR_F, fill: N.coat },
    clip(f('M128 -160 C164 -204 214 -234 268 -252 C268 -202 246 -144 212 -76 L140 -60 Z'), N.ear),
    clip(f('M130 -164 C168 -136 220 -134 266 -188 C254 -148 234 -110 212 -76 L140 -60 Z'), N.earDeep),
    clip(f(`M218 -52 L200 -84 L140 -100 L104 -140 L108 -166 ${fur([[108, -166], [160, -140], [200, -104], [218, -52]], 5, [0.3, -0.95], 42, 8)} Z`), N.shade),
  ] },
  { id: 'face', parent: 'head', pivot: NECK, clip: HEAD, layers: [
    { d: HEAD, fill: N.coat },
    // the crown a step darker, coming down between the eyes in a point, combed up as on Fred
    clip(f(`M-260 -40 ${fur([[-250, -66], [-190, -84], [-120, -92], [-60, -86], [-20, -60], [14, -8]], 9, [-0.25, -0.97], 26, 3)} L26 34 L38 -8 ${fur([[38, -8], [70, -62], [110, -92], [170, -92], [240, -72]], 8, [0.25, -0.97], 26, 6)} L260 -240 L-260 -240 Z`), N.shade),
    // the light down her nose, and the pads of her whiskers and her chin
    clip(f(`M4 92 C8 62 8 34 2 6 ${fur([[2, 6], [16, -6], [38, -8], [52, 4]], 3, [0.02, -1], 22, 2)} C50 34 54 62 62 92 Z`), N.sheen),
    clip(f('M8 90 C22 83 46 83 60 90 C98 82 126 98 126 122 C126 142 104 152 84 152 C72 176 -4 176 -16 152 C-38 152 -60 142 -60 122 C-60 98 -30 82 8 90 Z'), N.light),
    dots([[-30, 108], [-22, 121], [-32, 132], [98, 108], [90, 121], [100, 132]].map(([x, y]) => [...fp(x!, y!), 0.42] as const), N.shade),
    // her jaw turns away from the light
    clip(f(`M-280 120 L-224 50 ${fur([[-224, 50], [-172, 98], [-116, 132], [-54, 162]], 7, [-0.8, -0.5], 16, 4)} L-20 220 L-280 220 Z`), N.shade),
  ] },
  ...eye({ id: 'N', c: fp(-92, 34), a: 8.7, b: 8.9, pupil: [5.5, 6.3], s: 1 }),
  ...eye({ id: 'F', c: fp(144, 32), a: 7.8, b: 8.8, pupil: [4.95, 6.25], s: -1 }),
  { id: 'brows', parent: 'head', pivot: NECK, layers: [{ d: hairs([[-120, -92, -138, -140, -168, -178, -204, -200], [-96, -96, -98, -146, -116, -188, -146, -216], [160, -94, 176, -138, 206, -174, 242, -194]], 0.55), fill: N.whisker }] },
  { id: 'nose', parent: 'head', pivot: fp(33, 98), layers: [
    { d: f('M5 86 C16 78 50 78 61 86 C63 99 46 114 33 118 C20 114 3 99 5 86 Z'), fill: N.nose, stroke: N.line, strokeWidth: 0.8 },
    stroke(f('M18 91 C26 88 40 88 48 91'), N.noseShine, 0.8),
  ] },
  { id: 'mouth', parent: 'head', pivot: fp(33, 122), layers: [
    stroke(f('M33 114 L33 124 M-6 125 C-4 141 27 143 33 124 C39 143 70 141 72 125'), N.line, 0.95),
  ] },
  { id: 'whiskN', parent: 'head', pivot: fp(-30, 122), layers: [
    { d: hairs([[-46, 112, -106, 100, -190, 104, -272, 134], [-48, 124, -108, 124, -188, 146, -250, 194], [-42, 136, -90, 150, -142, 186, -176, 238]], 0.85), fill: N.whisker },
  ] },
  { id: 'whiskF', parent: 'head', pivot: fp(94, 122), layers: [
    { d: hairs([[112, 112, 166, 98, 238, 100, 308, 128], [114, 124, 172, 122, 240, 142, 296, 186], [108, 136, 152, 148, 198, 182, 226, 232]], 0.85), fill: N.whisker },
  ] },
]

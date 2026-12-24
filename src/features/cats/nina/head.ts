import { dots, stroke } from '@/features/fish/svg/helpers'
import type { Pt } from '../math'
import { clip, N, outline } from './paint'
import { fur, hair, place } from './path'
import type { RigPart } from './rig'

/** The face was traced from her photo, round (0, 0), ten to one; this puts it on the body. */
const FACE: { at: Pt; k: number } = { at: [126.2, 38.8], k: 0.104 }
const f = (d: string) => place(d, FACE.at, 0, FACE.k)
const fp = (x: number, y: number): Pt => [FACE.at[0] + x * FACE.k, FACE.at[1] + y * FACE.k]

// ───────────────────────────── head
const NECK: Pt = [116, 48]
/** Widest at the eyes, then a clean wedge down to a small square chin. */
const HEAD = f(
  'M-78 -176 C-40 -190 50 -191 86 -174 C130 -158 172 -120 190 -74 C204 -36 206 2 195 44 C182 90 150 122 114 146 C98 160 88 178 66 188 ' +
    'C44 197 -4 197 -28 187 C-48 178 -62 164 -88 152 C-138 130 -180 98 -197 50 C-211 8 -210 -42 -196 -84 C-176 -130 -126 -162 -78 -176 Z',
)
const EAR_N = f('M-192 -76 C-212 -146 -228 -218 -221 -276 C-217 -300 -199 -307 -182 -297 C-134 -268 -92 -226 -58 -178 L-60 -100 L-140 -40 Z')
const EAR_F = f('M70 -178 C106 -228 160 -266 214 -287 C235 -294 250 -283 250 -260 C250 -190 230 -118 194 -52 L140 -40 L70 -110 Z')

/** Round and wide open under a flatter upper lid, the outer corner a little higher, the inner one a dark point toward her nose. */
const almond = ([x, y]: Pt, a: number, b: number, s: 1 | -1) => {
  const [c, z] = [Math.cos(0.12), Math.sin(0.12) * s]
  const p = (u: number, v: number) => { const [px, py] = [u * a * s, v * b]; return `${(x + px * c - py * z).toFixed(2)} ${(y + px * z + py * c).toFixed(2)}` }
  return `M${p(-1.02, -0.14)} C${p(-0.96, -0.62)} ${p(-0.56, -0.96)} ${p(-0.04, -0.96)} C${p(0.44, -0.96)} ${p(0.82, -0.62)} ${p(0.97, -0.14)} C${p(1.04, 0.08)} ${p(1.1, 0.24)} ${p(1.22, 0.4)} C${p(1.02, 0.48)} ${p(0.9, 0.62)} ${p(0.72, 0.76)} C${p(0.5, 0.94)} ${p(0.26, 1)} ${p(0, 1)} C${p(-0.56, 1)} ${p(-1.04, 0.44)} ${p(-1.02, -0.14)} Z`
}
/** The upper lid: the line round the eye swells over it. */
const lash = ([x, y]: Pt, a: number, b: number, s: 1 | -1) => {
  const [k, z] = [Math.cos(0.12), Math.sin(0.12) * s]
  const p = (u: number, v: number) => { const [px, py] = [u * a * s, v * b]; return `${(x + px * k - py * z).toFixed(2)} ${(y + px * z + py * k).toFixed(2)}` }
  return `M${p(-1.08, -0.16)} C${p(-1.06, -0.76)} ${p(-0.62, -1.13)} ${p(-0.04, -1.13)} C${p(0.52, -1.13)} ${p(0.92, -0.72)} ${p(1.06, -0.06)} C${p(0.84, -0.62)} ${p(0.44, -0.96)} ${p(-0.04, -0.96)} C${p(-0.56, -0.96)} ${p(-0.96, -0.62)} ${p(-1.08, -0.16)} Z`
}
const oval = (x: number, y: number, a: number, b: number) =>
  `M${x - a} ${y} C${x - a} ${y - b * 0.56} ${x - a * 0.56} ${y - b} ${x} ${y - b} C${x + a * 0.56} ${y - b} ${x + a} ${y - b * 0.56} ${x + a} ${y} C${x + a} ${y + b * 0.56} ${x + a * 0.56} ${y + b} ${x} ${y + b} C${x - a * 0.56} ${y + b} ${x - a} ${y + b * 0.56} ${x - a} ${y} Z`

/** How far above the eye the line of the shut lids waits. */
export const SHUT = 30
type Ball = { id: 'N' | 'F'; c: Pt; a: number; b: number; pupil: Pt; s: 1 | -1 }
const eye = ({ id, c, a, b, pupil: [pa, pb], s }: Ball): RigPart[] => {
  const [x, y] = c
  const shape = almond(c, a, b, s)
  const socket = almond([x, y - 0.5], a * 1.16, b * 1.2, s)
  const k = b / 5.5
  const w = (v: number) => v * k
  const arc = (h: number, to: number) => `M${x - w(12)} ${y + 1.2 + to} L${x - w(12)} ${y + 1.2} L${x - w(6.3)} ${y + 1.2} C${x - w(4.9)} ${y + 1.2 + h * 0.62} ${x - w(2.8)} ${y + 1.2 + h} ${x} ${y + 1.2 + h} C${x + w(2.8)} ${y + 1.2 + h} ${x + w(4.9)} ${y + 1.2 + h * 0.62} ${x + w(6.3)} ${y + 1.2} L${x + w(12)} ${y + 1.2} L${x + w(12)} ${y + 1.2 + to} Z`
  return [
    { id: `eye${id}`, parent: 'head', pivot: c, clip: shape, layers: [
      { d: shape, fill: N.iris },
      clip(`M${x - 12} ${y - 12} L${x + 12} ${y - 12} L${x + a} ${y - b * 0.3} C${x + a * 0.5} ${y - b * 0.78} ${x - a * 0.5} ${y - b * 0.78} ${x - a} ${y - b * 0.3} Z`, N.irisTop),
      clip(`M${x - a} ${y + b * 0.36} C${x - a * 0.5} ${y + b * 0.96} ${x + a * 0.5} ${y + b * 0.96} ${x + a} ${y + b * 0.36} L${x + 12} ${y + 12} L${x - 12} ${y + 12} Z`, N.irisLow),
      stroke(shape, N.line, 0.9),
      { d: lash(c, a, b, s), fill: N.line },
    ] },
    { id: `pupil${id}`, parent: `eye${id}`, pivot: c, window: shape, layers: [{ d: oval(x, y, pa, pb), fill: N.pupil }] },
    { id: `glint${id}`, parent: `eye${id}`, pivot: c, window: shape, layers: [{ d: oval(x + 1.5, y - 1.9, 1.1, 1.2), fill: N.glint }] },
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
    clip(f('M-178 -76 C-196 -140 -204 -204 -198 -254 C-152 -226 -112 -190 -82 -148 L-96 -40 Z'), N.ear),
    clip(f('M-202 -190 C-178 -150 -140 -136 -90 -160 L-96 -40 L-178 -76 C-190 -116 -198 -152 -202 -190 Z'), N.earDeep),
    clip(f(`M-184 -74 ${fur([[-184, -74], [-162, -118], [-120, -148], [-72, -160]], 5, [-0.2, -0.98], 38, 4)} L-60 -126 L-120 -104 L-178 -90 Z`), N.shade),
  ] },
  { id: 'earF', parent: 'head', pivot: fp(160, -120), clip: EAR_F, layers: [
    outline(EAR_F), { d: EAR_F, fill: N.coat },
    clip(f('M108 -162 C142 -206 184 -234 228 -250 C228 -196 212 -134 184 -72 L130 -50 Z'), N.ear),
    clip(f('M112 -166 C146 -138 188 -140 224 -184 C216 -146 202 -108 184 -72 L130 -50 Z'), N.earDeep),
    clip(f(`M190 -60 L176 -90 L124 -102 L90 -136 L92 -156 ${fur([[92, -156], [136, -134], [168, -104], [190, -60]], 5, [0.3, -0.95], 36, 8)} Z`), N.shade),
  ] },
  { id: 'face', parent: 'head', pivot: NECK, clip: HEAD, layers: [
    { d: HEAD, fill: N.coat },
    // the crown a step darker, coming down between the eyes in a point, combed up as on Fred
    clip(f(`M-240 -52 ${fur([[-230, -70], [-170, -82], [-110, -88], [-60, -78], [-22, -48], [6, 6]], 9, [-0.25, -0.97], 24, 3)} L14 44 L24 6 ${fur([[24, 6], [50, -48], [88, -80], [140, -86], [220, -66]], 8, [0.25, -0.97], 24, 6)} L240 -240 L-240 -240 Z`), N.shade),
    // the light down the long bridge of her nose, and the pads of her whiskers and her chin
    clip(f(`M-14 108 C-10 76 -14 44 -24 8 ${fur([[-24, 8], [-8, -4], [16, 24], [38, -4], [54, 8]], 4, [0.02, -1], 20, 2)} C44 44 40 76 44 108 Z`), N.sheen),
    clip(f(`M-10 108 C2 100 28 100 40 108 C74 98 108 110 110 134 ${fur([[110, 134], [102, 160], [84, 176], [78, 206]], 4, [0.95, 0.2], 12, 5)} L-40 206 ${fur([[-40, 206], [-46, 178], [-66, 160], [-78, 134]], 4, [-0.95, 0.2], 12, 3)} C-76 110 -44 98 -10 108 Z`), N.light),
    dots([[-34, 124], [-24, 136], [-32, 150], [-50, 136], [64, 124], [54, 136], [62, 150], [80, 136]].map(([x, y]) => [...fp(x!, y!), 0.38] as const), N.shade),
    // her cheekbone, and the jaw that turns away from the light under it
    clip(f(`M-280 120 L-204 20 ${fur([[-204, 20], [-166, 74], [-120, 112], [-70, 150]], 7, [-0.8, -0.5], 15, 4)} L-60 220 L-280 220 Z`), N.shade),
    clip(f(`M280 120 L200 20 ${fur([[200, 20], [174, 72], [140, 112]], 4, [0.8, -0.5], 11, 4)} L120 170 L280 220 Z`), N.shade),
  ] },
  ...eye({ id: 'N', c: fp(-84, 14), a: 5.5, b: 5.4, pupil: [2.85, 3.6], s: 1 }),
  ...eye({ id: 'F', c: fp(104, 13), a: 5.1, b: 5.35, pupil: [2.65, 3.55], s: -1 }),
  { id: 'brows', parent: 'head', pivot: NECK, layers: [{ d: hairs([[-112, -80, -128, -126, -156, -164, -190, -186], [-90, -84, -92, -132, -108, -172, -136, -198], [124, -82, 140, -124, 168, -158, 202, -178]], 0.5), fill: N.whisker }] },
  { id: 'nose', parent: 'head', pivot: fp(15, 118), layers: [
    { d: f('M-14 106 C-4 97 34 97 44 106 C46 118 28 133 15 137 C2 133 -16 118 -14 106 Z'), fill: N.nose, stroke: N.line, strokeWidth: 0.75 },
    stroke(f('M-1 110 C6 107 24 107 31 110'), N.noseShine, 0.75),
  ] },
  { id: 'mouth', parent: 'head', pivot: fp(15, 142), layers: [
    stroke(f('M15 137 L15 151 M-26 165 C-12 166 8 164 15 151 C22 164 42 166 56 165'), N.line, 0.85),
  ] },
  { id: 'whiskN', parent: 'head', pivot: fp(-50, 138), layers: [
    { d: hairs([[-46, 124, -104, 96, -182, 92, -262, 116], [-54, 138, -112, 126, -190, 140, -260, 186], [-46, 152, -96, 160, -150, 194, -188, 248]], 0.75), fill: N.whisker },
  ] },
  { id: 'whiskF', parent: 'head', pivot: fp(80, 138), layers: [
    { d: hairs([[76, 124, 130, 94, 202, 88, 276, 110], [84, 138, 140, 124, 210, 136, 274, 180], [76, 152, 122, 160, 172, 192, 204, 244]], 0.75), fill: N.whisker },
  ] },
]

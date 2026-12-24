import { dots, stroke } from '@/features/fish/svg/helpers'
import { clip, clipLine, N, outline } from './paint'
import type { Pt } from '../math'
import { fur, hair, place } from './path'
import type { RigPart } from './rig'

/** The face was traced from the photo in its own pixels; this puts it on the body. */
const FACE: { at: Pt; k: number } = { at: [127, 37.5], k: 0.06 }
const f = (d: string) => place(d, [FACE.at[0] - 480 * FACE.k, FACE.at[1] - 570 * FACE.k], 0, FACE.k)
const fp = (x: number, y: number): Pt => [FACE.at[0] + (x - 480) * FACE.k, FACE.at[1] + (y - 570) * FACE.k]

// ───────────────────────────── head
const NECK: Pt = [116, 48]
/** Full cheeks with two soft breaks of fur each side, a short round chin. */
const HEAD = f(
  'M372 238 C430 214 560 214 634 242 C690 330 790 420 850 446 C866 520 870 600 860 672 C863 700 870 728 880 752 C864 751 850 746 838 736 C837 762 834 786 828 808 C814 808 802 810 790 818 C752 852 700 884 652 908 C622 936 578 946 542 946 C500 946 462 938 436 914 C404 904 372 892 336 874 C288 857 242 838 206 810 C194 819 181 825 166 828 C170 806 171 786 164 766 C150 774 136 779 120 779 C126 748 126 714 116 680 C102 600 100 510 110 412 C190 408 320 330 372 238 Z',
)
// The mask of plain coat: her fur is combed up the forehead and back over the cheeks, so every lock points that way.
const STRIPE_N = 'C446 400 462 440 474 484 L482 478 C490 520 500 556 512 588 L518 580 C526 604 532 622 538 640'
const STRIPE_F = 'C544 622 550 604 558 580 L564 588 C576 556 586 520 594 478 L602 484 C612 440 624 400 628 322'
const MASK = f(
  `M130 476 ${fur([[130, 476], [200, 456], [290, 448], [390, 430]], 7, [-0.5, -0.86], 26, 3)} C414 408 430 370 436 322 ${STRIPE_N} ${STRIPE_F} C632 370 648 410 672 430 ` +
    `${fur([[672, 432], [760, 444], [850, 472]], 5, [0.5, -0.86], 24, 7)} ${fur([[850, 472], [842, 590], [818, 706], [756, 806]], 6, [0.8, 0.6], 20, 4)} L746 900 L366 900 L366 846 ` +
    `${fur([[366, 846], [262, 780], [180, 680], [144, 570], [126, 476]], 8, [-0.8, 0.6], 26, 5)} Z`,
)
const CAP = f('M60 200 L900 200 L900 486 L560 660 L520 660 L60 484 Z')
/** Nearly gone: she is a solid grey, the tabby is only a ghost. */
const TABBY = f('M470 200 C474 300 484 360 500 420 C500 350 492 290 494 200 Z M528 200 C528 300 532 380 538 460 C546 380 550 300 550 200 Z M586 200 C588 290 580 350 570 410 C588 350 604 290 610 200 Z M388 230 C404 280 410 330 408 380 C424 330 424 280 412 224 Z M660 230 C646 290 648 340 654 384 C638 330 636 280 642 224 Z')
const EAR_N = f('M114 452 C96 330 69 170 77 70 C82 26 110 12 142 27 C212 62 302 160 356 246 L420 380 L220 520 Z')
const EAR_F = f('M560 380 L630 248 C690 180 790 100 862 78 C912 66 938 92 935 142 C930 230 892 340 846 452 L720 520 Z')

const EYE_N = f('M260 574 C259 522 298 484 350 484 C402 484 436 524 444 582 C440 640 398 670 350 669 C298 667 261 626 260 574 Z')
const EYE_F = f('M592 582 C600 526 634 487 678 487 C724 488 754 527 753 576 C751 626 717 666 674 667 C632 667 596 638 592 582 Z')

/** How far above the eye the line of the shut lids waits. */
export const SHUT = 30
const eye = (id: string, shape: string, corner: string, c: Pt, rx: number): RigPart[] => {
  const [x, y] = c
  const socket = place(shape, [x * -0.16, y * -0.16], 0, 1.16)
  const oval = (w: number, h: number) =>
    `M${x - w} ${y} C${x - w} ${y - h * 0.56} ${x - w * 0.56} ${y - h} ${x} ${y - h} C${x + w * 0.56} ${y - h} ${x + w} ${y - h * 0.56} ${x + w} ${y} C${x + w} ${y + h * 0.56} ${x + w * 0.56} ${y + h} ${x} ${y + h} C${x - w * 0.56} ${y + h} ${x - w} ${y + h * 0.56} ${x - w} ${y} Z`
  const arc = (h: number, to: number) => `M${x - 12} ${y + 1.2 + to} L${x - 12} ${y + 1.2} L${x - 6.3} ${y + 1.2} C${x - 4.9} ${y + 1.2 + h * 0.62} ${x - 2.8} ${y + 1.2 + h} ${x} ${y + 1.2 + h} C${x + 2.8} ${y + 1.2 + h} ${x + 4.9} ${y + 1.2 + h * 0.62} ${x + 6.3} ${y + 1.2} L${x + 12} ${y + 1.2} L${x + 12} ${y + 1.2 + to} Z`
  return [
    { id: `eye${id}`, parent: 'head', pivot: c, clip: shape, layers: [{ d: corner, fill: N.line }, { d: shape, fill: N.iris }, clipLine(shape, N.irisRim, 2), stroke(shape, N.line, 1.1), ] },
    { id: `pupil${id}`, parent: `eye${id}`, pivot: c, window: shape, layers: [{ d: oval(rx, rx * 1.26), fill: N.pupil }] },
    { id: `glint${id}`, parent: `eye${id}`, pivot: c, window: shape, layers: [dots([[x + 1.6, y - 2, 1.1], [x - 1.5, y + 2.2, 0.5]], N.glint)] },
    // each lid is hung from the corners of the eye; the lower one rises with a bulge, so half shut she smiles
    { id: `under${id}`, parent: `eye${id}`, pivot: [x, y + 1.2], window: socket, layers: [{ d: arc(-1.35, 90), fill: N.coat, stroke: N.line, strokeWidth: 1.2 }] },
    { id: `lid${id}`, parent: `eye${id}`, pivot: [x, y + 1.2], window: socket, layers: [{ d: arc(-8.4, -140), fill: N.coat, stroke: N.line, strokeWidth: 1.6 }] },
    // the line that is left when they meet; it waits above, out of sight
    { id: `shut${id}`, parent: `eye${id}`, pivot: c, window: socket, layers: [{ d: `M${x - 9} ${y - 40} L${x + 9} ${y - 40} L${x + 9} ${y - 26} L${x - 9} ${y - 26} Z M${x - 9} ${y - 26} L${x + 9} ${y - 26} L${x + 9} ${y - 14} L${x - 9} ${y - 14} Z`, fill: N.coat }, stroke(`M${x - 5.6} ${y - 28.6} C${x - 2.6} ${y - 30.8} ${x + 2.6} ${y - 30.8} ${x + 5.6} ${y - 28.6}`, N.line, 1.35)] },
  ]
}

const hairs = (pts: readonly (readonly number[])[], w: number) =>
  pts.map(([a, b, c, d, e, g, h, i]) => hair(fp(a!, b!), fp(c!, d!), fp(e!, g!), fp(h!, i!), w)).join(' ')
const follicles = (pts: readonly Pt[]) => dots(pts.map(([x, y]) => [...fp(x, y), 0.4] as const), N.deep)

export const head: RigPart[] = [
  { id: 'head', parent: 'chest', pivot: NECK, layers: [outline(HEAD)] },
  { id: 'earN', parent: 'head', pivot: fp(220, 400), clip: EAR_N, layers: [
    outline(EAR_N), { d: EAR_N, fill: N.coat },
    clip(f('M128 470 C112 320 96 170 104 100 C108 68 126 60 148 72 C202 106 268 186 310 268 L300 480 Z'), N.ear),
    clip(f('M100 200 C130 236 170 262 214 262 C246 262 270 240 288 226 L340 300 L300 480 L112 480 Z'), N.earMid),
    clip(f('M100 290 C124 330 168 344 204 334 C240 324 262 300 296 262 L360 300 L300 480 L112 480 Z'), N.earDeep),
    { d: hairs([[330, 300, 270, 250, 210, 200, 150, 176], [322, 316, 262, 268, 190, 236, 122, 232], [306, 336, 250, 300, 190, 282, 128, 290], [280, 360, 236, 336, 190, 330, 142, 344]], 0.9), fill: N.light },
  ] },
  { id: 'earF', parent: 'head', pivot: fp(740, 400), clip: EAR_F, layers: [
    outline(EAR_F), { d: EAR_F, fill: N.coat },
    clip(f('M664 280 C730 200 812 138 866 114 C896 104 908 120 905 154 C898 246 872 340 836 440 L700 460 Z'), N.ear),
    clip(f('M680 244 C716 270 756 282 800 268 C840 256 874 230 900 204 L870 480 L640 470 Z'), N.earMid),
    clip(f('M650 270 C700 320 750 346 800 338 C836 332 862 310 886 280 L850 480 L640 470 Z'), N.earDeep),
    { d: hairs([[668, 312, 724, 262, 790, 222, 862, 200], [684, 330, 744, 288, 810, 262, 878, 262], [706, 352, 760, 320, 816, 304, 872, 316]], 0.9), fill: N.light },
  ] },
  { id: 'face', parent: 'head', pivot: NECK, clip: HEAD, layers: [
    { d: HEAD, fill: N.light },
    clip(CAP, N.ghost),
    clip(TABBY, N.dark),
    clip(MASK, N.coat),
    // silver where light catches her: a pale Y from the brows down the bridge of the nose, the whisker pads and chin
    clip(f(`M474 792 C478 690 472 610 456 560 C436 500 428 420 436 322 ${STRIPE_N} ${STRIPE_F} C640 420 632 500 612 560 C596 610 598 690 602 792 Z`), N.muzzle),
    clip(f(`M536 800 C504 772 446 766 412 788 ${fur([[412, 788], [388, 824], [398, 868], [436, 898]], 4, [-0.9, 0.3], 26, 3)} C446 940 500 964 545 964 C592 964 626 936 638 898 ${fur([[638, 898], [676, 868], [688, 826], [668, 788]], 4, [0.9, 0.3], 22, 5)} C630 768 566 774 536 800 Z`), N.muzzle),
    // the silver thumbprint just above her nose
    clip(f(`M481 792 C471 752 478 714 496 696 ${fur([[496, 696], [516, 682], [538, 678], [560, 682], [580, 696]], 4, [0, -1], 11, 2)} C598 714 605 752 595 792 Z`), N.silver),
    // hair running up into the ears
    { d: f(`M112 432 L110 418 ${fur([[110, 418], [190, 402], [270, 360], [330, 306], [366, 252]], 7, [-0.42, -0.9], 40, 4)} L390 280 C340 350 260 410 112 432 Z M850 456 C770 430 690 360 640 280 L640 256 ${fur([[640, 256], [676, 310], [736, 368], [800, 420], [848, 448]], 7, [0.42, -0.9], 36, 8)} Z`), fill: N.ghost },
  ] },
  ...eye('N', EYE_N, f('M430 530 C446 562 450 598 464 640 C450 634 436 636 418 648 Z'), fp(354, 577), 2.85),
  ...eye('F', EYE_F, f('M606 534 C592 564 588 600 575 640 C588 634 602 636 620 648 Z'), fp(674, 577), 2.65),
  { id: 'brows', parent: 'head', pivot: NECK, layers: [{ d: hairs([[318, 448, 286, 380, 250, 300, 232, 190], [350, 440, 338, 370, 322, 290, 318, 214], [704, 448, 736, 380, 776, 312, 806, 230]], 0.5), fill: N.silver }] },
  { id: 'nose', parent: 'head', pivot: fp(536, 800), layers: [
    { d: f('M472 786 C486 774 588 774 602 786 C602 806 566 840 536 846 C506 840 470 806 472 786 Z'), fill: N.nose, stroke: N.line, strokeWidth: 0.9 },
    { d: f('M490 802 C502 798 516 806 519 822 C506 824 494 816 490 802 Z M584 802 C572 798 558 806 555 822 C568 824 580 816 584 802 Z'), fill: N.line },
  ] },
  { id: 'mouth', parent: 'head', pivot: fp(536, 860), layers: [
    stroke(f('M536 846 L536 874 C520 891 490 900 448 896 M536 874 C552 892 582 902 620 900'), N.line, 0.85),
  ] },
  { id: 'whiskN', parent: 'head', pivot: fp(430, 830), layers: [
    follicles([[448, 806], [414, 818], [452, 838], [420, 850], [462, 866]]),
    { d: hairs([[396, 806, 300, 764, 160, 760, 30, 812], [388, 832, 280, 812, 120, 836, 6, 906], [404, 858, 310, 862, 190, 900, 96, 990], [420, 874, 360, 890, 290, 930, 236, 1000]], 0.75), fill: N.whisker },
  ] },
  { id: 'whiskF', parent: 'head', pivot: fp(640, 830), layers: [
    follicles([[620, 804], [650, 814], [616, 836], [648, 848], [608, 864]]),
    { d: hairs([[668, 804, 750, 762, 880, 756, 984, 800], [676, 830, 770, 808, 890, 826, 996, 888], [662, 856, 740, 858, 850, 894, 926, 970]], 0.75), fill: N.whisker },
  ] },
]

// The wood of the river: the great sumaúma with its buttress roots, the fallen log, the mangrove at the mouth.
import { band, curve, dice, fill, shape, Sheet, stroke, type P, type Tone, type W } from './kit'
import { MOSS, WOOD } from './palette'

/** Moss as cushions along a line: one lumpy silhouette, darker below, a few lit heads. */
export function moss(line: readonly W[], seed = 1, c: Tone = MOSS): string {
  const r = dice(seed)
  const heads = line.flatMap(([x, y, w], i): [number, number, number][] => {
    const next = line[i + 1]
    if (!next) return []
    const n = Math.max(1, Math.round(Math.hypot(next[0] - x, next[1] - y) / 6))
    return Array.from({ length: n }, (_, j) => {
      const t = j / n
      return [x + (next[0] - x) * t + (r() - 0.5) * 3, y + (next[1] - y) * t + (r() - 0.5) * 3, (w + (next[2] - w) * t) * (0.7 + r() * 0.6)]
    })
  })
  const dots = (k: number, add: number, f: string, dx = 0, dy = 0) => fill(heads.map(([x, y, q]) => {
    const R = Math.max(0.6, q * k + add)
    return `M${(x + dx * q - R).toFixed(1)} ${(y + dy * q).toFixed(1)}a${R.toFixed(1)} ${R.toFixed(1)} 0 1 0 ${(R * 2).toFixed(1)} 0a${R.toFixed(1)} ${R.toFixed(1)} 0 1 0 ${(-R * 2).toFixed(1)} 0`
  }).join(''), f)
  return dots(1, 1, c.line) + dots(1, 0, c.shade) + dots(0.72, 0, c.base, -0.12, -0.22) + dots(0.26, 0, c.light, -0.34, -0.44)
}

export const SUMAUMA = { width: 400, height: 900 }
/** The great tree of the flooded forest: a trunk that opens into curtains of root. Light comes from the clearing on its right. */
export function sumauma(): string {
  const s = new Sheet(SUMAUMA), c = WOOD
  const rim: P[] = [[132, -10], [128, 160], [134, 330], [142, 470], [158, 580], [188, 676], [238, 748], [300, 796], [352, 818], [392, 836]]
  const foot: P[] = [[392, 836], [346, 848], [296, 850], [262, 856], [234, 870], [198, 888], [166, 896], [140, 886], [108, 872], [62, 876], [24, 890], [-20, 886]]
  const body = `${curve(rim)}${curve(foot).replace('M', 'L')}L-20 -10Z`
  // ridge: the crest of a curtain; hollow: where the next one starts
  const ridge1: P[] = [[131, 290], [110, 400], [112, 510], [126, 616], [160, 712], [216, 780], [286, 818], [384, 838]]
  const hollow1: P[] = [[131, 290], [98, 430], [88, 560], [94, 670], [116, 752], [170, 812], [262, 858]]
  const ridge2: P[] = [[72, 340], [58, 460], [58, 570], [62, 690], [80, 786], [114, 850], [166, 896]]
  const hollow2: P[] = [[72, 340], [44, 480], [30, 600], [24, 710], [32, 806], [58, 850], [108, 876]]
  const between = (a: readonly P[], b: readonly P[]) => `${curve(a)}L${curve([...b].reverse()).slice(1)}Z`
  const bark = ([
    [[24, 20], [20, 160], [28, 300]], [[52, 60], [48, 200], [54, 360]], [[80, -10], [78, 110], [84, 250]], [[104, 90], [100, 220], [106, 350]],
    [[118, 20], [115, 90], [117, 150]], [[8, 240], [4, 380], [10, 520]],
    [[132, 520], [146, 610], [178, 700], [226, 762]], [[150, 640], [176, 704], [220, 754], [270, 792]], [[74, 560], [78, 680], [96, 780]], [[44, 560], [44, 700], [50, 830]],
  ] as P[][]).map(curve).join('')
  const lichen = ([[[92, 150], [108, 144], [116, 162], [110, 190], [96, 182]], [[40, 250], [58, 246], [64, 270], [52, 292], [38, 280]], [[108, 268], [122, 262], [128, 284], [116, 300]], [[142, 566], [152, 572], [156, 596], [146, 594]]] as P[][]).map(shape).join('')
  const inside =
    fill(between(ridge1, rim.slice(2)), c.light, ' opacity=".55"') +
    fill(between(ridge1, hollow1), c.shade) + fill(between(ridge2, hollow2), c.shade) +
    fill(between(hollow2, [[-20, 440], [-20, 700], [-20, 910]]), c.base) +
    fill(lichen, '#7E8A6C', ' opacity=".5"') + stroke(bark, c.shade, 1.4) +
    stroke(curve(ridge1), c.light, 2) + stroke(curve(ridge2), c.light, 1.6) +
    stroke(curve(hollow1.slice(1)), c.line, 1.2) + stroke(curve(hollow2.slice(1)), c.line, 1)
  const liana = [[150, -10, 6], [170, 130, 5], [160, 290, 6], [128, 420, 5], [96, 540, 5], [70, 640, 4]] as W[]
  const vine = s.piece(band(liana), { base: '#4A5236', line: c.line }, fill(band(liana, 0.1, 1), '#343C2B'), 1)
  const green = moss([[190, 680, 4], [204, 704, 8], [222, 726, 10], [244, 748, 5]], 4) + moss([[284, 787, 3], [300, 796, 6], [318, 804, 6], [330, 809, 3]], 14) + moss([[78, 782, 4], [88, 810, 8], [102, 836, 5]], 9)
  const shadow = fill(shape([[60, 880], [200, 868], [300, 838], [400, 832], [398, 846], [330, 864], [260, 884], [190, 904], [60, 904]]), '#0E1F22', ' opacity=".5"')
  return s.svg(s.veil(shadow + s.piece(body, c, inside, 1.4) + vine + green, [0, 0], [90, 0.5], [230, 0.74], [520, 1]))
}

export const TRONCO = { width: 350, height: 190 }
/** A fallen log, hollow at the near end: somewhere for a cascudo to live. */
export function tronco(): string {
  const s = new Sheet(TRONCO), c = WOOD
  const body = shape([[40, 98], [90, 88], [150, 84], [206, 72], [262, 64], [300, 58, 1], [312, 66, 1], [306, 73, 1], [326, 80, 1], [310, 90, 1], [318, 101, 1], [298, 108, 1], [250, 122], [180, 142], [110, 156], [48, 160], [30, 132]])
  const branch: W[] = [[214, 82, 24], [226, 56, 17], [246, 32, 12], [274, 14, 7]]
  const twig: W[] = [[238, 42, 7], [236, 24, 5], [242, 8, 3]]
  const inside =
    fill(shape([[20, 134], [90, 132], [170, 118], [250, 98], [330, 88], [340, 130], [180, 190], [20, 180]]), c.shade) +
    fill(shape([[50, 102], [120, 91], [200, 80], [290, 62], [292, 68], [206, 88], [120, 99], [52, 108]]), c.light) +
    stroke(curve([[66, 118], [120, 112], [178, 102]]) + curve([[200, 100], [248, 88], [296, 80]]) + curve([[74, 144], [130, 138], [196, 124]]) + curve([[222, 114], [262, 104], [300, 96]]) + curve([[96, 126], [134, 122], [160, 118]]), c.line, 1, ' opacity=".6"') +
    fill(shape([[268, 72], [330, 60], [330, 110], [282, 108], [276, 92]]), c.cut, ' opacity=".35"')
  const mouth = shape([[40, 98], [54, 108], [58, 130], [50, 152], [38, 161], [26, 150], [22, 128], [28, 106]])
  const hollow = shape([[40, 107], [50, 116], [52, 131], [46, 147], [37, 152], [30, 144], [28, 127], [32, 113]])
  const shadow = fill('M8 166C60 150 260 128 338 116C350 128 300 150 220 164C140 178 40 184 8 166Z', '#0E1F22', ' opacity=".5"')
  return s.svg(shadow + s.piece(band(twig), c, '', 1) + s.piece(band(branch), c, fill(band(branch, 0, 1), c.shade) + fill(band(branch, -1, -0.6), c.light), 1.2) +
    s.piece(body, c, inside, 1.4) + s.piece(mouth, { base: c.cut, line: c.line }, '', 1.2) + fill(hollow, '#10191A') +
    stroke(curve([[33, 104], [25, 126], [30, 150]]), c.ring, 1) +
    moss([[84, 88, 4], [112, 84, 8], [146, 80, 9], [176, 76, 6], [196, 74, 3]], 5) + moss([[262, 62, 3], [278, 58, 5], [292, 58, 3]], 8))
}

export const MANGUE = { width: 430, height: 900 }
/** A mangrove on its stilts, where the river turns into the sea. */
export function mangue(): string {
  const s = new Sheet(MANGUE), c = WOOD
  const far: W[][] = [[[250, 290, 12], [196, 330, 11], [130, 520, 10], [96, 826, 9]], [[262, 280, 11], [318, 330, 11], [352, 520, 9], [344, 826, 8]], [[260, 392, 9], [226, 540, 8], [198, 826, 8]]]
  const roots: W[][] = [
    [[96, 392, 9], [60, 540, 10], [54, 700, 10], [66, 868, 12]],
    [[250, 168, 24], [178, 204, 21], [110, 340, 18], [56, 560, 16], [16, 874, 19]],
    [[254, 262, 21], [214, 312, 18], [176, 470, 16], [150, 660, 14], [146, 874, 17]],
    [[262, 206, 22], [324, 238, 19], [376, 380, 16], [396, 600, 14], [388, 868, 17]],
    [[262, 380, 16], [296, 470, 15], [318, 640, 13], [316, 872, 16]],
    [[266, -10, 48], [250, 150, 42], [256, 300, 33], [262, 430, 21], [250, 640, 16], [256, 880, 18]],
  ]
  // algae up to where the light and the tide leave them
  const green = s.fade([500, MOSS.shade, 0], [660, MOSS.shade, 0.5], [820, MOSS.shade, 0.75])
  const one = (p: W[]) => {
    const d = band(p)
    return s.piece(d, c, fill(band(p, 0.15, 1), c.shade) + fill(band(p, -0.86, -0.5), c.light) + fill(d, green), 1.2) +
      stroke(p.slice(1, -1).map(([x, y, w], i) => `M${x - w * 0.4} ${y + 20 + i * 9}q${w * 0.2} 3 ${w * 0.42} 1M${x - w * 0.1} ${y + 62 - i * 7}q${w * 0.2} 3 ${w * 0.42} 1`).join(''), c.line, 1, ' opacity=".7"')
  }
  return s.svg(s.veil(fill(far.map((p) => band(p)).join(''), '#1C3436') + roots.map(one).join(''), [0, 0], [90, 0.5], [230, 0.72], [520, 1]))
}

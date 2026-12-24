// The reef: the ground of sand and its edge, the near pillar, the arch.
import { band, curve, dice, fill, lumps, n1, put, shape, Sheet, stroke, type P, type W } from './kit'
import { GROUND_H, JOINT, OVER } from './ground'
import { brainCoral, fireCoral, sponge } from './mar-vida'
import { CRUST, REEF, SAND, WHIP } from './palette'

export const AREIA = { width: 1190 + OVER, height: GROUND_H }
/** Sand up to the lip of the reef, where the ground falls away. */
export function areia(): string {
  const s = new Sheet(AREIA, -OVER), r = dice(23), [y0, y1, y2] = JOINT
  const top: P[] = [[-260, y0], [-40, y0], [130, 40], [270, 46], [420, 56], [570, 53], [720, 44], [860, 42], [950, 46], [1000, 56], [1038, 74]]
  const wall: P[] = [[1038, 74], [1072, 84], [1080, 104], [1106, 118], [1114, 138], [1144, 152], [1156, 176]]
  const edge = lumps(wall, 5, 12, 34, 0.16)
  const body = `${curve(top)}${edge.replace('M', 'L')}L-260 176Z`
  const under = (ps: readonly P[]) => `${curve(ps)}L1200 180L-260 180Z`
  const mid = under([[-260, y1], [-40, y1], [180, 68], [380, 80], [580, 76], [780, 66], [950, 74], [1030, 92], [1200, 130]])
  const near = under([[-260, y2], [-40, y2], [200, 100], [440, 112], [680, 104], [880, 104], [1000, 122], [1080, 150], [1200, 176]])
  const light = ([[[470, 68], [530, 62], [590, 64], [630, 70], [570, 78], [500, 76]], [[330, 94], [400, 88], [470, 93], [430, 101], [360, 101]], [[570, 96], [620, 91], [660, 96], [616, 102]], [[-60, 62], [0, 58], [50, 62], [0, 68]]] as P[][]).map(shape).join('')
  // ripples, only where the sand is open
  const ripple = ([[-150, 92, 60], [-70, 122, 70], [40, 90, 50], [300, 88, 60], [520, 88, 70], [560, 114, 80], [380, 120, 60], [620, 80, 50], [700, 120, 70], [470, 134, 60], [820, 98, 60]] as const)
    .map(([x, y, w]) => curve([[x, y], [x + w * 0.3, y - 3], [x + w * 0.62, y - 1], [x + w, y - 4]])).join('')
  // the rock shows where the sand thins out toward the edge
  const rock = `${lumps([[1070, 180], [1026, 150], [1000, 128], [1014, 110], [978, 92], [996, 76], [1014, 62]], 8, 16, 40, -0.12)}L1200 40L1200 180Z`
  const bits = Array.from({ length: 34 }, () => { const x = -200 + r() * 1160, y = 62 + r() * 80; return `M${n1(x)} ${n1(y)}h${n1(1 + r() * 2.4)}` }).join('')
  return s.svg(fill(body, SAND.far) + s.clip(body, fill(mid, SAND.mid) + fill(near, SAND.near) + fill('M-260 146C100 140 700 142 1200 150L1200 180L-260 180Z', SAND.deep, ' opacity=".7"') + fill(light, SAND.light, ' opacity=".4"') +
    stroke(ripple, SAND.deep, 1.3, ' opacity=".42"') + stroke(bits, SAND.light, 1.6, ' opacity=".6"') +
    fill(rock, REEF.shade) + fill(`${lumps([[1000, 76], [1036, 88], [1070, 98]], 4, 16, 40, 0.12)}L1080 80L1000 50Z`, REEF.light) + fill(pits(3, [[1060, 130, 90, 60, 8]]), REEF.line, ' opacity=".4"')) +
    stroke(curve(top.slice(0, 10)), SAND.light, 1.4, ' opacity=".8"') + stroke(edge, REEF.line, 1.2) +
    put(star(), 646, 116) + put(shell(), 366, 126, 1, -14))
}
/** A cushion star, lying flat. */
function star(): string {
  const ps: P[] = Array.from({ length: 10 }, (_, i): P => { const a = (i / 10) * Math.PI * 2 - Math.PI / 2, q = i % 2 ? 5.4 : 12; return [Math.cos(a) * q * 1.1, Math.sin(a) * q * 0.55] })
  return fill(shape(ps), '#A8684A') + stroke(shape(ps), '#3B2220', 1) + stroke(ps.filter((_, i) => i % 2 === 0).map(([x, y]) => `M0 0L${n1(x * 0.7)} ${n1(y * 0.7)}`).join(''), '#C98A66', 1)
}
function shell(): string {
  const b = 'M-9 2C-9 -6 -4 -9 0 -9C4 -9 9 -6 9 2C5 5 -5 5 -9 2Z'
  return fill(b, '#B9B09C') + stroke('M0 4L0 -8M-3 4L-5 -6M3 4L5 -6', '#8A8375', 1) + stroke(b, '#33363A', 1)
}

/** Pits and creases of old coral, scattered over a patch. */
function pits(seed: number, spots: readonly (readonly [x: number, y: number, dx: number, dy: number, n: number])[]): string {
  const r = dice(seed)
  return spots.map(([x, y, dx, dy, n]) => Array.from({ length: n }, () => {
    const px = x + (r() - 0.5) * dx, py = y + (r() - 0.5) * dy, w = 2 + r() * 4
    return r() > 0.45 ? `M${n1(px - w)} ${n1(py)}a${n1(w)} ${n1(w * 0.6)} 0 1 0 ${n1(w * 2)} 0a${n1(w)} ${n1(w * 0.6)} 0 1 0 ${n1(-w * 2)} 0` : `M${n1(px - w * 2)} ${n1(py)}q${n1(w * 1.4)} ${n1(-w * 1.5)} ${n1(w * 4)} ${n1(w * 0.3)}q${n1(-w * 2.4)} ${n1(-w * 0.4)} ${n1(-w * 4)} ${n1(-w * 0.3)}`
  }).join('')).join('')
}
const stain = (ps: readonly P[], seed: number) => `${lumps(ps, seed, 7, 14, 0.3)}Z`

export const CABECO = { width: 430, height: 370 }
/** The near reef: a heavy shoulder that hangs over the sand, where the big ones hide. */
export function cabeco(): string {
  const s = new Sheet(CABECO), c = REEF
  const body = `${lumps([[36, 384], [24, 330], [34, 282], [14, 240], [8, 200], [30, 164], [78, 138], [132, 112], [196, 100], [252, 110], [306, 134], [352, 164], [388, 200], [390, 230], [352, 250], [300, 254], [262, 270], [246, 302], [252, 336], [276, 384]], 12, 12, 48, 0.17)}Z`
  const lit = `${lumps([[4, 214], [36, 180], [84, 156], [140, 134], [200, 124], [256, 134], [312, 160], [360, 188], [392, 218]], 9, 26, 70, 0.1)}L420 190L380 80L0 80Z`
  const dark = `${lumps([[70, 392], [96, 330], [130, 280], [190, 252], [260, 236], [330, 230], [400, 218]], 21, 30, 80, 0.1)}L420 390Z`
  const cave = `${lumps([[146, 392], [140, 356], [158, 318], [196, 292], [240, 276], [300, 258]], 4, 24, 50, 0.08)}L300 392Z`
  const inside = fill(lit, c.light) + fill(dark, c.shade) + fill(cave, '#222E3D') +
    fill(stain([[58, 200], [88, 186], [116, 192], [106, 218], [66, 222], [58, 200]], 3) + stain([[270, 178], [304, 174], [326, 196], [300, 212], [272, 204], [270, 178]], 8) + stain([[40, 300], [62, 292], [72, 314], [50, 326], [40, 300]], 5), CRUST, ' opacity=".6"') +
    fill(pits(6, [[180, 164, 190, 44, 12], [324, 214, 90, 36, 7], [96, 290, 60, 110, 8], [200, 214, 90, 40, 6]]), c.line, ' opacity=".34"')
  return s.svg(put(fireCoral(s), 262, 122, 0.92) + s.piece(body, c, inside, 1.4) + put(brainCoral(s, 126, 70, 3), 116, 134, 1, -12) + put(brainCoral(s, 56, 32, 8), 332, 160, 1, 26) + put(sponge(s), 374, 236, 0.86, 44) + put(brainCoral(s, 50, 30, 17), 34, 384))
}

export const ARCO = { width: 390, height: 340 }
/** Two pillars whose hats grew into each other. */
export function arco(): string {
  const s = new Sheet(ARCO), c = REEF
  const outer: P[] = [[70, 352], [84, 300], [78, 256], [50, 226], [28, 204], [30, 172], [58, 146], [98, 134], [134, 104], [178, 88], [220, 96], [250, 122], [290, 132], [340, 140], [374, 166], [380, 198], [352, 220], [330, 236], [318, 270], [330, 306], [350, 352]]
  const hole: P[] = [[272, 352], [274, 306], [258, 266], [256, 232], [230, 206], [196, 204], [170, 226], [174, 270], [158, 314], [170, 352]]
  const body = `${lumps(outer, 17, 12, 50, 0.17)}L272 352${lumps(hole, 6, 14, 44, -0.1).replace(/^M[^C]+/, '')}Z`
  const lit = `${lumps([[30, 190], [66, 164], [110, 154], [142, 126], [180, 110], [220, 120], [250, 142], [300, 152], [346, 162], [382, 192]], 15, 26, 70, 0.1)}L390 180L330 80L-10 80L20 180Z`
  const dark = `${lumps([[-6, 214], [50, 206], [100, 200], [150, 180], [220, 176], [280, 190], [330, 204], [390, 196]], 27, 30, 80, 0.1)}L390 360L-6 360Z`
  const inside = fill(lit, c.light) + fill(dark, c.shade) + fill(`${lumps([[72, 250], [92, 240], [100, 290], [90, 356]], 3, 20, 50, 0.1)}L50 356Z`, c.base, ' opacity=".7"') +
    fill(stain([[64, 184], [96, 172], [116, 184], [98, 200], [70, 200], [64, 184]], 3) + stain([[296, 166], [326, 170], [336, 186], [310, 192], [296, 166]], 8) + stain([[94, 270], [112, 264], [118, 282], [102, 288], [94, 270]], 2), CRUST, ' opacity=".55"') +
    fill(pits(9, [[190, 156, 220, 36, 13], [106, 280, 40, 100, 7], [306, 276, 34, 90, 6]]), c.line, ' opacity=".34"')
  const hang = ([[[190, 200, 4], [188, 226, 4], [194, 254, 1]], [[208, 200, 3], [210, 218, 3], [207, 234, 1]], [[242, 212, 4], [240, 234, 4], [244, 254, 1]]] as W[][]).map((w) => band(w)).join('')
  return s.svg(s.piece(body, c, inside, 1.4) + fill(hang, WHIP.shade) + put(brainCoral(s, 72, 40, 11), 306, 140, 1, 6) + put(brainCoral(s, 38, 23, 2), 256, 134, 1, 20) + put(brainCoral(s, 34, 20, 4), 74, 148, 1, -16))
}

export const ESPONJAS = { width: 120, height: 86 }
/** Tubes of sponge and a small dome at the foot of the arch. */
export function esponjas(): string {
  const s = new Sheet(ESPONJAS)
  return s.svg(fill('M4 78C30 68 90 68 118 76C110 86 20 88 4 78Z', '#24384A', ' opacity=".45"') + put(brainCoral(s, 56, 34, 14), 38, 74) + put(sponge(s), 86, 72))
}

// The river's ground and what grows on it.
import { band, curve, dice, fill, n1, put, shape, Sheet, stroke, type P, type Tone, type W } from './kit'
import { GROUND_H, JOINT, STRETCH } from './ground'
import { BLADE, LEAVES, MUD, SAND, STONE, SWORD } from './palette'

export const CHAO = { width: STRETCH + 160, height: GROUND_H }

/** A dead leaf lying on the ground, seen almost from the side. */
export function deadLeaf(L: number, c: Tone, flat = 0.42): string {
  const h = L * flat * 0.5
  return fill(`M0 0C${n1(L * 0.25)} ${n1(-h * 1.3)} ${n1(L * 0.7)} ${n1(-h * 1.2)} ${L} ${n1(-h * 0.3)}C${n1(L * 0.75)} ${n1(h * 0.9)} ${n1(L * 0.3)} ${n1(h * 1.2)} 0 0Z`, c.base) +
    fill(`M0 0C${n1(L * 0.35)} ${n1(-h * 0.2)} ${n1(L * 0.7)} ${n1(-h * 0.4)} ${L} ${n1(-h * 0.3)}C${n1(L * 0.75)} ${n1(h * 0.9)} ${n1(L * 0.3)} ${n1(h * 1.2)} 0 0Z`, c.shade) +
    stroke(`M${n1(-L * 0.16)} ${n1(h * 0.2)}C${n1(L * 0.2)} ${n1(-h * 0.3)} ${n1(L * 0.7)} ${n1(-h * 0.45)} ${n1(L * 0.94)} ${n1(-h * 0.3)}`, c.line, 0.8)
}
/** A river pebble: round, lit from above. */
export function pebble(s: Sheet, w: number, h: number, c: Tone = STONE, lw = 1): string {
  const b = shape([[-w / 2, 0], [-w * 0.46, -h * 0.5], [-w * 0.2, -h * 0.94], [w * 0.16, -h], [w * 0.44, -h * 0.6], [w / 2, 0], [w * 0.2, h * 0.12], [-w * 0.2, h * 0.12]])
  return s.piece(b, c, fill(shape([[-w * 0.6, -h * 0.3], [-w * 0.1, -h * 0.22], [w * 0.24, -h * 0.5], [w * 0.6, -h * 0.9], [w * 0.7, h * 0.4], [-w * 0.6, h * 0.4]]), c.shade) + fill(shape([[-w * 0.4, -h * 0.56], [-w * 0.18, -h * 0.9], [w * 0.14, -h * 0.94], [w * 0.1, -h * 0.78], [-w * 0.2, -h * 0.68]]), c.light), lw)
}

export function chao(): string {
  const s = new Sheet(CHAO), r = dice(41), [y0, y1, y2] = JOINT
  const top: P[] = [[-10, 40], [120, 34], [270, 44], [400, 56], [540, 54], [680, 45], [820, 41], [940, 47], [1070, 55], [1190, 50], [1300, 46], [1460, y0], [1630, 40], [1770, 46]]
  const under = (ps: readonly P[]) => `${curve(ps)}L1700 170L-10 170Z`
  const body = under(top)
  const mid = under([[-10, 62], [160, 60], [330, 74], [500, 80], [660, 68], [840, 66], [1020, 80], [1200, 76], [1460, y1], [1680, 68], [1880, 80]])
  const near = under([[-10, 92], [140, 98], [360, 112], [560, 108], [760, 96], [980, 112], [1220, 106], [1460, y2], [1700, 100], [1940, 112]])
  // light that falls through the leaves
  const light = ([[[392, 70], [446, 62], [520, 64], [560, 72], [506, 80], [430, 79]], [[470, 92], [540, 86], [620, 90], [596, 100], [510, 102]], [[1040, 68], [1090, 63], [1140, 66], [1110, 74], [1060, 76]], [[600, 62], [640, 58], [670, 62], [636, 68]], [[330, 90], [372, 85], [410, 90], [372, 97]], [[930, 92], [990, 87], [1040, 93], [986, 100]]] as P[][]).map(shape).join('')
  // the first sand of the sea, in tongues over the mud: past the joint it lies as the sea's own does
  const tongue = (x: number, y: number, h: number) => `M${x} ${y + h * 0.5}C${x + 50} ${y + h * 0.1} ${x + 90} ${y} 1440 ${y}L1440 ${y + h + 1}C${x + 110} ${y + h} ${x + 50} ${y + h * 0.9} ${x} ${y + h * 0.5}Z`
  const past = ` clip-path="url(#${s.def((id) => `<clipPath id="${id}"><path d="M1439 0H1700V170H1439Z"/></clipPath>`)})"`
  const sand = s.clip(body, fill(tongue(1080, y0 - 3, y1 - y0 + 6), '#64796B') + fill(tongue(1010, y1 - 4, y2 - y1 + 8), '#566D63') + fill(tongue(1050, y2 - 3, 64), '#465E5C') + fill(tongue(1170, y0 - 3, y1 - y0 + 4), SAND.far) + fill(tongue(1110, y1, y2 - y1), SAND.mid) + fill(tongue(1146, y2, 60), SAND.near) + fill(tongue(1240, 146, 30), SAND.deep, ' opacity=".7"') +
    fill('M1439 0L1700 0L1700 170L1439 170Z', SAND.far) + fill(mid, SAND.mid, past) + fill(near, SAND.near, past) + fill('M1439 146L1700 142L1700 170L1439 170Z', SAND.deep, ' opacity=".7"')) +
    stroke(curve([[1230, 90], [1266, 86], [1304, 90]]) + curve([[1290, 60], [1316, 57], [1344, 60]]) + curve([[1250, 128], [1290, 123], [1332, 128]]) + curve([[1370, 94], [1400, 90], [1440, 94]]), SAND.deep, 1.2, ' opacity=".45"')
  // drifts of dead leaves where the current drops them
  const heaps = [[352, 68, 50, 10, 13], [630, 70, 60, 13, 14], [985, 76, 50, 12, 12], [610, 122, 70, 12, 8], [800, 120, 90, 12, 9], [1080, 98, 40, 12, 6], [60, 118, 60, 12, 7]] as const
  const litter = heaps.flatMap(([x, y, dx, dy, n]) => Array.from({ length: n }, () => {
    const a = r() + r() - 1, b = r() + r() - 1, py = y + b * dy, near = Math.min(1, Math.max(0, (py - 50) / 80))
    const c = LEAVES[Math.floor(r() * 3)] ?? LEAVES[0]!
    return { y: py, d: put(deadLeaf(9 + near * 8 + r() * 4, c, 0.4 + near * 0.2), x + a * dx, py, 1, (r() - 0.5) * 50, r() > 0.5) }
  })).sort((a, b) => a.y - b.y).map((l) => l.d).join('')
  const stones = put(pebble(s, 26, 13), 570, 72) + put(pebble(s, 15, 8), 592, 75) + put(pebble(s, 34, 17), 1006, 122) + put(pebble(s, 18, 9), 1033, 127) + put(pebble(s, 13, 7), 700, 106)
  return s.svg(s.runOut(1500, fill(body, MUD.far) + s.clip(body, fill(mid, MUD.mid) + fill(near, MUD.near) + fill('M-10 140L1700 134L1700 170L-10 170Z', MUD.deep, ' opacity=".6"') + fill(light, MUD.light, ' opacity=".34"')) +
    stroke(curve(top.slice(0, 10)), MUD.light, 1.4, ' opacity=".8"') + sand + litter + stones))
}

/** A sword leaf: a stalk, then a lance-shaped blade folded along its midrib. */
function sword(s: Sheet, x: number, y: number, bend: number, len: number, w: number, c: Tone): string {
  const at = (t: number): [number, number] => [x + bend * t ** 1.7, y - len * (1 - (1 - t) ** 1.35) * (1 - 0.18 * Math.min(1, Math.abs(bend) / len) * t)]
  const ps = ([[0, 2.6], [0.22, 2.8], [0.36, w * 0.55], [0.54, w], [0.74, w * 0.78], [0.9, w * 0.36], [1, 0.4]] as const).map(([t, q]): W => [...at(t), q])
  return s.piece(band(ps), c, fill(band(ps, bend < 0 ? -1 : 0, bend < 0 ? 0 : 1), c.shade) + stroke(curve(ps.slice(1, -1)), c.light, 1.1), 1)
}
const dim = (c: Tone): Tone => ({ base: c.shade, shade: '#23513E', light: '#478560', line: c.line })

export const ESPADA = { width: 170, height: 160 }
/** Amazon sword plants, one old and one young. */
export function espada(): string {
  const s = new Sheet(ESPADA)
  const old = ([[-62, 74, 15, 1], [66, 80, 15, 1], [-30, 104, 16, 1], [34, 112, 17, 1], [-74, 44, 13, 0], [76, 46, 13, 0], [-48, 88, 17, 0], [50, 92, 17, 0], [-12, 128, 18, 0], [10, 100, 16, 0], [-22, 62, 13, 0], [28, 58, 13, 0]] as const)
    .map(([b, l, w, far]) => sword(s, 84 + b * 0.05, 156, b, l, w, far ? dim(SWORD) : SWORD)).join('')
  return s.svg(old)
}
export const BROTO = { width: 92, height: 84 }
export function broto(): string {
  const s = new Sheet(BROTO)
  return s.svg(([[-34, 40, 9, 1], [36, 44, 9, 1], [-18, 58, 10, 0], [14, 68, 11, 0], [34, 28, 8, 0], [-36, 24, 8, 0], [2, 44, 9, 0]] as const).map(([b, l, w, far]) => sword(s, 46, 81, b, l, w, far ? dim(SWORD) : SWORD)).join(''))
}

export const FITAS = { width: 190, height: 330 }
/** Vallisneria: long ribbons, all combed by the same current. */
export function fitas(): string {
  const s = new Sheet(FITAS)
  const one = ([x, h, lean, w, far]: readonly [number, number, number, number, number]) => {
    const y = 326, c = far ? dim(BLADE) : BLADE
    const ps: W[] = [[x, y, w * 0.8], [x + lean * 0.05, y - h * 0.34, w], [x + lean * 0.3, y - h * 0.68, w * 0.94], [x + lean * 0.62, y - h * 0.9, w * 0.8], [x + lean * 0.96, y - h * 0.985, w * 0.5], [x + lean * 1.3, y - h, 0.6]]
    return s.piece(band(ps), c, fill(band(ps, 0.05, 1), c.shade), 1) + (far ? '' : stroke(curve(ps.slice(1, 5).map(([a, b, q]) => [a - q * 0.24, b] as const)), c.light, 1))
  }
  return s.svg(([[44, 236, 52, 8, 1], [66, 300, 62, 9, 1], [30, 150, 40, 8, 1], [92, 190, 58, 8, 1], [54, 268, 40, 9, 0], [36, 196, 34, 8, 0], [76, 222, 66, 9, 0], [22, 104, 26, 7, 0], [60, 128, 44, 8, 0], [98, 116, 50, 8, 0], [84, 74, 40, 7, 0], [40, 66, 20, 7, 0]] as const).map(one).join(''))
}

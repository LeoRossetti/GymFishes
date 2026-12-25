// What lives fixed to the reef. Brazilian species where there is one: Mussismilia, fire coral, the elephant-ear gorgonian.
import { band, curve, dice, fill, lumps, n1, put, shape, Sheet, stroke, type P, type Tone, type W } from './kit'
import { ANEMONE, BRAIN, FIRE, GORGONIA, REEF, SPONGE, WHIP } from './palette'

/** Mussismilia: a dome covered in a loose net of cups. Stands on 0, 0. */
export function brainCoral(s: Sheet, w: number, h: number, seed: number, c: Tone = BRAIN): string {
  const r = dice(seed)
  const body = shape([[-w * 0.46, 4], [-w * 0.5, -h * 0.3], [-w * 0.4, -h * 0.72], [-w * 0.16, -h * 0.97], [w * 0.12, -h], [w * 0.38, -h * 0.76], [w * 0.5, -h * 0.34], [w * 0.45, 4], [0, 8]])
  // cups on a dome: rows that bend with it, flatter and closer toward the edge
  let cups = ''
  for (let y = h * 0.12, j = 0; y < h * 0.95; y += 7.4, j++) {
    const half = w * 0.45 * Math.sqrt(1 - (y / h) ** 2), n = Math.max(2, Math.round((half * 2) / 8.4))
    for (let i = 0; i < n; i++) {
      const u = ((i + 0.5 + (j % 2 ? 0.25 : -0.25)) / n) * 2 - 1, x = Math.sin(u * 1.35) * half + (r() - 0.5) * 2.4, q = 2.9 * Math.cos(u * 1.15) + 0.8, t = 1.3 + r() * 0.8
      const cy = 2 - y * (1 - 0.3 * u * u) + (r() - 0.5) * 3
      cups += `M${n1(x - q)} ${n1(cy)}c${n1(q * 0.3)} ${n1(-t * 1.5)} ${n1(q * 1.5)} ${n1(-t * 1.7)} ${n1(q * 2)} ${n1(r() - 0.5)}c${n1(-q * 0.2)} ${n1(t * 1.5)} ${n1(-q * 1.6)} ${n1(t * 1.7)} ${n1(-q * 2)} ${n1(0.5 - r())}`
    }
  }
  return s.piece(body, c, fill(shape([[-w * 0.6, -h * 0.2], [-w * 0.1, -h * 0.26], [w * 0.22, -h * 0.6], [w * 0.5, -h], [w * 0.7, h * 0.3], [-w * 0.6, h * 0.3]]), c.shade, ' opacity=".75"') +
    fill(shape([[-w * 0.42, -h * 0.62], [-w * 0.16, -h * 0.94], [w * 0.14, -h * 0.98], [w * 0.02, -h * 0.78], [-w * 0.24, -h * 0.66]]), c.light, ' opacity=".7"') + fill(cups, c.line, ' opacity=".42"'), 1.2)
}

/** Millepora: thin upright blades with knuckled tips. Stands on 0, 0. */
export function fireCoral(s: Sheet, c: Tone = FIRE): string {
  const blades: P[][] = [
    [[-30, 8], [-34, -18], [-46, -36], [-42, -48], [-34, -40], [-28, -52], [-20, -50], [-19, -34], [-10, -14], [-12, 8]],
    [[4, 8], [6, -22], [16, -40], [14, -56], [23, -58], [27, -44], [36, -50], [40, -40], [32, -24], [26, 8]],
    [[-16, 10], [-16, -28], [-22, -50], [-16, -66], [-8, -60], [-3, -72], [6, -70], [6, -54], [13, -46], [8, -26], [12, 10]],
  ]
  return blades.map((b, i) => {
    const d = shape(b), x = b[5]?.[0] ?? 0
    return s.piece(d, i < 2 ? { base: c.shade, line: c.line } : c, i < 2 ? '' : fill(shape([[0, 14], [-2, -30], [4, -80], [20, -70], [20, 14]]), c.shade), 1.1) + stroke(b.slice(2, 8).map(([px, py]) => `M${n1(px * 0.96 + x * 0.04)} ${n1(py + 3)}h.1`).join(''), c.light, 2.4)
  }).join('')
}

/** Three tubes of sponge. Stands on 0, 0. */
export function sponge(s: Sheet, c: Tone = SPONGE): string {
  return ([[[-11, 6, 13], [-15, -16, 13], [-21, -38, 15]], [[13, 6, 12], [17, -12, 12], [23, -28, 14]], [[0, 8, 14], [1, -26, 15], [2, -56, 17]]] as W[][]).map((p) => {
    const [x, y, w] = p[2] ?? [0, 0, 0]
    return s.piece(band(p), c, fill(band(p, 0.15, 1), c.shade) + fill(band(p, -0.8, -0.45), c.light), 1.1) + `<ellipse cx="${x}" cy="${y}" rx="${w / 2}" ry="${n1(w * 0.24)}" fill="${c.line}" stroke="${c.light}" stroke-width="1.6"/>`
  }).join('')
}

export const GORGONIAS = { width: 230, height: 190 }
/** Phyllogorgia dilatata, the elephant ear: broad plates with a scalloped edge and fine veins, found only off Brazil. */
export function gorgonias(): string {
  const s = new Sheet(GORGONIAS)
  /** A plate that opens like a hand from its stalk at 0, 0; `edge` is its rim as [angle, length], left to right. */
  const plate = (c: Tone, edge: readonly (readonly [number, number])[], seed: number) => {
    const at = ([a, l]: readonly [number, number], k = 1): P => [Math.sin(a) * l * k, -Math.cos(a) * l * k]
    const rim = edge.map((e) => at(e))
    const d = `M-3 4L${lumps([[-4, -14], ...rim, [5, -14]], seed, 7, 17, 0.32).slice(1)}L4 4Z`
    const veins = edge.map((e, i) => i % 3 === 2 ? '' : curve([[0, -6], at([e[0] * 0.7, e[1]], 0.42), at(e, 0.84)]) + curve([at([e[0] * 0.8, e[1]], 0.5), at([e[0] + 0.09, e[1]], 0.84)])).join('')
    return s.piece(d, c, stroke(d, c.light, 5) + stroke(veins, c.shade, 1.2), 1.2)
  }
  const back: Tone = { ...GORGONIA, base: GORGONIA.shade, shade: '#463F60', light: '#6F6287' }
  return s.svg(put(plate(back, [[-0.5, 60], [-0.42, 92], [-0.1, 112], [0.2, 108], [0.5, 96], [0.86, 74], [1.05, 44]], 4), 128, 188, 1, 16) +
    put(plate(GORGONIA, [[-1.15, 54], [-0.94, 86], [-0.62, 112], [-0.5, 84], [-0.42, 124], [-0.12, 160], [0.1, 166], [0.2, 118], [0.34, 146], [0.6, 124], [0.8, 86], [0.98, 50]], 13), 86, 188) +
    put(plate({ ...GORGONIA, base: '#88769F' }, [[-0.9, 34], [-0.7, 58], [-0.3, 74], [0.1, 78], [0.5, 64], [0.9, 40]], 6), 60, 189, 1, -22))
}

export const ANEMONA = { width: 180, height: 112 }
/** The clownfish's house: a soft crown on a small rock. */
export function anemona(): string {
  const s = new Sheet(ANEMONA), c = ANEMONE, r = dice(17)
  const arm = (x: number, y: number, dx: number, dy: number, w: number, k: Tone) => {
    const ps: W[] = [[x, y, w * 0.9], [x + dx * 0.3 - dy * 0.06, y + dy * 0.5, w * 0.9], [x + dx * 0.76, y + dy * 0.88, w * 0.92], [x + dx, y + dy, w]]
    const d = `${band(ps, -1, 1, 2)}M${n1(x + dx - w / 2)} ${n1(y + dy)}a${n1(w / 2)} ${n1(w / 2)} 0 1 0 ${n1(w)} 0a${n1(w / 2)} ${n1(w / 2)} 0 1 0 ${n1(-w)} 0`
    return stroke(d, k.line, 1.8) + fill(d, k.base) + fill(band(ps, 0.2, 1, 2), k.shade) + `<ellipse cx="${n1(x + dx * 1.02)}" cy="${n1(y + dy * 1.02)}" rx="${n1(w * 0.42)}" ry="${n1(w * 0.4)}" fill="${c.tip}"/>`
  }
  const far: Tone = { base: c.shade, shade: '#54735F', light: c.light, line: c.line }
  const row = (n: number, spread: number, rise: number, w: number, y: number, k: Tone) => Array.from({ length: n }, (_, i) => {
    const u = (i / (n - 1)) * 2 - 1
    return arm(90 + u * 42 + r() * 3, y + u * u * 4, u * spread + (r() - 0.5) * 8, -rise * (1 - 0.5 * u * u) * (0.84 + r() * 0.32), w, k)
  }).join('')
  const rock = `${lumps([[14, 104], [30, 92], [58, 84], [90, 82], [126, 84], [154, 92], [168, 104]], 5, 10, 34, 0.16)}C150 110 40 112 14 104Z`
  return s.svg(fill('M2 100C40 92 140 92 178 100C170 112 20 114 2 100Z', '#24384A', ' opacity=".45"') +
    s.piece(rock, REEF, fill('M60 116C80 96 130 88 180 96L180 116Z', REEF.shade), 1.2) + row(12, 34, 52, 6.4, 76, far) +
    fill(shape([[48, 76], [60, 92], [90, 96], [122, 92], [134, 76], [90, 60]]), c.under) + row(12, 38, 40, 6.8, 80, c) + row(10, 34, 24, 7, 86, c) + row(7, 26, 11, 7, 90, c))
}

export const CORAIS = { width: 150, height: 176 }
/** A corner of the reef: tube sponges over fire coral, and a small brain at their foot. */
export function corais(): string {
  const s = new Sheet(CORAIS)
  return s.svg(put(sponge(s, { ...SPONGE, base: SPONGE.shade, shade: '#5F3731', light: '#A5604A' }), 96, 168, 1.9, 6) + put(sponge(s), 56, 170, 2.3, -5) + put(fireCoral(s), 112, 168, 0.95) + put(brainCoral(s, 58, 34, 9), 60, 170))
}

export const CHICOTES = { width: 150, height: 230 }
/** Sea whips on the lip of the reef, leaning over the blue. */
export function chicotes(): string {
  const s = new Sheet(CHICOTES), c = WHIP
  const whips: [W[], boolean][] = [
    [[[44, 232, 5], [50, 170, 5], [40, 104, 4], [58, 38, 2.4]], true], [[[70, 232, 5], [84, 180, 5], [84, 130, 4], [104, 84, 2.4]], true],
    [[[30, 232, 5], [26, 184, 5], [12, 140, 4.4], [16, 92, 2.4]], false], [[[56, 232, 6], [66, 160, 5.4], [62, 90, 4.6], [84, 14, 2.4]], false], [[[76, 232, 5], [98, 196, 5], [108, 158, 4.4], [134, 128, 2.4]], false],
  ]
  return s.svg(whips.map(([p, far]) => s.piece(band(p), far ? { base: c.shade, line: c.line } : c, far ? '' : fill(band(p, 0.1, 1), c.shade), 1)).join(''))
}

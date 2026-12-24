// The treasure chest at the front of the Aquário: warm wood in cool water, one brass lock, sunk in the page's own ground.
import { curve, fill, shape, stroke } from './kit'

const WOOD = { base: '#A36A3A', shade: '#7A4A2A', light: '#C98F55', dark: '#4A2A19', line: '#26150D' }
const IRON = { base: '#46505A', light: '#7B8792', line: '#171C21' }
const BRASS = { base: '#E3B44E', shade: '#AD7F2D', light: '#F7DA8C', line: '#3B2609' }

/** `hinge`: the middle of the line the lid turns on. `mouth`: where bubbles come out. */
export const CHEST = { width: 84, height: 64, hinge: [42, 29], mouth: [42, 34] } as const

/** How far the lid reaches to the front, how high its barrel is, and how much we look down on it. */
const DEPTH = 27, BARREL = 15, DOWN = Math.cos(0.36), IN = Math.sin(0.36)
/** Screen heights of the lid's front edge and of the top of its barrel, 0 shut to 1 thrown back. */
function lidLine(open: number): { edge: number; top: number } {
  const a = Math.min(1, Math.max(0, open)) * 1.75, s = Math.sin(a), c = Math.cos(a), y = CHEST.hinge[1]
  return { edge: y - DEPTH * s * DOWN + DEPTH * c * IN, top: y - ((DEPTH / 2) * s + BARREL * c) * DOWN + ((DEPTH / 2) * c - BARREL * s) * IN }
}
const SHUT = lidLine(0), WIDE = lidLine(1)
const n2 = (v: number) => Math.round(v * 100) / 100
/** Squeezes a drawing that runs from `a` to `b` in height into `c` to `d`. */
const fit = (a: number, b: number, c: number, d: number) => {
  const k = (d - c) / (b - a)
  return `translate(0 ${n2(c - a * k)}) scale(1 ${n2(k)})`
}
/** The `transform` of the two sides of the lid; `null` when that side is not seen. */
export function lidAt(open: number): { lid: string | null; inside: string | null } {
  const { edge, top } = lidLine(open), hinge = CHEST.hinge[1]
  return {
    lid: edge - top > 0.5 ? fit(SHUT.top, SHUT.edge, top, edge) : null,
    inside: hinge - edge > 0.5 ? fit(WIDE.edge, hinge, edge, hinge) : null,
  }
}

const T = SHUT.top, E = SHUT.edge, W0 = WIDE.edge, H = CHEST.hinge[1]
const box = 'M10 38L74 38L72.4 66L11.6 66Z'
const lid = `M8.4 ${E}L8.4 ${T + 11}C8.6 ${T + 3.4} 13.6 ${T} 21 ${T}L63 ${T}C70.4 ${T} 75.4 ${T + 3.4} 75.6 ${T + 11}L75.6 ${E}Z`
const under = `M12 ${H}L9 ${W0 + 8}C9 ${W0 + 2.4} 13.4 ${W0} 20 ${W0}L64 ${W0}C70.6 ${W0} 75 ${W0 + 2.4} 75 ${W0 + 8}L72 ${H}Z`
const strap = (x: number, y: number, h: number) => `<rect x="${x}" y="${n2(y)}" width="7.4" height="${n2(h)}" fill="${IRON.base}" stroke="${IRON.line}" stroke-width="1"/>` + stroke(`M${x + 1.7} ${n2(y + 1.6)}v${n2(h - 3.2)}`, IRON.light, 1.1)

/** The parts, back to front, all in the chest's own box. */
export const CHEST_PARTS = {
  inside: fill(under, WOOD.dark) + fill(`M16 ${H}L14 ${W0 + 9}C14 ${W0 + 5} 18 ${W0 + 4} 22 ${W0 + 4}L62 ${W0 + 4}C66 ${W0 + 4} 70 ${W0 + 5} 70 ${W0 + 9}L68 ${H}Z`, '#2F1A10') + stroke(under, WOOD.line, 1.6) + stroke(`M12.4 ${W0 + 5}C14 ${W0 + 2.6} 17 ${W0 + 1.8} 21 ${W0 + 1.8}L63 ${W0 + 1.8}C67 ${W0 + 1.8} 70 ${W0 + 2.6} 71.6 ${W0 + 5}`, WOOD.light, 1.3),
  /** The hollow and what lies in it, covered while the lid is shut. */
  back: fill(`M11 ${H}L73 ${H}L74.4 40L9.6 40Z`, '#1C0F09') +
    fill(shape([[16, 41], [20, 36.4], [28, 34.4], [34, 35.4], [42, 32.6], [52, 34], [60, 35], [66, 37.4], [68, 41]]), BRASS.shade) +
    ([[24, 36.6], [33, 37], [41, 35], [50, 36.2], [59, 37.2], [29, 39.2], [46, 38.6], [55, 39.4]] as const).map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="4.4" ry="2.2" fill="${BRASS.base}" stroke="${BRASS.line}" stroke-width=".7"/>`).join(''),
  front: fill(box, WOOD.base) + fill('M10.6 51L73.4 50L72.4 66L11.6 66Z', WOOD.shade) + stroke('M11 47.4L73 46.8M11.6 55.6L72.8 55', WOOD.line, 1, ' opacity=".55"') + stroke('M29 43L37 42.8M50 43.4L56 43.2M30 51.6L36 51.4', WOOD.dark, 0.9, ' opacity=".7"') +
    `<rect x="8.6" y="37.4" width="66.8" height="4" rx="1" fill="${WOOD.light}" stroke="${WOOD.line}" stroke-width="1"/>` + strap(17, 41, 25) + strap(59.6, 41, 25) + stroke(box, WOOD.line, 1.6),
  lid: fill(lid, WOOD.base) + fill(`M8.4 ${E}L8.4 ${T + 14}L75.6 ${T + 14}L75.6 ${E}Z`, WOOD.shade) + fill(`M14 ${T + 4.6}C16 ${T + 2.2} 18.6 ${T + 1.4} 22 ${T + 1.4}L62 ${T + 1.4}C65.4 ${T + 1.4} 68 ${T + 2.2} 70 ${T + 4.6}Z`, WOOD.light) +
    stroke(`M9.6 ${T + 8}L74.4 ${T + 8}M8.6 ${T + 14}L75.4 ${T + 14}`, WOOD.line, 1, ' opacity=".55"') + strap(17, T + 0.8, E - T - 1.4) + strap(59.6, T + 0.8, E - T - 1.4) + stroke(lid, WOOD.line, 1.6),
  lock: `<rect x="34.6" y="${n2(E - 4)}" width="14.8" height="15.4" rx="2.6" fill="${BRASS.base}" stroke="${BRASS.line}" stroke-width="1.4"/>` + fill(`M35.6 ${n2(E + 5)}h12.8v3.6a1.8 1.8 0 0 1 -1.8 1.8h-9.2a1.8 1.8 0 0 1 -1.8 -1.8Z`, BRASS.shade) + stroke(`M37 ${n2(E - 1.8)}h10`, BRASS.light, 1.4) +
    fill(`M42 ${n2(E + 0.6)}a2.3 2.3 0 0 1 1.3 4.2l.7 3.4h-4l.7 -3.4a2.3 2.3 0 0 1 1.3 -4.2Z`, BRASS.line),
}

/** The ground it is sunk in: the page's own dark, like everything else at the very front. */
const mound = (ground: string) => fill(`${curve([[-2, 66], [0, 61], [10, 57.4], [24, 58.6], [40, 61], [56, 59.4], [70, 55.6], [80, 57.6], [86, 62], [87, 66]])}Z`, ground)

/** The whole chest, `open` from 0 to 1; `ground` is the theme's `bg`. */
export function chestSvg(open: number | boolean, ground = '#0A1421'): string {
  const at = lidAt(Number(open)), P = CHEST_PARTS
  const part = (t: string | null, s: string) => (t ? `<g transform="${t}">${s}</g>` : '')
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${CHEST.width}" height="${CHEST.height}" viewBox="0 0 ${CHEST.width} ${CHEST.height}"><g transform="translate(3.4 3.6) scale(.92) rotate(-4 42 50)">${part(at.inside, P.inside)}${P.back}${P.front}${part(at.lid, P.lid)}${P.lock}</g>${mound(ground)}</svg>`
}

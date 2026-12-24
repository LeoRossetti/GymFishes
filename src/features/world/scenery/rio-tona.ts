// What floats: giant water lilies seen from below, water hyacinth trailing its roots.
import { band, curve, dice, fill, n1, Sheet, stroke, type W } from './kit'

export const VITORIA = { width: 300, height: 210 }
const LILY = { base: '#5B4B4A', shade: '#3F3639', rib: '#94765F', rim: '#6F8F56', line: '#1B1D20', stem: '#4B4A3A' }

/** The underside of a Victoria pad: ribs that fork from the stalk to the rim, light showing at the edge. */
function lily(s: Sheet, x: number, w: number, stalk: readonly W[]): string {
  const h = w * 0.115, y = h + 1
  const disc = `M${n1(x - w / 2)} ${n1(y)}a${n1(w / 2)} ${n1(h)} 0 1 0 ${w} 0a${n1(w / 2)} ${n1(h)} 0 1 0 ${-w} 0Z`
  let main = '', fork = ''
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2 + 0.13, c = Math.cos(a), q = Math.sin(a), cx = x + w * 0.02, cy = y + h * 0.1
    const at = (r: number, da = 0): string => `${n1(cx + Math.cos(a + da) * r * w * 0.5)} ${n1(cy + Math.sin(a + da) * r * h)}`
    main += `M${n1(cx + c * 2)} ${n1(cy + q)}L${at(0.56)}`
    fork += `M${at(0.52)}L${at(0.97, 0.1)}M${at(0.52)}L${at(0.97, -0.1)}`
  }
  return s.piece(band(stalk), { base: LILY.stem, line: LILY.line }, '', 1) +
    s.piece(disc, { base: LILY.base, line: LILY.line }, fill(`M${n1(x - w / 2)} ${n1(y + h * 0.35)}C${n1(x - w * 0.2)} ${n1(y + h * 0.8)} ${n1(x + w * 0.2)} ${n1(y + h * 0.8)} ${n1(x + w / 2)} ${n1(y + h * 0.35)}L${n1(x + w / 2)} ${n1(y + h * 2)}L${n1(x - w / 2)} ${n1(y + h * 2)}Z`, LILY.shade) +
      stroke(main, LILY.rib, 1.7) + stroke(fork, LILY.rib, 0.9) + stroke(disc, LILY.rim, 5), 1.2)
}
export function vitoria(): string {
  const s = new Sheet(VITORIA)
  const down = lily(s, 92, 176, [[94, 20, 6], [98, 70, 5], [88, 130, 4.4], [96, 206, 3]]) + lily(s, 236, 104, [[238, 12, 4.6], [232, 60, 4], [240, 110, 3.4], [230, 176, 2]])
  return s.svg(s.veil(down, [0, 1], [70, 0.95], [205, 0]))
}

export const AGUAPE = { width: 210, height: 130 }
/** Water hyacinth from below: a raft with feathery roots hanging in the light. */
export function aguape(): string {
  const s = new Sheet(AGUAPE), r = dice(7)
  const tuft = (x: number, len: number, lean: number) => {
    const hairs = Array.from({ length: 16 }, (_, i) => {
      const a = (i - 7.5) / 7.5, l = len * (1 - a * a * 0.45) * (0.8 + r() * 0.24), end = x + a * 12 + lean * 1.3 + (r() - 0.5) * 6
      return `M${n1(x + a * 6)} 4C${n1(x + a * 11)} ${n1(l * 0.4)} ${n1(end - lean * 0.6)} ${n1(l * 0.7)} ${n1(end)} ${n1(l)}`
    }).join('')
    return fill(band([[x, 4, 13], [x + lean * 0.3, len * 0.4, 12], [x + lean, len * 0.82, 1]]), '#22363A', ' opacity=".8"') + stroke(hairs, '#22363A', 1.2)
  }
  const raft = band([[8, 5, 4], [40, 5, 12], [90, 6, 15], [140, 5, 12], [176, 5, 14], [204, 4, 4]], -1, 1, 4)
  const bulbs = [[34, 9], [58, 11], [96, 12], [120, 10], [172, 11]].map(([x, y]) => `M${x! - 9} ${y! - 3}a9 6 0 1 0 18 0a9 6 0 1 0 -18 0`).join('')
  return s.svg(s.veil(tuft(36, 74, 8) + tuft(66, 112, 12) + tuft(98, 86, 9) + tuft(132, 56, 6) + tuft(174, 78, 10), [0, 0.95], [50, 0.8], [120, 0.25]) +
    fill(raft, '#33533A') + fill(bulbs, '#55793F') + stroke(curve([[12, 9], [60, 13], [110, 14], [150, 11], [200, 7]]), '#1A2C26', 1.2))
}

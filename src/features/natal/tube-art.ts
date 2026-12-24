// The Christmas pieces of the two scenes, in the scene's own vocabulary (aquarium/art/prims.ts): a silhouette,
// flat tones clipped to it, an outline in the darkest tone, all in the 156 × 216 box.
import { mixOklab, type TubeWater } from '../aquarium/color'
import { mossCluster, nth, piece, r2, samplePath, type IdSpace, type Seg, type Tone } from '../aquarium/art/prims'
import { HAT_CROWN, HAT_END, RED, SNOW } from './hat'

const PINE: Tone = { base: '#3A8A4E', shade: '#276A3A', light: '#62AE6C', line: '#12331D' }
const GOLD = { base: '#FFC800', shade: '#C98F00', light: '#FFE27A', line: '#5C3F00' }
const RED_TONE: Tone = RED

/** Everything sits back a little toward the water, like the rest of the scene; the fish keeps its full colours. */
const sink = <T extends Record<string, string>>(tone: T, water: TubeWater, t = 0.1): T =>
  Object.fromEntries(Object.entries(tone).map(([k, v]) => [k, mixOklab(v, water.fill, t)])) as T

const snowOf = (water: TubeWater) => sink({ base: SNOW.base, shade: SNOW.shade, line: '#5B7489' }, water, 0.08)

/** Snow on the river's big rock: thick enough to lie over the moss once that grows. */
export function rockSnow(ids: IdSpace, water: TubeWater) {
  const c = snowOf(water)
  return piece(ids, {
    body: 'M-3 153 C5 148.6 13 147.4 20 148.6 C28.6 150 35 156 38.6 164.4 C40.2 168.2 40.4 172 38.6 173 C36.6 174 35.4 171.4 33.6 169.4 C31.6 167.2 29.6 169.4 28.4 172 C27 174.8 23.8 174 23 170.4 C22.2 166.8 18.8 166 16.8 168.4 C14.8 170.8 12.4 169.6 11.6 166.8 C10.6 163.6 7.4 164 6 166.6 C4.4 169.4 1 169.4 -3 167 Z',
    fill: c.base, line: c.line, width: 0.8,
    shades: [['M-3 161 C4 158 10 159.6 13.6 163.4 C16 160.6 21.6 161.6 25 166 C28 162.4 33 163.6 41 170 L41 176 L-3 176 Z', c.shade]],
  })
}

/** Snow along the log's sawn end. */
export function logSnow(ids: IdSpace, water: TubeWater) {
  const c = snowOf(water)
  return piece(ids, {
    body: 'M89 184.6 C90.4 181 95 180 99.6 180.8 C104 181.4 108.6 181 111.6 183 C113.4 184.4 112.6 187 110.4 186.8 C108.4 186.4 107.8 188.8 105.4 189 C103 189.2 102.6 186.6 100.4 186.6 C98 186.6 97.6 189.8 94.8 189.6 C92.2 189.4 92.4 187 91 186.8 C89.6 186.6 88.4 186 89 184.6 Z',
    fill: c.base, line: c.line, width: 0.7,
    shades: [['M88 186.4 C93 184.4 103 185.2 113 185 L113 191 L88 191 Z', c.shade]],
  })
}

/** A five-pointed star around (x, y). */
function star(ids: IdSpace, x: number, y: number, ro: number, deg: number) {
  const pt = (k: number) => {
    const a = ((deg - 90 + k * 36) * Math.PI) / 180, r = k % 2 ? ro * 0.48 : ro
    return `${r2(x + Math.cos(a) * r)} ${r2(y + Math.sin(a) * r)}`
  }
  const body = `M${Array.from({ length: 10 }, (_, k) => pt(k)).join(' L')} Z`
  return piece(ids, { body, fill: GOLD.base, line: GOLD.line, width: 0.7, shades: [[`M${x} ${y - ro} L${x + ro} ${y - ro} L${x + ro} ${y + ro} L${x} ${y + ro} Z`, GOLD.shade]] })
}

/** A glass bauble hanging `drop` px under (x, y). */
function bauble(x: number, y: number, drop: number, r: number, c: { base: string; shade: string; light: string; line: string }) {
  const cy = r2(y + drop + r + 0.8)
  return `<path d="M${x} ${y} V${r2(y + drop)}" stroke="${GOLD.line}" stroke-width="0.5"/>` +
    `<rect x="${r2(x - 0.9)}" y="${r2(y + drop - 0.4)}" width="1.8" height="1.6" fill="${GOLD.base}" stroke="${GOLD.line}" stroke-width="0.4"/>` +
    `<circle cx="${x}" cy="${cy}" r="${r}" fill="${c.base}"/>` +
    `<path d="M${r2(x + r * 0.55)} ${r2(cy - r * 0.8)} A${r} ${r} 0 0 1 ${r2(x - r * 0.75)} ${r2(cy + r * 0.65)} A${r2(r * 1.25)} ${r2(r * 1.25)} 0 0 0 ${r2(x + r * 0.55)} ${r2(cy - r * 0.8)} Z" fill="${c.shade}"/>` +
    `<circle cx="${x}" cy="${cy}" r="${r}" fill="none" stroke="${c.line}" stroke-width="0.7"/>` +
    `<circle cx="${r2(x - r * 0.35)}" cy="${r2(cy - r * 0.4)}" r="${r2(r * 0.24)}" fill="#FFFFFF"/>`
}

/** The river's little pine, planted in the snow on the rock, with baubles and a star. */
export function pine(ids: IdSpace, water: TubeWater) {
  const c = sink(PINE, water, 0.06), s = snowOf(water)
  const tree = piece(ids, { body: 'M-1.8 -4 L1.8 -4 L2 4 L-2 4 Z', fill: '#6B4A2E', line: '#23170C', width: 0.7 }) + piece(ids, {
    body: 'M0 -32 C2 -27.6 4.8 -24 8.2 -21.8 C6.8 -20.8 5.6 -20.6 4.6 -20.6 C6.6 -16.6 9.2 -13.6 12 -11.8 C10.4 -10.6 8.6 -10.4 7.2 -10.4 C9.2 -6.8 11.8 -4.2 14.6 -2.6 C9.6 -0.2 5 -1.8 0 0 C-5 -1.8 -9.6 -0.2 -14.6 -2.6 C-11.8 -4.2 -9.2 -6.8 -7.2 -10.4 C-8.6 -10.4 -10.4 -10.6 -12 -11.8 C-9.2 -13.6 -6.6 -16.6 -4.6 -20.6 C-5.6 -20.6 -6.8 -20.8 -8.2 -21.8 C-4.8 -24 -2 -27.6 0 -32 Z',
    fill: c.base, line: c.line, width: 0.9,
    shades: [
      ['M1 -33 C2.4 -24 5 -22 4 -19.6 C1.6 -18.4 5.6 -12 6 -9.6 C3 -8 7 -4 6 0 L16 0 L16 -33 Z', c.shade],
      ['M-5 -20.8 C-2 -18.4 2 -18.4 5 -20.8 L5 -19 C2 -16.4 -2 -16.4 -5 -19 Z', c.line],
      ['M-7.6 -10.6 C-3 -7.6 3 -7.6 7.6 -10.6 L7.6 -8.6 C3 -5.4 -3 -5.4 -7.6 -8.6 Z', c.line],
      ['M-15 -4 C-12 -3 -11.4 -5 -9.6 -4.4 C-8.4 -4 -8.6 -2 -7 -2 L-15 0 Z M15 -4 C12.4 -3 11.4 -5.2 9.6 -4.6 C8.4 -4.2 8.8 -1.8 7 -2 L15 0 Z', s.base],
      ['M-13 -13 C-10 -12 -9.6 -14 -8 -13.4 C-6.8 -13 -7.2 -11 -5.8 -10.6 L-13 -9 Z M13 -13 C10 -12 9.6 -14 8 -13.4 C6.8 -13 7.2 -11 5.8 -10.6 L13 -9 Z', s.base],
      ['M0 -33 C2.4 -28.4 4 -26 6 -24 C4.6 -22.6 3.6 -25 2.2 -24.4 C1 -23.8 0.4 -25.4 -0.8 -24.8 C-2.4 -24 -3.4 -22.8 -5.4 -24 Z', s.base],
    ],
  })
  const ball = (x: number, y: number, t: { base: string; line: string }) =>
    `<circle cx="${x}" cy="${y}" r="1.55" fill="${t.base}" stroke="${t.line}" stroke-width="0.5"/><circle cx="${x - 0.5}" cy="${y - 0.5}" r="0.4" fill="#FFFFFF"/>`
  return `<g transform="translate(22.5 153) rotate(-3) scale(0.95)">${tree}` +
    ball(-1.6, -21.6, RED) + ball(2.6, -14.4, GOLD) + ball(-4.4, -12.6, RED) + ball(5.4, -5, RED) + ball(-1, -4.6, GOLD) + ball(-7.6, -4.6, GOLD) +
    `${star(ids, 0, -33.4, 4.4, -4)}</g>`
}

type Wrap = { paper: Tone; ribbon: { base: string; shade: string; line: string } }
const WRAPS: Record<'river' | 'reef', Wrap> = {
  river: { paper: RED_TONE, ribbon: GOLD },
  reef: { paper: PINE, ribbon: RED },
}

/** A present half sunk in the floor: `soil` is the bed it sits in, heaped against its foot. */
export function gift(ids: IdSpace, water: TubeWater, x: number, y: number, deg: number, wrap: 'river' | 'reef', soil: { base: string; line: string }) {
  const { paper, ribbon } = WRAPS[wrap]
  const p = sink(paper, water, 0.06), b = ribbon
  const box = piece(ids, {
    body: 'M-8 -9 L8 -9 L7.8 2.6 L-7.8 2.6 Z', fill: p.base, line: p.line, width: 0.8,
    shades: [['M2.6 -9 L9 -9 L9 7 L2.6 7 Z', p.shade], ['M-9 -9 L9 -9 L9 -7.2 L-9 -7.2 Z', p.shade], ['M-1.7 -9 L1.7 -9 L1.7 7 L-1.7 7 Z', b.base]],
  })
  const lid = piece(ids, {
    body: 'M-9.2 -13 L9.2 -13 L9.2 -8.8 L-9.2 -8.8 Z', fill: p.base, line: p.line, width: 0.8,
    shades: [['M-10 -13 L10 -13 L10 -12 L-10 -12 Z', p.light], ['M-1.7 -14 L1.7 -14 L1.7 -8 L-1.7 -8 Z', b.base]],
  })
  const loop = (sx: number) => piece(ids, {
    body: `M0 -13 C${-1.6 * sx} -17.6 ${-6.4 * sx} -20 ${-7.6 * sx} -17 C${-8.4 * sx} -14.4 ${-4 * sx} -12.8 0 -13 Z`, fill: b.base, line: b.line, width: 0.7,
    shades: [[`M${-2 * sx} -13.6 C${-3.4 * sx} -15.8 ${-5.6 * sx} -17 ${-6.4 * sx} -15.8 C${-6.4 * sx} -14.4 ${-4 * sx} -13.6 ${-2 * sx} -13.6 Z`, b.shade]],
  })
  const knot = `<circle cx="0" cy="-13.6" r="1.7" fill="${b.base}" stroke="${b.line}" stroke-width="0.7"/>`
  // no outline under the heap, only along its top: it is the same floor, pushed up
  const rim = 'M-12.4 4.6 C-10.4 1 -6.8 0 -3.6 1.4 C-0.6 -0.8 5.4 -1 8 1.2 C10.2 1.4 11.6 2.8 12.6 4.6'
  const heap = `<path d="${rim} C8 7.8 -8 7.8 -12.4 4.6 Z" fill="${soil.base}"/><path d="${rim}" fill="none" stroke="${soil.line}" stroke-width="0.8" stroke-linecap="round"/>`
  return `<g transform="translate(${x} ${y})"><g transform="rotate(${deg})">${box}${lid}${loop(1)}${loop(-1)}${knot}</g>${heap}</g>`
}

const BEAD_LOOPS: readonly Seg[] = [
  [[18.4, 149.4], [23, 158], [36, 156], [41, 145]],
  [[50, 144], [55, 155], [68, 159], [71.8, 150.4]],
]

/** The reef's tree is the staghorn coral: gold beads between its arms, baubles under them, a star on the top. */
export function coralTree(ids: IdSpace) {
  const beads = BEAD_LOOPS.map(([a, b, c, d]) => {
    const path = `M${a.join(' ')} C${b.join(' ')} ${c.join(' ')} ${d.join(' ')}`
    return `<path d="${path}" fill="none" stroke="${GOLD.line}" stroke-width="2.4" stroke-linecap="round" stroke-dasharray="0 2.9"/><path d="${path}" fill="none" stroke="${GOLD.base}" stroke-width="1.5" stroke-linecap="round" stroke-dasharray="0 2.9"/>`
  }).join('')
  const blue = { base: '#62CDFF', shade: '#2C93CC', light: '#FFFFFF', line: '#0B3550' }
  return beads + bauble(29.4, 156, 3, 3.6, RED) + bauble(60.6, 155.4, 3, 3.6, blue) + bauble(17.4, 151, 5, 3, GOLD) + bauble(73.4, 151, 6, 3, RED) + star(ids, 50, 135.6, 6.4, 8)
}

/** A wreath hung on the anchor's shank, with berries and a bow. */
export function wreath(ids: IdSpace, water: TubeWater) {
  const c = sink(PINE, water, 0.06), R = 8.4, k = R * 0.5523
  const ring: Seg[] = [[[0, -R], [k, -R], [R, -k], [R, 0]], [[R, 0], [R, k], [k, R], [0, R]], [[0, R], [-k, R], [-R, k], [-R, 0]], [[-R, 0], [-R, -k], [-k, -R], [0, -R]]]
  const berries = [[-7.6, -3.4], [7, -4.6], [-5.4, 6.4], [8.2, 3], [0.6, -8.6]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.15" fill="${RED.base}" stroke="${RED.line}" stroke-width="0.45"/>`).join('')
  const loop = (sx: number) => piece(ids, { body: `M0 8.4 C${2 * sx} 4.6 ${7.2 * sx} 4 ${7.2 * sx} 7.8 C${7.2 * sx} 11.6 ${2.4 * sx} 11.4 0 8.4 Z`, fill: RED.base, line: RED.line, width: 0.6, shades: [[`M${1.6 * sx} 8.4 C${3.4 * sx} 6.6 ${5.8 * sx} 6.6 ${5.8 * sx} 8 C${5.6 * sx} 9.6 ${3.4 * sx} 9.4 ${1.6 * sx} 8.4 Z`, RED.shade]] })
  const tails = `<path d="M-0.6 9 L-3.6 14.6 L-1.6 14 L-0.8 15.6 L0.6 9.6 L2.2 15.2 L3 13.6 L4.8 13.8 L0.8 9 Z" fill="${RED.shade}" stroke="${RED.line}" stroke-width="0.5" stroke-linejoin="round"/>`
  return `<g transform="translate(125.4 180) rotate(6)">${mossCluster(ids, c, ring, () => 2.7, { seed: 9, every: 4, jitter: 0.5 })}${berries}${tails}${loop(1)}${loop(-1)}<circle cx="0" cy="8.5" r="1.4" fill="${RED.base}" stroke="${RED.line}" stroke-width="0.6"/></g>`
}

/** The mangrove's front root (river-life.ts, root A), which the river's lights wind down. */
const ROOT: readonly Seg[] = [[[152, -4], [110, -4], [100, 60], [102, 199]]]
const BULBS = ['#FFC800', '#FF4B4B', '#F4F9FC', '#58CC02'] as const

/** A cable wound around the root, a bulb where each turn crosses the front. */
export function rootLights() {
  const pts = samplePath(ROOT, 60)
  return Array.from({ length: 8 }, (_, k) => {
    const i = 22 + k * 4, [x, y] = nth(pts, i), w = (9 - 4.6 * (i / 60)) / 2 + 1.1
    const turn = `M${r2(x - w)} ${r2(y + 2.6)} C${r2(x - w * 0.4)} ${r2(y + 2.4)} ${r2(x + w * 0.4)} ${r2(y - 1)} ${r2(x + w)} ${r2(y - 2.4)}`
    const side = k % 2 ? 1 : -1, bx = r2(x + side * w * 0.55), by = r2(y + (side < 0 ? 2.2 : -1)), fill = nth(BULBS, k % BULBS.length)
    return `<path d="${turn}" fill="none" stroke="#0E2A1E" stroke-width="1.9" stroke-linecap="round"/><path d="${turn}" fill="none" stroke="#3F8A63" stroke-width="1" stroke-linecap="round"/>` +
      `<circle cx="${bx}" cy="${r2(by + 2.4)}" r="4" fill="${fill}" opacity="0.22"/><path d="M${bx} ${by} C${r2(bx - 2)} ${r2(by + 1.6)} ${r2(bx - 1.5)} ${r2(by + 4)} ${bx} ${r2(by + 4.9)} C${r2(bx + 1.5)} ${r2(by + 4)} ${r2(bx + 2)} ${r2(by + 1.6)} ${bx} ${by} Z" fill="${fill}" stroke="#122A22" stroke-width="0.6"/>`
  }).join('')
}

/** The fish's hat on the scene's small animals: the brim's middle at (x, y). */
export function tinyHat(x: number, y: number, rotate: number, scale: number) {
  const shapes = [...HAT_END, ...HAT_CROWN].map((s) => `<path d="${s.d}" fill="${s.fill}" stroke="${s.line ?? 'none'}" stroke-width="1.8" stroke-linejoin="round"/>`).join('')
  return `<g transform="translate(${x} ${y}) rotate(${rotate}) scale(${scale})">${shapes}</g>`
}

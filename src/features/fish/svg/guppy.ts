import { part, shade, stroke } from './helpers'
import type { Colour, FishArt, Layer } from './types'

/** Cobra: gold and black lace, lime and turquoise scales with the snakeskin left dark. */
const COBRA = {
  tail: '#FFD52E',
  tailEnd: '#FF9F1C',
  flame: '#E4DCFF',
  veil: 'rgba(206,190,255,0.62)',
  thread: '#F4F0FF',
  lace: '#15163A',
  net: '#1E2C63',
  backLight: '#B7CBF5',
  body: '#4C7DFF',
  rear: '#54B8FF',
  rearLight: '#8FB4FF',
  mid: '#45E3CF',
  front: '#B6EE3E',
  frontLow: '#46D67C',
  back: '#6A4A33',
  backScale: '#B98A55',
  belly: '#F2C48A',
  gill: '#3F2A33',
  cheekLine: '#23A99F',
  spot: '#1A1F6E',
  glint: '#2C3CB4',
  pec: 'rgba(236,246,255,0.34)',
  pecRay: '#EAF4FF',
  ring: '#B9A8F0',
  line: '#15122B',
  root: '#4C7DFF',
  flag: '#FFD52E',
  flagLace: '#15163A',
  fin: '#E4DCFF',
  rod: '#B98A55',
  jaw: '#B98A55',
  cheek: '#45E3CF',
  flash: '#54B8FF',
}
type Palette = Readonly<Record<keyof typeof COBRA, string>>
/** Red blond: a gold head and shoulders running into a solid red tail, its lace only a deeper red. */
const VERMELHO: Palette = {
  tail: '#F4432B',
  tailEnd: '#DE2C22',
  flame: '#FF6B3D',
  veil: 'rgba(255,158,126,0.82)',
  thread: '#FFD9C9',
  lace: '#D52C20',
  net: '#D2571C',
  backLight: '#FFD873',
  body: '#EF562C',
  rear: '#F26A33',
  rearLight: '#F57C3E',
  mid: '#FB9438',
  front: '#FFC23A',
  frontLow: '#FFB02E',
  back: '#C9791F',
  backScale: '#E8A033',
  belly: '#FFE2A6',
  gill: '#8E3A14',
  cheekLine: '#D98B1E',
  spot: '#FBB033',
  glint: '#FFC145',
  pec: 'rgba(255,244,224,0.36)',
  pecRay: '#FFF3DC',
  ring: '#F0912B',
  line: '#3D0D12',
  root: '#EF562C',
  flag: '#F4432B',
  flagLace: '#D52C20',
  fin: '#FF8A5C',
  rod: '#F7A24A',
  jaw: '#F0B048',
  cheek: '#FFD152',
  flash: '#FFE48E',
}
/** Blue: a navy body with a turquoise sheen and a mint tail that deepens to navy at the edge. */
const AZUL: Palette = {
  tail: '#4FE0CC',
  tailEnd: '#1C86CC',
  flame: '#2C8FE0',
  veil: 'rgba(32,58,150,0.9)',
  thread: '#6FA6F2',
  lace: '#2CB9C2',
  net: '#142A6E',
  backLight: '#5F8FE0',
  body: '#2350C8',
  rear: '#2B62DA',
  rearLight: '#3A79E8',
  mid: '#2F93E6',
  front: '#43C4EA',
  frontLow: '#35AFE0',
  back: '#1C2C5E',
  backScale: '#33508F',
  belly: '#A9DDE6',
  gill: '#101B44',
  cheekLine: '#1C86B8',
  spot: '#17307E',
  glint: '#2A56C4',
  pec: 'rgba(224,244,255,0.32)',
  pecRay: '#DDF3FF',
  ring: '#8FB8E8',
  line: '#0C1233',
  root: '#2350C8',
  flag: '#4FE0CC',
  flagLace: '#2CB9C2',
  fin: '#BFF3EC',
  rod: '#5C8FD6',
  jaw: '#4A6BAE',
  cheek: '#4CC9E6',
  flash: '#8DE6F2',
}
/** Tuxedo: the rear half in black, a pale gold front, white lilac fins. */
const TUXEDO: Palette = {
  tail: '#EFEAFF',
  tailEnd: '#D3C9F8',
  flame: '#B9ACEB',
  veil: 'rgba(240,236,255,0.8)',
  thread: '#FFFFFF',
  lace: '#D6CCF7',
  net: '#453A44',
  backLight: '#D9B45A',
  body: '#1F1B3C',
  rear: '#241F44',
  rearLight: '#2A254B',
  mid: '#241F44',
  front: '#F4CF5E',
  frontLow: '#F7DE8C',
  back: '#8A6E34',
  backScale: '#C9A344',
  belly: '#F8EBC4',
  gill: '#4A3A1C',
  cheekLine: '#C08F2B',
  spot: '#ECC258',
  glint: '#F4CF5E',
  pec: 'rgba(255,255,255,0.34)',
  pecRay: '#FFFFFF',
  ring: '#D9A93A',
  line: '#141127',
  root: '#1F1B3C',
  flag: '#EFEAFF',
  flagLace: '#D6CCF7',
  fin: '#E4DCFF',
  rod: '#4A4378',
  jaw: '#D9B04C',
  cheek: '#F6D873',
  flash: '#FBE9A8',
}

type P = readonly [number, number]
const r1 = (v: number) => Math.round(v * 10) / 10
const pt = (p: P) => `${r1(p[0])} ${r1(p[1])}`
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const at = (a: P, b: P, t: number): P => [mix(a[0], b[0], t), mix(a[1], b[1], t)]
/** The same "random" number for the same n, every time. */
const rnd = (n: number) => {
  const v = Math.sin(n * 127.1 + 11.7) * 43758.5453
  return v - Math.floor(v)
}

/** A smooth curve through the points (Catmull-Rom as cubics); `open` leaves out the leading M. */
function through(ps: readonly P[], open = false): string {
  let d = open ? '' : `M${pt(ps[0]!)}`
  for (let i = 0; i + 1 < ps.length; i++) {
    const a = ps[i]!
    const b = ps[i + 1]!
    const p = ps[i - 1] ?? a
    const q = ps[i + 2] ?? b
    d += ` C${pt([a[0] + (b[0] - p[0]) / 6, a[1] + (b[1] - p[1]) / 6])} ${pt([b[0] - (q[0] - a[0]) / 6, b[1] - (q[1] - a[1]) / 6])} ${pt(b)}`
  }
  return d
}
/** The point at `u` (0 to 1) along the same smooth curve. */
function along(ps: readonly P[], u: number): P {
  const k = Math.min(1, Math.max(0, u)) * (ps.length - 1)
  const i = Math.min(ps.length - 2, Math.floor(k))
  const t = k - i
  const [a, b] = [ps[i]!, ps[i + 1]!]
  const [p, q] = [ps[i - 1] ?? a, ps[i + 2] ?? b]
  const one = (n: 0 | 1) => a[n] + (t / 2) * (b[n] - p[n] + t * (2 * p[n] - 5 * a[n] + 4 * b[n] - q[n] + t * (3 * (a[n] - b[n]) + q[n] - p[n])))
  return [one(0), one(1)]
}
/** Height of a run of points at x. */
function heightAt(ps: readonly P[], x: number): number {
  const i = Math.max(1, ps.findIndex((p) => p[0] >= x))
  const a = ps[i - 1]!
  const b = ps[i]!
  return mix(a[1], b[1], Math.min(1, Math.max(0, (x - a[0]) / (b[0] - a[0]))))
}

/** Back and belly, traced from a side photo (Commons, cobra-green morph, CC0): 3.6 times as long as deep without the tail, the peduncle still 0.6 of the depth, a flat brow and a tiny mouth at the top of the snout. */
const TOP: P[] = [[63.6, 42.6], [67.4, 42], [74, 41], [84, 39.8], [96, 38.7], [106, 38.2], [116, 38.4], [126, 39.4], [136, 41.2], [144, 43], [150, 44.7], [153.8, 46.1]]
const LOW: P[] = [[63.6, 57.6], [67.4, 58.1], [74, 59], [88, 61.2], [100, 63.6], [111, 64.8], [122, 64.6], [131, 63], [139, 60.8], [146, 58.2], [150.4, 55.8]]
const LIP = 'C155 46.7 156 47.2 156 48.2'
const BACK = through(TOP.slice(1))
const BELLY = through(LOW.slice(1).reverse())
/** The head stops at the upper lip; the lower jaw is a fin of its own and closes the profile. */
const BODY = `${through(TOP)} ${LIP} L154 52.4 L150.4 55.8 ${through([...LOW].reverse(), true)} C60.8 53.6 60.8 46.6 63.6 42.6 Z`

/** The tail fan, opened wider than in the photo as the male does to show off: rays from the peduncle (t 0) to the edge (t 1); s runs from the upper margin (0) to the lower one (1). */
const TIPS: P[] = [[10.4, 6], [7.4, 13.4], [9.4, 22], [6, 31], [4.6, 40.6], [7, 50.4], [4.6, 60], [5, 69.6], [9.4, 78.8], [9.6, 87], [15, 94.4]]
function fan(s: number, t: number): P {
  const tip = along(TIPS, s)
  const base: P = [67.4 - 4 * Math.sin(Math.PI * s), mix(42.2, 58, s)]
  const bow = (0.5 - s) * 0.22
  const mid: P = [(base[0] + tip[0]) / 2 + (tip[1] - base[1]) * -bow, (base[1] + tip[1]) / 2 + (tip[0] - base[0]) * bow]
  const p = at(at(base, mid, t), at(mid, tip, t), t)
  return [p[0], p[1] + 1.2 * Math.sin(t * 2 * Math.PI) * (1 - t * 0.4)]
}
const steps = (n: number) => Array.from({ length: n + 1 }, (_, i) => i / n)
const margin = (s: number, to = 1) => steps(6).map((t) => fan(s, t * to))
/** The frayed rear edge: every ray ends in a point of its own length, the membrane sags between them and is torn in a few places. */
const RAYS = 24
const tipAt = (i: number) => (i === 0 || i === RAYS ? 1 : 0.985 + 0.045 * (rnd(i + 90) - 0.5))
const TAIL = (() => {
  let d = through(margin(0))
  for (let i = 0; i < RAYS; i++) {
    const torn = i === 4 || i === 10 || i === 17 || i === 21
    const dip = fan((i + 0.5) / RAYS, (torn ? 0.84 : 0.95) - 0.03 * rnd(i))
    const next = fan((i + 1) / RAYS, tipAt(i + 1))
    d += ` Q${pt(dip)} ${pt(next)}`
  }
  return `${d} ${through(margin(1).reverse(), true)} Z`
})()
/** A colour that runs out along the rays in fingers of uneven length. */
function fingers(reach: (s: number) => number, uneven: number, n: number, seed: number): string {
  const edge = steps(n).map((s, i) => fan(s, reach(s) + (i % 2 ? -uneven : uneven) * (0.4 + 1.2 * rnd(i + seed))))
  return `${through(margin(0, reach(0)))} L${pt(edge[0]!)}${through(edge, true)} L${pt(fan(1, reach(1)))}${through(margin(1, reach(1)).reverse(), true)} Z`
}

/** One dark cell of the lace, lying along the rays from (s0,t0) to (s1,t1), `w` wide in s, blunt at both ends. */
function cell(f: (s: number, t: number) => P, s0: number, t0: number, s1: number, t1: number, w: number): string {
  const s = (s0 + s1) / 2
  const t = (t0 + t1) / 2
  const e = (t1 - t0) * 0.22
  const c = w * 0.72
  return (
    `M${pt(f(s0, t0))} C${pt(f(s0 - c, t0))} ${pt(f(s - w, t - e))} ${pt(f(s - w, t))} S${pt(f(s1 - c, t1))} ${pt(f(s1, t1))} ` +
    `S${pt(f(s + w, t + e))} ${pt(f(s + w, t))} S${pt(f(s0 + c, t0))} ${pt(f(s0, t0))} Z`
  )
}
/** The cobra lace: long bars near the body that fork with the rays and break into spots toward the edge. */
const LACE = (() => {
  const out: string[] = []
  const lanes = 11
  for (let j = 0; j < lanes; j++) {
    const s = (j + 0.5) / lanes
    const fork = 0.36 + 0.16 * rnd(j + 21)
    let t = 0.11 + 0.08 * rnd(j)
    for (let k = 0; t < fork; k++) {
      const len = 0.15 + 0.16 * rnd(j * 7 + k)
      out.push(cell(fan, s, t, s + (rnd(j * 5 + k + 3) - 0.5) * 0.04, t + len, 0.026 + 0.007 * rnd(j * 3 + k)))
      t += len + 0.028
    }
    for (const side of [-1, 1]) {
      let u = t + 0.03 * rnd(j * 3 + side)
      for (let k = 0; u < 0.87; k++) {
        const len = 0.05 + 0.13 * rnd(j * 11 + k * 3 + side)
        const c = s + (side * 0.25) / lanes + (rnd(j + k * 13 + side) - 0.5) * 0.01
        out.push(cell(fan, c, u, c + (rnd(j * 2 + k + side) - 0.5) * 0.018, Math.min(0.93, u + len), 0.0125 + 0.006 * rnd(j * 9 + k + side)))
        u += len + 0.036
      }
    }
  }
  return out.join(' ')
})()

/** Fine rays in the clear membrane at the edge, each one forking on its way out. */
const forks = (f: (s: number, t: number) => P, n: number) =>
  steps(n)
    .slice(1, -1)
    .map((s) => `M${pt(f(s, 0.76))} L${pt(f(s, 0.96))} M${pt(f(s, 0.85))} L${pt(f(s + 0.45 / n, 0.92))}`)
    .join(' ')

/** The dorsal: a flag from a short base, arching up and streaming back to a frayed point over the tail. */
const D_TIP: P[] = [[94, 20.4], [87.6, 17], [79.4, 14.9], [70, 14.8], [60.6, 17.2], [51.4, 22.4]]
function flag(s: number, t: number): P {
  const b: P = [mix(104.6, 88, s), 40.6]
  const e = along(D_TIP, s)
  const mid: P = [(b[0] + e[0]) / 2 + 3 * (1 - s), (b[1] + e[1]) / 2 - 4.7 * (1 - s) + 2.4 * s]
  return at(at(b, mid, t), at(mid, e, t), t)
}
const lead = (s: number, to = 1) => steps(5).map((t) => flag(s, t * to))
const DORSAL = (() => {
  let d = through(lead(0))
  for (let i = 0; i < 13; i++) d += ` Q${pt(flag((i + 0.5) / 13, i < 4 ? 1 : i === 7 || i === 10 ? 0.86 : 0.955))} ${pt(flag((i + 1) / 13, i === 12 ? 1 : 0.97 + 0.04 * rnd(i + 2)))}`
  return `${d} ${through(lead(1).reverse(), true)} Z`
})()
const D_FIELD = `${through(lead(0))} ${through(steps(14).map((s, i) => flag(s, i < 5 ? 1 - i * 0.03 : 0.82 + (i % 2 ? 0.05 : -0.04))), true)} ${through(lead(1, 0.78).reverse(), true)} Z`
const D_LACE = [0.09, 0.26, 0.43, 0.6, 0.77, 0.92].flatMap((s, j) => {
  const out: string[] = []
  let t = 0.2 + 0.12 * rnd(j + 4)
  for (let k = 0; t < 0.76; k++) {
    const len = 0.1 + 0.16 * rnd(j * 4 + k + 1)
    out.push(cell(flag, s, t, s + 0.03 * (rnd(j + k * 5) - 0.3), t + len, 0.036 + 0.02 * rnd(j * 6 + k)))
    t += len + 0.05 + 0.03 * rnd(j + k)
  }
  return out
}).join(' ')

/** The two eye spots, navy, with the scales inside them a shade brighter: centre, then half width and half height. */
const SPOTS = [[123, 49.6, 4, 4.9], [104.4, 48.8, 3.7, 4.6]] as const
const inSpot = (x: number, y: number) => Math.min(...SPOTS.map(([cx, cy, a, b]) => Math.hypot((x - cx) / a, (y - cy) / b)))
const oval = ([x, y, a, b]: (typeof SPOTS)[number]) =>
  `M${pt([x, y - b])} C${pt([x + a * 0.8, y - b])} ${pt([x + a * 1.1, y - b * 0.3])} ${pt([x + a, y + b * 0.2])} S${pt([x + a * 0.4, y + b * 1.1])} ${pt([x - a * 0.2, y + b])} ` +
  `S${pt([x - a * 1.1, y + b * 0.4])} ${pt([x - a, y - b * 0.1])} S${pt([x - a * 0.7, y - b])} ${pt([x, y - b])} Z`
/** The flank, scale by scale on a dark net: lime behind the head, turquoise, then blue into the tail; the scales left dark draw the snakeskin, which only the cobra has. */
const tiles = (G: Palette, snakeskin: boolean): Layer[] => {
  const out: Record<string, string[]> = {}
  const rows = 10
  const r = 2.3
  for (let row = 1; row < rows; row++) {
    for (let x = 64.6 + (row % 2) * r; x < 134; x += r * 2) {
      const v = row / rows
      const top = heightAt(TOP, x)
      const h = (heightAt(LOW, x) - top) / rows
      const y = top + h * row
      const n = rnd(row * 31 + Math.round(x * 10))
      const u = x + (n - 0.5) * 12
      const dark = x < 98 ? Math.sin(x * 0.62 + 2.2 * Math.sin(row * 1.05)) + 0.5 * (n - 0.5) > 0.66 : Math.sin(x * 0.5 + row * 1.9) + 0.5 * (n - 0.5) > (v < 0.35 ? 0.45 : 0.84)
      const spot = inSpot(x, y)
      if ((snakeskin && dark && spot > 1.7) || (x > 128 && v < 0.25)) continue
      const tone = spot < 0.8 ? 'glint' : v < 0.25 && x > 78 ? (n > 0.7 ? 'backLight' : 'backScale') : u < 74 ? (n > 0.5 ? 'rear' : 'rearLight') : u < 82 ? 'rear' : u < 96 ? 'mid' : v > 0.6 && u > 108 ? 'frontLow' : 'front'
      const g = 0.86
      const H = h * g
      const R = r * g
      ;(out[tone] ??= []).push(
        `M${pt([x, y - H])} C${pt([x - R * 0.7, y - H * 0.8])} ${pt([x - R, y - H * 0.4])} ${pt([x - R, y])} C${pt([x - R, y + H * 0.4])} ${pt([x - R * 0.7, y + H * 0.8])} ${pt([x, y + H])} ` +
          `C${pt([x + R * 0.1, y + H * 0.5])} ${pt([x + R * 0.4, y + H * 0.2])} ${pt([x + R, y])} C${pt([x + R * 0.4, y - H * 0.2])} ${pt([x + R * 0.1, y - H * 0.5])} ${pt([x, y - H])} Z`,
      )
    }
  }
  const layer = (tone: string): Layer => ({ d: (out[tone] ?? []).join(' '), fill: G[tone as keyof typeof G], clip: true })
  return [...Object.keys(out).filter((t) => t !== 'glint').map(layer), shade(SPOTS.map(oval).join(' '), G.spot), layer('glint')]
}
/**
 * Guppy — Poecilia reticulata, a fancy male of the green cobra strain: a small slim body that turns from brown and lime
 * through turquoise to electric blue, two navy eye spots, the snakeskin in dark scales, and a big soft fan where the same
 * snakeskin opens into black lace on gold, frays into a clear edge, and is echoed by the long dorsal.
 */
const make = (G: Palette, snakeskin = false): FishArt => ({
  body: BODY,
  headEnd: 132,
  tailPivot: [64, 50],
  tail: [
    { d: TAIL, fill: G.veil },
    stroke(forks(fan, RAYS), G.thread, 0.45),
    { d: fingers(() => 0.87, 0.035, 26, 5), fill: G.tailEnd },
    { d: fingers(() => 0.74, 0.06, 26, 31), fill: G.tail },
    { d: fingers((s) => 0.16 + 0.36 * Math.sin(Math.PI * s), 0.1, 20, 40), fill: G.flame },
    { d: fingers((s) => 0.1 + 0.2 * Math.sin(Math.PI * s), 0.05, 20, 70), fill: G.root },
    { d: LACE, fill: G.lace },
    stroke(TAIL, G.line, 1.5),
  ],
  fins: [
    {
      name: 'dorsal',
      pivot: [104, 39.4],
      under: true,
      layers: [
        { d: DORSAL, fill: G.veil },
        stroke(forks(flag, 13), G.thread, 0.45),
        { d: D_FIELD, fill: G.flag },
        { d: D_LACE, fill: G.flagLace },
        stroke(DORSAL, G.line, 1.5),
      ],
    },
    {
      name: 'pectoral',
      pivot: [129, 56.6],
      layers: [
        part('M130 56.2 C125.4 53.2 119.6 51.6 114.8 52 C113.2 52.2 112.8 53.8 113.2 55 C111.8 55.6 111.6 57.2 112.4 58.2 C111.4 59.2 111.8 60.8 112.8 61.4 C112.6 62.8 113.8 63.8 115.4 63.6 C120.4 63 126 61 130 58.6 C130.8 57.8 130.8 56.8 130 56.2 Z', G.pec, G.pecRay, 0.5),
        stroke('M128.4 56.6 L116.2 53.8 M128 57 L114.2 56.2 M128 57.4 L113.8 59.4 M128.4 57.8 L115.8 62', G.pecRay, 0.45),
      ],
    },
    {
      name: 'jaw',
      pivot: [151.4, 53.6],
      layers: [
        { d: 'M153.6 50.8 L156 48.2 C156.6 47.2 157.5 47 157.8 47.8 C158.2 49.4 157 51.2 155.4 52.6 C154 53.8 152.2 55 150 56 C150.4 54 151.6 52.4 153.6 50.8 Z', fill: G.jaw },
        stroke('M153.8 50.6 L156 48.2 C156.6 47.2 157.5 47 157.8 47.8 C158.2 49.4 157 51.2 155.4 52.6 C154 53.8 152.4 54.8 150.4 55.8', G.line, 1.4),
      ],
    },
  ],
  layers: [
    part('M112 63.6 C108 67 103.6 69.4 99 70.4 C97.8 70.2 97.8 69.2 98.8 68.4 C101.2 66.6 103 64.8 104.6 62.6 Z', G.fin, G.line, 1),
    part('M99 61.4 C93 65 86.6 67 80.6 67.4 C79.8 66.8 80 66 81 65.8 C86 64.8 90 62.8 93.4 60.4 Z', G.rod, G.line, 1),
    part(BODY, G.body),
    // body: the dark net from the blue rear forward, the brown back, the scales with the eye spots
    shade('M71 34 L68 41 L71 44.4 L66.6 47.4 L70 50.6 L66 53.6 L69 57 L70 66 L140 70 L140 34 Z', G.net),
    shade('M78 30 L140 30 L140 47 L131 46.9 C128 45.6 125 46.2 122 45 C118.6 43.8 116 45.6 112.6 44.6 C109 43.6 106 45.4 102 44.6 C98 43.8 95 45.4 91 43.6 C87 42 83 42 78 41 Z', G.back),
    ...tiles(G, snakeskin),
    // head: the metallic gill cover and cheek, the cream throat and belly, the brown crown and snout, the gill edge
    shade('M137 30 L133.4 43 C130.4 48 130.4 54.6 134.4 60.4 L138 70 L162 70 L162 30 Z', G.cheek),
    shade('M131.8 47.4 C133.6 48 134 50 135.6 50.2 C138.4 50.4 138.2 53 136.8 54.4 C135.4 55.8 136 57.8 133.8 58.8 L132.4 57 C131 54 130.8 51 131.8 47.4 Z', G.flash),
    stroke('M140 48.4 C138.8 51.2 139 54.2 140.6 56.8', G.cheekLine, 0.8),
    shade('M76 70 L76 59.4 C82 58.8 87 60.4 92 59.8 C97 59.4 100 61.2 105 60.8 C110 60.4 113 62.2 118 61.4 C123 60.6 126 61.6 131 59.8 C135 58.2 138.6 57.8 142 57.4 C145.6 56.8 149.6 55.4 153 51.8 L160 60 L160 72 Z', G.belly),
    shade('M133 32 L132 45.6 C134 44.6 136.4 46.4 138.6 45.4 C141.4 44.2 144.6 47.6 147.4 52 C149 53.6 151.4 52.8 153.8 50.6 L162 44 L162 32 Z', G.back),
    stroke('M133.4 43 C130.4 48 130.4 54.6 134.2 60', G.gill, 1),
    // under the jaw fin: the dark inside of the mouth
    { d: 'M153.2 50.8 L155.8 48.2 L155.6 51.4 L152.4 54 Z', fill: G.line, clip: true },
    stroke(`${BACK} ${LIP}`, G.line, 1.6),
    stroke(BELLY, G.line, 1.6),
    part('M142.4 49.2 A4.6 4.6 0 1 0 151.6 49.2 A4.6 4.6 0 1 0 142.4 49.2 Z', G.ring),
  ],
  eyes: [{ cx: 147, cy: 49.2, r: 3.6 }],
})

export const guppy = make(COBRA, true)

export const guppyColours: readonly Colour[] = [
  { id: 'cobra', name: 'Cobra', art: () => guppy },
  { id: 'vermelho', name: 'Vermelho', art: () => make(VERMELHO) },
  { id: 'azul', name: 'Azul', art: () => make(AZUL) },
  { id: 'tuxedo', name: 'Tuxedo', art: () => make(TUXEDO) },
]

import { dots, part, rays, shade, stroke } from './helpers'
import type { Colour, FishArt, Layer } from './types'

/** Skin, fins and eye. The freckles and the dark patches come apart (`Marks`): only some species wear them. */
type Palette = Readonly<
  Record<
    | 'body' | 'back' | 'belly' | 'throat' | 'gill' | 'rim' | 'shoulder' | 'seam' | 'line' | 'mouth' | 'barbel' | 'barbelFar'
    | 'limb' | 'limbFar' | 'web' | 'webRay' | 'fin' | 'finRay' | 'dorsal' | 'dorsalRay' | 'dorsalSpine' | 'socket' | 'iris',
    string
  >
>
/** Corydoras sterbai: near-black brown under off-white freckles, clear fins, orange only on the paired spines. */
const STERBAI: Palette = {
  body: '#3A3130',
  back: '#2A2425',
  belly: '#E6D1BD',
  throat: '#EDDDD0',
  gill: '#4D413C',
  rim: '#231D1E',
  shoulder: '#CDBE93',
  seam: '#5C504A',
  line: '#1A1516',
  mouth: '#2A191C',
  barbel: '#DCC3B0',
  barbelFar: '#A58D7E',
  limb: '#F28C22',
  limbFar: '#C4691A',
  web: '#F0D6AE',
  webRay: '#C98A48',
  fin: '#E4DCCC',
  finRay: '#B9AD9A',
  dorsal: '#E4DCCC',
  dorsalRay: '#B9AD9A',
  dorsalSpine: '#8C8074',
  socket: '#211B1C',
  iris: '#E39A5C',
}
/** Its freckles: by place on the head, by row on the armour, and the dark dashes of belly and fins. */
const FRECKLES = {
  head: '#EAE3D2',
  crown: '#D8C493',
  nape: '#E2D5B4',
  cape: '#EAE3D2',
  ridge: '#D9CFB8',
  plate: '#EAE3D2',
  plateLow: '#E8DAC2',
  dash: '#4A3E3B',
  fin: '#2E2627',
}
/** Corydoras panda: pinkish off-white and three black patches: mask, dorsal, tail stalk. */
const PANDA: Palette = {
  body: '#EBD2C3',
  back: '#DDBDA8',
  belly: '#F7E7DC',
  throat: '#F8EAE1',
  gill: '#EFC9BB',
  rim: '#CB9C8B',
  shoulder: '#F4E0CB',
  seam: '#C09F8F',
  line: '#2B2023',
  mouth: '#4A2A2E',
  barbel: '#EFCDBF',
  barbelFar: '#C39C8E',
  limb: '#EFD8CA',
  limbFar: '#CDAF9F',
  web: '#FAEFE7',
  webRay: '#D8BBAB',
  fin: '#F6EBE2',
  finRay: '#D2BBAC',
  dorsal: '#F6EBE2',
  dorsalRay: '#D2BBAC',
  dorsalSpine: '#2A262C',
  socket: '#1B191F',
  iris: '#C9A877',
}
/** Corydoras aeneus: rust-brown head and back, a green-bronze band down a rosy tan flank, clear amber fins. */
const BRONZE: Palette = {
  body: '#AF7D57',
  back: '#885738',
  belly: '#F0D0B0',
  throat: '#F2DABD',
  gill: '#BD8D67',
  rim: '#74492F',
  shoulder: '#C2BC78',
  seam: '#6E4C38',
  line: '#27170F',
  mouth: '#3A1E18',
  barbel: '#DDB08E',
  barbelFar: '#A87C60',
  limb: '#DFA66E',
  limbFar: '#AD784A',
  web: '#F1D6B2',
  webRay: '#C08D5C',
  fin: '#EACBA0',
  finRay: '#B98754',
  dorsal: '#EACBA0',
  dorsalRay: '#B98754',
  dorsalSpine: '#9C6640',
  socket: '#35231B',
  iris: '#DDB465',
}
/** Corydoras adolfoi: pale rosy cream, a black mask and a black band along the back, a bright orange nape between them. */
const ADOLFOI: Palette = {
  body: '#EBDAC8',
  back: '#DFC9B4',
  belly: '#F7ECDF',
  throat: '#F8EEE4',
  gill: '#EED3C0',
  rim: '#C6A48B',
  shoulder: '#F6E7CF',
  seam: '#C9B09B',
  line: '#231C1F',
  mouth: '#3F272A',
  barbel: '#EACDB9',
  barbelFar: '#BD9C89',
  limb: '#EEDDCB',
  limbFar: '#C9B29E',
  web: '#FAF1E6',
  webRay: '#D5BFA9',
  fin: '#F5ECDF',
  finRay: '#CFBDA9',
  dorsal: '#F5ECDF',
  dorsalRay: '#CFBDA9',
  dorsalSpine: '#5A4E50',
  socket: '#1B181C',
  iris: '#C09A6C',
}

type P = readonly [number, number]
const r1 = (v: number) => Math.round(v * 10) / 10
const at = (p: P) => `${r1(p[0])} ${r1(p[1])}`
const mid = (a: P, b: P): P => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]

/** A soft-cornered patch filling a four-sided cell: one pale mark inside its own armour plate. */
const patch = (a: P, b: P, c: P, d: P) =>
  `M${at(mid(a, b))} Q${at(b)} ${at(mid(b, c))} Q${at(c)} ${at(mid(c, d))} Q${at(d)} ${at(mid(d, a))} Q${at(a)} ${at(mid(a, b))} Z`

/** Small marks inside the body, one layer per colour. */
const byColour = (marks: readonly { d: string; fill: string }[]): Layer[] =>
  [...new Set(marks.map((m) => m.fill))].map((fill) => shade(marks.filter((m) => m.fill === fill).map((m) => m.d).join(' '), fill))

/** Oval freckles: [x, y, half length, half height, tilt in degrees]; `nape` is the colour of those behind the eye. */
const freckles = (list: readonly (readonly [number, number, number, number, number])[], fill: string, nape = fill): Layer[] =>
  byColour(
    list.map(([x, y, w, h, deg]) => {
      const c = Math.cos((deg * Math.PI) / 180)
      const s = Math.sin((deg * Math.PI) / 180)
      const q = (u: number, v: number): P => [x + u * w * c - v * h * s, y + u * w * s + v * h * c]
      return { d: patch(q(-1, -1), q(1, -1), q(1, 1), q(-1, 1)), fill: x < 124 ? nape : fill }
    }),
  )

/** The two edges of the body, traced (levelled) from a side photo: 2.3 long to deep, the back peaking where the dorsal starts, the belly flat, the snout falling steeply to a fleshy lip with the mouth notched in under it. */
const UPPER = 'C51 50.4 55 48.8 60 47 C70 43.6 82 39.6 91 35.8 C96.4 33.4 100 32 104 31.4 C112 30.4 121 32.2 129 36.4 C137 40.6 143.5 45.8 147.6 51.8 C150 55.4 151.8 59.6 151.6 63 C151.5 65.8 150.6 67.8 149 67.8 C146.6 67.8 145.4 65.4 142.4 64.4'
const CHIN = 'C141.8 66.2 140.8 67.4 139 68.2 C135.4 69.8 131.8 71.4 128 72.7'
const LOWER = `${CHIN} C124.4 74 120.8 75.2 117 76 C104 78.4 88 78.6 76 77.2 C66 76 58 72.8 52 70.2 C49.6 69.2 47 68.6 45 68.4`
const BODY = `M45 51.6 ${UPPER} ${LOWER} C41.6 64 41.6 56 45 51.6 Z`

/** Height of the back and of the belly along the armour, read off the outline (x, back, belly). */
const PROFILE = [[42, 52.4, 68], [50, 50.4, 69.5], [58, 47.7, 72.7], [66, 45, 75.3], [74, 42.2, 76.9], [82, 39.3, 77.7], [90, 36.2, 78.1], [98, 32.9, 78], [106, 31.2, 77.5], [114, 31.5, 76.5], [122, 33.4, 74.8]] as const

/** A point on the flank: `x` along the seam line, `t` from the back (0) to the belly (1). The plates of both rows lean forward to meet at the seam. */
const flank = (x: number, t: number): P => {
  const px = x - Math.abs(t - 0.47) * 7
  const i = Math.min(PROFILE.length - 2, Math.max(0, Math.floor((px - 42) / 8)))
  const [x0, a0, b0] = PROFILE[i] ?? PROFILE[0]
  const [, a1, b1] = PROFILE[i + 1] ?? PROFILE[1]
  const k = (px - x0) / 8
  const top = a0 + (a1 - a0) * k
  return [px, top + (b0 + (b1 - b0) * k - top) * t]
}

/**
 * The freckles of the armour: one column per plate, wider toward the head. Every plate carries its own marks: small dots
 * along the back and behind the gill cover, longer and taller plate by plate until they join into the pale stripes of
 * the tail half.
 */
const armour = (S: typeof FRECKLES): Layer[] => {
  const pale: { d: string; fill: string }[] = []
  const low: string[] = []
  const dark: string[] = []
  const rows = [[0.1, 0.02], [0.225, 0.03], [0.35, 0.036], [0.475, 0.042], [0.6, 0.044], [0.72, 0.042]] as const
  let x = 46.5
  for (let i = 0; i < 15; i++) {
    const w = 3.3 + i * 0.1
    const front = i / 14
    rows.forEach(([t, tall], r) => {
      const len = w * (r === 0 ? 0.32 : 0.72 - front * 0.38)
      const h = tall * (1 - front * 0.12) * (1 + (((i * 5 + r * 3) % 4) - 1.5) * 0.06)
      const cx = x + w / 2 + (((i * 3 + r * 7) % 5) - 2) * 0.1 * front
      const d = patch(flank(cx - len, t - h), flank(cx + len, t - h), flank(cx + len, t + h), flank(cx - len, t + h))
      if (r > 3) low.push(d)
      else pale.push({ d, fill: r === 0 ? S.ridge : S.plate })
    })
    if (i > 2 && i < 14) {
      const cx = x + w / 2
      const h = 0.026 - Math.abs(i - 7) * 0.0018
      dark.push(patch(flank(cx - w * 0.32, 0.885 - h), flank(cx + w * 0.32, 0.885 - h), flank(cx + w * 0.32, 0.885 + h), flank(cx - w * 0.32, 0.885 + h)))
    }
    x += w
  }
  return [
    ...byColour(pale),
    { d: low.join(' '), fill: S.plateLow, clip: true },
    { d: dark.join(' '), fill: S.dash, clip: true },
  ]
}
/** Where one plate ends and the next begins: all that shows of the armour on a fish without freckles. */
const seams = (color: string): Layer => {
  const d: string[] = []
  for (let i = 0, x = 46.5; i < 15; x += 3.3 + i++ * 0.1) d.push(`M${at(flank(x, 0))} L${at(flank(x, 0.47))} L${at(flank(x, 0.8))}`)
  return { d: d.join(' '), fill: 'none', stroke: color, strokeWidth: 0.55, clip: true }
}

/** Fin rays fanned evenly from `root`: `from` degrees above the horizontal (pointing back), `step` apart, one length each. `sag` bows the outer rays outward, as they splay in a living tail. */
type Fan = { root: P; from: number; step: number; sag: number; lengths: readonly number[] }
const curve = (f: Fan, i: number) => {
  const deg = ((f.from - i * f.step) * Math.PI) / 180
  const len = f.lengths[i] ?? 0
  const tip: P = [f.root[0] - len * Math.cos(deg), f.root[1] - len * Math.sin(deg)]
  const c: P = [(f.root[0] + tip[0]) / 2, f.root[1] + (tip[1] - f.root[1]) * (0.5 - f.sag)]
  return { len, tip, c }
}
const fanRays = (f: Fan, color: string): Layer => stroke(f.lengths.map((_, i) => `M${at(f.root)} Q${at(curve(f, i).c)} ${at(curve(f, i).tip)}`).join(' '), color, 0.55)

/** Dark dashes across a fin, one on every ray, in rows that cross the rays without touching each other. */
const fanBars = (f: Fan, first: number, gap: number, half: number, fill: string): Layer => ({
  d: f.lengths
    .flatMap((_, i) => {
      const { len, tip, c } = curve(f, i)
      const out: string[] = []
      for (let k = first; k < len - 1.2; k += gap) {
        const t = k / len
        const on = (a: 0 | 1) => (1 - t) ** 2 * f.root[a] + 2 * (1 - t) * t * c[a] + t * t * tip[a]
        const along = (a: 0 | 1) => (2 * (1 - t) * (c[a] - f.root[a]) + 2 * t * (tip[a] - c[a])) / len
        const h = k * ((f.step * Math.PI) / 180) * 0.4
        const q = (u: number, v: number): P => [on(0) + u * half * along(0) - v * h * along(1), on(1) + u * half * along(1) + v * h * along(0)]
        out.push(patch(q(-1, -1), q(1, -1), q(1, 1), q(-1, 1)))
      }
      return out
    })
    .join(' '),
  fill,
})

const TAIL: Fan = { root: [47, 60], from: 30.5, step: 6.7, sag: 0.13, lengths: [41.6, 37.4, 32.8, 30, 28.4, 28, 28.8, 31, 34.6, 38.6] }
const DORSAL: Fan = { root: [99, 36], from: 46, step: 10.6, sag: 0, lengths: [32, 30.6, 29.6, 29, 28.2, 27] }
const ANAL: Fan = { root: [64, 70], from: -36, step: 14, sag: 0, lengths: [12.6, 17, 14] }

/** The ragged edge of a dark patch over the armour, drawn from head to tail: one tooth per plate, no two alike. `t0` and `t1` are its height (0 back, 1 belly) at each end. */
const teeth = (x0: number, x1: number, t0: number, t1: number, deep: number) => {
  const n = Math.round(Math.abs(x0 - x1) / 3.7)
  const on = (k: number, down: number): P => flank(x0 + ((x1 - x0) * k) / n, t0 + ((t1 - t0) * k) / n + down)
  return Array.from({ length: n }, (_, i) => `Q${at(on(i + 0.35, deep * (1 + (((i * 5) % 4) - 1.5) * 0.3)))} ${at(on(i + 1, 0))}`).join(' ')
}
/** The dark of a dorsal fin: dense from the root and the spine, breaking into brush strokes along the rays; `reach` is how far it runs up each ray. */
const shadow = (f: Fan, reach: readonly number[], fill: string): Layer => {
  const on = (i: number, len: number): P => {
    const deg = ((f.from - i * f.step) * Math.PI) / 180
    return [f.root[0] - len * Math.cos(deg), f.root[1] - len * Math.sin(deg)]
  }
  const strokes = reach.map((len, i) => `Q${at(on(i - 0.5, len - 3.4))} ${at(on(i, len))}`)
  return { d: `M100 34 L${at(on(-0.75, (reach[0] ?? 0) - 1.6))} ${strokes.join(' ')} L84 46 L101 42 Z`, fill }
}
const FULL_SAIL = [31, 29.4, 26.6, 24.8, 23, 21.4]
const LOW_SAIL = [20.6, 16.4, 15.4, 13.4, 14.6, 15.6]

/** The mask of the panda and the adolfoi: from the crown down through the eye to the cheek. */
const MASK =
  'M118.6 28 L134 33 C134.6 38.4 136.4 41.4 138 44.4 C139.6 47.6 139.8 51.4 138.6 54.6 C137.6 57.2 136.8 58.8 136.6 61 C136.4 63.2 135 64.8 133.4 64.2 C132 63.6 131.4 65.6 129.8 65.8 C127.8 66 127.2 63.6 126.4 61.4 C125.4 58.6 123.6 56.4 123.4 52.4 C123.2 47.6 123.6 45 121.8 41.6 C120.2 38.6 120.4 34 118.6 28 Z'
/** The panda's black tail stalk, its front edge following the plates. */
const STALK = 'M38 44 L56.6 44 C57.4 47.4 57.6 49.6 59.4 51.4 C59.2 53.2 61.2 54.4 61.6 56.4 C61 58 62.6 59.8 62.2 61.6 C61 63 61.4 64.8 60 66.2 C58.6 67.2 58.4 69.4 56.6 70.6 C53.4 72.8 50 75 38 76 Z'
/** The adolfoi's band: narrow, from the front of the dorsal to the tail. */
const BAND = `M40 40 L106.4 24 C105.4 32 106.4 37.6 104 43 L${at(flank(102.6, 0.29))} ${teeth(102.6, 42, 0.27, 0.37, 0.055)} L38 58 Z`
/** Its orange nape, between the mask and the dorsal: strong on top, fading into the shoulder. */
const ORANGE_NAPE = [
  shade('M96 24 L126 28 C126 40 126 46 122.6 51 C120.4 54.6 117.6 53.6 114.6 55.6 C111 58 107 57.4 104.4 54 C101 49.6 99 36 96 24 Z', '#F3CBA0'),
  shade('M96 24 L126 28 C126 38 125.6 41.6 122.4 44.8 C120 47.2 117.6 45.8 114.4 47.8 C110.8 50 106.6 49.6 104 46.4 C100 41 99 34 96 24 Z', '#F1902F'),
]
/** The bronze's flank: rosy tan below, a dark green-bronze band that narrows from the shoulder to the tail with a quiet gleam along it, and a rusty nape. */
const BRONZE_SHEEN = [
  shade(`M38 60 L${at(flank(110, 0.5))} C114 60 117 63 119 68 L119 74 L38 78 Z`, '#DDB08D'),
  shade('M100 24 L125 28 C124.6 35 123.4 39.6 119.6 42.4 C116.8 44.4 114.6 42.6 111.4 43 C107.4 43.2 104.6 40 103 36 C102 33.4 101.4 29 100 24 Z', '#A65D34'),
  shade(`M115 53 C114 47.4 111.6 43 109.4 40.4 C103 38.8 98 40 92 41.6 C76 46.4 60 52 42 55.4 L${at(flank(42, 0.66))} ${teeth(42, 111, 0.66, 0.73, 0.05)} C113 61.6 114.6 57.4 115 53 Z`, '#8F6B45'),
  shade(`M112 52.6 C111 47.6 109 44.4 107 42.4 C102 41.6 97.6 42.8 92 44.4 C76 49 60 54.2 42 57 L${at(flank(42, 0.6))} ${teeth(42, 108, 0.6, 0.67, 0.05)} C110.4 60.4 111.6 56.6 112 52.6 Z`, '#454938'),
  shade(`M97 55.6 C84 54.2 66 57 44 58.8 L${at(flank(44, 0.55))} ${teeth(44, 98, 0.55, 0.52, 0.06)} Z`, '#5F6A45'),
]

/** What a species wears over its skin: freckles, tones under the plate seams, patches over them, the dark of its dorsal. */
type Marks = { spots?: typeof FRECKLES; sheen?: readonly Layer[]; patches?: readonly Layer[]; sail?: readonly number[] }

/** A limb that grows out of the body: `halo` is the outline, pinched in under the fill at the root, so the line thins out to nothing there. */
const rooted = (d: string, halo: string, fill: string, line: string, width: number): Layer[] => [part(halo, line, line, width * 2), { d, fill }]

/**
 * Coridora — Corydoras sterbai, the armoured catfish of the Guaporé (Mato Grosso): pale freckles on a dark bony
 * head, turning plate by plate into the stripes of the flank and then the barred tail; thick orange spines on the
 * paired fins, a stiff sail of a dorsal, the little adipose fin, short barbels at the corners of a fleshy lip.
 * The panda, the bronze and the adolfoi share the drawing and wear their own patches instead of the freckles.
 */
const make = (C: Palette, { spots, sheen = [], patches = [], sail }: Marks): FishArt => ({
  body: BODY,
  headEnd: 119,
  tailPivot: [47, 60],
  tail: [
    part('M54 53 C49 52.4 47 51.8 44 51 C33 48 22 41.6 12 36.6 C8 34.8 4.6 35 4.2 36.8 C8 41.4 14 49 17.2 57 C18.2 59.8 18.2 62 17.4 64.6 C15 72 11.4 78.6 7.6 83 C7.4 85 10.6 85.6 14 84.2 C25 79.6 35 72.6 44 69 C47 68 49 67.6 54 67 Z', C.fin, C.line),
    fanRays(TAIL, C.finRay),
    ...(spots ? [fanBars(TAIL, 12, 4.4, 1.25, spots.fin)] : []),
  ],
  fins: [
    {
      name: 'dorsal',
      pivot: [101, 34],
      under: true,
      layers: [
        part('M103.4 32.6 C96 24 88.6 15.6 80.6 9.6 C78.4 8.4 75.4 8.8 74.6 10.8 C74.4 13 72.4 14.4 72 16.8 C71.8 19 69.8 20.6 69.8 23 C69.8 25.4 68.2 27 68.4 29.4 C68.6 32 67.8 33.4 68.4 35.6 C69 38 70 39.6 72 41.6 L84 47 L101 42 Z', C.dorsal, C.line),
        fanRays(DORSAL, C.dorsalRay),
        ...(spots ? [fanBars(DORSAL, 10, 4.4, 1.25, spots.fin)] : []),
        ...(sail ? [shadow(DORSAL, sail, C.socket)] : []),
        part('M103.4 32.6 C96 24 88.6 15.6 80.6 9.6 C79.4 9 78.2 9.4 78.4 10.4 C85.4 17.4 92.6 26 99 35.6 Z', C.dorsalSpine, C.line, 1),
      ],
    },
    {
      name: 'barbels',
      pivot: [149.6, 65.4],
      under: true,
      layers: [part('M150 64.4 C151.6 66.8 153.4 68.2 156 68.8 C153.4 69.4 151 68.4 148.8 66.4 Z', C.barbelFar, C.line, 0.6)],
    },
    {
      name: 'pectoral',
      pivot: [124, 71],
      under: true,
      layers: [part('M126 71 C123.6 78 120 84.4 115 90 C113.8 91.2 112.4 90.4 112.8 89 C114.6 83 117 76.6 120 70 Z', C.limbFar, C.line)],
    },
    {
      name: 'ventral',
      pivot: [97, 75.5],
      under: true,
      layers: [
        part('M100 75 C96 80.4 89.4 85 80.4 87.4 C78.4 87.8 77.2 86.6 78 85 C80.6 81 84 77.4 88 74 Z', C.web, C.line),
        part('M100 75 C96 80.4 89.4 85 80.4 87.4 C79 87.7 78 87.2 77.8 86.2 C85 83.4 91 79.6 96 74 Z', C.limb),
        rays([97, 74.5], [[82, 82], [86, 77.6]], C.webRay, 0.9, 0.6),
        stroke('M100 75 C96 80.4 89.4 85 80.4 87.4 C78.4 87.8 77.2 86.6 78 85 C80.6 81 84 77.4 88 74', C.line, 1.6),
      ],
    },
    {
      name: 'jaw',
      pivot: [128, 71],
      layers: [part(`M142.4 64.4 ${CHIN} L130 68.4 C133 67.4 137.4 64.8 140.2 63.6 Z`, C.throat), stroke(`M142.4 64.4 ${CHIN}`, C.line, 1.6)],
    },
    {
      name: 'pectoral',
      pivot: [121, 68.6],
      layers: [
        part('M116 69.6 C110 70 104.6 72 100.6 74.6 C97 77 95.4 79.8 96.2 82.4 C96.8 84.6 98 86.6 100.4 88 Z', C.web, C.line, 1.2),
        rays([117, 71], [[97.8, 77.8], [97.4, 81.4], [98.4, 85]], C.webRay, 0.95, 0.6),
        ...rooted(
          'M119.2 66 C113 71 106 78.6 99.8 86.6 C99 88 100.2 89.2 101.6 88.4 C110 84 117.6 78.4 123 72.4 C124.8 70 124.4 67.6 123.2 66.4 C122.2 65.2 120.6 65 119.2 66 Z',
          'M119.6 69 C114 72.4 106 79 99.8 86.6 C99 88 100.2 89.2 101.6 88.4 C109.6 84.2 116.4 79 120.6 71.6 Z',
          C.limb, C.line, 1.5,
        ),
        stroke('M118.6 69 C113 73.6 108 78.8 103.6 84', C.web, 1.1),
      ],
    },
    {
      name: 'barbels',
      pivot: [148.4, 65.4],
      layers: [
        ...rooted(
          'M145 66.2 C145 68.8 144 71.4 141.8 74 C144.6 72.2 146.4 69 146.6 65 Z',
          'M145.2 67 C145 69.4 143.8 71.8 141.8 74 C144.4 72.2 145.8 69.6 145.7 67 Z',
          C.barbel, C.line, 0.6,
        ),
        ...rooted(
          'M148.8 65.4 C149.2 69.6 149.8 73 152.4 76.4 C151.4 73 150.6 69.6 150.2 65.2 Z',
          'M149.3 67.4 C149.4 70.4 150.2 73.4 152.4 76.4 C151.4 73.4 150.5 70.4 149.9 67.4 Z',
          C.barbel, C.line, 0.6,
        ),
      ],
    },
  ],
  layers: [
    part('M60.6 48 C58 45 54.6 43.2 51.6 43 C49.4 43 49 45 49.8 46.6 L51 52 L60 52 Z', C.fin, C.line, 1.2),
    ...(spots ? [dots([[54, 46.2, 1.1]], spots.fin)] : []),
    part('M68 74 C65 79.6 59.6 84.4 53 86.6 C51.2 87 50.2 86 50.6 84.4 C51.6 80 53 75.6 55 70 Z', C.fin, C.line),
    fanRays(ANAL, C.finRay),
    ...(spots ? [fanBars(ANAL, 6.5, 3.6, 1, spots.fin)] : []),
    part(BODY, C.body),
    // tone zones: the darker back, the yellow belly with its uneven edge, the bony gill cover, the pale throat up to the lip
    shade('M40 40 L160 20 L156 60 C148 52 140 45.4 130 41.4 C120 38 108 37.6 98 40 C84 43.4 70 49 58 52 C52 53.4 46 53.6 40 54 Z', C.back),
    shade('M40 72 C52 69 60 71 68 71.8 C78 73.4 86 71.6 94 71 C102 70.4 106 68.4 112 67.6 L122 66 L128 90 L40 90 Z', C.belly),
    shade('M124 47 C118.4 52.6 117.4 61 122 72 C131 72 137.6 69 139.4 64.4 C140.4 61.4 138 60.2 135 59.4 C130 58 125.6 54 124 47 Z', C.gill),
    shade('M112 90 C113 78 116 71 121 67.6 C125 68.9 128 69 130 68.4 C133 67.4 137.4 64.8 140.2 63.6 L142.4 64.4 L142 68 L128 90 Z', C.throat),
    ...sheen,
    ...(spots ? armour(spots) : []),
    seams(C.seam),
    ...patches,
    // the freckles of the head: small and golden over the crown, larger and paler down the shoulder, wormy on the cheek
    ...(spots ? freckles([[104.4, 35.6, 1.2, 0.9, 0], [109.2, 34.2, 1, 0.8, 5], [113.4, 35, 1.2, 0.9, 5], [118, 34.4, 0.9, 0.7, 12], [121.6, 36.6, 1.1, 0.8, 22], [126, 37.4, 0.9, 0.7, 25], [129.6, 40.2, 1.1, 0.8, 28], [134, 41, 0.8, 0.65, 32], [137, 44, 1, 0.75, 40], [140.6, 46.2, 0.8, 0.65, 45], [143, 49.6, 0.9, 0.7, 50], [106.8, 39.4, 1.3, 1.1, 0], [111, 38.6, 1.1, 0.9, 10], [115.6, 39.2, 1.3, 1, 15], [119.6, 39.8, 1, 0.85, 20], [123.4, 41.4, 1.2, 0.95, 25], [126.4, 42.6, 0.8, 0.7, 30], [139, 48.8, 0.9, 0.75, 40], [146, 52.4, 0.8, 0.65, 55], [147.8, 56.2, 0.75, 0.65, 65], [139.6, 52.6, 1.1, 0.85, 40], [143.6, 54, 0.95, 0.8, 40], [145.4, 57.6, 0.9, 0.8, 30], [149.2, 59.4, 0.7, 0.6, 65]], spots.crown, spots.nape) : []),
    ...(spots ? freckles([[108.8, 43.8, 1.6, 1.3, 10], [113.2, 43, 1.3, 1.1, 0], [117.4, 44, 1.5, 1.2, 20], [121.4, 45, 1.1, 1, 20], [107.6, 48.8, 1.7, 1.4, 0], [112.2, 47.8, 1.4, 1.6, 0], [116.8, 49, 1.3, 1.6, 12], [110.4, 53, 1.9, 1.4, -8], [114.8, 54.2, 1.3, 1.8, 8], [107.8, 58.2, 1.6, 1.5, 0], [112.6, 59.4, 1.9, 1.4, 12], [110.4, 64.2, 1.8, 1.3, 0], [115, 64.6, 1.3, 1.2, -20], [123, 53.4, 1.1, 2, 18], [122.8, 59.6, 1.8, 1.2, 55], [127.2, 57.8, 2.3, 1.05, 45], [127.6, 63.4, 2.2, 1.2, 18], [133, 58.4, 2.7, 1, -10], [132.8, 62.4, 1.5, 1, -18], [138.4, 56.4, 1.8, 1, -35], [137.6, 60.4, 1.4, 0.9, -25], [141.8, 58.6, 1.1, 0.9, 0]], spots.head, spots.cape) : []),
    // the gill cover's edge, with the bright rim of the shoulder plate widening down to the fin
    shade('M120.4 51.4 C118.6 58.6 119.2 63.6 122.4 68.4 L118.8 69 C115.6 63.6 115.8 58 119 53 Z', C.shoulder),
    stroke('M123.6 47.6 C118.4 53 117.6 61.4 122.4 67.4', C.rim, 1.3),
    // the fleshy lip the barbels grow from
    shade('M153 63.4 C150.4 65 146.8 65.2 142.4 64 L144 70 L154 70 Z', C.barbel),
    stroke(`M45 51.6 ${UPPER} ${LOWER}`, C.line, 1.6),
    // the mouth: its dark inside, hidden until the jaw drops, and the short cleft above it
    shade('M133.4 68.5 C136.2 66.9 138.4 64.8 140.2 63.6 L142.4 64.4 L140.8 66.8 L134.8 69.6 Z', C.mouth),
    stroke('M142.6 64 C141.4 63 140.2 62.9 138.7 63.8', C.line, 1),
    // the eye's dark socket and copper iris; the nostril
    part('M125.8 49.4 A5.8 5.8 0 1 0 137.4 49.4 A5.8 5.8 0 1 0 125.8 49.4 Z', C.socket),
    part('M127.2 49.4 A4.4 4.4 0 1 0 136 49.4 A4.4 4.4 0 1 0 127.2 49.4 Z', C.iris),
    dots([[142, 51, 0.8]], C.line),
  ],
  eyes: [{ cx: 131.6, cy: 49.4, r: 3.6 }],
})

export const corydora = make(STERBAI, { spots: FRECKLES })

export const corydoraColours: readonly Colour[] = [
  { id: 'sterbai', name: 'Sterbai', art: () => corydora },
  { id: 'panda', name: 'Panda', art: () => make(PANDA, { patches: [shade(`${MASK} ${STALK}`, PANDA.socket)], sail: FULL_SAIL }) },
  { id: 'bronze', name: 'Bronze', art: () => make(BRONZE, { sheen: BRONZE_SHEEN }) },
  { id: 'adolfoi', name: 'Adolfoi', art: () => make(ADOLFOI, { sheen: ORANGE_NAPE, patches: [shade(`${MASK} ${BAND}`, ADOLFOI.socket)], sail: LOW_SAIL }) },
]

// What falls in, and the skin of the river it falls on, as one liquid. The skin is a row of columns that carry waves; the
// stream is wound out of the time each bit of it left the lip (draw/pour.ts); the rest are drops and bubbles.
// Screen px, seconds. No pixels here.
import type { Random } from './swim/random'

export const COLUMNS = 72
/** The most the painter draws at once. */
export const [DROPS, AIR, STRANDS] = [26, 96, 6]

/**
 * Eight sizes of pour, by what was registered: up to 600 ml each is only wider, past that it also pours for longer.
 * `wide`: half of it at the lip, px. `run`: seconds. `strands`: what it is twisted of. `force`: how hard it hits, 1 the hardest.
 */
export const SIZES = [
  { upTo: 150, wide: 15, run: 0.6, strands: 1, force: 0.08 },
  { upTo: 250, wide: 26, run: 0.6, strands: 2, force: 0.2 },
  { upTo: 400, wide: 40, run: 0.6, strands: 3, force: 0.36 },
  { upTo: 600, wide: 56, run: 0.6, strands: 4, force: 0.54 },
  { upTo: 800, wide: 67, run: 0.8, strands: 4, force: 0.64 },
  { upTo: 1100, wide: 78, run: 1.1, strands: 5, force: 0.74 },
  { upTo: 1600, wide: 90, run: 1.5, strands: 6, force: 0.86 },
  { upTo: Infinity, wide: 104, run: 2, strands: 6, force: 1 },
] as const
export type Size = (typeof SIZES)[number]
export const sizeOfPour = (ml: number): Size => SIZES.find((s) => ml <= s.upTo) ?? SIZES[7]
/** Seconds it pours for. */
export const runFor = (ml: number): number => sizeOfPour(ml).run

/** px/s²; the lip is that far over the top of the screen, and lets go at that speed. The shader falls by the same. */
export const FALL = { g: 2300, lip: 40, start: 360 }
/** Seconds before the lip opens: the sheet is still going down. */
const BEFORE = 0.26
/** Where it falls in, of the width: beside the middle, between the two numbers. */
const ACROSS = 0.457

type Drop = { x: number; y: number; vx: number; vy: number; r: number }
type Bubble = Drop & { age: number; life: number; sway: number }
export type Batch = { count: number; /** Four numbers each. */ data: Float32Array }
export type Liquid = ReturnType<typeof newLiquid>
/** px/s the water moves whoever is at this place of the screen. */
export type Shove = (x: number, y: number) => { x: number; y: number }

export function newLiquid({ next, between }: Random) {
  const [skin, rush] = [new Float32Array(COLUMNS + 1), new Float32Array(COLUMNS + 1)]
  const [dropped, aired] = [new Float32Array(DROPS * 4), new Float32Array(AIR * 4)]
  let drops: Drop[] = []
  let air: Bubble[] = []
  let queue: { at: number; run: () => void }[] = []
  let [now, width, surface, owed] = [0, 393, 200, 0]
  let size: Size = SIZES[0]
  let hit = false

  const liquid = {
    /** Nothing falls and nothing moves. */
    still: true,
    /** px it stands over its rest, column by column. */
    skin,
    /** `age`: seconds since the lip opened. `long`: seconds it runs, 0 when it is through. */
    stream: { x: 0, age: 0, long: 0, wide: 1, strands: 0, /** How much it narrows as it speeds up. */ slim: 0.4 },
    /** Per strand: x from the middle, seconds it is late, seconds it runs, half its width. */
    strands: new Float32Array(STRANDS * 4),
    /** Where it goes in: px it boils up, px the jet reaches down, how plain that is. */
    boil: { up: 0, deep: 0, on: 0 },
    /** The light that runs out through the water from the hit: where, for how long, how strong. */
    pulse: { x: 0, age: 9, k: 0 },
    pour,
    step,
    drain,
    shove: ((x, y) => shove(x, y)) as Shove,
    /** x, y, r, px it is drawn out behind itself, below 0 on its way up. */
    drops(): Batch {
      const seen = drops.slice(-DROPS)
      seen.forEach((d, i) => dropped.set([d.x, d.y, d.r, Math.min(d.r * 1.1, Math.abs(d.vy) * 0.012) * Math.sign(d.vy)], i * 4))
      return { count: seen.length, data: dropped }
    },
    /** x, y, r, how plain. */
    air(): Batch {
      const seen = air.slice(-AIR)
      seen.forEach((b, i) => aired.set([b.x, b.y, b.r * Math.min(1, 0.4 + Math.max(0, b.age) * 5), b.age < 0 ? 0 : Math.min(1, b.age / 0.08) * Math.min(1, (b.life - b.age) / 0.5)], i * 4))
      return { count: seen.length, data: aired }
    },
  }
  const { stream, strands, boil, pulse } = liquid

  /** Seconds from the lip to the river. */
  const falling = () => (-FALL.start + Math.sqrt(FALL.start ** 2 + 2 * FALL.g * (surface + FALL.lip))) / FALL.g
  const later = (seconds: number, run: () => void) => queue.push({ at: now + seconds, run })
  const spray = (x: number, vx: number, vy: number, r: number) => drops.push({ x, y: surface - 4, vx, vy, r })

  /** Lets it fall. Returns the ms until it touches the river. */
  function pour(ml: number): number {
    size = sizeOfPour(ml)
    const { wide, run, strands: many, force } = size
    strands.fill(0)
    for (let i = 0; i < many; i++) {
      // side by side at the lip and one sheet there; each falls, bends and runs dry in its own time, the middle first and last
      const off = many === 1 ? 0 : (2 * i) / (many - 1) - 1
      const out = Math.abs(off)
      const w = (many === 1 ? wide : (wide / many) * 1.42) * (1 - 0.22 * out) * between(0.9, 1.12)
      strands.set([off * (wide - w) + between(-1.5, 1.5), out * 0.055 + between(0, 0.03), run - out * between(0.06, 0.2) * Math.min(1, run), w], i * 4)
    }
    const nth = SIZES.indexOf(size)
    Object.assign(stream, { x: width * ACROSS, age: -BEFORE, long: run, wide, strands: many, slim: 0.42 - 0.026 * nth })
    hit = liquid.still = false
    // the lip closes and lets go of a few beads
    for (let i = 0; i < 1 + Math.ceil(nth * 0.75); i++) {
      later(BEFORE + 0.02 + run + i * 0.07 + between(0, 0.05), () => drops.push({ x: stream.x + between(-0.6, 0.6) * wide, y: -FALL.lip, vx: 0, vy: 300, r: Math.max(2.6, 4 + force * 5.6 - i * 1.1) }))
    }
    return (BEFORE + falling()) * 1000
  }

  /** Pushes the skin: down in the middle, up at the rim. */
  function dent(x: number, wide: number, speed: number): void {
    for (let i = 0; i <= COLUMNS; i++) {
      const d = ((i * width) / COLUMNS - x) / wide
      rush[i]! -= speed * (1 - 1.1 * d * d) * Math.exp(-d * d)
    }
  }

  function froth(x: number, count: number, wide: number): void {
    for (let i = 0; i < count; i++) {
      const side = between(-1, 1)
      air.push({ x: x + side * wide, y: surface + between(4, 14), vx: side * between(20, 120), vy: between(180, 620) * (1 - 0.45 * Math.abs(side)), r: 1.4 + 6.2 * next() ** 2.4, age: -between(0, 0.09), life: between(1.6, 3), sway: between(0, 6) })
    }
  }

  /** The stream where it meets the river. */
  function runIn(dt: number): void {
    stream.age += dt
    const { x, long } = stream
    const { wide, force: f } = size
    const since = stream.age - falling()
    const going = long > 0 && since >= 0 && since < long
    const thin = going ? Math.min(1, (long - since) / 0.22, 0.35 + since / 0.12) : 0
    boil.up += ((1 + 21 * f) * thin - boil.up) * (1 - Math.exp(-dt / (thin ? 0.07 : 0.26)))
    boil.on += (thin - boil.on) * (1 - Math.exp(-dt / (thin ? 0.09 : 0.42)))
    boil.deep = boil.on < 0.02 ? 0 : boil.deep + (34 + 300 * f - boil.deep) * (1 - Math.exp(-dt / 0.3))
    if (!going) {
      // the last of it is in: the hollow closes and throws a lump straight up
      if (long > 0 && since >= long && since - dt < long) later(0.1, () => {
        dent(x, wide * 0.5, -90 - 290 * f)
        spray(x + between(-3, 3), between(-14, 14), -250 - 310 * f, 4 + 7.5 * f)
      })
      if (since > long + 0.3) stream.long = 0
      return
    }
    const half = wide * 0.62
    if (!hit) {
      hit = true
      dent(x, half * 1.25, 110 + 440 * f)
      Object.assign(pulse, { x, age: 0, k: 0.25 + 1.25 * f })
      // the crown, thrown out and up to both sides
      for (const s of [-1, 1]) for (let i = 0; i < 1 + Math.round(4 * f); i++) spray(x + s * half * between(0.8, 1.15), s * (60 + 62 * i) * between(0.85, 1.2), -(230 + 370 * f - 62 * i) * between(0.88, 1.1), (3 + 5.4 * f - 0.6 * i) * between(0.85, 1.15))
      froth(x, 3 + Math.round(34 * f), half)
    }
    // it holds a hollow open, and the hollow heaves: that is what sends the waves out
    dent(x + between(-0.2, 0.2) * half, half * 1.1, (520 + 1350 * f) * (0.75 + 0.5 * Math.sin(stream.age * 17)) * thin * dt)
    owed += dt * thin
    if (owed < 0.05) return
    owed -= 0.05
    froth(x, 1 + Math.round(6 * f), half * 0.9)
    if (next() > 0.15 + 0.9 * f) return
    const s = next() < 0.5 ? -1 : 1
    spray(x + s * half * between(0.85, 1.1), s * between(40, 110 + 170 * f), -between(140, 260 + 290 * f), between(1.6, 2.6 + 3.8 * f))
  }

  /** Springs side by side: each is pulled by its neighbours, and a little by its own rest. */
  function wave(dt: number): void {
    const [dx, parts] = [width / COLUMNS, 4]
    const [ds, pull, thick] = [dt / parts, (250 / dx) ** 2, 95 / dx ** 2]
    for (let n = 0; n < parts; n++) {
      for (let i = 0; i <= COLUMNS; i++) {
        const [l, r] = [Math.max(0, i - 1), Math.min(COLUMNS, i + 1)]
        rush[i]! += (pull * (skin[l]! - 2 * skin[i]! + skin[r]!) - 16 * skin[i]! - 1.7 * rush[i]! + thick * (rush[l]! - 2 * rush[i]! + rush[r]!)) * ds
      }
      for (let i = 0; i <= COLUMNS; i++) skin[i] = Math.max(-48, Math.min(40, skin[i]! + rush[i]! * ds))
    }
  }

  function fly(dt: number): void {
    const under = (d: Drop) => d.vy >= 0 && d.y + d.r * 0.4 >= surface - skin[Math.min(COLUMNS, Math.max(0, Math.round((d.x / width) * COLUMNS)))]!
    for (const d of drops) {
      d.vy += FALL.g * 0.8 * dt
      d.x += d.vx * dt
      d.y += d.vy * dt
      if (under(d)) dent(d.x, Math.max(7, d.r * 1.3), 26 * d.r)
    }
    drops = drops.filter((d) => !under(d))
    for (const b of air) {
      b.age += dt
      if (b.age < 0) continue
      const [slow, up] = [Math.exp(-dt * 4.2), 24 + 9 * b.r]
      b.vx *= slow
      b.vy = -up + (b.vy + up) * slow
      b.x += (b.vx + Math.sin(b.age * 7 + b.sway) * 9) * dt
      b.y += b.vy * dt
    }
    air = air.filter((b) => b.age < b.life && !(b.age > 0.3 && b.y < surface + b.r))
  }

  function step(dt: number, w: number, top: number): void {
    ;[width, surface] = [w, top]
    if (liquid.still) return
    now += dt
    pulse.age += dt
    runIn(dt)
    const due = queue.filter((q) => q.at <= now)
    queue = queue.filter((q) => q.at > now)
    for (const q of due) q.run()
    wave(dt)
    fly(dt)
    if (stream.long || queue.length || drops.length || air.length || pulse.age < 3 || boil.on > 0.01 || skin.some((h, i) => Math.abs(h) > 0.4 || Math.abs(rush[i]!) > 4)) return
    // what is left is less than the river moves by itself
    drain()
  }

  /** Flat at once. */
  function drain(): void {
    liquid.still = true
    ;[drops, air, queue, stream.long] = [[], [], [], 0]
    skin.fill(0)
    rush.fill(0)
    Object.assign(boil, { up: 0, deep: 0, on: 0 })
    pulse.age = 9
  }

  /** It reaches the far and the deep later, and weaker. */
  const shove: Shove = (x, y) => {
    const far = Math.hypot(x - pulse.x, y - surface)
    const t = pulse.age - far / 520
    if (liquid.still || t < 0 || t > 2.2) return { x: 0, y: 0 }
    const k = pulse.k * Math.exp(-far / 460)
    return { x: Math.sign(x - pulse.x) * 95 * k * Math.exp(-t * 4), y: 120 * k * Math.cos(t * 7.5) * Math.exp(-t * 2.4) }
  }

  return liquid
}

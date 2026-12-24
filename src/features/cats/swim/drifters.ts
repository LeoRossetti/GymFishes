import { clamp, type P } from '../math'

export type Drifter = P & {
  /** Px. */
  r: number
  /** 0 gone … 1 there. */
  shown: number
  /** 0 whole … 1 burst and over. */
  burst: number
}
type Slot = Drifter & { rise: number; life: number; age: number; popped: number; use: number }
/** `rise` in px a second, down if negative; `life` in seconds. */
export type Make = { r: number; rise: number; life?: number }
export type Loose = { readonly at: P; pop(): void; move(to: P): void; end(): void }

const BURST = 0.22
const FADE = 0.3

/** A fixed handful of small things that drift: bubbles up, crumbs down. */
export class Drifters {
  readonly slots: readonly Drifter[]
  private readonly all: Slot[]
  constructor(count: number) {
    this.all = Array.from({ length: count }, () => ({ x: 0, y: 0, r: 0, shown: 0, burst: 0, rise: 0, life: 0, age: Infinity, popped: 0, use: 0 }))
    this.slots = this.all
  }

  add({ x, y }: P, { r, rise, life = 6 }: Make): Loose {
    const slot = this.all.find((s) => !s.shown) ?? this.all.reduce((old, s) => (s.age > old.age ? s : old))
    const use = slot.use + 1
    Object.assign(slot, { x, y, r, rise, life, use, age: 0, popped: 0, burst: 0, shown: 1 })
    /** Its place may have gone to another by now. */
    const mine = (f: () => void) => () => { if (slot.use === use) f() }
    return {
      get at() { return { x: slot.x, y: slot.y } },
      pop: mine(() => { slot.popped ||= 1e-3 }),
      move: (to) => mine(() => { Object.assign(slot, to, { rise: 0 }) })(),
      end: mine(() => { slot.age = Math.max(slot.age, slot.life - FADE / 2) }),
    }
  }
  update(dt: number) {
    for (const s of this.all) {
      if (!s.shown) continue
      s.age += dt
      if (s.popped) s.popped += dt
      else {
        s.y -= s.rise * dt
        s.x += Math.cos(s.age * 4 + s.r) * s.r * 1.4 * dt
      }
      s.burst = clamp(s.popped / BURST)
      s.shown = s.burst >= 1 ? 0 : clamp((s.life - s.age) / FADE)
    }
  }
}

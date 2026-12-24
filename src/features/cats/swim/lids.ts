import { rnd } from '../math'

/** Seconds into a blink: half, shut, half, open again. */
const HALF = 0.05
const SHUT = 0.14
const OPEN = 0.19

/** Fred's eyelids: always open, but for a blink. */
export class Lids {
  /** Too surprised to blink. */
  wide = false
  private t = 1
  private more = 0
  private next = rnd(2, 6)

  blink(times = 1) {
    this.t = 0
    this.more = times - 1
    this.next = rnd(5, 11)
  }
  update(dt: number) {
    this.t += dt
    if (this.more && this.t > OPEN + 0.11) { this.t = 0; this.more-- }
    else if (this.t > this.next && !this.wide) this.blink()
  }
  get state(): 'open' | 'half' | 'shut' {
    return this.t >= OPEN ? 'open' : this.t >= HALF && this.t < SHUT ? 'shut' : 'half'
  }
}

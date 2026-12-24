import { ease, rnd, type P } from '../math'

/** Seconds from the eye to the brain. */
export const LATE = 0.5
type Aim = 'us' | 'her' | 'nowhere' | 'thing'
const IDLE: readonly Aim[] = ['us', 'us', 'her', 'nowhere']

/** Where Fred's eyes are. Whatever he is meant to see, he sees half a second later. */
export class Gaze {
  /** How far his pupils have gone, in units of his drawing. */
  x = 0
  y = 0
  /** Something to look at; without it he looks at whatever crosses his mind. */
  at: P | null = null
  private mind: Aim = 'us'
  private seen: Aim = 'us'
  private late = 0
  private left = 2
  private last: P = { x: 0, y: 0 }

  update(dt: number, { pos, dir, size }: { pos: P; dir: number; size: number }, her: P) {
    this.left -= dt
    if (this.left < 0) { this.mind = IDLE[Math.floor(rnd(0, IDLE.length))]!; this.left = rnd(1.8, 4.5) }
    if (this.at) this.last = this.at
    const next = this.at ? 'thing' : this.mind
    this.late = next === this.seen ? 0 : this.late + dt
    if (this.late > LATE) this.seen = next
    const to = this.seen === 'thing' ? this.last : this.seen === 'her' ? her : null
    const [x, y] = to ? [((to.x - pos.x) * dir) / size, (to.y - pos.y) / size] : this.seen === 'nowhere' ? [0.5, -0.9] : [0, 0]
    this.x = ease(this.x, 2 * Math.tanh(1.6 * x), dt, 0.05)
    this.y = ease(this.y, Math.tanh(1.6 * y), dt, 0.05)
  }
}

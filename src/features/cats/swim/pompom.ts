import { clamp } from '../math'

/** The hanging end of a santa hat: it trails behind a swimmer, and hangs down from a head that tips. */
export class Pompom {
  /** Degrees, + up and back. */
  angle = 0
  private speed = 0

  update(dt: number, pace: number, nod: number) {
    const rest = clamp(pace * 9 - nod * 0.5, -26, 34)
    this.speed += ((rest - this.angle) * 90 - this.speed * 6) * dt
    this.angle += this.speed * dt
  }
}

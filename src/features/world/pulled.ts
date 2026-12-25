// The shore under a finger, seen from the engine: how far up the ground is in this frame, and the river squeezed by it.
import type { Finger } from './glass'
import { roomOf } from './marks'
import type { Shoal } from './shoal'
import type { Cat } from './sides'
import { liftNow, type Shot } from './shot'
import { squeezeOf, type Squeeze } from './squeeze'

/** How fast what is left of another screen's shore goes back down, 1/s. */
const EASE = 6.2
/** px between the fish and the thermometer. */
const EDGE = 6

export type Pulled = {
  /** Null while nothing is pulled. */
  now: () => Squeeze | null
  /** The ground goes where the finger has it in the same frame; only from one screen to another it glides. */
  step: (shot: Shot, cameraX: number, width: number, dt: number) => void
  /** What a finger on the picture is on, in the water the fish know. */
  through: (x: number, y: number, cameraX: number) => Finger
}

export function newPulled(shoal: Pick<Shoal, 'actors'>, cat: () => Cat | null): Pulled {
  let [px, left, held] = [0, 0, false]
  let squeeze: Squeeze | null = null
  let lanes: string[] = []

  function fromTheLeft({ cast }: Shot, cameraX: number): string[] {
    const at = (key: string) => shoal.actors.find((a) => a.key === key && !a.leaving)?.mind.s.x
    const xOf = (key: string) => (at(key) ?? (cat()?.x ?? 0) + cameraX) - cameraX
    return cast.filter((s) => s.ml !== null && !s.ghost).map((s) => s.key).sort((a, b) => xOf(a) - xOf(b))
  }

  return {
    now: () => squeeze,
    step(shot, cameraX, width, dt) {
      const to = liftNow()
      if (held !== (to !== null)) [held, left] = [to !== null, px - (to ?? 0)]
      left = Math.abs(left) < 0.5 ? 0 : left * Math.exp(-EASE * dt)
      px = Math.min((to ?? 0) + left, Math.max(0, shot.bottom - shot.top - 1))
      if (px > 0 && !squeeze) lanes = fromTheLeft(shot, cameraX)
      squeeze = px > 0 ? squeezeOf(shot, px, lanes, roomOf(shot, width, EDGE).right) : null
    },
    through(x, y, cameraX) {
      if (!squeeze) return { x, y }
      for (const { swimmer, mind: { s, tall } } of shoal.actors) {
        const p = squeeze.fish(swimmer, { x: s.x - cameraX, y: s.y }, tall, s.length)
        const [dx, dy] = [(x - p.x) / p.k, (y - p.y) / p.k]
        if (Math.abs(dx) < s.length / 2 && dy > -tall[0] && dy < tall[1]) return { x: s.x - cameraX + dx, y: s.y + dy }
      }
      return { x, y: squeeze.back(y) }
    },
  }
}

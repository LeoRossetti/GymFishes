// The small things in the water: bubbles going up, crumbs sinking, and the ring where a finger landed.
import type { Rgb } from './draw/gl'
import type { Speck } from './draw/parts'
import type { Bubble } from './swim/pond'
import type { Random } from './swim/random'

type Thing = { kind: Speck['kind']; /** Panorama x for what is in the water, screen x for a ring. */ x: number; y: number; r: number; age: number; life: number; sway: number }
export type Specks = ReturnType<typeof newSpecks>

const RING = { from: 9, to: 46, life: 0.7 }
const CRUMB: Rgb = [0.93, 0.76, 0.45]

export function newSpecks(rnd: Random) {
  let all: Thing[] = []
  const add = (kind: Thing['kind'], x: number, y: number, r: number, life: number, age = 0) => all.push({ kind, x, y, r, age, life, sway: rnd.between(0, 6) })
  return {
    blow({ x, y, count }: Bubble): void {
      for (let i = 0; i < count; i++) add('bubble', x + rnd.between(-4, 4), y, rnd.between(1.6, 3.8), 9, -i * 0.13 - rnd.between(0, 0.08))
    },
    crumbs(x: number, y: number): void {
      for (let i = 0; i < 5; i++) add('crumb', x + rnd.between(-26, 26), y + rnd.between(-8, 6), rnd.between(1.6, 2.6), rnd.between(2.6, 4.2), -i * 0.07)
    },
    ring(x: number, y: number): void {
      add('ring', x, y, 0, RING.life)
    },
    step(dt: number, surface: number): void {
      for (const t of all) {
        t.age += dt
        if (t.age < 0 || t.kind === 'ring') continue
        const wobble = Math.sin(t.age * (t.kind === 'bubble' ? 7 : 2.4) + t.sway)
        t.x += wobble * (t.kind === 'bubble' ? 10 : 7) * dt
        t.y += (t.kind === 'bubble' ? -(34 + 9 * t.r) * Math.min(1, 0.3 + t.age) : 15) * dt
      }
      all = all.filter((t) => t.age < t.life && !(t.kind === 'bubble' && t.y < surface + 4))
    },
    /** For the painter: `camX` turns the panorama's x into the screen's. */
    shown(camX: number, light: Rgb): Speck[] {
      return all.flatMap((t): Speck[] => {
        if (t.age < 0) return []
        const k = t.age / t.life
        if (t.kind === 'ring') {
          const out = 1 - (1 - k) ** 3
          return [{ kind: 'ring', x: t.x, y: t.y, r: RING.from + (RING.to - RING.from) * out, colour: light, alpha: 0.62 * (1 - k) ** 1.6, width: 2.2 - 1.1 * out }]
        }
        const alpha = Math.min(1, t.age / 0.15) * Math.min(1, (t.life - t.age) / 0.6)
        return [{ kind: t.kind, x: t.x - camX, y: t.y, r: t.r, colour: t.kind === 'crumb' ? CRUMB : light, alpha }]
      })
    },
  }
}

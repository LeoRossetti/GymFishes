// Where the camera stands: sideways in the panorama (the river from 0, the sea after it), and how much of the water's
// depth it sees. It glides, and never bounces.
import { depthsOf } from './depth'
import type { Biome, Shot } from './shot'

/** The two halves as the painter made them (`scenery/`, which is too heavy to load just for this; a test compares). */
const PLACES: Record<Biome, { width: number; home: number }> = { rio: { width: 1500, home: 388 }, mar: { width: 1500, home: 388 } }

/** Where the river ends and the sea begins, in panorama px. */
export const MOUTH = PLACES.rio.width
export const PANORAMA = MOUTH + PLACES.mar.width

/** Where a screen without `scroll` stands in the panorama. */
export const homeOf = (biome: Biome) => (biome === 'rio' ? 0 : MOUTH) + PLACES[biome].home

/** ml of the water's colours at the floor: totals of a month are darker than a day, but not a hundred times. */
export const inkAt = (floorMl: number) => (floorMl <= 2000 ? floorMl : Math.min(5200, 2000 + 700 * Math.log2(floorMl / 2000)))

export type Aim = { x: number; surface: number; floor: number; pad: number; ink: number; scrolled: boolean }

export function aimAt(shot: Shot): Aim {
  const { surface, floor, pad } = depthsOf(shot)
  return { x: shot.scroll ?? homeOf(shot.biome), surface, floor, pad, ink: inkAt(shot.floorMl), scrolled: shot.scroll !== undefined }
}

const GLIDING = ['x', 'surface', 'floor', 'pad', 'ink'] as const
type Glide = Record<(typeof GLIDING)[number], number>
export type Camera = Glide & {
  still: boolean
  aim: Aim
  /** What is left of the way, and how fast it goes. */
  off: Glide
  speed: Glide
}

const none = (): Glide => ({ x: 0, surface: 0, floor: 0, pad: 0, ink: 0 })

export function newCamera(aim: Aim): Camera {
  const { x, surface, floor, pad, ink } = aim
  return { x, surface, floor, pad, ink, still: true, aim, off: none(), speed: none() }
}

/** Radians per second of the critically damped spring: there in about 0.9 s. */
const PULL = 6.2

export function steer(cam: Camera, aim: Aim, dt: number): void {
  // under a finger the panorama is the scroller's: only what was left of an earlier way still glides
  const held = aim.scrolled && cam.aim.scrolled
  for (const k of GLIDING) if (aim[k] !== cam.aim[k] && !(held && k === 'x')) cam.off[k] += cam.aim[k] - aim[k]
  cam.aim = aim
  let left = 0
  const decay = Math.exp(-PULL * dt)
  for (const k of GLIDING) {
    const push = (cam.speed[k] + PULL * cam.off[k]) * dt
    cam.off[k] = (cam.off[k] + push) * decay
    cam.speed[k] = (cam.speed[k] - PULL * push) * decay
    left = Math.max(left, Math.abs(cam.off[k]) + Math.abs(cam.speed[k]) * 0.1)
    if (Math.abs(cam.off[k]) < 0.02 && Math.abs(cam.speed[k]) < 0.1) cam.off[k] = cam.speed[k] = 0
    cam[k] = aim[k] + cam.off[k]
  }
  cam.still = left < 0.05
}

/** There at once. */
export function settleCamera(cam: Camera, aim: Aim): void {
  Object.assign(cam, newCamera(aim))
}

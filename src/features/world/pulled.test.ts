import { renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { newPulled } from './pulled'
import type { Shoal } from './shoal'
import { clearShot, setLift, useShot, type Shot } from './shot'

const fish = (key: string, x: number, y: number) => ({ key, leaving: false, swimmer: { key, fish: 'betta', ml: 1000 }, mind: { s: { x, y, length: 120 }, tall: [40, 30] } })
const shoal = { actors: [fish('me', 700, 260), fish('ana', 640, 400)] } as unknown as Pick<Shoal, 'actors'>
const hoje = { biome: 'rio', top: 170, bottom: 540, fullMl: 2000, scale: true, cast: shoal.actors.map((a) => a.swimmer) } as Shot
/** The panorama stands at 500. */
const CAM = 500

afterEach(clearShot)

/** A screen that has just come says where its shore is before a finger can: down. */
function there() {
  renderHook(() => useShot(hoje))
  const pulled = newPulled(shoal, () => null)
  setLift('shore', 0, hoje.bottom)
  pulled.step(hoje, CAM, 393, 1 / 60)
  return pulled
}

describe('the pulled shore', () => {
  it('is where the finger has it in the same frame, however long that frame was', () => {
    const pulled = there()
    expect(pulled.now()).toBeNull()
    for (const px of [30, 180, 90]) {
      setLift('shore', px, hoje.bottom)
      pulled.step(hoje, CAM, 393, 1 / 60)
      expect(pulled.now()!.lift).toBeCloseTo(px, 6)
    }
  })

  it('glides back once its screen has gone, and at rest is there at once', () => {
    const pulled = there()
    setLift('shore', 200, hoje.bottom)
    pulled.step(hoje, CAM, 393, 1 / 60)
    setLift('shore', null)
    pulled.step(hoje, CAM, 393, 1 / 60)
    expect(pulled.now()!.lift).toBeGreaterThan(150)
    for (let i = 0; i < 90; i++) pulled.step(hoje, CAM, 393, 1 / 60)
    expect(pulled.now()).toBeNull()
    setLift('shore', 200, hoje.bottom)
    pulled.step(hoje, CAM, 393, Infinity)
    setLift('shore', null)
    pulled.step(hoje, CAM, 393, Infinity)
    expect(pulled.now()).toBeNull()
  })

  it('finds the fish a finger is on where the picture shows it', () => {
    const pulled = there()
    setLift('shore', 230, hoje.bottom)
    pulled.step(hoje, CAM, 393, 1 / 60)
    for (const { swimmer, mind: { s, tall } } of shoal.actors) {
      const p = pulled.now()!.fish(swimmer, { x: s.x - CAM, y: s.y }, tall, s.length)
      const at = pulled.through(p.x + 6 * p.k, p.y - 4 * p.k, CAM)
      expect(at.x).toBeCloseTo(s.x - CAM + 6, 6)
      expect(at.y).toBeCloseTo(s.y - 4, 6)
    }
  })
})

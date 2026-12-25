import { describe, expect, it } from 'vitest'
import { depthsOf, depthY } from './depth'
import { tagAt } from './NameTags'
import type { Shot, Swimmer } from './shot'
import { squeezeOf } from './squeeze'

const me: Swimmer = { key: 'me', fish: 'tambaqui', ml: 2000 }
const ana: Swimmer = { key: 'ana', fish: 'betta', ml: 0 }
const hoje: Shot = { biome: 'rio', top: 170, bottom: 540, fullMl: 2000, cast: [me, ana] }
/** All the way up a river of 120 px is left. */
const MOST = 250

describe('the river under a shore that is pulled up', () => {
  it('has its floor where the shore is, to the pixel, and its surface where it was', () => {
    for (const lift of [1, 37, 140, MOST]) {
      const s = squeezeOf(hoje, lift)
      expect(s.y(540)).toBeCloseTo(540 - lift, 9)
      expect(s.y(170)).toBeCloseTo(170, 9)
      expect(s.shot).toEqual({ ...hoje, bottom: 540 - lift })
    }
  })

  it('has everybody on the scale it shows: 1 L is still at 1 L', () => {
    for (const ml of [0, 500, 1000, 2000]) expect(squeezeOf(hoje, 140).y(depthY(ml, hoje))).toBeCloseTo(depthY(ml, { ...hoje, bottom: 400 }), 9)
  })

  it('moves with the finger: a pixel more is never a jump', () => {
    const { zero, full } = depthsOf(hoje)
    for (const y of [full, 300, zero, 520])
      for (let lift = 1; lift <= MOST; lift++) {
        const step = squeezeOf(hoje, lift - 1).y(y) - squeezeOf(hoje, lift).y(y)
        expect(step).toBeGreaterThanOrEqual(-1e-9)
        expect(step).toBeLessThanOrEqual(1 + 1e-9)
      }
  })

  it('keeps every fish whole in what is left of the water', () => {
    // how far a fish with its fins and its hat reaches over and under its middle at rest
    const tall: [number, number] = [58, 44]
    for (const s of [me, ana])
      for (let lift = 0; lift <= MOST; lift += 10) {
        const squeezed = squeezeOf(hoje, lift)
        const { y, k } = squeezed.fish(s, { x: 150, y: depthY(s.ml!, hoje) }, tall, 128)
        expect(y - tall[0] * k).toBeGreaterThan(170)
        expect(y + tall[1] * k).toBeLessThan(540 - lift)
      }
  })

  it('still shows a fish higher for every 500 ml, also in the least water: the ghost of what you type is no use behind you', () => {
    const at = (ml: number) => squeezeOf(hoje, MOST).fish({ ...me, ml }, { x: 150, y: Math.min(540 - 44, depthY(ml, hoje)) }, [40, 32], 128).y
    for (const ml of [0, 500, 1000, 1500]) expect(at(ml) - at(ml + 500)).toBeGreaterThan(5)
  })

  it('leaves the name of a fish its place under it when all of the shore is up', () => {
    for (const s of [me, ana])
      for (const tall of [[58, 44], [150, 150]] as [number, number][]) {
        const { y, k } = squeezeOf(hoje, MOST).fish(s, { x: 150, y: Math.max(170 + tall[0], Math.min(540 - tall[1], depthY(s.ml!, hoje))) }, tall, 128)
        const { y: tag } = tagAt({ key: s.key, x: 150, y, down: tall[1] * k }, 20, { ...hoje, bottom: 540 - MOST }, 393)
        expect(tag).toBeGreaterThanOrEqual(y + tall[1] * k)
      }
  })

  it('makes a fish smaller little by little, and leaves it alone where nothing is pulled', () => {
    const k = (lift: number) => squeezeOf(hoje, lift).fish(me, { x: 150, y: 300 }, [30, 30], 128).k
    expect(k(0)).toBe(1)
    let last = 1
    for (let lift = 1; lift <= MOST; lift++) {
      expect(k(lift)).toBeLessThanOrEqual(last)
      expect(last - k(lift)).toBeLessThan(0.01)
      last = k(lift)
    }
    expect(last).toBeGreaterThan(0.45)
  })

  it('brings two who swam one over the other side by side as the water gets low, each to the nearer side, without a jump', () => {
    const wide = 301
    for (const [left, right] of [[me, ana], [ana, me]] as const) {
      const at = (lift: number, x: number) => {
        const s = squeezeOf(hoje, lift, [left.key, right.key], wide)
        const [a, b] = [left, right].map((w, i) => ({ ...s.fish(w, { x: x + i * 4, y: depthY(w.ml!, hoje) }, [40, 32], 128), half: 64 }))
        return [a!, b!] as const
      }
      for (const x of [72, 150, 225]) {
        let last = at(0, x)
        expect([last[0].x, last[1].x]).toEqual([x, x + 4])
        for (let lift = 1; lift <= MOST; lift++) {
          const now = at(lift, x)
          now.forEach((n, i) => expect(Math.abs(n.x - last[i]!.x)).toBeLessThan(1.6))
          last = now
        }
        const [a, b] = last
        expect(b.x - b.half * b.k - (a.x + a.half * a.k)).toBeGreaterThan(0)
        expect(a.x - a.half * a.k).toBeGreaterThan(0)
        expect(b.x + b.half * b.k).toBeLessThan(wide)
      }
    }
  })

  it.each([128, 141, 168])('never pushes a tail off the screen, %i px long: a fish reaches further back than to its nose', (length) => {
    const [wide, tail, nose] = [301, 0.6, 0.4]
    for (let lift = 1; lift <= MOST; lift++) {
      const s = squeezeOf(hoje, lift, ['me', 'ana'], wide)
      // tail to the edge on either side of the river, each in its own half
      const left = s.fish(me, { x: length * tail + 6, y: 300 }, [40, 32], length)
      const right = s.fish(ana, { x: wide - length * tail - 6, y: 300 }, [40, 32], length)
      expect(left.x - length * tail * left.k).toBeGreaterThan(0)
      expect(right.x + length * tail * right.k).toBeLessThan(wide)
      expect(left.x + length * nose * left.k).toBeLessThan(wide)
    }
  })

  it('knows what a finger on the squeezed picture is on', () => {
    const s = squeezeOf(hoje, 180)
    for (const y of [100, 180, 260, 330, 470, 539, 600]) expect(s.back(s.y(y))).toBeCloseTo(y, 6)
  })
})

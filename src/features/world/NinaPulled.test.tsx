import { createRef, useImperativeHandle, type Ref } from 'react'
import { render } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { NinaHandle } from '@/features/cats/NinaEFred'
import { Nina, waterOf, type Pets } from './Nina'
import type { Shot, Swimmer } from './shot'
import { squeezeOf } from './squeeze'

const where = vi.hoisted(() => ({ x: 0, y: 0 }))
vi.mock('@/features/cats/living', () => ({
  LivingNina: ({ ref }: { ref: Ref<NinaHandle> }) => {
    useImperativeHandle(ref, () => ({ eat() {}, tap: (x: number, y: number) => Math.hypot(x - where.x, y - where.y) < 5, at: () => ({ ...where }) }) as NinaHandle)
    return null
  },
}))

const nina: Swimmer = { key: 'me', fish: 'nina', ml: 2000 }
const hoje: Shot = { biome: 'rio', top: 170, bottom: 540, fullMl: 2000, cast: [nina] }

describe('Nina while the shore is pulled up', () => {
  it('is whole in what is left of the river wherever she just is, and a finger still finds her', () => {
    const pets = createRef<Pets>() as { current: Pets }
    pets.current = new Map()
    const { container } = render(<Nina shot={hoje} swimmer={nina} width={393} still={false} pets={pets} x={() => 0} onReady={() => {}} />)
    const pet = pets.current.get('me')!
    const { target } = waterOf(hoje, nina, 393)
    // still on her way up from the ground, and there
    for (const y of [target.y, 400, 460]) {
      Object.assign(where, { x: 120, y })
      for (const lift of [60, 180, 250]) {
        pet.press(squeezeOf(hoje, lift, ['me'], 300))
        const seen = pet.seen()!
        expect(seen.y - seen.tall / 2).toBeGreaterThanOrEqual(170)
        expect(seen.y + seen.tall / 2).toBeLessThanOrEqual(540 - lift)
        expect(pet.tap(seen.x, seen.y)).toBe(true)
        // the picture of her goes to where she is said to be
        const root = container.querySelector<HTMLElement>('[data-swimmer]')!
        const [, tx, ty, k] = /translate\(([-\d.e]+)px, ([-\d.e]+)px\) scale\(([\d.]+)\)/.exec(root.style.transform)!.map(Number)
        expect(target.x + (120 - target.x) * k! + tx!).toBeCloseTo(seen.x, 1)
        expect(target.y + (y - target.y) * k! + ty!).toBeCloseTo(seen.y, 1)
      }
    }
    pet.press(null)
    expect(pet.seen()).toEqual(pet.at())
  })
})

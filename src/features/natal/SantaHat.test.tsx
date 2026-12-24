import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { render } from '@testing-library/react'
import { FISH_IDS } from '@/features/fish/catalog'
import { Fish, type FishState } from '@/features/fish/Fish'
import { isDrawn, preloadArt } from '@/features/fish/svg'
import { pinToday } from './natal.fixture'

const hatOf = (root: ParentNode) => root.querySelector<SVGGElement>('[data-natal="gorro"]')
const draw = (variant: (typeof FISH_IDS)[number], state: FishState = 'still') =>
  render(<Fish variant={variant} state={state} />).container

beforeAll(() => preloadArt())
afterEach(() => void vi.useRealTimers())

describe('the santa hat', () => {
  // Nina and Fred wear their own, tested in features/cats
  it.each(FISH_IDS.filter(isDrawn))('is on the %s in December, placed on the head by its own row', (id) => {
    pinToday('natal')
    const hat = hatOf(draw(id))
    expect(hat).not.toBeNull()
    expect(hat?.getAttribute('transform')).toMatch(/^translate\([\d.]+ [\d.]+\) rotate\(-?[\d.]+\) scale\([\d.]+\)$/)
    // painted after the eyes, so no fin or eye is drawn over it
    expect(hat?.nextElementSibling).toBeNull()
  })

  it('is on no fish in January', () => {
    pinToday('janeiro')
    for (const id of FISH_IDS) expect(hatOf(draw(id)), id).toBeNull()
  })

  it('may rise above the box of a tall fish, only while the event is on', () => {
    pinToday('natal')
    expect(draw('betta').querySelector('svg')?.style.overflow).toBe('visible')
    pinToday('janeiro')
    expect(draw('betta').querySelector('svg')?.style.overflow).toBe('')
  })

  it('stays red on a locked silhouette: its colours are inline, over the one-colour rule', () => {
    pinToday('natal')
    const paths = [...(hatOf(draw('whale', 'locked'))?.querySelectorAll('path') ?? [])]
    expect(paths.length).toBeGreaterThan(0)
    expect(paths.every((p) => p.style.fill !== '')).toBe(true)
    expect(paths.map((p) => p.style.fill)).toContain('rgb(229, 56, 59)') // RED.base
  })

  it('swings its pompom only on a swimming fish', () => {
    pinToday('natal')
    expect(draw('tambaqui', 'idle').querySelector('.natal-pompom')).not.toBeNull()
    expect(draw('tambaqui', 'still').querySelector('.natal-pompom')).toBeNull()
    expect(draw('tambaqui', 'locked').querySelector('.natal-pompom')).toBeNull()
  })
})

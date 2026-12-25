import { beforeAll, describe, expect, it } from 'vitest'
import { act, render, screen, waitFor } from '@testing-library/react'
import { FISH_IDS, fishName, fishOf, isMystery } from './catalog'
import { Fish } from './Fish'
import { artNow, isDrawn, loadArt, preloadArt } from './svg'

const paths = (root: ParentNode) => [...root.querySelectorAll('g path')].map((p) => p.getAttribute('d'))

describe('Fish before its art arrives', () => {
  it('keeps its place empty, then fades in', async () => {
    const { container } = render(<Fish variant="pirarucu" size={64} />)
    const svg = container.querySelector('svg')
    expect(svg).toHaveAttribute('width', '64')
    expect(paths(container)).toEqual([])
    await act(async () => void (await loadArt('pirarucu')))
    expect(container.querySelector('svg')).toBe(svg)
    expect(paths(container).length).toBeGreaterThan(0)
    expect(container.querySelector('.fish-in')).not.toBeNull()
  })

  it('is just there, with no fade, when the art was already loaded', async () => {
    await loadArt('pirarucu')
    const { container } = render(<Fish variant="pirarucu" />)
    expect(paths(container).length).toBeGreaterThan(0)
    expect(container.querySelector('.fish-in')).toBeNull()
  })
})

describe('Fish', () => {
  beforeAll(() => preloadArt())

  it('renders every variant as an svg sized from the width', () => {
    for (const id of FISH_IDS) {
      const { container, unmount } = render(<Fish variant={id} size={64} />)
      const svg = container.querySelector('svg')
      expect(svg).toHaveAttribute('data-fish', id)
      expect(svg).toHaveAttribute('width', '64')
      expect(svg).toHaveAttribute('height', '40')
      unmount()
    }
  })

  it('paints the tail, the far fins, the body, the near fins and the eyes, in that order', () => {
    for (const id of FISH_IDS.filter(isDrawn)) {
      const art = artNow(id)
      if (!art) throw new Error(`no art for ${id}`)
      const { container, unmount } = render(<Fish variant={id} />)
      const fins = (under: boolean) => art.fins.filter((f) => Boolean(f.under) === under).flatMap((f) => f.layers)
      const inOrder = [...art.tail, ...fins(true), ...art.layers, ...fins(false)].map((l) => l.d)
      expect(paths(container).slice(0, inOrder.length), id).toEqual(inOrder)
      const lastPath = container.querySelectorAll('g path')[inOrder.length - 1]
      const eye = container.querySelector('circle')
      expect(eye && lastPath && lastPath.compareDocumentPosition(eye) & Node.DOCUMENT_POSITION_FOLLOWING, id).toBeTruthy()
      unmount()
    }
  })

  it('wears the colour it is given, the default without one', async () => {
    await loadArt('guppy', 'azul')
    const plain = render(<Fish variant="guppy" />)
    const blue = render(<Fish variant="guppy" colour="azul" />)
    const unknown = render(<Fish variant="guppy" colour="roxo" />)
    const fills = (root: ParentNode) => [...root.querySelectorAll('g path')].map((p) => p.getAttribute('fill'))
    expect(fills(blue.container)).not.toEqual(fills(plain.container))
    expect(fills(unknown.container)).toEqual(fills(plain.container))
  })

  it('idle wags the tail and bobs; still does neither', () => {
    const idle = render(<Fish variant="betta" state="idle" />)
    expect(idle.container.querySelector('.fish-tail')).not.toBeNull()
    expect(idle.container.querySelector('.fish-bob')).not.toBeNull()
    idle.unmount()
    const still = render(<Fish variant="betta" state="still" />)
    expect(still.container.querySelector('.fish-tail')).toBeNull()
    expect(still.container.querySelector('.fish-bob')).toBeNull()
  })

  it('locked is a silhouette with no outline', () => {
    const { container } = render(<Fish variant="shark" state="locked" />)
    expect(container.querySelector('svg')).toHaveClass('fish-locked')
    expect(container.querySelector('.fish-tail')).toBeNull()
  })

  it('a locked mystery is a "?", the same one for all, never its silhouette', () => {
    const marks = FISH_IDS.filter(isMystery).map((id) => {
      const { container, unmount } = render(<Fish variant={id} size={64} state="locked" />)
      expect(container.querySelector('svg'), id).toHaveAttribute('width', '64')
      const drawn = paths(container)
      expect(drawn, id).toHaveLength(1)
      expect(container.innerHTML, id).not.toContain(id)
      unmount()
      return drawn[0]
    })
    expect(new Set(marks).size).toBe(1)
  })

  it('clips shaded layers to the body', () => {
    const { container } = render(<Fish variant="betta" />)
    const clip = container.querySelector('clipPath')
    expect(clip).not.toBeNull()
    expect(clip?.querySelector('path')).toHaveAttribute('d', artNow('betta')?.body)
  })

  it('renders an old profile value the catalog dropped as the default fish', () => {
    const { container } = render(<Fish variant={fishOf('angelfish')} />)
    expect(container.querySelector('svg')).toHaveAttribute('data-fish', 'guppy')
  })

  it('renders a fish dropped in M10 as its replacement', () => {
    const { container } = render(<Fish variant={fishOf('dolphin')} />)
    expect(container.querySelector('svg')).toHaveAttribute('data-fish', 'grouper')
  })

  it('is a picture beside a name, silent to a screen reader', () => {
    for (const id of FISH_IDS) {
      const { container, unmount } = render(<Fish variant={id} />)
      expect(container.querySelector('svg'), id).toHaveAttribute('aria-hidden', 'true')
      expect(screen.queryByText(fishName(id)), id).toBeNull()
      unmount()
    }
  })

  it('every fish renders in every state (spec M7 §11)', async () => {
    for (const id of FISH_IDS) {
      for (const state of ['idle', 'still', 'locked'] as const) {
        const { container, unmount } = render(<Fish variant={id} state={state} />)
        expect(container.querySelector('svg'), `${id} ${state}`).toHaveAttribute('data-state', state)
        // a drawing is fetched the first time, and on a busy computer the biggest takes its time
        await waitFor(() => expect(paths(container).length, `${id} ${state}`).toBeGreaterThan(0), { timeout: 10_000 })
        unmount()
      }
    }
  }, 30_000)
})

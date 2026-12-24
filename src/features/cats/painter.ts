import { frameOf, type Frame, type Runs } from './frame'
import { swingHat } from './Sheets'
import type { Drifter } from './swim/drifters'
import type { Duo } from './swim/duo'

/** How many times its own size a bubble's drops fly. */
const BURST_REACH = 3

/** An element whose attributes are written only when they change. */
function pen(el: Element | null | undefined) {
  const was: Record<string, string> = {}
  return (name: 'transform' | 'opacity' | 'visibility', value: string) => {
    if (was[name] === value) return
    was[name] = value
    el?.setAttribute(name, value)
  }
}
type Pen = ReturnType<typeof pen>

/**
 * Writes a frame into a drawn `Pair`: transforms, a few opacities, and nothing that asks the browser to measure. It finds
 * its elements once; when the hats come or go, make a new one.
 */
export class Painter {
  private readonly svg: Element
  private readonly sets = new Map<string, Pen>()
  private readonly runs = new Map<string, { at: Pen; owns: Pen[] }[]>()
  private readonly lids: Record<'half' | 'shut', Pen>
  private readonly drift: Record<'bubble' | 'crumb', { all: Pen; whole: Pen; burst: Pen }[]>
  private readonly hat: Pen
  private readonly poms: Record<'nina' | 'fred', Pen>
  private depth: Frame['depth'] | null = null

  constructor(svg: Element) {
    this.svg = svg
    for (const el of svg.querySelectorAll('[data-set]')) {
      const name = el.getAttribute('data-set') ?? ''
      this.sets.set(name, pen(el))
      const inside = [...el.children].filter((c) => !c.hasAttribute('data-set') && !c.hasAttribute('data-hat'))
      this.runs.set(name, inside.map((g) => ({ at: pen(g), owns: [...g.querySelectorAll('[data-own]')].map(pen) })))
    }
    const one = (what: string) => pen(svg.querySelector(what))
    this.lids = { half: one('[data-lid="half"]'), shut: one('[data-lid="shut"]') }
    this.hat = one('[data-set="front"] > [data-hat]')
    this.poms = { nina: one('[data-set="front"] [data-pom]'), fred: one('[data-set="fred"] [data-pom]') }
    const drifters = (kind: string) => [...svg.querySelectorAll(`[data-${kind}]`)].map((g) => ({ all: pen(g), whole: pen(g.firstElementChild), burst: pen(g.children[1]) }))
    this.drift = { bubble: drifters('bubble'), crumb: drifters('crumb') }
  }

  paint(duo: Duo) {
    const f = frameOf(duo.cat, duo.fish)
    this.stack(f.depth)
    this.sets.get('back')?.('transform', f.nina)
    this.sets.get('front')?.('transform', f.nina)
    this.sets.get('fred')?.('transform', f.fred)
    this.lay('back', f.back)
    this.lay('face', f.face)
    this.lay('arm', f.arm)
    this.lay('fred', [...f.strips.map((at) => [at, []] as const), [f.head, [f.pupils]], [f.pectoral[0], []]])
    this.runs.get('fred')?.at(-1)?.at('opacity', f.pectoral[1])
    this.lids.half('visibility', f.lid === 'half' ? 'visible' : 'hidden')
    this.lids.shut('visibility', f.lid === 'shut' ? 'visible' : 'hidden')
    this.hat('transform', f.skull)
    this.poms.nina('transform', swingHat(duo.poms.nina.angle))
    this.poms.fred('transform', swingHat(duo.poms.fred.angle))
    this.scatter(this.drift.bubble, duo.bubbles.slots)
    this.scatter(this.drift.crumb, duo.crumbs.slots)
  }

  private lay(name: string, at: Runs) {
    this.runs.get(name)?.forEach((run, i) => {
      const [joint, owns] = at[i] ?? []
      if (joint !== undefined) run.at('transform', joint)
      owns?.forEach((own, j) => run.owns[j]?.('transform', own))
    })
  }
  private stack(depth: Frame['depth']) {
    if (depth === this.depth) return
    this.depth = depth
    const part = (name: string) => this.svg.querySelector(`[data-set="${name}"]`)
    const [fred, back, front] = [part('fred'), part('back'), part('front')]
    if (fred) back?.parentNode?.insertBefore(fred, depth === 'behind' ? back : depth === 'mid' ? front : null)
  }
  private scatter(pens: Painter['drift']['bubble'], slots: readonly Drifter[]) {
    slots.forEach(({ x, y, r, shown, burst }, i) => {
      const p = pens[i]
      p?.all('opacity', (burst ? 1 - burst : shown).toFixed(2))
      if (!shown || !p) return
      const size = r * (burst ? 1 + burst * BURST_REACH : 1)
      p.all('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${size.toFixed(2)})`)
      p.whole('opacity', burst ? '0' : '1')
      p.burst('opacity', burst ? '1' : '0')
    })
  }
}

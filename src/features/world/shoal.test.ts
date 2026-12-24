import { describe, expect, it } from 'vitest'
import { aimAt, homeOf, MOUTH, newCamera, PANORAMA, steer } from './camera'
import { depthY } from './depth'
import type { Shot, Swimmer } from './shot'
import { newShoal } from './shoal'
import { sizeOf } from './size'
import type { Mind } from './swim/brain'
import { reach } from './swim/swimmer'

const DT = 1 / 60
const W = 393
const body = { span: 140, above: 32, below: 30 }
const me: Swimmer = { key: 'me', fish: 'tambaqui', ml: 1000 }
const ana: Swimmer = { key: 'ana', fish: 'betta', ml: 1500 }
const hoje = (o: Partial<Shot> = {}): Shot => ({ biome: 'rio', top: 170, bottom: 620, floorMl: 2000, cast: [me, ana], ...o })
const aquario = (scroll: number, cast: Swimmer[]): Shot => ({ biome: 'rio', top: 90, bottom: 700, floorMl: 2000, cast, scroll })
const roams = (key: string, fish: Swimmer['fish']): Swimmer => ({ key, fish, ml: null })

function water(first: Shot, ready: (s: Swimmer) => typeof body | null = () => body) {
  let shot = first
  const cam = newCamera(aimAt(first))
  const shoal = newShoal(ready, 5)
  shoal.sync(shot, cam, W)
  const live = (seconds: number, each: () => void = () => {}) => {
    for (let i = 0; i < seconds / DT; i++) {
      steer(cam, aimAt(shot), DT)
      shoal.step(DT, cam, W)
      each()
    }
  }
  return {
    cam, shoal, live,
    show: (next: Shot) => { shot = next; shoal.sync(shot, cam, W) },
    of: (key: string) => shoal.actors.find((a) => a.key === key && !a.leaving)!,
  }
}

describe('the cast', () => {
  it('swims whole inside the free water, the one who drank more deeper', () => {
    const w = water(hoje())
    w.live(20, () => {
      const [a, b] = [w.of('me').mind.s, w.of('ana').mind.s]
      expect(b.y).toBeGreaterThan(a.y)
      for (const { x, y } of [a, b]) {
        expect(x - w.cam.x).toBeGreaterThan(30)
        expect(x - w.cam.x).toBeLessThan(W - 30)
        expect(y).toBeGreaterThan(170 + 10)
        expect(y).toBeLessThan(620 - 10)
      }
    })
  })

  it('keeps the fish whose key stays: it swims on, across the tab, to its new depth', () => {
    const w = water(hoje())
    w.live(2)
    const was = w.of('me')
    const next = hoje({ biome: 'mar', floorMl: 40_000, cast: [{ ...me, ml: 38_000 }, { ...ana, ml: 21_000 }] })
    w.show(next)
    let last = was.mind.s.x - w.cam.x
    w.live(3, () => {
      const x = was.mind.s.x - w.cam.x
      expect(Math.abs(x - last)).toBeLessThan(14)
      last = x
    })
    expect(w.of('me')).toBe(was)
    expect(Math.abs(was.mind.s.y - depthY(38_000, next))).toBeLessThan(40)
  })

  it('fades out who leaves and fades in who comes', () => {
    const w = water(hoje())
    w.live(1)
    expect(w.of('ana').shown).toBe(1)
    w.show(hoje({ cast: [me, { key: 'neon', fish: 'neon', ml: 500 }] }))
    w.live(0.1)
    expect(w.shoal.actors).toHaveLength(3)
    expect(w.of('neon').shown).toBeLessThan(1)
    w.live(1)
    expect(w.shoal.actors.map((a) => a.key).sort()).toEqual(['me', 'neon'])
  })

  it('changes fish on the spot when somebody wears another one', () => {
    const w = water(hoje())
    w.live(2)
    const { x, y } = w.of('me').mind.s
    w.show(hoje({ cast: [{ ...me, fish: 'pintado' }, ana] }))
    expect(w.of('me').swimmer.fish).toBe('pintado')
    expect(Math.hypot(w.of('me').mind.s.x - x, w.of('me').mind.s.y - y)).toBeLessThan(2)
  })

  it('waits for a fish whose drawing has not arrived, and takes it in then', () => {
    let here = false
    const w = water(hoje(), (s) => (s.key === 'ana' && !here ? null : body))
    expect(w.shoal.actors.map((a) => a.key)).toEqual(['me'])
    here = true
    w.show(hoje())
    expect(w.shoal.actors).toHaveLength(2)
  })

  it('shows where you would land as a second, see-through fish that starts from yours', () => {
    const w = water(hoje())
    w.live(1)
    w.show(hoje({ cast: [me, ana, { key: 'ghost', fish: 'tambaqui', ml: 1900, ghost: true }] }))
    expect(Math.abs(w.of('ghost').mind.s.x - w.of('me').mind.s.x)).toBeLessThan(2)
    w.live(2.5)
    expect(w.of('ghost').mind.s.y).toBeGreaterThan(w.of('ana').mind.s.y)
  })

  it('grows and shrinks smoothly to the size a screen asks for', () => {
    const w = water(hoje())
    w.live(1)
    const { length } = w.of('me').mind.s
    w.show(hoje({ cast: [{ ...me, size: 260 }, ana] }))
    w.live(DT)
    expect(w.of('me').mind.s.length).toBeLessThan(length + 20)
    w.live(2)
    expect(w.of('me').mind.s.length).toBeCloseTo(260, 0)
  })
})

describe('worn fish stay whole in the picture', () => {
  const THREE = [['tambaqui', 'betta'], ['shark', 'tuna'], ['pirarucu', 'guppy'], ['whale', 'sailfish'], ['goldfish', 'pintado'], ['mahimahi', 'barracuda']] as const
  it.each(THREE)('%s and %s, turning, startled and coming to a finger', (one, two) => {
    const w = water(hoje({ cast: [{ ...me, fish: one, ml: 700 }, { ...ana, fish: two, ml: 1500 }] }))
    let [least, t] = [999, 0]
    w.live(70, () => {
      t += DT
      if (t > 7) {
        t = 0
        w.shoal.tap(360, 400)
      }
      for (const { mind } of w.shoal.actors) {
        const [l, r] = reach(mind.s)
        least = Math.min(least, mind.s.x + l - w.cam.x, w.cam.x + 393 - mind.s.x - r)
      }
    })
    expect(least).toBeGreaterThan(11)
  })
})

describe('opening the Aquário', () => {
  it('finds the worn fish and two others of that water on the first screen, however few there are', () => {
    const cast = [roams('id-da-ana', 'betta'), roams('id-do-leo', 'tambaqui'), roams('neon', 'neon'), roams('guppy', 'guppy'), roams('pleco', 'pleco'), roams('tuna', 'tuna'), roams('shark', 'shark')]
    const w = water(aquario(homeOf('rio'), cast))
    const seen = (key: string, home: number) => {
      const { x, length } = w.of(key).mind.s
      return x - length * 0.6 >= home && x + length * 0.6 <= home + W
    }
    for (const key of ['id-da-ana', 'id-do-leo', 'neon', 'guppy']) expect(seen(key, homeOf('rio'))).toBe(true)
    for (const key of ['tuna', 'shark']) expect(seen(key, homeOf('mar'))).toBe(true)
  })

  it('leaves the rest of a full one all over their water', () => {
    const river = ['guppy', 'betta', 'goldfish', 'neon', 'corydora', 'colisa', 'pleco', 'tucunare', 'dourado', 'tambaqui', 'pintado', 'pirarucu'] as const
    const w = water(aquario(homeOf('rio'), river.map((f) => roams(f, f))))
    const xs = w.shoal.actors.map((a) => a.mind.s.x)
    expect(Math.min(...xs)).toBeLessThan(MOUTH * 0.25)
    expect(Math.max(...xs)).toBeGreaterThan(MOUTH * 0.75)
  })
})

describe('two at nearly the same depth', () => {
  /** Share of the time one covers the other (level with it and over a tenth of its height), the longest stretch of it, and how often they changed sides. */
  const crowd = (cast: Swimmer[], seconds = 90, o: Partial<Shot> = {}) => {
    // as tall as a tambaqui: the tallest there are
    const w = water(hoje({ cast, ...o }), () => ({ span: 140, above: 44, below: 40 }))
    w.live(3)
    let [over, longest, now, sides, was] = [0, 0, 0, 0, 0]
    w.live(seconds, () => {
      const [a, b] = [cast.at(0)!, cast.at(-1)!].map((s) => w.of(s.key).mind.s) as [Mind['s'], Mind['s']]
      const tall = ((a.length + b.length) / 2) * (84 / 140)
      const on = Math.abs(a.x - b.x) < (a.length + b.length) * 0.36 && Math.abs(a.y - b.y) < tall * 0.9
      over += on ? DT : 0
      now = on ? now + DT : 0
      longest = Math.max(longest, now)
      const side = Math.sign(a.x - b.x)
      if (!on && side !== was) [was, sides] = [side, sides + 1]
    })
    return { share: over / seconds, longest, sides: sides - 1 }
  }

  it('give each other room sideways, and change places now and then', () => {
    const { share, longest, sides } = crowd([{ ...me, ml: 1250 }, { ...ana, ml: 1300 }])
    expect(share).toBeLessThan(0.25)
    expect(longest).toBeLessThan(5)
    expect(sides).toBeGreaterThan(1)
  })

  it('also in the little water over the add sheet, and the ghost keeps away from its own fish', () => {
    const small = { top: 210, bottom: 440 }
    expect(crowd([{ ...me, ml: 1250, size: 110 }, { ...ana, ml: 1500, size: 110 }], 60, small).share).toBeLessThan(0.2)
    expect(crowd([{ ...me, ml: 1250, size: 110 }, { ...ana, ml: 1500, size: 110 }, { key: 'ghost', fish: 'tambaqui', ml: 1350, size: 110, ghost: true }], 60, small).share).toBeLessThan(0.35)
  })

  it('and the fish beside Nina, who swims where she likes, stays out from under her', () => {
    const under = (cat: boolean) => {
      const w = water(hoje({ cast: [me] }))
      let [t, met, all] = [0, 0, 0]
      w.live(90, () => {
        t += DT
        const x = w.cam.x + W / 2 + 115 * Math.sin((t / 18) * 2 * Math.PI)
        w.shoal.cat = cat ? { x: x - w.cam.x, y: depthY(1000, hoje()), tall: 110 } : null
        all++
        if (Math.abs(w.of('me').mind.s.x - x) < 90) met++
      })
      return met / all
    }
    expect(under(true)).toBeLessThan(0.3)
    expect(under(true)).toBeLessThan(under(false) * 0.7)
  })

  it('those that never stop only pass each other', () => {
    expect(crowd([{ ...me, fish: 'shark', ml: 1250 }, { ...ana, fish: 'tuna', ml: 1300 }]).longest).toBeLessThan(8)
    expect(crowd([{ ...me, fish: 'mahimahi', ml: 1250 }, { ...ana, fish: 'betta', ml: 1300 }]).longest).toBeLessThan(4)
  })
})

describe('sizeOf', () => {
  it('brings a neon and a whale closer together where only two swim, and tells them apart where all do', () => {
    const pair = (fish: Swimmer['fish']) => sizeOf({ key: '', fish, ml: 1 })
    const all = (fish: Swimmer['fish']) => sizeOf({ key: '', fish, ml: null })
    expect(pair('whale') / pair('neon')).toBeLessThan(1.6)
    expect(all('whale') / all('neon')).toBeGreaterThan(3)
  })
})

describe('the panorama', () => {
  const both = [roams('a', 'dourado'), roams('b', 'neon'), roams('c', 'tuna'), roams('d', 'shark')]

  it('keeps every fish in its own water, on the screen or off it', () => {
    const w = water(aquario(300, both))
    let [left, seen] = [0, 0]
    w.live(90, () => {
      for (const key of ['a', 'b']) expect(w.of(key).mind.s.x).toBeLessThan(MOUTH)
      for (const key of ['c', 'd']) expect(w.of(key).mind.s.x).toBeGreaterThan(MOUTH)
      const x = w.of('a').mind.s.x - 300
      left += x < -60 || x > W + 60 ? DT : 0
      seen += x > 0 && x < W ? DT : 0
    })
    expect(left).toBeGreaterThan(3)
    expect(seen).toBeGreaterThan(3)
  })

  it('does not drag the fish along with the finger', () => {
    const w = water(aquario(300, both))
    w.live(1)
    const { x } = w.of('b').mind.s
    w.show(aquario(700, both))
    w.live(DT)
    expect(Math.abs(w.of('b').mind.s.x - x)).toBeLessThan(5)
  })

  it('brings the one with a depth to the glass, while the others keep to their water', () => {
    const w = water(aquario(300, both))
    w.live(1)
    const far = w.of('d')
    expect(far.mind.s.x).toBeGreaterThan(MOUTH)
    w.show({ ...aquario(300, both.map((s) => (s.key === 'd' ? { ...s, ml: 1000, size: 250 } : s))), bottom: 420 })
    w.live(DT)
    // from just outside the nearer edge, not across the whole sea
    expect(far.mind.s.x).toBeLessThan(300 + W + 250)
    w.live(4)
    expect(far.mind.s.x).toBeGreaterThan(300 + 60)
    expect(far.mind.s.x).toBeLessThan(300 + W - 60)
    expect(w.of('c').mind.s.x).toBeGreaterThan(MOUTH)
    w.show(aquario(900, both.map((s) => (s.key === 'd' ? { ...s, ml: 1000, size: 250 } : s))))
    w.live(2)
    expect(far.mind.s.x).toBeGreaterThan(900)
    expect(far.mind.s.x).toBeLessThan(900 + W)
    w.show(aquario(900, both))
    w.live(40)
    expect(far.mind.s.x).toBeGreaterThan(MOUTH)
  })

  it('lets your fish swim in from the side when you come back from far away', () => {
    const w = water(aquario(PANORAMA - W, [{ key: 'me', fish: 'shark', ml: null }]))
    w.live(4)
    w.show(hoje())
    w.live(DT)
    const start = w.of('me').mind.s.x - w.cam.x
    w.live(4)
    const end = w.of('me').mind.s.x - homeOf('rio')
    expect(Number.isFinite(start)).toBe(true)
    expect(end).toBeGreaterThan(20)
    expect(end).toBeLessThan(W - 20)
  })
})

describe('a finger on the glass', () => {
  const at = (w: ReturnType<typeof water>, key: string) => ({ x: w.of(key).mind.s.x - w.cam.x, y: w.of(key).mind.s.y })

  it('says whose body it is on, and startles that one', () => {
    const w = water(hoje())
    w.live(2)
    const { x, y } = at(w, 'me')
    expect(w.shoal.tap(x, y)).toBe('me')
    expect(w.of('me').mind.act.name).toBe('foge')
    expect(w.shoal.tap(x, 200)).toBeNull()
  })

  it('sends the shy away and draws the bold', () => {
    const w = water(aquario(homeOf('rio'), [roams('shy', 'neon'), roams('bold', 'guppy')]))
    w.live(1)
    const names = { shy: new Set<string>(), bold: new Set<string>() }
    for (let i = 0; i < 16; i++) {
      for (const k of ['shy', 'bold'] as const) {
        const { x, y } = at(w, k)
        // whoever is off the screen hears nothing
        if (x < 0 || x > W) {
          w.live(4)
          continue
        }
        w.shoal.tap(x + 90, y - 60)
        w.live(0.4)
        names[k].add(w.of(k).mind.act.name)
        w.live(9)
      }
    }
    expect(names.shy).toContain('foge')
    expect(names.bold).toContain('vem ver')
    expect(names.bold).not.toContain('foge')
  })

  it('makes them all wary for a while when it knocks and knocks', () => {
    const w = water(hoje({ cast: [{ key: 'bold', fish: 'guppy', ml: 900 }] }))
    w.live(1)
    for (let i = 0; i < 6; i++) {
      w.shoal.tap(200, 300)
      w.live(0.25)
    }
    w.live(0.5)
    expect(w.of('bold').mind.act.name).toBe('desconfia')
  })

  it('held still, gathers the curious round it until it lifts', () => {
    const w = water(aquario(300, [roams('a', 'guppy'), roams('b', 'colisa'), roams('c', 'goldfish')]))
    w.live(1)
    w.shoal.hold({ x: 200, y: 400 })
    w.live(5)
    const near = ['a', 'b', 'c'].filter((k) => Math.hypot(at(w, k).x - 200, at(w, k).y - 400) < 110)
    expect(near.length).toBeGreaterThanOrEqual(2)
    w.shoal.hold(null)
    w.live(0.2)
    expect(w.of('a').mind.act.name).not.toBe('atraído')
  })

  it('feeds the one who drank: it comes up to eat', () => {
    const w = water(hoje())
    w.live(2)
    const { y } = w.of('ana').mind.s
    w.shoal.feed('ana')
    let highest = Infinity
    w.live(4, () => (highest = Math.min(highest, w.of('ana').mind.s.y)))
    expect(highest).toBeLessThan(y - 80)
  })
})

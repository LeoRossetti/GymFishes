import { describe, expect, it } from 'vitest'
import { aimAt, homeOf, MOUTH, newCamera, PANORAMA, steer } from './camera'
import { depthY } from './depth'
import { RAIL } from './marks'
import type { Shot, Swimmer } from './shot'
import { newShoal } from './shoal'
import { extentOf } from './extent'
import { sizeOf } from './size'
import { boxed } from './testing'
import { HABITS } from './swim/habits'
import type { Cat } from './sides'
import type { Mind } from './swim/brain'

const DT = 1 / 60
const W = 393
const body = boxed(140, 32, 30)
const me: Swimmer = { key: 'me', fish: 'tambaqui', ml: 1000 }
const ana: Swimmer = { key: 'ana', fish: 'betta', ml: 1500 }
const hoje = (o: Partial<Shot> = {}): Shot => ({ biome: 'rio', top: 170, bottom: 620, fullMl: 2000, cast: [me, ana], ...o })
const aquario = (scroll: number, cast: Swimmer[]): Shot => ({ biome: 'rio', top: 90, bottom: 700, fullMl: 2000, cast, scroll })
/** On the page of the panorama that begins at `left`. */
const roams = (key: string, fish: Swimmer['fish'], left = 0): Swimmer => ({ key, fish, ml: null, tank: { left, right: left + W, lift: 68 } })

function water(first: Shot, ready: (s: Swimmer) => typeof body | null = () => body, seed = 5) {
  let shot = first
  const cam = newCamera(aimAt(first))
  const shoal = newShoal(ready, seed)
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

describe('water that falls in', () => {
  it('rocks everybody, their ghosts with them, and none of them off the screen or for good', () => {
    const swell = { x: 95, y: 120 }
    const [calm, rocked] = [water(hoje()), water(hoje())]
    for (const w of [calm, rocked]) w.live(3)
    const off = () => Math.hypot(rocked.of('me').mind.s.x - calm.of('me').mind.s.x, rocked.of('me').mind.s.y - calm.of('me').mind.s.y)
    expect(off()).toBe(0)
    for (let i = 0; i < 0.3 / DT; i++) {
      rocked.shoal.rock(() => swell, DT)
      for (const w of [calm, rocked]) w.live(DT)
    }
    expect(off()).toBeGreaterThan(12)
    for (let i = 0; i < 3 / DT; i++) {
      rocked.shoal.rock(() => ({ x: 400, y: 0 }), DT)
      rocked.live(DT)
      for (const { mind: { s, sp } } of rocked.shoal.actors) expect(s.x - rocked.cam.x + extentOf(s, sp.gait, body).right).toBeLessThan(W)
    }
    rocked.live(4)
    expect(Math.abs(rocked.of('me').mind.s.y - depthY(1000, hoje()))).toBeLessThan(30)
  })
})

describe('something new in the river', () => {
  const alone = hoje({ cast: [me] })
  it.each([60, 300])('at %d px: yours goes over for a look, stops beside it, and then lives on', (x) => {
    const w = water(alone)
    w.live(4)
    w.shoal.visit('me', x)
    let nearest = 999
    w.live(4, () => (nearest = Math.min(nearest, Math.abs(w.of('me').mind.s.x - w.cam.x - x))))
    expect(nearest).toBeLessThan(w.of('me').mind.s.length)
    expect(Math.abs(w.of('me').mind.s.y - depthY(1000, alone))).toBeLessThan(30)
    w.live(8)
    expect(['paira', 'nada']).toContain(w.of('me').mind.act.name)
  })

  it('but never through somebody at its own level', () => {
    const w = water(hoje({ cast: [me, { ...ana, ml: 1000 }] }))
    w.live(6)
    const [mine, other] = [w.of('me').mind, w.of('ana').mind]
    const [here, there] = [mine.s.x - w.cam.x, other.s.x - w.cam.x]
    w.shoal.visit('me', there + Math.sign(there - here) * 60)
    expect(mine.act.name).not.toBe('olha a novidade')
  })

  it('nor for somebody who is not there', () => {
    const w = water(alone)
    expect(() => w.shoal.visit('ana', 100)).not.toThrow()
  })
})

describe('the cast', () => {
  it('swims whole inside the free water, the one who drank more higher', () => {
    const w = water(hoje())
    w.live(20, () => {
      const [a, b] = [w.of('me').mind.s, w.of('ana').mind.s]
      expect(b.y).toBeLessThan(a.y)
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
    const next = hoje({ biome: 'mar', fullMl: 40_000, cast: [{ ...me, ml: 38_000 }, { ...ana, ml: 21_000 }] })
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

  it('shows where you would land as your own fish once more, see-through, right over or under it', () => {
    // both have the same fish, and theirs is the first
    const shot = hoje({ cast: [ana, me, { ...me, key: 'ghost', ml: 1900, ghost: 'me' }] })
    const w = water(hoje({ cast: [ana, me] }))
    w.live(1)
    w.show(shot)
    const [own, ghost] = [w.of('me').mind.s, w.of('ghost').mind.s]
    expect([ghost.x, ghost.y]).toEqual([own.x, own.y])
    w.live(1.5)
    w.live(20, () => {
      expect(ghost.x).toBe(own.x)
      expect(ghost.heading).toBe(own.heading)
      expect(Math.abs(ghost.y - depthY(1900, shot))).toBeLessThan(20)
      // behind it, where they touch
      expect(ghost.z).toBeLessThan(own.z)
    })
    w.show(hoje({ cast: [ana, { ...me, ml: 1900 }] }))
    w.live(0.5)
    expect(w.shoal.actors).toHaveLength(2)
  })

  it('lets the fish go that was worn before Nina, and keeps one whose next drawing is only on its way', () => {
    let drawn = false
    const w = water(hoje(), (s) => (s.fish === 'nina' || (s.fish === 'shark' && !drawn) ? null : body))
    const swims = () => w.shoal.actors.filter((a) => !a.leaving).map((a) => a.swimmer.fish)
    w.show(hoje({ cast: [{ ...me, fish: 'shark' }, ana] }))
    expect(swims()).toEqual(['tambaqui', 'betta'])
    drawn = true
    w.show(hoje({ cast: [{ ...me, fish: 'shark' }, ana] }))
    expect(swims().sort()).toEqual(['betta', 'shark'])
    w.show(hoje({ cast: [{ ...me, fish: 'nina' }, ana] }))
    expect(swims()).toEqual(['betta'])
  })

  it('has the same fish swim on when it becomes yours, and the one you wore before, too', () => {
    const w = water(aquario(300, [roams('me', 'tambaqui', 300), roams('betta', 'betta', 300)]))
    w.live(1)
    const [mine, other] = [w.of('me'), w.of('betta')]
    w.show(aquario(300, [roams('tambaqui', 'tambaqui', 300), roams('me', 'betta', 300)]))
    expect(w.of('me')).toBe(other)
    expect(w.of('tambaqui')).toBe(mine)
    expect(w.shoal.actors).toHaveLength(2)
    // one that is taken off loses its colour, too: that changes where it swims, and yours is still one fish
    w.show(aquario(300, [{ ...roams('me', 'tambaqui', 300), colour: 'azul' }, roams('betta', 'betta', 300)]))
    w.live(1)
    const at = w.of('me').mind.s.x
    w.show(aquario(300, [roams('tambaqui', 'tambaqui', 300), roams('me', 'betta', 300)]))
    expect(w.of('me')).toBe(other)
    expect(w.of('tambaqui').mind.s.x).toBe(at)
    expect(w.shoal.actors.filter((a) => a.key === 'me')).toHaveLength(1)
  })

  it('spreads who comes in over the water of the next view, not of the shallower one before it', () => {
    const cast = (['guppy', 'betta', 'goldfish', 'neon', 'colisa'] as const).map((f) => roams(f, f, homeOf('rio')))
    const w = water(hoje({ top: 170, bottom: 320 }))
    w.show(aquario(homeOf('rio'), cast))
    const spread = () => {
      const ys = cast.map(({ key }) => w.of(key).mind.s.y)
      return Math.max(...ys) - Math.min(...ys)
    }
    expect(spread()).toBeGreaterThan(300)
    w.live(3)
    expect(spread()).toBeGreaterThan(240)
  })

  it('takes a still fish back down once the sheet over it is gone', () => {
    const cast = [roams('a', 'guppy', 300), roams('b', 'betta', 300), roams('c', 'goldfish', 300)]
    const w = water(aquario(300, cast))
    w.shoal.rest(w.cam, W)
    const ys = () => cast.map(({ key }) => Math.round(w.of(key).mind.s.y))
    const before = ys()
    const low = { ...aquario(300, cast), bottom: 300 }
    w.show(low)
    w.shoal.rest(newCamera(aimAt(low)), W)
    expect(ys()).not.toEqual(before)
    w.show(aquario(300, cast))
    w.shoal.rest(w.cam, W)
    expect(ys()).toEqual(before)
  })

  it('stands beside Nina in a still picture, who is not one of these', () => {
    const w = water(hoje({ cast: [{ key: 'ana', fish: 'nina', ml: 1000 }, me] }), (s) => (s.fish === 'nina' ? null : body))
    w.shoal.rest(w.cam, W)
    expect(w.of('me').mind.s.x - w.cam.x).toBeGreaterThan(W * 0.6)
  })

  it('has it over or under your fish in a still picture, too', () => {
    const shot = hoje({ cast: [me, ana, { ...me, key: 'ghost', ml: 1900, ghost: 'me' }] })
    const w = water(shot)
    w.shoal.rest(w.cam, W)
    expect(w.of('ghost').mind.s.x).toBe(w.of('me').mind.s.x)
    expect(w.of('ghost').mind.s.y).toBeCloseTo(w.of('ghost').mind.band!.y, 0)
    expect(w.of('ana').mind.s.x - w.of('me').mind.s.x).toBeGreaterThan(W / 5)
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
  /** px between the fish and the nearest edge of its water, from the moment it is in the picture. */
  const least = (shot: Shot, seconds: number, ready = () => body, each: (w: ReturnType<typeof water>, t: number) => void = () => {}) => {
    const w = water(shot, ready)
    w.live(2)
    let [out, t] = [999, 2]
    w.live(seconds, () => {
      t += DT
      each(w, t)
      for (const { mind: { s, sp }, build } of w.shoal.actors) {
        const { left, right, up, down } = extentOf(s, sp.gait, build)
        out = Math.min(out, s.x - left - w.cam.x, w.cam.x + W - s.x - right, s.y - up - shot.top, shot.bottom - s.y - down)
      }
    })
    return out
  }
  const PAIRS = [['tambaqui', 'betta'], ['shark', 'tuna'], ['pirarucu', 'guppy'], ['whale', 'sailfish'], ['goldfish', 'pintado'], ['mahimahi', 'barracuda'], ['corydora', 'colisa'], ['pleco', 'pufferfish'], ['neon', 'dourado'], ['tucunare', 'clownfish'], ['pirarara', 'tambaqui']] as const
  it.each(PAIRS)('%s with nothing drunk and %s with everything: turning, startled, eating and coming to a finger', (one, two) => {
    const cast = [{ ...me, fish: one, ml: 0 }, { ...ana, fish: two, ml: 2000 }]
    const room = least(hoje({ cast }), 60, undefined, (w, t) => {
      const every = (s: number) => t % s < DT
      if (every(7)) w.shoal.tap(360, 400)
      if (every(11)) w.shoal.tap(w.of('me').mind.s.x - w.cam.x, w.of('me').mind.s.y)
      if (every(17)) w.shoal.feed('ana')
    })
    expect(room).toBeGreaterThan(-0.01)
  })

  it.each(PAIRS)('%s and %s never swim over the numbers of the thermometer', (one, two) => {
    const w = water(hoje({ scale: true, cast: [{ ...me, fish: one, ml: 900 }, { ...ana, fish: two, ml: 1000 }] }))
    let out = 999
    for (const seconds of [0, 20, 20]) {
      w.shoal.tap(60, 400)
      w.live(seconds, () => {
        for (const { mind: { s, sp }, build } of w.shoal.actors) out = Math.min(out, w.cam.x + W - RAIL - s.x - extentOf(s, sp.gait, build).right)
      })
    }
    expect(out).toBeGreaterThan(2)
  })

  it('in a still picture they are beside the thermometer, too', () => {
    const w = water(hoje({ scale: true }))
    w.shoal.rest(w.cam, W)
    for (const { mind: { s, sp }, build } of w.shoal.actors) expect(s.x + extentOf(s, sp.gait, build).right).toBeLessThan(w.cam.x + W - RAIL)
  })

  it('with a hat on and feelers hanging, in the little water over the add sheet', () => {
    const cast = [{ ...me, ml: 0, size: 110 }, { ...ana, ml: 2000, size: 110 }]
    expect(least(hoje({ cast, top: 210, bottom: 440 }), 40, () => boxed(140, 58, 56))).toBeGreaterThan(-0.01)
  })

  it('comes back in when the water gets smaller, without a jump', () => {
    const w = water(hoje({ cast: [{ ...me, ml: 2000 }] }))
    w.live(3)
    const small = hoje({ cast: [{ ...me, ml: 2000 }], bottom: 440 })
    w.show(small)
    let was = w.of('me').mind.s.y
    w.live(3, () => {
      const { y } = w.of('me').mind.s
      expect(Math.abs(y - was)).toBeLessThan(9)
      was = y
    })
    const { s, sp } = w.of('me').mind
    expect(s.y + extentOf(s, sp.gait, body).down).toBeLessThan(440.01)
  })

  it('is content where it is: at the ends of the scale it does not keep on swimming against the glass', () => {
    const w = water(hoje({ cast: [{ ...me, ml: 0 }] }), () => boxed(140, 70, 40))
    w.live(5)
    let away = 0
    w.live(40, () => {
      const { mind } = w.of('me')
      away += Math.abs(mind.band!.y - mind.s.y) > mind.band!.slack * 1.6 ? DT : 0
    })
    expect(away).toBeLessThan(12)
  })
})

const PAGES = [
  ['guppy', 'betta', 'goldfish', 'neon', 'corydora', 'colisa'],
  ['tucunare', 'dourado', 'tambaqui', 'pirarara'],
  ['pleco', 'pintado', 'pirarucu'],
  ['clownfish', 'pufferfish', 'mahimahi', 'grouper'],
  ['barracuda', 'tuna', 'sailfish'],
  ['shark', 'whale'],
] as const

describe('the Aquário, page by page', () => {
  const THIRD = 1107
  /** How far inside its page the worst placed fish is, px; and how much of the time two lie over each other. */
  const live = (cast: Swimmer[], scroll: number, seconds: number, each: (w: ReturnType<typeof water>, t: number) => void = () => {}, seed = 5) => {
    const w = water(aquario(scroll, cast), undefined, seed)
    let [out, over, t] = [999, 0, 0]
    w.live(seconds, () => {
      t += DT
      each(w, t)
      w.shoal.actors.forEach(({ mind: { s, sp }, build, swimmer: { tank } }, i) => {
        const { left, right, up, down } = extentOf(s, sp.gait, build)
        out = Math.min(out, s.x - left - tank!.left, tank!.right - s.x - right, s.y - up - 90, 700 - 68 - s.y - down)
        for (const { mind: { s: o } } of w.shoal.actors.slice(i + 1)) if (Math.abs(o.x - s.x) < (o.length + s.length) * 0.3 && Math.abs(o.y - s.y) < (o.length + s.length) * 0.12) over += DT
      })
    })
    return { out, over: over / seconds }
  }

  it.each(PAGES.map((page) => ({ page })))('nobody is ever cut: $page', ({ page }) => {
    const days = [1, 2, 3, 4].map((seed) => live(page.map((f) => roams(f, f, THIRD)), THIRD, 25, (w, t) => {
      if (t % 7 < DT) w.shoal.tap(360, 300)
      if (t % 13 < DT) w.shoal.tap(20, 600)
    }, seed))
    expect(Math.min(...days.map((d) => d.out))).toBeGreaterThan(-0.01)
    // and each can be told apart, and touched
    expect(days.reduce((sum, d) => sum + d.over, 0) / days.length).toBeLessThan(0.45)
  })

  it.each(['shark', 'tuna', 'sailfish', 'mahimahi'] as const)('%s, who never stops, is on its way from the start', (fish) => {
    let still = 0
    live([roams(fish, fish)], 0, 12, (w, t) => { if (t > 1 && Math.abs(w.of(fish).mind.s.speed) < 0.1) still += DT })
    expect(still).toBeLessThan(1)
  })

  it('everybody is there, whole, from the first moment', () => {
    const river = PAGES.flatMap((page, i) => page.map((f) => roams(f, f, i * 500)))
    expect(live(river, 0, DT).out).toBeGreaterThan(-0.01)
  })

  it('takes your fish along from another tab to its page, however far', () => {
    const w = water(hoje({ cast: [{ ...me, fish: 'pirarucu' }] }))
    w.live(3)
    w.show(aquario(THIRD, [{ ...roams('me', 'pirarucu', THIRD) }]))
    let hidden = 0
    w.live(3, () => {
      const { x, length } = w.of('me').mind.s
      hidden += x + length * 0.6 < w.cam.x || x - length * 0.6 > w.cam.x + W ? DT : 0
    })
    expect(hidden).toBe(0)
    const { s, sp } = w.of('me').mind
    expect(s.x - extentOf(s, sp.gait, body).left).toBeGreaterThan(THIRD)
    expect(s.x + extentOf(s, sp.gait, body).right).toBeLessThan(THIRD + W)
  })
})

describe('two at nearly the same depth', () => {
  /** Share of the time one covers the other (level with it and over a tenth of its height), the longest stretch of it, and how often they changed sides. */
  const crowd = (cast: Swimmer[], seconds = 90, o: Partial<Shot> = {}) => {
    // as tall as a tambaqui: the tallest there are
    const w = water(hoje({ cast, ...o }), () => boxed(140, 44, 40))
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

  const PAIRS = [['tambaqui', 'betta'], ['shark', 'tuna'], ['mahimahi', 'sailfish'], ['whale', 'pirarucu'], ['guppy', 'guppy']] as const
  it.each(PAIRS)('%s and %s keep out of each other\'s way, with something drunk and with nothing', (one, two) => {
    for (const [a, b] of [[1250, 1300], [0, 0]] as const) {
      const { share, longest } = crowd([{ ...me, fish: one, ml: a }, { ...ana, fish: two, ml: b }], 90, { scale: true })
      expect(share).toBeLessThan(0.08)
      expect(longest).toBeLessThan(5)
    }
  })

  it('also in the little water over the add sheet, and there is room where you would land', () => {
    const small = { top: 210, bottom: 440 }
    expect(crowd([{ ...me, ml: 1250, size: 84 }, { ...ana, ml: 1500, size: 84 }], 60, small).share).toBeLessThan(0.05)
    // yours is far below theirs now, but would be level with it
    expect(crowd([{ ...ana, ml: 1900, size: 70 }, { ...me, ml: 200, size: 70 }, { ...me, key: 'ghost', ml: 1800, size: 70, ghost: 'me' }], 60, small).share).toBeLessThan(0.1)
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

  it('and keeps clear of the middle, where her nose is: another fish may come up to it', () => {
    const edge = (cast: Swimmer[], cat: Cat | null) => {
      const w = water(hoje({ scale: true, bottom: 540, cast }))
      w.shoal.cat = cat
      w.live(3)
      return w.of('me').mind.pond.left - w.cam.x - (W - RAIL) / 2
    }
    expect(edge([me], { x: 97, y: depthY(1000, hoje({ bottom: 540 })), tall: 117 })).toBeGreaterThan(12)
    expect(edge([{ ...ana, ml: 1000 }, me], null)).toBeLessThan(0)
  })

  it('and out from where she would land, and from where it would land itself', () => {
    const side = (cast: Swimmer[], cat: Partial<Cat>) => {
      const w = water(hoje({ cast }))
      w.shoal.cat = { x: 90, y: depthY(0, hoje()), tall: 60, ...cat }
      w.live(0.1)
      return w.of('me').side
    }
    const high = { ...me, ml: 1900 }
    expect(side([high], {})).toBe(0)
    expect(side([high], { to: depthY(1900, hoje()) })).toBe(1)
    expect(side([high, { ...high, key: 'ghost', ml: 0, ghost: 'me' }], {})).toBe(1)
  })

  it.each(['shark', 'tuna', 'sailfish', 'mahimahi', 'betta', 'whale'] as const)('%s swims about its level, not over it', (fish) => {
    const w = water(hoje({ cast: [{ ...me, fish, ml: 1000 }] }))
    w.live(3)
    let [sum, n] = [0, 0]
    w.live(60, () => { sum += w.of('me').mind.s.y - w.of('me').mind.band!.y; n++ })
    expect(Math.abs(sum / n)).toBeLessThan(10)
  })

  it('one that would never stop leaves a half to Nina as well', () => {
    const w = water(hoje({ cast: [{ ...me, fish: 'shark' }] }))
    w.shoal.cat = { x: 97, y: depthY(1000, hoje()), tall: 117 }
    w.live(0.1)
    expect(w.of('me').side).toBe(1)
  })

  it('the see-through fish pushes nobody off a level', () => {
    const shot = hoje({ cast: [{ ...me, fish: 'shark', ml: 1000 }, { key: 'ghost', fish: 'shark', ml: 1100, ghost: 'me' }] })
    const w = water(shot)
    expect(w.of('me').mind.band!.y).toBeCloseTo(depthY(1000, shot), 5)
    expect(w.of('ghost').mind.band!.y).toBeCloseTo(depthY(1100, shot), 5)
  })

  it.each([[170, 620, 5], [230, 456, 22], [230, 395, 30]])('stands at its mark or close to it, also at the ends and in little water: %d to %d', (top, bottom, off) => {
    for (const ml of [0, 2000]) {
      const shot = hoje({ top, bottom, cast: [{ ...me, ml }] })
      // a tambaqui as it is, with a hat on
      expect(Math.abs(water(shot, () => boxed(140, 48, 36)).of('me').mind.band!.y - depthY(ml, shot))).toBeLessThan(off)
    }
  })

  it('everybody keeps to the level of what they drank', () => {
    const shot = hoje({ cast: [{ ...me, fish: 'shark', ml: 1250 }, { ...ana, ml: 1300 }] })
    const w = water(shot)
    expect(w.of('me').mind.band!.y).toBeCloseTo(depthY(1250, shot), 5)
    expect(w.of('ana').mind.band!.y).toBeCloseTo(depthY(1300, shot), 5)
  })
})

describe('a fish with a level is calm', () => {
  /** How often it turns round in a minute, how much of the time it hardly moves, and how much of its water it uses. */
  const life = (fish: Swimmer['fish'], seconds = 300) => {
    const w = water(hoje({ scale: true, cast: [{ ...me, fish }, ana] }))
    w.live(4)
    let [turns, still, n, was, from, to] = [0, 0, 0, 0, 1e9, -1e9]
    w.live(seconds, () => {
      const { s, d } = w.of('me').mind
      if (was && d.dir !== was) turns++
      was = d.dir
      n++
      if (Math.abs(s.vx) < s.length * 0.08) still++
      ;[from, to] = [Math.min(from, s.x), Math.max(to, s.x)]
    })
    return { turns: (turns * 60) / seconds, still: still / n, across: to - from }
  }
  it.each(['tambaqui', 'betta', 'shark', 'tuna', 'pirarucu', 'corydora', 'whale'] as const)('%s floats, swims on a little, and only sometimes turns round', (fish) => {
    const { turns, still, across } = life(fish)
    expect(turns).toBeGreaterThan(0.3)
    expect(turns).toBeLessThan(5)
    expect(still).toBeGreaterThan(0.3)
    expect(still).toBeLessThan(0.95)
    expect(across).toBeGreaterThan(80)
  })

  it('is at the level of a new amount soon, without a dash', () => {
    const w = water(hoje({ cast: [{ ...me, ml: 200 }] }))
    w.live(3)
    w.show(hoje({ cast: [{ ...me, ml: 1500 }] }))
    let fastest = 0
    w.live(5, () => (fastest = Math.max(fastest, Math.abs(w.of('me').mind.s.vy))))
    expect(Math.abs(w.of('me').mind.s.y - depthY(1500, hoje()))).toBeLessThan(25)
    expect(fastest).toBeLessThan(220)
  })

  it('comes in where the other one is not', () => {
    const w = water(hoje({ cast: [ana] }))
    w.live(6)
    const middle = w.cam.x + W / 2
    const side = Math.sign(w.of('ana').mind.s.x - middle)
    w.show(hoje({ cast: [ana, { ...me, ml: 1500 }] }))
    expect(Math.sign(w.of('me').mind.s.x - middle)).toBe(-side)
  })
})

describe('sizeOf', () => {
  it('is smaller in little water, where two have to stand apart on the scale', () => {
    const at = (free?: number) => sizeOf({ key: '', fish: 'tambaqui', ml: 500 }, free)
    expect(at(460)).toBe(at())
    expect(at(226)).toBeLessThan(at() * 0.92)
    expect(at(165)).toBeLessThan(at(226))
    expect(at(120)).toBeGreaterThan(58)
    // a screen that says how large it wants one gets it, and the Aquário has its own sizes
    expect(sizeOf({ key: '', fish: 'tambaqui', ml: 500, size: 250 }, 226)).toBe(250)
    expect(sizeOf({ key: '', fish: 'tambaqui', ml: null }, 120)).toBe(sizeOf({ key: '', fish: 'tambaqui', ml: null }))
  })

  it('brings a neon and a whale closer together where only two swim, and tells them apart where all do', () => {
    const pair = (fish: Swimmer['fish']) => sizeOf({ key: '', fish, ml: 1 })
    const all = (fish: Swimmer['fish']) => sizeOf({ key: '', fish, ml: null })
    expect(pair('whale') / pair('neon')).toBeLessThan(1.6)
    expect(all('whale') / all('neon')).toBeGreaterThan(3)
  })
})

describe('the pages of the Aquário that nobody sees', () => {
  const pages = PAGES.map((page, i) => page.map((f) => roams(f, f, i * 500)))
  const all = pages.flat()

  it('their fish rest, and swim on from there when their page comes', () => {
    const w = water(aquario(0, all))
    w.live(1)
    const { s } = w.of('shark').mind
    const [here, clock] = [{ x: s.x, y: s.y }, s.clock]
    w.live(4)
    expect({ x: s.x, y: s.y }).toEqual(here)
    expect(s.clock).toBe(clock)
    w.show(aquario(2500, all))
    w.live(DT)
    expect(Math.abs(s.x - here.x)).toBeLessThan(5)
    w.live(2)
    expect(s.clock).toBeGreaterThan(clock + 1.9)
  })

  it('are followed by their water when a sheet makes it smaller', () => {
    const w = water(aquario(0, all))
    w.live(2)
    w.show({ ...aquario(0, all), bottom: 420 })
    w.live(3)
    w.show({ ...aquario(2500, all), bottom: 420 })
    w.live(DT)
    const { s, sp } = w.of('shark').mind
    expect(s.y + extentOf(s, sp.gait, body).down).toBeLessThan(420 - 60)
  })

  it('one that is far from home when nobody sees it is home at once', () => {
    const cast = all.map((s) => (s.key === 'shark' ? { ...s, ml: 1000, size: 250 } : s))
    const w = water(aquario(0, cast))
    w.live(3)
    expect(w.of('shark').mind.s.x).toBeLessThan(W)
    w.show(aquario(0, all))
    w.show(aquario(1000, all))
    w.live(2)
    const { s, sp } = w.of('shark').mind
    expect(s.x - extentOf(s, sp.gait, body).left).toBeGreaterThan(2500 - 1)
    expect(s.x + extentOf(s, sp.gait, body).right).toBeLessThan(2500 + W + 1)
  })

  it('leave their turn to show off with the others: the page in view is as calm as ever', () => {
    let feats = 0
    for (const i of [0, 3]) {
      const page = pages[i]!
      const w = water(aquario(i * 500, all))
      const last = new Map<string, unknown>()
      w.live(60, () => {
        for (const f of page) {
          const { recent } = w.of(f.key).mind
          if (last.get(f.key) !== recent && String(recent.at(-1)) in HABITS) feats++
          last.set(f.key, recent)
        }
      })
    }
    // each of them about once in 77 s
    expect(feats).toBeGreaterThan(1)
    expect(feats).toBeLessThan(13)
  })
})

describe('the panorama', () => {
  const both = [roams('a', 'dourado', 300), roams('b', 'neon', 300), roams('c', 'tuna', 1500), roams('d', 'shark', 2607)]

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
    w.live(25)
    expect(far.mind.s.x).toBeGreaterThan(MOUTH)
  })

  it('lets your fish swim in from the side when you come back from far away', () => {
    const w = water(aquario(PANORAMA - W, [roams('me', 'shark', PANORAMA - W)]))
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
    const w = water(aquario(homeOf('rio'), [roams('shy', 'neon', homeOf('rio')), roams('bold', 'guppy', homeOf('rio'))]))
    w.live(1)
    const names = { shy: new Set<string>(), bold: new Set<string>() }
    for (let i = 0; i < 16; i++) {
      for (const k of ['shy', 'bold'] as const) {
        const { x, y } = at(w, k)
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
    const w = water(aquario(300, [roams('a', 'guppy', 300), roams('b', 'colisa', 300), roams('c', 'goldfish', 300)]))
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
    const w = water(hoje({ cast: [me, { ...ana, ml: 500 }] }))
    w.live(2)
    const { y } = w.of('ana').mind.s
    w.shoal.feed('ana')
    let highest = Infinity
    w.live(4, () => (highest = Math.min(highest, w.of('ana').mind.s.y)))
    expect(highest).toBeLessThan(y - 80)
  })
})

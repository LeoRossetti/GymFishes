// The signature behaviours: what makes a betta a betta. Each is a short act from the real animal (PESQUISA.md), kept
// small enough to watch every day.
import { calm, dart, depthAt, goTo, hover, room, sequence, timed, type Act, type Self } from './acts'
import { ahead, inflate, rolled, smooth, snout, surface, swell } from './feats'
import { facing } from './swimmer'

export type Habit =
  | 'shimmy' | 'peck' | 'flare' | 'gulp' | 'fruit' | 'sip' | 'forage' | 'beg' | 'flit' | 'waggle' | 'peer' | 'puff' | 'blink' | 'wink' | 'ambush' | 'yawn'
  | 'dash' | 'current' | 'lean' | 'settle' | 'graze' | 'shake' | 'sail' | 'slash' | 'bank' | 'touch'

const { sin, PI, min, max } = Math

export const HABITS: Record<Habit, (me: Self) => Act> = {
  /** A male guppy's display: he curves, spreads everything and trembles beside the other. */
  shimmy: (me) =>
    timed('tremula', me.rnd.between(1.1, 1.7), (t) => {
      calm(me)
      const k = swell(t)
      Object.assign(me.d, { effort: 1 + 2.2 * k, tempo: 1 + 1.4 * k, fold: -0.8 * k, aside: 0.35, speed: 0.05 })
    }),

  /** Betta: every fin clamped for a moment, then all of them snapped open; he holds his ground, trembling, and lets go. */
  flare: (me) =>
    timed('se arma', me.rnd.between(2.2, 3.2), (t) => {
      calm(me)
      const k = t < 0.12 ? 0 : smooth(max(0, swell((t - 0.12) / 0.88, 0.04, 0.3)))
      Object.assign(me.d, { fold: t < 0.12 ? 0.8 : -k, mouth: 0.3 * k, reach: 0.5 * k, aside: 0.3 + 0.12 * sin(t * PI * 5) * k, effort: 1 + 0.7 * k, climb: 0.08 * k })
    }),

  /** Up to the surface for a mouthful of air, then it rolls down and slides away, tail last (betta, pirarucu, whale). */
  gulp: (me) => surface(me, 'sobe para respirar', { bites: 1, air: 3 }),

  /** Tambaqui: waits under the surface, takes the fruit that falls, chews on it for a while. */
  fruit: (me) =>
    sequence(
      'fruta',
      () => surface(me, 'pega a fruta', { bites: 1, air: 0, wait: me.rnd.between(0.6, 1.4) }),
      () => timed('mastiga', 1.9, (t) => { calm(me); me.d.mouth = 0.45 * max(0, sin(t * PI * 7)) * (1 - t * 0.5); me.d.speed = 0.08 }),
    ),

  /** Guppy: a peck or two at the film, tilted up. */
  peck: (me) => surface(me, 'belisca a superfície', { bites: 2, air: 0 }),

  /** Corydora: from standing still, almost straight up, a sip, and a loose way down with bubbles. */
  sip: (me) => surface(me, 'busca ar', { bites: 1, air: 4, steep: 1.15, speed: 2.6 }),

  /** Nose to the floor, pecking and spitting (goldfish, corydoras, pintado). */
  forage: (me) => {
    const { s, rnd, sp } = me
    const r = room(me, 1)
    const nose = -min(0.95, sp.climb * 1.5)
    const pecks = Array.from({ length: Math.round(rnd.between(2, 4)) }, () => () => {
      const y = r.y1
      return timed('fuça', rnd.between(0.7, 1.2), (t) => {
        calm(me)
        const bob = max(0, sin(t * PI * 4))
        me.d.climb = nose * (0.75 + 0.25 * bob)
        me.d.mouth = bob * 0.6
        me.d.lift = (s.y - y) / s.length
        me.d.speed = 0.14
        me.d.gaze = [0.1, 0.18]
      })
    })
    return sequence('procura comida', () => goTo(me, rnd.between(r.x0, r.x1), r.y1, { steep: sp.climb }), ...pecks)
  },

  /** Goldfish: comes to the front and wiggles for food. */
  beg: (me) =>
    timed('pede comida', me.rnd.between(1.6, 2.6), (t) => {
      calm(me)
      const k = swell(t)
      Object.assign(me.d, { effort: 1 + 1.3 * k, tempo: 1.2, aside: 0.75 * k + 0.2, climb: 0.3 * k, mouth: 0.4 * max(0, sin(t * PI * 9)) * k, lane: min(1, me.lane + 0.5), lift: 0.05 })
    }),

  /** Neon: stop, dart, stop; never a straight line for long. */
  flit: (me) => {
    const hop = () => (): Act => dart(me, me.rnd.chance(0.55) ? facing(me.s) : facing(me.s) === 1 ? -1 : 1, { lengths: me.rnd.between(0.5, 1.1) })
    const wait = () => (): Act => hover(me, me.rnd.between(0.25, 0.8), { aside: 0.2 })
    return sequence('aos arrancos', hop(), wait(), hop(), wait(), hop())
  },

  /** Clownfish: the whole body waggles, rowing on the spot, as over the anemone. */
  waggle: (me) => {
    const y = me.s.y
    return timed('rebola', me.rnd.between(2, 3.2), (t) => {
      calm(me)
      const k = swell(t, 0.15, 0.2)
      Object.assign(me.d, { effort: 1 + 1.9 * k, tempo: 0.85, aside: 0.2 + 0.12 * sin(t * PI * 4) * k, climb: 0.2 * sin(t * PI * 6) * k })
      me.d.lift = (me.s.y - y) / me.s.length + 0.12 * sin(t * PI * 6) * k
    })
  },

  /** Comes to look at whoever is looking; the round ones face on, the flat ones three quarters, which suits them. */
  peer: (me) => {
    const { d, rnd } = me
    const aside = rnd.between(0.5, 0.65) + 0.75 * min(1, me.sp.girth.width)
    const inner = hover(me, rnd.between(1.4, 2.6), { aside })
    return { name: 'olha para você', step: (dt) => { d.lane = min(1, me.lane + 0.5); return inner.step(dt) } }
  },

  /** Pufferfish: lets it all out in bubbles, goes about slim and quick for a while, then fills up again gulp by gulp. */
  puff: (me) => {
    const { rnd, s } = me
    const slim = (act: Act): Act => ({ name: act.name, step: (dt) => { const done = act.step(dt); me.d.puff = 0; return done } })
    return sequence(
      'esvazia',
      () => {
        me.blow({ ...snout(me), count: 6 })
        return timed('esvazia', 1, (t) => { calm(me); Object.assign(me.d, { puff: 1 - smooth(min(1, t * 1.1)), mouth: 0.6 * (1 - t), lift: 0.06, effort: 1.6 }) })
      },
      () => slim(hover(me, rnd.between(0.5, 1.2))),
      () => slim(goTo(me, s.x + ahead(me) * s.length * rnd.between(0.8, 1.6), depthAt(me, rnd.next()), { speed: 0.7 })),
      () => slim(hover(me, rnd.between(0.6, 1.8))),
      () => inflate(me),
    )
  },

  /** The only fish here that shuts its eyes: slowly, from all round. */
  blink: (me) =>
    timed('fecha os olhos', 1.5, (t) => {
      calm(me)
      me.d.lid = smooth(max(0, swell(t, 0.3, 0.35)))
    }),

  /** Corydora: the eye rolls down in its socket and back. */
  wink: (me) => {
    const inner = hover(me, 1.1, { aside: 0.5 })
    let t = 0
    return { name: 'pisca', step: (dt) => { t += dt; const done = inner.step(dt); me.d.gaze = t > 0.45 && t < 0.62 ? [0, 0.62] : [0, 0]; return done } }
  },

  /** Barracuda, tucunaré: hangs dead still, then it is somewhere else. */
  ambush: (me) =>
    sequence(
      'tocaia',
      () =>
        timed('espreita', me.rnd.between(1.2, 2.2), (t) => {
          calm(me)
          Object.assign(me.d, { effort: 0.25, aside: 0.16, gaze: [0.2, 0], fold: t > 0.8 ? -0.7 : 0.5 })
        }),
      () => dart(me, ahead(me), { lengths: 1.8, climb: 0 }),
    ),

  yawn: (me) =>
    timed('boceja', 1.7, (t) => {
      calm(me)
      const k = smooth(max(0, swell(t, 0.35, 0.4)))
      Object.assign(me.d, { mouth: k, fold: -0.7 * k, climb: 0.12 * k, effort: 0.3, aside: 0.35 })
    }),

  dash: (me) => dart(me, ahead(me), { lengths: 2.6 }),

  /** Dourado: holds against a current only it can feel, sliding forward and back. */
  current: (me) => {
    const x = me.s.x
    return timed('segura a corrente', me.rnd.between(3, 5), (t) => {
      calm(me)
      const off = ((x - me.s.x) * me.d.dir) / me.s.length
      Object.assign(me.d, { effort: 1.7, tempo: 0.9, aside: 0.24, speed: max(0, min(0.3, off * 1.5 + 0.06 * sin(t * 9))) })
    })
  },

  /** Mahi-mahi: tips over on its side for a while, dorsal up, and snaps upright. */
  lean: (me) => rolled(me, 'deita de lado', me.rnd.between(0.75, 1.15), 1),

  /** Grouper: shakes its head at a hole, nose down, to call a moray to hunt. */
  shake: (me) => {
    const y = me.s.y
    return timed('chama a moreia', 1.8, (t) => {
      calm(me)
      const k = swell(t, 0.25, 0.25)
      Object.assign(me.d, { climb: -0.55 * k, aside: 0.25 + 0.3 * sin(t * PI * 14) * k, fold: -0.6 * k, lift: (me.s.y - y) / me.s.length })
    })
  },

  /** Pleco: works along the glass or the rock in little steps, mouth going. */
  graze: (me) =>
    timed('raspa algas', me.rnd.between(4, 8), (t) => {
      calm(me)
      const beat = t * 40
      Object.assign(me.d, { mouth: 0.35 * max(0, sin(beat)), speed: sin(beat * 0.31) > 0.7 ? 0.12 : 0, effort: 0.2, lift: (me.s.y - room(me, facing(me.s)).y1) / me.s.length })
    }),

  /** Gourami: reaches out with the feelers, taps twice, takes them back. */
  touch: (me) => {
    const inner = hover(me, 1.8, { aside: 0.25 })
    let t = 0
    return {
      name: 'tateia',
      step: (dt) => {
        t += dt
        const done = inner.step(dt)
        me.d.reach = swell(min(1, t / 1.8), 0.25, 0.3) * (0.75 + 0.25 * sin(t * 13))
        me.d.speed = 0.06
        return done
      },
    }
  },

  /** Down on the floor, propped on the fins, only breathing. */
  settle: (me) => {
    const { s, rnd } = me
    const r = room(me, facing(s))
    return sequence(
      'pousa',
      () => goTo(me, s.x + facing(s) * s.length * 0.3, r.y1 + 20, { steep: 0.3, near: 0.1, patience: 5 }),
      () =>
        timed('descansa', rnd.between(4, 9), () => {
          calm(me)
          Object.assign(me.d, { effort: 0.12, lift: (s.y - room(me, facing(s)).y1) / s.length - 0.03, aside: 0.2, fold: 0.15 })
        }),
    )
  },

  /** Sailfish: the sail goes up like a flag, holds, and folds away before it speeds off. */
  sail: (me) => {
    const inner = goTo(me, facing(me.s) > 0 ? 1e4 : -1e4, depthAt(me, 0.3), { speed: me.sp.speed * 0.7, keep: true })
    return { name: 'abre a vela', step: (dt) => { const done = inner.step(dt); Object.assign(me.d, { fold: -1, reach: 0.7 }); return done } }
  },

  /** Sail up, and the bill whips sideways twice. */
  slash: (me) =>
    timed('golpeia', 1.7, (t) => {
      calm(me)
      // sail up and threads down to steady itself, two fast cuts of the bill, and everything folds away
      const cut = t > 0.5 && t < 0.78 ? sin(((t - 0.5) / 0.28) * 4 * PI) : 0
      Object.assign(me.d, { fold: t < 0.85 ? -1 : 1, reach: t < 0.8 ? 0.8 : 0, toss: 0.6 * cut, effort: 1 + 0.5 * Math.abs(cut), speed: t < 0.5 ? 0.35 : 0.7 })
    }),

  /** A long lean on one side as it passes, showing the belly (shark, whale). */
  bank: (me) => rolled(me, 'inclina', me.rnd.between(0.45, 0.65), 0),
}

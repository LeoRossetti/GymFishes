import { mix, TAU } from '../math'
import { TAIL_PARTS } from './body'
import { drift, LAG } from './drift'
import { gallop, legs, LOAF, mixBend, mixLegs, stroke, tread, type Four } from './legs'
import type { Eyes, Move, Pose } from './rig'
import { hold, ramp, ring, wave } from './timing'

export type NinaMode = 'paddle' | 'stare' | 'zoomies' | 'float' | 'bat' | 'blink' | 'eat'

/** Seconds; the looping ones join end to start, the others begin and end close to a paddle. */
export const MODES: Record<NinaMode, { duration: number; loop: boolean }> = {
  paddle: { duration: 7.2, loop: true },
  stare: { duration: 6, loop: true },
  zoomies: { duration: 4.4, loop: false },
  float: { duration: 6, loop: true },
  bat: { duration: 3.6, loop: false },
  blink: { duration: 2.8, loop: false },
  eat: { duration: 2.4, loop: true },
}

// ───────────────────────────── body
/** The tail as a chain: `f(i)` is how much piece `i` (0 at the rump) turns on the one before it. */
const tail = (f: (i: number) => number): Record<string, Move> =>
  Object.fromEntries(Array.from({ length: TAIL_PARTS }, (_, i) => [`tail${i}`, { rotate: f(i) }]))

/** Head on a moving body: `face` is the tilt the viewer sees, whatever the body does. */
export const headLevel = (root: number, chest: number, face: number, dx = 0, dy = 0): Move => ({ rotate: face - root - chest, dx, dy })

export const EYES: Eyes = { pupil: 0.62, lid: 0, lookX: 0, lookY: 0 }

// ───────────────────────────── modes
/** She swims a few degrees nose up, as cats do to keep their ears dry; treading water, more upright still. */
export const PITCH = -9
const STROKES = 9
/** Strokes so far. Something passes, she forgets to paddle and glides; then she remembers and makes up for it. */
const strokes = (t: number) => (STROKES * t) / MODES.paddle.duration - 1.05 * hold(t, 3.1, 4.4, 4.5, 6.3)
const paddle = (time: number): Pose => {
  const t = time % MODES.paddle.duration
  const phase = strokes(t)
  const glide = hold(t, 3.3, 3.8, 4.3, 4.6)
  const hurry = hold(t, 4.5, 4.8, 5.5, 6.2)
  // each pull lifts her a hair, all of her at once: she is a cat, not a jelly
  const lift = wave(phase, 0.5, 0.18) * (1 - 0.8 * glide) * (1 + 0.3 * hurry)
  const sway = wave(phase, 1, 0.02) * (1 - 0.7 * glide)
  const root = PITCH + 0.9 * wave(t, 3.6, 0.1) + 4 * glide - 3 * hurry
  const chest = 0.5 * sway - glide
  const flick = ring(t, 1.5, 0.16, 0.12)
  const glance = hold(t, 3.2, 3.36, 4.24, 4.36)
  return {
    parts: {
      root: { rotate: root, dy: 0.45 * lift + 1.1 * wave(t, 3.6) + 1.2 * glide },
      chest: { rotate: chest },
      hips: { rotate: -0.7 * wave(phase, 1, 0.17) * (1 - 0.7 * glide) + glide },
      ...legs(mixLegs(stroke(phase), LOAF, glide)),
      // one long wave runs down the tail, bigger toward the tip, a beat behind her hips
      ...tail((i) => (2.5 + 1.7 * i) * wave(phase, 1.8, 0.12 + i * 0.075) + (1 + 0.8 * i) * wave(t, 3.6, i * 0.08) - 3 * glide),
      // her head rides on her shoulders, level, and only moves when something interests her
      head: headLevel(root, chest, 1.2 * wave(t, 3.6, 0.2) + 7 * glance - 4 * hurry),
      earN: { rotate: 14 * flick - 7 * hurry },
      earF: { rotate: 6 * glance + 7 * hurry },
    },
    eyes: { pupil: EYES.pupil + 0.32 * Math.max(glance, hurry), lid: hold(t, 6.5, 6.58, 6.62, 6.74), lookX: 0.95 * glance, lookY: -0.5 * glance },
  }
}

const stare = (time: number): Pose => {
  const t = time % MODES.stare.duration
  // she locks on, tips her head slowly, holds it too long, then snaps to the other side
  const lock = hold(t, 0.2, 1.4, 5.3, 5.9)
  const left = hold(t, 0.5, 1.7, 3.5, 3.66)
  const right = hold(t, 3.5, 3.66, 5.2, 5.9)
  const turn = hold(t, 2.2, 2.4, 3, 3.25)
  const root = PITCH - 4 * lock + 1.1 * wave(t, 3)
  const chest = -2 * lock
  return {
    parts: {
      root: { rotate: root, dy: 0.9 * wave(t, 3, 0.2) },
      chest: { rotate: chest },
      hips: { rotate: 3 * lock + wave(t, 3, 0.3) },
      ...legs(tread(t)),
      // two small twitches of the tail tip give her away
      ...tail((i) => 2 * wave(t, 3, i * 0.08) + (i > 4 ? 16 * hold(t, 2.6, 2.7, 2.8, 3) + 14 * hold(t, 4.3, 4.4, 4.5, 4.7) : 0) - 2 * lock),
      head: { ...headLevel(root, chest, -13 * left + 15 * right + 2 * ring(t, 3.66, 0.3, 0.18)), sx: 1 + 0.035 * lock, sy: 1 + 0.035 * lock },
      earN: { rotate: -26 * turn + 2 * lock, sx: 1 - 0.28 * turn },
      earF: { rotate: -2 * lock },
      whiskN: { rotate: 5 * lock },
      whiskF: { rotate: -5 * lock },
    },
    // the pupils open in three steps, like a camera hunting for focus
    eyes: { ...EYES, pupil: mix(0.5, 1, (0.4 * ramp(t, 0.2, 0.4) + 0.3 * ramp(t, 0.9, 1.1) + 0.3 * ramp(t, 1.7, 1.9)) * (1 - ramp(t, 5.3, 5.9))) },
  }
}

const RUN = { from: 1.42, period: 0.36, strides: 5 }
const RUN_END = RUN.from + RUN.period * RUN.strides
const zoomies = (time: number): Pose => {
  const t = Math.min(time, MODES.zoomies.duration)
  const crouch = hold(t, 0, 0.32, 1.36, RUN.from + 0.06)
  const wiggle = hold(t, 0.35, 0.8, 1.12, 1.18) * wave(t, 0.19) // then a beat of perfect stillness
  const run = hold(t, 1.36, RUN.from + 0.05, RUN_END - 0.06, RUN_END + 0.06)
  const brake = hold(t, RUN_END - 0.05, RUN_END + 0.08, RUN_END + 0.3, RUN_END + 0.6)
  const after = ramp(t, RUN_END + 0.3, RUN_END + 0.6)
  const p = (t - RUN.from) / RUN.period
  const stretch = -Math.cos(TAU * p) // −1 gathered, +1 flung out
  const crouched: Four = { FN: [98, 26, 8], FF: [110, 40, 30], HN: [28, 142, 56], HF: [18, 134, 46] }
  const skid: Four = { FN: [56, 42, -12], FF: [64, 50, 2], HN: [20, 66, 10], HF: [10, 58, 4] }
  const pose = mixLegs(mixLegs(mixLegs(tread(t, 0.7), crouched, crouch), gallop(p), run), skid, brake)
  const root = PITCH * (1 - crouch) * (1 - run) + 5 * crouch + run * (3 * wave(p, 1, 0.1) + 1) - 13 * brake + 3 * ring(t, RUN_END + 0.6, 0.5, 0.25)
  const chest = 6 * crouch - 9 * stretch * run + 6 * brake
  return {
    parts: {
      root: { rotate: root, dx: -4 * crouch + 5 * run, dy: 2 * crouch - 2.6 * stretch * run - 1.5 * brake },
      chest: { rotate: chest },
      hips: { rotate: 13 * crouch + 9 * wiggle + 11 * stretch * run - 6 * brake, dy: 0.6 * wiggle },
      ...legs(pose),
      ...tail((i) => (6 + 2 * i) * crouch * wave(t, 0.38, i * 0.12) * ramp(t, 0.2, 0.5) + run * (9 * wave(p, 1, 0.2 + i * 0.09) + (i < 2 ? 14 : -5)) + brake * (i < 2 ? 20 : 4)),
      head: headLevel(root, chest, 4 * crouch + run * (3 - 3 * stretch) - 5 * brake - 8 * after * (1 - ramp(t, 4.1, 4.4)), -1.5 * crouch + 1.5 * run, 3.5 * crouch + 1.6 * stretch * run),
      earN: { rotate: 5 * crouch - 34 * run - 10 * brake, sx: 1 - 0.2 * run },
      earF: { rotate: -5 * crouch + 26 * run + 8 * brake, sx: 1 - 0.2 * run },
      whiskN: { rotate: 6 * crouch + 12 * run },
      whiskF: { rotate: -6 * crouch + 6 * run },
    },
    eyes: { pupil: mix(EYES.pupil, 1, hold(t, 0, 0.3, 4, 4.4)), lid: hold(t, 3.86, 3.92, 3.95, 4.05), lookX: 0.9 * hold(t, 0.05, 0.2, 1.36, 1.5), lookY: 0.3 * crouch },
  }
}

const float = (time: number): Pose => {
  const t = time % MODES.float.duration
  const rock = wave(t, 3)
  const root = -152 + 5 * rock
  // kneading the air, one paw then the other; then a swipe at nothing at all
  const swipe = ring(t, 4.05, 0.3, 0.2)
  const knead = (phase: number) => Math.max(0, wave(t, 1.5, phase))
  return {
    parts: {
      root: { rotate: root, dx: -2, dy: 1.2 * wave(t, 3, 0.25) },
      chest: { rotate: -7 + 1.5 * wave(t, 3, 0.1) },
      hips: { rotate: 8 - 2 * rock },
      ...legs({
        FN: [106 - 12 * knead(0) + 6 * swipe, 62 - 34 * knead(0) - 40 * swipe, 126 - 70 * knead(0) - 40 * swipe],
        FF: [128 - 14 * knead(0.5), 84 - 34 * knead(0.5), 148 - 70 * knead(0.5)],
        HN: [82 + 7 * wave(t, 3, 0.4), 128 + 8 * wave(t, 3, 0.5), 74 + 12 * wave(t, 3, 0.6)],
        HF: [54 + 7 * wave(t, 3, 0.1), 98 + 8 * wave(t, 3, 0.2), 44 + 12 * wave(t, 3, 0.3)],
      }),
      ...tail((i) => -9 + 3 * wave(t, 3, i * 0.1) + (i > 3 ? 9 * wave(t, 1.5, 0.2) : 0)),
      head: { rotate: 88 - 5 * rock + 6 * wave(t, 6), dx: 3, dy: -13 },
      earN: { rotate: 8 * ring(t, 1.8, 0.16, 0.12) },
      earF: { rotate: -3 },
      whiskN: { rotate: 3 * rock },
      whiskF: { rotate: 3 * rock },
    },
    eyes: { ...EYES, pupil: 0.72 + 0.28 * hold(t, 3.6, 3.9, 4.6, 5.2) },
  }
}

const bat = (time: number): Pose => {
  const t = Math.min(time, MODES.bat.duration)
  const aim = hold(t, 0, 0.35, 1.9, 2.3)
  const cock = hold(t, 0.35, 0.65, 0.86, 0.94)
  // pat … pat-pat: each blow is over in a tenth of a second
  const hit = Math.max(hold(t, 0.86, 0.95, 1, 1.14), hold(t, 1.26, 1.33, 1.37, 1.46), hold(t, 1.5, 1.57, 1.62, 1.86))
  const ready = hold(t, 0.35, 0.65, 1.8, 2.3)
  // then innocence: she studies the ceiling, and slides her eyes back to us
  const away = hold(t, 1.98, 2.1, 2.85, 2.95)
  const root = PITCH + 4 * aim - 3 * cock + 5 * hit
  const chest = 3 * aim - 4 * cock + 5 * hit
  const base = tread(t, 0.8)
  return {
    parts: {
      root: { rotate: root, dx: 2 * hit - cock },
      chest: { rotate: chest },
      hips: { rotate: -3 * aim - 3 * hit },
      ...legs({ ...base, FN: mixBend(mixBend(base.FN, [74, -8, 74], ready), [54, 34, 18], hit) }),
      ...tail((i) => 2 * wave(t, 1.8, i * 0.1) + (i > 2 ? 8 * wave(t, 0.5, i * 0.1) * aim : 3 * aim)),
      head: headLevel(root, chest, 9 * aim - 5 * cock + 4 * hit - 10 * away, 1.5 * aim - 2 * cock - away, -0.6 * aim - away),
      earN: { rotate: 8 * aim - 6 * hit - 8 * away },
      earF: { rotate: -4 * aim + 6 * hit },
      whiskN: { rotate: 9 * aim },
      whiskF: { rotate: -9 * aim },
    },
    eyes: { ...EYES, pupil: mix(EYES.pupil, 1, aim), lookX: 0.9 * aim * (1 - away) - 0.95 * away, lookY: 0.9 * aim * (1 - away) - 0.85 * away },
  }
}

/** The slow blink: a cat's "I love you". Shut from 0.95 s to 1.5 s. */
const blink = (time: number): Pose => {
  const t = Math.min(time, MODES.blink.duration)
  const shut = hold(t, 0.35, 0.95, 1.5, 2.3)
  const root = PITCH - 2 * shut + wave(t, 2.8)
  return {
    parts: {
      root: { rotate: root, dy: 0.6 * shut },
      ...legs(tread(t, 0.8)),
      ...tail((i) => 2.4 * wave(t, 2.8, i * 0.09)),
      head: headLevel(root, 0, -5 * shut, 0, 0.8 * shut),
      earN: { rotate: -5 * shut },
      earF: { rotate: 5 * shut },
      whiskN: { rotate: -3 * shut },
      whiskF: { rotate: 3 * shut },
    },
    eyes: { ...EYES, pupil: EYES.pupil - 0.15 * shut, lid: shut },
  }
}

/** Quick little bites, her chin going like a typewriter, her eyes on the next one. */
const eat = (time: number): Pose => {
  const t = time % MODES.eat.duration
  const chew = Math.abs(wave(t, 0.6))
  const root = PITCH - 5
  return {
    parts: {
      root: { rotate: root, dy: 0.6 * wave(t, 1.2) },
      ...legs(tread(t * (5 / 6), 0.8)),
      ...tail((i) => 3 * wave(t, 1.2, i * 0.09) - (i < 3 ? 4 : 0)),
      head: headLevel(root, 0, -4 - 3 * chew, 0, -0.8 * chew),
      earN: { rotate: 3 * chew },
      earF: { rotate: -3 * chew },
      whiskN: { rotate: 7 * chew },
      whiskF: { rotate: -7 * chew },
      mouth: { dy: 1.3 * chew, sy: 1 + 0.5 * chew },
    },
    eyes: { ...EYES, pupil: 0.8, lookY: -0.5 },
  }
}

const PLAY: Record<NinaMode, (t: number) => Pose> = { paddle, stare, zoomies, float, bat, blink, eat }

/** Where every joint is `t` seconds into a mode. */
export const ninaPose = (t: number, mode: NinaMode): Pose => {
  const { duration, loop } = MODES[mode]
  const at = Math.max(0, t)
  const pose = PLAY[mode](at)
  const before = PLAY[mode](loop ? (at - LAG + duration) % duration : Math.max(0, at - LAG))
  return { ...pose, parts: { ...pose.parts, ...drift(pose.parts, before.parts, at) } }
}

/** How fast she should travel right now, 1 being her usual paddle: next to nothing while she wiggles, 3 in the burst. */
export const ninaThrust = (t: number, mode: NinaMode): number => {
  if (mode === 'zoomies') return 0.15 + 2.9 * hold(t, RUN.from - 0.05, RUN.from + 0.1, RUN_END - 0.05, RUN_END + 0.3)
  return { paddle: 1, stare: 0.08, float: 0.12, bat: 0.15, blink: 0.35, eat: 0.5 }[mode]
}

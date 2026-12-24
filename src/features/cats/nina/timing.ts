import { smooth, TAU } from '../math'

export const wave = (t: number, period: number, phase = 0) => Math.sin(TAU * (t / period - phase))
/** 0 → 1 between `a` and `b`, soft at both ends. */
export const ramp = (t: number, a: number, b: number) => smooth((t - a) / (b - a))
/** Up from `a` to `b`, held, down from `c` to `d`. */
export const hold = (t: number, a: number, b: number, c: number, d: number) => ramp(t, a, b) * (1 - ramp(t, c, d))
/** A knock at `t0` that rings and dies: an ear flick, the wobble after a stop. */
export const ring = (t: number, t0: number, period: number, decay: number) => (t < t0 ? 0 : Math.exp(-(t - t0) / decay) * Math.sin((TAU * (t - t0)) / period))

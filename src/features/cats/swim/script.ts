/** What the two of them do, one small script each. A script runs a step per frame: `yield` hands back the seconds gone by. */
export type Act = Generator<undefined, void, number>

export function* wait(seconds: number, each?: (t: number) => void): Act {
  for (let t = 0; t < seconds - 1e-9; ) {
    t += yield
    each?.(t)
  }
}

/** Side by side, until the last one is over. */
export function* both(...acts: Act[]): Act {
  const live = new Set(acts.filter((a) => !a.next().done))
  while (live.size) {
    const dt = yield
    for (const a of live) if (a.next(dt).done) live.delete(a)
  }
}

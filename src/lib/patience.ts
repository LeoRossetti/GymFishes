/** `fetch` that gives up after `ms`. Without it one request that is never answered holds up every register behind it. */
export const patient =
  (ms: number): typeof fetch =>
  (input, init) =>
    fetch(input, { ...init, signal: init?.signal ?? AbortSignal.timeout(ms) })

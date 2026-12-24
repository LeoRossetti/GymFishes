import { describe, expect, it } from 'vitest'
import { both, wait, type Act } from './script'

const run = (act: Act, dt = 0.1) => {
  let steps = 0
  act.next()
  while (!act.next(dt).done) steps++
  return steps
}

describe('scripts', () => {
  it('wait lasts so many seconds and tells how far it is', () => {
    const seen: number[] = []
    run(wait(0.3, (t) => seen.push(t)))
    expect(seen).toHaveLength(3)
    expect(seen.at(-1)).toBeCloseTo(0.3)
  })

  it('both plays two at once and ends with the longer one', () => {
    const log: string[] = []
    const says = function* (word: string, times: number): Act {
      for (let i = 0; i < times; i++) { yield; log.push(word) }
    }
    run(both(says('nina', 2), says('fred', 4)))
    expect(log).toEqual(['nina', 'fred', 'nina', 'fred', 'fred', 'fred'])
  })

  it('both hands the same seconds to each', () => {
    const [a, b]: [number[], number[]] = [[], []]
    run(both(wait(0.2, (t) => a.push(t)), wait(0.2, (t) => b.push(t))))
    expect(a).toEqual(b)
  })
})

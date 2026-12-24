// Two fish at nearly the same level would swim over each other: each gets a half of the screen, and now and then they
// change places. The level means something and is only touched for those that never stop, and by a little.
import { goTo } from './swim/acts'
import type { Mind } from './swim/brain'
import type { Random } from './swim/random'

export type Sided = { mind: Mind; swimmer: { ghost?: boolean; fish: string }; leaving: boolean; /** −1 left, 1 right, 0 everywhere */ side: -1 | 0 | 1; /** Seconds it has swum along with another. */ together?: number }

/** Would one lie over the other if they met? */
function meet(a: Mind, b: Mind): boolean {
  if (!a.band || !b.band) return false
  const height = (m: Mind) => m.tall[0] + m.tall[1]
  return Math.abs(a.band.y - b.band.y) < (height(a) + height(b)) / 2 + 8
}

/** px each of the two leaves its level at most. */
const LEAN = 20

/** Those that never stop cannot keep to a half: where they pass each other, the one who drank more goes over the other. */
export function leanApart(all: readonly { y: number; height: number; restless: boolean; ghost?: boolean }[]): number[] {
  const at = all.map((a) => a.y)
  for (const [i, a] of all.entries()) for (const [j, b] of all.entries()) {
    if (j <= i || a.ghost || b.ghost || !(a.restless || b.restless)) continue
    const lack = (a.height + b.height) / 2 + 4 - Math.abs(a.y - b.y)
    if (lack <= 0) continue
    const [up, down] = a.y <= b.y ? [i, j] : [j, i]
    at[up]! -= Math.min(LEAN, lack / 2)
    at[down]! += Math.min(LEAN, lack / 2)
  }
  return at
}

const other = (side: -1 | 1): -1 | 1 => (side < 0 ? 1 : -1)

/** Who keeps to which half: whoever is there already stays there. */
export function shareOut(all: readonly Sided[], middle: number): void {
  const settled: Sided[] = []
  for (const a of all) {
    if (a.leaving) continue
    // a ghost looks out for its own fish first
    const near = settled.filter((b) => meet(a.mind, b.mind)).sort((b, c) => Number(c.swimmer.fish === a.swimmer.fish) - Number(b.swimmer.fish === a.swimmer.fish))
    const first = near[0]
    const old = a.side
    if (!first) a.side = 0
    else {
      if (!first.side) first.side = first.mind.s.x === a.mind.s.x ? (first.mind.s.x < middle ? -1 : 1) : first.mind.s.x < a.mind.s.x ? -1 : 1
      a.side = other(first.side)
    }
    if (a.side && a.side !== old) takeSide(a)
    settled.push(a)
  }
}

export function swapSides(all: readonly Sided[]): void {
  for (const a of all) {
    if (!a.side || a.leaving) continue
    a.side = other(a.side)
    takeSide(a)
  }
}

/** Nina, over the canvas: x and y of the screen, and how high the pair stands. */
export type Cat = { x: number; y: number; tall: number }

/** She swims where she likes, so the one fish with her keeps to the half she is not in. */
export function giveWay(all: readonly Sided[], cat: Cat, width: number): void {
  const [fish, second] = all.filter((a) => !a.leaving)
  if (!fish?.mind.band || second) return
  const [up, down] = fish.mind.tall
  if (Math.abs(fish.mind.band.y - cat.y) > (up + down + cat.tall) / 2) return void (fish.side = 0)
  const off = cat.x - width / 2
  const side = off < 0 ? 1 : -1
  if (Math.abs(off) < width * 0.06 || fish.side === side) return
  fish.side = side
  takeSide(fish)
}

/** Swims over there, one a little behind the other's back. */
function takeSide({ mind, side }: Sided): void {
  const { pond, band, s, sp } = mind
  if (sp.still === 0) return
  const x = (pond.left + pond.right) / 2 + side * s.length * 2
  mind.act = goTo(mind, x, band?.y ?? s.y, { speed: Math.max(0.75, sp.speed), steep: Math.max(sp.climb, 0.6), lane: side * 0.6, near: 0.1 })
}

const back = ({ mind: m }: Sided, right: boolean) => void (m.act = goTo(m, right ? 1e4 : -1e4, m.band?.y ?? m.s.y, { keep: true }))

/**
 * Those that never stop cannot keep to a half: they pass each other. The quicker one turns back early where the other has
 * no room to be passed, and when they swim along together all the same, each goes its own way.
 */
export function partWays(all: readonly Sided[], dt: number): void {
  for (const [i, a] of all.entries()) {
    const b = all.find((o, j) => j > i && !o.leaving && meet(a.mind, o.mind))
    if (a.leaving || !b || (a.mind.sp.still > 0 && b.mind.sp.still > 0)) continue
    const pace = ({ mind: { s, sp } }: Sided) => s.length * sp.speed
    const [quick, slow] = pace(a) >= pace(b) ? [a, b] : [b, a]
    const [q, o] = [quick.mind.s, slow.mind.s]
    const { dir } = quick.mind.d
    const apart = Math.abs(q.x - o.x)
    const beyond = (dir > 0 ? quick.mind.pond.right - o.x : o.x - quick.mind.pond.left) - o.length * 0.5
    a.together = (a.together ?? 0) + (apart < (q.length + o.length) * 0.4 ? dt * (dir === slow.mind.d.dir ? 2 : 1) : -dt)
    a.together = Math.max(a.together, a.together < 0 ? -1.2 : 0)
    if (a.together < 0 && a.together > -1.2) continue
    if ((o.x - q.x) * dir > 0 && apart < (q.length + o.length) * 0.62 && beyond < q.length * 1.1) {
      back(quick, dir < 0)
      a.together = -1
    } else if (a.together > 1.6) {
      back(quick, q.x > o.x)
      back(slow, q.x <= o.x)
      a.together = -1
    }
  }
}

/** Seconds until they change places again. */
export const nextSwap = (rnd: Random) => rnd.between(11, 22)

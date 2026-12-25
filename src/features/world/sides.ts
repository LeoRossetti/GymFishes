// Nina swims over the canvas and where she likes: the one fish with her keeps to the half she is not in. And two Ninas at
// one level would swim over each other, so there the level gives way a little.
import { goTo } from './swim/acts'
import type { Mind } from './swim/brain'

export type Sided = { mind: Mind; key: string; swimmer: { ghost?: string }; leaving: boolean; /** −1 left, 1 right, 0 everywhere */ side: -1 | 0 | 1 }

/** px each of the two leaves its level at most. */
const LEAN = 20

/** The one who drank more goes over the other. */
export function leanApart(all: readonly { y: number; height: number }[]): number[] {
  const at = all.map((a) => a.y)
  for (const [i, a] of all.entries()) for (const [j, b] of all.entries()) {
    const lack = (a.height + b.height) / 2 + 4 - Math.abs(a.y - b.y)
    if (j <= i || lack <= 0) continue
    const [up, down] = a.y <= b.y ? [i, j] : [j, i]
    at[up]! -= Math.min(LEAN, lack / 2)
    at[down]! += Math.min(LEAN, lack / 2)
  }
  return at
}

/** Who is there to stay: a ghost only goes along with its own fish. */
const fishOf = <T extends Sided>(all: readonly T[]) => all.filter((a) => !a.leaving && !a.swimmer.ghost)

/** A fish, and where it would land: it needs room there, too. */
const levelsOf = (all: readonly Sided[], a: Sided) => [a, ...all.filter((g) => !g.leaving && g.swimmer.ghost === a.key)]

/** Nina: x and y of the screen, how high the pair stands, and the y where she would land. */
export type Cat = { x: number; y: number; tall: number; to?: number }

export function giveWay(all: readonly Sided[], cat: Cat, width: number): void {
  const [fish, second] = fishOf(all)
  if (!fish?.mind.band || second) return
  const [up, down] = fish.mind.tall
  const meets = levelsOf(all, fish).some(({ mind: { band } }) => [cat.y, cat.to ?? cat.y].some((y) => band && Math.abs(band.y - y) <= (up + down + cat.tall) / 2))
  if (!meets) return void (fish.side = 0)
  const off = cat.x - width / 2
  const side = off < 0 ? 1 : -1
  if (Math.abs(off) < width * 0.06 || fish.side === side) return
  fish.side = side
  takeSide(fish)
}

/** Swims over there, one a little behind the other's back. */
function takeSide({ mind, side }: Sided): void {
  const { pond, band, s, sp } = mind
  const x = (pond.left + pond.right) / 2 + side * s.length * 2
  mind.act = goTo(mind, x, band?.y ?? s.y, { speed: Math.max(0.75, sp.speed), steep: Math.max(sp.climb, 0.6), lane: side * 0.6, near: 0.1 })
}

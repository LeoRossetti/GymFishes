import type { Shot, Swimmer } from './shot'
import { speciesOf } from './swim/species'

/** How deep a fish has its place on its page of the Aquário, 0 on top … 1 on the bed: one under the other, by where each kind likes to be. */
export function slotOf(cast: readonly Swimmer[], s: Swimmer): number {
  const likes = ({ fish }: Swimmer) => {
    const [a, b] = speciesOf(fish).roam
    return a + b
  }
  const page = cast.filter((o) => o.tank && o.tank.left === s.tank?.left).sort((a, b) => likes(a) - likes(b))
  return page.length ? (page.indexOf(s) + 0.5) / page.length : 0.5
}

/** How far across the screen a fish stands when nothing moves, 0 … 1: those it holds, side by side. */
export function acrossOf({ cast, scroll }: Shot, key: string): number {
  const held = cast.filter((s) => !s.ghost && (scroll === undefined || s.ml !== null))
  return (held.findIndex((s) => s.key === key) + 1) / (held.length + 1)
}

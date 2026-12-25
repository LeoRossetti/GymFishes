// A round eye must stay round while the head turns, so what is painted around it travels with it, not with the skin.
import type { FishArt } from '@/features/fish/svg/types'
import type { Drawing } from './art'
import { linesOf } from './path'

/** Tells the rings around the eye, and the far eye behind the head, from the rest of the drawing by where they lie. */
export function withEye(art: FishArt): Drawing {
  const e = art.eyes[0]
  if (!e) return art
  /** Does it lie around the eye, no further than `reach` radii, and to all its sides (`over`)? */
  const around = (d: string, reach: number, over: number) => {
    // a path that starts further away is not worth following: most of them do
    const [x = 0, y = 0] = d.match(/-?\d*\.?\d+/g)?.map(Number) ?? []
    if (Math.max(Math.abs(x - e.cx), Math.abs(y - e.cy)) >= reach * e.r) return false
    let [l, t, r, u] = [Infinity, Infinity, -Infinity, -Infinity]
    for (const line of linesOf(d)) {
      for (let i = 0; i < line.length; i += 2) {
        const [px, py] = [(line[i]! - e.cx) / e.r, (line[i + 1]! - e.cy) / e.r]
        ;[l, t, r, u] = [Math.min(l, px), Math.min(t, py), Math.max(r, px), Math.max(u, py)]
      }
    }
    return Math.max(-l, -t, r, u) < reach && l < over && r > -over && t < over && u > -over
  }
  const skin = art.layers.findIndex((l) => l.d === art.body)
  const iris = art.layers.filter((l, i) => i > skin && !l.clip && around(l.d, 2.35, 1))
  const farEye = art.layers.filter((l, i) => i < skin && around(l.d, 3.6, 3.6))
  return { ...art, layers: art.layers.filter((l) => !iris.includes(l) && !farEye.includes(l)), ...(iris.length ? { iris } : {}), ...(farEye.length ? { farEye } : {}) }
}

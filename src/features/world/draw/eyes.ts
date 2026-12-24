// A round eye must stay round while the head turns, so what is painted around it travels with it, not with the skin.
import type { FishArt } from '@/features/fish/svg/types'
import type { Drawing } from './art'

/** Tells the rings around the eye, and the far eye behind the head, from the rest of the drawing by where they lie. */
export function withEye(art: FishArt): Drawing {
  const e = art.eyes[0]
  if (!e) return art
  const svg = document.body.appendChild(document.createElementNS('http://www.w3.org/2000/svg', 'svg'))
  svg.style.cssText = 'position:absolute;width:0;height:0'
  const path = svg.appendChild(document.createElementNS('http://www.w3.org/2000/svg', 'path'))
  /** Does it lie around the eye, no further than `reach` radii, and to all its sides (`over`)? */
  const around = (d: string, reach: number, over: number) => {
    // a path that starts further away is not worth asking the page about: that is slow, and most of them do
    const [x = 0, y = 0] = d.match(/-?\d*\.?\d+/g)?.map(Number) ?? []
    if (Math.max(Math.abs(x - e.cx), Math.abs(y - e.cy)) >= reach * e.r) return false
    path.setAttribute('d', d)
    const b = path.getBBox()
    const [l, t, r, u] = [(b.x - e.cx) / e.r, (b.y - e.cy) / e.r, (b.x + b.width - e.cx) / e.r, (b.y + b.height - e.cy) / e.r]
    return Math.max(-l, -t, r, u) < reach && l < over && r > -over && t < over && u > -over
  }
  const skin = art.layers.findIndex((l) => l.d === art.body)
  const iris = art.layers.filter((l, i) => i > skin && !l.clip && around(l.d, 2.35, 1))
  const farEye = art.layers.filter((l, i) => i < skin && around(l.d, 3.6, 3.6))
  svg.remove()
  return { ...art, layers: art.layers.filter((l) => !iris.includes(l) && !farEye.includes(l)), ...(iris.length ? { iris } : {}), ...(farEye.length ? { farEye } : {}) }
}

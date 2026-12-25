// The painter's scenery: each layer turned into pixels once, one after another so that no frame waits, and stood where
// the camera wants it.
import { MOUTH, type Camera } from '../camera'
import { newGrowth, notYet, sprout, type Stage } from '../growth'
import { lightOf, waterAt } from '../light'
import type { Biome, Layer } from '../scenery/types'
import type { Gl, Rgb } from './gl'
import type { Plane } from './water'

/** Sharp enough for what is painted behind the fish; far, hazy planes get by with 1. */
const RATIO = 2
/** The colours the scenery was painted for. */
const PAINTED = lightOf('fundo-do-mar')

type Stood = { layer: Layer; biome: Biome; nth: number; texture: WebGLTexture; /** 0..1, so that none pops in */ shown: number; stage: Stage }

/** px of the texture filled per breath: painting a whole ground at once would hold up a few frames. */
const STRIP = 384
const breath = () => new Promise((done) => setTimeout(done, 12))

/** Draws the layer into a texture, a strip at a time. Null if the water went away meanwhile. */
async function pour(g: Gl, { svg, width, height, soft, repeat }: Layer, gone: () => boolean): Promise<WebGLTexture | null> {
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }))
  try {
    const image = new Image(width, height)
    image.src = url
    await image.decode()
    if (gone()) return null
    const [w, h] = [Math.ceil(width * (soft ? 1 : RATIO)), Math.ceil(height * (soft ? 1 : RATIO))]
    const canvas = Object.assign(document.createElement('canvas'), { width: Math.min(w, STRIP), height: h })
    const ctx = canvas.getContext('2d')
    const into = g.picture(w, h, repeat === true)
    for (let x = 0; ctx && x < w; x += STRIP) {
      ctx.clearRect(0, 0, canvas.width, h)
      ctx.drawImage(image, -x, 0, w, h)
      into.put(x, canvas)
      await breath()
      if (!gone()) continue
      g.gl.deleteTexture(into.texture)
      return null
    }
    canvas.width = 0
    return into.texture
  } finally {
    URL.revokeObjectURL(url)
  }
}

/** What stands with the fish first, then what is further from them. */
const nearFirst = (a: { layer: Layer }, b: { layer: Layer }) => Math.abs(1 - a.layer.parallax) - Math.abs(1 - b.layer.parallax)
/** Seconds a water keeps its scenery once nobody looks at it. */
const FORGOTTEN = 45

export type Stand = { cam: Camera; /** The foot of the free water, px. */ bottom: number; width: number; height: number; time: number; light: Float32Array; /** 0 when the scenery is switched off */ on: number; /** What both drank, for the river of the day, and whether water still falls in. */ drunk: number | undefined; pouring: boolean }
export type Backdrops = ReturnType<typeof newBackdrops>
/** A new piece comes up out of the ground, there on the screen. */
export type Sprouted = (foot: { x: number; y: number }) => void

export function newBackdrops(g: Gl, arrived: () => void, sprouted: Sprouted) {
  const stood: Stood[] = []
  const growth = newGrowth()
  /** When each water was last before the camera. */
  const seen = new Map<Biome, number>()
  let closed = false

  /** Its scenery is about to be seen, or still is. */
  async function want(biome: Biome, now: number): Promise<void> {
    const first = !seen.has(biome)
    seen.set(biome, now)
    if (!first) return
    const { backdropOf } = await import('../scenery')
    const gone = () => closed || !seen.has(biome)
    for (const { layer, nth } of backdropOf(biome).layers.map((layer, nth) => ({ layer, nth })).sort(nearFirst)) {
      const made = await pour(g, layer, gone).catch(() => null)
      if (gone()) return void (made && g.gl.deleteTexture(made))
      if (!made) continue
      stood.push({ layer, biome, nth, texture: made, shown: 0, stage: notYet() })
      stood.sort((a, b) => a.nth - b.nth)
      arrived()
    }
  }

  function forget(now: number): void {
    for (const [biome, at] of seen) {
      if (now - at < FORGOTTEN) continue
      seen.delete(biome)
      for (const s of stood.filter((o) => o.biome === biome)) {
        g.gl.deleteTexture(s.texture)
        stood.splice(stood.indexOf(s), 1)
      }
    }
  }

  function stand(s: Stood, { cam, bottom, width, height, time, light, on }: Stand): Plane | null {
    const { layer: l, biome, stage: { up, plain } } = s
    if (plain <= 0) return null
    // plants come up out of the ground, animals come in from the side
    const [tallness, aside] = l.roam ? [1, (1 - up) ** 2 * -90] : [l.anchor === 'fill' ? 1 : sprout(up), 0]
    const swims = l.roam ? 2 * Math.PI * (time * l.roam.hz + l.x * 0.01) : 0
    const x = l.x - (cam.x - (biome === 'mar' ? MOUTH : 0)) * l.parallax + aside + (l.roam?.x ?? 0) * Math.sin(swims)
    // far things sink more slowly than the camera dives, as they pass more slowly; those before the fish are on the shore at once
    const stands = l.parallax > 1 ? Math.max(bottom, cam.floor) : bottom + (cam.floor - bottom) * l.parallax
    const y = l.anchor === 'surface' ? cam.surface : stands - (l.lift ?? 0) - l.height * tallness + (l.roam?.y ?? 0) * Math.sin(swims * 1.7)
    const soft = l.parallax < 0.9 ? 320 : 150
    // the other water's planes end at the river's mouth
    if (!l.through && (biome === 'rio' ? cam.x > MOUTH + soft + 150 : cam.x + width < MOUTH - soft - 150)) return null
    const [left, wide, lean] = [l.repeat ? 0 : x, l.repeat ? width : l.width, l.sway?.amp ?? 0]
    if (left + wide + lean < 0 || left - lean > width || y > height || y + l.height < 0) return null
    // the water just got deeper and the camera is still on its way: the bed reaches the shore all the same
    const tall = l.anchor === 'floor' && l.parallax === 1 && !l.lift ? Math.max(l.height, bottom - y) : l.height * tallness
    const [top, foot] = [Math.max(y, 0), Math.min(y + tall, height)]
    const deep = (at: number) => Math.min(1, Math.max(0, (at - cam.surface - cam.pad) / Math.max(1, cam.floor - cam.surface - 2 * cam.pad)))
    const middle = deep((top + foot) / 2)
    return {
      texture: s.texture,
      box: [left, y, wide, tall],
      tall: tall / (l.height * tallness),
      uv: l.repeat ? [-x / l.width, width / l.width] : [0, 1],
      sway: l.sway ? [lean, time * l.sway.hz * 2 * Math.PI + l.x] : [0, 0],
      sea: biome === 'mar',
      through: l.through === true,
      soft,
      alpha: s.shown * on * plain,
      dry: l.anchor === 'surface',
      tint: tintOf(light, biome, middle * cam.ink, middle * 2000),
      haze: l.haze ?? 0,
      water: [waterAt(light, biome, deep(top) * cam.ink), waterAt(light, biome, deep(foot) * cam.ink)],
      span: [(top - y) / (l.height * tallness), (foot - y) / (l.height * tallness)],
    }
  }

  /** What stands before the camera now, back to front: behind the fish, and in front of them. */
  function planes(at: Stand, dt: number): { back: Plane[]; front: Plane[] } {
    const out: { back: Plane[]; front: Plane[] } = { back: [], front: [] }
    growth.step(at.drunk)
    for (const s of stood) {
      s.shown = dt > 0 ? Math.min(1, s.shown + dt / 0.6) : 1
      const { x, width, lift = 0, anchor, parallax, roam } = s.layer
      const begins = growth.piece(s.stage, s.layer, { pouring: at.pouring, dt: dt || Infinity })
      const middle = x + (s.biome === 'mar' ? MOUTH : 0) - at.cam.x + width / 2
      if (begins && at.on > 0 && anchor === 'floor' && parallax === 1 && !roam && middle > 0 && middle < at.width) sprouted({ x: middle, y: at.bottom - lift })
      const plane = at.on > 0 ? stand(s, at) : null
      if (plane) (s.layer.parallax > 1 ? out.front : out.back).push(plane)
    }
    return out
  }

  return {
    want,
    forget,
    planes,
    close() {
      closed = true
      for (const s of stood) g.gl.deleteTexture(s.texture)
    },
  }
}

/** How much another theme, or deeper water, changes the light on what stands in it. */
function tintOf(light: Float32Array, biome: Biome, ml: number, painted: number): Rgb {
  const [now, then] = [waterAt(light, biome, ml), waterAt(PAINTED, biome, painted)]
  const at = (i: 0 | 1 | 2) => 1 + (Math.min(1.08, Math.max(0.85, now[i] / Math.max(0.02, then[i]))) - 1) * 0.75
  return [at(0), at(1), at(2)]
}

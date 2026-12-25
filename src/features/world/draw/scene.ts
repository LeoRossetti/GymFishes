// One picture of the whole water: what lies behind the fish at a lower ratio, then the fish from far to near, the things
// in front of them, and the traces of a finger.
import { MOUTH, type Camera } from '../camera'
import { skinOf } from '../light'
import { isDrawn } from '@/features/fish/svg'
import type { Liquid } from '../liquid'
import type { Actor } from '../shoal'
import type { Biome } from '../shot'
import type { Squeeze } from '../squeeze'
import { bendSpine, newSpine } from '../swim/spine'
import { shapeAt } from './animal'
import type { Animals } from './animals'
import { newBackdrops, type Sprouted } from './backdrop'
import type { Gl } from './gl'
import { newHats, type Hats } from './hat'
import { lookOf } from './look'
import { drawBody } from './paint'
import { drawSpeck, type Scene, type Speck } from './parts'
import { waterPrograms, type Sight } from './water'

/** The shore goes up over some of the bed, too: of a small river it would be nothing but sand. */
const RISES = 0.68

/** The water and what stands far off need no more than this. */
const BEHIND = 2

export type Frame = { cam: Camera; width: number; height: number; bottom: number; ratio: number; time: number; dt: number; light: Float32Array; scenery: number; /** What both drank, on the river of a day. */ drunk: number | undefined; actors: readonly Actor[]; specks: readonly Speck[]; liquid: Liquid; now: number; /** Santa hats on. */ natal: boolean; /** The river while the shore is pulled up. */ squeeze: Squeeze | null }

/** `arrived`: one more piece of the scenery is ready. `sprouted`: one of the day begins to grow. */
export function newScene(g: Gl, animals: Animals, arrived: () => void, sprouted: Sprouted) {
  const { gl } = g
  const water = waterPrograms(gl, g.gridVao, g.gridCount)
  const backdrops = newBackdrops(g, arrived, sprouted)
  const spine = newSpine()
  let hats: Hats | null = null
  const behind = gl.createTexture()
  const target = gl.createFramebuffer()
  let size = [0, 0]

  function fitBehind(w: number, h: number): void {
    if (size[0] === w && size[1] === h) return
    size = [w, h]
    gl.bindTexture(gl.TEXTURE_2D, behind)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]] as const) gl.texParameteri(gl.TEXTURE_2D, k, v)
    gl.bindFramebuffer(gl.FRAMEBUFFER, target)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, behind, 0)
  }

  /** How it stands in the water behind it: the far ones paler, a ghost see-through, a locked one a dark shape. */
  function haze({ swimmer, shown, mind: { s } }: Actor): { haze: number; shade: number } {
    const own = swimmer.shadow ? 0.94 : swimmer.ghost ? 0.56 : Math.max(0, -s.z) * 0.2 * Math.min(1, 150 / s.length)
    return { haze: 1 - (1 - own) * shown, shade: swimmer.shadow ? 1 - 0.34 * shown : 1 }
  }

  function drawFish(scene: Scene, f: Frame, a: Actor): void {
    const { s: real, sp, tall } = a.mind
    const at = f.squeeze?.fish(a.swimmer, { x: real.x - f.cam.x, y: real.y }, tall, real.length)
    const s = at ? { ...real, y: at.y, size: real.size * at.k, length: real.length * at.k } : real
    const x = at?.x ?? real.x - f.cam.x
    if (a.shown <= 0 || x + s.length * 0.8 < 0 || x - s.length * 0.8 > f.width) return
    const animal = animals.get(a.swimmer.fish, a.swimmer.colour, (real.size * f.ratio) / 160, f.now)
    if (!animal) return
    const { body, frame } = shapeAt(animal, s)
    bendSpine(spine, frame, sp.gait, s.pose)
    if (f.natal) hats ??= newHats(g)
    const { fish } = a.swimmer
    const worn = f.natal && isDrawn(fish) ? hats?.on(a.mind, fish, s.speed, f.dt, f.time) : undefined
    drawBody(scene, body, spine, { ...lookOf(s, sp, f.ratio, { jaw: body.jaw !== null, stages: animal.stages !== null }), x: x * f.ratio, y: s.y * f.ratio, ...haze(a) }, worn)
  }

  /** `w`, `h`: the canvas in device px. */
  function draw(f: Frame, w: number, h: number): void {
    const { width, height, ratio, squeeze, liquid } = f
    const cam = squeeze ? { ...f.cam, floor: f.cam.floor - squeeze.lift * RISES, pad: f.cam.pad * squeeze.pad } : f.cam
    const sight: Sight = { width, height, x: cam.x, surface: cam.surface, floor: cam.floor, pad: cam.pad, ink: cam.ink, time: f.time, mouth: MOUTH }
    if (cam.x < MOUTH + 160) void backdrops.want('rio', f.now)
    if (cam.x + width > MOUTH - 160) void backdrops.want('mar', f.now)
    backdrops.forget(f.now)
    const biome: Biome = cam.x + width / 2 < MOUTH ? 'rio' : 'mar'
    const { back, front } = backdrops.planes({ cam, bottom: f.bottom - (squeeze?.lift ?? 0), width, height, time: f.time, light: f.light, on: f.scenery, drunk: f.drunk, pouring: liquid.stream.long > 0 }, f.dt)
    const [far, light] = [Math.min(BEHIND, ratio), skinOf(f.light, biome)]
    gl.activeTexture(gl.TEXTURE1)
    gl.bindTexture(gl.TEXTURE_2D, null)
    gl.activeTexture(gl.TEXTURE0)
    fitBehind(Math.round(width * far), Math.round(height * far))
    gl.bindFramebuffer(gl.FRAMEBUFFER, target)
    gl.viewport(0, 0, size[0]!, size[1]!)
    water.water(sight, far, f.light, liquid)
    water.planes(sight, far, back.filter((p) => p.soft > 200), liquid)
    water.motes(sight, far, light)
    water.planes(sight, far, back.filter((p) => p.soft <= 200), liquid)

    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    gl.viewport(0, 0, w, h)
    water.show(behind, w, h)
    gl.activeTexture(gl.TEXTURE1)
    gl.bindTexture(gl.TEXTURE_2D, behind)
    gl.activeTexture(gl.TEXTURE0)
    const scene: Scene = { g, view: [w, h] }
    const order = [...f.actors].sort((a, b) => Number(!!b.swimmer.shadow) - Number(!!a.swimmer.shadow) || a.mind.s.z - b.mind.s.z)
    // the ones somebody wears are never behind a plant
    const worn = ({ swimmer }: Actor) => swimmer.ml !== null
    for (const a of order) if (!worn(a)) drawFish(scene, f, a)
    water.planes(sight, ratio, front, liquid)
    water.air(sight, ratio, light, liquid)
    for (const a of order) if (worn(a)) drawFish(scene, f, a)
    for (const speck of f.specks) if (speck.kind !== 'ring') drawSpeck(scene, inPx(squeeze ? { ...speck, y: squeeze.y(speck.y) } : speck, ratio))
    for (const speck of f.specks) if (speck.kind === 'ring') drawSpeck(scene, inPx(speck, ratio))
  }

  return {
    programs: water.programs,
    draw,
    close() {
      backdrops.close()
      hats?.close()
      water.close()
      gl.deleteTexture(behind)
      gl.deleteFramebuffer(target)
    },
  }
}

const inPx = (s: Speck, ratio: number): Speck => ({ ...s, x: s.x * ratio, y: s.y * ratio, r: s.r * ratio, width: (s.width ?? 0) * ratio })

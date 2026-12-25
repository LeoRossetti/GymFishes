// The living water: one canvas, one clock. It follows the shot the screens ask for, sleeps when nobody can see it, and
// gives everything back when it stops.
import { sceneryOn, subscribeScenery } from '@/features/aquarium/tubeStyle'
import { hatRim } from '@/features/natal/hat'
import { isNatal } from '@/features/natal/natal'
import { aimAt, MOUTH, newCamera, settleCamera, steer, type Camera } from './camera'
import { newAnimals } from './draw/animals'
import { compiled, openGl } from './draw/gl'
import { newScene } from './draw/scene'
import { buildOf, type Build } from './extent'
import type { Finger } from './glass'
import { lightOf, skinOf } from './light'
import { newLiquid, runFor, type Shove } from './liquid'
import type { Place } from './NameTags'
import { newPace, paced } from './pace'
import { onPour } from './pour'
import { newPulled } from './pulled'
import { newShoal } from './shoal'
import type { Cat } from './sides'
import { currentShot, isCovered, onFeed, onLift, onScroll, scrollNow, subscribeShot, type Shot, type Swimmer } from './shot'
import { sizeOf } from './size'
import { newSpecks } from './specks'
import type { Squeeze } from './squeeze'
import { random } from './swim/random'
import { onTheme, themeNow } from './theme'

export type Water = { tap: (x: number, y: number) => string | null; hold: (at: Finger | null) => void; stop: () => void }
export type Host = {
  /** Where the camera is now, x of the panorama, where whoever has a name is, on the screen: null until the canvas shows, and the river as it is while the shore is pulled up. */
  moved: (x: number, fish: readonly Place[] | null, squeeze: Squeeze | null) => void
  /** Everybody is in the picture: the still one can go. */
  living: () => void
  cat: () => Cat | null
  /** For whoever swims over the canvas. */
  rock: (by: Shove, dt: number) => void
  /** Something new is there on the screen. */
  visit: (x: number, y: number) => void
}

/** Two frames of a 120 Hz screen make one of ours. */
const SHORTEST = 11
/** ms after which the picture shows even if a drawing is still on its way. */
const PATIENCE = 1500
/** ms of a frame that go to drawings that are still to be made, and as long as nothing moves on the screen yet. */
const [SLICE, RUSH] = [4, 30]

/** Null without WebGL2. `still`: no clock at all, one picture whenever something changes (reduced motion). */
export async function startWater(canvas: HTMLCanvasElement, host: Host, still = false): Promise<Water | null> {
  const dpr = window.devicePixelRatio || 1
  const opened = openGl(canvas, { antialias: dpr < 2.5 })
  if (!opened) return null
  const g = opened
  const rnd = random(Math.floor(performance.now() * 1000))
  const specks = newSpecks(rnd)
  const liquid = newLiquid(rnd)
  const animals = newAnimals(g, () => syncShoal())
  const scene = newScene(g, animals, () => again(), sprouted)
  await compiled(g.gl, [g.skin, g.fin, g.eye, ...scene.programs])
  g.prime()
  const pace = newPace(dpr)
  const shoal = newShoal(measured, undefined, specks.blow)
  const pulled = newPulled(shoal, host.cat)
  const light = lightOf(themeNow())
  let goal: Float32Array = light.slice()
  let [width, height, time, scenery, raf, last, started] = [0, 0, rnd.between(0, 200), sceneryOn() ? 1 : 0, 0, 0, 0]
  let cam: Camera | null = null
  let shown = false
  let natal = isNatal()
  let breath = rnd.between(4, 9)
  let stale = false
  /** The frame of the screen in which ours last came. */
  let turn: CSSNumberish | null = null
  /** A drawing was worked on in the last frame: that one took longer whatever the screen can do. */
  let busy = false

  /** The shot with the panorama where the finger has it. */
  function shotNow(): Shot | null {
    const shot = currentShot()
    const scroll = scrollNow()
    return shot && scroll !== shot.scroll ? { ...shot, scroll } : shot
  }

  function measured(s: Swimmer): Build | null {
    const [at, tank] = [scrollNow(), s.ml === null ? s.tank : undefined]
    const away = tank && at !== undefined ? Math.max(0, tank.left - at - width, at - tank.right) : 0
    const a = animals.get(s.fish, s.colour, (sizeOf(s) / 140) * pace.ratio, time, away)
    if (!a || s.fish === 'nina') return null
    const { rim } = a.body.sprite.outline
    return buildOf(a.frame, natal ? [...rim, ...hatRim(s.fish)] : rim)
  }

  /** A new piece of the river stirs up its ground, and your fish goes over for a look. */
  function sprouted({ x, y }: { x: number; y: number }): void {
    const you = shotNow()?.cast[0]
    if (still || !cam || !you) return
    specks.blow({ x: x + cam.x, y: y - 6, count: 5 })
    if (you.fish === 'nina') host.visit(x, y - 50)
    else shoal.visit(you.key, x)
  }

  function syncShoal(): void {
    const shot = shotNow()
    if (!shot || !width) return
    cam ??= newCamera(aimAt(shot))
    shoal.sync(shot, cam, width)
    again()
  }

  function resize(): void {
    stale = false
    const box = canvas.parentElement
    if (!box) return
    // never more than the window: without its styles the canvas would grow its own box
    ;[width, height] = [Math.min(box.clientWidth, window.innerWidth), Math.min(box.clientHeight, window.innerHeight + 100)]
    const [w, h] = [Math.round(width * pace.ratio), Math.round(height * pace.ratio)]
    if (canvas.width !== w || canvas.height !== h) Object.assign(canvas, { width: w, height: h })
    syncShoal()
  }

  function step(dt: number, shot: Shot, camera: Camera): void {
    time += dt
    steer(camera, aimAt(shot), dt)
    liquid.step(dt, width, camera.surface)
    if (!liquid.still) for (const all of [shoal, host]) all.rock(liquid.shove, dt)
    shoal.cat = host.cat()
    shoal.step(dt, camera, width)
    specks.step(dt, camera.surface)
    const k = 1 - Math.exp(-dt / 0.35)
    for (let i = 0; i < light.length; i++) light[i]! += (goal[i]! - light[i]!) * k
    scenery += Math.sign((sceneryOn() ? 1 : 0) - scenery) * Math.min(dt / 0.5, Math.abs((sceneryOn() ? 1 : 0) - scenery))
    // now and then the ground lets go of some air
    breath -= dt
    if (breath < 0) {
      breath = rnd.between(8, 17)
      if (camera.floor < height) specks.blow({ x: camera.x + width * rnd.between(0.1, 0.9), y: camera.floor - 14, count: Math.round(rnd.between(2, 4)) })
    }
  }

  /** What stands over the canvas follows it. */
  function tell({ x }: Camera): void {
    if (!shown) return host.moved(x, null, null)
    const squeeze = pulled.now()
    const named = shoal.actors.filter((a) => a.swimmer.name && !a.swimmer.ghost && !a.leaving)
    // hanging feelers may swing over the name: it belongs to the body
    host.moved(x, named.map(({ key, swimmer, mind: { s, tall } }) => {
      const at = { x: s.x - x, y: s.y }
      const { k, ...seen } = squeeze?.fish(swimmer, at, tall, s.length) ?? { k: 1, ...at }
      return { key, ...seen, down: Math.min(tall[1], s.length * 0.3) * k }
    }), squeeze)
  }

  function paint(dt: number, shot: Shot, camera: Camera): void {
    busy = animals.build(time, shown && !still ? SLICE : RUSH)
    if (busy) again()
    const biome = camera.x + width / 2 < MOUTH ? 'rio' : 'mar'
    scene.draw(
      { cam: camera, width, height, bottom: shot.bottom, ratio: pace.ratio, time, dt, light, scenery, drunk: shot.drunk, actors: shoal.actors, specks: specks.shown(camera.x, skinOf(light, biome)), liquid, now: time, natal, squeeze: pulled.now() },
      canvas.width, canvas.height,
    )
    if (shown) return
    const here = shot.cast.every((s) => s.fish === 'nina' || shoal.actors.some((a) => a.key === s.key))
    if (here || performance.now() - started > PATIENCE) {
      shown = true
      host.living()
    }
  }

  /** Everything in its place at once, and nothing moves until the next change. */
  function rest(): void {
    raf = 0
    if (stale) resize()
    const shot = shotNow()
    if (!shot || !cam || !width) return
    settleCamera(cam, aimAt(shot))
    pulled.step(shot, cam.x, width, Infinity)
    shoal.rest(cam, width)
    light.set(goal)
    scenery = sceneryOn() ? 1 : 0
    paint(0, shot, cam)
    tell(cam)
  }
  function again(): void {
    if (still && !raf && !document.hidden) raf = requestAnimationFrame(rest)
  }

  function frame(now: number): void {
    raf = requestAnimationFrame(frame)
    turn = document.timeline.currentTime
    const ms = now - last
    if (ms < SHORTEST) return
    last = now
    if (isCovered() && !stale) return
    if (stale) resize()
    const shot = shotNow()
    if (!shot || !cam || !width) return
    // a pour is over before a coarser picture would help
    if (shown && !busy && liquid.still && paced(pace, ms)) resize()
    const dt = Math.min(ms, 60) / 1000
    // the body of a fish wants small steps
    const steps = Math.ceil(dt / 0.021)
    for (let i = 0; i < steps; i++) step(dt / steps, shot, cam)
    pulled.step(shot, cam.x, width, dt)
    paint(dt, shot, cam)
    tell(cam)
  }

  function wake(): void {
    if (still) return again()
    const awake = !document.hidden
    if (awake === raf > 0) return
    if (!awake) {
      cancelAnimationFrame(raf)
      raf = 0
      // nobody saw it land, and it would fall into a day that already has it
      liquid.drain()
      return
    }
    last = performance.now()
    natal = isNatal()
    raf = requestAnimationFrame(frame)
  }

  // it is told after the picture of this frame is made, and a new size wipes that: the next one begins with it
  const sized = new ResizeObserver(() => {
    stale = true
    again()
  })
  if (canvas.parentElement) sized.observe(canvas.parentElement)
  document.addEventListener('visibilitychange', wake)
  /** The ground moved after this frame's picture was made: from the next one on, ours comes after whoever moves it, who by then has asked for its own. */
  const lifts = () => {
    if (still) return again()
    if (raf && turn === document.timeline.currentTime) queueMicrotask(() => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(frame)
    })
  }
  const relight = () => {
    goal = lightOf(themeNow())
    again()
  }
  const off = [subscribeShot(syncShoal), onScroll(again), onLift(lifts), subscribeScenery(again), onTheme(relight), onFeed((key) => {
    const at = still ? null : shoal.feed(key)
    if (at && cam) specks.crumbs(at.x + cam.x, at.y)
  }), onPour((ml) => (raf && shown && !still ? { lands: liquid.pour(ml), runs: runFor(ml) } : null))]
  resize()
  started = performance.now()
  wake()

  return {
    tap(x, y) {
      const at = pulled.through(x, y, cam?.x ?? 0)
      if (still) return shoal.under(at.x, at.y)?.key ?? null
      specks.ring(x, y)
      return shoal.tap(at.x, at.y)
    },
    hold: still ? () => {} : (at) => shoal.hold(at && pulled.through(at.x, at.y, cam?.x ?? 0)),
    stop() {
      cancelAnimationFrame(raf)
      off.forEach((f) => f())
      sized.disconnect()
      document.removeEventListener('visibilitychange', wake)
      scene.close()
      animals.close()
      g.close()
    },
  }
}

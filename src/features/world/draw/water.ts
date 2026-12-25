// The water itself, the scenery's planes and the motes in between: what lies behind the fish, painted at a lower ratio
// into a picture of its own, and that picture put on the screen.
import { link, type Program, type Rgb } from './gl'
import type { Liquid } from '../liquid'
import { WATER_AT } from '../water'
import { POUR, pourPainter, SKIN } from './pour'

/** Colours in one array: nine of the river, nine of the sea, air (top, and over each), the lit skin of each. */
export const COLOURS = 23

const HEAD = `#version 300 es
precision highp float;`
const DITHER = `float grain(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))) - .5; }`

/** 0 in the river, 1 in the sea. Fresh water floats over salt: the line between them leans, and curls slowly. */
const MOUTH = `
uniform vec4 u_view;   // px per CSS px, height, camera x, time
uniform vec4 u_water;  // surface, floor, pad, the colours' ml at the floor
uniform float u_mouth;
float mouth(vec2 q, float soft) {
  float d = clamp((q.y - u_water.x) / (u_water.y - u_water.x), 0., 1.);
  float line = u_mouth + 130. - 260. * d + 24. * sin(q.y * .021 + u_view.w * .21) + 11. * sin(q.y * .047 - u_view.w * .33 + 1.7);
  return clamp(.5 + (q.x + u_view.z - line) / soft, 0., 1.);
}
${SKIN}
float skin(float x) { return u_water.x - lift(x) + 2.4 * sin(x * .019 + u_view.w * .62) + 1.4 * sin(x * .043 - u_view.w * .9); }`

const FULL_VS = `${HEAD}
void main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1., 0., 1.); }`

const WATER_FS = `${HEAD}
uniform vec3 u_c[${COLOURS}];
uniform float u_at[${WATER_AT.length}];
out vec4 o;
${MOUTH}
${DITHER}
vec3 deep(int k, float ml) {
  vec3 c = u_c[k];
  for (int i = 0; i < ${WATER_AT.length - 1}; i++) c = mix(c, u_c[k + i + 1], smoothstep(u_at[i], u_at[i + 1], ml));
  return c;
}
float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }
float noise(float x) { float i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(hash(i), hash(i + 1.), f); }
${POUR}
void main() {
  vec2 q = vec2(gl_FragCoord.x / u_view.x, u_view.y - gl_FragCoord.y / u_view.x);
  float m = smoothstep(0., 1., mouth(q, 150.)), t = u_view.w;
  vec2 boil = boiling(q.x, t), lit;
  float line = skin(q.x) - boil.x, back = u_water.x - 3. - lift(q.x + 16.) * .6 + 2.8 * sin(q.x * .016 - t * .5 + 2.) + 1.2 * sin(q.x * .039 + t * .8);
  float aa = .75 / u_view.x;
  vec3 crest = mix(u_c[21], u_c[22], m), over = mix(u_c[19], u_c[20], m);
  vec3 air = mix(u_c[18], over, smoothstep(u_water.x - 230., u_water.x - 4., q.y));
  air = mix(air, mix(over, crest, .42), smoothstep(back - aa, back + aa, q.y));
  vec3 c = air;
  float sd = liquid(q, line, aa, lit);
  if (sd < 1.) {
    float ml = max(0., (q.y - u_water.x - u_water.z) / (u_water.y - u_water.x - 2. * u_water.z)) * u_water.w;
    vec3 w = m <= 0. ? deep(0, ml) : m >= 1. ? deep(9, ml) : mix(deep(0, ml), deep(9, ml), m);
    // shafts: two slow layers leaning the same way, strongest under the surface
    float u = q.x + u_view.z * .55 + (q.y - u_water.x) * .3;
    float f = smoothstep(.52, .78, noise(u * .013 + t * .035)) + .7 * smoothstep(.5, .8, noise(u * .027 - t * .05 + 40.));
    w += crest * f * exp(-ml / 760.) * .13;
    // where the two waters meet they slide past each other in bright threads
    float seam = m * (1. - m) * 4.;
    w += crest * seam * (.05 + .07 * smoothstep(.55, .9, noise(q.y * .05 + q.x * .035 + t * .22)));
    w = stirred(w + crest * exp(-max(0., -sd) / 24.) * .16, q, line, t, crest, boil.y);
    // out of the river: the more of it falls the deeper its colour, so that the words in front of it stay readable
    float dry = 1. - smoothstep(line - 10., line + 6., q.y);
    if (dry > 0.) {
      int k = m < .5 ? 0 : 9;
      w = mix(w, deep(k, 520.) * vec3(.82, 1.04, 1.02), dry * u_boil.z * min(.7, u_pour.w * .0095));
      w = mix(mix(w, crest, .22 * dry), deep(k, 420.), lit.y * dry * .5);
    }
    w = mix(crest, w, smoothstep(3.2 - aa, 3.2 + aa, -sd) * .75 + .25);
    w = mix(w, vec3(.93, 1., .98), lit.x * .7 * dry);
    w = mix(w, u_c[18], smoothstep(u_water.y - 1., u_water.y + 60., q.y));
    c = mix(air, w, 1. - smoothstep(-aa, aa, sd));
  }
  o = vec4(c + grain(gl_FragCoord.xy) / 255., 1.);
}`

/** One plane of the scenery, or its repetition. */
const PLANE_VS = `${HEAD}
layout(location=0) in vec2 a_q;
uniform vec4 u_box;    // CSS px: left, top, width, height
uniform vec4 u_uv;     // u at the left, u across, sway px, its phase
uniform vec2 u_size;   // the target in CSS px
uniform float u_tall;  // heights of its picture: past the first its last row goes on
out vec2 v_uv;
out vec2 v_q;
void main() {
  vec2 q = u_box.xy + a_q * u_box.zw;
  float up = 1. - a_q.y;
  q.x += u_uv.z * up * sqrt(up) * sin(u_uv.w + a_q.x * u_box.z * .012);
  v_q = q;
  v_uv = vec2(u_uv.x + a_q.x * u_uv.y, a_q.y * u_tall);
  gl_Position = vec4(q.x / u_size.x * 2. - 1., 1. - q.y / u_size.y * 2., 0., 1.);
}`
const PLANE_FS = `${HEAD}
uniform sampler2D u_tex;
uniform vec3 u_tint;
uniform vec3 u_wet[2];  // the water's colour at the top and at the bottom of what shows
uniform vec3 u_haze;    // how much of it lies over the plane, and which heights those are
uniform vec4 u_side;   // which water it belongs to (0 river, 1 sea, -1: goes on under both), how softly it ends there, alpha, 1 = never above the waterline
in vec2 v_uv;
in vec2 v_q;
out vec4 o;
${MOUTH}
void main() {
  vec4 c = texture(u_tex, v_uv);
  float m = mouth(v_q, u_side.y);
  // past the middle of the mouth the other water has it
  float here = u_side.x < 0. ? 1. : smoothstep(.42, 1., mix(1. - m, m, u_side.x));
  float wet = mix(1., smoothstep(0., 3., v_q.y - skin(v_q.x) - 2.), u_side.w);
  vec3 far = mix(u_wet[0], u_wet[1], clamp((v_uv.y - u_haze.y) / max(.001, u_haze.z - u_haze.y), 0., 1.));
  o = vec4(mix(c.rgb * u_tint, far * c.a, u_haze.x), c.a) * u_side.z * here * wet;
}`

/** Specks that hang in the water: they make the camera's way visible. */
const MOTES = 64
const MOTE_VS = `${HEAD}
uniform vec4 u_view, u_water;
uniform vec2 u_size;
out float v_a;
float hash(float n) { return fract(sin(n * 78.233) * 43758.5453); }
void main() {
  float i = float(gl_VertexID), near = hash(i + 7.), t = u_view.w;
  float w = u_size.x + 40.;
  float x = mod(hash(i) * w * 3. - u_view.z * (.25 + near * .7) + 14. * sin(t * .13 + i), w) - 20.;
  float y = mod(hash(i + 31.) * 900. + u_water.x * (.3 + near * .6) + t * (1.5 + 3. * near) + 9. * sin(t * .21 + i * 2.), u_size.y);
  v_a = (.1 + .22 * near) * smoothstep(12., 60., y - u_water.x) * (.7 + .3 * sin(t * .7 + i * 5.));
  gl_PointSize = (1.4 + 2.2 * near * near) * u_view.x;
  gl_Position = vec4(x / u_size.x * 2. - 1., 1. - y / u_size.y * 2., 0., 1.);
}`
const MOTE_FS = `${HEAD}
uniform vec3 u_light;
in float v_a;
out vec4 o;
void main() { float a = v_a * smoothstep(.5, .2, length(gl_PointCoord - .5)); o = vec4(u_light, 1.) * a; }`

const SHOW_FS = `${HEAD}
uniform sampler2D u_tex;
uniform vec2 u_size;
out vec4 o;
${DITHER}
void main() { o = vec4(texture(u_tex, gl_FragCoord.xy / u_size).rgb + grain(gl_FragCoord.xy + 17.) / 255., 1.); }`

/** The camera as the shaders want it, CSS px. */
export type Sight = { width: number; height: number; x: number; surface: number; floor: number; pad: number; ink: number; time: number; mouth: number }
export type Plane = { texture: WebGLTexture; box: readonly [number, number, number, number]; /** The box in heights of the picture. */ tall: number; uv: readonly [number, number]; sway: readonly [number, number]; sea: boolean; through: boolean; soft: number; alpha: number; dry: boolean; tint: Rgb; /** The water's colour over it, at the top and the bottom of what shows (`span`, of its height). */ haze: number; water: readonly [Rgb, Rgb]; span: readonly [number, number] }

export function waterPrograms(gl: WebGL2RenderingContext, gridVao: WebGLVertexArrayObject, gridCount: number) {
  const pour = pourPainter(gl)
  const [water, plane, mote, show] = [link(gl, FULL_VS, WATER_FS), link(gl, PLANE_VS, PLANE_FS), link(gl, MOTE_VS, MOTE_FS), link(gl, FULL_VS, SHOW_FS)]
  const bare = gl.createVertexArray()
  const look = (p: Program, s: Sight, ratio: number) => {
    gl.useProgram(p.id)
    gl.uniform4f(p.at('u_view'), ratio, s.height, s.x, s.time)
    gl.uniform4f(p.at('u_water'), s.surface, s.floor, s.pad, s.ink)
  }
  return {
    programs: [water, plane, mote, show, pour.program],
    water(s: Sight, ratio: number, colours: Float32Array, liquid: Liquid) {
      gl.disable(gl.BLEND)
      look(water, s, ratio)
      pour.skin(water, liquid, s.width)
      pour.falling(water, liquid)
      gl.uniform1fv(water.at('u_at'), WATER_AT)
      gl.uniform1f(water.at('u_mouth'), s.mouth)
      gl.uniform3fv(water.at('u_c'), colours)
      gl.bindVertexArray(bare)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      gl.enable(gl.BLEND)
    },
    planes(s: Sight, ratio: number, all: readonly Plane[], liquid: Liquid) {
      if (!all.length) return
      look(plane, s, ratio)
      pour.skin(plane, liquid, s.width)
      gl.uniform1f(plane.at('u_mouth'), s.mouth)
      gl.uniform2f(plane.at('u_size'), s.width, s.height)
      gl.bindVertexArray(gridVao)
      for (const p of all) {
        gl.bindTexture(gl.TEXTURE_2D, p.texture)
        gl.uniform4f(plane.at('u_box'), ...p.box)
        gl.uniform1f(plane.at('u_tall'), p.tall)
        gl.uniform4f(plane.at('u_uv'), ...p.uv, ...p.sway)
        gl.uniform4f(plane.at('u_side'), p.through ? -1 : p.sea ? 1 : 0, p.soft, p.alpha, p.dry ? 0 : 1)
        gl.uniform3f(plane.at('u_tint'), ...p.tint)
        gl.uniform3fv(plane.at('u_wet'), [...p.water[0], ...p.water[1]])
        gl.uniform3f(plane.at('u_haze'), p.haze, ...p.span)
        gl.drawArrays(gl.TRIANGLES, 0, gridCount)
      }
    },
    motes(s: Sight, ratio: number, light: Rgb) {
      look(mote, s, ratio)
      gl.uniform2f(mote.at('u_size'), s.width, s.height)
      gl.uniform3f(mote.at('u_light'), ...light)
      gl.bindVertexArray(bare)
      gl.drawArrays(gl.POINTS, 0, MOTES)
    },
    air: (s: Sight, ratio: number, light: Rgb, liquid: Liquid) => pour.air(liquid, bare, s, ratio, light),
    /** The picture behind the fish, over the whole canvas. */
    show(texture: WebGLTexture, width: number, height: number) {
      gl.disable(gl.BLEND)
      gl.useProgram(show.id)
      gl.bindTexture(gl.TEXTURE_2D, texture)
      gl.uniform2f(show.at('u_size'), width, height)
      gl.bindVertexArray(bare)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      gl.enable(gl.BLEND)
    },
    close() {
      for (const p of [water, plane, mote, show, pour.program]) gl.deleteProgram(p.id)
      gl.deleteVertexArray(bare)
    },
  }
}

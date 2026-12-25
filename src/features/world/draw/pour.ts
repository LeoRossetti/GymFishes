// The liquid for the graphics card: the skin of the river, what falls into it, and the white water where it goes in.
// Its numbers come from liquid.ts, and the stream falls by the same `FALL` as there.
import { AIR, COLUMNS, DROPS, FALL, STRANDS, type Liquid } from '../liquid'
import { link, type Program, type Rgb } from './gl'

/** How high the skin stands over its rest, column by column with a round line through them. `u_dx`: px between two, 0 while the river is flat. */
export const SKIN = `
uniform float u_h[${COLUMNS + 1}];
uniform float u_dx;
float lift(float x) {
  if (u_dx <= 0.) return 0.;
  float i = clamp(x / u_dx, 0., ${COLUMNS}. - .001);
  int k = int(i);
  float f = i - float(k), a = u_h[max(0, k - 1)], b = u_h[k], c = u_h[k + 1], d = u_h[min(${COLUMNS}, k + 2)];
  return b + .5 * f * (c - a + f * (2. * a - 5. * b + 4. * c - d + f * (3. * (b - c) + d - a)));
}`

/** Needs `noise`. */
export const POUR = `
uniform vec4 u_pour;           // x, seconds since the lip opened, seconds it runs, half its width there
uniform vec4 u_jet[${STRANDS}];         // its strands: x from the middle, seconds late, seconds it runs, half its width
uniform int u_jets;
uniform float u_slim;          // how much it narrows as it speeds up
uniform vec3 u_boil;           // where it goes in: px it boils up, px the jet reaches down, 0..1
uniform vec4 u_drop[${DROPS}];       // x, y, r, px it is drawn out behind itself (below 0: it is on its way up)
uniform int u_drops;
uniform vec3 u_pulse;          // x, seconds, strength of the light that runs out from the hit
float egg(vec2 p, float r1, float r2, float h) {
  p.x = abs(p.x);
  float b = (r1 - r2) / h, a = sqrt(max(0., 1. - b * b)), k = dot(p, vec2(-b, a));
  if (k < 0.) return length(p) - r1;
  if (k > a * h) return length(p - vec2(0., h)) - r2;
  return dot(p, vec2(a, b)) - r1;
}
float melt(float a, float b, float k) { float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }

// where it goes in the skin boils up. x: how high, y: how white
vec2 boiling(float x, float t) {
  if (u_boil.z <= .01) return vec2(0.);
  float mid = x - u_pour.x, on = exp(-mid * mid / (u_pour.w * u_pour.w * .75));
  return vec2(u_boil.x * on * (.25 + .62 * noise(x * .1 + t * 6.) + .38 * noise(x * .21 - t * 10. + 9.)), on * u_boil.z);
}

// px from the nearest water, below 0 inside it: the river and all that falls melt into one. lit: the gleam on it, and its shaded side
float liquid(vec2 q, float line, float aa, out vec2 lit) {
  float sd = line - q.y;
  lit = vec2(0.);
  if (q.y > line + 50.) return sd;
  for (int i = 0; i < u_drops; i++) {
    vec4 d = u_drop[i];
    vec2 p = vec2(q.x - d.x, (d.y - q.y) * (d.w < 0. ? -1. : 1.));
    if (abs(p.x) < d.z + 18.) sd = melt(sd, egg(p, d.z, d.z * .5, max(abs(d.w), d.z * .5 + .5)), min(15., d.z * 1.3));
  }
  if (u_pour.z <= 0. || abs(q.x - u_pour.x) > u_pour.w * 1.12 + 26.) return sd;
  // how long ago this bit of it left the lip: every bend and every end falls with the water
  float fell = max(0., q.y + ${FALL.lip}.), v = sqrt(${FALL.start ** 2}. + ${2 * FALL.g}. * fell), gone = u_pour.y - (v - ${FALL.start}.) / ${FALL.g}., slim = pow(${FALL.start}. / v, u_slim);
  float all = 1e3, front = 1e3;
  for (int i = 0; i < u_jets; i++) {
    vec4 j = u_jet[i];
    float e = gone - j.y, s = float(i) * 1.7, past = max(0., max(-e, e - j.z)) * v;
    e = clamp(e, 0., j.z);
    float wide = j.w * slim * (1. + .11 * sin(e * 23. + s) + .06 * sin(e * 41. + s * 2.3));
    // running dry it necks into beads, and its end is as round as its start
    float left = j.z - e, thin = 1. - smoothstep(.02, .17, left);
    wide *= mix(1., .36, thin) * (1. + thin * .34 * sin(left * 78. + s));
    wide *= sqrt(1. - pow(1. - min(1., left * v / (wide * 1.6 + 1.)), 2.));
    float nose = 1. - min(1., e * v / (wide * 1.3 + .001));
    wide *= sqrt(max(0., 1. - nose * nose));
    float at = q.x - u_pour.x - j.x * mix(slim, 1., .22) - (3.4 * sin(e * 10. + s) + 1.1 * sin(e * 23. + s)) * min(1., fell / 160.);
    float one = past > 0. ? length(vec2(max(0., abs(at) - wide), past)) : abs(at) - wide;
    if (past <= 0. && one < front) {
      front = one;
      lit = vec2((1. - smoothstep(-aa, aa, abs(at + wide * .42) - wide * .13)) * smoothstep(-.35, .1, sin(e * 31. + s * 3.)), smoothstep(-aa, aa, at - wide * (.4 + .18 * sin(e * 27. + s))));
    }
    all = melt(all, one, 10.);
  }
  return melt(sd, all, 17.);
}

// under the skin the jet goes on as a cone of white water with streaks that run down it, and light runs out from the hit
vec3 stirred(vec3 w, vec2 q, float line, float t, vec3 crest, float white) {
  if (u_boil.y > 1.) {
    float mid = q.x - u_pour.x, under = max(0., q.y - line), wide = u_pour.w * .5 + under * .3;
    float streak = noise(mid / (wide + 1.) * 6. + 20.) * noise(under * .035 - t * 7. + mid * .04);
    w += crest * u_boil.z * exp(-mid * mid / (wide * wide)) * (1. - smoothstep(.3, 1., under / u_boil.y)) * (.12 + .5 * streak);
    float lace = noise(q.x * .17 + under * .13 - t * 5.) * noise(q.x * .09 - under * .21 + t * 6. + 30.);
    w = mix(w, vec3(.9, 1., .97), white * (1. - smoothstep(0., 9. + u_boil.x * 1.7, under)) * smoothstep(.12, .34, lace) * .8);
  }
  if (u_pulse.z <= 0.) return w;
  float ran = length(q - vec2(u_pulse.x, u_water.x)) - u_pulse.y * 520.;
  return w + crest * u_pulse.z * .17 * exp(-ran * ran / 1500.) * exp(-u_pulse.y * 1.5);
}`

/** All bubbles in one draw: a rim, a little of the light, and a gleam. */
const AIR_VS = `#version 300 es
precision highp float;
uniform float u_ratio;
uniform vec2 u_size;
uniform vec4 u_air[${AIR}];  // x, y, r, how plain
out float v_a;
out float v_r;
void main() {
  vec4 b = u_air[gl_VertexID];
  v_a = b.w;
  v_r = b.z * u_ratio;
  gl_PointSize = 2. * v_r + 2.;
  gl_Position = vec4(b.x / u_size.x * 2. - 1., 1. - b.y / u_size.y * 2., 0., 1.);
}`
const AIR_FS = `#version 300 es
precision highp float;
uniform vec3 u_light;
in float v_a;
in float v_r;
out vec4 o;
void main() {
  vec2 p = (gl_PointCoord - .5) * (2. * v_r + 2.);
  float d = length(p) - v_r, body = 1. - smoothstep(-1., .5, d);
  float rim = body * smoothstep(-v_r * .5, -1., d), gleam = 1. - smoothstep(-.8, .8, length(p + v_r * vec2(.34, .36)) - v_r * .2);
  o = vec4(mix(u_light, vec3(1.), gleam * .8), 1.) * v_a * max(body * .2 + rim * .55, gleam * .95);
}`

export function pourPainter(gl: WebGL2RenderingContext) {
  const bubble = link(gl, AIR_VS, AIR_FS)
  return {
    program: bubble,
    /** The skin, for every program that asks where the water begins. */
    skin(p: Program, liquid: Liquid, width: number) {
      gl.uniform1f(p.at('u_dx'), liquid.still ? 0 : width / COLUMNS)
      if (!liquid.still) gl.uniform1fv(p.at('u_h'), liquid.skin)
    },
    /** What falls in, for the water's own program. */
    falling(p: Program, { still, stream, strands, boil, pulse, drops }: Liquid) {
      const { count, data } = drops()
      gl.uniform4f(p.at('u_pour'), stream.x, stream.age, still ? 0 : stream.long, stream.wide)
      gl.uniform1i(p.at('u_drops'), count)
      gl.uniform3f(p.at('u_boil'), boil.up, boil.deep, boil.on)
      gl.uniform3f(p.at('u_pulse'), pulse.x, pulse.age, still || pulse.age > 3 ? 0 : pulse.k)
      if (still) return
      gl.uniform4fv(p.at('u_jet'), strands)
      gl.uniform1i(p.at('u_jets'), stream.strands)
      gl.uniform1f(p.at('u_slim'), stream.slim)
      gl.uniform4fv(p.at('u_drop'), data)
    },
    /** `bare`: a vertex array with nothing in it. */
    air(liquid: Liquid, bare: WebGLVertexArrayObject, { width, height }: { width: number; height: number }, ratio: number, light: Rgb) {
      const { count, data } = liquid.air()
      if (!count) return
      gl.useProgram(bubble.id)
      gl.uniform1f(bubble.at('u_ratio'), ratio)
      gl.uniform2f(bubble.at('u_size'), width, height)
      gl.uniform4fv(bubble.at('u_air'), data)
      gl.uniform3f(bubble.at('u_light'), ...light)
      gl.bindVertexArray(bare)
      gl.drawArrays(gl.POINTS, 0, count)
    },
  }
}

// The three little programs: the inflated skin (and its dark hull, the outline that appears as the fish turns), a fin
// sheet hinged on the body, and an eye. Each takes its numbers in one array, `u_b`, so a part costs one upload.
// Everywhere u_b[0] = still point on the canvas (px), px per art unit, the spine's height; u_b[1].xy = canvas size.
import { ART_W, CAMERA, COLS } from '../swim/spine'

const HEAD = `#version 300 es
precision highp float;`
const CLIP = `
vec4 clip(vec2 p) {
  vec2 px = u_b[0].xy + p * u_b[0].z;
  return vec4(px.x / u_b[1].x * 2. - 1., 1. - px.y / u_b[1].y * 2., 0., 1.);
}`

/** Haze is the water that is really behind the animal: it thins it out, and nothing of it shows through itself. */
const HAZE = `
uniform sampler2D u_back;
vec3 hazed(vec3 c, float a) {
  return u_b[2].a > 0. ? mix(c, texture(u_back, gl_FragCoord.xy / u_b[1].xy).rgb * u_b[2].x * a, u_b[2].a) : c;
}`

export const SKIN_B = 10
export const FIN_B = 7
export const EYE_B = 7

export const SKIN_VS = `${HEAD}
layout(location=0) in vec4 a_at;   // column, art y, distance off the middle plane, flank
layout(location=1) in vec4 a_on;   // rim it hangs from, height on the body, 2 + the angle that leads inside from the edge (0 none), fin
uniform vec4 u_col[${(COLS + 1) * 2}];
uniform highp vec4 u_b[${SKIN_B}];
#define u_sheet u_b[1].zw            // texture size in art units
                                     // u_b[2] how light the water behind it is painted over it (x), and how much of that (a) (fragment)
#define u_sweep u_b[2].y             // the tail fin bent back by a turn
#define u_roll u_b[3].xy             // cos, sin
#define u_cam u_b[3].zw              // drop, growth per art unit of depth
#define u_fin u_b[4]                 // how much soft fins float, their phase; dorsal and anal leaning (tan, back is +)
#define u_tail u_b[5]                // where the tail begins, 1 / its length, how much its edge curls, the beat's phase there
#define u_head u_b[6]                // gill edge, snout, breath (art units), trail
#define u_puff u_b[7]                // how much, where, how wide; how flat the folded fins lie
#define u_soft u_b[8].xy            // hems trailing a turn (sideways), the tail fan closed
#define u_blunt u_b[8].zw            // a flat face: how many art units of it are nearly head-on (0: none), the mouth's height
#define u_jaw u_b[9]                 // the jaw, a patch of the head: hinge, angle, 1 (0 for the skin itself); a hat: how deep, -1
uniform vec2 u_patch;                // where the patch's pixels are, from their place in the drawing
uniform float u_hull;
out vec2 v_uv;
out float v_shade;
out float v_show;
out float v_calm;
out float v_plain;
${CLIP}
void main() {
  float u = a_at.x * ${(ART_W / COLS).toFixed(6)}, v = a_at.y, side = a_at.w, fin = a_on.w, axis = u_b[0].w;
  vec2 drawn = vec2(u, v);
  if (u_jaw.w > 0.) {
    vec2 q = drawn - u_jaw.xy;
    float cj = cos(u_jaw.z), sj = sin(u_jaw.z);
    u = u_jaw.x + q.x * cj - q.y * sj;
    v = u_jaw.y + q.x * sj + q.y * cj;
  }
  // the columns ahead of the snout have no body: they stay folded on its tip
  if (fin == 0.) u = min(u, u_head.y);
  float at_ = clamp(u * ${(COLS / ART_W).toFixed(6)}, 0., ${COLS.toFixed(1)});
  int c = min(int(at_ + .001), ${COLS - 1});
  float f = at_ - float(c);
  vec4 at = mix(u_col[c * 2], u_col[c * 2 + 2], f), dir = mix(u_col[c * 2 + 1], u_col[c * 2 + 3], f);
  // turned away or leaning, the drawn outline would smear over the back: the skin steps inside it and the hull takes over
  float leant = smoothstep(.04, .16, abs(u_roll.y)), turn = max(leant, smoothstep(.12, .5, abs(dir.y)));
  float inset = 1.7 * turn * step(.001, a_on.z);
  vec2 from = drawn - inset * (fin == 0. ? vec2(abs(a_on.y) * sin(a_on.z - 2.), a_on.y * cos(a_on.z - 2.)) : -1.15 * vec2(sin(a_on.z - 2.), fin * cos(a_on.z - 2.)));
  // and the tip of the snout, all outline, borrows the skin just behind it
  from.x = fin == 0. ? mix(from.x, min(from.x, u_head.y - 4.), smoothstep(.3, .65, abs(dir.y))) : mix(from.x, min(from.x, u_head.y - 1.6), smoothstep(.8, .97, abs(dir.y)));
  v_uv = (from + u_patch * step(.001, u_jaw.w)) / u_sheet;
  // the few columns of a flat face become most of a front view: there the skin is calm, but for the mouth
  float face = step(.001, u_blunt.x) * smoothstep(.25, .6, abs(dir.y)) * smoothstep(u_head.y - max(.01, u_blunt.x), u_head.y - u_blunt.x * .6, drawn.x);
  // the outline ahead of the snout would run down the middle of the face, or from behind stand on the head like a thorn:
  // it goes (below 0), the hull draws the rim there
  v_calm = fin == 0. ? face * smoothstep(2.6, 5., u_blunt.y - drawn.y) : -max(smoothstep(.25, .5, dir.y), smoothstep(.7, .9, -dir.y)) * smoothstep(u_head.y - 9., u_head.y - 5., drawn.x);
  // under the mouth, where chin, belly and spots all crowd into those columns, it is the belly's one colour
  v_plain = fin == 0. && u_jaw.w == 0. ? min(1., face * 2.5) * smoothstep(.6, 3., drawn.y - u_blunt.y) : 0.;
  // the jaw has no skin beside it to borrow
  if (u_jaw.w > 0.) v_calm = min(v_calm, 0.);
  v_uv.x -= max(0., v_calm) * max(0., from.x - (u_head.y - u_blunt.x)) / u_sheet.x;
  float turned = dir.y;
  // edge-on, a fin is a dark line: the two sides of its hull zigzag across it so that no water shows between them
  v_show = fin == 0. ? max(leant * smoothstep(.5, .9, abs(a_on.y)), smoothstep(.1, .3, abs(turned))) : smoothstep(.93, .995, abs(turned));
  float hull = u_hull * (fin == 0. || (int(a_at.x + .5) & 1) == 1 ? 1. : -1.);

  // a fish that fills itself with water: the skin and the base of the fins move out together
  float bump = exp(-pow((u - u_puff.y) / u_puff.z, 2.)) * u_puff.x;
  float base = a_on.x + (a_on.x - axis) * bump;
  float off = a_at.z * (1. + bump * 1.6) * (u_jaw.w < 0. ? u_jaw.z : 1.);
  // how far along the tail this is, 0 where it begins
  float t = clamp((u_tail.x - u) * u_tail.y, 0., 1.2);
  float du = fin == 0. ? u_hull * turn * smoothstep(u_head.y - 5., u_head.y, drawn.x) : 0., sheet = 0.;
  if (fin == 0. || u_jaw.w > 0.) {
    v += (v - axis) * bump;
    // breathing: the throat sinks a little, the gill cover lifts after it
    v += u_head.z * max(0., a_on.y) * smoothstep(u_head.x - 6., u_head.y, u);
    off *= 1. + u_head.z * .12 * exp(-pow((u - u_head.x) / 9., 2.));
  } else {
    // soft fins: the further from the body, the later and the wider they follow; folded, they lie back along it
    // spines that stick out of a flat face lie down as it turns to us, or they would run down its middle
    float d = (v - a_on.x) * (1. - face), far = abs(d);
    float w = min(far / 24., 1.3) * u_fin.x;
    float p = u_fin.y + u * .07 - far * .06;
    float lean = fin < 0. ? u_fin.z : u_fin.w;
    v = base + d * (1. - u_puff.w) + w * cos(p * .8) * 1.2;
    du = -far * (lean + u_head.w) + w * sin(p) * 3.;
    sheet = w * sin(p + .8) * 5. + u_soft.x * far * far * .007 * (1. - min(t, 1.));
  }
  // the tail is cloth on the end of the stalk: its edge curls after it, the lobes a moment later and not together
  if (t > 0.) {
    float lobe = (v - axis) / 30.;
    float lag = t * 1.7 + abs(lobe) * .8 + lobe * .3;
    float q = u_tail.w + lag;
    float curl = u_tail.z * t * t;
    sheet -= curl * sin(q) * 11.;
    du += curl * abs(lobe) * cos(q) * 7.;
    v -= (v - axis) * u_tail.z * t * .09 * (1. - cos(2. * q)) * .5;
    float r = u_fin.y - lag * 1.5;
    float soft = u_fin.x * t * t;
    v += soft * sin(r) * 4.5;
    du += soft * sin(r + 1.4) * 2.5;
    // the water holds it back as it comes round, the tips most, and least in side view, where that would only narrow it
    float held = u_sweep * (.25 + .75 * abs(dir.y));
    sheet += soft * cos(r) * 5. + held * t * (t * 10. + abs(lobe) * 14.);
    v -= (v - axis) * u_soft.y * t;
    // how far the cloth itself is turned here, so that its folds get their line and their shade
    float slope = -u_tail.y * (-11. * u_tail.z * (2. * t * sin(q) + 1.7 * t * t * cos(q)) + 5. * u_fin.x * (2. * t * cos(r) + 2.55 * t * t * sin(r)) + held * (20. * t + 14. * abs(lobe)));
    float flat_ = inversesqrt(1. + slope * slope);
    turned = (dir.y + slope * dir.x) * flat_;
    v_show = smoothstep(.88, .98, abs(turned));
    // the zigzag of its hull goes across the cloth, not across the stalk: a lobe seen edge-on is never less than a line
    du += side * hull * slope * flat_;
  }

  // what cloth swings sideways is seen from as high up as the wave of the body, or from the side it would not show
  v += ${CAMERA.wave.toFixed(2)} * sheet * dir.x;
  v += (u_jaw.w < 0. ? a_on.x : a_on.y) * u_hull * turn * step(.001, a_on.z);
  off += side * hull;
  vec3 T = vec3(dir.x * dir.z, dir.w, dir.y * dir.z);
  vec3 U = vec3(-dir.x * dir.w, dir.z, -dir.y * dir.w);
  vec3 N = vec3(-dir.y, 0., dir.x);
  float up = (axis - v) * u_roll.x + (off + sheet) * u_roll.y;
  float out_ = (off + sheet) * u_roll.x - (axis - v) * u_roll.y;
  vec3 p = at.xyz + T * du + U * up + N * out_;
  // the flank's own bulge does not count as depth, so that the resting fish is exactly the drawing
  float z = at.z + T.z * du + N.z * sheet;
  float near = 1. + u_cam.y * z;
  // the light comes from the left: what turns away from it darkens, least along the back and the belly line, which stay
  // in view; and what is far behind is dimmer than what crosses in front of it. Within our three quarters, the drawing
  float aside = smoothstep(.35, .95, abs(turned));
  float ridge = a_on.y * a_on.y;
  v_shade = aside * (.18 - .1 * ridge - .07 * side * turned * (1. - ridge)) + .18 * smoothstep(38., 100., -p.z);
  gl_Position = clip(vec2(p.x * near, -p.y * near + u_cam.x * z));
}`

/** Skin and fins alike. */
export const skinFs = (size: number) => `${HEAD}
uniform sampler2D u_tex;
uniform highp vec4 u_b[${size}];
uniform vec4 u_line;    // the hull's colour; a = 0 paints the skin
uniform vec3 u_plain;   // the belly's
in vec2 v_uv;
in float v_shade;
in float v_show;
in float v_calm;
in float v_plain;
out vec4 o;
${HAZE}
void main() {
  vec4 c = texture(u_tex, v_uv, -.6 + 5. * max(0., v_calm)) * min(1., 1. + v_calm);
  c = mix(c, vec4(u_plain, 1.), v_plain);
  if (u_line.a > 0.) c = vec4(u_line.rgb, 1.) * c.a * v_show;
  else c.rgb *= 1. - v_shade;
  o = vec4(hazed(c.rgb, c.a), c.a);
}`

export const FIN_VS = `${HEAD}
layout(location=0) in vec2 a_q;
uniform highp vec4 u_b[${FIN_B}];
#define u_sheet u_b[1].zw
#define u_box u_b[3]                 // the fin's box in the drawing
#define u_hinge u_b[4]               // from the pivot to the box's corner; direction of the fin's middle
#define u_pose u_b[5]                // turn in the plane, opening off the body, ripple, its phase
uniform vec4 u_j[2];                 // on the screen: the joint, one art unit forward; one down, one outward
out vec2 v_uv;
out float v_shade;
out float v_show;
out float v_calm;
out float v_plain;
${CLIP}
void main() {
  vec2 p = u_hinge.xy + a_q * u_box.zw, ax = u_hinge.zw, ac = vec2(-ax.y, ax.x);
  float along = dot(p, ax), across = dot(p, ac);
  float open = u_pose.y + u_pose.z * min(abs(along) / 18., 1.4) * sin(u_pose.w - along * .1 + across * .05);
  vec2 flat_ = ax * along * cos(open) + ac * across;
  float cs = cos(u_pose.x), sn = sin(u_pose.x);
  flat_ = vec2(flat_.x * cs - flat_.y * sn, flat_.x * sn + flat_.y * cs);
  gl_Position = clip(u_j[0].xy + u_j[0].zw * flat_.x + u_j[1].xy * flat_.y + u_j[1].zw * along * sin(open));
  v_uv = (u_b[6].xy + a_q * u_box.zw) / u_sheet;
  v_shade = u_b[6].z;
  v_calm = u_b[6].w;
  v_show = v_plain = 0.;
}`

export const EYE_VS = `${HEAD}
layout(location=0) in vec2 a_q;
uniform highp vec4 u_b[${EYE_B}];
out vec2 v_q;
${CLIP}
void main() {
  v_q = (a_q * 2. - 1.) * 1.2;
  gl_Position = clip(u_b[3].xy + u_b[3].zw * v_q.x + u_b[4].xy * v_q.y);
}`

/** The shared eye of Fish.tsx: white, pupil at +0.2 r, a glint. */
export const EYE_FS = `${HEAD}
uniform highp vec4 u_b[${EYE_B}];
#define u_gaze u_b[4].zw             // moves the pupil
#define u_lid u_b[5]                 // the skin over the eye, closing in from all round by a
#define u_bubble u_b[6]              // instead of an eye, in this colour: a = 1 an air bubble, 2 a ring, 3 a crumb; then u_lid is its alpha and a ring's width
uniform vec3 u_white, u_pupil;
in vec2 v_q;
out vec4 o;
${HAZE}
float disc(vec2 at, float r) {
  float d = length(v_q - at) - r, w = fwidth(d);
  return clamp(.5 - d / w, 0., 1.);
}
void main() {
  float a = disc(vec2(0.), 1.);
  if (u_bubble.a > 0.) {
    float ring = a - disc(vec2(0.), 1. - u_lid.y);
    float shape = u_bubble.a < 1.5 ? max(ring * .85, max(a * .16, disc(vec2(-.3, -.32), .2))) : u_bubble.a < 2.5 ? ring : a;
    o = vec4(u_bubble.rgb, 1.) * shape * u_lid.x;
    return;
  }
  vec3 c = mix(u_white, u_pupil, disc(vec2(.2, 0.) + u_gaze, .58));
  c = mix(c, u_white, disc(vec2(.45, -.35) + u_gaze * .6, .18));
  if (u_lid.a > .02) c = mix(u_lid.rgb, c, disc(vec2(.05, .0), 1.1 * (1. - u_lid.a)) * step(u_lid.a, .97));
  o = vec4(hazed(c * a, a), a);
}`

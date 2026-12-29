// Maker AIR: what floats in the air of the big worlds. Vents (steam, geyser, sparks, snow drift, dust), one weather layer
// that wraps round the camera, and breath puffs. Instanced quads, all motion solved in the vertex shader.
// Calls: vents 1, weather 1, breath 1. No allocation after build. Hidden in fly mode (no instances = no call).
import * as THREE from '../../vendor/three.module.js';
import { WORLD, VENTS, ISLANDS, K, TAU, clamp, mulberry32, groundY, poolAt } from '../layout.js';
import { ATMOS_GLSL, atmosUniforms } from '../atmos.js';

const SCALE = [0.35, 0.65, 1, 1.25];             // particle count by tier
const WRAP = 288;                                 // shared multiple of the weather box sizes 36 and 72 (and 16)
const SLOTS = 24, PER = 4;                        // breath ring: puffs, sprites per puff
const GRID = 8;                                   // ground samples per side under a drifting vent
// shapes in the fragment shader
const PUFF = 0, DOT = 1, SHEET = 2, FLAKE = 3, ASH = 4, GLINT = 5, SEED = 6;
const VENT_KIND = { steam: 0, geyser: 1, ember: 2, snowdrift: 3, dust: 4 };
const VENT_N = [18, 70, 40, 40, 60];              // particles per vent at tier 2
const VENT_MAX = 1400;                            // quads, however many vents a world brings
// weather per world: [kind, count at tier 2]. 0 gold mote, 1 tumbling seed, 2 ash, 3 rising spark, 4 snow, 5 near big flake, 6 glitter
const WEATHER = {
  redrock: [[0, 520], [1, 26]],
  ember: [[2, 430], [3, 150]],
  frost: [[4, 720], [5, 22], [6, 150]],
};
const HEAD = { longneck: [9, 5.5, 2], flyer: [0.3, 1.2, 0.9], runner: [0.5, 0.7, 0.55], horn: [0.3, 2.4, 1.4], plate: [-0.2, 2.6, 0.9], rex: [1.2, 2.8, 1.7], spino: [1, 3.2, 1.5], raptor: [0.4, 0.9, 0.7] }; // fallback: [head above chest, ahead of chest, puff size]

const COMMON = /* glsl */`
uniform float uT, uPx, uCalm, uAspect;
uniform vec3 uWind, uSunDir, uSunCol, uSkyTop, uSkyHor;
uniform float uNight, uDusk;
out vec2 vUv; out vec4 vCol; flat out float vShape; flat out float vSeed; flat out float vAdd;
${ATMOS_GLSL}
const vec4 GONE = vec4(2., 2., 2., 1.);
float h11(float p){ p = fract(p * .1031); p *= p + 33.33; p *= p + p; return fract(p); }
mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
// the aim view stays clear: what is close to the lens AND close to the middle of the picture goes away
float clearView(vec4 clip, float dist){
  float m = length(clip.xy / max(clip.w, .001) * vec2(uAspect, 1.));
  return mix(1., smoothstep(.06, .42, m), 1. - smoothstep(9., 22., dist));
}
void finish(vec3 col, float a, float add, vec3 wp){
  vec3 c = add > .5 ? col * atmosFade(wp, cameraPosition) : applyAtmos(col, wp, cameraPosition);
  vCol = vec4(c, a); vAdd = add;
}
vec3 skyLight(){ return mix(uSkyHor, uSkyTop, .45); }
`;

const VENT_VS = /* glsl */`
in vec4 iPos; // vent x, y, z, kind
in vec4 iRnd; // own seeds
in vec3 iVent; // size r, vent seed, row in the ground table (-1 none)
uniform highp sampler2D uGround; uniform float uEmber;
${COMMON}
float ground(vec2 off, float half_, float row){ // bilinear look-up of the ground round the vent
  vec2 g = clamp((off / half_ * .5 + .5) * ${(GRID - 1).toFixed(1)}, 0., ${(GRID - 1.001).toFixed(3)});
  ivec2 i = ivec2(g); vec2 f = fract(g); int y = i.y + int(row) * ${GRID};
  float a = texelFetch(uGround, ivec2(i.x, y), 0).r, b = texelFetch(uGround, ivec2(i.x + 1, y), 0).r;
  float c = texelFetch(uGround, ivec2(i.x, y + 1), 0).r, d = texelFetch(uGround, ivec2(i.x + 1, y + 1), 0).r;
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}
void main(){
  float kind = iPos.w, r = iVent.x, vs = iVent.y;
  vec3 base = iPos.xyz, p = base; vec2 c = position.xy; vUv = c; vSeed = iRnd.w;
  float a = 0., add = 0., size = 1., shape = ${PUFF}., spin = 0.; vec3 col = vec3(0.);
  float ws = length(uWind.xz); vec2 wd = ws > .01 ? uWind.xz / ws : vec2(1., 0.);
  float back = pow(max(dot(normalize(base - cameraPosition), uSunDir), 0.), 4.); // lit from behind: the rim glows
  vec3 sun = mix(uSunCol, vec3(dot(uSunCol, vec3(.3, .55, .15))), .5); // steam and snow stay white under a gold sun
  vec3 steamLight = skyLight() * .55 + sun * (.16 + .2 * back) + .03;
  bool quiet = kind > .5 && kind < 1.5 && iRnd.z < .14; // a geyser breathes a little between bursts
  if (kind < .5 || quiet) { // steam
    float life = 5.5 + 2. * iRnd.x, n = fract(uT * mix(1., .7, uCalm) / life + iRnd.y), t = n * life;
    float H = (2.5 + r * 1.7) * (quiet ? .5 : 1.);
    float an = iRnd.z * 6.283 + vs * 9.;
    p.xz += vec2(cos(an), sin(an)) * r * (.12 + .3 * n) * sqrt(iRnd.w);
    p.y += H * (1. - (1. - n) * (1. - n)) + .2;
    p.xz += uWind.xz * t * n * .55 + vec2(sin(t * 1.1 + an), cos(t * .9 + an)) * .25 * n;
    size = (.3 + r * .22) + (.6 + r * .55) * n;
    a = smoothstep(0., .12, n) * pow(1. - n, 1.3) * .46;
    col = steamLight * vec3(1.02, 1., .98);
    col += uEmber * vec3(1.5, .42, .08) * pow(1. - n, 3.) * (.75 - .25 * c.y); // the glow of the ground from below
    spin = an + t * (iRnd.w - .5) * .5;
  } else if (kind < 1.5) { // geyser: quiet, then a tall burst every 14..25 s
    float per = 14. + 11. * h11(vs * 17.3 + 1.), tc = mod(uT + h11(vs * 5.1) * per, per);
    float life = 2.1 + 1.6 * iRnd.x, t = tc - iRnd.y * 2.4;
    if (t < 0. || t > life) { gl_Position = GONE; return; }
    float n = t / life, H = (7. + r * 3.) * mix(1., .65, uCalm) * (.55 + .45 * iRnd.w) * smoothstep(0., .25, iRnd.y * 2.4 + .1);
    float an = iRnd.z * 39. + vs, up = (1. - exp(-2.6 * t)) / (1. - exp(-2.6 * life));
    p.y += H * up - H * .42 * n * n * n + .2;
    p.xz += vec2(cos(an), sin(an)) * (.1 + r * .1 + (.35 + r * .35) * n * n * (1. + iRnd.w)) + uWind.xz * t * n * .7;
    size = .25 + r * .12 + (.8 + r * .5) * n;
    a = smoothstep(0., .08, t) * (1. - n * n) * .6;
    col = steamLight * 1.12 + uEmber * vec3(1.2, .35, .06) * pow(1. - n, 3.);
    spin = an + t * (iRnd.x - .5);
  } else if (kind < 2.5) { // rising sparks
    float life = 2.6 + 2.6 * iRnd.x, n = fract(uT * mix(1., .6, uCalm) / life + iRnd.y), t = n * life;
    float an = iRnd.z * 6.283 + vs;
    p.xz += vec2(cos(an), sin(an)) * r * .6 * sqrt(iRnd.w) + uWind.xz * t * n * .6;
    p.xz += vec2(sin(t * 2.3 + an * 3.), cos(t * 1.9 + an * 5.)) * (.15 + .55 * n);
    p.y += n * (3. + r * 2.2) * (.5 + iRnd.w) + .15;
    size = .06 + .09 * iRnd.z * iRnd.z; shape = ${DOT}.; add = 1.;
    a = smoothstep(0., .06, n) * (1. - n) * (.65 + .35 * sin(uT * 13. + iRnd.w * 60.));
    col = mix(vec3(3.4, 1.5, .3), vec3(2.2, .35, .05), n);
  } else if (kind < 3.5) { // thin sheets of blown snow hugging the ground
    float run = r * 2.8, speed = (2.2 + ws * 1.6 + 1.8 * iRnd.x) * mix(1., .6, uCalm);
    float n = fract(uT * speed / run + iRnd.y);
    vec2 off = wd * (n - .5) * run + vec2(-wd.y, wd.x) * ((iRnd.z - .5) * r * 1.8 + sin(n * 7. + iRnd.w * 20.) * .5);
    float gy = ground(off, r * 1.8, iVent.z); if (gy < -500.) { gl_Position = GONE; return; }
    bool mote = iRnd.w > .6;
    p = vec3(base.x + off.x, gy + (mote ? .1 + 1.1 * fract(iRnd.w * 7.) * n : .12 + .22 * fract(iRnd.x * 9.)), base.z + off.y);
    a = smoothstep(0., .2, n) * (1. - smoothstep(.7, 1., n));
    col = skyLight() * .7 + sun * (.22 + .3 * back) + .04;
    if (mote) { size = .035 + .03 * iRnd.z; shape = ${FLAKE}.; a *= .85; }
    else {
      vec3 ax = vec3(wd.x, (ground(off + wd, r * 1.8, iVent.z) - gy) * .8, wd.y); ax = normalize(ax);
      vec3 sd = normalize(cross(ax, cameraPosition - p));
      vec3 wp = p + ax * c.x * (1.2 + 1.6 * iRnd.z) + sd * c.y * (.24 + .3 * iRnd.x);
      float dist = length(wp - cameraPosition); shape = ${SHEET}.; vShape = shape;
      gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.);
      finish(col, a * .42 * smoothstep(2.5, 9., dist) * clearView(gl_Position, dist), 0., wp); return;
    }
  } else { // low golden dust swirls: two slow whirls per vent
    float tw = step(.5, iRnd.z), life = 3.5 + 3. * iRnd.x, n = fract(uT * mix(1., .65, uCalm) / life + iRnd.y);
    float h = pow(n, 1.4), turn = mix(1., -1., tw);
    vec2 cen = vec2(sin(uT * .11 + vs * 7. + tw * 3.), cos(uT * .09 + vs * 4. + tw * 2.)) * r * .5;
    float rad = r * (.12 + .4 * h + .12 * iRnd.w), an = iRnd.w * 6.283 + turn * (uT * (1.5 - .7 * h) + n * 5.);
    vec2 off = cen + vec2(cos(an), sin(an)) * rad + uWind.xz * n * .8;
    float gy = ground(off, r * 1.8, iVent.z); if (gy < -500.) { gl_Position = GONE; return; }
    p = vec3(base.x + off.x, gy + .15 + h * (1.4 + r * .35), base.z + off.y);
    a = smoothstep(0., .18, n) * (1. - n);
    if (iRnd.z > .3 && iRnd.z < .72) { size = .25 + r * .07 + (.3 + r * .13) * n; a *= .24; col = vec3(.95, .62, .28) * (skyLight() * .45 + uSunCol * (.17 + .3 * back)); spin = an; }
    else { size = .04 + .045 * iRnd.x; shape = ${DOT}.; add = 1.; col = vec3(1., .66, .22) * uSunCol * (.3 + 1.2 * back); }
  }
  vec4 mv = viewMatrix * vec4(p, 1.); float dist = -mv.z;
  if (dist < .4 || a <= 0.) { gl_Position = GONE; return; }
  if (shape == ${DOT}. || shape == ${FLAKE}.) { float s = max(size, 1.3 * dist / uPx); a *= min(1., 2. * size * size / (s * s)); size = s; }
  else size = min(size, dist * .2); // never a wall of white in front of the lens
  if (shape == ${PUFF}.) c = rot(spin) * c;
  vec3 L = mat3(viewMatrix) * uSunDir; // sun side of a puff, in the turned frame
  col *= shape == ${PUFF}. ? 1. + .28 * dot(normalize(L.xy + 1e-4), c) : 1.;
  mv.xy += c * size; gl_Position = projectionMatrix * mv; vShape = shape;
  a *= smoothstep(1., shape == ${PUFF}. ? 8. : 3., dist);
  a *= clearView(projectionMatrix * viewMatrix * vec4(p, 1.), dist);
  finish(col, a, add, p);
}`;

const WEATHER_VS = /* glsl */`
in vec4 iPos; // 0..1 in the box, w = kind
in vec4 iRnd;
uniform vec3 uDrift;
${COMMON}
void main(){
  float kind = iPos.w; vec2 c = position.xy; vUv = c; vSeed = iRnd.w;
  bool wide = (kind > .5 && kind < 1.5) || (kind > 2.5 && kind < 3.5) || kind > 5.5; // seeds, sparks, glitter
  float box = kind > 4.5 && kind < 5.5 ? 16. : wide ? 72. : 36.;
  float h = box * .5, t = uT * mix(1., .6, uCalm);
  vec3 wob = vec3(sin(t * (.5 + iRnd.x) + iRnd.y * 40.), sin(t * (.4 + iRnd.z * .8) + iRnd.w * 40.), cos(t * (.6 + iRnd.y * .5) + iRnd.x * 40.));
  vec3 w = iPos.xyz * box + uDrift; // one drift for all: it wraps without a jump
  if (kind < .5) w += wob * .5 + vec3(0., t * .08 * (iRnd.x - .4), 0.);
  else if (kind < 1.5) w += wob * 1.4 + vec3(0., -t * .22, 0.);
  else if (kind < 2.5) w += wob * .8 + vec3(0., -t * (.45 + .4 * iRnd.x), 0.);
  else if (kind < 3.5) w += wob * 1.1 + vec3(0., t * (.7 + 1.1 * iRnd.x), 0.);
  else if (kind < 5.5) w += wob * .55 + vec3(0., -t * (.75 + .6 * iRnd.x), 0.);
  else w += wob * .4 + vec3(0., -t * .12, 0.);
  vec3 ahead = -vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]);
  vec3 cen = cameraPosition + ahead * h * .7, rel = mod(w - cen + h, box) - h, p = cen + rel;
  vec3 q = abs(rel) / h; float a = 1. - smoothstep(.72, 1., max(q.x, max(q.y, q.z)));
  vec4 mv = viewMatrix * vec4(p, 1.); float dist = -mv.z;
  if (dist < .7 || a <= 0.) { gl_Position = GONE; return; }
  float fwd = pow(max(dot(normalize(p - cameraPosition), uSunDir), 0.), 5.);
  float size, add = 0., shape; vec3 col;
  if (kind < .5) { // golden motes
    size = .016 + .028 * iRnd.x * iRnd.x; shape = ${DOT}.; add = 1.;
    a *= (.45 + .55 * sin(t * (1. + iRnd.z * 2.) + iRnd.w * 50.) * .5 + .25) * (1. - .8 * uNight);
    col = vec3(1., .68, .26) * (uSunCol * (.28 + 1.3 * fwd) + uSkyHor * .2);
  } else if (kind < 1.5) { // tumbling seeds
    size = .07 + .05 * iRnd.x; shape = ${SEED}.; c = rot(t * (iRnd.y - .5) * 3. + iRnd.z * 9.) * c; c.x *= .45 + .55 * abs(sin(t * (.8 + iRnd.x) + iRnd.w * 9.));
    col = vec3(1., .9, .7) * (skyLight() * .5 + uSunCol * (.25 + .7 * fwd)); a *= .85;
  } else if (kind < 2.5) { // ash
    size = .022 + .03 * iRnd.z * iRnd.z; shape = ${ASH}.; c = rot(t * (iRnd.y - .5) * 4. + iRnd.z * 9.) * c; c.x *= .3 + .7 * abs(sin(t * (1.3 + iRnd.x * 2.) + iRnd.w * 9.));
    col = mix(vec3(.05, .045, .048), vec3(.5, .45, .44), iRnd.y * iRnd.y) * (.6 + skyLight() + uSunCol * .12); a *= .72;
  } else if (kind < 3.5) { // sparks
    size = .025 + .04 * iRnd.z * iRnd.z; shape = ${DOT}.; add = 1.;
    a *= .35 + .65 * pow(max(0., sin(t * (2. + 3. * iRnd.x) + iRnd.y * 60.)), 2.);
    col = mix(vec3(3.2, 1.2, .2), vec3(2.6, .4, .05), iRnd.w);
  } else if (kind < 5.5) { // snow: fine flakes, and a few big soft ones close by
    bool big = kind > 4.5;
    size = big ? .05 + .04 * iRnd.x : .018 + .026 * iRnd.x * iRnd.x; shape = ${FLAKE}.;
    col = vec3(.92, .95, 1.) * (skyLight() * .8 + uSunCol * (.22 + .5 * fwd) + .07);
    a *= big ? .5 * smoothstep(1.2, 3.5, dist) : .85;
    if (big) c = rot(t * (iRnd.y - .5) * 1.5 + iRnd.w * 6.) * c;
  } else { // glitter: ice needles that catch the light for a moment
    float tw = pow(max(0., sin(t * (1.2 + 2. * iRnd.x) + iRnd.y * 80.)), mix(24., 10., uCalm));
    if (tw < .02) { gl_Position = GONE; return; }
    size = .05 + .06 * iRnd.z; shape = ${GLINT}.; add = 1.; a *= tw * mix(1., .5, uCalm);
    col = mix(vec3(.7, .85, 1.), vec3(1., .92, .75), iRnd.w) * (.5 + uSunCol * .3 + fwd * 2.);
  }
  float s = max(size, 1.25 * dist / uPx); a *= min(1., 2.4 * size * size / (s * s));
  gl_Position = projectionMatrix * mv; a *= smoothstep(.8, 3., dist) * clearView(gl_Position, dist);
  mv.xy += c * s; gl_Position = projectionMatrix * mv; vShape = shape;
  finish(col, a, add, p);
}`;

const BREATH_VS = /* glsl */`
in vec4 iA; // mouth xyz, birth
in vec4 iB; // way it is breathed out, size
${COMMON}
void main(){
  float k = float(gl_InstanceID), r1 = h11(k * 3.7 + 1.), r2 = h11(k * 9.1 + 2.), lag = mod(k, ${PER}.) * .09;
  float t = uT - iA.w - lag, life = 2.2 + .8 * r1;
  if (t < 0. || t > life) { gl_Position = GONE; return; }
  float n = t / life, s = iB.w, go = (1. - exp(-2.6 * t)) / 2.6;
  vec3 p = iA.xyz + iB.xyz * go * (1.5 + .9 * r2) * s + uWind * .25 * t * n + vec3(r1 - .5, r2 * .6, h11(k) - .5) * .22 * s * n;
  p.y += .12 * t * t * s;
  vec4 mv = viewMatrix * vec4(p, 1.); float dist = -mv.z;
  if (dist < .5) { gl_Position = GONE; return; }
  vUv = position.xy; vSeed = r1; vShape = ${PUFF}.;
  mv.xy += rot(r2 * 6.283 + t * (r1 - .5)) * position.xy * s * (.07 + .3 * sqrt(n));
  gl_Position = projectionMatrix * mv;
  float back = pow(max(dot(normalize(p - cameraPosition), uSunDir), 0.), 4.);
  float a = smoothstep(0., .1, n) * pow(1. - n, 1.1) * .85 * smoothstep(.8, 2.4, dist);
  vec3 lit = skyLight() * .65 + uSunCol * (.17 + .2 * back) + .08;
  float top = smoothstep(-.75, .55, (rot(r2 * 6.283 + t * (r1 - .5)) * position.xy).y); // screen up, whatever way the sprite is turned
  finish(mix(lit * vec3(.34, .43, .62), lit, top), a, 0., p);
}`;

const FS = /* glsl */`
in vec2 vUv; in vec4 vCol; flat in float vShape; flat in float vSeed; flat in float vAdd;
out vec4 outC;
float h21(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h21(i), h21(i + vec2(1,0)), f.x), mix(h21(i + vec2(0,1)), h21(i + vec2(1,1)), f.x), f.y); }
void main(){
  float r2 = dot(vUv, vUv), a;
  if (vShape == ${PUFF}.) {
    if (r2 > 1.) discard;
    float nz = vn(vUv * 2. + vSeed * 57.) * .65 + vn(vUv * 4.8 + vSeed * 91.) * .35;
    a = smoothstep(0., .75, (1. - r2) * (.35 + 1.3 * nz) - .16);
  } else if (vShape == ${DOT}.) {
    float g = max(0., 1. - r2); g *= g; a = g * .4 + g * g * g;
  } else if (vShape == ${SHEET}.) { // streaks along the wind, torn at the ends
    float e = max(0., 1. - vUv.x * vUv.x) * max(0., 1. - vUv.y * vUv.y);
    float nz = vn(vec2(vUv.x * 2.2 + vSeed * 31., vUv.y * 5.)) * .65 + vn(vec2(vUv.x * 5. + vSeed * 17., vUv.y * 11.)) * .35;
    a = e * smoothstep(.34, .82, nz) * 1.25;
  } else if (vShape == ${FLAKE}.) {
    a = 1. - smoothstep(.15, 1., r2);
  } else if (vShape == ${ASH}.) {
    float an = atan(vUv.y, vUv.x), edge = .55 + .45 * vn(vec2(cos(an), sin(an)) * 2.3 + vSeed * 40.);
    a = 1. - smoothstep(edge * .6, edge, sqrt(r2));
  } else if (vShape == ${GLINT}.) {
    vec2 q = abs(vUv); float g = max(0., 1. - sqrt(r2));
    a = (max(0., 1. - q.x * 14.) * (1. - q.y) + max(0., 1. - q.y * 14.) * (1. - q.x)) * g + g * g * g * g * 1.6;
  } else { // seed: a little parachute of hairs
    float r = sqrt(r2); if (r > 1.) discard;
    float hair = pow(abs(cos(atan(vUv.y, vUv.x) * 4.5)), 12.);
    a = hair * (1. - r) * 1.3 + (1. - smoothstep(.08, .24, r));
  }
  a = clamp(a * vCol.a, 0., 1.);
  if (a < .004) discard;
  outC = vec4(vCol.rgb * a, a * (1. - vAdd)); // premultiplied: vAdd 1 = pure light
}`;

export function createAir(ctx) {
  const U = ctx.U, rng = mulberry32(((WORLD.id.length * 7919) ^ 0xA17) >>> 0);
  const uT = { value: 0 }, uPx = { value: 600 }, uCalm = { value: ctx.reduced ? 1 : 0 }, uAspect = { value: 0.75 }, uDrift = { value: new THREE.Vector3() };
  const base = { ...atmosUniforms(ctx), uT, uPx, uCalm, uAspect };
  const mat = (vs, extra) => new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, vertexShader: vs, fragmentShader: FS, uniforms: { ...base, ...extra },
    transparent: true, depthWrite: false, depthTest: true, side: THREE.DoubleSide, toneMapped: false, fog: false, forceSinglePass: true,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  });
  const quad = () => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = 0; return g; };
  const group = new THREE.Group(); group.name = 'air';
  const mesh = (geo, m, order, name) => { const o = new THREE.Mesh(geo, m); o.name = name; o.frustumCulled = false; o.renderOrder = order; o.matrixAutoUpdate = false; o.castShadow = o.receiveShadow = false; group.add(o); return o; };
  const inst = (geo, name, arr, n) => { const a = new THREE.InstancedBufferAttribute(arr, n); geo.setAttribute(name, a); return a; };

  // ---------- vents ----------
  const vents = [];
  for (const v of VENTS) {
    const kind = VENT_KIND[v.kind]; if (kind === undefined) continue;
    let y = groundY(v.x, v.z); const pool = poolAt(v.x, v.z); if (pool) y = y === null ? pool.y : Math.max(y, pool.y);
    if (y === null) y = v.y; if (y === null || y === undefined) continue;
    vents.push({ kind, x: v.x, y, z: v.z, r: v.r > 0 ? v.r : 2, seed: rng(), row: -1 });
  }
  const moving = vents.filter((v) => v.kind === 3 || v.kind === 4);
  const table = new Float32Array(GRID * GRID * Math.max(1, moving.length));
  moving.forEach((v, row) => {
    v.row = row; const half = v.r * 1.8;
    for (let j = 0; j < GRID; j++) for (let i = 0; i < GRID; i++) {
      const x = v.x + (i / (GRID - 1) * 2 - 1) * half, z = v.z + (j / (GRID - 1) * 2 - 1) * half, g = groundY(x, z), p = poolAt(x, z);
      table[(row * GRID + j) * GRID + i] = g === null ? -1000 : p && p.y > g ? p.y : g;
    }
  });
  const gTex = new THREE.DataTexture(table, GRID, table.length / GRID, THREE.RedFormat, THREE.FloatType); gTex.needsUpdate = true;
  // round robin over the vents, so a shorter instance count thins every vent alike
  const most = vents.reduce((m, v) => Math.max(m, VENT_N[v.kind]), 0), list = [];
  for (let i = 0; i < most; i++) for (const v of vents) if (i < VENT_N[v.kind]) list.push(v);
  const vGeo = quad();
  {
    const n = list.length, pos = new Float32Array(n * 4), rnd = new Float32Array(n * 4), ven = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const v = list[i]; pos.set([v.x, v.y, v.z, v.kind], i * 4); rnd.set([rng(), rng(), rng(), rng()], i * 4); ven.set([v.r, v.seed, v.row], i * 3); }
    inst(vGeo, 'iPos', pos, 4); inst(vGeo, 'iRnd', rnd, 4); inst(vGeo, 'iVent', ven, 3);
  }
  const vMesh = mesh(vGeo, mat(VENT_VS, { uGround: { value: gTex }, uEmber: { value: WORLD.id === 'ember' ? 1 : 0 } }), 8, 'air-vents');

  // ---------- weather round the camera ----------
  const layers = WEATHER[WORLD.id] || [], total = layers.reduce((s, l) => s + l[1], 0);
  const wGeo = quad();
  {
    const n = Math.round(total * SCALE[3]), pos = new Float32Array(n * 4), rnd = new Float32Array(n * 4), owed = layers.map(() => 0);
    for (let i = 0; i < n; i++) { // mixed evenly, so a shorter instance count keeps the mix
      let k = 0; for (let j = 0; j < layers.length; j++) { owed[j] += layers[j][1] / total; if (owed[j] > owed[k]) k = j; }
      owed[k] -= 1; pos.set([rng(), rng(), rng(), layers[k][0]], i * 4); rnd.set([rng(), rng(), rng(), rng()], i * 4);
    }
    inst(wGeo, 'iPos', pos, 4); inst(wGeo, 'iRnd', rnd, 4);
  }
  const wMesh = mesh(wGeo, mat(WEATHER_VS, { uDrift }), 9, 'air-weather');

  // ---------- breath ----------
  const bA = new Float32Array(SLOTS * PER * 4), bB = new Float32Array(SLOTS * PER * 4);
  for (let i = 0; i < SLOTS * PER; i++) bA[i * 4 + 3] = -1e6;
  const bGeo = quad(), aA = inst(bGeo, 'iA', bA, 4).setUsage(THREE.DynamicDrawUsage), aB = inst(bGeo, 'iB', bB, 4).setUsage(THREE.DynamicDrawUsage);
  const bMesh = mesh(bGeo, mat(BREATH_VS), 9.5, 'air-breath');
  let slot = 0, aliveTo = 0;
  /** A puff of breath at x, y, z. dir: a vector {x, y, z} or a yaw angle (0 = +Z). size 1 = a man. */
  function puff(x, y, z, dir, size = 1) {
    let dx = 0, dy = 0, dz = 1;
    if (typeof dir === 'number') { dx = Math.sin(dir); dz = Math.cos(dir); } else if (dir) { const l = Math.hypot(dir.x, dir.y || 0, dir.z) || 1; dx = dir.x / l; dy = (dir.y || 0) / l; dz = dir.z / l; }
    const born = ctx.time;
    for (let j = 0; j < PER; j++) { const o = (slot * PER + j) * 4; bA[o] = x; bA[o + 1] = y; bA[o + 2] = z; bA[o + 3] = born; bB[o] = dx; bB[o + 1] = dy; bB[o + 2] = dz; bB[o + 3] = size; }
    slot = (slot + 1) % SLOTS; aliveTo = born + 3.5; aA.needsUpdate = aB.needsUpdate = true;
  }
  function drop() { for (let i = 0; i < SLOTS * PER; i++) bA[i * 4 + 3] = -1e6; aliveTo = 0; aA.needsUpdate = true; }

  const next = new Map(), dirV = { x: 0, y: 0, z: 0 }; let archerNext = 0.8, scan = 0;
  const br = mulberry32(0xB4EA7);
  function breaths(t) {
    if (t < scan) return; scan = t + 0.2;
    const D = ctx.api?.dinos, living = D?.prey?.(), rows = D?._dbg?.list, c = ctx.camera.position;
    if (living) for (let i = 0; i < living.length; i++) {
      const o = living[i]; if (o.ghost) continue;
      let due = next.get(o.who); if (due === undefined) { next.set(o.who, t + br() * 3); continue; }
      if (t < due) continue;
      next.set(o.who, t + 2 + br() * 1.5);
      const h = HEAD[o.kind] || HEAD.runner, s = h[2], big = s * 2.5; // the puff reads at 15..30 m; s still places the mouth
      let row = null; if (rows) for (let j = 0; j < rows.length; j++) if (rows[j].who === o.who) { row = rows[j]; break; }
      const bone = row?.rig?.B?.head;
      let x, y, z, dx, dz;
      if (bone) { const e = bone.matrixWorld.elements; x = e[12]; y = e[13]; z = e[14]; dx = x - o.pos.x; dz = z - o.pos.z; }
      else { dx = c.x - o.pos.x; dz = c.z - o.pos.z; x = o.pos.x; y = o.pos.y + h[0]; z = o.pos.z; } // admin default: no head to read, it looks at the archer
      const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
      const out = bone ? s * 0.55 : h[1]; dirV.x = dx; dirV.y = -0.12; dirV.z = dz;
      puff(x + dx * out, y - 0.12 * s, z + dz * out, dirV, big);
    }
    if (t >= archerNext) {
      archerNext = t + 3.6 + br() * 1.4;
      const st = ISLANDS[ctx.station | 0]?.station;
      if (st && ctx.state !== 'ride' && ctx.state !== 'flight') { const f = -Math.cos(st.yaw); dirV.x = 0; dirV.y = -0.1; dirV.z = f; puff(st.x, st.y + 1.58, st.z + f * 0.22, dirV, 0.42); }
    }
  }

  // ---------- clock ----------
  let tier = ctx.tier ?? 2, last = null, size = 9, bufH = 638;
  const buf = new THREE.Vector2(), breathing = WORLD.id === 'frost';
  // Runs from update() and from the first draw of a frame, so it works whether or not the engine lists us.
  function tick() {
    const t = ctx.time || 0;
    const fly = ctx.mode === 'fly';
    const k = SCALE[clamp(tier | 0, 0, 3)] * (ctx.reduced ? 0.6 : 1);
    vGeo.instanceCount = fly ? 0 : Math.round(Math.min(list.length, VENT_MAX) * Math.min(1, k)); // VENT_N is the tier 2 count
    wGeo.instanceCount = fly ? 0 : Math.round(total * k);
    bGeo.instanceCount = fly || t >= aliveTo ? 0 : SLOTS * PER;
    if (t === last) return;
    const dt = last === null ? 0 : t - last; last = t; uT.value = t;
    if (dt < 0) { drop(); next.clear(); archerNext = t + 0.8; scan = 0; return; } // the clock was set back (tests, new seed)
    const w = U.uWind.value, d = uDrift.value, q = Math.min(dt, 0.1) * (ctx.reduced ? 0.4 : 0.8);
    d.x = ((d.x + w.x * q) % WRAP + WRAP) % WRAP; d.z = ((d.z + w.z * q) % WRAP + WRAP) % WRAP;
    if (breathing && !fly && ctx.mode !== 'hatch') breaths(t);
  }
  wMesh.onBeforeRender = (r, s, cam) => {
    if (++size > 15) { size = 0; bufH = r.getDrawingBufferSize(buf).y || bufH; }
    const e = cam.projectionMatrix.elements; uPx.value = 0.5 * bufH * e[5]; uAspect.value = e[5] / e[0];
    tick();
  };
  // the vents are drawn before the weather: give them the same clock and view
  vMesh.onBeforeRender = wMesh.onBeforeRender;

  const offs = [];
  const on = (n, f) => { const o = ctx.bus?.on?.(n, f); if (typeof o === 'function') offs.push(o); };
  on('rideend', () => { archerNext = (ctx.time || 0) + 0.8; });

  ctx.scene.add(group);
  tick();
  return {
    group,
    update() { tick(); },
    setTier(t) { tier = clamp(t | 0, 0, 3); tick(); },
    puff,
    reset: drop,
    dispose() { for (const f of offs) f(); ctx.scene.remove(group); for (const m of [vMesh, wMesh, bMesh]) { m.geometry.dispose(); m.material.dispose(); } gTex.dispose(); },
  };
}

// Volumetric light (owner O). Two ways to draw the same light:
//  1. raymarch: low-res march against post's resolved depth, called by post.render -> api.vol.render(). Tier >= 1.
//  2. beams: 12 sheared cylinders in the scene with a closed-form thickness. Tier 0, or when post / half-float is missing.
// Fields: the march follows the cloud gaps (fieldGap) and the coloured fans of the window frames, both from atmos.js.
import * as THREE from 'three';
import { ROOM, WIN, FRAMES, OUTDOOR, NEW_WORLD, WORLD, RING_COLORS, BIG, mulberry32 } from './layout.js';
import { ATMOS_GLSL } from './atmos.js';

const f = (v) => { const s = String(+v.toFixed(5)); return /[.e]/.test(s) ? s : s + '.0'; };
// Big: 70 m of air instead of 30. Longer marches, depth falloffs and window haze thinned by DEEP (admin default).
const DEEP = BIG ? 30.5 / (ROOM.z1 - ROOM.z0) : 1;
const big = (small, v) => (BIG ? f(v) : small);   // Small keeps its exact shader text
const dot0 = (v) => f(v).replace(/\.0$/, '.');     // 21 -> "21."
const R = WIN.rose;
const WB = { // box round all windows, in far-wall coords
  x0: Math.min(R.x - R.r, ...WIN.lancets.concat(WIN.low).map((l) => l.x - l.w / 2)) - 0.1,
  x1: Math.max(R.x + R.r, ...WIN.lancets.concat(WIN.low).map((l) => l.x + l.w / 2)) + 0.1,
  y0: Math.min(...WIN.lancets.concat(WIN.low).map((l) => l.y0)) - 0.1,
  y1: Math.max(R.y + R.r, ...WIN.lancets.map((l) => l.y1)) + 0.1,
};

const GAP = OUTDOOR ? `#define ATM_WZ ZW\n${ATMOS_GLSL.slice(ATMOS_GLSL.indexOf(NEW_WORLD ? 'float gapRaw' : 'float fieldGap'), ATMOS_GLSL.indexOf('vec3 atmWindow'))}` : '';

// ---------- shared GLSL ----------
const COMMON = /* glsl */`
uniform vec3 uSunDir, uSunCol;
uniform vec4 uDisc[4], uDiscX[4], uDiscY[4];
uniform sampler2D uWinTex, uGlassTex;
const float ZW = ${f(ROOM.z0)};
float lum(vec3 c){ return dot(c, vec3(.2126, .7152, .0722)); }
vec3 vivid(vec3 c, float k){ return max(mix(vec3(lum(c)), c, k), 0.); }
// Looking toward the sun flares, but a broad floor keeps the shafts alive from the high aim camera.
float phase(float c){ c = max(c, 0.); return .72 + .45 * c * c + .55 * pow(c, 14.); }
void clipSlab(float a, float b, float lo, float hi, inout float t0, inout float t1){
  if (abs(b) < 1e-5) b = b < 0. ? -1e-5 : 1e-5;
  float ta = (lo - a) / b, tb = (hi - a) / b;
  t0 = max(t0, min(ta, tb)); t1 = min(t1, max(ta, tb));
}
// ray (o + t d) against the unit circle, 2D
bool clipCircle(vec2 o, vec2 d, inout float t0, inout float t1){
  float a = dot(d, d), b = dot(o, d), c = dot(o, o) - 1.;
  if (a < 1e-9) return c < 0.;
  float h = b * b - a * c; if (h <= 0.) return false;
  h = sqrt(h); t0 = max(t0, (-b - h) / a); t1 = min(t1, (-b + h) / a); return t1 > t0;
}
vec4 glassTile(vec2 q, float tile){
  vec2 tl = vec2(mod(tile, 2.), floor(tile * .5));
  return textureLod(uGlassTex, (tl + clamp(q, -1., 1.) * .48 + .5) * .5, 0.);
}
vec4 winAt(vec2 w){ return textureLod(uWinTex, vec2((w.x - ${f(ROOM.x0)}) / ${dot0(ROOM.x1 - ROOM.x0)}, w.y / ${dot0(ROOM.ridge)}), 0.); }
`;

const VERT = `in vec3 position; out vec2 vUv; void main(){ vUv = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }`;

// New worlds: strength = WORLD.shafts, contrast from the gaps. Dim light still has to draw disc beams, so they get a lift.
const RAYS = NEW_WORLD && WORLD.gap > 0.03 ? WORLD.shafts : 0;
const LIFT = NEW_WORLD ? Math.min(1.9, Math.max(0.85, Math.sqrt(4.4 / (WORLD.sunCol[0] * 0.2126 + WORLD.sunCol[1] * 0.7152 + WORLD.sunCol[2] * 0.0722)))) : 1;
const SHAFTS = NEW_WORLD ? /* glsl */`  // 1. NEW WORLDS: shafts from the gaps only
  vec2 k = L.xy / min(L.z, -.05);
${RAYS ? `  float hi = smoothstep(4., 14., ro.y), t0 = mix(2.5, .3, hi), t1 = min(tm, ${big('60.', 105)});
  clipSlab(ro.y, rd.y, 0., mix(24., 11., hi), t0, t1);
  if (t1 > t0) {
    float acc = 0., dt = (t1 - t0) / float(uSteps);
    for (int i = 0; i < uSteps; i++) {
      vec3 p = ro + rd * (t0 + dt * (float(i) + jit)); float g = gapRaw(p);
      acc += (g * g * g - .20) * (.35 + 1.1 * texture(uNoise, p * .05 + drift).r) * exp(-max(p.y, 0.) * .06);
    }
    sum += max(acc, 0.) * mix(.0026, .0046, hi) * dt * mix(min(ph, 1.), 1.1, hi) * ${f(RAYS * LIFT)} * uSunCol;
  }
` : ''}` : OUTDOOR ? /* glsl */`  // 1. FIELD: shafts from the cloud gaps, and the coloured fan of the free-standing windows
  vec2 k = L.xy / min(L.z, -.05);
  float hi = smoothstep(4., 14., ro.y), t0 = mix(2.5, .3, hi), t1 = min(tm, ${big('mix(62., 60., hi)', 105)});
  clipSlab(ro.y, rd.y, 0., mix(24., 11., hi), t0, t1);
  if (t1 > t0) {
    vec3 acc = vec3(0.), aw = vec3(0.); float dt = (t1 - t0) / float(uSteps);
    for (int i = 0; i < uSteps; i++) {
      float x = (float(i) + jit) / float(uSteps), t = t0 + (t1 - t0) * x; vec3 p = ro + rd * t;
      vec4 w = fieldFrame(p); float dust = texture(uNoise, p * .05 + drift).r;
      float g = fieldGap(p), den = (.35 + 1.1 * dust) * exp(-max(p.y, 0.) * .06);
      float sat = max(w.r, max(w.g, w.b)) - min(w.r, min(w.g, w.b));
      acc += w.rgb * w.a * (g * g * g - .20) * den;
      aw += vivid(w.rgb, 2.2) * w.a * smoothstep(.04, .2, sat) * (.4 + .6 * g) * den * exp((ZW - p.z) * ${big('.05', 0.05 * DEEP)});
    }
    acc = max(acc, 0.); sum += (acc * mix(.0026, .0046, hi) + aw * mix(.0060, .013, hi)) * dt * mix(min(ph, 1.), 1.1, hi) * uSunCol;
  }
` : /* glsl */`  // 1. window shafts: march only the slab of air the windows can light
  vec2 k = L.xy / min(L.z, -.05), w0 = ro.xy + k * (ZW - ro.z), dw = rd.xy - k * rd.z;
  float t0 = .05, t1 = min(tm, ${big('60.', 105)});
  clipSlab(w0.x, dw.x, ${f(WB.x0)}, ${f(WB.x1)}, t0, t1); clipSlab(w0.y, dw.y, ${f(WB.y0)}, ${f(WB.y1)}, t0, t1);
  clipSlab(ro.z, rd.z, ZW, ${f(ROOM.z1)}, t0, t1); clipSlab(ro.y, rd.y, 0., ${f(ROOM.ridge)}, t0, t1);
  clipSlab(ro.x, rd.x, ${f(ROOM.x0)}, ${f(ROOM.x1)}, t0, t1);
  if (t1 > t0) {
    float dt = (t1 - t0) / float(uSteps); vec3 acc = vec3(0.);
    for (int i = 0; i < uSteps; i++) {
      float t = t0 + (float(i) + jit) * dt; vec3 p = ro + rd * t; vec2 w = w0 + dw * t;
      vec4 s = winAt(w); if (s.a < .02) continue;
      // streaks are fixed in the window plane, so they run exactly along the light
      float st = texture(uNoise, vec3(w * vec2(.25, .035), uTime * .006)).r;
      float dust = texture(uNoise, p * .085 + drift).r;
      float den = pow(smoothstep(.34, .74, st), 1.8) * 2.1 + .015;
      den *= (.45 + 1.1 * dust) * exp(-max(p.y, 0.) * .07) * exp((ZW - p.z) * ${big('.028', 0.028 * DEEP)}) * smoothstep(${f(ROOM.z1)}, 11., p.z);
      vec3 h = p - uHit.xyz; den *= 1. + .7 * exp(-dot(h, h) * .7 - uHit.w * 1.6) * smoothstep(0., .8, t - dot(uHit.xyz - ro, rd));
      acc += vivid(s.rgb, 2.9) * s.a * den;
    }
    acc *= dt * ${big('.0165', 0.0165 * DEEP)} * ph * mix(.55, 1.9, smoothstep(4., 10., ro.y));   // seen from above nothing scatters forward: lift
    float la = lum(acc * sunW);
    sum += acc * sunW * la / (la + mix(.3, .11, smoothstep(4., 10., ro.y)));                         // toe: thin haze falls to black, only real shafts remain
  }
`;

const MARCH = /* glsl */`precision highp float; precision highp int; precision highp sampler2D; precision highp sampler3D;
in vec2 vUv; out vec4 o;
${COMMON}
uniform sampler2D uDepth; uniform sampler3D uNoise;
uniform mat4 uProjInv, uCamW; uniform vec3 uCam; uniform vec2 uRes;
uniform float uTime, uRays, uDust; uniform int uSteps, uDSteps;
${GAP}
uniform vec4 uHit, uPuff[4], uGlow[8]; uniform vec3 uPuffCol[4], uGlowCol[8];
float viewZ(vec2 ndc, float d){ vec4 p = uProjInv * vec4(ndc, d * 2. - 1., 1.); return -p.z / p.w; }
float blob(vec3 ro, vec3 rd, vec3 c, float r, float tm, float cut){  // line integral of a gaussian ball, cut at the surface
  float tc = dot(c - ro, rd); vec3 q = ro + rd * tc - c;
  return exp(-dot(q, q) / (r * r)) * r * 1.77 * smoothstep(-r * cut, r, tm - tc) * smoothstep(-r, r, tc);
}
void main(){
  ivec2 px = ivec2(gl_FragCoord.xy), sz = textureSize(uDepth, 0);
  vec2 cell = vec2(sz) / uRes; ivec2 b = ivec2(vec2(px) * cell), e = max(ivec2(cell) - 1, ivec2(0)), m = sz - 1;
  float d0 = texelFetch(uDepth, min(b, m), 0).r, d1 = texelFetch(uDepth, min(b + ivec2(e.x, 0), m), 0).r,
        d2 = texelFetch(uDepth, min(b + ivec2(0, e.y), m), 0).r, d3 = texelFetch(uDepth, min(b + e, m), 0).r;
  // near / far checkerboard: the upsample always finds a neighbour from the right surface
  float d = ((px.x + px.y) & 1) == 0 ? min(min(d0, d1), min(d2, d3)) : max(max(d0, d1), max(d2, d3));
  vec2 ndc = vUv * 2. - 1.; float z = viewZ(ndc, d);
  vec4 fp = uProjInv * vec4(ndc, 1., 1.); vec3 vd = normalize(fp.xyz / fp.w);
  float tm = z / max(-vd.z, 1e-3);
  vec3 rd = normalize(mat3(uCamW) * vd), ro = uCam, L = uSunDir;
  float ph = phase(dot(rd, L));
  float jit = fract(52.9829189 * fract(dot(vec2(px), vec2(.06711056, .00583715))));
  vec3 sunW = mix(uSunCol, vec3(lum(uSunCol)), .22), sunD = mix(uSunCol, vec3(lum(uSunCol)), .72);
  vec3 drift = vec3(.012, -.006, .017) * uTime, sum = vec3(0.);

${SHAFTS}
  // 2. one coloured beam per standing disc: exact interval, so thin beams never fall between march steps
  for (int i = 0; i < 4; i++) {
    float on = uDiscY[i].w; if (on < .01) continue;
    vec3 C = uDisc[i].xyz, X = uDiscX[i].xyz, Y = uDiscY[i].xyz, N = cross(Y, X); float R = max(uDisc[i].w, .01), nl = dot(L, N);
    if (abs(nl) < .06) continue;
    float s0 = dot(C - ro, N) / nl, ds = -dot(rd, N) / nl;
    vec3 q0 = ro + L * s0 - C, dq = rd + L * ds;
    vec2 a0 = vec2(dot(q0, X), dot(q0, Y)) / R, da = vec2(dot(dq, X), dot(dq, Y)) / R;
    float ta = .02, tb = tm; clipSlab(s0, ds, .03, 7., ta, tb); clipSlab(ro.y, rd.y, 0., 20., ta, tb);
    if (tb <= ta || !clipCircle(a0, da, ta, tb)) continue;
    float dt = (tb - ta) / float(uDSteps); vec3 acc = vec3(0.);
    for (int j = 0; j < uDSteps; j++) {
      float t = ta + (float(j) + jit) * dt; vec2 q = a0 + da * t; float s = s0 + ds * t; vec3 p = ro + rd * t;
      vec4 g = glassTile(q, uDiscX[i].w);
      acc += vivid(g.rgb, 1.25) * g.a * exp(-s * .22) * (.55 + .9 * texture(uNoise, p * .22 + drift * 2.).r) * smoothstep(1., .86, length(q));
    }
    vec2 wc = C.xy + k * (ZW - C.z); vec4 wl = ${OUTDOOR ? 'vec4(1.)' : 'winAt(wc)'};
    // admin default: a disc standing between two window shafts still gets a beam, only a softer one
    sum += acc * dt * sunD * on * (.62 + .38 * wl.a) * ${NEW_WORLD ? f(0.13 * LIFT) : OUTDOOR ? '.13' : '.24'} * ph;
  }

  // 3. glass dust of fresh breaks, and the magic glows, light the air round them
  for (int i = 0; i < 4; i++) { if (uPuff[i].w < .004) continue;
    float n = texture(uNoise, (ro + rd * dot(uPuff[i].xyz - ro, rd)) * .3 + drift * 3.).r;
    sum += uPuffCol[i] * (blob(ro, rd, uPuff[i].xyz, 1.7 - .9 * uPuff[i].w, tm, -.25) * uPuff[i].w * (.3 + 1.4 * n) * .1 * uDust * min(ph, 1.));   // cut < 0: a halo behind the shards, never over them
    }
  for (int i = 0; i < 8; i++) { float r = uGlow[i].w * .22; if (uGlow[i].y < -50. || r <= 0.) continue;
    sum += uGlowCol[i] * blob(ro, rd, uGlow[i].xyz, r, tm, 1.) * .012; }

  sum *= uRays; sum = max(sum, 0.); sum = sum / (1. + lum(sum) * 1.4);              // soft shoulder, long low rays must not white out
  if (!(lum(sum) >= 0. && lum(sum) < 1e3)) sum = vec3(0.);
  o = vec4(sum, min(z, 500.));
}`;

const BLUR = /* glsl */`precision highp float; precision highp sampler2D;
in vec2 vUv; out vec4 o; uniform sampler2D uTex; uniform vec2 uDir;
void main(){
  vec4 c = textureLod(uTex, vUv, 0.); vec3 s = c.rgb * .26; float w = .26, tol = 1. / (.06 * c.a + .12);
  for (int i = 1; i <= 3; i++) { float g = i == 1 ? .21 : i == 2 ? .12 : .05;
    vec4 a = textureLod(uTex, vUv + uDir * float(i), 0.), b = textureLod(uTex, vUv - uDir * float(i), 0.);
    float wa = g * exp(-abs(a.a - c.a) * tol), wb = g * exp(-abs(b.a - c.a) * tol);
    s += a.rgb * wa + b.rgb * wb; w += wa + wb; }
  o = vec4(s / w, c.a);
}`;

// ---------- beams (fallback) ----------
const BEAM_V = /* glsl */`
uniform vec4 uDisc[4], uDiscX[4], uDiscY[4], uWinB[8]; uniform vec3 uSunDir;
flat out int vId; flat out float vFlip; out vec3 vW;
void main(){
  int i = gl_InstanceID; vId = i; vec3 C, X, Y; float on = 1.;
  if (i < 4) { C = uDisc[i].xyz; X = uDiscX[i].xyz * uDisc[i].w; Y = uDiscY[i].xyz * uDisc[i].w; on = step(.01, uDiscY[i].w); }
  else { vec4 b = uWinB[i - 4]; C = vec3(b.xy, ${f(ROOM.z0)}); X = vec3(b.z, 0., 0.); Y = vec3(0., b.w, 0.); }
  float len = (C.y + length(Y) + .3) / max(uSunDir.y, .1);
  vec3 D = -uSunDir * len; vFlip = dot(cross(X, D), Y);
  vW = C + (X * position.x + Y * position.z) * 1.03 + D * (position.y + .5);
  gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.);
  if (on < .5) gl_Position = vec4(2., 2., 2., 1.);
}`;
const BEAM_F = /* glsl */`precision highp sampler3D;
${COMMON}
uniform vec4 uWinB[8]; uniform float uRays, uTime, uDirect; uniform sampler3D uNoise;
flat in int vId; flat in float vFlip; in vec3 vW;
void main(){
  if (gl_FrontFacing == (vFlip > 0.)) discard;                  // back faces only: also right with the camera inside
  vec3 ro = cameraPosition, rd = normalize(vW - ro), L = uSunDir, C, X, Y; vec2 R; float on = 1.; int i = vId; bool disc = i < 4;
  if (disc) { C = uDisc[i].xyz; X = uDiscX[i].xyz; Y = uDiscY[i].xyz; R = uDisc[i].ww; on = uDiscY[i].w; }
  else { vec4 b = uWinB[i - 4]; C = vec3(b.xy, ZW); X = vec3(1., 0., 0.); Y = vec3(0., 1., 0.); R = b.zw; }
  vec3 N = cross(Y, X); float nl = dot(L, N); if (abs(nl) < .06) discard;
  float s0 = dot(C - ro, N) / nl, ds = -dot(rd, N) / nl; vec3 q0 = ro + L * s0 - C, dq = rd + L * ds;
  vec2 a0 = vec2(dot(q0, X), dot(q0, Y)) / R, da = vec2(dot(dq, X), dot(dq, Y)) / R;
  float ta = .05, tb = ${big('80.', 150)}; clipSlab(s0, ds, 0., ${big('60.', 130)}, ta, tb); clipSlab(ro.y, rd.y, 0., 30., ta, tb); clipSlab(ro.z, rd.z, ZW, ${f(ROOM.z1)}, ta, tb);
  if (tb <= ta || !clipCircle(a0, da, ta, tb)) discard;
  float len = tb - ta, ph = phase(dot(rd, L)); vec3 c = vec3(0.);
  for (int j = 0; j < 3; j++) {
    float t = ta + len * (float(j) + .5) / 3.; vec2 q = a0 + da * t; float e = 1. - dot(q, q);
    if (disc) { vec4 g = glassTile(q, uDiscX[i].w); c += vivid(g.rgb, 1.25) * g.a * exp(-(s0 + ds * t) * .22) * smoothstep(0., .3, e); }
    else { vec2 w = C.xy + q * R; vec4 s = winAt(w); float st = texture(uNoise, vec3(w * vec2(.21, .13), uTime * .006)).r;
      c += vivid(s.rgb, 1.7) * s.a${OUTDOOR ? ' * smoothstep(.04, .2, max(s.r, max(s.g, s.b)) - min(s.r, min(s.g, s.b)))' : ''} * (pow(smoothstep(.3, .76, st), 1.5) * 1.9 + .03) * smoothstep(0., .25, e) * exp((ZW - (ro + rd * t).z) * ${big('.035', 0.035 * DEEP)}); }
  }
  c *= len / 3. * ph * on * uRays;
  c *= disc ? mix(uSunCol, vec3(lum(uSunCol)), .72) * .2 : mix(uSunCol, vec3(lum(uSunCol)), .22) * ${OUTDOOR ? big('.0035', 0.0035 * DEEP) : big('.008', 0.008 * DEEP)};
  // readability: shafts step back in front of a standing disc
  float m = 0.;
  for (int k = 0; k < 4; k++) { if (uDiscY[k].w < .01) continue; vec3 n = cross(uDiscY[k].xyz, uDiscX[k].xyz); float dn = dot(rd, n);
    if (abs(dn) < .02) continue; float t = dot(uDisc[k].xyz - ro, n) / dn; vec3 q = ro + rd * t - uDisc[k].xyz;
    if (t > 0.) m = max(m, smoothstep(1.06, .98, length(q) / max(uDisc[k].w, .01)) * uDiscY[k].w); }
  c *= 1. - m * mix(.4, .88, smoothstep(4., 10., ro.y));
  c = c / (1. + lum(c) * .9); if (!(lum(c) >= 0. && lum(c) < 1e3)) c = vec3(0.);
  gl_FragColor = vec4(c * uDirect, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

// ---------- noise ----------
function noiseTexture() { // 32^3 tileable value noise, two octaves
  const n = 32, rnd = mulberry32(0x5afe11), lat = (m) => Float32Array.from({ length: m * m * m }, rnd);
  const A = lat(8), B = lat(16), data = new Uint8Array(n * n * n), s = (t) => t * t * (3 - 2 * t);
  const at = (g, m, x, y, z) => {
    const u = x / n * m, v = y / n * m, w = z / n * m, i = u | 0, j = v | 0, k = w | 0, a = s(u - i), b = s(v - j), c = s(w - k);
    const G = (p, q, r) => g[((r % m) * m + (q % m)) * m + (p % m)], X = (q, r) => G(i, q, r) * (1 - a) + G(i + 1, q, r) * a;
    return (X(j, k) * (1 - b) + X(j + 1, k) * b) * (1 - c) + (X(j, k + 1) * (1 - b) + X(j + 1, k + 1) * b) * c;
  };
  for (let z = 0, o = 0; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const v = at(A, 8, x, y, z) * 0.65 + at(B, 16, x, y, z) * 0.35;
    data[o++] = Math.max(0, Math.min(255, ((v - 0.5) * 1.5 + 0.5) * 255));
  }
  const t = new THREE.Data3DTexture(data, n, n, n);
  t.format = THREE.RedFormat; t.type = THREE.UnsignedByteType; t.unpackAlignment = 1;
  t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.needsUpdate = true;
  return t;
}

export function createVol(ctx) {
  const { U, renderer, scene } = ctx, tw = (k, d) => { const v = ctx.tw?.(k); return Number.isFinite(v) ? v : d; };
  const noise = noiseTexture();
  let tier = ctx.tier ?? 2, failed = false;

  const own = {
    uNoise: { value: noise }, uRays: { value: 1 }, uDust: { value: 1 },
    uPuff: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, 0, 0, 0)) }, uPuffCol: { value: [0, 1, 2, 3].map(() => new THREE.Vector3()) },
  };
  const world = { uSunDir: U.uSunDir, uSunCol: U.uSunCol, uDisc: U.uDisc, uDiscX: U.uDiscX, uDiscY: U.uDiscY, uWinTex: U.uWinTex, uGlassTex: U.uGlassTex, uTime: U.uTime };
  const raw = (fragmentShader, uniforms) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VERT, fragmentShader, uniforms, depthTest: false, depthWrite: false, blending: THREE.NoBlending });
  const march = raw(MARCH, { ...world, ...own, uHit: U.uHit, uGlow: U.uGlow, uGlowCol: U.uGlowCol,
    uDepth: { value: null }, uProjInv: { value: null }, uCamW: { value: null }, uCam: { value: new THREE.Vector3() }, uRes: { value: new THREE.Vector2(1, 1) },
    uSteps: { value: 12 }, uDSteps: { value: 3 } });
  const blur = raw(BLUR, { uTex: { value: null }, uDir: { value: new THREE.Vector2() } });

  const tri = new THREE.BufferGeometry();
  tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const quad = new THREE.Mesh(tri, march), qcam = new THREE.Camera(); quad.frustumCulled = false;
  const mkRT = () => { const r = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); r.texture.generateMipmaps = false; return r; };
  const A = mkRT(), B = mkRT(), out = { texture: A.texture, w: 4, h: 4 };

  // fallback beams. Without post they are added after sRGB encoding, where light counts far more: dim them
  const uDirect = { value: 1 };
  const cyl = new THREE.CylinderGeometry(1, 1, 1, 28, 1, false), g = new THREE.InstancedBufferGeometry();
  g.index = cyl.index; g.setAttribute('position', cyl.attributes.position); g.instanceCount = NEW_WORLD ? 4 : OUTDOOR ? 4 + FRAMES.length : 12;
  const winB = OUTDOOR ? [] : [new THREE.Vector4(R.x, R.y, R.r, R.r)];
  // a rectangle inside its ellipse: sqrt2 wider, the window texture then trims it to the true shape
  for (const l of NEW_WORLD ? [] : OUTDOOR ? FRAMES.map((w) => ({ ...w, y1: w.ys + w.w * 0.854 })) : WIN.lancets.concat(WIN.low)) winB.push(new THREE.Vector4(l.x, (l.y0 + l.y1) / 2, l.w * 0.71, (l.y1 - l.y0) * 0.71));
  const beams = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: BEAM_V, fragmentShader: BEAM_F, uniforms: { ...world, ...own, uWinB: { value: winB }, uDirect },
    transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor }));
  while (winB.length < 8) winB.push(new THREE.Vector4());
  beams.name = 'vol-beams'; beams.frustumCulled = false; beams.renderOrder = 8; beams.visible = false; scene.add(beams);

  // glass dust: one slot per disc
  const puffs = own.uPuff.value, cols = own.uPuffCol.value, tmp = new THREE.Color();
  ctx.bus?.on('break', (e) => {
    const i = (e?.disc ?? 0) & 3; if (!e?.pos) return;
    puffs[i].set(e.pos.x, e.pos.y, e.pos.z, 1);
    tmp.setHex(RING_COLORS[Math.max(0, Math.min(4, ((e.ring || 1) - 1) >> 1))]);
    const s = U.uSunCol.value, m = Math.max(tmp.r, tmp.g, tmp.b, 0.01);
    cols[i].set(s.r * (0.25 + 0.6 * tmp.r / m), s.g * (0.25 + 0.6 * tmp.g / m), s.b * (0.4 + 0.9 * tmp.b / m)).multiplyScalar(0.3);
  });
  ctx.bus?.on('stage', () => { for (const p of puffs) p.w *= 0.4; });

  const useMarch = () => tier > 0 && !failed && !!ctx.api?.post?.volReady;
  function draw(mat, rt) { quad.material = mat; renderer.setRenderTarget(rt); renderer.render(quad, qcam); }

  return {
    update(dt) {
      own.uRays.value = tw('rays', 1); own.uDust.value = tw('dust', 1);
      for (const p of puffs) p.w = p.w > 0.004 ? p.w * Math.exp(-dt * 0.75) : 0;
      uDirect.value = ctx.api?.post?.render ? 1 : 0.22;
      beams.visible = own.uRays.value > 0.001 && !useMarch();
    },
    setTier(t) { tier = t; march.uniforms.uSteps.value = (BIG ? (OUTDOOR ? [8, 10, 18, 28] : [8, 10, 16, 26]) : OUTDOOR ? [8, 8, 14, 22] : [8, 8, 12, 20])[t] ?? 12; march.uniforms.uDSteps.value = [2, 2, 3, 5][t] ?? 3; },
    // Called by post after the scene pass. depth = resolved depth texture, w/h = full size in pixels.
    // Returns {texture (rgb light, a view depth), w, h} or null. Leaves the render target to the caller.
    render(depth, w, h) {
      own.uRays.value = tw('rays', 1);
      if (!depth || !useMarch() || own.uRays.value <= 0.001) return null;
      try {
        // quarter size, but never below ~150 px on the short side (small phones at a low pixel ratio)
        const div = Math.max(2, Math.min(tier >= 3 ? 3 : 4, Math.min(w, h) / 150)), lw = Math.max(1, Math.round(w / div)), lh = Math.max(1, Math.round(h / div));
        if (A.width !== lw || A.height !== lh) { A.setSize(lw, lh); B.setSize(lw, lh); out.w = lw; out.h = lh; }
        const u = march.uniforms, cam = ctx.camera;
        u.uDepth.value = depth; u.uProjInv.value = cam.projectionMatrixInverse; u.uCamW.value = cam.matrixWorld;
        u.uCam.value.setFromMatrixPosition(cam.matrixWorld); u.uRes.value.set(lw, lh);
        draw(march, A);
        blur.uniforms.uTex.value = A.texture; blur.uniforms.uDir.value.set(1 / lw, 0); draw(blur, B);
        blur.uniforms.uTex.value = B.texture; blur.uniforms.uDir.value.set(0, 1 / lh); draw(blur, A);
        u.uDepth.value = null; return out;
      } catch (e) { failed = true; console.error('[glass] vol march off, beams on', e); return null; }
    },
    dispose() { A.dispose(); B.dispose(); noise.dispose(); scene.remove(beams); },
  };
}

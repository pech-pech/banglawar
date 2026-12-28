// WATER (owner: W). Lake, river, great waterfall, side falls, spray, mist, rainbow.
// 5 draw calls: surface, falls, drops, mist, bow. Tier 2 adds a dino-only mirror pass, tier 3 a full mirror pass.
import * as THREE from '../vendor/three.module.js';
import { ATMOS_GLSL, atmosUniforms } from './atmos.js';
import { BIG, TAU, clamp, lerp, smooth, mulberry32, groundY, edgeT, ISLANDS, LAKE, RIVER, FALLS, ISLETS, rimZ, CLOUD_Y } from './layout.js';

const REFL_LAYER = 7;            // admin default: private layer used by the tier 2 dino mirror
const RIPPLES = 8;
const LIP_Z = rimZ();
const VT = 25, G = 9.8;          // terminal speed of falling water, gravity
const drop = (t) => (VT * VT / G) * Math.log(Math.cosh(G * t / VT));
const throwOut = (v, t) => v * (1 - Math.exp(-0.35 * t)) / 0.35;

// ---------------------------------------------------------------- levels (shared by CPU and mesh)
const riverMid = (z) => RIVER.x + 1.2 * Math.sin(z * 0.16) * smooth(RIVER.z0, RIVER.z0 + 8, z) * (1 - smooth(-160, -150, z));
function level(x, z) { // still water height of the lake + river sheet (ignores whether there is water here)
  const y = lerp(LAKE.y, FALLS.topY, smooth(RIVER.z0 + 2, RIVER.z0 + 16, z));
  return z > RIVER.z0 ? y - 2.6 * smooth(0.93, 1.0, edgeT(ISLANDS[1], x, z)) ** 2 : y;
}
function inBasin(x, z) {
  if (Math.hypot(x - LAKE.x, z - LAKE.z) < LAKE.r * 1.22) return true;
  return z > RIVER.z0 - 4 && z < LIP_Z + 3 && Math.abs(x - riverMid(z)) < RIVER.half * 1.45;
}
const waveY = (x, z, t) => 0.026 * Math.sin(0.55 * x + 0.35 * z + 1.1 * t) + 0.018 * Math.sin(-0.4 * x + 0.8 * z + 1.5 * t + 1.3) + 0.011 * Math.sin(1.3 * x - 0.9 * z + 2.1 * t);

// ---------------------------------------------------------------- one tiling texture: RG slope, B soft noise, A caustic web
function makeNoiseTex(seed) {
  const N = 256, rnd = mulberry32(seed ^ 0x57a7e5), H = new Float32Array(N * N), W = new Float32Array(N * N);
  let amp = 0.5;
  for (let f = 4; f <= 64; f *= 2, amp *= 0.56) {
    const g = new Float32Array(f * f); for (let i = 0; i < g.length; i++) g[i] = rnd() * 2 - 1;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const u = x / N * f, v = y / N * f, xi = u | 0, yi = v | 0, a = u - xi, b = v - yi, s = a * a * a * (a * (a * 6 - 15) + 10), t = b * b * b * (b * (b * 6 - 15) + 10), x1 = (xi + 1) % f, y1 = (yi + 1) % f;
      H[y * N + x] += amp * lerp(lerp(g[yi * f + xi], g[yi * f + x1], s), lerp(g[y1 * f + xi], g[y1 * f + x1], s), t);
    }
  }
  const C = 9, px = [], py = []; for (let i = 0; i < C * C; i++) { px.push(rnd()); py.push(rnd()); }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const h = H[y * N + x], u = x / N * C + h * 0.5, v = y / N * C + H[y * N + ((x + 90) % N)] * 0.5, xi = Math.floor(u), yi = Math.floor(v); let d1 = 9, d2 = 9;
    for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) {
      const k = ((yi + j + C) % C) * C + ((xi + i + C) % C), dx = xi + i + 0.1 + 0.8 * px[k] - u, dy = yi + j + 0.1 + 0.8 * py[k] - v, d = Math.sqrt(dx * dx + dy * dy);
      if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
    }
    W[y * N + x] = Math.exp(-(d2 - d1) * 7);
  }
  let lo = 9, hi = -9; for (const h of H) { if (h < lo) lo = h; if (h > hi) hi = h; }
  const D = new Uint8Array(N * N * 4), b8 = (v) => clamp(Math.round(v * 255), 0, 255);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x, dx = H[y * N + ((x + 1) % N)] - H[y * N + ((x + N - 1) % N)], dy = H[((y + 1) % N) * N + x] - H[((y + N - 1) % N) * N + x];
    D[i * 4] = b8(0.5 + dx * 3.2); D[i * 4 + 1] = b8(0.5 + dy * 3.2); D[i * 4 + 2] = b8((H[i] - lo) / (hi - lo)); D[i * 4 + 3] = b8(W[i]);
  }
  const t = new THREE.DataTexture(D, N, N, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}
// Shore silhouette as seen from the lake, for cheap mirrored hills. R = height at radius SKR / 24.
const SKR = 34;
function makeSkylineTex() {
  const N = 256, D = new Uint8Array(N * 4), rnd = mulberry32(77);
  for (let i = 0; i < N; i++) {
    const a = i / N * TAU, c = Math.cos(a), s = Math.sin(a); let m = 0;
    for (let r = 27; r < 80; r += 1.5) { const g = groundY(LAKE.x + c * r, LAKE.z + s * r); if (g !== null) m = Math.max(m, (g - LAKE.y) * SKR / r); }
    D[i * 4] = clamp(Math.round((m + rnd() * 0.5) / 24 * 255), 0, 255); D[i * 4 + 3] = 255;
  }
  const t = new THREE.DataTexture(D, N, 1, THREE.RGBAFormat); t.wrapS = THREE.RepeatWrapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}

// ---------------------------------------------------------------- shared GLSL
const DECL = [['float', 'uTime'], ['vec3', 'uWind'], ['float', 'uGust'], ['vec3', 'uSunDir'], ['vec3', 'uSunCol'], ['vec3', 'uSkyTop'], ['vec3', 'uSkyHor'], ['vec3', 'uSkyGlow'], ['vec3', 'uFogCol'], ['float', 'uNight'], ['float', 'uDusk']];
const missing = (src) => DECL.filter(([, n]) => !new RegExp('uniform[^;]*\\b' + n + '\\b').test(src)).map(([t, n]) => `uniform ${t} ${n};`).join('\n'); // atmos may already declare some
const vHead = 'precision highp float;\n' + missing('') + '\n';
const fHead = 'precision highp float;\n' + ATMOS_GLSL + '\n' + missing(ATMOS_GLSL) + `
uniform sampler2D uNoise;
vec3 wAmb(){ return mix(uSkyHor, uSkyTop, 0.45); }
vec3 wSky(vec3 r){
  float h = clamp(r.y, 0.0, 1.0), s = max(dot(r, uSunDir), 0.0);
  vec3 c = mix(uSkyHor, uSkyTop, pow(h, 0.6));
  float away = 0.5 - 0.5 * dot(r.xz, uSunDir.xz) / max(length(r.xz) * length(uSunDir.xz), 0.001);
  c = mix(c, uSkyTop * 1.5 + uSkyHor * 0.12, 0.6 * away * away); // the sky opposite the sun is cooler
  return mix(c, uSkyGlow, clamp(0.55 * pow(s, 5.0) + 0.45 * pow(s, 40.0), 0.0, 1.0) * (1.0 - 0.6 * uNight));
}
vec4 wOut(vec3 premul, float a, vec3 p){ // fog on a premultiplied colour
  a = clamp(a, 0.0, 1.0);
  vec3 c = applyAtmos(premul / max(a, 0.02), p, cameraPosition) * max(a, 0.02) * step(0.0005, a);
  return vec4(min(max(c, 0.0), 24.0), a);
}
`;

const LAKE_V = vHead + `
attribute vec2 aW; varying vec3 vP; varying vec2 vW; varying vec4 vR; uniform mat4 uReflM;
void main(){
  vec3 p = position; float t = uTime, k = clamp(aW.x, 0.0, 1.0);
  p.y += k * (0.026*sin(0.55*p.x+0.35*p.z+1.1*t) + 0.018*sin(-0.4*p.x+0.8*p.z+1.5*t+1.3) + 0.011*sin(1.3*p.x-0.9*p.z+2.1*t));
  vP = p; vW = aW; vR = uReflM * vec4(p, 1.0);
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;
const LAKE_F = fHead + `
varying vec3 vP; varying vec2 vW; varying vec4 vR;
uniform sampler2D uSkyline, uRefl; uniform float uReflOn, uCaus; uniform vec2 uDrift; uniform vec4 uRip[${RIPPLES}]; uniform int uRipN;
vec2 sl(vec4 t){ return t.rg * 2.0 - 1.0; }
void main(){
  float depth = vW.x, flow = vW.y;
  if (depth < -0.12) discard;
  vec2 p = vP.xz; vec3 toC = cameraPosition - vP; float dist = length(toC); vec3 V = toC / dist;
  float speed = flow * (0.9 + 3.4 * flow);
  float a0 = fract(uTime * 0.55), a1 = fract(uTime * 0.55 + 0.5), mixP = abs(a0 * 2.0 - 1.0);
  vec2 f0 = vec2(0.0, speed * (a0 - 0.5) / 0.55), f1 = vec2(0.0, speed * (a1 - 0.5) / 0.55);
  // wind patches: rough cat's paws run over the calm mirror
  float paw = texture2D(uNoise, p * 0.012 - uDrift * 0.02).b;
  float rough = smoothstep(0.42, 0.75, paw + 0.22 * uGust) ;
  vec4 s0 = texture2D(uNoise, (p - f0) * vec2(0.115, 0.095) - uDrift * 0.11);
  vec4 s1 = texture2D(uNoise, (p.yx - f1.yx) * 0.083 + uDrift.yx * 0.05 + 0.37);
  vec4 s2 = texture2D(uNoise, p * 0.029 - uDrift * 0.03 + 0.11);
  vec2 g = sl(s0) * mix(1.0, 1.0 - mixP * 0.6, flow) + sl(s1).yx * 0.8;
  float amp = mix(0.045, 0.15, rough) + 0.22 * flow;
  g = g * amp + sl(s2) * 0.07;
  // ripple rings
  float ring = 0.0;
  for (int i = 0; i < ${RIPPLES}; i++) {
    if (i >= uRipN) break;
    vec4 r = uRip[i]; float age = uTime - r.z; vec2 d = p - r.xy; float l = length(d) + 0.001;
    if (age < 0.0 || age > 6.0 || l > age * 1.7 + 2.0) continue;
    float R = age * 1.7, q = l - R, e = exp(-q * q * 0.9) * exp(-age * 0.65) * r.w * smoothstep(0.0, 0.12, age);
    g += d / l * cos(q * 5.5) * e * 0.5; ring += e * max(0.0, sin(q * 5.5 + 0.8));
  }
  vec3 N = normalize(vec3(-g.x, 1.0, -g.y));
  float nv = max(dot(N, V), 0.02), F = 0.02 + 0.98 * pow(1.0 - nv, 5.0);
  F = min(F * mix(0.88, 0.70, smoothstep(12.0, 90.0, dist)), 0.85);
  // mirrored world
  vec3 R = reflect(-V, N); R.y = abs(R.y) + 0.015 + 0.13 * (1.0 - flow) * smoothstep(0.35, 0.0, V.y); // far waves lean to the viewer, so the mirror looks higher up the sky
  R = normalize(R);
  vec3 sky = wSky(R), amb = wAmb();
  vec2 o = p - vec2(${LAKE.x.toFixed(1)}, ${LAKE.z.toFixed(1)}), rd = normalize(R.xz + 1e-5);
  float b = dot(o, rd), c = dot(o, o) - ${(SKR * SKR).toFixed(1)}, tt = -b + sqrt(max(b * b - c, 0.0)); vec2 hp = o + rd * tt;
  float hy = R.y / max(length(R.xz), 0.05) * tt, sk = texture2D(uSkyline, vec2(atan(hp.y, hp.x) / 6.2831853, 0.5)).r * 24.0;
  float hill = smoothstep(sk + 0.7, sk - 0.5, hy);
  sky = mix(sky, amb * vec3(0.20, 0.27, 0.17) + uSunCol * vec3(0.035, 0.035, 0.012), hill * 0.85 * (1.0 - flow));
  vec2 ruv = vR.xy / max(vR.w, 0.001) + g * vec2(0.35, 0.5) * (1.0 / (1.0 + dist * 0.03));
  vec4 rt = texture2D(uRefl, clamp(ruv, 0.002, 0.998));
  float ra = uReflOn > 1.5 ? 1.0 : clamp(rt.a, 0.0, 1.0);
  sky = mix(sky, sky * (1.0 - ra) + min(rt.rgb, vec3(12.0)), step(0.5, uReflOn) * (1.0 - smoothstep(0.02, 0.3, flow)));
  // sun path: sharp sparkles over a soft broad sheen
  vec3 H = normalize(V + uSunDir); vec2 gs = g + (sl(s0) - sl(s1)) * (0.05 + 0.07 * rough);
  float nh = max(dot(normalize(vec3(-gs.x, 1.0, -gs.y)), H), 0.0), up = smoothstep(-0.02, 0.08, uSunDir.y);
  vec3 sun = uSunCol * up * (pow(nh, 900.0) * 7.0 + pow(nh, 90.0) * 0.35) * (0.15 + F * 2.2);
  // body: light lost on the way to the bed and back
  float dd = max(depth, 0.0), path = dd * (1.0 + 0.7 / max(nv, 0.3));
  float T = exp(-path * 0.42);
  vec3 deep = mix(vec3(0.030, 0.30, 0.30), vec3(0.008, 0.10, 0.17), smoothstep(0.3, 3.6, dd));
  float lit = 0.35 + 0.65 * max(uSunDir.y, 0.0);
  vec3 body = deep * (amb * 1.3 + uSunCol * 0.27 * lit);
  body += vec3(0.02, 0.20, 0.17) * uSunCol * pow(max(dot(-V, uSunDir), 0.0), 3.0) * (0.25 + 3.0 * abs(g.x + g.y)); // light through the crests
  float a = 1.0 - T * (1.0 - F);
  vec3 col = body * (1.0 - T) * (1.0 - F) + sky * F + sun;
  // caustic web on the shallow bed (additive: the bed itself is drawn by terrain below)
  if (uCaus > 0.5) {
    vec2 bp = p - V.xz / max(V.y, 0.25) * dd * 0.6;
    float c1 = texture2D(uNoise, bp * 0.075 + vec2(uTime * 0.012, uTime * 0.009) + g * 0.05).a, c2 = texture2D(uNoise, bp.yx * 0.093 - vec2(uTime * 0.011, -uTime * 0.013)).a;
    float cs = pow(min(c1, c2) * 1.35, 2.0) * smoothstep(0.05, 0.6, dd) * exp(-dd * 0.55);
    col += (uSunCol * (0.10 + 0.25 * max(uSunDir.y, 0.0)) + amb * 0.12) * vec3(0.75, 1.0, 0.85) * cs * (1.0 - F) * 1.25 * (1.0 - flow * 0.75) / (1.0 + dist * 0.012);
  }
  // foam: lace along the shore, streaks in the river, boil at the lip
  float lace = s0.a * 0.55 + s1.a * 0.45, n = s0.b * 0.5 + s1.b * 0.5;
  float wash = 0.20 + 0.10 * sin(uTime * 0.7 + s2.b * 9.0);
  float foam = smoothstep(wash + 0.22, wash - 0.08, depth + (n - 0.5) * 0.5) * (0.25 + 0.75 * smoothstep(0.25, 0.6, lace + n * 0.35)) * 0.75;
  foam += smoothstep(0.05, 0.0, abs(depth - wash - 0.32 + (n - 0.5) * 0.35)) * 0.30 * smoothstep(0.3, 0.6, lace);
  vec2 wv = vec2((s2.b - 0.5) * 2.6 + (s1.b - 0.5) * 0.7, (s0.b - 0.5) * 3.0);
  float st = mix(texture2D(uNoise, (p + wv - f0) * vec2(0.26, 0.062)).b, texture2D(uNoise, (p + wv - f1) * vec2(0.26, 0.062) + 0.4).b, mixP) * 0.72 + n * 0.30;
  float edge = 1.0 - smoothstep(0.15, 0.8, depth);
  float fs = texture2D(uNoise, (p + wv * 0.6 - f0) * vec2(0.9, 0.16)).b;
  foam += flow * smoothstep(0.72 - 0.42 * flow * flow - 0.14 * edge, 0.98 - 0.16 * flow, st + 0.05 * lace + (fs - 0.5) * 0.42);
  foam = clamp(foam + ring * 0.12, 0.0, 1.0) * smoothstep(-0.1, 0.03, depth);
  vec3 fc = vec3(0.90, 0.95, 0.96) * (amb * 0.85 + uSunCol * (0.09 + 0.24 * max(uSunDir.y, 0.0))) * (0.45 + 0.8 * n);
  col = mix(col, fc, foam * 0.9); a = mix(a, 1.0, foam * 0.9);
  col += vec3(0.05, 0.75, 0.62) * ring * uNight * 0.55; // moonlit plankton wakes where something steps
  float sh = smoothstep(-0.10, 0.10, depth);
  gl_FragColor = wOut(col * sh, a * sh, vP);
}`;

const FALL_V = vHead + `
attribute vec4 aA; attribute vec4 aB; // aA: u, tau, life 0..1, width m. aB: outward xz, seed, kind (0 back 1 main 2 strands 3 thin)
varying vec4 vA; varying vec2 vB; varying vec3 vP;
void main(){
  vec3 p = position; float t = max(aA.y, 0.0), k = aB.w > 2.5 ? 0.075 : 0.022;
  p.xz += uWind.xz * k * t * t * (0.75 + 0.25 * sin(uTime * 0.6 - t * 0.9));
  p.xz += aB.xy * sin(uTime * 1.3 - t * 2.6 + aA.x * 5.0 + aB.z) * 0.10 * t;
  vP = p; vA = aA; vB = aB.zw; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;
const FALL_F = fHead + `
varying vec4 vA; varying vec2 vB; varying vec3 vP;
void main(){
  float u = vA.x, tau = vA.y, life = vA.z, X = (u - 0.5) * vA.w, k = vB.y, t = max(tau, 0.0);
  float main_ = step(k, 1.5), str = step(1.5, k) * step(k, 2.5), thin = step(2.5, k);
  float w = texture2D(uNoise, vec2(X * 0.03 + vB.x, tau * 0.06 - uTime * 0.03)).b - 0.5;
  // tau is seconds since the lip, so (tau - time) slides exactly with the falling water
  float s = tau - uTime * (0.92 + 0.08 * k * 0.33);
  float big = texture2D(uNoise, vec2(X * 0.045 + vB.x + w * 0.05, s * 0.31 + abs(u - 0.5) * 0.22)).b;
  float mid = texture2D(uNoise, vec2(X * 0.12 + vB.x * 1.7 + w * 0.10, s * 0.17)).b;
  vec4 fi = texture2D(uNoise, vec2(X * 0.42 + vB.x * 2.3 + w * 0.25, s * 0.11 + 0.3));
  float d = big * 0.50 + mid * 0.32 + fi.b * 0.26; d = clamp((d - 0.54) * 2.7 + 0.5, 0.0, 1.0);
  float e = abs(u * 2.0 - 1.0), rag = e + (mid - 0.5) * 0.55 + (fi.b - 0.5) * 0.35 + thin * (0.75 * smoothstep(0.0, -1.6, tau) + 0.55 * smoothstep(0.9, -0.1, tau)) + (1.0 - thin) * 0.16 * smoothstep(0.35, -0.2, tau);
  float side = 1.0 - smoothstep(mix(0.80, 0.45, life), mix(1.0, 0.95, life), rag);
  float th = mix(-0.35, 0.42, smoothstep(0.0, 0.9, life)) + str * 0.42 + thin * (0.12 + 0.03 * t);
  float a = smoothstep(th, th + 0.38, d) * side;
  a = mix(a, side * (0.55 + 0.45 * d), step(k, 0.5) * 0.6 * (1.0 - 0.6 * life));
  a *= mix(1.0, 0.82, main_) * (1.0 - smoothstep(0.70, 0.98, life + (big - 0.5) * 0.25));
  a *= mix(smoothstep(-0.55, -0.1, tau), smoothstep(-0.45, 0.2, tau), thin);
  vec3 V = normalize(vP - cameraPosition); float fw = max(dot(V, uSunDir), 0.0), up = smoothstep(-0.05, 0.08, uSunDir.y);
  vec3 amb = wAmb();
  float glass = (1.0 - smoothstep(0.0, 0.5, t)) * (1.0 - thin * 0.8);    // clear green tongue right after the lip
  vec3 alb = mix(vec3(0.42, 0.62, 0.76), vec3(1.0), smoothstep(0.15, 0.85, d + life * 0.25));
  vec3 col = alb * (amb * (0.34 + 0.74 * d * d) + uSunCol * up * (0.03 + 0.17 * d * d * (1.0 - 0.7 * fw)));
  col += uSunCol * up * (0.17 * pow(fw, 4.0) + 0.42 * pow(fw, 24.0)) * mix(1.0, 0.35, d) * (0.45 + 0.9 * e * e); // backlit edges and gaps burn gold
  col = mix(col, vec3(0.05, 0.26, 0.27) * (amb * 1.5 + uSunCol * (0.2 + 0.5 * fw)) + amb * 0.22 + fi.b * fi.b * amb * 0.5, glass * 0.55);
  gl_FragColor = wOut(col * a, a, vP);
}`;

const DROP_V = vHead + `
attribute vec4 aS; attribute vec4 aO; varying vec2 vQ; varying vec3 vP; varying float vF;
void main(){ // aO: lip xyz, throw speed. aS: phase, side m, tau max, size
  float T = aS.z, ph = fract(uTime / T + aS.x), t = ph * T;
  float ch = cosh(${(G / VT).toFixed(4)} * t), y = ${(VT * VT / G).toFixed(3)} * log(ch), v = ${VT.toFixed(1)} * tanh(${(G / VT).toFixed(4)} * t);
  vec3 c = aO.xyz + vec3(aS.y * (1.0 + 0.22 * t), -y, aO.w * (1.0 - exp(-0.35 * t)) / 0.35);
  c.xz += uWind.xz * 0.05 * t * t;
  vec3 cr = vec3(viewMatrix[0][0], 0.0, viewMatrix[2][0]);
  float w = aS.w * (0.6 + 0.35 * t);
  vP = c + normalize(cr + 1e-5) * position.x * w + vec3(0.0, position.y * (w * 1.2 + v * 0.075), 0.0);
  vQ = position.xy * 2.0; vF = smoothstep(0.0, 0.06, ph) * smoothstep(1.0, 0.7, ph);
  gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0);
}`;
const DROP_F = fHead + `
varying vec2 vQ; varying vec3 vP; varying float vF;
void main(){
  float a = max(0.0, 1.0 - dot(vQ, vQ)); a = a * a * vF * 0.75;
  vec3 V = normalize(vP - cameraPosition); float fw = max(dot(V, uSunDir), 0.0);
  vec3 c = wAmb() * 0.9 + uSunCol * smoothstep(-0.05, 0.08, uSunDir.y) * (0.22 + 0.9 * pow(fw, 6.0));
  gl_FragColor = wOut(c * a, a, vP);
}`;

const MIST_V = vHead + `
attribute vec4 aS; attribute vec4 aO; attribute vec4 aM; // aO: origin, size. aS: phase, period, rise, windage. aM: drift xz, alpha, kind (0 plume 1 spray 2 lake wisp)
varying vec2 vQ; varying vec3 vP; varying float vF; varying vec3 vS; uniform float uTan;
void main(){
  float ph = fract(uTime / aS.y + aS.x), age = ph * aS.y, k = aM.w;
  vec3 c = aO.xyz + vec3(aM.x, aS.z, aM.y) * mix(ph, 1.0 - (1.0 - ph) * (1.0 - ph), step(k, 0.5)) + vec3(uWind.x, 0.0, uWind.z) * aS.w * age;
  float sz = aO.w * (0.45 + 0.85 * sqrt(ph));
  float r = aS.x * 6.28 + age * (fract(aS.x * 7.3) - 0.5) * 0.22; vec2 q = position.xy;
  vec2 qr = k > 1.5 ? q * vec2(1.0, 0.20) : mat2(cos(r), sin(r), -sin(r), cos(r)) * q;
  vec4 mv = viewMatrix * vec4(c, 1.0); mv.xy += qr * sz; mv.z += k < 0.5 ? sz * 0.2 : 0.0;
  vQ = q * 2.0; vS = vec3(aS.x * 9.0, k, ph); vP = c + vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]) * qr.y * sz;
  float dist = -mv.z;
  vF = aM.z * sin(3.14159 * pow(ph, 0.7)) * smoothstep(sz * 0.35 + 1.0, sz * 1.1 + 4.0, dist);
  if (k > 1.5) vF *= 0.25 + 0.75 * max(uDusk, uNight * 0.8);
  gl_Position = projectionMatrix * mv; if (vF < 0.002) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
}`;
const MIST_F = fHead + `
varying vec2 vQ; varying vec3 vP; varying float vF; varying vec3 vS;
void main(){
  float r = dot(vQ, vQ); if (r > 1.0) discard;
  float n = texture2D(uNoise, vQ * 0.17 + vS.x + vec2(0.0, -uTime * 0.012)).b, m = texture2D(uNoise, vQ * 0.45 - vS.x * 1.7 + uTime * 0.01).b;
  float body = 1.0 - r, d = clamp(body * 1.15 - 1.75 * (0.55 * n + 0.45 * m) * (1.0 - 0.45 * body) + 0.1, 0.0, 1.0);
  float a = d * vF * smoothstep(0.0, 0.5, body) * 1.6;
  vec3 V = normalize(vP - cameraPosition); float fw = max(dot(V, uSunDir), 0.0), up = smoothstep(-0.05, 0.08, uSunDir.y);
  float top = 0.5 + 0.5 * vQ.y * step(vS.y, 1.5);
  vec3 c = wAmb() * (0.72 + 0.35 * top) + uSunCol * up * (0.10 + 0.10 * top + (0.30 * pow(fw, 4.0) + 0.5 * pow(fw, 20.0)) * (1.0 - 0.5 * d));
  gl_FragColor = wOut(c * a, a, vP);
}`;

const BOW_V = `precision highp float; varying float vA; varying vec3 vP; uniform mat3 uBowM; uniform vec3 uBowC;
void main(){ vA = position.z; float a = radians(position.z); vec3 d = vec3(sin(a) * position.x, sin(a) * position.y, cos(a)); vP = uBowM * d; gl_Position = projectionMatrix * viewMatrix * vec4(uBowC + vP * 95.0, 1.0); }`;
const BOW_F = 'precision highp float; varying float vA; varying vec3 vP; uniform vec3 uSunCol; uniform float uAmt;' + `
vec3 hue(float x){ return max(vec3(1.0 - abs(x - 0.86) * 3.6, 1.0 - abs(x - 0.52) * 3.4, 1.0 - abs(x - 0.18) * 3.6), 0.0) + vec3(0.35, 0.0, 0.5) * max(0.0, 1.0 - abs(x - 0.02) * 7.0); }
void main(){
  float p = (vA - 40.2) / 2.4, s = (53.5 - vA) / 3.6;
  vec3 c = hue(clamp(p, -0.1, 1.2)) * smoothstep(-0.1, 0.1, p) * smoothstep(1.15, 0.95, p) + hue(clamp(s, -0.1, 1.2)) * smoothstep(-0.1, 0.1, s) * smoothstep(1.15, 0.95, s) * 0.28;
  c += vec3(0.05) * smoothstep(41.0, 34.0, vA) * smoothstep(30.0, 36.0, vA);
  float e = normalize(vP).y, m = smoothstep(-0.62, -0.15, e) * mix(1.0, 0.45, smoothstep(0.05, 0.6, e));
  gl_FragColor = vec4(c * uSunCol * uAmt * m, 0.0);
}`;

// ---------------------------------------------------------------- geometry
function buildSurface() {
  const cell = 0.62, x0 = LAKE.x - LAKE.r * 1.22, x1 = LAKE.x + LAKE.r * 1.22, z0 = LAKE.z - LAKE.r * 1.22, z1 = LIP_Z + 3;
  const nx = Math.ceil((x1 - x0) / cell), nz = Math.ceil((z1 - z0) / cell), id = new Int32Array((nx + 1) * (nz + 1)).fill(-1);
  const dep = new Float32Array(id.length), lev = new Float32Array(id.length);
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const x = x0 + i * cell, z = z0 + j * cell, k = j * (nx + 1) + i; lev[k] = level(x, z);
    const g = inBasin(x, z) ? groundY(x, z) : null, past = z > RIVER.z0 && edgeT(ISLANDS[1], x, z) > 0.985;
    dep[k] = g === null ? (past && edgeT(ISLANDS[1], x, z) < 1.022 && Math.abs(x - riverMid(z)) < RIVER.half * 1.05 ? 0.9 : -1) : lev[k] - g;
  }
  const pos = [], aW = [], idx = [];
  const vert = (k, i, j) => { if (id[k] < 0) { const x = x0 + i * cell, z = z0 + j * cell; id[k] = pos.length / 3; pos.push(x, lev[k], z); const r = smooth(RIVER.z0 - 9, RIVER.z0 + 3, z) * smooth(11, 5, Math.abs(x - riverMid(z))); aW.push(dep[k], r * (0.42 + 0.58 * smooth(LIP_Z - 15, LIP_Z, z))); } return id[k]; };
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1;
    if (Math.max(dep[a], dep[b], dep[c], dep[d]) < -0.12) continue;
    const A = vert(a, i, j), B = vert(b, i + 1, j), C = vert(c, i, j + 1), D = vert(d, i + 1, j + 1); idx.push(A, C, B, B, C, D);
  }
  const lo = []; // light twin for a lake seen from the other island or at low tiers: open water in 2 x 2 cells, shore as before
  for (let j = 0; j < nz; j += 2) for (let i = 0; i < nx; i += 2) {
    let open = i + 2 <= nx && j + 2 <= nz && z0 + (j + 2) * cell < RIVER.z0 - 9; for (let q = 0; open && q < 9; q++) open = dep[(j + (q / 3 | 0)) * (nx + 1) + i + q % 3] > 0.35;
    if (open) { const a = id[j * (nx + 1) + i], b = id[j * (nx + 1) + i + 2], c = id[(j + 2) * (nx + 1) + i], d = id[(j + 2) * (nx + 1) + i + 2]; lo.push(a, c, b, b, c, d); continue; }
    for (let q = 0; q < 4; q++) { const ii = i + (q & 1), jj = j + (q >> 1); if (ii >= nx || jj >= nz) continue; const a = jj * (nx + 1) + ii, b = a + 1, c = a + nx + 1, d = c + 1; if (Math.max(dep[a], dep[b], dep[c], dep[d]) < -0.12) continue; lo.push(id[a], id[c], id[b], id[b], id[c], id[d]); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aW', new THREE.Float32BufferAttribute(aW, 2)); g.setIndex(idx); g.userData = { hi: g.index, lo: new THREE.Uint16BufferAttribute(lo, 1) }; g.computeBoundingSphere(); return g;
}
const lipAt = (x) => { let z = LIP_Z - 4; while (edgeT(ISLANDS[1], x, z) < 1.014 && z < LIP_Z + 6) z += 0.1; return z; }; // the sheet hugs the rounded rim to its very end

function buildFalls(rnd) {
  const pos = [], A = [], B = [], idx = [], far = [], ends = []; // far = every other row, for the falls across the gap
  // lead(s) gives the point s metres before the lip, so the sheet slides over the edge instead of starting in the air
  const sheet = ({ cols, rows, w, spread, v0, tEnd, dir, kind, seed, lipPt, leadLen, push = 0 }) => {
    const base = pos.length / 3, side = [dir[1], -dir[0]], lead = leadLen > 0 ? 5 : 0;
    for (let j = 0; j <= rows + lead; j++) {
      const pre = j < lead, t = pre ? -(lead - j) / lead * leadLen / v0 : tEnd * Math.pow((j - lead) / rows, 1.25), T = Math.max(t, 0);
      for (let i = 0; i <= cols; i++) {
        const u = i / cols, W = w * (1 + spread * T), off = (u - 0.5) * W, L = lipPt((u - 0.5) * w, pre ? -t * v0 : 0), o = throwOut(v0, T) + push * Math.min(1, T * 2);
        const bulge = (1 - (2 * u - 1) ** 2) * 0.5 * Math.min(T, 1.5);
        pos.push(L[0] + side[0] * (off - (u - 0.5) * w) + dir[0] * (o + bulge), L[1] - drop(T) - L[2] * T + 0.04 + kind * 0.01, L[3] + side[1] * (off - (u - 0.5) * w) + dir[1] * (o + bulge));
        A.push(u, t, clamp(t / tEnd, 0, 1), W); B.push(dir[0], dir[1], seed, kind);
        if (i && j) { const n = cols + 1, q = base + j * n + i; idx.push(q - n - 1, q - 1, q - n, q - n, q - 1, q); const f = j <= lead ? 1 : (j - lead) & 1 ? 0 : 2; if (f) far.push(q - f * n - 1, q - 1, q - f * n, q - f * n, q - 1, q); }
      }
    }
  };
  // side axis for dir (0,1) is +x, so off = x offset
  const T = 3.72; // reaches FALLS.bottomY with the drag above
  const lip = (x, back) => { const X = FALLS.x + x, zl = lipAt(X), z = zl - back, sl = (level(X, zl - 0.4) - level(X, zl)) / 0.4; return [X, level(X, z), clamp(sl, 0, 1.2) * 2.4 * 0.9, z]; };
  sheet({ cols: 14, rows: 48, w: FALLS.width * 1.06, spread: 0.16, v0: 2.1, tEnd: T, dir: [0, 1], kind: 0, seed: 0.13, lipPt: lip, leadLen: 1.2 });
  sheet({ cols: 16, rows: 54, w: FALLS.width * 1.12, spread: 0.13, v0: 2.6, tEnd: T, dir: [0, 1], kind: 1, seed: 0.57, lipPt: lip, leadLen: 1.0, push: 0.25 });
  sheet({ cols: 16, rows: 54, w: FALLS.width * 1.10, spread: 0.24, v0: 3.3, tEnd: T * 0.97, dir: [0, 1], kind: 2, seed: 0.31, lipPt: lip, leadLen: 0, push: 0.5 });
  // thin threads: two islets (seen from station 0) and the front of Meadow Isle (seen from station 1)
  const thread = (cx, cz, r, yOf, ang, w, tEnd, seed) => {
    const d = [Math.cos(ang), Math.sin(ang)], sd = [d[1], -d[0]];
    sheet({ cols: 4, rows: 40, w, spread: 0.42, v0: 1.5, tEnd, dir: d, kind: 3, seed, leadLen: 2.6, lipPt: (s, back) => { const x = cx + d[0] * (r - back) + sd[0] * s, z = cz + d[1] * (r - back) + sd[1] * s; return [x, yOf(x, z), 0, z]; } });
    const k = tEnd * 0.8; ends.push([cx + d[0] * (r + throwOut(1.5, k)), yOf(cx + d[0] * r, cz + d[1] * r) - drop(k), cz + d[1] * (r + throwOut(1.5, k)), 4]);
  };
  thread(ISLETS[1].x, ISLETS[1].z, ISLETS[1].r * 0.97, () => ISLETS[1].y + 0.05, 2.25, 1.3, 2.7, 0.41);
  thread(ISLETS[3].x, ISLETS[3].z, ISLETS[3].r * 0.97, () => ISLETS[3].y + 0.05, 0.85, 1.4, 2.9, 0.95);
  // rills that slip over the rim left and right of the main fall
  const I1 = ISLANDS[1], rimAt = (I, a) => { let q = I.R * 0.6; while (edgeT(I, I.c[0] + Math.cos(a) * q, I.c[2] + Math.sin(a) * q) < 1.01) q += 0.1; return q; };
  const topOf = (I) => (x, z) => (groundY(x, z) ?? groundY(lerp(x, I.c[0], 0.025), lerp(z, I.c[2], 0.025)) ?? I.c[1] - 2.6) + 0.07;
  for (const [dx, w, tEnd, seed] of [[-7.6, 2.1, 2.9, 0.71], [8.0, 1.6, 3.2, 0.88], [-12.4, 1.0, 2.3, 0.22]]) { const a = Math.atan2(LIP_Z - I1.c[2], FALLS.x + dx - I1.c[0]); thread(I1.c[0], I1.c[2], rimAt(I1, a), topOf(I1), a, w, tEnd, seed); }
  const M = ISLANDS[0], ma = -1.22;
  thread(0, 0, rimAt(M, ma), topOf(M), ma, 1.8, 2.9, 0.05);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aA', new THREE.Float32BufferAttribute(A, 4)); g.setAttribute('aB', new THREE.Float32BufferAttribute(B, 4)); g.setIndex(idx); g.userData = { hi: g.index, lo: new THREE.Uint16BufferAttribute(far, 1) };
  return { g, ends, lip: lip(0, 0) };
}
function quads(n, attrs) {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  for (const k in attrs) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(attrs[k]), 4)); g.instanceCount = n; return g;
}

// ================================================================ createWater
export function createWater(ctx) {
  if (BIG) return import('./worlds/pools.js').then((m) => m.createPools(ctx)); // the new worlds: river, lava, ice
  const rnd = mulberry32(((ctx.seed | 0) * 31 + 4711) >>> 0), { renderer, scene, U } = ctx;
  const group = new THREE.Group(); group.name = 'water'; group.matrixAutoUpdate = false; scene.add(group);
  const noise = makeNoiseTex(20261 /* the look is fixed, not seeded */); noise.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  const skyline = makeSkylineTex();
  const black = new THREE.DataTexture(new Uint8Array(4), 1, 1); black.needsUpdate = true;
  const base = () => { const u = { ...atmosUniforms(ctx), uNoise: { value: noise } }; for (const [, n] of DECL) if (U[n]) u[n] = U[n]; return u; };
  const mat = (vs, fs, extra, o = {}) => new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, uniforms: { ...base(), ...extra }, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, forceSinglePass: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation, ...o });
  const add = (g, m, order) => { const o = new THREE.Mesh(g, m); o.renderOrder = order; o.matrixAutoUpdate = false; group.add(o); return o; };

  // --- surface
  const ripV = Array.from({ length: RIPPLES }, () => new THREE.Vector4(0, 0, -99, 0)), reflM = new THREE.Matrix4();
  const uLake = { uSkyline: { value: skyline }, uRefl: { value: black }, uReflOn: { value: 0 }, uReflM: { value: reflM }, uCaus: { value: 1 }, uDrift: { value: new THREE.Vector2() }, uRip: { value: ripV }, uRipN: { value: RIPPLES } };
  const surf = add(buildSurface(), mat(LAKE_V, LAKE_F, uLake), 5); surf.name = 'lake';

  // --- falls
  const F = buildFalls(rnd), falls = add(F.g, mat(FALL_V, FALL_F, {}), 6); falls.name = 'falls'; falls.frustumCulled = false;
  const lipP = F.lip, dO = [], dS = [], NDROP = 260;
  for (let i = 0; i < NDROP; i++) { const s = (rnd() + rnd() - 1) * FALLS.width * 0.62, z = lipAt(FALLS.x + s); dO.push(FALLS.x + s * 0.9, lipP[1] - 0.2, z, 2.4 + rnd() * 2.6); dS.push(rnd(), s * 0.35, 2.2 + rnd() * 1.4, 0.06 + rnd() * rnd() * 0.20); }
  const drops = add(quads(NDROP, { aS: dS, aO: dO }), mat(DROP_V, DROP_F, {}), 7); drops.frustumCulled = false;

  // --- mist (kinds are interleaved so a lower instance count keeps the same mix)
  const mO = [], mS = [], mM = [], NMIST = 132, zc = lipP[3];
  for (let i = 0; i < NMIST; i++) {
    const k = i % 11, a = rnd() * TAU, q = Math.sqrt(rnd());
    if (k < 4) { mO.push(FALLS.x + Math.cos(a) * q * 11, CLOUD_Y - 5 + rnd() * 4, zc + 6 + Math.sin(a) * q * 7, 13 + rnd() * 13); mS.push(rnd(), 8 + rnd() * 6, 9 + rnd() * 13, 0.25); mM.push(Math.cos(a) * 7, Math.sin(a) * 5, 0.42, 0); }
    else if (k < 8) { const t = 0.7 + rnd() * 2.6, s = rnd() < 0.5 ? -1 : 1; mO.push(FALLS.x + s * (FALLS.width * (0.32 + 0.06 * t)), lipP[1] - drop(t), zc + throwOut(2.6, t), 3.2 + t * 2.4 + rnd() * 2); mS.push(rnd(), 3 + rnd() * 2, -9 - t * 4, 0.35); mM.push(s * (1.5 + rnd() * 2), 1 + rnd() * 2, 0.22, 1); }
    else if (k < 9) { const e = F.ends[(i / 11 | 0) % F.ends.length]; mO.push(e[0], e[1] + 5, e[2], e[3] * 1.4 + rnd() * 4); mS.push(rnd(), 4 + rnd() * 2, -7, 0.4); mM.push(0, 0, 0.16, 1); }
    else { mO.push(LAKE.x + Math.cos(a) * q * 20, LAKE.y + 0.75, LAKE.z + Math.sin(a) * q * 19, 11 + rnd() * 9); mS.push(rnd(), 14 + rnd() * 9, 0.35, 0.22); mM.push(0, 0, 0.22, 2); }
  }
  const mist = add(quads(NMIST, { aS: mS, aO: mO, aM: mM }), mat(MIST_V, MIST_F, {}), 8); mist.frustumCulled = false;

  // --- rainbow: a real 42 degree ring (and faint 51 degree one) round the shadow point of the viewer
  const bp = [], bi = [], BS = 96, bands = [28, 40, 43.2, 49.5, 54]; for (let i = 0; i <= BS; i++) for (const b of bands) bp.push(Math.cos(i / BS * TAU), Math.sin(i / BS * TAU), b);
  for (let i = 0; i < BS; i++) for (let j = 0; j < 4; j++) { const q = i * 5 + j; bi.push(q, q + 1, q + 5, q + 5, q + 1, q + 6); }
  const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3)); bg.setIndex(bi);
  const bowM = new THREE.Matrix3(), uAmt = { value: 0 }, uBowC = { value: new THREE.Vector3() }, bow = add(bg, mat(BOW_V, BOW_F, { uBowM: { value: bowM }, uAmt, uBowC }), 9); bow.frustumCulled = false; bow.visible = false;

  // --- ripples
  let ripI = 0, lastX = 0, lastZ = 0, lastT = -9;
  function ripple(x, z, amp = 0.5) {
    if (surfaceAt(x, z) === null) return;
    const t = U.uTime.value; if (t - lastT < 0.15 && Math.abs(x - lastX) + Math.abs(z - lastZ) < 1) return;
    lastX = x; lastZ = z; lastT = t; ripV[ripI].set(x, z, t, amp); ripI = (ripI + 1) % Math.min(RIPPLES, uLake.uRipN.value);
  }
  const offs = [
    ctx.bus?.on('splash', (e) => e?.pos && ripple(e.pos.x, e.pos.z, e.big ? 1.1 : 0.55)),
    ctx.bus?.on('step', (e) => e?.pos && Math.abs(e.pos.z - LAKE.z) < 60 && ripple(e.pos.x, e.pos.z, e.big ? 0.75 : 0.3)),
    ctx.bus?.on('miss', (e) => e?.surface === 'water' && e.pos && ripple(e.pos.x, e.pos.z, 0.6)),
  ];
  function surfaceAt(x, z) { if (!inBasin(x, z)) return null; const g = groundY(x, z), l = level(x, z); return g !== null && l > g ? l : null; }

  // --- mirror pass
  const hdr = !!(renderer.extensions?.has?.('EXT_color_buffer_float') || renderer.extensions?.has?.('EXT_color_buffer_half_float'));
  const mCam = new THREE.PerspectiveCamera(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), clear = new THREE.Color(), BLACK = new THREE.Color(0, 0, 0);
  const plane = new THREE.Plane(), clip4 = new THREE.Vector4(), q4 = new THREE.Vector4(), upN = new THREE.Vector3(0, 1, 0), onPlane = new THREE.Vector3(LAKE.x, LAKE.y - 0.03, LAKE.z);
  const frus = new THREE.Frustum(), pv = new THREE.Matrix4(), ball = new THREE.Sphere(new THREE.Vector3(LAKE.x, LAKE.y, LAKE.z), LAKE.r + 3);
  let rt = null, frame = 0, tier = 2, scan = 0, dinosNear = false; const hidden = [], heavy = [];
  const visit = (o) => {
    if (o.isLight) o.layers.enable(REFL_LAYER);
    if (o.userData.noMirror || (o.isInstancedMesh ? o.count > 6000 : o.geometry?.isInstancedBufferGeometry && o.geometry.instanceCount > 6000)) heavy.push(o); // grass is not worth mirroring
    if (o.isSkinnedMesh) { v1.setFromMatrixPosition(o.matrixWorld); const n = Math.hypot(v1.x - LAKE.x, v1.z - LAKE.z) < 45; if (n) { dinosNear = true; (o.parent && o.parent !== scene ? o.parent : o).traverse(tag); } }
  };
  const tag = (o) => o.layers.enable(REFL_LAYER);
  function mirror() {
    const cam = ctx.camera; frame++;
    if (tier < 2 || !hdr || cam.position.y < LAKE.y + 0.4 || cam.position.distanceToSquared(ball.center) > 130 * 130) { uLake.uReflOn.value = 0; return; }
    cam.updateMatrixWorld(); pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); frus.setFromProjectionMatrix(pv);
    if (!frus.intersectsSphere(ball)) return;
    if (--scan < 0) { scan = 90; heavy.length = 0; dinosNear = false; scene.traverse(visit); }
    const full = tier >= 3; if (!full && !dinosNear) { uLake.uReflOn.value = 0; return; }
    if (!full && uLake.uReflOn.value && frame & 1) return;      // tier 2 refreshes the mirror every second frame
    const W = full ? 512 : 384, H = Math.round(clamp(W / cam.aspect, 192, 800));
    if (!rt) rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 0, depthBuffer: true }); else if (rt.width !== W || rt.height !== H) rt.setSize(W, H);
    const h = onPlane.y; // mirrored camera (proper rotation, so face winding stays right)
    v1.setFromMatrixPosition(cam.matrixWorld); v2.set(0, 0, -1).transformDirection(cam.matrixWorld).add(v1); v3.set(0, 1, 0).transformDirection(cam.matrixWorld);
    mCam.position.set(v1.x, 2 * h - v1.y, v1.z); mCam.up.set(v3.x, -v3.y, v3.z).negate(); mCam.lookAt(v2.x, 2 * h - v2.y, v2.z);
    mCam.near = cam.near; mCam.far = cam.far; mCam.updateMatrixWorld(); mCam.projectionMatrix.copy(cam.projectionMatrix);
    reflM.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(mCam.projectionMatrix).multiply(mCam.matrixWorldInverse);
    plane.setFromNormalAndCoplanarPoint(upN, onPlane).applyMatrix4(mCam.matrixWorldInverse); clip4.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
    const e = mCam.projectionMatrix.elements; q4.set((Math.sign(clip4.x) + e[8]) / e[0], (Math.sign(clip4.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); clip4.multiplyScalar(2 / clip4.dot(q4));
    e[2] = clip4.x; e[6] = clip4.y; e[10] = clip4.z + 1; e[14] = clip4.w; mCam.projectionMatrixInverse.copy(mCam.projectionMatrix).invert();
    group.visible = false; hidden.length = 0;
    if (full) { mCam.layers.set(0); for (const o of heavy) if (o.visible) { o.visible = false; hidden.push(o); } } else mCam.layers.set(REFL_LAYER);
    const old = renderer.getRenderTarget(), au = renderer.shadowMap.autoUpdate, ac = renderer.autoClear, ca = renderer.getClearAlpha(); renderer.getClearColor(clear);
    renderer.shadowMap.autoUpdate = false; renderer.autoClear = true; renderer.setClearColor(BLACK, 0); renderer.setRenderTarget(rt);
    try { renderer.render(scene, mCam); } finally {
      renderer.setRenderTarget(old); renderer.setClearColor(clear, ca); renderer.shadowMap.autoUpdate = au; renderer.autoClear = ac;
      group.visible = true; for (const o of hidden) o.visible = true;
    }
    uLake.uRefl.value = rt.texture; uLake.uReflOn.value = full ? 2 : 1;
  }

  const lod = (m, far) => { const u = m.geometry.userData, ix = far ? u.lo : u.hi; if (m.geometry.index !== ix) m.geometry.setIndex(ix); };
  const api = {
    group, lip: new THREE.Vector3(FALLS.x, lipP[1], lipP[3]), falls: new THREE.Vector3(FALLS.x, -20, zc + 4),
    /** Water surface height at x,z (waves included), or null where there is no water. */
    height(x, z, t = U.uTime.value) { const l = surfaceAt(x, z); return l === null ? null : l + clamp(l - groundY(x, z), 0, 1) * waveY(x, z, t); },
    ripple,
    update(dt) {
      const w = U.uWind.value, d = uLake.uDrift.value, cam = ctx.camera, sd = U.uSunDir.value; // integrate drift: wind can turn without a jump
      d.x += (w.x * 0.32 + 0.12) * dt; d.y += (w.z * 0.32 + 0.09) * dt;
      // rainbow: needs a low sun behind, spray near by
      v1.setFromMatrixPosition(cam.matrixWorld); const near = 1 - smooth(120, 190, Math.hypot(v1.x - FALLS.x, v1.z - zc));
      uAmt.value = near * smooth(0.0, 0.10, sd.y) * (1 - smooth(0.05, 0.5, U.uNight.value)) * 0.05; bow.visible = uAmt.value > 0.004;
      if (bow.visible) { uBowC.value.copy(v1); v1.copy(sd).negate().normalize(); v2.set(0, 1, 0).cross(v1).normalize(); v3.crossVectors(v1, v2); bowM.set(v2.x, v3.x, v1.x, v2.y, v3.y, v1.y, v2.z, v3.z, v1.z); }
      lod(surf, tier < 2 || Math.hypot(cam.position.x - LAKE.x, cam.position.z - LAKE.z) > 120); lod(falls, Math.hypot(cam.position.x - FALLS.x, cam.position.z - zc) > 110 && cam.position.z > zc); // from Falls Isle the thin fall of Meadow Isle keeps its rows
      mirror();
    },
    setTier(t) {
      tier = t; uLake.uCaus.value = t >= 2 ? 1 : 0; uLake.uRipN.value = t >= 1 ? RIPPLES : 4; ripI %= uLake.uRipN.value;
      mist.geometry.instanceCount = [44, 77, 110, 132][t]; drops.geometry.instanceCount = [50, 110, 180, 260][t]; uLake.uReflOn.value = 0; scan = 0;
      if (t < 2 && rt) { rt.dispose(); rt = null; uLake.uRefl.value = black; }
    },
    dispose() { for (const f of offs) if (typeof f === 'function') f(); scene.remove(group); group.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); }); noise.dispose(); skyline.dispose(); black.dispose(); rt?.dispose(); },
  };
  api.setTier(ctx.tier ?? 2);
  return api;
}

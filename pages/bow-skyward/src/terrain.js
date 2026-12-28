// Skyward terrain (maker I): island tops, hanging rock undersides, islets, distant isles, ruins, glyphs.
// Exports shared helpers (noise textures, GLSL, tree spots) that flora.js uses too.
import * as THREE from '../vendor/three.module.js';
import { atmos } from './atmos.js';
import { take } from './bake.js';
import {
  TAU, clamp, lerp, smooth, mulberry32, noise2, fbm2, ISLANDS, LAKE, RIVER, FALLS, HERD_HOME, ISLETS, TARGET_SPOTS,
  rimR, rimZ, edgeT, groundY, BIG,
} from './layout.js';

/* ---------- 3D value noise (deterministic, world shaping) ---------- */
const h3 = (x, y, z) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1440662683); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function noise3(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z); let u = x - xi, v = y - yi, w = z - zi;
  u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w);
  const a = lerp(lerp(h3(xi, yi, zi), h3(xi + 1, yi, zi), u), lerp(h3(xi, yi + 1, zi), h3(xi + 1, yi + 1, zi), u), v);
  const b = lerp(lerp(h3(xi, yi, zi + 1), h3(xi + 1, yi, zi + 1), u), lerp(h3(xi, yi + 1, zi + 1), h3(xi + 1, yi + 1, zi + 1), u), v);
  return lerp(a, b, w) * 2 - 1;
}
const fbm3 = (x, y, z) => 0.6 * noise3(x, y, z) + 0.3 * noise3(x * 2.1, y * 2.1, z * 2.1) + 0.15 * noise3(x * 4.3, y * 4.3, z * 4.3);

/* ---------- tileable data textures ---------- */
const TN = 256;
function tileNoise(x, y, per, s) { // x,y in 0..1
  const X = x * per, Y = y * per, xi = Math.floor(X), yi = Math.floor(Y); let u = X - xi, v = Y - yi; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
  const x0 = xi % per, y0 = yi % per, x1 = (xi + 1) % per, y1 = (yi + 1) % per;
  return lerp(lerp(h3(x0, y0, s), h3(x1, y0, s), u), lerp(h3(x0, y1, s), h3(x1, y1, s), u), v);
}
const tileFbm = (x, y, per, s, o) => { let a = 0.5, r = 0, t = 0; for (let i = 0; i < o; i++) { r += a * tileNoise(x, y, per, s + i); t += a; per *= 2; a *= 0.55; } return r / t; };
function worley(x, y, per, s) { // F1, F2 tileable
  const X = x * per, Y = y * per, xi = Math.floor(X), yi = Math.floor(Y); let f1 = 9, f2 = 9;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const cx = (xi + i + per) % per, cy = (yi + j + per) % per;
    const dx = xi + i + h3(cx, cy, s) - X, dy = yi + j + h3(cx, cy, s + 77) - Y, d = Math.sqrt(dx * dx + dy * dy);
    if (d < f1) { f2 = f1; f1 = d; } else if (d < f2) f2 = d;
  }
  return [f1, f2];
}
let texCache = null;
export function isleTexData() {
  const N = TN, a = new Uint8Array(N * N * 4), hgt = new Float32Array(N * N), crk = new Float32Array(N * N);
  const st = (v, l, h) => Math.round(255 * clamp((v - l) / (h - l), 0, 1));
  for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i++) {
    const u = x / N, v = y / N, r = tileFbm(u, v, 8, 3, 4), g = tileFbm(u, v, 24, 11, 3);
    const w = worley(u, v, 22, 5);
    a[i * 4] = st(r, 0.2, 0.8); a[i * 4 + 1] = st(g, 0.2, 0.8); a[i * 4 + 2] = st(w[1] - w[0], 0, 0.6); a[i * 4 + 3] = st(w[0], 0, 0.9);
    // chiselled rock: warped ridges + tilted facets, with a few broken cracks (no closed cell pattern)
    const wq = tileFbm(u, v, 5, 41, 3), uw = (u + 0.22 * (r - 0.5) + 1) % 1, vw = (v + 0.22 * (wq - 0.5) + 1) % 1, k = worley(uw, vw, 6, 21);
    const ri = 1 - Math.abs(tileFbm(uw, vw, 7, 51, 4) * 2 - 1) * 2.4, c1 = clamp((k[1] - k[0]) / 0.09, 0, 1), broken = smooth(0.46, 0.62, tileNoise(u, v, 9, 61));
    const ck = 1 - (1 - c1) * broken, rr = clamp(ri, -0.4, 1);
    hgt[i] = 0.62 * rr + 0.42 * k[0] + 0.55 * g + 0.4 * Math.sqrt(ck); crk[i] = clamp(0.45 + 0.55 * smooth(-0.35, 0.35, rr), 0, 1) * (0.35 + 0.65 * ck);
  }
  const b = new Uint8Array(N * N * 4), at = (x, y) => hgt[((y + N) % N) * N + ((x + N) % N)];
  for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i++) {
    const dx = (at(x - 1, y) - at(x + 1, y)) * 2.2, dy = (at(x, y - 1) - at(x, y + 1)) * 2.2, l = 1 / Math.hypot(dx, dy, 1);
    b[i * 4] = 128 + 127 * dx * l; b[i * 4 + 1] = 128 + 127 * dy * l; b[i * 4 + 2] = st(hgt[i], 0.35, 1.75); b[i * 4 + 3] = 255 * crk[i];
  }
  return { a, b };
}
export function isleTextures(data) {
  if (texCache) return texCache;
  const N = TN, { a, b } = data || isleTexData();
  const mk = d => { const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat, THREE.UnsignedByteType); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; };
  return (texCache = { noise: mk(a), rock: mk(b) });
}

/* ---------- shared uniforms + GLSL (names start with i so they never clash with atmos.js) ---------- */
const scroll = { value: 0 }, windDir = { value: new THREE.Vector2(1, 0) }, sway = { value: 0 };
export function isleUniforms(ctx) {
  const T = isleTextures(), U = ctx.U;
  return { iNoise: { value: T.noise }, iRock: { value: T.rock }, iTime: U.uTime, iWind: U.uWind, iGust: U.uGust, iScroll: scroll, iWDir: windDir, iSway: sway,
    iSunDir: U.uSunDir, iSunCol: U.uSunCol, iGlow: U.uSkyGlow, iNight: U.uNight, iDusk: U.uDusk, iHit: U.uHit };
}
export function updateWind(ctx, dt) { // single owner of the wind scroll: terrain.update; flora reads the same uniforms
  const w = ctx.U.uWind.value, s = Math.hypot(w.x, w.z);
  if (s > 0.05) windDir.value.set(w.x / s, w.z / s);
  scroll.value += dt * (2.5 + s * 1.5);
  sway.value += ((0.25 + Math.min(1, s / 7) * 0.75) - sway.value) * Math.min(1, dt * 1.5);
}
export const ISLE_GLSL = /* glsl */`
uniform sampler2D iNoise, iRock; uniform float iTime, iGust, iScroll, iSway, iNight, iDusk; uniform vec2 iWDir; uniform vec3 iWind, iSunDir, iSunCol, iGlow; uniform vec4 iHit;
// travelling gust fronts, 0..1. Same field drives blades, canopies and the sheen on far ground.
float iGustAt(vec2 p){
  vec2 q = vec2(dot(p, iWDir) - iScroll, dot(p, vec2(-iWDir.y, iWDir.x)));
  float a = textureLod(iNoise, q * vec2(.0125, .0048), 1.).r, b = textureLod(iNoise, q * vec2(.034, .016) + .37, 1.).r;
  return smoothstep(.55, .78, a * .74 + b * .32) * (.45 + .55 * iGust) * iSway;
}
vec3 iGrassTint(vec2 p){
  float n = textureLod(iNoise, p * .0062, 1.).r, m = textureLod(iNoise, p * .023 + .2, 1.).r;
  vec3 c = mix(vec3(.105, .205, .030), vec3(.030, .115, .045), smoothstep(.34, .66, n));
  c = mix(c, vec3(.235, .215, .045), smoothstep(.5, .95, m) * .55);
  return mix(c, vec3(.150, .235, .070), smoothstep(.5, .2, m) * .5);
}
`;
// directional light response: wrap + back translucency + soft spec, driven by three globals the material sets
const LIGHT_GLSL = /* glsl */`
float gWrap = 0., gTrans = 0., gSpec = 0.; vec3 gTransCol = vec3(1.);
void iRE_Direct(const in IncidentLight L, const in vec3 gp, const in vec3 N, const in vec3 V, const in vec3 cn, const in LambertMaterial m, inout ReflectedLight r){
  float nl = dot(N, L.direction), d = saturate((nl + gWrap) / (1. + gWrap));
  r.directDiffuse += d * L.color * BRDF_Lambert(m.diffuseColor);
  if (gTrans > 0.) r.directDiffuse += L.color * gTransCol * BRDF_Lambert(m.diffuseColor) * gTrans * (.22 + 1.9 * pow(saturate(dot(V, -L.direction)), 4.));
  if (gSpec > 0.) r.directDiffuse += L.color * gSpec * pow(saturate(dot(N, normalize(L.direction + V))), 48.) * saturate(nl * 4.);
}
#undef RE_Direct
#define RE_Direct iRE_Direct
`;
/** Lambert material patched with the isle GLSL. v/f = {pars, normal, begin} / {pars, map, normal, out} */
export function isleMaterial(ctx, key, opt, v, f, extraU = {}) {
  const m = new THREE.MeshLambertMaterial(opt), uni = { ...isleUniforms(ctx), ...extraU };
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, uni);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + ISLE_GLSL + v.pars)
      .replace('#include <beginnormal_vertex>', v.normal).replace('#include <begin_vertex>', v.begin);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + ISLE_GLSL + f.pars)
      .replace('#include <lights_lambert_pars_fragment>', '#include <lights_lambert_pars_fragment>\n' + LIGHT_GLSL)
      .replace('#include <map_fragment>', f.map).replace('#include <normal_fragment_maps>', f.normal || '')
      .replace('#include <opaque_fragment>', (f.out || '') + '\n#include <opaque_fragment>');
  };
  m.fog = false;
  atmos(m);
  m.customProgramCacheKey = () => 'isle-' + key;
  m.userData.iUni = uni; m.userData.glsl = ISLE_GLSL; // depth materials reuse these
  return m;
}

/* ---------- geometry builder ---------- */
class Geo {
  constructor() { this.p = []; this.m = []; this.a = []; this.i = []; }
  get n() { return this.p.length / 3; }
  v(x, y, z, g, s, path, st, ao = 1, bob = 0) { this.p.push(x, y, z); this.m.push(g * 255, s * 255, path * 255, st * 255); this.a.push(ao * 255, bob * 255); return this.p.length / 3 - 1; }
  t(a, b, c) { this.i.push(a, b, c); }
  strip(r0, n0, r1, n1) { // stitch two closed rings (start index, count); r0 = inner / upper
    let i = 0, j = 0;
    while (i < n0 || j < n1) {
      const a = r0 + (i % n0), b = r1 + (j % n1);
      if (j >= n1 || (i < n0 && (i + 1) / n0 <= (j + 1) / n1)) { this.t(a, r0 + ((i + 1) % n0), b); i++; } else { this.t(a, r1 + ((j + 1) % n1), b); j++; }
    }
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('aMix', new THREE.BufferAttribute(new Uint8Array(this.m), 4, true));
    g.setAttribute('aAO', new THREE.BufferAttribute(new Uint8Array(this.a), 2, true));
    g.setIndex(this.i); g.computeVertexNormals(); g.computeBoundingSphere(); return g;
  }
}

/* ---------- placement data shared with flora ---------- */
export const RUINS = [ // clear of sight lines, checked by eye from both stations
  { kind: 'arch', x: 24, z: -20, yaw: -0.5, s: 1.0 }, { kind: 'stones', x: -19, z: 14, yaw: 0.5, s: 1 },
  { kind: 'arch', x: -21, z: -207, yaw: 0.75, s: 1.35 }, { kind: 'pillars', x: 45, z: -208, yaw: -0.2, s: 1.25 },
];
const segDist = (px, pz, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, t = clamp(((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz), 0, 1); return [Math.hypot(px - ax - dx * t, pz - az - dz * t), t]; };
const SIGHT = [];
for (let s = 0; s < 2; s++) {
  const S = ISLANDS[s].station, y = S.y + 2.2;
  for (const t of TARGET_SPOTS[s]) SIGHT.push([S.x, y, S.z, t.x, t.cy, t.z, t.r + 0.8]);
  const B = ISLANDS[1 - s].beacon; SIGHT.push([S.x, y, S.z, B.x, B.cy, B.z, 5]);
}
SIGHT.push([0, 4, 27, FALLS.x, 9, -146, 6], [0, 4, 27, FALLS.x, -30, -146, 4]);
/** true when a tree (trunk at x,z, canopy radius r between y0 and y1) would block a shot or the falls view */
export function blocksSight(x, z, r, y0, y1) {
  for (const L of SIGHT) {
    const [d, t] = segDist(x, z, L[0], L[2], L[3], L[5]); if (t >= 0.999 && d > L[6] + r) continue;
    const ly = lerp(L[1], L[4], t) + 3 * t * (1 - t);
    if (d < L[6] + 0.7) return true;
    if (d < r + L[6] && ly > y0 - 1.5 && ly < y1 + 1.5) return true;
  }
  return false;
}
export function riverQ(x, z) { return z > RIVER.z0 - 6 ? Math.abs(x - RIVER.x - 1.2 * Math.sin(z * 0.16) * smooth(RIVER.z0, RIVER.z0 + 8, z) * (1 - smooth(-160, -150, z))) / RIVER.half : 9; }
export const lakeD = (x, z) => Math.hypot(x - LAKE.x, z - LAKE.z) / LAKE.r;
/** flat-ish top of a small floating rock */
export function isletY(i, x, z) { const I = ISLETS[i], d = Math.hypot(x - I.x, z - I.z) / I.r; return I.y + 0.35 * noise2(x * 0.3 + 5, z * 0.3) * smooth(0.12, 0.5, d) - 1.6 * smooth(0.6, 1.1, d) ** 2; }
let treeCache = null;
export function treeSpots() { // kind 0 umbrella pine, 1 blossom, 2 slender poplar
  if (treeCache) return treeCache;
  const out = [], R = mulberry32(90417), CR = [4.6, 3.6, 1.7], CB = [5.2, 3.0, 1.6], CT = [9.2, 8.2, 11.5];
  const add = (isl, x, z, kind, s, islet = -1) => { const y = islet >= 0 ? isletY(islet, x, z) : groundY(x, z); out.push({ x, y: y - 0.15, z, kind, s, rot: R() * TAU, tint: R(), isl, islet, r: CR[kind] * s }); };
  const ok = (I, x, z, kind, s) => {
    if (edgeT(I, x, z) > 0.9) return false; const y = groundY(x, z);
    if (Math.hypot(groundY(x + 1, z) - y, groundY(x, z + 1) - y) > 0.75) return false;
    for (const p of [I.station, I.beacon]) if (Math.hypot(x - p.x, z - p.z) < 7.5) return false;
    for (const L of TARGET_SPOTS) for (const t of L) if (t.islet < 0 && Math.hypot(x - t.x, z - t.z) < 2.5 + CR[kind] * s) return false;
    if (I.id === 0 && Math.hypot(x - HERD_HOME.x, z - HERD_HOME.z) < HERD_HOME.r - 1) return false;
    if (I.id === 1 && (lakeD(x, z) < 1.17 || riverQ(x, z) < 2.6)) return false;
    for (const q of RUINS) if (Math.hypot(x - q.x, z - q.z) < 6.5) return false;
    for (const t of out) if (Math.hypot(x - t.x, z - t.z) < (CR[kind] * s + t.r) * 0.72) return false;
    return !blocksSight(x, z, CR[kind] * s, y + CB[kind] * s, y + CT[kind] * s);
  };
  const hero = [[0, -13.5, 3.5, 0, 1.12], [0, -31, 7, 0, 1.45], [0, 31, 14, 1, 1.25], [1, 18.5, -233.5, 1, 1.05], [1, -29, -221, 0, 1.7], [1, 52, -231, 0, 1.5], [1, -8, -224, 0, 1.0]];
  for (const [i, x, z, k, s] of hero) if (ok(ISLANDS[i], x, z, k, s)) add(i, x, z, k, s);
  for (const I of ISLANDS) {
    const want = I.id ? 40 : 24; let c = 0;
    for (let k = 0; k < 900 && c < want; k++) {
      const a = R() * TAU, t = Math.sqrt(R()) * 0.9, r = rimR(I, a) * t, x = I.c[0] + Math.cos(a) * r, z = I.c[2] + Math.sin(a) * r;
      const g = fbm2(x * 0.05 + 40, z * 0.05, 2); if (g < -0.12) continue; // groves
      const kind = g > 0.2 ? 1 : R() < 0.45 ? 0 : R() < 0.6 ? 2 : 1, s = 0.7 + R() * 0.55;
      if (ok(I, x, z, kind, s)) { add(I.id, x, z, kind, s); c++; }
    }
  }
  ISLETS.forEach((I, i) => { // small trees on the far side of each rock, never in front of its ring target
    let c = 0; for (let k = 0; k < 40 && c < (I.r > 7.5 ? 3 : 2); k++) {
      const a = R() * TAU, d = I.r * (0.45 + R() * 0.25), x = I.x + Math.cos(a) * d, z = I.z + Math.sin(a) * d, kind = c === 0 ? 0 : R() < 0.5 ? 2 : 1, s = 0.42 + R() * 0.24, y = isletY(i, x, z);
      if (Math.hypot(x - I.x, z - I.z) < 1.2 + CR[kind] * s * 0.8 || blocksSight(x, z, CR[kind] * s, y + CB[kind] * s, y + CT[kind] * s)) continue;
      add(I.z < -108 ? 1 : 0, x, z, kind, s, i); c++;
    }
  });
  // stage management: nothing tall in front of or behind the long-neck, seen from either station
  const S1 = ISLANDS[1].station;
  treeCache = out.filter(t => {
    if (t.isl !== 1 || t.islet >= 0) return true;
    const dz = t.z - S1.z, sl = (t.x - S1.x) / Math.max(1, dz), pad = t.r / Math.max(4, dz);
    if (dz > 0 && dz < 170 && sl + pad > -0.03 && sl - pad < 0.5) return false;
    return !(t.z > -196 && t.x > 2 - t.r && t.x < 30 + t.r);
  });
  return treeCache;
}

/* ---------- island pieces ---------- */
function topMix(I, x, z, y, t) { // grass, sand, path, ao
  let g = 1, sand = 0, path = 0, ao = 1;
  if (I.id === 1) {
    const d = lakeD(x, z), q = riverQ(x, z);
    sand = Math.max(1 - smooth(1.04, 1.13, d), 1 - smooth(1.15, 1.6, q)) * (1 - smooth(LAKE.y + 0.3, LAKE.y + 1.1, y));
    if (d < 1.1) ao *= lerp(0.65, 1, smooth(LAKE.y - 3, LAKE.y, y));
  }
  path = 1 - smooth(1.7, 2.6, Math.hypot(x - I.station.x, z - I.station.z) + noise2(x, z) * 0.35);
  path = Math.max(path, (1 - smooth(0.5, 1.5, pathDist(I, x, z) + 0.3 * noise2(x * 0.9, z * 0.9))) * 0.9, 1 - smooth(2.4, 4.4, Math.hypot(x - I.beacon.x, z - I.beacon.z)));
  g = clamp(1 - sand - path, 0, 1);
  for (const T of treeSpots()) if (T.islet < 0) { const dx = x - T.x, dz = z - T.z; if (dx * dx + dz * dz < 36) ao *= lerp(T.kind === 2 ? 0.6 : 0.72, 1, smooth(0.2, T.r * 1.05, Math.hypot(dx, dz))); }
  for (const h of I.hills) { const d = Math.hypot(x - h.x, z - h.z) / h.r; ao *= lerp(1, 0.86, smooth(0.5, 0.85, d) * (1 - smooth(0.85, 1.3, d))); }
  return [g * (1 - 0.35 * smooth(0.96, 1, t)), sand, path, ao];
}
/** stepping-stone path: station -> beacon, bowed so it skirts herd and lake */
export function pathPoint(I, k) {
  const a = I.station, b = I.beacon, u = 1 - k, mx = I.id ? -26 : -17, mz = I.id ? -212 : 6;
  return [u * u * a.x + 2 * u * k * mx + k * k * b.x, u * u * a.z + 2 * u * k * mz + k * k * b.z];
}
const pathPts = ISLANDS.map(I => Array.from({ length: 33 }, (_, i) => pathPoint(I, i / 32)));
export function pathDist(I, x, z) { let m = 99; const P = pathPts[I.id]; // asked for every ground texel: no array per call, and the exact root only for a piece that can win
  for (let i = 0; i < 32; i++) { const ax = P[i][0], az = P[i][1], dx = P[i + 1][0] - ax, dz = P[i + 1][1] - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1), ex = x - ax - dx * t, ez = z - az - dz * t; if (ex * ex + ez * ez > m * m * 1.000001) continue; const d = Math.hypot(ex, ez); if (d < m) m = d; }
  return m; }

/** Hanging rock. I needs {id,c,R,depth}; yAt(ang) gives the rim height. M points around, K rows. First row = rim (shared look with the top). */
function under(G, I, M, K, yAt, rim, seed, moss = 1) {
  const s0 = seed * 13.7, prof = q => q < 0.09 ? lerp(1, 0.95, q / 0.09) : 0.95 * Math.pow(1 - (q - 0.09) / 0.91, 1.28);
  const lean = [noise2(seed + 0.5, 3.5) * I.R * 0.16, noise2(seed + 0.5, 9.5) * I.R * 0.16], sc = clamp(I.R / 48, 0.16, 1.4), f = 0.05 / Math.max(0.35, Math.min(1, sc * 1.4));
  let prev = -1; const amp = 6.4 * sc;
  for (let j = 0; j <= K; j++) {
    const q = Math.pow(j / K, 1.18), start = G.n;
    for (let i = 0; i < M; i++) {
      const a = i / M * TAU, ca = Math.cos(a), sa = Math.sin(a), R0 = rim(a), yr = yAt(a);
      let y = yr - I.depth * q, r = R0 * prof(q);
      const X = I.c[0] + ca * r, Z = I.c[2] + sa * r;
      const butt = 1 - Math.abs(fbm3(ca * 2.6 + s0, q * 1.1, sa * 2.6 - s0)) * 2.6;                 // vertical buttresses
      const rough = fbm3(X * f * 2.4, y * f * 1.3, Z * f * 2.4), step = (y / (5.2 * sc) + 0.7 * noise3(ca * 2 + s0, 0, sa * 2) + 50) % 1;
      const on = smooth(0, 0.07, q), taper = clamp(r / (9 * sc), 0.06, 1);
      const fine = fbm3(X * f * 7, y * f * 4, Z * f * 7);
      const D = on * taper * amp * (0.80 * butt - 0.30 + 0.85 * rough + 0.34 * fine + 0.42 * (smooth(0, 0.65, step) - smooth(0.86, 1, step) - 0.4));
      r = Math.max(0.02, r + D) + (j ? Math.sin(Math.min(1, q / 0.035) * Math.PI) * 0.35 * sc : 0);
      y += on * rough * 3.2 * sc * (1 - q);
      const ao = clamp(0.62 + D / amp * 0.6 + 0.25 * fine, 0.28, 1) * lerp(1, 0.72, smooth(0.05, 0.5, q)) * lerp(0.72, 1, smooth(0.0, 0.05, q));
      const ms = moss * (1 - smooth(0.02, 0.2 + 0.1 * noise2(a * 6, seed), q));
      G.v(I.c[0] + ca * r + lean[0] * q * q, y, I.c[2] + sa * r + lean[1] * q * q, ms, 0, 0, 0, j ? ao : 0.8);
    }
    if (prev >= 0) G.strip(prev, M, start, M); prev = start;
  }
  return { at(t, a) { // depth fraction where the profile radius is t
    const q = 0.09 + 0.91 * (1 - Math.pow(clamp(t / 0.95, 0, 1), 1 / 1.28)); return { q, y: yAt(a) - I.depth * q, x: I.c[0] + Math.cos(a) * rim(a) * t + lean[0] * q * q, z: I.c[2] + Math.sin(a) * rim(a) * t + lean[1] * q * q }; } };
}
function spike(G, x, y, z, r0, len, M, K, seed) { // satellite stalactite
  let prev = -1; const lx = noise2(seed, 1.5) * r0 * 0.8, lz = noise2(seed, 7.5) * r0 * 0.8;
  for (let j = 0; j <= K; j++) {
    const q = j / K, st = G.n, yy = y - len * q;
    for (let i = 0; i < M; i++) {
      const a = i / M * TAU, ca = Math.cos(a), sa = Math.sin(a), n = fbm3(ca * 1.6 + seed, q * 3.2, sa * 1.6), b = 1 - Math.abs(noise3(ca * 2.2 - seed, q, sa * 2.2)) * 1.4;
      const r = Math.max(0.02, r0 * Math.pow(1 - q, 1.15) * (0.70 + 0.85 * n + 0.45 * b) + r0 * 0.2 * (((yy / 3.1 + 40) % 1) - 0.5) * (1 - q));
      G.v(x + ca * r + lx * q * q, yy + n * 0.8, z + sa * r + lz * q * q, 0, 0, 0, 0, clamp(0.45 + 0.4 * b + 0.25 * q, 0.3, 1));
    }
    if (prev >= 0) G.strip(prev, M, st, M); prev = st;
  }
}
function top(G, I, cell, M, yOf, mixOf, rim) {
  const NR = Math.max(4, Math.round(I.R / cell)); let prev = G.v(I.c[0], yOf(I.c[0], I.c[2]), I.c[2], 1, 0, 0, 0), pn = 1;
  for (let i = 1; i <= NR; i++) {
    const t = i === NR ? 0.9995 : i / NR, n = i === NR ? M : Math.max(6, Math.round(TAU * I.R * t / cell)), st = G.n;
    for (let j = 0; j < n; j++) {
      const a = j / n * TAU, r = rim(a) * t, x = I.c[0] + Math.cos(a) * r, z = I.c[2] + Math.sin(a) * r, y = yOf(x, z, t), m = mixOf(x, z, y, t);
      G.v(x, y, z, m[0], m[1], m[2], 0, m[3]);
    }
    if (pn === 1) for (let j = 0; j < n; j++) G.t(prev, st + (j + 1) % n, st + j); else G.strip(prev, pn, st, n);
    prev = st; pn = n;
  }
}
function buildIsland(I, q, side) { // side 'top' or 'under'
  const G = new Geo(), cell = 0.92 * q, M = Math.round(TAU * I.R / (1.5 * q)), K = Math.round(I.depth / (1.05 * q)), rim = a => rimR(I, a) * 0.9995;
  const yOf = (x, z) => { const y = groundY(x, z); return y === null ? I.c[1] - 2.6 : y; };
  if (side === 'top') { top(G, I, cell, M, yOf, (x, z, y, t) => topMix(I, x, z, y, t), a => rimR(I, a)); return G.build(); }
  const yr = new Map(), yAt = a => { let y = yr.get(a); if (y === undefined) { const r = rim(a); y = yOf(I.c[0] + Math.cos(a) * r, I.c[2] + Math.sin(a) * r); yr.set(a, y); } return y; };
  const U = under(G, I, M, K, yAt, rim, I.id + 1);
  const R = mulberry32(511 + I.id), n = I.id ? 17 : 13;
  for (let i = 0; i < n; i++) {
    const a = (i + R() * 0.8) / n * TAU * 2, t = 0.28 + R() * 0.46, p = U.at(t, a), r = (0.085 + R() * R() * 0.13) * I.R;
    spike(G, p.x, p.y + r * 1.3, p.z, r, r * 1.3 + I.depth * (0.10 + R() * 0.30), Math.max(7, Math.round(20 / q)), Math.max(6, Math.round(20 / q)), i * 3.7 + I.id * 50 + 0.5);
  }
  return G.build();
}
export const islandGeo = (id, k) => buildIsland(ISLANDS[id], { hi: 1, uHi: 1.15, lo: 2.3, uLo: 2.3 }[k], k[0] === 'u' ? 'under' : 'top');
export function buildSmall() { // islets + drifting pebbles, one mesh
  const G = new Geo(), R = mulberry32(733);
  ISLETS.forEach((L, i) => {
    const I = { id: i + 3, c: [L.x, L.y, L.z], R: L.r * 1.08, depth: L.r * (1.7 + R() * 0.7) }, rim = a => rimR(I, a), M = 40;
    top(G, I, 0.8, M, (x, z) => isletY(i, x, z), (x, z, y, t) => { const d = Math.hypot(x - L.x, z - L.z); const p = 1 - smooth(0.7, 1.6, d + 0.3 * noise2(x, z)); return [1 - p, 0, p, 1]; }, rim);
    const rim2 = a => rim(a) * 0.9995, U = under(G, I, M, 18, a => isletY(i, L.x + Math.cos(a) * rim2(a), L.z + Math.sin(a) * rim2(a)), rim2, i + 7);
    for (let k = 0; k < 3; k++) { const a = R() * TAU, p = U.at(0.3 + R() * 0.3, a), r = L.r * (0.13 + R() * 0.1); spike(G, p.x, p.y + r * 1.5, p.z, r, L.r * (0.7 + R() * 0.7), 9, 8, 90 + i * 5 + k); }
  });
  const rock = (x, y, z, r, seed, bob) => { // knobbly tapered boulder
    const M = 9, K = 7; let prev = -1; for (let j = 0; j <= K; j++) { const v = j / K, st = G.n; for (let i = 0; i < M; i++) { const a = i / M * TAU, ca = Math.cos(a), sa = Math.sin(a), n = 1 + 0.55 * noise3(ca * 1.4 + seed, v * 2.2, sa * 1.4), rr = r * Math.pow(Math.sin(Math.PI * clamp(v * 0.9 + 0.06, 0, 1)), 0.7) * (1.1 - 0.75 * v) * n; G.v(x + ca * rr, y + r * (0.55 - 1.9 * v) * (0.8 + 0.2 * n), z + sa * rr, j < 3 ? 0.9 : 0, 0, 0, 0, 1 - 0.4 * v, bob); } if (prev >= 0) G.strip(prev, M, st, M); else { const c = G.v(x, y + r * 0.6, z, 1, 0, 0, 0, 1, bob); for (let i = 0; i < M; i++) G.t(c, st + (i + 1) % M, st + i); } prev = st; }
  };
  for (const I of ISLANDS) for (let k = 0, c = 0; k < 160 && c < (I.id ? 24 : 18); k++) {
    const a = R() * TAU, r = I.R * (1.18 + R() * 0.42), x = I.c[0] + Math.cos(a) * r, z = I.c[2] + Math.sin(a) * r, y = I.c[1] - 3 - R() * R() * I.depth * 0.8, s = 0.5 + R() * R() * 2.6;
    if (blocksSight(x, z, s + 2, y - 3, y + 3)) continue; rock(x, y, z, s, k * 1.3 + I.id * 40, 0.1 + R() * 0.9); c++;
  }
  return G.build();
}
const FAR_ISLES = [ // scenery only, silhouettes near the horizon // admin default
  [-205, 34, -430, 52, 78], [236, 52, -500, 66, 96], [-75, 92, -680, 58, 90], [330, 6, -300, 54, 70], [-330, 10, -250, 60, 84], [70, 34, -760, 70, 110],
  [-170, 26, 210, 46, 70], [190, 44, 300, 62, 92], [20, 78, 470, 56, 88], [-60, 14, 640, 74, 110]];
export function buildFar() {
  const G = new Geo(), R = mulberry32(2207), ico = new THREE.IcosahedronGeometry(1, 1), ip = ico.attributes.position;
  FAR_ISLES.forEach(([x, y, z, r, d], i) => {
    const I = { id: i + 11, c: [x, y, z], R: r, depth: d }, rim = a => rimR(I, a);
    const yOf = (px, pz, t = 0) => y + r * 0.2 * Math.max(0, fbm2(px * 2.4 / r + i, pz * 2.4 / r, 3) + 0.25) * (1 - t) * 1.6 - 1.5 * t;
    top(G, I, r / 6, 30, yOf, () => [1, 0, 0, 1], rim);
    const U = under(G, I, 30, 13, a => yOf(x + Math.cos(a) * rim(a) * 0.9995, z + Math.sin(a) * rim(a) * 0.9995, 0.9995), a => rim(a) * 0.9995, i + 21);
    for (let k = 0; k < 4; k++) { const a = R() * TAU, p = U.at(0.3 + R() * 0.4, a), q = r * (0.08 + R() * 0.07); spike(G, p.x, p.y + q * 1.5, p.z, q, d * (0.2 + R() * 0.3), 6, 5, 200 + i * 9 + k); }
    for (let k = 0; k < 9; k++) { const a = R() * TAU, t = Math.sqrt(R()) * 0.75, px = x + Math.cos(a) * r * t, pz = z + Math.sin(a) * r * t, py = yOf(px, pz, t), s = r * (0.05 + R() * 0.05), b = G.n; for (let v = 0; v < ip.count; v++) G.v(px + ip.getX(v) * s * 1.5, py + s * (1.5 + ip.getY(v) * (0.8 + 0.3 * R())), pz + ip.getZ(v) * s * 1.5, 1, 0, 0, 0, 0.6); for (let v = 0; v < ip.count; v += 3) G.t(b + v, b + v + 1, b + v + 2); }
  });
  ico.dispose(); return G.build();
}

/* ---------- ruins, slabs, glyphs ---------- */
const V = new THREE.Vector3(), V2 = new THREE.Vector3();
function block(G, mat, sx, sy, sz, seed, seg = 3, rough = 0.05) { // softened, chipped stone block
  const g = new THREE.BoxGeometry(1, 1, 1, seg, Math.max(seg, Math.min(7, Math.round(sy / Math.max(sx, sz) * seg))), seg), p = g.attributes.position, b = G.n, x = g.index, R0 = 0.16 * Math.min(sx, sy, sz);
  const map = new Map(), ids = [];
  for (let i = 0; i < p.count; i++) {
    V.fromBufferAttribute(p, i); const k = V.toArray().map(v => v.toFixed(3)).join(); if (map.has(k)) { ids.push(map.get(k)); continue; }
    V.set(V.x * sx, V.y * sy, V.z * sz); V2.set(clamp(V.x, -sx / 2 + R0, sx / 2 - R0), clamp(V.y, -sy / 2 + R0, sy / 2 - R0), clamp(V.z, -sz / 2 + R0, sz / 2 - R0));
    const d = V.clone().sub(V2); if (d.lengthSq() > 1e-9) d.setLength(R0); V.copy(V2).add(d);
    const n = noise3(V.x * 2 + seed, V.y * 2, V.z * 2) * rough * 2; V.addScaledVector(d, n * 5).applyMatrix4(mat);
    const id = G.v(V.x, V.y, V.z, 0.25, 0, 0, 1, clamp(0.72 + n * 3 + 0.2 * (p.getY(i) + 0.5), 0.4, 1)); map.set(k, id); ids.push(id);
  }
  for (let i = 0; i < x.count; i += 3) G.t(ids[x.getX(i)], ids[x.getX(i + 1)], ids[x.getX(i + 2)]); g.dispose(); return b;
}
export function buildRuins() {
  const G = new Geo(), R = mulberry32(4411), gl = [], M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), B = new THREE.Matrix4(), one = new THREE.Vector3(1, 1, 1);
  const put = (base, x, y, z, rx, ry, rz, sx, sy, sz, seg) => { M.compose(V.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), one).premultiply(base); block(G, M, sx, sy, sz, R() * 90, seg); };
  const glyph = (base, x, y, z, s, id) => { const v = V.set(x, y, z).applyMatrix4(base).clone(), n = V.set(0, 0, 1).transformDirection(base).clone(); gl.push({ v, n, s, id }); };
  for (const q of RUINS) {
    const y0 = groundY(q.x, q.z), s = q.s, base = B.compose(new THREE.Vector3(q.x, y0, q.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, q.yaw, 0)), one).clone(), gy = (x, z) => { V.set(x, 0, z).applyMatrix4(base); return (groundY(V.x, V.z) ?? y0) - y0; };
    if (q.kind === 'arch') {
      const w = 2.6 * s, top = 4.4 * s;
      for (const sd of [-1, 1]) { let y = gy(sd * w, 0) - 0.5; const n = 5; for (let i = 0; i < n; i++) { const h = (top - y) / (n - i); put(base, sd * w + (R() - 0.5) * 0.08, y + h / 2, (R() - 0.5) * 0.08, 0, (R() - 0.5) * 0.12, 0, (1.35 - i * 0.05) * s, h * 0.985, (1.25 - i * 0.04) * s, 3); if (i > 0 && i < 4) glyph(base, sd * w, y + h / 2, 0.7 * s, 0.75 * s, gl.length); y += h; } }
      const N = 9; for (let i = 0; i < N; i++) { if (i === 6 || i === 7) continue; const a = Math.PI * (1 - (i + 0.5) / N); put(base, Math.cos(a) * w * 1.02, top + Math.sin(a) * w * 1.02, 0, 0, 0, a - Math.PI / 2, 1.0 * s, 1.0 * s, 1.15 * s, 2); }
      put(base, w * 0.55, gy(w * 0.55, 1.6) + 0.25, 1.7 * s, 0.5, 0.4, 0.3, 1.0 * s, 1.0 * s, 1.1 * s, 2); put(base, w * 1.5, gy(w * 1.5, 2.2) + 0.2, 2.2 * s, 0.2, 1.1, 1.2, 0.9 * s, 0.9 * s, 1.1 * s, 2);
    } else if (q.kind === 'pillars') {
      for (let k = 0; k < 4; k++) { const x = (k - 1.5) * 3.3 * s, h = [5.6, 3.1, 6.4, 1.9][k] * s, y = gy(x, 0) - 0.4; put(base, x, y + 0.3, 0, 0, 0, 0, 1.7 * s, 0.6, 1.7 * s, 2); put(base, x, y + 0.5 + h / 2, 0, (R() - 0.5) * 0.06, R(), (R() - 0.5) * 0.06, 1.0 * s, h, 1.0 * s, 3); if (h > 3) { glyph(base, x, y + h * 0.55, 0.62 * s, 0.8 * s, gl.length); } if (k === 2) put(base, x, y + 0.6 + h, 0, 0.05, 0.1, 0.03, 1.6 * s, 0.5, 1.6 * s, 2); }
      put(base, -1.2, gy(-1.2, 2.4) + 0.35, 2.4, 0, 0.5, 1.45, 0.95 * s, 3.2, 0.95 * s, 3);
    } else for (let k = 0; k < 5; k++) { const a = k * 1.05 - 0.6, x = Math.cos(a) * 3.4, z = Math.sin(a) * 3.4 - 1, h = 1.5 + R() * 1.9; put(base, x, gy(x, z) + h * 0.42, z, (R() - 0.5) * 0.16, -a + 0.4, (R() - 0.5) * 0.2, 0.9 + R() * 0.3, h, 0.5, 3); }
  }
  // station paving + stepping stones (tops a few cm above the grass roots)
  for (const I of ISLANDS) {
    const slab = (x, z, w, d, yaw) => { const y = groundY(x, z), nx = groundY(x + 0.4, z) - groundY(x - 0.4, z), nz = groundY(x, z + 0.4) - groundY(x, z - 0.4); M.compose(V.set(x, y - 0.1, z), Q.setFromEuler(E.set(nz / 0.8, yaw, -nx / 0.8, 'XZY')), one); block(G, M, w, 0.26, d, R() * 99, 2, 0.03); };
    const S = I.station; slab(S.x, S.z, 1.15, 1.15, 0.3);
    for (let r = 0; r < 2; r++) { const n = r ? 11 : 6, rr = r ? 1.95 : 1.12; for (let k = 0; k < n; k++) { if (r && R() < 0.2) continue; const a = (k + r * 0.4) / n * TAU; slab(S.x + Math.cos(a) * rr, S.z + Math.sin(a) * rr, 0.72, 0.92, -a + (R() - 0.5) * 0.25); } }
    for (let k = 0.09, o = 0; k < 0.94; k += I.id ? 0.0155 : 0.022, o++) { const p = pathPoint(I, k); slab(p[0] + (R() - 0.5) * 0.5, p[1] + (R() - 0.5) * 0.4, 0.62 + R() * 0.45, 0.55 + R() * 0.35, R() * 3); }
  }
  // glyph quads
  const P = [], UV = [], ID = [], IX = []; const up = new THREE.Vector3(0, 1, 0), rt = new THREE.Vector3();
  gl.forEach(({ v, n, s, id }, i) => { rt.crossVectors(up, n).normalize(); for (let sd = 0; sd < 1; sd++) { const b = P.length / 3; for (const [a, c] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(v.x + n.x * 0.13 + rt.x * a * s * 0.5, v.y + c * s * 0.5, v.z + n.z * 0.13 + rt.z * a * s * 0.5); UV.push(a, c); ID.push(id); } IX.push(b, b + 1, b + 2, b, b + 2, b + 3); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setAttribute('aId', new THREE.Float32BufferAttribute(ID, 1)); g.setIndex(IX);
  return { ruins: G.build(), glyphs: g };
}

/* ---------- material ---------- */
function terrainMaterial(ctx) {
  return isleMaterial(ctx, 'terrain', {}, {
    pars: `attribute vec4 aMix; attribute vec2 aAO; varying vec4 vMix; varying float vAO; varying vec3 vWP, vWN;`,
    normal: `vec3 objectNormal = normal;`,
    begin: `vec3 transformed = position; if (aAO.y > 0.) transformed.y += sin(iTime * .45 + aAO.y * 40.) * .4; vMix = aMix; vAO = aAO.x; vWP = transformed; vWN = normal;`,
  }, {
    pars: `varying vec4 vMix; varying float vAO; varying vec3 vWP, vWN; vec3 gN;`,
    map: /* glsl */`
    vec3 N0 = normalize(vWN); vec3 iCam = vWP - cameraPosition; float iD = length(iCam);
    vec3 w = pow(abs(N0), vec3(4.)); w /= w.x + w.y + w.z;
    vec4 nz = texture2D(iNoise, vWP.xz * .083), nl = texture2D(iNoise, (vWP.xz + vWP.y * .6) * .017);
    float under = smoothstep(.1, -.25, N0.y);
    float gW = vMix.x * smoothstep(.50, .74, N0.y + (nz.r - .5) * .34);
    float detail = 1. - smoothstep(60., 260., iD) * .65;
    vec3 col = vec3(0.), dn = vec3(0.); float ao = vAO;
    if (gW < .995) {
      float rs = vMix.w > .5 ? .40 : .105;
      vec4 rx = texture2D(iRock, vWP.zy * rs * vec2(.55, 1.)), rz = texture2D(iRock, vWP.xy * rs * vec2(.55, 1.)), ry = texture2D(iRock, vWP.xz * rs * 1.7);
      vec4 r = rx * w.x + ry * w.y + rz * w.z;
      dn = (vec3(0., rx.y - .5, rx.x - .5) * w.x + vec3(rz.x - .5, rz.y - .5, 0.) * w.z + vec3(ry.x - .5, 0., ry.y - .5) * w.y) * 1.7 * detail;
      float st = vWP.y * .021 + (nl.r - .5) * .11;
      float b1 = texture2D(iNoise, vec2(st, .31)).r, b2 = texture2D(iNoise, vec2(st * 3.1, .77)).g;
      vec3 rock = mix(vec3(.125, .085, .075), vec3(.400, .245, .150), smoothstep(.25, .75, b1));
      rock = mix(rock, vec3(.235, .215, .235), smoothstep(.5, .8, b2) * .75);
      rock = mix(rock, vec3(.56, .40, .27), smoothstep(.72, .95, b1 * .6 + b2 * .5) * .8);
      rock *= .55 + .75 * r.b; rock *= mix(1., .35 + .65 * r.a, detail);
      vec3 stone = mix(vec3(.34, .315, .285), vec3(.52, .47, .40), nz.g) * (.55 + .6 * r.b);
      vec3 soil = mix(vec3(.135, .085, .048), vec3(.235, .165, .095), nz.g) * (.7 + .5 * ry.b);
      vec3 sand = mix(vec3(.40, .315, .205), vec3(.24, .20, .15), smoothstep(.35, .7, nz.a)) * (.75 + .4 * nz.g);
      float wet = smoothstep(${(LAKE.y + 0.42).toFixed(2)}, ${(LAKE.y + 0.02).toFixed(2)}, vWP.y + (nz.r - .5) * .22);
      sand *= mix(1., .42, wet);
      float moss = vMix.x * smoothstep(.32, .62, nz.r * .55 + texture2D(iNoise, vec2(vWP.x + vWP.z, vWP.y * .35) * .06).r * .55 + (vMix.x - .55) * .5);
      col = mix(rock, stone, vMix.w); dn *= mix(1., .5, vMix.w);
      col = mix(col, vec3(.055, .105, .028) * (.6 + .9 * nz.g), moss * .88); dn *= 1. - moss * .5;
      col = mix(col, vec3(.10, .135, .045), smoothstep(.45, .9, N0.y + nz.r * .3 - .15) * .55 * step(.0, N0.y) * (1. - vMix.z) * (1. - vMix.y) * (1. - vMix.w * .6));
      col = mix(col, soil, smoothstep(.25, .7, vMix.z + (nz.r - .5) * .5));
      col = mix(col, sand, smoothstep(.2, .6, vMix.y + (nz.r - .5) * .35));
      gSpec = vMix.y * wet * .55 + (1. - vMix.x) * .03;
      ao *= mix(1., .55 + .45 * r.a, .8 * detail);
    }
    if (gW > .005) { // ground under the blades: same tint field and same gust sheen, so waves run on to the horizon
      vec3 gc = iGrassTint(vWP.xz); float gu = iGustAt(vWP.xz), far = smoothstep(12., 55., iD);
      vec2 dd = texture2D(iNoise, vWP.xz * vec2(.23, .19)).ga;
      gc *= mix(.42 + .5 * dd.x, .72 + .5 * dd.x + .25 * nz.g, far);
      gc = mix(gc, gc * 1.6 + vec3(.19, .21, .13), gu * mix(.4, 1., far));
      vec3 gn = vec3(dd.x - .5, 0., nz.g - .5) * .55; gn.xz -= iWDir * gu * .3 * far;
      col = mix(col, gc, gW); dn = mix(dn * (1. - .75 * vMix.z), gn, gW); gSpec *= 1. - gW; gWrap = .35 * gW; gTrans = .55 * gW * far; gTransCol = vec3(1.25, 1.15, .55);
    }
    gN = normalize(N0 + dn); ao = mix(ao, 1., .0);
    diffuseColor.rgb = col * mix(.35, 1., ao); float iAO = ao;`,
    normal: `normal = normalize((viewMatrix * vec4(gN, 0.)).xyz);`,
    out: /* glsl */`
    { vec3 V = -iCam / iD; float fr = pow(1. - saturate(dot(gN, V)), 3.); float toSun = pow(saturate(dot(-V, iSunDir) * .5 + .5), 3.);
      outgoingLight += iGlow * fr * (.10 + .5 * toSun) * iAO * mix(1., .10, smoothstep(.2, .75, N0.y)) * (1. - .5 * vMix.y) * (.35 + .65 * smoothstep(-.8, .4, gN.y));
      outgoingLight += diffuseColor.rgb * iGlow * under * .28 * iAO; } // warm bounce from the cloud sea on hanging rock`,
  });
}
function glyphMaterial(ctx) {
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    uniforms: { iTime: ctx.U.uTime, iNight: ctx.U.uNight, iDusk: ctx.U.uDusk, iHit: ctx.U.uHit },
    vertexShader: `attribute float aId; varying vec2 vU; varying float vI, vD; varying vec3 vP; void main(){ vU = uv * 1.05; vI = aId; vP = position; vec4 m = viewMatrix * vec4(position, 1.); vD = -m.z; gl_Position = projectionMatrix * m; }`,
    fragmentShader: `uniform float iTime, iNight, iDusk; uniform vec4 iHit; varying vec2 vU; varying float vI, vD; varying vec3 vP;
    float sg(vec2 p, vec2 a, vec2 b){ vec2 q = p - a, d = b - a; return length(q - d * clamp(dot(q, d) / dot(d, d), 0., 1.)); }
    void main(){ vec2 p = vU; float k = mod(vI, 6.), d = 9.;
      if (k < 1.) d = min(abs(length(p) - .62), sg(p, vec2(0., -.9), vec2(0., .9)));
      else if (k < 2.) d = min(min(sg(p, vec2(-.6, -.7), vec2(0., .75)), sg(p, vec2(.6, -.7), vec2(0., .75))), abs(length(p - vec2(0., -.2)) - .2));
      else if (k < 3.) d = min(abs(length(p - vec2(0., .3)) - .42), min(sg(p, vec2(0., -.12), vec2(0., -.85)), sg(p, vec2(-.4, -.5), vec2(.4, -.5))));
      else if (k < 4.) d = min(abs(abs(p.x) + abs(p.y) - .75) * .7, length(p) - .1);
      else if (k < 5.) d = min(abs(length(p - vec2(-.25, 0.)) - .55), abs(length(p - vec2(.25, 0.)) - .55));
      else d = min(min(sg(p, vec2(-.5, .7), vec2(.5, .2)), sg(p, vec2(.5, .2), vec2(-.5, -.25))), sg(p, vec2(-.5, -.25), vec2(.5, -.75)));
      float line = smoothstep(.085, .03, d), halo = exp(-max(d, 0.) * 7.) * .28 * smoothstep(1.05, .75, max(abs(p.x), abs(p.y)));
      float ring = exp(-pow(distance(vP, iHit.xyz) - iHit.w * 40., 2.) * .02) * exp(-iHit.w * .8);
      float a = (.30 + 1.1 * iDusk + 1.7 * iNight) * (.75 + .25 * sin(iTime * .9 + vI * 1.7)) + ring * 4.;
      gl_FragColor = vec4(vec3(.28, .85, 1.) * (line * 1.5 + halo) * a * exp(-vD * .004), 1.); }`, });
  return m;
}

/* ---------- module ---------- */
export async function createTerrain(ctx) {
  if (BIG) return (await import('./worlds/land.js')).createLand(ctx);
  const pause = () => new Promise(r => setTimeout(r, 0));
  isleTextures(await take('isleTex', isleTexData)); treeSpots(); const mat = terrainMaterial(ctx), group = new THREE.Group(); group.name = 'terrain';
  const add = (g, cast) => { const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.castShadow = !!cast; m.matrixAutoUpdate = false; m.renderOrder = 3; group.add(m); return m; }; // after grass, trees, dinos and archer: the ground shader skips every pixel they hide
  const isles = [];
  for (const I of ISLANDS) { const part = async k => add(await take(`isle${I.id}${k}`, () => islandGeo(I.id, k))), hi = await part('hi'); await pause(); const uHi = await part('uHi'); await pause(); const lo = await part('lo'), uLo = await part('uLo'); lo.visible = uLo.visible = false; isles.push({ I, hi, lo, uHi, uLo, near: true }); await pause(); }
  add(await take('small', buildSmall)); await pause(); const far = add(await take('far', buildFar)); far.receiveShadow = false; await pause();
  const { ruins, glyphs } = await take('ruins', buildRuins); add(ruins, true);
  const gm = new THREE.Mesh(glyphs, glyphMaterial(ctx)); gm.renderOrder = 6; gm.matrixAutoUpdate = false; group.add(gm);
  ctx.scene.add(group);
  let tier = 2;
  const api = {
    group, material: mat, trees: treeSpots(), ruins: RUINS, isletY, groundY,
    update(dt) {
      updateWind(ctx, dt);
      const c = ctx.camera.position;
      for (const s of isles) { // detail mesh only for the island you are on or close to
        const d = Math.hypot(c.x - s.I.c[0], (c.y - s.I.c[1]) * 0.7, c.z - s.I.c[2]), lim = s.I.R + [-5, 20, 45, 200][tier];
        s.near = d < lim + (s.near ? 6 : 0) || (tier > 0 && d < s.I.R + 8); s.hi.visible = s.near; s.lo.visible = !s.near;
        const above = c.y > s.I.c[1] - 1 && edgeT(s.I, c.x, c.z) < 0.97, u = s.near && !above; s.uHi.visible = u; s.uLo.visible = !u; // the rock belly needs detail only when you can see it
      }
    },
    setTier(t) { tier = t; },
    dispose() { group.traverse(o => { o.geometry?.dispose(); }); mat.dispose(); gm.material.dispose(); ctx.scene.remove(group); },
  };
  return api;
}

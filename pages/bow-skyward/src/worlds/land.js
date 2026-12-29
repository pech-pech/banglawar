// The one big land of a new world (owner: maker LAND): ground, hanging rock, islets, far isles, arches, props.
// Also exports stuffMaterial, the vertex-colour material the other makers use. Contract: CONTRACT-WORLDS.md
import * as THREE from '../../vendor/three.module.js';
import { take } from '../bake.js';
import { isleMaterial, isleTextures, isleTexData, updateWind, isletY } from '../terrain.js';
import {
  TAU, clamp, lerp, smooth, mulberry32, fbm2, WORLD, BIG, K, LANDS, ISLANDS, ISLETS, ARCHES, HERD_HOME, rimR, edgeT, groundY,
} from '../layout.js';

/* ---------- material for everything that carries its own vertex colours (flora, props, creatures of the air ...) ---------- */
/** Vertex-colour Lambert with the isle light, fog and wind. Geometry: position, normal, color (linear), aBend 0..1 if it sways.
 *  Works on Mesh and InstancedMesh (instanceColor too). sway 0..1: how much the wind bends it. glow: share of its own colour it gives off, stronger at dusk and night.
 *  key: shader cache name. Extra settings (side, transparent ...) can be set on the returned material. */
export function stuffMaterial(ctx, { sway = 0, glow = 0, key = 'stuff' } = {}) {
  const uni = { uBendK: { value: sway }, uOwnGlow: { value: glow } };
  const m = isleMaterial(ctx, `stuff-${key}-${sway > 0 ? 1 : 0}`, { vertexColors: true }, {
    pars: `uniform float uBendK; ${sway > 0 ? 'attribute float aBend;' : ''}`,
    normal: `vec3 objectNormal = normal;`,
    begin: /* glsl */`vec3 transformed = position;
    ${sway > 0 ? `{
      #ifdef USE_INSTANCING
        mat3 im = mat3(instanceMatrix); vec3 io = (modelMatrix * instanceMatrix * vec4(0., 0., 0., 1.)).xyz;
      #else
        mat3 im = mat3(1.); vec3 io = (modelMatrix * vec4(position.x, 0., position.z, 1.)).xyz;
      #endif
      float gu = iGustAt(io.xz), b = aBend * aBend * uBendK, ph = io.x * .7 + io.z * .9;
      float lean = b * (.10 + .55 * gu + .09 * sin(iTime * 1.7 + ph) * (.4 + iSway));
      vec3 push = vec3(iWDir.x * lean, -.25 * lean * lean, iWDir.y * lean);
      push.xz += b * .045 * (.3 + iSway) * vec2(sin(iTime * 4.3 + ph + position.y * 3.), cos(iTime * 3.7 + ph + position.x * 4.));
      transformed += (push * im) / max(dot(im[0], im[0]), 1e-4);
    }` : ''}`,
  }, {
    pars: `uniform float uOwnGlow;`,
    map: sway > 0 ? `gWrap = .35; gTrans = .35; gTransCol = vec3(1.15, 1.1, .7);` : `gWrap = .12;`,
    out: /* glsl */`
    { float fr = pow(1. - saturate(dot(normal, normalize(vViewPosition))), 3.);
      outgoingLight += iGlow * fr * .07 + diffuseColor.rgb * uOwnGlow * (.45 + 1.6 * iNight + .8 * iDusk); }`,
  }, uni);
  return m;
}

/* ---------- the look of the world (world file wins, these fill what is missing) // admin default ---------- */
const LOOKS = {
  redrock: { low: [0.30, 0.115, 0.048], high: [0.50, 0.255, 0.095], steep: [0.34, 0.105, 0.048], dark: [0.095, 0.035, 0.028], pathCol: [0.56, 0.34, 0.17], band: 0.95, bandB: [0.62, 0.34, 0.17], snow: 0, gloss: 0.04, glow: null, grassA: [0.36, 0.25, 0.055], grassB: [0.20, 0.17, 0.05], dust: 0.45 },
  ember: { low: [0.020, 0.017, 0.020], high: [0.050, 0.036, 0.036], steep: [0.045, 0.030, 0.030], dark: [0.007, 0.005, 0.007], pathCol: [0.095, 0.066, 0.052], band: 0.55, bandB: [0.115, 0.045, 0.028], snow: 0, gloss: 0.16, glow: [3.2, 0.72, 0.07], grassA: [0.20, 0.018, 0.014], grassB: [0.30, 0.065, 0.018], dust: 0.2 },
  frost: { low: [0.34, 0.43, 0.56], high: [0.66, 0.72, 0.82], steep: [0.075, 0.125, 0.22], dark: [0.022, 0.045, 0.095], pathCol: [0.36, 0.43, 0.56], band: 0.55, bandB: [0.20, 0.40, 0.60], snow: 1, gloss: 0.6, glow: null, grassA: [0.030, 0.085, 0.115], grassB: [0.085, 0.165, 0.185], dust: 0.35 },
};
const STYLE = LOOKS[WORLD.id] ? WORLD.id : 'redrock';
const look = { ...LOOKS[STYLE], ...(WORLD.look?.ground || {}) };
const SNOWY = look.snow > 0.5;

/** [plantCover, sandOrSnow, path, bareRock] when the world brings no mix of its own // admin default */
function plainMix(x, z, y, slope, t) {
  const bare = smooth(0.55, 1.05, slope);
  const plant = smooth(-0.02, 0.3, fbm2(x * 0.045 + 3, z * 0.045 - 8, 3)) * (1 - bare) * (1 - smooth(0.9, 0.98, t));
  const cover = SNOWY ? 1 - bare : smooth(0.0, 0.3, fbm2(x * 0.022 + 7, z * 0.022 + 2, 3)) * (1 - bare);
  let path = 0;
  for (const I of ISLANDS) for (const p of [I.station, I.beacon]) path = Math.max(path, 1 - smooth(1.8, 3.6, Math.hypot(x - p.x / K, z - p.z / K) + 0.6 * fbm2(x * 0.4, z * 0.4, 2)));
  return [plant * (1 - path), cover * (1 - path), path, bare];
}
const mixOf = WORLD.look?.mix || plainMix;

/* ---------- small maths ---------- */
const h3 = (x, y, z) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1440662683); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function noise3(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z); let u = x - xi, v = y - yi, w = z - zi;
  u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w);
  const a = lerp(lerp(h3(xi, yi, zi), h3(xi + 1, yi, zi), u), lerp(h3(xi, yi + 1, zi), h3(xi + 1, yi + 1, zi), u), v);
  const b = lerp(lerp(h3(xi, yi, zi + 1), h3(xi + 1, yi, zi + 1), u), lerp(h3(xi, yi + 1, zi + 1), h3(xi + 1, yi + 1, zi + 1), u), v);
  return lerp(a, b, w) * 2 - 1;
}
const fbm3 = (x, y, z) => 0.6 * noise3(x, y, z) + 0.3 * noise3(x * 2.1, y * 2.1, z * 2.1) + 0.15 * noise3(x * 4.3, y * 4.3, z * 4.3);

/* ---------- geometry builder: position, aMix (plant, sand/snow, path, bare), aAO (shade, ice, glow, bob) ---------- */
const byte = (v) => (v > 0 ? (v < 1 ? v * 255 : 255) : 0);
class Geo {
  constructor() { this.p = []; this.m = []; this.a = []; this.i = []; }
  get n() { return this.p.length / 3; }
  v(x, y, z, g, s, path, bare, ao = 1, ice = 0, glow = 0, bob = 0) { // bytes must be held to 0..1: 1.02 wraps round to black
    this.p.push(x, y, z); this.m.push(byte(g), byte(s), byte(path), byte(bare)); this.a.push(byte(ao), byte(ice), byte(glow), byte(bob)); return this.p.length / 3 - 1; }
  t(a, b, c) { this.i.push(a, b, c); }
  ring(r0, r1, M) { for (let i = 0; i < M; i++) { const j = (i + 1) % M; this.t(r0 + i, r0 + j, r1 + i); this.t(r0 + j, r1 + j, r1 + i); } } // stitch ring r0 (upper) to r1 (lower), M points each, angle growing
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('aMix', new THREE.BufferAttribute(new Uint8Array(this.m), 4, true));
    g.setAttribute('aAO', new THREE.BufferAttribute(new Uint8Array(this.a), 4, true));
    g.setIndex(this.i); g.computeVertexNormals(); g.computeBoundingSphere(); g.computeBoundingBox(); return g;
  }
}

/* ---------- ground ---------- */
// where the ground is fine: round what each archer spot looks at, and the home herd
const FOCUS = [...ISLANDS.map((I) => ({ x: I.station.x, z: I.station.z + (Math.cos(I.station.yaw) > 0 ? -15 : 15), r: 33 })), { x: HERD_HOME.x, z: HERD_HOME.z, r: 20 }];
const nearD = (x0, z0, s) => { let m = 1e9; for (const f of FOCUS) m = Math.min(m, Math.hypot(Math.max(0, x0 - f.x, f.x - x0 - s), Math.max(0, z0 - f.z, f.z - z0 - s)) - f.r); return m; };
const yAtRim = (L, x, z) => { const y = groundY(x, z); return y === null ? L.c[1] - 2.6 : y; };

/** coarse height picture of a land, for the baked shade */
function heightGrid(L) {
  const step = 2.5, half = L.R * 1.2, n = Math.ceil(half * 2 / step) + 1, h = new Float32Array(n * n).fill(NaN);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const y = groundY(L.c[0] - half + i * step, L.c[2] - half + j * step); if (y !== null) h[j * n + i] = y; }
  return (x, z, alt) => {
    const u = clamp((x - L.c[0] + half) / step, 0, n - 1.001), v = clamp((z - L.c[2] + half) / step, 0, n - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * n + i;
    const y = lerp(lerp(h[k], h[k + 1], a), lerp(h[k + n], h[k + n + 1], a), b); return Number.isNaN(y) ? alt : y;
  };
}
const RING = []; for (const [r, w] of [[3, 0.55], [9, 0.45]]) for (let k = 0; k < 6; k++) RING.push([Math.cos(k / 6 * TAU + r) * r, Math.sin(k / 6 * TAU + r) * r, w / 6]);
const BOX = ARCHES.map((A) => A.reduce((B, b) => [Math.min(B[0], b[0] - b[3] * 2.4), Math.max(B[1], b[0] + b[3] * 2.4), Math.min(B[2], b[2] - b[3] * 2.4), Math.max(B[3], b[2] + b[3] * 2.4)], [1e9, -1e9, 1e9, -1e9]));
function shadeAt(H, x, y, z) {
  let d = 0; for (const [dx, dz, w] of RING) d += w * (H(x + dx, z + dz, y) - y);
  let ao = 1 - clamp(d * 0.17, -0.06, 0.55);
  for (let n = 0; n < ARCHES.length; n++) { const B = BOX[n]; if (x < B[0] || x > B[1] || z < B[2] || z > B[3]) continue; for (const b of ARCHES[n]) { const ax = x - b[0], az = z - b[2], q = ax * ax + az * az; if (q >= 5.76 * b[3] * b[3] || b[1] <= y - b[3]) continue; const dd = Math.sqrt(q); ao *= lerp(clamp(0.55 + 0.03 * (b[1] - y), 0.55, 0.9), 1, smooth(b[3] * 0.5, b[3] * 2.4, dd)); } }
  return ao;
}

/** quadtree over the land (cells minC..maxC metres), no cracks: every cell is fanned through all corners its neighbours put on its edges */
function topGeo(L, H, minC, maxC) {
  const half = Math.ceil(L.R * 1.18 / maxC) * maxC, x0 = L.c[0] - half, z0 = L.c[2] - half, W = Math.round(half * 2 / minC) + 1;
  const leaves = [], size = new Map(), tOf = (x, z) => edgeT(L, x, z);
  const hy = (x, z) => H(x, z, L.c[1]);
  const split = (i, j, n) => { // i, j, n in units of minC
    const s = n * minC, x = x0 + i * minC, z = z0 + j * minC;
    if (n > 1) {
      const d = nearD(x, z, s), want = d <= 0 ? minC : d < 16 ? minC * 2 : maxC;
      let cut = s > want + 1e-6;
      if (!cut && s > minC * 1.5) { // cliffs and gorges get finer cells wherever they are
        const a = hy(x, z), b = hy(x + s, z), c = hy(x, z + s), e = hy(x + s, z + s), h = s / 2;
        const dev = Math.max(Math.abs(hy(x + h, z + h) - (a + b + c + e) / 4), Math.abs(hy(x + h, z) - (a + b) / 2), Math.abs(hy(x, z + h) - (a + c) / 2), Math.abs(hy(x + s, z + h) - (b + e) / 2), Math.abs(hy(x + h, z + s) - (c + e) / 2));
        cut = dev > (s > minC * 2.5 ? 0.75 : 1.5);
      }
      if (cut) { const m = n / 2; split(i, j, m); split(i + m, j, m); split(i, j + m, m); split(i + m, j + m, m); return; }
    }
    const h = s / 2;
    if (tOf(x, z) > 1 && tOf(x + s, z) > 1 && tOf(x, z + s) > 1 && tOf(x + s, z + s) > 1 && tOf(x + h, z + h) > 1) return;
    leaves.push(i, j, n);
    for (const k of [j * W + i, j * W + i + n, (j + n) * W + i, (j + n) * W + i + n]) size.set(k, Math.min(size.get(k) ?? 1e9, s));
  };
  const top = Math.round(maxC / minC), count = Math.round(half * 2 / maxC);
  for (let j = 0; j < count; j++) for (let i = 0; i < count; i++) split(i * top, j * top, top);

  const G = new Geo(), ids = new Map(), P = [];
  const vert = (key, i, j, cell) => { // a little off the grid, pulled onto the rim when outside or nearly so
    let id = ids.get(key); if (id !== undefined) return id;
    const k = h3(i | 0, j | 0, 71), q = h3(i | 0, j | 0, 137);
    let x = x0 + i * minC + (k - 0.5) * 0.42 * cell, z = z0 + j * minC + (q - 0.5) * 0.42 * cell; const t = tOf(x, z);
    if (t > 1 - 0.34 * cell / L.R) { const f = 0.9995 / t; x = L.c[0] + (x - L.c[0]) * f; z = L.c[2] + (z - L.c[2]) * f; }
    id = P.length / 3; P.push(x, yAtRim(L, x, z), z); ids.set(key, id); return id;
  };
  const corner = (i, j) => vert(j * W + i, i, j, size.get(j * W + i));
  const tris = [];
  const tri = (a, b, c) => { // drops the slivers the rim pull leaves
    const ux = P[b * 3] - P[a * 3], uz = P[b * 3 + 2] - P[a * 3 + 2], vx = P[c * 3] - P[a * 3], vz = P[c * 3 + 2] - P[a * 3 + 2];
    if (uz * vx - ux * vz > 0.02) tris.push(a, b, c);
  };
  const ring = [];
  for (let l = 0; l < leaves.length; l += 3) {
    const i = leaves[l], j = leaves[l + 1], n = leaves[l + 2]; ring.length = 0;
    const walk = (ai, aj, di, dj) => { ring.push(corner(ai, aj)); for (let s = 1; s < n; s++) { const ci = ai + di * s, cj = aj + dj * s; if (size.has(cj * W + ci)) ring.push(corner(ci, cj)); } };
    walk(i, j, 0, 1); walk(i, j + n, 1, 0); walk(i + n, j + n, 0, -1); walk(i + n, j, -1, 0);
    if (ring.length === 4) { // the diagonal along the slope, so cliffs stay clean
      const [a, b, c, d] = ring;
      if (Math.abs(P[a * 3 + 1] - P[c * 3 + 1]) <= Math.abs(P[b * 3 + 1] - P[d * 3 + 1])) { tri(a, b, c); tri(a, c, d); } else { tri(a, b, d); tri(b, c, d); }
    } else {
      const m = vert(-1 - l, i + n / 2, j + n / 2, n * minC * 0.5);
      for (let k = 0; k < ring.length; k++) tri(m, ring[k], ring[(k + 1) % ring.length]);
    }
  }
  // normals first: the slope goes into the world's mix
  const nV = P.length / 3, N = new Float32Array(nV * 3);
  for (let t = 0; t < tris.length; t += 3) {
    const a = tris[t] * 3, b = tris[t + 1] * 3, c = tris[t + 2] * 3;
    const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    for (const q of [a, b, c]) { N[q] += nx; N[q + 1] += ny; N[q + 2] += nz; }
  }
  for (let v = 0; v < nV; v++) {
    const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2], nx = N[v * 3], ny = N[v * 3 + 1], nz = N[v * 3 + 2];
    const slope = Math.hypot(nx, nz) / Math.max(Math.abs(ny), 1e-4), t = tOf(x, z), m = mixOf(x / K, z / K, y, Math.min(slope, 8), t);
    G.v(x, y, z, m[0], m[1], m[2], m[3], shadeAt(H, x, y, z));
  }
  G.i = tris;
  // skirt: a short wall hanging from the rim, so no gap to the rock below can show
  const has = new Set(); for (let t = 0; t < tris.length; t += 3) for (let e = 0; e < 3; e++) has.add(tris[t + e] * nV + tris[t + (e + 1) % 3]);
  const up = new Map(), low = new Map();
  const copy = (map, a, dy, pull) => { let id = map.get(a); if (id === undefined) { const x = P[a * 3], z = P[a * 3 + 2]; id = G.v(x + (L.c[0] - x) * pull, P[a * 3 + 1] - dy, z + (L.c[2] - z) * pull, 0, 0, 0, 1, dy ? 0.55 : 0.8); map.set(a, id); } return id; };
  const nT = tris.length;
  for (let t = 0; t < nT; t += 3) for (let e = 0; e < 3; e++) {
    const a = tris[t + e], b = tris[t + (e + 1) % 3];
    if (has.has(b * nV + a) || tOf(P[a * 3], P[a * 3 + 2]) < 0.97 || tOf(P[b * 3], P[b * 3 + 2]) < 0.97) continue;
    const a0 = copy(up, a, 0, 0), b0 = copy(up, b, 0, 0), a1 = copy(low, a, 2.8, 0.006), b1 = copy(low, b, 2.8, 0.006);
    G.t(a0, a1, b1); G.t(a0, b1, b0);
  }
  return G.build();
}

/* ---------- hanging rock ---------- */
/** body of the underside. L: {c, R, depth}, rim(a), yr(a) rim height. M points round, rows rows. */
function underBody(G, L, M, rows, rim, yr, seed, amp) {
  const s0 = seed * 13.7, prof = (q) => (q < 0.08 ? lerp(0.992, 0.955, q / 0.08) : 0.955 * Math.pow(1 - (q - 0.08) / 0.92, 1.12));
  const lean = [(h3(seed, 1, 2) - 0.5) * L.R * 0.24, (h3(seed, 3, 4) - 0.5) * L.R * 0.24], ledge = Math.max(2.4, amp * 0.9), f = 1 / (amp * 2.2);
  let prev = -1;
  for (let j = 0; j <= rows; j++) {
    const q = Math.pow(j / rows, 1.2), start = G.n;
    for (let i = 0; i < M; i++) {
      const a = i / M * TAU, ca = Math.cos(a), sa = Math.sin(a), R0 = rim(a), y0 = yr(a);
      let y = y0 - 1.1 - L.depth * q, r = R0 * prof(q);
      const X = L.c[0] + ca * r, Z = L.c[2] + sa * r, on = smooth(0, 0.09, q), taper = clamp(r / (L.R * 0.22), 0.05, 1);
      const butt = 1 - Math.abs(fbm3(ca * 4.6 + s0, q * 1.3, sa * 4.6 - s0)) * 2.7;                     // great hanging columns
      const flute = 1 - Math.abs(noise3(ca * 13 - s0, q * 2.5, sa * 13)) * 2;                             // narrow flutes on them
      const rough = fbm3(X * f * 2.4, y * f * 2, Z * f * 2.4), step = ((y / ledge + 0.8 * noise3(ca * 3 + s0, 0, sa * 3)) % 1 + 1) % 1;
      const D = on * taper * amp * (0.78 * butt - 0.34 + 0.24 * flute + 0.7 * rough + 0.36 * (smooth(0, 0.6, step) - smooth(0.88, 1, step) - 0.4));
      r = Math.max(0.02, r + D); y += on * rough * amp * 0.5 * (1 - q);
      const ao = clamp(0.64 + D / amp * 0.55 + 0.12 * flute, 0.25, 1) * lerp(1, 0.7, smooth(0.05, 0.55, q));
      G.v(L.c[0] + ca * r + lean[0] * q * q, y, L.c[2] + sa * r + lean[1] * q * q, 0, 0, 0, 1, ao);
    }
    if (prev >= 0) G.ring(prev, start, M); prev = start;
  }
  return (t, a) => { const q = 0.08 + 0.92 * (1 - Math.pow(clamp(t / 0.955, 0, 1), 1 / 1.12)); return { y: yr(a) - L.depth * q, x: L.c[0] + Math.cos(a) * rim(a) * t + lean[0] * q * q, z: L.c[2] + Math.sin(a) * rim(a) * t + lean[1] * q * q }; };
}
function spike(G, x, y, z, r0, len, M, rows, seed, ice = 0) { // faceted stalactite with shoulders
  let prev = -1; const lx = (h3(seed * 10 | 0, 5, 1) - 0.5) * r0 * 1.2, lz = (h3(seed * 10 | 0, 9, 1) - 0.5) * r0 * 1.2;
  for (let j = 0; j <= rows; j++) {
    const q = j / rows, st = G.n, yy = y - len * q, shoulder = 0.24 * ((((yy / (r0 * 0.55 + 1.5) + seed) % 1) + 1) % 1 - 0.5);
    for (let i = 0; i < M; i++) {
      const a = i / M * TAU, ca = Math.cos(a), sa = Math.sin(a), n = fbm3(ca * 1.6 + seed, q * 3.4, sa * 1.6), b = 1 - Math.abs(noise3(ca * 2.6 - seed, q * 1.2, sa * 2.6)) * 1.5;
      const r = j === rows ? 0.02 : Math.max(0.02, r0 * Math.pow(1 - q, 0.95) * (0.62 + 0.75 * n + 0.5 * b + shoulder));
      G.v(x + ca * r + lx * q * q, yy + n * r0 * 0.16, z + sa * r + lz * q * q, 0, 0, 0, 1, clamp(0.42 + 0.42 * b + 0.2 * q, 0.28, 1), ice * q);
    }
    if (prev >= 0) G.ring(prev, st, M); prev = st;
  }
}
function underGeo(L, fine) {
  const G = new Geo(), rim = (a) => rimR(L, a) * 0.9995, yr = (a) => { const r = rim(a); return yAtRim(L, L.c[0] + Math.cos(a) * r, L.c[2] + Math.sin(a) * r); };
  const at = underBody(G, L, fine ? 230 : 120, fine ? 24 : 11, rim, yr, 3 + L.land, L.R * 0.095);
  const R = mulberry32(977 + L.land * 31), n = 30, ice = SNOWY ? 1 : 0;
  for (let i = 0; i < n; i++) {
    const a = (i * 0.618034 + R() * 0.04) * TAU, t = 0.16 + 0.68 * R(), p = at(t, a), r = (0.045 + R() * R() * 0.115) * L.R, len = r * 1.6 + L.depth * (0.10 + R() * 0.32);
    spike(G, p.x, p.y + r * 1.4, p.z, r, len, fine ? 12 : 7, fine ? 12 : 6, i * 3.7 + 0.5, ice);
    if (i % 2 === 0) spike(G, p.x + r * 0.75, p.y + r * 0.8, p.z - r * 0.4, r * 0.45, len * 0.55, fine ? 8 : 5, fine ? 7 : 4, i * 5.1 + 2.5, ice);
  }
  return G.build();
}

/* ---------- islets and drifting rocks ---------- */
function smallGeo() {
  const G = new Geo(), R = mulberry32(1733);
  ISLETS.forEach((I, i) => {
    const L = { c: [I.x, I.y, I.z], R: I.r * 1.08, depth: I.r * (1.8 + R() * 0.8), seed: 40 + i }, rim = (a) => rimR(L, a), M = 36, rows = 5;
    let prev = G.n; G.v(I.x, isletY(i, I.x, I.z), I.z, 0.7, SNOWY ? 1 : 0, 0, 0);
    for (let j = 1; j <= rows; j++) {
      const t = j === rows ? 0.9995 : j / rows, st = G.n;
      for (let k = 0; k < M; k++) {
        const a = k / M * TAU, r = rim(a) * t, x = I.x + Math.cos(a) * r, z = I.z + Math.sin(a) * r, y = isletY(i, x, z), edge = smooth(0.7, 1, t);
        G.v(x, y, z, (1 - edge) * smooth(-0.3, 0.3, fbm2(x * 0.3, z * 0.3, 2)), SNOWY ? 1 - edge * 0.3 : smooth(0, 0.4, fbm2(x * 0.2 + 9, z * 0.2, 2)), 0, edge);
      }
      for (let k = 0; k < M; k++) { const k2 = (k + 1) % M; if (j === 1) G.t(prev, st + k2, st + k); else { G.t(prev + k, prev + k2, st + k); G.t(prev + k2, st + k2, st + k); } }
      prev = st;
    }
    const rim2 = (a) => rim(a) * 0.9995, yr = (a) => isletY(i, I.x + Math.cos(a) * rim2(a), I.z + Math.sin(a) * rim2(a));
    const at = underBody(G, L, M, 9, rim2, yr, i + 9, L.R * 0.17);
    // the lip of this rock sits right on the top surface (no skirt needed at this size)
    for (let k = 0; k < M; k++) { const a = k / M * TAU; G.p[(prev + M + k) * 3 + 1] = yr(a) - 0.05; G.p[(prev + M + k) * 3] = I.x + Math.cos(a) * rim2(a); G.p[(prev + M + k) * 3 + 2] = I.z + Math.sin(a) * rim2(a); }
    for (let k = 0; k < 3; k++) { const a = R() * TAU, p = at(0.2 + R() * 0.45, a), r = I.r * (0.13 + R() * 0.13); spike(G, p.x, p.y + r * 1.4, p.z, r, I.r * (0.7 + R() * 0.9), 8, 7, 90 + i * 5 + k, SNOWY ? 1 : 0); }
  });
  for (const L of LANDS) for (let c = 0; c < 30; c++) { // loose rocks round the land
    const a = R() * TAU, d = L.R * (1.2 + R() * 0.5), x = L.c[0] + Math.cos(a) * d, z = L.c[2] + Math.sin(a) * d, y = L.c[1] - 8 - R() * R() * L.depth * 0.8, r = 0.8 + R() * R() * 4.5, bob = 0.1 + R() * 0.9;
    const M = 7, K2 = 5; let prev = -1;
    for (let j = 0; j <= K2; j++) {
      const v = j / K2, st = G.n;
      for (let i = 0; i < M; i++) {
        const an = i / M * TAU, ca = Math.cos(an), sa = Math.sin(an), n = 1 + 0.55 * noise3(ca * 1.4 + c, v * 2.2, sa * 1.4);
        const rr = j === 0 || j === K2 ? 0.02 : r * Math.pow(Math.sin(Math.PI * v), 0.7) * (1.1 - 0.7 * v) * n;
        G.v(x + ca * rr, y + r * (0.55 - 1.9 * v) * (0.8 + 0.2 * n), z + sa * rr, 0, v < 0.35 && SNOWY ? 1 : 0, 0, v < 0.35 ? 0.2 : 1, 1 - 0.45 * v, 0, 0, bob);
      }
      if (prev >= 0) G.ring(prev, st, M); prev = st;
    }
  }
  return G.build();
}

/* ---------- far isles on the horizon ---------- */
const FAR = [ // x, y, z, r, depth // admin default
  [-290, 16, -520, 66, 96], [300, 34, -590, 82, 120], [-70, 62, -780, 74, 110], [520, -4, -220, 62, 88], [-540, 2, -170, 70, 100],
  [150, 10, -900, 96, 140], [-430, 24, 320, 58, 86], [390, 40, 430, 76, 110], [40, 14, 700, 70, 104], [-200, -8, 560, 46, 70]];
function farGeo() {
  const G = new Geo(), R = mulberry32(3307 + STYLE.length);
  FAR.forEach(([x, y, z, r0, d0], i) => {
    const r = r0 * (0.85 + R() * 0.3), L = { c: [x, y, z], R: r, depth: d0, seed: 60 + i }, rim = (a) => rimR(L, a), M = 32, rows = 7;
    const peaks = [[0, 0, 1], [(R() - 0.5) * r, (R() - 0.5) * r, 0.55 + R() * 0.3], [(R() - 0.5) * r * 1.2, (R() - 0.5) * r * 1.2, 0.4 + R() * 0.3]];
    const tall = R();
    const hill = (px, pz, t) => {
      const n = fbm2(px * 3 / r + i, pz * 3 / r, 3), dx = px - x, dz = pz - z, edge = 1 - smooth(0.82, 1, t);
      if (STYLE === 'redrock') { let h = 0; for (const [ox, oz, s] of peaks) { const q = Math.hypot(dx - ox, dz - oz) / (r * 0.48 * s) + n * 0.5; h = Math.max(h, (smooth(1.12, 0.92, q) * 0.62 + smooth(0.72, 0.56, q) * 0.38) * r * (0.28 + 0.3 * tall) * s); } return h * edge + n * 2 - 1.5 * t; }
      if (STYLE === 'ember') { const q = Math.hypot(dx, dz) / r + n * 0.14; return (Math.pow(clamp(1 - q * 1.15, 0, 1), 1.5) * r * (0.62 + 0.3 * tall) - smooth(0.17, 0.02, q) * r * 0.2) * edge + n * 3 - 1.5 * t; }
      let h = 0; for (const [ox, oz, s] of peaks) { const q = Math.hypot(dx - ox, dz - oz) / (r * 0.62 * s) + n * 0.45; h = Math.max(h, Math.pow(clamp(1 - q, 0, 1), 1.35) * r * (0.6 + 0.4 * tall) * s); }
      return h * edge * (1 + 0.5 * Math.abs(n)) + n * 2 - 1.5 * t;
    };
    const put = (px, pz, t) => {
      const h = hill(px, pz, t), hr = h / r, lava = STYLE === 'ember' ? smooth(0.14, 0.04, Math.hypot(px - x, pz - z) / r) : 0;
      const bare = STYLE === 'redrock' ? smooth(0.04, 0.1, hr) * 0.9 : SNOWY ? smooth(0.1, 0.4, fbm2(px * 9 / r, pz * 9 / r, 2)) * smooth(0.02, 0.2, hr) : smooth(0.02, 0.15, hr) * 0.7;
      return G.v(px, y + h, pz, (1 - smooth(0.01, 0.09, hr)) * 0.8, SNOWY ? 1 - bare : 0.4, 0, bare, clamp(0.8 + hr * 0.7, 0.5, 1), 0, lava);
    };
    let prev = put(x, z, 0);
    for (let j = 1; j <= rows; j++) {
      const t = j === rows ? 0.9995 : Math.pow(j / rows, 0.85), st = G.n;
      for (let k = 0; k < M; k++) { const a = k / M * TAU, rr = rim(a) * t; put(x + Math.cos(a) * rr, z + Math.sin(a) * rr, t); }
      for (let k = 0; k < M; k++) { const k2 = (k + 1) % M; if (j === 1) G.t(prev, st + k2, st + k); else { G.t(prev + k, prev + k2, st + k); G.t(prev + k2, st + k2, st + k); } }
      prev = st;
    }
    const rim2 = (a) => rim(a) * 0.9995, yr = (a) => y + hill(x + Math.cos(a) * rim2(a), z + Math.sin(a) * rim2(a), 0.9995) + 0.9;
    const at = underBody(G, L, M, 8, rim2, yr, i + 33, r * 0.12);
    for (let k = 0; k < 4; k++) { const a = R() * TAU, p = at(0.25 + R() * 0.45, a), q = r * (0.09 + R() * 0.09); spike(G, p.x, p.y + q * 1.5, p.z, q, d0 * (0.25 + R() * 0.35), 6, 5, 200 + i * 9 + k); }
  });
  return G.build();
}

/* ---------- arches: a smooth rock (or ice) tube through the balls that stop arrows ---------- */
const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - 3 * c + d - a) * t * t * t);
function archGeo() {
  if (!ARCHES.length) return null;
  const G = new Geo(), N = 14, ice = SNOWY ? 1 : 0, P = new THREE.Vector3(), T = new THREE.Vector3(), U = new THREE.Vector3(), V = new THREE.Vector3();
  ARCHES.forEach((A, ai) => {
    if (A.length < 2) return;
    // feet: an end that stands on land goes on down into it
    const foot = (e, inner) => { const g = groundY(e[0], e[2]); if (g === null || e[1] - e[3] > g + 3) return null; return [e[0] + (e[0] - inner[0]) * 0.15, Math.min(e[1] - e[3] * 1.2, g - e[3] * 0.6), e[2] + (e[2] - inner[2]) * 0.15, e[3] * 1.25]; };
    const C = A.slice(), f0 = foot(C[0], C[1]), f1 = foot(C[C.length - 1], C[C.length - 2]); if (f0) C.unshift(f0); if (f1) C.push(f1);
    const pts = [];
    for (let i = 0; i < C.length - 1; i++) {
      const a = C[Math.max(0, i - 1)], b = C[i], c = C[i + 1], d = C[Math.min(C.length - 1, i + 2)], len = Math.hypot(c[0] - b[0], c[1] - b[1], c[2] - b[2]), n = Math.max(1, Math.round(len / 1.3));
      for (let k = 0; k < n; k++) { const t = k / n; pts.push([cr(a[0], b[0], c[0], d[0], t), cr(a[1], b[1], c[1], d[1], t), cr(a[2], b[2], c[2], d[2], t), lerp(b[3], c[3], t)]); }
    }
    pts.push(C[C.length - 1]);
    U.set(1, 0, 0); let prev = -1; const first = G.n;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], s = i / (pts.length - 1), st = G.n;
      T.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(); U.addScaledVector(T, -U.dot(T)); if (U.lengthSq() < 1e-4) U.set(0, 0, 1).addScaledVector(T, -T.z); U.normalize(); V.crossVectors(T, U);
      const thick = 1 + 0.34 * (1 - smooth(0, 0.24, s)) + 0.34 * smooth(0.76, 1, s);
      for (let k = 0; k < N; k++) {
        const an = k / N * TAU; P.copy(U).multiplyScalar(Math.cos(an)).addScaledVector(V, Math.sin(an));
        const X = p[0] + P.x * p[3], Y = p[1] + P.y * p[3], Z = p[2] + P.z * p[3];
        const big = fbm3(X * 0.3 + ai, Y * 0.3, Z * 0.3), sharp = 1 - Math.abs(noise3(X * 0.75, Y * 0.5, Z * 0.75)) * 2.2;
        const beds = ice ? 0 : 0.11 * (smooth(0, 0.7, ((Y * 0.62 + big) % 1 + 1) % 1) - 0.55);
        const r = p[3] * thick * (0.99 + 0.2 * big + 0.09 * sharp + beds);
        const gy = groundY(X, Z), ao = clamp(0.8 + 0.3 * P.y + 0.25 * sharp + 0.1 * big, 0.42, 1) * (gy === null ? 1 : lerp(0.62, 1, smooth(0, 3, p[1] + P.y * r - gy)));
        G.v(p[0] + P.x * r, p[1] + P.y * r, p[2] + P.z * r, 0, ice && P.y > 0.66 ? 1 : 0, 0, ice && P.y > 0.66 ? 0.25 : 1, ao, ice);
      }
      if (prev >= 0) for (let k = 0; k < N; k++) { const k2 = (k + 1) % N; G.t(prev + k, prev + k2, st + k); G.t(prev + k2, st + k2, st + k); }
      prev = st;
    }
    for (const [ring, p, flip] of [[first, pts[0], 1], [prev, pts[pts.length - 1], 0]]) { const c = G.v(p[0], p[1], p[2], 0, 0, 0, 1, 0.6, ice); for (let k = 0; k < N; k++) { const k2 = (k + 1) % N; if (flip) G.t(c, ring + k2, ring + k); else G.t(c, ring + k, ring + k2); } }
  });
  return G.build();
}

/* ---------- parts (also built by the workers) ---------- */
const ART = { redrock: () => import('./redrock-art.js'), ember: () => import('./ember-art.js'), frost: () => import('./frost-art.js') };
// awaited here so that landPart() answers at once, in the page and in a worker; a world without an art file has no props
const art = BIG && ART[WORLD.id] ? await ART[WORLD.id]().catch((e) => { console.warn('[land] no art file', WORLD.id, e?.message || e); return null; }) : null;
const merge = (list) => (list.length === 1 ? list[0] : list.reduce((a, b) => { // several lands: one mesh
  const g = new THREE.BufferGeometry(), na = a.attributes.position.count;
  for (const k of Object.keys(a.attributes)) { const A = a.attributes[k], B = b.attributes[k], arr = new A.array.constructor(A.array.length + B.array.length); arr.set(A.array); arr.set(B.array, A.array.length); g.setAttribute(k, new THREE.BufferAttribute(arr, A.itemSize, A.normalized)); }
  g.setIndex([...a.index.array, ...Array.from(b.index.array, (v) => v + na)]); g.computeBoundingSphere(); g.computeBoundingBox(); return g;
}));
/** Puts the triangles that stand well above the ground first: only those are drawn into the shadow map (boulders' shade is baked). */
function tallFirst(g) {
  if (!g?.index) return g;
  const p = g.attributes.position, ix = g.index.array, tall = [], rest = [];
  for (let t = 0; t < ix.length; t += 3) {
    const a = ix[t], b = ix[t + 1], c = ix[t + 2], y = Math.max(p.getY(a), p.getY(b), p.getY(c)), gy = groundY(p.getX(a), p.getZ(a));
    (gy === null || y - gy > 3 ? tall : rest).push(a, b, c);
  }
  g.setIndex(tall.concat(rest)); g.userData.nTall = tall.length; return g;
}
export const LAND_KEYS = ['ground', 'under', 'small', 'far', 'props', 'arch'];
export function landPart(name) {
  switch (name) {
    case 'ground': { const H = LANDS.map(heightGrid); return { hi: merge(LANDS.map((L, i) => topGeo(L, H[i], 1, 4))), lo: merge(LANDS.map((L, i) => topGeo(L, H[i], 2, 8))) }; }
    case 'under': return { hi: merge(LANDS.map((L) => underGeo(L, true))), lo: merge(LANDS.map((L) => underGeo(L, false))) };
    case 'small': return smallGeo();
    case 'far': return farGeo();
    case 'props': try { return tallFirst(art?.props?.() || null); } catch (e) { console.error('[land] props failed', e); return null; }
    case 'arch': return archGeo();
    default: throw new Error('no land part ' + name);
  }
}

/* ---------- ground material ---------- */
function groundMaterial(ctx) {
  const col = (a) => ({ value: new THREE.Color().setRGB(a[0], a[1], a[2]) });
  const dust = Array.isArray(look.dust) ? look.dust : null;
  const uni = {
    uLow: col(look.low), uHigh: col(look.high), uSteep: col(look.steep), uDark: col(look.dark), uPath: col(look.pathCol), uBandB: col(look.bandB),
    uGrassA: col(look.grassA), uGrassB: col(look.grassB), uCrack: col(look.glow || [0, 0, 0]), uDustCol: col(dust || look.high.map((v) => Math.min(1, v * 1.25 + 0.03))),
    uLook: { value: new THREE.Vector4(look.band, look.snow, look.gloss, dust ? 0.4 : +look.dust || 0) }, uQ: { value: 2 },
  };
  if (SNOWY) uni.uSpot = { value: ISLANDS.slice(0, 3).map((I) => new THREE.Vector4(I.station.x, I.station.z, -Math.sin(I.station.yaw), -Math.cos(I.station.yaw))) };
  return isleMaterial(ctx, 'land-ground' + (look.glow ? '-glow' : ''), {}, {
    pars: `attribute vec4 aMix, aAO; varying vec4 vMix, vAO; varying vec3 vWP, vWN;`,
    normal: `vec3 objectNormal = normal;`,
    begin: `vec3 transformed = position; if (aAO.w > 0.) transformed.y += sin(iTime * .4 + aAO.w * 40.) * .6; vMix = aMix; vAO = aAO; vWP = transformed; vWN = normal;`,
  }, {
    pars: /* glsl */`varying vec4 vMix, vAO; varying vec3 vWP, vWN; vec3 gN; float gCrack, gSpark;
    uniform vec3 uLow, uHigh, uSteep, uDark, uPath, uBandB, uGrassA, uGrassB, uCrack, uDustCol; uniform vec4 uLook; uniform float uQ;
    float lHash(vec2 p){ vec3 q = fract(p.xyx * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    ${SNOWY ? `uniform vec4 uSpot[${Math.min(3, ISLANDS.length)}];
    float lSeg(vec2 p, vec2 b){ return length(p - b * clamp(dot(p, b) / dot(b, b), 0., 1.)); }
    // prints in the snow round an archer spot. q: along, across. A three-toed track crosses in front, boot prints lead up from behind.
    float lPrints(vec2 q){
      float s = q.x * .42 + q.y * .91, c = q.y * .42 - q.x * .91 + 1.55 + .25 * sin(s * .6), k = floor(s / .85);
      vec2 a = vec2(s - (k + .5) * .85, c - (mod(k, 2.) - .5) * .42);
      float d = min(lSeg(a, vec2(.24, 0.)), min(lSeg(a, vec2(.17, .16)), lSeg(a, vec2(.17, -.16)))) - .06;
      float m = smoothstep(.05, -.02, d) * (1. - smoothstep(7., 10., abs(s)));
      float j = floor(q.x / .55); vec2 b = vec2(q.x - (j + .5) * .55, q.y - .75 - (mod(j, 2.) - .5) * .3 - .2 * q.x);
      float boot = (length(b / vec2(.19, .11)) - 1.) * .11;
      return max(m, smoothstep(.035, -.02, boot) * step(q.x, 2.8) * smoothstep(-9., -6., q.x));
    }` : ''}`,
    map: /* glsl */`
    vec3 N0 = normalize(vWN); vec3 iCam = vWP - cameraPosition; float iD = length(iCam);
    float band = uLook.x, snowK = uLook.y; bool full = uQ > 1.5; // tiers 0 and 1 read the textures about half as often
    vec3 w = pow(abs(N0), vec3(4.)); w /= w.x + w.y + w.z;
    vec4 nz = texture2D(iNoise, vWP.xz * .083), nl = texture2D(iNoise, (vWP.xz + vWP.y * .6) * .013);
    float detail = 1. - smoothstep(50., 230., iD) * .65;
    vec4 rx, rz, ry = texture2D(iRock, vWP.xz * .21);
    if (full) { rx = texture2D(iRock, vWP.zy * vec2(.06, .095)); rz = texture2D(iRock, vWP.xy * vec2(.06, .095)); }
    else { rx = texture2D(iRock, (w.x > w.z ? vWP.zy : vWP.xy) * vec2(.06, .095)); rz = rx; }
    vec4 r = rx * w.x + ry * w.y + rz * w.z;
    vec4 big = full ? texture2D(iRock, (vWP.xy + vWP.zz) * vec2(.021, .012)) : r;
    float sand = smoothstep(.22, .72, vMix.y + (nz.r - .5) * .45);
    // how much this is bare rock: steep ground, or where the world says so (snow holds on a little steeper)
    float steep = smoothstep(.84, .66, N0.y + (nz.r - .5) * .22 + (r.b - .5) * .22 + snowK * sand * .07);
    float rockK = max(steep, smoothstep(.3, .75, vMix.w + (nz.g - .5) * .45));

    // ---- rock: beds by height
    float st = vWP.y + (nl.r - .5) * 5.5 + (nz.r - .5) * .7;
    vec4 beds = texture2D(iNoise, vec2(st * .0165, .31));
    float b1 = beds.r, b2 = beds.g, b3 = beds.a;
    if (full) { b2 = texture2D(iNoise, vec2(st * .058, .77)).g; b3 = texture2D(iNoise, vec2(st * .15, .13)).r; }
    vec3 rock = mix(uSteep, uBandB, smoothstep(.46, .60, b1) * band);
    rock = mix(rock, uDark, smoothstep(.60, .74, b2) * band * .72);
    rock = mix(rock, mix(uHigh, uBandB, .4) * 1.18, smoothstep(.62, .76, b3) * band * .55);
    rock *= 1. - band * .34 * smoothstep(.42, .30, b3) * (1. - w.y);                   // shadow line under a ledge
    rock *= (.52 + .78 * r.b) * mix(1., .72 + .56 * big.b, 1. - w.y);
    rock = mix(uDark, rock, mix(1., .25 + .75 * r.a, detail));
    vec3 dnR = (vec3(0., rx.y - .5, rx.x - .5) * w.x + vec3(rz.x - .5, rz.y - .5, 0.) * w.z + vec3(ry.x - .5, 0., ry.y - .5) * w.y) * 2.1 * detail
             + vec3(big.x - .5, (big.y - .5) * .6, big.x - .5) * 1.1 * (1. - w.y);

    // ---- open ground: soil, then sand or snow, plants, path
    vec3 soil = mix(uLow, uHigh, smoothstep(.28, .72, nl.g * .6 + nl.r * .4 + clamp(vWP.y * .022, -.2, .35)));
    soil *= .88 + .2 * nz.g + .14 * ry.b;
    float pebble = smoothstep(.72, .92, full ? texture2D(iNoise, vWP.xz * .37).g : nz.a) * detail;
    soil = mix(soil, uDark * 1.6 + soil * .25, pebble * .6 * (1. - snowK));
    float wx = dot(vWP.xz, iWDir), wz = dot(vWP.xz, vec2(-iWDir.y, iWDir.x));
    float rip = sin(wx * 3.1 + nl.a * 9. + nz.r * 5. + sin(wz * .33) * 2.);
    float ripK = (1. - smoothstep(14., 70., iD)) * smoothstep(.35, .65, nl.a);
    vec3 cover = mix(uHigh * 1.16 * (.86 + .26 * nz.g + .05 * rip * ripK), mix(uHigh, uLow, smoothstep(.56, .30, nl.r * .7 + nz.r * .3)) * (.94 + .12 * nz.g), snowK);
    ${STYLE === 'ember' ? 'cover *= .6; soil *= .8; // black sand' : ''}
    vec3 col = mix(soil, cover, sand);
    vec3 dn = vec3(ry.x - .5, 0., ry.y - .5) * detail * mix(mix(.34, .25, snowK), .14, sand);
    dn.xz += iWDir * cos(wx * 3.1 + nl.a * 9. + nz.r * 5. + sin(wz * .33) * 2.) * .2 * ripK * sand;
    ${SNOWY
      ? `dn.xz += ((full ? vec2(texture2D(iNoise, vWP.xz * .031).g, texture2D(iNoise, mat2(.8, .6, -.6, .8) * vWP.xz * .0097 + .31).g) : nl.rg) - .5) * .34; // no worley channel (.a) on open snow: it reads as honeycomb from above`
      : `dn.xz += ((full ? texture2D(iNoise, vWP.xz * .031).ga : nl.ga) - .5) * .14;`}            // soft drifts and dunes
    float gW = smoothstep(.42, .80, vMix.x + (nz.r - .5) * .5) * (1. - rockK);
    float gu = full ? iGustAt(vWP.xz) : 0.;
    if (gW > .004) {
      vec3 gc = mix(uGrassA, uGrassB, smoothstep(.35, .65, full ? texture2D(iNoise, vWP.xz * .027).r : nl.r));
      vec2 dd = texture2D(iNoise, vWP.xz * vec2(.23, .19)).ga;
      gc *= .5 + .95 * dd.x;
      gc = mix(gc, gc * 1.5 + uHigh * .18, gu * .8);
      col = mix(col, gc, gW * (.82 - .32 * snowK) * (1. - .4 * smoothstep(45., 190., iD)));
    }
    float pathK = smoothstep(.2, .7, vMix.z + (nz.r - .5) * .5);
    col = mix(col, uPath * (.78 + .36 * nz.g + .2 * ry.b), pathK);
    ${SNOWY ? `{ // wind-packed drifts, and tracks by the archer spots
      float open = sand * (1. - rockK);
      col *= mix(vec3(1.), vec3(.87, .91, .99), smoothstep(.35, 1., rip) * ripK * open);
      for (int i = 0; i < ${Math.min(3, ISLANDS.length)}; i++) {
        vec2 o = vWP.xz - uSpot[i].xy;
        if (dot(o, o) < 110.) {
          vec2 q = vec2(dot(o, uSpot[i].zw), dot(o, vec2(-uSpot[i].w, uSpot[i].z)));
          float m = lPrints(q), lip = max(0., lPrints(q + vec2(.07, .04)) - m);
          col = mix(col, col * vec3(.52, .62, .86), m * open * .85) + uHigh * lip * open * .2;
        }
      }
    }` : ''}
    dn = mix(dn, dnR, rockK); col = mix(col, rock, rockK);
    // snow lies on every ledge of the rock
    float ledge = snowK * rockK * smoothstep(.52, .72, normalize(N0 + dnR * .8).y + (nz.r - .5) * .3);
    col = mix(col, uHigh * .96, ledge);
    // ice: glassy blue with deep veins (arches, frozen spikes, cliffs of a snow world)
    float ice = max(vAO.y, snowK * rockK * (1. - ledge) * .65);
    if (ice > .01) {
      float vein = smoothstep(.16, .02, texture2D(iNoise, vec2(vWP.x + vWP.z, vWP.y * .45) * .045).b);
      vec3 ic = mix(uSteep * 1.35, uBandB * 1.4, smoothstep(.35, .75, r.b * .6 + b1 * .5));
      ic = mix(ic, uHigh * .95, vein * .55);
      ic *= .8 + .4 * big.b;
      col = mix(col, ic, ice * (1. - .75 * vMix.y)); dn *= 1. - .35 * ice;
    }
    // dust or spindrift streaks running with the wind
    float ds = texture2D(iNoise, vec2((wx - iScroll * 1.7) * .016, wz * .075)).r;
    col = mix(col, uDustCol, smoothstep(.56, .82, ds) * uLook.w * iSway * .75 * (1. - rockK) * (1. - gW * .5));

    gCrack = 0.;
    ${look.glow ? /* glsl */`{ // cracks full of fire: broad fields of them, finer ones near
      vec2 cp = vWP.xz + vec2(vWP.y * .8, -vWP.y * .55) + (nz.rg - .5) * 2.4;
      float field = smoothstep(.50, .70, texture2D(iNoise, vWP.xz * .0105 + vWP.y * .004).r) + rockK * .3;
      vec4 ct = texture2D(iNoise, cp * .019);
      float c1 = ct.b, c2 = full ? texture2D(iNoise, cp * .061 + .4).b : abs(ct.g - .5);
      float line = max(smoothstep(.13, .015, c1), smoothstep(.10, .01, c2) * .65 * smoothstep(.45, .12, c1));
      float open = (1. - .8 * sand) * (1. - pathK) * (1. - gW * .7);
      gCrack = max(line * clamp(field, 0., 1.) * open, vAO.z);
      col = mix(col, uDark, smoothstep(.34, .04, c1) * clamp(field, 0., 1.) * open * .7);
      col = mix(col, uCrack * .08, gCrack);
    }` : ''}
    // glitter
    gSpark = 0.;
    if (uLook.z > .3) { vec3 q = floor(vWP * 11.); float h = lHash(q.xz + q.y * 17.);
      float tw = fract(h * 91.7 + dot(iCam / iD, vec3(17., 29., 23.)));
      gSpark = step(.965, h) * smoothstep(.86, 1., 1. - abs(tw - .5) * 2.) * (1. - smoothstep(10., 55., iD)) * (1. - rockK * .7) * (1. - pathK); }
    gN = normalize(N0 + dn);
    gSpec = uLook.z * mix(.16, .42, max(ice, rockK * .3)) * mix(1., .4, pathK);
    gWrap = .22 * snowK * (1. - rockK) + .3 * gW; gTrans = .3 * gW; gTransCol = vec3(1.25, 1.1, .6);
    float iAO = vAO.x * mix(1., .6 + .4 * r.a, .7 * rockK * detail);
    diffuseColor.rgb = col * mix(vec3(.30, .28, .36), vec3(1.), min(iAO, 1.));`,
    normal: `normal = normalize((viewMatrix * vec4(gN, 0.)).xyz);`,
    out: /* glsl */`
    { vec3 V = -iCam / iD; float fr = pow(1. - saturate(dot(gN, V)), 3.); float toSun = pow(saturate(dot(-V, iSunDir) * .5 + .5), 3.);
      outgoingLight += iGlow * fr * (.04 + .20 * toSun) * iAO * mix(1., .12, smoothstep(.2, .8, N0.y)) * (.35 + .65 * smoothstep(-.8, .4, gN.y));
      outgoingLight += diffuseColor.rgb * iGlow * smoothstep(.1, -.3, N0.y) * .3 * iAO;              // warm bounce from the cloud sea on hanging rock
      outgoingLight += iSunCol * gSpark * .9 + vec3(.5, .7, 1.) * gSpark * iNight * .7;
      ${look.glow ? `outgoingLight += uCrack * gCrack * (.42 + .5 * iDusk + 1.0 * iNight) * (.8 + .2 * sin(iTime * 1.1 + vWP.x * .31 + vWP.z * .23));` : ''} }`,
  }, uni);
}

/* ---------- module ---------- */
export async function createLand(ctx) {
  const pause = () => new Promise((r) => setTimeout(r, 0));
  isleTextures(await take('isleTex', isleTexData));
  const mat = groundMaterial(ctx), group = new THREE.Group(); group.name = 'terrain';
  const part = async (k) => { const v = await take('land:' + k, () => landPart(k)); await pause(); return v; };
  const add = (g, m, cast, receive = true) => { if (!g) return null; const o = new THREE.Mesh(g, m); o.receiveShadow = receive; o.castShadow = cast; o.matrixAutoUpdate = false; o.renderOrder = 3; group.add(o); return o; };
  const ground = await part('ground'), under = await part('under');
  const hi = add(ground.hi, mat, false), lo = add(ground.lo, mat, false), uHi = add(under.hi, mat, false, false), uLo = add(under.lo, mat, false, false);
  hi.name = 'ground'; lo.name = 'ground-lo'; lo.visible = false; uHi.visible = false;
  add(await part('small'), mat, false); add(await part('far'), mat, false, false); add(await part('arch'), mat, true);
  const props = await part('props'); let propMat = null;
  if (props) {
    propMat = stuffMaterial(ctx, { key: 'props' }); const o = add(props, propMat, true), n = props.userData.nTall;
    if (n !== undefined) { o.onBeforeShadow = () => props.setDrawRange(0, n); o.onAfterShadow = () => props.setDrawRange(0, Infinity); }
  }
  ctx.scene.add(group);
  let tier = 2;
  return {
    group, material: mat, trees: [], ruins: [], isletY, groundY,
    update(dt) {
      updateWind(ctx, dt); // single owner of the wind in a new world
      const c = ctx.camera.position;
      let inside = false; // above the land and not at its edge: the underside is hardly to be seen
      for (let i = 0; i < LANDS.length; i++) if (c.y > LANDS[i].c[1] - 6 && edgeT(LANDS[i], c.x, c.z) < 0.96) inside = true;
      uHi.visible = !inside && tier > 0; uLo.visible = !uHi.visible; hi.visible = tier > 0; lo.visible = !hi.visible;
    },
    setTier(t) { tier = t; mat.userData.iUni.uQ.value = t; },
    dispose() { group.traverse((o) => { o.geometry?.dispose(); }); mat.dispose(); propMat?.dispose(); ctx.scene.remove(group); },
  };
}

// Skyward fly mode: 12 floating island bodies (owner: ISLE). One material draws them all, instanced.
//   const { templates, material, R } = await buildIsles(ctx, pause)
//   templates[i] = { geo, light, name, tall, pond | null, falls: {x, z, ang} | null, crag: {ang, h} | null, depth, tris, lightTris }
//   0..9 low islands, 10 and 11 the tall mesas (TALL_T in flylayout.js).
// Local space: top flat at y = 0 inside 0.75 R, footprint R = 14, belly hangs down `depth` metres. Rock horns (crag) stand outside 0.78 R on
// the local -Z side: with rot near 0 (+-60 degrees) they are behind the dinosaurs as seen by the rider.
// Instance matrix = yaw + uniform scale + move. Per instance `aFade` (InstancedBufferAttribute, 1 float) 0..1; without the attribute it counts as 1.
// Texture and grass colour offsets come from the instance x and y (never z: the group slides), so copies of one template do not look alike.
import * as THREE from '../../vendor/three.module.js';
import { TAU, clamp, lerp, smooth, mulberry32 } from '../layout.js';
import { isleMaterial, isleTextures } from '../terrain.js';

export const R = 14;

/* ---------- noise ---------- */
const h3 = (x, y, z) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1440662683); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function noise3(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z); let u = x - xi, v = y - yi, w = z - zi;
  u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w);
  const a = lerp(lerp(h3(xi, yi, zi), h3(xi + 1, yi, zi), u), lerp(h3(xi, yi + 1, zi), h3(xi + 1, yi + 1, zi), u), v);
  const b = lerp(lerp(h3(xi, yi, zi + 1), h3(xi + 1, yi, zi + 1), u), lerp(h3(xi, yi + 1, zi + 1), h3(xi + 1, yi + 1, zi + 1), u), v);
  return lerp(a, b, w) * 2 - 1;
}

/* ---------- geometry builder ---------- */
class Geo { // aMix = turf (1 lawn .. 0 bare), sand/wet, root wood, vine leaf.  aAO = ao, bob (loose rocks)
  constructor() { this.p = []; this.m = []; this.a = []; this.i = []; }
  get n() { return this.p.length / 3; }
  v(x, y, z, turf, ao = 1, sand = 0, root = 0, vine = 0, bob = 0) {
    this.p.push(x, y, z); this.m.push(clamp(turf, 0, 1) * 255, sand * 255, root * 255, vine * 255); this.a.push(clamp(ao, 0, 1) * 255, bob * 255); return this.p.length / 3 - 1;
  }
  t(a, b, c) { this.i.push(a, b, c); }
  strip(r0, n0, r1, n1) { // two closed rings (start, count); r0 = inner / upper
    let i = 0, j = 0;
    while (i < n0 || j < n1) {
      const a = r0 + (i % n0), b = r1 + (j % n1);
      if (j >= n1 || (i < n0 && (i + 1) / n0 <= (j + 1) / n1)) { this.t(a, r0 + ((i + 1) % n0), b); i++; } else { this.t(a, r1 + ((j + 1) % n1), b); j++; }
    }
  }
  fan(c, r, n, down) { for (let j = 0; j < n; j++) { const a = r + j, b = r + (j + 1) % n; if (down) this.t(c, a, b); else this.t(c, b, a); } }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('aMix', new THREE.BufferAttribute(new Uint8Array(this.m), 4, true));
    g.setAttribute('aAO', new THREE.BufferAttribute(new Uint8Array(this.a), 2, true));
    g.setIndex(this.i); g.computeVertexNormals(); g.computeBoundingSphere(); g.computeBoundingBox(); return g;
  }
}

/* ---------- the 12 bodies ----------
prof: [depth 0..1, radius 0..1] down the belly. ex/ez stretch of the outline, lobe its roughness. bend [x, z, power] shifts the tip.
spikes: [angle, dist 0..1 of R, start depth 0..1, radius, length]. crags: [angle, dist, radius, height, lean]. chunks: [x, y, z, radius, squash]. */
const Z0 = -Math.PI / 2; // local -Z
const DEFS = [
  { name: 'cone', seed: 3, ex: 1.02, ez: 0.98, lobe: 0.13, depth: 27, bands: 7, sides: 7, prof: [[0, 1], [0.16, 0.9], [0.4, 0.66], [0.68, 0.33], [1, 0.03]], bend: [2, 1.5, 2],
    spikes: [[0.4, 0.62, 0.22, 2.1, 9], [2.5, 0.6, 0.26, 2.5, 11], [4.3, 0.66, 0.2, 1.7, 7], [5.5, 0.36, 0.5, 1.5, 8]], chunks: [[11, -15, 4, 1.3, 1.2], [-9.5, -20, -3, 0.9, 1.3]] },
  { name: 'ship', seed: 11, ex: 0.87, ez: 1.42, lobe: 0.09, depth: 13, bands: 5, sides: 6, prof: [[0, 1], [0.3, 0.94], [0.6, 0.72], [0.85, 0.4], [1, 0.08]], bend: [0, -9, 1.5], keel: 0.5,
    spikes: [[1.5, 0.78, 0.2, 2.3, 13], [1.9, 0.4, 0.5, 2.0, 12], [4.6, 0.55, 0.4, 1.8, 8], [3.4, 0.5, 0.3, 1.3, 6]], chunks: [[2, -17, 14, 1.4, 1.1]] },
  { name: 'twin', seed: 19, ex: 1.12, ez: 0.92, lobe: 0.12, depth: 10, bands: 4, sides: 7, prof: [[0, 1], [0.35, 0.92], [0.7, 0.74], [1, 0.5]], bend: [0, 0, 1],
    spikes: [[0.1, 0.52, 0.5, 5.4, 27], [3.2, 0.5, 0.5, 4.7, 19], [1.6, 0.4, 0.9, 1.5, 6], [4.7, 0.5, 0.7, 1.7, 7]], chunks: [[0.6, -17, 0.5, 1.7, 1.2], [-1.6, -22.5, 1, 0.9, 1.3]] },
  { name: 'lantern', seed: 43, ex: 1.12, ez: 1.04, lobe: 0.1, depth: 11, bands: 4, sides: 9, prof: [[0, 1], [0.3, 0.95], [0.7, 0.8], [1, 0.56]], bend: [0, 0, 1], pond: [7.2, 4.6, 3.7],
    spikes: [[0.3, 0.62, 0.6, 2.3, 10], [1.3, 0.5, 0.8, 2.0, 15], [2.4, 0.62, 0.6, 2.4, 9], [3.5, 0.52, 0.8, 1.9, 13], [4.5, 0.62, 0.6, 2.2, 8], [5.5, 0.5, 0.8, 2.1, 12], [0, 0.02, 0.95, 2.9, 21]] },
  { name: 'horn', seed: 51, ex: 1.08, ez: 1.1, lobe: 0.12, depth: 19, bands: 5, sides: 5, prof: [[0, 1], [0.3, 0.95], [0.6, 0.72], [0.85, 0.34], [1, 0.04]], bend: [3, -11, 1.3], pond: [-6.0, 6.6, 3.6],
    crags: [[Z0 + 0.2, 0.93, 4.4, 9.5, 3.6], [Z0 - 0.32, 0.97, 3.0, 4.6, 1.2]], spikes: [[0.8, 0.6, 0.3, 2.1, 9], [3.8, 0.6, 0.3, 2.2, 10], [5.2, 0.5, 0.4, 2.0, 9]] },
  { name: 'steps', seed: 59, ex: 1.05, ez: 0.98, lobe: 0.11, depth: 22, bands: 6, sides: 8, prof: [[0, 1], [0.2, 0.88], [0.45, 0.66], [0.75, 0.36], [1, 0.05]], bend: [3, 0, 2], pond: [7.4, 3.2, 3.6],
    shelves: [[12.8, -5.4, -7.6, 7.4, 11], [17.0, -10.8, 2.4, 5.4, 9], [11.5, -16.5, 9.0, 3.6, 7]], spikes: [[2.6, 0.62, 0.25, 2.2, 10], [4.4, 0.6, 0.3, 2.0, 9]] },
  { name: 'crown', seed: 67, ex: 0.98, ez: 1.06, lobe: 0.12, depth: 25, bands: 6, sides: 6, prof: [[0, 1], [0.24, 0.96], [0.36, 0.62], [0.62, 0.56], [0.74, 0.32], [1, 0.05]], bend: [1, -4, 1.8],
    crags: [[Z0 - 0.52, 0.95, 3.2, 5.6, 1.6], [Z0 - 0.04, 0.96, 4.2, 8.4, 0.8], [Z0 + 0.5, 0.96, 3.0, 3.8, 1.4]], spikes: [[1.1, 0.6, 0.25, 2.0, 8], [2.9, 0.6, 0.3, 2.3, 11], [5.9, 0.62, 0.25, 2.0, 9]] },
  { name: 'parasol', seed: 75, ex: 1.12, ez: 1.12, lobe: 0.11, depth: 33, bands: 8, sides: 7, prof: [[0, 1], [0.07, 0.95], [0.15, 0.66], [0.26, 0.36], [0.42, 0.25], [0.6, 0.28], [0.75, 0.2], [1, 0.03]], bend: [3.5, -2, 1.3],
    spikes: [[0.7, 0.72, 0.1, 1.5, 6], [2.3, 0.74, 0.1, 1.3, 5], [3.7, 0.7, 0.1, 1.7, 8], [5.2, 0.72, 0.1, 1.4, 5.5]], chunks: [[6.5, -21, -3, 1.2, 1.2]] },
  { name: 'broken', seed: 83, ex: 1.05, ez: 1.0, lobe: 0.13, depth: 11, bands: 4, sides: 7, prof: [[0, 1], [0.35, 0.88], [0.7, 0.68], [1, 0.42]], bend: [0, 0, 1],
    chunks: [[1.5, -15.5, 0.5, 5.0, 0.62], [-5.2, -14, 3.5, 2.3, 0.9], [6.8, -14.5, -3, 1.9, 0.9], [-0.8, -21.5, -0.6, 3.3, 0.8], [3.6, -21, 2.6, 1.3, 1], [0.7, -27, 0.4, 2.0, 1.25], [0.2, -31.6, 0.8, 0.95, 1.5]], spikes: [[2.4, 0.68, 0.3, 1.6, 6], [5.3, 0.68, 0.3, 1.5, 5]] },
  { name: 'claw', seed: 91, ex: 1.08, ez: 0.94, lobe: 0.12, depth: 31, bands: 8, sides: 6, prof: [[0, 1], [0.15, 0.88], [0.35, 0.62], [0.6, 0.4], [0.82, 0.22], [1, 0.02]], bend: [15, 3, 1.9],
    spikes: [[2.9, 0.66, 0.2, 2.3, 9], [2.0, 0.55, 0.3, 1.9, 8], [4.6, 0.6, 0.25, 1.7, 7]], chunks: [[2, -23, -1, 1.5, 1.2]] },
  // 10 and 11: the tall mesas
  { name: 'mesa', seed: 27, tall: true, ex: 1.0, ez: 0.96, lobe: 0.1, depth: 45, bands: 9, sides: 8, prof: [[0, 1], [0.08, 0.88], [0.3, 0.84], [0.5, 0.9], [0.66, 0.72], [0.84, 0.42], [1, 0.05]], bend: [2, 3, 2],
    spikes: [[0.9, 0.66, 0.62, 2.6, 12], [3.0, 0.7, 0.58, 2.2, 10], [4.9, 0.6, 0.66, 2.4, 13]], ledges: [[1.2, 0.33, 5.0], [3.9, 0.17, 4.2]] },
  { name: 'waist', seed: 35, tall: true, ex: 0.97, ez: 1.02, lobe: 0.12, depth: 43, bands: 9, sides: 7, prof: [[0, 1], [0.1, 0.86], [0.24, 0.54], [0.36, 0.45], [0.5, 0.6], [0.6, 0.78], [0.7, 0.66], [0.85, 0.34], [1, 0.04]], bend: [-3, 1, 1.4],
    spikes: [[0.2, 0.7, 0.62, 2.0, 9], [2.2, 0.62, 0.66, 2.3, 12], [4.1, 0.66, 0.64, 1.8, 8]], ledges: [[5.4, 0.55, 5.4]] },
];

const curve = (P, q) => { let i = 0; while (i < P.length - 2 && q > P[i + 1][0]) i++; const a = P[i], b = P[i + 1], t = clamp((q - a[0]) / (b[0] - a[0]), 0, 1); return lerp(a[1], b[1], lerp(t, t * t * (3 - 2 * t), 0.5)); };
const facet = (a, n, ph) => { const w = TAU / n, u = (((a + ph) % w) + w) % w - w / 2; return Math.cos(w / 2) / Math.cos(u); }; // a regular n-side, 1 at the corners

/** One island body at off. D: def fields. RR: radius. lod 0 full, 1 light. M: points around. */
function body(G, D, RR, off, lod, M) {
  const s = D.seed * 1.37, bend = D.bend, rim = (a) => {
    const c = Math.cos(a), q = Math.sin(a), e = 1 / Math.sqrt((c / D.ex) ** 2 + (q / D.ez) ** 2);
    const n = noise3(c * 1.5 + s, q * 1.5 - s, 1.5) * 0.7 + noise3(c * 3.4 - s, q * 3.4, s) * 0.42;
    return RR * Math.max(0.87, e * (1 + D.lobe * n) * lerp(1, facet(a, D.sides, s), 0.32));
  };
  const ang = (i, n) => i / n * TAU, X = off[0], Y = off[1], Z = off[2];
  // --- top: rings run from the middle (or from the pond) to the rim
  const P = D.pond, cx = P ? P[0] : 0, cz = P ? P[1] : 0, pr = P ? P[2] : 0;
  const yTop = (x, z, t) => {
    let y = 0.17 * noise3(x * 0.22 + s, 0.5, z * 0.22) - 0.05;
    const a = Math.atan2(z, x), k = smooth(0.8, 0.93, t) * smooth(0.74, 0.84, Math.hypot(x, z) / RR); // never inside 0.75 R
    y += k * (0.55 + 1.5 * Math.max(0, noise3(Math.cos(a) * 2.4 + s, 3.3, Math.sin(a) * 2.4))) * (P ? 0.35 + 0.65 * smooth(pr * 1.1, pr * 1.9, Math.hypot(x - cx, z - cz)) : 1) * (RR / R); // hummocks along the edge
    y -= smooth(0.93, 1, t) ** 2 * 0.75;
    if (P) { const fa = Math.atan2(cz, cx), da = Math.abs(Math.atan2(Math.sin(a - fa), Math.cos(a - fa))); y -= k * 0.95 * (1 - smooth(0.13, 0.24, da)); } // spill notch for the waterfall
    return y;
  };
  const ringT = P ? (lod ? [0.5, 1] : [0.3, 0.62, 0.86, 1]) : lod ? [0.55, 0.9, 1] : [0.36, 0.7, 0.86, 0.95, 1];
  let prev, pn;
  if (P) {
    const mm = lod ? 10 : 22, rings = lod ? [[1, -0.3], [1.22, 0]] : [[0.55, -0.95], [0.95, -0.42], [1.24, 0]];
    prev = G.v(X + cx, Y - (lod ? 0.6 : 1.15), Z + cz, 0, 0.6, 1); pn = 0;
    for (const [k, y] of rings) {
      const st = G.n; for (let j = 0; j < mm; j++) { const a = ang(j, mm), w = 1 + 0.06 * Math.sin(a * 3 + s), x = cx + Math.cos(a) * pr * k * w, z = cz + Math.sin(a) * pr * k * w; G.v(X + x, Y + (y || yTop(x, z, 0.5)), Z + z, y ? 0 : 0.9, y ? 0.8 : 1, y ? 1 : 0.12); }
      if (pn) G.strip(prev, pn, st, mm); else G.fan(prev, st, mm); prev = st; pn = mm;
    }
  } else { prev = G.v(X, Y + yTop(0, 0, 0), Z, 1); pn = 0; }
  const rimY = new Float32Array(M);
  for (const t of ringT) {
    const n = t >= 0.86 ? M : P ? Math.round(M * lerp(0.55, 1, t)) : Math.max(8, Math.round(M * (0.25 + 0.75 * t))), st = G.n;
    for (let j = 0; j < n; j++) {
      const a = ang(j, n), r = rim(a), x = P ? lerp(cx + Math.cos(a) * pr * 1.24, Math.cos(a) * r, t) : Math.cos(a) * r * t, z = P ? lerp(cz + Math.sin(a) * pr * 1.24, Math.sin(a) * r, t) : Math.sin(a) * r * t;
      const y = yTop(x, z, Math.hypot(x, z) / rim(Math.atan2(z, x))); if (t === 1) rimY[j] = y;
      G.v(X + x, Y + y, Z + z, 1, 1);
    }
    if (pn) G.strip(prev, pn, st, n); else G.fan(prev, st, n); prev = st; pn = n;
  }
  // --- lip: the turf rolls over, hangs a little, then the rock starts further in
  const k0 = Math.min(1, RR / R), rows = lod ? [[0.1, 1.3, 0.8, 0.8]] : [[0.34, 0.7, 1, 1], [0.0, 1.6, 0.82, 0.74]];
  const ring = (f) => { const st = G.n; for (let i = 0; i < M; i++) f(i, ang(i, M)); G.strip(prev, M, st, M); prev = st; };
  for (const [dr, dy, turf, ao] of rows) ring((i, a) => { const w = noise3(Math.cos(a) * 5 + s, dy, Math.sin(a) * 5); const r = rim(a) + (dr + 0.25 * w) * k0; G.v(X + Math.cos(a) * r, Y + rimY[i] - dy * k0 * (1 + 0.6 * w), Z + Math.sin(a) * r, turf, ao); });
  // --- strata: every band is a hard bed with its own offset and corners. Two rows each: crisp ledges with few triangles
  const Rn = mulberry32(D.seed * 7919), B = D.bands, bed = [];
  for (let b = 0; b < B; b++) { const q0 = Math.pow(b / B, 1.12), q1 = Math.pow((b + 1) / B, 1.12); bed.push({ q0, q1, o: (b % 2 ? 0.62 : -0.62) * (0.65 + 0.7 * Rn()), ph: Rn() * TAU, n: D.sides + (b % 3) - 1, tilt: Rn() * TAU }); }
  const pt = (b, q, a, end) => {
    const c = Math.cos(a), d = Math.sin(a), k = curve(D.prof, q), round = smooth(0.1, 0.75, q);
    const tap = clamp(k * 1.7, 0.05, 1), kz = D.keel ? lerp(1, D.keel, smooth(0.15, 0.9, q)) : 1; // keel: narrow across, long along
    const but = 1 - Math.abs(noise3(c * 2.1 + s, q * 1.3, d * 2.1 - s)) * 2.5, rg = noise3(c * 3.2 - s, q * 4.2 + b.q0 * 3, d * 3.2);
    const dis = (1.25 * but + 1.0 * rg - 0.35 + b.o * 0.95 + (end ? 0.22 : -0.1)) * tap * k0;
    const r = Math.max(0.05, lerp(rim(a), RR * lerp(1, 0.96, q), round) * k * lerp(1, facet(a, b.n, b.ph), 0.62) + dis * lerp(0.4, 1, smooth(0, 0.06, q)));
    const y = -1.55 * k0 - D.depth * q + (q > 0.985 ? 0 : (0.75 * noise3(c * 1.7 + s, q * 9, d * 1.7) + 0.5 * Math.cos(a - b.tilt) * k) * k0 * (q < 0.02 ? 0.35 : 1));
    const bx = bend[0] * Math.pow(q, bend[2]), bz = bend[1] * Math.pow(q, bend[2]);
    return [c * r * kz + bx, y, d * r * (D.keel ? 1 + 0.12 * q : 1) + bz, but];
  };
  for (let b = 0; b < B; b++) {
    const e = bed[b], up = bed[b - 1], recess = up && up.o > e.o, last = b === B - 1;
    ring((i, a) => { const p = lod && up ? pt(e, e.q0, a, 0).map((v, j) => (v + pt(up, e.q0, a, 1)[j]) / 2) : pt(e, e.q0, a, 0);
      G.v(X + p[0], Y + p[1] - (recess ? 0.12 : -0.1) * k0, Z + p[2], b === 0 ? 0.7 : recess ? 0 : 0.22 * (1 - e.q0), (b === 0 ? 0.46 : recess ? 0.42 : 0.98) * lerp(0.8, 1, clamp(p[3], 0, 1))); });
    if (!lod || last) ring((i, a) => { const p = pt(e, e.q1, a, 1); G.v(X + p[0], Y + p[1], Z + p[2], 0, lerp(0.7, 1, clamp(p[3] + 0.2, 0, 1)) * lerp(1, 0.82, e.q1)); });
  }
  G.fan(G.v(X + bend[0], Y - 2.1 * k0 - D.depth, Z + bend[1], 0, 0.6), prev, M, true);
  return { rim, at(a, t, q) { const p = pt(bed[Math.min(B - 1, Math.floor(Math.pow(q, 1 / 1.12) * B))], q, a, 0); return [X + lerp(bend[0] * Math.pow(q, bend[2]), p[0], t), Y + p[1], Z + lerp(bend[1] * Math.pow(q, bend[2]), p[2], t)]; } };
}

/** hanging (len > 0) or standing (len < 0) rock tooth with beds */
function tooth(G, x, y, z, r0, len, lx, lz, M, K, seed, turf) {
  const up = len < 0, L = Math.abs(len), rows = [], n = 5 + (seed * 3 | 0) % 2;
  for (let j = 0; j < K; j++) {
    const q = up ? 0.94 * j / (K - 1) : j / K, st = G.n, hard = j % 2 ? 0.13 : -0.07;
    for (let i = 0; i < M; i++) {
      const a = i / M * TAU + (up ? 0 : q * 0.5), c = Math.cos(a), d = Math.sin(a), nn = noise3(c * 1.6 + seed, q * 2.6, d * 1.6);
      const r = r0 * ((up ? 1 - 0.62 * Math.pow(q, 1.5) : Math.pow(1 - q, 0.86)) * lerp(1, facet(a, n, seed + j * 0.3), 0.7) * (1 + 0.36 * nn) + hard * (1 - q)), st0 = up ? 0.62 : 1;
      const ux = lx / (Math.hypot(lx, lz) || 1), uz = lz / (Math.hypot(lx, lz) || 1), ra = (c * ux + d * uz) * r * st0, tn = (d * ux - c * uz) * r * (up ? 1.12 : 1); // slabs are thin outward, long along the rim
      const yy = (up ? 1 : -1) * (L * q + (j ? (nn * 0.05 + (up ? 0.16 * q * Math.sin(a * 1 + seed) : 0)) * L : 0));
      G.v(x + (up ? ra * ux - tn * uz : c * r) + lx * q * q, y + yy, z + (up ? ra * uz + tn * ux : d * r) + lz * q * q, up ? turf * (j < 1 ? 1 : j < 2 ? 0.6 : 0.1) : 0, up ? 0.72 + 0.28 * q : clamp(0.55 + 0.3 * nn + 0.25 * q, 0.3, 1));
    }
    rows.push(st);
  }
  const tip = G.v(x + lx, y + (up ? L * 0.98 : -L), z + lz, up ? 0.8 : 0, 1);
  if (up) { for (let j = K - 1; j > 0; j--) G.strip(rows[j], M, rows[j - 1], M); G.fan(tip, rows[K - 1], M); } else { for (let j = 0; j < K - 1; j++) G.strip(rows[j], M, rows[j + 1], M); G.fan(tip, rows[K - 1], M, true); }
}
function chunk(G, x, y, z, r, sq, seed, M, K) { // loose floating rock, flat mossy top
  const bob = 0.1 + (seed * 0.37) % 0.9; let prev = G.v(x, y + r * 0.42 * sq, z, 0.75, 1, 0, 0, 0, bob), pn = 0;
  for (let j = 0; j < K; j++) {
    const v = j / (K - 1), st = G.n;
    for (let i = 0; i < M; i++) { const a = i / M * TAU, c = Math.cos(a), d = Math.sin(a), n = noise3(c * 1.5 + seed, v * 2, d * 1.5), rr = r * curve([[0, 0.78], [0.22, 1], [0.55, 0.8], [1, 0.16]], v) * lerp(1, facet(a, 5, seed), 0.6) * (1 + 0.3 * n); G.v(x + c * rr, y + r * sq * lerp(0.4, -1.35, v) * (1 + 0.15 * n), z + d * rr, j ? 0 : 0.7, 1 - 0.35 * v, 0, 0, 0, bob); }
    if (pn) G.strip(prev, M, st, M); else G.fan(prev, st, M); prev = st; pn = M;
  }
  G.fan(G.v(x, y - r * sq * 1.5, z, 0, 0.6, 0, 0, 0, bob), prev, M, true);
}
function cord(G, x, y, z, r, len, dx, dz, K, vine, seed) { // root or vine: thin 3-sided curl
  let prev = -1;
  for (let j = 0; j <= K; j++) {
    const q = j / K, st = G.n, w = r * (vine ? 1 - 0.55 * q : Math.pow(1 - q, 0.8) + 0.06), sx = Math.sin(q * 5 + seed) * len * 0.045 * q, sz = Math.cos(q * 4.3 + seed * 2) * len * 0.045 * q;
    for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + q * 2; G.v(x + dx * Math.sqrt(q) + sx + Math.cos(a) * w, y - len * q, z + dz * Math.sqrt(q) + sz + Math.sin(a) * w, 0, vine ? 0.9 - 0.2 * q : 0.55 + 0.4 * q, 0, vine ? 0 : 1, vine ? 1 : 0); }
    if (prev >= 0) G.strip(prev, 3, st, 3); prev = st;
  }
}

function build(D, lod) {
  const G = new Geo(), Rn = mulberry32(D.seed * 104729 + 5), M = lod ? (D.tall ? 16 : 18) : D.tall ? 34 : 40, sm = (hi, lo) => (lod ? lo : hi);
  const B = body(G, D, R, [0, 0, 0], lod, M);
  (D.spikes || []).forEach(([a, t, q, r, len], i) => { const p = B.at(a, t, q), big = r > 4; tooth(G, p[0], p[1] + r * 0.9, p[2], r, len + r * 0.9, Math.cos(a + 1) * r * 0.7, Math.sin(a + 1) * r * 0.7, sm(big ? 14 : 8, big ? 8 : 5), sm(big ? 7 : 4, big ? 4 : 2), D.seed + i * 1.7, 0); });
  (D.crags || []).forEach(([a, t, r, h, l], i) => { const q = B.rim(a) * t; tooth(G, Math.cos(a) * q, -1.6, Math.sin(a) * q, r, -(h + 1.6), Math.cos(a) * l, Math.sin(a) * l, sm(11, 6), sm(7, 3), D.seed + i * 2.3, 0.95); });
  (D.shelves || []).forEach(([x, y, z, r, dep], i) => body(G, { seed: D.seed + 7 + i, ex: 1, ez: 1, lobe: 0.14, depth: dep, bands: lod ? 1 : 3, sides: 6, prof: [[0, 1], [0.3, 0.84], [0.65, 0.5], [1, 0.06]], bend: [-2 - i, -1, 1.5] }, r, [x, y, z], 1, sm(14, 7)));
  (D.ledges || []).forEach(([a, q, r], i) => { const p = B.at(a, 0.93, q); body(G, { seed: D.seed + 17 + i, ex: 1, ez: 1, lobe: 0.14, depth: r * 1.5, bands: 2, sides: 6, prof: [[0, 1], [0.4, 0.75], [1, 0.1]], bend: [-Math.cos(a) * r * 0.5, -Math.sin(a) * r * 0.5, 1.2] }, r, p, 1, sm(17, 7)); });
  (D.chunks || []).forEach(([x, y, z, r, q], i) => { if (!lod || r > 1.2) chunk(G, x, y, z, r, q, D.seed + i * 3.1, sm(r > 2.5 ? 12 : 8, 6), sm(r > 2.5 ? 5 : 4, 3)); });
  if (!lod) {
    for (let k = 0; k < 6; k++) { const a = (k + Rn() * 0.8) / 6 * TAU, p = B.at(a, 0.97, 0.03 + Rn() * 0.12), l = 4 + Rn() * 6; cord(G, p[0], p[1] + 0.3, p[2], 0.26 + Rn() * 0.16, l, Math.cos(a) * 1.3, Math.sin(a) * 1.3, 4, false, k + D.seed); }
    for (let k = 0; k < 7; k++) { const a = (k + Rn()) / 7 * TAU, r = B.rim(a) + 0.3; cord(G, Math.cos(a) * r, -0.7, Math.sin(a) * r, 0.17, 2.5 + Rn() * Rn() * 8, 0.1, 0.1, 3, true, k * 2 + D.seed); }
  }
  let falls = null;
  if (D.pond) { const a = Math.atan2(D.pond[1], D.pond[0]), r = B.rim(a); falls = { x: Math.cos(a) * r, z: Math.sin(a) * r, ang: a }; }
  return { g: G.build(), falls };
}

/* ---------- material: the painted look of terrain.js, in island space, with fade ---------- */
function flyMaterial(ctx) {
  const mat = isleMaterial(ctx, 'fly-isles', {}, {
    pars: `attribute vec4 aMix; attribute vec2 aAO; attribute float aFade; varying vec4 vMix; varying vec3 vWP, vWN, vIP; varying vec3 vAF;`,
    normal: `vec3 objectNormal = normal;`,
    begin: `vec3 transformed = position; if (aAO.y > 0.) transformed.y += sin(iTime * .5 + aAO.y * 40.) * .35;
    #ifdef USE_INSTANCING
      mat4 iM = instanceMatrix;
    #else
      mat4 iM = mat4(1.);
    #endif
    float iK = fract(iM[3].x * .1379 + iM[3].y * .3171);
    vMix = aMix; vIP = mat3(iM) * transformed; vWP = (modelMatrix * iM * vec4(transformed, 1.)).xyz; vWN = normalize(mat3(iM) * normal);
    vAF = vec3(aAO.x, aFade, iK); vIP.xz += vec2(iK, fract(iK * 7.13)) * 190.;`,
  }, {
    pars: `varying vec4 vMix; varying vec3 vWP, vWN, vIP; varying vec3 vAF; vec3 gN;`,
    map: /* glsl */`
    if (vAF.y < .12 && vAF.y * 8.33 <= fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) + .002) discard;
    vec3 iCam = vWP - cameraPosition; float iD = length(iCam);
    vec3 N0 = normalize(vWN), Nf = normalize(cross(dFdx(vWP), dFdy(vWP)));
    float turf = vMix.x, cut = 1. - smoothstep(.55, .9, turf);
    N0 = normalize(mix(N0, Nf, .42 * cut)); // chiselled planes on rock, smooth on the lawn
    vec3 w = pow(abs(N0), vec3(4.)); w /= w.x + w.y + w.z;
    vec4 nz = texture2D(iNoise, vIP.xz * .083), nl = texture2D(iNoise, (vIP.xz + vIP.y * .6) * .017);
    vec4 nd = texture2D(iNoise, vec2(vIP.x + vIP.z, (vIP.x - vIP.z) * .7 + vIP.y * .16) * .11); // runs down the cliff: turf fringe
    float under = smoothstep(.1, -.25, N0.y), detail = 1. - smoothstep(60., 260., iD) * .6;
    float gW = max(smoothstep(.52, .74, N0.y + (nz.r - .5) * .3) * smoothstep(.2, .34, turf), smoothstep(.0, .07, turf - .58 - (nd.r - .5) * .85 - (nd.g - .5) * .3));
    gW *= (1. - smoothstep(.15, .4, vMix.y)) * (1. - smoothstep(.1, .3, vMix.z + vMix.w));
    vec3 col = vec3(0.), dn = vec3(0.); float ao = vAF.x;
    if (gW < .995) {
      vec4 rx = texture2D(iRock, vIP.zy * .085 * vec2(.6, 1.)), rz = texture2D(iRock, vIP.xy * .085 * vec2(.6, 1.)), ry = texture2D(iRock, vIP.xz * .15);
      vec4 r = rx * w.x + ry * w.y + rz * w.z;
      dn = (vec3(0., rx.y - .5, rx.x - .5) * w.x + vec3(rz.x - .5, rz.y - .5, 0.) * w.z + vec3(ry.x - .5, 0., ry.y - .5) * w.y) * 1.5 * detail;
      float st = vIP.y * .031 + (nl.r - .5) * .10 + vAF.z * 3.;
      float b1 = texture2D(iNoise, vec2(st, .31)).r, b2 = texture2D(iNoise, vec2(st * 3.1, .77)).g;
      vec3 rock = mix(vec3(.150, .092, .088), vec3(.430, .255, .155), smoothstep(.28, .72, b1));
      rock = mix(rock, vec3(.245, .220, .262), smoothstep(.5, .8, b2) * .75);
      rock = mix(rock, vec3(.62, .43, .29), smoothstep(.66, .92, b1 * .6 + b2 * .5) * .8);
      rock = mix(rock, rock * vec3(.62, .66, 1.02) + vec3(.012, .014, .040), smoothstep(-6., -34., vIP.y) * .75); // cool, deep belly
      vec4 cx = texture2D(iNoise, vec2(vIP.z * .034, vIP.y * .0085 + .3)), cz = texture2D(iNoise, vec2(vIP.x * .034, vIP.y * .0085)); float kx = w.x / (w.x + w.z + 1e-4), wl = 1. - w.y;
      vec2 cr = mix(cz.bg, cx.bg, smoothstep(.35, .65, kx)); // tall cracks and columns
      rock *= mix(1., (.58 + .42 * smoothstep(.0, .42, cr.x)) * (.62 + .76 * cr.y), wl * .9);
      rock *= 1. + .55 * smoothstep(.86, 1., vAF.x) * (1. - under); // pale worn edges
      rock *= .55 + .75 * r.b; rock *= mix(1., .40 + .60 * r.a, detail);
      vec3 sand = mix(vec3(.42, .33, .215), vec3(.23, .20, .15), smoothstep(.35, .7, nz.a)) * (.75 + .4 * nz.g);
      col = rock;
      float moss = smoothstep(.02, .30, turf) * smoothstep(.36, .60, nz.r * .5 + nd.r * .6 + turf * .25 - .05);
      col = mix(col, vec3(.060, .112, .030) * (.6 + .9 * nz.g), moss * .85); dn *= 1. - moss * .5;
      col = mix(col, vec3(.115, .150, .048) * (.7 + .6 * nz.g), smoothstep(.40, .85, N0.y + nz.r * .3 - .15) * .85 * (1. - vMix.y)); // green on every ledge
      ao *= mix(1., .55, smoothstep(.62, .45, turf) * smoothstep(.12, .42, turf) * (1. - smoothstep(.4, .7, N0.y))); // shade under the turf lip
      col = mix(col, sand, smoothstep(.15, .5, vMix.y + (nz.r - .5) * .3)); gSpec = vMix.y * .12;
      col = mix(col, vec3(.165, .105, .068) * (.6 + .8 * nd.g), vMix.z);
      col = mix(col, vec3(.070, .150, .035) * (.6 + .9 * nd.g), vMix.w); gTrans = .7 * vMix.w; gTransCol = vec3(1.25, 1.15, .55);
      ao *= mix(1., .55 + .45 * r.a, .8 * detail);
    }
    if (gW > .005) {
      vec2 gp = vIP.xz; vec3 gc = iGrassTint(gp * 1.7); float gu = iGustAt(gp), far = smoothstep(12., 55., iD);
      gc = mix(gc, gc * vec3(1.25, .92, .62), smoothstep(.45, .95, vAF.z) * .6);
      vec4 dd = texture2D(iNoise, gp * vec2(.23, .19)); vec4 tf = texture2D(iNoise, gp * .062 + .4); float wall = smoothstep(.75, .4, N0.y), tuft = mix(tf.g, nd.r, wall); dd = mix(dd, nd.grba, wall);
      gc *= .62 + .42 * dd.g + .42 * smoothstep(.3, .75, tuft); gc = mix(gc, gc * 1.45 + vec3(.13, .15, .07), gu * .8);
      gc *= mix(.62, 1.12, smoothstep(.55, 1., turf));                                                        // hanging fringe goes dark at the ends
      vec3 fl = vAF.z < .33 ? vec3(.86, .72, .30) : vAF.z < .66 ? vec3(.80, .42, .52) : vec3(.78, .78, .86);  // drifts of flowers, one colour per island
      gc = mix(gc, fl, smoothstep(.24, .12, tf.a) * smoothstep(.46, .66, nl.g + (tf.g - .5) * .5) * .75 * (1. - smoothstep(40., 130., iD) * .6) * smoothstep(.5, .8, N0.y));
      vec3 gn = vec3(dd.r - .5, 0., dd.g - .5) * .6; gn.xz -= iWDir * gu * .3 * far;
      col = mix(col, gc, gW); dn = mix(dn, gn, gW); gSpec *= 1. - gW; gWrap = .4 * gW; gTrans = max(gTrans * (1. - gW), .8 * gW); gTransCol = vec3(1.25, 1.15, .55); ao = mix(ao, max(ao, .8), gW);
    }
    gN = normalize(N0 + dn); diffuseColor.rgb = col * mix(.35, 1., ao); float iAO = ao;`,
    normal: `normal = normalize((viewMatrix * vec4(gN, 0.)).xyz);`,
    out: /* glsl */`
    { vec3 V = -iCam / iD; float fr = pow(1. - saturate(dot(gN, V)), 3.), toSun = pow(saturate(dot(-V, iSunDir) * .5 + .5), 3.);
      outgoingLight += iGlow * fr * (.08 + .55 * toSun) * iAO * mix(1., .12, smoothstep(.2, .75, N0.y)) * (.35 + .65 * smoothstep(-.8, .4, gN.y));
      outgoingLight += diffuseColor.rgb * iGlow * under * .30 * iAO; // warm bounce from the cloud sea
      float side = saturate(dot(gN, normalize(vec3(iSunDir.x, .15, iSunDir.z)))); outgoingLight += diffuseColor.rgb * iSunCol * side * .10 * (1. - iNight * .4); }`,
  });
  mat.defaultAttributeValues = { aFade: [1] }; // no aFade attribute = solid
  const prev = mat.onBeforeCompile; // the last bit of the fade melts into the haze, so the dither starts from almost nothing
  mat.onBeforeCompile = (sh, r) => { prev(sh, r); sh.fragmentShader = sh.fragmentShader.replace('#include <tonemapping_fragment>', 'gl_FragColor.rgb = mix(atmosHaze(normalize(vAtmosRel)), gl_FragColor.rgb, smoothstep(.10, .95, vAF.y));\n#include <tonemapping_fragment>'); };
  return mat;
}

/* ---------- module ---------- */
export async function buildIsles(ctx, pause = () => new Promise((r) => setTimeout(r, 0))) {
  isleTextures(); const templates = []; // cached: the hunt terrain has made them already
  for (const D of DEFS) {
    const a = build(D, 0), b = build(D, 1);
    templates.push({
      geo: a.g, light: b.g, name: D.name, tall: !!D.tall, depth: -a.g.boundingBox.min.y, falls: a.falls,
      pond: D.pond ? { x: D.pond[0], z: D.pond[1], r: D.pond[2], y: -0.22 } : null, crag: D.crags ? { ang: Z0, h: Math.max(...D.crags.map((c) => c[3])) } : null,
      tris: a.g.index.count / 3, lightTris: b.g.index.count / 3,
    });
    await pause();
  }
  return { templates, material: flyMaterial(ctx), R };
}

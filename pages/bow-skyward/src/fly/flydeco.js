// FLY DECO (owner: DECO). Everything that stands on, hangs from or pours off the flying islands.
//   buildDeco(ctx, pause) -> { items: { name: { geo, light, material, tris, trisLight, water } }, scatter(seed, isle, out), setIsles(isles), falls, update(dt) }
// Two materials only: `deco` (opaque, alpha tested, dithered fade) and `decoWater` (ponds, falls, contact shade; blended, draw after the rest).
// Every InstancedMesh that uses them MUST carry an instanced float `aFade` 0..1 on its geometry (1 = solid). geo and light share buffers.
// Place an item with a normal matrix: position, rotation.y = rot, uniform scale = sc. No other instance data: colour changes come from the matrix.
import * as THREE from '../../vendor/three.module.js';
import { TAU, clamp, lerp, smooth, mulberry32 } from '../layout.js';
import { treeGeos, leafData } from '../flora.js';
import { isleMaterial, isleTextures, isleUniforms, updateWind } from '../terrain.js';
import { ATMOS_GLSL, atmosUniforms } from '../atmos.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), F32 = (a, n) => new THREE.Float32BufferAttribute(a, n);
const LEAF = 1, CORE = 0.5, STONE = 2, GLOW = 3, PLANT = 4, GLYPH = 5; // aC.w: what a triangle is made of (0 = bark)
const R0 = 14; // island radius at scale 1 (contract)
const STONE_COL = [0.60, 0.545, 0.47], ROCK_COL = [0.33, 0.255, 0.20];
const TRS = (x, y, z, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(1, 1, 1));

/* ---------- geometry builder: all solid deco shares one vertex layout ----------
   aL = leaf/glyph uv | stone: moss, tint | glow: strength ; z = flutter or glyph id ; w = shade
   aC = rgb, matter.  aW = lean in the wind (m), bob phase (0 = still) */
class Deco {
  constructor(seed) { this.p = []; this.n = []; this.l = []; this.c = []; this.w = []; this.i = []; this.R = mulberry32(seed); }
  v(x, y, z, nx, ny, nz, a, b, c, d, col, kind, lean = 0, bob = 0) { const l = Math.hypot(nx, ny, nz) || 1; this.p.push(x, y, z); this.n.push(nx / l, ny / l, nz / l); this.l.push(a, b, c, d); this.c.push(col[0], col[1], col[2], kind); this.w.push(lean, bob); return this.p.length / 3 - 1; }
  out(a, b, c, o) { // triangle, wound so that it looks away from point o
    const P = this.p, ax = P[a * 3], ay = P[a * 3 + 1], az = P[a * 3 + 2], ux = P[b * 3] - ax, uy = P[b * 3 + 1] - ay, uz = P[b * 3 + 2] - az, wx = P[c * 3] - ax, wy = P[c * 3 + 1] - ay, wz = P[c * 3 + 2] - az;
    const s = (uy * wz - uz * wy) * (ax - o.x) + (uz * wx - ux * wz) * (ay - o.y) + (ux * wy - uy * wx) * (az - o.z); if (s >= 0) this.i.push(a, b, c); else this.i.push(a, c, b);
  }
  /** Hewn block: 24 points, soft bevel by normals. o: col, moss (0..1 on upward faces), taper (top width / bottom width), bev, jit, bob, ao0 (shade at the foot), lite */
  block(M, sx, sy, sz, o = {}) {
    const R = this.R, h = [sx / 2, sy / 2, sz / 2], bev = o.lite ? 0 : (o.bev ?? 0.09) * Math.min(sx, sy, sz), id = [], c = V(), n = V(), NM = new THREE.Matrix3().getNormalMatrix(M), o0 = V().applyMatrix4(M), jit = (o.jit ?? 0.03) * Math.min(sx, sy, sz), tone = 0.86 + R() * 0.28, col = (o.col || STONE_COL).map((q) => q * tone);
    for (let k = 0; k < 8; k++) { const s = [k & 1 ? 1 : -1, k & 2 ? 1 : -1, k & 4 ? 1 : -1], J = [(R() - 0.5) * jit * 2, (R() - 0.5) * jit * 2, (R() - 0.5) * jit * 2], chip = R() < (o.chip ?? 0.12) ? 0.16 + R() * 0.2 : 0;
      for (let a = 0; a < 3; a++) { const q = [0, 1, 2].map((e) => s[e] * (h[e] - (e === a ? 0 : bev) - chip * h[e] * (e === a ? 0.25 : 1) * (o.lite ? 0.5 : 1)) + J[e]); if (o.taper) q[0] *= lerp(1, o.taper, (q[1] / sy) + 0.5);
        c.set(...q).applyMatrix4(M); n.set(a ? 0 : s[0], a === 1 ? s[1] : 0, a === 2 ? s[2] : 0).applyMatrix3(NM); id.push(this.v(c.x, c.y, c.z, n.x, n.y, n.z, (o.moss ?? 0.3), R(), 0, lerp(o.ao0 ?? 0.66, 1, (s[1] + 1) / 2), col, STONE, 0, o.bob || 0)); } }
    const f = (k, a) => id[k * 3 + a], bit = [1, 2, 4];
    for (let a = 0; a < 3; a++) { const b = bit[(a + 1) % 3], d = bit[(a + 2) % 3]; for (const s of [0, bit[a]]) { this.out(f(s, a), f(s | b, a), f(s | b | d, a), o0); this.out(f(s, a), f(s | b | d, a), f(s | d, a), o0); }
      if (o.lite) continue; for (const x of [0, b]) for (const y of [0, d]) { const p = x | y, q = p | bit[a], e = (a + 1) % 3, g = (a + 2) % 3; this.out(f(p, e), f(q, e), f(q, g), o0); this.out(f(p, e), f(q, g), f(p, g), o0); } }
    if (!o.lite) for (let k = 0; k < 8; k++) this.out(f(k, 0), f(k, 1), f(k, 2), o0);
  }
  /** Rune cut into a stone face. M: face frame (x right, y up, z out of the wall). */
  glyph(M, s, id, bob = 0, sy = s) { const n = V(0, 0, 1).transformDirection(M), c = V(), k = [], o = V(0, 0, -1).applyMatrix4(M); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { c.set(a * s / 2, b * sy / 2, 0).applyMatrix4(M); k.push(this.v(c.x, c.y, c.z, n.x, n.y, n.z, a, b, id, 1, STONE_COL, GLYPH, 0, bob)); } this.out(k[0], k[1], k[2], o); this.out(k[0], k[2], k[3], o); }
  /** Lump of rock: noisy ball, flat facets kept soft. */
  rock(cx, cy, cz, rx, ry, rz, det, o = {}) {
    const g = new THREE.IcosahedronGeometry(1, det), P = g.attributes.position, R = this.R, m = new Map(), k0 = R() * 50, id = [], N = [], ce = V(cx, cy, cz), tone = 0.85 + R() * 0.3, col = (o.col || ROCK_COL).map((q) => q * tone);
    for (let k = 0; k < P.count; k++) { const q = V().fromBufferAttribute(P, k), key = q.toArray().map((v) => v.toFixed(2)).join(); if (!m.has(key)) { const s = 1 + 0.16 * Math.sin(q.x * 3.1 + k0) + 0.13 * Math.sin(q.z * 4.3 + k0 * 1.7) + 0.10 * Math.sin(q.y * 5.2 - k0), y = Math.max(q.y, -0.45); m.set(key, [cx + q.x * rx * s, cy + y * ry * s, cz + q.z * rz * s, q]); } id.push(m.get(key)); }
    for (let k = 0; k < id.length; k += 3) { const [a, b, c] = [id[k], id[k + 1], id[k + 2]], u = V(b[0] - a[0], b[1] - a[1], b[2] - a[2]), w = V(c[0] - a[0], c[1] - a[1], c[2] - a[2]); u.cross(w).normalize(); const vv = [a, b, c].map((q) => { N[0] = u.x * 0.6 + q[3].x * 0.4; N[1] = u.y * 0.6 + q[3].y * 0.4; N[2] = u.z * 0.6 + q[3].z * 0.4; return this.v(q[0], q[1], q[2], N[0], N[1], N[2], o.moss ?? 0.6, 0, 0, clamp(0.72 + 0.4 * q[3].y, 0.42, 1), col, STONE, 0, o.bob || 0); }); this.out(vv[0], vv[1], vv[2], ce); }
    g.dispose();
  }
  /** Leafy pad: dark heart + leaf cards. lean = metres it moves in a gust. */
  leaves(cx, cy, cz, rx, ry, rz, n, size, cell, col, lean = 0.12, core = 0.7) {
    const R = this.R, ce = V(cx, cy, cz);
    if (core) { const g = new THREE.IcosahedronGeometry(1, 0), P = g.attributes.position; for (let k = 0; k < P.count; k += 3) { const q = [0, 1, 2].map((e) => { const x = P.getX(k + e), y = P.getY(k + e), z = P.getZ(k + e); return this.v(cx + x * rx * core, cy + y * ry * core, cz + z * rz * core, x, y, z, 0, 0, 0.3, 0.6 + 0.25 * y, col, CORE, lean); }); this.out(q[0], q[1], q[2], ce); } g.dispose(); }
    const d = V(), a = V(), b = V(), f = V();
    for (let k = 0; k < n; k++) { const y = lerp(-0.35, 1, 1 - (k + 0.5) / n), rr = Math.sqrt(1 - y * y), an = k * 2.39996 + R() * 0.5; d.set(Math.cos(an) * rr, y, Math.sin(an) * rr); const q = 0.78 + R() * 0.3; f.copy(d).add(V(R() - 0.5, R() - 0.5, R() - 0.5).multiplyScalar(1.1)).normalize(); a.set(R() - 0.5, R() * 0.4, R() - 0.5).cross(f).normalize(); b.crossVectors(f, a);
      const s = size * (0.75 + R() * 0.5), j = 0.8 + R() * 0.4, sw = 0.5 + 0.5 * R(), ao = clamp(0.55 + 0.42 * d.y + 0.15 * R(), 0.3, 1), st = this.p.length / 3;
      for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) this.v(cx + d.x * rx * q + (a.x * u + b.x * v) * s, cy + d.y * ry * q + (a.y * u + b.y * v) * s, cz + d.z * rz * q + (a.z * u + b.z * v) * s, d.x * 0.8 + a.x * u * 0.25 + b.x * v * 0.25, d.y * 0.8 + 0.35 + a.y * u * 0.25 + b.y * v * 0.25, d.z * 0.8 + a.z * u * 0.25 + b.z * v * 0.25, cell * 0.5 + (u * 0.5 + 0.5) * 0.496 + 0.002, v * 0.5 + 0.5, sw, ao, col.map((q2) => q2 * j), LEAF, lean);
      this.i.push(st, st + 1, st + 2, st, st + 2, st + 3); }
  }
  /** Turned shape: prof = [radius, y, shade, glow]. */
  lathe(cx, cy, cz, prof, M, col, kind, o = {}) {
    let pr = -1; const tx = o.tx || 0, tz = o.tz || 0;
    prof.forEach(([r, y, sh, g], j) => { const a0 = prof[Math.max(0, j - 1)], a1 = prof[Math.min(prof.length - 1, j + 1)], nr = (a1[1] - a0[1]) * (o.down ? -1 : 1), ny = (a0[0] - a1[0]) * (o.down ? -1 : 1), st = this.p.length / 3;
      for (let i = 0; i < M; i++) { const a = i / M * TAU, w = 1 + (o.rough || 0) * Math.sin(a * 3 + j * 1.9 + (o.k || 0)) + (o.rough || 0) * 0.7 * Math.sin(a * 5 - j * 2.3), x = Math.cos(a) * w, z = Math.sin(a) * w; this.v(cx + x * r + y * tx, cy + y, cz + z * r + y * tz, x * nr, ny, z * nr, kind === STONE ? (o.moss ?? 0.4) * (!o.down || j < 4 ? 1 : 0.4) : g || 0, 0, 0, sh, col, kind, (o.lean || 0) * clamp(y, 0, 2), o.bob || 0); }
      if (pr >= 0) for (let i = 0; i < M; i++) { const k = (i + 1) % M; if (o.down) this.i.push(pr + i, pr + k, st + i, pr + k, st + k, st + i); else this.i.push(pr + i, st + i, pr + k, pr + k, st + i, st + k); } pr = st; });
  }
  blade(x, y, z, a, h, w, bend, col, tip, lean, glow = 0) { // one grass blade, 3 triangles
    const ca = Math.cos(a), sa = Math.sin(a), dk = col.map((q) => q * 0.55), n = [-sa * 0.4, 1, ca * 0.4], P = (t, s, c) => this.v(x + ca * s * w - sa * bend * t * t, y + h * t, z + sa * s * w + ca * bend * t * t, n[0], n[1], n[2], glow, 0, 0, 0.5 + 0.5 * t, c, PLANT, lean * t * t); const p = [P(0, -1, dk), P(0, 1, dk), P(0.55, 0.8, col), P(0.55, -0.8, col), P(1, 0, tip)]; this.i.push(p[0], p[1], p[2], p[0], p[2], p[3], p[3], p[2], p[4]);
  }
  vine(x, y, z, len, face, w = 0.5) { // hanging leaf rope
    const R = this.R, n = Math.max(4, Math.round(len / 0.55)); for (let k = 0; k < n; k++) { const t = k / n, yy = y - t * len, s = w * (1 - 0.65 * t) * (0.7 + R() * 0.6), c = [0.07, 0.15, 0.045].map((q) => q * (0.75 + R() * 0.6)), g = Math.sin(k * 1.3 + x) * 0.12, le = t * t * len * 0.09;
      for (const sd of [-1, 1]) { const a = this.v(x + g, yy + 0.25, z, 0, 0.4, face, 0, 0, 0, 0.7, c, PLANT, le), b = this.v(x + g + sd * s, yy, z + face * 0.15, sd * 0.4, 0.5, face, 0, 0, 0, 1, c, PLANT, le), d = this.v(x + g + sd * s * 0.25, yy - s * 1.25, z, 0, 0.3, face, 0, 0, 0, 0.8, c, PLANT, le); this.i.push(a, b, d); } }
  }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', F32(this.p, 3)); g.setAttribute('normal', F32(this.n, 3)); g.setAttribute('aL', F32(this.l, 4)); g.setAttribute('aC', F32(this.c, 4)); g.setAttribute('aW', F32(this.w, 2)); g.setIndex(this.i); g.computeBoundingSphere(); return g; }
}

/* ---------- the great arch: opening 26 wide, 20 high, origin = middle of the opening's foot, flown through along z ---------- */
function archGeo(lite) {
  const g = new Deco(9001), R = g.R, L = { lite }, SP = 7, IN = 13, OUT = 17.4; let gid = 0;
  const face = (x, y, z, sd, rz = 0) => TRS(x, y, z, 0, sd > 0 ? 0 : Math.PI, sd > 0 ? rz : -rz);
  for (const sd of [-1, 1]) {
    const cx = sd * 15.7;
    // hanging rock foot with a grass cap
    const M = lite ? 8 : 16, foot = [[0.01, -0.35, 1], [4.6, -0.45, 1], [6.9, -0.95, 0.95], [7.3, -2.0, 0.8], [6.1, -3.4, 0.62], [6.4, -4.6, 0.8], [4.7, -7.2, 0.6], [4.8, -8.4, 0.74], [2.9, -12, 0.55], [2.6, -13.4, 0.66], [1.1, -17.5, 0.5], [0.05, -21, 0.4]];
    g.lathe(cx, 0, 0, lite ? foot.filter((_, i) => ![5, 7, 9].includes(i)) : foot, M, ROCK_COL, STONE, { rough: 0.09, moss: 1, k: sd * 2, down: true });
    // leg: plinth, courses with running joints, impost
    g.block(TRS(cx, 0.35, 0, 0, 0, 0), 7.4, 1.5, 7.2, { ...L, moss: 0.75, ao0: 0.5 });
    if (lite) g.block(TRS(cx, 3.5, 0), 5.5, 5, 5.3, { ...L, ao0: 0.7 });
    else for (let c = 0; c < 3; c++) { const y = 1.95 + c * 1.68, a = 0.36 + 0.28 * (c & 1), w = 5.5 - c * 0.08; g.block(TRS(cx - w / 2 + w * a / 2, y, (R() - 0.5) * 0.12, 0, (R() - 0.5) * 0.03), w * a - 0.05, 1.64, 5.3 + (R() - 0.5) * 0.25, { moss: 0.4 }); g.block(TRS(cx + w / 2 - w * (1 - a) / 2, y, (R() - 0.5) * 0.12, 0, (R() - 0.5) * 0.03), w * (1 - a) - 0.05, 1.64, 5.3 + (R() - 0.5) * 0.25, { moss: 0.4 }); }
    g.block(TRS(cx, SP - 0.35, 0), 6.7, 1.0, 6.5, { ...L, moss: 0.65, ao0: 0.55 });
    for (const f of [-1, 1]) g.glyph(face(cx, 3.75, f * 2.92, f), 3.7, gid++ % 6, 0, 4.3);
    if (!lite) { // buttress stubs and fallen stones on the foot
      g.block(TRS(cx + sd * 4.0, 1.2, 0.4, 0, 0.2, sd * 0.05), 1.9, 3.2, 3.0, { moss: 0.7 }); g.block(TRS(cx + sd * 1.4, 0.1, 5.1, 0.35, 0.7, 0.25), 1.5, 1.2, 1.6, { moss: 0.8 }); g.block(TRS(cx - sd * 2.2, 0.0, -4.9, 0.2, 1.1, 0.5), 1.3, 1.1, 1.7, { moss: 0.8 });
      for (let k = 0; k < 5; k++) { const a = k * 1.37 + sd, r = 5.0 + R() * 1.1; g.leaves(cx + Math.cos(a) * r, 0.05, Math.sin(a) * r, 1.0 + R() * 0.5, 0.8, 1.0, 8, 0.55, 0, [0.075, 0.15, 0.04], 0.1, 0.72); }
      for (let k = 0; k < 26; k++) { const a = R() * TAU, r = 4.6 + R() * 2.0; g.blade(cx + Math.cos(a) * r, -0.6 + 0.1 * R(), Math.sin(a) * r, R() * TAU, 0.8 + R() * 0.7, 0.12, 0.35, [0.10, 0.2, 0.04], [0.26, 0.32, 0.08], 0.22); }
    } else g.leaves(cx + sd * 4.4, 0.2, 1, 1.6, 1.0, 2.2, 5, 1.0, 0, [0.075, 0.15, 0.04], 0.1, 0.8);
    g.rock(cx + sd * 7.5, -9 - sd * 2, 3 * sd, 1.0, 1.2, 0.9, lite ? 0 : 1, { bob: 0.3 + sd * 0.17, moss: 0.7 }); g.rock(cx - sd * 5.6, -14 + sd, -2, 0.7, 0.9, 0.6, 0, { bob: 0.6, moss: 0.6 });
  }
  // ring of wedges. The right shoulder is broken: its stones hang in the air where they came loose.
  const N = 15, th = Math.PI / N, mid = (IN + OUT) / 2;
  for (let k = 0; k < N; k++) {
    const a = Math.PI - (k + 0.5) * th, key = k === 7, loose = k === 10 || k === 11 || k === 12, big = key ? 1 : 0, r = mid + (k & 1 ? 0.12 : 0) + big * 0.75 + (loose ? [1.6, 3.4, 1.7][k - 10] : 0), h = OUT - IN + (k & 1 ? 0.25 : 0) + big * 1.9, rz = a - Math.PI / 2 + (loose ? [-0.12, -0.42, 0.18][k - 10] : 0), z = loose ? [0.5, -0.9, 0.4][k - 10] : 0, x = Math.cos(a) * r, y = SP + Math.sin(a) * r + (loose ? 0.4 : 0), bob = loose ? 0.2 + (k - 10) * 0.27 : 0, dz = 4.7 + (k & 1 ? 0.45 : 0) + big * 1.0;
    const s = loose ? 0.86 : 1; g.block(TRS(x, y, z, 0, loose ? 0.15 * (k - 11) : 0, rz), th * IN * s * 0.985, h * s, dz * s, { ...L, taper: OUT / IN, moss: 0.42, ao0: 0.72, bob, bev: 0.075, chip: 0.06 });
    if (key || !(k & 1)) for (const f of [-1, 1]) g.glyph(TRS(x, y, z, 0, loose ? 0.15 * (k - 11) : 0, rz).multiply(face(0, 0.1, f * (dz * s / 2 + 0.09), f)), key ? 2.5 : 2.0 * s, key ? 0 : gid++ % 6, bob, key ? 4.4 : 2.7 * s);
  }
  // outer ring, a cornice that crumbles towards the broken side
  const N2 = 19; for (let k = 0; k < N2; k++) { const a = Math.PI - (k + 0.5) * Math.PI / N2; if ((k > 11 && k < 17) || (lite && k & 1 && k > 8) || k === 9) continue; const r = OUT + 0.55; g.block(TRS(Math.cos(a) * r, SP + Math.sin(a) * r, 0, 0, 0, a - Math.PI / 2), Math.PI / N2 * (OUT + 0.2) * 0.98, 0.95, 5.7, { ...L, moss: 0.95, taper: 1.05, ao0: 0.6 }); }
  // glowing seam along the inner edge, both faces
  const S = lite ? 14 : 30; for (const f of [-1, 1]) for (let k = 0; k < S; k++) { const a = Math.PI - (k + 0.5) * Math.PI / S; if (a < 1.17 && a > 0.42) continue; const r = IN + 0.55; g.glyph(TRS(Math.cos(a) * r, SP + Math.sin(a) * r, f * 2.62, 0, 0, a - Math.PI / 2).multiply(face(0, 0, 0, f)), Math.PI / S * r * 1.02, 6, 0, 0.62); }
  // crown: weathered parapet, a leaning finial, bushes and hanging vines
  const top = SP + OUT + 1.0; g.block(TRS(-2.6, top + 0.5, 0, 0, 0.04, 0.09), 2.4, 1.5, 3.4, { ...L, moss: 0.9 }); g.block(TRS(0, top + 1.0, 0, 0, 0, 0), 2.3, 1.7, 3.6, { ...L, moss: 0.9 }); g.block(TRS(0, top + 3.0, 0, 0, 0.1, 0.02), 1.3, 2.7, 1.5, { ...L, moss: 0.5, taper: 0.62 });
  if (!lite) { g.block(TRS(2.4, top + 0.25, 0.3, 0.1, 0.3, -0.25), 1.6, 1.1, 2.4, { moss: 0.9 }); g.block(TRS(-5.4, top - 0.35, 0.2, 0, 0.1, 0.3), 1.7, 1.2, 2.6, { moss: 0.95 }); }
  const pads = [[2.05, 1.9], [2.36, 2.5], [1.76, 1.5], [2.66, 1.8], [1.35, 1.3], [2.92, 1.3]]; pads.forEach(([a, s], k) => { const r = OUT + 1.2; g.leaves(Math.cos(a) * r, SP + Math.sin(a) * r, (k & 1 ? 1 : -1) * 1.3, 1.25 * s, 0.8 * s, 1.5 * s, lite ? 6 : 22, lite ? 1.1 : 0.7, 0, k === 1 ? [0.78, 0.30, 0.34] : [0.085, 0.165, 0.04], 0.16, 0.72); });
  for (const [a, l, f] of lite ? [[2.25, 5, 1], [1.8, 3.5, -1], [2.6, 6, 1]] : [[2.02, 3.2, 1], [2.12, 4.6, 1], [2.24, 6.2, 1], [2.36, 5.0, 1], [2.5, 3.6, 1], [1.72, 2.6, 1], [1.8, 3.8, 1], [2.1, 4.5, -1], [2.3, 6.0, -1], [2.45, 3.6, -1], [1.76, 3.4, -1], [1.3, 2.4, 1], [2.7, 5.4, 1], [2.78, 3.6, 1]]) g.vine(Math.cos(a) * (OUT + 0.7), SP + Math.sin(a) * (OUT + 0.7) - 0.2, f * 2.98, l * 1.15, f, lite ? 1.1 : 0.8);
  // crumbs that never fell
  [[7.4, 21.6, 1.2, 0.8], [11.6, 23.4, -1.4, 0.6], [14.2, 20.0, 1.8, 0.95], [16.6, 22.8, 0, 0.45], [9.7, 26.0, 0.6, 0.5], [19.4, 17.8, -1, 0.6]].forEach(([x, y, z, s], k) => { if (!lite || k < 3) g.block(TRS(x, y, z, k, k * 1.7, k * 0.9), s * 1.5, s, s * 1.2, { ...L, bob: 0.1 + k * 0.14, moss: 0.5 }); });
  return g.geo();
}

/* ---------- small things ---------- */
function ruinGeo(lite) { // three columns in three states of decay, a fallen drum, a standing rune stone
  const g = new Deco(777), R = g.R, L = { lite }, M = lite ? 6 : 10;
  g.block(TRS(0, 0.05, -0.3, 0, 0.03, 0), 7.4, 0.55, 3.2, { ...L, moss: 0.8, ao0: 0.5 });
  [[-2.7, 5.4, 1], [0, 6.6, 1], [2.7, 2.9, 0]].forEach(([x, h, cap], c) => {
    g.block(TRS(x, 0.6, -0.3, 0, 0, 0), 1.7, 0.6, 1.7, { ...L, moss: 0.6 });
    const n = lite ? 1 : Math.round(h / 1.7), dh = (h - 0.9) / n; let ox = 0; for (let k = 0; k < n; k++) { ox += (R() - 0.5) * 0.12; const y = 0.9 + k * dh, r = 0.62 - 0.05 * k, end = !cap && k === n - 1; g.lathe(x + ox, y, -0.3, [[r * 0.93, 0, 0.6], [r, 0.12, 0.85], [r * 0.97, dh - 0.12, 1], [r * 0.88, dh, 0.75], ...(end || lite ? [[0.01, dh + 0.08, 1]] : [])], M, STONE_COL.map((q) => q * (0.9 + R() * 0.2)), STONE, { rough: end ? 0.05 : 0.02, moss: 0.35, k }); }
    if (cap) g.block(TRS(x + ox, h + 0.2, -0.3, 0, 0.06, c ? 0.02 : -0.05), 1.75, 0.5, 1.75, { ...L, moss: 0.9 });
    g.glyph(TRS(x + ox, Math.min(h * 0.55, 2.9), 0.36), 0.95, c + 1, 0, 1.25);
  });
  g.block(TRS(-1.3, 6.55, -0.3, 0, 0.02, 0.36), 4.0, 0.75, 1.5, { ...L, moss: 0.95 }); // tilted lintel over two columns
  g.block(TRS(3.1, 0.55, 2.2, 0.1, 0.5, 1.5), 1.05, 2.0, 1.05, { ...L, moss: 0.7, bev: 0.3 });
  g.block(TRS(-3.4, 1.0, 2.0, -0.1, 0.5, 0.08), 1.5, 2.5, 0.55, { ...L, moss: 0.6, taper: 0.8 }); g.glyph(TRS(-3.4, 1.05, 2.0, -0.1, 0.5, 0.08).multiply(TRS(0, 0.1, 0.33)), 1.05, 4, 0, 1.3);
  for (const [x, z, s] of [[-0.9, 1.5, 0.8], [2.0, 1.3, 0.6], [-4.0, -0.6, 0.7]]) g.leaves(x, 0.15, z, s, s * 0.7, s, lite ? 4 : 9, lite ? 0.7 : 0.4, 0, [0.075, 0.15, 0.04], 0.08);
  if (!lite) { g.vine(-2.2, 6.4, 0.5, 2.6, 1, 0.34); g.vine(-1.5, 6.6, 0.5, 1.6, 1, 0.3); }
  return g.geo();
}
function rockGeo(lite) { const g = new Deco(31); g.rock(0, 0.55, 0, 1.6, 1.35, 1.25, lite ? 0 : 1, { moss: 0.8 }); g.rock(1.7, 0.2, 0.7, 0.75, 0.6, 0.8, lite ? 0 : 1, { moss: 0.7 }); if (!lite) { g.rock(-1.3, 0.12, 1.1, 0.5, 0.42, 0.45, 0, { moss: 0.5 }); for (let k = 0; k < 9; k++) { const a = k * 0.8 + 0.3; g.blade(Math.cos(a) * 1.7, -0.05, Math.sin(a) * 1.35, a * 3, 0.55 + g.R() * 0.35, 0.05, 0.25, [0.10, 0.2, 0.04], [0.25, 0.32, 0.08], 0.14); } } return g.geo(); }
function flower(g, x, y, z, s, col, lean) { const b = g.v(x, y - s * 0.3, z, 0, 1, 0.2, 0.55, 1, 0, 1, [1.0, 0.72, 0.25], PLANT, lean), e = []; for (let k = 0; k < 5; k++) { const a = k / 5 * TAU + x * 9; e.push(g.v(x + Math.cos(a) * s, y + s * 0.35, z + Math.sin(a) * s, 0, 1, 0.2, 0.8, 1, 0, 1, col, PLANT, lean)); } for (let k = 0; k < 5; k++) g.i.push(b, e[k], e[(k + 1) % 5]); }
function bushGeo(lite) { const g = new Deco(52), c = [0.08, 0.165, 0.045], q = lite ? [5, 0.85] : [17, 0.5]; g.leaves(0, 0.65, 0, 1.25, 0.95, 1.15, q[0], q[1], 0, c, 0.12, 0.76); g.leaves(1.2, 0.4, 0.45, 0.8, 0.65, 0.8, Math.round(q[0] * 0.6), q[1] * 0.85, 0, [0.12, 0.195, 0.045], 0.1, 0.74); if (!lite) { g.leaves(-0.95, 0.42, 0.6, 0.7, 0.6, 0.7, 9, 0.42, 0, [0.06, 0.135, 0.05], 0.1, 0.74); const R = g.R; for (let k = 0; k < 7; k++) { const a = R() * TAU, y = 0.25 + R() * 0.7, r = Math.sqrt(1 - y * y); flower(g, Math.cos(a) * r * 1.35, 0.65 + y * 1.0, Math.sin(a) * r * 1.25, 0.1, [0.95, 0.62, 0.72], 0.12); } } return g.geo(); }
function grassGeo(lite) { // tuft of tall grass with flowers. The flower colour turns with the instance.
  const g = new Deco(lite ? 63 : 64), R = g.R, n = lite ? 9 : 40; for (let k = 0; k < n; k++) { const a = R() * TAU, r = Math.sqrt(R()) * 1.35, h = (0.55 + R() * 0.6) * (1.15 - r * 0.35); g.blade(Math.cos(a) * r, -0.12, Math.sin(a) * r, R() * TAU, h, lite ? 0.13 : 0.055, 0.15 + R() * 0.35, [0.095, 0.2, 0.035], [0.25, 0.33, 0.08], 0.3); }
  for (let k = 0; k < (lite ? 3 : 9); k++) { const a = R() * TAU, r = Math.sqrt(R()) * 1.3, x = Math.cos(a) * r, z = Math.sin(a) * r, h = 0.65 + R() * 0.45; if (!lite) g.blade(x, -0.1, z, a, h, 0.025, 0, [0.1, 0.2, 0.05], [0.12, 0.24, 0.06], 0.28); flower(g, x, h - 0.1, z, lite ? 0.2 : 0.13, [0.95, 0.42, 0.55], 0.28); }
  return g.geo();
}
function mushGeo(lite) { // tall lantern mushrooms
  const g = new Deco(71), M = lite ? 6 : 8; for (const [x, z, h, r, t] of [[0, 0, 1.9, 1.05, 0.06], [1.05, 0.5, 1.15, 0.62, 0.16], [-0.85, 0.65, 0.8, 0.5, -0.14], [0.2, 1.15, 0.45, 0.3, 0.1], [-0.6, -0.8, 1.2, 0.58, -0.1]].slice(0, lite ? 3 : 5)) {
    const o = { tx: t, tz: 0.03, lean: 0.03 }; g.lathe(x, -0.1, z, [[r * 0.26, 0, 0.55, 0.05], [r * 0.15, h * 0.45, 0.85, 0.2], [r * 0.17, h, 1, 0.8]], lite ? 4 : 5, [0.72, 0.66, 0.55], GLOW, o);
    g.lathe(x, -0.1, z, [[r * 0.16, h, 1, 1], [r * 0.9, h - r * 0.10, 1, 0.95], [r, h + r * 0.03, 1, 0.45], [r * 0.86, h + r * 0.36, 1, 0.24], [r * 0.5, h + r * 0.6, 1.05, 0.16], [0.01, h + r * 0.68, 1.1, 0.14]].filter((_, i) => !lite || i !== 3), M, [0.13, 0.42, 0.50], GLOW, o);
  } return g.geo();
}
function treeIndex(src, keepHi, keepLite) { // light trunk and pads + a share of the big leaf cards + a share of the fine ones (dozens of trees are in view at once)
  const C = src.attributes.aC, out = [], hi = src.index, lite = src.userData.lite; let acc = 0;
  for (const [ix, all, share] of [[lite, true, keepLite], [hi, false, keepHi]]) for (let k = 0; k < ix.count;) { const card = C.getW(ix.getX(k)) > 0.75, n = card ? 6 : 3; let keep = all; if (card) { acc += share; keep = acc >= 1; if (keep) acc -= 1; } if (keep) for (let j = 0; j < n; j++) out.push(ix.getX(k + j)); k += n; }
  return new THREE.Uint16BufferAttribute(out, 1);
}
function treePair(src, lean = 1) { // flora's trees in our vertex layout; both versions share one set of buffers
  const P = src.attributes.position, w = new Float32Array(P.count * 2); for (let k = 0; k < P.count; k++) { const q = smooth(0, 9, P.getY(k)); w[k * 2] = q * q * lean; }
  const at = new THREE.BufferAttribute(w, 2), mk = (ix) => { const g = new THREE.BufferGeometry(); for (const n of ['position', 'normal', 'aL', 'aC']) g.setAttribute(n, src.attributes[n]); g.setAttribute('aW', at); g.setIndex(ix); g.computeBoundingSphere(); return g; }; return [mk(treeIndex(src, 0.42, 1)), mk(treeIndex(src, 0, 0.7))];
}

/* ---------- opaque material ---------- */
function decoMaterial(ctx, tex) {
  const mat = isleMaterial(ctx, 'flydeco', { side: THREE.DoubleSide }, {
    pars: `attribute vec4 aL, aC; attribute vec2 aW; attribute float aFade; varying vec4 vL, vC; varying vec3 vWN, vLP, vLN; varying float vFade, vHash;`,
    normal: /* glsl */`vec3 objectNormal = normal; vec3 iPos = position; float iSc = 1.; vec2 iRoot = vec2(0.); float iR = 0.; mat3 iRot = mat3(1.);
    #ifdef USE_INSTANCING
      iSc = length(instanceMatrix[0].xyz); iRot = mat3(instanceMatrix) / iSc; iRoot = instanceMatrix[3].xz; iR = fract(iRot[0].x * 7.31 + iRot[0].z * 3.17 + iSc * 5.7);
    #endif
    { float gu = iGustAt(iRoot + position.xz * iSc), ph = iR * 6.28; vec3 wd = vec3(iWDir.x, 0., iWDir.y) * iRot; // wind turned into the instance's own frame
      float le = aW.x * (.20 * iSway + .85 * gu + .08 * sin(iTime * 1.1 + ph)); iPos.xz += wd.xz * le; iPos.y -= le * le * .08;
      if (aC.w > .4 && aC.w < 1.5) { float f = iTime * (2.3 + aL.z) + ph + dot(position, vec3(1.9, 1.3, 1.6)); iPos += vec3(sin(f), cos(f * 1.3) * .7, sin(f * .8 + 1.)) * aL.z * (.025 + .085 * gu); }
      else if (aC.w > 3.5 && aC.w < 4.5) { float f = iTime * 2.4 + ph + position.x * 2.1 + position.z * 1.7; iPos.xz += vec2(sin(f), cos(f * .83)) * aW.x * .16; }
      if (aW.y > 0.) iPos.y += sin(iTime * .55 + aW.y * 40.) * .35; }`,
    begin: `vec3 transformed = iPos; vL = aL; vC = aC; vLP = position; vLN = normal; vWN = iRot * normal; vFade = aFade; vHash = iR;`,
  }, {
    pars: /* glsl */`varying vec4 vL, vC; varying vec3 vWN, vLP, vLN; varying float vFade, vHash; uniform sampler2D iLeaf; vec3 gN; float gGlow = 0.; vec3 gGlowCol = vec3(0.); float gRim = .10;
    float sg(vec2 p, vec2 a, vec2 b){ vec2 q = p - a, d = b - a; return length(q - d * clamp(dot(q, d) / dot(d, d), 0., 1.)); }
    float rune(vec2 p, float k){
      if (k < .5) return min(abs(length(p) - .62), sg(p, vec2(0., -.9), vec2(0., .9)));
      if (k < 1.5) return min(min(sg(p, vec2(-.6, -.7), vec2(0., .75)), sg(p, vec2(.6, -.7), vec2(0., .75))), abs(length(p - vec2(0., -.2)) - .2));
      if (k < 2.5) return min(abs(length(p - vec2(0., .3)) - .42), min(sg(p, vec2(0., -.12), vec2(0., -.85)), sg(p, vec2(-.4, -.5), vec2(.4, -.5))));
      if (k < 3.5) return min(abs(abs(p.x) + abs(p.y) - .75) * .7, abs(length(p) - .1));
      if (k < 4.5) return min(abs(length(p - vec2(-.25, 0.)) - .55), abs(length(p - vec2(.25, 0.)) - .55));
      return min(min(sg(p, vec2(-.5, .7), vec2(.5, .2)), sg(p, vec2(.5, .2), vec2(-.5, -.25))), sg(p, vec2(-.5, -.25), vec2(.5, -.75)));
    }`,
    map: /* glsl */`
    if (vFade < .12 && fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) >= vFade * 8.33) discard;
    { float T = vC.w; vec3 c = vC.rgb; gN = normalize(vWN);
      if ((T > 1.5 && T < 2.5) || T > 4.5) { // stone and rock, painted like the islands
        vec3 N0 = normalize(vLN), w = pow(abs(N0), vec3(4.)); w /= w.x + w.y + w.z; vec3 q = vLP + vHash * 17.;
        const float rs = .19;
        vec4 rx = texture2D(iRock, q.zy * rs), rz = texture2D(iRock, q.xy * rs), ry = texture2D(iRock, q.xz * rs), r = rx * w.x + ry * w.y + rz * w.z;
        vec4 nz = texture2D(iNoise, q.xz * .083 + q.y * .05), nl = texture2D(iNoise, vec2(q.x + q.z, q.y * .4) * .045);
        vec3 dn = (vec3(0., rx.y - .5, rx.x - .5) * w.x + vec3(rz.x - .5, rz.y - .5, 0.) * w.z + vec3(ry.x - .5, 0., ry.y - .5) * w.y) * 1.25;
        c = mix(c * vec3(.74, .72, .78), c * vec3(1.18, 1.1, .98), nz.g) * (.55 + .62 * r.b) * (.5 + .5 * r.a);
        c *= 1. - .35 * smoothstep(.45, .8, nl.r) * (1. - w.y); // rain streaks
        float mo = T > 4.5 ? 0. : vL.x * smoothstep(.30, .62, gN.y * .62 + nz.r * .45 + (vL.x - .5) * .35);
        c = mix(c, mix(iGrassTint(q.xz * 3.) * 1.15, vec3(.065, .115, .03), smoothstep(.8, .3, gN.y)) * (.7 + .6 * nz.g), mo); dn *= 1. - mo * .8;
        gWrap = .3 * mo; gTrans = .3 * mo; gTransCol = vec3(1.25, 1.15, .55); gSpec = .04 * (1. - mo); gRim = .16;
        if (T > 4.5) { vec2 p = vL.xy; float line, halo, on;
          if (vL.z > 5.5) { float y = abs(p.y); line = smoothstep(.42, .2, y) * (.6 + .4 * sin(q.x * 1.7 + iTime * .8)); halo = exp(-y * 3.2) * .30; on = 1.; c *= mix(1., .5, smoothstep(.6, .4, y)); }
          else { p *= 1.12; float d = rune(p, vL.z), box = max(abs(p.x), abs(p.y)), aw = fwidth(d) * .7; line = smoothstep(.095 + aw, .045 - min(aw, .04), d); halo = exp(-d * 6.) * .34 * smoothstep(1.05, .7, box); on = .8 + .2 * sin(iTime * .9 + vL.z * 1.7 + vHash * 9.);
            float fr = smoothstep(1.07, 1.03, box) * smoothstep(.93, .97, box); c *= 1. - .5 * fr; c *= mix(.86, .4, smoothstep(.13, .05, d)); }
          gGlow = on * (line * 1.7 + halo); gGlowCol = vec3(.24, .80, 1.) * (.42 + 1.0 * iDusk + 1.5 * iNight); dn *= .6; }
        gN = normalize(gN + dn);
        diffuseColor.rgb = c * mix(.42, 1., vL.w);
      } else if (T > 3.5) { // blades, petals, vines: vL.x > .5 marks petals
        if (vL.x > .5) { float h = vHash; c = c.g > .68 ? c : h < .3 ? c : h < .55 ? vec3(.98, .82, .36) : h < .8 ? vec3(.62, .52, .98) : vec3(.95, .93, .88); gGlow = (vL.x - .4) * .5; gGlowCol = c * (iNight * 1.1 + iDusk * .2); }
        else c *= vec3(.8 + .45 * vHash, 1., .9);
        diffuseColor.rgb = c * vL.w; gWrap = .6; gTrans = .8; gTransCol = vec3(1.3, 1.15, .6);
      } else if (T > 2.5) { // lantern mushrooms: vL.x = light inside
        vec3 hue = mix(vec3(.16, .75, .95), vec3(.72, .38, 1.), step(.62, vHash)); c = mix(c, hue * .55, .5 * step(c.r, .3));
        diffuseColor.rgb = c * vL.w; gWrap = .5; gTrans = .8; gTransCol = hue * 1.4; gGlow = vL.x * vL.x * 1.6 + vL.x * .25; gGlowCol = hue * (.28 + .8 * iDusk + 1.7 * iNight) * (.85 + .15 * sin(iTime * .8 + vHash * 20.)); gRim = .2;
      } else {
        float j = .82 + .36 * vHash; c *= vec3(j, .9 + .2 * fract(vHash * 7.), .8 + .4 * fract(vHash * 3.));
        if (T > .75) { vec4 l = texture2D(iLeaf, vL.xy); if (l.a < .42) discard; c *= .55 + .6 * l.r; gWrap = .5; gTrans = .75 * vL.w; gTransCol = mix(vec3(1.35, 1.2, .55), vec3(1.4, .85, .75), step(.5, vC.r)); gGlow = step(.5, vC.r) * vL.w * .10; gGlowCol = c * iNight; }
        else if (T > .3) { c *= .72; gWrap = .5; gTrans = .3; }
        else { vec4 n = texture2D(iNoise, vec2(vL.y * .12, atan(vWN.z, vWN.x) * .3)); c *= .55 + .9 * n.g; }
        diffuseColor.rgb = c * mix(.45, 1.12, vL.w);
      } }`,
    normal: `if ((vC.w > 1.5 && vC.w < 2.5) || vC.w > 4.5) normal = normalize((viewMatrix * vec4(gN, 0.)).xyz); else normal = normalize(vNormal);`,
    out: /* glsl */`{ vec3 vv = normalize(-vAtmosRel); float fr = pow(1. - abs(dot(gN, vv)), 3.), su = pow(saturate(dot(-vv, iSunDir) * .5 + .5), 3.);
      outgoingLight += iGlow * (fr * gRim * (.6 + 1.6 * su) + .05 * diffuseColor.rgb) * vL.w * step(.3, vC.w);
      outgoingLight += diffuseColor.rgb * iGlow * .30 * smoothstep(.1, -.6, gN.y); // light thrown up by the clouds
      outgoingLight += gGlowCol * gGlow; }`,
  }, { iLeaf: { value: tex } });
  const prev = mat.onBeforeCompile; // far things grow out of the haze colour; only the very first bit is dithered
  mat.onBeforeCompile = (sh, r) => { prev(sh, r); sh.fragmentShader = sh.fragmentShader.replace('#include <tonemapping_fragment>', 'gl_FragColor.rgb = mix(atmosHaze(normalize(vAtmosRel)), gl_FragColor.rgb, smoothstep(.10, .95, vFade));\n#include <tonemapping_fragment>'); };
  return mat;
}

/* ---------- water: pond disc, waterfall, contact shade. One blended (premultiplied) material ----------
   aA = u -1..1, tau (s since the lip), life 0..1, kind (0 pond, 1 sheet, 2 strands, 3 mist card, 4 contact shade) ; aB = seed, width m, card size */
const FT = 3.3, VT = 25, G = 9.8, drop = (t) => VT * VT / G * Math.log(Math.cosh(G * t / VT)), LEAD = 6.5;
function waterBuf() { const o = { p: [], a: [], b: [], i: [] }; o.v = (x, y, z, a, b, c, d, e, f, g = 0) => { o.p.push(x, y, z); o.a.push(a, b, c, d); o.b.push(e, f, g); return o.p.length / 3 - 1; }; o.geo = () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', F32(o.p, 3)); g.setAttribute('aA', F32(o.a, 4)); g.setAttribute('aB', F32(o.b, 3)); g.setIndex(o.i); g.computeBoundingSphere(); return g; }; return o; }
function pondGeo(lite) { const o = waterBuf(), M = lite ? 12 : 28; o.v(0, 0, 0, 0, 0, 0, 0, 0, 1); for (const r of lite ? [1.06] : [0.72, 1.06]) for (let k = 0; k < M; k++) { const a = k / M * TAU; o.v(Math.cos(a) * r, 0, Math.sin(a) * r, 0, 0, r, 0, 0, 1); } for (let k = 0; k < M; k++) { const q = (k + 1) % M; o.i.push(0, 1 + q, 1 + k); if (!lite) o.i.push(1 + k, 1 + q, 1 + M + k, 1 + q, 1 + M + q, 1 + M + k); } return o.geo(); }
function shadeGeo() { const o = waterBuf(); for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) o.v(x, 0, z, x, z, 0, 4, 0, 1); o.i.push(0, 2, 1, 0, 3, 2); return o.geo(); }
function fallGeo(lite) { // lip at the origin, stream comes in along -z, water leaves along +z and falls about 40 m
  const o = waterBuf(), sheet = (kind, cols, rows, W, spread, v0, push, seed, tEnd, x0 = 0) => {
    const lead = kind === 1 ? (lite ? 2 : 4) : 0, st = o.p.length / 3;
    for (let j = 0; j <= rows + lead; j++) for (let i = 0; i <= cols; i++) { const u = i / cols * 2 - 1, q = (j - lead) / rows, t = q > 0 ? Math.pow(q, 0.8) * tEnd : 0; let x, y, z, w, tau;
      if (j < lead) { const b = 1 - j / lead; w = W * (0.62 + 0.3 * b * b); x = u * w / 2 + 0.5 * Math.sin(b * 2.6) * b; y = 0.09 - 0.04 * (1 - b); z = -LEAD * b; tau = -b * 2.2; }
      else { w = W * (0.66 + 0.34 * Math.min(1, t * 1.6)) * (1 + spread * t); x = u * w / 2; y = 0.05 - drop(t); z = v0 * (1 - Math.exp(-0.35 * t)) / 0.35 + push + (1 - u * u) * 0.22 * Math.min(1, t) * w; tau = t; }
      o.v(x + x0, y, z, u, tau, clamp(t / tEnd, 0, 1), kind, seed, w); }
    for (let j = 0; j < rows + lead; j++) for (let i = 0; i < cols; i++) { const a = st + j * (cols + 1) + i, b = a + cols + 1; o.i.push(a, b, a + 1, a + 1, b, b + 1); } };
  if (lite) sheet(1, 3, 9, 3.6, 0.17, 2.4, 0, 0.13, FT); else { sheet(1, 6, 20, 3.6, 0.15, 2.4, 0, 0.13, FT); sheet(2, 6, 18, 4.1, 0.24, 3.1, 0.12, 0.57, FT * 0.93); sheet(2, 2, 14, 0.9, 0.3, 1.6, -0.1, 0.33, FT * 0.62, -2.35); sheet(2, 2, 14, 0.7, 0.34, 1.8, -0.1, 0.79, FT * 0.5, 2.3); }
  const R = mulberry32(5); for (let k = 0; k < (lite ? 3 : 8); k++) { const t = lite ? FT * (0.62 + k * 0.16) : FT * (0.42 + 0.6 * k / 7), s = o.p.length / 3, sz = 3.0 + t * 1.9 + R() * 1.4, x = (R() - 0.5) * 3.2, y = -drop(t), z = 2.4 * (1 - Math.exp(-0.35 * t)) / 0.35 + 0.6; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) o.v(x, y, z, a, b, t / FT, 3, R() * 0.02 + k * 0.137, 1, sz); o.i.push(s, s + 1, s + 2, s, s + 2, s + 3); }
  return o.geo();
}
function waterMaterial(ctx, flow) {
  const T = isleTextures();
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, forceSinglePass: true, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4,
    uniforms: { ...atmosUniforms(ctx), iNoise: { value: T.noise }, uFlow: flow },
    vertexShader: /* glsl */`attribute vec4 aA; attribute vec3 aB; attribute float aFade; varying vec4 vA; varying vec3 vP, vQ; varying float vF, vS; uniform float uTime, uFlow; uniform vec3 uWind, uSunDir;
    void main(){ mat4 M = modelMatrix;
      #ifdef USE_INSTANCING
        M = modelMatrix * instanceMatrix;
      #endif
      float sc = length(M[0].xyz), k = aA.w; vA = aA; vF = aFade; vec3 q = position; float sd = fract(M[0].x * .37 + M[0].z * .73 + sc * 1.3); vS = aB.x + sd; vQ = vec3(aA.x * aB.y * .5, 0., 0.);
      if (k > 3.5) { // contact shade: a pool under the thing, drawn out away from the sun
        vec3 c = M[3].xyz; vec2 s = -normalize(uSunDir.xz + 1e-4), r = vec2(-s.y, s.x); float L = mix(1.15, 2.1, smoothstep(.75, .2, abs(uSunDir.y))); c.xz += (s * (q.z * L + (L - 1.) * .85) + r * q.x) * sc; vP = c; gl_Position = projectionMatrix * viewMatrix * vec4(c, 1.);
        vec4 n = projectionMatrix * viewMatrix * vec4(c + normalize(cameraPosition - c) * .9, 1.); if (n.w > .2) gl_Position.z = n.z / n.w * gl_Position.w; return; } // depth pulled forward, so gentle bumps in the turf do not swallow it
      vec4 w = M * vec4(q, 1.);
      if (k > 2.5) { float ph = fract(uFlow / 7.5 + vS * 7.), sz = aB.z * sc * (.55 + .75 * ph); w.xyz += vec3(uWind.x, 0., uWind.z) * ph * .8; w.y += (.5 - ph) * 3. * sc; float a = vS * 40. + (ph - .5) * .8; vec2 e = mat2(cos(a), sin(a), -sin(a), cos(a)) * aA.xy * sz;
        vec4 mv = viewMatrix * w; mv.xy += e; vQ = vec3(aA.xy, ph); vP = w.xyz + vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]) * e.y; gl_Position = projectionMatrix * mv; vF *= sin(3.1416 * ph) * smoothstep(sz * .4, sz * 1.6, -mv.z); return; }
      if (k > .5) { float t = max(aA.y, 0.); w.xz += uWind.xz * .02 * t * t * sc; w.xyz += normalize(M[0].xyz) * sin(uTime * 1.3 - t * 2.6 + aB.x * 9.) * .06 * t; }
      else vQ = vec3(q.x, q.z, sc);
      vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float uTime, uFlow, uNight, uDusk; uniform vec3 uSunDir, uSunCol, uSkyTop, uSkyHor; uniform sampler2D iNoise; varying vec4 vA; varying vec3 vP, vQ; varying float vF, vS;
    ${ATMOS_GLSL}
    void main(){ if (vF < .004) discard; vec3 V = normalize(vP - cameraPosition); float k = vA.w, fw = max(dot(V, uSunDir), 0.), up = smoothstep(-.05, .08, uSunDir.y), a; vec3 col, amb = mix(uSkyHor, uSkyTop, .45) * .85 + vec3(.012, .02, .035);
      if (k > 3.5) { float r = length(vA.xy); a = pow(max(1. - r, 0.), 1.25) * .72; col = vec3(.012, .022, .030); a *= vF; vec3 c = applyAtmos(col, vP, cameraPosition); gl_FragColor = vec4(c * a, a);
      } else if (k < .5) { // pond: sky in it, ripples, a bright shore line
        float r = length(vQ.xy); vec2 p = vQ.xy * vQ.z, d1 = vec2(uFlow * .06, uFlow * .04); vec4 n1 = texture2D(iNoise, p * .11 + d1), n2 = texture2D(iNoise, p.yx * .19 - d1 * 1.5); vec2 g = (vec2(n1.g, n2.g) + vec2(n2.r, n1.r) - 1.) * .22; vec3 N = normalize(vec3(g.x, 1., g.y)), rf = reflect(V, N); rf.y = abs(rf.y) + .02;
        float F = .04 + .96 * pow(1. - max(dot(-V, N), 0.), 5.), dep = 1. - r + (n1.r - .5) * .14; vec3 sky = mix(atmosHaze(normalize(rf)), uSkyTop, smoothstep(0., .22, rf.y));
        col = mix(vec3(.10, .36, .33), vec3(.015, .13, .17), smoothstep(.05, .55, dep)) * (amb * 1.5 + uSunCol * .22 * up); col = mix(col, sky, clamp(F * .55 + .12, 0., .55)); col += uSunCol * up * pow(max(dot(rf, uSunDir), 0.), 220.) * 1.6;
        float fo = smoothstep(.12, .02, abs(dep - .05 - .02 * sin(uTime * .8 + n2.r * 9.))) * (.35 + .65 * n2.g); col = mix(col, vec3(.9, .96, .97) * (amb + uSunCol * .2 * up), fo * .3); col += vec3(.04, .5, .5) * uNight * smoothstep(.62, .8, n1.g * .5 + n2.g * .5) * .7;
        a = smoothstep(-.03, .10, dep) * mix(.72, .95, smoothstep(0., .4, dep)); a *= vF; col = applyAtmos(col, vP, cameraPosition); gl_FragColor = vec4(col * a, a);
      } else if (k > 2.5) { float r = dot(vQ.xy, vQ.xy); if (r > 1.) discard; float n = texture2D(iNoise, vQ.xy * .16 + vS).r, m = texture2D(iNoise, vQ.xy * .4 - vS * 1.7 + uFlow * .01).g, b = 1. - r; a = clamp(b * 1.2 - .85 * (.6 * n + .4 * m), 0., 1.) * smoothstep(0., .7, b) * vF * .5;
        col = amb * (.95 + .25 * vQ.y) + uSunCol * up * (.12 + .06 * vQ.y + .30 * pow(fw, 4.) + .5 * pow(fw, 20.)); col = applyAtmos(col, vP, cameraPosition); gl_FragColor = vec4(col * a, a);
      } else { // falling water: noise slides with real falling speed, tears into strands, ends as mist
        float tau = vA.y, life = vA.z, t = max(tau, 0.), e = abs(vA.x), str = step(1.5, k), X = vQ.x; float w = texture2D(iNoise, vec2(X * .05 + vS, tau * .08)).r - .5;
        float s1 = tau * .32 - uFlow * .32, s2 = tau * .18 - uFlow * .18;
        float big = texture2D(iNoise, vec2(X * .085 + vS + w * .06, s1)).r, mid = texture2D(iNoise, vec2(X * .24 + vS * 1.7 + w * .08, s2)).g, fi = texture2D(iNoise, vec2(X * .62 + vS * 2.3 + w * .16, s2 + .3)).g;
        float d = clamp((big * .42 + mid * .34 + fi * .30 - .53) * 2.5 + .5, 0., 1.), rag = e + (mid - .5) * .5 + (fi - .5) * .3 - .10 * step(tau, 0.);
        float side = 1. - smoothstep(mix(.80, .60, life), mix(1.02, 1., life), rag), th = mix(-.42, .20, smoothstep(0., .95, life)) + str * .30;
        a = smoothstep(th, th + .40, d) * side * (1. - smoothstep(.72, 1., life + (big - .5) * .3)) * smoothstep(-2.2, -1.3, tau + (big - .5) * .5); a *= mix(1., .85, str) * vF; if (a < .004) discard;
        float lead = 1. - smoothstep(-.25, .35, tau); vec3 alb = mix(vec3(.40, .64, .80), vec3(1.), smoothstep(.15, .85, d + life * .25));
        col = alb * (amb * (.46 + .74 * d * d) + uSunCol * up * (.04 + .19 * d * d * (1. - .6 * fw))); col += uSunCol * up * (.16 * pow(fw, 4.) + .42 * pow(fw, 24.)) * mix(1., .35, d) * (.45 + .9 * e * e);
        col = mix(col, vec3(.05, .30, .32) * (amb * 1.6 + uSunCol * (.18 + .3 * fw) * up) + (fi * fi) * amb * .8, lead * .62); col += vec3(.05, .42, .55) * uNight * (.10 + .5 * d * d) * .55;
        col = applyAtmos(col, vP, cameraPosition); gl_FragColor = vec4(col * a, a); }
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
}

/* ---------- where things stand ---------- */
const PONDS = { 3: { x: 7.2, z: 4.6, r: 3.7, y: -0.22, fx: 12.66, fz: 8.09 }, 4: { x: -6, z: 6.6, r: 3.6, y: -0.22, fx: -9.71, fz: 10.69 }, 5: { x: 7.4, z: 3.2, r: 3.6, y: -0.22, fx: 13.53, fz: 5.85 } }; // the three pond islands of flyisles.js (fx, fz = where the water leaves). setIsles(isles) replaces this table.
function rimTable(geo) { // farthest top point in 48 directions, so falls start on the true rim of each template
  const P = geo.attributes.position, t = new Float32Array(48); for (let k = 0; k < P.count; k++) { const x = P.getX(k), y = P.getY(k), z = P.getZ(k); if (y < -0.9) continue; const a = Math.round((Math.atan2(z, x) / TAU + 1) * 48) % 48, r = Math.hypot(x, z); if (r > t[a]) t[a] = r; }
  for (let k = 0; k < 48; k++) if (!t[k]) t[k] = Math.max(t[(k + 1) % 48], t[(k + 47) % 48]) || R0 * 0.92; return t;
}
function makeScatter() {
  let isles = null, rims = [];
  const pondOf = (t) => (isles?.templates?.[t] ? isles.templates[t].pond || null : PONDS[t] || null);
  const rimOf = (t, a) => { const T = rims[t]; if (!T) return R0 * 0.93; const q = ((a / TAU) % 1 + 1) % 1 * 48, i = Math.floor(q); return lerp(T[i % 48], T[(i + 1) % 48], q - i); };
  function setIsles(x) { isles = x; rims = (x?.templates || []).map((t) => { try { return rimTable(t.geo); } catch { return null; } }); }
  /** Fills `out` (emptied first). x, y, z are island local (before the island's own scale); sc already undoes the island's scale, so a tree is a tree on every island. */
  function scatter(seed, isle, out = []) {
    out.length = 0;
    const S = isle.sc || 1, inv = 1 / S, R = mulberry32((seed ^ Math.imul(Math.round((isle.d || 0) * 10), 2654435761) ^ Math.imul(Math.round((isle.tx || 0) * 10) + 7, 40503) ^ ((isle.t || 0) * 97)) >>> 0), rot = isle.rot || 0, c = Math.cos(rot), s = Math.sin(rot), pond = pondOf(isle.t), big = clamp((S - 0.7) / 1.9, 0, 1), side = Math.sign(isle.tx || 0.01), taken = [];
    // a = direction as the rider sees it: 0 = away, PI = towards the rider, side * PI/2 = away from the lane
    const spot = (a, r) => { const wx = Math.sin(a) * r, wz = -Math.cos(a) * r; return [wx * c - wz * s, wx * s + wz * c]; };
    const free = (x, z, r) => { if (pond && Math.hypot(x - pond.x, z - pond.z) < pond.r + r) return false; for (const q of taken) if (Math.hypot(x - q[0], z - q[1]) < (r + q[2]) * 0.8) return false; return true; };
    const put = (name, x, z, sc, r = 0, shade = 0, yaw = R() * TAU, y = 0) => { out.push({ name, x, y, z, rot: yaw, sc: sc * inv }); if (r) taken.push([x, z, r]); if (shade) out.push({ name: 'shade', x, y: 0.12 * inv, z, rot: 0, sc: shade * sc * inv }); };
    const place = (name, a, r0, r1, sc, r, shade, yaw) => { for (let k = 0; k < 5; k++) { const [x, z] = spot(a + (R() - 0.5) * 0.5 * (k + 0.4), lerp(r0, r1, R()) * R0); if (free(x, z, r * inv)) { put(name, x, z, sc, r * inv, shade, yaw); return true; } } return false; };
    if (pond) { // pond, stream and fall. The water leaves over the nearest rim that the rider can see.
      out.push({ name: 'pond', x: pond.x, y: pond.y || 0, z: pond.z, rot: 0, sc: pond.r }); const F = isles?.templates?.[isle.t]?.falls || (pond.fx ? { x: pond.fx, z: pond.fz } : null); let best = 9e9, bx = 0, bz = 0, ba = 0;
      if (F) { bx = F.x * 0.985; bz = F.z * 0.985; ba = Math.atan2(bx - pond.x, bz - pond.z); } else for (let k = 0; k < 24; k++) { const a = k / 24 * TAU, rr = rimOf(isle.t, a) * 0.985, x = Math.cos(a) * rr, z = Math.sin(a) * rr, wz = -x * s + z * c, d = Math.hypot(x - pond.x, z - pond.z) - 0.42 * wz; if (d < best) { best = d; bx = x; bz = z; ba = Math.atan2(x - pond.x, z - pond.z); } }
      const f = clamp((Math.hypot(bx - pond.x, bz - pond.z) + pond.r * 0.1) / LEAD, Math.min(1.5, 1.2 * inv), 1.6); out.push({ name: 'fall', x: bx, y: (pond.y || 0) * 0.4, z: bz, rot: ba, sc: f }); for (let k = 0; k <= 4; k++) taken.push([lerp(pond.x, bx, k / 4), lerp(pond.z, bz, k / 4), 2.4 * f]);
    }
    if (R() < (isle.tall ? 0.6 : 0.2 + 0.3 * big)) place('ruin', side * (0.5 + R() * 1.0), 0.55, 0.64, 0.75 + 0.35 * big, 3.0, 3.6, -rot + (R() - 0.5) * 0.5);
    // trees in one or two groves behind and outside, never between the rider and the herd
    const mix = R(), main = mix < 0.42 ? 'pine' : mix < 0.74 ? 'poplar' : 'blossom', nT = Math.round(2 + 2.2 * S * (0.6 + 0.6 * R())), g0 = side * (0.15 + R() * 0.8), g1 = g0 + side * (1.2 + R() * 0.8);
    for (let k = 0; k < nT; k++) { const a = (k % 3 === 2 ? g1 : g0) + (R() - 0.5) * 1.1, n = R() < 0.72 ? main : R() < 0.5 ? 'blossom' : 'pine'; place(n, a, 0.52, 0.72, (0.8 + R() * 0.5) * (0.9 + 0.5 * big), n === 'poplar' ? 1.2 : 2.4, n === 'poplar' ? 1.7 : 3.2); }
    for (let k = 0, n = Math.round(2 + 2.2 * S); k < n; k++) place('bush', k & 1 ? g0 + (R() - 0.5) * 2 : R() * TAU, 0.5, 0.78, 0.9 + R() * 0.8, 1.2, 1.7);
    for (let k = 0, n = Math.round(1 + 1.1 * S * R()); k < n; k++) place('rock', R() * TAU, 0.55, 0.78, 0.7 + R() * 0.8, 1.4, 2.1);
    if (R() < 0.6) for (let k = 0, a = R() * TAU, n = 1 + Math.round(R() * 1.5 * S); k < n; k++) place('mushroom', a + k * 0.35, 0.5, 0.74, 0.9 + R() * 0.8, 1.2, 1.3);
    for (let k = 0, n = Math.round(4 + 4.5 * S); k < n; k++) { const a = Math.PI + (R() - 0.5) * 5.2, [x, z] = spot(a, lerp(0.47, 0.78, Math.sqrt(R())) * R0); if (free(x, z, 0.3 * inv)) put('grass', x, z, 0.95 + R() * 0.7, 0, 0); }
    return out;
  }
  return { scatter, setIsles };
}

/* ---------- module ---------- */
function leafTexture(ctx) { // hunt mode already holds this picture: share it
  let t = null; ctx.scene?.traverse?.((o) => { t = t || o.material?.userData?.iUni?.iLeaf?.value || null; }); if (t) return t;
  const m = leafData(); t = new THREE.DataTexture(m[0].data, m[0].width, m[0].height, THREE.RGBAFormat); t.mipmaps = m; t.generateMipmaps = false; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 2; t.needsUpdate = true; return t;
}
export async function buildDeco(ctx, pause = async () => {}) {
  const flow = { value: 0 }, items = {}, wind = isleUniforms(ctx).iScroll; let lastScroll = -1;
  const mat = decoMaterial(ctx, leafTexture(ctx)); await pause(); const wat = waterMaterial(ctx, flow);
  const add = (name, geo, light, material = mat) => { items[name] = { geo, light, material, tris: geo.index.count / 3, trisLight: light.index.count / 3, water: material === wat }; };
  const trees = treeGeos(); await pause();
  ['pine', 'blossom', 'poplar'].forEach((n, i) => add(n, ...treePair(trees[i]))); await pause();
  add('arch', archGeo(0), archGeo(1)); await pause(); // names: flyworld.js finds the arch by /arch/ and small things by /grass|mushroom|bush/
  add('ruin', ruinGeo(0), ruinGeo(1)); add('rock', rockGeo(0), rockGeo(1)); add('bush', bushGeo(0), bushGeo(1)); await pause();
  add('grass', grassGeo(0), grassGeo(1)); add('mushroom', mushGeo(0), mushGeo(1));
  const shade = shadeGeo(); add('shade', shade, shade, wat); add('pond', pondGeo(0), pondGeo(1), wat); add('fall', fallGeo(0), fallGeo(1), wat); // this order = draw order
  const { scatter, setIsles } = makeScatter();
  let ordered = false; // the cloud sea is drawn at order 0 and hides anything without depth: water must come after it, whoever made the meshes
  const order = () => { ctx.scene.traverse((o) => { if (o.isInstancedMesh && o.material === wat) { o.renderOrder = o.name.startsWith('shade') ? 4 : o.name.startsWith('pond') ? 4.5 : 5; ordered = true; } }); };
  return {
    items, scatter, setIsles, falls: items.fall, materials: [mat, wat],
    update(dt) { if (!ordered) order(); flow.value = (flow.value + dt) % 300; if (wind.value === lastScroll) updateWind(ctx, dt); lastScroll = wind.value; }, // someone else already moves the wind: leave it
    dispose() { for (const k in items) { items[k].geo.dispose(); items[k].light.dispose(); } mat.dispose(); wat.dispose(); },
  };
}

// Redrock Reach: the big still props (cap rocks, balanced rocks, fallen slabs, boulders, bone-white wood) and the plants.
// Runs in the page and in workers: no DOM. Same shapes on every call (seeded).
import * as THREE from '../../vendor/three.module.js';
import { TAU, clamp, lerp, smooth, mulberry32, noise2, fbm2, K, ISLANDS, TARGET_SPOTS, HOMES, groundY, nextStation } from '../layout.js';
import { BUTTES, TABLES, LIP, gorgeD } from './redrock.js';

/* ================================================================ triangle soup with colour and bend */
class Mesh {
  constructor() { this.p = []; this.n = []; this.c = []; this.b = []; }
  get tris() { return this.p.length / 9; }
  // one flat triangle; ca.. colours per corner, b bend per corner, na.. optional normals (else the face normal)
  tri(a, b, c, ca, cb = ca, cc = ca, ba = 0, bb = ba, bc = ba, na, nb, nc) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l;
    const f = [x, y, z];
    this.p.push(...a, ...b, ...c); this.n.push(...(na || f), ...(nb || f), ...(nc || f)); this.c.push(...ca, ...cb, ...cc); this.b.push(ba, bb, bc);
  }
  build(bend) {
    const g = new THREE.BufferGeometry(), n = this.p.length / 3;
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    if (bend) g.setAttribute('aBend', new THREE.Float32BufferAttribute(this.b, 1));
    const idx = new (n > 65535 ? Uint32Array : Uint16Array)(n); for (let i = 0; i < n; i++) idx[i] = i;
    g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeBoundingSphere(); g.computeBoundingBox(); return g;
  }
}
const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const mul3 = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** tube through pts with radius per point, `sides` faces, smooth normals; col(i, side) colour, bend(i). Closed at the far end with a point. */
function tube(M, pts, radii, sides, col, bend = () => 0, cap = 0.8) {
  const rings = [];
  for (let i = 0; i < pts.length; i++) {
    const d = norm([0, 1, 2].map((k) => pts[Math.min(pts.length - 1, i + 1)][k] - pts[Math.max(0, i - 1)][k]));
    const u = norm(cross(Math.abs(d[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0], d)), v = cross(d, u), ring = [];
    for (let s = 0; s < sides; s++) { const a = s / sides * TAU, n = add(mul3(u, Math.cos(a)), mul3(v, Math.sin(a))); ring.push({ p: add(pts[i], mul3(n, radii[i])), n }); }
    ring.d = d; rings.push(ring);
  }
  for (let i = 0; i + 1 < rings.length; i++) for (let s = 0; s < sides; s++) {
    const t = (s + 1) % sides, a = rings[i][s], b = rings[i][t], c = rings[i + 1][s], d = rings[i + 1][t];
    M.tri(a.p, b.p, d.p, col(i, s), col(i, t), col(i + 1, t), bend(i), bend(i), bend(i + 1), a.n, b.n, d.n);
    M.tri(a.p, d.p, c.p, col(i, s), col(i + 1, t), col(i + 1, s), bend(i), bend(i + 1), bend(i + 1), a.n, d.n, c.n);
  }
  const last = pts.length - 1, top = rings[last], tip = add(pts[last], mul3(top.d, radii[last] * cap));
  for (let s = 0; s < sides; s++) { const t = (s + 1) % sides; M.tri(top[s].p, top[t].p, tip, col(last, s), col(last, t), col(last, s), bend(last), bend(last), bend(last), top[s].n, top[t].n, top.d); }
}

/* ================================================================ rock */
const RED = [0.36, 0.105, 0.045], ORANGE = [0.55, 0.23, 0.085], PALE = [0.66, 0.39, 0.2], DEEP = [0.15, 0.048, 0.042], BONE = [0.66, 0.6, 0.48];
// the layers: the same height has the same colour on every rock, as on the cliffs: mostly dark red, thin pale beds
function strata(y) {
  const v = noise2(y * 1.35 + 4.2, 3.7) + 0.5 * noise2(y * 3.1, 9.1);
  return v > 0.5 ? PALE : v > 0.2 ? ORANGE : v < -0.25 ? DEEP : RED;
}
const shade = (col, ny, k) => mul3(col, (ny < 0 ? 0.62 + 0.24 * ny : 0.62 + 0.26 * ny) * k);
const BED = 1.05; // height of one painted bed, metres
/** a rock face, cut along the bed planes so every face carries hard bands; low: the foot of the rock, darker there */
function face(M, a, b, c, tint, low) {
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
  const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, len = Math.hypot(x, y, z) || 1, ny = y / len;
  const facet = tint * (0.8 + 0.4 * Math.abs(noise2(a[0] * 2.3 + c[2], b[1] * 3.1 + a[2] * 1.7))); // no two facets alike
  const paint = (p, band) => mul3(shade(ny > 0.7 ? mix3(band, ORANGE, 0.12) : band, ny, facet * 0.82), lerp(0.55, 1, clamp((p[1] - low) / 1.1, 0, 1)));
  const emit = (poly, mid) => { const band = strata(mid); for (let i = 1; i + 1 < poly.length; i++) M.tri(poly[0], poly[i], poly[i + 1], paint(poly[0], band), paint(poly[i], band), paint(poly[i + 1], band)); };
  const y0 = Math.min(a[1], b[1], c[1]), y1 = Math.max(a[1], b[1], c[1]);
  if (len < 5 || y1 - y0 < BED * 0.8 || ny > 0.8) { emit([a, b, c], (a[1] + b[1] + c[1]) / 3); return; } // small or flat: one bed
  let rest = [a, b, c], from = y0;
  for (let h = (Math.floor(y0 / BED) + 1) * BED; h < y1 - 0.12; h += BED) {
    if (h < y0 + 0.12) continue;
    const under = [], over = [];
    for (let i = 0; i < rest.length; i++) {
      const p = rest[i], q = rest[(i + 1) % rest.length];
      (p[1] <= h ? under : over).push(p);
      if ((p[1] - h) * (q[1] - h) < 0) { const t = (h - p[1]) / (q[1] - p[1]), m = [lerp(p[0], q[0], t), h, lerp(p[2], q[2], t)]; under.push(m); over.push(m); }
    }
    if (under.length > 2) emit(under, (from + h) / 2);
    rest = over; from = h;
  }
  if (rest.length > 2) emit(rest, (from + y1) / 2);
}
const ICO = [0, 1].map((d) => new THREE.IcosahedronGeometry(1, d).attributes.position.array);
/** lumpy faceted boulder; sx sy sz half sizes, centre p */
function boulder(M, p, sx, sy, sz, R, detail = 1, jag = 1) {
  const src = ICO[detail], k = R() * 50, yaw = R() * TAU, co = Math.cos(yaw), si = Math.sin(yaw), tint = 0.85 + 0.3 * R();
  const v = (i) => {
    const x = src[i], y = src[i + 1], z = src[i + 2], w = 1 + 0.34 * jag * noise2(x * 1.9 + k, z * 1.9 + y * 1.3) + 0.14 * jag * noise2(y * 4 + k, x * 4 - z * 3);
    const qx = clamp(x * w * 1.25, -1, 1) * sx, qy = clamp(y * w * 1.3, -0.85, 0.95) * sy, qz = clamp(z * w * 1.25, -1, 1) * sz; // clamped: blocky, bedded rock
    return [p[0] + qx * co - qz * si, p[1] + qy, p[2] + qx * si + qz * co];
  };
  for (let i = 0; i < src.length; i += 9) face(M, v(i), v(i + 3), v(i + 6), tint, p[1] - sy * 0.7);
}
/** flat irregular slab: stacked outlines [y, radius factor] from top to bottom, tilted by (tx, tz) metres per metre */
function slab(M, p, rx, rz, layers, n, R, tx = 0, tz = 0, yaw = R() * TAU) {
  const k = R() * 40, co = Math.cos(yaw), si = Math.sin(yaw), tint = 0.9 + 0.2 * R();
  const rings = layers.map(([y, f], j) => {
    const out = [];
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU, w = f * (1 + 0.24 * noise2(Math.cos(a) * 2.2 + k, Math.sin(a) * 2.2) + 0.09 * noise2(i * 1.7 + j * 3.1, k));
      const x = Math.cos(a) * rx * w, z = Math.sin(a) * rz * w, qx = x * co - z * si, qz = x * si + z * co;
      out.push([p[0] + qx, p[1] + y + qx * tx + qz * tz, p[2] + qz]);
    }
    return out;
  });
  const mid = (j) => [p[0], p[1] + layers[j][0] + (j ? 0 : 0.12), p[2]], end = rings.length - 1;
  for (let i = 0; i < n; i++) {
    const t = (i + 1) % n;
    const low = p[1] + layers[end][0];
    face(M, mid(0), rings[0][t], rings[0][i], tint, low);
    for (let j = 0; j < end; j++) { face(M, rings[j][i], rings[j][t], rings[j + 1][t], tint, low); face(M, rings[j][i], rings[j + 1][t], rings[j + 1][i], tint, low); }
    face(M, mid(end), rings[end][i], rings[end][t], tint, low);
  }
}

/* ================================================================ props */
export function props() {
  const M = new Mesh(), R = mulberry32(4021);
  const g = (x, z) => groundY(x * K, z * K);
  // places a big thing may not take: spots, beacons, rings, herd ground and the open lines from each spot
  const lines = [];
  ISLANDS.forEach((I, st) => {
    const S = I.station, B = ISLANDS[nextStation(st)].beacon;
    for (const t of TARGET_SPOTS[st]) lines.push([S.x, S.z, t.x, t.z, 1.8]);
    lines.push([S.x, S.z, B.x, B.z, 3], [S.x, S.z, S.x, S.z - Math.cos(S.yaw) * 50, 4]);
  });
  const free = (x, z, r) => {
    x *= K; z *= K;
    for (const I of ISLANDS) if (Math.hypot(x - I.station.x, z - I.station.z) < 5 + r || Math.hypot(x - I.beacon.x, z - I.beacon.z) < 4 + r) return false;
    for (const list of TARGET_SPOTS) for (const t of list) if (Math.hypot(x - t.x, z - t.z) < 2 + r) return false;
    for (const h of HOMES) for (const m of h.marks) if (Math.hypot(x - m[0], z - m[1]) < m[2] + r) return false;
    for (const [ax, az, bx, bz, w] of lines) { const dx = bx - ax, dz = bz - az, k = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1); if (Math.hypot(x - ax - dx * k, z - az - dz * k) < w + r) return false; }
    return true;
  };
  const rock = (x, z, sx, sy, sz, detail = 1, sink = 0.35) => { const y = g(x, z); if (y !== null) boulder(M, [x * K, y + sy * (1 - sink) - sy * 0.2, z * K], sx, sy, sz, R, detail); };

  // ---- cap rock: a hard overhanging bed on every butte and table rock, the shapes you read from far away
  BUTTES.forEach(([x, z, r], i) => {
    const y = g(x, z); if (y === null) return;
    slab(M, [x * K, y - 0.2, z * K], r * 0.8 * K, r * 0.74 * K, [[1.1, 0.55], [0.5, 0.82], [-0.1, 0.98], [-1.7, 0.92], [-3.4, 0.86]], 18, R);
    if (i % 2 === 0) slab(M, [(x + r * 0.15) * K, y + 1.4, (z - r * 0.1) * K], r * 0.36 * K, r * 0.3 * K, [[1.3, 0.6], [0.7, 1], [-0.9, 0.9]], 11, R); // a second, smaller crown
    for (let j = 0; j < 7; j++) { // fallen blocks round the foot
      const a = R() * TAU, d = r * (1.2 + 0.35 * R()), s = 0.8 + R() * R() * 2.2;
      if (free(x + Math.cos(a) * d, z + Math.sin(a) * d, s)) rock(x + Math.cos(a) * d, z + Math.sin(a) * d, s, s * 0.75, s * 0.9, s > 1.8 ? 1 : 0);
    }
  });
  for (const [x, z, r] of TABLES) { // the lip stays under the flat top, where rings stand
    const y = g(x, z); if (y === null) continue;
    slab(M, [x * K, y, z * K], r * 1.06 * K, r * 1.0 * K, [[-0.08, 0.86], [-0.3, 1.06], [-1.1, 1.0], [-1.5, 0.82], [-2.6, 0.8]], 18, R);
  }
  { // the big table rock: a kerb of bedded stones along the front lip (the banded edge in the picture), loose ones down both sides, ledges behind
    for (let x = 38.4; x <= 57.8;) { // uneven lengths and heights, so it is a broken rock edge and not a fence
      const rx = 0.8 + R() * R() * 1.9, z = -70 + (LIP + 0.1 + (R() - 0.5) * 0.9) / K, y = g(48, -70 + 4.8 / K), top = R() * R() * 0.42 - 0.06;
      slab(M, [(x + rx * 0.6) * K, y + top, z * K], rx, 0.55 + R() * 0.55, [[0.1, 0.82], [-0.05, 1], [-0.45, 0.93], [-0.6, 1.08], [-1.7, 0.9], [-3.2, 0.7]], 9, R, (R() - 0.5) * 0.16, (R() - 0.5) * 0.16, (R() - 0.5) * 0.5);
      x += rx * 1.45;
    }
    for (const side of [-1, 1]) for (let z = -78; z <= -66; z += 2.6) rock(48 + side * (9.2 + R() * 0.5), z, 0.5 + R() * 0.6, 0.45 + R() * 0.3, 0.8 + R() * 0.6, 0, 0.3);
    for (const [x, z, rx, rz] of [[40, -84, 4, 3], [55, -84.5, 4.5, 3]]) slab(M, [x * K, 7.6, z * K], rx * K, rz * K, [[0.5, 0.75], [0.15, 1], [-0.8, 0.92], [-1.3, 0.7], [-2.8, 0.62]], 10, R, 0, 0, 0);
  }

  // ---- balanced rocks: a thin waisted pillar with a heavy head
  for (const [x, z, h, s] of [[22, 58, 5.5, 2.2], [-82, 44, 7, 2.8], [76, -52, 6, 2.4], [-24, -74, 8, 3], [38, 70, 4.2, 1.7], [-21, 47, 2.6, 1.1], [92, 12, 6.5, 2.5], [-96, -40, 7.5, 3]]) {
    const y = g(x, z); if (y === null) continue;
    const X = x * K, Z = z * K;
    let at = y - 0.4; // a leaning stack of broken beds: thick foot, thin waist, a heavy lopsided block on top
    [[0.3, 0.85], [0.18, 0.56], [0.2, 0.66], [0.14, 0.4], [0.18, 0.32]].forEach(([t, w], i) => {
      const th = t * h, ox = noise2(i * 3.1, x) * 0.28 * s, oz = noise2(i * 2.3, z) * 0.28 * s;
      slab(M, [X + ox, at, Z + oz], w * s, w * s * 0.85, [[th * 1.04, 0.8], [th * 0.7, 1.08], [0, 0.9]], 7, R, (R() - 0.5) * 0.12, (R() - 0.5) * 0.12);
      at += th;
    });
    slab(M, [X + 0.3 * s, at, Z - 0.1 * s], s * 1.15, s * 0.78, [[s * 0.95, 0.5], [s * 0.72, 0.95], [s * 0.22, 1.05], [-0.1, 0.45]], 8, R, (R() - 0.5) * 0.25, (R() - 0.5) * 0.25);
    boulder(M, [X - 0.5 * s, at + s * 0.85, Z + 0.2 * s], s * 0.55, s * 0.45, s * 0.55, R, 0, 1.6);
    for (let j = 0; j < 3; j++) { const a = R() * TAU; rock(x + Math.cos(a) * s * 1.3, z + Math.sin(a) * s * 1.3, s * 0.35, s * 0.28, s * 0.3, 0); }
  }

  // ---- the gorge lip: ledge stones that hang over the drop, and boulders far down by the water
  for (let z = 96; z > -104; z -= 6.5) {
    for (const side of [-1, 1]) {
      // walk out from the middle line to the lip on this side
      let cx = 0, best = 1e9; for (let x = -24; x <= 22; x += 1) { const d = gorgeD(x, z); if (d < best) { best = d; cx = x; } }
      const zz = z + (R() - 0.5) * 4; let x = cx; while (gorgeD(x, zz) < 12.2 + R() * 0.8 && Math.abs(x - cx) < 30) x += side * 0.5;
      const y = g(x, zz); if (y === null || R() < 0.2) continue;
      const s = 0.8 + R() * 1.7;
      if (free(x, zz, s * 0.7)) slab(M, [x * K, y, zz * K], s * 1.1, s * 0.85, [[0.22 + R() * 0.25, 0.7], [0.08, 1], [-0.5, 0.95], [-1.1, 0.55]], 8, R);
      if (R() < 0.55) rock(cx + side * (3.5 + R() * 1.5), zz + R() * 3, 0.7 + R() * 1.3, 0.6 + R(), 0.7 + R(), 0);
    }
  }

  // ---- fallen slabs at the arch feet and by the spots; loose boulders over the land
  for (const [fx, fz] of [[-38, 20], [12, 18], [-49, -37], [-75, -23], [58, 26], [76, 10]]) {
    for (let j = 0; j < 5; j++) {
      const a = R() * TAU, d = 3 + R() * 5, x = fx + Math.cos(a) * d, z = fz + Math.sin(a) * d, s = 0.7 + R() * 1.5;
      if (!free(x, z, s)) continue;
      const y = g(x, z); if (y === null) continue;
      if (j < 2) slab(M, [x * K, y + 0.35, z * K], s * 1.6, s, [[0.3, 0.85], [0.1, 1], [-0.5, 0.9]], 8, R, (R() - 0.5) * 0.45, (R() - 0.5) * 0.45);
      else rock(x, z, s * 0.8, s * 0.6, s * 0.7, 0);
    }
  }
  // foreground stones: low, just inside the edge of each first view
  for (const [x, z, s] of [[-22.3, 68, 0.95], [-21.6, 65.5, 0.55], [-22.5, 58, 0.75], [-34.5, 68, 0.45], [-66.5, -48, 1.1], [-65.4, -46.6, 0.5], [-53.6, -47, 0.65]]) rock(x, z, s, s * 0.72, s * 0.85, 1, 0.25);
  for (let i = 0, n = 0; i < 700 && n < 18 && M.tris < 15000; i++) {
    const a = R() * TAU, d = Math.sqrt(R()) * 108, x = Math.cos(a) * d, z = Math.sin(a) * d, s = 0.3 + R() ** 3 * 1.6;
    if (gorgeD(x, z) < 14 || !free(x, z, s + 1) || fbm2(x * 0.05, z * 0.05, 2) < -0.05) continue;
    rock(x, z, s, s * (0.55 + 0.3 * R()), s * (0.7 + 0.4 * R()), 0); n++;
  }

  // ---- bone-white dead wood: bare twisted trees and fallen trunks
  const bone = (k) => mul3(BONE, k);
  const limb = (from, dir, len, rad, depth) => {
    const pts = [from]; let p = from, d = dir;
    for (let i = 1; i <= 3; i++) { d = norm([d[0] + (R() - 0.5) * 0.7, d[1] + (R() - 0.4) * 0.5, d[2] + (R() - 0.5) * 0.7]); p = add(p, mul3(d, len / 3)); pts.push(p); }
    tube(M, pts, [rad, rad * 0.75, rad * 0.55, rad * 0.3], depth > 1 ? 6 : 4, (i, s) => bone(0.72 + 0.12 * i + (s % 2) * 0.1), () => 0, 1.6);
    if (depth > 0) for (let j = 0; j < 2; j++) limb(pts[1 + j], norm([d[0] + (R() - 0.5) * 1.8, 0.35 + R() * 0.6, d[2] + (R() - 0.5) * 1.8]), len * 0.65, rad * 0.5, depth - 1);
  };
  for (const [x, z, h] of [[-23.5, 62, 2.6], [-69, -44, 2.8], [-58, 36, 3.4], [22, 38, 3.8], [70, -34, 3], [-84, -52, 3.6]]) {
    const y = g(x, z); if (y === null) continue;
    limb([x * K, y - 0.2, z * K], [(R() - 0.5) * 0.5, 1, (R() - 0.5) * 0.5], h, h * 0.085, 2);
  }
  for (const [x, z] of [[-22, 72], [-70, -50], [30, -50], [-30, 30]]) {
    const y = g(x, z); if (y === null) continue;
    limb([x * K, y + 0.18, z * K], norm([R() - 0.5, 0.04, R() - 0.5]), 2.6, 0.22, 1);
  }
  return M.build(false);
}

/* ================================================================ plants */
const GREEN = [0.055, 0.135, 0.06], LIME = [0.17, 0.27, 0.08], BARK = [0.085, 0.045, 0.032], LEAF = [0.075, 0.115, 0.03], SUNLEAF = [0.27, 0.25, 0.055];

function column(lite) { // tall cactus with arms
  const M = new Mesh(), sides = lite ? 5 : 9, col = (h) => (i, s) => mix3(GREEN, LIME, (s % 2 ? 0.75 : 0.05) * (0.6 + 0.4 * h));
  const bend = (y) => clamp(y / 6, 0, 1) * 0.5;
  const t = lite ? [[0, 0, 0], [0, 3, 0], [0, 5.6, 0]] : [[0, -0.1, 0], [0, 0.5, 0], [0, 2.2, 0], [0, 4, 0], [0, 5.3, 0], [0, 5.75, 0]];
  tube(M, t, lite ? [0.36, 0.4, 0.3] : [0.3, 0.38, 0.4, 0.37, 0.32, 0.2], sides, col(1), (i) => bend(t[i][1]), 1.1);
  for (const [dir, y0, out, up, r] of [[1, 2.1, 1.05, 2.1, 0.23], [-1, 3, 0.9, 1.5, 0.2]]) {
    const p = lite ? [[0, y0, 0], [dir * out, y0 + 0.35, 0.1 * dir], [dir * out, y0 + up, 0.1 * dir]]
      : [[0, y0, 0], [dir * out * 0.65, y0 + 0.02, 0.05 * dir], [dir * out, y0 + 0.4, 0.1 * dir], [dir * out * 1.03, y0 + up * 0.7, 0.1 * dir], [dir * out * 1.03, y0 + up, 0.1 * dir]];
    tube(M, p, p.map((_, i) => r * (i === p.length - 1 ? 0.75 : 1)), lite ? 4 : 7, col(0.8), (i) => bend(p[i][1]), 1.1);
  }
  return M.build(true);
}
/** one flat paddle of a pear cactus: a lens seen from both sides */
function paddle(M, base, up, side, w, h, n, c, bend) {
  const nrm = norm(cross(up, side)), mid = add(base, mul3(up, h * 0.52)), front = add(mid, mul3(nrm, w * 0.2)), back = add(mid, mul3(nrm, -w * 0.2)), ring = [];
  for (let i = 0; i < n; i++) { const a = i / n * TAU; ring.push(add(mid, add(mul3(side, Math.sin(a) * w * 0.5), mul3(up, -Math.cos(a) * h * 0.52)))); }
  for (let i = 0; i < n; i++) { const a = ring[i], b = ring[(i + 1) % n]; M.tri(a, b, front, c, c, mul3(c, 1.35), bend); M.tri(b, a, back, mul3(c, 0.75), mul3(c, 0.75), mul3(c, 1.1), bend); }
}
function pear(lite) {
  const M = new Mesh(), R = mulberry32(88);
  const pads = [[0, 0, 0, 0.1, 0.2], [0.3, 0.02, 0.15, -0.7, 2.1], [-0.3, 0, -0.1, 0.75, 1], [0.05, 0.52, 0.02, -0.35, 1.4], [-0.55, 0.42, -0.15, 0.55, 0.4], [0.62, 0.38, 0.28, -0.6, 2.6]];
  pads.slice(0, lite ? 3 : 6).forEach(([x, y, z, lean, yaw], i) => {
    const up = norm([Math.sin(lean) * Math.cos(yaw), Math.cos(lean), Math.sin(lean) * Math.sin(yaw)]), side = norm(cross(up, [Math.sin(yaw), 0, -Math.cos(yaw)]));
    paddle(M, [x, y, z], up, side, lite ? 0.75 : 0.62, lite ? 0.9 : 0.72, lite ? 5 : 8, mix3(GREEN, LIME, R() * 0.8), y * 0.3);
    if (!lite && i > 2) { const t = add([x, y, z], mul3(up, 0.74)); for (let s = 0; s < 3; s++) { const a = s * 2.1, q = (k) => add(t, [Math.cos(a + k) * 0.08, 0, Math.sin(a + k) * 0.08]); M.tri(q(0), add(t, [0, 0.15, 0]), q(2.1), [0.55, 0.035, 0.12], [0.75, 0.09, 0.2], [0.55, 0.035, 0.12], 0.3); } }
  });
  return M.build(true);
}
function barrel(lite) {
  const M = new Mesh(), sides = lite ? 6 : 10;
  const pts = lite ? [[0, -0.05, 0], [0, 0.34, 0], [0, 0.66, 0]] : [[0, -0.05, 0], [0, 0.16, 0], [0, 0.4, 0], [0, 0.62, 0], [0, 0.73, 0]];
  tube(M, pts, lite ? [0.28, 0.42, 0.2] : [0.26, 0.4, 0.42, 0.29, 0.13], sides, (i, s) => (s % 2 ? mix3(LIME, [0.45, 0.33, 0.1], 0.35) : GREEN), () => 0, 0.4);
  if (!lite) for (let s = 0; s < 6; s++) { const a = s / 6 * TAU, q = (k, r, y) => [Math.cos(a + k) * r, y, Math.sin(a + k) * r]; M.tri(q(0, 0.05, 0.75), q(0.45, 0.2, 0.82), q(0.9, 0.05, 0.75), [0.85, 0.36, 0.03], [0.95, 0.66, 0.08], [0.85, 0.36, 0.03], 0.1); }
  return M.build(true);
}
function tree(lite) { // gnarled, flat topped dry tree
  const M = new Mesh(), R = mulberry32(19);
  const bark = (i, s) => mul3(BARK, 0.85 + (s % 2) * 0.5 + i * 0.07);
  const trunk = [[0, -0.15, 0], [0.18, 0.7, 0.05], [-0.12, 1.45, 0.12], [0.1, 2.15, -0.05], [0.28, 2.6, -0.1]];
  tube(M, lite ? [trunk[0], trunk[2], trunk[4]] : trunk, lite ? [0.34, 0.2, 0.12] : [0.4, 0.25, 0.2, 0.17, 0.11], lite ? 4 : 7, bark, (i) => i * 0.04);
  const clumps = lite ? [[-1.3, 3.25, 0.3, 1.5], [1.35, 3.45, -0.4, 1.55], [0.1, 3.75, 0.2, 1.4]]
    : [[-1.7, 3.15, 0.35, 1.05], [-0.8, 3.55, -0.7, 1.1], [0.25, 3.8, 0.15, 1.2], [1.35, 3.5, -0.5, 1.1], [1.9, 3.15, 0.45, 0.9], [0.55, 3.35, 1.1, 0.95], [-0.7, 3.3, 1.0, 0.85], [0.3, 3.3, -1.3, 0.85]];
  if (!lite) for (const [f, c] of [[2, 0], [3, 3], [2, 5], [3, 7], [1, 4]]) {
    const [x, y, z] = clumps[c], a = trunk[f], m = [lerp(a[0], x, 0.55) + (R() - 0.5) * 0.4, lerp(a[1], y, 0.45), lerp(a[2], z, 0.55) + (R() - 0.5) * 0.4];
    tube(M, [a, m, [x * 0.92, y - 0.1, z * 0.92]], [0.13, 0.085, 0.04], 4, bark, (i) => i * 0.2);
  }
  const src = lite ? new THREE.OctahedronGeometry(1, 0).attributes.position.array : ICO[0];
  for (const [x, y, z, r] of clumps) {
    const k = R() * 30, v = (i) => { const w = 1 + 0.4 * noise2(src[i] * 2 + k, src[i + 2] * 2 + src[i + 1]); return [x + src[i] * r * w, y + src[i + 1] * r * 0.36 * w, z + src[i + 2] * r * w]; };
    const nrm = (i) => norm([src[i], src[i + 1] * 1.6 + 0.35, src[i + 2]]);
    for (let i = 0; i < src.length; i += 9) {
      const c = (j) => mix3(LEAF, SUNLEAF, clamp(src[j + 1] * 0.8 + 0.3 + (R() - 0.5) * 0.3, 0, 1));
      M.tri(v(i), v(i + 3), v(i + 6), c(i), c(i + 3), c(i + 6), 0.45, 0.45, 0.45, nrm(i), nrm(i + 3), nrm(i + 6));
    }
  }
  return M.build(true);
}
const UP = [0, 1, 0];
/** a bent blade: two triangles up to the knee, one to the tip */
function blade(M, a, out, h, lean, w, c0, c1, one) {
  const sx = -out[2] * w, sz = out[0] * w, at = (t, s) => [a[0] + out[0] * lean * t * t + sx * s, a[1] + h * (t - 0.25 * t * t), a[2] + out[2] * lean * t * t + sz * s];
  const n = norm([out[0] * 0.3, 1, out[2] * 0.3]);
  if (one) { M.tri(at(0, -1), at(0, 1), at(1, 0), c0, c0, c1, 0, 0, 1, n, n, n); return; }
  const m = mix3(c0, c1, 0.5);
  M.tri(at(0, -1), at(0, 1), at(0.55, 0.6), c0, c0, m, 0, 0, 0.5, n, n, n);
  M.tri(at(0, -1), at(0.55, 0.6), at(0.55, -0.6), c0, m, m, 0, 0.5, 0.5, n, n, n);
  M.tri(at(0.55, -0.6), at(0.55, 0.6), at(1, 0), m, m, c1, 0.5, 0.5, 1, n, n, n);
}
function tuft(lite) {
  const M = new Mesh(), R = mulberry32(5), n = lite ? 9 : 13;
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + R(), d = Math.sqrt(R()) * 0.2, out = [Math.cos(a), 0, Math.sin(a)];
    blade(M, [out[0] * d, -0.02, out[2] * d], out, 0.45 + R() * 0.4, 0.12 + R() * 0.38, lite ? 0.04 : 0.024, [0.26, 0.15, 0.035], mix3([0.8, 0.55, 0.16], [0.95, 0.76, 0.36], R()), lite || i > 10);
  }
  return M.build(true);
}
function bush(lite) { // tumble bush: a ball of wiry twigs
  const M = new Mesh(), R = mulberry32(61), n = lite ? 18 : 56;
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996, y = 1 - 1.75 * (i + 0.5) / n, q = Math.sqrt(1 - y * y), d = [Math.cos(a) * q, y, Math.sin(a) * q], r = 0.45 + R() * 0.22;
    const tip = [d[0] * r, 0.4 + d[1] * r * 0.8, d[2] * r], mid = [d[2] * 0.2 * (R() - 0.5), 0.25 + R() * 0.25, d[0] * 0.2 * (R() - 0.5)], side = norm(cross(d, UP)), w = lite ? 0.09 : 0.04;
    const c = mix3([0.16, 0.085, 0.04], [0.52, 0.36, 0.15], R()), nn = norm([d[0], d[1] + 0.6, d[2]]);
    M.tri(add(mid, mul3(side, w)), add(mid, mul3(side, -w)), tip, mul3(c, 0.55), mul3(c, 0.55), c, 0.2, 0.2, 0.7, nn, nn, nn);
  }
  return M.build(true);
}
function flower(lite) { // small blooms after rain
  const M = new Mesh(), R = mulberry32(73), n = lite ? 3 : 7, cols = [[0.85, 0.07, 0.3], [0.95, 0.66, 0.05], [0.9, 0.85, 0.75], [0.36, 0.1, 0.7]];
  for (let i = 0; i < n; i++) {
    const a = i * 2.4, d = 0.07 + R() * 0.3, x = Math.cos(a) * d, z = Math.sin(a) * d, h = 0.14 + R() * 0.18, c = cols[i % 5 === 4 ? 2 : i % 3 === 2 ? 1 : 0], r = lite ? 0.085 : 0.065;
    M.tri([x - 0.012, 0, z], [x + 0.012, 0, z], [x, h, z], [0.08, 0.14, 0.04], [0.08, 0.14, 0.04], [0.2, 0.3, 0.08], 0, 0, 0.8, UP, UP, UP);
    for (let p = 0; p < (lite ? 2 : 4); p++) { const b = p / (lite ? 2 : 4) * TAU + a, q = (k, rr) => [x + Math.cos(b + k) * rr, h + rr * 0.35, z + Math.sin(b + k) * rr]; M.tri([x, h, z], q(0.75, r), q(-0.75, r), mul3(c, 0.6), c, c, 0.8, 0.85, 0.85, UP, UP, UP); }
  }
  return M.build(true);
}

// where they like to grow (x, z at land size 1); bigflora keeps them off spots, rings, lines of sight, pools and steep ground
const patch = (x, z, s, k) => clamp(noise2(x * s + k, z * s - k) * 1.6 + 0.5, 0, 1);
const lip = (x, z) => { const d = gorgeD(x, z); return d > 13 && d < 24 ? 1 : 0; };
export const plants = [
  { name: 'column', geo: () => column(false), lite: () => column(true), card: { h: 6.2, w: 3 }, count: 110, near: 45, far: 100, sway: 0.08, shadow: true, scale: [0.6, 1.2], r: 0.45,
    place: (x, z) => (gorgeD(x, z) < 15 ? 0 : 0.7 * patch(x, z, 0.035, 2)) },
  { name: 'tree', geo: () => tree(false), lite: () => tree(true), card: { h: 4.4, w: 5.6 }, count: 55, near: 50, far: 110, sway: 0.22, shadow: true, scale: [0.7, 1.25], r: 0.4,
    place: (x, z) => (lip(x, z) ? 0.8 : 0.45 * patch(x, z, 0.028, 17)) },
  { name: 'pear', geo: () => pear(false), lite: () => pear(true), card: { h: 1.4, w: 1.7 }, count: 190, near: 24, far: 70, sway: 0.06, shadow: true, scale: [0.6, 1.3], r: 0,
    place: (x, z) => 0.8 * patch(x, z, 0.06, 31) },
  { name: 'barrel', geo: () => barrel(false), lite: () => barrel(true), card: { h: 0.9, w: 0.9 }, count: 170, near: 20, far: 55, sway: 0, shadow: false, scale: [0.6, 1.4], r: 0,
    place: (x, z) => (lip(x, z) ? 0.9 : 0.35 * patch(x, z, 0.09, 47)) },
  { name: 'tuft', geo: () => tuft(false), lite: () => tuft(true), card: { h: 0.85, w: 0.9 }, count: 2600, near: 22, far: 60, sway: 0.9, shadow: false, scale: [0.6, 1.25], r: 0,
    place: (x, z) => patch(x, z, 0.055, 5) },
  { name: 'bush', geo: () => bush(false), lite: () => bush(true), card: { h: 1, w: 1.3 }, count: 300, near: 24, far: 65, sway: 0.5, shadow: false, scale: [0.6, 1.3], r: 0,
    place: (x, z) => 0.7 * patch(x, z, 0.04, 71) },
  { name: 'flower', geo: () => flower(false), lite: () => flower(true), card: { h: 0.4, w: 0.8 }, count: 420, near: 16, far: 38, sway: 0.6, shadow: false, scale: [0.8, 1.4], r: 0,
    place: (x, z) => (patch(x, z, 0.08, 91) > 0.75 ? 1 : 0.04) },
];

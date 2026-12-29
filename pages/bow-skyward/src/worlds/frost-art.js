// Frostspine: the still things (spine fins, ice spires, boulders, blue ice ribs, frozen fossils, icicles) and the plants. No DOM: runs in workers too.
import * as THREE from '../../vendor/three.module.js';
import { WORLD, K, ISLANDS, TARGET_SPOTS, HOMES, ARCHES, groundY, mulberry32, smooth, lerp, TAU, fbm2 } from '../layout.js';

const ROCK = [0.075, 0.105, 0.185], ROCK2 = [0.13, 0.16, 0.26], SNOW = [0.8, 0.85, 0.96], ICE = [0.2, 0.47, 0.76], ICE_HI = [0.55, 0.8, 0.95], ICE_LO = [0.045, 0.15, 0.36], BONE = [0.46, 0.4, 0.3], BONE_LO = [0.17, 0.15, 0.14];
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------------- a small mesh writer: flat facets or shared rings, colour per corner ----------------
function writer(withBend) {
  const pos = [], nor = [], col = [], idx = [], bend = [];
  const e1 = V(), e2 = V(), n = V();
  const vert = (p, nn, c, b) => { pos.push(p.x, p.y, p.z); nor.push(nn.x, nn.y, nn.z); col.push(c[0], c[1], c[2]); if (withBend) bend.push(b || 0); return pos.length / 3 - 1; };
  const W = {
    /** one flat triangle; colours per corner (or one), bend per corner */
    tri(a, b, c, ca, cb = ca, cc = ca, ba = 0, bb = ba, bc = ba) {
      e1.subVectors(b, a); e2.subVectors(c, a); n.crossVectors(e1, e2); if (n.lengthSq() < 1e-12) return; n.normalize();
      const i = vert(a, n, ca, ba); vert(b, n, cb, bb); vert(c, n, cc, bc); idx.push(i, i + 1, i + 2);
    },
    quad(a, b, c, d, ca, cb = ca, cc = ca, cd = ca) { W.tri(a, b, c, ca, cb, cc); W.tri(a, c, d, ca, cc, cd); },
    vert, idx,
    geo() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      if (withBend) g.setAttribute('aBend', new THREE.Float32BufferAttribute(bend, 1));
      g.setIndex(idx); g.computeBoundingSphere(); g.computeBoundingBox(); return g;
    },
  };
  return W;
}

// ---------------- shapes ----------------
const ICO = (() => { // icosahedron split once: 80 faces
  const t = (1 + Math.sqrt(5)) / 2, v = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map((p) => V(...p).normalize());
  const f = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  const faces = [];
  for (const [a, b, c] of f) { const A = v[a], B = v[b], C = v[c], ab = A.clone().add(B).normalize(), bc = B.clone().add(C).normalize(), ca = C.clone().add(A).normalize(); faces.push([A, ab, ca], [B, bc, ab], [C, ca, bc], [ab, bc, ca]); }
  return { coarse: f.map((l) => l.map((i) => v[i])), fine: faces };
})();
/** a lumpy rock, snow lying on whatever faces up */
function boulder(W, x, y, z, rx, ry, rz, seed, fine = true, base = ROCK) {
  const cache = new Map(), turn = seed * 2.3;
  const P = (d) => { let p = cache.get(d); if (!p) { const n = 1 + 0.32 * fbm2(d.x * 1.7 + seed * 3.1 + d.y, d.z * 1.7 - seed, 3) + 0.14 * Math.sin(d.x * 9 + seed) * Math.sin(d.z * 7 + d.y * 5); const px = d.x * rx * n, pz = d.z * rz * n; p = V(x + px * Math.cos(turn) - pz * Math.sin(turn), y + d.y * ry * n * (d.y < 0 ? 0.6 : 1), z + px * Math.sin(turn) + pz * Math.cos(turn)); cache.set(d, p); } return p; };
  const n = V(), e = V(), mids = new Map();
  for (const f of fine ? ICO.fine : ICO.coarse) {
    // corners made by the split are new objects per face: share them by value
    const [a, b, c] = f.map((d) => { const k = `${d.x.toFixed(3)},${d.y.toFixed(3)},${d.z.toFixed(3)}`; let q = mids.get(k); if (!q) mids.set(k, (q = d)); return P(q); });
    n.subVectors(b, a).cross(e.subVectors(c, a)).normalize();
    const snow = smooth(0.35, 0.72, n.y), shade = 0.75 + 0.25 * smooth(-0.6, 0.6, n.y), rock = mix(base, ROCK2, smooth(y - ry, y + ry, a.y)).map((v) => v * shade);
    W.tri(a, b, c, mix(rock, SNOW, snow));
  }
}
/** a pointed blade or spike from `from` along `dir`; colours from foot to tip; cap: snow on the upper faces */
function spike(W, from, dir, len, rx, rz, sides, footC, tipC, seed, snow = 0) {
  const r = mulberry32(seed * 7919 + 13), up = dir.clone().normalize(), a = Math.abs(up.y) < 0.9 ? V(0, 1, 0).cross(up).normalize() : V(1, 0, 0).cross(up).normalize(), b = up.clone().cross(a);
  const ring = (t, s, tw) => Array.from({ length: sides }, (_, i) => { const g = (i / sides) * TAU + tw, j = 0.75 + 0.5 * r(); return from.clone().addScaledVector(up, len * t + (r() - 0.5) * len * 0.05).addScaledVector(a, Math.cos(g) * rx * s * j).addScaledVector(b, Math.sin(g) * rz * s * j); });
  const tip = from.clone().addScaledVector(up, len), R0 = ring(-0.08, 1.15, 0), R1 = ring(0.42 + 0.15 * r(), 0.62, 0.3), mid = mix(footC, tipC, 0.45);
  const n = V(), e = V();
  const face = (p, q, s, c1, c2, c3) => { n.subVectors(q, p).cross(e.subVectors(s, p)).normalize(); const k = snow ? snow * smooth(0.2, 0.6, n.y) : 0; W.tri(p, q, s, mix(c1, SNOW, k), mix(c2, SNOW, k), mix(c3, SNOW, k)); };
  for (let i = 0; i < sides; i++) {
    const j = (i + 1) % sides;
    face(R0[i], R1[j], R0[j], footC, mid, footC); face(R0[i], R1[i], R1[j], footC, mid, mid);
    face(R1[i], tip, R1[j], mid, snow ? mix(tipC, SNOW, snow) : tipC, mid);
  }
}
/** a tube along points with a radius per point */
function tube(W, pts, rad, sides, colAt) {
  const rings = pts.map((p, i) => {
    const t = pts[Math.min(i + 1, pts.length - 1)].clone().sub(pts[Math.max(i - 1, 0)]).normalize(), a = Math.abs(t.y) < 0.9 ? V(0, 1, 0).cross(t).normalize() : V(1, 0, 0).cross(t).normalize(), b = t.clone().cross(a);
    return Array.from({ length: sides }, (_, k) => { const g = (k / sides) * TAU; return p.clone().addScaledVector(a, Math.cos(g) * rad[i]).addScaledVector(b, Math.sin(g) * rad[i]); });
  });
  for (let i = 1; i < rings.length; i++) for (let k = 0; k < sides; k++) { const j = (k + 1) % sides, c0 = colAt((i - 1) / (rings.length - 1)), c1 = colAt(i / (rings.length - 1)); W.quad(rings[i - 1][k], rings[i - 1][j], rings[i][j], rings[i][k], c0, c0, c1, c1); }
}

// ---------------- where nothing big may stand: sight lines and the herd's marks ----------------
let lines = null;
function sight() {
  if (lines) return lines;
  lines = [];
  ISLANDS.forEach((I, i) => {
    const S = I.station, to = [...TARGET_SPOTS[i], ISLANDS[(i + 1) % ISLANDS.length].beacon];
    for (const t of to) lines.push([S.x, S.z, t.x, t.z]);
  });
  return lines;
}
const segDist = (x, z, a) => { const ux = a[2] - a[0], uz = a[3] - a[1], k = Math.max(0, Math.min(1, ((x - a[0]) * ux + (z - a[1]) * uz) / (ux * ux + uz * uz || 1))); return Math.hypot(x - a[0] - ux * k, z - a[1] - uz * k); };
function free(x, z, pad) {
  for (const l of sight()) if (segDist(x, z, l) < pad) return false;
  for (const H of HOMES) for (const m of H.marks) if (Math.hypot(x - m[0], z - m[1]) < pad + 2) return false;
  for (const I of ISLANDS) for (const p of [I.station, I.beacon]) if (Math.hypot(x - p.x, z - p.z) < pad + 5) return false;
  return true;
}
const at = (x, z) => groundY(x, z);

// ---------------- props ----------------
export function props() {
  const W = writer(false), r = mulberry32(4411);
  const tri = () => W.idx.length / 3;

  // 1. the dragon's spine: dark blades along the crest, snow on their backs, raked towards the tail
  const SP = WORLD.spine;
  let carry = 0, seed = 1;
  for (let i = 1; i < SP.length; i++) {
    const a = SP[i - 1], b = SP[i], ux = (b[0] - a[0]) * K, uz = (b[1] - a[1]) * K, len = Math.hypot(ux, uz), dx = ux / len, dz = uz / len;
    for (; carry < len; carry += 4 + 9 * r() * r() + 2 * r()) {
      const t = carry / len, x = a[0] * K + ux * t + (r() - 0.5) * 3.5, z = a[1] * K + uz * t + (r() - 0.5) * 3.5, y = at(x, z);
      seed++;
      if (y === null) continue;
      const big = r() < 0.45, h = (big ? 5.6 : 2.9) * (0.6 + 0.85 * r()) * smooth(5, 22, y), wide = h * 0.37;
      if (h < 1 || !free(x, z, 6)) continue;
      spike(W, V(x, y - 1.2, z), V(-dx * 0.55 + (r() - 0.5) * 0.55, 1, -dz * 0.55 + (r() - 0.5) * 0.55), h + 1.2, wide * 1.7, wide * 0.85, 5, ROCK, ROCK2, seed, 1);
      // short side teeth, now and then on one side only
      if (big) for (const s of [-1, 1]) { if (r() < 0.4) continue; const off = 4 + 3 * r(), sx = x - dz * s * off, sz = z + dx * s * off, sy = at(sx, sz); if (sy !== null && free(sx, sz, 5)) spike(W, V(sx, sy - 0.8, sz), V(-dz * s * 0.7, 1, dx * s * 0.7), h * (0.3 + 0.3 * r()) + 0.8, wide, wide * 0.65, 4, ROCK, ROCK2, seed * 3 + s, 0.95); }
    }
    carry -= len;
  }

  // 2. the big things the animals walk round (their places are in the data file)
  WORLD.rocks.forEach(([rx0, rz0, rr0, kind], i) => {
    const x = rx0 * K, z = rz0 * K, s = rr0 * K, y = at(x, z);
    if (y === null) return;
    if (kind === 0) {
      boulder(W, x, y + s * 0.35, z, s * 0.85, s * 0.68, s * 0.75, i + 3);
      boulder(W, x + s * 0.8, y + 0.1, z + s * 0.35, s * 0.36, s * 0.3, s * 0.34, i + 40, false);
    } else if (kind === 1) {
      for (let k = 0; k < 8; k++) {
        const g = k * 2.4, d = k ? s * (0.25 + 0.5 * r()) : 0, h = k ? s * (0.7 + 1.1 * r()) : s * 2.5, px = x + Math.cos(g) * d, pz = z + Math.sin(g) * d;
        spike(W, V(px, y - 0.3, pz), V(Math.cos(g) * d * 0.17, 1, Math.sin(g) * d * 0.17), h, h * 0.13, h * 0.11, 6, k % 3 ? ICE : ICE_LO, ICE_HI, i * 31 + k, 0.15);
      }
      boulder(W, x, y - 0.1, z, s * 0.75, s * 0.28, s * 0.75, i + 7, false, ICE_LO);
    } else fossil(W, x, y, z, s, i);
  });

  // 3. ribs of blue ice: a row of curved blades standing out of the snow
  const ribRow = (cx, cz, dirx, dirz, n, size) => {
    const q0 = mulberry32((cx * 31 + cz * 17 + 9001) | 0);
    let d = 0;
    for (let k = 0; k < n; k++) {
      d += k ? 2.2 + 5.6 * q0() * q0() : 0;
      const off = (q0() - 0.5) * 3, x = (cx + dirx * d - dirz * off) * K, z = (cz + dirz * d + dirx * off) * K, y = at(x, z);
      const h = size * (0.5 + 1.1 * q0() * q0()), lean = h * (0.45 + 0.7 * q0()), turn = (q0() - 0.5) * 1.1, foot = size * 0.13 + h * 0.06, curl = 2.1 + 0.6 * q0();
      if (y === null || !free(x, z, 3)) continue;
      const nx = -dirz * Math.cos(turn) - dirx * Math.sin(turn), nz = dirx * Math.cos(turn) - dirz * Math.sin(turn), pts = [], rad = [];
      for (let q = 0; q <= 7; q++) { const u = q / 7; pts.push(V(x + nx * lean * u * u, y - 0.6 + h * Math.sin(u * curl), z + nz * lean * u * u)); rad.push(foot * (1 - u) ** 1.5 + 0.04); }
      tube(W, pts, rad, 5, (u) => mix(ICE_LO, ICE_HI, smooth(0.1, 1, u)));
    }
  };
  ribRow(76, -12, -0.15, 1, 7, 5.5); ribRow(-8, -44, 1, -0.25, 4, 3.6); ribRow(-92, 30, 0.5, 0.85, 6, 5.5);

  // 4. ice spire crowns: far landmarks and frames
  const spires = [[-95, 58, 13], [-101, 6, 10], [96, 16, 14], [70, 44, 10], [62, 88, 12], [-16, 96, 9], [88, -18, 9], [-92, -38, 11], [6, -52, 6], [-30, -55, 5]];
  spires.forEach(([sx, sz, h], i) => {
    const x = sx * K, z = sz * K, y = at(x, z);
    if (y === null || !free(x, z, 6)) return;
    for (let k = 0; k < 6; k++) { const g = k * 2.4 + i, d = k ? h * (0.12 + 0.16 * r()) : 0, hh = k ? h * (0.3 + 0.4 * r()) : h; spike(W, V(x + Math.cos(g) * d, at(x + Math.cos(g) * d, z + Math.sin(g) * d) - 0.6, z + Math.sin(g) * d), V(Math.cos(g) * d * 0.05, 1, Math.sin(g) * d * 0.05), hh, hh * 0.11, hh * 0.09, 6, k % 2 ? ICE : ICE_LO, ICE_HI, i * 53 + k, 0.2); }
    boulder(W, x + 1.5, y, z - 1, h * 0.22, h * 0.12, h * 0.2, i + 90, false);
  });

  // 5. icicles under the arches, shards and drifts at their feet
  ARCHES.forEach((A, ai) => {
    for (let i = 2; i < A.length - 2; i++) {
      const [x, y, z, rr] = A[i], g = at(x, z);
      if (g === null || y - g < 5) continue;
      for (let k = 0; k < 3; k++) { const l = 0.4 + 1.9 * r() * r() * (ai === 0 ? 1 : 1.6); spike(W, V(x + (r() - 0.5) * rr, y - rr * 0.72, z + (r() - 0.5) * rr), V(0, -1, 0), l, 0.13 + l * 0.07, 0.13 + l * 0.07, 3, ICE, ICE_HI, i * 17 + k + ai); }
    }
    for (const b of [A[0], A[A.length - 1]]) {
      const g = at(b[0], b[2]);
      if (g === null) continue;
      for (let k = 0; k < 9; k++) { const a = k * 2.4 + ai, d = b[3] * (0.75 + 0.4 * r()), px = b[0] + Math.cos(a) * d, pz = b[2] + Math.sin(a) * d, h = 1 + 2.6 * r(); spike(W, V(px, at(px, pz) - 0.4, pz), V(Math.cos(a) * 0.45, 1, Math.sin(a) * 0.45), h, h * 0.2, h * 0.14, 5, ICE_LO, ICE_HI, ai * 100 + k, 0.25); }
    }
  });

  // 6. the lake shore at spot 0: low shards and frosted stones framing the ice, left and right of the view
  [[-44.6, 61.5, 1.5], [-31, 60.5, 1.2], [-47.5, 56, 2.2], [-27.5, 55, 1.9], [-42.6, 65.5, 0.7], [-33.2, 66, 0.6]].forEach(([sx, sz, h], i) => {
    const x = sx * K, z = sz * K, y = at(x, z);
    if (y === null) return;
    for (let k = 0; k < 4; k++) { const g = k * 2.4 + i, d = k ? h * 0.45 : 0, hh = k ? h * (0.35 + 0.35 * r()) : h; spike(W, V(x + Math.cos(g) * d, y - 0.25, z + Math.sin(g) * d), V(Math.cos(g) * 0.3, 1, Math.sin(g) * 0.3), hh, hh * 0.2, hh * 0.16, 5, k % 2 ? ICE : ICE_LO, ICE_HI, i * 71 + k, 0.35); }
    boulder(W, x + (i % 2 ? 0.9 : -0.9), y + 0.05, z + 0.5, h * 0.55, h * 0.3, h * 0.45, i + 300, false);
  });

  // 7. loose boulders and shards, most of them on the slopes and the lake shore
  const M = WORLD.mere;
  for (let n = 0, tries = 0; n < 70 && tries < 900 && tri() < 12600; tries++) {
    let x, z;
    if (tries % 3 === 0) { const a = r() * TAU, d = M.r * (1.05 + 0.2 * r()); x = (M.x + Math.cos(a) * d) * K; z = (M.z + Math.sin(a) * d) * K; }
    else { x = (r() * 220 - 110) * K; z = (r() * 220 - 110) * K; }
    const y = at(x, z), s = 0.45 + 1.5 * r() * r();
    if (y === null || !free(x, z, 3.5)) continue;
    n++;
    if (n % 4) boulder(W, x, y + s * 0.2, z, s, s * 0.65, s * 0.85, n + 200, false);
    else for (let k = 0; k < 3; k++) spike(W, V(x + (k - 1) * s * 0.5, y - 0.2, z + (k % 2) * s * 0.4), V((k - 1) * 0.4, 1, (r() - 0.5) * 0.5), s * (1 + r() * 1.4), s * 0.28, s * 0.2, 5, ICE, ICE_HI, n * 7 + k, 0.2);
  }
  return W.geo();
}

/** a great beast frozen into the ground: back bone, ribs and a long skull */
function fossil(W, x, y, z, s, seed) {
  const g = seed * 1.9 + 0.6, fx = Math.cos(g), fz = Math.sin(g), sx = -fz, sz = fx, bone = (u) => mix(BONE_LO, BONE, smooth(0, 0.7, u));
  const P = (along, side, up) => V(x + fx * along + sx * side, y + up, z + fz * along + sz * side);
  const back = [], br = [];
  for (let i = 0; i <= 10; i++) { const u = i / 10; back.push(P((u - 0.55) * s * 2.3, 0, s * (0.15 + 0.55 * Math.sin(Math.PI * u * 0.9)))); br.push(s * (0.05 + 0.07 * u)); }
  tube(W, back, br, 5, () => BONE);
  for (let i = 1; i < 10; i++) spike(W, back[i], V(-fx * 0.4, 1, -fz * 0.4), s * 0.28, s * 0.05, s * 0.035, 4, BONE, BONE, seed + i);
  for (let i = 2; i < 9; i++) for (const side of [-1, 1]) {
    const top = back[i], h = top.y - y, w = s * (0.45 + 0.25 * Math.sin((i / 10) * Math.PI)), pts = [], rad = [];
    for (let q = 0; q <= 5; q++) { const u = q / 5, a = u * 2.2; pts.push(V(top.x + sx * side * w * Math.sin(a) - fx * u * s * 0.12, y - 0.35 + (h + 0.35) * (0.5 + 0.5 * Math.cos(a * 1.35)), top.z + sz * side * w * Math.sin(a) - fz * u * s * 0.12)); rad.push(s * 0.055 * (1 - 0.6 * u)); }
    tube(W, pts, rad, 4, (u) => bone(1 - u));
  }
  // skull: a heavy wedge with jaws and two horns, resting on the snow ahead of the ribs
  boulder(W, ...P(s * 1.45, 0, s * 0.3).toArray(), s * 0.34, s * 0.26, s * 0.28, seed + 5, false, BONE_LO);
  for (const side of [-1, 1]) {
    spike(W, P(s * 1.55, side * s * 0.14, s * 0.32), V(fx, -0.12, fz), s * 0.85, s * 0.14, s * 0.1, 5, BONE, BONE, seed + 20 + side);
    spike(W, P(s * 1.5, side * s * 0.12, s * 0.06), V(fx, 0.08, fz), s * 0.68, s * 0.08, s * 0.06, 4, BONE_LO, BONE, seed + 30 + side);
    spike(W, P(s * 1.35, side * s * 0.2, s * 0.46), V(-fx * 0.6 + sx * side * 0.5, 0.9, -fz * 0.6 + sz * side * 0.5), s * 0.75, s * 0.09, s * 0.09, 5, BONE_LO, BONE, seed + 40 + side);
  }
  // the ice that holds it
  for (let k = 0; k < 9; k++) { const a = k * 2.4, d = s * (0.7 + 0.6 * ((k * 0.37) % 1)), p = P(Math.cos(a) * d * 1.2, Math.sin(a) * d * 0.75, -0.25); spike(W, p, V(Math.cos(a) * 0.5, 1, Math.sin(a) * 0.5), s * (0.2 + 0.25 * ((k * 0.61) % 1)), s * 0.14, s * 0.1, 5, ICE_LO, ICE_HI, seed * 11 + k, 0.2); }
}

// ---------------- plants ----------------
const BARK = [0.07, 0.048, 0.04], BARK2 = [0.12, 0.09, 0.075], NEEDLE_LO = [0.006, 0.028, 0.072], NEEDLE = [0.016, 0.095, 0.23], NEEDLE_HI = [0.04, 0.19, 0.39], BOUGH_SNOW = [0.72, 0.8, 0.94];

/** one skirt of boughs: a ragged cone with snow lying on it and a dark underside */
function skirt(W, cx, y, cz, rad, rise, n, seed, H, full, squash = 1) {
  const r = mulberry32(seed * 131 + 7), top = V(cx, y + rise, cz), under = V(cx, y + rise * 0.16, cz), bt = (p) => Math.min(1, 0.1 + 0.75 * (p.y / H) + 0.25 * (Math.hypot(p.x - cx, p.z - cz) / (rad || 1)));
  const turn = r() * TAU;
  const out = Array.from({ length: n }, (_, i) => { const a = turn + (i / n) * TAU, q = (i % 2 ? 0.62 : 1) * (0.86 + 0.28 * r()); return V(cx + Math.cos(a) * rad * q, y + (i % 2 ? rise * 0.14 : -rise * 0.1) + (r() - 0.5) * rise * 0.1, cz + Math.sin(a) * rad * q * squash); });
  const mid = full ? out.map((p, i) => V(lerp(cx, p.x, 0.42), y + rise * (i % 2 ? 0.57 : 0.63), lerp(cz, p.z, 0.42))) : null;
  const tri = (a, b, c, ca, cb, cc) => W.tri(a, b, c, ca, cb, cc, bt(a), bt(b), bt(c));
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, tipI = i % 2 ? NEEDLE : NEEDLE_HI, tipJ = j % 2 ? NEEDLE : NEEDLE_HI;
    if (full) {
      const sI = i % 2 ? mix(NEEDLE, BOUGH_SNOW, 0.22) : BOUGH_SNOW, sJ = j % 2 ? mix(NEEDLE, BOUGH_SNOW, 0.22) : BOUGH_SNOW;
      tri(top, mid[j], mid[i], BOUGH_SNOW, sJ, sI);
      tri(mid[i], mid[j], out[j], mix(sI, NEEDLE, 0.45), mix(sJ, NEEDLE, 0.45), tipJ); tri(mid[i], out[j], out[i], mix(sI, NEEDLE, 0.45), tipJ, tipI);
    } else tri(top, out[j], out[i], BOUGH_SNOW, tipJ, tipI);
    tri(under, out[i], out[j], NEEDLE_LO, NEEDLE, NEEDLE);
  }
}
function trunk(W, pts, rad, sides, H) {
  for (let i = 1; i < pts.length; i++) for (let k = 0; k < sides; k++) {
    const g = (k / sides) * TAU, h = ((k + 1) / sides) * TAU, a = pts[i - 1], b = pts[i], P = (c, a0, rr) => V(c.x + Math.cos(a0) * rr, c.y, c.z + Math.sin(a0) * rr);
    const p0 = P(a, g, rad[i - 1]), p1 = P(a, h, rad[i - 1]), p2 = P(b, h, rad[i]), p3 = P(b, g, rad[i]), b0 = (a.y / H) ** 2 * 0.5, b1 = (b.y / H) ** 2 * 0.5, c = k % 2 ? BARK : BARK2;
    W.tri(p0, p2, p1, c, c, c, b0, b1, b0); W.tri(p0, p3, p2, c, c, c, b0, b1, b1);
  }
}
/** tall blue pine, 8 m */
function bluePine(full) {
  const W = writer(true), H = 8, tiers = full ? 7 : 3, n = full ? 12 : 8;
  trunk(W, [V(0, -0.2, 0), V(0, H * 0.82, 0)], [0.26, 0.04], full ? 5 : 3, H);
  for (let t = 0; t < tiers; t++) {
    const u = t / (tiers - 1), y = lerp(1.35, H - 1.75, u), rad = lerp(2.25, 0.72, u) * (full && t % 2 ? 0.9 : 1), rise = full ? lerp(1.75, 1.75, u) : 3.2;
    skirt(W, 0, full ? y : lerp(1.3, H - 3.2, u), 0, rad, rise, n, t + 2, H, full);
  }
  return W.geo();
}
/** small round pine, 3.2 m */
function roundPine(full) {
  const W = writer(true), H = 3.2, tiers = full ? 4 : 2, n = full ? 12 : 8;
  trunk(W, [V(0, -0.15, 0), V(0, 1.4, 0)], [0.16, 0.08], full ? 5 : 3, H);
  for (let t = 0; t < tiers; t++) { const u = t / (tiers - 1); skirt(W, 0, lerp(0.5, full ? 2.1 : 1.6, u), 0, [1.25, 1.4, 1.08, 0.66][full ? t : t * 2 + 1], full ? 1.05 : 1.6, n, t + 30, H, full); }
  return W.geo();
}
/** the wind-shaped pine of the ridge: leaning trunk, flat flags of needles all blown to one side (+x) */
function bentPine(full) {
  const W = writer(true), H = 5;
  const path = [V(0, -0.2, 0), V(0.12, 1.2, 0), V(0.55, 2.4, 0.08), V(1.35, 3.3, 0.05), V(2.3, 3.85, -0.05), V(3.1, 4.1, 0)];
  trunk(W, full ? path : [path[0], path[2], path[5]], full ? [0.3, 0.24, 0.19, 0.13, 0.08, 0.03] : [0.3, 0.17, 0.03], full ? 5 : 3, H);
  const flags = [[0.95, 2.2, 0.25, 1.2], [1.9, 3.15, -0.3, 1.5], [3, 3.9, 0.15, 1.55], [2.2, 4.35, 0.2, 1.05], [3.9, 4.15, -0.1, 0.85], [-0.2, 1.5, -0.2, 0.7]];
  flags.slice(0, full ? 6 : 3).forEach(([x, y, z, s], i) => skirt(W, x + (full ? 0 : 0.2), y - 0.25, z, full ? s : s * 1.25, s * 0.55, full ? 12 : 8, i + 50, H, full, 0.62));
  return W.geo();
}
/** frozen bush: bare twigs with beads of ice */
function frostBush(full) {
  const W = writer(true), r = mulberry32(77), twigs = full ? 14 : 8, TWIG = [0.1, 0.075, 0.09], TIP = [0.4, 0.5, 0.68];
  for (let i = 0; i < twigs; i++) {
    const a = i * 2.4, out = 0.25 + 0.55 * r(), h = 0.55 + 0.75 * r() * (1 - out * 0.4), mid = V(Math.cos(a) * out * 0.45, h * 0.62, Math.sin(a) * out * 0.45), tip = V(Math.cos(a) * out, h, Math.sin(a) * out), side = V(-Math.sin(a) * 0.045, 0, Math.cos(a) * 0.045), foot = V(0, -0.05, 0);
    if (full) {
      W.tri(foot.clone().add(side), foot.clone().sub(side), mid, TWIG, TWIG, TWIG, 0, 0, 0.5);
      W.tri(mid.clone().add(side), mid.clone().sub(side), tip, TWIG, TWIG, TIP, 0.5, 0.5, 1);
      const fork = mid.clone().add(V(Math.cos(a + 1.3) * 0.3, 0.3, Math.sin(a + 1.3) * 0.3));
      W.tri(mid.clone().add(side), mid.clone().sub(side), fork, TWIG, TWIG, TIP, 0.5, 0.5, 0.9);
    } else W.tri(foot.clone().add(side).add(side), foot.clone().sub(side).sub(side), tip, TWIG, TWIG, TIP, 0, 0, 1);
    if (i % 2 === 0 && (full || i < 4)) bead(W, tip, 0.085 + 0.04 * r(), full);
  }
  return W.geo();
}
function bead(W, p, s, full) {
  const q = [V(s, 0, 0), V(0, 0, s), V(-s, 0, 0), V(0, 0, -s)].map((d) => d.add(p)), u = V(p.x, p.y + s * 1.4, p.z), d = V(p.x, p.y - s * 1.4, p.z);
  for (let k = 0; k < (full ? 4 : 2); k++) { const a = q[k], b = q[(k + 1) % 4]; W.tri(u, b, a, ICE_HI, ICE_HI, ICE, 0.9, 0.9, 0.9); W.tri(d, a, b, ICE_LO, ICE, ICE, 0.9, 0.9, 0.9); }
}
/** stiff pale grass */
function stiffGrass(full) {
  const W = writer(true), r = mulberry32(5), n = full ? 13 : 6, LO = [0.07, 0.12, 0.22], HI = [0.42, 0.56, 0.76];
  for (let i = 0; i < n; i++) {
    const a = i * 2.4, out = 0.1 + 0.3 * r(), h = 0.4 + 0.45 * r(), w = 0.035 * (full ? 1 : 2), base = V(Math.cos(a) * out * 0.35, -0.04, Math.sin(a) * out * 0.35), tip = V(Math.cos(a) * out, h, Math.sin(a) * out), side = V(-Math.sin(a) * w, 0, Math.cos(a) * w);
    const A = base.clone().add(side), B = base.clone().sub(side), up = V(0, 1, 0);
    // both faces, lit as ground (normal up)
    for (const [p, q] of [[A, B], [B, A]]) { const k = W.vert(p, up, LO, 0); W.vert(q, up, LO, 0); W.vert(tip, up, HI, 1); W.idx.push(k, k + 1, k + 2); }
  }
  return W.geo();
}

// ---------------- where each plant grows (bigflora asks in land-size-1 metres; the helpers below work in world metres) ----------------
const lakeQ = (x, z) => { const M = WORLD.mere; return Math.hypot(x / K - M.x, z / K - M.z) / M.r; };
/** 0 inside a spot's view (between the archer and the herd), 1 outside; framing: a little extra just at the sides of the view */
function view(x, z) {
  let open = 1, frame = 0;
  for (const I of ISLANDS) {
    const S = I.station, f = S.yaw === 0 ? -1 : 1, fw = (z - S.z) * f, sd = Math.abs(x - S.x);
    if (fw < -6 || fw > 75) continue;
    const half = 7 + fw * 0.44;
    if (sd < half && fw > -3) open = Math.min(open, smooth(48, 75, fw));
    else if (fw > 8 && fw < 48 && sd < half + 12) frame = 1;
  }
  return [open, frame];
}
const clearLine = (x, z, d) => { for (const l of sight()) if (segDist(x, z, l) < d) return false; return true; };
const hAt = (x, z) => WORLD.height(x / K, z / K);
const grove = (x, z, s, o) => fbm2(x / K * s + o, z / K * s - o, 3); // -0.9 .. 0.9
function placePine(x, z) {
  const [open, frame] = view(x, z);
  if (!open || lakeQ(x, z) < 1.12 || !clearLine(x, z, 3.5)) return 0;
  const h = hAt(x, z);
  return Math.min(1, smooth(-0.02, 0.26, grove(x, z, 0.035, 2)) + 0.6 * frame) * (1 - smooth(14, 24, h)) * open;
}
function placeRound(x, z) {
  const [open, frame] = view(x, z), q = lakeQ(x, z);
  if (!open || q < 1.08 || !clearLine(x, z, 2.5)) return 0;
  return Math.min(1, smooth(-0.1, 0.24, grove(x, z, 0.045, 11)) + 0.4 * frame + 0.45 * (q < 1.4)) * (1 - smooth(17, 27, hAt(x, z))) * open;
}
function placeBent(x, z) {
  const [open] = view(x, z), h = hAt(x, z);
  if (!open || lakeQ(x, z) < 1.15 || !clearLine(x, z, 4)) return 0;
  return smooth(6, 13, h) * (1 - smooth(30, 36, h)) * open;
}
function placeBush(x, z) {
  if (lakeView(x, z) || lakeQ(x, z) < 1.04 || !clearLine(x, z, 1.2)) return 0;
  return Math.min(1, smooth(-0.05, 0.25, grove(x, z, 0.07, 23)) + 0.55 * (lakeQ(x, z) < 1.3)) * (1 - smooth(14, 26, hAt(x, z)));
}
/** true between spot 0 and its lake: kept bare so the ice is the picture */
const lakeView = (x, z) => { const S = ISLANDS[0].station, fw = S.z - z; return fw > -4 && fw < 30 && Math.abs(x - S.x) < 8 + 0.55 * Math.max(0, fw); };
function placeGrass(x, z) {
  if (lakeQ(x, z) < 1.02 || lakeView(x, z)) return 0;
  return smooth(-0.12, 0.2, grove(x, z, 0.09, 37)) * (1 - smooth(12, 24, hAt(x, z)));
}

export const plants = [
  { name: 'bluepine', geo: () => bluePine(true), lite: () => bluePine(false), card: { h: 8, w: 4.6 }, count: 420, near: 34, far: 90, sway: 0.28, shadow: true, scale: [0.7, 1.45], r: 0.4, place: (x, z) => placePine(x * K, z * K) },
  { name: 'roundpine', geo: () => roundPine(true), lite: () => roundPine(false), card: { h: 3.3, w: 2.9 }, count: 360, near: 28, far: 72, sway: 0.25, shadow: true, scale: [0.7, 1.35], r: 0.6, place: (x, z) => placeRound(x * K, z * K) },
  { name: 'bentpine', geo: () => bentPine(true), lite: () => bentPine(false), card: { h: 4.8, w: 6 }, count: 80, near: 36, far: 100, sway: 0.35, shadow: true, scale: [0.75, 1.3], r: 0.4, place: (x, z) => placeBent(x * K, z * K) },
  { name: 'frostbush', geo: () => frostBush(true), lite: () => frostBush(false), card: { h: 1.3, w: 1.7 }, count: 560, near: 22, far: 55, sway: 0.4, shadow: false, scale: [0.7, 1.4], r: 0, place: (x, z) => placeBush(x * K, z * K) },
  { name: 'stiffgrass', geo: () => stiffGrass(true), lite: () => stiffGrass(false), card: { h: 0.8, w: 0.9 }, count: 1700, near: 22, far: 48, sway: 0.75, shadow: false, scale: [0.7, 1.5], r: 0, place: (x, z) => placeGrass(x * K, z * K) },
];

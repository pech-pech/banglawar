// Ember Crown art: the still rocks (props) and the plants. Vertex colours, linear, shade baked in. No DOM: runs in workers too.
import * as THREE from '../../vendor/three.module.js';
import { WORLD, K, TAU, clamp, lerp, smooth, noise2, mulberry32, groundY, ISLANDS } from '../layout.js';

const D = WORLD.deco || { crater: { x: 0, z: 0, crest: 38 }, peaks: [], rocks: [] };

/* ---------- a tiny flat-shaded mesh builder: every face has its own vertices ---------- */
function builder(withBend) {
  const P = [], N = [], C = [], B = [];
  const G = {
    get tris() { return P.length / 9; },
    // a triangle; ca.. are [r,g,b], ba.. bend weights
    tri(a, b, c, ca, cb = ca, cc = ca, ba = 0, bb = ba, bc = ba) {
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      P.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]); N.push(nx, ny, nz, nx, ny, nz, nx, ny, nz); C.push(...ca, ...cb, ...cc); B.push(ba, bb, bc);
    },
    // a leaf or blade seen from both sides: normals lean up so both sides take the light
    leaf(a, b, c, ca, cb, cc, ba, bb, bc) {
      const n = P.length; G.tri(a, b, c, ca, cb, cc, ba, bb, bc); const ux = N[n], uy = N[n + 1], uz = N[n + 2], s = uy < 0 ? -1 : 1;
      let x = ux * s * 0.5, y = uy * s * 0.5 + 0.7, z = uz * s * 0.5; const l = Math.hypot(x, y, z) || 1; for (let i = n; i < n + 9; i += 3) { N[i] = x / l; N[i + 1] = y / l; N[i + 2] = z / l; }
      // the back face
      const q = N.slice(n, n + 3);
      P.push(a[0], a[1], a[2], c[0], c[1], c[2], b[0], b[1], b[2]); N.push(...q, ...q, ...q); C.push(...ca, ...cc, ...cb); B.push(ba, bc, bb);
    },
    geo() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3));
      g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N), 3));
      g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(C), 3));
      if (withBend) g.setAttribute('aBend', new THREE.BufferAttribute(new Float32Array(B), 1));
      g.setIndex(Array.from({ length: P.length / 3 }, (_, i) => i)); g.computeBoundingBox(); g.computeBoundingSphere(); return g;
    },
  };
  return G;
}
const mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

/* =============================== props =============================== */
const BASALT = [0.040, 0.030, 0.034], CAP = [0.230, 0.135, 0.100], FOOT = [0.012, 0.010, 0.013], GLASS = [0.014, 0.013, 0.022], SHEEN = [0.12, 0.085, 0.14],
  ROPE = [0.030, 0.023, 0.028], EMBER = [2.6, 0.55, 0.05], HOT = [0.55, 0.09, 0.02];
const gy = (x, z) => { const y = groundY(x, z); return y === null ? 0 : y; };

// one hexagonal column, a little leaning, lit rim on the cap, a warm seam near the foot now and then
function column(G, R, x, z, r, y0, h, lx, lz) {
  const a0 = R() * TAU, shade = 0.75 + R() * 0.5, hot = R() < 0.22, low = [], mid = [], top = [];
  for (let i = 0; i < 6; i++) {
    const a = a0 + i / 6 * TAU, c = Math.cos(a) * r, s = Math.sin(a) * r;
    low.push([x + c * 1.12, y0 - 0.5, z + s * 1.12]); mid.push([x + c + lx * 0.25, y0 + h * 0.22, z + s + lz * 0.25]); top.push([x + c * 0.93 + lx, y0 + h + (c * lx + s * lz) * 0.3 + (R() - 0.5) * 0.12, z + s * 0.93 + lz]);
  }
  const f = mul(FOOT, shade), m = hot ? HOT : mul(BASALT, shade * 0.85), t = mul(BASALT, shade * 1.35);
  for (let i = 0; i < 6; i++) {
    const j = (i + 1) % 6, k = i % 3 === 0 ? 2.1 : 0.9 + 0.4 * ((i * 7) % 3) / 2;
    G.tri(low[i], mid[i], mid[j], f, mul(m, k), mul(m, k)); G.tri(low[i], mid[j], low[j], f, mul(m, k), f);
    G.tri(mid[i], top[i], top[j], mul(m, k), mul(t, k), mul(t, k)); G.tri(mid[i], top[j], mid[j], mul(m, k), mul(t, k), mul(m, k));
  }
  const cap = mul(CAP, shade); for (let i = 1; i < 5; i++) G.tri(top[0], top[i + 1], top[i], cap);
}
function columns(G, R, x, z, rad, h, n) {
  const step = rad * 2 / Math.sqrt(n * 1.5), cr = step * 0.56, dir = R() * TAU; let made = 0;
  for (let row = -4; row <= 4 && made < n; row++) for (let col = -4; col <= 4 && made < n; col++) {
    const px = (col + (row & 1) * 0.5) * step, pz = row * step * 0.87, d = Math.hypot(px, pz) / rad; if (d > 0.95) continue;
    const wx = x + px, wz = z + pz, along = (px * Math.cos(dir) + pz * Math.sin(dir)) / rad; // the cluster rises to one side
    const hh = h * clamp((1 - d * 0.75) * (0.72 + 0.45 * along) + (R() - 0.5) * 0.3, 0.1, 1.05);
    column(G, R, wx, wz, cr * (0.9 + R() * 0.2), gy(wx, wz), Math.max(0.35, hh), Math.cos(dir) * hh * 0.05, Math.sin(dir) * hh * 0.05); made++;
  }
}
// a boulder of black glass: facets, a violet sheen on those that face the sky
const ICO = [new THREE.IcosahedronGeometry(1, 0), new THREE.IcosahedronGeometry(1, 1)];
function boulder(G, R, x, y, z, r, detail, tall = 1) {
  const p = ICO[detail].attributes.position, seed = R() * 90, yaw = R() * TAU, cy = Math.cos(yaw), sy = Math.sin(yaw), ex = 0.75 + R() * 0.55, ez = 0.75 + R() * 0.55;
  const at = (i) => {
    const vx = p.getX(i), vy = p.getY(i), vz = p.getZ(i), k = r * (1 + 0.42 * noise2(vx * 1.9 + vz * 1.3 + seed, vy * 2.1 - vz + seed));
    const lx = vx * k * ex, lz = vz * k * ez; return [x + lx * cy - lz * sy, y + vy * k * 0.78 * tall, z + lx * sy + lz * cy];
  };
  for (let i = 0; i < p.count; i += 3) {
    const a = at(i), b = at(i + 1), c = at(i + 2);
    const up = clamp(((b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2])) / (r * r) * 2, 0, 1), k = 0.7 + R() * 0.7;
    const col = mix(mul(GLASS, k), SHEEN, up * up * (R() < 0.45 ? 0.85 : 0.2)), dk = (v) => mul(col, 0.35 + 0.65 * smooth(y - r * 0.5, y + r * 0.35, v[1]));
    G.tri(a, b, c, dk(a), dk(b), dk(c));
  }
}
// one rope of cooled lava curling out of the sand: a tapered five-sided tube along an arc, seams of fire between the folds
function rib(G, R, x, z, yaw, len, h, th, curl, seg = 9) {
  const sides = 5, rings = [], cx = Math.cos(yaw), cz = Math.sin(yaw), y0 = gy(x, z), y1 = gy(x + cx * len, z + cz * len);
  const at = (u) => {
    const a = u * Math.PI * (0.62 + curl * 0.45), reach = (1 - Math.cos(a)) / (1 - Math.cos(Math.PI * (0.62 + curl * 0.45))), side = Math.sin(u * Math.PI) * curl * len * 0.22;
    return [x + cx * len * reach - cz * side, lerp(y0, y1, reach) - 0.45 + h * Math.sin(a), z + cz * len * reach + cx * side];
  };
  for (let i = 0; i <= seg; i++) {
    const u = i / seg, p = at(u), q = at(Math.min(1, u + 0.04)), o = at(Math.max(0, u - 0.04));
    let tx = q[0] - o[0], ty = q[1] - o[1], tz = q[2] - o[2]; const tl = Math.hypot(tx, ty, tz) || 1; tx /= tl; ty /= tl; tz /= tl;
    const sx = -cz, sz = cx, ux = ty * sz, uy = tz * sx - tx * sz, uz = -ty * sx; // side and up of the tube
    const r = th * (1 - 0.78 * u) * (i & 1 ? 1.16 : 0.9), ring = [];
    for (let k = 0; k < sides; k++) { const a = k / sides * TAU + i * 0.23, c = Math.cos(a) * r, s = Math.sin(a) * r; ring.push([p[0] + sx * c + ux * s, p[1] + uy * s, p[2] + sz * c + uz * s]); }
    ring.up = (k) => Math.sin(k / sides * TAU + i * 0.23); rings.push(ring);
  }
  for (let i = 0; i < seg; i++) {
    const A = rings[i], B = rings[i + 1];
    for (let k = 0; k < sides; k++) {
      const j = (k + 1) % sides, up = A.up(k + 0.5), low = up < -0.2, seam = low && i < seg * 0.6 && R() < 0.24;
      const col = seam ? mix(HOT, EMBER, R() * 0.5) : mul(ROPE, (i & 1 ? 1.9 : 0.8) * (0.55 + 0.75 * clamp(up * 0.5 + 0.5, 0, 1)));
      G.tri(A[k], A[j], B[j], col); G.tri(A[k], B[j], B[k], col);
    }
  }
  const tip = at(1.04), L = rings[seg]; for (let k = 0; k < sides; k++) G.tri(L[k], L[(k + 1) % sides], tip, mul(CAP, 0.8));
}
// a jagged tooth of rock (the points of the crown)
function tooth(G, R, x, z, r, h, lean, yaw) {
  const y = gy(x, z), n = 6, base = [], mid = [], a0 = R() * TAU, lx = Math.cos(yaw) * lean, lz = Math.sin(yaw) * lean;
  for (let i = 0; i < n; i++) { const a = a0 + i / n * TAU, k = 0.7 + R() * 0.6; base.push([x + Math.cos(a) * r * k, y - 1.6, z + Math.sin(a) * r * k]); mid.push([x + Math.cos(a) * r * k * 0.5 + lx * 0.45, y + h * (0.35 + R() * 0.25), z + Math.sin(a) * r * k * 0.5 + lz * 0.45]); }
  const tip = [x + lx, y + h, z + lz];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, k = 0.6 + R() * 0.8, lo = mul(BASALT, 1.1), md = mix(mul(BASALT, k * 2), CAP, k * 0.4), hi = mix(mul(BASALT, k * 2), CAP, 1);
    G.tri(base[i], mid[j], base[j], lo, md, lo); G.tri(base[i], mid[i], mid[j], lo, md, md); G.tri(mid[i], tip, mid[j], md, hi, md);
  }
}

export function props() {
  const G = builder(false), R = mulberry32(90210);
  // ---- the named rock groups of the world file
  for (const [ux, uz, ur, kind, v] of D.rocks) {
    const x = ux * K, z = uz * K, r = ur * K;
    if (kind === 0) columns(G, R, x, z, r, v, Math.round(8 + ur * 3));
    else if (kind === 1) {
      boulder(G, R, x, gy(x, z) + r * 0.35, z, r * 0.72, 1, 1.15);
      for (let i = 0; i < 4; i++) { const a = R() * TAU, d = r * (0.75 + R() * 0.5), s = r * (0.14 + R() * 0.24), px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d; boulder(G, R, px, gy(px, pz) + s * 0.25, pz, s, 0); }
    } else {
      for (let i = 0; i < 4; i++) { const o = (i - 1.5) * r * 0.62, yaw = v + (R() - 0.5) * 0.35, px = x - Math.sin(v) * o, pz = z + Math.cos(v) * o, k = 1 - Math.abs(i - 1.5) * 0.18; rib(G, R, px, pz, yaw, r * (1.7 + R() * 0.7) * k, r * (1.1 + R() * 0.7) * k, r * 0.27 * k, R()); }
    }
  }
  // ---- the crown: teeth round each summit and along the crest
  const C = D.crater;
  for (const [ux, uz, h, foot] of D.peaks) {
    const big = h > 24;
    for (let i = 0; i < (big ? 9 : 6); i++) {
      const a = i / (big ? 9 : 6) * TAU + R() * 0.6, d = (i % 3 === 0 ? 0.12 : 0.22 + R() * 0.25) * foot, x = (ux + Math.cos(a) * d) * K, z = (uz + Math.sin(a) * d) * K;
      tooth(G, R, x, z, (1 + R() * 1.2) * (big ? 1.1 : 0.9), (1.8 + R() * 3) * (big ? 1.15 : 0.85) * (1 - d / foot), 0.4 + R(), a);
    }
  }
  for (let i = 0; i < 46; i++) {
    const a = i / 46 * TAU + R() * 0.09, deg = ((a * 180 / Math.PI) + 360) % 360; if ((deg > 130 && deg < 222) || (deg > 248 && deg < 322)) continue; // the west notch and the terrace side stay open
    const d = C.crest - 0.5 + R() * 3, x = (C.x + Math.cos(a) * d) * K, z = (C.z + Math.sin(a) * d) * K;
    tooth(G, R, x, z, 0.7 + R() * 1.1, 1 + R() * R() * 4, 0.3 + R(), a + Math.PI);
  }
  // ---- black glass along the lake's edge, some of it glowing at the waterline
  for (let i = 0; i < 28; i++) {
    const a = i / 28 * TAU + R() * 0.15, d = C.lake + 0.3 + R() * 2, x = (C.x + Math.cos(a) * d) * K, z = (C.z + Math.sin(a) * d) * K, s = 0.6 + R() * 1.3;
    boulder(G, R, x, Math.max(gy(x, z), C.y - 0.3) + s * 0.15, z, s, 0, 0.8);
  }
  // ---- foreground: ropes and stones at the archer's sides, never in the middle of the view
  for (const I of ISLANDS) {
    const s = I.station, f = Math.cos(s.yaw) > 0 ? -1 : 1;
    for (const side of [-1, 1]) {
      const x = s.x + side * (7.5 + R() * 1.5), z = s.z + f * (9 + R() * 2);
      rib(G, R, x, z, f * Math.PI / 2 - side * f * (0.7 + R() * 0.3), 2.8, 1.5, 0.34, 0.6 + R() * 0.4);
      rib(G, R, x + side * 1.2, z - f * 1.4, f * Math.PI / 2 - side * f * 1.2, 2, 0.9, 0.24, 0.8);
      for (let i = 0; i < 6; i++) { const px = s.x + side * (3.5 + R() * 9), pz = s.z + f * (1 + R() * 16), k = 0.1 + R() * R() * 0.42; boulder(G, R, px, gy(px, pz) + k * 0.2, pz, k, 0); }
    }
  }
  // ---- cracks of fire in the sand near each archer: thin zigzags lying on the ground
  for (const I of ISLANDS) {
    const s = I.station, f = Math.cos(s.yaw) > 0 ? -1 : 1;
    for (let i = 0; i < 9; i++) {
      let x = s.x + (i % 2 ? 1 : -1) * (1 + R() * 9), z = s.z + f * (3 + R() * 17), a = R() * TAU, prev = null; const n = 7, wide = 0.05 + R() * 0.07;
      for (let j = 0; j <= n; j++) {
        const w = wide * Math.sin(Math.PI * (0.08 + 0.84 * j / n)), sx = -Math.sin(a) * w, sz = Math.cos(a) * w;
        const L = [x + sx, gy(x + sx, z + sz) + 0.05, z + sz], Q = [x - sx, gy(x - sx, z - sz) + 0.05, z - sz];
        if (prev) { const c = mix(HOT, EMBER, 0.25 + R() * 0.6); G.tri(prev[0], L, prev[1], c); G.tri(prev[1], L, Q, c); }
        prev = [L, Q]; a += (R() - 0.5) * 1.5; x += Math.cos(a) * 0.45; z += Math.sin(a) * 0.45;
      }
    }
  }
  // ---- loose stones over the whole land
  for (let i = 0, n = 0; i < 900 && n < 70; i++) {
    const a = R() * TAU, d = (40 + Math.sqrt(R()) * 66) * K, x = C.x * K + Math.cos(a) * d, z = C.z * K + Math.sin(a) * d, y = groundY(x, z); if (y === null || WORLD.noGo(x / K, z / K)) continue;
    const k = 0.25 + R() * R() * 0.8; boulder(G, R, x, y + k * 0.15, z, k, 0); n++;
  }
  return G.geo();
}

/* =============================== plants =============================== */
const TRUNK = [0.050, 0.026, 0.020], RED0 = [0.075, 0.006, 0.010], RED1 = [0.33, 0.028, 0.018], TIP = [0.85, 0.20, 0.025], CHAR = [0.016, 0.012, 0.014], BUD = [3.2, 0.85, 0.08];

// a frond: a bent spine with leaflets; n = pieces along it
function frond(G, x, y, z, yaw, len, rise, droop, wide, n, bend0, shade, teeth) {
  const cx = Math.cos(yaw), cz = Math.sin(yaw), sx = -cz, sz = cx;
  const at = (u) => [x + cx * len * u, y + rise * Math.sin(u * Math.PI * 0.62) - droop * u * u, z + cz * len * u];
  for (let i = 0; i < n; i++) {
    const u0 = i / n, u1 = (i + 1) / n, a = at(u0), b = at(u1), w = wide * Math.sin(Math.PI * (0.12 + 0.82 * u0)), c0 = mul(mix(RED0, RED1, u0), shade), c1 = mul(mix(RED1, TIP, smooth(0.45, 1, u1)), shade);
    const b0 = bend0 + (1 - bend0) * u0, b1 = bend0 + (1 - bend0) * u1;
    if (teeth) { // two swept leaflets
      const e = at(u1 + 0.75 / n); for (const s of [-1, 1]) G.leaf(a, [b[0] + sx * w * s, b[1] - w * 0.3, b[2] + sz * w * s], e, c0, mul(c1, 1.15), c1, b0, b1, b1); // long leaflets that overlap the next pair, so the frond reads whole
    } else { // a flat blade in two halves
      const v = w * 0.8, w1 = wide * 0.8 * Math.sin(Math.PI * (0.12 + 0.82 * u1)) * (i === n - 1 ? 0 : 1), L = [a[0] + sx * v, a[1] - v * 0.2, a[2] + sz * v], Rr = [a[0] - sx * v, a[1] - v * 0.2, a[2] - sz * v];
      G.leaf(L, [b[0] + sx * w1, b[1] - w1 * 0.2, b[2] + sz * w1], Rr, c0, c1, c0, b0, b1, b0); if (w1 > 0) G.leaf(Rr, [b[0] + sx * w1, b[1] - w1 * 0.2, b[2] + sz * w1], [b[0] - sx * w1, b[1] - w1 * 0.2, b[2] - sz * w1], c0, c1, c1, b0, b1, b1);
    }
  }
}
// a tapered bent limb from a to b with `n` sides
function limb(G, a, b, r0, r1, n, c0, c1, b0, b1) {
  let dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2]; const l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l;
  let sx = -dz, sz = dx; const sl = Math.hypot(sx, sz); if (sl < 1e-3) { sx = 1; sz = 0; } else { sx /= sl; sz /= sl; }
  const ux = dy * sz, uy = dz * sx - dx * sz, uz = -dy * sx;
  const at = (p, r, i) => { const q = i / n * TAU, c = Math.cos(q) * r, s = Math.sin(q) * r; return [p[0] + sx * c + ux * s, p[1] + uy * s, p[2] + sz * c + uz * s]; };
  for (let i = 0; i < n; i++) { const A = at(a, r0, i), B = at(a, r0, i + 1), C = at(b, r1, i + 1), E = at(b, r1, i), k = 0.75 + 0.5 * ((i * 5) % 4) / 3; G.tri(A, C, B, mul(c0, k), mul(c1, k), mul(c0, k), b0, b1, b0); G.tri(A, E, C, mul(c0, k), mul(c1, k), mul(c1, k), b0, b1, b1); }
}

function treeFern(lite) {
  const G = builder(true), R = mulberry32(11);
  const top = [0.34, 3.1, 0.1], m1 = [0.02, 1.1, 0.0], m2 = [0.12, 2.2, 0.03], sides = lite ? 3 : 5;
  if (lite) limb(G, [0, -0.2, 0], top, 0.26, 0.15, 3, TRUNK, TRUNK, 0, 0.25);
  else { limb(G, [0, -0.2, 0], m1, 0.30, 0.21, sides, mul(TRUNK, 0.6), TRUNK, 0, 0.05); limb(G, m1, m2, 0.24, 0.18, sides, mul(TRUNK, 0.7), mul(TRUNK, 1.4), 0.05, 0.12); limb(G, m2, top, 0.20, 0.17, sides, mul(TRUNK, 0.8), mul(TRUNK, 1.6), 0.12, 0.25); }
  // two tiers: long hanging fronds below, shorter lighter ones arching above them
  const low = lite ? 5 : 9, up = lite ? 4 : 7;
  for (let i = 0; i < low; i++) { const a = i / low * TAU + R() * 0.55; frond(G, top[0], top[1] - 0.12, top[2], a, 1.8 + R() * 0.9, 0.35 + R() * 0.35, 1.7 + R() * 0.8, lite ? 0.42 : 0.34, lite ? 3 : 6, 0.3, 0.5 + R() * 0.25, !lite); }
  for (let i = 0; i < up; i++) { const a = (i + 0.5) / up * TAU + R() * 0.5; frond(G, top[0], top[1] + 0.12, top[2], a, 1.2 + R() * 0.7, 0.95 + R() * 0.4, 0.75 + R() * 0.45, lite ? 0.36 : 0.27, lite ? 2 : 4, 0.3, 0.9 + R() * 0.35, !lite); }
  if (!lite) for (let i = 0; i < 3; i++) frond(G, top[0], top[1] + 0.1, top[2], i * 2.1 + 0.4, 0.55, 0.95, 0.05, 0.1, 2, 0.3, 1.5, false); // young fronds standing up
  return G.geo();
}
function groundFern(lite) {
  const G = builder(true), R = mulberry32(23), n = lite ? 5 : 8;
  for (let i = 0; i < n; i++) { const a = i / n * TAU + R() * 0.5; frond(G, 0, 0.04, 0, a, 0.6 + R() * 0.35, 0.55 + R() * 0.3, 0.45, lite ? 0.2 : 0.19, lite ? 2 : 3, 0.1, 0.8 + R() * 0.45, !lite); }
  return G.geo();
}
function emberGrass(lite) {
  const G = builder(true), R = mulberry32(37), n = lite ? 5 : 16;
  for (let i = 0; i < n; i++) {
    const a = R() * TAU, d = R() * 0.22, x = Math.cos(a) * d, z = Math.sin(a) * d, h = 0.32 + R() * 0.38, o = 0.1 + R() * 0.22, w = lite ? 0.05 : 0.028, yaw = a + (R() - 0.5);
    G.leaf([x - Math.sin(yaw) * w, -0.03, z + Math.cos(yaw) * w], [x + Math.cos(yaw) * o, h, z + Math.sin(yaw) * o], [x + Math.sin(yaw) * w, -0.03, z - Math.cos(yaw) * w], [0.030, 0.008, 0.010], mul(TIP, 0.8 + R() * 0.7), [0.030, 0.008, 0.010], 0, 1, 0);
  }
  return G.geo();
}
function glassBush(lite) {
  const G = builder(true), R = mulberry32(41), n = lite ? 8 : 26;
  for (let i = 0; i < n; i++) { // sharp black leaves of glass in a dome
    const a = i * 2.4 + R(), e = 0.25 + R() * 1.2, l = 0.55 + R() * 0.45, ce = Math.cos(e), dx = Math.cos(a) * ce, dz = Math.sin(a) * ce, dy = Math.sin(e), w = lite ? 0.2 : 0.11;
    const base = [dx * 0.1, 0.1 + dy * 0.1, dz * 0.1], tip = [dx * l, 0.1 + dy * l, dz * l], m = [dx * l * 0.45, 0.1 + dy * l * 0.45, dz * l * 0.45], k = 0.7 + R() * 0.8, red = R() < 0.14;
    const c = red ? HOT : mul(SHEEN, k * 0.55);
    G.leaf(base, [m[0] - Math.sin(a) * w, m[1], m[2] + Math.cos(a) * w], tip, mul(GLASS, 0.6), mul(GLASS, k), c, 0.05, 0.2, 0.45);
    if (!lite) G.leaf(base, tip, [m[0] + Math.sin(a) * w, m[1], m[2] - Math.cos(a) * w], mul(GLASS, 0.6), c, mul(GLASS, k * 1.5), 0.05, 0.45, 0.2);
  }
  return G.geo();
}
function charTree(lite) {
  const G = builder(true), R = mulberry32(53), sides = lite ? 3 : 5;
  const p1 = [0.1, 1.4, -0.05], p2 = [-0.12, 2.7, 0.08], p3 = [0.18, 3.9, 0.0];
  limb(G, [0, -0.2, 0], p1, 0.27, 0.17, sides, mul(CHAR, 0.7), CHAR, 0, 0.05); limb(G, p1, p2, 0.17, 0.12, sides, CHAR, mul(CHAR, 1.4), 0.05, 0.15); limb(G, p2, p3, 0.12, 0.03, sides, CHAR, mul(CHAR, 2), 0.15, 0.35);
  const n = lite ? 4 : 8;
  for (let i = 0; i < n; i++) {
    const from = [p1, p2, p2, p1, p3, p2, p1, p3][i], a = i * 2.3 + R(), l = 0.8 + R() * 0.8, mid = [from[0] + Math.cos(a) * l * 0.65, from[1] + l * 0.25, from[2] + Math.sin(a) * l * 0.65], end = [mid[0] + Math.cos(a + 0.6) * l * 0.35, mid[1] + l * 0.55, mid[2] + Math.sin(a + 0.6) * l * 0.35];
    limb(G, from, mid, 0.085, 0.05, 3, CHAR, mul(CHAR, 1.3), 0.1, 0.3); limb(G, mid, end, 0.05, 0.012, 3, mul(CHAR, 1.3), HOT, 0.3, 0.55);
    if (!lite) { const tw = [mid[0] + Math.cos(a - 1.1) * 0.45, mid[1] + 0.3, mid[2] + Math.sin(a - 1.1) * 0.45]; limb(G, mid, tw, 0.035, 0.008, 3, CHAR, CHAR, 0.3, 0.6); }
    const s = lite ? 0.11 : 0.075; // the glowing bud
    const t = [end[0], end[1] + s * 1.7, end[2]], a0 = [end[0] + s, end[1], end[2]], b0 = [end[0] - s * 0.5, end[1], end[2] + s * 0.87], c0 = [end[0] - s * 0.5, end[1], end[2] - s * 0.87];
    G.tri(a0, t, b0, BUD, BUD, BUD, 0.55); G.tri(b0, t, c0, BUD, BUD, BUD, 0.55); G.tri(c0, t, a0, BUD, BUD, BUD, 0.55);
  }
  return G.geo();
}

/* ---------- where each plant grows (x, z in land-size-1 metres, as bigflora.js asks): 0..1 ---------- */
const C = D.crater;
const dC = (x, z) => Math.hypot(x - C.x, z - C.z);
/** 1 on an archer's herd stage (12..46 m in front, 17 m to each side): trunks keep off it. */
function stage(x, z) {
  x *= K; z *= K; // the stations are in world metres
  for (const I of ISLANDS) { const s = I.station, f = (z - s.z) * (Math.cos(s.yaw) > 0 ? -1 : 1), side = Math.abs(x - s.x); if (f > -4 && f < 46 && side < 17) return 1; }
  return 0;
}
const patch = (x, z, k, o) => noise2(x * k + o, z * k - o * 1.7);
export const plants = [
  { name: 'treefern', geo: () => treeFern(false), lite: () => treeFern(true), card: { h: 4.4, w: 4.6 }, count: 130, near: 34, far: 85, sway: 0.45, shadow: true, scale: [0.75, 1.45], r: 0.4,
    place: (x, z) => (stage(x, z) || dC(x, z) < 52 ? 0 : smooth(0.05, 0.45, patch(x, z, 0.045, 3))) },
  { name: 'redfern', geo: () => groundFern(false), lite: () => groundFern(true), card: { h: 0.9, w: 1.7 }, count: 900, near: 22, far: 55, sway: 0.6, shadow: false, scale: [0.6, 1.35], r: 0,
    place: (x, z) => (dC(x, z) < 42 ? 0 : (stage(x, z) ? 0.25 : 1) * smooth(-0.05, 0.4, patch(x, z, 0.075, 9))) },
  { name: 'embergrass', geo: () => emberGrass(false), lite: () => emberGrass(true), card: { h: 0.65, w: 0.8 }, count: 2600, near: 20, far: 48, sway: 1, shadow: false, scale: [0.6, 1.3], r: 0,
    place: (x, z) => (dC(x, z) < 38 ? 0 : (stage(x, z) ? 0.55 : 1) * (0.08 + 0.92 * smooth(-0.15, 0.35, patch(x, z, 0.06, 21)))) },
  { name: 'glassbush', geo: () => glassBush(false), lite: () => glassBush(true), card: { h: 1.1, w: 1.8 }, count: 280, near: 26, far: 70, sway: 0.12, shadow: true, scale: [0.6, 1.5], r: 0,
    place: (x, z) => (dC(x, z) < 34 ? 0 : (stage(x, z) ? 0.12 : 1) * (dC(x, z) < 52 ? 0.8 : smooth(0, 0.45, -patch(x, z, 0.055, 4)))) },
  { name: 'chartree', geo: () => charTree(false), lite: () => charTree(true), card: { h: 4.5, w: 3.4 }, count: 60, near: 36, far: 100, sway: 0.2, shadow: true, scale: [0.8, 1.5], r: 0.35,
    place: (x, z) => { const d = dC(x, z); if (stage(x, z) || d < 34) return 0; const vents = smooth(34, 14, Math.hypot(x + 68, z - 2)); return clamp(Math.max(vents, smooth(60, 45, d)) * smooth(-0.1, 0.4, patch(x, z, 0.09, 31)), 0, 1); } },
];

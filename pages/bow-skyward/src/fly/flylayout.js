// FLY MODE world plan (CONTRACT-FLY.md, owner: LAY). Pure data and maths: no three, runs in node, same input = same answer.
// The chain: a group of dinosaurs every 61..89 m on a big island, left and right of the lane in turns; small islands between;
// far islands and tall mesas for depth; a lane-wide arch every 410..590 m, standing on two small islands.
import { mulberry32, clamp, smooth, TAU } from '../layout.js';
import { KINDS } from '../kinds.js';

export const FLY_Z = -2000, PIECE = 120, VIEW = 420, RIDE_Y = 16;

// h = drawn height (m), small kinds enlarged: at 120 m on a 638 px screen (fov 62) every one is 16..24 px. r = footprint radius.
const K = (h, r, ring) => ({ h, r, ring });
export const KIND_FLY = {
  longneck: K(5.3, 3.8, 1.25), flyer: K(3.8, 3, 0.8), runner: K(3.8, 2, 0.8), horn: K(4.4, 3, 1),
  plate: K(4.4, 3.2, 1), rex: K(5.1, 3.6, 1.25), raptor: K(3.9, 2.2, 0.8), spino: K(5.1, 3.8, 1.25),
};
for (const k in KIND_FLY) KIND_FLY[k].big = !!KINDS[k].big;
const NAMES = Object.keys(KIND_FLY);

// Island templates (body radius 14 * sc). admin default: ISLE makes 10 and 11 the two tall mesas.
export const TALL_T = [10, 11];
const R0 = 14, STEP = 75, FIRST = 45, ARCH_STEP = 500, ARCH_SC = 2, ARCH_Y = -6;

export function toWorld(o, s, out) { out.x = o.tx; out.y = o.ty; out.z = FLY_Z - (o.d - s); return out; }

const rng = (seed, salt, n) => {
  const r = mulberry32((Math.imul(seed | 0, 73856093) ^ Math.imul(salt, 19349663) ^ Math.imul(n | 0, 83492791)) >>> 0);
  r(); r(); return r;
};
const range = (r, a, b) => a + (b - a) * r();

// Smooth cruise height, 13.5..18.5.
export function rideY(seed, d) {
  const p = ((seed | 0) % 997) * 0.618;
  return RIDE_Y + 1.6 * Math.sin((d / 410) * TAU + p) + 0.9 * Math.sin((d / 170) * TAU + p * 2.7);
}

const groupD = (seed, n) => FIRST + n * STEP + range(rng(seed, 1, n), -7, 7);
const hostD = (seed, n) => groupD(seed, n) + 5;
function archD(seed, n) { // half way between two groups
  const g = Math.floor((330 + n * ARCH_STEP - FIRST) / STEP); // 6 or 7 groups apart
  return (hostD(seed, g) + hostD(seed, g + 1)) / 2;
}
const nearArch = (seed, d) => {
  const n = Math.round((d - 330) / ARCH_STEP);
  for (let i = Math.max(0, n - 1); i <= n + 1; i++) if (Math.abs(archD(seed, i) - d) < 60) return true;
  return false;
};

// Kinds come in shuffled bags of 8, so every kind shows often and none twice in a row.
function bag(seed, b) {
  const r = rng(seed, 3, b), a = NAMES.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
function kindAt(seed, m) {
  const b = Math.floor(m / 8), a = bag(seed, b);
  if (b > 0 && a[0] === bag(seed, b - 1)[7]) [a[0], a[1]] = [a[1], a[0]];
  return a[m % 8];
}

// The big island of group n (pure; neighbours ask for it too).
function host(seed, n) {
  const r = rng(seed, 4, n), side = n & 1 ? 1 : -1, d = hostD(seed, n);
  const m0 = Math.floor(n / 3) * 7 + [0, 3, 5][((n % 3) + 3) % 3], count = ((n % 3) + 3) % 3 === 0 ? 3 : 2;
  const kinds = [];
  if (n >= 0) for (let j = 0; j < count; j++) kinds.push(kindAt(seed, m0 + j));
  const huge = kinds.some((k) => KIND_FLY[k].big || k === 'longneck');
  let sc = huge ? range(r, 2.15, 2.45) : range(r, 1.8, 2.15);
  if (nearArch(seed, d)) sc = Math.min(sc, 1.85);
  const t = Math.floor(r() * 10), tx = side * range(r, 32, 38), ty = range(r, -6, 3);
  const rot = t === 4 || t === 6 ? (r() - 0.5) * 1.6 : r() * TAU; // 4 and 6 have tall rock horns on their far rim (local -Z): they stay behind the dinosaurs
  return { t, tx, ty, d, rot, sc, tall: false, side, kinds };
}

// Shrink an island until it stands free of the big islands and arch feet; null when there is no room.
function fit(seed, n, o, min) {
  for (let i = n - 2; i <= n + 2; i++) {
    const h = host(seed, i);
    o.sc = Math.min(o.sc, (Math.hypot(o.tx - h.tx, o.d - h.d) - h.sc * R0) / R0);
  }
  return o.sc >= min ? o : null;
}
const isle = (r, tx, ty, d, sc, tall = false) => ({ t: tall ? TALL_T[Math.floor(r() * TALL_T.length)] : Math.floor(r() * 10), tx, ty, d, rot: r() * TAU, sc, tall });

// Everything that belongs to group n: its big island, its animals, and the scenery up to the next group.
function group(seed, n, out) {
  const h = host(seed, n), r = rng(seed, 5, n), side = h.side, mid = (h.d + hostD(seed, n + 1)) / 2;
  out.isles.push({ t: h.t, tx: h.tx, ty: h.ty, d: h.d, rot: h.rot, sc: h.sc, tall: false });
  const gd = groupD(seed, n), off = [-8, 4, -2];
  h.kinds.forEach((kind, i) => {
    const f = KIND_FLY[kind], scale = range(r, 0.94, 1.06), fly = kind === 'flyer';
    out.spawns.push({
      kind, d: gd + i * 5,
      tx: fly ? side * range(r, 30, 44) : h.tx + side * off[i] + range(r, -1, 1),
      ty: fly ? range(r, 14, 25) : h.ty, // the flyer is in the air, all others stand on the flat top
      yaw: (r() < 0.5 ? -1 : 1) * range(r, 0.9, 2.2), scale, h: f.h * scale, r: f.r * scale, i, look: r(),
    });
  });
  const add = (o) => { if (o) out.isles.push(o); };
  // small stepping stone low under the lane (never between an arch's feet)
  if (!nearArch(seed, mid)) add(fit(seed, n, isle(r, range(r, -10, 10), range(r, -16, -7), mid + range(r, -6, 6), range(r, 0.75, 1.05)), 0.7));
  // small one on the far side of this big island
  add(fit(seed, n, isle(r, -side * range(r, 62, 85), range(r, -14, 7), h.d + range(r, -12, 12), range(r, 0.8, 1.3)), 0.7));
  // far islands for depth, both sides
  for (const s of [side, -side]) add(fit(seed, n, isle(r, s * range(r, 105, 170), range(r, -16, 8), mid + range(r, -28, 28), range(r, 1.0, 2.2)), 0.7));
  // tall mesa landmark, every third group, left and right in turns
  if (((n % 3) + 3) % 3 === 1) add(fit(seed, n, isle(r, (Math.floor(n / 3) & 1 ? 1 : -1) * range(r, 74, 100), range(r, 22, 36), mid + range(r, -10, 10), range(r, 1.1, 1.7), true), 0.9));
}

const cache = new Map(); // the last 12 pieces
export function piece(seed, k) {
  const key = `${seed | 0}:${k}`;
  let p = cache.get(key);
  if (p) return p;
  const d0 = k * PIECE, d1 = d0 + PIECE, all = { isles: [], spawns: [] };
  for (let n = Math.floor((d0 - FIRST) / STEP) - 2; n <= Math.floor((d1 - FIRST) / STEP) + 2; n++) group(seed, n, all);
  const arches = [];
  for (let n = Math.max(0, Math.floor((d0 - 330) / ARCH_STEP) - 1); n <= Math.floor((d1 - 330) / ARCH_STEP) + 1; n++) {
    const d = archD(seed, n);
    arches.push({ tx: 0, ty: ARCH_Y, d, rot: 0, sc: ARCH_SC });
    const r = rng(seed, 6, n);
    for (const s of [-1, 1]) all.isles.push(isle(r, s * 30, ARCH_Y, d, 0.7));
  }
  const mine = (o) => o.d >= d0 && o.d < d1;
  p = { k, d0, isles: all.isles.filter(mine), arches: arches.filter(mine), spawns: all.spawns.filter(mine).sort((a, b) => a.d - b.d) };
  cache.set(key, p);
  if (cache.size > 12) cache.delete(cache.keys().next().value);
  return p;
}

// Soft sideways push (m/s, + = right) away from arch legs and anything high within 40 m. One shared object, no allocation:
// use it as a number (x += push(...) * dt) or read .x / .force.
const PUSH = { x: 0, force: 0, valueOf() { return this.x; } };
export function push(seed, d, x) {
  let f = 0;
  for (let k = Math.floor((d - 8) / PIECE); k <= Math.floor((d + 40) / PIECE); k++) {
    const p = piece(seed, k);
    for (let i = 0; i < p.arches.length; i++) {
      const a = p.arches[i], ahead = a.d - d;
      if (ahead < -8 || ahead > 40) continue;
      const off = x - a.tx, over = Math.abs(off) - (13 * a.sc - 4);
      if (over > 0) f -= Math.sign(off) * over * 3 * (1 - smooth(10, 40, ahead));
    }
    for (let i = 0; i < p.isles.length; i++) {
      const o = p.isles[i], ahead = o.d - d, R = o.sc * R0;
      if (o.ty <= RIDE_Y - 6 || ahead < -R || ahead > 40 + R) continue;
      const off = x - o.tx, over = R + 3 - Math.abs(off);
      if (over > 0) f += (off < 0 ? -1 : 1) * over * 2 * (1 - smooth(10, 40, ahead - R));
    }
  }
  PUSH.x = PUSH.force = clamp(f, -14, 14);
  return PUSH;
}

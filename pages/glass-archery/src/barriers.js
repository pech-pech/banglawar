// Barriers of the score attack (slice 7), pure: no THREE, no DOM. What they are, where they stand, how they move and
// where an arrow meets them. rules.js imports this file, never the other way round.
import { YARD, HALLS, ZONE_Z, BOW, AH, BLOCK_T, mulberry32, clamp } from './layout.js';

export const BAR_TYPES = ['slide', 'bumper', 'paddle', 'ring', 'gate', 'portal'];   // order of first appearance
export const BAR_COLOR = { slide: 0xffb52e, paddle: 0x4fdcf0, gate: 0xff5fae, bumper: 0xff8a3d, portal: 0xa77bff, ring: 0xffd23e };
export const BAR_NAME = { slide: 'Sliding wall', paddle: 'Spinning paddle', gate: 'Gate', bumper: 'Bumper', portal: 'Portal pair', ring: 'Bonus ring' };
export const BAR_H = 1.35;
export const GATE_JAMB = { w: 0.35, d: 0.45 };      // along and across the gate; they stand outside the leaf's width b.w
export const GATE_WARN = 0.5, GATE_EASE = 0.25;
const SLIDE = { w: 2.2, d: 0.32, amp: 1.3, v: [1.5, 3] }, PADDLE = { w: 2.2, d: 0.28, rate: [20, 45] }, GATE = { w: 1.7, d: 0.3 };
const BUMP_R = 0.42, MOUTH = 0.78, HOOP = 0.62, HOOP_D = 0.12, MOUTH_D = 0.4;
const EPS = 3e-8, FLAT = 1e-9, TOUCH = 1e-7, DEEP = 1e-4;
/* gaps when placing */
const GLASS_GAP = 0.3, BLOCK_GAP = 0.45, BAR_GAP = 0.5, WALL_GAP = 0.5, SPOT_GAP = 0.15, BOW_GAP = 1;
const HIDE_GAP = (BAR_H - AH) / Math.tan(46 * Math.PI / 180) + 0.05;    // same ray as the blockers' HIDE_GAP in rules.js
const TAU = Math.PI * 2;

/** The Barriers sliders in one object. tw(key) reads a tweak. */
export function barrierCfg(tw) {
  const g = (key, def) => { const v = Number(tw ? tw(key, def) ?? def : def); return Number.isFinite(v) ? v : def; };
  const on = {};
  for (const t of BAR_TYPES) on[t] = g('bar' + t[0].toUpperCase() + t.slice(1), 1) >= 0.5;
  return { amount: g('barriers', 1), mix: g('barMix', 1) >= 0.5 ? 1 : 0, on, slideSpeed: g('slideSpeed', 1), paddleSpeed: g('paddleSpeed', 1),
    gateShut: g('gateShut', 2), gateOpen: g('gateOpen', 2), bumpBoost: g('bumpBoost', 1.3), bumpTime: g('bumpTime', 2) };
}

/** How many on stage n (from 1): 1,1,2,2,3,3,3.. times the amount. */
export const countFor = (n, cfg) => clamp(Math.round(Math.min(3, Math.ceil(Math.max(1, n) / 2)) * (cfg?.amount ?? 1)), 0, 6);

const rngOf = (seed, n, salt) => mulberry32((Math.imul(seed ^ salt, 2654435761) + Math.imul(n | 0, 40503)) >>> 0);

/** Which types stand on stage n. The new one comes first. */
export function typesFor(seed, n, cfg) {
  const on = BAR_TYPES.filter((t) => cfg?.on?.[t] ?? true), count = on.length ? countFor(n, cfg) : 0, out = [];
  const rng = rngOf(seed, n, 0x7ba44e), k = Math.max(1, Math.round(n)), intro = !cfg?.mix && k <= on.length;
  const pool = intro ? on.slice(0, k) : on;
  if (intro && count) out.push(on[k - 1]);
  while (out.length < count) {                          // distinct while there are any, then again from the pool
    const left = pool.filter((t) => !out.includes(t)), from = left.length ? left : pool;
    out.push(from[Math.floor(rng() * from.length)]);
  }
  return out;
}

/* ---- the clock ---- */
/** Where a barrier stands at stage time t. */
export function poseOf(b, t, out = {}) {
  out.x = b.x; out.z = b.z; out.ang = b.ang; out.open = 0; out.warn = false;
  if (b.type === 'slide') {
    const q = b.amp > 0 ? b.amp * Math.sin(b.v / b.amp * t + b.ph) : 0;
    out.x += b.ax * q; out.z += b.az * q;
  } else if (b.type === 'paddle') out.ang = b.ang0 + b.rate * t;
  else if (b.type === 'gate') {
    const all = b.shut + b.open, u = (((t + b.ph) % all) + all) % all, up = u < b.shut;
    out.open = up ? 0 : 1;
    out.warn = (up ? b.shut : all) - u <= GATE_WARN;
    /* sinks just after it opens and is all the way up again when it shuts: what bounces is always seen standing */
    const k = up ? 1 : Math.max(0, 1 - (u - b.shut) / GATE_EASE, 1 - (all - u) / GATE_EASE);
    out.k = k * k * (3 - 2 * k);
  }
  return out;
}

/* ---- the ray ---- */
const hit = { t: 0, nx: 0, nz: 0, ux: 0, uz: 0, bar: -1 }, pose = {}, sd = { f: 0, nx: 0, nz: 0 };
const take = (t, nx, nz, bar, ux = 0, uz = 0) => { hit.t = t; hit.nx = nx; hit.nz = nz; hit.bar = bar; hit.ux = ux; hit.uz = uz; };

/* Signed distance to a w x d box turned by its cos, sin; outward direction in sd. */
function boxDist(rx, rz, c, s, w, d) {
  const px = rx * c + rz * s, pz = rz * c - rx * s, qx = Math.abs(px) - w / 2, qz = Math.abs(pz) - d / 2;
  let gx = 0, gz = 0;
  if (qx > 0 && qz > 0) { sd.f = Math.hypot(qx, qz); gx = qx / sd.f; gz = qz / sd.f; }
  else if (qx > qz) { sd.f = qx; gx = 1; }
  else { sd.f = qz; gz = 1; }
  if (px < 0) gx = -gx;
  if (pz < 0) gz = -gz;
  sd.nx = gx * c - gz * s; sd.nz = gx * s + gz * c;
}

/* Slide and paddle. In the box's own frame the arrow runs a curve bent by at most K, and the distance to a convex box
   never falls below its tangent, so f + c h - K h^2 / 2 bounds it from below: each step goes to where that bound is 0
   (or f / (1 + vmax / speed), if longer) and can never jump past a touch. */
function castMover(b, i, x, z, dx, dz, t0, s0, speed, skip) {
  const slide = b.type === 'slide', big = b.r + (slide ? b.amp : 0) + 1e-3, ox = b.x - x, oz = b.z - z;
  const along = ox * dx + oz * dz, side = ox * dz - oz * dx, k = big * big - side * side;
  if (k <= 0) return;
  const half = Math.sqrt(k), end = Math.min(hit.t, along + half);
  let t = Math.max(0, along - half);
  if (t >= end) return;
  const inv = 1 / speed, om = slide ? (b.amp > 0 ? b.v / b.amp : 0) : b.rate, vmax = slide ? b.v : Math.abs(om) * b.r;
  const K = slide ? b.v * om * inv * inv : om * om * inv * inv * big + 2 * Math.abs(om) * inv, slow = 1 + vmax * inv;
  let c = Math.cos(b.ang), s = Math.sin(b.ang), out = t > 0, free = false;
  for (let n = 0; n < 2000 && t < end; n++) {
    const T = t0 + (s0 + t) * inv;
    let rx = x + dx * t - b.x, rz = z + dz * t - b.z, ux, uz;
    if (slide) {
      const a = om * T + b.ph, q = b.amp * Math.sin(a), v = b.v * Math.cos(a);
      rx -= b.ax * q; rz -= b.az * q; ux = b.ax * v; uz = b.az * v;
    } else { const a = b.ang0 + om * T; c = Math.cos(a); s = Math.sin(a); ux = -om * rz; uz = om * rx; }
    if (speed === Infinity) ux = uz = 0;
    boxDist(rx, rz, c, s, b.w, b.d);
    const f = sd.f, g = (dx - ux * inv) * sd.nx + (dz - uz * inv) * sd.nz;      // how fast the gap grows
    if (!out) {                                        // began inside, or has just left it: nothing counts until it is clear
      if (f < -DEEP || (free && f < DEEP)) { t += Math.max(1e-4, Math.abs(f) / slow); continue; }
      if (skip && !free && f < DEEP && g <= 0) { free = true; t += 1e-4; continue; }
      out = true;
    }
    if (f < TOUCH) {
      if (g < 0) { take(t, sd.nx, sd.nz, i, ux, uz); return; }
      t += Math.max(1e-6, K > 1e-12 ? 2 * g / K : Infinity);
      continue;
    }
    const root = Math.sqrt(g * g + 2 * K * f);
    const step = g < 0 ? 2 * f / (root - g) : K > 1e-12 ? (g + root) / K : Infinity;
    t += Math.max(step, f / slow);
  }
}

/* Standing box (gate leaf, jambs): slab test in its own axes. test(t): is it solid when the arrow gets there. */
function castBox(b, i, off, w, d, x, z, dx, dz, solid) {
  const c = Math.cos(b.ang), s = Math.sin(b.ang), rx = x - b.x, rz = z - b.z;
  const px = rx * c + rz * s - off, pz = rz * c - rx * s, ux = dx * c + dz * s, uz = dz * c - dx * s;
  let ax = -Infinity, bx = Infinity, az = -Infinity, bz = Infinity;
  if (Math.abs(ux) < FLAT) { if (Math.abs(px) >= w / 2) return; }
  else { const m = -px / ux, n = w / 2 / Math.abs(ux); ax = m - n; bx = m + n; }
  if (Math.abs(uz) < FLAT) { if (Math.abs(pz) >= d / 2) return; }
  else { const m = -pz / uz, n = d / 2 / Math.abs(uz); az = m - n; bz = m + n; }
  const enter = Math.max(ax, az), exit = Math.min(bx, bz);
  if (enter < -EPS || exit <= enter + EPS || enter >= hit.t || (solid && !solid(Math.max(0, enter)))) return;
  const nx = ax >= az - EPS ? -Math.sign(ux) : 0, nz = az >= ax - EPS ? -Math.sign(uz) : 0, l = Math.hypot(nx, nz) || 1;
  take(Math.max(0, enter), (nx * c - nz * s) / l, (nx * s + nz * c) / l, i);
}

function castPost(b, i, x, z, dx, dz) {
  const px = b.x - x, pz = b.z - z, along = px * dx + pz * dz, side = px * dz - pz * dx, k = b.r * b.r - side * side;
  if (along <= 0 || k <= 0) return;
  const half = Math.sqrt(k), t = Math.max(0, along - half);
  if (along - half < -EPS || 2 * half <= EPS || t >= hit.t) return;
  const nx = dx * t - px, nz = dz * t - pz, l = Math.hypot(nx, nz);
  take(t, nx / l, nz / l, i);
}

/** Earliest touch within maxT, or null. bar = index in list. The barriers stand where poseOf(b, t0 + (s0 + t) / speed)
 *  says; speed = Infinity: frozen at t0. skip = the barrier (index or object) the ray has just bounced off.
 *  Portals and rings stop nothing: see portalAt and ringCross. */
export function castBarriers(x, z, dx, dz, maxT, list, t0 = 0, s0 = 0, speed = Infinity, skip = -1) {
  hit.t = maxT; hit.bar = -1;
  for (let i = 0; i < list.length; i++) {
    const b = list[i];
    if (b.type === 'slide' || b.type === 'paddle') castMover(b, i, x, z, dx, dz, t0, s0, speed, skip === i || skip === b);
    else if (b.type === 'bumper') castPost(b, i, x, z, dx, dz);
    else if (b.type === 'gate') {
      const ox = b.x - x, oz = b.z - z, side = ox * dz - oz * dx;
      if (Math.abs(side) > b.r) continue;
      castBox(b, i, 0, b.w, b.d, x, z, dx, dz, (t) => !poseOf(b, t0 + (s0 + t) / speed, pose).open);
      const off = (b.w + GATE_JAMB.w) / 2;
      castBox(b, i, off, GATE_JAMB.w, GATE_JAMB.d, x, z, dx, dz);
      castBox(b, i, -off, GATE_JAMB.w, GATE_JAMB.d, x, z, dx, dz);
    }
  }
  return hit.bar < 0 ? null : { t: hit.t, nx: hit.nx, nz: hit.nz, bar: hit.bar, ux: hit.ux, uz: hit.uz, free: list[hit.bar].type === 'bumper' };
}

/** Distance along the ray to where it goes through the hoop, or -1. */
export function ringCross(b, x, z, dx, dz, len) {
  const c = Math.cos(b.ang), s = Math.sin(b.ang), v = dz * c - dx * s;
  if (Math.abs(v) < FLAT) return -1;
  const k = ((b.z - z) * c - (b.x - x) * s) / v;
  if (k < 0 || k > len) return -1;
  return Math.abs((x + dx * k - b.x) * c + (z + dz * k - b.z) * s) <= b.w / 2 ? k : -1;
}

/** Does a wall hit at x, z fall into a mouth? bar = index in list. */
export function portalAt(list, wall, x, z) {
  for (let i = 0; i < list.length; i++) {
    const p = list[i];
    if (p.type !== 'portal') continue;
    for (const from of ['a', 'b']) {
      const m = p[from];
      if (m.wall === wall && Math.abs((x - m.x) * m.nz - (z - m.z) * m.nx) <= p.w / 2) return { bar: i, from };
    }
  }
  return null;
}
/** In at one mouth, out at the other, as through one window: same angle to the face, and the way back is the same line. */
export function portalOut(b, from, x, z, dx, dz) {
  const m = b[from], o = b[from === 'a' ? 'b' : 'a'];
  const v = -(dx * m.nx + dz * m.nz), u = dx * m.nz - dz * m.nx, k = (x - m.x) * m.nz - (z - m.z) * m.nx;
  const ex = v * o.nx - u * o.nz, ez = v * o.nz + u * o.nx, l = Math.hypot(ex, ez) || 1;
  return { x: o.x - k * o.nz, z: o.z + k * o.nx, dx: ex / l, dz: ez / l };
}

/* ---- placing ----
   A foot is what something can ever fill: a point, line or box (corner list p) with a round rim r, and its bounds. */
function foot(p, r) {
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const q of p) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); z0 = Math.min(z0, q[1]); z1 = Math.max(z1, q[1]); }
  return { p, r, x0: x0 - r, x1: x1 + r, z0: z0 - r, z1: z1 + r };
}
const round = (x, z, r) => foot([[x, z]], r);
function box(x, z, ang, w, d) {
  const c = Math.cos(ang) / 2, s = Math.sin(ang) / 2, ax = c * w, az = s * w, bx = -s * d, bz = c * d;
  return foot([[x - ax - bx, z - az - bz], [x + ax - bx, z + az - bz], [x + ax + bx, z + az + bz], [x - ax + bx, z - az + bz]], 0);
}
function edgeDist(q, a, b) {
  const ex = b[0] - a[0], ez = b[1] - a[1], l = ex * ex + ez * ez;
  const k = l ? clamp(((q[0] - a[0]) * ex + (q[1] - a[1]) * ez) / l, 0, 1) : 0;
  return Math.hypot(q[0] - a[0] - ex * k, q[1] - a[1] - ez * k);
}
/* do two corner lists overlap: no edge of either separates them */
function overlap(A, B) {
  for (const [P, Q] of [[A, B], [B, A]]) {
    if (P.length < 3) continue;
    for (let i = 0; i < P.length; i++) {
      const a = P[i], b = P[(i + 1) % P.length], nx = b[1] - a[1], nz = a[0] - b[0];   // outward for this turn of corners
      if (Q.every((q) => (q[0] - a[0]) * nx + (q[1] - a[1]) * nz > 0)) return false;
    }
  }
  return A.length > 2 || B.length > 2;
}
/* Nearer than `need`? */
function near(A, B, need) {
  if (A.x0 - B.x1 >= need || B.x0 - A.x1 >= need || A.z0 - B.z1 >= need || B.z0 - A.z1 >= need) return false;
  const k = need + A.r + B.r;
  for (const [P, Q] of [[A.p, B.p], [B.p, A.p]]) for (const q of P) for (let i = 0; i < Q.length; i++) if (edgeDist(q, Q[i], Q[(i + 1) % Q.length]) < k) return true;
  return overlap(A.p, B.p);
}

/** Everything a barrier can ever fill, as feet (tests and looks may use it). */
export function feetOf(b) {
  if (b.type === 'slide') return [box(b.x, b.z, b.ang, b.w + 2 * b.amp, b.d)];
  if (b.type === 'gate') return [box(b.x, b.z, b.ang, b.w + 2 * GATE_JAMB.w, GATE_JAMB.d)];
  if (b.type === 'ring') return [box(b.x, b.z, b.ang, b.w, b.d)];
  if (b.type === 'portal') return [b.a, b.b].map((m) => box(m.x + m.nx * MOUTH_D / 2, m.z + m.nz * MOUTH_D / 2, Math.atan2(m.nx, -m.nz), b.w, MOUTH_D));
  return [round(b.x, b.z, b.r)];
}

const lerp = (q, k) => q[0] + (q[1] - q[0]) * k;
/* The barrier's own numbers, not yet its place. k = size factor. */
function make(type, rng, cfg, k) {
  const b = { type, x: 0, z: 0, ang: 0, w: 0, d: 0, r: 0, seed: Math.floor(rng() * 4294967296) }, way = rng() < 0.5 ? -1 : 1, q = rng(), ph = rng();
  if (type === 'slide') {
    const alongX = rng() < 0.6;                                      // admin default: a little more often across the shot
    Object.assign(b, { w: SLIDE.w * k, d: SLIDE.d, ang: alongX ? 0 : Math.PI / 2, amp: SLIDE.amp * k, v: lerp(SLIDE.v, q) * (cfg.slideSpeed ?? 1), ph: ph * TAU, ax: alongX ? 1 : 0, az: alongX ? 0 : 1 });
  } else if (type === 'paddle') Object.assign(b, { w: PADDLE.w * k, d: PADDLE.d, ang: ph * TAU, ang0: ph * TAU, rate: way * lerp(PADDLE.rate, q) * Math.PI / 180 * (cfg.paddleSpeed ?? 1) });
  else if (type === 'gate') {
    const shut = Math.max(0.1, cfg.gateShut ?? 2), open = Math.max(0.1, cfg.gateOpen ?? 2);
    Object.assign(b, { w: GATE.w * k, d: GATE.d, ang: way * q * 0.9, shut, open, ph: ph * (shut + open) });      // admin default: up to 50 deg off square
  } else if (type === 'bumper') { b.r = BUMP_R * k; b.w = b.d = 2 * b.r; }
  else if (type === 'ring') { b.w = 2 * HOOP * k; b.d = HOOP_D; b.r = b.w / 2; b.lean = way * q * 0.4; }
  else { b.w = 2 * MOUTH * k; b.d = MOUTH_D; b.r = b.w / 2; }
  if (type === 'slide' || type === 'paddle') b.r = Math.hypot(b.w, b.d) / 2;
  if (type === 'gate') b.r = Math.hypot(b.w + 2 * GATE_JAMB.w, GATE_JAMB.d) / 2;
  return b;
}
function mouth(rng, area, half) {
  const g = half + 0.3, side = area.z1 - area.z0, far = area.x1 - area.x0, p = rng() * (2 * side + far * 1.5);   // the far wall a little more often
  if (p > 2 * side) return { wall: 'F', x: area.x0 + g + rng() * (far - 2 * g), z: area.z0, nx: 0, nz: 1 };
  const left = p < side, z = area.z0 + g + rng() * (side - 2 * g);
  return left ? { wall: 'L', x: area.x0, z, nx: 1, nz: 0 } : { wall: 'R', x: area.x1, z, nx: -1, nz: 0 };
}
/* One random place. false: this one cannot be there at all. */
function seat(b, rng, area) {
  if (b.type === 'portal') {
    b.a = mouth(rng, area, b.w / 2); b.b = mouth(rng, area, b.w / 2);
    b.x = b.a.x; b.z = b.a.z; b.ang = Math.atan2(b.a.nx, -b.a.nz);
    return Math.hypot(b.a.x - b.b.x, b.a.z - b.b.z) >= (b.a.wall === b.b.wall ? 5 : 3);      // round a corner: 3 m, admin default
  }
  const turn = b.type === 'gate' || b.type === 'ring' ? Math.PI / 2 : 0;
  const f = b.type === 'slide' ? feetOf({ ...b, x: 0, z: 0 })[0] : turn ? null : round(0, 0, b.r);
  const hx = f ? f.x1 : b.r, hz = f ? f.z1 : b.r, low = b.type === 'bumper' || b.type === 'ring' ? 0.3 : BOW_GAP;
  const x0 = area.x0 + WALL_GAP + hx, x1 = area.x1 - WALL_GAP - hx, z0 = area.z0 + WALL_GAP + hz, z1 = area.z1 - low - hz;
  if (x1 < x0 || z1 < z0) return false;
  b.x = x0 + rng() * (x1 - x0); b.z = z0 + rng() * (z1 - z0);
  if (b.type === 'ring') b.ang = Math.atan2(BOW.z - b.z, BOW.x - b.x) - Math.PI / 2 + b.lean;    // its face looks at the bow
  return true;
}

/* What stands on the stage already: glass with its whole slide range, blockers in any turn, fires, lanterns. */
function standing(stage) {
  const glass = stage.discs.map((d) => {
    const x = d.x0 ?? d.x, z = d.z0 ?? d.z, ax = d.drift?.ax ?? 0, az = d.drift?.az ?? 0;
    return foot(ax && az ? [[x - ax, z - az], [x + ax, z - az], [x + ax, z + az], [x - ax, z + az]] : [[x - ax, z - az], [x + ax, z + az]], d.r ?? stage.R);
  });
  const rest = (stage.blocks || []).map((b) => ({ gap: BLOCK_GAP, f: b.kind === 'round' ? round(b.cx, b.cz, b.r)
    : b.kind === 'mirror' ? round(b.cx, b.cz, Math.hypot(b.w, b.h ?? BLOCK_T) / 2) : box(b.x + b.w / 2, b.z + b.h / 2, 0, b.w, b.h) }));
  for (const s of [...(stage.lanterns || []), ...(stage.fires || [])]) rest.push({ gap: SPOT_GAP, f: round(s.x, s.z, s.r) });
  return { glass, rest };
}
function fits(b, feet, on, bars) {
  const hides = b.type !== 'portal';
  for (const f of feet) {
    for (const g of on.glass) {
      if (near(f, g, GLASS_GAP)) return false;
      if (hides && g.z0 < f.z0 && g.x1 > f.x0 && g.x0 < f.x1 && f.z0 - g.z1 < HIDE_GAP) return false;
    }
    for (const r of on.rest) if (near(f, r.f, r.gap)) return false;
    for (const o of bars) if (near(f, o, BAR_GAP)) return false;
  }
  return true;
}

const SIZE = { slide: 0, gate: 1, paddle: 2, portal: 3, ring: 4, bumper: 5 };       // the biggest looks for its place first
const SHRINK = [1, 0.8, 0.65], TRIES = 60, ROUNDS = 4;
/** The barriers of stage n, seeded. Reads the stage, never changes it. Fewer than asked only when there is no room.
 *  area: the inner faces of the left, right and far wall and the line the shooting zone starts at. */
export function placeBarriers(seed, n, stage, cfg = barrierCfg(), area = { x0: YARD.x0, x1: YARD.x1, z0: YARD.z0, z1: ZONE_Z }) {
  const types = typesFor(seed, n, cfg);
  if (!types.length) return [];
  const on = standing(stage), rng = rngOf(seed, n, 0x1dea5), order = types.map((_, i) => i).sort((a, b) => SIZE[types[a]] - SIZE[types[b]] || a - b);
  let best = [], most = -1;
  for (let round = 0; round < ROUNDS && most < types.length; round++) {
    const got = [], bars = [];
    let count = 0;
    for (const i of order) for (const k of SHRINK) {
      let b = null;
      for (let t = 0; t < TRIES && !b; t++) {
        const c = make(types[i], rng, cfg, k);
        if (!seat(c, rng, area)) continue;
        const feet = feetOf(c);
        if (fits(c, feet, on, bars)) { b = c; bars.push(...feet); }
      }
      if (b) { got[i] = b; count++; break; }
    }
    if (count > most) { most = count; best = got; }
  }
  const list = best.filter(Boolean);
  let pair = 0;
  for (const b of list) { if (b.type === 'portal') b.pair = ++pair; delete b.lean; }
  return list;
}

/* ---- Big stage (slice 8): three barriers in the doorways, then fixed seats from the picture ---- */
/** How many on stage n of a Big run: 6 on stage 1, 12 from stage 7, times the amount. */
export const countBig = (n, cfg) => clamp(Math.round(Math.min(12, 5 + Math.max(1, n)) * (cfg?.amount ?? 1)), 0, 16);

/* The doorways' own: two slides in the near wall, the gate in the far one. They touch the walls on purpose. */
const DOORS = [{ type: 'slide', x: -7, z: -10, w: 4, d: SLIDE.d, amp: 1.6 }, { type: 'slide', x: 7, z: -10, w: 4, d: SLIDE.d, amp: 1.6 },
  { type: 'gate', x: 0, z: -29, w: 9.3, d: GATE.d }];
/** The doorway barriers as they stand on every Big stage (glass keeps clear of their feet, see feetOf). */
export function doorsBig(seed, n, cfg = barrierCfg()) {
  const rng = rngOf(seed, n, 0xd0025);
  return DOORS.map((at) => {
    const b = make(at.type, rng, cfg, 1);                       // v, ph and seed from the seed; size and place from the table
    Object.assign(b, at, { ang: 0 });
    if (b.type === 'slide') { b.ax = 1; b.az = 0; b.r = Math.hypot(b.w, b.d) / 2; }
    else b.r = Math.hypot(b.w + 2 * GATE_JAMB.w, GATE_JAMB.d) / 2;
    return b;
  }).filter((b) => cfg.on?.[b.type] ?? true);
}

/* type, hall (0 near, 1 middle, 2 far), x, z, size; a portal: the z of its left and right mouth. In the order they come. */
const bump = (x, z, r = BUMP_R) => ({ type: 'bumper', hall: 1, x, z, r });
const SEATS = [
  bump(0, -19.5, 0.6), { type: 'ring', hall: 2, x: 0, z: -38.5 }, { type: 'portal', L: -16.5, R: -40.5 },
  { type: 'paddle', hall: 2, x: -9, z: -36.5, w: 5 }, bump(-7, -22.5), bump(7, -22.5), { type: 'paddle', hall: 2, x: 9, z: -36.5, w: 5 },
  { type: 'ring', hall: 1, x: 0, z: -26 }, { type: 'portal', R: -16.5, L: -38.5 }, bump(-5, -15.5), bump(5, -15.5),
  { type: 'slide', hall: 2, x: 0, z: -33 }];
const JITTER = 1.5, OTHERS = 40;
const hallOf = (z) => HALLS.find((h) => z >= h.z0 && z <= h.z1);

/* The try-th place of a seat: 0 = the seat itself with a little jitter, then anywhere in the same hall. */
function sit(b, s, rng, t) {
  const j = () => (rng() * 2 - 1) * JITTER;
  if (s.type === 'portal') {
    const at = (wall, z0) => {
      const h = hallOf(z0), g = b.w / 2 + 0.3, z = t ? h.z0 + g + rng() * (h.z1 - h.z0 - 2 * g) : clamp(z0 + j(), h.z0 + g, h.z1 - g);
      return wall === 'L' ? { wall, x: YARD.x0, z, nx: 1, nz: 0 } : { wall, x: YARD.x1, z, nx: -1, nz: 0 };
    };
    b.a = at('L', s.L); b.b = at('R', s.R);
    b.x = b.a.x; b.z = b.a.z; b.ang = Math.atan2(b.a.nx, -b.a.nz);
    return;
  }
  const h = HALLS[s.hall], hx = b.type === 'slide' ? b.w / 2 + b.amp : b.r, hz = b.type === 'slide' ? b.d / 2 : b.r;
  const x0 = YARD.x0 + WALL_GAP + hx, x1 = YARD.x1 - WALL_GAP - hx, z0 = h.z0 + WALL_GAP + hz, z1 = h.z1 - WALL_GAP - hz;
  b.x = t ? x0 + rng() * (x1 - x0) : clamp(s.x + j(), x0, x1);
  b.z = t ? z0 + rng() * (z1 - z0) : clamp(s.z + j(), z0, z1);
  if (b.type === 'ring') b.ang = Math.atan2(BOW.z - b.z, BOW.x - b.x) - Math.PI / 2;
}

/** The barriers of a Big stage n, seeded. The doorways' three come first, then the seats in order until countBig. */
export function placeBig(seed, n, stage, cfg = barrierCfg()) {
  const count = countBig(n, cfg);
  if (!count) return [];
  const on = standing(stage), rng = rngOf(seed, n, 0xb16), list = doorsBig(seed, n, cfg).slice(0, count), bars = list.flatMap(feetOf);
  for (const s of SEATS) {
    if (list.length >= count) break;
    if (!(cfg.on?.[s.type] ?? true)) continue;
    const b = make(s.type, rng, cfg, 1);
    if (s.type === 'bumper') { b.r = s.r; b.w = b.d = 2 * s.r; }
    else if (s.type === 'paddle') { b.w = s.w; b.r = Math.hypot(b.w, b.d) / 2; }
    else if (s.type === 'slide') { b.ang = 0; b.ax = 1; b.az = 0; }
    delete b.lean;
    for (let t = 0; t <= OTHERS; t++) {
      sit(b, s, rng, t);
      const feet = feetOf(b);
      if (fits(b, feet, on, bars)) { list.push(b); bars.push(...feet); break; }
    }
  }
  let pair = 0;
  for (const b of list) if (b.type === 'portal') b.pair = ++pair;
  return list;
}

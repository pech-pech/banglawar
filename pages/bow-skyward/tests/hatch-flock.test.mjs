import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFlock } from '../src/hatch/flock.js';
import { aimPose } from '../src/camera.js';
import { TAU, mulberry32, groundY, rimR, ISLANDS, ISLETS } from '../src/layout.js';

// Solid rock: the island body (ground on top, the hanging cone below, as terrain.js profiles it) and the islets.
const prof = (q) => (q < 0.09 ? 1 - 0.05 * q / 0.09 : q < 1 ? 0.95 * Math.pow(1 - (q - 0.09) / 0.91, 1.28) : 0);
function inRock(x, y, z) {
  for (const I of ISLANDS) {
    const dx = x - I.c[0], dz = z - I.c[2], a = Math.atan2(dz, dx), d = Math.hypot(dx, dz), R = rimR(I, a);
    const g = groundY(x, z), top = g ?? I.c[1] - 2.6;
    if (y >= top - 0.5) continue;
    const q = (top - y) / I.depth;
    if (q < 1 && d < R * prof(q) - 0.5) return `island ${I.id}`;
  }
  for (let i = 0; i < ISLETS.length; i++) {
    const L = ISLETS[i], d = Math.hypot(x - L.x, z - L.z), q = (L.y - 0.5 - y) / (L.r * 1.7);
    if (q > 0 && q < 1 && d < L.r * 1.08 * prof(q)) return `islet ${i}`;
  }
  return null;
}
const item = (id, x, y, z, air) => ({ id, kind: 'flyer', air, x, y, z, yaw: 0, pitch: 0, roll: 0, phase: 0, walk: 0, idle: 0, h: 2, r: 3, dying: false, m: {} });

// Vanish points: cloud sea (also under the islands), sky, cliff sides, islet sides; the last few take off from land.
function births() {
  const R = mulberry32(5), out = [];
  const add = (x, y, z, air = true) => {
    if (inRock(x, y, z)) return false;
    const v = { x: (R() - 0.5) * 60, y: air ? (R() - 0.5) * 50 : 0, z: (R() - 0.5) * 60 };
    out.push({ it: item(out.length, x, y, z, air), v }); return true;
  };
  for (const I of ISLANDS) { add(I.c[0] + 6, -46, I.c[2] + 4); add(I.c[0] - 20, -46, I.c[2] + 12); add(I.c[0], -46, I.c[2]) || add(I.c[0] + 4.5, -46, I.c[2]); add(I.c[0] + 25, -46, I.c[2] - 20); }
  while (out.length < 18) add((R() - 0.5) * 500, -46, -107 + (R() - 0.5) * 500);
  while (out.length < 26) { const a = R() * TAU, r = 100 + R() * 200; add(Math.cos(a) * r, -20 + R() * 120, -107 + Math.sin(a) * r); }
  while (out.length < 33) { const I = ISLANDS[out.length % 2], a = R() * TAU, q = 0.05 + R() * 0.6, y = I.c[1] - I.depth * q, r = rimR(I, a) * prof(q) + 1; add(I.c[0] + Math.cos(a) * r, y, I.c[2] + Math.sin(a) * r); }
  while (out.length < 36) { const L = ISLETS[(out.length * 3) % ISLETS.length], a = R() * TAU, r = L.r * 0.9; add(L.x + Math.cos(a) * r, L.y - L.r, L.z + Math.sin(a) * r); }
  for (const [x, z] of [[0, 0], [-32, 6], [10, -250]]) add(x, groundY(x, z), z, false);
  add(ISLETS[3].x + 2, ISLETS[3].y, ISLETS[3].z, false);
  return out;
}

const ASPECT = 475 / 638;
// Is the point in the aim camera's picture (idle aim), and above the horizon?
function seen(station, x, y, z) {
  const P = aimPose(station, ISLANDS[station].station.yaw, 0, 0, ASPECT), fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw), c = Math.cos(P.pitch), s = Math.sin(P.pitch);
  const dx = x - P.pos.x, dy = y - P.pos.y, dz = z - P.pos.z, h = dx * fx + dz * fz, side = dz * fx - dx * fz;
  const fw = h * c + dy * s, up = dy * c - h * s, t = Math.tan(P.fov * Math.PI / 360);
  return fw > 1 && Math.abs(side / fw) < t * ASPECT && Math.abs(up / fw) < t && dy > 0;
}
const far = (station, it) => Math.hypot(it.x - ISLANDS[station].station.x, it.z - ISLANDS[station].station.z);

test('40 flyers: clear of rock, smooth; sky ones come in front of the archer, land ones stay at their spot', () => {
  const ctx = { station: 0 }, flock = createFlock(ctx), list = births(), items = list.map((b) => b.it);
  assert.equal(items.length, 40);
  const spot = items.map((it) => [it.x, it.y, it.z, it.air]);
  for (const b of list) flock.start(b.it, b.v);
  const dt = 1 / 60, dir = items.map(() => null), arrived = items.map(() => Infinity), inView = items.map(() => 0), n = items.map(() => 0);
  const up = items.map(() => Infinity), moved = items.map(() => 0);
  let worstTurn = 0, worstStep = 0, rideAt = 120; const rock = new Set(), bad = [];
  for (let f = 0; f < 300 * 60; f++) {
    const T = f * dt; ctx.station = T < rideAt ? 0 : 1;
    for (let k = 0; k < items.length; k++) {
      const it = items[k], x = it.x, y = it.y, z = it.z, ran = it.air;
      flock.step(it, dt, items);
      for (const q of ['x', 'y', 'z', 'yaw', 'pitch', 'roll', 'phase', 'walk']) assert.ok(Number.isFinite(it[q]), `${q} of ${k} at frame ${f}`);
      const why = inRock(it.x, it.y, it.z); if (why) rock.add(`${k} ${why} t=${T.toFixed(1)}`);
      const dx = it.x - x, dy = it.y - y, dz = it.z - z, len = Math.hypot(dx, dy, dz);
      if (ran === it.air) worstStep = Math.max(worstStep, len);
      if (it.air && ran && len > 1e-4) {
        const v = [dx / len, dy / len, dz / len], p = dir[k];
        if (p) worstTurn = Math.max(worstTurn, Math.acos(Math.min(1, v[0] * p[0] + v[1] * p[1] + v[2] * p[2])) / dt);
        dir[k] = v;
      }
      const [sx, sy, sz, sky] = spot[k];
      if (sky) {
        const s = ctx.station, d = far(s, it);
        if (arrived[k] === Infinity && d > 40 && d < 135 && seen(s, it.x, it.y, it.z)) arrived[k] = T;
        if ((T > 30 && T < rideAt) || T > rideAt + 30) { n[k]++; if (seen(s, it.x, it.y, it.z)) inView[k]++; if (d < 30 || d > 150) bad.push(`${k} ${d.toFixed(0)} m t=${T.toFixed(0)}`); }
      } else {
        if (!it.air) { if (T < 3.9) moved[k] = Math.max(moved[k], Math.hypot(it.x - sx, it.y - sy, it.z - sz)); }
        else if (up[k] === Infinity) up[k] = T;
        if (T > 25) { const d = Math.hypot(it.x - sx, it.z - sz); if (d < 8 || d > 24 || it.y - sy < 5 || it.y - sy > 17) bad.push(`${k} ring ${d.toFixed(1)} up ${(it.y - sy).toFixed(1)} t=${T.toFixed(0)}`); }
      }
    }
  }
  assert.deepEqual([...rock].slice(0, 8), []);
  assert.ok(worstTurn <= 1.5, `turn ${worstTurn}`);
  assert.ok(worstStep <= 45 * dt, `step ${worstStep}`);
  assert.deepEqual(bad.slice(0, 8), []);
  const sky = spot.map((s, k) => (s[3] ? k : -1)).filter((k) => k >= 0), land = spot.map((s, k) => (s[3] ? -1 : k)).filter((k) => k >= 0);
  assert.deepEqual(sky.map((k) => [k, +arrived[k].toFixed(1)]).filter(([, t]) => !(t <= 13)), [], 'late to the picture');
  assert.deepEqual(sky.map((k) => [k, +(inView[k] / n[k]).toFixed(2)]).filter(([, v]) => !(v >= 0.6)), [], 'share of the time in view');
  for (const k of land) { assert.ok(moved[k] < 0.01, `stands ${moved[k]}`); assert.ok(up[k] > 4.5 && up[k] < 5.6, `takes off ${up[k]}`); }
});

test('step does not grow the heap', () => {
  const flock = createFlock({}), items = births().map((b) => (flock.start(b.it, b.v), b.it));
  const run = (n) => { for (let f = 0; f < n; f++) for (let k = 0; k < items.length; k++) flock.step(items[k], 1 / 60, items); };
  run(3000);
  const keys = Object.keys(items[0].m).length;
  globalThis.gc?.(); const before = process.memoryUsage().heapUsed;
  run(3000);
  globalThis.gc?.();
  assert.equal(Object.keys(items[0].m).length, keys);
  assert.ok(process.memoryUsage().heapUsed - before < 8e6);
});

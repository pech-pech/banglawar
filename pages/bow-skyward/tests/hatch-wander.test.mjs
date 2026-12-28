// node --test tests/hatch-wander.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { ISLANDS, ISLETS, LAKE, TAU, mulberry32, islandAt, edgeT, groundY } from '../src/layout.js';
import { createWander } from '../src/hatch/wander.js';

const KINDS = ['longneck', 'runner', 'flyer', 'horn', 'plate', 'rex', 'raptor', 'spino'];
const H = { longneck: 9, runner: 1.8, horn: 3, plate: 4, rex: 5, flyer: 3, raptor: 1.8, spino: 5 };
const GROW = [1, 1.35, 1.8], BLOCKS = [{ x: 0, z: -5, r: 3 }, { x: 0, z: -230, r: 4 }];
const make = (i, x, z, yaw) => {
  const kind = KINDS[i % 8], sc = GROW[(i >> 3) % 3], h = H[kind] * sc;
  return { id: i, kind, air: false, shown: true, dying: false, x, y: 0, z, yaw, pitch: 0, roll: 0, phase: 0, walk: 0, t: 0, sc, h, r: h * 0.35, home: { x: 0, z: 0 }, m: {} };
};

function fine(it) { // the test's own reading of the forbidden places
  const { x, z, m } = it;
  for (const b of BLOCKS) if (Math.hypot(x - b.x, z - b.z) < b.r - 1e-9) return 'block';
  if (m.islet >= 0) { const I = ISLETS[m.islet]; return Math.hypot(x - I.x, z - I.z) <= I.r * 0.56 ? '' : 'islet edge'; }
  const I = islandAt(x, z); if (!I) return 'off island';
  if (edgeT(I, x, z) > 0.93) return 'rim';
  for (const J of ISLANDS) {
    if (Math.hypot(x - J.station.x, z - J.station.z) < 5) return 'station';
    if (Math.hypot(x - J.beacon.x, z - J.beacon.z) < 4) return 'beacon';
  }
  const y = groundY(x, z);
  if (Math.hypot(groundY(x + 1, z) - y, groundY(x, z + 1) - y) > 0.75 + 1e-9) return 'steep';
  if (I.id === 1 && Math.hypot(x - LAKE.x, z - LAKE.z) < LAKE.r * 1.25 && LAKE.y - y > Math.min(1.6, it.h * 0.25) + 1e-9) return 'deep';
  return '';
}

function world(n) {
  const w = createWander({ tw: () => undefined, hatchBlocks: BLOCKS }), R = mulberry32(5), items = [];
  const probe = (i, x, z, islet) => { const it = make(i, x, z, R() * TAU); w.start(it, islet); return it; };
  for (let i = 0; items.length < n; i++) {
    const k = items.length;
    if (k >= n - 7) { const I = ISLETS[k - (n - 7)]; items.push(probe(k, I.x + (R() - 0.5) * I.r, I.z + (R() - 0.5) * I.r, k - (n - 7))); continue; }
    const I = ISLANDS[i & 1], x = I.c[0] + (R() * 2 - 1) * I.R, z = I.c[2] + (R() * 2 - 1) * I.R;
    if (!islandAt(x, z)) continue;
    const it = probe(k, x, z, -1);
    if (!fine(it)) items.push(it);
  }
  return { w, items };
}

test('40 dinosaurs, 10 minutes: stay on their island, out of forbidden places, smooth', () => {
  const { w, items } = world(40), dt = 1 / 30, prev = items.map((i) => ({ x: i.x, y: i.y, z: i.z, yaw: i.yaw, dx: 0, dz: 0, walked: 0, flips: 0, last: 0 }));
  let maxStep = 0, maxTurn = 0, maxKink = 0;
  for (let f = 0; f < 600 * 30; f++) {
    if (f % 450 === 0) w.greet(items[(f / 450) % 40], items);
    for (let k = 0; k < items.length; k++) {
      const it = items[k], p = prev[k];
      w.step(it, dt, items);
      for (const v of [it.x, it.y, it.z, it.yaw, it.pitch, it.roll, it.phase, it.walk]) assert.ok(Number.isFinite(v), 'NaN');
      const bad = fine(it); if (bad) assert.fail(`${bad}: ${it.kind} ${it.id} frame ${f} at ${it.x} ${it.z}`);
      const dx = it.x - p.x, dz = it.z - p.z, d = Math.hypot(dx, it.y - p.y, dz), turn = Math.atan2(Math.sin(it.yaw - p.yaw), Math.cos(it.yaw - p.yaw));
      maxStep = Math.max(maxStep, d); maxTurn = Math.max(maxTurn, Math.abs(turn)); maxKink = Math.max(maxKink, Math.hypot(dx - p.dx, dz - p.dz));
      if (Math.abs(turn) > 0.003) { const s = Math.sign(turn); if (p.last && s !== p.last) p.flips++; p.last = s; }
      p.walked += Math.hypot(dx, dz); p.x = it.x; p.y = it.y; p.z = it.z; p.yaw = it.yaw; p.dx = dx; p.dz = dz;
      assert.ok(it.walk >= 0 && it.walk <= 1 && it.phase >= 0 && it.phase < 1);
    }
  }
  assert.ok(maxStep < 0.3, `jump ${maxStep}`);
  assert.ok(maxTurn < 0.06, `turn ${maxTurn}`);
  assert.ok(maxKink < 0.12, `kink ${maxKink}`);
  const flips = Math.max(...prev.map((p) => p.flips)); assert.ok(flips < 400, `yaw flips ${flips}`); // under one in 1.5 s
  const idle = prev.filter((p) => p.walked < 20).length; assert.ok(idle <= 10, `${idle} barely walk: ${prev.map((p) => p.walked | 0)}`);
  console.log({ maxStep, maxTurn, maxKink, flips, idle, meanWalked: prev.reduce((a, p) => a + p.walked, 0) / 40 });
});

test('feet match the ground when alone; greet turns the neighbour', () => {
  const w = createWander({}), it = make(1, 0, 8, 0); w.start(it, -1);
  let n = 0;
  for (let f = 0; f < 3600 && n < 100; f++) {
    const x = it.x, z = it.z, ph = it.phase; w.step(it, 1 / 60, [it]);
    const d = Math.hypot(it.x - x, it.z - z); if (d < 1e-5) continue; n++;
    assert.ok(Math.abs(((it.phase - ph + 1) % 1) * 3 * it.sc - d) < d, 'stride');
  }
  assert.ok(n >= 100);
  const other = { x: it.x + 10, y: it.y, z: it.z };
  w.greet(other, [it]);
  for (let f = 0; f < 110; f++) w.step(it, 1 / 60, [it]);
  const err = Math.atan2(other.x - it.x, other.z - it.z) - it.yaw;
  assert.ok(Math.abs(Math.atan2(Math.sin(err), Math.cos(err))) < 0.6, `look ${err}`);
});

test('born in a forbidden place: walks out without a jump', () => {
  const w = createWander({}), S = ISLANDS[0].station, it = make(1, S.x + 1, S.z, 0); w.start(it, -1);
  for (let f = 0; f < 900; f++) { const x = it.x, z = it.z; w.step(it, 1 / 30, [it]); assert.ok(Math.hypot(it.x - x, it.z - z) < 0.3); }
  assert.ok(Math.hypot(it.x - S.x, it.z - S.z) >= 5);
});

test('step does not allocate', () => {
  const { w, items } = world(40);
  const run = (n) => { for (let f = 0; f < n; f++) for (let k = 0; k < items.length; k++) w.step(items[k], 1 / 30, items); };
  run(3000);
  if (!global.gc) return; // node --expose-gc for the real number
  global.gc(); const a = process.memoryUsage().heapUsed; run(3000); global.gc();
  assert.ok(process.memoryUsage().heapUsed - a < 3e5);
});

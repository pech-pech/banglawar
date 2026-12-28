// node --test tests/hatch-rules.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { ISLANDS, ISLETS, LAKE, FALLS, CLOUD_Y, TAU, mulberry32, edgeT, groundY, islandAt, rimZ } from '../src/layout.js';
import { simulate, muzzleOf } from '../src/play.js';
import * as R from '../src/hatch/rules.js';

test('eggs: 50 seeds x 2000', () => {
  const total = {};
  for (let s = 0; s < 50; s++) {
    const seed = s * 7919 - 3, list = Array.from({ length: 2000 }, (_, n) => R.eggKind(seed, n));
    for (let i = 0; i < list.length; i++) {
      assert.ok(R.KINDS8.includes(list[i])); if (i) assert.notEqual(list[i], list[i - 1], `seed ${seed} egg ${i}`);
      if (i + 12 <= list.length) assert.equal(new Set(list.slice(i, i + 12)).size, 8, `seed ${seed} window ${i}`);
      total[list[i]] = (total[list[i]] || 0) + 1;
      const l = R.eggLook(seed, i); assert.ok(l === 0 || l === 1 || l === 2);
    }
    assert.equal(R.eggKind(seed, 1234), list[1234]); assert.equal(R.eggKind(seed, 0), list[0]);
  }
  for (const k of R.KINDS8) assert.ok(Math.abs(total[k] / 100000 - 0.125) < 0.005, k);
});
test('eggs: random access gives the same answer, seeds differ', () => {
  const a = R.eggKind(999, 57); for (let s = 0; s < 80; s++) R.eggKind(s, 3); assert.equal(R.eggKind(999, 57), a);
  const run = s => Array.from({ length: 16 }, (_, n) => R.eggKind(s, n)).join(); assert.notEqual(run(1), run(2));
});
test('art, sizes, caps', () => {
  assert.deepEqual(Object.keys(R.ART), R.KINDS8);
  assert.equal(new Set(R.KINDS8.map(k => R.ART[k].marks)).size, 8);
  assert.deepEqual([0, 1, 2].map(s => R.sizeScale(s, 1.35)), [1, 1.35, 1.8]);
  assert.equal(R.sizeScale(2, 1.2), 1.2 * 1.2);
  assert.deepEqual([3, 2, 1, 0].map(t => R.capFor(t, 0)), [40, 40, 24, 12]); assert.equal(R.capFor(0, 4), 4);
});

function check(surface, pos, kind, seen) {
  const q = R.landing(surface, pos, kind), tag = `${surface} ${kind} ${pos.x.toFixed(2)} ${pos.y.toFixed(2)} ${pos.z.toFixed(2)} -> ${JSON.stringify(q)}`;
  assert.ok([q.x, q.y, q.z].every(Number.isFinite), tag);
  if (surface === 'cloud') assert.equal(q.land, false, tag);
  if (!q.land) { assert.equal(q.x, pos.x); assert.equal(q.y, pos.y); seen.miss++; return q; }
  if (q.islet >= 0) {
    const s = ISLETS[q.islet]; assert.ok(Math.hypot(q.x - s.x, q.z - s.z) <= s.r * 0.73, tag);
    assert.ok(Math.abs(q.y - R.isletTop(q.islet, q.x, q.z)) < 1e-9 && Math.abs(q.y - s.y) < 0.5, tag); seen.islet++; return q;
  }
  const I = islandAt(q.x, q.z); assert.ok(I, tag);
  assert.equal(q.y, groundY(q.x, q.z), tag);
  assert.ok(edgeT(I, q.x, q.z) <= 0.93, tag);
  assert.ok(Math.hypot(q.x - I.station.x, q.z - I.station.z) >= 5, tag);
  assert.ok(Math.hypot(q.x - I.beacon.x, q.z - I.beacon.z) >= 4, tag);
  assert.ok(R.waterDepth(q.x, q.z) <= R.KNEE[kind] + 1e-9, tag);
  assert.equal(q.wade, R.waterDepth(q.x, q.z) > 0.05);
  seen[surface]++; if (q.wade) seen.wade++;
  // a plain hit on open dry ground stays where it was
  if (surface === 'ground' && edgeT(I, pos.x, pos.z) <= 0.93 && R.waterDepth(pos.x, pos.z) === 0 && Math.hypot(pos.x - I.station.x, pos.z - I.station.z) >= 5 && Math.hypot(pos.x - I.beacon.x, pos.z - I.beacon.z) >= 4)
    assert.ok(q.x === pos.x && q.z === pos.z, tag);
  return q;
}
const fresh = () => ({ ground: 0, water: 0, rock: 0, islet: 0, miss: 0, wade: 0 });

test('landing: thousands of real arrows from both islands', () => {
  const r = mulberry32(11), seen = fresh(), per = [0, 0], surf = {};
  for (const st of [0, 1]) for (let i = 0; i < 4000; i++) {
    const res = simulate({ from: muzzleOf(st), yaw: ISLANDS[st].station.yaw + (r() - 0.5) * (i % 4 ? 2.2 : TAU), pitch: (-20 + r() * 75) * Math.PI / 180, speed: i % 3 ? 20 + r() * 60 : 80 });
    if (res.kind !== 'miss') continue;
    surf[res.surface] = (surf[res.surface] || 0) + 1;
    const q = check(res.surface, res.pos, R.KINDS8[i % 8], seen); if (q.land) per[st]++;
    if (res.surface === 'ground' && q.land) assert.ok(Math.hypot(q.x - res.pos.x, q.z - res.pos.z) < 12);
  }
  console.log('  surfaces', surf, 'results', seen, 'landed per station', per);
  assert.ok(per[0] > 500 && per[1] > 500 && seen.water > 20 && seen.islet > 10 && seen.miss > 500);
});
test('landing: arrows from anywhere (undersides, cliffs, falls)', () => {
  const r = mulberry32(23), seen = fresh();
  for (let i = 0; i < 4000; i++) {
    const from = { x: -90 + r() * 180, y: -40 + r() * 80, z: 60 - r() * 340 };
    const res = simulate({ from, yaw: r() * TAU, pitch: -1.2 + r() * 2.4, speed: 20 + r() * 60 });
    if (res.kind === 'miss') check(res.surface, res.pos, R.KINDS8[i % 8], seen);
  }
  console.log('  ', seen);
});
test('landing: fixed places', () => {
  const lake = { x: LAKE.x, y: LAKE.y - 0.01, z: LAKE.z };
  for (const k of R.KINDS8) {
    const q = R.landing('water', lake, k); assert.ok(q.land, k);
    assert.ok(R.waterDepth(q.x, q.z) <= R.KNEE[k], k);
    assert.ok(Math.hypot(q.x - lake.x, q.z - lake.z) < LAKE.r * 1.2, k);
  }
  assert.equal(R.landing('water', { x: FALLS.x, y: FALLS.topY - 0.05, z: rimZ() + 0.1 }, 'rex').land, false);
  for (const I of ISLANDS) {
    for (const p of [I.station, I.beacon]) { const q = R.landing('ground', { x: p.x, y: p.y, z: p.z }, 'horn'); assert.ok(q.land && Math.hypot(q.x - p.x, q.z - p.z) >= 4); assert.ok(Math.hypot(q.x - p.x, q.z - p.z) < 6); }
    assert.equal(R.landing('ground', { x: I.c[0] + 10, y: I.c[1] - 15, z: I.c[2] }, 'runner').land, false, 'underside');
  }
  ISLETS.forEach((s, i) => {
    assert.equal(R.landing('rock', { x: s.x + 1, y: s.y - 0.01, z: s.z }, 'runner').islet, i);
    assert.equal(R.landing('rock', { x: s.x + s.r * 0.5, y: s.y - s.r, z: s.z }, 'runner').land, false, 'islet side');
  });
  assert.equal(R.landing('cloud', { x: 0, y: CLOUD_Y - 1, z: 0 }, 'rex').land, false);
  assert.equal(R.landing('beacon', { x: 0, y: 5, z: 0 }, 'rex').land, false);
});
test('queue: oldest first', () => {
  const q = R.createQueue({ cap: 3 });
  assert.deepEqual([1, 2, 3].flatMap(i => q.add(i)), []);
  assert.deepEqual(q.add(4), [1]); assert.equal(q.oldest(), 2); assert.equal(q.count, 3);
  q.remove(3); assert.equal(q.count, 2); assert.deepEqual(q.add(5), []);
  assert.deepEqual(q.setCap(1), [2, 4]); assert.equal(q.oldest(), 5);
});
test('slow meter', () => {
  const run = (m, ms, n, count) => { let d = 0; for (let i = 0; i < n; i++) if (m.tick(ms, count)) d++; return d; };
  const m = R.slowMeter();
  assert.equal(run(m, 16, 1000, 40), 0);
  assert.equal(m.tick(3000, 40), false); assert.equal(run(m, 16, 200, 40), 0);
  m.reset(); assert.equal(run(m, 30, 60, 40), 0);        // under 2 s
  const d = run(m, 30, 140, 40); assert.ok(d >= 10 && d <= 12, String(d)); // 4.2 s slow after the first 1.8 s
  assert.equal(run(m, 30, 100, 6), 0);                    // floor
  run(m, 16, 200, 40); assert.equal(run(m, 16, 100, 40), 0);
  m.setLimit(40); m.reset(); assert.equal(run(m, 30, 300, 40), 0);
});
test('the first egg is never a flyer', () => { for (let s = 0; s < 3000; s++) assert.notEqual(R.eggKind(s * 7919 + 1, 0), 'flyer'); });

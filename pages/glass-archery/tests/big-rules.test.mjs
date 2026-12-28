// Run: node --test tests/big-rules.test.mjs   Slice 8: the Big stage in rules.js, and Small unchanged (in a child process).
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';

globalThis.GA_SIZE = 'big';
const L = await import('../src/layout.js'), R = await import('../src/rules.js'), B = await import('../src/barriers.js');
const { WORLDS, LEVEL_IDS, YARD, HALLS, HALL_WALLS, ZONE_Z, mulberry32 } = L;
const cfgOf = (o = {}) => B.barrierCfg((k) => o[k]);
const stage = (id, seed, n, o = {}, score = {}) => R.makeStage(seed, { twist: WORLDS[id].twist, cover: 0, score: { n, ...score }, barriers: cfgOf(), ...o });
const SHOT = { bounces: 8, flightLen: 2, speed: 9 };

/* 500 stages (every fifth classic), 8 arrows each. Also run against the clean copy: GA_SRC=/tmp/ga/main/pages/glass-archery/src/ */
const SMALL = `
const { createHash } = await import('node:crypto'), src = process.env.GA_SRC;
const L = await import(src + 'layout.js'), R = await import(src + 'rules.js'), B = await import(src + 'barriers.js'), h = createHash('sha256');
let stages = 0, plans = 0;
for (let seed = 1; seed <= 500; seed++) {
  const w = L.WORLDS[L.LEVEL_IDS[seed % 10]], n = 1 + seed % 9;
  const st = R.makeStage(seed * 7717, { twist: w.twist, cover: seed % 3 ? w.cover : 0, barriers: B.barrierCfg((k) => ({ barriers: 1 + seed % 2 })[k]),
    ...(seed % 5 && { score: { n, big: 1.4, med: 1, small: 0.65, movers: 1, speed: 1, span: 1.2 } }) }), rnd = L.mulberry32(seed);
  stages++;
  for (let k = 0; k < 8; k++) {
    const p = R.planShot(st, -Math.PI * rnd(), { bounces: k % 5 + 1, speed: k === 5 ? 2 : 9, flightLen: 3.1 });
    plans++;
    h.update(JSON.stringify([p, st], (key, v) => (typeof v === 'number' ? +v.toFixed(6) : v)));
    R.settle(st, p); R.tick(st, 1);
  }
}
console.log(stages, plans, h.digest('hex'));`;
const GOLD = '500 4000 db5f4d6403765390d7cce60dc793ca6f719bb40fe530c359b9d69babdef083c6';
test('Small is unchanged: 500 stages and 4000 plans, with barriers', () => {
  const src = process.env.GA_SRC || new URL('../src/', import.meta.url).href;
  assert.equal(execFileSync(process.execPath, ['--input-type=module', '-e', SMALL], { env: { ...process.env, GA_SRC: src }, encoding: 'utf8' }).trim(), GOLD);
});

test('500 seeds x 3 twists: split, gaps, doorways, reach, barriers, time', () => {
  const times = [];
  let full = 0, all = 0, dressed = 0;
  stage('hall', 1, 7);
  for (let seed = 1; seed <= 500; seed++) for (const id of ['hall', 'clouds', LEVEL_IDS[2 + seed % 8]]) {
    const n = 1 + seed % 9, tag = `${id} ${seed}`, t = performance.now(), st = stage(id, seed * 7717, n), W = WORLDS[id].twist;
    times.push(performance.now() - t); all++;
    assert.equal(st.size, 'big'); assert.equal(st.need, 4); assert.equal(st.discs.length, 10);
    assert.deepEqual([1, 2, 3].map((h) => st.discs.filter((d) => d.hall === h).length), [2, 4, 4], tag);
    assert.deepEqual([1, 2, 3].map((h) => st.discs.filter((d) => d.hall === h).map((d) => d.size).sort().join()),
      ['big,medium', 'big,medium,medium,small', 'medium,small,small,small']);
    assert.equal(st.discs.filter((d) => d.moving).length, n <= 2 ? 3 : n <= 5 ? 4 : 6);
    if (n <= 2) assert.deepEqual([1, 2, 3].map((h) => st.discs.filter((d) => d.moving && d.hall === h).length), [0, 1, 2]);
    assert.deepEqual(st.blocks.map(({ x, z, w, h }) => ({ x, z, w, h })), HALL_WALLS);
    const doors = st.barriers.slice(0, 3).flatMap(B.feetOf);
    assert.deepEqual(st.barriers.slice(0, 3).map((b) => b.type), ['slide', 'slide', 'gate']);
    st.discs.forEach((d, i) => {
      const ax = d.drift?.ax ?? 0, az = d.drift?.az ?? 0, H = HALLS[d.hall - 1], z1 = d.hall === 1 ? ZONE_Z : H.z1;
      assert.ok(d.x0 - ax - d.r >= YARD.x0 + 0.18 && d.x0 + ax + d.r <= YARD.x1 - 0.18 && d.z0 - az - d.r >= H.z0 + 0.18 && d.z0 + az + d.r <= z1 - 0.18, `${tag} in its hall`);
      for (const b of st.blocks) assert.ok(R.clearOf(d.x0, d.z0, b, ax, az) - d.r >= 0.18, `${tag} wall`);
      for (const e of st.discs.slice(i + 1)) assert.ok(R.rangeGap(d.x0, d.z0, ax, az, e) - d.r - e.r >= 0.43 - 1e-9, `${tag} glass gap`);
      for (const f of doors) assert.ok(Math.hypot(Math.max(f.x0 - d.x0 - ax, 0, d.x0 - ax - f.x1), Math.max(f.z0 - d.z0 - az, 0, d.z0 - az - f.z1)) - d.r >= 0.3, `${tag} doorway`);
    });
    if (W.fires || W.lanterns) { dressed += (st.fires || st.lanterns).length === (W.fires || W.lanterns).n ? 0 : 1; assert.ok(!st.discs.some((d) => d.lid)); }
    const c = st.barriers.length;
    assert.ok(c >= 3 && c <= B.countBig(n, cfgOf()) && c <= 16);
    if (c === B.countBig(n, cfgOf())) full++;
    if (seed % 5 === 0) {
      const seen = new Set();
      for (const w of [0, 1.7, 3.9]) for (let i = 0; i < 360; i++) for (const e of R.planShot({ ...st, need: 10, t: w }, -Math.PI * (i + 0.5) / 360, SHOT).hits) seen.add(e.disc);
      assert.ok(seen.size >= 8 && st.discs.every((d, i) => d.hall === 3 || seen.has(i)), `${tag} reach ${[...seen]}`);
    }
  }
  times.sort((a, b) => a - b);
  console.log(`# full ${full}/${all}, short of dressing ${dressed}, ms p50 ${times[all >> 1].toFixed(1)} p95 ${times[Math.floor(all * 0.95)].toFixed(1)} max ${times[all - 1].toFixed(1)}`);
  assert.ok(full / all >= 0.95); assert.equal(dressed, 0);
  assert.ok(times[Math.floor(all * 0.95)] < 150);
});

test('same seed same stage; plants change only cover; fewer glass, no barriers, wild sliders', () => {
  assert.deepEqual(stage('river', 5, 4), stage('river', 5, 4));
  const bare = stage('hall', 9, 4), green = stage('hall', 9, 4, { cover: 0.6 }), at = (s) => s.discs.map((d) => [d.x, d.z, d.r, d.size]);
  assert.deepEqual(at(green), at(bare)); assert.ok(green.discs.every((d) => d.cover && (!d.drift || d.drift.from === null)));
  for (const [glass, split] of [[9, [2, 4, 3]], [7, [2, 4, 1]], [5, [2, 3, 0]], [4, [2, 2, 0]]]) {
    const st = stage('hall', glass, 3, {}, { glass });
    assert.deepEqual([1, 2, 3].map((h) => st.discs.filter((d) => d.hall === h).length), split); assert.equal(st.need, 4);
  }
  assert.ok(!('barriers' in stage('hall', 3, 3, { barriers: cfgOf({ barriers: 0 }) })));
  assert.ok(!('barriers' in stage('hall', 3, 3, { barriers: undefined })));
  const shut = stage('hall', 3, 8, { bounces: 0 });       // nothing can be in reach: only the doors' own three are left
  assert.deepEqual(shut.barriers.map((b) => b.type), ['slide', 'slide', 'gate']);
  let slow = 0;
  for (const id of LEVEL_IDS) for (let seed = 1; seed <= 6; seed++) {
    const t = performance.now(), st = stage(id, seed, 9, { discR: 1.6, barriers: cfgOf({ barriers: 2 }) }, { disc: 2, big: 1.8, med: 1.4, small: 1, movers: 2, span: 2 });
    slow = Math.max(slow, performance.now() - t);
    st.discs.forEach((d, i) => st.discs.slice(i + 1).forEach((e) => assert.ok(R.rangeGap(d.x0, d.z0, d.drift?.ax ?? 0, d.drift?.az ?? 0, e) >= d.r + e.r, `${id} ${seed} overlap`)));
    const small = stage(id, seed, 9, { discR: 0.5 }, { disc: 1, big: 1, med: 0.6, small: 0.35 });
    assert.equal(small.discs.length, 10);
  }
  console.log(`# wild sliders: slowest ${slow.toFixed(0)} ms`);
});

test('the 4th hit clears, a 5th in the same flight pays nothing', () => {
  const discs = Array.from({ length: 10 }, (_, i) => ({ x: i < 6 ? 0 : 12, z: 8 - i * 3, x0: 0, z0: 0, r: 0.9, size: 'small', up: true, cover: false, hall: 1 }));
  const st = { seed: 1, R: 0.93, need: 4, discs, blocks: [], twist: {}, score: 1, t: 0, still: 0 }, UP = -Math.PI / 2;
  const p = R.planShot(st, UP, SHOT);
  assert.deepEqual(p.hits.map((h) => [h.disc, h.last]), [[0, false], [1, false], [2, false], [3, true]]);
  assert.equal(p.left, 0); assert.equal(p.lastAt, p.hits[3].at); assert.equal(p.events.filter((e) => e.type === 'break').length, 4);
  assert.ok(!R.cleared(st));
  R.settle(st, p);
  assert.ok(R.cleared(st)); assert.equal(R.standing(st), 6); assert.ok(st.discs[4].up);
  assert.equal(R.planShot(st, UP, SHOT).hits.length, 0);
  /* over two arrows: two are broken already */
  st.discs.forEach((d, i) => { d.up = i !== 8 && i !== 9; });
  const q = R.planShot(st, UP, SHOT);
  assert.equal(q.hits.length, 2); assert.ok(q.hits[1].last);
  const one = R.planShot({ ...st, discs: st.discs.map((d, i) => ({ ...d, x: i ? 12 : 0, up: i < 8 })) }, UP, SHOT);
  assert.equal(one.left, 1); assert.equal(one.lastAt, -1); assert.ok(!one.hits[0].last);
});

test('the plan replayed in tiny steps: hall walls and barriers stop it, bounces, length, speed', () => {
  const used = {}, halls = [0, 0, 0];
  for (let seed = 1; seed <= 200; seed++) {
    const id = LEVEL_IDS[seed % 10], st = stage(id, seed, 1 + seed % 9), rnd = mulberry32(seed * 31), tag = `${id} ${seed}`;
    st.t = rnd() * 60;
    /* every other shot is the one of 30 that spends most path in the far hall */
    const deep = (q) => q.path.segs.reduce((m, g) => m + (g.z < -29.5 || g.z + g.dz * g.len < -29.5 ? g.len : 0), 0);
    const tries = Array.from({ length: seed % 2 ? 30 : 1 }, () => R.planShot(st, -Math.PI * (0.05 + 0.9 * rnd()), SHOT));
    const p = tries.reduce((m, q) => (deep(q) > deep(m) ? q : m)), { path, speed, t0 } = p, moon = id === 'moon';
    assert.equal(speed, 9, tag);
    assert.ok(path.len <= 124 * (moon ? 1.4 : 1) + 1e-6); assert.ok(path.bounces.filter((b) => !b.free).length <= (moon ? 9 : 8), tag);
    for (const e of p.hits) halls[st.discs[e.disc].hall - 1]++;
    for (const b of path.bounces) used[b.barType || b.kind] = (used[b.barType || b.kind] || 0) + 1;
    let s = 0;
    path.segs.forEach((g, i) => {
      assert.ok(Math.abs(g.s0 - s) < 1e-9); s += g.len;
      const n = path.segs[i + 1], j = (path.jumps || []).find((q) => q.seg === i + 1), e = j ? j.from : n;
      if (n) assert.ok(Math.hypot(g.x + g.dx * g.len - e.x, g.z + g.dz * g.len - e.z) < 1e-6, `${tag} joined`);
    });
    const open = new Set();
    for (const g of path.segs) for (let k = 0; ; k += 0.02) {
      const d = Math.min(k, g.len), x = g.x + g.dx * d, z = g.z + g.dz * d, t = t0 + (g.s0 + d) / speed;
      assert.ok(x > YARD.x0 - 1e-6 && x < YARD.x1 + 1e-6 && z > YARD.z0 - 1e-6 && z < YARD.z1 + 1e-6, `${tag} in the arena`);
      for (const b of st.blocks) assert.ok(!(x > b.x + 1e-5 && x < b.x + b.w - 1e-5 && z > b.z + 1e-5 && z < b.z + b.h - 1e-5), `${tag} inside a hall wall`);
      for (const b of st.barriers || []) {
        if (b.type === 'portal' || b.type === 'ring') continue;
        const q = B.poseOf(b, t), c = Math.cos(q.ang), sn = Math.sin(q.ang), rx = x - q.x, rz = z - q.z;
        const f = b.type === 'bumper' ? Math.hypot(rx, rz) - b.r : Math.max(Math.abs(rx * c + rz * sn) - b.w / 2, Math.abs(rz * c - rx * sn) - b.d / 2);
        if (b.type === 'gate') { if (f > -1e-6) open.delete(b); else if (q.open) open.add(b); if (q.open || open.has(b)) continue; }
        assert.ok(f > -2e-4, `${tag} ${b.type} tunnelled ${f}`);
      }
      if (d >= g.len) break;
    }
  }
  console.log('# bounces', JSON.stringify(used), 'hits by hall', halls.join());
  for (const k of ['wall', 'block', 'slide', 'gate', 'bumper', 'paddle']) assert.ok(used[k] > 0, k);
});

// Run: node --test tests/run.test.mjs   Slice 5: the 3 minute score run.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRun } from '../src/run.js';
import { LEVEL_IDS } from '../src/worlds.js';

const CFG = { runLen: 180, missCost: 2, ptsBig: 10, ptsMed: 20, ptsSmall: 30, bullMult: 2, moveMult: 2, lateMult: 2, clearBonus: 20 };
const make = (o = {}, seed = 1) => createRun({ seed, cfg: (k) => ({ ...CFG, ...o })[k] });
const playing = (o, seed) => { const r = make(o, seed); r.begin(1); r.resume(); return r; };
const events = (r) => {
  const got = [];
  for (const n of ['sec', 'zero', 'miss', 'hit', 'begin', 'over']) r.on(n, (d) => got.push(n === 'sec' ? 'sec' + d.n : n));
  return got;
};
const plain = { size: 'big', bull: false, moving: false, disc: 0 };

test('scoring table: size x bull x moving x late', () => {
  for (const [size, base] of [['big', 10], ['medium', 20], ['small', 30]]) {
    for (const bull of [false, true]) for (const moving of [false, true]) for (const late of [false, true]) {
      const r = playing({ runLen: 60 });
      if (late) r.tick(60);
      const want = base * (bull ? 2 : 1) * (moving ? 2 : 1) * (late ? 2 : 1);
      let seen;
      r.on('hit', (e) => { seen = e; });
      r.shot();
      assert.deepEqual(r.hit({ size, bull, moving, disc: 2 }), { pts: want, clear: false }, `${size} ${bull} ${moving} ${late}`);
      assert.equal(r.score, want);
      assert.deepEqual(seen, { pts: want, total: want, size, bull, moving, disc: 2, late, clear: false, bonus: 0 });
    }
  }
});

test('4th hit clears: bonus once, not multiplied, timer stops', () => {
  for (const late of [false, true]) {
    const r = playing();
    if (late) r.tick(200);
    let seen;
    r.on('hit', (e) => { seen = e; });
    for (let i = 0; i < 3; i++) assert.equal(r.hit(plain).clear, false);
    const pts = late ? 20 : 10;
    assert.deepEqual(r.hit(plain), { pts, clear: true });
    assert.equal(seen.bonus, 20);
    assert.equal(r.score, pts * 4 + 20);
    assert.equal(r.hits, 4);
    assert.equal(r.running, false);
    const t = r.time;
    r.resume(); r.tick(3);
    assert.equal(r.time, t);
    assert.equal(r.summary().stages, 1);
  }
});

test('begin, pause, resume', () => {
  const r = make();
  assert.equal(r.phase, 'load');
  r.tick(5);
  assert.equal(r.time, 180);
  r.begin(3);
  assert.deepEqual([r.phase, r.stage, r.hits, r.running], ['play', 3, 0, false]);
  r.tick(5);
  assert.equal(r.time, 180);
  r.resume(); r.tick(5);
  assert.equal(r.time, 175);
  r.pause(); r.tick(5);
  assert.equal(r.time, 175);
  const ts = [];
  const off = r.on('time', (e) => ts.push(e.t));
  r.tick(1); r.resume(); r.tick(1); off(); r.tick(1);
  assert.deepEqual(ts, [174]);
});

test('miss costs time, never under 0', () => {
  const r = playing();
  const costs = [];
  r.on('miss', (e) => costs.push(e.cost));
  r.miss();
  assert.equal(r.time, 178);
  r.tick(177);
  r.miss(); r.miss();
  assert.equal(r.time, 0);
  assert.equal(r.phase, 'late');
  assert.deepEqual(costs, [2, 1, 0]);
  assert.equal(r.summary().misses, 3);
});

test('events around 5..0 in order, at frame rate', () => {
  for (const dt of [1 / 60, 1 / 30, 0.1]) {
    const r = playing({ runLen: 60 }), got = events(r), at = [];
    r.on('sec', () => at.push(r.time));
    for (let i = 0; i < 61 / dt + 5; i++) r.tick(dt);
    assert.deepEqual(got, ['sec5', 'sec4', 'sec3', 'sec2', 'sec1', 'zero']);
    at.forEach((t, i) => assert.ok(t <= 5 - i + 1e-6 && t > 5 - i - dt - 1e-6, `${t}`));
    assert.deepEqual([r.time, r.phase, r.running], [0, 'late', false]);
  }
});

test('a huge dt or a miss over several seconds skips the seconds it jumps', () => {
  let r = playing(), got = events(r);
  r.tick(1000);
  assert.deepEqual(got, ['zero']);
  r = playing(); got = events(r);
  r.tick(177.5);
  assert.deepEqual(got, ['sec3']);
  r = playing({ missCost: 5 }); got = events(r);
  r.tick(173); r.miss();
  assert.deepEqual(got, ['miss', 'sec2']);
  r.miss();
  assert.deepEqual(got, ['miss', 'sec2', 'miss', 'zero']);
  r.miss(); r.tick(1); r.resume(); r.tick(1);
  assert.equal(got.filter((e) => e === 'zero').length, 1);
});

test('last arrow: flies on after zero, scores double, then nothing after over', () => {
  const r = playing(), got = events(r);
  r.shot(); r.tick(181);
  assert.equal(r.hit(plain).pts, 20);
  r.begin(2);                              // no new stage once time is up
  assert.equal(r.stage, 1);
  r.finish(); r.finish();
  r.tick(1); r.miss(); r.shot(); r.plants();
  assert.deepEqual(r.hit(plain), { pts: 0, clear: false });
  assert.deepEqual(got, ['zero', 'hit', 'over']);
  assert.deepEqual([r.phase, r.score, r.summary().shots, r.summary().misses, r.summary().plants], ['over', 20, 1, 0, 0]);
});

test('world order: all 10 before a repeat, never twice in a row, 500 seeds', () => {
  assert.equal(LEVEL_IDS.length, 10);
  const first = new Set();
  for (let seed = 1; seed <= 500; seed++) {
    const r = make({}, seed);
    const w = Array.from({ length: 50 }, (_, i) => r.world(i + 1));
    for (let b = 0; b < 50; b += 10) assert.equal(new Set(w.slice(b, b + 10)).size, 10, `seed ${seed}`);
    for (let i = 1; i < 50; i++) assert.notEqual(w[i], w[i - 1], `seed ${seed} stage ${i + 1}`);
    first.add(w[0]);
  }
  assert.equal(first.size, 10);
});

test('determinism: only the seed shapes worlds and stage seeds', () => {
  const a = make({}, 77), b = make({ runLen: 60 }, 77), c = make({}, 78);
  b.world(33);                             // asked out of order
  const seq = (r) => Array.from({ length: 40 }, (_, i) => [r.world(i + 1), r.stageSeed(i + 1)]);
  assert.deepEqual(seq(a), seq(b));
  assert.notDeepEqual(seq(a), seq(c));
  for (const [, s] of seq(a)) assert.ok(Number.isInteger(s) && s >= 0 && s <= 0xffffffff);
  assert.equal(new Set(seq(a).map((x) => x[1])).size, 40);
});

test('summary numbers and shot log', () => {
  const r = playing({}, 9);
  let over;
  r.on('over', (e) => { over = e.summary; });
  r.shot(); r.hit(plain); r.hit({ size: 'small', bull: true, moving: true, disc: 1 });   // one arrow, two targets
  r.shot(); r.plants();
  r.shot(); r.miss();
  r.shot(); r.hit({ size: 'medium', bull: false, moving: true, disc: 2 });
  for (let i = 0; i < 65; i++) r.log({ i });
  assert.equal(r.logs.length, 60);
  assert.equal(r.logs[0].i, 5);
  r.finish();
  assert.deepEqual(over, { score: 10 + 120 + 40, stages: 0, hits: { big: 1, medium: 1, small: 1 }, bulls: 1, movers: 2, plants: 1, shots: 4, misses: 1, late: 0, accuracy: 0.5, seed: 9, length: 180 });
});

test('an arrow that clears plants and then hits counts as a good arrow; default length is 90 s', () => {
  const r = createRun({ seed: 1 });
  assert.equal(r.time, 90);
  r.begin(1); r.resume(); r.shot(); r.plants(); r.hit({ size: 'big' });
  assert.deepEqual([r.summary().accuracy, r.summary().plants, r.summary().misses, r.summary().length], [1, 1, 0, 90]);
});

// ---- slice 7: bonus ring, hints ----
test('x2 doubles a hit on top of the rest, not the clear bonus, and counts rings', () => {
  const r = playing();
  r.shot();
  assert.deepEqual(r.hit({ size: 'small', bull: true, moving: true, disc: 0, x2: true }), { pts: 240, clear: false });
  for (let i = 0; i < 2; i++) r.hit(plain);
  assert.deepEqual(r.hit({ ...plain, x2: true }), { pts: 20, clear: true });
  assert.equal(r.score, 240 + 10 + 10 + 20 + 20);
  assert.equal(r.summary().rings, 2);
  const q = playing({ ringMult: 3 });
  assert.equal(q.hit({ ...plain, x2: true }).pts, 30);
});

test('ring and hint events; barrier types are copied per stage', () => {
  const r = playing(), got = [];
  r.on('x2', (e) => got.push(e.on));
  r.on('hint', (e) => got.push(e.type));
  r.ring(true); r.ring(false); r.hint('gate');
  assert.deepEqual(got, [true, false, 'gate']);
  const types = ['slide', 'ring'];
  r.bars(3, types); types.push('gate'); r.bars(4, []);
  assert.deepEqual(r.barriers, { 3: ['slide', 'ring'] });
});

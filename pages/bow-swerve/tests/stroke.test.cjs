'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const src = fs.readFileSync(path.join(__dirname, '../js/sw-stroke.js'), 'utf8');
const ctx = { window: {} };
vm.createContext(ctx);
vm.runInContext('Math.random = function(){ throw new Error("Math.random used"); };', ctx);
vm.runInContext(src, ctx);
const S = ctx.window.BOW.SW_stroke;

function mulberry32(a) {
  return function () {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
let fails = 0;
function test(name, fn) {
  try { fn(); console.log('PASS ' + name); }
  catch (e) { fails++; console.log('FAIL ' + name + ': ' + e.message); }
}
const near = (a, b, tol, m) => assert(Math.abs(a - b) <= tol, (m || '') + ' got ' + a + ' want ' + b + '+-' + tol);
const base = (o) => Object.assign({ start: { x: 170, y: 600 }, dir: { x: 0, y: 1 }, L: 150, bellyInt: 0, arc: 0, se: 0, sb: 0, t0: 0 }, o);
const DIRS = [{ x: 0, y: 1 }, { x: 0.6, y: 0.8 }, { x: -0.6, y: 0.8 }];

test('straight synth stroke reads as straight', () => {
  for (let s = 1; s <= 200; s++) {
    const r = S.read(S.synth(mulberry32(s), base({ dir: DIRS[s % 3] })));
    assert(r.ok && r.why === null);
    assert(Math.abs(r.bellyUsed) <= 1, 'seed ' + s + ' belly ' + r.bellyUsed);
    near(r.L, 150, 4, 'L');
  }
});

test('bowed stroke: bellyInt +-30 reads ~ +-20', () => {
  for (const sign of [1, -1]) for (let s = 1; s <= 100; s++) {
    const d = DIRS[s % 3];
    const pts = S.synth(mulberry32(s), base({ dir: d, bellyInt: 30 * sign }));
    const r = S.read(pts);
    near(r.bellyUsed, 20 * sign, 4, 'seed ' + s);
    // signed along n of the finger direction
    const mid = pts[32], px = mid.x - 170, py = mid.y - 600;
    assert(Math.sign(px * -d.y + py * d.x) === sign);
  }
});

test('tail wiggle after lock does not change bellyRaw', () => {
  const pts = S.synth(mulberry32(5), base({ bellyInt: 30 }));
  const a = S.read(pts);
  const tail = pts.slice();
  const last = pts[pts.length - 1];
  let t = last.t;
  // big sideways swing after the lock, then back to the same end point
  for (let i = 1; i <= 30; i++) tail.push({ x: last.x + 80 * Math.sin(Math.PI * i / 30), y: last.y, t: t += 8 });
  for (let i = 0; i < 12; i++) tail.push({ x: a.end.x, y: a.end.y, t: t += 8 });
  const b = S.read(tail);
  assert(b.lockIndex === a.lockIndex && b.lockIndex < 64);
  assert.strictEqual(b.bellyRaw, a.bellyRaw);
});

test('short stroke cancels; empty; dot', () => {
  const r = S.read(S.synth(mulberry32(2), base({ L: 30 })));
  assert(r.ok === false && r.why === 'short');
  assert(S.read([]).why === 'empty' && S.read(null).ok === false);
  const dot = S.read([{ x: 1, y: 1, t: 0 }]);
  assert(dot.ok === false && dot.why === 'short' && dot.bellyUsed === 0 && dot.L === 0);
});

test('lift look-back uses the point 60 ms before lift', () => {
  const pts = [];
  for (let i = 0; i <= 20; i++) pts.push({ x: 100, y: 500 + i * 8, t: i * 10 });
  const r = S.read(pts); // tLift 200 -> t <= 140 -> i = 14
  assert.strictEqual(r.end.y, 500 + 14 * 8);
  assert.strictEqual(S.read(pts, { lookbackMs: 0 }).end.y, 660);
  assert.strictEqual(S.live(pts).end.y, 660);
  const quick = [{ x: 0, y: 0, t: 0 }, { x: 0, y: 100, t: 20 }];
  assert.strictEqual(S.read(quick).end.y, 100);
});

test('live: ok from 8 px', () => {
  assert(S.live([{ x: 0, y: 0, t: 0 }, { x: 0, y: 9, t: 8 }]).ok);
  assert(!S.live([{ x: 0, y: 0, t: 0 }, { x: 0, y: 7, t: 8 }]).ok);
});

test('dead band, max belly, arc removal', () => {
  const big = S.read(S.synth(mulberry32(3), base({ bellyInt: 90, L: 170 })));
  near(big.bellyUsed, 50, 0.001);
  const pts = S.synth(mulberry32(3), base({ arc: 30, L: 180 }));
  near(S.read(pts).bellyUsed, 20, 4);
  near(S.read(pts, { arcCal: 30 }).bellyUsed, 0, 1);
  near(S.read(pts, { arcCal: 30, arcRemoval: 0 }).bellyUsed, 20, 4);
});

test('calibrate on 3 arcs of +12 recovers ~12', () => {
  for (let s = 1; s <= 50; s++) {
    const g = mulberry32(s);
    const list = [0, 1, 2].map((i) => S.synth(g, base({ arc: 12, t0: i * 1000 })));
    near(S.calibrate(list), 12, 2, 'seed ' + s);
  }
  assert.strictEqual(S.calibrate([]), 0);
  assert.strictEqual(S.calibrate([[{ x: 0, y: 0, t: 0 }]]), 0);
});

test('deterministic with same seed; no Math.random', () => {
  const o = base({ bellyInt: 25, se: 4, sb: 4, t0: 500 });
  const a = S.synth(mulberry32(9), o), b = S.synth(mulberry32(9), o);
  assert.strictEqual(JSON.stringify(a), JSON.stringify(b));
  assert(JSON.stringify(a) !== JSON.stringify(S.synth(mulberry32(10), o)));
  assert(a.length === 72 && a[0].t === 500 && a[71].t === 500 + 71 * 8);
  assert(!/Math\.random/.test(src));
});

process.exit(fails ? 1 : 0);

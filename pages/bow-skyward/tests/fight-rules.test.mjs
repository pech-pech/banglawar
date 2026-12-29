// node --test tests/fight-rules.test.mjs : who may fight, who wins, beat lengths, seeds. No browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mulberry32 } from '../src/layout.js';
import { BEATS, sizeOf, chance, pickWinner, inRange, canFight, beatTimes, fightSeed } from '../src/fight/rules.js';

const ODDS = [[5.2, 6.2, 43], [5.2, 4.3, 57], [5.2, 2.9, 71], [5.2, 1.75, 84], [2.9, 1.75, 68], [1.9, 1.75, 53], [11, 5.2, 75]];
test('odds by size', () => { for (const [a, b, p] of ODDS) { assert.ok(Math.abs(chance(a, b, 1.5) * 100 - p) <= 1, `${a}/${b}: ${chance(a, b, 1.5)}`); assert.ok(Math.abs(chance(a, b, 1.5) + chance(b, a, 1.5) - 1) < 1e-12); } });
test('weight 0 is a coin toss', () => assert.equal(chance(2, 11, 0), 0.5));
test('20000 draws follow the odds', () => {
  const r = mulberry32(7);
  for (const [a, b] of ODDS) { let n = 0; for (let i = 0; i < 20000; i++) n += pickWinner(a, b, 1.5, r()) === 0; assert.ok(Math.abs(n / 20000 - chance(a, b, 1.5)) < 0.012, `${a}/${b}: ${n}`); }
  assert.equal(sizeOf({ height: 4.3 }), 4.3);
});
const f = (kind, x, o = {}) => ({ kind, body: 2, pos: { x, y: 0, z: 0 }, air: kind === 'flyer', drive: { on: false, carried: false }, alive: () => true, free: () => true, ...o });
test('in range: bodies plus range, flyers in 3D', () => {
  assert.ok(inRange(f('rex', 0), f('horn', 10), 6)); assert.ok(!inRange(f('rex', 0), f('horn', 10.1), 6));
  assert.ok(!inRange(f('flyer', 0), f('flyer', 8, { pos: { x: 8, y: 9, z: 0 } }), 6));
});
test('who may fight', () => {
  assert.ok(canFight(f('rex', 0), f('horn', 5))); assert.ok(canFight(f('flyer', 0), f('flyer', 5)));
  assert.ok(!canFight(f('raptor', 0), f('raptor', 5)), 'pack');
  assert.ok(!canFight(f('rex', 0), f('flyer', 5)), 'air with air only');
  const a = f('rex', 0); assert.ok(!canFight(a, a));
  for (const o of [{ ghost: true }, { drive: { on: true } }, { drive: { on: false, carried: true } }, { alive: () => false }, { free: () => false }]) { assert.ok(!canFight(f('horn', 0, o), a)); assert.ok(!canFight(a, f('horn', 0, o))); }
});
test('beat times', () => {
  const t = beatTimes(() => undefined); assert.deepEqual(BEATS.map((b) => t[b]), [0.9, 1.7, 2.4, 1]); assert.ok(Math.abs(t.total - 6) < 1e-9);
  assert.ok(Math.abs(beatTimes((n) => (n === 'fightPace' ? 2 : undefined)).total - 12) < 1e-9);
  assert.equal(beatTimes({ tClash: 3 }).clash, 3);
});
test('seeds: same input same seed, neighbours differ', () => {
  const seen = new Set();
  for (let s = 0; s < 10; s++) for (let v = 0; v < 10; v++) for (let n = 0; n < 10; n++) { const h = fightSeed(s, v, n); assert.equal(h, fightSeed(s, v, n)); assert.ok(h >= 0 && Number.isInteger(h)); seen.add(h); }
  assert.equal(seen.size, 1000);
});

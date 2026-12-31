// node tests/spellbank.test.mjs
import assert from 'node:assert/strict';
import { unlockCost, lockedIds, canUnlock, addWin, rollUnlock, applyUnlock, hopTimes } from '../src/spellbank.js';

const IDS = 'tidelash emberlance frostneedle stormfork galeknife stonefang thornwhip dawnspear duskveil starpin prismshard moonwisp'.split(' ');
const cfg = { unlockCostBase: 600, unlockCostStep: 150, bankOnLoss: 0 };
const fresh = (bank = 0) => ({ bank, unlocked: ['tidelash'], spell: 'tidelash', spinN: 0 });
const seq = (seed) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

assert.equal(unlockCost(fresh(), cfg), 600);
assert.equal(unlockCost({ unlocked: ['a', 'b', 'c'] }, cfg), 900);
assert.equal(canUnlock(fresh(599), cfg, IDS), false);
assert.equal(canUnlock(fresh(600), cfg, IDS), true);
assert.equal(canUnlock({ bank: 1e6, unlocked: [...IDS] }, cfg, IDS), false);

const s = fresh(10);
assert.equal(addWin(s, 'win', 420, cfg), 420); assert.equal(s.bank, 430);
assert.equal(addWin(s, 'loss', 300, cfg), 0);
assert.equal(addWin(s, 'draw', 300, cfg), 0); assert.equal(s.bank, 430);
assert.equal(addWin(s, 'loss', 100, { bankOnLoss: 1 }), 100); assert.equal(s.bank, 530);

assert.equal(rollUnlock(fresh(10), seq(1), IDS, cfg), null);
const a = fresh(700), r = rollUnlock(a, seq(5), IDS, cfg);
assert.deepEqual(r, rollUnlock(a, seq(5), IDS, cfg), 'same seed, same roll');
assert.equal(a.bank, 700, 'roll is pure');
assert.equal(r.cost, 600);
assert.equal(r.order.at(-1), r.id);
assert.ok(lockedIds(a, IDS).every((id) => r.order.includes(id)));
assert.ok(!r.order.includes('tidelash'));
applyUnlock(a, r);
assert.equal(a.bank, 100); assert.equal(a.spell, r.id); assert.equal(a.spinN, 1); assert.ok(a.unlocked.includes(r.id));

// unlock all 11, no repeats; 2 left alternate, 1 left still resolves
const all = fresh(1e5), rnd = seq(99);
for (let i = 0; i < 11; i++) {
  const left = lockedIds(all, IDS).length, roll = rollUnlock(all, rnd, IDS, cfg);
  assert.ok(roll && !all.unlocked.includes(roll.id));
  assert.equal(roll.order.at(-1), roll.id);
  assert.ok(roll.order.length >= 6);
  if (left > 1) roll.order.forEach((id, k) => k && assert.notEqual(id, roll.order[k - 1]));
  applyUnlock(all, roll);
}
assert.equal(all.unlocked.length, 12);
assert.equal(rollUnlock(all, rnd, IDS, cfg), null);

const t = hopTimes(30, 3.6);
assert.equal(t.length, 30); assert.equal(t[0], 0); assert.ok(Math.abs(t[29] - 3.6) < 1e-9);
for (let i = 2; i < t.length; i++) assert.ok(t[i] - t[i - 1] >= t[i - 1] - t[i - 2] - 1e-9, 'slows down');
assert.ok(t[29] - t[28] > 5 * (t[1] - t[0]));
assert.deepEqual(hopTimes(1, 3), [0]);
console.log('spellbank ok');

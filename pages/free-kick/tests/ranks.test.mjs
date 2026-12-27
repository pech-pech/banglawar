import test from 'node:test';
import assert from 'node:assert/strict';
import { rng } from '../src/rng.js';
import * as R from '../src/rules-ranks.js';
import { buildReport } from '../src/report.js';
import { TWEAKS } from '../src/config.js';
import { unlockById } from '../src/unlocks.js';

const T = { goalMul: 1, goalsNeed: 3, trialEase: 1, trialTriesAdd: 0 };
const clean = (s) => assert.ok(typeof s === 'string' && s && !/[\u2012-\u2015-]|undefined|NaN|->|[\u2190-\u21ff]/.test(s), `bad text: ${s}`);
const kick = (result, node = { type: 'league' }, extra) => ({ type: 'kick', result, node, tryNo: 1, ...extra });
const one = (id, target, more) => [{ id, target, progress: 0, done: false, ...more }];

test('goals: 5 distinct and legal for rank over 300 seeds', () => {
  for (let seed = 1; seed <= 300; seed++) {
    for (let rank = 1; rank <= 6; rank++) {
      for (const goalMul of [0.5, 1, 2]) {
        const bossId = seed % 2 ? 'twins' : null;
        const gs = R.offerGoals(rng(seed * 7 + rank), rank, { goalMul }, { fame: seed % 101, bossId });
        assert.equal(gs.length, 5);
        assert.equal(new Set(gs.map((g) => g.id)).size, 5);
        for (const g of gs) {
          const d = R.GOALS.find((x) => x.id === g.id);
          assert.ok(rank >= d.minRank);
          assert.ok(Number.isInteger(g.target) && g.target >= 1);
          if (g.id === 'shot') assert.ok(R.shotsForRank(rank).includes(g.shot) && g.shot !== 'signature');
          if (g.id === 'storm') assert.ok(rank >= 4);
          if (g.id === 'keeper') assert.ok(bossId ? g.bossId === bossId : ['octopus', 'reader', 'twins'].includes(g.bossId));
          if (g.id === 'fame') assert.ok(g.target > seed % 101 && g.target <= 100);
          if (g.id === 'form') assert.ok(g.target <= 3);
          clean(R.goalText(g));
          assert.ok(R.goalVM(g).icon);
        }
      }
    }
  }
});

test('feed: streak, best values, season, training and trial ignored, done sticks', () => {
  const s = one('streak', 3);
  R.feedGoals(s, kick({ outcome: 'goal' }));
  R.feedGoals(s, kick({ outcome: 'saved' }, undefined, { lost: false }));
  assert.equal(s[0].progress, 1);
  R.feedGoals(s, kick({ outcome: 'saved' }, undefined, { lost: true }));
  assert.equal(s[0].progress, 0);
  for (let i = 0; i < 2; i++) R.feedGoals(s, kick({ outcome: 'goal' }));
  assert.equal(R.feedGoals(s, kick({ outcome: 'goal' })).length, 1);
  assert.equal(R.feedGoals(s, kick({ outcome: 'wide' }, undefined, { lost: true })).length, 0);
  assert.ok(s[0].done && s[0].progress === 3);

  const g = one('goals', 1);
  R.feedGoals(g, kick({ outcome: 'goal' }, { type: 'train' }));
  R.feedGoals(g, kick({ outcome: 'goal' }, { type: 'storm', rain: 1, drill: { id: 'wet' } }));
  R.feedGoals(g, kick({ outcome: 'goal' }, { type: 'boss', trial: true }));
  assert.equal(g[0].progress, 0);

  const f = one('fame', 30);
  R.feedGoals(f, { type: 'fame', value: 20 });
  R.feedGoals(f, { type: 'fame', value: 5 });
  assert.equal(f[0].progress, 20);

  const m = one('money', 500);
  R.feedGoals(m, { type: 'money', gain: 300 });
  R.feedGoals(m, { type: 'money', gain: -100 });
  R.feedGoals(m, { type: 'money', gain: 300 });
  assert.ok(m[0].done);
  assert.equal(R.goalVM(m[0]).progress, 500);

  const c = [...one('clauses', 3), ...one('form', 2)];
  R.feedGoals(c, { type: 'season', form: 1, clauses: 2 });
  R.feedGoals(c, { type: 'season', form: 3, clauses: 1 });
  assert.ok(c.every((x) => x.done));
  assert.equal(R.goalsMet(c), 2);

  const k = one('keeper', 1, { bossId: 'reader' });
  R.feedGoals(k, { type: 'boss', id: 'twins' });
  assert.ok(!k[0].done);
  R.feedGoals(k, { type: 'boss', id: 'reader' });
  assert.ok(k[0].done);

  const hits = [['long', { outcome: 'goal', dist: 26 }], ['shot', { outcome: 'goal', shot: 'dip' }], ['corner', { outcome: 'goal', zone: 'top-left' }], ['storm', { outcome: 'goal' }]];
  for (const [id, res] of hits) assert.equal(R.feedGoals(one(id, 1, { shot: 'dip' }), kick(res, { type: 'storm' })).length, 1, id);
  assert.equal(R.feedGoals(one('set', 1), { type: 'set' }).length, 1);
});

test('trial nodes are valid and tries clamp', () => {
  for (let seed = 1; seed <= 100; seed++) {
    [20, 22, 25, 27, 30].forEach((d, i) => {
      const n = R.trialNode(rng(seed), i + 1, T);
      assert.ok(n.trial && n.type === 'trial' && n.bossName && n.name === 'Trial Kick');
      assert.ok(Math.abs(Math.hypot(n.ball.x, n.ball.z) - d) < 0.02);
      assert.ok(n.kicks >= 1 && n.kicks <= 3 && n.danger >= 2 && n.danger <= 5);
      assert.ok(n.keeper.skill >= 0.05 && n.keeper.skill <= 0.95);
      for (const v of [n.wind.x, n.wind.z, n.wall.offset, n.keeper.react, n.keeper.reach, n.seed]) assert.ok(Number.isFinite(v));
      if (i === 3) assert.ok(Math.abs(n.wind.x) >= 4 && n.wind.x <= 6 && n.rain === 1 && n.keeper.reach === 1.5);
      if (i === 4) assert.ok(n.keeper.twin);
      n.lines.forEach(clean);
    });
  }
  assert.equal(R.trialNode(rng(1), 6, T), null);
  assert.equal(R.trialTries(1, 5, T), 3);
  assert.equal(R.trialTries(5, 0, { trialTriesAdd: -1 }), 1);
  assert.equal(R.trialTries(5, 1, T), 2);
  assert.ok(R.trialNode(rng(1), 1, { trialEase: 2 }).keeper.skill < R.trialNode(rng(1), 1, T).keeper.skill);
});

test('ranks, shots, wall traits', () => {
  assert.equal(R.RANKS.length, 6);
  assert.equal(R.rankAt(0).n, 1);
  assert.equal(R.rankAt(99).n, 6);
  assert.deepEqual(R.shotsForRank(6), ['curl', 'driver', 'dip', 'knuckle', 'chip', 'signature']);
  R.RANKS.forEach((r) => [r.name, r.where, ...r.opens].forEach(clean));
  [...R.WALL_TRAITS, ...R.SIG_TRAITS].forEach((t) => { clean(t.name); clean(t.text); });
  const node = { ball: { x: 3, z: 20 }, wall: { count: 2, jump: true, offset: 0.5 } };
  assert.equal(R.applyWallTrait(node, null), node);
  assert.equal(R.applyWallTrait(node, 'short').wall.count, 2);
  assert.equal(R.applyWallTrait(node, 'nervous').wall.jump, false);
  assert.equal(R.applyWallTrait(node, 'gossips').wall.offset, 0);
  assert.equal(node.wall.jump, true);
});

test('signature name and shot limits', () => {
  assert.equal(R.cleanSigName('  <b>My\n\t  Shot\u0007</b>  '), 'bMy Shot/b');
  assert.equal(R.cleanSigName('x'.repeat(40)).length, 16);
  assert.equal(R.cleanSigName(' <> '), R.SIG_DEFAULT_NAME);
  assert.equal(R.cleanSigName(undefined), R.SIG_DEFAULT_NAME);
  assert.deepEqual(Object.keys(R.shotDefs(null)), ['chip']);
  for (const a of R.SIG_TRAITS) for (const b of R.SIG_TRAITS) {
    const d = R.shotDefs({ name: 'x', traits: [a.id, b.id] }).signature;
    assert.ok(d.speed <= 1.15 && d.side <= 1.7 && Array.isArray(d.flight));
    for (const k of ['speed', 'side', 'base', 'gain', 'lean']) assert.ok(Number.isFinite(d[k]));
  }
});

test('rewards, stars, score, view', () => {
  const three = R.rankRewards(rng(3), []);
  assert.equal(new Set(three).size, 3);
  assert.equal(R.rankRewards(rng(3), R.rankRewards(rng(3), [])).filter((id) => three.includes(id)).length, 0);
  assert.equal(R.rankStars(1), 1);
  assert.equal(R.rankStars(6), 35);
  assert.equal(R.careerScore({ topRank: 3, careerStats: { goals: 5, clauses: 2, sets: 1 } }), 308);
  for (let rank = 1; rank <= 6; rank++) {
    const vm = R.rankVM({ rank, rankGoals: R.offerGoals(rng(rank), rank, T), trialFails: 0, signature: rank === 6 ? { name: 'Moon', traits: [] } : null }, T);
    assert.equal(vm.need, 3);
    assert.equal(vm.ready, false);
    assert.equal(vm.last, rank === 6);
    assert.equal(vm.next === null, rank === 6);
    clean(vm.trialText);
    assert.ok(!/undefined|NaN/.test(JSON.stringify(vm)));
  }
});

test('money goals read as money, in the text and in the progress', () => {
  const g = { id: 'money', target: 1000, progress: 400, done: false };
  assert.equal(R.goalText(g), 'Earn £1,000');
  assert.equal(R.goalVM(g).progressText, '£400 of £1,000');
  assert.equal(R.goalVM({ ...g, done: true }).progressText, 'Met');
  assert.equal(R.goalVM({ id: 'goals', target: 4, progress: 2, done: false }).progressText, '2 of 4');
});

test('report keeps room for the career block; the renamed unlock', () => {
  const T = Object.fromEntries(TWEAKS.map((d) => [d.key, d.def + 1]));
  const career = Array.from({ length: 14 }, (_, i) => `career ${i}`);
  const out = buildReport({ T, career, kicks: Array(12).fill({ outcome: 'goal' }) }).split('\n');
  assert.ok(out.length <= 60);
  for (const l of career) assert.ok(out.includes(l), l);
  assert.equal(unlockById('wild_pool').name, 'Stamp Collector');
  assert.ok(R.RANKS[2].opens.includes('Pick your class'));
});


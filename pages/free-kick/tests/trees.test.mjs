import test from 'node:test';
import assert from 'node:assert/strict';
import * as P from '../src/trees.js';
import { newMods } from '../src/perks.js';
import { DEFAULTS } from '../src/config.js';

const T = { ...DEFAULTS };
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} != ${b}`);
const rich = (cls = null) => Object.assign(P.newProg(T), { points: 100, cls });
const own = (...nodes) => Object.assign(P.newProg(T), { nodes });
const N = { type: 'match', danger: 1, kicks: 3, ball: { x: 0, z: 20 } };
const mods = (ids, node = N, tryNo = 1, shot = 'curl', t = T) => P.treeMods(own(...ids), node, tryNo, shot, t);
const clean = (v) => assert.doesNotMatch(JSON.stringify(v), /undefined|NaN|null|—|→/);

test('shape and purity', () => {
  assert.equal(P.NODES.length, 30);
  assert.equal(new Set(P.NODES.map((n) => n.id)).size, 30);
  assert.ok(P.NODES.every((n) => P.BALANCE.fx[n.id] && P.nodeById(n.id) === n));
  const p = own('a1', 'i1'), before = structuredClone(p);
  const node = structuredClone(N);
  P.treeMods(p, node, 1, 'curl', T); P.treesVM(p, 3, T); P.lifeVM(p);
  P.nodeState(p, 'a2', 1, T); P.nodeCost(p, 'a9', T);
  assert.deepEqual(p, before);
  assert.deepEqual(node, N);
  assert.deepEqual(mods([]), newMods());
});

test('xp curve, points and cap', () => {
  const p = P.newProg(T);
  assert.deepEqual([p.level, p.points, P.xpNeed(1), P.xpNeed(10)], [1, 1, 35, 80]);
  assert.deepEqual(P.addXp(p, 34, T), { gain: 34, level: 1, up: false, xp: 34, need: 35 });
  assert.deepEqual(P.addXp(p, 1 + 40 + 3, T), { gain: 44, level: 3, up: true, xp: 3, need: 45 });
  assert.equal(p.points, 3);
  assert.equal(P.addXp(P.newProg(T), 10, { ...T, xpMul: 2 }).gain, 20);
  assert.deepEqual(P.addXp(p, 1e6, T), { gain: 1e6, level: 30, up: true, xp: 0, need: 0 });
  assert.equal(p.points, 30);
  assert.deepEqual(P.addXp(p, 50, T), { gain: 0, level: 30, up: false, xp: 0, need: 0 });
  const q = P.newProg({ ...T, pointsPerLevel: 2 });
  P.addXp(q, 35, { ...T, pointsPerLevel: 2 });
  assert.equal(q.points, 3);
});

test('newProg by rank and start level', () => {
  assert.deepEqual([1, 2, 3, 4, 5, 6].map((r) => P.newProg(T, r).level), [1, 6, 11, 17, 22, 26]);
  assert.deepEqual([1, 2, 3].map((r) => P.newProg(T, r).cls), [null, null, 'artist']);
  assert.equal(P.newProg({ ...T, classPick: 2 }, 2).cls, 'cannon');
  assert.equal(P.newProg({ ...T, startLevel: 9 }).points, 9);
  assert.equal(P.newProg({ ...T, startLevel: 30, levelCap: 10 }).level, 10);
});

test('costs, mastery, gates, class, respec', () => {
  const p = rich();
  assert.deepEqual(['a1', 'a3', 'a4', 'a9', 'a10'].map((id) => P.nodeCost(p, id, T)), [1, 1, 2, 2, 4]);
  assert.equal(P.nodeCost(p, 'a1', { ...T, nodeCostAdd: -1 }), 1);
  assert.equal(P.nodeCost(p, 'a10', { ...T, nodeCostAdd: 2 }), 6);
  p.use.artist = 14;
  assert.equal(P.nodeCost(p, 'a10', T), 4);
  assert.equal(P.nodeCost(p, 'a10', { ...T, masteryEase: 2 }), 3);
  p.use.artist = 15;
  assert.deepEqual([P.nodeCost(p, 'a10', T), P.nodeCost(p, 'a4', T), P.nodeCost(p, 'a1', T), P.nodeCost(p, 'c10', T)], [3, 1, 1, 4]);
  p.use.artist = 0;

  assert.equal(P.buyNode(p, 'a3', 1, T).ok, false);
  assert.ok(P.buyNode(p, 'a1', 1, T).ok);
  assert.equal(P.buyNode(p, 'a1', 1, T).ok, false);
  for (const id of ['a2', 'a3', 'a4', 'a5']) assert.ok(P.buyNode(p, id, 1, T).ok, id);
  assert.match(P.nodeState(p, 'a6', 1, T).why, /First Team/);
  assert.ok(P.pickClass(p, 'cannon').ok);
  assert.equal(P.pickClass(p, 'artist').ok, false);
  assert.equal(P.buyNode(p, 'a6', 3, T).ok, false);
  p.cls = 'artist';
  assert.equal(P.buyNode(p, 'a10', 3, T).ok, false);
  for (const id of ['a6', 'a7', 'a8', 'a9', 'a10']) assert.ok(P.buyNode(p, id, 3, T).ok, id);
  assert.equal(p.points, 100 - (3 + 4 + 8 + 4));
  assert.equal(P.respec(p).ok, false);
  p.respecs = 1;
  assert.ok(P.respec(p).ok);
  assert.deepEqual([p.points, p.nodes, p.cls, p.respecs, p.spent], [100, [], 'artist', 0, 0]);
  const poor = P.newProg(T);
  poor.points = 0;
  assert.equal(P.nodeState(poor, 'a1', 1, T).why, 'Needs 1 point.');
});

test('life tree and effects', () => {
  const p = P.newProg(T);
  assert.deepEqual([P.lifeRoom(p), P.drawCount(p), P.wageMul(p), P.curseMul(p), P.formBonus(p), P.drillXpMul(p)], [8, 3, 1, 1, 0, 1]);
  assert.equal(P.placeLife(p, 'wit').ok, false);
  p.lifePoints = 20;
  const odds = P.askOdds(p, T, 2);
  for (const l of P.LIFE) for (let i = 0; i < 2; i++) assert.ok(P.placeLife(p, l.id).ok);
  assert.equal(P.placeLife(p, 'wit').ok, false);
  assert.deepEqual([P.lifeRoom(p), P.drawCount(p), P.formBonus(p), p.lifePoints], [0, 5, 2, 12]);
  near(P.wageMul(p), 1.1); near(P.curseMul(p), 0.4); near(P.drillXpMul(p), 1.3); near(P.askOdds(p, T, 2), odds + 0.3);
  assert.ok(P.lifeVM(p).every((r) => !r.can && r.lv === 2));
});

test('mastery counters', () => {
  const p = P.newProg(T);
  const use = () => [p.use.artist, p.use.cannon, p.use.ice];
  P.noteUse(p, { outcome: 'wide', shot: 'curl' }, { danger: 5 });
  assert.deepEqual(use(), [0, 0, 0]);
  P.noteUse(p, { outcome: 'goal', shot: 'curl' }, { danger: 1, kicks: 3 }, 1);
  P.noteUse(p, { outcome: 'saved', shot: 'knuckle' }, { danger: 4 });
  P.noteUse(p, { outcome: 'goal', shot: 'driver' }, { danger: 1, kicks: 2 }, 2);
  assert.deepEqual(use(), [1, 2, 2]);
  P.noteUse(p, { outcome: 'goal', drill: { hit: 0 } }, { drill: { feeds: ['ice', 'cannon'] } });
  P.noteUse(p, { outcome: 'miss', drill: { hit: 0.5 } }, { drill: { feeds: ['ice', 'cannon'] } });
  assert.deepEqual(use(), [1, 3, 3]);
});

test('each node does its thing', () => {
  const same = { a1: ['bendMul', 1.12], a2: ['sweetMul', 1.2], a4: ['errorMul', 0.85], a5: ['aimPreview', 1.3], a10: ['cornerWide', 0.3],
    c1: ['powerMul', 1.03], c2: ['powerErrMul', 0.5], c3: ['heavy', 0.4], c4: ['keeperReactAdd', 0.015], c7: ['rattle', 0.5], c9: ['wallJumpMul', 0.6],
    i5: ['windMul', 0.6], i8: ['keeperReactAdd', 0.11] };
  for (const [id, [k, v]] of Object.entries(same)) near(mods([id])[k], v);
  for (const [id, k] of [['a3', 'lastPath'], ['a6', 'lateDip'], ['a7', 'wallTell'], ['c10', 'thunder'], ['i3', 'secondLook'], ['i7', 'windLine']]) assert.equal(mods([id])[k], true, id);
  near(mods(['a8']).bendMul, 1.15); near(mods(['a8']).dipMul, 1.15);
  near(mods(['a9']).errorMul, 0.75); near(mods(['a9'], N, 1, 'driver').errorMul, 1);
  near(mods(['c5']).errorMul, 0.92); near(mods(['c5'], N, 1, 'knuckle').errorMul, 0.85);
  near(mods(['c6']).errorMul, 1); near(mods(['c6'], { ...N, ball: { x: 0, z: 29 } }).dragMul, 0.7);
  near(mods(['c8']).powerMul, 1.03); near(mods(['c8']).errorMul, 0.92);
  near(mods(['i2']).tapMul, 0.7); near(mods(['i2']).errorMul, 0.8); near(mods(['i7']).windMul, 0.8);
  near(mods(['i4']).errorMul, 1); near(mods(['i4'], N, 2).errorMul, 0.7);
  const hot = { ...N, danger: 5 };
  near(mods(['i1'], hot).errorMul, 1.2 / 1.4); near(mods(['i1'], hot).sweetMul, 1.2);
  near(mods(['i6'], hot, 2).errorMul, 1); near(mods(['i6'], hot, 3).errorMul, 1 / 1.4); near(mods(['i6'], N, 3).sweetMul, 1.2);
  near(mods(['i6'], { ...N, kicks: 1, drill: {} }, 1).sweetMul, 1);
  for (const node of [{ ...N, type: 'boss' }, { ...N, type: 'trial', trial: true }]) {
    near(mods(['i9'], node).errorMul, 0.8); near(mods(['i10'], node).keeperReactAdd, 0.18);
  }
  near(mods(['i9']).errorMul, 1); near(mods(['i10']).keeperReactAdd, 0);
  near(mods(['a1'], N, 1, 'curl', { ...T, treeMul: 2 }).bendMul, 1.24);
  near(mods(['a1', 'c2'], N, 1, 'curl', { ...T, treeMul: 0 }).bendMul, 1);
  assert.ok(mods(['c2'], N, 1, 'curl', { ...T, treeMul: 3 }).powerErrMul > 0);
});

test('old save', () => {
  const lv = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, { lv: v }]));
  const p = P.fromSkills(lv({ curl: 4, power: 3, nerve: 2, charm: 1, discipline: 2, wit: 6, cool: 10 }), 3);
  assert.deepEqual([p.level, p.points, p.cls, p.life], [9, 9, null, { charm: 0, discipline: 1, wit: 2, cool: 2 }]);
  assert.equal(P.fromSkills({}, 1).level, 1);
  assert.equal(P.fromSkills(lv({ curl: 10, power: 10, nerve: 10, trick: 10 }), 6).level, 30);
});

test('view text is clean', () => {
  for (const p of [P.newProg(T), P.newProg(T, 6), Object.assign(rich('ice'), { lifePoints: 3, use: { artist: 99, cannon: 0, ice: 3 } })]) {
    for (const rank of [1, 3]) {
      const v = P.treesVM(p, rank, T);
      clean({ ...v, cls: v.cls || '' });
      assert.deepEqual(v.trees.map((t) => t.nodes.length), [10, 10, 10]);
      assert.equal(v.classDue, rank >= 3 && !p.cls);
    }
  }
  clean(P.TREES); clean(P.NODES); clean(P.LIFE);
});

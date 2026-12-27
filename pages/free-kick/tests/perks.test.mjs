import test from 'node:test';
import assert from 'node:assert/strict';
import { PERKS, LOCKED_PERKS, CAREER_PERKS, CAREER_POOL, perkById, perkMods, mergeMods, newMods, offerPerks, rarityWeights } from '../src/perks.js';
import * as S from '../src/skills.js';
import * as U from '../src/unlocks.js';
import { CARDS, MENTOR_ID } from '../src/cards.js';

const seeded = (a) => () => {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const ICONS = 'goal ball glove storm long crown dumbbell heart talk bag bed coin star fire brain body camera bolt ghost curl target lock gear back deck close flag plus minus check trophy wind rain'.split(' ');
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} != ${b}`);
const firstSlot = (T, boost = 0) => {
  const r = seeded(7), n = { common: 0, rare: 0, wild: 0 };
  for (let i = 0; i < 20000; i++) n[perkById(offerPerks(r, [], boost, T)[0]).rarity]++;
  return n;
};

test('14 perks, mix and texts', () => {
  assert.equal(PERKS.length, 14);
  const by = (k) => PERKS.filter((p) => p.kind === k).length;
  assert.deepEqual([by('shot'), by('stat'), by('wild')], [4, 6, 4]);
  for (const p of [...PERKS, ...LOCKED_PERKS, ...CAREER_PERKS]) {
    assert.ok(p.text.length <= 70, p.id);
    assert.ok(ICONS.includes(p.icon), p.id);
    for (const k of Object.keys(p.mods)) assert.ok(k in newMods(), k);
  }
});

test('rarity odds follow T.rareOdds', () => {
  for (const rareOdds of [0, 1, 4]) {
    const T = { rareOdds }, w = rarityWeights(0, T), sum = w.common + w.rare + w.wild, n = firstSlot(T);
    for (const k of Object.keys(w)) assert.ok(Math.abs(n[k] / 20000 - w[k] / sum) < 0.015, `${rareOdds} ${k}`);
  }
  assert.ok(firstSlot({ rareOdds: 1 }, 1).wild > firstSlot({ rareOdds: 1 }).wild * 1.5);
});

test('no owned or repeated perks, few left', () => {
  const r = seeded(3), ids = PERKS.map((p) => p.id);
  for (let i = 0; i < 2000; i++) {
    const owned = ids.filter(() => r() < 0.4);
    const got = offerPerks(r, owned, r(), { rareOdds: 1 });
    assert.equal(new Set(got).size, got.length);
    assert.equal(got.length, Math.min(3, 14 - owned.length));
    assert.ok(got.every((id) => !owned.includes(id) && id !== 'postage_stamp'));
  }
  assert.deepEqual(offerPerks(r, ids.slice(2), 0, { rareOdds: 0 }).sort(), ids.slice(0, 2).sort());
  assert.deepEqual(offerPerks(r, ids, 0, {}), []);
  assert.deepEqual(offerPerks(r, ids, 0, {}, ['wild_pool']), ['postage_stamp']);
});

test('mergeMods maths', () => {
  const base = newMods();
  const m = mergeMods(base, { powerMul: 1.1, keeperReactAdd: 0.05, shots: ['dip'] },
    { powerMul: 1.2, keeperReactAdd: 0.1, ghostWall: true, extraTry: 1, magnet: 0.7, shots: ['dip', 'curl'] },
    { ghostWall: false, magnet: 0.7 });
  near(m.powerMul, 1.32);
  near(m.keeperReactAdd, 0.15);
  assert.deepEqual([m.ghostWall, m.doubleCurve, m.extraTry, m.magnet], [true, false, 1, 1]);
  assert.deepEqual(m.shots, ['curl', 'dip']);
  assert.deepEqual(base, newMods());
  assert.deepEqual(perkMods(['dip', 'nope']).shots, ['curl', 'dip']);
});

test('xp levels', () => {
  const s = S.newSkills();
  assert.deepEqual(S.addXp(s, 'curl', 2, {}), { level: 0, up: false, xp: 2, need: 3 });
  assert.deepEqual(S.addXp(s, 'curl', 7, {}), { level: 2, up: true, xp: 1, need: 7 });
  assert.equal(S.addXp(s, 'power', 1, { xpMul: 3 }).level, 1);
  assert.deepEqual(S.addXp(s, 'curl', 999, {}), { level: 10, up: true, xp: 0, need: 0 });
  assert.equal(S.addLevel(s, 'curl').up, false);
  assert.equal(S.addLevel(s, 'wit').level, 1);
});

test('skill mods grow with level', () => {
  const at = (lv, danger = 5, shot) => {
    const s = S.newSkills();
    for (const k in s) s[k].lv = lv;
    return S.skillMods(s, { danger }, 1, shot);
  };
  for (let lv = 1; lv <= 10; lv++) {
    const a = at(lv - 1), b = at(lv);
    for (const k of ['bendMul', 'powerMul', 'sweetMul', 'dipMul']) assert.ok(b[k] > a[k], k);
    assert.ok(b.errorMul < a.errorMul && b.errorMul > 0);
  }
  assert.ok(at(3, 3, 'dip').errorMul < at(3, 3).errorMul);
  near(at(10, 1).errorMul, 0.5);
  assert.deepEqual([0, 3, 6, 10].map((lv) => S.drawCount({ wit: { lv } })), [3, 4, 5, 5]);
  assert.ok(S.askOdds({ charm: { lv: 2 } }, {}, 1) > S.askOdds(S.newSkills(), {}, 1));
});

test('kick xp', () => {
  const res = { outcome: 'goal', side: 0.5, topSpeed: 100, zone: 'top-left', quality: 1, shot: 'dip' };
  assert.deepEqual(S.kickXp(res, { danger: 4, kicks: 2 }, 1).map((x) => x.skill), ['curl', 'power', 'placement', 'nerve', 'trick']);
  assert.deepEqual(S.kickXp({ outcome: 'wide', side: 0, topSpeed: 60, shot: 'curl' }, { danger: 1, kicks: 2 }, 1), [{ skill: 'cool', xp: 1 }]);
});

test('unlock buying and stars', () => {
  assert.equal(U.UNLOCKS.length, 7);
  const meta = U.newMeta();
  assert.equal(U.buyUnlock(meta, 'start_dip').ok, false);
  meta.stars = 10;
  assert.equal(U.buyUnlock(meta, 'start_dip').ok, true);
  assert.equal(meta.stars, 6);
  assert.equal(U.buyUnlock(meta, 'start_dip').ok, false);
  assert.equal(U.buyUnlock(meta, 'nope').ok, false);
  assert.deepEqual(meta.owned, ['start_dip']);
  assert.equal(U.starsForV1({ careerStats: { goals: 9 }, history: [{}], fame: 50 }).stars, 5);
});

test('rank stars lines', () => {
  assert.deepEqual(U.starsFor({ topRank: 1, careerStats: {} }), { stars: 1, lines: ['Reached Trialist: +1 star'] });
  assert.deepEqual(U.starsFor({ topRank: 3, careerStats: { goalsMet: 5 } }),
    { stars: 12, lines: ['Reached First Team: +7 stars', '5 rank goals met: +5 stars'] });
  assert.equal(U.starsFor({ topRank: 6 }).stars, 35);
  assert.deepEqual([U.newMeta().best.rank, U.newMeta().best.score], [0, 0]);
});

test('career perks are never offered', () => {
  assert.equal(CAREER_PERKS.length, 5);
  assert.ok(CAREER_PERKS.every((p) => p.career && p.kind === 'stat' && p.rarity === 'rare' && perkById(p.id) === p));
  assert.equal(CAREER_POOL.length, 7);
  assert.ok(CAREER_POOL.every((id) => perkById(id)));
  const r = seeded(11), ids = new Set(CAREER_PERKS.map((p) => p.id));
  for (let i = 0; i < 3000; i++) assert.ok(offerPerks(r, [], r(), { rareOdds: 4 }, ['wild_pool']).every((id) => !ids.has(id)));
  assert.deepEqual(offerPerks(r, [...PERKS, ...LOCKED_PERKS].map((p) => p.id), 0, {}, ['wild_pool']), []);
  assert.equal(perkById('driver').name, 'Power Shot');
});

test('applyStart', () => {
  const trouble = CARDS.filter((c) => c.suit === 'Trouble').map((c) => c.id);
  const deck = [...trouble.slice(0, 2), ...CARDS.filter((c) => c.suit === 'Money').slice(0, 3).map((c) => c.id)];
  const st = U.applyStart({ perks: [], form: 3, formMax: 3, deck }, U.UNLOCKS.map((u) => u.id), seeded(1));
  assert.deepEqual([st.form, st.formMax, st.offerBoost], [4, 4, 1]);
  assert.deepEqual(st.perks, ['dip', 'knuckle']);
  assert.equal(st.nextPerks.length, 3);
  assert.equal(st.deck.filter((id) => trouble.includes(id)).length, 0);
  assert.ok(st.deck.includes(MENTOR_ID));
  assert.equal(st.deck.length, 4);
});

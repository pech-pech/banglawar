import test from 'node:test';
import assert from 'node:assert/strict';
import { makeRng, seedFromText, seedToText } from '../js/rng.js';
import { dealRound, passDir, passPacks } from '../js/draft.js';
import { schedule, newTable, applyResult, standings } from '../js/league.js';
import { CARDS, CARD, STARTER_IDS } from '../js/cards.js';

const ALL = CARDS.map((c) => c.id); // 24 starters + fenrir
const CFG = { packSize: 7, picks: 6, copies: 4, minTroops: 2, minTowers: 1, minRelics: 1, pts1: 2, pts2: 3, pts3: 4 };

function run(ids, cfg, seed, mod) {
  const rng = makeRng(seed);
  let used = {};
  const packs = [];
  for (let round = 1; round <= 3; round++) {
    const d = dealRound(ids, used, round, cfg, rng, mod);
    used = d.usedCounts;
    assert.equal(d.packs.length, 4);
    packs.push(...d.packs);
  }
  return { packs, used };
}

const count = (pack, kind) => pack.filter((id) => CARD[id].kind === kind).length;

test('500 seeds: full legal packs within supply, with and without siege', () => {
  for (const ids of [STARTER_IDS, ALL]) {
    for (const mod of [null, 'siege']) {
      for (let seed = 0; seed < 500; seed++) {
        const { packs, used } = run(ids, CFG, seed, mod);
        for (const p of packs) {
          assert.equal(p.length, 7);
          assert.equal(new Set(p).size, 7);
          assert.ok(count(p, 'TROOP') >= 2, `troops seed ${seed}`);
          assert.ok(count(p, 'TOWER') >= (mod ? 3 : 1), `towers seed ${seed}`);
          assert.ok(count(p, 'RELIC') >= 1, `relics seed ${seed}`);
        }
        for (const [id, n] of Object.entries(used)) assert.ok(n <= 4, `${id} x${n} seed ${seed} ${mod}`);
      }
    }
  }
});

test('packs are shuffled: every name and every slot varies', () => {
  const first = {};
  const packsSeen = new Set();
  for (let seed = 0; seed < 500; seed++) {
    const { packs } = run(STARTER_IDS, CFG, seed, null);
    first[packs[0][0]] = (first[packs[0][0]] || 0) + 1;
    packsSeen.add([...packs[0]].sort().join());
  }
  assert.equal(Object.keys(first).length, 24);
  assert.ok(Math.max(...Object.values(first)) < 60);
  assert.ok(packsSeen.size > 490);
});

test('Tweak extremes: never throws, no repeat, packs stay full', () => {
  for (const packSize of [0, 1, 2, 3, 6, 7, 9, 12, 24, 40]) {
    for (const copies of [0, 1, 2, 4, 10]) {
      for (const mins of [[2, 1, 1], [0, 0, 0], [9, 9, 9]]) {
        for (const mod of [null, 'siege']) {
          const cfg = { ...CFG, packSize, copies, minTroops: mins[0], minTowers: mins[1], minRelics: mins[2] };
          const { packs } = run(ALL, cfg, 7, mod);
          for (const p of packs) {
            assert.equal(p.length, Math.min(packSize, ALL.length));
            assert.equal(new Set(p).size, p.length);
          }
        }
      }
    }
  }
});

test('same seed, same deal; input counts untouched', () => {
  assert.deepEqual(run(ALL, CFG, 42, 'siege'), run(ALL, CFG, 42, 'siege'));
  const used = {};
  dealRound(ALL, used, 1, CFG, makeRng(1), null);
  assert.deepEqual(used, {});
});

test('rng: deterministic, fork ignores use, seed text round trips', () => {
  const a = makeRng(5);
  const before = a.fork('x').next();
  a.next();
  assert.equal(a.fork('x').next(), before);
  assert.notEqual(a.fork('y').next(), before);
  const arr = [1, 2, 3, 4];
  assert.deepEqual(a.shuffle(arr).sort(), arr);
  assert.ok(a.int(3) < 3 && arr.includes(a.pick(arr)));
  for (const n of [0, 1, 123456789, 36 ** 6 - 1]) assert.equal(seedFromText(seedToText(n)), n);
  assert.match(seedToText(seedFromText('hello war')), /^[A-Z0-9]{6}$/);
});

test('passing: left, right, left', () => {
  assert.deepEqual([1, 2, 3].map(passDir), [1, -1, 1]);
  assert.deepEqual(passPacks(['a', 'b', 'c', 'd'], 1), ['d', 'a', 'b', 'c']);
  assert.deepEqual(passPacks(['a', 'b', 'c', 'd'], 2), ['b', 'c', 'd', 'a']);
});

test('league: each pair once, seat 0 first; points, margin, head-to-head', () => {
  for (let seed = 0; seed < 100; seed++) {
    const s = schedule(makeRng(seed));
    assert.equal(s.length, 3);
    assert.ok(s.every((r) => r[0][0] === 0));
    assert.equal(new Set(s.flat().map((m) => [...m].sort().join())).size, 6);
  }
  const t = newTable();
  applyResult(t, 0, 1, { winner: 'a', margin: 5 }, 1, CFG);
  applyResult(t, 2, 3, { winner: 'draw', margin: 0 }, 1, CFG);
  assert.deepEqual([t[0].pts, t[0].margin, t[1].margin, t[2].pts, t[3].d], [2, 5, -5, 1, 1]);
  assert.deepEqual(standings(t, 9).map((r) => r.place), [1, 2, 3, 4]);
  assert.equal(standings(t, 9)[0].seat, 0);
  assert.equal(standings(t, 9)[3].seat, 1);

  const tie = newTable();
  Object.assign(tie[2], { pts: 4, beat: [3] });
  Object.assign(tie[3], { pts: 4 });
  for (let seed = 0; seed < 20; seed++) assert.equal(standings(tie, seed)[0].seat, 2);
  assert.deepEqual(JSON.parse(JSON.stringify(t)), t);
});

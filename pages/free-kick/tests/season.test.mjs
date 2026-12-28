import test from 'node:test';
import assert from 'node:assert/strict';
import { rng } from '../src/rng.js';
import { makeSeason, trainNode, reachable, nodeInfo, KICK_TYPES } from '../src/map.js';
import { CLUBS, HOME, clubById, offerClubs, strengthEffect, opponentFor } from '../src/clubs.js';
import { CLAUSES, offerClauses, makeClause, feedClauses, clauseText } from '../src/clauses.js';

const SEEDS = 500;
const isKick = (q) => KICK_TYPES.includes(q.type);
const within = (v, a, b, what) => assert.ok(v >= a && v <= b, `${what} ${v} not in ${a}..${b}`);

/** Best sum of score(node) over any path (or worst with Math.min). */
function best(rows, score, choose = Math.max) {
  const memo = new Map(rows.flat().map((q) => [q.id, q]));
  const got = new Map();
  for (const row of [...rows].reverse()) {
    for (const q of row) got.set(q.id, score(q) + (q.next.length ? choose(...q.next.map((id) => got.get(id))) : 0));
  }
  assert.equal(got.size, memo.size);
  return choose(...rows[0].map((q) => got.get(q.id)));
}

function checkKick(q) {
  const dist = Math.hypot(q.ball.x, q.ball.z);
  const [lo, hi] = { league: [18, 22], keeper: [20, 24], storm: [19, 24], long: [27, 33], boss: [25, 29] }[q.type];
  within(dist, lo, hi, `${q.type} dist`);
  within(q.ball.x, -14, 14, 'bx');
  within(q.ball.z, 16, 34, 'bz');
  within(q.wall.count, q.type === 'long' ? 2 : 3, q.type === 'long' ? 3 : q.type === 'boss' ? 5 : 4, 'wall');
  within(q.keeper.skill, 0, 1, 'skill');
  within(q.keeper.reach, 0.9, 1.5, 'reach');
  within(q.keeper.react, 0.12, 0.45, 'react');
  within(q.keeper.reads, 0, 1, 'reads');
  within(q.kicks, 1, 3, 'kicks');
  within(q.rain, 0, 1, 'rain');
  within(q.reward.rarity, 0, 1, 'rarity');
  assert.ok(Number.isInteger(q.reward.coins) && q.opponent);
  if (q.type === 'storm') {
    within(Math.abs(q.wind.x), 4, 9, 'wind');
    assert.equal(q.rain, 1);
    assert.equal(q.wet, 1);
  }
  assert.equal(q.type === 'boss', !!q.bossId);
}

for (let n = 5; n <= 12; n++) {
  test(`map rules, rows=${n}, ${SEEDS} seeds`, () => {
    for (let seed = 1; seed <= SEEDS; seed++) {
      const season = 1 + (seed % 5);
      const club = CLUBS[seed % CLUBS.length];
      const map = makeSeason({ r: rng(seed), season, club, T: { rows: n } });
      const { rows } = map;
      const all = rows.flat();
      assert.equal(rows.length, n);
      assert.deepEqual(map.start, rows[0].map((q) => q.id));
      assert.ok(rows[0].every(isKick));
      assert.equal(rows[n - 1].length, 1);
      assert.equal(rows[n - 1][0].type, 'boss');
      assert.ok(all.filter((q) => q.type === 'boss').length === 1);
      assert.equal(rows[n - 1][0].bossId, ['octopus', 'reader', 'twins'][(season - 1) % 3]);
      assert.ok(rows[Math.floor(n / 2)].some((q) => q.type === 'talk'));

      rows.forEach((row, y) => {
        if (y < n - 1) within(row.length, 2, 3, 'row size');
        if (y > 0) assert.ok(row.some(isKick) || rows[y - 1].some(isKick), `two non-kick rows at ${y} seed ${seed}`);
        row.forEach((q, x) => {
          assert.equal(q.id, `n${y}_${x}`);
          assert.equal(q.col, x);
          within(q.danger, 1, 5, 'danger');
          if (isKick(q)) checkKick(q); else assert.ok(!q.ball && !q.wall && !q.keeper);
        });
        if (y === n - 1) return;
        const edges = row.flatMap((q) => {
          within(q.next.length, 1, 2, 'next');
          return q.next.map((id) => {
            const to = rows[y + 1].findIndex((t) => t.id === id);
            assert.ok(to >= 0);
            return [q.col, to];
          });
        });
        for (const [a, b] of edges) for (const [c, d] of edges) if (a < c) assert.ok(b <= d, `crossing seed ${seed}`);
        for (let j = 0; j < rows[y + 1].length; j++) assert.ok(edges.some((e) => e[1] === j), 'orphan');
      });

      assert.ok(best(rows, (q) => +(q.type === 'life'), Math.min) >= 2, `life on every path, seed ${seed}`);
      const types = new Set(all.map((q) => q.type));
      for (const t of ['storm', 'long', 'keeper', 'talk', 'life']) assert.ok(types.has(t), `${t} seed ${seed}`);
      assert.ok(!types.has('train'), `train node, seed ${seed}`);
      const extras = ['shop', 'rest'].filter((t) => types.has(t));
      assert.equal(extras.length >= (n === 5 ? 1 : 2), true, `extras ${extras} seed ${seed}`);
    }
  });
}

test('10-row season: every counting clause at tier 3 is reachable on some path', () => {
  for (let seed = 1; seed <= SEEDS; seed++) {
    const { rows } = makeSeason({ r: rng(seed), T: { rows: 10 } });
    const need = (id) => makeClause(id, 3).target;
    assert.ok(best(rows, (q) => +isKick(q)) >= need('goals'));
    assert.ok(best(rows, (q) => +(isKick(q) && Math.hypot(q.ball.x, q.ball.z) >= 25)) >= need('long'), `long ${seed}`);
    assert.ok(best(rows, (q) => +(isKick(q) && q.rain >= 0.8)) >= need('storm'), `storm ${seed}`);
    assert.ok(need('train') <= rows.length - 1, 'one drill per row can meet it');
  }
});

test('same seed, same season; reachable follows links', () => {
  const a = makeSeason({ r: rng(9), T: { rows: 8 } });
  assert.deepEqual(a, makeSeason({ r: rng(9), T: { rows: 8 } }));
  assert.deepEqual(reachable({ rows: a.rows, pos: null }), a.start);
  assert.deepEqual(reachable({ rows: a.rows, pos: a.rows[0][0].id }), a.rows[0][0].next);
  assert.equal(makeSeason({ r: rng(1) }).rows.length, 10);
});

test('train node and node info', () => {
  for (let seed = 1; seed <= SEEDS; seed++) {
    const t = trainNode(rng(seed), 'curl', 3);
    assert.equal(t.wall.count, 3);
    assert.equal(t.kicks, 1);
    assert.ok(t.zone.startsWith('top-'));
    within(Math.hypot(t.ball.x, t.ball.z), 18, 23, 'train dist');
  }
  for (const type of [...KICK_TYPES, 'train', 'life', 'talk', 'shop', 'rest', 'trial']) {
    const i = nodeInfo(type);
    assert.ok(i.name && i.icon && i.text && i.colour);
  }
});

test('clubs', () => {
  assert.equal(CLUBS.length, 9);
  assert.equal(new Set(CLUBS.map((c) => c.id)).size, 9);
  for (const tier of [1, 2, 3]) assert.equal(CLUBS.filter((c) => c.tier === tier).length, 3);
  for (const c of CLUBS) {
    within(c.strength, 1, 5, 'strength');
    within(c.patience, 1, 3, 'patience');
    assert.ok(c.name && c.short && c.motto && c.wage > 0 && c.colors.length === 2 && c.shorts);
    assert.match(c.crest, /^M[\d\s.\-MmLlHhVvCcSsQqTtAaZz]+$/);
  }
  for (const [rep, first, owned, tier] of [[0, true, [], 1], [40, false, [], 2], [80, false, [], 3], [0, true, ['agent'], 2], [0, false, ['agent'], 1]]) {
    const ids = offerClubs(rng(4), rep, first, owned);
    assert.equal(new Set(ids).size, 3);
    assert.ok(ids.every((id) => CLUBS.find((c) => c.id === id).tier === tier));
  }
  assert.ok(!CLUBS.some((c) => c.id === HOME.id));
  assert.equal(clubById('lantern'), HOME);
  assert.deepEqual([HOME.name, HOME.short, HOME.tier, HOME.strength, HOME.wage, HOME.patience], ['Lantern Town', 'LTN', 1, 2, 40, 0]);
  assert.match(HOME.crest, /^M[\d\s.\-MmLlHhVvCcSsQqTtAaZz]+$/);
  assert.ok(strengthEffect(5).closer > strengthEffect(1).closer);
  for (let s = 1; s <= 100; s++) assert.notEqual(opponentFor(rng(s), 'harbour'), 'Harbour Lights FC');
});

test('clauses: 12, personal, tiers rise, offers distinct', () => {
  assert.equal(CLAUSES.length, 12);
  for (const d of CLAUSES) {
    for (const t of [1, 2, 3]) {
      const c = makeClause(d.id, t, 1);
      const text = clauseText(c);
      assert.ok(text && !/\bteam\b|\bclub\b|\bwe\b|league|table|promot|relegat|clean sheet|[\u2014\u2192]/i.test(text), text);
    }
    assert.ok(makeClause(d.id, 3).bonus > makeClause(d.id, 2).bonus && makeClause(d.id, 2).bonus > makeClause(d.id, 1).bonus);
  }
  assert.equal(makeClause('goals', 3, 1, { clauseEase: 2 }).target, 3);
  assert.equal(makeClause('clean', 2, 1, { clauseEase: 2 }).target, 4);
  for (let s = 1; s <= SEEDS; s++) {
    const o = offerClauses(rng(s), CLUBS[0], 1, 3);
    assert.equal(new Set(o.map((c) => c.def)).size, 3);
  }
  assert.ok(offerClauses(rng(2), null, 1, 1, CLAUSES.slice(1).map((d) => d.id))[0].def === 'goals');
});

test('feedClauses reacts to each event', () => {
  const result = { outcome: 'goal', zone: 'top-left', side: 0.6, shot: 'dip', dist: 28, topSpeed: 112, bendM: -2.6 };
  const node = { type: 'boss', rain: 1 };
  const kick = { type: 'kick', result, node, tryNo: 1 };
  const all = CLAUSES.map((d) => makeClause(d.id, 1));
  const get = (id) => all.find((c) => c.def === id);
  const changed = feedClauses(all, kick).map((c) => c.def).sort();
  assert.deepEqual(changed, ['bend', 'boss', 'corner', 'curl', 'goals', 'long', 'speed', 'storm', 'trick']);
  assert.equal(get('goals').done, false);
  assert.ok(get('speed').done && get('bend').done && get('boss').done);
  assert.deepEqual(feedClauses(all, { ...kick, result: { ...result, outcome: 'saved' } }).map((c) => c.def), []); // trick is already done
  assert.deepEqual(feedClauses(all, { ...kick, node: { type: 'train', rain: 0 } }), []);
  assert.deepEqual(feedClauses(all, { type: 'fame', value: 25 }).map((c) => c.def), ['fame']);
  assert.ok(get('fame').done);
  assert.deepEqual(feedClauses(all, { type: 'train', hit: false }), []);
  assert.deepEqual(feedClauses(all, { type: 'train', hit: true }).map((c) => c.def), ['train']);
  assert.ok(get('clean').done);
  assert.deepEqual(feedClauses([makeClause('storm', 1), makeClause('goals', 1)], { ...kick, node: { type: 'storm', rain: 1, drill: { id: 'wet' } } }), []);
  assert.deepEqual([1, 2, 3].map((t) => makeClause('train', t).target), [3, 5, 7]);
  assert.equal(clauseText(makeClause('train', 2)), 'Win 5 silver or better drill medals');
  const wild = { ...kick, result: { ...result, outcome: 'wide' } };
  for (let i = 0; i < 4; i++) feedClauses(all, wild);
  assert.ok(get('clean').done && !get('clean').failed);
  feedClauses(all, wild);
  assert.ok(!get('clean').done && get('clean').failed);
  assert.equal(feedClauses([makeClause('trick', 2)], { ...kick, result: { ...result, outcome: 'saved' } }).length, 1);
  assert.equal(feedClauses([makeClause('boss', 1)], { type: 'boss', id: 'octopus' }).length, 1);
  assert.equal(feedClauses([makeClause('boss', 3)], { ...kick, tryNo: 2 }).length, 0);
  assert.equal(feedClauses([makeClause('boss', 2)], { ...kick, tryNo: 2 }).length, 1);
});

test('10-row season: 2..4 life nodes per path, about 6 kicks, 4 reachable', () => {
  for (let seed = 1; seed <= SEEDS; seed++) {
    const { rows } = makeSeason({ r: rng(seed), T: { rows: 10 } });
    const life = (q) => +(q.type === 'life');
    assert.equal(best(rows, life, Math.min) >= 2, true, `min life, seed ${seed}`);
    assert.equal(best(rows, life), 4, `max life, seed ${seed}`);
    assert.ok(best(rows, (q) => +isKick(q), Math.min) >= 5 && best(rows, (q) => +isKick(q)) === 6, `kicks, seed ${seed}`);
    for (const y of [1, 3, 5, 7]) assert.ok(rows[y].some((q) => q.type === 'life'), `life offered in row ${y}`);
  }
});

for (let n = 5; n <= 12; n++) {
  test(`gates off, rows=${n}: no storm, shop or talk; structure holds`, () => {
    const gates = { storm: false, shop: false, talk: false };
    for (let seed = 1; seed <= SEEDS; seed++) {
      const { rows } = makeSeason({ r: rng(seed), season: 1 + (seed % 5), T: { rows: n }, level: 0.2, gates });
      const all = rows.flat();
      assert.equal(rows.length, n);
      assert.ok(all.every((q) => !['storm', 'shop', 'talk', 'train'].includes(q.type)), `gated type, seed ${seed}`);
      assert.ok(rows[0].every(isKick));
      assert.equal(rows[n - 1].length, 1);
      assert.equal(rows[n - 1][0].type, 'boss');
      rows.forEach((row, y) => {
        if (y < n - 1) within(row.length, 2, 3, 'row size');
        if (y > 0) assert.ok(row.some(isKick) || rows[y - 1].some(isKick), `two non-kick rows at ${y} seed ${seed}`);
        row.forEach((q) => { within(q.danger, 1, 5, 'danger'); if (isKick(q)) checkKick(q); });
        if (y === n - 1) return;
        const edges = row.flatMap((q) => q.next.map((id) => [q.col, rows[y + 1].findIndex((t) => t.id === id)]));
        for (const [a, b] of edges) for (const [c, d] of edges) if (a < c) assert.ok(b <= d, `crossing seed ${seed}`);
        for (let j = 0; j < rows[y + 1].length; j++) assert.ok(edges.some((e) => e[1] === j), 'orphan');
      });
      const life = (q) => +(q.type === 'life');
      assert.ok(best(rows, life, Math.min) >= 2, `life on every path, seed ${seed}`);
      if (n === 10) {
        assert.equal(best(rows, life), 4);
        assert.ok(best(rows, (q) => +isKick(q), Math.min) >= 5 && best(rows, (q) => +isKick(q)) === 6);
      }
    }
  });
}

test('level: default equals season, gates default on, below 1 eases keepers', () => {
  let easy = 0, normal = 0;
  for (let seed = 1; seed <= SEEDS; seed++) {
    const season = 1 + (seed % 5);
    const gates = { storm: true, shop: true, talk: true };
    assert.deepEqual(makeSeason({ r: rng(seed), season }), makeSeason({ r: rng(seed), season, level: season, gates }));
    const a = makeSeason({ r: rng(seed), level: 0.2 }).rows.flat();
    const b = makeSeason({ r: rng(seed), level: 1 }).rows.flat();
    a.forEach((q, i) => {
      if (!isKick(q)) return;
      assert.ok(q.keeper.skill <= b[i].keeper.skill && q.danger <= b[i].danger && q.danger >= 1);
      within(q.keeper.skill, 0.12, 0.95, 'skill');
      easy += q.keeper.skill;
      normal += b[i].keeper.skill;
    });
  }
  assert.ok(easy < normal);
  assert.equal(makeClause('boss', 1, 5).boss, 'The Reader');
});

test('storm clause pay is flattened', () => {
  assert.deepEqual([1, 2, 3].map((t) => makeClause('storm', t).bonus), [1300, 3000, 6000]);
});

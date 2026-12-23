import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fight } from '../js/battle.js';
import { CARD, CARDS, TAGS } from '../js/cards.js';
import { defaultCfg } from '../js/config.js';

// Rule tests use made-up cards, so tuning the real stats cannot break them.
let made = 0;
function mk(kind, atk, hp, { rule, n = 0, tag, tags = [], name, power = 0 } = {}) {
  const id = `t-${++made}`;
  CARD[id] = {
    id, name: name ?? id, kind, tags, atk, hp, power,
    rule: rule ? { id: rule, n, ...(tag ? { tag } : {}) } : null,
  };
  return id;
}
const troop = (atk, hp, o) => mk('TROOP', atk, hp, o);
const tower = (atk, hp, o) => mk('TOWER', atk, hp, o);
const relic = (rule, power, o) => mk('RELIC', 0, 0, { rule, power, ...o });

const cfg = (over) => ({ ...defaultCfg(), levyTo: 0, ...over });
const beatSteps = (log) => log.steps.filter((s) => s.kind === 'beat');
const actOf = (step, side) => step.acts.find((a) => a.side === side);
const totals = (log, side) => beatSteps(log).map((s) => actOf(s, side).total);

/** Rebuild every unit from the steps alone and check the log against itself. */
function replay(log) {
  const units = { a: log.a.units.map((u) => ({ ...u })), b: log.b.units.map((u) => ({ ...u })) };
  const sum = (s) => units[s].filter((u) => u.row !== 'relic').reduce((n, u) => n + u.hp, 0);
  let beat = 0;
  for (const step of log.steps) {
    assert.ok(step.text.length > 0 && step.text.length <= 60, `caption length: ${step.text}`);
    assert.ok(['tag', 'pair', 'relic', 'rule', 'beat', 'end'].includes(step.kind));
    assert.ok(step.beat >= beat);
    beat = step.beat;
    for (const act of step.acts) {
      assert.ok(Array.isArray(act.src) && Number.isInteger(act.total));
      for (const b of act.buffs) {
        const u = units[b.side][b.i];
        assert.ok(b.atk >= 0 && b.hp > 0);
        u.atk = b.atk;
        u.hp = b.hp;
      }
      for (const h of act.hits) {
        const u = units[h.side][h.i];
        assert.notEqual(u.row, 'relic');
        assert.ok(h.amt > 0);
        assert.equal(h.hp, u.hp - h.amt);
        assert.ok(h.hp >= 0, 'hp never negative');
        assert.equal(h.fell, h.hp === 0);
        u.hp = h.hp;
      }
    }
    assert.equal(step.hpA, sum('a'), `hpA after "${step.text}"`);
    assert.equal(step.hpB, sum('b'), `hpB after "${step.text}"`);
  }
  assert.equal(log.steps.at(-1).kind, 'end');
  assert.equal(sum('a'), log.hpA);
  assert.equal(sum('b'), log.hpB);
  return units;
}

function mirrored(a, b, c = defaultCfg()) {
  const x = fight(a, b, c);
  const y = fight(b, a, c);
  const swap = { a: 'b', b: 'a', draw: 'draw' };
  assert.equal(y.winner, swap[x.winner]);
  assert.equal(y.margin, x.margin);
  assert.equal(y.beats, x.beats);
  assert.deepEqual([y.hpA, y.hpB], [x.hpB, x.hpA]);
  const ux = replay(x);
  const uy = replay(y);
  assert.deepEqual(uy.a, ux.b);
  assert.deepEqual(uy.b, ux.a);
  return x;
}

function randomKingdoms(count, size, seed) {
  let s = seed;
  const next = (n) => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return Math.floor((s / 4294967296) * n);
  };
  const kingdom = () => Array.from({ length: size }, () => CARDS[next(CARDS.length)].id);
  return Array.from({ length: count }, () => [kingdom(), kingdom()]);
}

for (const size of [6, 12, 18]) {
  test(`mirror and full log on random kingdoms of ${size} cards`, () => {
    for (const [a, b] of randomKingdoms(600, size, size * 7919)) mirrored(a, b);
  });
}

test('mirror holds with extreme config', () => {
  const c = { ...defaultCfg(), strikers: 1, towerEvery: 3, duskFrom: 2, beatCap: 4, tier1: 1, tier2: 2, tier3: 3, levyTo: 6 };
  for (const [a, b] of randomKingdoms(300, 12, 41)) mirrored(a, b, c);
});

test('same input, same log; input not changed', () => {
  const [[a, b]] = randomKingdoms(1, 18, 5);
  const copy = [...a];
  assert.deepEqual(fight(a, b, defaultCfg()), fight(a, b, defaultCfg()));
  assert.deepEqual(a, copy);
});

test('line up: troops newest first, towers newest first, relics oldest first', () => {
  const ids = [troop(1, 1), tower(1, 1), relic('HIT_FRONT', 1), troop(1, 1), tower(1, 1), relic('HIT_FRONT', 1)];
  const log = fight(ids, [troop(1, 1)], cfg());
  assert.deepEqual(log.a.units.map((u) => u.order), [3, 0, 4, 1, 2, 5]);
  assert.deepEqual(log.a.units.map((u) => u.i), [0, 1, 2, 3, 4, 5]);
  assert.deepEqual(log.a.units.map((u) => u.row), ['troop', 'troop', 'tower', 'tower', 'relic', 'relic']);
  assert.deepEqual(Object.keys(log.a.tags), TAGS);
});

test('levies fill up to levyTo troops, behind real troops', () => {
  const log = fight([troop(1, 9)], [], defaultCfg());
  assert.deepEqual(log.a.units.map((u) => u.cardId), [log.a.units[0].cardId, 'levy']);
  assert.deepEqual(log.b.units.map((u) => [u.cardId, u.atk, u.hp]), [['levy', 1, 3], ['levy', 1, 3]]);
});

test('BLADE and GUARD tiers buff only cards with the tag', () => {
  const k = [troop(1, 5, { tags: ['BLADE'] }), troop(1, 5, { tags: ['BLADE'] }), tower(1, 5, { tags: ['BLADE'] }),
    troop(1, 5, { tags: ['GUARD'] }), troop(1, 5, { tags: ['GUARD'] }), troop(1, 5, { tags: ['GUARD'] })];
  const log = fight(k, [troop(1, 5)], cfg());
  assert.deepEqual(log.a.tags.BLADE, { n: 3, tier: 1 });
  const [blade, guard] = log.steps;
  assert.deepEqual(actOf(blade, 'a').buffs.map((b) => b.atk), [2, 2, 2]);
  assert.deepEqual(actOf(guard, 'a').buffs.map((b) => b.hp), [7, 7, 7]);
  replay(log);
});

test('BOW tier: each BOW card adds to a volley at the enemy front, relics count', () => {
  const k = [troop(0, 5, { tags: ['BOW'] }), troop(0, 5, { tags: ['BOW'] }), relic('HIT_FRONT', 0, { tags: ['BOW'] })];
  const log = fight(k, [troop(0, 2), troop(0, 2)], cfg());
  const act = actOf(log.steps[0], 'a');
  assert.equal(act.total, 3);
  assert.deepEqual(act.hits.map((h) => h.amt), [2, 1]);
});

test('LORE tier raises own relic power', () => {
  const k = [troop(0, 5, { tags: ['LORE'] }), troop(0, 5, { tags: ['LORE'] }),
    relic('HIT_FRONT', 2, { tags: ['LORE'] })];
  const log = fight(k, [troop(0, 20)], cfg({ duskRamp: 0, lore1: 1 }));
  assert.equal(log.b.units[0].hp - log.hpB, 3);
});

test('BEAST chain: falls set off falls, then ends', () => {
  const beast = () => troop(0, 1, { tags: ['BEAST'] });
  const a = [beast(), beast(), beast()];
  const b = [beast(), beast(), beast()];
  const log = fight([...a, relic('HIT_FRONT', 1)], b, cfg({ beast1: 1 }));
  assert.equal(log.winner, 'draw');
  assert.deepEqual([log.hpA, log.hpB, log.beats], [0, 0, 0]);
  assert.equal(log.steps.filter((s) => s.kind === 'tag').length, 5);
  replay(log);
});

test('rule ADJ_ATK: the troop directly behind gets attack', () => {
  const behind = troop(1, 5);
  const log = fight([troop(1, 5), behind, troop(1, 5, { rule: 'ADJ_ATK', n: 2 })], [troop(0, 30)], cfg());
  assert.deepEqual(actOf(log.steps[0], 'a').buffs, [{ side: 'a', i: 1, atk: 3, hp: 5 }]);
  assert.equal(totals(log, 'a')[0], 5);
});

test('rule VOLLEY: both sides volley at once', () => {
  const v = () => troop(0, 2, { rule: 'VOLLEY', n: 2 });
  const log = fight([v()], [v()], cfg());
  assert.deepEqual([log.hpA, log.hpB, log.winner], [0, 0, 'draw']);
  assert.equal(log.steps[0].acts.length, 2);
});

test('rule WEAKEN: enemy front troop loses attack, not below 0', () => {
  const log = fight([troop(0, 9, { rule: 'WEAKEN', n: 5 })], [troop(2, 9)], cfg());
  assert.equal(actOf(log.steps[0], 'a').buffs[0].atk, 0);
  assert.equal(totals(log, 'b')[0], 0);
});

test('rule AURA_ATK: own tagged cards gain attack', () => {
  const k = [troop(1, 5, { tags: ['BOW'] }), troop(1, 5),
    tower(1, 5, { rule: 'AURA_ATK', n: 2, tag: 'BOW', tags: ['BOW'] })];
  const log = fight(k, [troop(0, 30)], cfg());
  assert.deepEqual(actOf(log.steps[0], 'a').buffs.map((b) => [b.i, b.atk]), [[1, 3], [2, 3]]);
});

test('rule WARD: front troop gains health', () => {
  const log = fight([troop(1, 5), troop(1, 5), tower(0, 5, { rule: 'WARD', n: 4 })], [troop(0, 30)], cfg());
  assert.deepEqual(actOf(log.steps[0], 'a').buffs, [{ side: 'a', i: 0, atk: 1, hp: 9 }]);
});

test('rule TAUNT: the tower is hit before the troops', () => {
  const log = fight([troop(3, 9)], [troop(0, 9), tower(0, 2, { rule: 'TAUNT' })], cfg());
  assert.deepEqual(actOf(beatSteps(log)[0], 'a').hits.map((h) => [h.i, h.amt]), [[1, 2], [0, 1]]);
});

test('damage spills front to back, troops then towers', () => {
  const log = fight([troop(10, 9)], [troop(0, 3), troop(0, 3), tower(0, 9)], cfg());
  assert.deepEqual(actOf(beatSteps(log)[0], 'a').hits.map((h) => [h.i, h.amt]), [[0, 3], [1, 3], [2, 4]]);
});

test('rule TOUGH: less damage per hit, and the blocked part does not spill', () => {
  const tough = () => troop(0, 4, { rule: 'TOUGH', n: 2 });
  const log = fight([troop(5, 9)], [troop(0, 9), tough()], cfg());
  assert.deepEqual(actOf(beatSteps(log)[0], 'a').hits.map((h) => [h.i, h.amt]), [[0, 3]]);
  const soaked = fight([troop(2, 9)], [troop(0, 9), tough()], cfg({ duskRamp: 0 }));
  assert.equal(soaked.hpB, 13);
  const over = fight([troop(8, 9)], [troop(0, 9), tough()], cfg());
  assert.deepEqual(actOf(beatSteps(over)[0], 'a').hits.map((h) => h.amt), [4, 2]);
});

test('only the front strikers fight; rule RESERVE adds damage from the back', () => {
  const k = [troop(5, 5, { rule: 'RESERVE', n: 2 }), troop(5, 5), troop(1, 5), troop(1, 5), troop(1, 5)];
  const log = fight(k, [troop(0, 40)], cfg());
  assert.equal(totals(log, 'a')[0], 5);
});

test('rule VANGUARD: extra attack only while in front', () => {
  const v = () => troop(1, 9, { rule: 'VANGUARD', n: 3 });
  assert.equal(totals(fight([v()], [troop(0, 40)], cfg()), 'a')[0], 4);
  assert.equal(totals(fight([v(), troop(1, 9)], [troop(0, 40)], cfg()), 'a')[0], 2);
});

test('rule RAGE: extra attack once hurt', () => {
  const log = fight([troop(1, 9, { rule: 'RAGE', n: 2 })], [troop(1, 40)], cfg());
  assert.deepEqual(totals(log, 'a').slice(0, 3), [1, 3, 3]);
});

test('rule BANE: extra attack while the enemy front card has the tag', () => {
  const k = [troop(1, 9, { rule: 'BANE', n: 2, tag: 'BEAST' })];
  const log = fight(k, [troop(0, 20), troop(0, 3, { tags: ['BEAST'] })], cfg());
  assert.deepEqual(totals(log, 'a').slice(0, 3), [3, 1, 1]);
});

test('towers fire on every second beat, and every beat once a side has no troops', () => {
  const log = fight([troop(1, 30), tower(2, 9)], [troop(0, 90)], cfg());
  assert.deepEqual(totals(log, 'a').slice(0, 4), [1, 3, 1, 3]);
  const none = fight([tower(2, 9)], [troop(0, 90)], cfg());
  assert.deepEqual(totals(none, 'a').slice(0, 3), [2, 2, 2]);
});

test('rule RAPID: the tower fires every beat', () => {
  const log = fight([troop(1, 30), tower(2, 9, { rule: 'RAPID' })], [troop(0, 90)], cfg());
  assert.deepEqual(totals(log, 'a').slice(0, 3), [3, 3, 3]);
});

test('rule MEND: front troop heals on even beats, up to its start health', () => {
  const k = [troop(0, 10), tower(0, 9, { rule: 'MEND', n: 9 })];
  const log = fight(k, [troop(1, 40)], cfg({ beatCap: 4 }));
  const heals = log.steps.filter((s) => s.kind === 'rule');
  assert.deepEqual(heals.map((s) => [s.beat, s.acts[0].buffs[0].hp]), [[2, 10], [4, 10]]);
  replay(log);
});

test('rule STRONG_ATK: strongest troop gains attack', () => {
  const log = fight([troop(5, 5), troop(2, 5), relic('STRONG_ATK', 3)], [troop(0, 40)], cfg());
  assert.deepEqual(actOf(log.steps[0], 'a').buffs, [{ side: 'a', i: 1, atk: 8, hp: 5 }]);
});

test('rule WEAK_HP: lowest-health troop gains health', () => {
  const log = fight([troop(1, 2), troop(1, 5), relic('WEAK_HP', 3)], [troop(0, 40)], cfg());
  assert.deepEqual(actOf(log.steps[0], 'a').buffs, [{ side: 'a', i: 1, atk: 1, hp: 5 }]);
});

test('rule HIT_TOWER: hits the front tower, else the enemy front', () => {
  const k = [troop(0, 9), relic('HIT_TOWER', 3)];
  const log = fight(k, [troop(0, 9), tower(0, 9)], cfg());
  assert.deepEqual(actOf(log.steps[0], 'a').hits.map((h) => h.i), [1]);
  const none = fight(k, [troop(0, 9)], cfg());
  assert.deepEqual(actOf(none.steps[0], 'a').hits.map((h) => h.i), [0]);
});

test('rule HIT_FRONT: hits the enemy front', () => {
  const log = fight([relic('HIT_FRONT', 3), troop(0, 9)], [troop(0, 9), troop(0, 9)], cfg());
  assert.deepEqual(actOf(log.steps[0], 'a').hits.map((h) => [h.i, h.amt]), [[0, 3]]);
});

test('rule FRONT_HP: front troop gains health before the same-moment enemy relic lands', () => {
  const log = fight([troop(0, 2), relic('FRONT_HP', 3)], [troop(0, 9), relic('HIT_FRONT', 4)], cfg({ duskRamp: 0 }));
  assert.equal(log.hpA, 1);
});

test('relics act oldest first', () => {
  const k = [relic('HIT_FRONT', 1, { name: 'Old' }), relic('HIT_FRONT', 2, { name: 'New' }), troop(0, 9)];
  const log = fight(k, [troop(0, 9)], cfg());
  const texts = log.steps.filter((s) => s.kind === 'relic').map((s) => s.text);
  assert.deepEqual(texts.map((t) => t.split(':')[0]), ['Old', 'New']);
});

test('dusk adds damage from duskFrom, more each beat', () => {
  const log = fight([troop(0, 90)], [troop(0, 90)], cfg());
  assert.deepEqual(totals(log, 'a'), [0, 0, 0, 0, 0, 0, 0, 0, 2, 4, 6, 8]);
  assert.ok(beatSteps(log)[8].text.startsWith('Dusk.'));
});

test('beat cap: most health wins, then most cards, else draw', () => {
  const c = cfg({ beatCap: 3 });
  const hp = fight([troop(0, 9)], [troop(0, 5)], c);
  assert.deepEqual([hp.beats, hp.winner, hp.margin], [3, 'a', 4]);
  const cards = fight([troop(0, 9)], [troop(0, 4), troop(0, 5)], c);
  assert.deepEqual([cards.winner, cards.margin], ['b', 0]);
  assert.equal(fight([troop(0, 9)], [troop(0, 9)], c).winner, 'draw');
});

test('a side with nothing standing loses', () => {
  const log = fight([troop(9, 9)], [troop(0, 3, { name: 'Minotaur' })], cfg());
  assert.deepEqual([log.winner, log.margin, log.beats], ['a', 9, 1]);
  assert.equal(beatSteps(log)[0].text, 'You deal 9: Minotaur down.');
});

test('long names and many falls still fit the caption', () => {
  const big = () => troop(9, 1, { name: 'Sixteen letters!', tags: ['BEAST'] });
  const k = Array.from({ length: 9 }, big);
  mirrored(k, [...k], cfg());
});

// node --test tests/run.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRun, pickCard, endBattle, nextRound, autoPick } from '../js/run.js';
import * as view from '../js/view.js';
import { CARD, TAGS, UNLOCK_CARD_IDS } from '../js/cards.js';
import { LORD } from '../js/lords.js';
import { defaultCfg } from '../js/config.js';
import { unlockedFrom, awardRun } from '../js/unlocks.js';
import { makeStore } from '../js/save.js';

const make = (opts = {}) => {
  const cfg = { ...defaultCfg(), ...opts.cfg };
  return createRun({ seedText: 'ABC123', unlocks: unlockedFrom(0, cfg), ...opts, cfg });
};
const clone = (x) => JSON.parse(JSON.stringify(x));
const step = (run, pick = autoPick) => {
  if (run.phase === 'draft') return pickCard(run, pick(run));
  return run.phase === 'battle' ? endBattle(run) : nextRound(run);
};
const play = (run, pick, each) => {
  for (let n = 0; run.phase !== 'end'; n++) {
    assert.ok(n < 100, 'stuck');
    each?.(run);
    step(run, pick);
  }
  return run;
};
const firstPacks = (seedText, pick) => {
  const packs = [];
  play(make({ seedText }), pick, (r) => { if (r.phase === 'draft' && r.pickNo === 1) packs.push(clone(r.packs)); });
  return packs;
};

test('a whole run: 3 rounds, 18 cards each, 6 battles', () => {
  const run = play(make());
  assert.equal(run.round, 3);
  assert.deepEqual(run.kingdoms.map((k) => k.length), [18, 18, 18, 18]);
  assert.equal(run.history.length, 18);
  assert.equal(new Set(run.battles.flat().map((f) => [f.a, f.b].sort().join())).size, 6);
  assert.ok(run.battles.every((r) => r[0].a === 0));
});

test('three lords, one per personality', () => {
  for (const seedText of ['AAAAAA', 'BBBBBB', 'CCCCCC']) {
    const run = make({ seedText });
    assert.deepEqual(run.lords.slice(1).map((l) => l.personality).sort(), ['magpie', 'warden', 'zealot']);
    assert.ok(run.lords.slice(1).every((l) => !LORD[l.lordId].unlock));
    assert.equal(run.lords[0].lordId, 'you');
    assert.equal(run.lords[0].isBot, false);
  }
});

test('unlocks add the card and the lord; unknown modifier is dropped', () => {
  const unlocks = unlockedFrom(9, defaultCfg());
  assert.ok(make({ unlocks }).cardIds.includes(UNLOCK_CARD_IDS[0]));
  assert.ok(!make().cardIds.includes(UNLOCK_CARD_IDS[0]));
  assert.ok(Array.from({ length: 20 }, (_, i) => make({ unlocks, seedText: `BOUD${i + 10}` }))
    .some((r) => r.lords.some((l) => l.lordId === 'boudica')));
  assert.equal(make({ modifierId: 'nope' }).modifierId, null);
  const siege = make({ unlocks, modifierId: 'siege' });
  assert.ok(siege.packs.every((p) => p.filter((id) => CARD[id].kind === 'TOWER').length >= 3));
});

test('same seed and picks give the same run', () => {
  assert.deepEqual(play(make()), play(make()));
});

test('same seed, different picks: same first packs in every round', () => {
  assert.deepEqual(firstPacks('ZZZ999', () => 0), firstPacks('ZZZ999', (r) => r.packs[0].length - 1));
});

test('survives a JSON round trip at every step', () => {
  const straight = play(make());
  let run = make();
  while (run.phase !== 'end') run = step(clone(run));
  assert.deepEqual(run, straight);
  assert.deepEqual(clone(straight), straight);
});

test('illegal calls change nothing', () => {
  const run = make();
  const before = clone(run);
  for (const i of [-1, 7, 1.5, undefined]) pickCard(run, i);
  endBattle(run);
  nextRound(run);
  assert.deepEqual(run, before);
});

test('picks are clamped to the pack size', () => {
  const run = make({ cfg: { picks: 9, packSize: 6 } });
  assert.equal(view.draftView(run).picks, 6);
  assert.equal(view.draftView(run).kingdom.max, 18);
  play(run);
  assert.deepEqual(run.kingdoms.map((k) => k.length), [18, 18, 18, 18]);
});

test('allBots gives seat 0 a seeded personality', () => {
  const run = make({ allBots: true });
  assert.ok(run.lords[0].isBot && run.lords[0].personality && run.lords[0].weights);
  assert.deepEqual(run, make({ allBots: true }));
  play(run);
});

test('views: shapes, plain JSON, read only', () => {
  const run = make();
  pickCard(run, 0);
  const before = clone(run);
  const d = view.draftView(run);
  assert.equal(d.cards.length, 6);
  assert.equal(d.rivals.length, 3);
  assert.equal(d.rivals.filter((r) => r.isNextFoe).length, 1);
  assert.ok(d.rivals.every((r) => r.lastCard && r.count === 1));
  assert.deepEqual(d.kingdom.tags.map((t) => t.tag), TAGS);
  assert.equal(d.order.length, 3);
  const p = view.previewPick(run, 0);
  assert.ok(p.tags.every((t) => t.to === t.from + 1 && t.effect.length <= 28));
  assert.ok(['Leads line', 'Tower', 'Relic'].includes(p.place));
  assert.equal(view.previewPick(run, 99), null);
  assert.equal(view.battleView(run), null);
  for (let s = 0; s < 4; s++) assert.equal(view.kingdomView(run, s).count, 1);
  assert.deepEqual(run, before);
  assert.deepEqual(clone(d), d);
});

test('views use live cfg and fill relic numbers', () => {
  const run = make({ cfg: { blade1: 12, lore1: 2, tier1: 1 } });
  const base = CARD.mjolnir.power;
  assert.equal(view.cardView('mjolnir').power, base);
  run.kingdoms[0] = ['anubis'];
  assert.equal(view.cardView('mjolnir', run).power, base + 2);
  assert.match(view.cardView('mjolnir', run).text, new RegExp(`${base + 2} damage`));
  assert.equal(view.kingdomView(run, 0).tags[0].effect, 'BLADE cards +12 attack');
});

test('battle, result and end views; marks match the award', () => {
  const run = make();
  while (run.phase === 'draft') step(run);
  const b = view.battleView(run);
  assert.equal(b.log, run.battles[0][0].log);
  assert.equal(b.foe.seat, run.battles[0][0].b);
  endBattle(run);
  const r = view.resultView(run);
  assert.equal(r.standings.length, 4);
  assert.equal(r.pts, { win: 2, draw: 1, loss: 0 }[r.won]);
  assert.equal(r.isLast, false);
  play(run);
  const store = new Map();
  const info = awardRun(makeStore({
    getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: (k) => store.delete(k),
  }), run);
  assert.equal(run.marks, info.marksEarned);
  const e = view.endView(run, info);
  assert.equal(e.rounds.length, 3);
  assert.equal(e.marks, run.marks);
  assert.equal(e.title, e.place === 1);
  assert.equal(make({ replay: true }).replay, true);
  assert.equal(play(make({ replay: true })).marks, 0);
});

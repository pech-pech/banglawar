import test from 'node:test';
import assert from 'node:assert/strict';
import { CARD, PAIRS, activePairs, pairText } from '../js/cards.js';
import { defaultCfg } from '../js/config.js';
import { fight } from '../js/battle.js';
import { createRun } from '../js/run.js';
import { unlockedFrom } from '../js/unlocks.js';
import * as view from '../js/view.js';

const cfg = (o = {}) => ({ ...defaultCfg(), ...o });
const pairSteps = (log) => log.steps.filter((s) => s.kind === 'pair');

test('8 pairs, real cards, target is one of the two, a card is in at most 2', () => {
  assert.equal(PAIRS.length, 8);
  const uses = {};
  for (const p of PAIRS) {
    assert.ok(CARD[p.a] && CARD[p.b] && p.a !== p.b, p.id);
    assert.ok([p.a, p.b].includes(p.target), p.id);
    assert.ok(p.name.length <= 16 && pairText(p, cfg()).length <= 40, p.id);
    if (p.power) assert.equal(CARD[p.target].kind, 'RELIC', p.id);
    else assert.notEqual(CARD[p.target].kind, 'RELIC', p.id);
    for (const c of [p.a, p.b]) uses[c] = (uses[c] || 0) + 1;
  }
  assert.ok(Math.max(...Object.values(uses)) <= 2);
});

test('every pair fires for either side and gives exactly its bonus', () => {
  for (const p of PAIRS) {
    const ids = [p.a, p.b];
    for (const s of ['a', 'b']) {
      const foe = ['great-wall', 'rostam'];
      const log = s === 'a' ? fight(ids, foe, cfg()) : fight(foe, ids, cfg());
      const steps = pairSteps(log);
      assert.equal(steps.length, 1, p.id);
      assert.ok(steps[0].text.includes(p.name) && steps[0].text.length <= 60);
      const [act] = steps[0].acts;
      assert.equal(act.side, s);
      assert.equal(act.total, p.atk + p.hp + p.power);
      assert.equal(log[s].units[act.src[0]].cardId, p.target);
    }
  }
});

test('relic pair adds real damage', () => {
  const dealt = (on) => fight(['trojan-horse', 'spartans'], ['great-wall', 'rostam'], cfg({ pairsOn: on }))
    .steps.find((s) => s.kind === 'relic').acts[0].total;
  assert.equal(dealt(1) - dealt(0), 3);
});

test('copies do not stack; the newest target gets it', () => {
  const log = fight(['minotaur', 'labyrinth', 'minotaur', 'labyrinth'], ['rostam'], cfg());
  const [step] = pairSteps(log);
  assert.equal(step.acts[0].buffs.length, 1);
  assert.equal(log.a.units[step.acts[0].src[0]].order, 2);
});

test('pairsOn 0 is off, pairMult scales, fights still mirror', () => {
  const a = ['thor', 'mjolnir', 'anubis', 'pyramid', 'sphinx'];
  const b = ['rostam', 'simurgh', 'amazons', 'troy'];
  assert.equal(pairSteps(fight(a, b, cfg({ pairsOn: 0 }))).length, 0);
  assert.equal(pairSteps(fight(['thor', 'mjolnir'], ['rostam'], cfg({ pairMult: 2 })))[0].acts[0].total, 4);
  const x = fight(a, b, cfg());
  const y = fight(b, a, cfg());
  assert.deepEqual([x.hpA, x.hpB, x.beats], [y.hpB, y.hpA, y.beats]);
});

test('views show card pairs, ready pairs and active pairs', () => {
  const run = createRun({ seedText: 'PAIR', cfg: cfg(), unlocks: unlockedFrom(0, cfg()) });
  run.kingdoms[0] = ['minotaur'];
  run.packs[0] = ['labyrinth', 'rostam'];
  const [ready, plain] = view.draftView(run).cards;
  assert.deepEqual([ready.pairReady, plain.pairReady], [['Maze and Beast'], []]);
  assert.deepEqual(view.previewPick(run, 0).pairs, [{ name: 'Maze and Beast', text: 'Minotaur +3 health' }]);
  assert.equal(view.cardView('pyramid', run).pairs.length, 2);
  run.kingdoms[0].push('labyrinth');
  assert.equal(view.kingdomView(run, 0).pairs.length, 1);
  assert.deepEqual(view.draftView(run).cards[0].pairReady, []);
  run.cfg = { ...run.cfg, pairsOn: undefined }; // run saved before pairs existed
  assert.equal(view.kingdomView(run, 0).pairs.length, 0);
  assert.equal(activePairs(run.kingdoms[0]).length, 1);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { chooseCard, botWeights } from '../js/bots.js';
import { CARD } from '../js/cards.js';
import { defaultCfg } from '../js/config.js';
import { makeRng } from '../js/rng.js';

const quiet = { ...defaultCfg(), botNoise: 0, botJitter: 0 };

function args(personality, pack, over = {}) {
  const cfg = over.cfg || quiet;
  return {
    pack, seat: 1, personality, favTag: 'BLADE', lean: 'TROOP',
    weights: botWeights(personality, cfg, makeRng(1)),
    round: 1, pickNo: 1, kingdoms: [[], [], [], []], foeSeat: 0, nextSeat: 2,
    cfg, rng: makeRng(7), ...over,
  };
}
const took = (a) => a.pack[chooseCard(a)];

test('botWeights: base values without jitter, bounded with it', () => {
  assert.deepEqual(botWeights('warden', quiet, makeRng(3)),
    { stats: quiet.wardenStats, tag: quiet.wardenTag, deny: quiet.wardenDeny });
  const cfg = defaultCfg();
  for (let s = 0; s < 50; s++) {
    const w = botWeights('zealot', cfg, makeRng(s));
    assert.ok(Math.abs(w.tag / cfg.zealotTag - 1) <= cfg.botJitter + 1e-9);
  }
});

test('zealot chases favTag', () => {
  assert.equal(took(args('zealot', ['alexander', 'sphinx'], { favTag: 'LORE' })), 'sphinx');
});

test('zealot takes the clearly better card when nothing matches', () => {
  assert.equal(took(args('zealot', ['excalibur', 'mongols'], { favTag: 'BEAST' })), 'mongols');
});

test('warden denies a tier to the foe', () => {
  const kingdoms = [['alexander', 'spartans'], [], [], []];
  assert.equal(took(args('warden', ['mongols', 'excalibur'], { kingdoms })), 'excalibur');
});

test('warden denies the next seat, but not on the last pick', () => {
  const kingdoms = [[], [], ['alexander', 'spartans'], []];
  const pack = ['mongols', 'excalibur'];
  assert.equal(took(args('warden', pack, { kingdoms })), 'excalibur');
  assert.equal(took(args('warden', pack, { kingdoms, pickNo: quiet.picks })), 'mongols');
});

test('magpie takes the biggest stats', () => {
  assert.equal(took(args('magpie', ['simurgh', 'alexander', 'excalibur'])), 'alexander');
});

test('every personality takes a troop when troops are short', () => {
  const kingdoms = [[], ['simurgh', 'greek-fire', 'trojan-horse', 'pharos'], [], []];
  for (const p of ['zealot', 'warden', 'magpie']) {
    assert.equal(took(args(p, ['excalibur', 'minotaur'], { kingdoms, pickNo: 5 })), 'minotaur', p);
  }
});

test('forceTag always takes that tag when the pack has it', () => {
  const pack = ['alexander', 'thor', 'great-wall', 'mjolnir', 'anubis'];
  for (let s = 0; s < 30; s++) {
    const id = took(args('magpie', pack, { forceTag: 'GUARD', cfg: defaultCfg(), rng: makeRng(s) }));
    assert.equal(id, 'great-wall');
  }
  assert.ok(pack.includes(took(args('magpie', pack, { forceTag: 'BOW' }))));
});

test('same seed gives the same pick, inputs untouched, hidden state unread', () => {
  const pack = ['alexander', 'thor', 'spartans', 'mongols', 'sphinx', 'pharos', 'excalibur'];
  const kingdoms = [['anubis'], ['troy'], ['amazons'], []];
  const before = JSON.stringify([pack, kingdoms]);
  const make = () => {
    const a = args('warden', pack, { kingdoms, cfg: defaultCfg(), rng: makeRng(11) });
    for (const key of ['packs', 'usedCounts', 'run']) {
      Object.defineProperty(a, key, { get: () => assert.fail('bot read ' + key) });
    }
    return a;
  };
  const first = chooseCard(make());
  assert.equal(chooseCard(make()), first);
  assert.ok(first >= 0 && first < pack.length);
  assert.equal(JSON.stringify([pack, kingdoms]), before);
  assert.ok(pack.every((id) => CARD[id]));
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { createCareer } from '../src/career.js';
import { DEFAULTS } from '../src/config.js';
import { rng } from '../src/rng.js';
import { cardById } from '../src/cards.js';
import { newMeta, UNLOCKS } from '../src/unlocks.js';

const clone = (x) => JSON.parse(JSON.stringify(x));
const OUT = ['goal', 'saved', 'wall', 'post', 'wide', 'over', 'short'];
const SHOTS = ['curl', 'knuckle', 'dip', 'driver', 'banana'];

function fakeKick(r, goalRate) {
  const goal = r.chance(goalRate);
  return {
    outcome: goal ? 'goal' : r.pick(OUT.slice(1)), events: [{ type: 'stop', t: 1, p: [0, 0, 0], speed: 0 }], flightTime: r.range(0.5, 2),
    topSpeed: r.range(60, 125), bendM: r.range(-2.5, 2.5), zone: r.pick(['top-left', 'top-right', 'low-left', 'low-right', 'centre']),
    offPost: r.chance(0.1), shot: r.pick(SHOTS), quality: r(), power: r(), side: r.range(-1, 1), top: r.range(-1, 1), dist: r.range(18, 33), targetHit: r.chance(goalRate),
  };
}

// A random but legal move for whatever the view offers.
function step(c, r, goalRate) {
  const phase = c.phase;
  const v = c.view();
  if (phase === 'kick') {
    const setup = c.kickSetup(r.pick(SHOTS));
    assert.ok(setup.node.ball && setup.mods.shots.includes('curl') && setup.mods.errorMul > 0 && setup.tries >= 1);
    return c.onKick(fakeKick(r, goalRate));
  }
  const acts = {
    offers: () => ['pickClub', { id: r.pick(v.clubs).id }],
    bargain: () => {
      const moves = [['sign'], ['setTier', { id: r.pick(v.clauses).id, tier: r.int(1, 3) }]];
      if (v.patience > 0) moves.push(['swap', { id: r.pick(v.clauses).id }], ['askWage'], ['askBonus']);
      return r.pick(moves);
    },
    map: () => ['go', { id: r.pick(v.reachable) }],
    brief: () => ['start'],
    result: () => ['continue'],
    perk: () => {
      const moves = [['skip'], ['pick', { id: r.pick(v.cards).id }]];
      if (v.reroll.can) moves.push(['reroll']);
      return r.pick(moves);
    },
    train: () => ['pick', { skill: r.pick(v.drills).skill }],
    life: () => ['keep', { i: r.int(0, v.cards.length - 1) }],
    lifeChoice: () => ['choose', { i: r.int(0, 1) }],
    lifeResult: () => ['continue'],
    points: () => ['place', { id: r.pick([...v.football, ...v.life].filter((x) => x.lv < 10)).id }],
    talk: () => ['choose', { i: r.int(0, 2) }],
    shop: () => {
      const can = v.items.filter((x) => x.can);
      return can.length && r.chance(0.6) ? ['buy', { id: r.pick(can).id }] : ['leave'];
    },
    rest: () => ['choose', { i: r.int(0, 2) }],
    seasonEnd: () => ['continue'],
    careerEnd: () => ['finish'],
  };
  assert.ok(acts[phase], `unknown phase ${phase}`);
  const [name, payload] = acts[phase]();
  const res = c.act(name, payload);
  assert.ok(res.ok, `${phase}.${name}: ${res.msg}`);
  return res;
}

const BAD_TEXT = /[\u2013\u2014\u2190-\u21ff]|undefined|NaN|\[object/;
const TEAM = /\bteam (goal|target|objective)|league table|promotion|clean sheet|\bwin the (match|league|cup)/i;

function peek(c) {
  const before = JSON.stringify(c.state);
  const v = c.view();
  assert.deepEqual(v, c.view());
  const all = JSON.stringify([v, c.strip(), c.profile(), c.deckView(), c.report()]);
  assert.equal(JSON.stringify(c.state), before, 'views must not change state');
  assert.doesNotMatch(all, BAD_TEXT, `${c.phase}: ${all.match(BAD_TEXT)?.[0]}`);
  assert.doesNotMatch(all, TEAM);
}

function play(seed, { goalRate = 0.6, T = { ...DEFAULTS }, meta = newMeta(), reload = false, seen, check = false } = {}) {
  let c = createCareer({ seed, T, meta });
  const r = rng(seed * 7919 + 1);
  for (let n = 0; n < 3000; n++) {
    seen?.add(c.phase);
    if (reload) c = createCareer({ seed: 999999, T, meta, saved: JSON.parse(JSON.stringify(c.toJSON())) });
    if (check) peek(c);
    const done = c.phase === 'careerEnd';
    step(c, r, goalRate);
    if (done) return { c, meta, steps: n };
  }
  assert.fail(`seed ${seed} never ended, stuck in ${c.phase}`);
}

test('200 seeded careers with random legal acts always end', () => {
  const seen = new Set();
  const reasons = new Set();
  for (let seed = 1; seed <= 200; seed++) {
    const meta = newMeta();
    if (seed % 3 === 0) meta.owned = UNLOCKS.map((u) => u.id);
    const T = { ...DEFAULTS, ...(seed % 5 === 0 ? { rows: 5 + (seed % 8), form: 9, seasons: 8 } : {}) };
    const { c } = play(seed, { goalRate: 0.2 + (seed % 9) * 0.1, meta, T, seen, check: seed % 10 === 0 });
    reasons.add(c.state.careerReason);
    assert.equal(meta.careers, 1);
    assert.equal(meta.stars, c.state.stars.stars);
    assert.equal(c.act('finish').ok, false);
  }
  const phases = ['offers', 'bargain', 'map', 'brief', 'kick', 'result', 'perk', 'train', 'life', 'lifeChoice', 'lifeResult', 'points', 'talk', 'shop', 'rest', 'seasonEnd', 'careerEnd'];
  assert.deepEqual(phases.filter((p) => !seen.has(p)), []);
  assert.deepEqual([...reasons].sort(), ['complete', 'form']);
});

test('save and reload in every phase continues the same future', () => {
  for (let seed = 1; seed <= 40; seed++) {
    const meta = () => ({ ...newMeta(), owned: seed % 2 ? ['rare_pick', 'start_dip'] : [] });
    const a = play(seed, { goalRate: 0.75, meta: meta() });
    const b = play(seed, { goalRate: 0.75, meta: meta(), reload: true });
    assert.deepEqual(b.c.toJSON(), a.c.toJSON());
  }
});

test('wrong acts return ok:false and change nothing', () => {
  const names = ['pickClub', 'setTier', 'swap', 'sign', 'go', 'start', 'continue', 'pick', 'skip', 'keep', 'choose', 'place', 'buy', 'leave', 'finish', 'nope', 'toString', '__proto__'];
  const junk = [undefined, null, 5, {}, { id: 'x' }, { i: 99 }, { i: -1 }, { i: '0' }, { skill: 'x' }, { id: 'constructor', tier: 9 }];
  const free = { sign: 'bargain', start: 'brief', continue: null, skip: 'perk', leave: 'shop', finish: 'careerEnd' }; // need no payload
  const seen = new Set();
  for (let seed = 1; seed <= 30; seed++) {
    const c = createCareer({ seed, T: { ...DEFAULTS }, meta: newMeta() });
    const r = rng(seed);
    for (let n = 0; n < 400 && !c.state.finished; n++) {
      const phase = c.phase;
      if (!seen.has(phase)) {
        seen.add(phase);
        for (const name of names) {
          if (free[name] === phase || (name === 'continue' && ['result', 'lifeResult', 'seasonEnd'].includes(phase))) continue;
          for (const p of junk) {
            const before = JSON.stringify(c.state);
            assert.equal(c.act(name, p).ok, false, `${phase}.${name} ${JSON.stringify(p)}`);
            assert.equal(JSON.stringify(c.state), before);
          }
        }
        if (phase !== 'kick') assert.equal(c.onKick(fakeKick(r, 1)).ok, false);
        else assert.equal(c.onKick({ outcome: 'teleport' }).ok, false);
      }
      step(c, r, 0.7);
    }
  }
  assert.ok(seen.size >= 16, [...seen].join());
});

test('draw 3, keep 1, the other 2 go to the bottom', () => {
  let checked = 0;
  for (let seed = 1; seed <= 30; seed++) {
    const c = createCareer({ seed, T: { ...DEFAULTS }, meta: newMeta() });
    const r = rng(seed);
    let deckBefore = c.state.deck.slice();
    for (let n = 0; n < 300 && c.phase !== 'careerEnd'; n++) {
      if (c.phase === 'life') {
        const v = c.view();
        assert.equal(v.cards.length, Math.min(5, 3 + Math.floor(c.state.skills.wit.lv / 3)));
        const drawn = c.state.drawn.slice();
        assert.deepEqual(drawn, deckBefore.slice(0, drawn.length), 'draws from the top');
        const i = r.int(0, drawn.length - 1);
        c.act('keep', { i });
        assert.deepEqual(c.state.deck.slice(-(drawn.length - 1)), drawn.filter((_, k) => k !== i));
        assert.equal(c.state.kept.at(-1), drawn[i]);
        assert.ok(cardById(drawn[i]));
        checked++;
      } else {
        deckBefore = c.state.deck.slice();
        step(c, r, 0.7);
      }
    }
  }
  assert.ok(checked > 30);
});

test('missed clauses cut reputation and bring worse offers', () => {
  let compared = 0;
  let worseTier = 0;
  for (let seed = 1; seed <= 40; seed++) {
    let c = createCareer({ seed, T: { ...DEFAULTS, form: 9 }, meta: newMeta() });
    const r = rng(seed);
    let prev;
    let label;
    let n = 0;
    while (c.phase !== 'seasonEnd' && c.phase !== 'careerEnd') {
      prev = c.toJSON();
      label = `step${n++}`;
      step(c, r.fork(label), 0.9);
    }
    if (c.phase !== 'seasonEnd') continue;
    const branch = (met) => {
      const saved = clone(prev);
      saved.rep = 50;
      for (const cl of saved.contract.clauses) Object.assign(cl, { done: met, failed: !met, progress: met ? cl.target : 0 });
      const b = createCareer({ seed, T: { ...DEFAULTS, form: 9 }, meta: newMeta(), saved });
      step(b, r.fork(label), 0.9);
      assert.equal(b.phase, 'seasonEnd');
      const rep = b.view().rep;
      b.act('continue');
      return { rep, tier: Math.max(...b.view().clubs.map((x) => x.tier)), wage: Math.max(...b.view().clubs.map((x) => x.wage)) };
    };
    const good = branch(true);
    const bad = branch(false);
    assert.ok(bad.rep.to < good.rep.to);
    assert.ok(bad.tier <= good.tier && bad.wage <= good.wage);
    if (bad.tier < good.tier) worseTier++;
    compared++;
  }
  assert.ok(compared > 20 && worseTier > 20, `${compared} ${worseTier}`);
});

test('nerve and danger shape the error', () => {
  const c = createCareer({ seed: 4, T: { ...DEFAULTS }, meta: newMeta() });
  c.act('pickClub', { id: c.view().clubs[0].id });
  c.act('sign');
  c.act('go', { id: c.view().reachable[0] });
  const at = (danger, nerve) => {
    const saved = c.toJSON();
    saved.kickNode.danger = danger;
    saved.skills.nerve.lv = nerve;
    return createCareer({ T: { ...DEFAULTS }, meta: newMeta(), saved }).kickSetup().mods.errorMul;
  };
  assert.ok(Math.abs(at(1, 0) - 1) < 1e-9);
  assert.ok(Math.abs(at(4, 0) - 1.3) < 1e-9);
  assert.ok(at(4, 5) < at(4, 0) && at(4, 5) > 1);
});

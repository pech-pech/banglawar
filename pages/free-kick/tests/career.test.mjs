import test from 'node:test';
import assert from 'node:assert/strict';
import { createCareer } from '../src/career.js';
import { DEFAULTS } from '../src/config.js';
import { rng } from '../src/rng.js';
import { cardById } from '../src/cards.js';
import { newMeta, UNLOCKS } from '../src/unlocks.js';
import {
  RANKS, SHOT_ORDER, SIG_DEFAULT_NAME, SIG_TRAITS, WALL_TRAITS, applyWallTrait, cleanSigName, goalsMet, goalsNeeded, shotsForRank, trialTries,
} from '../src/rules-ranks.js';

const clone = (x) => JSON.parse(JSON.stringify(x));
const OUT = ['goal', 'saved', 'wall', 'post', 'wide', 'over', 'short'];
const NAMES = ['', '   ', 'Toe   Poke', '<b>Zinger</b>\u0000\n', 'A very long name that never stops', 'Big Wobble'];
const PHASES = ['offers', 'bargain', 'home', 'map', 'brief', 'kick', 'result', 'perk', 'train', 'life', 'lifeChoice', 'lifeResult', 'points', 'talk', 'shop', 'rest', 'rankUp', 'wallTrait', 'signature', 'seasonEnd', 'careerEnd'];
const tweak = (over = {}) => ({ ...DEFAULTS, ...over });
const start = (seed, over = {}, meta = newMeta()) => createCareer({ seed, T: tweak(over), meta });
const onTrial = (c) => !!c.state.map && c.state.map.pos === 'trial' && ['brief', 'kick', 'result'].includes(c.phase);

function fakeKick(r, goalRate, setup) {
  const goal = r.chance(goalRate);
  const b = setup?.node?.ball;
  return {
    outcome: goal ? 'goal' : goalRate > 0 ? r.pick(OUT.slice(1)) : 'wide', events: [{ type: 'stop', t: 1, p: [0, 0, 0], speed: 0 }], flightTime: r.range(0.5, 2),
    topSpeed: r.range(60, 125), bendM: r.range(-2.5, 2.5), zone: r.pick(['top-left', 'top-right', 'low-left', 'low-right', 'centre']),
    offPost: r.chance(0.1), shot: r.pick(setup?.mods.shots || ['curl']), quality: r(), power: r(), side: r.range(-1, 1), top: r.range(-1, 1),
    dist: b ? Math.hypot(b.x, b.z) : r.range(18, 33), targetHit: r.chance(goalRate),
  };
}

function checkShots(c, setup) {
  const { shots, shotDefs } = setup.mods;
  const { rank, signature } = c.state;
  assert.ok(shots.length <= 6, `too many shots: ${shots}`);
  assert.equal(new Set(shots).size, shots.length);
  assert.deepEqual(shots, SHOT_ORDER.filter((x) => shots.includes(x)), 'shot order');
  assert.ok(shots.includes('curl'));
  assert.ok(shotDefs?.chip, 'shotDefs always present');
  if (shots.length < 6) for (const id of shotsForRank(rank)) if (id !== 'signature' || signature) assert.ok(shots.includes(id), `rank ${rank} lost ${id}: ${shots}`);
  if (rank < 5) assert.ok(!shots.includes('chip'), 'chip before Captain');
  if (rank < 6) assert.ok(!shots.includes('signature'), 'signature before Legend');
  if (signature) assert.ok(shotDefs.signature, 'signature def');
}

// Invariants that must hold after any act.
function rules(c, was) {
  const s = c.state;
  assert.ok(s.rank >= 1 && s.rank <= 6);
  assert.ok(s.rank >= was.rank && s.rank <= was.rank + 1, `rank ${was.rank} to ${s.rank}: no demotion, one step at most`);
  assert.ok(s.topRank >= s.rank);
  if (c.phase === 'offers' || c.phase === 'bargain') assert.ok(s.rank >= 4, `offers at rank ${s.rank}`);
  if (c.phase === 'home') assert.ok(s.rank <= 3, `home at rank ${s.rank}`);
  if (c.phase === 'talk') assert.ok(s.rank >= 4, 'talk below Star');
  if (c.phase === 'shop') assert.ok(s.rank >= 2, 'shop at Trialist');
  if (c.phase === 'map') {
    const types = s.map.rows.flat().map((n) => n.type);
    if (s.rank < 4) assert.ok(!types.includes('storm') && !types.includes('talk'), `rank ${s.rank} map: ${types}`);
    if (s.rank < 2) assert.ok(!types.includes('shop'), 'Trialist map has a shop');
  }
  if (s.trialOpen && !was.trialOpen) {
    assert.equal(c.phase, 'map');
    assert.deepEqual(c.view().reachable, ['trial']);
    assert.ok(goalsMet(s.rankGoals) >= was.need, 'trial opened without the goals');
    assert.equal(s.map.rows.flat().find((n) => n.id === s.map.pos).type, 'boss', 'trial opens after the boss');
  }
}

// A random but legal move for whatever the view offers. goalRate may differ for the trial kick.
function step(c, r, goalRate, T = DEFAULTS, trialRate = goalRate) {
  const phase = c.phase;
  const v = c.view();
  const was = { rank: c.state.rank, trialOpen: c.state.trialOpen, need: goalsNeeded(T) };
  if (phase === 'kick') {
    const setup = c.kickSetup(v.shots.find((x) => x.owned).id);
    assert.ok(setup.node.ball && setup.mods.errorMul > 0 && setup.tries >= 1);
    checkShots(c, setup);
    const trial = onTrial(c);
    assert.equal(!!setup.node.trial, trial);
    if (trial) assert.equal(setup.node.type, 'boss');
    const res = c.onKick(fakeKick(r, trial ? trialRate : goalRate, setup));
    assert.ok(res.ok, res.msg);
    rules(c, was);
    return res;
  }
  const acts = {
    offers: () => ['pickClub', { id: r.pick(v.clubs).id }],
    bargain: () => {
      const moves = [['sign']];
      if (v.clauses.length) moves.push(['setTier', { id: r.pick(v.clauses).id, tier: r.int(1, 3) }]);
      if (v.patience > 0) {
        moves.push(['askWage'], ['askBonus']);
        if (v.clauses.length) moves.push(['swap', { id: r.pick(v.clauses).id }]);
      }
      return r.pick(moves);
    },
    home: () => (v.clauses.length ? ['sign', { i: r.pick(v.clauses).i }] : ['sign']),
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
    rankUp: () => (v.cards.length ? ['pick', { id: r.pick(v.cards).id }] : ['continue']),
    wallTrait: () => ['choose', { id: r.pick(v.options).id }],
    signature: () => {
      const a = r.int(0, v.traits.length - 1);
      const b = (a + r.int(1, v.traits.length - 1)) % v.traits.length;
      return ['build', { traits: [v.traits[a].id, v.traits[b].id], name: r.pick(NAMES) }];
    },
    seasonEnd: () => ['continue'],
    careerEnd: () => ['finish'],
  };
  assert.ok(acts[phase], `unknown phase ${phase}`);
  const [name, payload] = acts[phase]();
  const res = c.act(name, payload);
  assert.ok(res.ok, `${phase}.${name}: ${res.msg}`);
  rules(c, was);
  return res;
}

const BAD_TEXT = /[\u2013\u2014\u2190-\u21ff]|undefined|NaN|\[object/;
const TEAM = /\bteam (goal|target|objective)|league table|promotion|clean sheet|\bwin the (match|league|cup)/i;

function peek(c) {
  const before = JSON.stringify(c.state);
  const v = c.view();
  assert.deepEqual(v, c.view());
  const all = JSON.stringify([v, c.strip(), c.profile(), c.deckView(), c.report(), c.rankCard()]);
  assert.equal(JSON.stringify(c.state), before, 'views must not change state');
  assert.doesNotMatch(all, BAD_TEXT, `${c.phase}: ${all.match(BAD_TEXT)?.[0]}`);
  assert.doesNotMatch(all, TEAM);
}

function play(seed, { goalRate = 0.6, T = tweak(), meta = newMeta(), reload = false, seen, check = false } = {}) {
  let c = createCareer({ seed, T, meta });
  const r = rng(seed * 7919 + 1);
  for (let n = 0; n < 4000; n++) {
    seen?.add(c.phase);
    if (reload) c = createCareer({ seed: 999999, T, meta, saved: clone(c.toJSON()) });
    if (check) peek(c);
    const done = c.phase === 'careerEnd';
    step(c, r, goalRate, T);
    if (done) return { c, meta, steps: n };
  }
  assert.fail(`seed ${seed} never ended, stuck in ${c.phase}`);
}

// Plays with every match kick scored until the predicate holds. Perks are skipped so tries stay plain.
function until(c, T, r, stop, trialRate = 1) {
  for (let n = 0; n < 1500; n++) {
    if (stop(c)) return c;
    assert.notEqual(c.phase, 'careerEnd', 'career ended early');
    if (c.phase === 'perk') assert.ok(c.act('skip').ok);
    else step(c, r, 1, T, trialRate);
  }
  assert.fail(`never got there, stuck in ${c.phase}`);
}

const atTrialBrief = (c) => c.phase === 'brief' && onTrial(c);

test('200 seeded careers with random legal acts always end, through every phase and reason', () => {
  const seen = new Set();
  const reasons = new Set();
  for (let seed = 1; seed <= 200; seed++) {
    const meta = newMeta();
    if (seed % 3 === 0) meta.owned = UNLOCKS.map((u) => u.id);
    let over = {};
    let goalRate = 0.2 + (seed % 9) * 0.1;
    if (seed % 5 === 0) over = { rows: 5 + (seed % 8), form: 9, seasons: 8 };
    if (seed % 4 === 1) {
      over = { startRank: [1, 3, 4, 5][(seed >> 2) % 4], goalsNeed: 1, form: 9 };
      goalRate = 0.85;
    }
    if (seed % 20 === 2) {
      over = { goalsNeed: 5, goalMul: 2, form: 9, seasons: 3 };
      goalRate = 0.9;
    }
    if (seed % 20 === 6) {
      over = { form: 1 };
      goalRate = 0.1;
    }
    const { c } = play(seed, { goalRate, meta, T: tweak(over), seen, check: seed % 10 === 0 || seed % 20 === 1 || seed % 20 === 5 });
    reasons.add(c.state.careerReason);
    assert.equal(meta.careers, 1);
    assert.equal(meta.stars, c.state.stars.stars);
    assert.equal(c.act('finish').ok, false);
  }
  assert.deepEqual(PHASES.filter((p) => !seen.has(p)), []);
  assert.deepEqual([...reasons].sort(), ['complete', 'form', 'legend']);
});

test('views stay clean in every phase of every rank', () => {
  const seen = new Set();
  for (let rank = 1; rank <= 6; rank++) {
    for (let seed = 1; seed <= 4; seed++) play(seed + 300, { goalRate: 0.85, T: tweak({ startRank: rank, goalsNeed: 1, form: 9 }), seen, check: true });
  }
  assert.deepEqual(PHASES.filter((p) => !seen.has(p)), []);
});

test('save and reload in every phase continues the same future', () => {
  const seen = new Set();
  for (let seed = 1; seed <= 40; seed++) {
    const meta = () => ({ ...newMeta(), owned: seed % 2 ? ['rare_pick', 'start_dip'] : [] });
    const T = seed % 4 === 0 ? tweak() : tweak({ startRank: 1 + (seed % 5), goalsNeed: 1, form: 9 });
    const a = play(seed, { goalRate: 0.8, T, meta: meta(), seen });
    const b = play(seed, { goalRate: 0.8, T, meta: meta(), reload: true });
    assert.deepEqual(b.c.toJSON(), a.c.toJSON());
  }
  assert.deepEqual(PHASES.filter((p) => !seen.has(p)), []);
});

test('home club for ranks 1 to 3, offers from Star, everyone for a Legend', () => {
  for (let rank = 1; rank <= 6; rank++) {
    const c = start(5, { startRank: rank });
    const s = c.state;
    assert.equal(s.rank, rank);
    assert.equal(s.topRank, rank);
    assert.deepEqual(s.careerPerks, []);
    const v = c.view();
    if (rank <= 3) {
      assert.equal(c.phase, 'home');
      assert.ok(v.wage > 0 && v.club.name);
      assert.equal(v.clauses.length, rank === 3 ? 3 : 0);
      if (rank === 3) for (const p of [undefined, {}, { i: 99 }, { i: -1 }, { i: '0' }]) assert.equal(c.act('sign', p).ok, false);
      assert.ok(c.act('sign', rank === 3 ? { i: 1 } : undefined).ok);
      assert.equal(c.phase, 'map');
      assert.equal(c.state.contract.clauses.length, RANKS[rank - 1].clauses);
    } else {
      assert.equal(c.phase, 'offers');
      assert.equal(v.slots, RANKS[rank - 1].clauses);
      assert.equal(v.free, rank === 6);
      if (rank === 6) assert.equal(v.clubs.length, 9);
      assert.ok(c.act('pickClub', { id: v.clubs[0].id }).ok);
      assert.equal(c.view().clauses.length, RANKS[rank - 1].clauses);
      if (rank === 6) assert.equal(c.view().asks, '100%');
      assert.ok(c.act('sign').ok);
    }
    const trial = c.view().rows.flat().filter((n) => n.type === 'trial');
    assert.equal(trial.length, rank < 6 ? 1 : 0);
    if (rank < 6) {
      assert.equal(trial[0].id, 'trial');
      assert.equal(trial[0].name, 'Trial Kick');
      assert.equal(trial[0].locked, true);
      for (const boss of c.state.map.rows.flat().filter((n) => n.type === 'boss')) assert.deepEqual(boss.next, ['trial']);
      assert.equal(c.act('go', { id: 'trial' }).ok, false);
    }
  }
});

test('a Legend season ends the career as a legend with no trial', () => {
  const T = tweak({ startRank: 6, form: 9 });
  const c = createCareer({ seed: 8, T, meta: newMeta() });
  const r = rng(8);
  until(c, T, r, (x) => x.phase === 'seasonEnd');
  assert.equal(c.view().trial, 'none');
  until(c, T, r, (x) => x.phase === 'careerEnd');
  assert.equal(c.state.careerReason, 'legend');
  assert.equal(c.view().rank.n, 6);
  assert.ok(Number.isFinite(c.view().score) && c.view().scoreLines.length && c.view().log.length);
});

test('without the goals there is no trial', () => {
  const T = tweak({ goalsNeed: 5, goalMul: 2, form: 9 });
  let checked = 0;
  for (let seed = 1; seed <= 10; seed++) {
    const c = createCareer({ seed, T, meta: newMeta() });
    const r = rng(seed);
    for (let n = 0; n < 600 && c.phase !== 'seasonEnd'; n++) step(c, r, 0.15, T);
    if (c.phase !== 'seasonEnd') continue;
    assert.ok(goalsMet(c.state.rankGoals) < 5);
    assert.equal(c.state.trialOpen, false);
    assert.equal(c.view().trial, 'locked');
    assert.equal(c.state.rank, 1);
    checked++;
  }
  assert.ok(checked > 5, `${checked}`);
});

test('a won trial lifts one rank and the reward perk stays', () => {
  for (let rank = 1; rank <= 5; rank++) {
    for (let seed = 1; seed <= 3; seed++) {
      const T = tweak({ startRank: rank, goalsNeed: 1, form: 9 });
      const c = createCareer({ seed, T, meta: newMeta() });
      const r = rng(seed);
      until(c, T, r, atTrialBrief);
      assert.equal(c.view().title, 'Trial Kick');
      assert.equal(c.view().trial.from, RANKS[rank - 1].name);
      assert.equal(c.view().trial.to, RANKS[rank].name);
      const { form } = c.state;
      const { bosses } = c.state.careerStats;
      assert.ok(c.act('start').ok);
      const setup = c.kickSetup('curl');
      assert.equal(setup.node.type, 'boss');
      assert.equal(setup.node.trial, true);
      assert.ok(setup.mods.shotDefs.chip);
      step(c, r, 1, T);
      assert.ok(c.act('continue').ok);
      assert.equal(c.phase, 'rankUp');
      assert.equal(c.state.rank, rank + 1);
      assert.equal(c.state.form, form);
      assert.equal(c.state.careerStats.bosses, bosses, 'a trial is not a boss win');
      assert.equal(c.state.trialFails, 0);
      assert.equal(c.state.rankGoals.length, 5);
      const v = c.view();
      assert.equal(v.cards.length, 3);
      assert.equal(c.act('pick', { id: 'nope' }).ok, false);
      const reward = v.cards[0].id;
      assert.ok(c.act('pick', { id: reward }).ok);
      assert.equal(c.phase, rank + 1 === 5 ? 'wallTrait' : rank + 1 === 6 ? 'signature' : 'seasonEnd');
      until(c, T, r, (x) => x.phase === 'seasonEnd');
      assert.equal(c.view().trial, 'won');
      assert.ok(c.act('continue').ok);
      assert.equal(c.phase, rank + 1 <= 3 ? 'home' : 'offers');
      assert.ok(c.state.careerPerks.includes(reward));
      assert.ok(c.profile().careerPerks.some((p) => p.id === reward));
    }
  }
});

test('a lost trial costs no form, keeps met goals and gives one more try, up to 3', () => {
  for (let rank = 1; rank <= 5; rank++) {
    for (let seed = 1; seed <= 3; seed++) {
      const T = tweak({ startRank: rank, goalsNeed: 1, form: 9 });
      const c = createCareer({ seed, T, meta: newMeta() });
      const r = rng(seed + 50);
      for (let fails = 0; fails < 4; fails++) {
        until(c, T, r, atTrialBrief);
        const tries = trialTries(rank, fails, T);
        assert.equal(tries, Math.min(3, RANKS[rank - 1].tries + fails));
        assert.equal(c.view().trial.tries, tries);
        const { form } = c.state;
        const done = c.state.rankGoals.filter((g) => g.done).map((g) => g.id);
        const goals = c.state.rankGoals.map((g) => `${g.id}:${g.target}`);
        assert.ok(c.act('start').ok);
        const setup = c.kickSetup('curl');
        assert.ok([tries, tries + Math.round(setup.mods.extraTry || 0)].includes(setup.tries), `tries ${setup.tries}, want ${tries}`);
        let kicks = 0;
        while (c.phase === 'kick' || (c.phase === 'result' && onTrial(c))) {
          if (c.phase === 'kick') kicks += 1;
          step(c, r, 0, T);
        }
        assert.equal(kicks, setup.tries);
        assert.equal(c.phase, 'seasonEnd');
        assert.equal(c.view().trial, 'lost');
        assert.equal(c.state.form, form, 'a trial costs no form');
        assert.equal(c.state.rank, rank);
        assert.equal(c.state.trialFails, fails + 1);
        assert.deepEqual(c.state.rankGoals.map((g) => `${g.id}:${g.target}`), goals);
        assert.ok(done.length && done.every((id) => c.state.rankGoals.find((g) => g.id === id).done));
        assert.ok(c.act('continue').ok);
        assert.ok(done.every((id) => c.state.rankGoals.find((g) => g.id === id).done), 'met goals stay into the next season');
      }
    }
  }
});

test('an unmet boss goal follows the boss of each new season, a met one stays', () => {
  const names = { octopus: 'Beat The Octopus', reader: 'Beat The Reader', twins: 'Beat The Twins' };
  const order = Object.keys(names);
  let moved = 0;
  let kept = 0;
  for (let seed = 1; seed <= 20; seed++) {
    for (const done of [false, true]) {
      const T = tweak({ startRank: 2, goalsNeed: 5, form: 9 });
      const c = createCareer({ seed, T, meta: newMeta() });
      const goal = c.state.rankGoals.find((g) => g.id === 'keeper');
      if (!goal) continue;
      assert.equal(goal.bossId, 'octopus');
      if (done) Object.assign(goal, { done: true, progress: 1 });
      const r = rng(seed);
      for (let season = 2; season <= 5; season++) {
        until(c, T, r, (x) => x.phase === 'seasonEnd', 0);
        if (!done) Object.assign(c.state.rankGoals.find((g) => g.id === 'keeper'), { done: false, progress: 0 }); // as if the boss won
        assert.ok(c.act('continue').ok);
        const now = c.state.rankGoals.find((g) => g.id === 'keeper');
        const want = done ? 'octopus' : order[(season - 1) % 3];
        assert.equal(now.bossId, want);
        assert.equal(c.rankCard().goals.find((g) => g.id === 'keeper').text, names[want]);
        until(c, T, r, (x) => x.phase === 'map', 0);
        const boss = c.state.map.rows.flat().find((n) => n.type === 'boss');
        if (!done) assert.equal(boss.bossId, now.bossId, 'the goal names the boss on the map');
        if (done) kept += 1; else moved += 1;
      }
    }
  }
  assert.ok(moved && kept);
});

test('the signature name is cleaned and bad builds are refused', () => {
  for (const [i, name] of [...NAMES, undefined].entries()) {
    const T = tweak({ startRank: 5, goalsNeed: 1, form: 9 });
    const c = createCareer({ seed: 20 + i, T, meta: newMeta() });
    const r = rng(20 + i);
    until(c, T, r, (x) => x.phase === 'signature');
    const [a, b] = SIG_TRAITS.map((x) => x.id);
    for (const traits of [undefined, [], [a], [a, a], [a, 'x'], [a, b, SIG_TRAITS[2].id], 'ab']) {
      const before = JSON.stringify(c.state);
      assert.equal(c.act('build', { traits, name: 'x' }).ok, false, JSON.stringify(traits));
      assert.equal(JSON.stringify(c.state), before);
    }
    assert.ok(c.act('build', { traits: [a, b], name }).ok);
    const got = c.state.signature.name;
    assert.equal(got, cleanSigName(name ?? ''));
    assert.ok(got.length >= 1 && got.length <= 16);
    assert.doesNotMatch(got, /[<>\u0000-\u001f]| {2}/);
    if (!name || !name.trim()) assert.equal(got, SIG_DEFAULT_NAME);
    until(c, T, r, (x) => x.phase === 'kick');
    const shot = c.view().shots.find((x) => x.id === 'signature');
    assert.equal(shot.name, got);
    assert.ok(c.kickSetup('signature').mods.shotDefs.signature);
  }
});

test('the wall trait is applied to match walls', () => {
  const T = tweak({ startRank: 5, goalsNeed: 5, goalMul: 2, form: 9 });
  let changed = 0;
  for (let seed = 1; seed <= 8; seed++) {
    const c = createCareer({ seed, T, meta: newMeta() });
    until(c, T, rng(seed), (x) => x.phase === 'seasonEnd');
    const saved = c.toJSON();
    const wallWith = (wallTrait) => {
      const b = createCareer({ T, meta: newMeta(), saved: { ...clone(saved), wallTrait } });
      assert.ok(b.act('continue').ok);
      until(b, T, rng(seed + 1), (x) => x.phase === 'kick' && !['train'].includes(x.state.kickNode.type));
      return clone(b.kickSetup('curl').node);
    };
    const base = wallWith(null);
    for (const trait of WALL_TRAITS) {
      const got = wallWith(trait.id);
      assert.deepEqual(got.wall, applyWallTrait(base, trait.id).wall, trait.id);
      if (JSON.stringify(got.wall) !== JSON.stringify(base.wall)) changed++;
    }
  }
  assert.ok(changed > 0);
});

test('wrong acts return ok:false and change nothing', () => {
  const names = ['pickClub', 'setTier', 'swap', 'sign', 'go', 'start', 'continue', 'pick', 'skip', 'keep', 'choose', 'place', 'buy', 'leave', 'build', 'finish', 'nope', 'toString', '__proto__'];
  const junk = [undefined, null, 5, {}, { id: 'x' }, { i: 99 }, { i: -1 }, { i: '0' }, { skill: 'x' }, { id: 'constructor', tier: 9 }];
  const free = { start: ['brief'], skip: ['perk'], leave: ['shop'], finish: ['careerEnd'], continue: ['result', 'lifeResult', 'seasonEnd'], sign: ['bargain'] }; // need no payload
  const seen = new Set();
  for (let seed = 1; seed <= 36; seed++) {
    const T = tweak(seed % 2 ? {} : { startRank: 1 + (seed % 5), goalsNeed: 1, form: 9 });
    const c = createCareer({ seed, T, meta: newMeta() });
    const r = rng(seed);
    for (let n = 0; n < 500 && !c.state.finished; n++) {
      const phase = c.phase;
      if (!seen.has(phase)) {
        seen.add(phase);
        for (const name of names) {
          if (Object.hasOwn(free, name) && free[name].includes(phase)) continue;
          if (phase === 'home' && name === 'sign') continue; // covered above
          if (phase === 'rankUp' && name === 'continue' && !c.view().cards.length) continue;
          for (const p of junk) {
            const before = JSON.stringify(c.state);
            assert.equal(c.act(name, p).ok, false, `${phase}.${name} ${JSON.stringify(p)}`);
            assert.equal(JSON.stringify(c.state), before);
          }
        }
        if (phase !== 'kick') assert.equal(c.onKick(fakeKick(r, 1)).ok, false);
        else assert.equal(c.onKick({ outcome: 'teleport' }).ok, false);
      }
      step(c, r, 0.8, T);
    }
  }
  assert.deepEqual(PHASES.filter((p) => !seen.has(p)), []);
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
  const T = tweak({ form: 9, startRank: 4, goalsNeed: 5, goalMul: 2 });
  for (let seed = 1; seed <= 40; seed++) {
    let c = createCareer({ seed, T, meta: newMeta() });
    const r = rng(seed);
    let prev;
    let label;
    let n = 0;
    while (c.phase !== 'seasonEnd' && c.phase !== 'careerEnd') {
      prev = c.toJSON();
      label = `step${n++}`;
      step(c, r.fork(label), 0.9, T);
    }
    if (c.phase !== 'seasonEnd') continue;
    const branch = (met) => {
      const saved = clone(prev);
      saved.rep = 50;
      for (const cl of saved.contract.clauses) Object.assign(cl, { done: met, failed: !met, progress: met ? cl.target : 0 });
      const b = createCareer({ seed, T, meta: newMeta(), saved });
      step(b, r.fork(label), 0.9, T);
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
  const T = tweak();
  const c = createCareer({ seed: 4, T, meta: newMeta() });
  until(c, T, rng(4), (x) => x.phase === 'brief');
  const at = (danger, nerve) => {
    const saved = c.toJSON();
    saved.kickNode.danger = danger;
    saved.skills.nerve.lv = nerve;
    return createCareer({ T: tweak(), meta: newMeta(), saved }).kickSetup().mods.errorMul;
  };
  const one = at(1, 0);
  assert.ok(Math.abs(at(4, 0) / one - 1.3) < 1e-9);
  assert.ok(at(4, 5) < at(4, 0) && at(4, 5) > at(1, 5));
});

test('goal counts cap at the need and the trial node says what it waits for', () => {
  const T = tweak({ startRank: 2, form: 9 });
  const c = createCareer({ seed: 4, T, meta: newMeta() });
  const r = rng(4);
  until(c, T, r, (x) => x.phase === 'map', 0);
  const node = () => c.view().rows.flat().find((n) => n.id === 'trial');
  const goals = c.state.rankGoals;
  goals.forEach((g) => { g.done = false; g.progress = 0; });
  assert.deepEqual([node().sub, node().locked, node().ready, node().open], ['0 of 3 goals', true, false, false]);
  assert.equal(c.rankCard().goalsHint, 'Meet 3 to open the trial kick');
  goals.forEach((g) => { g.done = true; });
  assert.deepEqual([node().sub, node().locked, node().ready, node().open], ['Open after the boss', true, true, false]);
  for (const v of [c.rankCard(), c.strip().rank]) assert.deepEqual([v.met, v.metAll, v.need, v.metText], [3, 5, 3, '3 of 3 goals']);
  until(c, T, r, (x) => x.phase === 'map' && x.state.trialOpen, 0);
  assert.deepEqual([node().sub, node().locked, node().ready, node().open], ['Open. Take the kick', false, true, true]);
  assert.match(c.report().join(' '), /goals 3\/3/);

  const top = start(4, { startRank: 6 });
  top.state.rankGoals.forEach((g) => { g.done = true; });
  const vm = top.rankCard();
  assert.deepEqual([vm.metText, vm.ready, vm.open, vm.trialStatus], ['5 goals met', false, false, '']);
  assert.doesNotMatch(vm.goalsHint, /need|open|of \d/);
});

test('the rank card lists season perk shots apart from rank shots', () => {
  const c = start(4, { startRank: 2 });
  c.state.perks.push('banana', 'driver');
  assert.deepEqual(c.rankCard().shotList.map((x) => [x.id, x.season]), [['curl', false], ['driver', false], ['banana', true]]);
  assert.deepEqual(c.rankCard().shots, ['Curl', 'Power', 'Banana (this season)']);
});

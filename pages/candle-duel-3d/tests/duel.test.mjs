// node --test tests/duel.test.mjs   (BOT=0 skips the 4500-duel table)
import test from 'node:test';
import assert from 'node:assert/strict';
import { createDuel, rampOf } from '../src/duel.js';
import { createBus } from '../src/bus.js';
import { E, QUESTIONS, DEFAULTS as OLD } from '../src/bank.js';
import { DEFAULTS } from '../src/config.js';

const SPELLS = [{ id: 'tidelash', name: 'Tidelash', color: '#4fb3ff', color2: '#ffffff' }];
const freshSave = o => Object.assign({
  v: 1, bank: 0, unlocked: ['tidelash'], spell: 'tidelash', mode: 'movie', readUpTo: 7, topic: 'general', rivalStep: 1,
  memory: E.newMemory(), wins: 0, losses: 0, draws: 0, hintDone: false
}, o);

function rig({ save = freshSave(), cfg = {}, record = true } = {}) {
  const calls = [], last = {};
  const stub = (name, extra = {}) => new Proxy(extra, {
    get(o, k) {
      if (k in o) return o[k];
      return o[k] = (...a) => { if (record) calls.push([name + '.' + String(k), ...a]); last[name + '.' + String(k)] = a; };
    },
    has: () => true
  });
  const bus = createBus(), events = [];
  for (const n of ['question', 'answer', 'candleout', 'wager', 'end']) bus.on(n, d => { if (record) events.push([n, d]); });
  const ctx = {
    cfg: Object.assign({}, DEFAULTS, cfg), save, bus, persist() {}, spells: SPELLS, rnd: () => 0.5,
    candles: stub('candles', { count: 12 }), dementors: stub('dementors'), boards: stub('boards'), // no cords facade: touching it throws
    wand: stub('wand', { enabled: false }), flight: stub('flight', { active: false }), hud: stub('hud'), home: stub('home')
  };
  const duel = createDuel(ctx);
  const run = (sec, dt = 0.05) => { for (let i = 0, n = Math.round(sec / dt); i < n; i++) duel.update(dt); };
  const s = () => duel.state;
  const right = () => s().owner[s().correctPos];
  const wrong = () => s().owner[(s().correctPos + 1) % 3];
  const toPlay = () => { run(1); assert.equal(s().phase, 'play'); };
  const hit = i => { bus.emit('cast', { spell: 'tidelash', power: 0.8 }); return ctx.flight.onHit(i, {}); };
  const tap = () => { run(0.5); last['hud.result'][0].onNext(); };
  // answer Q(n) after about `at` seconds; how = 'right' | 'wrong' | 'timeout'
  const answer = (how, at = 4) => {
    toPlay(); run(at);
    if (how === 'timeout') run(s().limit, 0.1); else hit(how === 'right' ? right() : wrong());
    assert.equal(s().phase, 'resolve');
  };
  const wagerGo = (mult = 1, topic = 'general') => { assert.equal(s().phase, 'wager'); run(0.5); last['hud.wager'][0].onGo({ mult, topic }); };
  const full = (hows, mult = 1) => {
    for (let i = 0; i < 7; i++) {
      if (i === 6) wagerGo(mult);
      answer(hows[i]); tap();
    }
    assert.equal(s().phase, 'end');
  };
  return { ctx, duel, bus, calls, last, events, run, s, right, wrong, toPlay, hit, tap, answer, wagerGo, full };
}
const seven = h => Array(7).fill(h);

test('same seed = same duel', () => {
  const play = () => {
    const r = rig(); r.duel.start(1234); r.full(['right', 'wrong', 'timeout', 'right', 'right', 'wrong', 'right']);
    const places = r.calls.filter(c => c[0] === 'dementors.place');
    const texts = r.calls.filter(c => c[0] === 'boards.set');
    return JSON.stringify([r.duel.report(), r.s().pScore, r.s().rScore, places, texts]);
  };
  assert.equal(play(), play());
});

test('full duel all right: score, bank, tally, events', () => {
  const r = rig(); r.duel.start(7); r.full(seven('right'));
  const st = r.s();
  assert.equal(st.result, 'win');
  assert.equal(r.ctx.save.bank, st.pScore);
  assert.equal(r.ctx.save.wins, 1);
  const end = r.last['hud.end'][0];
  assert.equal(end.gain, st.pScore); assert.equal(end.right, 7); assert.equal(end.bank, st.pScore);
  assert.equal(r.events.filter(e => e[0] === 'question').length, 7);
  assert.equal(r.events.filter(e => e[0] === 'answer').length, 7);
  assert.equal(r.events.filter(e => e[0] === 'wager').length, 1);
  assert.deepEqual(r.events.at(-1), ['end', { result: 'win' }]);
});

test('full duel all wrong: 0 points, loss puts nothing in the bank', () => {
  const r = rig({ save: freshSave({ bank: 100 }) }); r.duel.start(7); r.full(seven('wrong'));
  assert.equal(r.s().pScore, 0); assert.equal(r.s().result, 'loss');
  assert.equal(r.ctx.save.bank, 100); assert.equal(r.ctx.save.losses, 1);
  assert.ok(r.calls.some(c => c[0] === 'dementors.lunge'));
});

test('draw puts nothing in the bank', () => {
  const r = rig({ save: freshSave({ bank: 100 }), cfg: { acc1: 0, tierAccE: 0 } });
  r.ctx.cfg.acc1 = -1; // rival clamps at 5%, pick a seed where he never scores
  for (let seed = 1; ; seed++) {
    r.ctx.save.bank = 100; r.ctx.save.draws = 0; r.duel.start(seed); r.full(seven('timeout'));
    if (r.s().rScore === 0) break;
    assert.ok(seed < 50);
  }
  assert.equal(r.s().result, 'draw'); assert.equal(r.ctx.save.bank, 100); assert.equal(r.ctx.save.draws, 1);
});

test('timeout: candles go out one by one, no lunge, waits for tap', () => {
  const r = rig(); r.duel.start(3); r.answer('timeout', 0);
  const out = r.events.filter(e => e[0] === 'candleout').map(e => e[1].k);
  assert.deepEqual(out, [11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]);
  assert.equal(r.duel.report()[0].timeout, true);
  assert.ok(!r.calls.some(c => c[0] === 'dementors.lunge'));
  assert.equal(r.last['hud.result'][0].auto, false);
  r.run(10); assert.equal(r.s().phase, 'resolve');
  r.tap(); assert.equal(r.s().n, 2);
});

test('right hit: dissolve, others flee, goes on by itself after 2.8 s', () => {
  const r = rig(); r.duel.start(3); r.toPlay();
  const i = r.right();
  assert.equal(r.duel.isRight(i), true);
  assert.equal(r.hit(i), true);
  assert.deepEqual(r.last['dementors.dissolve'], [i]);
  assert.equal(r.calls.filter(c => c[0] === 'dementors.flee').length, 2);
  r.run(2.6); assert.equal(r.s().phase, 'resolve');
  r.run(0.3); assert.equal(r.s().n, 2); assert.equal(r.s().phase, 'intro');
});

test('x2 wager: win doubles, miss costs 50', () => {
  for (const how of ['right', 'wrong', 'timeout']) {
    const r = rig(); r.duel.start(11);
    for (let i = 0; i < 6; i++) { r.answer('right'); r.tap(); }
    const before = r.s().pScore;
    r.wagerGo(2); r.answer(how);
    const row = r.duel.report()[6];
    assert.equal(row.pMult, 2); assert.equal(row.tier, 'h');
    if (how === 'right') {
      assert.ok(row.pPts >= 120 && row.pPts <= 160);
      assert.equal(r.s().pScore, before + row.pPts);
    } else {
      assert.equal(row.pPts, -50); assert.equal(r.s().pScore, before - 50);
    }
  }
});

test('rival never blocks; shows casting then done', () => {
  const r = rig(); r.duel.start(5); r.toPlay();
  r.hit(r.right()); // long before the rival
  assert.equal(r.s().phase, 'resolve');
  assert.equal(r.last['hud.scores'][1], r.duel.report()[0].rPts);
  r.tap(); r.toPlay();
  assert.equal(r.last['hud.rival'][0].state, 'casting');
  r.run(12, 0.1);
  assert.equal(r.s().phase, 'play'); assert.equal(r.last['hud.rival'][0].state, 'done');
});

test('casts and misses are logged per question', () => {
  const r = rig(); r.duel.start(9); r.toPlay();
  for (let i = 0; i < 2; i++) { r.bus.emit('cast', {}); r.ctx.flight.onMiss(); }
  r.hit(r.right()); r.tap(); r.answer('right');
  const [a, b] = r.duel.report();
  assert.deepEqual([a.casts, a.misses, b.casts, b.misses], [3, 2, 1, 0]);
});

test('quit mid-duel is clean, old callbacks do nothing', () => {
  const r = rig(); r.duel.start(2); r.answer('wrong');
  const card = r.last['hud.result'][0];
  r.duel.quit();
  assert.equal(r.s().phase, 'idle'); assert.equal(r.ctx.wand.enabled, false);
  assert.deepEqual(r.last['boards.show'], [false]);
  assert.ok(r.last['flight.clear'] && r.last['hud.hide'] && r.last['dementors.reset']);
  const n = r.calls.length;
  r.run(30); card.onNext(); assert.equal(r.ctx.flight.onHit(0), false);
  assert.equal(r.calls.length, n); assert.equal(r.ctx.save.bank, 0);
  r.duel.start(2); assert.equal(r.s().n, 1); assert.equal(r.s().pScore, 0); assert.equal(r.duel.report().length, 0);
});

test('taps are guarded for 0.4 s: result, wager, end; double tap advances once', () => {
  const r = rig(); r.duel.start(4); r.answer('wrong');
  const card = r.last['hud.result'][0];
  card.onNext(); assert.equal(r.s().phase, 'resolve');
  r.run(0.5); card.onNext(); card.onNext(); assert.equal(r.s().n, 2);
  r.run(1.5); card.onNext(); assert.equal(r.s().n, 2);
  for (let i = 1; i < 6; i++) { r.answer('wrong'); r.tap(); }
  const w = r.last['hud.wager'][0];
  w.onGo({ mult: 1, topic: 'general' }); assert.equal(r.s().phase, 'wager');
  r.run(0.5); w.onGo({ mult: 1, topic: 'general' }); assert.equal(r.s().n, 7);
  r.answer('wrong'); r.tap();
  const end = r.last['hud.end'][0];
  end.onAgain(); assert.equal(r.s().phase, 'end');
  r.run(0.5); end.onSpells(); assert.equal(r.s().phase, 'idle');
  assert.deepEqual(r.last['home.show'], [{ fromWin: false }]);
});

test('no answer during intro', () => {
  const r = rig(); r.duel.start(4);
  assert.equal(r.ctx.flight.onHit(0), false); assert.equal(r.s().phase, 'intro'); assert.equal(r.s().t, 0);
});

test('ramps 1/2/3 and Dementor scales go to the right questions', () => {
  assert.deepEqual([1, 2, 3, 4, 5, 6, 7].map(rampOf), [1, 2, 2, 2, 2, 3, 3]);
  const r = rig({ cfg: { demScale1: 0.91, demScale2: 0.81, demScale3: 0.71 } }); r.duel.start(8);
  const scales = [], weave = [];
  for (let n = 1; n <= 7; n++) {
    if (n === 7) r.wagerGo();
    r.toPlay();
    scales.push(r.last['dementors.place'][3]);
    r.hit(r.right()); r.tap();
  }
  assert.deepEqual(scales, [0.91, 0.81, 0.81, 0.81, 0.81, 0.71, 0.71]);
});

test('ask() swaps in a given question without moving the count', () => {
  const r = rig(); r.duel.start(6);
  r.duel.ask(QUESTIONS[0]);
  assert.equal(r.s().n, 1); assert.equal(r.s().q.id, QUESTIONS[0].id); assert.equal(r.s().phase, 'intro');
});

test('memory marks questions seen and missed; boards match the answers', () => {
  const r = rig(); r.duel.start(6);
  const q = r.s().q;
  assert.deepEqual(r.last['boards.set'][0], r.s().order.map(a => q.a[a]));
  assert.equal(r.last['boards.set'][0][r.s().correctPos], q.a[0]);
  assert.deepEqual(r.calls.filter(c => c[0] === 'boards.bind').map(c => c.slice(1)), r.s().owner.map((i, k) => [k, i]));
  r.answer('wrong');
  assert.ok(r.ctx.save.memory.seen[q.id] && r.ctx.save.memory.missed[q.id]);
  r.tap(); const q2 = r.s().q; r.answer('right');
  assert.ok(r.ctx.save.memory.seen[q2.id] && !r.ctx.save.memory.missed[q2.id]);
  assert.ok(QUESTIONS.length > 400 && OLD.basePts === 60);
});

test('three answers: right + 2 of the 3 wrong, every slot and every drop happens', () => {
  const at = new Set(), dropped = new Set(), tied = new Set();
  const r = rig({ record: true });
  for (let seed = 1; seed <= 200; seed++) {
    r.duel.start(seed);
    const { q, order, correctPos, owner } = r.s();
    assert.equal(order.length, 3); assert.equal(new Set(order).size, 3);
    assert.equal(order[correctPos], 0);
    assert.deepEqual([...owner].sort(), [0, 1, 2]);
    assert.deepEqual(r.last['boards.set'][0], order.map(a => q.a[a]));
    at.add(correctPos); tied.add(owner.join()); dropped.add([1, 2, 3].find(a => !order.includes(a)));
  }
  assert.deepEqual([at.size, dropped.size, tied.size], [3, 3, 6]);
  assert.equal(r.calls.filter(c => c[0] === 'dementors.rise').length, 600);
  assert.ok(r.calls.filter(c => c[0] === 'dementors.place').every(c => c[1] < 3));
});

test('bot table', { skip: process.env.BOT === '0' }, () => {
  const rows = [];
  for (let step = 1; step <= 5; step++) {
    const cells = [];
    for (const acc of [0.55, 0.7, 0.85]) {
      let wins = 0, pts = 0;
      for (let seed = 1; seed <= 300; seed++) {
        const r = rig({ save: freshSave({ rivalStep: step }), record: false });
        const p = E.rng(seed * 7919);
        r.duel.start(seed);
        while (r.s().phase !== 'end') {
          if (r.s().phase === 'wager') { r.run(0.5, 0.1); r.duel.go({ mult: 1 }); continue; }
          r.run(1, 0.1); r.run(8, 0.1);
          const ok = p() < acc, k = 1 + Math.floor(p() * 2);
          r.ctx.flight.onHit(r.s().owner[(r.s().correctPos + (ok ? 0 : k)) % 3]);
          r.run(0.5, 0.1); r.duel.next();
        }
        if (r.s().result === 'win') { wins++; pts += r.ctx.save.bank; }
      }
      cells.push(`${(wins / 3).toFixed(0).padStart(3)}% ${wins ? (pts / wins).toFixed(0) : '-'}`);
    }
    rows.push(`rival ${step} | ${cells.join(' | ')}`);
  }
  console.log('win% / pts per win @ acc .55 | .70 | .85, 8 s\n' + rows.join('\n'));
});

test('a bolt in the air when the last candle dies still lands and counts', () => {
  const r = rig(); r.duel.start(3); r.toPlay();
  r.ctx.flight.active = true;
  r.run(r.s().limit + 0.3);
  assert.equal(r.s().phase, 'play');
  assert.equal(r.ctx.wand.enabled, false); // no new cast after the bell
  r.ctx.flight.active = false;
  assert.equal(r.ctx.flight.onHit(r.right()), true);
  assert.equal(r.s().log[0].pRight, true); assert.equal(r.s().log[0].timeout, false);
  assert.ok(r.s().log[0].pT <= r.s().limit);
});

// Owns the whole duel flow and drives the facades. DOM-free and three-free.
// main.js calls duel.update(dt) each frame and updates the other facades itself.
import { E, QUESTIONS, RIVALS, TOPICS, GENERAL, DEFAULTS as OLD } from './bank.js';
import { createChoreo } from './choreo.js';
import { addWin } from './spellbank.js';

export const CORD = ['#4fb3ff', '#ff9a3c', '#6fe08a']; // board k colour
const N = 3; // Dementors, boards and answers on screen
const INTRO = 0.9, AUTO_NEXT = 2.8, GUARD = 0.4;
// used only for keys ctx.cfg does not have
const BASE = { rivalAimSec: 1.5, demScale1: 1, demScale2: 0.85, demScale3: 0.7 };
const HINT = 'Pull down to charge, release to cast'; // admin default

export const rampOf = n => (n <= 1 ? 1 : n <= 5 ? 2 : 3);
const mix = (seed, k) => (seed ^ Math.imul(k + 1, 0x9e3779b1)) | 0;

export function createDuel(ctx) {
  const st = {
    phase: 'idle', n: 0, q: null, order: [], owner: [], correctPos: -1, t: 0, limit: 0,
    pScore: 0, rScore: 0, log: [], result: null, seed: 0, mode: 'movie', topic: 'general', rivalStep: 1, pMult: 1
  };
  let token = 0;          // bumps on every screen change so old callbacks do nothing
  let clock = 0;          // seconds in the current phase
  let c = null;           // cfg snapshot of the current question
  let cq = null;          // c with timerSec = this question's limit
  let rnd = null, ownRnd = null, pool = null, plan = null, used = null, wagerTopic = 'general';
  let rv = null, rMult = 1, rivalShown = false, choreo = null, scale = 1, lit = 0;
  let casts = 0, misses = 0, hintOn = false;

  const conf = () => Object.assign({}, OLD, BASE, ctx.cfg);
  const rivalName = () => RIVALS[st.rivalStep - 1].name;
  const emit = (name, data) => ctx.bus.emit(name, data || {});

  function hintOff() {
    if (!hintOn) return;
    hintOn = false;
    ctx.hud.hint(null);
  }

  ctx.bus.on('cast', () => {
    if (st.phase !== 'play') return;
    casts++;
    if (hintOn) { hintOff(); ctx.save.hintDone = true; ctx.persist(); }
  });

  function bindFlight() {
    // returns true when Dementor i holds the right answer, so flight can size the burst
    ctx.flight.onHit = i => {
      if (st.phase !== 'play') return false;
      const right = i === st.owner[st.correctPos];
      resolve(i);
      return right;
    };
    ctx.flight.onMiss = () => { if (st.phase === 'play') misses++; };
  }

  function place() {
    const s = choreo.slots;
    for (let i = 0; i < N; i++) ctx.dementors.place(i, s[i].u, s[i].v, scale);
  }

  function highlight(k, mode) { ctx.boards.highlight(k, mode); }

  // everything in the 3D scene back to rest
  function clearStage() {
    ctx.wand.enabled = false;
    ctx.flight.clear();
    for (let k = 0; k < N; k++) highlight(k, null);
    ctx.boards.show(false);
    ctx.dementors.reset();
    ctx.candles.setLit(1);
    ctx.hud.frost(false);
    ctx.hud.closeResult();
    hintOff();
  }

  function start(seed) {
    token++;
    if (seed === undefined || seed === null || seed === '') seed = ctx.forceSeed ?? Date.now() % 1e9; // seed box in settings
    seed = Math.floor(+seed) >>> 0;
    const save = ctx.save;
    const step = Math.max(1, Math.min(5, Math.round(+save.rivalStep || 1)));
    ctx.cfg.rivalStep = step;
    if (ctx.rnd && ctx.rnd.reseed) ctx.rnd.reseed(mix(seed, 99));
    else ctx.rnd = E.rng(mix(seed, 99));
    rnd = E.rng(seed);
    ownRnd = E.rng((seed ^ 0x5bd1e995) | 0);
    Object.assign(st, {
      phase: 'intro', n: 0, q: null, order: [], owner: [], correctPos: -1, t: 0, limit: 0,
      pScore: 0, rScore: 0, log: [], result: null, seed, mode: save.mode, topic: save.topic, rivalStep: step, pMult: 1
    });
    wagerTopic = save.topic;
    rMult = 1;
    pool = E.pool(QUESTIONS, { mode: save.mode, readUpTo: save.readUpTo });
    plan = E.planDuel(pool, save.topic, save.memory, rnd, conf());
    used = new Set(plan.map(q => q.id));
    bindFlight();
    clearStage();
    if (ctx.home) ctx.home.hide();
    ctx.hud.show();
    const id = ctx.spells.find(s => s.id === save.spell) || ctx.spells[0];
    if (id) {
      ctx.hud.spell({ name: id.name, color: id.color });
      ctx.wand.setColor(id.color, id.color2);
    }
    ctx.hud.scores(0, 0);
    ask();
  }

  // forced = show this question instead of the drawn one (test hook only, see api.ask)
  function ask(forced) {
    token++;
    c = conf();
    const n = st.n + 1;
    let q;
    if (forced) q = forced;
    else if (n === 7) {
      q = E.drawQ7(pool, wagerTopic, ctx.save.memory, rnd, c, used);
      rMult = E.rivalWager(st.pScore, st.rScore, c);
    } else q = plan[n - 1];
    if (!q) { finish(); return; } // pool too small
    used.add(q.id);
    const sh = E.shuffleAnswers(q, rnd);
    const drop = 1 + Math.floor(ownRnd() * N); // one of the 3 wrong answers stays off
    const order = sh.order.filter(a => a !== drop);
    const limit = c.timerSec + E.readTime(q, c);
    cq = Object.assign({}, c, { timerSec: limit, rivalStep: st.rivalStep });
    const ra = E.rivalAnswer(q, cq, rnd);
    const aimed = ra.tSec + c.rivalAimSec;
    rv = { correct: ra.correct && aimed < limit, tSec: Math.min(limit, aimed) };

    const owner = [0, 1, 2];
    for (let i = N - 1; i > 0; i--) {
      const j = Math.floor(ownRnd() * (i + 1));
      const x = owner[i]; owner[i] = owner[j]; owner[j] = x;
    }
    Object.assign(st, { phase: 'intro', n, q, order, correctPos: order.indexOf(0), owner, t: 0, limit });
    clock = 0; casts = 0; misses = 0; rivalShown = false;
    scale = c['demScale' + rampOf(n)];
    choreo = createChoreo({ rnd: E.rng(mix(st.seed, n)), cfg: c, ramp: rampOf(n) });

    ctx.wand.enabled = false;
    ctx.dementors.reset();
    for (let k = 0; k < N; k++) highlight(k, null);
    ctx.boards.set(order.map(a => q.a[a]));
    for (let k = 0; k < N; k++) ctx.boards.bind(k, owner[k]);
    place();
    for (let i = 0; i < N; i++) ctx.dementors.rise(i, i * 0.08);
    ctx.boards.show(true);
    lit = ctx.candles.count;
    ctx.candles.setLit(1);
    ctx.hud.question({ n, total: 7, text: q.q, mult: n === 7 ? st.pMult : 1 });
    ctx.hud.time(1);
    ctx.hud.rival({ name: rivalName(), state: 'casting' });
    emit('question', { n, q });
  }

  function play() {
    st.phase = 'play';
    clock = 0;
    ctx.wand.enabled = true;
    if (st.n === 1 && !ctx.save.hintDone) { hintOn = true; ctx.hud.hint(HINT); }
  }

  // i = Dementor hit, or -1 when the last candle is out
  function resolve(i) {
    const q = st.q, save = ctx.save, isQ7 = st.n === 7;
    const timeout = i < 0;
    const right = !timeout && i === st.owner[st.correctPos];
    const t = timeout ? st.limit : Math.min(st.t, st.limit);
    const pm = isQ7 ? st.pMult : 1, rm = isQ7 ? rMult : 1;
    const pts = E.scoreAnswer(right, t, q, cq, pm, isQ7);
    const rPts = E.scoreAnswer(rv.correct, rv.tSec, q, cq, rm, isQ7);
    st.pScore = E.applyScore(st.pScore, pts);
    st.rScore = E.applyScore(st.rScore, rPts);
    E.markAnswered(save.memory, q, right);
    ctx.persist();
    st.log.push({
      n: st.n, id: q.id, tier: q.tier, topic: q.topic, pRight: right, timeout, pT: +t.toFixed(2), pPts: pts,
      casts, misses, rRight: rv.correct, rT: +rv.tSec.toFixed(2), rPts, pMult: pm, rMult: rm
    });
    token++;
    st.phase = 'resolve';
    clock = 0;
    ctx.wand.enabled = false;
    hintOff();

    const good = st.owner[st.correctPos];
    for (let k = 0; k < N; k++) highlight(k, k === st.correctPos ? 'right' : 'dim');
    if (right) {
      ctx.dementors.dissolve(i);
      for (let j = 0; j < N; j++) if (j !== i) ctx.dementors.flee(j);
    } else {
      if (timeout) ctx.flight.clear();
      else { ctx.dementors.lunge(i); ctx.hud.frost(true); }
      ctx.dementors.reveal(good);
    }
    ctx.hud.scores(st.pScore, st.rScore);
    ctx.hud.rival({ name: rivalName(), state: 'done' });
    const mine = token;
    ctx.hud.result({
      right, timeout, pts, answer: q.a[0], fact: q.fact, rivalRight: rv.correct, rivalPts: rPts, auto: right,
      onNext: () => { if (mine === token) next(); }
    });
    emit('answer', { right, timeout, pts });
  }

  // leave the result card; taps in the first 0.4 s are ignored
  function next() {
    if (st.phase !== 'resolve' || clock < GUARD) return;
    ctx.hud.closeResult();
    ctx.hud.frost(false);
    if (st.n === 6) wager();
    else if (st.n >= 7) finish();
    else ask();
  }

  function wager() {
    token++;
    st.phase = 'wager';
    clock = 0;
    clearStage();
    const mine = token;
    ctx.hud.wager({
      you: st.pScore, rival: st.rScore, topics: [GENERAL, ...TOPICS], topic: wagerTopic,
      mult: c.wagerMult, missCost: c.wagerMissCost,
      onGo: o => { if (mine === token) go(o); }
    });
    emit('wager');
  }

  function go(o) {
    if (st.phase !== 'wager' || clock < GUARD) return;
    st.pMult = o && o.mult > 1 ? c.wagerMult : 1;
    wagerTopic = (o && o.topic) || wagerTopic;
    ask();
  }

  function finish() {
    token++;
    st.phase = 'end';
    clock = 0;
    clearStage();
    const save = ctx.save;
    st.result = E.result(st.pScore, st.rScore);
    const tally = st.result === 'win' ? 'wins' : st.result === 'loss' ? 'losses' : 'draws';
    const bank0 = save.bank, tally0 = save[tally] || 0;
    addWin(save, st.result, st.pScore, conf());
    if ((save[tally] || 0) === tally0) save[tally] = tally0 + 1; // in case addWin only moves points
    ctx.persist();
    const mine = token;
    const leave = fn => () => { if (mine === token && clock >= GUARD) fn(); };
    ctx.hud.end({
      result: st.result, you: st.pScore, rival: st.rScore, right: st.log.filter(r => r.pRight).length,
      log: st.log, gain: save.bank - bank0, bank: save.bank,
      onSpells: leave(toSpells),
      onAgain: leave(toSpells) // every new game starts on the spell screen, also after a loss or draw
    });
    emit('end', { result: st.result });
  }

  function toSpells() {
    const o = { fromWin: st.result === 'win' };
    if (ctx.goHome) ctx.goHome(o); // main.js: also clears effects
    else { quit(); if (ctx.home) ctx.home.show(o); }
  }

  // safe to call at any time, also before the first duel
  function quit() {
    token++;
    st.phase = 'idle';
    clearStage();
    ctx.hud.hide();
    ctx.persist();
  }

  function update(dt) {
    if (st.phase === 'idle') return;
    dt = Math.min(dt, 0.1); // a long stall must not eat the question clock
    clock += dt;
    if (st.phase === 'intro') {
      place();
      if (clock >= INTRO) play();
    } else if (st.phase === 'play') {
      st.t += dt;
      choreo.update(dt);
      place();
      const frac = Math.max(0, 1 - st.t / st.limit);
      const n = ctx.candles.count;
      const now = Math.max(0, Math.ceil(frac * n - 1e-9));
      ctx.candles.setLit(frac);
      ctx.hud.time(frac);
      if (now < lit) emit('candleout', { k: now, n });
      lit = now;
      if (!rivalShown && st.t >= rv.tSec) {
        rivalShown = true;
        ctx.hud.rival({ name: rivalName(), state: 'done' });
      }
      if (st.t >= st.limit) {
        ctx.wand.enabled = false;
        if (!ctx.flight.active) resolve(-1); // a bolt already in the air still lands and counts
      }
    } else if (st.phase === 'resolve') {
      place(); // places held still so the answer can be read
      if (st.log[st.log.length - 1].pRight && clock >= AUTO_NEXT) next();
    }
  }

  const api = {
    start, update, quit, next, go,
    ask(q) {
      if (!q || (st.phase !== 'intro' && st.phase !== 'play')) return;
      st.n--;
      ask(q);
    },
    resize() {},
    get state() { return st; },
    isRight: i => st.phase === 'play' && i === st.owner[st.correctPos],
    report: () => st.log.map(r => Object.assign({}, r))
  };
  if (!ctx.onQuit) ctx.onQuit = () => { quit(); if (ctx.home) ctx.home.show({ fromWin: false }); };
  return api;
}

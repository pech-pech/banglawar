'use strict';
// Independent checker for js/game-b.js ("Ricochet Range"), written from the CONTRACT only. No deps.
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const FILE = path.join(__dirname, '..', 'js', 'game-b.js');
let SRC;
try { SRC = fs.readFileSync(FILE, 'utf8'); }
catch (e) { console.log('FAIL js/game-b.js readable: ' + e.message); process.exit(1); }
const SCRIPT = new vm.Script(SRC, { filename: FILE });

let fails = 0, passes = 0;
function check(name, cond, detail) {
  if (cond) { passes++; console.log('PASS ' + name); }
  else { fails++; console.log('FAIL ' + name + (detail !== undefined ? '  [' + detail + ']' : '')); }
}
function warn(msg) { console.log('WARN ' + msg); }
function section(name, fn) {
  try { fn(); } catch (e) { check(name + ': no exception', false, String((e && e.stack) || e).split('\n').slice(0, 4).join(' | ')); }
}

// ---- contract helpers ----
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function ringScore(d, r) { return d > r ? 0 : Math.max(1, 10 - Math.floor(d / r * 10)); }

function fakeG() {
  const make = () => {
    const store = Object.create(null);
    return new Proxy(function () {}, {
      get(_, k) {
        if (k === Symbol.toPrimitive) return () => 0;
        if (typeof k === 'symbol') return undefined;
        if (k === 'then') return undefined;
        if (!(k in store)) store[k] = make();
        return store[k];
      },
      set(_, k, v) { store[k] = v; return true; },
      apply() { return make(); }
    });
  };
  return make();
}

// ---- one fresh game + ctx ----
function setup(o) {
  o = o || {};
  const log = { pops: 0, popArgs: [], shots: [], fires: 0, games: [] };
  const BOW = {
    pal: { sky: '#BFE8FF', grass: '#7BD389', ground: '#5BB56B', sand: '#F6E7B4', wood: '#B9793F', ink: '#1F2A44',
      white: '#FFFFFF', ringGold: '#FFD23F', ringRed: '#EF4B4B', ringBlue: '#3FA7F5', ringBlack: '#2B2D42',
      ringWhite: '#FFFFFF', accent: '#FF7A00', bad: '#D7263D', good: '#1FA35C' },
    mulberry32, ringScore,
    drawTarget() {}, drawArrow() {},
    pop(...a) { log.pops++; log.popArgs.push(a); },
    registerGame(g) { log.games.push(g); }
  };
  const clock = { t: 1000 }; // ms; advances with each frame so time-based finger lookback works
  class FakeDate extends Date { static now() { return clock.t; } }
  const sandbox = { BOW, console, Date: FakeDate, matchMedia: () => ({ matches: false, addEventListener() {}, addListener() {} }),
    performance: { now: () => clock.t } };
  sandbox.window = sandbox; sandbox.self = sandbox;
  vm.createContext(sandbox);
  SCRIPT.runInContext(sandbox, { timeout: 2000 });
  const game = log.games[0];
  if (!game) throw new Error('registerGame was not called');
  const perks = Object.assign({}, o.perks);
  const tweaks = { arrows: 5, quotaMul: 0.6, quotaStep: 0.06, startStage: 1 };
  for (const t of game.tweaks) tweaks[t.key] = t.def;
  Object.assign(tweaks, o.tweaks);
  const rng = mulberry32(o.seed === undefined ? 1234 : o.seed);
  const ctx = {
    g: fakeG(), W: o.W || 344, H: o.H || 760, rng, stage: o.stage || 1, arrows: 999, paused: false,
    perk: id => perks[id] || 0,
    tw: k => tweaks[k],
    canFire() { return ctx.arrows > 0 && !ctx.paused; },
    fire() { if (!ctx.canFire()) return false; ctx.arrows--; log.fires++; return true; },
    shot(points, info) { log.shots.push({ points, info }); }
  };
  game.stage(ctx);
  const s = { game, ctx, log, clock };
  tick(s);
  return s;
}
function tick(s) { s.clock.t += 1000 / 60; s.game.frame(1 / 60, s.ctx); }

const rad = d => d * Math.PI / 180;
// Slingshot: launch dir = start - finger, so finger = start - dir * len. deg 90 = straight up.
function drag(s, deg, len) {
  const { game, ctx } = s;
  const L = len === undefined ? 100 : len;
  const sx = ctx.W / 2, sy = ctx.H * 0.7;
  const fx = sx - Math.cos(rad(deg)) * L, fy = sy + Math.sin(rad(deg)) * L;
  game.down(sx, sy, ctx);
  game.move((sx + fx) / 2, (sy + fy) / 2, ctx);
  tick(s);
  game.move(fx, fy, ctx);
  for (let i = 0; i < 8; i++) tick(s); // hold ~130 ms: aim uses finger pos ~60 ms before lift
  game.move(fx, fy, ctx);
  game.up(fx, fy, ctx);
}
function run(s, frames) { for (let i = 0; i < frames; i++) tick(s); }
function shoot(s, deg) { // returns points of this arrow, or null if fire/shot did not pair up
  const f = s.log.fires, n = s.log.shots.length;
  drag(s, deg);
  run(s, 600);
  if (s.log.fires !== f + 1 || s.log.shots.length !== n + 1) return null;
  return s.log.shots[n].points;
}
const good = p => typeof p === 'number' && Number.isFinite(p) && p >= 0;

// ---- static ----
check('file has no Math.random', !/Math\s*(\.\s*random|\[\s*['"`]random)/.test(SRC));

let G;
section('register', () => {
  const s = setup();
  G = s.game;
  check('registerGame called exactly once', s.log.games.length === 1, s.log.games.length);
  check("id is 'b'", G.id === 'b', G.id);
  check('name / view / blurb<=70 / how[3]', !!G.name && G.view === 'Top-down' && typeof G.blurb === 'string' &&
    G.blurb.length <= 70 && Array.isArray(G.how) && G.how.length === 3,
    JSON.stringify({ name: G.name, view: G.view, blurbLen: G.blurb && G.blurb.length, how: G.how && G.how.length }));
  for (const m of ['par', 'stage', 'frame', 'down', 'move', 'up', 'cancel', 'stop']) check('game.' + m + ' is a function', typeof G[m] === 'function');

  const perkMax = { bounce: 3, twin: 1, wide: 2, long: 2, bank: 1 };
  const ids = (G.perks || []).map(p => p.id).sort().join();
  check('exactly 5 perks: bounce,twin,wide,long,bank', G.perks.length === 5 && ids === Object.keys(perkMax).sort().join(), ids);
  for (const p of G.perks) check('perk ' + p.id + ' name, desc<=48, max=' + perkMax[p.id],
    !!p.name && typeof p.desc === 'string' && p.desc.length <= 48 && p.max === perkMax[p.id],
    JSON.stringify({ name: p.name, descLen: p.desc && p.desc.length, max: p.max }));

  // key: [def, min, max, step|null]
  const want = { speed: [900, 400, 1600, 50], bounces: [2, 0, 5, null], flightLen: [2.2, 1, 4, 0.1],
    pullMin: [40, 10, 80, null], discR: [30, 16, 50, null], discCount: [3, 1, 8, null], blockerCount: [0, 0, 4, null], aimLen: [260, 80, 600, 20] };
  const keys = (G.tweaks || []).map(t => t.key);
  check('tweak keys are exactly the 8 specified, unique', keys.slice().sort().join() === Object.keys(want).sort().join(), keys.join());
  for (const t of G.tweaks) {
    check('tweak ' + t.key + ' def within min..max, label, step>0', t.def >= t.min && t.def <= t.max && !!t.label && t.step > 0,
      JSON.stringify(t));
    const w = want[t.key];
    if (w) check('tweak ' + t.key + ' def/min/max/step per spec',
      t.def === w[0] && (w[1] === null || t.min === w[1]) && (w[2] === null || t.max === w[2]) && (w[3] === null || Math.abs(t.step - w[3]) < 1e-9), JSON.stringify(t));
  }
  for (const n of [1, 3, 6, 10]) {
    s.ctx.stage = n;
    const p = G.par(n, s.ctx);
    check('par(' + n + ') finite > 0', Number.isFinite(p) && p > 0, p);
  }
});

// ---- one shot per fire ----
const SIZES = [[344, 760], [475, 560]];
const MAXED = { bounce: 3, twin: 1, wide: 2, long: 2, bank: 1 };
for (const [W, H] of SIZES) for (const stage of [1, 3, 6, 10]) for (const [label, perks] of [['no perks', {}], ['all perks', MAXED]]) {
  const tag = `${W}x${H} stage ${stage} ${label}`;
  section(tag, () => {
    const s = setup({ W, H, stage, perks });
    const bad = [];
    [90, 55, 125, 20, 160, 90].forEach(deg => {
      const f = s.log.fires, n = s.log.shots.length;
      drag(s, deg);
      run(s, 360); // contract: shot within 6 s of fire
      const inTime = s.log.shots.length - n;
      run(s, 240);
      if (s.log.fires - f !== 1 || s.log.shots.length - n !== 1 || inTime !== 1)
        bad.push(`deg ${deg}: fires ${s.log.fires - f}, shots ${s.log.shots.length - n}, within6s ${inTime}`);
    });
    check(tag + ': exactly one shot per fire (within 6 s)', bad.length === 0, bad.join('; '));
    check(tag + ': points finite >= 0', s.log.shots.length > 0 && s.log.shots.every(x => good(x.points)),
      s.log.shots.map(x => x.points).join());
    const total = s.log.shots.reduce((a, x) => a + x.points, 0);
    if (total > 0) check(tag + ': scoring pops shown', s.log.pops > 0, 'points ' + total + ' pops ' + s.log.pops);
  });
}

// ---- cancel / paused / refusal ----
section('short pull', () => {
  const s = setup();
  for (const [deg, len] of [[90, 0], [90, 13], [90, 25], [30, 39]]) { drag(s, deg, len); run(s, 120); }
  check('pull < pullMin (40 px) fires nothing', s.log.fires === 0 && s.log.shots.length === 0, `fires ${s.log.fires} shots ${s.log.shots.length}`);
  drag(s, 90, 45); run(s, 600);
  check('pull of 45 px fires', s.log.fires === 1 && s.log.shots.length === 1, `fires ${s.log.fires} shots ${s.log.shots.length}`);
  const t = setup({ tweaks: { pullMin: 80 } });
  drag(t, 90, 70); run(s, 1); run(t, 120);
  check('pullMin tweak is live (80: 70 px cancels)', t.log.fires === 0, `fires ${t.log.fires}`);
  drag(t, 90, 90); run(t, 600);
  check('pullMin tweak is live (80: 90 px fires)', t.log.fires === 1 && t.log.shots.length === 1, `fires ${t.log.fires}`);
});
section('cancel', () => {
  const s = setup();
  const { game, ctx } = s;
  const x = ctx.W / 2, y = ctx.H * 0.6;
  game.down(x, y, ctx); game.move(x, y + 120, ctx); run(s, 8);
  game.cancel(ctx); run(s, 120);
  check('down/move then cancel() fires nothing', s.log.fires === 0 && s.log.shots.length === 0, `fires ${s.log.fires} shots ${s.log.shots.length}`);
  game.move(x, y + 140, ctx); game.up(x, y + 140, ctx); run(s, 600);
  check('stray up after cancel() fires nothing (drag dropped)', s.log.fires === 0 && s.log.shots.length === 0, `fires ${s.log.fires}`);
  drag(s, 90); run(s, 600);
  check('next drag after cancel() works', s.log.fires === 1 && s.log.shots.length === 1, `fires ${s.log.fires}`);
});
section('paused', () => {
  const s = setup();
  let fireCalls = 0; const real = s.ctx.fire; s.ctx.fire = () => { fireCalls++; return real(); };
  s.ctx.paused = true;
  drag(s, 90); run(s, 600);
  check('paused ignores input', fireCalls === 0 && s.log.fires === 0 && s.log.shots.length === 0, `fire calls ${fireCalls} shots ${s.log.shots.length}`);
  s.ctx.paused = false;
  run(s, 600);
  check('input made while paused does not fire after unpause', s.log.fires === 0 && s.log.shots.length === 0);
  drag(s, 90); run(s, 3);
  s.ctx.paused = true; run(s, 600);
  const during = s.log.shots.length;
  s.ctx.paused = false; run(s, 600);
  check('flight freezes while paused, then reports once', during === 0 && s.log.shots.length === 1, `during ${during} after ${s.log.shots.length}`);
});
section('no arrows', () => {
  const s = setup();
  s.ctx.arrows = 0;
  drag(s, 90); run(s, 600);
  check('fire() refused -> no shot', s.log.fires === 0 && s.log.shots.length === 0, `shots ${s.log.shots.length}`);
});
section('twin', () => {
  const s = setup({ perks: { twin: 1 } });
  const res = [60, 90, 120, 45].map(d => shoot(s, d));
  check('twin perk: still one fire / one shot per drag', res.every(p => p !== null) && s.log.fires === 4 && s.log.shots.length === 4,
    `fires ${s.log.fires} shots ${s.log.shots.length}`);
});
section('resize mid-flight', () => {
  const s = setup();
  drag(s, 60); run(s, 5);
  s.ctx.W = 475; s.ctx.H = 560;
  run(s, 600);
  check('fold/resize mid-flight: one shot, finite points', s.log.shots.length === 1 && good(s.log.shots[0].points), s.log.shots.length);
});
section('extreme tweaks', () => {
  for (const tweaks of [{ speed: 1600, bounces: 5, flightLen: 4, discR: 50, discCount: 8, blockerCount: 4, aimLen: 600 },
                        { speed: 400, bounces: 0, flightLen: 1, discR: 16, discCount: 1, blockerCount: 0, aimLen: 80 },
                        { speed: 400, bounces: 5, flightLen: 4 }]) {
    const s = setup({ tweaks, stage: 10, perks: MAXED });
    const res = [90, 35, 145].map(d => shoot(s, d));
    check('extreme tweaks ' + JSON.stringify(tweaks) + ': one shot per fire, finite', res.every(p => p !== null && good(p)), res.join());
    const t = setup({ tweaks, stage: 10, perks: MAXED });
    drag(t, 60); run(t, 360);
    if (t.log.shots.length !== 1) warn('with ' + JSON.stringify(tweaks) + ' flight exceeds the 6 s core watchdog');
  }
});

// ---- determinism ----
section('same seed', () => {
  const seq = seed => {
    const out = [];
    for (const stage of [1, 6]) {
      const s = setup({ seed, stage, perks: { bank: 1, twin: stage > 1 ? 1 : 0 } });
      for (const d of [90, 45, 135, 70, 110, 25, 155, 82]) out.push(shoot(s, d));
    }
    return out.join();
  };
  const a = seq(777), b = seq(777);
  check('same seed + same drags -> same points', a === b && !a.split(',').includes(''), a + ' vs ' + b);
});

// ---- balance ----
section('aim bot', () => {
  const seeds = [1, 2, 3, 4, 5, 1234, 99, 2024, 31337, 8];
  const short = [], rows = [];
  for (const [W, H] of SIZES) for (const seed of seeds) {
    let best = 0, par = 0;
    for (let i = 0; i < 40; i++) {
      const s = setup({ W, H, seed }); // fresh layout each try, identical for a given seed
      par = s.game.par(1, s.ctx);
      const p = shoot(s, 3 + i * (174 / 39));
      if (p !== null && p > best) best = p;
    }
    rows.push(`${W}x${H} seed ${seed}: best ${best} par ${par}`);
    if (!(best >= par)) short.push(rows[rows.length - 1]);
  }
  console.log('INFO ' + rows.join(' | '));
  check('best-of-40 aim bot >= par(1) on all seeds/sizes', short.length === 0, short.join('; '));
});
section('random aim', () => {
  for (const [W, H] of SIZES) {
    const rnd = mulberry32(4242);
    let sum = 0, n = 0, parSum = 0;
    for (let seed = 1; seed <= 25; seed++) {
      const s = setup({ W, H, seed: seed * 101 });
      const par = s.game.par(1, s.ctx);
      for (let i = 0; i < 20; i++) {
        const p = shoot(s, 5 + rnd() * 170);
        if (p !== null) { sum += p; parSum += par; n++; }
      }
    }
    const ratio = sum / parSum;
    const msg = `random aim ${W}x${H}: avg ${(sum / n).toFixed(2)} pts/arrow, ${ratio.toFixed(2)} of par(1) over ${n} shots`;
    if (n > 0 && ratio >= 0.3 && ratio <= 0.8) console.log('PASS ' + msg), passes++;
    else warn(msg + ' (wanted roughly 0.3..0.8)');
  }
});

console.log(`\n${passes} passed, ${fails} failed`);
process.exit(fails ? 1 : 0);

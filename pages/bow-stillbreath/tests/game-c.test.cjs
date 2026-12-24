/* M4 sim tests: plain node, no deps. */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const src = fs.readFileSync(path.join(__dirname, '../js/game-c.js'), 'utf8');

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
function load() {
  let game = null;
  const BOW = {
    pal: {}, mulberry32,
    ringScore: (d, r) => d > r ? 0 : Math.max(1, 10 - Math.floor(d / r * 10)),
    registerGame: g => { game = g; }, cDraw() {}, pop() {}
  };
  vm.runInContext(src, vm.createContext({ window: { BOW }, BOW }));
  return game;
}
function mkctx(game, stage, seed, over, perks) {
  const g = new Proxy({}, { get: () => () => {} });
  const c = {
    g, W: 475, H: 582, rng: mulberry32(seed), seed, stage, arrows: 999, paused: false,
    fires: 0, shots: [],
    perk: id => (perks && perks[id]) || 0,
    tw: k => over && k in over ? over[k] : game.tweaks.find(t => t.key === k).def,
    canFire: () => c.arrows > 0 && !c.paused,
    fire: () => { c.arrows--; c.fires++; return true; },
    shot: (p, i) => c.shots.push({ p, i })
  };
  return c;
}
const run = (game, c, n) => { for (let i = 0; i < n; i++) game.frame(1 / 60, c); };
const pass = m => console.log('PASS ' + m);

function scripted(game, c) {
  const full = 0.22 * c.H;
  game.down(230, 300, c);
  for (let i = 1; i <= 10; i++) game.move(230, 300 + full * i / 10 + 1, c);
  game.move(236, 300 + full - 6, c);
  run(game, c, 60);
  game.up(236, 300 + full - 6, c);
  run(game, c, 600);
}

const game = load();
assert.strictEqual(game.perks.length, 5);
assert.deepStrictEqual(Array.from(game.perks, p => p.id), ['steady', 'scope', 'flag', 'light', 'calm']);
game.perks.forEach(p => assert(p.desc.length <= 48 && p.max >= 1));
assert(game.blurb.length <= 70 && game.how.length === 3);
pass('5 perks, blurb, how');
const want = { swayAmp: 14, swaySpeed: 1.1, calmFrac: 0.22, tireAfter: 3.5, windMax: 2.5, dropK: 1, aimRatio: 0.45, targetR: 46, distGrow: 5 };
assert.strictEqual(game.tweaks.length, 9);
game.tweaks.forEach(t => { assert.strictEqual(t.def, want[t.key]); assert(t.def >= t.min && t.def <= t.max); });
pass('tweak keys and defaults');

for (const st of [1, 3, 6, 10]) {
  const c = mkctx(game, st, 100 + st);
  game.stage(c);
  scripted(game, c);
  scripted(game, c);
  assert.strictEqual(c.fires, 2);
  assert.strictEqual(c.shots.length, 2);
  c.shots.forEach(s => assert(Number.isFinite(s.p) && s.p >= 0 && s.p <= 10 && Number.isFinite(s.i.d)));
  assert.strictEqual(game.S.holes.length, 2);
  for (const k of ['x', 'y']) assert(Number.isFinite(game.S.reticle[k]));
  pass('stage ' + st + ': one shot per fire, pts ' + c.shots.map(s => s.p).join(','));
}

{ // cancel cases
  const c = mkctx(game, 1, 5);
  game.stage(c);
  game.down(200, 300, c); game.move(200, 340, c); game.up(200, 340, c);
  assert.strictEqual(game.S.msg, 'Pull further');
  game.down(200, 300, c); game.move(204, 303, c); game.up(204, 303, c);
  assert.strictEqual(game.S.msg, null);
  run(game, c, 100);
  assert.strictEqual(c.fires, 0); assert.strictEqual(c.shots.length, 0);
  pass('short pull and tap use no arrow');
  game.down(200, 300, c); game.move(200, 500, c); run(game, c, 20);
  game.cancel(c);
  assert.strictEqual(game.S.drawing, false);
  game.up(200, 500, c); run(game, c, 100);
  assert.strictEqual(c.fires, 0);
  pass('cancel() drops the draw, no arrow');
  game.down(200, 300, c); game.move(200, 500, c);
  c.paused = true; run(game, c, 5); c.paused = false;
  assert.strictEqual(game.S.drawing, false); assert.strictEqual(c.fires, 0);
  pass('pause drops the draw');
}

{ // finger-lift jitter does not move the shot
  const shoot = jitter => {
    const g = load(), c = mkctx(g, 1, 11);
    g.stage(c);
    g.down(200, 200, c); g.move(200, 400, c); run(g, c, 60);
    if (jitter) { g.move(240, 385, c); run(g, c, 2); g.move(260, 370, c); }
    else run(g, c, 2);
    g.up(260, 370, c);
    return g.S.flight.x1 + ',' + g.S.flight.y1;
  };
  assert.strictEqual(shoot(true), shoot(false));
  pass('last 60 ms before lift ignored');
}

{ // aim: vertical motion only counts at full draw; full draw allows aiming up
  const c = mkctx(game, 1, 6);
  game.stage(c);
  const y0 = game.S.aim.y, full = 0.22 * c.H;
  game.down(200, 200, c); game.move(200, 200 + full * 0.8, c);
  assert.strictEqual(game.S.aim.y, y0);
  game.move(200, 200 + full + 1, c);
  game.move(200, 200 + full - 49, c);
  assert.strictEqual(game.S.draw, 1);
  assert(game.S.aim.y < y0 - 20);
  pass('aim rules');
  game.cancel(c);
}

{ // constants: stage-1 hold-off in 0.3..1.2 target radius
  let sum = 0, n = 200;
  for (let s = 1; s <= n; s++) {
    const c = mkctx(game, 1, s, null, { flag: 1 });
    game.stage(c);
    sum += Math.hypot(game.S.holdOff.x - game.S.target.x, game.S.holdOff.y - game.S.target.y) / game.S.target.r;
  }
  assert(sum / n > 0.3 && sum / n < 1.2);
  pass('stage-1 mean hold-off ' + (sum / n).toFixed(2) + ' radius');
}

function avg(st, skill, onBeat, n, perks) {
  const g = load();
  let total = 0, count = 0;
  for (let s = 0; count < n; s++) {
    const c = mkctx(g, st, 7000 + s, null, perks);
    g.stage(c);
    for (let k = 0; k < 5 && count < n; k++) {
      assert(g.__bot(c, skill, onBeat));
      total += c.shots[c.shots.length - 1].p; count++;
    }
    assert.strictEqual(c.fires, c.shots.length);
  }
  return total / n;
}
for (const st of [1, 3, 6, 10]) {
  const par = game.par(st, mkctx(game, st, 1));
  const good = avg(st, 0.8, true, 400), rnd = avg(st, 0.8, false, 400), naive = avg(st, 0.3, false, 400);
  console.log(`     stage ${st}: par ${par}  careful+calm ${good.toFixed(2)}  careful+random release ${rnd.toFixed(2)}  naive ${naive.toFixed(2)}`);
  assert(Number.isFinite(par) && par > 0);
  assert(good >= par * 0.9, 'careful below par');
  assert(good <= par * 1.25 + 0.3, 'par too low');
  assert(naive < good);
  if (st === 1) assert(good - rnd >= 0.7, 'calm release must matter');
  pass('stage ' + st + ' par calibrated');
}

{ // determinism
  const play = () => {
    const g = load(), c = mkctx(g, 4, 42);
    g.stage(c);
    for (let i = 0; i < 4; i++) scripted(g, c);
    return c.shots.map(s => s.p + ':' + s.i.d + ':' + s.i.wind).join();
  };
  assert.strictEqual(play(), play());
  pass('same seed, same points');
}
{ // debug hooks
  const c = mkctx(game, 1, 9);
  game.stage(c);
  assert(game.__debugAim(c)); assert(game.S.drawing && game.S.draw === 1);
  assert(game.__debugFlight(c)); assert(game.S.flight && game.S.flight.t > 0.2 && game.S.flight.t < 0.8);
  run(game, c, 120); assert.strictEqual(c.shots.length, 1);
  pass('__debugAim / __debugFlight');
}
assert(!/Math\s*\.\s*random/.test(src));
pass('no Math.random');

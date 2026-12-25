/* M2 Pincushion sim tests: plain node vm, no deps. Run: node tests/game-e.test.cjs */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const src = fs.readFileSync(path.join(__dirname, '../js/game-e.js'), 'utf8');

// copied from core.js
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
function ringScore(d, r) {
  if (!(r > 0) || !(d <= r)) return 0;
  return Math.max(1, 10 - Math.floor(d / r * 10));
}
const COMMON = { arrows: 5, quotaMul: 0.6, quotaGrow: 0.06, startStage: 1 };

function load() {
  let game = null, draws = 0;
  const BOW = { pal: {}, mulberry32, ringScore, registerGame: g => { game = g; }, eDraw() { draws++; }, pop() {} };
  vm.runInContext(src, vm.createContext({ window: { BOW, console }, BOW, console }));
  game.__draws = () => draws;
  return game;
}
function stageRng(seed, stage) { return mulberry32((seed ^ Math.imul(stage, 0x9E3779B1)) >>> 0); }
function mkctx(game, stage, seed, opt) {
  opt = opt || {};
  const c = {
    g: new Proxy({}, { get: () => () => {} }), W: 475, H: 582, seed, stage, lab: !!opt.lab,
    rng: stageRng(seed, stage), arrows: opt.arrows == null ? 999 : opt.arrows, paused: false,
    fires: 0, nextId: 1, shots: [],
    perk: id => (opt.perks && opt.perks[id]) || 0,
    tw: k => opt.tw && k in opt.tw ? opt.tw[k] : k in COMMON ? COMMON[k] : game.tweaks.find(t => t.key === k).def,
    canFire: () => c.lab || (c.arrows > 0 && !c.paused),
    fire: () => { if (!c.canFire()) return 0; if (!c.lab) c.arrows--; c.fires++; return c.nextId++; },
    shot: (id, pts, info) => c.shots.push({ id, pts, info })
  };
  return c;
}
const run = (game, c, n) => { for (let i = 0; i < n; i++) game.frame(1 / 60, c); };
const pass = m => console.log('PASS ' + m);
const scr = (S, u, v) => ({ x: S.fx + u * S.k, y: S.fy + v * S.k });

// Pull from the deck so the arrow lands at face (hx, hy); side -1 = left half touch. Returns the shot or null.
function shootAt(game, c, hx, hy, side) {
  const S = game.S, gain = c.tw('gain'), pc = c.tw('pullCentre');
  const sx = side < 0 ? c.W * 0.3 : c.W * 0.7, sy = S.deckY + 10;
  const dx = (170 - hx) / gain, dy = pc + (170 - hy) / gain;
  const before = c.shots.length;
  game.down(sx, sy, c, 1000);
  game.move(sx + dx * S.k / 2, sy + dy * S.k / 2, c, 1050);
  game.move(sx + dx * S.k, sy + dy * S.k, c, 1100);
  game.move(sx + dx * S.k, sy + dy * S.k, c, 1200);
  game.up(sx + dx * S.k, sy + dy * S.k, c, 1300);
  run(game, c, 30);
  return c.shots.length > before ? c.shots[c.shots.length - 1] : null;
}
function fresh(stage, opt, seed) {
  const game = load(), c = mkctx(game, stage, seed || 7, opt);
  game.stage(c); run(game, c, 1);
  return { game, c, S: game.S };
}
const arrow = (x, y, side, live, extra) => Object.assign({ x, y, side, live, splits: 0, old: false, noShaft: false }, extra || {});

// ---- tables ----
{
  const game = load();
  assert.strictEqual(game.id, 'e');
  assert.strictEqual(game.perks.length, 8);
  assert.strictEqual(game.perks.map(p => p.id).join(), ['pluck', 'plunge', 'call', 'ladder', 'closer', 'double', 'deep', 'rail'].join());
  game.perks.forEach(p => assert.strictEqual(p.max, 1));
  pass('8 perks, max 1 each');
  const pars = [1, 2, 3, 4, 5, 6, 7, 8, 12].map(s => game.par(s));
  assert.deepStrictEqual(pars, [8.9, 8.8, 8.6, 8.7, 8.6, 8.5, 8.5, 8.5, 8.5]);
  pass('par table ' + pars.join(' '));
  const q = [];
  for (let s = 1; s <= 12; s++) q.push(Math.ceil(5 * game.par(s) * (0.6 + 0.06 * (s - 1)) - 1e-9));
  assert.deepStrictEqual(q, [27, 30, 31, 34, 37, 39, 41, 44, 46, 49, 51, 54]);
  pass('quota table ' + q.join(' '));
  const keys = game.tweaks.map(t => t.key + ':' + t.def).join(' ');
  assert.strictEqual(keys, 'gain:2 pullCentre:110 cancelR:40 liftLookbackMs:60 shaftLen:90 shaftHalf:12 pinR:12 splitBonus:3 shaftCost:3 bury:1 radius0:130 radiusStep:7 oldMul:1 flightMs:220');
  pass('tweak defaults');
}

// ---- layout ----
{
  const { game, c, S } = fresh(1);
  assert.ok(Math.abs(S.k - Math.min(475 / 340, Math.round(582 * 0.52) / 340)) < 1e-9);
  assert.ok(Math.abs(S.deckY - (6 + 340 * S.k + 8)) < 1e-9);
  c.W = 344; c.H = 882; run(game, c, 1);
  assert.ok(Math.abs(S.k - 344 / 340) < 1e-9 && S.W === 344);
  assert.ok(game.__draws() > 0);
  [1, 2, 3, 4, 5, 6, 9].forEach(s => { const f = fresh(s); assert.strictEqual(f.S.r, 130 - 7 * (Math.min(s, 6) - 1)); });
  pass('layout follows W/H every frame; radius 130..95');
}

// ---- clean centre pull ----
{
  const { game, c, S } = fresh(1);
  const sx = c.W * 0.7, sy = S.deckY + 10;
  game.down(sx, sy, c, 0);
  game.move(sx, sy + 55 * S.k, c, 50);
  game.move(sx, sy + 110 * S.k, c, 100);
  game.move(sx, sy + 110 * S.k, c, 300);
  game.up(sx, sy + 110 * S.k, c, 400);
  assert.ok(S.flight, 'flight starts');
  run(game, c, 20);
  assert.strictEqual(c.shots.length, 1);
  const s = c.shots[0];
  assert.strictEqual(s.id, 1); assert.strictEqual(s.pts, 10); assert.strictEqual(s.info.word, 'CLEAN');
  assert.strictEqual(s.info.miss, 'dead centre');
  assert.strictEqual(S.arrows.length, 1); assert.strictEqual(S.arrows[0].side, 1);
  assert.ok(S.ghost && S.ghost.pts === 10 && Math.abs(S.ghost.dy - 110) < 1e-9);
  assert.strictEqual(s.info.text, 'CLEAN ring 10 = 10 (dead centre)');
  pass('clean centre pull (dy=110, dx=0) scores 10: ' + s.info.text);
  const s2 = shootAt(game, c, 170 + 6, 170 + 4, -1); // lands on the pin: split
  assert.strictEqual(s2.info.word, 'SPLIT +3');
  const s3 = shootAt(game, c, 100, 230, -1);
  assert.ok(/low 60, left 70/.test(s3.info.miss), s3.info.miss);
  pass('miss text: ' + s3.info.text);
}

// ---- pin, shaft, dark pin, bury ----
{
  let { game, c, S } = fresh(1);
  S.arrows.push(arrow(170, 170, 1, true));
  let s = shootAt(game, c, 172, 168, 1);
  assert.strictEqual(s.pts, 13); assert.strictEqual(s.info.word, 'SPLIT +3');
  assert.strictEqual(S.arrows.length, 1); assert.strictEqual(S.arrows[0].live, false);
  pass('pin hit +3, no new arrow, pin goes dark');
  s = shootAt(game, c, 170, 170, 1);
  assert.strictEqual(s.pts, 7); assert.strictEqual(s.info.word, 'SHAFT -3');
  pass('dark pin hit -3');

  ({ game, c, S } = fresh(1));
  S.arrows.push(arrow(170, 170, 1, true));
  const px = 170 + Math.cos(Math.PI / 9) * 50, py = 170 + Math.sin(Math.PI / 9) * 50 + 5;
  const ring = ringScore(Math.hypot(px - 170, py - 170), 130);
  s = shootAt(game, c, px, py, 1);
  assert.strictEqual(s.info.word, 'SHAFT -3'); assert.strictEqual(s.pts, ring - 3);
  assert.strictEqual(S.arrows.length, 2);
  const na = S.arrows[1], e = { x: 170 + Math.cos(Math.PI / 9) * 90, y: 170 + Math.sin(Math.PI / 9) * 90 };
  // pushed just outside the shaft capsule
  const vx = e.x - 170, vy = e.y - 170, t = ((na.x - 170) * vx + (na.y - 170) * vy) / (vx * vx + vy * vy);
  const dd = Math.hypot(na.x - 170 - t * vx, na.y - 170 - t * vy);
  assert.ok(dd > 12 && dd < 13.5, 'pushed out ' + dd);
  pass('shaft hit -3 (ring ' + ring + ' -> ' + s.pts + '), arrow pushed out to ' + dd.toFixed(1));

  ({ game, c, S } = fresh(1));
  S.arrows.push(arrow(200, 180, 1, true));
  s = shootAt(game, c, 150, 173, 1);
  assert.strictEqual(s.info.word, 'CLEAN');
  assert.strictEqual(S.arrows[0].live, false, 'buried');
  pass('bury darkens a live pin under the new shaft');
  ({ game, c, S } = fresh(1, { tw: { bury: 0 } }));
  S.arrows.push(arrow(200, 180, 1, true));
  shootAt(game, c, 150, 173, 1);
  assert.strictEqual(S.arrows[0].live, true);
  pass('bury 0 leaves it live');
}

// ---- perks ----
{
  let { game, c, S } = fresh(1, { perks: { call: 1, closer: 1 }, arrows: 1 });
  let p = scr(S, 170, 170);
  game.down(p.x, p.y, c, 0); game.up(p.x, p.y, c, 50);
  assert.strictEqual(S.call, 10); assert.strictEqual(c.fires, 0);
  let s = shootAt(game, c, 170, 170, 1);
  assert.strictEqual(s.pts, 15, 'call + closer capped at x1.5'); assert.strictEqual(S.call, null);
  assert.ok(/call 10 x1\.5/.test(s.info.text) && /closer x1\.5/.test(s.info.text), s.info.text);
  pass('Call + Closer cap x1.5: ' + s.info.text);

  ({ game, c, S } = fresh(1, { perks: { call: 1 } }));
  p = scr(S, 170, 170); game.down(p.x, p.y, c, 0); game.up(p.x, p.y, c, 50);
  s = shootAt(game, c, 170, 170 + 26, 1); // ring 8
  assert.strictEqual(s.info.ring, 8); assert.strictEqual(s.pts, 4);
  pass('missed call x0.5: ' + s.info.text);
  p = scr(S, 170, 170 + 60); game.down(p.x, p.y, c, 0); game.up(p.x, p.y, c, 50); // ring 6
  assert.strictEqual(S.call, null); assert.strictEqual(S.hint, 'Call ring 7 to 10');
  pass('call outside 7-10 refused with hint');

  ({ game, c, S } = fresh(1, { perks: { ladder: 1 } }));
  shootAt(game, c, 170, 230, 1);           // ring 5
  s = shootAt(game, c, 120, 170, -1);       // ring 7
  assert.strictEqual(s.pts, 7 + 3);
  pass('Ladder +3');

  ({ game, c, S } = fresh(1, { perks: { deep: 1, double: 1 } }));
  S.arrows.push(arrow(170, 170, 1, true));
  s = shootAt(game, c, 170, 170, 1);
  assert.strictEqual(s.pts, 16); assert.strictEqual(S.arrows[0].live, true);
  s = shootAt(game, c, 170, 170, 1);
  assert.strictEqual(s.pts, 16); assert.strictEqual(S.arrows[0].live, false);
  pass('Deep Split +6, Double Pin takes 2 splits');

  ({ game, c, S } = fresh(1, { perks: { rail: 1 } }));
  S.arrows.push(arrow(150, 150, 1, false, { noShaft: true }));
  s = shootAt(game, c, 150, 150, 1);
  const rg = s.info.ring;
  assert.strictEqual(s.pts, rg);
  s = shootAt(game, c, 150, 150, 1);
  assert.ok(s.info.word === 'SHAFT -3' && s.pts === Math.max(0, s.info.ring - 3));
  pass('Rail full ring once a stage');

  ({ game, c, S } = fresh(1, { perks: { pluck: 1 } }));
  S.arrows.push(arrow(170, 170, 1, true));
  p = scr(S, 170 + 30, 170 + 14); game.down(p.x, p.y, c, 0); game.up(p.x, p.y, c, 50);
  assert.strictEqual(S.arrows.length, 0); assert.ok(S.used.pluck); assert.strictEqual(c.fires, 0);
  pass('Pluck removes a tapped arrow (shaft tap), no arrow used');

  ({ game, c, S } = fresh(1, { perks: { plunge: 1 } }));
  const sx = c.W * 0.7, sy = S.deckY + 10;
  game.down(sx, sy, c, 0); game.move(sx, sy + 110 * S.k, c, 50);
  run(game, c, 30); assert.ok(!S.touch.plungeArmed && S.touch.plungeT > 0.3 && S.touch.plungeT < 0.7);
  run(game, c, 35); assert.ok(S.touch.plungeArmed);
  game.up(sx, sy + 110 * S.k, c, 2000); run(game, c, 20);
  assert.ok(S.arrows[0].noShaft && S.used.plunge);
  pass('Plunge: 1 s still hold arms, arrow leaves no shaft');
}

// ---- input edge cases ----
{
  let { game, c, S } = fresh(1);
  // lookback: at 1140 the finger is on the centre pull, at 1170 it jerks; lift at 1200 uses the 1140 sample
  const sx = c.W * 0.7, sy = S.deckY + 10;
  game.down(sx, sy, c, 1000);
  game.move(sx, sy + 110 * S.k, c, 1100);
  game.move(sx, sy + 110 * S.k, c, 1140);
  game.move(sx + 30 * S.k, sy + 150 * S.k, c, 1170);
  game.up(sx + 30 * S.k, sy + 150 * S.k, c, 1200);
  run(game, c, 20);
  assert.strictEqual(c.shots[0].pts, 10);
  pass('lookback picks the 60 ms-old sample');

  ({ game, c, S } = fresh(1));
  game.down(sx, sy, c, 0); game.move(sx, sy + 30 * S.k, c, 50);
  assert.ok(S.touch.cancel);
  game.up(sx, sy + 30 * S.k, c, 300); run(game, c, 20);
  assert.strictEqual(c.fires, 0); assert.strictEqual(c.shots.length, 0);
  pass('cancel (L<40) uses no arrow');

  game.down(sx, sy, c, 0); game.move(sx, sy + 110 * S.k, c, 50);
  game.cancel(c);
  assert.strictEqual(S.touch, null);
  game.up(sx, sy + 110 * S.k, c, 300); run(game, c, 20);
  assert.strictEqual(c.fires, 0);
  pass('game.cancel mid-pull uses no arrow');

  const f = scr(S, 170, 300);
  game.down(f.x, f.y, c, 0); game.move(f.x, f.y + 200, c, 50); game.up(f.x, f.y + 200, c, 300); run(game, c, 20);
  assert.strictEqual(c.fires, 0);
  pass('field tap never fires (hint: ' + S.hint + ')');

  c.paused = true;
  game.down(sx, sy, c, 0); assert.strictEqual(S.touch, null);
  c.paused = false;
  game.down(sx, sy, c, 0); game.move(sx, sy + 110 * S.k, c, 50); c.paused = true; run(game, c, 1);
  assert.strictEqual(S.touch, null); c.paused = false;
  pass('paused: no pull starts, an open pull is dropped');

  ({ game, c, S } = fresh(1, { arrows: 0 }));
  game.down(sx, sy, c, 0); assert.strictEqual(S.touch, null);
  pass('no arrows: no pull');

  ({ game, c, S } = fresh(3, { lab: true, arrows: 99 }));
  for (let i = 0; i < 8; i++) game.__bot(c, 0.8);
  assert.strictEqual(c.shots.length, 8); assert.ok(c.shots.every(s => typeof s.info.text === 'string'));
  pass('lab: endless arrows, text "' + c.shots[0].info.text + '"');

  ({ game, c, S } = fresh(1));
  assert.ok(game.__debugAim(c) && S.touch && !S.touch.cancel);
  assert.ok(game.__debugFlight(c) && S.flight && S.flight.t > 0);
  run(game, c, 20); assert.strictEqual(c.shots.length, 1);
  pass('__debugAim / __debugFlight');
}

// ---- boards ----
{
  const a = fresh(6, {}, 1234).S.arrows, b = fresh(6, {}, 1234).S.arrows, d = fresh(6, {}, 99).S.arrows;
  assert.strictEqual(JSON.stringify(a), JSON.stringify(b));
  assert.notStrictEqual(JSON.stringify(a), JSON.stringify(d));
  assert.strictEqual(a.length, 3);
  assert.ok(ringScore(Math.hypot(a[0].x - 170, a[0].y - 170), 95) === 10, 'first old arrow in the gold');
  for (let s = 1; s <= 10; s++) {
    for (let seed = 1; seed <= 30; seed++) {
      const A = fresh(s, {}, seed).S.arrows, R = 130 - 7 * (Math.min(s, 6) - 1);
      assert.strictEqual(A.length, [0, 0, 2, 2, 3, 3][Math.min(s, 6) - 1], 's' + s + ' seed ' + seed);
      A.forEach((x, i) => {
        assert.ok(x.old && x.live && Math.hypot(x.x - 170, x.y - 170) <= 0.8 * R + 1e-9);
        A.forEach((y, j) => { if (i < j) assert.ok(Math.hypot(x.x - y.x, x.y - y.y) >= 28); });
      });
    }
  }
  assert.strictEqual(fresh(6, { tw: { oldMul: 2 } }, 5).S.arrows.length, 6);
  pass('same seed same board; old arrow counts 0 0 2 2 3 3, spacing, gold on s6');
}

// ---- bot: one shot per fire, mean per arrow ----
{
  const means = {};
  [1, 3, 6, 10].forEach(st => {
    let sum = 0, n = 0;
    for (let seed = 1; seed <= 60; seed++) {
      const game = load(), c = mkctx(game, st, seed, { arrows: 5 });
      game.stage(c);
      for (let i = 0; i < 5; i++) {
        const f0 = c.fires;
        let frames = 0;
        const fr = game.frame;
        game.frame = (dt, cc) => { frames++; fr(dt, cc); };
        game.__bot(c, 0.8);
        game.frame = fr;
        assert.strictEqual(c.fires, f0 + 1, 'one fire');
        assert.strictEqual(c.shots.length, c.fires, 'one shot per fire');
        assert.ok(frames <= 330, 'frames ' + frames);
      }
      assert.strictEqual(new Set(c.shots.map(s => s.id)).size, 5);
      c.shots.forEach(s => { sum += s.pts; n++; });
    }
    means[st] = sum / n;
  });
  pass('stages 1,3,6,10: one shot per fire within 330 frames');
  const load0 = load();
  const r1 = means[1] / load0.par(1);
  console.log('  careful bot mean/arrow: s1 ' + means[1].toFixed(2) + ' s3 ' + means[3].toFixed(2) + ' s6 ' + means[6].toFixed(2) + ' s10 ' + means[10].toFixed(2) + ' (s1/par ' + r1.toFixed(2) + ')');
  assert.ok(r1 >= 0.8 && r1 <= 1.2, 'bot s1 ratio ' + r1);
  pass('careful bot stage 1 mean within 0.8-1.2 of par');
}

assert.ok(!/Math\.random/.test(src));
pass('no Math.random in source');
console.log('ALL PASS');

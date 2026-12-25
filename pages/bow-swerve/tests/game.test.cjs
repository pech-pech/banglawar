// node tests/game.test.cjs : game rules in a vm with a fake core + ctx (real sw-stroke / sw-layout when present).
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const JS = path.join(__dirname, '..', 'js');

const STUB_STROKE = `BOW.SW_stroke = (function () {
  function an(p, o, min) { var a = p[0], b = p[p.length - 1], dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy);
    return { ok: L >= min, why: L >= min ? null : 'short', start: a, end: b, dx: dx, dy: dy, L: L, lockIndex: 0,
      n: { x: -dy / (L || 1), y: dx / (L || 1) }, bellyRaw: 0, bellyNet: 0, bellyUsed: 0 }; }
  return { read: function (p, o) { return an(p, o, o.cancelPx); }, live: function (p, o) { return an(p, o, 8); },
    calibrate: function () { return 0; }, synth: function (r, o) { var out = [];
      for (var i = 0; i < 20; i++) out.push({ x: o.start.x + o.dir.x * o.L * i / 19, y: o.start.y + o.dir.y * o.L * i / 19, t: (o.t0 || 0) + i * 30 });
      return out; } }; })();`;
const STUB_LAYOUT = `BOW.SW_layout = { FW: 344, BOW: { x: 172, y: 440 }, SQ: 0.85, BONUS: 3, OPTS: [0],
  build: function (s) { return { stage: s, R: 60, stumps: [], targets: [{ id: 0, x: 172, y: 220, R: 60, mark: null, clean: [0] }] }; },
  path: function (l) { var o = []; for (var i = 0; i < 90; i++) o.push({ x: 172 + (l.x - 172) * i / 89, y: 440 + (l.y - 440) * i / 89 }); return o; },
  fly: function (lay, l, Bf) { var t = lay.targets[0], d = Math.hypot(l.x - t.x, (l.y - t.y) / 0.85) / 60;
    return { path: this.path(l, Bf), stump: null, stuckAt: null, tid: d <= 1 ? 0 : null, ring: d <= 1 ? Math.max(1, 10 - Math.floor(d * 10)) : 0, tight: false, passed: 0 }; },
  missText: function () { return 'miss'; }, par: function (s) { return [8.3, 6.8, 6.7, 6.9, 6.9, 6.7][Math.min(s, 6) - 1]; } };`;

const REAL = { 'sw-stroke.js': STUB_STROKE, 'sw-layout.js': STUB_LAYOUT };
let stubbed = false;

const PRELUDE = `Math.random = function () { throw new Error('Math.random used'); };
var window = this; var BOW = window.BOW = {};
BOW.mulberry32 = function (seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a;
  t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
var SAVE = {}; BOW.save = { get: function () { return Object.assign({}, SAVE); }, set: function (o) { Object.assign(SAVE, o); return SAVE; } };
BOW.registerGame = function (g) { BOW.game = g; };`;

function load() {
  const sb = {};
  vm.createContext(sb);
  vm.runInContext(PRELUDE, sb);
  for (const f of Object.keys(REAL)) {
    const p = path.join(JS, f);
    if (fs.existsSync(p)) vm.runInContext(fs.readFileSync(p, 'utf8'), sb, { filename: p });
    else { stubbed = true; vm.runInContext(REAL[f], sb); }
  }
  const p = path.join(JS, 'game-swerve.js');
  vm.runInContext(fs.readFileSync(p, 'utf8'), sb, { filename: p });
  return sb;
}

function makeCtx(sb, o) {
  o = o || {};
  const game = sb.BOW.game;
  const tweaks = {};
  game.tweaks.forEach((t) => { tweaks[t.key] = t.def; });
  Object.assign(tweaks, o.tw || {});
  const ctx = {
    seed: o.seed || 1, stage: o.stage || 1, lab: !!o.lab, paused: false, W: o.W || 344, H: o.H || 826, g: {},
    arrows: o.arrows || 5, perks: o.perks || {}, shots: [], fired: [], refunds: 0, total: 0, next: 0,
    tw: (k) => tweaks[k], perk(id) { return this.perks[id] || 0; }, tweaks,
    fire() { if (this.arrows <= 0) return 0; this.arrows = this.lab ? this.arrows : this.arrows - 1; const id = ++this.next; this.fired.push(id); return id; },
    shot(id, pts, info) { assert(this.fired.includes(id), 'unknown id'); assert(!this.shots.some((s) => s.id === id), 'repeat id');
      assert(pts >= 0 && Number.isInteger(pts), 'points ' + pts); this.shots.push({ id, pts, info }); this.total += pts; },
    refund(n) { this.arrows += n; this.refunds += n; }
  };
  ctx.rng = sb.BOW.mulberry32((ctx.seed * 1000003 + ctx.stage * 977) >>> 0);
  return ctx;
}

function start(o, sbx) {
  const sb = sbx || load();
  if (!(o && o.noCalib)) sb.SAVE.calib = 0;
  const ctx = makeCtx(sb, o);
  const game = sb.BOW.game;
  game.stage(ctx);
  return { sb, ctx, game };
}
function land(game, ctx) { for (let i = 0; i < 200 && game.S.flight; i++) game.frame(0.05, ctx); assert(!game.S.flight, 'flight ends'); }
function play(game, ctx, pts) {
  game.down(pts[0].x, pts[0].y, ctx, pts[0].t);
  pts.slice(1, -1).forEach((p) => game.move(p.x, p.y, ctx, p.t));
  const l = pts[pts.length - 1];
  game.up(l.x, l.y, ctx, l.t);
}
function straightPts(x, y, dx, dy) { const out = []; for (let i = 0; i <= 20; i++) out.push({ x: x + dx * i / 20, y: y + dy * i / 20, t: i * 20 }); out.push({ x: x + dx, y: y + dy, t: 600 }); return out; }
// finger stroke that lands on field point p, bowed `bow` px toward +x on screen
function aimPts(game, ctx, p, bow) {
  const sx = 172, sy = game.S.deck.y0 + 10, gain = ctx.tw('gain');
  const dx = -(p.x - 172) / gain, dy = -(p.y - 440) / gain, out = [];
  for (let i = 0; i <= 40; i++) { const u = i / 40; out.push({ x: sx + dx * u + (bow || 0) * Math.sin(Math.PI * u), y: sy + dy * u, t: i * 15 }); }
  out.push({ x: sx + dx, y: sy + dy, t: 700 });
  return out;
}

let n = 0;
function test(name, fn) { fn(); n++; console.log('ok', name); }

test('shape of the game object', () => {
  const { sb } = start();
  const g = sb.BOW.game;
  assert.strictEqual(g.id, 'bow-swerve'); assert.strictEqual(g.perks.length, 8); assert.strictEqual(g.tweaks.length, 12);
  assert.strictEqual(g.par(1), 8.3); assert.strictEqual(g.par(9), 6.7);
  const src = fs.readFileSync(path.join(JS, 'game-swerve.js'), 'utf8');
  assert(!/Math\.random/.test(src));
});

test('stages 1,3,6: exactly one shot per fire', () => {
  for (const stage of [1, 3, 6]) {
    const { game, ctx } = start({ stage, arrows: 5, seed: 3 });
    for (let i = 0; i < 5; i++) { assert(game.__bot(ctx, { se: 4, sb: 4 })); assert.strictEqual(ctx.shots.length, i); land(game, ctx); assert.strictEqual(ctx.shots.length, i + 1); }
    assert.strictEqual(ctx.fired.length, 5);
    assert.strictEqual(game.__bot(ctx, {}), false); // out of arrows: fire() gives 0
    land(game, ctx); assert.strictEqual(ctx.shots.length, 5);
    const i = ctx.shots[0].info;
    for (const k of ['ring', 'val', 'tid', 'Bf', 'belly', 'raw', 'L', 'land', 'stump', 'tight', 'miss', 'call', 'line']) assert(k in i, k);
  }
});

test('cancel inside 40 px, pointercancel and pause spend nothing', () => {
  const { game, ctx } = start();
  const y = game.S.deck.y0 + 30;
  play(game, ctx, straightPts(170, y, 0, 30));
  assert.strictEqual(ctx.fired.length, 0); assert.strictEqual(game.S.msg, 'Too short');
  game.frame(2, ctx); assert.strictEqual(game.S.msg, null);
  play(game, ctx, straightPts(170, y, 0, 5)); assert.strictEqual(game.S.msg, null);
  game.down(170, y, ctx, 0); game.move(170, y + 120, ctx, 100); game.cancel(ctx); game.up(170, y + 120, ctx, 300);
  assert.strictEqual(ctx.fired.length, 0); assert.strictEqual(game.S.aim, null);
  game.down(170, y, ctx, 0); game.move(170, y + 120, ctx, 100); ctx.paused = true; game.frame(0.02, ctx); ctx.paused = false; game.up(170, y + 120, ctx, 300);
  assert.strictEqual(ctx.fired.length, 0);
  play(game, ctx, straightPts(170, 40, 0, 120)); assert.strictEqual(ctx.fired.length, 0, 'outside the deck');
});

test('aim preview, ghost, score badge, bend side follows the screen side', () => {
  const { game, ctx } = start();
  const t = game.S.layout.targets[0];
  const pts = aimPts(game, ctx, t, 30);
  game.down(pts[0].x, pts[0].y, ctx, 0);
  assert.strictEqual(game.S.ghost, null);
  pts.slice(1).forEach((p) => game.move(p.x, p.y, ctx, p.t));
  assert(game.S.aim.preview.length > 10 && game.S.aim.preview.length < 30);
  assert(!game.S.aim.cancel);
  game.up(pts[41].x, pts[41].y, ctx, pts[41].t);
  if (!stubbed) {
    const mid = game.S.flight.path[45];
    assert(mid.x - 172 > (t.x - 172) / 2 + 20, 'bow right -> arrow bends right');
    land(game, ctx);
    assert(ctx.shots[0].info.Bf > 30);
    game.down(100, game.S.deck.y0 + 20, ctx, 0);
    assert(game.S.ghost && game.S.ghost.pts[0].x === 100);
    assert.strictEqual(game.S.scoreBadge.text, String(ctx.shots[0].info.val));
    const end = game.S.ghost.pts[game.S.ghost.pts.length - 1], tick = game.S.ghost.tick;
    const d = Math.hypot(end.x - tick.x, end.y - tick.y); assert(d > 17 && d <= 20.01, 'tick ' + d);
    game.cancel(ctx);
    ctx.tweaks.bendFlip = 1;
    play(game, ctx, aimPts(game, ctx, t, 30));
    assert(game.S.flight.path[45].x < 172 + (t.x - 172) / 2);
  }
});

test('warm-up calibration: 3 strokes fire nothing, short ones not counted, then saved', () => {
  const { sb, game, ctx } = start({ noCalib: true });
  assert.strictEqual(game.S.calib.n, 0); assert.strictEqual(game.S.calib.msg, 'Pull straight down');
  const y = game.S.deck.y0 + 20;
  play(game, ctx, straightPts(170, y, 0, 20)); assert.strictEqual(game.S.calib.n, 0);
  for (let i = 0; i < 3; i++) play(game, ctx, aimPts(game, ctx, { x: 172, y: 180 }, 10));
  assert.strictEqual(game.S.calib, null); assert.strictEqual(ctx.fired.length, 0); assert.strictEqual(ctx.arrows, 5);
  assert.strictEqual(typeof sb.SAVE.calib, 'number');
  if (!stubbed) assert(Math.abs(sb.SAVE.calib) > 3);
  game.recalibrate(); assert.strictEqual(game.S.calib.n, 0);
  game.stage(ctx); assert(game.S.calib, 'recalibrate survives a new stage until done');
});

test('ghost thumb before stage 2: once a run, tap skips, never shoots, not in lab', () => {
  const sb = load();
  const a = start({ stage: 2 }, sb);
  a.game.frame(0.1, a.ctx); assert(a.game.S.tutor); assert.strictEqual(a.game.S.tutor.msg, 'Bow your pull: the arrow bends');
  const d = a.game.S.deck; assert(a.game.S.tutor.pts.every((p) => p.x >= d.x0 && p.x <= d.x1 && p.y >= d.y0 && p.y <= d.y1));
  a.game.down(170, d.y0 + 20, a.ctx, 0); assert.strictEqual(a.game.S.tutor, null); a.game.up(170, d.y0 + 150, a.ctx, 200);
  assert.strictEqual(a.ctx.fired.length, 0);
  a.game.stage(a.ctx); a.game.frame(0.1, a.ctx); assert.strictEqual(a.game.S.tutor, null);
  const b = start({ stage: 2 }, sb);
  b.game.frame(0.1, b.ctx); assert(b.game.S.tutor); for (let i = 0; i < 25; i++) b.game.frame(0.1, b.ctx); assert.strictEqual(b.game.S.tutor, null);
  const c = start({ stage: 2, lab: true }, sb);
  c.game.frame(0.1, c.ctx); assert.strictEqual(c.game.S.tutor, null);
});

test('best 2 per target: delta sums equal slot totals', () => {
  for (const stage of [2, 3, 4, 5, 6, 8]) {
    const { game, ctx } = start({ stage, arrows: 12, seed: 11 });
    for (let i = 0; i < 12; i++) { assert(game.__bot(ctx, { se: 6, sb: 6 })); land(game, ctx); }
    const slots = Object.values(game.S.slots).reduce((s, a) => s + (a[0] || 0) + (a[1] || 0), 0);
    assert.strictEqual(ctx.total, slots);
    assert(game.S.showSlots);
    const vals = {}; ctx.shots.forEach((s) => { if (s.info.tid !== null) (vals[s.info.tid] = vals[s.info.tid] || []).push(s.info.val); });
    const want = Object.values(vals).reduce((s, v) => s + v.sort((x, y) => y - x).slice(0, 2).reduce((p, q) => p + q, 0), 0);
    assert.strictEqual(ctx.total, want);
  }
});

test('perks: ladder, tight group, call shot, closer, gold, cap, bodkin, echo, chips', () => {
  const P = { x: 0, y: 0 };
  function shoot(o, offs, before) {
    const r = start(o), t = r.game.S.layout.targets[0]; P.x = t.x; P.y = t.y;
    offs.forEach((dy, i) => { if (before) before(r, i); play(r.game, r.ctx, aimPts(r.game, r.ctx, { x: t.x, y: t.y + dy * t.R * 0.85 })); land(r.game, r.ctx); });
    return r;
  }
  const vals = (r) => r.ctx.shots.map((s) => s.info.val);
  assert.deepStrictEqual(vals(shoot({}, [0.55, 0.05])), [5, 10]);
  assert.deepStrictEqual(vals(shoot({ perks: { ladder: 1 } }, [0.55, 0.05, 0.05])), [5, 13, 10]);
  assert.deepStrictEqual(vals(shoot({ perks: { tight: 1 } }, [0.55, 0.55, 0.05])), [5, 9, 10]);
  const chip = (ring) => (r) => { const c = r.game.S.callChips.rects[ring - 7]; r.game.down(c.x + 28, c.y + 28, r.ctx, 0); assert.strictEqual(r.game.S.callChips.sel, ring); };
  let r = shoot({ perks: { call: 1 } }, [0.05, 0.55], (x) => chip(9)(x));
  assert.deepStrictEqual(vals(r), [15, 3]); assert.strictEqual(r.game.S.callChips.sel, null);
  assert.strictEqual(r.ctx.shots[0].info.call, 9);
  const rc = r.game.S.callChips.rects; assert(rc.length === 4 && rc[0].w === 56 && rc[0].h === 56 && rc[0].x >= 0 && rc[3].x + 56 <= 344);
  assert(r.game.S.deck.y1 <= rc[0].y);
  r = shoot({ perks: { call: 1 } }, [], null); chip(8)(r); chip(8); r.game.down(rc[1].x + 5, rc[1].y + 5, r.ctx, 0); assert.strictEqual(r.game.S.callChips.sel, null);
  assert.deepStrictEqual(vals(shoot({ arrows: 2, perks: { closer: 1 } }, [0.55, 0.55])), [5, 8]);
  assert.deepStrictEqual(vals(shoot({ arrows: 1, perks: { closer: 1, call: 1 } }, [0.05], chip(7))), [15]); // capped at x1.5
  r = shoot({ arrows: 1, perks: { gold: 1, closer: 1 } }, [0, 0]);
  assert.strictEqual(r.ctx.refunds, 1); assert.deepStrictEqual(vals(r), [10, 15]);
  r = shoot({ perks: { echo: 1 } }, [0]); assert(r.game.S.echo.length > 50);
  assert.strictEqual(shoot({}, [0]).game.S.echo, null);
  if (!stubbed) {
    const hit = (perks) => {
      const q = start({ stage: 2, perks, seed: 5 }); q.game.frame(3, q.ctx); q.game.frame(3, q.ctx);
      const s = q.game.S.layout.stumps[0]; // post sits on the line to its target
      const t = q.game.S.layout.targets[s.tid];
      play(q.game, q.ctx, aimPts(q.game, q.ctx, t)); land(q.game, q.ctx);
      return q;
    };
    const no = hit({}); assert(no.ctx.shots[0].info.stump && no.ctx.shots[0].pts === 0 && no.game.S.stuck.length === 1);
    assert(/bend/.test(no.game.S.msg), no.game.S.msg);
    const yes = hit({ bodkin: 1 }); assert(!yes.ctx.shots[0].info.stump && yes.ctx.shots[0].pts >= 8);
    const t = yes.game.S.layout.targets[yes.game.S.layout.stumps[0].tid];
    play(yes.game, yes.ctx, aimPts(yes.game, yes.ctx, t)); land(yes.game, yes.ctx); assert(yes.ctx.shots[1].info.stump, 'once a stage');
  }
});

test('lab: line per shot, always a message, labReset clears the board only', () => {
  const { game, ctx } = start({ stage: 3, lab: true, arrows: 1, seed: 2 });
  for (let i = 0; i < 4; i++) { assert(game.__bot(ctx, { se: 1, sb: 1 })); land(game, ctx); assert(game.S.msg); assert(/^S3 T[12] ring \d+ · bend (straight|[LR] \d+) · \S/.test(game.S.labLine), game.S.labLine); assert.strictEqual(game.S.labLine, ctx.shots[i].info.line); }
  assert(game.S.holes.length + game.S.stuck.length === 4);
  const layout = game.S.layout;
  game.labReset(ctx);
  assert(!game.S.holes.length && !game.S.stuck.length && game.S.layout === layout);
  assert(Object.values(game.S.slots).every((a) => a[0] === null && a[1] === null));
});

test('debug hooks, stop, draw call, small screen', () => {
  const { sb, game, ctx } = start({ noCalib: true });
  let draws = 0; sb.BOW.swDraw = () => { draws++; };
  assert(game.__debugAim(ctx)); assert(game.S.aim && game.S.aim.preview.length && !game.S.calib);
  game.frame(0.016, ctx); assert(draws === 1 && game.S.aim);
  assert(game.__debugFlight(ctx)); assert(game.S.flight.t > 0.3 && game.S.flight.t < 0.7);
  game.stop(ctx); assert.strictEqual(game.S.flight, null);
  assert.strictEqual(sb.SAVE.calib, undefined, 'debug hooks never save a calibration');
  const s = start({ W: 475, H: 582, stage: 6 });
  assert(s.game.S.k < 1 && s.game.S.deck.y1 - s.game.S.deck.y0 > 150);
});

test('same seed, same result', () => {
  const run = () => { const { game, ctx } = start({ stage: 4, seed: 42 }); for (let i = 0; i < 5; i++) { game.__bot(ctx, {}); land(game, ctx); } return JSON.stringify(ctx.shots); };
  assert.strictEqual(run(), run());
});

/* ---------- bot pass rates ---------- */
const SEEDS = +process.env.SEEDS || 100;
function quota(game, stage) { return Math.ceil(5 * game.par(stage) * (0.6 + 0.06 * (stage - 1)) - 1e-9); }
function rates(skill, stages) {
  const sb = load(); sb.SAVE.calib = 0;
  const game = sb.BOW.game, out = stages.map(() => ({ pass: 0, sum: 0 })), alive = [];
  for (let seed = 1; seed <= SEEDS; seed++) {
    let ok = true;
    stages.forEach((stage, i) => {
      const ctx = makeCtx(sb, { seed, stage, arrows: 5 });
      game.stage(ctx);
      for (let a = 0; a < 5; a++) { assert(game.__bot(ctx, skill)); land(game, ctx); }
      assert.strictEqual(ctx.shots.length, 5);
      out[i].sum += ctx.total;
      if (ctx.total >= quota(game, stage)) out[i].pass++; else ok = false;
    });
    alive.push(ok);
  }
  stages.forEach((s, i) => console.log('   s' + s + '  quota ' + quota(game, s) + '  mean ' + (out[i].sum / SEEDS).toFixed(1) + '  pass ' + Math.round(100 * out[i].pass / SEEDS) + '%'));
  return { pct: out.map((o) => 100 * o.pass / SEEDS), alive: alive.filter(Boolean).length / SEEDS * 100 };
}

if (!stubbed) {
  test('careful bot (se 4, sb 4) passes stages 1-4', () => {
    const r = rates({ se: 4, sb: 4 }, [1, 2, 3, 4, 5, 6]);
    r.pct.slice(0, 4).forEach((p, i) => assert(p >= 80, 'stage ' + (i + 1) + ' pass ' + p));
  });
  test('always-straight bot fails by stage 3 on most seeds', () => {
    const r = rates({ se: 4, sb: 4, straight: true }, [1, 2, 3]);
    console.log('   always straight: clears stages 1-3 on ' + r.alive.toFixed(0) + '% of seeds');
    assert(r.alive < 50);
  });
} else console.log('NOTE: sw-stroke.js / sw-layout.js missing: stubs used, bot pass rates skipped');

console.log(n + ' tests passed' + (stubbed ? ' (with stubs)' : ' (real sw-stroke + sw-layout)'));

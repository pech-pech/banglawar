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

function fakeG(rects, arcs) {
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
  const root = make();
  root.fillRect = function (x, y, w, h) { rects.push({ x, y, w, h, fill: root.fillStyle }); };
  root.arc = function (x, y, r) { arcs.push({ x, y, r }); };
  return root;
}

// ---- one fresh game + ctx ----
function setup(o) {
  o = o || {};
  const log = { pops: 0, popArgs: [], shots: [], fires: 0, games: [], refunds: 0, huds: [], canFire: 0, drawn: [], rects: [], arcs: [] };
  const BOW = {
    pal: { sky: '#BFE8FF', grass: '#7BD389', ground: '#5BB56B', sand: '#F6E7B4', wood: '#B9793F', ink: '#1F2A44',
      white: '#FFFFFF', ringGold: '#FFD23F', ringRed: '#EF4B4B', ringBlue: '#3FA7F5', ringBlack: '#2B2D42',
      ringWhite: '#FFFFFF', accent: '#FF7A00', bad: '#D7263D', good: '#1FA35C' },
    mulberry32, ringScore,
    drawTarget(g, x, y, r) { log.drawn.push({ x, y, r }); },
    drawArrow() {},
    pop(x, y, text, color) { log.pops++; log.popArgs.push({ x, y, text: String(text), color }); },
    registerGame(g) { log.games.push(g); }
  };
  const clock = { t: 1000 }; // ms; advances with each frame so time-based finger lookback works
  class FakeDate extends Date { static now() { return clock.t; } }
  const sandbox = { BOW, console, Date: FakeDate, matchMedia: () => ({ matches: false, addEventListener() {}, addListener() {} }),
    performance: { now: () => clock.t } };
  sandbox.window = sandbox; sandbox.self = sandbox;
  vm.createContext(sandbox);
  vm.runInContext('Math.random = function () { throw new Error("Math.random used"); };', sandbox);
  SCRIPT.runInContext(sandbox, { timeout: 2000 });
  const game = log.games[0];
  if (!game) throw new Error('registerGame was not called');
  const perks = Object.assign({}, o.perks);
  const tweaks = { arrows: 4, spareBonus: 15, twistEvery: 3, startStage: 1 };
  for (const t of game.tweaks) tweaks[t.key] = t.def;
  Object.assign(tweaks, o.tweaks);
  const rng = mulberry32(o.seed === undefined ? 1234 : o.seed);
  const ctx = {
    g: fakeG(log.rects, log.arcs), W: o.W || 344, H: o.H || 760, rng, stage: o.stage || 1, arrows: 999, paused: false,
    twist: o.twist || null,
    perk: id => perks[id] || 0,
    tw: k => tweaks[k],
    canFire() { log.canFire++; return ctx.arrows > 0 && !ctx.paused && game.left(ctx) > 0; },
    fire() { if (!ctx.canFire()) return false; ctx.arrows--; log.fires++; return true; },
    refund() { ctx.arrows++; log.refunds++; },
    hud() { log.huds.push(game.left(ctx)); },
    shot(points, info) { log.shots.push({ points, info, refundsBefore: log.refunds }); }
  };
  game.stage(ctx);
  const s = { game, ctx, log, clock, tweaks, perks };
  tick(s);
  return s;
}
function tick(s) {
  s.clock.t += 1000 / 60;
  s.log.drawn.length = 0; s.log.rects.length = 0; s.log.arcs.length = 0;
  s.game.frame(1 / 60, s.ctx);
}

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
  if (s.game.left(s.ctx) === 0) { s.game.stage(s.ctx); tick(s); }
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
  check('name / view / blurb<=70 / how[4]', !!G.name && G.view === 'Top-down' && typeof G.blurb === 'string' &&
    G.blurb.length <= 70 && Array.isArray(G.how) && G.how.length === 4,
    JSON.stringify({ name: G.name, view: G.view, blurbLen: G.blurb && G.blurb.length, how: G.how && G.how.length }));
  check('game.par is gone', G.par === undefined, typeof G.par);
  for (const m of ['left', 'total', 'stage', 'frame', 'down', 'move', 'up', 'cancel', 'stop']) check('game.' + m + ' is a function', typeof G[m] === 'function');

  const perkMax = { bounce: 2, twin: 1, wide: 1, bank: 1, head: 1, gold: 1 };
  const ids = (G.perks || []).map(p => p.id).sort().join();
  check('exactly 6 perks: bounce,twin,wide,bank,head,gold (long removed)', G.perks.length === 6 && ids === Object.keys(perkMax).sort().join(), ids);
  for (const p of G.perks) check('perk ' + p.id + ' name, desc<=48, max=' + perkMax[p.id],
    !!p.name && typeof p.desc === 'string' && p.desc.length <= 48 && p.max === perkMax[p.id],
    JSON.stringify({ name: p.name, descLen: p.desc && p.desc.length, max: p.max }));

  // key: [def, min, max, step|null]
  const want = { speed: [900, 400, 1600, 50], bounces: [2, 0, 5, null], flightLen: [2.2, 1, 4, 0.1],
    pullMin: [40, 10, 80, null], discR: [30, 16, 50, null], discCount: [3, 1, 8, null], blockerCount: [0, 0, 4, null], aimLen: [260, 80, 600, 20],
    bounceMult: [1, 0, 3, null], hitMult: [1, 0, 3, null],
    maxTargets: [8, 3, 10, null], minSize: [0.35, 0.3, 1, 0.05] };
  const keys = (G.tweaks || []).map(t => t.key);
  check('tweak keys are exactly the 12 specified, unique', keys.slice().sort().join() === Object.keys(want).sort().join(), keys.join());
  for (const t of G.tweaks) {
    check('tweak ' + t.key + ' def within min..max, label, step>0', t.def >= t.min && t.def <= t.max && !!t.label && t.step > 0,
      JSON.stringify(t));
    const w = want[t.key];
    if (w) check('tweak ' + t.key + ' def/min/max/step per spec',
      t.def === w[0] && (w[1] === null || t.min === w[1]) && (w[2] === null || t.max === w[2]) && (w[3] === null || Math.abs(t.step - w[3]) < 1e-9), JSON.stringify(t));
  }
  const tids = (G.twists || []).map(t => t.id).sort().join();
  check('twists are armor,bank,crown,short', tids === 'armor,bank,crown,short', tids);
  for (const t of G.twists || []) check('twist ' + t.id + ' name, desc<=60', !!t.name && typeof t.desc === 'string' && t.desc.length <= 60, JSON.stringify(t));
});

// ---- one shot per fire ----
const SIZES = [[344, 760], [475, 510]];
const MAXED = { bounce: 2, twin: 1, wide: 1, bank: 1, head: 1, gold: 1 };
for (const [W, H] of SIZES) for (const stage of [1, 3, 6, 10]) for (const [label, perks] of [['no perks', {}], ['all perks', MAXED]]) {
  const tag = `${W}x${H} stage ${stage} ${label}`;
  section(tag, () => {
    const s = setup({ W, H, stage, perks });
    const bad = [];
    [90, 55, 125, 20, 160, 90].forEach(deg => {
      if (s.game.left(s.ctx) === 0) return;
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
    check(tag + ': left in 0..total', s.game.left(s.ctx) >= 0 && s.game.left(s.ctx) <= s.game.total(s.ctx));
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

// ---- independent path tracer (contract rules; geometry only from what the game draws) ----
const INSET = 10, EDGE = 0.5;
const BEFORE_CHANGE_1 = ['4ebb8055','92e98fb0','19017e2f','4aac0ba8','54551762','6d9f46e6','2697cfeb']; // fingerprints of the pre-change layouts
function yard(s) {
  const x = INSET, y = INSET, w = s.ctx.W - 2 * INSET, h = s.ctx.H - 2 * INSET;
  return { x, y, w, h, r: x + w, b: y + h, bowX: x + w / 2, bowY: y + h * (1 - 0.18 / 2) }; // bow zone = bottom 18%
}
const same = (a, b) => Math.abs(a.x - b.x) < 0.01 && Math.abs(a.y - b.y) < 0.01;
function scene(s) { // standing targets and blockers in the last drawn frame
  const Y = yard(s), targets = [];
  for (const d of s.log.drawn) if (!targets.some(t => same(t, d))) targets.push({ x: d.x, y: d.y, r: d.r });
  const blocks = s.log.rects.filter(q => q.fill === '#B9793F' && !(q.x <= 0 && q.y <= 0) && q.x >= Y.x && q.y >= Y.y && q.x + q.w <= Y.r + 0.01 && q.y + q.h <= Y.b + 0.01);
  return { targets, blocks };
}
// Straight segments of one arrow: reflect off the four walls and blocker faces.
function tracePath(Y, blocks, angle, maxBounce, maxLen) {
  let x = Y.bowX, y = Y.bowY, vx = Math.cos(angle), vy = Math.sin(angle), used = 0, n = 0;
  const segs = [];
  while (used < maxLen - 1e-6 && segs.length < 64) {
    let t = Infinity, flipX = false, flipY = false;
    const offer = (d, axis) => {
      if (d < -1e-6 || d > t + 1e-6) return;
      if (d < t - 1e-6) { t = d; flipX = flipY = false; }
      if (axis === 'x') flipX = true; else flipY = true;
    };
    if (vx > 1e-9) offer((Y.r - x) / vx, 'x'); if (vx < -1e-9) offer((Y.x - x) / vx, 'x');
    if (vy > 1e-9) offer((Y.b - y) / vy, 'y'); if (vy < -1e-9) offer((Y.y - y) / vy, 'y');
    for (const b of blocks) {
      for (const fx of [b.x, b.x + b.w]) {
        if ((fx === b.x) !== (vx > 0) || Math.abs(vx) < 1e-9) continue;
        const d = (fx - x) / vx, cy = y + vy * d;
        if (d > 1e-6 && cy >= b.y - 1e-6 && cy <= b.y + b.h + 1e-6) offer(d, 'x');
      }
      for (const fy of [b.y, b.y + b.h]) {
        if ((fy === b.y) !== (vy > 0) || Math.abs(vy) < 1e-9) continue;
        const d = (fy - y) / vy, cx = x + vx * d;
        if (d > 1e-6 && cx >= b.x - 1e-6 && cx <= b.x + b.w + 1e-6) offer(d, 'y');
      }
    }
    t = Math.max(0, t);
    const len = Math.min(t, maxLen - used);
    segs.push({ x, y, vx, vy, len, s0: used, n });
    used += len; x += vx * len; y += vy * len;
    if (len < t || n >= maxBounce) break;
    if (flipX) vx = -vx;
    if (flipY) vy = -vy;
    n++;
  }
  return { segs, bounces: segs.length ? segs[segs.length - 1].n : 0 };
}
// Every pass of every arrow over every standing target, with the rings it may score (EDGE px tolerance).
function passesFor(s, sc, deg, twin) {
  const Y = yard(s), c = s.ctx, angle = -rad(deg);
  const angles = twin ? [angle, Math.PI - angle] : [angle];
  const maxLen = c.tw('flightLen') * Y.h * (1 + 0.3 * c.perk('bounce'));
  const k = 1 - 0.2 * c.perk('wide');
  const paths = angles.map(a => tracePath(Y, sc.blocks, a, c.tw('bounces') + c.perk('bounce'), maxLen));
  const passes = [];
  paths.forEach((p, arrow) => p.segs.forEach(g => sc.targets.forEach((t, i) => {
    const along = (t.x - g.x) * g.vx + (t.y - g.y) * g.vy;
    const near = Math.max(0, Math.min(g.len, along));
    const d = Math.hypot(g.x + g.vx * near - t.x, g.y + g.vy * near - t.y);
    const rings = [...new Set([d, d - EDGE, d + EDGE].map(v => ringScore(Math.max(0, v) * k, t.r)))];
    if (rings.every(v => v === 0)) return;
    const perp = Math.abs((t.x - g.x) * g.vy - (t.y - g.y) * g.vx);
    const half = Math.sqrt(Math.max(0, (t.r / k) * (t.r / k) - perp * perp));
    passes.push({ arrow, i, bounces: g.n, closest: g.s0 + near, exit: g.s0 + Math.max(0, Math.min(g.len, along + half)), rings });
  })));
  return { paths, passes };
}
// Play the passes in time order under one choice of rings and hit moment.
function resolve(s, sc, traced, rings, moment, crown) {
  const c = s.ctx, bm = c.tw('bounceMult') + (c.perk('bank') ? 1 : 0), hm = c.tw('hitMult'), base = c.perk('head') ? 2 : 1;
  const order = traced.passes.map((p, j) => ({ p, ring: rings[j] })).filter(e => e.ring > 0)
    .sort((a, b) => a.p[moment] - b.p[moment] || a.p.arrow - b.p.arrow);
  const standing = new Set(sc.targets.map((_, i) => i));
  const felled = traced.paths.map(() => 0), used = traced.paths.map(() => 0);
  const out = { points: 0, fell: [], rings: [], pts: [], blocked: 0, blockedTen: false };
  for (const { p, ring } of order) {
    if (!standing.has(p.i)) continue;
    const ok = !(c.twist === 'bank' && p.bounces < 1) && !(c.twist === 'armor' && ring < 5) &&
      !(c.twist === 'crown' && p.i === crown && standing.size > 1);
    if (!ok) { out.blocked++; if (ring === 10) out.blockedTen = true; continue; }
    const mult = base + bm * p.bounces + hm * felled[p.arrow];
    used[p.arrow] = Math.max(used[p.arrow], mult);
    out.points += ring * mult; out.pts.push(ring * mult); out.rings.push(ring); out.fell.push(p.i);
    standing.delete(p.i); felled[p.arrow]++;
  }
  out.multEnd = Math.max(...traced.paths.map((p, a) => base + bm * p.bounces + hm * felled[a]));
  out.multUsed = Math.max(base, ...used);
  out.bounces = traced.paths.map(p => p.bounces);
  return out;
}
function outcomes(s, sc, deg, crown, twin) {
  const traced = passesFor(s, sc, deg, twin);
  let choices = [[]];
  for (const p of traced.passes) {
    const opts = choices.length >= 256 ? [p.rings[0]] : p.rings;
    choices = choices.flatMap(c => opts.map(v => c.concat(v)));
  }
  const out = [];
  for (const rings of choices) for (const m of ['exit', 'closest']) out.push(resolve(s, sc, traced, rings, m, crown));
  return out; // out[0] is the nominal one
}
const sorted = a => a.slice().sort((x, y) => x - y).join();
function diff(e, got, twin) {
  const bad = [];
  if (got.points !== e.points) bad.push(`points game ${got.points} want ${e.points}`);
  if (sorted(got.fell) !== sorted(e.fell)) bad.push(`felled game [${sorted(got.fell)}] want [${sorted(e.fell)}]`);
  const i = got.info || {};
  if (i.hits !== e.fell.length) bad.push(`info.hits ${i.hits} want ${e.fell.length}`);
  const rg = i.rings || [];
  if (twin ? sorted(rg) !== sorted(e.rings) : rg.join() !== e.rings.join()) bad.push(`info.rings [${rg}] want [${e.rings}]`);
  if (i.blocked !== e.blocked) bad.push(`info.blocked ${i.blocked} want ${e.blocked}`);
  if (i.mult !== e.multEnd && i.mult !== e.multUsed) bad.push(`info.mult ${i.mult} want ${e.multEnd}`);
  if (!twin && i.bounces !== e.bounces[0]) bad.push(`info.bounces ${i.bounces} want ${e.bounces[0]}`);
  if (!!i.twin !== twin) bad.push(`info.twin ${i.twin} want ${twin}`);
  return bad;
}
function popTotal(pops) { // "8 x2 = 16" or "+8"
  let sum = 0, odd = [];
  for (const p of pops) {
    if (/blocked|arrow back/i.test(p.text)) continue;
    let m = p.text.match(/^\s*(\d+)\s*[x×]\s*(\d+)\s*=\s*\+?(\d+)\s*$/);
    if (m) { if (m[1] * m[2] !== +m[3]) odd.push(p.text); sum += +m[3]; continue; }
    m = p.text.match(/^\s*\+(\d+)\s*$/);
    if (m) sum += +m[1]; else odd.push(p.text);
  }
  return { sum, odd };
}

// Fire up to `n` arrows in one stage, half picked by the tracer to hit things, and compare each with the game.
function playStage(o, n, stat, errs) {
  const s = setup(o), rnd = mulberry32((o.seed * 7 + o.stage * 131 + o.W) >>> 0);
  s.log.rects.length = 0; run(s, 2);
  const first = scene(s), total = s.game.total(s.ctx), tag = `${o.W}x${o.H} st${o.stage} seed ${o.seed} ${o.twist || 'plain'}`;
  stat.stages++;
  if (first.targets.length !== total || s.game.left(s.ctx) !== total) errs.count.push(`${tag}: drawn ${first.targets.length} total ${total} left ${s.game.left(s.ctx)}`);
  let crowns = first.targets.map(t => t), gold = 0;
  for (let shotNo = 0; shotNo < n && s.game.left(s.ctx) > 0; shotNo++) {
    const sc = scene(s);
    const twinNow = !!s.ctx.perk('twin') && shotNo === 0; // first arrow of the stage only
    let deg = 4 + rnd() * 172;
    if (shotNo % 2 === 0 || shotNo > 6) { // greedy angle from the tracer
      let best = -1;
      for (let a = 3; a < 178; a += 2.3) {
        const e = resolve.apply(null, (() => { const t = passesFor(s, sc, a, twinNow); return [s, sc, t, t.passes.map(p => p.rings[0]), 'exit', -1]; })());
        const v = e.fell.length * 1000 + e.rings.filter(r => r === 10).length * (s.ctx.perk('gold') ? 5000 : 0) + e.blocked + rnd();
        if (v > best) { best = v; deg = a; }
      }
    }
    const before = { shots: s.log.shots.length, fires: s.log.fires, pops: s.log.popArgs.length, refunds: s.log.refunds, huds: s.log.huds.length, left: s.game.left(s.ctx) };
    drag(s, deg); run(s, 460);
    const at = `${tag} shot ${shotNo + 1} deg ${deg.toFixed(1)}`;
    if (s.log.fires !== before.fires + 1 || s.log.shots.length !== before.shots + 1) { errs.shot.push(`${at}: fires ${s.log.fires - before.fires} shots ${s.log.shots.length - before.shots}`); break; }
    const rec = s.log.shots[before.shots], after = scene(s);
    const moved = after.targets.filter(t => !sc.targets.some(u => same(t, u)));
    if (moved.length) errs.count.push(`${at}: ${moved.length} targets moved or returned`);
    const got = { points: rec.points, info: rec.info, fell: sc.targets.map((t, i) => after.targets.some(u => same(t, u)) ? -1 : i).filter(i => i >= 0) };
    const left = s.game.left(s.ctx);
    if (left !== before.left - got.fell.length || left !== after.targets.length || s.game.total(s.ctx) !== total)
      errs.count.push(`${at}: left ${left} was ${before.left} fell ${got.fell.length} drawn ${after.targets.length} total ${s.game.total(s.ctx)}/${total}`);
    if (got.fell.length && (s.log.huds.length === before.huds || s.log.huds[s.log.huds.length - 1] !== left))
      errs.hud.push(`${at}: hud calls ${s.log.huds.length - before.huds}, last saw ${s.log.huds[s.log.huds.length - 1]} left ${left}`);
    // crown is not exposed: keep every choice that explains all shots so far
    const twin = twinNow;
    let match = null, nominal = null;
    const cands = o.twist === 'crown' ? crowns : [null];
    const keep = [];
    for (const cr of cands) {
      const ci = cr ? sc.targets.findIndex(t => same(t, cr)) : -1;
      const list = outcomes(s, sc, deg, ci, twin);
      nominal = nominal || list[0];
      const hit = list.find(e => diff(e, got, twin).length === 0);
      if (hit) { match = match || hit; keep.push(cr); }
    }
    if (!match) errs.score.push(`${at}: ${diff(nominal, got, twin).join(', ')}`);
    else if (o.twist === 'crown') crowns = keep;
    const e = match || nominal;
    stat.shots++; stat.fell += got.fell.length; stat.blocked += e.blocked; stat.multi += e.fell.length > 1 ? 1 : 0;
    const pops = s.log.popArgs.slice(before.pops), pt = popTotal(pops);
    if (pt.sum !== got.points || pt.odd.length) errs.pop.push(`${at}: pops [${pops.map(p => p.text).join(' | ')}] points ${got.points}`);
    const nb = pops.filter(p => /blocked/i.test(p.text)).length;
    if (nb !== (rec.info && rec.info.blocked)) errs.pop.push(`${at}: ${nb} "blocked" pops, info.blocked ${rec.info && rec.info.blocked}`);
    // gold return
    const ref = s.log.refunds - before.refunds;
    const want = s.ctx.perk('gold') && !gold && e.rings.includes(10) ? 1 : 0;
    const either = s.ctx.perk('gold') && !gold && e.blockedTen;
    if (ref !== want && !(either && ref === 1)) errs.gold.push(`${at}: refunds ${ref} want ${want} (rings ${e.rings})`);
    if (ref && rec.refundsBefore !== s.log.refunds) errs.gold.push(`${at}: refund came after ctx.shot`);
    gold += ref; stat.refunds += ref;
    if (ref && shotNo === 0 && s.ctx.perk('twin')) stat.twinRefund = 1;
    if (shotNo > 0 && gold && s.ctx.perk('twin') && stat.twinRefund) stat.afterRefund++;
  }
  if (s.game.left(s.ctx) === 0) {
    stat.cleared++;
    const f = s.log.fires; drag(s, 90); run(s, 30);
    if (s.log.fires !== f) errs.shot.push(`${tag}: fired after stage cleared`);
  }
}

function ruleSet(label, combos) {
  section(label, () => {
    const stat = { stages: 0, shots: 0, fell: 0, blocked: 0, multi: 0, refunds: 0, cleared: 0, afterRefund: 0 };
    const errs = { shot: [], count: [], score: [], pop: [], hud: [], gold: [] };
    for (const o of combos) playStage(o, 12, stat, errs);
    const names = { shot: 'one shot per fire, none after clear', count: 'left/total and fallen stay fallen', score: 'felled targets, points and info match tracer',
      pop: 'pops add up', hud: 'ctx.hud on every fall', gold: 'refund rule' };
    for (const k in errs) check(`${label}: ${names[k]}`, errs[k].length === 0, errs[k].length + ' bad: ' + errs[k].slice(0, 3).join(' ;; '));
    console.log('INFO ' + label + ' ' + JSON.stringify(stat));
    check(label + ': coverage (arrows felled targets, some stage cleared)', stat.fell > 0 && stat.cleared > 0, JSON.stringify(stat));
    if (combos.some(o => ['bank', 'armor', 'crown'].includes(o.twist))) check(label + ': coverage (a blocked hit happened)', stat.blocked > 0);
    if (combos.some(o => o.perks && o.perks.gold && o.perks.twin)) check(label + ': coverage (arrows after a first-arrow refund checked as single)', stat.afterRefund > 0);
    if (combos.some(o => o.perks && o.perks.gold)) check(label + ': coverage (a refund happened)', stat.refunds > 0);
  });
}
function combos(extra, seeds) {
  const out = [];
  for (const [W, H] of SIZES) for (const stage of [1, 3, 6, 10]) for (const seed of seeds || [1, 2, 3, 99, 2024]) out.push(Object.assign({ W, H, stage, seed }, extra));
  return out;
}
ruleSet('plain', combos({}, [1, 2, 3, 4, 5, 6, 7, 99, 2024, 31337]));
for (const twist of ['bank', 'armor', 'crown', 'short']) ruleSet('twist ' + twist, combos({ twist }));
for (const perk of ['bounce', 'twin', 'wide', 'bank', 'head', 'gold'])
  ruleSet('perk ' + perk, combos({ perks: { [perk]: perk === 'bounce' ? 2 : 1 } }, [1, 2, 3]));
ruleSet('all perks', combos({ perks: MAXED }, [1, 2, 3]));
ruleSet('bounce 1', combos({ perks: { bounce: 1 } }, [1, 2]));
ruleSet('late stages', [12, 20].flatMap(stage => SIZES.flatMap(([W, H]) => [1, 2, 3, 99].map(seed => ({ W, H, stage, seed })))));
ruleSet('mult tweaks 0/3', combos({ tweaks: { bounceMult: 0, hitMult: 3 } }, [1, 2]).concat(combos({ tweaks: { bounceMult: 3, hitMult: 0 } }, [1, 2])));

// ---- two arrows in flight ----
section('two arrows in flight', () => {
  let used = 0; const bad = [];
  for (const [W, H] of SIZES) for (let seed = 1; seed <= 25; seed++) {
    const s = setup({ W, H, seed, tweaks: { speed: 400 } });
    run(s, 1);
    const sc = scene(s);
    let deg = null;
    for (let a = 5; a < 176 && deg === null; a += 3) {
      const e = outcomes(s, sc, a, -1, false)[0];
      if (e.fell.length >= 1 && e.fell.length < sc.targets.length) deg = a;
    }
    if (deg === null) continue;
    used++;
    const list = outcomes(s, sc, deg, -1, false);
    drag(s, deg); drag(s, deg); // second arrow ~0.15 s behind on the same path
    const early = s.log.shots.length;
    run(s, 800);
    const n = s.log.shots.length;
    const a = n === 2 ? s.log.shots[0].points : null, b = n === 2 ? s.log.shots[1].points : null;
    if (early !== 0 || s.log.fires !== 2 || n !== 2 || b !== 0 || !list.some(e => e.points === a && s.game.left(s.ctx) === sc.targets.length - e.fell.length))
      bad.push(`${W}x${H} seed ${seed} deg ${deg}: early ${early} fires ${s.log.fires} shots ${n} points ${a},${b} want ${list[0].points},0 left ${s.game.left(s.ctx)}`);
  }
  check('two in flight: two shots, trailing arrow scores no fallen target', used > 10 && bad.length === 0, used + ' cases; ' + bad.slice(0, 3).join(' ;; '));
});

// ---- layouts never overlap ----
section('overlap', () => {
  for (const [label, tweaks] of [['default tweaks', {}], ['discR 50 count 8 blockers 4', { discR: 50, discCount: 8, blockerCount: 4 }], ['maxTargets 10 minSize 1', { maxTargets: 10, minSize: 1 }]]) {
    const bad = [], count = [];
    let n = 0;
    for (const [W, H] of SIZES) for (const stage of [1, 3, 6, 7, 10, 12, 20, 30]) for (let seed = 1; seed <= 150; seed++) {
      const s = setup({ W, H, stage, seed, tweaks });
      const t = scene(s).targets; n++;
      if (t.length !== s.game.total(s.ctx) || t.length < 1) count.push(`${W}x${H} st${stage} seed ${seed}: drawn ${t.length} total ${s.game.total(s.ctx)}`);
      for (let i = 0; i < t.length; i++) for (let j = 0; j < i; j++) {
        const gap = Math.hypot(t[i].x - t[j].x, t[i].y - t[j].y) - t[i].r - t[j].r;
        if (gap < -0.01) bad.push(`${W}x${H} st${stage} seed ${seed}: overlap ${(-gap).toFixed(1)}px`);
      }
    }
    check(`no overlapping targets, ${label} (${n} layouts)`, bad.length === 0, bad.length + ' bad: ' + bad.slice(0, 3).join(' ;; '));
    check(`total matches drawn targets, ${label}`, count.length === 0, count.slice(0, 3).join(' ;; '));
  }
});

// ---- Change 1: twin, ramp, size floor, stages 1-7 unchanged ----
section('twin first arrow only', () => {
  const bad = [];
  for (const seed of [1, 2, 3, 99]) {
    const perks = { twin: 1 }, s = setup({ seed, stage: 6 });
    const twins = [];
    for (let stageNo = 0; stageNo < 2; stageNo++) {
      if (stageNo) { s.game.stage(s.ctx); tick(s); }
      for (let n = 0; n < 3 && s.game.left(s.ctx) > 0; n++) {
        // aim dots: draw the same held aim with and without the perk
        const x = s.ctx.W / 2, y = s.ctx.H * 0.6;
        s.ctx.perk = id => perks[id] || 0;
        s.game.down(x, y, s.ctx); s.game.move(x + 40, y + 100, s.ctx); run(s, 8);
        const withPerk = s.log.arcs.length;
        s.ctx.perk = () => 0; tick(s);
        const without = s.log.arcs.length;
        s.ctx.perk = id => perks[id] || 0;
        if (n === 0 ? !(withPerk > without) : withPerk !== without) bad.push(`seed ${seed} stage-run ${stageNo} arrow ${n + 1}: aim arcs ${withPerk} with twin, ${without} without`);
        s.game.cancel(s.ctx);
        const k = s.log.shots.length;
        drag(s, 40 + 37 * n); run(s, 600);
        const i = s.log.shots[k] && s.log.shots[k].info;
        if (!i || !!i.twin !== (n === 0)) bad.push(`seed ${seed} stage-run ${stageNo} arrow ${n + 1}: info.twin ${i && i.twin}`);
      }
    }
  }
  check('twin: mirror and aim mirror on the first arrow of each stage only', bad.length === 0, bad.length + ' bad: ' + bad.slice(0, 3).join(' ;; '));
});
section('ramp', () => {
  for (const [label, tweaks] of [['defaults', {}], ['maxTargets 10 minSize 0.3', { maxTargets: 10, minSize: 0.3 }], ['maxTargets 5 minSize 1', { maxTargets: 5, minSize: 1 }]]) {
    const badN = [], badR = [];
    for (const [W, H] of SIZES) for (const stage of [1, 2, 3, 5, 7, 9, 11, 12, 13, 15, 17, 20, 30]) {
      const s = setup({ W, H, stage, tweaks });
      const want = Math.min(s.tweaks.maxTargets, 3 + Math.floor((stage - 1) / 2));
      const t = scene(s).targets;
      if (s.game.total(s.ctx) !== want || t.length !== want) badN.push(`${W} st${stage}: total ${s.game.total(s.ctx)} drawn ${t.length} want ${want}`);
      const r = s.tweaks.discR * ((W - 20) / 324) * Math.max(s.tweaks.minSize, 1 - 0.04 * Math.min(stage - 1, 6) - 0.08 * Math.max(0, stage - 7));
      if (t.some(d => Math.abs(d.r - r) > 0.05)) badR.push(`${W} st${stage}: r ${t[0].r.toFixed(2)} want ${r.toFixed(2)}`);
    }
    check(`target count grows 1 per 2 stages to maxTargets, ${label}`, badN.length === 0, badN.slice(0, 4).join(' ;; '));
    check(`radius shrinks 4% then 8% a stage down to minSize, ${label}`, badR.length === 0, badR.slice(0, 4).join(' ;; '));
  }
});
function layoutPrint() { // targets and blockers of stages 1..7, as drawn
  return [1, 2, 3, 4, 5, 6, 7].map(stage => {
    let h = 2166136261;
    for (const [W, H] of SIZES) for (let seed = 1; seed <= 20; seed++) {
      const sc = scene(setup({ W, H, stage, seed }));
      const text = sc.targets.map(t => [t.x, t.y, t.r]).concat(sc.blocks.map(b => [b.x, b.y, b.w, b.h]))
        .map(a => a.map(v => v.toFixed(2)).join()).join(';');
      for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619) >>> 0;
    }
    return h.toString(16);
  });
}
section('stages 1-7 layouts', () => {
  const got = layoutPrint();
  const bad = got.map((h, i) => h === BEFORE_CHANGE_1[i] ? null : i + 1).filter(Boolean);
  check('stages 1..7: same layouts per seed as before Change 1', bad.length === 0, 'differ at stage ' + bad.join());
});

console.log(`\n${passes} passed, ${fails} failed`);
process.exit(fails ? 1 : 0);

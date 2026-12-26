// Run: node --test tests/rules.test.mjs   Parity with the 2D game, event order, layout, and play.js flow.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { createHash } from 'node:crypto';
import * as L from '../src/layout.js';
import * as R from '../src/rules.js';
import { createPlay } from '../src/play.js';

const old = (f) => fs.readFileSync(new URL('../../bow-ricochet/js/' + f, import.meta.url), 'utf8');
const K = 32.4, INSET = 10;             // px per metre: the old yard 324 x 712.8 px is ours, exactly
// The old yard takes its height from the screen, so a taller ctx.H gives it our 22 m yard at the same scale.
const px = (x) => (x - L.YARD.x0) * K + INSET, pz = (z) => (z - L.YARD.z0) * K + INSET;

function loadOld() {
  const core = old('core.js');
  const grab = (n) => core.match(new RegExp('function ' + n + '\\([\\s\\S]*?\\n  \\}'))[0];
  let src = old('game-b.js');
  const patch = (a, b) => { assert.ok(src.includes(a), a); src = src.replace(a, b); };
  patch('BOW.registerGame({', 'globalThis.OLD={trace,passesFor,geom,get:()=>S};\n  BOW.registerGame({');
  patch('      draw(ctx, G);\n', '\n');
  /* the one constant that differs: the bow stays 1.17 m off the near side instead of mid-zone */
  patch('by: zoneY + h * ZONE * 0.5', 'by: ' + pz(L.BOW.z));
  const box = vm.createContext({});
  vm.runInContext(grab('mulberry32') + grab('ringScore') +
    'var BOW={mulberry32,ringScore,pal:{},pop(){},registerGame:g=>{globalThis.GAME=g}};', box);
  vm.runInContext(src, box);
  return box;
}

test('parity: 400 random shots equal the 2D game (path, bounces, hits, rings, points)', () => {
  const { OLD, GAME, BOW } = loadOld();
  const tw = Object.fromEntries(GAME.tweaks.map((t) => [t.key, t.def]));
  const rnd = L.mulberry32(77);
  let shot = null, hitsSeen = 0, bouncesSeen = 0;
  const ctx = { W: 344, H: L.YARD.h * K + 2 * INSET, stage: 1, twist: null, paused: false, rng: rnd, tw: (k) => tw[k], perk: () => 0,
    canFire: () => true, fire: () => true, hud() {}, refund() {}, shot: (pts, info) => { shot = { pts, info }; } };
  tw.discR = L.DISC_R * K;
  for (let n = 0; n < 400; n++) {
    const st = R.makeStage(1000 + n), angle = -Math.PI + rnd() * 2 * Math.PI;
    tw.bounces = n % 6; tw.bounceMult = n % 3; tw.hitMult = 1 + n % 2;
    GAME.stage(ctx);
    const S = OLD.get(), u = (x) => (x - L.YARD.x0) / L.YARD.w, v = (z) => (z - L.YARD.z0) / L.YARD.h;
    S.discs = st.discs.map((d) => ({ u: u(d.x), v: v(d.z) }));
    S.blocks = st.blocks.map((b) => ({ u: u(b.x), v: v(b.z), uw: b.w / L.YARD.w, vh: b.h / L.YARD.h }));
    S.up = st.discs.map(() => true); S.flash = st.discs.map(() => 0);
    const G = OLD.geom(ctx);
    assert.ok(Math.abs(G.Y.bx - px(L.BOW.x)) < 1e-6 && Math.abs(G.Y.by - pz(L.BOW.z)) < 1e-6);
    const p0 = OLD.trace(G.Y.bx, G.Y.by, angle, tw.bounces, tw.flightLen * G.Y.h, G.Y, G.blocks);
    const plan = R.planShot(st, angle, { bounces: tw.bounces, bounceMult: tw.bounceMult, hitMult: tw.hitMult });
    assert.equal(plan.path.segs.length, p0.segs.length);
    assert.equal(plan.path.bounces.length, p0.bounces);
    assert.ok(Math.abs(plan.path.len * K - p0.len) < 1e-5);
    plan.path.segs.forEach((s, i) => assert.ok(Math.abs(px(s.x) - p0.segs[i].x) < 1e-5 && Math.abs(pz(s.z) - p0.segs[i].y) < 1e-5));
    const a = R.passesFor(plan.path, st.discs, st.R), b = OLD.passesFor(p0, G, ctx);
    assert.deepEqual(a.map((h) => [h.disc, h.seg, h.ring]), Array.from(b, (h) => [h.disc, h.seg, h.ring]));
    a.forEach((h, i) => assert.ok(Math.abs(h.exit * K - b[i].at) < 1e-4));
    // the whole shot, through the old pointer calls and one long frame
    shot = null;
    GAME.down(100, 100, ctx);
    GAME.up(100 - 90 * Math.cos(angle), 100 - 90 * Math.sin(angle), ctx);
    GAME.frame(20, ctx);
    assert.equal(plan.pts, shot.pts);
    assert.deepEqual(plan.hits.map((h) => h.ring), Array.from(shot.info.rings));
    assert.equal(plan.mult, shot.info.mult);
    hitsSeen += a.length; bouncesSeen += p0.bounces;
  }
  assert.ok(hitsSeen > 200 && bouncesSeen > 500);
  for (let i = 0; i <= 120; i++) assert.equal(R.ringScore(i / 100, 1), BOW.ringScore(i / 100, 1));
});

test('events come in path order, multipliers grow, bounce facts are right', () => {
  const rnd = L.mulberry32(5);
  for (let n = 0; n < 2000; n++) {
    const st = R.makeStage(n % 100), p = R.planShot(st, -Math.PI * 2 * rnd(), { bounces: 5, flightLen: 4 });
    let s = -1, seg = 0, m = 1;
    for (const e of p.events) {
      assert.ok(e.at >= s && e.seg >= seg && e.mult >= m);
      s = e.at; seg = e.seg; m = e.mult;
      if (e.type !== 'bounce') continue;
      const b = e.bounce, g = p.path.segs[b.seg - 1], g2 = p.path.segs[b.seg];
      assert.ok(g.dx * b.nx + g.dz * b.nz < 0 && g2.dx * b.nx + g2.dz * b.nz > 0);
      if (b.kind === 'block') assert.ok(R.rectDist(b.x, b.z, st.blocks[b.block]) < 1e-6);
      if (b.wall === 'L') assert.ok(Math.abs(b.x + 5) < 1e-6 && Math.floor(b.z + 6.5 - 1e-9) <= b.idx && b.idx < L.RUNES_SIDE);
      if (b.wall === 'F') assert.ok(Math.abs(b.z + 6.5) < 1e-6 && b.idx >= 0 && b.idx < 10);
    }
    assert.equal(p.events.length, p.hits.length + p.path.bounces.length);
    assert.equal(new Set(p.hits.map((h) => h.disc)).size, p.hits.length);
  }
});

test('hall and fields: 1500 stages and 18000 shots are bit-identical to slice 2', () => {
  for (const twist of [undefined, L.WORLDS.fields.twist]) {
    const h = createHash('sha256');
    for (let s = 1; s <= 1500; s++) {
      const st = R.makeStage(s, { ...(s % 5 ? {} : { discR: 0.5 + (s % 12) / 10, blockers: s % 4 }), twist });
      h.update(JSON.stringify(st));
      for (let i = 0; i < 12; i++) {
        const p = R.planShot(st, -Math.PI * (i + 0.37) / 12, s % 3 ? undefined : { bounces: 5, flightLen: 4 });
        h.update(JSON.stringify([p.angle, p.path, p.hits, p.events, p.pts, p.lastAt, p.left, p.mult]));
      }
    }
    /* made with the slice 2 rules.js */
    assert.equal(h.digest('hex'), '766620a36d6c9e9be6587adc23591d84761fcb6353978251657aa1c4a1040d01');
  }
});

function checkLayout(st, gap) {
  assert.equal(st.discs.length, 4);
  st.discs.forEach((d, i) => {
    assert.ok(d.x - st.R > L.YARD.x0 && d.x + st.R < L.YARD.x1 && d.z - st.R > L.YARD.z0 && d.z + st.R < L.ZONE_Z);
    st.discs.slice(0, i).forEach((e) => assert.ok(Math.hypot(d.x - e.x, d.z - e.z) >= 2 * st.R + gap));
    st.blocks.forEach((b) => assert.ok(R.rectDist(d.x, d.z, b) >= st.R + (gap ? 0.2 : 0)));
  });
  st.blocks.forEach((b) => assert.ok(b.x > L.YARD.x0 && b.x + b.w < L.YARD.x1 && b.z > L.YARD.z0 && b.z + b.h < L.ZONE_Z));
}
test('layout: 500 seeds clear, repeatable, 1..2 blockers, a bounced double always exists', () => {
  const nb = [0, 0, 0, 0];
  for (let s = 1; s <= 500; s++) {
    const st = R.makeStage(s);
    checkLayout(st, 0.4);
    assert.deepEqual(st, R.makeStage(s));
    nb[st.blocks.length]++;
    const d = st.discs[0], p = R.planShot(st, Math.atan2(d.z - L.BOW.z, d.x - L.BOW.x));
    const two = p.hits.find((h) => h.disc === 1);
    assert.ok(p.hits.some((h) => h.disc === 0) && two && two.seg >= 1, 'seed ' + s);
  }
  assert.ok(nb[1] > 150 && nb[2] > 150 && nb[0] === 0 && nb[3] === 0);
});
test('layout: tweak extremes still give four discs that do not overlap', () => {
  for (const discR of [0.5, 1.6]) for (const blockers of [0, 3]) {
    for (let s = 1; s <= 60; s++) checkLayout(R.makeStage(s, { discR, blockers }), 0);
  }
});

// ---- play.js on a stub ctx ----
export function stub(seed = 7, over = {}) {
  const T = { ...R.RULES, holdMs: 180, holdSlow: 0.5, speed: 24, aimLen: 8, pullMin: 40, slowmo: 0.16, regrow: 2.2, ...over };
  const on = {}, dom = {}, log = [], maps = {};
  class V3 { constructor(x = 0, y = 0, z = 0) { this.set(x, y, z); } set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; } }
  const ctx = {
    renderer: { domElement: { style: {}, addEventListener: (n, f) => { dom[n] = f; }, setPointerCapture() {}, releasePointerCapture() {} } },
    seed, level: 'hall', view: 'top', time: 0, rt: 0, timeScale: 1, reduced: false, tw: (k) => T[k], focus: new V3(), stage: null, flight: null, aim: null, state: 'menu',
    bus: { on: (n, f) => { (on[n] ||= []).push(f); }, emit: (n, d) => { if (n !== 'arrowmove' && n !== 'draw') log.push([n, { ...d }]); (on[n] || []).forEach((f) => f(d)); } },
    api: { ui: { save: { get: (k) => maps[k], set: (k, v) => { maps[k] = v; } } } } };
  let scale = 1;
  const play = ctx.api.play = createPlay(ctx);
  const run = (sec, real = 1 / 60) => {
    for (let t = 0; t < sec; t += real) {
      scale += (ctx.timeScale - scale) * 0.3;
      const dt = Math.min(0.05, real * scale);
      ctx.rt += real; ctx.time += dt; play.update(dt);
    }
  };
  const ev = (n, x, y, t, id = 1) => dom[n]({ pointerId: id, clientX: x, clientY: y, timeStamp: t, button: 0, preventDefault() {} });
  return { ctx, play, run, ev, log, T, names: () => log.map((l) => l[0]) };
}
const toAim = (g) => { g.play.newStage(g.ctx.seed); g.run(2.6); assert.equal(g.ctx.state, 'aim'); g.log.length = 0; };

test('play: a real drag fires opposite the finger, 60 ms before lift; short pull and pointercancel do not', () => {
  const g = stub(); toAim(g);
  g.ev('pointerdown', 200, 300, 1000);
  g.ev('pointermove', 200, 330, 1100); g.run(0.02);
  assert.equal(g.ctx.aim, null);
  g.ev('pointermove', 230, 400, 1200); g.run(0.02);
  const want = Math.atan2(-100, -30);
  assert.ok(Math.abs(g.ctx.aim.angle - want) < 1e-9 && g.ctx.aim.path.len <= 8 + 1e-9);
  g.ev('pointerdown', 10, 10, 1210, 2); g.ev('pointermove', 90, 90, 1220, 2); g.ev('pointerup', 90, 90, 1230, 2);
  g.ev('pointermove', 260, 380, 1290);       // lift jitter
  g.ev('pointerup', 262, 380, 1300);
  assert.equal(g.ctx.state, 'flight');
  const rel = g.log.find((l) => l[0] === 'release')[1];
  assert.ok(Math.abs(rel.angle - want) < 1e-9);
  assert.equal(g.play.arrows, 3);
  const h = stub(); toAim(h);
  h.ev('pointerdown', 200, 300, 0); h.ev('pointermove', 200, 400, 50); h.ev('pointermove', 200, 320, 100); h.ev('pointerup', 200, 320, 200);
  h.ev('pointerdown', 200, 300, 300); h.ev('pointermove', 200, 400, 350); h.ev('pointercancel', 200, 400, 360);
  assert.equal(h.ctx.state, 'aim'); assert.equal(h.play.arrows, 4); assert.equal(h.ctx.aim, null);
  assert.equal(h.names().filter((n) => n === 'cancel').length, 2);
  assert.ok(!h.names().includes('release'));
});

const outcome = (g) => g.log.filter((l) => ['bounce', 'break', 'shotdone'].includes(l[0]))
  .map(([n, d]) => [n, d.disc, d.ring, d.mult, d.pts, d.wall, d.idx, d.hits]);
test('play: same events at 144 fps, 60 fps, 5 fps and when skipped', () => {
  for (let seed = 1; seed <= 25; seed++) {
    const plan = R.planShot(R.makeStage(seed), -1.9 + seed * 0.03);
    const out = [1 / 144, 1 / 60, 0.2, 0].map((real) => {
      const g = stub(seed); toAim(g);
      assert.ok(g.play.shoot(plan.angle));
      if (!real) { g.run(0.05); g.play.skip(); }
      g.run(14, real || 1 / 60);
      return outcome(g);
    });
    out.slice(1).forEach((o) => assert.deepEqual(o, out[0]));
    assert.equal(out[0].length, plan.events.length + 1);
    assert.equal(out[0].at(-1)[4], plan.pts);
  }
});

const search = (st, left) => {
  let b = null;
  for (let i = 0; i < 1500; i++) { const p = R.planShot(st, -Math.PI * (i + 0.5) / 1500); if (!b || p.hits.length > b.hits.length || (p.hits.length === b.hits.length && p.pts > b.pts)) b = p; }
  return b;
};
test('play: win pays spare arrows and saves best, slow-mo only without reduced motion', () => {
  for (const reduced of [false, true]) {
    const g = stub(3); g.ctx.reduced = reduced; toAim(g);
    let min = 1, sum = 0;
    for (let k = 0; k < 4 && g.ctx.state === 'aim'; k++) {
      const p = search(g.ctx.stage); sum += p.pts;
      g.play.shoot(p.angle);
      for (let i = 0; i < 900 && g.ctx.state === 'flight'; i++) { g.run(1 / 60); min = Math.min(min, g.ctx.timeScale); }
    }
    const end = g.log.find((l) => l[0] === 'end')[1];
    assert.ok(end.win && end.stars === Math.min(3, g.play.arrows + 1));
    assert.equal(end.score, sum + 15 * g.play.arrows);
    assert.ok(end.isBest && end.best === end.score && g.ctx.api.ui.save.get('best22').hall === end.score);
    assert.ok(end.level === 'hall' && end.unlocked === true && g.ctx.api.ui.save.get('unlocked').fields === true);
    assert.equal(min, reduced ? 1 : 0.16);
    assert.equal(g.ctx.timeScale, 1);
  }
});
test('play: next arrow within .5 s, a held drag carries over, all misses end the round, retry repeats', () => {
  const g = stub(9); toAim(g);
  const miss = Array.from({ length: 900 }, (_, i) => i * Math.PI / 450).find((a) => !R.planShot(g.ctx.stage, a).hits.length);
  assert.ok(miss !== undefined);
  g.play.shoot(miss);
  while (!g.names().includes('arrowend')) g.run(1 / 60);
  g.ev('pointerdown', 200, 300, 0); g.ev('pointermove', 200, 400, 20); g.run(0.05);   // between shots
  assert.equal(g.ctx.aim, null);
  let wait = 0.05;
  while (g.ctx.state !== 'aim') { g.run(1 / 60); if (g.names().includes('arrowend')) wait += 1 / 60; assert.ok(wait < 0.53); }
  assert.ok(Math.abs(g.ctx.aim.angle + Math.PI / 2) < 1e-9);
  g.ev('pointercancel', 0, 0, 40);
  const before = JSON.stringify(g.ctx.stage);
  for (let k = 0; k < 3; k++) { assert.ok(g.play.shoot(miss)); g.run(4); }
  const end = g.log.find((l) => l[0] === 'end')[1];
  assert.ok(!end.win && end.stars === 0 && g.ctx.state === 'end' && g.play.shoot(miss) === false);
  assert.equal(g.play.session.fired, 4);
  assert.equal(g.play.session.shots.length, 4);
  g.play.retry(); assert.equal(JSON.stringify(g.ctx.stage), before);
  g.play.toMenu(); g.play.toAim(); assert.equal(g.ctx.state, 'regrow');
  g.ev('pointerdown', 5, 5, 0); g.ev('pointerup', 5, 5, 30); g.run(0.5); assert.equal(g.ctx.state, 'aim');   // tap skips regrow
  g.T.discR = 1.3; g.run(0.6); assert.ok(Math.abs(g.ctx.stage.R - 1.3 * L.DISC_R) < 1e-9 && g.ctx.state === 'regrow');
  const s = g.ctx.seed; g.play.newStage(); assert.notEqual(g.ctx.seed, s);
});

// ---- hold (tail camera) ----
const holds = (g) => g.log.filter((l) => l[0] === 'hold').map((l) => l[1].on);
const flying = (over) => {
  const g = stub(3, { speed: 12, ...over }); toAim(g);
  /* the longest flight that touches no glass (two bounces end most paths well short of 48 m) */
  let miss = 0, len = 0;
  for (let i = 0; i < 900; i++) { const p = R.planShot(g.ctx.stage, i * Math.PI / 450); if (!p.hits.length && p.path.len > len) { miss = p.angle; len = p.path.len; } }
  g.play.shoot(miss); g.run(0.3);
  return { g, len };
};

test('speed 12 is kept: a long flight is not forced faster', () => {
  const { g } = flying();
  assert.equal(g.ctx.flight.speed, 12);
});

test('hold: long press slows, never fires or skips; short tap skips; reduced motion slows only the arrow', () => {
  for (const reduced of [false, true]) {
    const { g } = flying(); g.ctx.reduced = reduced;
    g.ev('pointerdown', 200, 300, 0); g.run(0.15);
    assert.ok(!g.ctx.hold);
    g.run(0.06);
    assert.ok(g.ctx.hold);
    g.ev('pointermove', 260, 420, 300); g.run(0.3);              // the finger may move
    assert.equal(g.ctx.timeScale, reduced ? 1 : 0.5);
    assert.equal(g.ctx.flight.speed, reduced ? 6 : 12);
    assert.equal(g.play.skip(), false);
    assert.equal(g.ctx.aim, null);
    g.ev('pointerup', 260, 420, 1200); g.ev('lostpointercapture', 0, 0, 1201);
    g.run(0.1); if (!reduced) assert.ok(g.ctx.timeScale > 0.5 && g.ctx.timeScale < 1);
    g.run(0.3); assert.equal(g.ctx.timeScale, 1); assert.equal(g.ctx.flight.speed, 12);
    assert.deepEqual(holds(g), [true, false]);
    assert.equal(g.play.session.fired, 1);
    g.ev('pointerdown', 200, 300, 2000); g.run(0.05); g.ev('pointerup', 200, 300, 2060); g.run(0.05);
    assert.equal(g.ctx.timeScale, reduced ? 1 : 3);              // tap = skip
    g.ev('pointerdown', 200, 300, 2100); g.run(0.5);             // hold wins over skipping
    assert.ok(g.ctx.hold && g.ctx.timeScale === (reduced ? 1 : 0.5));
  }
});

test('hold(on): the same path as a held finger, only while an arrow flies', () => {
  const { g } = flying();
  assert.equal(g.play.hold(true), true);
  g.play.hold(true); g.run(0.4);
  assert.ok(g.ctx.hold && g.ctx.timeScale === 0.5);
  g.play.hold(false); g.play.hold(false); g.run(0.4);
  assert.equal(g.ctx.timeScale, 1);
  assert.deepEqual(holds(g), [true, false]);
  g.run(8);
  assert.equal(g.play.hold(true), false);
  assert.equal(g.ctx.hold, false);
});

test('hold: detected from the event time, ends once on cancel, lost capture, menu and arrow end', () => {
  const { g } = flying();
  g.ev('pointerdown', 200, 300, 0); g.ev('pointerup', 200, 300, 400);    // no frame between
  assert.deepEqual(holds(g), [true, false]);
  for (const end of ['pointercancel', 'lostpointercapture', 'menu']) {
    const { g: h } = flying();
    h.ev('pointerdown', 200, 300, 0); h.run(0.4);
    if (end === 'menu') h.play.toMenu(); else h.ev(end, 0, 0, 500);
    h.run(0.1);
    assert.deepEqual(holds(h), [true, false]);
    assert.equal(h.ctx.hold, false);
  }
  const e2 = flying(), e = Object.assign(e2.g, { len: e2.len });
  e.ev('pointerdown', 200, 300, 0); e.run(12);                  // held through the arrow end
  assert.deepEqual(holds(e), [true, false]);
  assert.equal(e.ctx.state, 'aim');
  assert.equal(e.ctx.timeScale, 1);
  const shot = e.play.session.shots[0];
  assert.ok(shot.held > 1.5 * (e.len / 12) - 0.6 && shot.level === 'hall' && shot.view === 'top');
  e.ev('pointermove', 200, 420, 13000); e.run(0.05);
  assert.equal(e.ctx.aim, null);
  e.ev('pointerup', 200, 420, 13100);
  assert.equal(e.play.session.fired, 1);
  e.ev('pointerdown', 200, 300, 14000); e.ev('pointermove', 200, 420, 14100); e.run(0.05);
  assert.ok(e.ctx.aim);
  e.ctx.bus.emit('view', { v: 'third' });
  assert.equal(e.play.session.view, 'third');
});

test('hold: 60 seeds, same events and score with hold off, on, toggled or skipped, at 30 and 60 fps', () => {
  const trail = (g) => g.log.filter((l) => ['release', 'bounce', 'break', 'arrowend', 'shotdone', 'end'].includes(l[0]))
    .map(([n, d]) => [n, d.disc, d.ring, d.mult, d.pts, d.wall, d.idx, d.hits, d.score, d.win]);
  const round = (seed, mode, fps) => {
    const g = stub(seed, { speed: 12 }); g.ctx.reduced = seed % 4 === 0; toAim(g);
    let t = 0, down = false;
    const finger = (on) => { if (on !== down) { down = on; g.ev(on ? 'pointerdown' : 'pointerup', 200, 300, t * 1000); } };
    for (let k = 0; k < 4 && g.ctx.state === 'aim'; k++) {
      finger(false);
      assert.ok(g.play.shoot(-0.3 - ((seed * 0.37 + k * 0.71) % 2.5)));
      for (let f = 0; g.ctx.state === 'flight' || g.ctx.state === 'regrow'; f++) {
        if (mode === 'on') finger(f > 1);
        if (mode === 'toggled') finger(f % Math.round(fps * 0.8) < fps * 0.5);
        if (mode === 'skip' && f === 3) g.play.skip();
        g.run(1 / fps, 1 / fps); t += 1 / fps;
        assert.ok(f < 3000);
      }
    }
    if (mode === 'on' || mode === 'toggled') assert.ok(holds(g).includes(true));
    return { trail: trail(g), score: g.play.score };
  };
  for (let seed = 1; seed <= 60; seed++) {
    const want = round(seed, 'off', 60);
    assert.ok(want.trail.length >= 3);
    for (const fps of [30, 60]) for (const mode of ['off', 'on', 'toggled', 'skip']) assert.deepEqual(round(seed, mode, fps), want, `seed ${seed} ${mode} ${fps}`);
  }
});

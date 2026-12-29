// node tests/fly-play.test.mjs   the whole fly loop with a fake world: no DOM, no renderer
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.js';
import * as P from '../src/fly/flyplay.js';
import { createRules } from '../src/fly/flyrules.js';
import * as lay from '../src/fly/flylayout.js';

const GS = 0.85, FZ = lay.FLY_Z;
const seeded = a => () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// A tiny world with the engine's clock: rdt = clamped gap x gameSpeed, dt eased by timeScale, play before herd.
function world(o = {}) {
  let T = 5000, nid = 1; const seen = [], on = {}, L = {}, tweaks = { gameSpeed: GS, flySpeed: 18, flySlow: 0.08, flyLane: 25, focusSec: 6, focusCruise: 0.25, ...o.tw }; // the values these checks were written for, whatever the defaults are
  const el = { addEventListener: (n, f) => { L[n] = f; }, removeEventListener: n => { delete L[n]; }, setPointerCapture() {}, style: {}, clientWidth: 475, clientHeight: 638 };
  const camera = new THREE.PerspectiveCamera(62, 475 / 638, 0.1, 1000); camera.position.set(0, 19, FZ + 6.5); camera.updateMatrixWorld();
  const calls = { release: 0, show: 0, hide: 0 }, hidden = new Set();
  const ctx = {
    mode: 'fly', state: 'fly', paused: false, timeScale: 1, timeScaleNow: 1, rdt: 0, camera, renderer: { domElement: el }, size: { w: 475, h: 638 }, reduced: !!o.reduced,
    tw: k => tweaks[k],
    bus: { on: (n, f) => { (on[n] ||= []).push(f); return () => { on[n] = on[n].filter(g => g !== f); }; }, emit: (n, d) => { seen.push({ n, ...d, T }); for (const f of on[n] || []) f(d); } },
  };
  const muz = new THREE.Vector3();
  ctx.api = { archer: { setAim(y, p, k) { assert.ok(Number.isFinite(y + p + k)); ctx.aim = { y, p, k }; }, muzzle: v => v.copy(muz.set(ctx.fly.x + 0.3, ctx.fly.y + 1.4, FZ - 0.7)), release() { calls.release++; }, setArrow(pos, vel, v) { assert.ok(Number.isFinite(pos.x + pos.y + pos.z + vel.x + vel.y + vel.z)); ctx.arrowOn = v; } } };
  const list = [];
  const herd = { list, pickNext: null, pick: () => herd.pickNext, hide: (id, b) => { if (b) hidden.add(id); else hidden.delete(id); }, turnGhost(id) { const d = list.find(q => q.id === id); if (d) d.ghost = true; }, byId: id => list.find(q => q.id === id) };
  const hero = { show() { calls.show++; }, hide() { calls.hide++; }, hurt() {}, ghost() {} };
  const rules = createRules(ctx.tw), play = P.createFlyPlay(ctx, { lay: o.lay || lay, herd, hero, rules, now: () => T });
  const put = d => { d.pos.set(d.tx + Math.sin(d.d + T / 900) * 0.3, d.ty + d.h / 2, FZ - (d.d - ctx.fly.s)); return d; };
  function spawn(kind = 'raptor', ahead = 90, tx = 14) {
    const K = lay.KIND_FLY[kind], d = { id: nid++, who: kind + '0', kind, d: ctx.fly.s + ahead, tx, ty: 3, h: K.h, r: K.r, yaw: 0, phase: 0, scale: 1, pos: new THREE.Vector3(), ghost: false, hp: 1, max: 1 };
    list.push(put(d)); return d;
  }
  function frame(gap = 1 / 60) {
    T += gap * 1000; const rdt = Math.min(0.05, gap) * tweaks.gameSpeed; ctx.rdt = rdt;
    const g = ctx.timeScale; ctx.timeScaleNow += (g - ctx.timeScaleNow) * (1 - Math.exp(-rdt * (g < ctx.timeScaleNow ? 16 : 7))); if (Math.abs(g - ctx.timeScaleNow) < 1e-3) ctx.timeScaleNow = g;
    play.update(Math.min(0.05, rdt * ctx.timeScaleNow));
    for (const d of list) put(d);
  }
  const run = (sec, gap = 1 / 60) => { for (let t = 0; t < sec - 1e-9; t += gap) frame(gap); };
  const until = (ok, max = 6) => { for (let t = 0; t < max; t += 1 / 60) { if (ok()) return true; frame(); } return ok(); };
  const ev = (type, x, y, x2 = {}) => L[type]?.({ pointerId: 1, isPrimary: true, button: 0, clientX: x, clientY: y, timeStamp: T, preventDefault() {}, ...x2 });
  const tapAt = (x = 200, y = 200) => { ev('pointerdown', x, y); run(0.08); ev('pointerup', x, y); };
  const zoom = d => { herd.pickNext = d; tapAt(); herd.pickNext = null; assert.equal(ctx.fly.phase, 'zoom'); assert.ok(until(() => ctx.fly.phase === 'aim', 2)); };
  const draw = (len = 110) => { ev('pointerdown', 240, 450); run(0.03); ev('pointermove', 240, 450 + len); };
  // lets go `ms` beside the first tight moment: the event is stamped between two frames, as a real one is
  const letGo = (ms, len = 110, x2) => { const t0 = T, at = t0 + play.breath * 500 + ms; while (T + 1000 / 60 < at) frame(); ev('pointerup', 240, 450 + len, { timeStamp: at, ...x2 }); return at - t0; };
  return { ctx, F: ctx.fly, play, rules, herd, hero, spawn, frame, run, until, ev, tapAt, zoom, draw, letGo, seen, calls, hidden, tweaks, of: n => seen.filter(e => e.n === n), get T() { return T; } };
}

test('ring maths', () => {
  assert.equal(P.ringAt(0, 1.1), 1); assert.ok(P.ringAt(0.55, 1.1) < 1e-9); assert.ok(P.ringAt(1.65, 1.1) < 1e-9);
  assert.ok(Math.abs(P.releaseError(0.5, 1.1) + 50) < 1e-6); assert.ok(Math.abs(P.releaseError(1.7, 1.1) - 50) < 1e-6); assert.equal(Math.round(P.releaseError(0, 1.1)), -550);
  assert.equal(P.grade(-90, 90, 200), 'perfect'); assert.equal(P.grade(91, 90, 200), 'good'); assert.equal(P.grade(-201, 90, 200), 'wide');
  let hits = [0, 0]; const r = seeded(4), o = {};
  for (let i = 0; i < 500; i++) { hits[0] += P.wideMiss(0.35, 2, r, o).hit; hits[1] += P.wideMiss(1, 2, r, o).hit; }
  assert.ok(hits[0] > 450 && hits[1] < 30, String(hits));
  assert.deepEqual(P.wideMiss(0.6, 2, seeded(7)), P.wideMiss(0.6, 2, seeded(7)));
});
test('Focus rules', () => {
  const tw = k => ({ focusOn: 1, focusSec: 6, focusHit: 1.5, focusPerfect: 3, focusCruise: 0.25 })[k], r = createRules(tw);
  let dry = 0; for (let i = 0; i < 700; i++) dry += r.tick(0.01, true);
  assert.equal(dry, 1); assert.ok(r.empty && !r.ready); r.shot('wide', false); assert.equal(r.focus, 0);
  r.shot('good', false); assert.ok(Math.abs(r.focus - 0.25) < 1e-9); r.shot('perfect', true); assert.ok(Math.abs(r.focus - 0.75) < 1e-9); assert.equal(r.ghosts, 1);
  for (let i = 0; i < 1000; i++) r.tick(0.01, false); assert.equal(r.focus, 1);
  const e = createRules(k => (k === 'focusOn' ? 0 : tw(k))); for (let i = 0; i < 900; i++) e.tick(0.01, true); assert.equal(e.focus, 1); assert.ok(!e.empty);
});
test('the loop: tap, slow, draw, let go when tight, ghost, back to speed', () => {
  const w = world(), d = w.spawn('raptor', 90); w.run(0.2); w.zoom(d);
  assert.equal(w.ctx.timeScale, 0.08); assert.equal(w.F.target, d); assert.ok(w.hidden.has(d.id));
  const s0 = w.F.s; w.run(0.4); assert.ok(w.F.s > s0 && w.F.s - s0 < 1.5, 'still moving, very slowly');
  w.draw(); assert.ok(w.F.ring.on && w.F.drawing && w.F.ring.k === 1);
  w.letGo(0); assert.equal(w.F.grade, 'perfect'); assert.ok(Math.abs(w.play.stats.errMs[0]) <= 1, String(w.play.stats.errMs)); assert.equal(w.F.phase, 'flight');
  const t = w.T; assert.ok(w.until(() => w.F.phase !== 'flight')); const sec = (w.T - t) / 1000; assert.ok(sec >= 0.48 && sec <= 0.95, 'flight ' + sec);
  const g = w.of('ghost')[0]; assert.ok(g.pos.distanceTo(d.pos) < 0.15, 'met the moving target: ' + g.pos.distanceTo(d.pos)); assert.equal(g.left, 9); assert.ok(d.ghost);
  assert.ok(w.until(() => w.F.phase === 'cruise')); assert.equal(w.ctx.timeScale, 1); assert.equal(w.F.bullet, 0); assert.equal(w.F.target, null);
  w.run(2.2); assert.equal(w.hidden.size, 0); assert.deepEqual(w.of('flybullet').map(e => e.on), [true, false]); assert.equal(w.F.ghosts, 1);
  for (const n of ['draw', 'release', 'arrowmove', 'flygrade', 'flyring']) if (n !== 'flyring') assert.ok(w.of(n).length, n);
});
test('timing is real milliseconds at any game speed and frame rate', () => {
  for (const gameSpeed of [0.5, 0.85, 1.5]) for (const gap of [1 / 120, 1 / 60, 1 / 30]) for (const ms of [-230, -150, -80, 0, 80, 150, 230]) {
    const w = world({ tw: { gameSpeed } }), d = w.spawn('horn', 80); w.zoom(d); w.draw();
    const t0 = w.T, at = t0 + w.play.breath * 500 + ms; while (w.T + gap * 1000 <= at) w.frame(gap);
    w.ev('pointerup', 240, 560, { timeStamp: at });
    assert.ok(Math.abs(w.play.stats.errMs[0] - ms) <= 1, `${gameSpeed} ${gap} ${ms} -> ${w.play.stats.errMs[0]}`);
    assert.equal(w.F.grade, Math.abs(ms) <= 90 ? 'perfect' : Math.abs(ms) <= 200 ? 'good' : 'wide');
  }
});
test('flyring comes once at each tight moment, k and band agree with the grade', () => {
  const w = world({ tw: { focusOn: 0 } }), d = w.spawn('horn', 150); w.zoom(d); w.draw(); const t0 = w.T; w.run(4.4);
  const r = w.of('flyring'); assert.equal(r.length, 4); r.forEach((e, i) => { assert.ok(Math.abs(e.T - t0 - (i + 0.5) * 1100) < 40); assert.equal(e.band, 'perfect'); });
  const quick = world(), q = quick.spawn('raptor'); quick.zoom(q); quick.draw(); assert.ok(Math.abs(quick.play.breath - 0.88) < 1e-9);
});
test('flight takes 0.5 to 0.9 s at every distance and meets the target', () => {
  for (const a of [16, 60, 120, 250]) { const w = world(), d = w.spawn('plate', a, -20); w.zoom(d); w.draw(); w.letGo(120); const t = w.T; w.until(() => w.of('ghost').length); const s = (w.T - t) / 1000; assert.ok(s > 0.45 && s < 0.95, a + ' ' + s); assert.equal(w.F.grade, 'good'); assert.ok(w.of('ghost')[0].pos.distanceTo(d.pos) < d.r * 0.5); }
});
test('big ones need three hits and the view stays', () => {
  const w = world(), d = w.spawn('rex', 120); w.zoom(d);
  for (let i = 0; i < 3; i++) { assert.ok(w.until(() => w.F.phase === 'aim')); w.draw(); w.letGo(10); w.until(() => w.F.phase === 'hit'); }
  assert.deepEqual(w.of('dinohurt').map(e => e.left), [2, 1]); assert.equal(w.of('ghost').length, 1); assert.equal(w.of('flybullet').length, 1); assert.equal(w.calls.show, 1);
});
test('a wide shot flies past, the view stays, then another try', () => {
  const w = world(), d = w.spawn('horn', 90); w.zoom(d); w.draw(); w.letGo(540); assert.equal(w.F.grade, 'wide');
  assert.ok(w.until(() => w.F.phase === 'aim')); assert.equal(w.of('miss').length, 1); assert.equal(w.of('miss')[0].surface, 'cloud'); assert.ok(!d.ghost);
  w.draw(); w.letGo(0); assert.ok(w.until(() => d.ghost));
});
test('weak draw cancels, a flick down or a tap on the sky leaves, a tap on the target does not', () => {
  const w = world({ tw: { focusOn: 0 } }), d = w.spawn('horn', 90, 0); w.zoom(d);
  w.draw(30); w.run(0.4); w.ev('pointerup', 240, 480); assert.equal(w.F.phase, 'aim'); assert.equal(w.of('cancel').length, 1); assert.equal(w.play.stats.shots, 0);
  const v = d.pos.clone().project(w.ctx.camera); w.tapAt((v.x + 1) / 2 * 475, (1 - v.y) / 2 * 638); assert.equal(w.F.phase, 'aim');
  w.tapAt(20, 620); assert.equal(w.F.phase, 'back'); w.run(1); assert.equal(w.hidden.size, 0);
  w.zoom(d); w.ev('pointerdown', 200, 300); w.run(0.05); w.ev('pointermove', 202, 380); w.ev('pointerup', 202, 390); assert.equal(w.F.phase, 'back'); assert.equal(w.play.stats.shots, 0);
});
test('string let slack and drawn again starts wide', () => {
  const w = world(), d = w.spawn('horn'); w.zoom(d); w.draw(); w.run(0.5); w.ev('pointermove', 240, 470); assert.ok(!w.F.ring.on); w.ev('pointermove', 240, 560); assert.equal(w.F.ring.k, 1); w.letGo(0); assert.equal(w.F.grade, 'perfect');
});
test('drawn during the zoom: the ring starts when the view is there', () => {
  const w = world(), d = w.spawn('horn'); w.herd.pickNext = d; w.tapAt(); w.draw(); assert.ok(!w.F.ring.on); w.until(() => w.F.phase === 'aim'); assert.ok(w.F.ring.on); w.letGo(0); assert.equal(w.F.grade, 'perfect');
});
test('steer: full at 90 px, home within 0.8 s, never outside the lane', () => {
  const w = world({ lay: { ...lay, push: () => 0 } }); w.ev('pointerdown', 200, 500); w.ev('pointermove', 290, 505); w.run(1.5); assert.ok(w.F.x > 23 && w.F.x <= 25); assert.equal(w.F.steer, 1); assert.ok(w.F.lean > 0.1);
  w.ev('pointerup', 290, 505); w.run(1); assert.ok(Math.abs(w.F.x) < 1.6, String(w.F.x)); w.run(1); assert.ok(Math.abs(w.F.x) < 0.05 && Math.abs(w.F.lean) < 0.01); assert.equal(w.of('flysteer').at(-1).x, 0); assert.equal(w.play.stats.taps, 0);
});
test('Focus runs out: back to speed at once, but an arrow already flying counts', () => {
  const w = world(), d = w.spawn('horn', 100); w.zoom(d); w.draw(); assert.ok(w.until(() => w.F.phase === 'back', 8)); assert.equal(w.play.stats.focusEmpty, 1); assert.equal(w.of('flyfocus').length, 1); assert.ok(!w.F.drawing && !w.F.ring.on);
  w.ev('pointerup', 240, 560); w.until(() => w.F.phase === 'cruise'); w.herd.pickNext = d; w.tapAt(); assert.equal(w.F.phase, 'cruise'); assert.ok(w.of('flyfocus').at(-1).shake);
  const v = world(), e = v.spawn('horn', 200); v.zoom(e); v.rules.focus = 0.12; v.draw(); v.letGo(0); assert.equal(v.F.phase, 'flight'); assert.ok(v.until(() => e.ghost)); assert.equal(v.play.stats.focusEmpty, 1);
});
test('lost pointers, Settings, pause, passing and recycled targets', () => {
  for (const how of ['pointercancel', 'lostpointercapture']) { const w = world(), d = w.spawn('horn'); w.zoom(d); w.draw(); w.run(0.2); w.ev(how, 0, 0); assert.ok(!w.F.drawing && !w.F.ring.on && !w.play.pressed); w.draw(); w.letGo(0); assert.ok(w.until(() => d.ghost)); }
  let w = world(), d = w.spawn('horn'); w.zoom(d); w.draw(); w.ctx.state = 'menu'; w.ctx.bus.emit('state', { s: 'menu' }); assert.ok(!w.F.drawing && !w.play.pressed); w.run(1); w.ev('pointerup', 240, 560); w.ctx.state = 'fly'; w.run(0.1); assert.equal(w.F.phase, 'aim'); w.draw(); w.letGo(0); assert.ok(w.until(() => d.ghost));
  w = world(); d = w.spawn('horn'); w.zoom(d); w.draw(); w.ctx.paused = true; w.frame(); assert.ok(!w.F.drawing); w.ctx.paused = false; w.ev('pointerdown', 9, 9, { pointerId: 2 }); assert.ok(w.play.pressed); // lost pointer replaced
  w = world({ tw: { focusOn: 0 } }); d = w.spawn('horn', 15); w.zoom(d); w.draw(); assert.ok(w.until(() => w.F.phase === 'cruise', 20)); assert.ok(!d.ghost);
  w = world(); d = w.spawn('horn'); w.zoom(d); const old = d.id; d.id = 999; d.d += 300; w.frame(); assert.equal(w.F.phase, 'back'); w.run(1); assert.ok(!w.hidden.has(old));
  w = world(); d = w.spawn('horn'); w.zoom(d); w.draw(); w.letGo(0); w.run(0.1); d.id = 999; assert.ok(w.until(() => w.F.phase === 'cruise')); assert.equal(w.of('ghost').length, 0); assert.equal(w.of('miss').length, 1);
});
test('leaving the mode mid-flight cleans everything', () => {
  const w = world(), d = w.spawn('horn'); w.zoom(d); w.draw(); w.letGo(0); w.run(0.1); w.play.enable(false); assert.equal(w.F.phase, 'cruise'); assert.equal(w.ctx.timeScale, 1); assert.equal(w.ctx.arrowOn, false); assert.equal(w.hidden.size, 0);
  w.tapAt(); assert.equal(w.play.stats.taps, 1); w.play.enable(true); w.zoom(d); w.play.dispose(); assert.equal(w.F.phase, 'cruise');
});
test('hooks for ready-made moments', () => {
  const w = world(), d = w.spawn('horn'); assert.ok(w.play.zoomTo(d)); assert.ok(w.play.hold(0.9)); w.run(0.3); assert.ok(w.F.ring.on && w.F.drawing); assert.ok(w.play.shoot(0)); assert.equal(w.F.grade, 'perfect'); assert.ok(w.until(() => d.ghost));
});
test('200 random sessions never get stuck', () => {
  const kinds = Object.keys(lay.KIND_FLY); let ghosts = 0, shots = 0, zooms = 0;
  for (let n = 0; n < 200; n++) {
    const R = seeded(n * 77 + 5), w = world({ reduced: R() < 0.2, tw: { focusOn: R() < 0.8 ? 1 : 0, ringSec: 0.5 + R() * 2, flyZoomSec: 0.1 + R(), gameSpeed: 0.5 + R(), bigHits: 1 + Math.floor(R() * 4) } });
    let bulletT = 0, held = false, id = 1, pos = [240, 400];
    for (let i = 0; i < 500; i++) {
      if (w.herd.list.length < 6) w.spawn(kinds[Math.floor(R() * 8)], 20 + R() * 200, (R() - 0.5) * 100);
      for (let j = w.herd.list.length - 1; j >= 0; j--) { const d = w.herd.list[j]; if (d.d - w.F.s < -10 || R() < 0.002) { w.herd.list.splice(j, 1); if (R() < 0.5) d.id = 1e5 + i; } }
      const r = R(); w.herd.pickNext = R() < 0.8 ? w.herd.list.find(d => !d.ghost && d.d - w.F.s > 14) || null : null;
      if (!held && r < 0.3) { held = true; id = 1 + Math.floor(R() * 3); pos = [60 + R() * 350, 60 + R() * 500]; w.ev('pointerdown', ...pos, { pointerId: id, isPrimary: R() < 0.95 }); }
      else if (held && r < 0.35) { pos = [pos[0] + (R() - 0.5) * 220, pos[1] + R() * 180]; w.ev('pointermove', ...pos, { pointerId: id }); }
      else if (held && r < 0.5) { held = false; w.ev(R() < 0.8 ? 'pointerup' : R() < 0.5 ? 'pointercancel' : 'lostpointercapture', ...pos, { pointerId: id, timeStamp: R() < 0.05 ? 0 : w.T - R() * 12 }); }
      else if (held && r < 0.505) held = false;                                 // the browser forgot to tell us
      else if (r > 0.995) { w.ctx.state = 'menu'; w.ctx.bus.emit('state', { s: 'menu' }); w.frame(); assert.ok(!w.F.drawing); w.ctx.state = 'fly'; }
      else if (r > 0.993) { w.ctx.paused = true; w.frame(); w.ctx.paused = false; }
      w.frame(R() < 0.05 ? 0.3 : 1 / 60 + R() * 0.02);
      const F = w.F; assert.ok(Number.isFinite(F.s + F.x + F.y + F.lean + F.bullet + F.draw + F.focus) && Math.abs(F.x) <= 25.001);
      assert.ok(!F.ring.on || (F.drawing && F.phase === 'aim')); assert.ok(F.arrow.on === (F.phase === 'flight')); assert.ok(F.phase === 'cruise' ? !F.target && F.bullet === 0 : F.target); assert.ok(!F.drawing || w.play.pressed);
      if (F.phase !== 'cruise' && F.phase !== 'aim') { bulletT = w.lastP === F.phase ? bulletT + 1 : 0; w.lastP = F.phase; assert.ok(bulletT < 220, 'stuck in ' + F.phase); } else w.lastP = null;
    }
    // whatever happened: hands off, everything calms down, and a new shot works
    w.ev('pointercancel', 0, 0, { pointerId: id }); w.herd.pickNext = null; w.tweaks.focusOn = 1; assert.ok(w.until(() => w.F.phase === 'cruise', 40), 'never came home, ' + n + ' ' + w.F.phase);
    w.run(3); assert.equal(w.hidden.size, 0); assert.equal(w.ctx.timeScale, 1); w.rules.focus = 1; w.tweaks.bigHits = 1;
    const d = w.spawn('spino', 100); w.zoom(d); w.draw(); w.letGo(0); assert.ok(w.until(() => d.ghost)); ghosts += w.play.stats.ghosts; shots += w.play.stats.shots; zooms += w.of('flybullet').filter(e => e.on).length;
  }
  console.log('  sessions 200, zooms', zooms, 'shots', shots, 'ghosts', ghosts); assert.ok(shots > 400 && ghosts > 250);
});

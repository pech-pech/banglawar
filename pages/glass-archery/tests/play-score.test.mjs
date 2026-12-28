// Run: node --test tests/play-score.test.mjs   play.js in score mode (slice 5), and classic mode against HEAD.
// layout.js reads the stage size once, so the Big tests (slice 8) run this file again in a second process (GA_BIG).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { pathToFileURL, fileURLToPath } from 'node:url';

const BIG = !!process.env.GA_BIG;
if (BIG) globalThis.GA_SIZE = 'big';
const { createPlay } = await import('../src/play.js');
const { createRun } = await import('../src/run.js');
const R = await import('../src/rules.js');
const cfg = await import('../src/config.js');
const { save } = await import('../src/save.js');
const small = BIG ? () => {} : test, big = BIG ? test : () => {};

class V3 {
  constructor(x = 0, y = 0, z = 0) { Object.assign(this, { x, y, z }); }
  set(x, y, z) { Object.assign(this, { x, y, z }); return this; }
  clone() { return new V3(this.x, this.y, this.z); }
}

/** play.js on a stub page. attack = a shell host with a real run; host calls and bus events are recorded. */
function rig({ attack = true, seed = 7, make = createPlay } = {}) {
  cfg.reset();
  const on = {}, log = [], handlers = {}, calls = { cleared: 0, over: 0 };
  const bus = {
    on(n, f) { (on[n] ||= []).push(f); },
    emit(n, d) { if (n !== 'draw' && n !== 'arrowmove') log.push([n, JSON.parse(JSON.stringify(d ?? {}))]); for (const f of on[n] || []) f(d); },
  };
  const el = { style: {}, addEventListener: (n, f) => { handlers[n] = f; }, setPointerCapture() {}, releasePointerCapture() {} };
  const s = { overlay: false, home: true, pops: [], spare: null };
  const host = attack ? { run: createRun({ seed: 5, cfg: cfg.get, size: BIG ? 'big' : 'small' }), cleared: () => calls.cleared++, over: () => calls.over++ } : null;
  const ctx = {
    focus: new V3(), bus, tw: cfg.get, renderer: { domElement: el }, level: 'hall', view: 'top', reduced: false, timeScale: 1, rt: 0, seed, host,
    api: {
      ui: { overlay: () => s.overlay, pop: (text) => s.pops.push(text), setHud() {}, drag() {} },
      cam: { isHome: () => s.home }, bow: { setSpare: (n) => { s.spare = n; } },
    },
  };
  const random = Math.random;
  Math.random = () => 0.5;                  // fxSalt: looks only, but it is in the event stream
  const play = make(ctx);
  Math.random = random;
  const run = host?.run;
  function step(fps = 60, n = 1) {
    for (let i = 0; i < n; i++) { ctx.rt += 1 / fps; play.update(ctx.timeScale / fps); }
  }
  const until = (f, fps = 60, max = 60 * fps) => { for (let i = 0; i < max && !f(); i++) step(fps); assert.ok(f(), 'timed out in state ' + ctx.state); };
  const start = (n = 1, fps = 60) => { play.startStage({ n, seed }); run.begin(n); until(() => ctx.state === 'aim', fps); };
  return { ctx, play, run, host, calls, log, s, step, until, start, handlers, names: (n) => log.filter((e) => e[0] === n).map((e) => e[1]) };
}

const copy = (st) => Object.defineProperty({ ...st, discs: st.discs.map((d) => ({ ...d })), blocks: st.blocks.map((b) => ({ ...b })) }, 'cover', { value: st.cover, writable: true, enumerable: true });
/** An aim angle whose plan passes the test, found on a copy of the stage as it stands. */
function angleFor(g, want) {
  for (let i = 0; i < 1440; i++) {
    const a = -Math.PI * (i + 0.5) / 1440, p = R.planShot(copy(g.ctx.stage), a, { bullZone: cfg.get('bullZone'), bounces: cfg.get(BIG ? 'bounceBig' : 'bounces'), flightLen: cfg.get(BIG ? 'flightBig' : 'flightLen'), speed: cfg.get('speed') });
    if (want(p)) return a;
  }
  return null;
}
const isMiss = (p) => !p.hits.length && !p.covers, isPlant = (p) => !p.hits.length && p.covers?.length === 1, isHit = (p) => p.hits.length > 0;
function shot(g, want, fps = 60) {
  const a = angleFor(g, want);
  assert.notEqual(a, null, 'no such shot');
  assert.ok(g.play.shoot(a));
  g.until(() => !g.ctx.flight, fps);
  if (g.ctx.state === 'flight' && g.calls.cleared === 0 && g.run.hits < 4) g.until(() => g.ctx.state === 'aim', fps);
}
/** Break plants until some glass can be hit. */
function uncover(g, fps = 60) { while (angleFor(g, isHit) === null) shot(g, isPlant, fps); }
function clearStage(g, fps = 60) {
  for (let k = 0; k < 30 && g.run.hits < 4; k++) shot(g, angleFor(g, isHit) === null ? isPlant : isHit, fps);
  assert.equal(g.run.hits, 4);
}
const burnTo = (g, t) => { g.run.resume(); g.run.tick(g.run.time - t); };

small('the timer stands while glass grows and while settings are open, and runs in aim', () => {
  const g = rig();
  g.play.startStage({ n: 1, seed: 7 }); g.run.begin(1);
  g.step(60, 30);
  assert.equal(g.ctx.state, 'regrow');
  assert.equal(g.run.time, 90);
  g.until(() => g.ctx.state === 'aim');
  const t = g.run.time;
  g.step(60, 60);
  assert.ok(Math.abs(t - g.run.time - 1) < 1e-6);
  g.s.overlay = true; g.step(60, 60);
  assert.ok(Math.abs(t - g.run.time - 1) < 1e-6);
  assert.equal(g.play.arrows, Infinity);
  assert.equal(g.s.spare, 3);
  g.play.toMenu(); g.s.overlay = false;
  const m = g.run.time;
  g.step(60, 60);
  assert.equal(g.run.time, m);
});

small('a realm that was not started never touches the run', () => {
  const g = rig();
  g.run.begin(1);
  g.play.newStage(7);
  g.until(() => g.ctx.state === 'aim');
  g.step(60, 60);
  assert.equal(g.run.time, 90);
  assert.equal(g.run.running, false);
});

small('a miss costs time, plants cost nothing', () => {
  const g = rig(); g.start();
  const time = () => g.run.time + (g.ctx.rt - rt0);
  let rt0 = g.ctx.rt;
  const before = time();
  shot(g, isPlant);
  assert.equal(g.run.summary().plants, 1);
  assert.equal(g.run.summary().misses, 0);
  assert.ok(Math.abs(time() - before) < 0.05);
  shot(g, isMiss);
  assert.equal(g.run.summary().misses, 1);
  assert.ok(Math.abs(before - time() - 2) < 0.05);
  assert.ok(g.s.pops.includes('Miss'));
  assert.equal(g.run.score, 0);
});

small('4 hits: one cleared(), the timer stops, the multiplier stays 1', () => {
  const g = rig(); g.start();
  for (let k = 0; k < 30 && g.run.hits < 3; k++) shot(g, angleFor(g, isHit) === null ? isPlant : (p) => p.hits.length === 1);
  uncover(g);
  g.play.shoot(angleFor(g, isHit));
  g.until(() => g.run.hits === 4);
  const t = g.run.time;
  g.step(60, 60);
  assert.equal(g.calls.cleared, 0);
  g.step(60, 12);
  assert.equal(g.calls.cleared, 1);
  g.play.skip(); g.step(60, 600);
  assert.equal(g.calls.cleared, 1);
  assert.equal(g.calls.over, 0);
  assert.equal(g.run.time, t);
  const breaks = g.names('break');
  assert.deepEqual(breaks.map((b) => b.last), [false, false, false, true]);
  for (const b of breaks) { assert.equal(b.mult, 1); assert.ok(b.pts > 0 && b.size && 'bull' in b && 'moving' in b); }
  assert.equal(g.run.score, breaks.reduce((n, b) => n + b.pts, 20));
  assert.equal(g.play.score, g.run.score);
  for (const b of g.names('bounce')) assert.equal(b.mult, 1);
});

small('a tap after the clearing hit hands over at once', () => {
  const g = rig(); g.start();
  for (let k = 0; k < 30 && g.run.hits < 3; k++) shot(g, angleFor(g, isHit) === null ? isPlant : (p) => p.hits.length === 1);
  uncover(g);
  assert.ok(g.play.shoot(angleFor(g, isHit)));
  g.until(() => g.run.hits === 4);
  g.play.skip();
  assert.equal(g.calls.cleared, 1);
});

small('every arrow is in the shot log, and the log adds up to the score', () => {
  const g = rig(); g.start();
  for (let n = 1; n <= 3; n++) {
    shot(g, isMiss);
    clearStage(g);
    if (n === 2) { g.play.skip(); }                      // a tap hands over at once
    g.until(() => g.calls.cleared === n);
    g.step(60, 600);                                     // the arrow may fly on while the curtain closes: still one line
    g.start(n + 1);
  }
  g.play.shoot(angleFor(g, isMiss));
  burnTo(g, 0.02);
  g.until(() => g.calls.over === 1);
  const sum = g.run.summary(), logs = g.run.logs;
  assert.equal(sum.stages, 3);
  assert.equal(logs.length, sum.shots);
  assert.equal(logs.reduce((n, l) => n + l.pts, 0) + 20 * sum.stages, sum.score);
  assert.equal(logs.filter((l) => l.left === 0).length, 3);
});

small('resting: only between arrows and once the clearing burst was seen, never in aim or flight', () => {
  const g = rig(); g.start();
  assert.equal(g.play.resting, false);
  g.s.home = false;
  assert.ok(g.play.shoot(angleFor(g, isPlant)));
  g.step(60, 2);
  assert.ok(g.ctx.flight && !g.play.resting);
  g.until(() => !g.ctx.flight);
  assert.equal(g.play.resting, true);
  g.s.home = true;
  g.until(() => g.ctx.state === 'aim');
  assert.equal(g.play.resting, false);
  for (let k = 0; k < 30 && g.run.hits < 3; k++) shot(g, angleFor(g, isHit) === null ? isPlant : (p) => p.hits.length === 1);
  uncover(g);
  g.play.shoot(angleFor(g, isHit));
  g.until(() => g.run.hits === 4);
  g.step(60, 20);
  assert.equal(g.play.resting, false);
  g.step(60, 30);
  assert.equal(g.play.resting, true);
  g.until(() => g.calls.cleared === 1);
  assert.equal(g.play.resting, false);
});

small('a hit in the last 5 s is slow also when it clears the stage and slowmo is near 1', () => {
  const slowest = (left) => {
    const g = rig(); g.start();
    for (let k = 0; k < 30 && g.run.hits < 3; k++) shot(g, angleFor(g, isHit) === null ? isPlant : (p) => p.hits.length === 1);
    uncover(g);
    g.play.shoot(angleFor(g, isHit));
    g.until(() => g.ctx.flight.s > g.ctx.flight.lastAt - 0.5);
    burnTo(g, left);
    g.until(() => g.run.hits === 4);
    let low = 1;
    for (let i = 0; i < 20; i++) { g.step(); low = Math.min(low, g.ctx.timeScale); }
    return low;
  };
  assert.equal(slowest(60), cfg.get('slowmo'));
  assert.equal(slowest(4), cfg.get('endSlow'));
});

small('next stage in the same realm starts clean', () => {
  const g = rig(); g.start();
  clearStage(g);
  g.until(() => g.calls.cleared === 1);
  g.start(2);
  assert.equal(g.ctx.stage.score, 2);
  clearStage(g);
  g.until(() => g.calls.cleared === 2);
});

const ended = (g) => {
  assert.equal(g.calls.over, 1);
  assert.equal(g.ctx.state, 'end');
  assert.equal(g.run.phase, 'over');
  assert.equal(g.names('timeup').length, 1);
  g.step(60, 120);
  assert.equal(g.calls.over, 1);
  assert.equal(g.calls.cleared, 0);
};

small('zero while aiming, with the last five seconds announced', () => {
  const g = rig(); g.start();
  burnTo(g, 5.5);
  g.until(() => g.calls.over === 1);
  assert.deepEqual(g.names('lastsec').map((e) => e.n), [5, 4, 3, 2, 1]);
  assert.equal(g.names('late').length, 0);
  ended(g);
  assert.equal(g.play.shoot(-1.5), false);
});

small('zero during a drag: the drag is dropped and the lift fires nothing', () => {
  const g = rig(); g.start();
  const ev = (y) => ({ pointerId: 1, button: 0, clientX: 100, clientY: y, timeStamp: g.ctx.rt * 1000, preventDefault() {} });
  g.handlers.pointerdown(ev(100)); g.handlers.pointermove(ev(220));
  burnTo(g, 0.2);
  g.until(() => g.calls.over === 1);
  assert.equal(g.play.dragging, false);
  assert.equal(g.ctx.aim, null);
  g.handlers.pointerup(ev(220));
  assert.equal(g.names('release').length, 0);
  ended(g);
});

small('zero while the camera comes home', () => {
  const g = rig(); g.start();
  g.s.home = false;
  g.play.shoot(angleFor(g, isPlant));
  g.until(() => !g.ctx.flight);
  burnTo(g, 0.2);
  g.step(60, 30);
  assert.equal(g.names('late').length, 0);
  ended(g);
});

small('zero in flight: the arrow flies on and counts double', () => {
  const g = rig(); g.start();
  uncover(g);
  g.play.shoot(angleFor(g, isHit));
  burnTo(g, 0.02);
  g.step(60, 2);
  assert.equal(g.names('late').length, 1);
  assert.ok(g.ctx.flight);
  assert.equal(g.calls.over, 0);
  g.until(() => g.calls.over === 1);
  const b = g.names('break')[0], base = cfg.get({ big: 'ptsBig', medium: 'ptsMed', small: 'ptsSmall' }[b.size]);
  assert.equal(b.pts, base * (b.bull ? 2 : 1) * (b.moving ? 2 : 1) * 2);
  assert.equal(g.names('late').length, 1);
  ended(g);
});

small('a late arrow that clears the stage ends the run, not the stage', () => {
  const g = rig(); g.start();
  for (let k = 0; k < 30 && g.run.hits < 3; k++) shot(g, angleFor(g, isHit) === null ? isPlant : (p) => p.hits.length === 1);
  uncover(g);
  g.play.shoot(angleFor(g, isHit));
  burnTo(g, 0.001);
  g.until(() => g.calls.over === 1);
  assert.equal(g.run.hits, 4);
  ended(g);
});

small('the miss that empties the clock ends the run at arrowend', () => {
  const g = rig(); g.start();
  g.play.shoot(angleFor(g, isMiss));
  burnTo(g, g.ctx.flight.path.len / g.ctx.flight.speed + 1);
  g.until(() => g.calls.over === 1);
  assert.equal(g.ctx.flight, null);
  assert.equal(g.run.time, 0);
  assert.equal(g.names('late').length, 0);
  ended(g);
});

small('slow motion never slows the clock: a second on screen costs a second', () => {
  const g = rig(); g.start();
  cfg.set('holdSlow', 0.2);
  g.play.shoot(angleFor(g, isMiss));
  const t = g.run.time;
  g.play.hold(true);
  g.step(60, 30);
  assert.ok(g.ctx.timeScale < 0.5 && g.ctx.flight);
  assert.ok(Math.abs(t - g.run.time - 0.5) < 1e-6);
});

small('fast-forward costs less time, never more', () => {
  const cost = (skip) => {
    const g = rig(); g.start();
    const t = g.run.time;
    g.play.shoot(angleFor(g, isPlant));
    if (skip) g.play.skip();
    g.until(() => g.ctx.state === 'aim');
    return t - g.run.time;
  };
  assert.ok(cost(true) < cost(false));
});

small('same hits, score and time at 30 and 120 fps', () => {
  const round = (fps) => {
    const g = rig(); g.start(1, fps);
    for (let k = 0; k < 30 && g.run.hits < 4; k++) {
      shot(g, angleFor(g, isHit) === null ? isPlant : isHit, fps);
    }
    g.until(() => g.calls.cleared === 1, fps);
    return { time: g.run.time, score: g.run.score, breaks: g.names('break') };
  };
  const a = round(30), b = round(120);
  assert.equal(a.breaks.length, b.breaks.length);
  assert.ok(a.score > 0);
  assert.ok(Math.abs(a.time - b.time) < 0.25, `${a.time} vs ${b.time}`);
});

small('a stage-shaping slider rebuilds and restarts the hit count; a points slider does not', () => {
  const g = rig(); g.start();
  uncover(g);
  shot(g, (p) => p.hits.length === 1);
  cfg.set('ptsBig', 50); g.step(60, 60);
  assert.equal(g.run.hits, 1);
  cfg.set('sizeBig', 1.6); g.step(60, 60);
  assert.equal(g.run.hits, 0);
  g.until(() => g.ctx.state === 'aim');
  assert.ok(g.ctx.stage.discs.every((d) => d.up));
  const t = g.run.time;
  g.step(60, 60);
  assert.ok(g.run.time < t);
  cfg.reset();
});

small('classic mode: the same event stream as HEAD', async () => {
  const src = fileURLToPath(new URL('../src/', import.meta.url));
  const old = execFileSync('git', ['show', 'HEAD:./play.js'], { cwd: src, encoding: 'utf8' })
    .replace(/from '\.\/([\w-]+\.js)'/g, (_, f) => `from '${pathToFileURL(path.join(src, f))}'`);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ga-head-'));
  fs.writeFileSync(path.join(dir, 'play.mjs'), old);
  const { createPlay: before } = await import(pathToFileURL(path.join(dir, 'play.mjs')));
  fs.rmSync(dir, { recursive: true });
  const round = (make) => {
    const g = rig({ attack: false, make });
    g.play.newStage(7);
    g.until(() => g.ctx.state === 'aim');
    for (let i = 0; i < 24 && g.ctx.state !== 'end'; i++) {
      g.play.shoot(-Math.PI * ((i * 7) % 24 + 0.5) / 24);
      if (i % 3 === 1) g.play.skip();
      if (i % 3 === 2) { g.play.hold(true); g.step(60, 20); g.play.hold(false); }
      g.until(() => g.ctx.state === 'aim' || g.ctx.state === 'end');
    }
    return { log: g.log, pops: g.s.pops, score: g.play.score, t: g.ctx.rt };
  };
  const a = round(before), b = round(createPlay);
  assert.ok(a.log.length > 10);
  assert.deepEqual(b, a);
});

// ---- slice 7: barriers ----
/** Stage n with every glass open; the first seed whose stage passes `want`. */
function barStage(n, want) {
  for (let seed = 1; seed <= 80; seed++) {
    const g = rig({ seed });
    cfg.set('plantCover', 0); cfg.set('barMix', 0);        // stage n holds type n
    g.play.startStage({ n, seed }); g.run.begin(n); g.until(() => g.ctx.state === 'aim');
    const got = want(g);
    if (got !== null && got !== false) return { g, got };
  }
  assert.fail('no such stage');
}

small('barriers come with score stages; each new kind gets one hint', () => {
  save.set('seenBars', []);
  const g = rig(), hints = [];
  g.run.on('hint', (e) => hints.push(e.type));
  g.start(1);
  const types = g.ctx.stage.barriers.map((b) => b.type);
  assert.ok(types.length >= 1);
  assert.deepEqual(hints, [types[0]]);
  assert.deepEqual(g.run.barriers[1], types);
  g.play.startStage({ n: 1, seed: 7 });
  assert.equal(hints.length, 1);
  cfg.set('barriers', 0); g.play.startStage({ n: 1, seed: 7 });
  assert.equal(g.ctx.stage.barriers, undefined);
  cfg.reset();
});

small('a barrier slider rebuilds the stage', () => {
  const g = rig(); g.start();
  const n = g.names('stage').length;
  cfg.set('barriers', 0); g.step(60, 60);
  assert.equal(g.names('stage').length, n + 1);
  assert.equal(g.ctx.stage.barriers, undefined);
  cfg.reset();
});

small('the movers stand while the run clock is stopped', () => {
  const g = rig();
  g.play.startStage({ n: 1, seed: 7 }); g.run.begin(1);
  const t0 = g.ctx.stage.t;
  g.step(60, 30);
  assert.equal(g.ctx.stage.t, t0);
  g.until(() => g.ctx.state === 'aim');
  const t1 = g.ctx.stage.t;
  g.step(60, 30);
  assert.ok(g.ctx.stage.t > t1);
  g.s.overlay = true;
  const t2 = g.ctx.stage.t;
  g.step(60, 30);
  assert.equal(g.ctx.stage.t, t2);
});

small('the aim line is traced anew each frame while barriers stand', () => {
  const g = rig(); g.start();
  const ev = (y) => ({ pointerId: 1, button: 0, clientX: 100, clientY: y, timeStamp: g.ctx.rt * 1000, preventDefault() {} });
  g.handlers.pointerdown(ev(100)); g.handlers.pointermove(ev(220)); g.step();
  const first = g.ctx.aim.path;
  g.step();
  assert.notEqual(g.ctx.aim.path, first);
});

small('a ring arms x2 and the next glass takes it, with its own pop and log', () => {
  const { g, got } = barStage(4, (g) => (g.ctx.stage.barriers?.some((b) => b.type === 'ring') ? angleFor(g, (p) => p.hits.some((h) => h.x2)) : null));
  const x2 = [];
  g.run.on('x2', (e) => x2.push(e.on));
  assert.ok(g.play.shoot(got));
  g.until(() => !g.ctx.flight);
  assert.deepEqual(x2, [true, false]);
  assert.equal(g.names('ring').length, 1);
  const b = g.names('break').filter((e) => e.x2);
  assert.equal(b.length, 1);
  const base = cfg.get({ big: 'ptsBig', medium: 'ptsMed', small: 'ptsSmall' }[b[0].size]);
  assert.equal(b[0].pts, base * (b[0].bull ? 2 : 1) * (b[0].moving ? 2 : 1) * 2);
  assert.ok(g.s.pops.some((t) => t.endsWith('\u00d72 ring')));
  const log = g.run.logs.at(-1);
  assert.ok(log.bars.includes('ring') && log.use.ring === 1);
  assert.equal(g.run.summary().rings, 1);
  cfg.reset();
});

small('portal and bar bounces reach the bus', () => {
  const portal = barStage(6, (g) => angleFor(g, (p) => p.events.some((e) => e.type === 'portal')));
  portal.g.play.shoot(portal.got);
  portal.g.until(() => !portal.g.ctx.flight);
  const e = portal.g.names('portal')[0];
  for (const k of ['from', 'to', 'dirIn', 'dirOut']) assert.ok(Number.isFinite(e[k].x) && Number.isFinite(e[k].z), k);
  const wall = barStage(1, (g) => angleFor(g, (p) => p.path.bounces.some((b) => b.kind === 'bar')));
  wall.g.play.shoot(wall.got);
  wall.g.until(() => !wall.g.ctx.flight);
  const b = wall.g.names('bounce').find((b) => b.kind === 'bar');
  assert.ok(b.bar >= 0 && b.barType === 'slide' && b.free === false);
  cfg.reset();
});

// ---- slice 8: Big stage ----
small('Big stage (own process)', () => {
  const env = { ...process.env, GA_BIG: '1' };
  delete env.NODE_TEST_CONTEXT;
  execFileSync(process.execPath, ['--test', fileURLToPath(import.meta.url)], { env, stdio: 'pipe' });
});

big('Big: 300 s run, 10 glass, Big bounces and flight length', () => {
  const g = rig(); g.start();
  assert.equal(g.ctx.stage.size, 'big');
  assert.equal(g.ctx.stage.discs.length, 10);
  assert.equal(g.ctx.stage.need, 4);
  assert.equal(g.run.size, 'big');
  assert.ok(g.run.time > 299 && g.run.time <= 300);
  g.play.shoot(angleFor(g, isMiss) ?? -1.5);
  assert.ok(g.ctx.flight.path.len <= 124 + 1e-6 && g.ctx.flight.path.bounces.length <= 8);
});

big('Big: the glassBig slider rebuilds the stage', () => {
  const g = rig(); g.start();
  cfg.set('glassBig', 6); g.step(60, 60);
  assert.equal(g.ctx.stage.discs.length, 6);
  cfg.reset();
});

big('Big: the 4th hit clears with 6 glass standing, a 5th break in that flight pays nothing', () => {
  const two = (p) => p.hits.length >= 2;
  let g = null, last = null;
  for (let seed = 1; seed <= 40 && last === null; seed++) {
    g = rig({ seed }); cfg.set('plantCover', 0); g.start();
    for (let k = 0; k < 20 && g.run.hits < 3; k++) {
      if (angleFor(g, (p) => p.hits.length === 1) === null) break;
      shot(g, (p) => p.hits.length === 1);
    }
    if (g.run.hits !== 3) continue;
    /* an angle that would break two or more if the stage did not end at the 4th */
    const need = g.ctx.stage.need;
    g.ctx.stage.need = 10;
    last = angleFor(g, two);
    g.ctx.stage.need = need;
  }
  assert.notEqual(last, null, 'no stage with a double shot');
  const score = g.run.score;
  assert.ok(g.play.shoot(last));
  g.until(() => g.calls.cleared === 1);
  g.step(60, 900);
  const breaks = g.names('break');
  assert.equal(breaks.length, 4);
  assert.deepEqual(breaks.map((b) => b.last), [false, false, false, true]);
  assert.equal(R.standing(g.ctx.stage), 6);
  assert.ok(R.cleared(g.ctx.stage));
  assert.equal(g.run.score, score + breaks[3].pts + 20);
  assert.equal(g.play.shoot(-1.5), false);
  const log = g.run.logs.at(-1);
  assert.equal(log.hall.length, 1);
  assert.ok([1, 2, 3].includes(log.hall[0]));
  cfg.reset();
});

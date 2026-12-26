// Run: node --test tests/cover.test.mjs   Slice 4: plants hide the glass.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import * as L from '../src/layout.js';
import * as R from '../src/rules.js';
import * as C from '../src/config.js';
import { createPlay } from '../src/play.js';

const { WORLDS, BOW, LEVEL_IDS, mulberry32 } = L;
const stage = (id, seed, cover = WORLDS[id].cover, o) => R.makeStage(seed, { twist: WORLDS[id].twist, cover, ...o });
const aimAt = (d) => Math.atan2(d.z - BOW.z, d.x - BOW.x);
const bare = (st) => ({ ...st, discs: st.discs.map(({ cover, ...d }) => d), cover: 0 });
const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) <= e, `${a} is not ${b}`);
/** First shot of a fan that satisfies ok(plan). */
function find(st, ok, n = 2000, opts) {
  for (let i = 0; i < n; i++) { const p = R.planShot(st, -Math.PI * (i + 0.5) / n, opts); if (ok(p)) return p; }
  return null;
}

test('data: cover per world in menu order, four tweaks', () => {
  assert.deepEqual(LEVEL_IDS.map((id) => WORLDS[id].cover), [0.5, 0.56, 0.62, 0.68, 0.74, 0.8, 0.86, 0.92, 0.96, 1]);
  const t = C.TWEAKS.filter((d) => d.group === 'Plants');
  assert.deepEqual(t.map((d) => [d.key, d.def, d.min, d.max]), [['plantCover', 1, 0, 1.5], ['plantFx', 0, 0, 4], ['plantArrows', 1, 0, 2], ['glint', 1, 0, 2]]);
  assert.equal(t[1].names.length, 5);
});

test('cover off: every plan and stage of all worlds is byte-identical to the game before plants', () => {
  const h = createHash('sha256');
  for (const id of LEVEL_IDS) for (let seed = 1; seed <= 40; seed++) {
    const st = stage(id, seed, 0), rnd = mulberry32(seed);
    assert.ok(st.cover === 0 && st.discs.every((d) => d.cover === false));
    for (let k = 0; k < 6; k++) {
      const p = R.planShot(st, -Math.PI * rnd());
      h.update(JSON.stringify([p, st], (key, v) => (typeof v === 'number' ? +v.toFixed(6) : v)));
      R.settle(st, p); R.tick(st, 1);
    }
  }
  /* taken from rules.js as it was before slice 4; a deliberate change of rules or layouts needs a new one */
  assert.equal(h.digest('hex'), 'e9ca735da196b57adee56356db709c652d1037517ec0300458a88e2784e82641');
});

test('cover: same layout, the flight stops where it enters the disc, everything before is unchanged', () => {
  let stops = 0, bounced = 0;
  for (const id of LEVEL_IDS) for (let seed = 1; seed <= 40; seed++) {
    const st = stage(id, seed), was = stage(id, seed, 0), rnd = mulberry32(seed);
    assert.deepEqual(bare(st), bare({ ...was, cover: 0 }));
    R.tick(st, rnd() * 9); R.tick(was, st.t || 0);
    for (let k = 0; k < 20; k++) {
      const a = -Math.PI * rnd(), p = R.planShot(st, a), q = R.planShot(was, a);
      if (!p.stop) { assert.deepEqual(p, q); continue; }
      stops++;
      const e = p.events.at(-1), g = p.path.segs.at(-1), end = R.at(p.path, p.path.len), t = p.t0 + p.path.len / p.speed, d = st.discs[p.stop.disc];
      assert.deepEqual([e.type, e.disc, e.at, e.pts, e.seg], ['cover', p.stop.disc, p.stop.at, 0, p.path.segs.length - 1]);
      near(p.path.len, e.at); near(g.s0 + g.len, e.at);
      const s = d.drift ? Math.sin(d.drift.w * t + d.drift.ph) : 0, cx = d.drift ? d.x0 + d.drift.ax * s : d.x, cz = d.drift ? d.z0 + d.drift.az * s : d.z;
      near(Math.hypot(end.x - cx, end.z - cz), st.R, 1e-5);
      assert.equal(p.speed, q.speed);
      assert.equal(p.path.bounces.length, p.path.segs.length - 1);
      assert.deepEqual(p.path.bounces, q.path.bounces.slice(0, p.path.bounces.length));
      assert.equal(p.hits.length, 0);                     // all plants standing: no glass breaks
      assert.ok(p.events.every((x) => x.at <= e.at));
      assert.equal(p.pts, p.events.reduce((n, x) => n + (x.pts || 0), 0));
      assert.equal(p.mult, R.multAt(p.path.bounces.length, 0));
      assert.ok(p.left === 4 && p.lastAt === -1);
      if (p.path.bounces.length) bounced++;
    }
  }
  assert.ok(stops > 800 && bounced > 100, `${stops} ${bounced}`);
});

test('glass already bare on the way still breaks and flies on; the next shot takes the glass', () => {
  let seen = 0;
  for (let seed = 1; seed <= 60 && seen < 20; seed++) {
    const st = stage('hall', seed), p = find(stage('hall', seed, 0), (q) => q.hits.length >= 2, 600);
    if (!p) continue;
    seen++;
    const [first, second] = p.hits;
    st.discs[first.disc].cover = false;
    const q = R.planShot(st, p.angle);
    assert.deepEqual(q.hits.map((h) => h.disc), [first.disc]);
    assert.equal(q.stop.disc, second.disc);
    assert.deepEqual([q.pts, q.left, q.mult], [q.hits[0].pts, 3, R.multAt(q.path.bounces.length, 1)]);
    R.settle(st, q);
    assert.ok(!st.discs[first.disc].up && st.discs[second.disc].up && !st.discs[second.disc].cover);
    const next = R.planShot(st, p.angle);
    assert.ok(next.hits.some((h) => h.disc === second.disc));
  }
  assert.ok(seen >= 20);
});

test('forge: fire does not burn the plants, the lid waits under them', () => {
  let seen = 0;
  for (let seed = 1; seed <= 80 && seen < 10; seed++) {
    const st = stage('forge', seed);
    const p = find(st, (q) => q.stop && st.discs[q.stop.disc].lid && q.events.some((e) => e.type === 'fire'));
    if (!p) continue;
    seen++;
    assert.ok(!p.events.some((e) => e.type === 'lid' || e.type === 'break') && p.pts === 0);
    R.settle(st, p);
    const d = st.discs[p.stop.disc];
    assert.ok(d.up && d.lid && !d.cover);
    const q = R.planShot(st, p.angle);
    assert.ok(q.hits.some((h) => h.disc === p.stop.disc));       // the burning arrow takes lid and glass now
  }
  assert.ok(seen >= 10, String(seen));
});

test('drift: the entry into moving plants equals a 1 mm march, at slow and fast arrows', () => {
  let seen = 0;
  for (const id of ['clouds', 'river']) for (let seed = 1; seed <= 80; seed++) {
    const st = stage(id, seed), rnd = mulberry32(seed); R.tick(st, rnd() * 20);
    const p = R.planShot(st, -Math.PI * rnd(), { speed: [4, 12, 45][seed % 3] }), off = stage(id, seed, 0); R.tick(off, st.t);
    const q = R.planShot(off, p.angle, { speed: p.speed });
    let first = null;
    for (const g of q.path.segs) {
      for (let k = 0; k <= g.len && !first; k += 0.001) {
        const t = p.t0 + (g.s0 + k) / p.speed;
        st.discs.forEach((d, i) => {
          const s = Math.sin(d.drift.w * t + d.drift.ph);
          if (!first && Math.hypot(g.x + g.dx * k - d.x0 - d.drift.ax * s, g.z + g.dz * k - d.z0 - d.drift.az * s) <= st.R) first = { disc: i, at: g.s0 + k };
        });
      }
      if (first) break;
    }
    if (!p.stop) { assert.ok(!first || Math.abs(first.at - p.path.len) < 0.3); continue; }   // only a graze under ring 1
    seen++;
    assert.equal(p.stop.disc, first.disc);
    near(p.stop.at, first.at, 0.002);
  }
  assert.ok(seen > 40, String(seen));
});

test('clearing stays possible with 4 + 4 arrows: hall and fields 200 seeds, every twist world 25', () => {
  for (const id of LEVEL_IDS) {
    const n = id === 'hall' || id === 'fields' ? 200 : 25;
    let ok = 0;
    for (let seed = 1; seed <= n; seed++) if (R.solvable(stage(id, seed), 8, 240)) ok++;
    assert.ok(ok >= n * 0.96, `${id} ${ok}/${n}`);
  }
});

test('pickFx: 1..4, all four appear, never the last one again, same input same answer', () => {
  const seen = new Set();
  for (let seed = 1; seed <= 200; seed++) {
    let last = 0;
    for (let n = 0; n < 20; n++) {
      const fx = R.pickFx(seed, n, last);
      assert.ok(Number.isInteger(fx) && fx >= 1 && fx <= 4 && fx !== last);
      assert.equal(fx, R.pickFx(seed, n, last));
      seen.add(fx); last = fx;
    }
  }
  assert.equal(seen.size, 4);
});

// ---- play.js on a stub ctx ----
function stub(level, seed, over = {}) {
  const T = { ...R.RULES, holdMs: 180, holdSlow: 0.5, aimLen: 8, pullMin: 40, slowmo: 0.16, regrow: 2.2, plantCover: 1, plantFx: 0, plantArrows: 1, ...over };
  const on = {}, log = [], maps = {};
  class V3 { constructor(x = 0, y = 0, z = 0) { this.set(x, y, z); } set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; } }
  const ctx = { renderer: { domElement: { style: {}, addEventListener() {} } }, seed, level, view: 'top', time: 0, rt: 0, timeScale: 1,
    reduced: false, tw: (k) => T[k], focus: new V3(), stage: null, flight: null, aim: null, state: 'menu',
    bus: { on: (n, f) => { (on[n] ||= []).push(f); }, emit: (n, d) => { if (n !== 'arrowmove' && n !== 'draw') log.push([n, { ...d }]); (on[n] || []).forEach((f) => f(d)); } },
    api: { ui: { save: { get: (k) => maps[k], set: (k, v) => { maps[k] = v; } } } } };
  const play = ctx.api.play = createPlay(ctx);
  const run = (sec, real = 1 / 60) => { for (let t = 0; t < sec; t += real) { const dt = Math.min(0.05, real * ctx.timeScale); ctx.rt += real; ctx.time += dt; play.update(dt); } };
  play.newStage(seed); run(2.6); assert.equal(ctx.state, 'aim'); log.length = 0;
  return { ctx, play, run, log, T };
}
const got = (g, name) => g.log.filter((l) => l[0] === name).map((l) => l[1]);

test('play: arrows count, thickness and extra arrows; a changed slider rebuilds the same yard', () => {
  assert.equal(stub('hall', 7).play.arrows, 8);
  assert.equal(stub('hall', 7, { plantArrows: 2 }).play.arrows, 12);
  assert.equal(stub('hall', 7, { plantArrows: 0, arrows: 6 }).play.arrows, 6);
  const off = stub('hall', 7, { plantCover: 0 });
  assert.deepEqual([off.play.arrows, off.ctx.stage.cover], [4, 0]);
  assert.equal(stub('storm', 7, { plantCover: 1.5 }).ctx.stage.cover, 1.2);
  const g = stub('hall', 7), xs = g.ctx.stage.discs.map((d) => d.x);
  g.T.plantCover = 0; g.run(3);
  assert.deepEqual([g.play.arrows, g.ctx.stage.cover, g.ctx.seed], [4, 0, 7]);
  assert.deepEqual(g.ctx.stage.discs.map((d) => d.x), xs);
  g.T.plantCover = 0.5; g.run(3);
  assert.deepEqual([g.play.arrows, g.ctx.stage.cover], [8, 0.25]);
});

test('play: cover event before arrowend, effects vary, then the glass breaks and the round is won', () => {
  const g = stub('hall', 7), fx = [];
  for (let i = 0; i < 4; i++) {
    const d = g.ctx.stage.discs.find((x) => x.cover), p = find(g.ctx.stage, (q) => q.stop && !q.hits.length && g.ctx.stage.discs[q.stop.disc] === d);
    g.log.length = 0;
    assert.ok(g.play.shoot(p.angle));
    assert.deepEqual(g.ctx.flight.stop, p.stop);
    g.run(6);
    const names = g.log.map((l) => l[0]), c = got(g, 'cover');
    assert.equal(c.length, 1);
    assert.ok(names.indexOf('cover') < names.indexOf('arrowend') && !names.includes('break'));
    assert.deepEqual([c[0].disc, c[0].ring], [p.stop.disc, p.events.at(-1).ring]);
    near(Math.hypot(c[0].pos.x - g.ctx.stage.discs[c[0].disc].x, c[0].pos.z - g.ctx.stage.discs[c[0].disc].z), g.ctx.stage.R);
    assert.equal(got(g, 'shotdone')[0].covers, 1);
    assert.equal(g.play.session.shots.at(-1).cover, 1);
    assert.equal(d.cover, false);
    fx.push(c[0].fx);
  }
  assert.ok(fx.every((f, i) => f >= 1 && f <= 4 && f !== fx[i - 1]));
  assert.equal(g.play.session.covers, 4);
  while (R.standing(g.ctx.stage) && g.play.arrows) { g.play.shoot(find(g.ctx.stage, (q) => q.hits.length).angle); g.run(8); }
  assert.ok(got(g, 'end')[0].win);
  assert.equal(got(g, 'shotdone').at(-1).covers, 0);
  assert.equal(g.play.session.shots.at(-1).cover, undefined);
});

test('play: a chosen effect is always that one; cover off emits none', () => {
  const g = stub('hall', 7, { plantFx: 3 });
  for (let i = 0; i < 2; i++) { g.play.shoot(find(g.ctx.stage, (q) => q.stop).angle); g.run(6); }
  assert.deepEqual(got(g, 'cover').map((c) => c.fx), [3, 3]);
  const off = stub('hall', 7, { plantCover: 0 });
  off.play.shoot(aimAt(off.ctx.stage.discs[0])); off.run(6);
  assert.ok(!got(off, 'cover').length && got(off, 'break').length && got(off, 'shotdone')[0].covers === 0);
});

test('play: a shot into drifting plants ends the same at 60 and 8 frames a second', () => {
  const end = (real) => {
    const g = stub('river', 11);
    g.play.session.fxSalt = 5;   // new on every page load; the frame rate must not matter for the same one
    g.play.shoot(find(g.ctx.stage, (q) => q.stop).angle); g.run(8, real);
    const c = got(g, 'cover')[0];
    return [g.play.session.shots.at(-1), c.disc, c.pos.x, c.pos.z, c.fx];
  };
  assert.deepEqual(end(1 / 60), end(1 / 8));
});

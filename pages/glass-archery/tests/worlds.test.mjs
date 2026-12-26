// Run: node --test tests/worlds.test.mjs   The eight twists of slice 3: exact hits, frame rate and hold independence,
// fair yards over the whole motion, win rates. Balance table: node tests/worlds.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../src/layout.js';
import * as R from '../src/rules.js';
import { createPlay } from '../src/play.js';

const { WORLDS, BOW, YARD, mulberry32 } = L, SEEDS = 200;
const NEW = L.LEVEL_IDS.filter((id) => id !== 'hall' && id !== 'fields');
const stage = (id, seed, o) => R.makeStage(seed, { twist: WORLDS[id].twist, ...o });
const count = (p, type) => p.events.filter((e) => e.type === type).length;
const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) <= e, `${a} is not ${b}`);
const lab = (twist, over = {}) => ({ seed: 1, R: L.DISC_R, twist, t: 0, still: 0, blocks: [],
  discs: [[-4, -5], [4, -5], [-4, -2], [4, -2]].map(([x, z]) => ({ x, z, x0: x, z0: z, up: true })), ...over });

// ---- play.js on a stub ctx ----
function stub(level, seed, over = {}) {
  const T = { ...R.RULES, holdMs: 180, holdSlow: 0.5, aimLen: 8, pullMin: 40, slowmo: 0.16, regrow: 2.2, ...over };
  const on = {}, dom = {}, log = [], maps = {};
  class V3 { constructor(x = 0, y = 0, z = 0) { this.set(x, y, z); } set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; } }
  const ctx = { renderer: { domElement: { style: {}, addEventListener: (n, f) => { dom[n] = f; } } },
    seed, level, view: 'top', time: 0, rt: 0, timeScale: 1, reduced: false, tw: (k) => T[k], focus: new V3(), stage: null, flight: null, aim: null, state: 'menu',
    bus: { on: (n, f) => { (on[n] ||= []).push(f); }, emit: (n, d) => { if (n !== 'arrowmove' && n !== 'draw') log.push([n, { ...d }]); (on[n] || []).forEach((f) => f(d)); } },
    api: { ui: { save: { get: (k) => maps[k], set: (k, v) => { maps[k] = v; } } } } };
  const play = ctx.api.play = createPlay(ctx);
  let scale = 1;
  const run = (sec, real = 1 / 60) => { for (let t = 0; t < sec; t += real) { scale += (ctx.timeScale - scale) * 0.3; const dt = Math.min(0.05, real * scale); ctx.rt += real; ctx.time += dt; play.update(dt); } };
  const ev = (n, x, y, t) => dom[n]({ pointerId: 1, clientX: x, clientY: y, timeStamp: t, button: 0, preventDefault() {} });
  play.newStage(seed); run(2.6); assert.equal(ctx.state, 'aim'); log.length = 0;
  return { ctx, play, run, ev, log };
}

test('mirror: the ray meets a turned box where a fine march does, and leaves by the mirror law', () => {
  const rnd = mulberry32(3); let hits = 0;
  for (let n = 0; n < 8000; n++) {
    const w = 1 + rnd() * 2, h = 0.2 + rnd() * 0.5, ang = rnd() * 7, cx = rnd() * 4 - 2, cz = rnd() * 6;
    const b = { kind: 'mirror', x: cx - w / 2, z: cz - h / 2, w, h, cx, cz, ang }, a = -Math.PI * rnd(), dx = Math.cos(a), dz = Math.sin(a);
    const inside = (k) => { const px = BOW.x + dx * k - cx, pz = BOW.z + dz * k - cz; return Math.abs(px * Math.cos(ang) + pz * Math.sin(ang)) < w / 2 && Math.abs(pz * Math.cos(ang) - px * Math.sin(ang)) < h / 2; };
    const hit = R.cast(BOW.x, BOW.z, dx, dz, [b]);
    if (hit.block < 0) { for (let k = 0; k < hit.t; k += 0.05) assert.ok(!inside(k)); continue; }
    hits++;
    assert.ok(!inside(hit.t - 1e-6)); for (let k = 0; k < hit.t; k += 0.05) assert.ok(!inside(k));
    near(Math.hypot(hit.nx, hit.nz), 1, 1e-12); assert.ok(hit.nx * dx + hit.nz * dz < 0);
    const { segs: [g, q] } = R.trace(BOW.x, BOW.z, a, 1, 40, [b]), k = 2 * (dx * hit.nx + dz * hit.nz);
    near(q.dx, dx - k * hit.nx, 1e-12); near(q.dz, dz - k * hit.nz, 1e-12); near(g.len, hit.t, 1e-12);
  }
  assert.ok(hits > 300, String(hits));
  /* at angle 0 a mirror answers exactly as a plain box */
  const box = { x: -1, z: 3, w: 2, h: 0.5 }, m = { ...box, kind: 'mirror', cx: 0, cz: 3.25, ang: 0 };
  for (let a = -0.1; a > -3; a -= 0.013) R.trace(BOW.x, BOW.z, a, 3, 60, [m]).segs.forEach((g, i) => { const q = R.trace(BOW.x, BOW.z, a, 3, 60, [box]).segs[i]; near(g.x, q.x, 1e-9); near(g.dz, q.dz, 1e-9); });
});

test('trunk: hit on the circle, reflected on its true normal, never entered', () => {
  const rnd = mulberry32(4); let hits = 0;
  for (let n = 0; n < 3000; n++) {
    const r = 0.3 + rnd() * 0.5, cx = rnd() * 6 - 3, cz = rnd() * 10 - 4, b = { kind: 'round', x: cx - r, z: cz - r, w: 2 * r, h: 2 * r, cx, cz, r };
    const p = R.trace(BOW.x, BOW.z, -Math.PI * rnd(), 4, 60, [b]);
    for (const g of p.segs) { const k = Math.max(0, Math.min(g.len, (cx - g.x) * g.dx + (cz - g.z) * g.dz)); assert.ok(Math.hypot(g.x + g.dx * k - cx, g.z + g.dz * k - cz) > r - 1e-6); }
    for (const q of p.bounces) if (q.kind === 'block') {
      hits++; near(Math.hypot(q.x - cx, q.z - cz), r); near(q.nx, (q.x - cx) / r); near(q.nz, (q.z - cz) / r);
      const i = p.segs[q.seg - 1], o = p.segs[q.seg]; near(i.dx * q.nx + i.dz * q.nz, -(o.dx * q.nx + o.dz * q.nz)); near(i.dx * q.nz - i.dz * q.nx, o.dx * q.nz - o.dz * q.nx);
    }
  }
  assert.ok(hits > 300);
});

test('clouds and river: hits on moving glass equal a 1 mm march, at slow and fast arrows', () => {
  let seen = 0;
  for (const id of ['clouds', 'river']) for (let seed = 1; seed <= 60; seed++) {
    const st = stage(id, seed), rnd = mulberry32(seed); R.tick(st, rnd() * 20);
    const speed = [4, 12, 45][seed % 3], p = R.planShot(st, -Math.PI * rnd(), { speed }), got = new Map(p.hits.map((h) => [h.disc, h]));
    st.discs.forEach((d, i) => {
      let first = null;                                              // closest point of the first segment that touches
      for (const g of p.path.segs) {
        let low = 9, at = 0;
        for (let k = 0; k <= g.len; k += 0.001) {
          const q = Math.sin(d.drift.w * (st.t + (g.s0 + k) / p.speed) + d.drift.ph);
          const m = Math.hypot(g.x + g.dx * k - d.x0 - d.drift.ax * q, g.z + g.dz * k - d.z0 - d.drift.az * q);
          if (m < low) { low = m; at = g.s0 + k; }
        }
        if (low <= st.R - 1e-4) { first = { low, at }; break; }
        if (low <= st.R + 1e-4) return;                              // a graze this fine is left out of the check
      }
      assert.equal(got.has(i), !!first, `${id} ${seed} disc ${i}`);
      if (!first) return;
      seen++;
      near(got.get(i).at, first.at, 0.05);
      assert.ok(Math.abs(got.get(i).ring - R.ringScore(first.low, st.R)) <= (Math.abs(first.low / st.R * 10 % 1 - 0.5) > 0.49 ? 1 : 0));
    });
    const copy = JSON.stringify(st); R.planShot(st, -1); assert.equal(JSON.stringify(st), copy);
  }
  assert.ok(seen > 60, String(seen));
});

test('lake: ice walls speed the arrow (x1.3, cap 3), near wall and blockers do not, and nothing else changes', () => {
  const o = { bounces: 5, flightLen: 4 }; let top = 0;
  for (let seed = 1; seed <= 100; seed++) {
    const st = stage('lake', seed), plain = R.makeStage(seed, { twist: {} }), p = R.planShot(st, -0.3 - seed * 0.025, o), q = R.planShot(plain, p.angle, o);
    assert.deepEqual([p.path, p.hits, p.pts], [q.path, q.hits, q.pts]);
    let n = 0;
    for (const e of p.events) if (e.type === 'bounce') { if (e.bounce.kind === 'wall') n++; near(e.boost, Math.min(3, 1.3 ** n), 1e-9); top = Math.max(top, e.boost); }
  }
  assert.ok(top === 3);
  const g = stub('lake', 5), seen = []; let last = 12;
  g.ctx.bus.on('bounce', (e) => { if (e.kind === 'wall') last = Math.min(36, last * 1.3); near(g.ctx.flight.speed, last, 1e-9); seen.push(last); });
  for (let a = -0.4; g.ctx.state === 'aim' && a > -2.8; a -= 0.7) { last = 12; g.play.shoot(a); near(g.ctx.flight.speed, 12); g.run(9); }
  assert.ok(seen.some((v) => v > 12));
});

test('river: a dark lantern pays once a stage, stays lit, and never bends the arrow', () => {
  const tw = WORLDS.river.twist, st = lab(tw, { lanterns: [{ x: 0.3, z: 8, r: 0.45, lit: false }, { x: 0.5, z: 5, r: 0.45, lit: false }] });
  const a = -Math.PI / 2, p = R.planShot(st, a, { bounces: 0 });
  assert.deepEqual(p.events.map((e) => [e.type, e.i, e.pts]), [['lantern', 0, 5]]); near(p.events[0].at, BOW.z - 8); assert.equal(p.pts, 5);
  assert.deepEqual(p.path, R.trace(BOW.x, BOW.z, a, 0, 2.2 * YARD.h, []));
  R.settle(st, p); assert.ok(st.lanterns[0].lit && !st.lanterns[1].lit);
  assert.equal(count(R.planShot(st, a, { bounces: 0 }), 'lantern'), 0);
  for (let seed = 1; seed <= SEEDS; seed++) assert.equal(stage('river', seed).lanterns.length, 5);
});

test('forge: a cold arrow takes only the lid, a burning one lid and glass in one pass; the fire is out next shot', () => {
  const tw = WORLDS.forge.twist, a = -Math.PI / 2, mk = (fires) => { const s = lab(tw, { fires }); s.discs.forEach((d) => { d.lid = false; }); Object.assign(s.discs[0], { x: 0.3, z: 6, lid: true }); Object.assign(s.discs[1], { x: 0, z: 2 }); return s; };
  const cold = mk([{ x: 0, z: 4, r: 0.75 }]), p = R.planShot(cold, a, { bounces: 0 });
  assert.deepEqual(p.events.map((e) => e.type), ['lid', 'fire', 'break']); assert.equal(p.hits[0].disc, 1); assert.equal(p.hits[0].mult, 1);
  assert.equal(p.pts, p.events[0].ring + 10); near(p.events[1].at, BOW.z - 4.75);
  R.settle(cold, p); assert.ok(cold.discs[0].up && !cold.discs[0].lid && !cold.discs[1].up);
  assert.deepEqual(R.planShot(cold, a, { bounces: 0 }).hits.map((h) => h.disc), [0]);
  const hot = mk([{ x: 0.2, z: 10, r: 0.75 }]), q = R.planShot(hot, a, { bounces: 0 });
  assert.deepEqual(q.events.map((e) => [e.type, e.disc]), [['fire', undefined], ['lid', 0], ['break', 0], ['break', 1]]);
  assert.equal(q.events[1].at, q.events[2].at); assert.equal(q.hits[1].mult, 2);
  for (let seed = 1; seed <= SEEDS; seed++) {
    const st = stage('forge', seed); assert.equal(st.fires.length, 2); assert.equal(st.discs.filter((d) => d.lid).length, 2);
    for (const f of st.fires) for (const d of st.discs) assert.ok(Math.hypot(f.x - d.x, f.z - d.z) > f.r + st.R);
  }
});

test('moon: one more bounce and 1.4 x the path; storm: only the clock', () => {
  let more = 0;
  for (let seed = 1; seed <= 60; seed++) {
    const m = stage('moon', seed), s = stage('storm', seed), a = -0.4 - seed * 0.035, p = R.planShot(m, a);
    assert.deepEqual(p.path, R.trace(BOW.x, BOW.z, a, 3, 2.2 * 1.4 * YARD.h, m.blocks)); if (p.path.bounces.length === 3) more++;
    const q = R.planShot(s, a); R.tick(s, 4); assert.equal(s.t, 4); const r = R.planShot(s, a);
    assert.deepEqual([q.path, q.events], [r.path, r.events]);
  }
  assert.ok(more > 30);
});

test('clock: runs at rest, follows the path in flight, mirrors stand still while the arrow flies and do not jump after', () => {
  for (const id of ['clouds', 'desert', 'river']) {
    const g = stub(id, 11), st = g.ctx.stage, t0 = st.t; g.run(1); near(st.t, t0 + 1, 0.03);
    const angs = () => st.blocks.map((b) => b.ang), at0 = st.t, ang = angs();
    g.play.shoot(-1.2); const speed = g.ctx.flight.speed; g.run(0.7); g.play.hold(true);
    for (let i = 0; i < 2000 && g.ctx.flight; i++) { near(st.t, at0 + g.ctx.flight.s / speed, 1e-9); assert.deepEqual(angs(), ang); g.run(1 / 60); }
    const b = angs(); g.run(1 / 60);
    if (id === 'desert') b.forEach((v, i) => assert.ok(Math.abs(angs()[i] - v) < 0.35 * 0.06));
    st.discs.forEach((d) => { if (d.drift) near(d.x, d.x0 + d.drift.ax * Math.sin(d.drift.w * st.t + d.drift.ph), 1e-9); });
  }
});

test('play: same events and points at 144, 60, 5 fps, held, skipped, reduced motion and third view, in every world', () => {
  const keep = ['bounce', 'break', 'lantern', 'fire', 'lid', 'shotdone'], seen = {};
  for (const id of NEW) for (let seed = 1; seed <= 12; seed++) {
    let want = null, after = null;
    for (const mode of ['60', '144', '5', 'hold', 'skip', 'calm', 'third']) {
      const g = stub(id, seed), real = mode === '144' ? 1 / 144 : mode === '5' ? 0.2 : 1 / 60;
      R.tick(g.ctx.stage, seed * 0.7 - (g.ctx.stage.t - 2.2)); g.ctx.reduced = mode === 'calm'; g.ctx.view = mode === 'third' ? 'third' : 'top';
      const st = JSON.stringify(g.ctx.stage), plan = R.planShot(g.ctx.stage, -0.35 - seed * 0.2);
      g.play.shoot(plan.angle);
      if (mode === 'hold') { g.run(0.1); g.play.hold(true); } if (mode === 'skip') { g.run(0.1); g.play.skip(); }
      for (let i = 0; i < 9000 && g.ctx.flight; i++) g.run(real / 2, real);
      const got = g.log.filter((l) => keep.includes(l[0])).map(([n, d]) => JSON.stringify([n, d]));
      const left = JSON.stringify([g.ctx.stage.discs.map((d) => [d.up, d.lid]), g.ctx.stage.lanterns, g.play.score]);
      if (!want) { want = got; after = left; plan.events.forEach((e) => { seen[e.type] = (seen[e.type] || 0) + 1; }); assert.equal(got.length, plan.events.length + 1); assert.equal(g.play.score, plan.pts); assert.ok(st); }
      assert.deepEqual(got, want, `${id} ${seed} ${mode}`); assert.equal(left, after);
    }
  }
  assert.ok(['bounce', 'break', 'lantern', 'fire', 'lid'].every((k) => seen[k] > 0), JSON.stringify(seen));
});

/* Every pair, wall and blocker, over the whole motion. A mirror is checked as the box it is, at 48 turns. */
function checkYard(st, id, seed, slack = 0) {
  const say = `${id} ${seed}`, Rd = st.R;
  st.blocks.forEach((b, i) => {
    const m = b.kind === 'round' ? b.r : Math.hypot(b.w, b.h) / 2;
    if (b.kind !== 'box') {
      assert.ok(b.cx - m > YARD.x0 && b.cx + m < YARD.x1 && b.cz - m > YARD.z0 && b.cz + m < L.ZONE_Z, say);
      st.blocks.slice(0, i).forEach((o) => assert.ok(Math.hypot(o.cx - b.cx, o.cz - b.cz) > m + (o.r || Math.hypot(o.w, o.h) / 2), say));
    }
    near(b.x + b.w / 2, b.cx, 1e-9); near(b.z + b.h / 2, b.cz, 1e-9);
  });
  const spots = [...(st.lanterns || []), ...(st.fires || [])], c = { ...st, discs: st.discs.map((d) => ({ ...d })), blocks: st.blocks.map((b) => ({ ...b })) };
  for (let k = 0; k < 240; k++) {
    R.tick(c, 0.25);
    c.discs.forEach((d, i) => {
      assert.ok(d.x - Rd > YARD.x0 && d.x + Rd < YARD.x1 && d.z - Rd > YARD.z0 && d.z + Rd < L.ZONE_Z, say);
      for (let j = 0; j < i; j++) assert.ok(Math.hypot(d.x - c.discs[j].x, d.z - c.discs[j].z) > 2 * Rd + slack, say);
      spots.forEach((s) => assert.ok(Math.hypot(d.x - s.x, d.z - s.z) > Rd + s.r, say));
      c.blocks.forEach((b) => {
        const px = d.x - b.cx, pz = d.z - b.cz, a = b.ang || 0, u = px * Math.cos(a) + pz * Math.sin(a), v = pz * Math.cos(a) - px * Math.sin(a);
        const gap = b.kind === 'round' ? Math.hypot(px, pz) - b.r : Math.hypot(Math.max(0, Math.abs(u) - b.w / 2), Math.max(0, Math.abs(v) - b.h / 2));
        assert.ok(gap > Rd, say);
      });
    });
  }
}
test('yards: 200 seeds a world, nothing touches over a minute of motion, same seed same yard', () => {
  for (const id of NEW) for (let seed = 1; seed <= SEEDS; seed++) { const st = stage(id, seed); assert.deepEqual(st, stage(id, seed)); checkYard(st, id, seed, 0.3); }
});
test('yards: tweak extremes still never overlap', () => {
  for (const id of NEW) for (const discR of [0.5, 1.6]) for (const blockers of [0, 3]) for (let seed = 1; seed <= 25; seed++) checkYard(stage(id, seed, { discR, blockers }), `${id} ${discR} ${blockers}`, seed);
});
test('fair: a search bot clears every one of 200 seeds a world with the normal four arrows', () => {
  for (const id of NEW) for (let seed = 1; seed <= SEEDS; seed++) { const st = stage(id, seed); R.tick(st, 2.2); assert.ok(R.solvable(st, 4, 500), `${id} ${seed}`); }
});

// ---- balance ----
const gauss = (r) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r()), DEG = Math.PI / 180;
const worth = (p) => p.hits.length * 100 + count(p, 'lid') * 50 + p.pts * 0.01;
const learning = (st, r) => { let b = null; for (let i = 0; i < 12; i++) { const p = R.planShot(st, -Math.PI * r()); if (!b || worth(p) > worth(b)) b = p; } return b.angle + gauss(r) * 2 * DEG; };
const direct = (st, r) => { const d = st.discs.find((x) => x.up); return Math.atan2(d.z - BOW.z, d.x - BOW.x) + gauss(r) * 2 * DEG; };
function wins(id, aim) {
  let n = 0;
  for (let seed = 1; seed <= SEEDS; seed++) {
    const st = stage(id, seed), r = mulberry32(seed * 7919 + 13); let a = 4; R.tick(st, 2.2 + r() * 3);
    while (a-- > 0 && R.standing(st)) { R.settle(st, R.planShot(st, aim(st, r))); R.tick(st, 0.5 + r() * 2); }
    if (!R.standing(st)) n++;
  }
  return n / SEEDS * 100;
}
test('balance: the learning bot wins 75 to 92 % in every world', (t) => {
  for (const id of L.LEVEL_IDS) {
    const w = wins(id, learning); t.diagnostic(`${id.padEnd(8)} learning ${w} %  direct ${wins(id, direct).toFixed(1)} %`);
    assert.ok(w >= 75 && w <= 92, `${id} ${w}`);
  }
});

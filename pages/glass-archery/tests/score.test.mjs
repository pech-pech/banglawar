// Run: node --test tests/score.test.mjs   Slice 5: the score attack stage (sizes, sliders, bullseye) in rules.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import * as L from '../src/layout.js';
import * as R from '../src/rules.js';

const { WORLDS, LEVEL_IDS, YARD, ZONE_Z, BOW, mulberry32 } = L;
const DEF = { big: 1.4, med: 1, small: 0.65, movers: 1, speed: 1, span: 1.2 };
const stage = (id, seed, n = 1, o = {}, cfg = {}) => R.makeStage(seed, { twist: WORLDS[id].twist, cover: WORLDS[id].cover, score: { n, ...DEF, ...cfg }, ...o });
const bare = (id, seed, n, o, cfg) => stage(id, seed, n, { cover: 0, ...o }, cfg);
const movers = (st) => st.discs.filter((d) => d.moving);
const where = (st) => st.discs.map((d) => [d.x, d.z]);

/** Glass never touches glass, a wall, the shooting zone or a blocker where it is now. */
function clear(st, tag) {
  st.discs.forEach((d, i) => {
    assert.ok(Number.isFinite(d.x + d.z + d.r), tag);
    assert.ok(d.x - d.r >= YARD.x0 && d.x + d.r <= YARD.x1 && d.z - d.r >= YARD.z0 && d.z + d.r <= ZONE_Z, `${tag} wall`);
    for (const e of st.discs.slice(i + 1)) assert.ok(Math.hypot(d.x - e.x, d.z - e.z) >= d.r + e.r, `${tag} glass`);
    for (const b of st.blocks) assert.ok(R.clearOf(d.x, d.z, b) >= d.r, `${tag} blocker`);
  });
}

test('without score stages and shots stay the same, plants on', () => {
  const h = createHash('sha256');
  for (const id of LEVEL_IDS) for (let seed = 1; seed <= 40; seed++) {
    const st = R.makeStage(seed, { twist: WORLDS[id].twist, cover: WORLDS[id].cover }), rnd = mulberry32(seed);
    assert.ok(st.score === undefined && st.discs.every((d) => d.r === undefined && d.drift?.from === undefined));
    for (let k = 0; k < 6; k++) {
      const p = R.planShot(st, -Math.PI * rnd());
      h.update(JSON.stringify([p, st], (key, v) => (typeof v === 'number' ? +v.toFixed(6) : v)));
      R.settle(st, p); R.tick(st, 1);
    }
  }
  /* new in slice 5c, when arrows began to fly on through plants; the stages themselves did not change */
  assert.equal(h.digest('hex'), '7ace0adeb88eac2cfb8a6411657fd6a8d9bdd7fb84959c67c90d7592f559210e');
});

test('same seed, same stage; sizes mixed; movers grow with the stage number', () => {
  const COUNT = { 1: 1, 2: 1, 3: 2, 5: 2, 6: 3, 12: 3 };
  const seen = { big: 0, medium: 0, small: 0 }, axes = new Set();
  for (const id of LEVEL_IDS) for (let seed = 1; seed <= 40; seed++) for (const n of [1, 2, 3, 5, 6, 12]) {
    const st = stage(id, seed, n);
    assert.deepEqual(st, stage(id, seed, n));
    assert.deepEqual([st.score, st.t, st.still, st.discs.length, movers(st).length], [n, 0, 0, 4, COUNT[n]]);
    const sizes = st.discs.map((d) => d.size);
    assert.ok(sizes.includes('big') && sizes.includes('small'));
    for (const d of st.discs) {
      seen[d.size]++;
      assert.equal(d.r, st.R * { big: DEF.big, medium: DEF.med, small: DEF.small }[d.size]);
      assert.equal(R.discR(st, d), d.r);
      assert.equal(!!d.drift, d.moving);
      if (!d.drift) continue;
      const { ax, az, w, ph, from } = d.drift;
      assert.deepEqual([ax + az, ph, from], [DEF.span, 0, null]);
      assert.ok(Math.abs(2 * Math.PI / w - 8 / Math.min(2, 1.1 ** (n - 1))) < 1e-9);
      const axis = ax ? 'x' : 'z';
      axes.add(axis);
      if (id === 'river') assert.equal(axis, 'z');
      if (id === 'clouds') assert.equal(axis, 'x');
    }
  }
  assert.ok(seen.big > 0 && seen.medium > 0 && seen.small > 0 && axes.size === 2);
  assert.equal(movers(stage('hall', 3, 9, {}, { movers: 0 })).length, 0);
  assert.equal(movers(stage('hall', 3, 9, {}, { movers: 2 })).length, 4);
});

test('world twists: no drift, no lids, lanterns pay nothing; fires, mirrors, trunks stay', () => {
  for (let seed = 1; seed <= 60; seed++) {
    const forge = stage('forge', seed, 4);
    assert.ok(forge.R === stage('hall', seed, 4).R && forge.fires.length === 2);
    assert.ok(forge.discs.every((d) => !d.lid) && !forge.twist.lids);
    const river = stage('river', seed, 4);
    assert.ok(!river.twist.drift && river.twist.lanterns.pts === 0 && river.lanterns.length === 5);
    for (let i = 0; i < 40; i++) assert.equal(R.planShot(river, -Math.PI * (i + 0.5) / 40).pts, 0);
    assert.ok(!stage('clouds', seed, 4).twist.drift);
    assert.ok(stage('desert', seed, 4).blocks.every((b) => b.kind === 'mirror'));
  }
  assert.ok(WORLDS.forge.twist.lids && WORLDS.river.twist.drift && WORLDS.river.twist.lanterns.pts === 5);   // the world data is not touched
});

test('gaps hold at every slide position, in all worlds, at default and extreme tweaks, never NaN', () => {
  const sets = [
    [{}, {}], [{ discR: 1.6, blockers: 3 }, { big: 1.8, med: 1.4, small: 1, movers: 2, speed: 2, span: 2 }],
    [{ discR: 0.5, blockers: 0 }, { big: 1, med: 0.6, small: 0.35, movers: 0, speed: 0.3, span: 0.3 }], [{}, { big: 1.8, med: 1.4, small: 1, movers: 2, span: 2 }],
  ];
  for (const [o, cfg] of sets) for (const id of LEVEL_IDS) for (let seed = 1; seed <= 15; seed++) for (const n of [1, 6, 12]) {
    const st = bare(id, seed, n, o, cfg), tag = `${id} ${seed} ${n} ${JSON.stringify(cfg)}`;
    st.discs.forEach((d, i) => {
      for (const e of st.discs.slice(i + 1)) assert.ok(R.rangeGap(d.x0, d.z0, d.drift?.ax || 0, d.drift?.az || 0, e) >= d.r + e.r + 0.4, tag);
    });
    for (let k = 0; k < 40; k++) { clear(st, tag); R.tick(st, 0.37); }
  }
});

test('covered glass stays put; it starts softly when its own plants break, settle() and event by event alike', () => {
  let seen = 0;
  for (const id of LEVEL_IDS) for (let seed = 1; seed <= 25; seed++) {
    const st = stage(id, seed, 6), home = where(st);
    R.tick(st, 7.3);
    assert.deepEqual(where(st), home);
    const i = st.discs.findIndex((d) => d.moving), d = st.discs[i];
    let p = null;
    for (let k = 0; k < 720 && !p; k++) { const q = R.planShot(st, -Math.PI * (k + 0.5) / 720); if (!q.hits.length && q.covers?.some((c) => c.disc === i)) p = q; }
    if (!p) continue;
    seen++;
    const copy = { ...st, discs: st.discs.map((x) => ({ ...x })), blocks: st.blocks.map((b) => ({ ...b })) };
    R.settle(st, p);
    const from = p.t0 + p.covers.find((c) => c.disc === i).at / p.speed;
    assert.ok(Math.abs(st.discs[i].drift.from - from) < 1e-9 && !st.discs[i].cover && st.discs[i].up);
    assert.equal(copy.discs[i].drift.from, null);                      // a shallow copy of the discs is not touched
    for (const e of p.events) { R.flyTo(copy, p, e.at); R.applyEvent(copy, e); }
    R.flyTo(copy, p, p.path.len);
    assert.deepEqual(where(copy), where(st));
    st.discs.forEach((x, j) => { if (!p.covers.some((c) => c.disc === j)) assert.deepEqual([x.x, x.z], home[j]); });
    R.tick(st, from + 0.02 - st.t);
    assert.ok(Math.hypot(st.discs[i].x - d.x0, st.discs[i].z - d.z0) < 0.01);     // soft start
    R.tick(st, 1.5);
    const m = st.discs[i].drift, k = Math.sin(m.w * (st.t - m.from));
    assert.ok(Math.abs(st.discs[i].x - d.x0 - m.ax * k) < 1e-9 && Math.abs(st.discs[i].z - d.z0 - m.az * k) < 1e-9);
  }
  assert.ok(seen > 150, String(seen));
});

test('solvable() works on a copy of a score stage', () => {
  const st = stage('hall', 5, 6), was = JSON.stringify(st);
  R.solvable(st, 6, 180);
  assert.equal(JSON.stringify(st), was);
});

/* The same flight walked in small steps: per disc the first segment that reaches it and how close it comes there. */
function march(st, p, step = 0.004) {
  return st.discs.map((d) => {
    const m = d.drift;
    for (const [seg, g] of p.path.segs.entries()) {
      let best = Infinity, at = 0;
      for (let k = 0, n = Math.ceil(g.len / step); k <= n; k++) {
        const s = Math.min(g.len, k * step), u = m && m.from !== null ? p.t0 + (g.s0 + s) / p.speed - m.from : 0;
        const q = u > 0 ? Math.sin(m.w * u) * (u < 1 ? u * u * (3 - 2 * u) : 1) : 0;
        const off = Math.hypot(g.x + g.dx * s - d.x0 - (q && m.ax * q), g.z + g.dz * s - d.z0 - (q && m.az * q));
        if (off < best) { best = off; at = g.s0 + s; }
      }
      if (best <= d.r + 0.003) return { seg, off: best, at };
    }
    return null;
  });
}

test('planShot on sliding glass equals a fine time-stepped walk (hits, place, bullseye)', () => {
  let hits = 0, slid = 0, bulls = 0, starts = 0;
  for (const id of LEVEL_IDS) for (let seed = 1; seed <= 6; seed++) {
    const st = bare(id, seed, 12, {}, { speed: 2 }), rnd = mulberry32(seed);
    R.tick(st, seed % 3 === 0 ? rnd() * 0.8 : rnd() * 20);           // some flights cross the soft start
    if (st.t < 1) starts++;
    for (let k = 0; k < 25; k++) {
      const speed = [4, 12, 45][k % 3], p = R.planShot(st, -Math.PI * rnd(), { speed });
      march(st, p).forEach((m, i) => {
        const h = p.hits.find((x) => x.disc === i), r = st.discs[i].r, tag = `${id} ${seed} ${k} disc ${i}`;
        if (m && Math.abs(m.off - r) < 0.003) return;                 // a graze: either answer
        assert.equal(!!h, !!m, tag);
        if (!h) return;
        hits++;
        if (h.moving) slid++;
        assert.equal(h.seg, m.seg, tag);
        assert.ok(Math.abs(h.at - m.at) < 0.08, `${tag} ${h.at} ${m.at}`);
        if (Math.abs(m.off - 0.25 * r) > 0.003) assert.equal(h.bull, m.off < 0.25 * r, tag);
        if (h.bull) bulls++;
        assert.deepEqual([h.size, h.mult, h.pts, h.moving], [st.discs[i].size, 1, 0, st.discs[i].moving]);
      });
      assert.equal(p.pts, 0);
      assert.deepEqual(p.hits.map((h) => h.knocks), p.hits.map((_, i) => i + 1));
      assert.equal(p.left, 4 - p.hits.length);
    }
  }
  assert.ok(hits > 200 && slid > 80 && bulls > 10 && starts > 10, `${hits} ${slid} ${bulls} ${starts}`);
});

test('bullseye zone: a shot through the middle is one, the zone follows opts.bullZone', () => {
  let n = 0;
  for (let seed = 1; seed <= 60; seed++) {
    const st = bare('fields', seed, 1, {}, { movers: 0 });
    st.discs.forEach((d, i) => {
      const a = Math.atan2(d.z - BOW.z, d.x - BOW.x), mid = R.planShot(st, a).hits.find((h) => h.disc === i);
      if (!mid || mid.seg) return;
      n++;
      assert.ok(mid.bull);
      const off = a + Math.asin(0.4 * d.r / Math.hypot(d.x - BOW.x, d.z - BOW.z));
      const get = (o) => R.planShot(st, off, o).hits.find((h) => h.disc === i);
      if (get()?.seg !== 0) return;                                   // something else took the arrow off its line
      assert.deepEqual([get().bull, get({ bullZone: 0.5 }).bull, get({ bullZone: 0.3 }).bull], [false, true, false]);
    });
  }
  assert.ok(n > 60, String(n));
});

test('layout is quick', () => {
  let n = 0;
  const t0 = performance.now();
  for (const id of LEVEL_IDS) for (let seed = 100; seed < 130; seed++) for (const k of [1, 4, 9]) { stage(id, seed, k); n++; }
  assert.ok((performance.now() - t0) / n < 15);
});

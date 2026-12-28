// Run: node --test tests/barriers.test.mjs   Slice 7: the six barriers (src/barriers.js) on their own.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../src/layout.js';
import * as R from '../src/rules.js';
import * as B from '../src/barriers.js';

const { WORLDS, LEVEL_IDS, YARD, ZONE_Z, mulberry32 } = L, cfg = B.barrierCfg((k) => (k === 'barMix' ? 0 : undefined)), D = Math.PI / 180;
const near = (a, b, e, tag) => assert.ok(Math.abs(a - b) <= e, `${tag}: ${a} is not ${b}`);
const stage = (id, seed, n) => R.makeStage(seed, { twist: WORLDS[id].twist, cover: WORLDS[id].cover, score: { n, big: 1.4, med: 1, small: 0.65, movers: 1, speed: 1, span: 1.2 } });
const EMPTY = { discs: [], blocks: [] }, AREA = { x0: YARD.x0, x1: YARD.x1, z0: YARD.z0, z1: ZONE_Z };
const only = (type, o = {}) => ({ ...cfg, mix: 1, on: Object.fromEntries(B.BAR_TYPES.map((t) => [t, t === type])), ...o });
const one = (type, seed) => B.placeBarriers(seed, 1, EMPTY, only(type))[0];
/** Signed distance to a turned box, the slow and plain way. */
function boxAt(x, z, cx, cz, ang, w, d) {
  const c = Math.cos(ang), s = Math.sin(ang), qx = Math.abs((x - cx) * c + (z - cz) * s) - w / 2, qz = Math.abs((z - cz) * c - (x - cx) * s) - d / 2;
  return Math.hypot(Math.max(0, qx), Math.max(0, qz)) + Math.min(0, Math.max(qx, qz));
}
const jambs = (b) => [-1, 1].map((q) => q * (b.w + B.GATE_JAMB.w) / 2).map((o) => [b.x + Math.cos(b.ang) * o, b.z + Math.sin(b.ang) * o]);
/** The parts of a barrier as signed distances at x, z, time t. The leaf is told apart: only its face counts. */
function parts(b, x, z, t) {
  if (b.type === 'bumper') return [Math.hypot(x - b.x, z - b.z) - b.r];
  const p = B.poseOf(b, t);
  if (b.type === 'gate') return [...jambs(b).map(([jx, jz]) => boxAt(x, z, jx, jz, b.ang, B.GATE_JAMB.w, B.GATE_JAMB.d)), boxAt(x, z, b.x, b.z, b.ang, b.w, b.d)];
  return [boxAt(x, z, p.x, p.z, p.ang, b.w, b.d)];
}

test('names, colours and the sliders', () => {
  for (const t of B.BAR_TYPES) assert.ok(B.BAR_COLOR[t] && B.BAR_NAME[t]);
  assert.deepEqual([1, 2, 3, 4, 5, 6, 7, 20].map((n) => B.countFor(n, cfg)), [1, 1, 2, 2, 3, 3, 3, 3]);
  assert.equal(B.countFor(9, { ...cfg, amount: 2 }), 6); assert.equal(B.countFor(9, { ...cfg, amount: 0 }), 0);
  const c = B.barrierCfg((k) => ({ barriers: 0.5, barGate: 0, bumpBoost: 1.5 })[k]);
  assert.ok(c.amount === 0.5 && !c.on.gate && c.on.slide && c.bumpBoost === 1.5 && c.gateShut === 2);
  assert.deepEqual(B.placeBarriers(1, 5, EMPTY, { ...cfg, amount: 0 }), []);
});

test('one new type per stage, then a mix; switched-off types never come', () => {
  for (let seed = 1; seed <= 200; seed++) {
    for (let n = 1; n <= 9; n++) {
      const t = B.typesFor(seed, n, cfg);
      assert.equal(t.length, B.countFor(n, cfg)); assert.equal(new Set(t).size, t.length);
      if (n <= 6) { assert.equal(t[0], B.BAR_TYPES[n - 1]); assert.ok(t.every((q) => B.BAR_TYPES.indexOf(q) < n)); }
      assert.deepEqual(t, B.typesFor(seed, n, cfg));
    }
    const no = { ...cfg, on: { ...cfg.on, bumper: false } };
    assert.equal(B.typesFor(seed, 2, no)[0], 'paddle');
    for (let n = 1; n <= 9; n++) assert.ok(!B.typesFor(seed, n, no).includes('bumper'));
  }
  const first = new Set(Array.from({ length: 200 }, (_, s) => B.typesFor(s, 1, { ...cfg, mix: 1 })[0]));
  assert.equal(first.size, 6);
  assert.equal(B.barrierCfg().mix, 1);                  // the default: a mix of all six from stage 1
  assert.deepEqual(B.typesFor(1, 3, { ...cfg, on: Object.fromEntries(B.BAR_TYPES.map((t) => [t, false])) }), []);
});

test('poses: slide, paddle, gate by the clock', () => {
  for (let seed = 1; seed <= 100; seed++) {
    const s = one('slide', seed), p = one('paddle', seed), g = one('gate', seed);
    assert.ok(s.v >= 1.5 && s.v <= 3 && Math.abs(p.rate) >= 20 * D && Math.abs(p.rate) <= 45 * D);
    let far = 0, fast = 0, solid = 0;
    const all = g.shut + g.open, last = { ...B.poseOf(g, 0) };
    for (let i = 1; i <= 8000; i++) {
      const t = i * 0.002, a = B.poseOf(s, t), a1 = B.poseOf(s, t + 1e-4);
      far = Math.max(far, Math.hypot(a.x - s.x, a.z - s.z)); fast = Math.max(fast, Math.hypot(a.x - a1.x, a.z - a1.z) / 1e-4);
      near((a.x - s.x) * s.az - (a.z - s.z) * s.ax, 0, 1e-12, 'along its own length'); assert.equal(a.ang, s.ang);
      const q = { ...B.poseOf(g, t) };
      if (i <= all / 0.002) solid += 0.002 * (1 - q.open);
      if (!q.open) assert.equal(q.k, 1);                                   // what bounces is seen standing
      if (q.open !== last.open) assert.ok(last.warn, 'a change without a warning');
      assert.ok(q.warn ? B.poseOf(g, t + 0.5 + 1e-6).open !== q.open : B.poseOf(g, t + 0.5 - 1e-6).open === q.open, 'warns half a second before');
      assert.ok(Math.abs(q.k - last.k) < 0.02);
      Object.assign(last, q);
    }
    near(far, s.amp, 1e-3, 'range'); near(fast, s.v, 0.01, 'top speed'); near(solid, g.shut, 0.01, 'time shut');
    near(B.poseOf(p, 3).ang - p.ang0, 3 * p.rate, 1e-12, 'turn');
  }
});

test('cast agrees with a slow walk against poseOf on 500 seeds', () => {
  let hits = 0, moving = 0;
  const DS = 1e-3, solids = ['slide', 'paddle', 'gate', 'bumper'];
  for (let seed = 1; seed <= 500; seed++) {
    const rnd = mulberry32(seed), n = 1 + seed % 3, frozen = seed % 7 === 0, speed = frozen ? Infinity : 4 + rnd() * 12, t0 = rnd() * 40, s0 = rnd() * 20;
    const list = B.placeBarriers(seed, 5, EMPTY, { ...only(''), amount: n / 3, on: Object.fromEntries(B.BAR_TYPES.map((t) => [t, solids.includes(t)])) });
    assert.equal(list.length, n);
    const clock = (t) => t0 + (s0 + t) / speed;
    for (let k = 0; k < 8; k++) {
      const x = YARD.x0 + rnd() * YARD.w, z = YARD.z0 + rnd() * YARD.h, b = list[k % n];
      const a = k < 6 ? Math.atan2(b.z - z + (rnd() - 0.5) * 2.4, b.x - x + (rnd() - 0.5) * 2.4) : rnd() * 7, dx = Math.cos(a), dz = Math.sin(a), max = 6 + rnd() * 10;
      const h = B.castBarriers(x, z, dx, dz, max, list, t0, s0, speed), end = h ? h.t - 1e-6 : max, tag = `seed ${seed} ray ${k}`;
      /* nothing solid entered before it, except what the ray began in */
      const was = list.map((q) => parts(q, x, z, clock(0)).map((f) => f < 0));
      for (let s = DS; s < end; s += DS) list.forEach((q, i) => parts(q, x + dx * s, z + dz * s, clock(s)).forEach((f, j) => {
        const inside = f < 0;
        if (inside && !was[i][j]) {
          const leaf = q.type === 'gate' && j === 2;
          if (!leaf) assert.fail(`${tag}: walked into ${q.type} at ${s}, hit says ${h?.t}`);
          assert.ok(B.poseOf(q, clock(s)).open || B.poseOf(q, clock(s - DS)).open, `${tag}: through a shut gate`);
        }
        was[i][j] = inside;
      }));
      if (!h) continue;
      hits++;
      const q = list[h.bar], px = x + dx * h.t, pz = z + dz * h.t, now = clock(h.t), fs = parts(q, px, pz, now);
      assert.ok(fs.some((f) => Math.abs(f) < 1e-5), `${tag}: ${q.type} not touched, ${fs}`);
      if (q.type === 'gate' && Math.abs(fs[0]) > 1e-5 && Math.abs(fs[1]) > 1e-5) assert.equal(B.poseOf(q, now).open, 0);
      assert.equal(h.free, q.type === 'bumper'); near(Math.hypot(h.nx, h.nz), 1, 1e-9, tag);
      /* the normal leads out, and the arrow comes from there as the surface sees it */
      const off = parts(q, px + h.nx * 1e-3, pz + h.nz * 1e-3, now);
      assert.ok(fs.some((f, j) => Math.abs(f) < 1e-5 && off[j] > 9e-4), `${tag} normal`);
      assert.ok((dx - h.ux / speed) * h.nx + (dz - h.uz / speed) * h.nz < 1e-9, `${tag} way in`);
      /* surface speed = where the touched spot of the body goes */
      const p = B.poseOf(q, now), p2 = B.poseOf(q, now + 1e-5), c = Math.cos(p2.ang - p.ang), s = Math.sin(p2.ang - p.ang), rx = px - p.x, rz = pz - p.z;
      if (frozen) assert.ok(h.ux === 0 && h.uz === 0);
      else { near(h.ux, (p2.x + rx * c - rz * s - px) / 1e-5, 1e-3, tag); near(h.uz, (p2.z + rx * s + rz * c - pz) / 1e-5, 1e-3, tag); if (h.ux || h.uz) moving++; }
      /* off it again: a bounce in the surface's own frame never touches the same place at once */
      const V = frozen ? 1 : speed, vx = dx * V, vz = dz * V, m = 2 * ((vx - h.ux) * h.nx + (vz - h.uz) * h.nz);
      let ex = vx - m * h.nx, ez = vz - m * h.nz; const l = Math.hypot(ex, ez); ex /= l; ez /= l;
      const again = B.castBarriers(px, pz, ex, ez, 20, list, t0, s0 + h.t, speed, h.bar);
      if (again && again.bar === h.bar) assert.ok(again.t > 1e-5 || q.type === 'gate', `${tag}: stuck to ${q.type}`);
    }
  }
  assert.ok(hits > 1200 && moving > 400, `${hits} hits, ${moving} on moving walls`);
});

test('a ray that starts inside goes out freely; maxT holds', () => {
  for (const type of ['slide', 'paddle', 'bumper', 'gate']) {
    const b = one(type, 5), p = B.poseOf(b, 1);
    for (let a = 0; a < 7; a += 0.3) assert.equal(B.castBarriers(p.x, p.z, Math.cos(a) * 1, Math.sin(a), type === 'gate' ? 0.8 : 9, [b], 1, 0, 1e6), null, type);
  }
  const b = { ...one('bumper', 3), x: 0, z: 0 }, h = B.castBarriers(0, 5, 0, -1, 9, [b], 0, 0, 12);
  near(h.t, 5 - b.r, 1e-12, 'post'); near(h.nz, 1, 1e-12, 'post normal');
  assert.equal(B.castBarriers(0, 5, 0, -1, h.t - 0.01, [b], 0, 0, 12), null);
});

test('the gate lets through by the clock at its face', () => {
  const g = { ...one('gate', 2), x: 0, z: 0, ang: 0, ph: 0, shut: 2, open: 2 };
  for (let t = 0.013; t < 8; t += 0.05) {
    const h = B.castBarriers(0, 6, 0, -1, 12, [g], t, 0, 12), there = (t + (6 - g.d / 2) / 12) % 4;
    assert.equal(!!h, there < 2, `release ${t}`);
    assert.ok(B.castBarriers(g.w / 2 + 0.17, 6, 0, -1, 12, [g], t, 0, 12), 'a jamb is always there');
    assert.equal(!!B.castBarriers(0, 6, 0, -1, 12, [g], t, 0, Infinity), t % 4 < 2 - 1e-9, `aim line ${t}`);
  }
});

test('ring: crossed inside the hoop only, from both sides', () => {
  for (let seed = 1; seed <= 100; seed++) {
    const b = one('ring', seed), c = Math.cos(b.ang), s = Math.sin(b.ang);
    for (const side of [1, -1]) for (const [o, yes] of [[0, true], [0.6, true], [0.64, false], [-0.6, true], [-0.64, false]]) {
      const x = b.x + c * o - s * 3 * side, z = b.z + s * o + c * 3 * side, dx = s * side, dz = -c * side;
      near(B.ringCross(b, x, z, dx, dz, 9), yes ? 3 : -1, 1e-9, 'ring'); assert.equal(B.ringCross(b, x, z, dx, dz, 2.9), -1); assert.equal(B.ringCross(b, x, z, -dx, -dz, 9), -1);
    }
    assert.equal(B.ringCross(b, b.x - 3 * c, b.z - 3 * s, c, s, 9), -1);
    assert.equal(B.castBarriers(b.x - s * 3, b.z + c * 3, s, -c, 9, [b], 0, 0, 12), null);
    assert.ok(Math.abs((L.BOW.x - b.x) * -s + (L.BOW.z - b.z) * c) / Math.hypot(L.BOW.x - b.x, L.BOW.z - b.z) > Math.cos(25 * D), 'faces the bow');
  }
});

test('portals keep angle, speed and line, both ways', () => {
  const pairs = new Set();
  for (let seed = 1; seed <= 300; seed++) {
    const b = one('portal', seed), rnd = mulberry32(seed), list = [one('bumper', seed), b];
    pairs.add(b.a.wall + b.b.wall);
    assert.ok(b.a.wall !== b.b.wall || Math.hypot(b.a.x - b.b.x, b.a.z - b.b.z) >= 5); assert.equal(b.pair, 1);
    for (const [from, to] of [['a', 'b'], ['b', 'a']]) {
      const m = b[from], o = b[to], k = (rnd() * 2 - 1) * 0.77, a = (rnd() - 0.5) * 3, tx = m.nz, tz = -m.nx;
      const x = m.x + tx * k, z = m.z + tz * k, dx = -m.nx * Math.cos(a) + tx * Math.sin(a), dz = -m.nz * Math.cos(a) + tz * Math.sin(a);
      assert.deepEqual(B.portalAt(list, m.wall, x, z), { bar: 1, from });
      const q = B.portalOut(b, from, x, z, dx, dz);
      near(Math.hypot(q.dx, q.dz), 1, 1e-12, 'speed'); near(q.dx * o.nx + q.dz * o.nz, Math.cos(a), 1e-12, 'angle to the face');
      assert.deepEqual(B.portalAt(list, o.wall, q.x, q.z), { bar: 1, from: to });
      near((q.x - o.x) * o.nx + (q.z - o.z) * o.nz, 0, 1e-12, 'on the wall');
      const r = B.portalOut(b, to, q.x, q.z, -q.dx, -q.dz);                 // turned round it flies home
      near(r.x, x, 1e-12, 'home'); near(r.z, z, 1e-12, 'home'); near(r.dx, -dx, 1e-12, 'home'); near(r.dz, -dz, 1e-12, 'home');
    }
    assert.equal(B.portalAt(list, b.a.wall, b.a.x + b.a.nz * 0.8, b.a.z + b.a.nx * 0.8)?.from === 'a', false);
    assert.equal(B.portalAt(list, 'N', b.a.x, b.a.z), null);
  }
  assert.ok(pairs.size >= 6);
});

test('all ten worlds: full count, clear of everything in every pose, stage untouched, quick', () => {
  const ms = [];
  let small = 0, sum = 0;
  for (const id of LEVEL_IDS) {
    let full = 0, runs = 0;
    for (let n = 1; n <= 8; n++) for (let s = 1; s <= 25; s++) {
      const seed = s * 7919 + n, st = stage(id, seed, n), was = JSON.stringify(st), tag = `${id} ${seed} stage ${n}`;
      const t = performance.now(), list = B.placeBarriers(seed, n, st, cfg); ms.push(performance.now() - t);
      assert.equal(JSON.stringify(st), was); assert.deepEqual(list, B.placeBarriers(seed, n, st, cfg));
      const want = B.typesFor(seed, n, cfg);
      runs++; if (list.length === want.length) { full++; assert.deepEqual(list.map((b) => b.type), want); }
      const pts = list.map(outline);
      list.forEach((b, i) => {
        sum++; if (['slide', 'paddle'].includes(b.type) && b.w < 2.19) small++;
        for (const [x, z] of pts[i]) {
          if (b.type !== 'portal') assert.ok(x > AREA.x0 + 0.49 && x < AREA.x1 - 0.49 && z > AREA.z0 + 0.49 && z < ZONE_Z - 0.29, `${tag} ${b.type} wall`);
          for (const d of st.discs) {
            assert.ok(R.rangeGap(x, z, 0, 0, { x0: d.x, z0: d.z, ...d }) >= d.r + 0.29, `${tag} ${b.type} glass`);
            const ax = d.drift?.ax || 0, az = d.drift?.az || 0;             // glass behind it stays in sight from above
            if (b.type !== 'portal' && Math.abs(x - d.x0) < d.r + ax && d.z0 - az < z) assert.ok(z - d.z0 - az - d.r > 0.3, `${tag} ${b.type} hides glass`);
          }
          for (const q of st.blocks) assert.ok(R.clearOf(x, z, q) >= 0.44, `${tag} ${b.type} blocker`);
          for (const q of [...(st.fires || []), ...(st.lanterns || [])]) assert.ok(Math.hypot(x - q.x, z - q.z) >= q.r + 0.14, `${tag} ${b.type} fire or lantern`);
          pts.forEach((o, j) => { if (j !== i) for (const [ox, oz] of o) if (Math.hypot(x - ox, z - oz) <= 0.49) assert.fail( `${tag} ${b.type} on ${list[j].type}`); });
        }
      });
    }
    assert.ok(full >= 0.95 * runs, `${id}: only ${full} of ${runs} have them all`);
  }
  ms.sort((a, b) => a - b);
  console.log(`placeBarriers: middle ${ms[ms.length >> 1].toFixed(3)} ms, 99 % ${ms[Math.floor(ms.length * 0.99)].toFixed(2)} ms; shrunk ${small} of ${sum}`);
  assert.ok(ms[Math.floor(ms.length * 0.99)] < 4);
});
/** Points on the rim of all it fills over 30 s (portal: the mouth's block in front of the wall). */
function outline(b) {
  const out = [], rect = (x, z, ang, w, d) => { const c = Math.cos(ang), s = Math.sin(ang);
    for (let k = -1; k <= 1; k += 0.5) for (const [u, v] of [[k * w / 2, -d / 2], [k * w / 2, d / 2], [-w / 2, k * d / 2], [w / 2, k * d / 2]]) out.push([x + u * c - v * s, z + u * s + v * c]); };
  if (b.type === 'portal') for (const m of [b.a, b.b]) rect(m.x + m.nx * 0.2, m.z + m.nz * 0.2, Math.atan2(m.nx, -m.nz), b.w, 0.4);
  else if (b.type === 'bumper') for (let a = 0; a < 6.28; a += 0.3) out.push([b.x + b.r * Math.cos(a), b.z + b.r * Math.sin(a)]);
  else if (b.type === 'gate') { rect(b.x, b.z, b.ang, b.w, b.d); for (const [x, z] of jambs(b)) rect(x, z, b.ang, B.GATE_JAMB.w, B.GATE_JAMB.d); }
  else if (b.type === 'ring') rect(b.x, b.z, b.ang, b.w, b.d);
  else for (let t = 0; t < 12; t += 1.1) { const p = B.poseOf(b, t); rect(p.x, p.z, p.ang, b.w, b.d); }
  return out;
}

test('crowded or larger: up to 6 a stage, any yard, still quick; 16 at once cast', () => {
  let worst = 0, got = 0, want = 0;
  for (let s = 1; s <= 60; s++) {
    const st = stage(LEVEL_IDS[s % 10], s, 7), t = performance.now(), l = B.placeBarriers(s, 7, st, { ...cfg, amount: 2 });
    if (s > 10) worst = Math.max(worst, performance.now() - t);
    got += l.length; want += 6;
    const big = { x0: -14, x1: 14, z0: -40, z1: 11 };
    for (const b of B.placeBarriers(s, 7, EMPTY, { ...cfg, amount: 2 }, big)) assert.ok(b.x >= -14 && b.x <= 14 && b.z >= -40 && b.z <= 11);
  }
  assert.ok(got / want > 0.9, `${got} of ${want}`);
  const list = []; for (let i = 0; i < 16; i++) list.push(one(['slide', 'paddle', 'gate', 'bumper'][i % 4], i + 1));
  let hits = 0; const t = performance.now();
  for (let i = 0; i < 20000; i++) if (B.castBarriers(0, 14.3, Math.cos(i), -Math.abs(Math.sin(i)), 25, list, i * 0.01, 0, 12)) hits++;
  const each = (performance.now() - t) / 20;
  console.log(`6 a stage: ${got} of ${want}, slowest ${worst.toFixed(2)} ms; cast with 16 barriers ${each.toFixed(1)} us`);
  assert.ok(hits > 1000 && each < 60 && worst < 12);
});

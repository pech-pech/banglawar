// Run: node --test tests/barrier-plan.test.mjs   Slice 7: barriers in rules.js (paths, events, stages).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import * as L from '../src/layout.js';
import * as R from '../src/rules.js';
import * as B from '../src/barriers.js';

const { WORLDS, LEVEL_IDS, YARD, BOW, mulberry32 } = L;
const DEF = { big: 1.4, med: 1, small: 0.65, movers: 1, speed: 1, span: 1.2 };
const cfgOf = (o = {}) => B.barrierCfg((k) => o[k]);
const stage = (id, seed, n, bars, o = {}) => R.makeStage(seed, { twist: WORLDS[id].twist, cover: 0, score: { n, ...DEF }, ...(bars && { barriers: bars }), ...o });
const bar = (type, o) => ({ type, x: 0, z: 5, ang: 0, w: 2.2, d: 0.3, r: 1.2, seed: 1, ...o });
const yard = (barriers, o = {}) => ({ seed: 1, R: 0.93, discs: [], blocks: [], twist: {}, score: 1, t: 0, still: 0, barriers, barCfg: cfgOf(), ...o });
const near = (a, b, tol, tag) => assert.ok(Math.abs(a - b) <= tol, `${tag}: ${a} != ${b}`);
const UP = -Math.PI / 2;

/* The solid boxes and posts of a barrier at time t, worked out here from poseOf alone. */
function solids(b, t) {
  const p = B.poseOf(b, t);
  if (b.type === 'bumper') return [{ x: p.x, z: p.z, r: b.r }];
  if (b.type === 'portal' || b.type === 'ring') return [];
  const box = { x: p.x, z: p.z, ang: p.ang, w: b.w, d: b.d };
  if (b.type !== 'gate') return [box];
  const off = (b.w + 0.35) / 2, jamb = (k) => ({ x: p.x + Math.cos(p.ang) * k, z: p.z + Math.sin(p.ang) * k, ang: p.ang, w: 0.35, d: 0.45 });
  return [{ ...box, leaf: true, open: p.open }, jamb(off), jamb(-off)];
}
function dist(q, x, z) {
  if (q.r) return Math.hypot(x - q.x, z - q.z) - q.r;
  const c = Math.cos(q.ang), s = Math.sin(q.ang), rx = x - q.x, rz = z - q.z;
  const a = Math.abs(rx * c + rz * s) - q.w / 2, b = Math.abs(rz * c - rx * s) - q.d / 2;
  return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(0, Math.max(a, b));
}

const GOLD = '65c131cc79369e914ff4950edc178270f4c140839f19e47f51f6cf59431c5620';      // from rules.js as it was before slice 7
for (const [name, barriers] of [['no barriers', undefined], ['amount 0', cfgOf({ barriers: 0 })]]) test(`${name}: every stage and plan is the old one, all worlds, score and classic`, () => {
  const h = createHash('sha256');
  for (const id of LEVEL_IDS) for (let seed = 1; seed <= 24; seed++) for (const mode of ['classic', 'score']) {
    const o = { twist: WORLDS[id].twist, cover: seed % 2 ? WORLDS[id].cover : 0, ...(barriers && { barriers }) };
    if (mode === 'score') o.score = { n: 1 + seed % 7, ...DEF };
    const st = R.makeStage(seed, o), rnd = mulberry32(seed);
    assert.ok(!('barriers' in st) && !('barCfg' in st));
    for (let k = 0; k < 6; k++) {
      const p = R.planShot(st, -Math.PI * rnd(), { bounces: k % 4 + 1, speed: k === 5 ? 2 : 12, flightLen: 2.2 });
      assert.ok(!('use' in p) && !('jumps' in p.path));
      h.update(JSON.stringify([p, st], (key, v) => (typeof v === 'number' ? +v.toFixed(6) : v)));
      R.settle(st, p); R.tick(st, 1);
    }
  }
  assert.equal(h.digest('hex'), GOLD);
});

test('stages with barriers: same glass and blockers, same seed same list, classic never has any', () => {
  for (const id of LEVEL_IDS) for (let seed = 1; seed <= 12; seed++) {
    const n = 1 + seed % 7, a = stage(id, seed, n), b = stage(id, seed, n, cfgOf()), c = stage(id, seed, n, cfgOf());
    assert.deepEqual(b, c);
    const { barriers, barCfg, ...rest } = b;
    assert.deepEqual(rest, a);
    assert.ok(barCfg && barriers.length <= B.countFor(n, cfgOf()));
    assert.ok(!R.makeStage(seed, { twist: WORLDS[id].twist, barriers: cfgOf() }).barriers);
  }
});

test('default stages keep their full count, every glass can be reached, and it is quick', () => {
  let full = 0, all = 0, slowest = 0, sum = 0;
  stage('hall', 1, 6, cfgOf());
  for (const id of LEVEL_IDS) for (let seed = 1; seed <= 40; seed++) {
    const n = 1 + seed % 9, t = performance.now(), st = stage(id, seed * 7717, n, cfgOf()), ms = performance.now() - t;
    slowest = Math.max(slowest, ms); sum += ms; all++;
    if ((st.barriers || []).length === B.countFor(n, cfgOf())) full++;
    const seen = new Set();
    for (const wait of [0, 1.7, 3.9]) {
      const s = { ...st, t: wait };
      for (let i = 0; i < 90; i++) for (const e of R.planShot(s, -Math.PI * (i + 0.5) / 90).events) if (e.disc !== undefined) seen.add(e.disc);
    }
    assert.equal(seen.size, 4, `${id} ${seed}`);
  }
  console.log(`# full ${full}/${all}, mean ${(sum / all).toFixed(1)} ms, slowest ${slowest.toFixed(1)} ms`);
  assert.ok(full / all >= 0.95, `${full} of ${all}`);
  assert.ok(sum / all < 40);
});

test('500 seeds: the plan replayed in tiny steps against poseOf agrees', () => {
  const STEP = 0.01, cfg = cfgOf({ barMix: 1, barriers: 2 }), used = {};
  let bumps = 0;
  for (let seed = 1; seed <= 500; seed++) {
    const id = LEVEL_IDS[seed % LEVEL_IDS.length], st = stage(id, seed, 1 + seed % 8, cfg), rnd = mulberry32(seed * 31), tag = `${id} ${seed}`;
    if (!st.barriers) continue;
    st.t = rnd() * 60;
    const p = R.planShot(st, -Math.PI * (0.08 + 0.84 * rnd()), { bounces: 4 }), { path, speed, t0 } = p, segs = path.segs;
    let s = 0;
    segs.forEach((g, i) => {
      near(g.s0, s, 1e-9, `${tag} s0`); s += g.len;
      near(Math.hypot(g.dx, g.dz), 1, 1e-9, `${tag} unit`);
      const n = segs[i + 1];
      if (n) {
        const j = (path.jumps || []).find((q) => q.seg === i + 1), b = path.bounces.find((q) => q.seg === i + 1);
        assert.ok(!j !== !b, `${tag} a segment starts at a bounce or a portal`);
        assert.equal(!!n.jump, !!j);
        const e = j ? j.from : n;
        near(Math.hypot(g.x + g.dx * g.len - e.x, g.z + g.dz * g.len - e.z), 0, 1e-9, `${tag} joined`);
      }
      assert.ok(g.x >= YARD.x0 - 1e-6 && g.x <= YARD.x1 + 1e-6 && g.z >= YARD.z0 - 1e-6 && g.z <= YARD.z1 + 1e-6, `${tag} in the yard`);
    });
    near(s, path.len, 1e-9, `${tag} len`);
    assert.ok(path.bounces.filter((b) => !b.free).length <= 4 + (st.twist.bounces || 0));
    /* never inside a solid: what the replay would have hit, the plan has hit */
    const wasIn = new Map();
    for (const g of segs) for (let k = 0; ; k += STEP) {
      const d = Math.min(k, g.len), x = g.x + g.dx * d, z = g.z + g.dz * d, t = t0 + (g.s0 + d) / speed;
      st.barriers.forEach((b, i) => { if (Math.hypot(b.x - x, b.z - z) < 4) solids(b, t).forEach((q, j) => {
        const f = dist(q, x, z), key = i * 4 + j;
        if (q.leaf) {                                  // came in while it was open: it may go on through
          if (f > -1e-6) wasIn.delete(key); else if (q.open) wasIn.set(key, true);
          if (q.open || wasIn.get(key)) return;
        }
        assert.ok(f > -2e-4, `${tag} ${b.type} tunnelled ${f} at ${g.s0 + d}`);
      }); });
      if (d >= g.len) break;
    }
    /* each barrier bounce: on the face, mirrored in the face's own frame */
    for (const b of path.bounces) {
      if (b.kind !== 'bar') continue;
      bumps++;
      used[b.barType] = (used[b.barType] || 0) + 1;
      const w = st.barriers[b.bar], t = t0 + b.s / speed, off = (o) => Math.abs(dist(o, b.x, b.z)) + Math.abs(dist(o, b.x + b.nx * 1e-3, b.z + b.nz * 1e-3) - 1e-3);
      const q = solids(w, t).filter((o) => !o.open).reduce((m, o) => (off(o) < off(m) ? o : m));
      assert.equal(w.type, b.barType); assert.equal(b.free, w.type === 'bumper');
      near(dist(q, b.x, b.z), 0, 2e-5, `${tag} ${w.type} touch`);
      near(dist(q, b.x + b.nx * 1e-3, b.z + b.nz * 1e-3), 1e-3, 5e-5, `${tag} ${w.type} normal`);
      /* speed of the touched point, from two poses */
      const h = 1e-5, P = B.poseOf(w, t - h, {}), Q = B.poseOf(w, t + h, {}), turn = (Q.ang - P.ang) / (2 * h), m = B.poseOf(w, t, {});
      const ux = (Q.x - P.x) / (2 * h) - turn * (b.z - m.z), uz = (Q.z - P.z) / (2 * h) + turn * (b.x - m.x);
      const g = segs[b.seg - 1], o = segs[b.seg], vx = g.dx * speed, vz = g.dz * speed, c = (vx - ux) * b.nx + (vz - uz) * b.nz;
      assert.ok(c < 1e-6, `${tag} came from outside`);
      const wx = vx - 2 * c * b.nx, wz = vz - 2 * c * b.nz, l = Math.hypot(wx, wz);
      near(Math.hypot(wx - ux, wz - uz), Math.hypot(vx - ux, vz - uz), 1e-6, `${tag} energy in the face's frame`);
      if (!o) continue;
      const out = wx / l * b.nx + wz / l * b.nz, un = (ux * b.nx + uz * b.nz) / speed;
      if (out > un + 1e-3 + 1e-6) near(Math.hypot(o.dx - wx / l, o.dz - wz / l), 0, 1e-5, `${tag} ${w.type} mirrored`);
      assert.ok(o.dx * b.nx + o.dz * b.nz > un, `${tag} leaves the face`);
    }
    for (const j of path.jumps || []) {
      const b = st.barriers[j.bar], mouths = [b.a, b.b], into = mouths.find((m) => Math.abs((j.from.x - m.x) * m.nx + (j.from.z - m.z) * m.nz) < 1e-6 && Math.hypot(j.from.x - m.x, j.from.z - m.z) <= b.w / 2 + 1e-6);
      const exit = mouths.find((m) => m !== into);
      near(Math.hypot(j.to.x - exit.x, j.to.z - exit.z), Math.hypot(j.from.x - into.x, j.from.z - into.z), 1e-6, `${tag} mouth`);
      near(j.to.dx * exit.nx + j.to.dz * exit.nz, -(j.from.dx * into.nx + j.from.dz * into.nz), 1e-9, `${tag} portal angle`);
    }
    /* events and counts */
    const ev = p.events, of = (t) => ev.filter((e) => e.type === t);
    ev.reduce((m, e) => { assert.ok(e.at >= m - 1e-9 && e.at <= path.len + 1e-9, `${tag} order`); return e.at; }, 0);
    assert.equal(of('portal').length, (path.jumps || []).length);
    assert.ok(of('ring').length <= 1);
    assert.equal(p.use.portal, of('portal').length); assert.equal(p.use.ring, of('ring').length);
    for (const t of ['slide', 'paddle', 'gate', 'bumper']) assert.equal(p.use[t], path.bounces.filter((b) => b.barType === t).length);
    const two = p.hits.filter((e) => e.x2), ring = of('ring')[0];
    const after = ring && ev.slice(ev.indexOf(ring)).find((e) => e.type === 'break');
    assert.deepEqual(two, after ? [after] : [], `${tag} x2`);
    for (const t of ['portal', 'ring']) used[t] = (used[t] || 0) + p.use[t];
    /* the clock at the end is the one the plan flew by */
    R.settle(st, p);
    near(st.t, t0 + path.len / speed, 1e-9, `${tag} settle`);
  }
  console.log('#', bumps, JSON.stringify(used));
  for (const t of B.BAR_TYPES) assert.ok(used[t] > 5, `${t} used ${used[t]}`);
});

test('aim line: frozen barriers mirror like still walls', () => {
  const b = bar('slide', { w: 6, r: 3.01, ang: 0.5, amp: 1.3, v: 2, ph: 0.4, ax: 1, az: 0 }), a = UP + 0.05;
  const p = R.trace(BOW.x, BOW.z, a, 1, 30, [], { list: [b], t0: 3.2, speed: Infinity }), q = B.poseOf(b, 3.2), k = p.bounces[0], o = p.segs[1];
  assert.equal(k.kind, 'bar');
  near(dist({ ...q, w: b.w, d: b.d }, k.x, k.z), 0, 1e-5, 'on the frozen face');
  near(o.dx * k.nx + o.dz * k.nz, -(p.segs[0].dx * k.nx + p.segs[0].dz * k.nz), 1e-9, 'plain mirror');
  assert.deepEqual(R.trace(BOW.x, BOW.z, a, 2, 30, []), R.trace(BOW.x, BOW.z, a, 2, 30, [], { list: [], t0: 0, speed: 12 }));
});

test('free bumper, its speed for its time, portals cost no bounce', () => {
  const post = bar('bumper', { w: 0.84, d: 0.84, r: 0.42 });
  const st = yard([post]), p = R.planShot(st, UP + 0.02, { bounces: 0 });
  assert.equal(p.path.bounces.length, 1); assert.ok(p.path.bounces[0].free && p.path.segs.length === 2);
  assert.ok(p.path.segs[1].len > 0.5, 'flies on after its last bounce');
  const long = R.planShot(yard([post], { barCfg: cfgOf({ bumpTime: 0.5 }) }), UP + 0.02), hit = long.events.find((e) => e.type === 'bounce' && e.bounce.free), pace = long.events.find((e) => e.type === 'pace');
  near(hit.boost, 1.3, 1e-12, 'boost'); near(pace.at - hit.at, 0.5 * long.speed * 1.3, 1e-9, 'half a second at the higher speed'); assert.equal(pace.boost, 1);
  const g = long.path.segs[pace.seg]; assert.ok(pace.at >= g.s0 && pace.at <= g.s0 + g.len);
  const ice = R.planShot(yard([post], { twist: { iceSpeed: 1.3 }, barCfg: cfgOf({ bumpTime: 0.5 }) }), UP + 0.02), last = ice.events.filter((e) => e.type === 'pace')[0];
  let sec = 0, from = ice.events.find((e) => e.bounce?.free), v = from.boost;
  for (const e of ice.events) if (e.at > from.at && e.at <= last.at) { sec += (e.at - from.at) / (ice.speed * v); from = e; v = e.boost; }
  near(sec, 0.5, 1e-9, 'ice walls on the way');
  const door = bar('portal', { w: 1.56, d: 0.4, r: 0.78, z: -6.5, a: { wall: 'F', x: 0, z: -6.5, nx: 0, nz: 1 }, b: { wall: 'L', x: -5, z: 4, nx: 1, nz: 0 }, pair: 1 });
  const j = R.planShot(yard([door]), UP, { bounces: 0 });
  assert.equal(j.path.bounces.length, 0); assert.ok(j.path.jumps.length === 1 && j.path.segs[1].jump && j.path.segs[1].dx > 0.999);
  near(j.path.len, 20.83 + 10, 1e-6, 'through and on to the right wall'); assert.equal(j.use.portal, 1);
});

test('ring: the next glass gets x2, only that one, a second ring adds nothing', () => {
  const disc = (z) => ({ x: 0, z, x0: 0, z0: z, r: 0.6, up: true, size: 'small', moving: false });
  const hoop = (z) => bar('ring', { z, w: 1.24, d: 0.12, r: 0.62 });
  const p = R.planShot(yard([hoop(6), hoop(5)], { discs: [disc(9), disc(3), disc(0)] }), UP);
  assert.deepEqual(p.hits.map((h) => !!h.x2), [false, true, false]);
  assert.equal(p.events.filter((e) => e.type === 'ring').length, 1); assert.equal(p.use.ring, 1);
  assert.equal(p.events.find((e) => e.type === 'ring').bar, 0);
});

test('slow arrows, fast walls and 16 barriers at once', () => {
  const cfg = cfgOf({ slideSpeed: 2, paddleSpeed: 3, barMix: 1 }), list = [];
  for (let i = 0; i < 16; i++) list.push(bar(i % 2 ? 'paddle' : 'slide', { x: -3.6 + (i % 4) * 2.4, z: -4 + Math.floor(i / 4) * 3.6, w: 1.2, r: 0.62, amp: 0.5, v: 6, ph: i, ax: 1, az: 0, ang0: i, rate: 2.3 }));
  for (let i = 0; i < 200; i++) for (const speed of [4, 12]) {
    const p = R.planShot(yard(list, { barCfg: cfg, t: i * 0.37 }), -Math.PI * (i + 0.5) / 200, { bounces: 6, speed });
    assert.ok(p.path.len <= p.speed * R.MAX_FLIGHT_S + 1e-9 && p.path.segs.every((g) => Number.isFinite(g.x + g.z + g.dx + g.dz) && Math.abs(Math.hypot(g.dx, g.dz) - 1) < 1e-9));
    for (const b of p.path.bounces) if (b.kind === 'bar' && p.path.segs[b.seg]) assert.ok(p.path.segs[b.seg].len > 0);
  }
});

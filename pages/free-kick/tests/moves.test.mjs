// fk-4 moves and flight mods: contract CONTRACT-fk4.md sections 1 and 3.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { launch, step, predict, envFor, autoInput } from '../src/physics.js';
import { createKickSim } from '../src/kicksim.js';
import { createKeepers, createWall } from '../src/keeper.js';
import { newMods } from '../src/perks.js';
import { drillNode, autoDrill, DRILLS } from '../src/drills.js';
import { tweaks } from '../src/config.js';
import { rng } from '../src/rng.js';
import { goldenKicks } from './golden-kicks.mjs';

const T = tweaks();
const HALF = 3.66, BAR = 2.44, R = 0.11;
const mods = (o = {}) => ({ ...newMods(), shots: ['curl', 'dip', 'driver', 'knuckle', 'banana'], ...o });
const node = (o = {}) => ({ seed: 7, type: 'league', ball: { x: 0, z: 22 }, wall: { count: 0, jump: false, shift: 0, offset: 0 },
  keeper: { skill: 0.5, reach: 1.15, react: 0.25, reads: 0.4, twin: false, startX: 0 }, wind: { x: 0, z: 0 }, wet: 0, zone: null, bossId: null, ...o });
const kick = (o = {}) => ({ yaw: 0, pitch: 0.2, power: 0.6, side: 0, top: 0, shot: 'curl', quality: 1, ...o });
const sim = (n, input, m = mods(), o = {}) => createKickSim({ node: n, input, mods: m, T, r: rng(1), keepers: [], ...o });
const run = (s, each) => { for (let i = 0; i < 2000 && !s.done; i++) { each?.(s); s.step(); } assert.ok(s.done); return s.result(); };
const cross = (a) => [a.at(-3), a.at(-2)];

test('golden: with no new mods 200 seeded kicks are what they were before fk-4', () => {
  const list = goldenKicks({ autoInput, predict, createKickSim, createKeepers, createWall });
  assert.equal(list.length, 200);
  const hash = createHash('sha256').update(JSON.stringify(list)).digest('hex');
  assert.equal(hash, '751466a686ab00da88ea61f7f23563475a8d37105641b92df123dff9f4aecb74');
});

test('dragMul keeps the pace, powerErrMul calms the power error only', () => {
  const far = node({ ball: { x: 0, z: 30 } }), inp = kick({ power: 0.8, pitch: 0.3 });
  assert.ok(predict(inp, far, mods({ dragMul: 0.7 }), T).length < predict(inp, far, mods(), T).length);
  assert.ok(cross(predict(inp, far, mods({ dragMul: 0.7 }), T))[1] > cross(predict(inp, far, mods(), T))[1] + 0.1);
  const go = (m, s) => launch(kick({ quality: 0.3 }), far, mods(m), T, rng(s));
  const speed = (b) => Math.hypot(...b.v), clean = speed(launch(kick(), far, mods(), T, null));
  for (let s = 1; s < 20; s++) {
    const a = go({}, s), b = go({ powerErrMul: 0.5 }, s);
    assert.ok(Math.abs((speed(b) - clean) * 2 - (speed(a) - clean)) < 1e-6);
    assert.deepEqual(a.w.map((v) => v.toFixed(9)), b.w.map((v) => v.toFixed(9)));
  }
});

test('the bot aims with the flight mods it has', () => {
  const far = node({ ball: { x: 0, z: 34 } });
  const m = mods({ dragMul: 0.7, powerMul: 1.1, bendMul: 1.3 });
  let good = 0, blind = 0;
  for (let i = 0; i < 20; i++) {
    const n = { ...far, seed: i + 1 };
    const inside = (inp) => { const [x, y] = cross(predict(inp, n, m, T)); return Math.abs(x) < HALF && y < BAR; };
    if (inside(autoInput(n, m, T, rng(i), 1))) good++;
    if (inside(autoInput(n, mods(), T, rng(i), 1))) blind++;
  }
  assert.ok(good >= 14 && good > blind, `${good} against ${blind}`);
});

test('heavy ball spills like a storm ball, never less than the storm', () => {
  const vz = (type, heavy) => {
    const n = node({ type }), env = envFor(n, mods({ heavy }));
    env.colliders.keeper = [{ a: [0.2, 1, 5], b: [0.2, 1, 5], r: 0.19, hands: true }];
    const s = launch(kick(), n, mods(), T, null);
    s.p = [0, 1, 5.5]; s.v = [0, 0, -20]; s.w = [0, 0, 0];
    for (let i = 0; i < 6; i++) step(s, 1 / 120, env, T);
    return s.v[2];
  };
  assert.ok(vz('league', 0.4) < vz('league', 0));
  assert.equal(vz('storm', 0.4), vz('storm', 0));
});

test('rattle: about that share of woodwork goes in, the preview does not tell', () => {
  const inp = kick({ yaw: Math.atan2(3.82, 22) });
  let inn = 0;
  for (let s = 1; s <= 200; s++) {
    const res = run(sim(node({ seed: s * 7919 }), inp, mods({ rattle: 0.5 })));
    assert.ok(res.offPost);
    if (res.outcome === 'goal') { inn++; assert.equal(res.reason, null); }
  }
  assert.ok(inn > 75 && inn < 125, `${inn}`);
  assert.notEqual(run(sim(node(), inp)).outcome, 'goal');
  for (const seed of [1, 2, 3, 4]) assert.deepEqual(predict(inp, node({ seed }), mods({ rattle: 1 }), T), predict(inp, node({ seed }), mods(), T));
});

test('cornerWide: near misses round the top corner drop in, every other flight is untouched', () => {
  const m = mods({ cornerWide: 0.3 });
  let eased = 0, same = 0;
  for (let x = 2.2; x <= 4.6; x += 0.12) for (let p = 0.24; p <= 0.4; p += 0.008) for (const s of [-1, 1]) {
    const inp = kick({ yaw: s * Math.atan2(x, 22), pitch: p });
    const a = sim(node(), inp), b = sim(node(), inp, m), ra = run(a), rb = run(b);
    if (JSON.stringify(a.frames) === JSON.stringify(b.frames)) { same++; continue; }
    eased++;
    assert.equal(rb.outcome, 'goal'); assert.ok(!rb.offPost);
    const g = rb.events.find((e) => e.type === 'goal');
    assert.ok(g.p[1] > 1.65 && Math.abs(g.p[0]) < HALF - R);
    const line = ra.events.find((e) => e.type === 'out' || e.type === 'goal');
    if (!ra.offPost) {
      const [lx, ly] = [Math.abs(line.p[0]), line.p[1]];
      assert.ok(lx <= HALF + 0.31 && ly <= BAR + 0.31 && ly > 1.68, JSON.stringify(line.p));
      assert.ok(lx > HALF - R - 0.01 || ly > BAR - R - 0.01, JSON.stringify(line.p));
    }
    // nothing changes before the last quarter of a second
    const i = b.frames.findIndex((f, j) => a.frames[j] && f.p.some((v, k) => v !== a.frames[j].p[k]));
    assert.ok(g.t - b.frames[i].t < 0.26);
  }
  assert.ok(eased > 30 && same > 300, `${eased} eased, ${same} same`);
});

test('late dip: ready once in the window, drops the ball, reported in used', () => {
  const inp = kick({ pitch: 0.34, power: 0.62 }), over = run(sim(node(), inp));
  assert.equal(over.outcome, 'over');
  assert.deepEqual(over.used, { dip: false, thunder: false });
  const s = sim(node(), inp, mods({ lateDip: true }));
  assert.equal(s.dipReady, false); assert.equal(s.dip(), false);
  let first = null;
  const res = run(s, (q) => {
    if (q.dipReady && first === null) first = q.ball.p[2];
    if (q.ball.p[2] < 9 && q.dipReady) { assert.equal(q.dip(), true); assert.equal(q.dip(), false); }
  });
  assert.ok(first <= 19.8 && first > 19);
  assert.equal(res.outcome, 'goal'); assert.equal(res.used.dip, true);
  run(sim(node(), inp), (q) => assert.equal(q.dipReady || q.dip(), false));
});

test('a dip that spoils a good kick is named', () => {
  const wall = () => createWall(node({ wall: { count: 4, jump: false, offset: 0 } }), T, rng(2), mods());
  const inp = kick({ pitch: 0.32, power: 0.55 });
  assert.equal(run(sim(node(), inp, mods(), { wall: wall() })).outcome, 'goal');
  const res = run(sim(node(), inp, mods({ lateDip: true }), { wall: wall() }), (q) => q.dip());
  assert.equal(res.outcome, 'wall'); assert.equal(res.reason.text, 'Dipped too soon, into the wall');
  // a kick that hit the wall anyway is not blamed on the dip
  const low = run(sim(node(), kick({ pitch: 0.2, power: 0.55 }), mods({ lateDip: true }), { wall: wall() }), (q) => q.dip());
  assert.equal(low.outcome, 'wall'); assert.doesNotMatch(low.reason.text, /Dipped/);
});

test('thunder: armed only with the mod, faster, and the keeper wakes later', () => {
  const m = mods({ thunder: true }), before = JSON.stringify(m);
  const go = (thunder, mm) => {
    const k = createKeepers(node(), T, rng(3), mm);
    return { res: run(sim(node(), kick({ yaw: 0.1, thunder }), mm, { keepers: k })), k: k[0] };
  };
  const a = go(false, m), b = go(true, m), c = go(true, mods());
  assert.ok(Math.abs(b.res.topSpeed / a.res.topSpeed - 1.15) < 1e-6);
  assert.ok(Math.abs(b.k.react - a.k.react - 0.25) < 1e-9);
  assert.deepEqual([a.res.used.thunder, b.res.used.thunder, c.res.used.thunder], [false, true, false]);
  assert.equal(c.res.topSpeed, a.res.topSpeed);
  assert.equal(JSON.stringify(m), before);
  const own = mods({ thunder: true, shotDefs: { mine: { speed: 1, side: 1, base: 0, gain: 0.8, lean: 0.3, flight: ['curl'] } } });
  assert.equal(run(sim(node(), kick({ shot: 'mine', thunder: true }), own)).shot, 'mine');
});

test('wall: jumps flag, smaller jump, mannequins of a fixed height', () => {
  const top = (nw, m) => {
    const w = createWall(node({ wall: { count: 4, jump: true, offset: 0, ...nw } }), T, rng(5), m);
    let t = 0;
    w.onStrike();
    for (let i = 0; i < 120; i++) { w.update(1 / 120); t = Math.max(t, ...w.players.map((p) => p.jumpY)); }
    return { w, t };
  };
  const a = top({}, mods()), b = top({}, mods({ wallJumpMul: 0.6 }));
  assert.ok(Math.abs(b.t / a.t - 0.6) < 0.02);
  assert.ok(a.w.players.every((p) => p.jumps === true));
  assert.ok(top({ jump: false }).w.players.every((p) => p.jumps === false));
  assert.ok(top({}, mods({ wallFreeze: true })).w.players.every((p) => p.jumps === false));
  const d = top({ count: 5, jump: false, tall: 2.3 }, mods());
  assert.ok(d.w.players.every((p) => p.h === 2.3 && !p.jumps)); assert.equal(d.t, 0);
  assert.ok(d.w.colliders().every((c) => c.y1 === 2.3));
});

test('drill kicks: verdict in the result, a reason only when it helps', () => {
  const seen = {};
  for (const { id } of DRILLS) for (let i = 0; i < 5; i++) for (let s = 1; s <= 12; s++) {
    const n = drillNode(id, i, s * 31, T, 2), m = mods(), r = rng(s * 100 + i);
    const input = autoDrill(n, m, T, r.fork('aim'), 0.6);
    const res = run(sim(n, input, m, { r: r.fork('sim'), keepers: createKeepers(n, T, r.fork('k'), m), wall: createWall(n, T, r.fork('w'), m) }));
    assert.ok([0, 0.5, 1].includes(res.drill.hit), `${id} ${res.drill.hit}`);
    assert.ok(res.drill.text && !/undefined|NaN/.test(res.drill.text));
    if (res.drill.hit || id === 'hoops') assert.equal(res.reason, null, id);
    else if (id === 'wall' || id === 'wet') assert.ok(res.reason?.text, `${id} ${res.outcome}`);
    (seen[id] ||= [0, 0])[res.drill.hit ? 0 : 1]++;
  }
  console.log('  hits/misses at skill .6:', JSON.stringify(seen));
  assert.equal(run(sim(node(), kick())).drill, undefined);
});

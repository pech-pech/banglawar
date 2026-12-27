import test from 'node:test';
import assert from 'node:assert/strict';
import { launch, step, predict, classify, autoInput, envFor, windNow } from '../src/physics.js';
import { createKickSim } from '../src/kicksim.js';

const T = { gravity: 9.81, drag: 0.22, magnus: 1, maxSpeed: 34, minSpeed: 14, spinMax: 70, knuckle: 1, bounce: 0.55, wetSlow: 0.35,
  inputError: 1, windMul: 1, wallJump: 0.55, wallCountAdd: 0 };
const rng = seed => { let a = seed >>> 0; const f = () => { a = a + 0x6D2B79F5 >>> 0; let t = Math.imul(a ^ a >>> 15, 1 | a);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; f.n++; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; f.n = 0; return f; };
const node = (o = {}) => ({ seed: 7, ball: { x: 0, z: 22 }, wall: { count: 0, jump: false, shift: 0, offset: 0 },
  keeper: { startX: 0 }, wind: { x: 0, z: 0 }, wet: 0, zone: null, ...o });
const kick = (o = {}) => ({ yaw: 0, pitch: 0.2, power: 0.6, side: 0, top: 0, shot: 'curl', quality: 1, ...o });
const fakeWall = (count, z, x = 0, top = 1.84) => {
  const players = Array.from({ length: count }, (_, i) => ({ x: x + (i - (count - 1) / 2) * 0.5, z, h: top, jumpY: 0, lean: 0 }));
  return { players, onStrike() {}, update() {}, colliders: () => players.map(q => ({ x: q.x, z: q.z, y0: 0, y1: top - 0.1, r: 0.27 })) };
};
const fakeKeeper = (cs) => ({ state: { x: 0, hands: [0, 1, 0.3], lookAt: [0, 0, 0], phase: 'set' }, onStrike() {}, update() {}, colliders: () => cs });
function run(n, input, extra = {}) {
  const sim = createKickSim({ node: n, input, mods: extra.mods || {}, T: extra.T || T, r: rng(1), keepers: extra.keepers || [], wall: extra.wall });
  let i = 0; while (!sim.done && i++ < 2000) sim.step();
  assert.ok(sim.done);
  return { sim, res: sim.result() };
}
const atLine = a => [a.at(-3), a.at(-2), a.at(-1)];

test('straight shot into an empty goal scores and nets', () => {
  const { res, sim } = run(node(), kick());
  assert.equal(res.outcome, 'goal'); assert.equal(res.zone, 'centre');
  assert.ok(res.events.some(e => e.type === 'net'));
  assert.ok(sim.ball.p[2] < 0 && sim.ball.p[2] > -2.01);
  assert.ok(sim.frames.length > 30 && sim.frames.length <= 900);
});

test('side spin sign and curl bend 1.5..4 m over 22 m', () => {
  for (const side of [0.5, 0.75, 1]) {
    const x = atLine(predict(kick({ side }), node(), {}, T))[0];
    const l = atLine(predict(kick({ side: -side }), node(), {}, T))[0];
    console.log(`  curl side ${side}: ${x.toFixed(2)} m`);
    assert.ok(x >= 1.5 && x <= 4.2, `${x}`);
    assert.ok(Math.abs(x + l) < 0.01);
  }
});

test('topspin dips, backspin floats, dip shot drops late', () => {
  const y = top => atLine(predict(kick({ top, pitch: 0.26 }), node(), {}, T))[1];
  assert.ok(y(0.8) < y(0) - 0.5); assert.ok(y(-0.8) > y(0) + 0.5);
  const at = (shot, z) => { const a = predict(kick({ shot, pitch: 0.28 }), node(), {}, T);
    for (let i = 0; i < a.length; i += 3) if (a[i + 2] <= z) return a[i + 1]; return a.at(-2); };
  const early = at('curl', 14) - at('dip', 14), late = at('curl', 1) - at('dip', 1);
  assert.ok(early < 0.5 && late > 1, `${early} ${late}`);
});

test('driver is flat and fast, knuckle wobbles', () => {
  const { res } = run(node(), kick({ shot: 'driver', pitch: 0.5, power: 0.9 }));
  assert.ok(res.topSpeed > 115 && res.flightTime < 0.9);
  assert.ok(Math.max(...predict(kick({ shot: 'driver', pitch: 0.5, power: 0.9 }), node(), {}, T).filter((_, i) => i % 3 === 1)) < 2);
  const xs = [...predict(kick({ shot: 'knuckle', power: 0.7 }), node(), {}, T)].filter((_, i) => i % 3 === 0);
  let turns = 0; for (let i = 2; i < xs.length; i++) if ((xs[i] - xs[i - 1]) * (xs[i - 1] - xs[i - 2]) < 0) turns++;
  const dev = Math.max(...xs.map(Math.abs));
  assert.ok(turns >= 1 && dev > 0.1 && dev < 1.5, `${turns} ${dev}`);
});

test('wind pushes', () => {
  const x = atLine(predict(kick(), node({ wind: { x: 7, z: 0 } }), {}, T))[0];
  assert.ok(x > 0.5 && x < 3, `${x}`);
  assert.equal(atLine(predict(kick(), node({ wind: { x: 7, z: 0 } }), { windMul: 0 }, T))[0], 0);
});

test('post and bar events; postCounts turns woodwork into a goal', () => {
  const yaw = Math.atan2(3.72, 22);
  const { res } = run(node(), kick({ yaw }));
  assert.ok(res.events.some(e => e.type === 'post')); assert.ok(res.offPost);
  assert.equal(run(node(), kick({ yaw: Math.atan2(3.82, 22) }), { mods: { postCounts: true } }).res.outcome, 'goal');
  let bar = false;
  for (let p = 0.2; p < 0.4 && !bar; p += 0.002) bar = run(node(), kick({ pitch: p })).res.events.some(e => e.type === 'bar');
  assert.ok(bar);
});

test('wall blocks a driver; ghostWall ignores it', () => {
  const inp = kick({ shot: 'driver', pitch: 0.1, power: 0.9 });
  const { res } = run(node(), inp, { wall: fakeWall(4, 12.85) });
  assert.equal(res.outcome, 'wall'); assert.ok(res.events.some(e => e.type === 'wall'));
  assert.equal(run(node(), inp, { wall: fakeWall(4, 12.85), mods: { ghostWall: true } }).res.outcome, 'goal');
});

test('keeper capsules save, frames copy keeper state', () => {
  const k = fakeKeeper([{ a: [0, 0, 0.3], b: [0, 2.4, 0.3], r: 0.6, hands: false }]);
  const { res, sim } = run(node(), kick(), { keepers: [k] });
  assert.equal(res.outcome, 'saved');
  assert.notEqual(sim.frames[0].k[0].hands, k.state.hands);
});

test('misses are wide, over, short', () => {
  assert.equal(run(node(), kick({ yaw: 0.4 })).res.outcome, 'wide');
  assert.equal(run(node(), kick({ pitch: 0.45, power: 0.7 })).res.outcome, 'over');
  assert.equal(run(node({ ball: { x: 0, z: 34 } }), kick({ power: 0, pitch: 0.05 })).res.outcome, 'short');
  assert.equal(classify([], null).outcome, 'short');
});

test('magnet, doubleCurve, targetHit', () => {
  const inp = kick({ yaw: Math.atan2(2, 22), pitch: 0.19 });
  const base = atLine(predict(inp, node(), {}, T)), mag = atLine(predict(inp, node(), { magnet: 1 }, T));
  assert.ok(Math.hypot(mag[0] - 3.21, mag[1] - 2.04) < Math.hypot(base[0] - 3.21, base[1] - 2.04) - 0.2);
  const a = atLine(predict(kick({ side: 1 }), node(), {}, T))[0], b = atLine(predict(kick({ side: 1 }), node(), { doubleCurve: true }, T))[0];
  assert.ok(Math.abs(b) < Math.abs(a) * 0.7);
  const { res } = run(node({ zone: 'low-right' }), kick({ yaw: Math.atan2(2.6, 22), pitch: 0.17 }));
  assert.ok(res.targetHit, JSON.stringify(res.events[0].p));
});

test('predict equals the real flight at zero error', () => {
  for (const shot of ['curl', 'banana', 'dip', 'knuckle', 'driver']) {
    const n = node({ wind: { x: 3, z: 1 }, wet: 1, ball: { x: 5, z: 24 } });
    const inp = kick({ shot, side: 0.6, top: 0.2, yaw: 0.05 });
    const pred = predict(inp, n, {}, T);
    const s = launch(inp, n, {}, T, rng(99)), env = envFor(n, {});
    for (let i = 1; i * 3 < pred.length - 3; i++) {
      step(s, 1 / 120, env, T); step(s, 1 / 120, env, T);
      for (let j = 0; j < 3; j++) assert.ok(Math.abs(s.p[j] - pred[i * 3 + j]) < 1e-4, `${shot} ${i}`);
    }
  }
  assert.ok(predict(kick(), node(), {}, T, 0.4).length < predict(kick(), node(), {}, T).length * 0.5);
});

test('rng use is fixed and runs repeat', () => {
  const counts = [0, 0.5, 1].map(q => { const r = rng(3); launch(kick({ quality: q }), node(), {}, T, r); return r.n; });
  assert.deepEqual(counts, [7, 7, 7]);
  const a = rng(3), b = rng(3); autoInput(node(), {}, T, a, 1); autoInput(node({ wall: { count: 6, jump: true, offset: 1 } }), {}, T, b, 0.1);
  assert.equal(a.n, b.n);
  const q = kick({ quality: 0.3 });
  assert.deepEqual(run(node(), q).res, run(node(), q).res);
});

test('autoInput goal rates, 22 m, 4 wall, no keeper', () => {
  const rates = {};
  for (const skill of [0.2, 0.5, 0.9, 1]) {
    let goals = 0; const N = 120; const r = rng(11);
    for (let i = 0; i < N; i++) {
      const bx = (i % 9 - 4) * 2;
      const n = node({ seed: i, ball: { x: bx, z: Math.sqrt(22 * 22 - bx * bx) }, keeper: { startX: (i % 3 - 1) * 0.5 },
        wall: { count: 4, jump: i % 2 === 0, offset: ((i % 5) - 2) * 0.2 } });
      const inp = autoInput(n, {}, T, r, skill);
      const top = 1.84 + (n.wall.jump ? T.wallJump : 0);
      const d = 22, f = [-bx / d, -n.ball.z / d], rt = [-f[1], f[0]];
      const players = [0, 1, 2, 3].map(j => { const lat = n.wall.offset + (j - 1.5) * 0.5;
        return { x: bx + f[0] * 9.15 + rt[0] * lat, z: n.ball.z + f[1] * 9.15 + rt[1] * lat, y0: n.wall.jump ? 0.2 : 0, y1: top - 0.27, r: 0.27 }; });
      const sim = createKickSim({ node: n, input: inp, mods: {}, T, r, keepers: [], wall: { players: [], colliders: () => players } });
      while (!sim.done) sim.step();
      if (sim.result().outcome === 'goal') goals++;
    }
    rates[skill] = goals / N;
  }
  console.log('  goal rates', Object.entries(rates).map(([k, v]) => `${k}: ${(v * 100).toFixed(0)}%`).join(', '));
  // autoInput stands in for a human: even skill 1 keeps a floor of error, so it is good but not perfect
  assert.ok(rates[1] >= 0.6 && rates[1] <= 0.95, `${rates[1]}`);
  assert.ok(rates[0.2] < rates[0.5] && rates[0.5] < rates[0.9]);
});

test('wind is steady through a kick, and windNow is what acts', () => {
  const n = node({ wind: { x: 6, z: -1 } });
  const env = envFor(n, { windMul: 0.5 });
  const s = launch(kick(), n, {}, T, null);
  for (let i = 0; i < 240 && s.alive; i++) step(s, 1 / 120, env, T);
  assert.deepEqual(env.wind, [6, 0, -1]);
  assert.deepEqual(n.wind, { x: 6, z: -1 });
  assert.deepEqual(windNow(n, { windMul: 0.5 }, { ...T, windMul: 2 }), { x: 6, z: -1 });
  assert.deepEqual(windNow(n, undefined, T), { x: 6, z: -1 });
});

test('storm ball keeps more pace off the gloves', () => {
  const hit = (type) => {
    const n = node({ type });
    const env = envFor(n, {});
    env.colliders.keeper = [{ a: [0.2, 1, 5], b: [0.2, 1, 5], r: 0.19, hands: true }];
    const s = launch(kick(), n, {}, T, null);
    s.p = [0, 1, 5.5]; s.v = [0, 0, -20]; s.w = [0, 0, 0];
    for (let i = 0; i < 6; i++) step(s, 1 / 120, env, T);
    return s.v[2];
  };
  assert.ok(hit('storm') < hit('league'), 'storm ball carries on toward goal');
});

const DEF = {
  dip: { speed: 1, side: 0.45, base: 0.75, gain: 0.45, lean: 0, flight: ['dip'] },
  knuckle: { speed: 1, side: 0.04, base: 0, gain: 0.05, lean: 0, flight: ['knuckle'], wobble: 1 },
  driver: { speed: 1.12, side: 0.3, base: 0.1, gain: 0.35, lean: 0, flight: ['driver'] },
};

test('a custom shot equal to a built in one flies identically', () => {
  for (const id of ['dip', 'knuckle', 'driver']) {
    const mods = { shotDefs: { mine: DEF[id] } };
    const input = kick({ side: 0.3, top: 0.4, pitch: 0.3, power: 0.8 });
    assert.deepEqual(predict({ ...input, shot: 'mine' }, node(), mods, T), predict({ ...input, shot: id }, node(), {}, T), id);
  }
});

test('custom driver keeps the pitch cap; no shotDefs changes nothing', () => {
  const mods = { shotDefs: { mine: DEF.driver } };
  const s = launch(kick({ shot: 'mine', pitch: 0.5 }), node(), mods, T, null);
  assert.ok(Math.abs(Math.asin(s.v[1] / Math.hypot(...s.v)) - 0.12) < 1e-9);
  assert.equal(s.shot, 'mine');
  assert.deepEqual(predict(kick({ shot: 'dip' }), node(), { shotDefs: {} }, T), predict(kick({ shot: 'dip' }), node(), {}, T));
  assert.equal(launch(kick({ shot: 'nope' }), node(), {}, T, null).shot, 'curl');
});

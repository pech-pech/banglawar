import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createKickSim, autoInput } from '../src/kicksim.js';
import { kickReason } from '../src/reason.js';
import { createKeepers, createWall } from '../src/keeper.js';
import { makeSeason } from '../src/map.js';
import { rng } from '../src/rng.js';
import { tweaks } from '../src/config.js';

const T = tweaks(), MODS = { shots: ['curl', 'knuckle', 'dip', 'driver', 'banana'] };
const CODES = ['wind', 'power', 'spin', 'keeper', 'wall', 'post', 'aim', 'height'];

// an open goal and three cones: the training kick of the first contracts, kept here so 'train' misses stay covered
function trainNode(r) {
  const x = r.range(-5, 5), d = r.range(18.5, 22);
  return { id: 'train', type: 'train', seed: Math.floor(r() * 4294967295), ball: { x, z: Math.sqrt(d * d - x * x) }, zone: r.pick(['top-left', 'top-right']),
    wall: { count: 3, jump: false, shift: 0, offset: x < 0 ? -0.5 : 0.5 }, keeper: { skill: 0, reach: 0.9, react: 0.45, reads: 0, twin: false, startX: 0 },
    wind: { x: r.range(-1.5, 1.5), z: 0 }, rain: 0, wet: 0, bossId: null };
}

function kick(node, input, seed, mods = MODS) {
  const r = rng(seed);
  const sim = createKickSim({ node, input, mods, T, r: r.fork('sim'), keepers: createKeepers(node, T, r.fork('keeper')),
    wall: createWall(node, T, r.fork('wall'), mods) });
  for (let i = 0; i < 1500 && !sim.done; i++) sim.step();
  return sim.result();
}

export function misses(count) {
  const nodes = [];
  for (let s = 1; s <= 12; s++) {
    nodes.push(...makeSeason({ r: rng(s * 77), season: 1 + s % 3, T }).rows.flat().filter(n => n.ball));
    nodes.push(trainNode(rng(s)));
  }
  const types = ['league', 'keeper', 'storm', 'long', 'boss', 'train'], out = [];
  for (let i = 0; out.length < count && i < count * 20; i++) {
    const type = types[out.length % types.length], pool = nodes.filter(n => n.type === type);
    const node = pool[i % pool.length], r = rng(9000 + i);
    const input = autoInput(node, MODS, T, r.fork('aim'), 0.2 + 0.6 * r());
    if (i % 3 === 0) { input.shot = MODS.shots[i % 5]; input.power = 0.25 + 0.75 * r(); input.pitch += (r() - 0.5) * 0.12; input.yaw += (r() - 0.5) * 0.12; }
    const res = kick(node, input, 500 + i);
    if (res.outcome !== 'goal' && !res.targetHit) out.push({ i, node, input, res });
  }
  return out;
}

const agrees = ({ dir, text }) => {
  assert.equal(/\bleft\b/.test(text), dir === 'left', text);
  assert.equal(/\bright\b/.test(text), dir === 'right', text);
  if (dir === 'up') assert.match(text, /over|high/, text);
  if (dir === 'down') assert.match(text, /low|under/, text);
};

test('every miss has a short, consistent, JSON safe reason', () => {
  const list = misses(240), codes = new Set();
  assert.equal(list.length, 240);
  for (const { res } of list) {
    const q = res.reason;
    assert.ok(q && CODES.includes(q.code), res.outcome);
    assert.ok(q.text.length <= 38, q.text);
    assert.ok(Number.isFinite(q.amount) && q.amount >= 0, q.text);
    assert.deepEqual(JSON.parse(JSON.stringify(q)), q);
    agrees(q);
    codes.add(q.code);
  }
  assert.ok(codes.size >= 6, [...codes].join());
});

const open = { type: 'league', seed: 5, ball: { x: 0, z: 20 }, wall: { count: 0 }, wind: { x: 0, z: 0 }, wet: 0 };
const base = { yaw: 0, pitch: 0.22, power: 0.65, side: 0, top: 0, shot: 'curl', quality: 1 };
const ask = (node, input, outcome, events) => kickReason({ node, input, mods: MODS, T, outcome, events });

test('goal and training hit give null', () => {
  assert.equal(ask(open, base, 'goal', []), null);
  assert.equal(kickReason({ node: { ...open, type: 'train' }, input: base, mods: MODS, T, outcome: 'wide', targetHit: true }), null);
});

test('wind is named only when still air would have scored', () => {
  const node = { ...open, wind: { x: -9, z: 0 } };
  const got = [-0.14, -0.12, -0.1, -0.08, -0.06, -0.04].map(yaw => kick(node, { ...base, yaw }, 1).reason).filter(q => q?.code === 'wind');
  assert.ok(got.length, 'no wind reason');
  for (const q of got) assert.equal(q.dir, 'left', q.text);
  const still = kick(open, { ...base, yaw: -0.3 }, 1);
  assert.notEqual(still.reason.code, 'wind');
  assert.equal(still.reason.dir, 'left');
});

test('a weak roll is short, a skied one goes up', () => {
  assert.equal(kick(open, { ...base, power: 0, pitch: 0.05 }, 2).reason.code, 'power');
  assert.equal(kick(open, { ...base, pitch: 0.45 }, 2).reason.dir, 'up');
});

test('the reason speaks on the same axis as the outcome title', () => {
  let over = 0, wide = 0;
  const check = (outcome, q) => {
    assert.doesNotMatch(q.text, /\b[1-4] cm\b/, q.text);
    if (outcome === 'over') { over++; assert.equal(q.dir, 'up', q.text); assert.doesNotMatch(q.text, /wide|left|right|post/, q.text); }
    if (outcome === 'wide') { wide++; assert.ok(q.dir === 'left' || q.dir === 'right', q.text); assert.doesNotMatch(q.text, /over\b|high|bar/, q.text); }
  };
  for (const { res } of misses(600)) check(res.outcome, res.reason);
  // the corners: a hair over or a hair wide, both axes nearly off
  for (const x of [-3.659, -3.6, 3.56, 3.659]) for (const wind of [0, 6]) for (const power of [0.4, 0.65, 0.95]) {
    const node = { ...open, wind: { x: wind, z: 0 } };
    check('over', ask(node, { ...base, power }, 'over', [{ type: 'out', t: 1, p: [x, 2.45, 0] }]));
    check('wide', ask(node, { ...base, power }, 'wide', [{ type: 'out', t: 1, p: [Math.sign(x) * 3.67, 3, 0] }]));
  }
  assert.ok(over > 30 && wide > 100, `${over} ${wide}`);
});

test('result() is cheap and the same when asked twice', () => {
  const run = () => {
    const sim = createKickSim({ node: open, input: { ...base, yaw: 0.3 }, mods: MODS, T, r: rng(3) });
    while (!sim.done) sim.step();
    const t0 = performance.now(), a = sim.result(), ms = performance.now() - t0;
    assert.deepEqual(sim.result().reason, a.reason);
    return ms;
  };
  for (let i = 0; i < 20; i++) run();
  const ms = Array.from({ length: 21 }, run).sort((a, b) => a - b)[10];
  assert.ok(ms < 3, `${ms} ms`);
});

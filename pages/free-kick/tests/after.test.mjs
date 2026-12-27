import test from 'node:test';
import assert from 'node:assert/strict';
import { createAfter } from '../src/after.js';
import { createKickSim, autoInput } from '../src/kicksim.js';
import { createKeepers, createWall } from '../src/keeper.js';
import { tweaks } from '../src/config.js';
import { rng } from '../src/rng.js';

const T = tweaks(), MODS = { powerMul: 1, bendMul: 1, dipMul: 1, errorMul: 1, windMul: 1, shots: ['curl'] };
const NODE = { type: 'league', seed: 4, kicks: 3, ball: { x: 3, z: 22 }, wall: { count: 4, jump: true }, wind: { x: 1, z: 0 }, wet: 0.6, keeper: { skill: 0.6, reach: 1.2, react: 0.25, reads: 0.4, startX: 0 } };
function kick(seed, tune = {}) {
  let dice = 0;
  const base = rng(seed), r = Object.assign(() => { dice++; return base(); }, base);
  const keepers = createKeepers(NODE, T, r, MODS), wall = createWall(NODE, T, r, MODS);
  const sim = createKickSim({ node: NODE, input: { ...autoInput(NODE, MODS, T, rng(seed), 0.7), ...tune }, mods: MODS, T, r, keepers, wall });
  while (!sim.done) sim.step();
  return { sim, keepers, wall, dice: () => dice };
}

test('after every kind of ending the ball comes down and the keeper gets up, without a jump', () => {
  const seen = new Set();
  for (let i = 1; i < 160; i++) {
    const g = kick(i, i % 4 === 0 ? { pitch: 0.42, power: 0.9 } : i % 4 === 1 ? { yaw: 0.35 } : i % 4 === 2 ? { pitch: 0.12, yaw: 0, side: 0, power: 0.8 } : {});
    const kind = g.sim.result().outcome; seen.add(kind);
    const a = createAfter({ ball: g.sim.ball, keepers: g.keepers, wall: g.wall, T, wet: 0.6 }), out = { p: [...g.sim.ball.p], v: [], w: [] }, st = g.keepers[0].state;
    let p = [...out.p], y = st.y, x = st.x, inside = false;
    for (let f = 0; f < 600; f++) {
      a.step(1 / 60, out);
      const d = Math.hypot(out.p[0] - p[0], out.p[1] - p[1], out.p[2] - p[2]);
      assert.ok(d < 0.8 && out.p.every(Number.isFinite), `${kind} ${i}: ball jumped ${d}`);
      assert.ok(Math.abs(st.y - y) < 0.12 && Math.abs(st.x - x) < 0.12, `${kind} ${i}: keeper jumped`);
      inside ||= Math.abs(out.p[0]) < 3.6 && out.p[1] < 2.3 && out.p[2] < -0.2 && out.p[2] > -1.9;
      p = [...out.p]; y = st.y; x = st.x;
    }
    assert.ok(out.p[1] < 0.2, `${kind} ${i}: ball hangs at ${out.p[1]}`);
    assert.ok(Math.abs(st.y) < 0.2 && Math.abs(st.bodyTilt) < 0.25, `${kind} ${i}: keeper stays down ${st.y} ${st.bodyTilt}`);
    assert.ok(g.wall.players.every((q) => q.jumpY === 0));
    if (['wide', 'over', 'short'].includes(kind)) assert.equal(inside, false, `${kind} ${i}: a miss ended up in the net`);
  }
  for (const k of ['goal', 'saved', 'wall', 'over', 'wide']) assert.ok(seen.has(k), `no ${k} in ${[...seen]}`);
});

test('the sim, its result and its dice are left alone', () => {
  for (let i = 1; i < 20; i++) {
    const g = kick(i), res = JSON.stringify(g.sim.result()), frames = JSON.stringify(g.sim.frames), b = JSON.stringify(g.sim.ball), n = g.dice();
    const a = createAfter({ ball: g.sim.ball, keepers: g.keepers, wall: g.wall, T });
    for (let f = 0; f < 200; f++) a.step(1 / 60, { p: [], v: [], w: [] });
    assert.equal(JSON.stringify(g.sim.result()), res); assert.equal(JSON.stringify(g.sim.frames), frames); assert.equal(JSON.stringify(g.sim.ball), b); assert.equal(g.dice(), n);
  }
});

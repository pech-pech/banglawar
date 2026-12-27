// The camera keeps its promises over real flights: node --test tests/cam.test.mjs  (FK_CAM=/abs/cam.js tests another build, FK_CAM_LOG=1 prints numbers)
import test from 'node:test';
import assert from 'node:assert/strict';
import { rng } from '../src/rng.js';
import { DEFAULTS } from '../src/config.js';
import { createKeepers, createWall } from '../src/keeper.js';
import { createKickSim, autoInput } from '../src/kicksim.js';
const { createCam, solveAim } = await import(process.env.FK_CAM || '../src/cam.js');

const SCREENS = [[344, 882], [475, 638], [704, 783]];
const TALL = SCREENS.slice(0, 2);
const MODS = { powerMul: 1, bendMul: 1, dipMul: 1, errorMul: 1, sweetMul: 1, aimPreview: 1, keeperReactAdd: 0, wallFreeze: false, windMul: 1, magnet: 0,
  ghostWall: false, extraTry: 0, doubleCurve: false, postCounts: false, coinMul: 1, shots: ['curl', 'knuckle', 'dip', 'driver', 'banana'] };
const FRAME = 1 / 60, CONTACT = 1.3;

function fakeCamera(w, h) {
  const c = { aspect: w / h, fov: 50, p: [0, 0, 0], f: [0, 0, -1], updateProjectionMatrix() {}, position: { x: 0, y: 0, z: 0, set(x, y, z) { this.x = x; this.y = y; this.z = z; } } };
  c.lookAt = (x, y, z) => { const d = [x - c.position.x, y - c.position.y, z - c.position.z], l = Math.hypot(...d); c.f = d.map((v) => v / l); };
  // screen place in NDC, plus depth
  c.see = (x, y, z) => {
    const [fx, fy, fz] = c.f, hl = Math.hypot(fx, fz), r = [-fz / hl, 0, fx / hl], u = [-fx * fy / hl, hl, -fz * fy / hl];
    const d = [x - c.position.x, y - c.position.y, z - c.position.z], dot = (a) => a[0] * d[0] + a[1] * d[1] + a[2] * d[2];
    const zc = dot(c.f), tv = Math.tan(c.fov * Math.PI / 360);
    return { x: dot(r) / zc / tv / c.aspect, y: dot(u) / zc / tv, z: zc };
  };
  return c;
}
function rig(w, h, { reduced = false, T = {} } = {}) {
  const camera = fakeCamera(w, h), t = { ...DEFAULTS, ...T };
  return { camera, T: t, cam: createCam({ camera, reduced, canvas: { clientHeight: h }, post: {} }, t) };
}
const node = (o = {}) => ({ id: 'n', row: 3, type: 'league', danger: 3, seed: 7, rain: 0, wet: 0.3, kicks: 1, bossId: null, ...o,
  ball: { x: 0, z: 24, ...o.ball }, wall: { count: 4, jump: true, shift: 0, offset: 0.4, ...o.wall },
  keeper: { skill: 0.5, reach: 1.1, react: 0.25, reads: 0.5, twin: false, startX: 0, ...o.keeper }, wind: { x: 0, z: 0, ...o.wind } });
const goalPts = [[-3.66, 0, 0], [3.66, 0, 0], [-3.66, 2.44, 0], [3.66, 2.44, 0]];
const men = (wall) => wall.players.flatMap((q) => [-0.26, 0.26].flatMap((s) => [[q.x + s, q.jumpY, q.z], [q.x + s, q.jumpY + q.h, q.z]]));
const worst = (camera, pts) => Math.max(...pts.map((p) => { const s = camera.see(...p); return s.z < 0.1 ? 99 : Math.max(Math.abs(s.x), Math.abs(s.y)); }));

// The same steps as play.js: aim, run-up, strike, flight, result.
function play(g, nd, shot, seed, each, { aimTime = 1, after = 1.2, skill = 0.8, input } = {}) {
  const { cam, camera, T } = g, r = rng(seed), keepers = createKeepers(nd, T, r, MODS), wall = createWall(nd, T, r, MODS);
  const L = Math.hypot(nd.ball.x, nd.ball.z), dx = -nd.ball.x / L, dz = -nd.ball.z / L;
  const start = [nd.ball.x - dx * 2.75 + dz * 1.9, 0.95, nd.ball.z - dz * 2.75 - dx * 1.9];
  const ctx = { ball: [nd.ball.x, 0.11, nd.ball.z], node: nd, wall: wall.players, power: 0, press: false, keeper: [0, 1.2, 0.5], focus: start.slice() };
  let t = 0;
  const tick = (phase, sim) => {
    t += FRAME;
    if (keepers[0]) ctx.keeper = [keepers[0].state.x, 1.2 + keepers[0].state.y, 0.5];
    cam.update(FRAME, t, ctx); each?.({ phase, t, camera, ctx, wall, sim, keepers });
  };
  cam.setAnchors({ ball: ctx.ball, keeper: ctx.keeper });
  cam.to('aim', { node: nd, cut: true });
  for (let i = 0; i < aimTime / FRAME; i++) { wall.update(FRAME, t); tick('aim'); }
  input ??= autoInput(nd, { ...MODS, shots: [shot] }, T, r, skill);
  cam.to('strike', { node: nd, input });
  for (let s = 0; s < CONTACT; s += FRAME) { // the kicker runs onto the ball
    const k = Math.min(1, s / CONTACT);
    ctx.focus[0] = start[0] + (nd.ball.x + dz * 0.3 - start[0]) * k; ctx.focus[2] = start[2] + (nd.ball.z - dx * 0.3 - start[2]) * k;
    wall.update(FRAME, t); tick('strike');
  }
  const sim = createKickSim({ node: nd, input, mods: MODS, T, r, keepers, wall });
  cam.to('flight', { node: nd, input }); cam.punch?.(input.power);
  const has = (...a) => sim.events.some((e) => a.includes(e.type));
  let calm = 0;
  for (let n = 0; n < 400; n++) {
    sim.step(); sim.step(); for (let i = 0; i < 3; i++) ctx.ball[i] = sim.ball.p[i];
    tick('flight', sim);
    if (has('goal')) { if ((calm += FRAME) > 0.3) break; } else if (has('out')) { if ((calm += FRAME) > 0.15) break; } else if (has('keeper', 'wall', 'post', 'bar') && sim.ball.v[2] > 0.3) { if ((calm += FRAME) > 0.3) break; }
    if (sim.done) break;
  }
  const res = sim.result();
  cam.to(res.outcome === 'goal' ? 'result_goal' : 'result_save', { node: nd, result: res });
  for (let s = 0; s < after; s += FRAME) { if (!sim.done) { sim.step(); sim.step(); for (let i = 0; i < 3; i++) ctx.ball[i] = sim.ball.p[i]; } tick('result', sim); }
  return { res, ctx, wall, tick };
}
const SPOTS = [[0, 17], [0, 24], [0, 32], [-9, 20], [9, 20], [13, 26], [-13, 30], [12, 17]];
const SHOTS = ['curl', 'driver', 'dip', 'knuckle', 'banana'];
const flights = [];
SPOTS.forEach(([x, z], i) => SHOTS.forEach((shot, j) => flights.push([node({ ball: { x, z }, seed: 100 + i * 9 + j,
  wall: { count: 2 + (i + j) % 5, jump: j !== 1, offset: (x < 0 ? -1 : 1) * (0.2 + 0.15 * j), shift: j === 2 ? 0.8 : 0 }, wind: { x: j - 2, z: 0 } }), shot, 40 + i * 7 + j])));
const log = (...a) => process.env.FK_CAM_LOG && console.log(...a);

for (const [w, h] of SCREENS) test(`${w}x${h}: wall, ball and goal stay in frame through ${flights.length} real flights`, () => {
  let wallW = 0, ballW = 0, goalW = 0, cut = 0, n = 0, late = 0, step = 0, turn = 0, small = 9, sum = 0; const out = {};
  for (const [nd, shot, seed] of flights) {
    let before = null, cutHere = false;
    const { res } = play(rig(w, h), nd, shot, seed, ({ phase, camera, ctx, wall }) => {
      if (phase !== 'flight') { before = phase === 'strike' ? [camera.fov, ...camera.f] : null; return; }
      n++;
      const a = worst(camera, men(wall)), b = worst(camera, [ctx.ball]), g = worst(camera, goalPts);
      if (Math.abs(ctx.ball[0]) < 6.5 + Math.abs(nd.ball.x) * Math.max(0, ctx.ball[2] / nd.ball.z) && ctx.ball[1] < 5) ballW = Math.max(ballW, b); // a wild miss may leave
      wallW = Math.max(wallW, a); goalW = Math.max(goalW, g);
      if (a > 1) { cutHere = true; if (ctx.ball[2] < nd.ball.z * 0.5) late++; }
      const gw = (camera.see(3.66, 0, 0).x - camera.see(-3.66, 0, 0).x) / 2; sum += gw; if (Math.abs(ctx.ball[0]) < 3.7) small = Math.min(small, gw);
      if (before) { step = Math.max(step, Math.abs(camera.fov / before[0] - 1)); turn = Math.max(turn, Math.acos(Math.min(1, before[1] * camera.f[0] + before[2] * camera.f[1] + before[3] * camera.f[2])) / FRAME); }
      before = [camera.fov, ...camera.f];
    });
    out[res.outcome] = (out[res.outcome] || 0) + 1; if (cutHere) cut++;
  }
  log(`${w}x${h} worst |ndc| wall ${wallW.toFixed(2)} ball ${ballW.toFixed(2)} goal ${goalW.toFixed(2)}; flights with a cut wall ${cut}/${flights.length} (late frames ${late}/${n}); lens step ${(step * 100).toFixed(1)}%; turn ${turn.toFixed(2)} rad/s; goal width min ${(small * 100).toFixed(0)}% mean ${(sum / n * 100).toFixed(0)}%`, out);
  assert.ok(wallW <= 0.97, `wall ${wallW}`); assert.ok(ballW <= 0.97, `ball ${ballW}`); assert.ok(goalW <= 0.98, `goal ${goalW}`);
  assert.ok(step < 0.06, `lens jump ${step}`); assert.ok(turn < 1.2, `whip ${turn}`);
  if (w < h * 0.8) assert.ok(sum / n > 0.5 && small > 0.33, `goal only ${small} of the width`);
});

test('the keeper is seen over the wall in late flight', () => {
  for (const [w, h] of TALL) for (const [nd, shot, seed] of flights) play(rig(w, h), nd, shot, seed, ({ phase, camera, ctx, wall }) => {
    if (phase !== 'flight' || ctx.ball[2] > nd.ball.z * 0.25) return;
    const top = Math.max(...wall.players.map((q) => camera.see(q.x, q.h, q.z).y)), chest = camera.see(0, 1.35, 0.5).y;
    assert.ok(chest > top - 0.01, `${w} ${nd.ball.z} chest ${chest} wall ${top}`);
  }, { after: 0 });
});

test('T.flightWide widens the flight view and never cuts', () => {
  const at = (v) => { let goal = 0, bad = 0; play(rig(344, 882, { T: { flightWide: v } }), node(), 'curl', 3, ({ phase, camera, wall }) => {
    if (phase === 'flight') { goal += (camera.see(3.66, 0, 0).x - camera.see(-3.66, 0, 0).x); bad = Math.max(bad, worst(camera, men(wall))); } }); return [goal, bad]; };
  assert.ok(at(1.4)[0] < at(1)[0] * 0.9); for (const v of [0.7, 1, 1.6]) assert.ok(at(v)[1] < 1, `${v}`);
});

test('aim: the ball sits at least 34 px above the deck, goal in frame, about as before on 344x882', () => {
  for (const [w, h, deck] of [[344, 882, 168], [344, 882, 240], [475, 638, 170], [475, 638, 240], [704, 783, 200], [360, 640, 220]]) for (const [x, z] of SPOTS) {
    const g = rig(w, h); g.cam.setDeck(deck);
    const nd = node({ ball: { x, z } }); g.cam.setAnchors({ ball: [x, 0.11, z] }); g.cam.to('aim', { node: nd, cut: true });
    for (const press of [false, true]) { // both at rest and with the finger down for 2 s
      for (let i = 0; i < 120; i++) g.cam.update(FRAME, i * FRAME, { ball: [x, 0.11, z], node: nd, wall: [], power: 0.8, press });
      const s = g.camera.see(x, 0, z), gap = (s.y + 1) / 2 * h - deck;
      assert.ok(gap >= 33.9, `${w}x${h} deck ${deck} spot ${x},${z}: ${gap}`);
      assert.ok(worst(g.camera, goalPts) <= 0.97 && Math.abs(s.x) < 0.95, `${w}x${h} ${x},${z} press ${press}`);
      if (h === 882 && deck === 168 && !press) assert.ok(Math.abs(s.y + 0.58) < 0.07, `${s.y}`);
    }
  }
});

test('push-in: slow, about 6 % over a second, x T.pushIn, none with reduced motion', () => {
  const run = (o) => {
    const g = rig(344, 882, o), nd = node(), c = { ball: [0, 0.11, 24], node: nd, wall: [], press: false };
    g.cam.setAnchors({ ball: c.ball }); g.cam.to('aim', { cut: true });
    for (let i = 0; i < 60; i++) g.cam.update(FRAME, 0, c);
    const size = () => g.camera.see(3.66, 0, 0).x - g.camera.see(-3.66, 0, 0).x, a = size(); let step = 0, last = a;
    c.press = true; for (let i = 0; i < 90; i++) { g.cam.update(FRAME, 0, c); step = Math.max(step, Math.abs(size() / last - 1)); last = size(); }
    return [size() / a - 1, step];
  };
  const [k, step] = run(); log('push-in', k, step);
  assert.ok(k > 0.03 && k < 0.075, `${k}`); assert.ok(step < 0.004);
  assert.ok(Math.abs(run({ T: { pushIn: 0 } })[0]) < 0.002); assert.ok(Math.abs(run({ reduced: true })[0]) < 1e-6);
});

test('boss: low run-up view with ball and kicker, then back in flight without a whip', () => {
  for (const [w, h] of SCREENS) for (const [x, z] of SPOTS) {
    const nd = node({ type: 'boss', ball: { x, z } }); let low = 9, turn = 0, was = null, bad = 0, wallLate = 0, runT = 0, sb = 0, sk = 0;
    play(rig(w, h), nd, 'curl', 11, ({ phase, camera, ctx, wall }) => {
      if (phase === 'strike') {
        low = Math.min(low, camera.position.y); const [kx, , kz] = ctx.focus;
        sb = Math.max(sb, worst(camera, [ctx.ball])); if ((runT += FRAME) > 0.35) sk = Math.max(sk, worst(camera, [[kx, 0, kz], [kx, 1.9, kz]]));
      }
      if (phase === 'flight') { bad = Math.max(bad, worst(camera, [ctx.ball])); wallLate = Math.max(wallLate, worst(camera, men(wall))); }
      if (was && phase !== 'aim' && phase !== 'result') turn = Math.max(turn, Math.acos(Math.min(1, was[0] * camera.f[0] + was[1] * camera.f[1] + was[2] * camera.f[2])) / FRAME);
      was = camera.f.slice();
    });
    log('boss', w, x, z, 'low', low.toFixed(2), 'turn', turn.toFixed(2), 'ball', sb.toFixed(2), 'kicker', sk.toFixed(2), 'flight ball', bad.toFixed(2), 'wall', wallLate.toFixed(2));
    assert.ok(low < 0.9, `${low}`); assert.ok(sb < 1 && sk < 1.02, `run-up ${sb} ${sk}`); assert.ok(bad < 1 && wallLate < 1); assert.ok(turn < 1.2, `${turn}`);
  }
  let low = 9; play(rig(344, 882, { T: { lowCam: 0 } }), node({ type: 'boss' }), 'curl', 1, ({ camera }) => { low = Math.min(low, camera.position.y); }, { after: 0 });
  assert.ok(low > 1.5);
});

test('boss run-up fills the screen: kicker 35 to 45 % high, horizon near the middle, ball and goal in frame', () => {
  for (const [w, h] of [...SCREENS, [882, 344], [1200, 800]]) for (const [x, z] of SPOTS) {
    let n = 0, lo = 9, hi = 0, hz = 0, bad = 0;
    play(rig(w, h), node({ type: 'boss', ball: { x, z } }), 'curl', 11, ({ phase, camera, ctx }) => {
      if (phase !== 'strike' || ++n * FRAME < 0.6) return;
      const [kx, , kz] = ctx.focus, a = camera.see(kx, 0, kz), b = camera.see(kx, 1.9, kz), k = (b.y - a.y) / 2;
      lo = Math.min(lo, k); hi = Math.max(hi, k); hz = Math.max(hz, Math.abs(camera.f[1] / Math.hypot(camera.f[0], camera.f[2]) / Math.tan(camera.fov * Math.PI / 360)));
      bad = Math.max(bad, worst(camera, [ctx.ball, ...goalPts, [kx, 0, kz], [kx, 1.9, kz]]));
    }, { after: 0 });
    log('boss fill', w, x, z, 'kicker', lo.toFixed(2), hi.toFixed(2), 'horizon', hz.toFixed(2), 'worst', bad.toFixed(2));
    assert.ok(lo > 0.33 && hi < 0.49, `${w}x${h} ${x},${z} kicker ${lo}..${hi}`); assert.ok(hz < 0.25, `horizon ${hz}`); assert.ok(bad < 1, `${w} ${x},${z} ${bad}`);
  }
});

test('after a miss or a block a whole player is on screen in every frame', () => {
  let blocks = 0;
  for (const [w, h] of SCREENS) for (const [nd, shot, seed] of [...flights, ...flights.slice(0, 10).map(([a, , s]) => [a, 'low', s])]) {
    const low = shot === 'low'; let empty = 0;
    const { res } = play(rig(w, h), nd, low ? 'driver' : shot, seed, ({ phase, camera, ctx, wall, sim }) => {
      if (phase !== 'result' || sim.result().outcome === 'goal') return;
      const men = [[ctx.keeper[0], 1.9, ctx.keeper[2]], ...wall.players.map((q) => [q.x, q.h, q.z])];
      if (!men.some(([x, y, z]) => worst(camera, [[x, 0, z], [x, y, z]]) < 1)) { if (!empty++) log("empty", ctx.keeper, ctx.ball, camera.position.x, camera.position.z, camera.see(...ctx.keeper), camera.see(ctx.keeper[0],0,.5)); }
    }, { after: 1.7, input: low ? { yaw: 0.02, pitch: 0.05, power: 0.8, side: 0, top: 0, quality: 1, shot: 'driver' } : undefined });
    if (res.outcome === 'wall') blocks++;
    assert.equal(empty, 0, `${w}x${h} ${nd.ball.x},${nd.ball.z} ${res.outcome}`);
  }
  assert.ok(blocks > 5, `${blocks} blocks`);
});

test('result shots: goal starts behind the net; heads keep 0.25 m of air, waist in frame, panel or not', () => {
  const seen = { goal: 0, save: 0 };
  for (const [w, h] of [...SCREENS, [882, 344], [1200, 800]]) for (const [nd, shot, seed] of flights) for (const panel of [false, true]) {
    const { res, ctx, camera, cam, wall } = (() => { const g = rig(w, h); return { ...g, ...play(g, nd, shot, seed, null, { after: 0.4 }) }; })();
    const goal = res.outcome === 'goal'; seen[goal ? 'goal' : 'save']++;
    if (goal) assert.ok(camera.position.z < -4 && camera.f[2] > 0.6, 'behind the net first');
    if (goal && h > w) assert.ok(worst(camera, [ctx.ball]) < 1, `ball in the net unseen: ${ctx.ball}`);
    ctx.panel = panel;
    if (panel) cam.to(goal ? 'result_goal' : 'result_save', { node: nd, cut: true, celebrate: true });
    for (let i = 0; i < 80; i++) cam.update(FRAME, i * FRAME, ctx);
    const people = [[ctx.keeper[0], 1.92, ctx.keeper[2]], [ctx.focus[0], 1.92, ctx.focus[2]], ...wall.players.map((q) => [q.x, q.h, q.z])];
    let subj = 0;
    people.forEach(([x, top, z], i) => {
      const a = camera.see(x, top + 0.25, z), b = camera.see(x, 0.95, z);
      if (b.z < 0.8 || Math.abs(b.x) > 1) return;
      if (i < 2) subj++;
      assert.ok(a.y <= 1.0, `${w}x${h} ${res.outcome} panel ${panel} person ${i} head at ${a.y}`); assert.ok(b.y > -1, `waist ${b.y}`);
    });
    assert.ok(subj > 0, `nobody to look at ${w}x${h} ${res.outcome} panel ${panel} ball ${ctx.ball} keeper ${ctx.keeper} scorer ${ctx.focus} ${JSON.stringify(camera.see(...ctx.keeper))}`);
  }
  assert.ok(seen.goal > 5 && seen.save > 5, JSON.stringify(seen));
});

test('punch: short, small, x T.punch; reduced motion has none', () => {
  const run = (o, k = 1) => { const g = rig(344, 882, o), c = { ball: [0, 0.11, 24], wall: [] }; g.cam.setAnchors(c); g.cam.to('aim', { cut: true });
    for (let i = 0; i < 30; i++) g.cam.update(FRAME, 0, c);
    const f = g.camera.fov; let m = 0; g.cam.punch(k); for (let i = 0; i < 24; i++) { g.cam.update(FRAME, 0, c); m = Math.max(m, 1 - g.camera.fov / f); } return [m, Math.abs(g.camera.fov / f - 1)]; };
  const [m, rest] = run(); assert.ok(m > 0.02 && m < 0.08, `${m}`); assert.ok(rest < 1e-3);
  assert.equal(run({ T: { punch: 0 } })[0] < 1e-6, true); assert.ok(run({ reduced: true })[0] < 1e-6);
});

test('reduced motion: the flight view stands still and still holds the wall and goal', () => {
  for (const [w, h] of SCREENS) for (const [nd, shot, seed] of flights.slice(0, 20)) {
    let p = null, move = 0, bad = 0;
    play(rig(w, h, { reduced: true }), nd, shot, seed, ({ phase, camera, wall }) => { if (phase !== 'flight') return; const q = camera.position; if (p) move = Math.max(move, Math.hypot(q.x - p[0], q.y - p[1], q.z - p[2])); p = [q.x, q.y, q.z]; bad = Math.max(bad, worst(camera, men(wall)), worst(camera, goalPts)); });
    assert.ok(move < 1e-3, `${move}`); assert.ok(bad <= 1, `${bad}`);
  }
});

test('no wall, odd input, empty context: nothing breaks', () => {
  const g = rig(344, 882); for (const m of ['menu', 'map', 'intro', 'aim', 'strike', 'flight', 'result_goal', 'result_save', 'replay']) { g.cam.to(m, {}); for (let i = 0; i < 30; i++) g.cam.update(FRAME, i * FRAME, {}); assert.ok(Number.isFinite(g.camera.fov + g.camera.position.x + g.camera.f[1]), m); }
  g.cam.setDeck(NaN); g.cam.punch(); g.cam.shake(); g.cam.update(FRAME, 1, { wall: null });
  play(g, node({ wall: { count: 0 } }), 'curl', 5);
  assert.ok(solveAim({ bx: 0, bz: 24, dist: 8.5, height: 2.6, side: 0, fov: 27, aspect: 0.39 }).fov > 10);
});

test('the next try cuts from a result shot straight to the aim frame; the scorer is seen before the replay', () => {
  const at = (g) => [g.camera.position.x, g.camera.position.y, g.camera.position.z];
  for (const from of ['result_goal', 'result_save']) {
    const g = rig(344, 882), c = { ball: [0, 0.11, 24], wall: [], focus: [0, 1, 24] };
    g.cam.setAnchors(c); g.cam.to('aim', { cut: true }); g.cam.update(FRAME, 0, c);
    const p = at(g), f = g.camera.fov;
    g.cam.to(from); for (let i = 0; i < 90; i++) g.cam.update(FRAME, 0, c);
    if (from === 'result_goal') assert.ok(g.camera.position.z > 5, 'on the scorer after 1.5 s, not behind the net');
    g.cam.to('aim'); g.cam.update(FRAME, 0, c);
    assert.ok(Math.hypot(...at(g).map((v, i) => v - p[i])) < 0.05 && Math.abs(g.camera.fov - f) < 0.2, from);
  }
});

// node tests/play.test.mjs  (or node --test tests/)
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.js';
import { ISLANDS, ISLETS, CLOUD_Y, TAU } from '../src/layout.js';
import * as P from '../src/play.js';
import { createHunt } from '../src/hunt.js';
import { createDinos } from '../src/dinos.js';
import { createCamera, buildRide, aimPose, floorY, clearY, framing, wrap, dirOf } from '../src/camera.js';

const R2D = 180 / Math.PI;
// the values these checks were written for, whatever the Tweak defaults are
const OLD = { powerMax: 80, pullMax: 140, preview: 0.9, slowmo: 0.25, targetsUp: 3, dinosUp: 3, shake: 1, dinoFun: 1 }, O = { ...P.DEF, ...OLD };
const goals = s => [...P.spotTargets(s).map(t => ({ ...t, name: 'spot ' + t.id })), { ...P.beaconDisc(1 - s), name: 'beacon' }];

test('every far spot and both beacons are hit within one thumb stroke', () => {
  let maxPull = 0;
  for (const s of [0, 1]) for (const T of goals(s)) {
    const from = P.muzzleOf(s), tag = `station ${s} ${T.name}`;
    // aim at the centre; if a crest is in the way, at the upper half of the disc, as a player would
    let ok = null, res = null;
    for (const up of [0, 0.35, 0.6, 0.75]) {
      const sol = P.solveShot({ from, to: { ...T.pos, y: T.pos.y + up * T.r }, speed: 80 }); assert.ok(sol, tag + ' no solution');
      const px = P.pitchToPull(sol.pitch * R2D, O); maxPull = Math.max(maxPull, px);
    assert.ok(px >= 140 && px <= 260, `${tag} needs ${px.toFixed(0)} px`);
    const a = P.pullToAim(Math.round(px), O); assert.equal(a.power, 1);                     // whole pixels only, like a thumb
      res = P.simulate({ from, yaw: sol.yaw, pitch: a.pitch / R2D, speed: 80, targets: P.spotTargets(s).filter(t => t.id === T.id && T.name !== 'beacon'), beacon: P.beaconDisc(1 - s) });
      if (res.kind === (T.name === 'beacon' ? 'beacon' : 'target')) { ok = up; break; }
    }
    assert.notEqual(ok, null, `${tag} -> ${JSON.stringify(res)}`); if (ok) console.log('  aims high over a crest:', tag, ok);
  }
  console.log('  longest pull needed', maxPull.toFixed(0), 'px');
});
test('one pixel never jumps over a target', () => {
  for (const s of [0, 1]) for (const T of goals(s)) {
    const D = Math.hypot(T.pos.x - ISLANDS[s].station.x, T.pos.z - ISLANDS[s].station.z), sol = P.solveShot({ from: P.muzzleOf(s), to: T.pos, speed: 80 }), px = P.pitchToPull(sol.pitch * R2D, O);
    const step = (P.pullToAim(px + 1, O).pitch - P.pullToAim(px, O).pitch) / R2D * D;
    assert.ok(step < T.r * 0.5, `${s} ${T.name} ${step}`); assert.ok(0.09 / R2D * D < T.r * 0.5);
  }
});
test('aim map: monotonic, continuous, limits', () => {
  let q = P.pullToAim(40, O);
  for (let d = 41; d < 500; d++) { const a = P.pullToAim(d, O); assert.ok(a.pitch >= q.pitch && a.power >= q.power && a.pitch - q.pitch < 0.5); q = a; }
  assert.equal(P.pullToAim(9999, O).pitch, 60);
  const g = P.strokeGain(500, 638); assert.ok(P.gearDy(638 - 500 - 10, g) > 190); assert.equal(P.strokeGain(200, 638), 1);
});
test('ring score', () => { assert.equal(P.ringScore(0, 1), 10); assert.equal(P.ringScore(0.95, 1), 1); assert.equal(P.ringScore(1, 1), 1); assert.equal(P.ringScore(0.25, 1), 8); });
test('homing pulls a near miss in, leaves a wide one out', () => {
  const B = P.beaconDisc(1), from = P.muzzleOf(0), aimAt = dx => { const s = P.solveShot({ from, to: { ...B.pos, x: B.pos.x + dx }, speed: 80 }); return P.simulate({ from, ...s, speed: 80, beacon: B }).kind; };
  assert.equal(aimAt(4), 'beacon'); assert.equal(aimAt(9), 'miss');
});
test('world: ground, water, islet, cloud', () => {
  assert.equal(P.solidAt(0, 0, 10), 'ground'); assert.equal(P.solidAt(14, 8, -205), 'water'); assert.equal(P.solidAt(-30, 5, -72), 'rock');
  assert.equal(P.solidAt(0, -60, -110), 'cloud'); assert.equal(P.solidAt(0, 40, 0), null); assert.equal(P.solidAt(0, -43, 46), null);
});

test('aim framing: archer in the left third, clear of the target line, at every screen', () => {
  for (const [w, h] of [[475, 638], [344, 882], [816, 568], [704, 783]]) for (const s of [0, 1]) for (const pow of [0, 1]) {
    const st = ISLANDS[s].station, A = aimPose(s, st.yaw, 0.1 * pow, pow, w / h), c = new THREE.PerspectiveCamera(A.fov, w / h, 0.15, 1400);
    c.position.set(A.pos.x, A.pos.y, A.pos.z); c.rotation.set(A.pitch, A.yaw, 0, 'YXZ'); c.updateMatrixWorld(); c.updateProjectionMatrix();
    const at = (side, y) => { const x = st.x - Math.cos(st.yaw) * -side, z = st.z + Math.sin(st.yaw) * -side; return new THREE.Vector3(x, st.y + y, z).project(c); };
    const mid = at(0, 1.2), right = at(0.25, 1.2), left = at(-0.25, 1.2);
    assert.ok(mid.x < -0.3 && mid.x > -0.62, `${w}x${h} archer x ${mid.x}`); assert.ok(right.x < -0.03, `${w}x${h} covers centre ${right.x}`); assert.ok(left.x > -1, `${w}x${h} cut ${left.x}`);
    assert.ok(at(0, 1.75).y < 0.2, 'head below horizon area');
    if (pow) for (const T of goals(s)) {                                               // turned to it, each goal is on screen at full draw
      const from = P.muzzleOf(s), sol = P.solveShot({ from, to: T.pos, speed: 80 }), Q = aimPose(s, sol.yaw, sol.pitch, 1, w / h);
      c.position.set(Q.pos.x, Q.pos.y, Q.pos.z); c.rotation.set(Q.pitch, Q.yaw, 0, 'YXZ'); c.updateMatrixWorld();
      const n = new THREE.Vector3(T.pos.x, T.pos.y, T.pos.z).project(c); assert.ok(Math.abs(n.x) < 0.3 && Math.abs(n.y) < 0.75, `${w}x${h} ${s} ${T.name} at ${n.x.toFixed(2)},${n.y.toFixed(2)}`);
    }
  }
});
test('ride paths: clear of ground, smooth, right length', () => {
  for (const to of [0, 1]) {
    const B = ISLANDS[to].beacon, z = to ? -1 : 1, R = buildRide(to, { x: B.x, y: B.cy, z: B.z }, { x: 0, y: -0.1, z }), p = {}, a = {}, b = {};
    let low = 99, turn = 0, where = 0;
    for (let s = 0; s < R.len - 14; s += 1) { R.at(s, p); const c = p.y - floorY(p.x, p.z); if (c < low) { low = c; where = s; } R.tan(s, a); R.tan(s + 1, b); turn = Math.max(turn, Math.acos(Math.min(1, a.x * b.x + a.y * b.y + a.z * b.z))); }
    console.log(`  ride to ${to}: ${R.len.toFixed(0)} m, lowest ${low.toFixed(1)} m at ${where}, sharpest ${(turn * R2D).toFixed(1)} deg/m`);
    assert.ok(low > 2.4, `ride ${to} low ${low} at ${where}`); assert.ok(turn * R2D < 7, `ride ${to} kink ${turn * R2D}`); assert.ok(R.len > 220 && R.len < 520);
  }
});

// ---------- full loop with a fake page
function world({ w = 475, h = 638, api = {}, reduced = false } = {}) {
  const L = {}, ev = {}, log = [];
  const el = { clientWidth: w, clientHeight: h, style: {}, addEventListener: (n, f) => { L[n] = f; }, removeEventListener() {}, setPointerCapture() {} };
  const ctx = { renderer: { domElement: el }, camera: new THREE.PerspectiveCamera(60, w / h, 0.15, 1400), time: 0, rt: 0, timeScale: 1, state: 'menu', station: 0, reduced, focus: new THREE.Vector3(),
    U: { uWind: { value: new THREE.Vector3(9, 0, -9) } }, api, tw: k => OLD[k],
    bus: { on: (n, f) => (ev[n] ||= []).push(f), emit: (n, d) => { if (n !== 'draw' && n !== 'arrowmove') log.push([n, d]); (ev[n] || []).forEach(f => f(d)); } } };
  api.play = P.createPlay(ctx); api.cam = createCamera(ctx); let scale = 1, clock = 1000; const seen = { ndc: [], low: 99, jump: 0 }, last = new THREE.Vector3(); let has = false;
  const step = (n = 1, watch) => { for (let i = 0; i < n; i++) {
    const r = 1 / 60; clock += r * 1000; ctx.rt += r; scale += (ctx.timeScale - scale) * 0.2; const dt = r * scale; ctx.time += dt; api.play.update(dt); api.cam.update(dt);
    const c = ctx.camera.position; assert.ok(Number.isFinite(c.x + c.y + c.z + ctx.camera.quaternion.x + ctx.camera.fov), 'finite camera');
    seen.low = Math.min(seen.low, c.y - floorY(c.x, c.z)); if (has) seen.jump = Math.max(seen.jump, last.distanceTo(c)); last.copy(c); has = true; watch?.(); } };
  const pt = (n, x, y, id = 1) => L[n]({ pointerId: id, clientX: x, clientY: y, button: 0, timeStamp: clock, preventDefault() {} });
  const drag = (dx, dy, x = w / 2, y = 80) => { pt('pointerdown', x, y); for (let i = 1; i <= 20; i++) { step(); pt('pointermove', x + dx * i / 20, y + dy * i / 20); } step(12); };
  return { ctx, step, pt, drag, log, seen, names: () => log.map(e => e[0]), w, h };
}
const inShot = (W, p, m = 0.98) => { const n = p.clone().project(W.ctx.camera); return Math.abs(n.x) < m && Math.abs(n.y) < m && n.z < 1; };

test('look keeps yaw and never shoots, cancel works, second finger is ignored', () => {
  const W = world(); const { play } = W.ctx.api; play.start(0); W.step(120);
  W.pt('pointerdown', 200, 200); W.pt('pointermove', 260, 210); W.pt('pointerdown', 10, 10, 2); W.pt('pointerup', 10, 300, 2); W.pt('pointerup', 260, 210); W.step(30);
  assert.ok(Math.abs(play.aim.yaw * R2D + 12) < 0.05, 'yaw ' + play.aim.yaw * R2D); assert.equal(play.stats.shots, 0);
  W.drag(0, 150); assert.ok(play.aim.power > 0.99); W.pt('pointermove', W.w / 2, 90); W.pt('pointerup', W.w / 2, 90); assert.ok(W.names().includes('cancel')); assert.equal(play.stats.shots, 0);
  W.drag(0, 150); W.pt('pointercancel', W.w / 2, 230); W.step(5); assert.equal(play.stats.shots, 0); assert.equal(W.ctx.state, 'aim');
});
test('thumb roll-off at lift does not move the shot, a fast pull counts in full', () => {
  const W = world(); const { play } = W.ctx.api; play.start(0); W.step(60);
  W.drag(0, 200); const yaw = play.aim.yaw, pit = play.aim.pitch; W.pt('pointermove', W.w / 2 + 9, 80 + 192); W.pt('pointerup', W.w / 2 + 11, 80 + 190);
  assert.ok(Math.abs(play.shots[0].yaw - yaw * R2D) < 0.02); assert.ok(Math.abs(play.shots[0].pitch - pit * R2D) < 0.03);
  play.skip(); play.skip(); W.step(2); assert.equal(W.ctx.state, 'aim');
  W.pt('pointerdown', 200, 80); W.pt('pointermove', 200, 120); W.pt('pointermove', 200, 280); W.pt('pointerup', 200, 280); assert.equal(play.shots[1].power, 1);
});
for (const [w, h] of [[475, 638], [344, 882], [816, 568]]) for (const st of [0, 1]) test(`thumb shots hit every goal and stay in frame ${w}x${h} station ${st}`, () => {
  for (const T of goals(st)) {
    const W = world({ w, h }), { play } = W.ctx.api; play.start(st); W.step(150);
    // fallback targets light 5; light the wanted one
    W.ctx.api.targets = { list: () => [T].filter(t => t.name !== 'beacon').concat([]) };
    const s = play.solve(T.name === 'beacon' ? 'beacon' : T.id); let need = wrap(play.aim.yaw - s.yaw) * R2D / 0.2;       // look strokes first
    while (Math.abs(need) > 1) { const d = Math.max(-w * 0.4, Math.min(w * 0.4, need)); W.drag(d, 0); W.pt('pointerup', w / 2 + d, 80); need -= d; }
    const dy = P.pitchToPull(s.pitch * R2D, O);
    W.drag(0, Math.round(dy)); W.pt('pointerup', w / 2, 80 + Math.round(dy));
    let bad = 0, n = 0; W.seen.low = 99;
    for (let i = 0; i < 1400 && W.ctx.state === 'flight'; i++) W.step(1, () => { if (W.ctx.state === 'flight') { n++; if (!inShot(W, play.arrow.pos)) bad++; } });
    assert.equal(W.ctx.state, T.name === 'beacon' ? 'ride' : 'impact', T.name + ' ' + JSON.stringify(play.shots)); assert.ok(bad <= n * 0.03, `${T.name}: arrow out of frame ${bad}/${n}`);
    if (T.name !== 'beacon') { const c = new THREE.Vector3(T.pos.x, T.pos.y, T.pos.z); let out = 0; for (let i = 0; i < 70; i++) W.step(1, () => { if (W.ctx.state === 'impact' && !inShot(W, c, 0.8)) out++; }); assert.ok(out < 8, `${T.name}: target out of frame ${out}`); }
    assert.ok(W.seen.low >= 0.55, `${T.name}: camera ${W.seen.low.toFixed(2)} m over ground`);
  }
});
test('ride: events in order, smooth camera, arrow in frame, lands in the aim pose', () => {
  for (const [w, h] of [[475, 638], [344, 882], [816, 568]]) for (const st of [0, 1]) {
    const W = world({ w, h }), { play } = W.ctx.api; play.start(st); W.step(150); const s = play.solve('beacon'); play.fire(s.yaw * R2D, s.pitch * R2D, 1);
    for (let i = 0; i < 900 && W.ctx.state !== 'ride'; i++) W.step(); assert.equal(W.ctx.state, 'ride');
    let bad = 0, n = 0; W.seen.low = 99; W.seen.jump = 0; let spin = 0, q = null, su = 0; const at = [];
    for (let i = 0; i < 500 && W.ctx.state === 'ride'; i++) W.step(1, () => { n++; if (play.ride && play.ride.u < 0.9 && !inShot(W, play.arrow.pos)) { bad++; at.push(+play.ride.u.toFixed(2)); } const c = W.ctx.camera.quaternion; if (q) { const v = q.angleTo(c) * R2D * 60; if (v > spin) { spin = v; su = play.ride?.u; } } q = c.clone(); });
    console.log(`  ${w}x${h} to ${1 - st}: ${n} frames, off frame ${bad}, camera low ${W.seen.low.toFixed(1)} m, max step ${W.seen.jump.toFixed(2)} m, max spin ${spin.toFixed(0)} deg/s at ${su?.toFixed(2)}`, at.join(' '));
    assert.ok(n > 350 && n < 370); assert.ok(bad < 6, 'off frame ' + bad); assert.ok(W.seen.low >= 0.6); assert.ok(W.seen.jump < 2.6); assert.ok(spin < 190, 'spin ' + spin);
    assert.equal(W.ctx.station, 1 - st); W.step(60); const A = aimPose(1 - st, play.aim.yaw, play.aim.pitch, 0, w / h);
    assert.ok(W.ctx.camera.position.distanceTo(new THREE.Vector3(A.pos.x, A.pos.y, A.pos.z)) < 0.05);
    const N = W.names(), i = k => N.indexOf(k); assert.ok(i('release') < i('beacon') && i('beacon') < i('ridestart') && i('ridestart') < i('rideend'));
  }
});
test('dino touch, miss, skip, touch-to-continue, reduced motion', () => {
  const W = world({ api: { dinos: { hitTest: (a, b) => (b.z < 0 ? { who: 'herd2', pos: b.clone() } : null), positions: () => [{ who: 'herd2', pos: new THREE.Vector3(0, 1, 0), r: 1 }] } } }), { play } = W.ctx.api;
  play.start(0); W.step(90); play.fire(0, 3, 1); for (let i = 0; i < 200 && W.ctx.state === 'flight'; i++) W.step(); assert.ok(W.names().includes('dinotouch')); assert.equal(W.ctx.state, 'impact');
  W.step(30); W.pt('pointerdown', 100, 100); assert.equal(W.ctx.state, 'aim'); W.pt('pointerup', 100, 100);
  delete W.ctx.api.dinos; play.fire(90, 5, 1); W.step(60); assert.equal(W.ctx.state, 'flight'); W.pt('pointerdown', 9, 9); W.pt('pointerup', 9, 9); assert.ok(W.names().includes('miss')); assert.equal(W.ctx.state, 'aim');
  const R = world({ reduced: true }); R.ctx.api.play.start(0); R.step(30); R.ctx.api.play.goto('ride'); assert.equal(R.ctx.state, 'ride'); R.step(60); assert.equal(R.ctx.state, 'aim'); assert.equal(R.ctx.station, 1);
  for (const g of ['menu', 'aim', 'draw', 'flight', 'impact', 'ride', 'aim-falls']) { R.ctx.api.play.goto(g); R.step(20); }
});
test('a dino in the way of a beacon shot feels it, the ride still starts', () => {
  for (const st of [0, 1]) {
    const W = world({ api: { dinos: { hitTest: (a, b) => (a.distanceTo(b) > 0 && W.ctx.state === 'flight' ? { who: 'flyer', pos: b.clone() } : null), positions: () => [] } } }), { play } = W.ctx.api;
    play.start(st); W.step(90); const s = play.solve('beacon'); play.fire(s.yaw * R2D, s.pitch * R2D, 1); for (let i = 0; i < 900 && W.ctx.state === 'flight'; i++) W.step();
    assert.equal(W.ctx.state, 'ride', JSON.stringify([st, s, play.shots.at(-1)])); assert.equal(W.names().filter(n => n === 'dinotouch').length, 1);
  }
});
test('soak: 400 wild shots, never stuck, never under ground', () => {
  const W = world(), { play } = W.ctx.api; play.start(0); W.step(120); let a = 7; const rnd = () => (a = (a * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 400; i++) { play.fire(ISLANDS[W.ctx.station].station.yaw * R2D + (rnd() - 0.5) * 140, rnd() * 40 - 8, 0.3 + 0.7 * rnd()); W.step(4 + Math.floor(rnd() * 90)); if (rnd() < 0.8) play.skip(); W.step(5); play.skip(); W.step(1); }
  let g = 0; while (W.ctx.state !== 'aim' && g++ < 3000) W.step(); assert.equal(W.ctx.state, 'aim'); assert.equal(play.stats.shots, 400); assert.ok(W.seen.low >= 0.55, 'low ' + W.seen.low);
});

// ---------- the hunt
function herd() { // three still dinosaurs and a fourth, seen by the real hunt and play code
  const L = [['runner0', 'runner', -4, 6], ['runner1', 'runner', 5, -4], ['flyer', 'flyer', 14, -30], ['runner2', 'runner', -16, -20]].map(([who, kind, x, z]) => ({ who, kind, pos: new THREE.Vector3(x, kind === 'flyer' ? 14 : 2.6, z), r: 1.2, ghost: false }));
  return { L, prey: () => L, positions: () => L, visit() { for (const d of L) d.ghost = false; }, ghost(who) { const d = L.find(q => q.who === who); if (!d || d.ghost) return false; return (d.ghost = true); },
    hitTest(a, b) { const q = new THREE.Vector3(), l = new THREE.Line3(a, b); for (const d of L) if (!d.ghost && l.closestPointToPoint(d.pos, true, q).distanceTo(d.pos) < 1) return { who: d.who, pos: q.clone() }; return null; } };
}
function hunting() {
  const D = herd(), W = world({ api: { dinos: D } }), B = [0, 1].map(i => ({ ...P.beaconDisc(i) }));
  W.ctx.api.targets = { list: () => [], beacon: i => B[i], activate() {} }; W.ctx.api.hunt = createHunt(W.ctx); W.ctx.api.play.start(0); W.step(120);
  const shoot = (id, off = 0) => { const s = W.ctx.api.play.solve(id); W.ctx.api.play.fire(s.yaw * R2D + off, s.pitch * R2D, 1); for (let i = 0; i < 2000 && W.ctx.state === 'flight'; i++) W.step(); const st = W.ctx.state; for (let i = 0; i < 400 && W.ctx.state === 'impact'; i++) W.step(); return st; };
  return { W, D, H: W.ctx.api.hunt, shoot };
}
test('hunt: nearest first, three ghosts open the beacon, ghosts do not count twice, a visit starts again', () => {
  const { W, D, H, shoot } = hunting(), seen = [];
  assert.equal(H.open, false); shoot('beacon'); assert.equal(W.ctx.station, 0, 'closed beacon must not carry you'); assert.ok(!W.names().includes('ridestart'));
  for (let i = 0; i < 3; i++) { const g = H.goal(); assert.equal(g.kind, 'dino'); assert.equal(g.left, 3 - i); seen.push(g.id); assert.equal(H.open, false); shoot(g.id); assert.ok(D.L.find(d => d.who === seen[i]).ghost, seen[i] + ' is a ghost'); assert.equal(D.L.length, 4); assert.equal(H.hit(seen[i], D.L[0].pos), false); }
  assert.deepEqual(seen, ['runner0', 'runner1', 'runner2']); assert.equal(W.names().filter(n => n === 'ghost').length, 3); assert.equal(H.open, true);
  assert.equal(H.goal().kind, 'beacon'); W.step(120); const v = W.ctx.api.targets.beacon(1), n = new THREE.Vector3(v.pos.x, v.pos.y, v.pos.z).project(W.ctx.camera); assert.ok(Math.abs(n.x) < 0.1, 'beacon centred ' + n.x);
  assert.equal(shoot('beacon'), 'ride'); for (let i = 0; i < 900 && W.ctx.state !== 'aim'; i++) W.step(); assert.equal(W.ctx.station, 1); assert.equal(H.hits, 0); assert.ok(D.L.every(d => !d.ghost));
});
test('aim help: a near miss bends in, a clear miss does not, off means off; the sway of the grass never moves the arrow', () => {
  const run = (off, help) => { const { W, D, shoot } = hunting(); W.ctx.tw = k => (k === 'aimHelp' ? help : OLD[k]); shoot('runner1', off); return D.L.find(d => d.who === 'runner1').ghost; };
  assert.equal(run(2.6, 1), true); assert.equal(run(2.6, 0), false); assert.equal(run(9, 1), false);
});

// ---------- big dinosaurs take more than one hit
function bigGame() { // the still herd and a big hunter farther out than the runners; hurt() counts hits as dinos.js does
  const D = herd(), rex = { who: 'rex', kind: 'rex', pos: new THREE.Vector3(2, 3.5, -26), r: 1.6, ghost: false, big: true, hp: 3, max: 3 };
  D.L.push(rex);
  D.hurt = who => { const d = D.L.find(q => q.who === who); return d.big ? --d.hp : 0; };
  const W = world({ api: { dinos: D } }), B = [0, 1].map(i => ({ ...P.beaconDisc(i) }));
  W.ctx.api.targets = { list: () => [], beacon: i => B[i], activate() {} }; W.ctx.api.hunt = createHunt(W.ctx); W.ctx.api.play.start(0); W.step(120);
  return { W, D, rex, H: W.ctx.api.hunt, play: W.ctx.api.play };
}
test('a big dinosaur needs 3 arrows: two hurts that do not count for the beacon, then a ghost', () => {
  const { W, rex, H, play } = bigGame(), of = n => W.log.filter(e => e[0] === n).map(e => e[1]);
  for (let i = 1; i <= 3; i++) {
    const s = play.solve('rex'); play.fire(s.yaw * R2D, s.pitch * R2D, 1);
    for (let k = 0; k < 2000 && W.ctx.state === 'flight'; k++) W.step(); assert.equal(W.ctx.state, 'impact', `arrow ${i}: ${JSON.stringify(play.shots.at(-1))}`);
    for (let k = 0; k < 400 && W.ctx.state === 'impact'; k++) W.step(); assert.equal(W.ctx.state, 'aim', 'stuck after arrow ' + i);
    assert.equal(of('dinohurt').length, Math.min(i, 2)); assert.equal(of('ghost').length, i === 3 ? 1 : 0);
    assert.equal(rex.ghost, i === 3); assert.equal(H.hits, i === 3 ? 1 : 0, 'a hurt must not count for the beacon'); assert.equal(H.open, false);
  }
  const [a, b] = of('dinohurt');
  for (const [e, left] of [[a, 2], [b, 1]]) { assert.equal(e.who, 'rex'); assert.equal(e.kind, 'rex'); assert.equal(e.left, left); assert.equal(e.max, 3); assert.equal(e.r, 1.6); assert.ok(Number.isFinite(e.pos.x + e.pos.y + e.pos.z), 'hurt without a place'); }
  assert.equal(play.stats.hurts, 2); assert.equal(play.stats.ghosts, 1); assert.equal(play.stats.shots, 3);
});
test('the goal sticks to a wounded big one until it is a ghost', () => {
  const { W, rex, H } = bigGame();
  assert.equal(H.goal().id, 'runner0', 'the nearest comes first');
  assert.equal(H.hit('rex', rex.pos), false); assert.equal(H.hits, 0);
  for (let i = 0; i < 3; i++) { W.step(30); assert.equal(H.goal().id, 'rex', 'goal left the wounded one'); }
  H.hit('runner0', rex.pos); assert.equal(H.goal().id, 'rex', 'another ghost must not take the goal away');
  assert.equal(H.hit('rex', rex.pos), false); assert.equal(H.hit('rex', rex.pos), true);
  assert.notEqual(H.goal().id, 'rex'); assert.equal(H.hits, 2);
});

// the real herd (no drawing) with every kind on: the hit count follows the Tweak
for (const hits of [1, 3, 5]) test(`bigHits ${hits}: the big ones take ${hits}, the small ones 1, a new visit starts over`, async () => {
  const log = [], tweaks = { bigHits: hits, kindsPerVisit: 8 };
  const ctx = { scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(), seed: 1, station: 0, tier: 0, time: 0, rt: 0, state: 'aim', U: {}, api: {}, tw: k => tweaks[k], bus: { on() {}, emit: (n, d) => log.push([n, { ...d }]) } };
  const D = ctx.api.dinos = await createDinos(ctx), H = createHunt(ctx);
  for (let visit = 0; visit < 2; visit++) {
    H.visit(0); log.length = 0;
    const list = D.prey().map(d => ({ who: d.who, kind: d.kind, big: d.big, max: d.max, hp: d.hp, pos: d.pos.clone(), ghost: d.ghost }));
    assert.ok(list.every(d => !d.ghost), 'still a ghost after a visit');
    for (const d of list) { const big = d.kind === 'rex' || d.kind === 'spino'; assert.equal(d.big, big, d.who); assert.equal(d.max, big ? hits : 1, d.who + ' max'); assert.equal(d.hp, d.max, d.who + ' hp'); }
    for (const who of ['rex', 'spino', 'horn']) {
      const d = list.find(q => q.who === who); assert.ok(d, 'not on: ' + who);
      const n = d.big ? hits : 1, before = H.hits; log.length = 0;
      for (let i = 1; i <= n; i++) assert.equal(H.hit(who, d.pos.clone()), i === n, `${who} arrow ${i} of ${n}`);
      assert.deepEqual(log.filter(e => e[0] === 'dinohurt').map(e => e[1].left), Array.from({ length: n - 1 }, (_, i) => n - 1 - i), who);
      assert.equal(log.filter(e => e[0] === 'ghost').length, 1, who); assert.equal(H.hits, before + 1); assert.equal(H.hit(who, d.pos.clone()), false, 'a ghost counted twice');
    }
  }
  D.dispose();
});

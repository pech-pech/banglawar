import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.js';
import * as LAY from '../src/layout.js';
import { makeDrive } from '../src/drive.js';
import { buildPath, createSkyGrab } from '../src/fight/skygrab.js';

const { mulberry32, groundY, rimR, CLOUD_Y, ISLETS } = LAY, lands = LAY.LANDS || LAY.ISLANDS;
// back height (hang), length
const KINDS = { runner: [1.35, 2.6], raptor: [1.3, 3], horn: [2.6, 6], plate: [3.2, 7.5], rex: [4.2, 11], spino: [3.8, 13], longneck: [6, 18], flyer: [1.1, 5] };
const WATER = (x, z) => LAY.waterAt?.(x, z) ?? (!LAY.waterAt && Math.hypot(x - LAY.LAKE.x, z - LAY.LAKE.z) < LAY.LAKE.r ? LAY.LAKE.y : null);
const cases = [];
{ const R = mulberry32(11);
  for (let i = 0; i < 240; i++) {
    const I = lands[i % lands.length], kind = Object.keys(KINDS)[(i / lands.length | 0) % 8], air = kind === 'flyer', [hang, len] = KINDS[kind]; let x, z, k = 0;
    do { const a = R() * 7, q = Math.sqrt(R()) * 0.86 * I.R; x = I.c[0] + Math.cos(a) * q; z = I.c[2] + Math.sin(a) * q; k++; } while ((groundY(x, z) === null || Math.hypot(x - I.station.x, z - I.station.z) < 15 || I.beacon && Math.hypot(x - I.beacon.x, z - I.beacon.z) < 7) && k < 200);
    cases.push({ I, kind, air, hang, len, x, z, y: Math.max(groundY(x, z) + (air ? 6 + R() * 20 : hang * 0.6), (WATER(x, z) ?? -99) + 0.4), seed: i });
  } }
const V = () => new THREE.Vector3(), span = (len) => Math.min(28, Math.max(9, 1.8 * len));

test('path: over the ground, round the archer and the beacons, ends over open cloud, no jumps', () => {
  const o = V(), w = V(), v = V(); let bad = 0, slow = 0, worst = 0, sinks = 0;
  for (const c of cases) {
    const st = c.I.station, foes = [{ x: c.x + c.len * 0.7, z: c.z, r: 1.5, h: 4 }], t0 = performance.now(), p = buildPath({ ...c, span: span(c.len) }, st, foes, c.seed), ms = performance.now() - t0; if (c.seed > 20) slow = Math.max(slow, ms);
    const tag = `${c.I.name} ${c.kind} ${c.x.toFixed(0)},${c.z.toFixed(0)}`, e = p.t; if (p.bad) { bad++; continue; }
    p.at(e.clamp, o); assert.ok(Math.hypot(o.x - c.x, o.y - c.y, o.z - c.z) < 1e-6, tag + ' misses the back');
    const H = p.hole; assert.equal(H.y, CLOUD_Y);
    for (const I of lands) assert.ok(Math.hypot(H.x - I.c[0], H.z - I.c[2]) > rimR(I, Math.atan2(H.z - I.c[2], H.x - I.c[0])) + 12, tag + ' hole under land');
    for (const r of ISLETS) assert.ok(Math.hypot(H.x - r.x, H.z - r.z) > r.r + 8, tag + ' hole under a rock');
    const d0 = Math.hypot(c.x - st.x, c.z - st.z), dt = 1 / 120; let was = null, sank = false;
    for (let t = 0; t < p.len; t += dt) {
      p.at(t, o); p.tang(t, v); assert.ok(Number.isFinite(o.x + o.y + o.z + v.x), tag);
      assert.ok(v.length() < 75, `${tag} ${v.length().toFixed(0)} m/s at ${t.toFixed(2)}`);
      if (was) { const jump = w.distanceTo(v); worst = Math.max(worst, jump); assert.ok(jump < 2.6, `${tag} speed jump ${jump.toFixed(2)} at ${t.toFixed(2)}`); } was = w.copy(v);
      const g = Math.max(groundY(o.x, o.z) ?? -1e3, WATER(o.x, o.z) ?? -1e3);
      if (t > e.lift + 0.45 * (e.release - e.lift) && t < e.release) assert.ok(o.y > g + 1.5 * c.hang - 0.05, `${tag} low at ${t.toFixed(2)}`);
      if (t > e.lift && t < e.release) { assert.ok(o.y - c.hang > g - 0.35 || t < e.lift + 0.15 * (e.release - e.lift), `${tag} drags at ${t.toFixed(2)}`); if (v.y < 0) sank = true; assert.ok(Math.hypot(o.x - st.x, o.z - st.z) > Math.min(11.5, d0 - 0.3), tag + ' too near the archer'); }
      if (t < e.clamp) assert.ok(o.y > g + 0.2, tag + ' dives into the ground');
    }
    if (sank) sinks++;
  }
  console.log(`  ${cases.length} starts, no clean way ${bad}, slowest ${slow.toFixed(1)} ms, worst speed step ${worst.toFixed(2)} m/s per 1/120 s, sinks between beats in ${sinks}`);
  assert.ok(bad <= cases.length * 0.02, 'starts without a clean way: ' + bad);
  assert.ok(sinks > cases.length * 0.5, 'the beats are not felt');
});

test('path: keeps out of arches', () => {
  // a ring of sky across the first way it would take: 9 m thick, 26 m high, 60 m wide, open to the sides
  let turned = 0, seen = 0, o = V(), v = V();
  for (const c of cases.filter((c, i) => i % 6 === 0)) {
    const P = { ...c, span: span(c.len) }, st = c.I.station, a = buildPath(P, st, [], c.seed), dx = Math.sin(a.dir), dz = Math.cos(a.dir), y0 = c.y - 6;
    const inArch = (x, y, z) => { const f = (x - c.x) * dx + (z - c.z) * dz, s = (x - c.x) * dz - (z - c.z) * dx; return Math.abs(f - 34) < 4.5 && Math.abs(s) < 30 && y > y0 && y < y0 + 26; };
    const b = buildPath({ ...P, inArch }, st, [], c.seed); seen++; if (b.bad) continue; turned++;
    for (let t = 0; t < b.t.exit; t += 1 / 60) { b.at(t, o); b.tang(t, v); const l = Math.hypot(v.x, v.z) || 1; for (const w of [-0.5, 0, 0.5]) assert.ok(!inArch(o.x + v.z / l * w * P.span, o.y, o.z - v.x / l * w * P.span) || t > b.t.lift - 0.5 && l < 3, `through the arch at ${t.toFixed(2)}`); }
  }
  console.log(`  arch: ${turned} of ${seen} found another way`); assert.ok(turned >= seen * 0.9);
});

test('path: a wild flyer on the line of the stoop sends it round the other side', () => {
  const c = cases.find((q) => q.kind === 'rex'), P = { ...c, span: 20 }, a = buildPath(P, c.I.station, [], 1), o = V(), n = V(), t = a.t.dive + 0.35; a.at(t, o);
  const f = { air: true, x: o.x, y: o.y, z: o.z }, b = buildPath(P, c.I.station, [f], 1); let m = 1e9; for (let q = b.t.dive; q < b.t.clamp; q += 0.02) m = Math.min(m, b.at(q, n).distanceTo(o)); assert.ok(m > 10, 'passes at ' + m);
});

test('path: same seed, same way; stretched times keep it whole', () => {
  const c = cases[5], a = V(), b = V(), P = { ...c, span: 14 };
  const p = buildPath(P, c.I.station, [], 3), q = buildPath(P, c.I.station, [], 3); for (let t = 0; t < p.len; t += 0.3) assert.ok(p.at(t, a).distanceTo(q.at(t, b)) === 0);
  for (const k of [0.4, 2.5]) { const T = Object.fromEntries(Object.entries(p.T).map(([n, x]) => [n, x * k])), r = buildPath({ ...P, T }, c.I.station, [], 3); for (let t = 0; t < r.len; t += 0.05) assert.ok(Number.isFinite(r.at(t, a).lengthSq())); }
});

// ---- the whole scene with a stand-in bird and body
const DT = 1 / 60;
function setup(kind, { water = false, air = false, legs = true, drift = 0 } = {}) {
  const [hang, len] = KINDS[kind], log = [], said = [], drive = makeDrive(), node = new THREE.Object3D(), bone = new THREE.Object3D(); node.add(bone); bone.position.set(0, hang * 0.4, 0.1);
  const I = lands[water ? 1 : 0], x = water ? LAY.LAKE.x - 14 : I.c[0] + 3, z = water ? LAY.LAKE.z : I.c[2] - 8, y = air ? 24 : groundY(x, z);
  node.position.set(x, y, z); node.rotation.y = 1; node.updateMatrixWorld(true);
  const L = { who: kind + '0', kind, drive, body: len * 0.2, height: hang * 1.4, len, scale: 1, air, pos: node.position.clone(), yaw: 1, ...(legs ? { root: node, rig: { B: { spine2: bone }, s: 1 }, bone: (n, o) => (n === 'spine2' ? o.setFromMatrixPosition(bone.matrixWorld) : null) } : { bone: () => null }) };
  const W = { who: 'rex', kind: 'rex', drive: makeDrive(), body: 2, height: 5, len: 11, pos: new THREE.Vector3(x + 7, groundY(x + 7, z), z), yaw: 0 }; drive.on = W.drive.on = true;
  const bird = { pos: V(), quat: new THREE.Quaternion(), span: 14, up: false, wake() { bird.up = true; }, sleep() { bird.up = false; }, set(o) { bird.pos.copy(o.pos); bird.quat.copy(o.quat); }, pose(p) { bird.p = { ...p }; }, claw: (o) => o.set(0, -2, -1.3 + 1.8 * (bird.p.claws < 0.65 ? bird.p.claws / 0.65 : 1)).applyQuaternion(bird.quat).add(bird.pos) };
  const host = Object.fromEntries(['carry', 'gone', 'end'].map((n) => [n, (f, w) => { log.push([n, f.who, w]); if (n === 'end') f.drive.on = false; }]));
  const sc = { begin: () => (log.push(['scene+']), true), update() {}, end: (s) => log.push(['scene-', s]) };
  const ctx = { seed: 9, station: water ? 1 : 0, bus: { emit: (n, d) => said.push([n, d.who, d.skipped]) } }, G = createSkyGrab(ctx, { ptero: bird, scene: sc });
  const tick = () => { if (drift && !drive.carried) { L.pos.x += drift * DT; node.position.copy(L.pos); node.updateMatrixWorld(true); } G.update(DT); if (drive.carried && legs) { node.position.copy(drive.pos); node.quaternion.copy(drive.quat); node.updateMatrixWorld(true); } };
  return { ctx, G, L, W, drive, bird, host, log, said, tick, hang, node, bone };
}
// Two moments are sudden on purpose and get their own limit, everything else keeps the old one:
// the throw (first 0.3 s of the fling: the legs kick the body off and the bird is knocked back), and the last tenth of a second before the hole and in it, where the body shrinks and stops behind the puff.
const atThrow = (G) => G.beat === 'fling' && G.u * G.path.F < 0.3, inHole = (G) => G.beat === 'exit' || G.beat === 'fling' && (1 - G.u) * G.path.F < 0.12;
const names = (s, n) => s.said.filter((e) => e[0] === n).length;

for (const [name, kind, opt] of [['runner', 'runner', {}], ['long-neck', 'longneck', {}], ['spinosaurus in the lake', 'spino', { water: true }], ['flyer on the move', 'flyer', { air: true, drift: 8 }], ['body without rig and legs', 'horn', { legs: false }]]) {
  test('grab: ' + name, () => {
    const s = setup(kind, opt), beats = [], c = V(), a = V(), pos = V(), vel = V(), v = V(), bp = V(), bv = V(), q = new THREE.Quaternion(); let first = true, gap = 0, jump = 0, tilt = 0, sway = 0, bj = 0, prevB = false, seen = 0, wob = 0, bv0 = false, jt = '', bt = '', kickL = 0, kickB = 0;
    assert.ok(s.G.start(s.L, s.W, s.host, { camera: true })); assert.equal(s.G.start(s.L, s.W, s.host), false);
    for (let i = 0; i < 1500 && s.G.busy; i++) {
      s.tick(); if (beats.at(-1) !== s.G.beat) beats.push(s.G.beat); if (!s.G.busy) break;
      v.copy(s.bird.pos).sub(bp).divideScalar(DT); if (bv0 && s.G.beat !== 'down') { const j = v.distanceTo(bv); if (atThrow(s.G)) kickB = Math.max(kickB, j); else if (j > bj) { bj = j; bt = s.G.beat + s.G.u.toFixed(2); } } bv0 = prevB; prevB = s.G.beat !== 'down'; bp.copy(s.bird.pos); bv.copy(v);
      if (!s.drive.carried) { if (seen) continue; pos.copy(s.node.position); q.copy(s.node.quaternion); continue; }
      seen++; const e = s.G.path.t;
      v.copy(s.drive.pos).sub(pos).divideScalar(DT); if (seen > 1 && !inHole(s.G)) { const j = v.distanceTo(vel); if (atThrow(s.G)) kickL = Math.max(kickL, j); else if (j > jump) { jump = j; jt = s.G.beat + s.G.u.toFixed(2); } } vel.copy(v); pos.copy(s.drive.pos); wob = Math.max(wob, q.angleTo(s.drive.quat) / DT); q.copy(s.drive.quat);
      if (s.G.beat === 'lift') { // claws on the back
        s.bird.claw(c); if (opt.legs !== false) { a.copy(s.bone.position); a.y += Math.min(2.2, Math.max(0.05, s.L.body * 0.4)); a.applyQuaternion(s.drive.quat).add(s.drive.pos); gap = Math.max(gap, a.distanceTo(c)); }
        a.set(0, -1, 0).applyQuaternion(s.drive.quat); tilt = a.x * Math.sin(s.G.path.dir) + a.z * Math.cos(s.G.path.dir); sway = Math.min(sway, tilt);
      }
    }
    console.log(`  ${name}: claw to back ${gap.toFixed(3)} m, body speed step ${jump.toFixed(1)} (${jt}), bird ${bj.toFixed(1)} (${bt}) m/s per frame, turn ${wob.toFixed(1)} rad/s, throw ${kickL.toFixed(1)} / ${kickB.toFixed(1)}, swing ${sway.toFixed(2)} .. ${tilt.toFixed(2)}`);
    assert.deepEqual(beats.filter(Boolean), ['down', 'omen', 'dive', 'grab', 'lift', 'fling', 'exit', 'away']);
    assert.ok(gap < 0.05 && Number.isFinite(gap), 'the claws let go of the back'); assert.ok(jump < 4 + s.hang * 0.8, 'body jerks ' + jump); assert.ok(kickL < 11, 'the throw jerks the body ' + kickL); assert.ok(bj < 7, 'bird jerks ' + bj); assert.ok(kickB < 9.5, 'the throw jerks the bird ' + kickB); assert.ok(wob < 14, 'spins at ' + wob);
    assert.ok(sway < -0.25 && tilt > 0.25, 'no clear swing');
    assert.deepEqual(s.log.map((l) => l[0]), ['scene+', 'carry', 'gone', 'end', 'scene-']); assert.deepEqual(s.log[3], ['end', 'rex', true]);
    for (const n of ['grabstart', 'grab', 'fling', 'cloudpoof', 'grabend']) assert.equal(names(s, n), 1, n);
    assert.equal(names(s, 'dinocall'), 2); assert.ok(names(s, 'wingbeat') >= 3); assert.equal(names(s, 'splash'), opt.water ? 1 : 0);
    assert.ok(s.drive.pos.y < CLOUD_Y + 12); assert.equal(s.node.scale.x, 1, 'comes back small'); assert.equal(s.bird.up, false); assert.equal(s.drive.carried, false);
  });
}

test('after the throw the bird gives way to a flyer in the picture', () => {
  const run = (on) => { const s = setup('horn'), eye = new THREE.Vector3(0, 4, 30), F = { who: 'flyer', air: true, len: 5, pos: new THREE.Vector3(0, -400, 0) }, a = V(), b = V(), w = V(), v = V(); s.ctx.camera = { position: eye }; if (on) s.host.fighters = () => [s.L, s.W, F]; let least = 9, over = 0, jerk = 0, k = 0;
    s.G.start(s.L, s.W, s.host); for (let i = 0; i < 1500 && s.G.busy && s.G.beat !== 'away'; i++) {
      if (s.G.path.t.release - 0.02 < (k += 1 / 60) - s.G.path.T.down) { s.G.path.at(k - s.G.path.T.down, b); F.pos.copy(eye).lerp(b, 0.5); } // half way to it, right in front, all the time
      const p = b.copy(s.bird.pos).clone(); s.tick(); if (!s.G.busy) break; w.subVectors(s.bird.pos, p).multiplyScalar(60); if (k > 1.5 && !atThrow(s.G)) jerk = Math.max(jerk, w.distanceTo(v)); v.copy(w);
      if (s.G.beat === 'exit') { a.subVectors(s.bird.pos, eye).normalize(); least = Math.min(least, a.angleTo(b.subVectors(F.pos, eye).normalize())); over++; } } assert.ok(over > 10); return { least, jerk }; };
  const off = run(false), on = run(true); console.log(`  flyer in front: apart ${off.least.toFixed(3)} -> ${on.least.toFixed(3)} rad, speed step ${on.jerk.toFixed(1)}`); assert.ok(on.least > off.least + 0.05 && on.jerk < 7);
});

test('skip ends it cleanly at any moment', () => {
  for (let n = 0; n < 700; n += 13) {
    const s = setup('horn'); s.G.start(s.L, s.W, s.host, { camera: true }); for (let i = 0; i < n; i++) s.tick();
    if (!s.G.busy) break; assert.equal(s.G.skip(), true); const c = (k) => s.log.filter((l) => l[0] === k).length;
    assert.ok(!s.G.busy && s.G.beat === null && !s.bird.up && !s.drive.carried, 'frame ' + n);
    assert.equal(c('gone'), 1); assert.equal(c('end'), 1); assert.equal(c('scene-'), 1); assert.equal(names(s, 'grabend'), 1); assert.equal(s.G.skip(), false);
    assert.equal(s.G.start(s.L, s.W, s.host), true); // ready for the next one
  }
});

test('the same grab a second time in one session flies the same way', () => {
  const s = setup('horn'), a = V(), b = V(); s.G.start(s.L, s.W, s.host); const p = s.G.path; s.G.skip(); s.drive.on = s.W.drive.on = true; s.G.start(s.L, s.W, s.host); const q = s.G.path;
  assert.notEqual(p, q); for (let t = 0; t < p.len; t += 0.2) assert.equal(p.at(t, a).distanceTo(q.at(t, b)), 0);
});

test('abort: leaves empty before the claws close, refuses after', () => {
  let left = 0, refused = 0;
  for (let n = 0; n < 260; n += 9) {
    const s = setup('raptor'); s.G.start(s.L, s.W, s.host, { camera: true }); for (let i = 0; i < n; i++) s.tick(); const held = s.drive.carried;
    assert.equal(s.G.abort(), !held); if (held) { refused++; continue; } left++;
    for (let i = 0; i < 1200 && s.G.busy; i++) { s.tick(); assert.equal(s.drive.carried, false); } const c = (k) => s.log.filter((l) => l[0] === k).length;
    assert.ok(!s.G.busy && !s.bird.up); assert.equal(c('gone'), 0); assert.equal(c('carry'), 0); assert.equal(c('end'), 2); assert.equal(c('scene-'), 1); assert.equal(names(s, 'fling'), 0);
  }
  assert.ok(left > 8 && refused > 5);
  const s = setup('raptor'); s.G.start(s.L, s.W, s.host); for (let i = 0; i < 100; i++) s.tick(); s.drive.on = false; for (let i = 0; i < 1200 && s.G.busy; i++) s.tick(); // an arrow took it: notices by itself
  assert.equal(names(s, 'grab'), 0); assert.ok(!s.G.busy);
});

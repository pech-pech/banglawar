import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
if (process.env.GRAB_WORLD) globalThis.__SKY_WORLD = process.env.GRAB_WORLD; // before layout.js: one world per process
const THREE = await import('../vendor/three.module.js'), LAY = await import('../src/layout.js'), { makeDrive, openSky } = await import('../src/drive.js'), { buildPath, searchPath, seekOn, createSkyGrab } = await import('../src/fight/skygrab.js'), { SPOTS } = await import('../src/kinds.js');

const { mulberry32, TAU, groundY, rimR, CLOUD_Y, ISLETS } = LAY, lands = LAY.LANDS || LAY.ISLANDS;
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

test('the way does not depend on the frame rate', () => {
  const fly = (dt) => { const s = setup('rex'); s.G.start(s.L, s.W, s.host); for (let i = 0; i < 900 && s.G.beat !== 'dive'; i++) s.G.update(dt(i)); return s.G.path; }, p = fly(() => 1 / 60), a = V(), b = V();
  for (const dt of [() => 1 / 30, () => 0.1, (i) => (i % 3 ? 1 / 144 : 1 / 24)]) { const q = fly(dt); for (let t = 0; t < p.len; t += 0.3) assert.equal(p.at(t, a).distanceTo(q.at(t, b)), 0); }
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


// ---- every world, every spot, every kind: the hanging body as big as it is, frame by frame, against the stone and the ground
const LONGEST = 12.5; // s from start to end of the longest grab in the first world before far carries were capped
function flight(kind, x, z, yaw, station) {
  const [hang, len] = KINDS[kind], girth = Math.min(2.2, Math.max(0.05, len * 0.08)), drive = makeDrive(), node = new THREE.Object3D(), bone = new THREE.Object3D(); node.add(bone); bone.position.set(0, hang * 0.4, 0.1); drive.on = true;
  node.position.set(x, groundY(x, z), z); node.rotation.y = yaw; node.updateMatrixWorld(true);
  const L = { who: kind + '0', kind, drive, body: len * 0.2, height: hang * 1.4, len, scale: 1, pos: node.position.clone(), yaw, root: node, rig: { B: { spine2: bone }, s: 1, rest: { spine2: { y: hang - girth } }, extent: { spine2: { maxX: girth / 0.7 } } }, bone: (n, o) => (n === 'spine2' ? o.setFromMatrixPosition(bone.matrixWorld) : null) };
  const bird = { pos: V(), quat: new THREE.Quaternion(), span: span(len), set(o) { bird.pos.copy(o.pos); bird.quat.copy(o.quat); }, pose(p) { bird.p = { ...p }; }, claw: (o) => o.set(0, -2, -1.3 + 1.8 * Math.min(1, bird.p.claws / 0.65)).applyQuaternion(bird.quat).add(bird.pos) };
  const G = createSkyGrab({ seed: 1, station, bus: { emit() {} } }, { ptero: bird }), a = V(), r = { stone: 0, under: 0, bird: 0, time: 0, first: '' }; let held = 0; G.start(L, null, { carry() {}, gone() {}, end() { drive.on = false; } });
  for (let i = 0; i < 1500 && G.busy && G.beat !== 'away'; i++) {
    G.update(1 / 60); r.time += 1 / 60; if (G.beat !== 'down' && LAY.inArch(bird.pos.x, bird.pos.y, bird.pos.z)) r.bird++; if (!drive.carried) continue;
    held += 1 / 60; bone.position.y = hang * 0.4 + (hang * 0.6 - girth) * Math.min(1, held / 0.35); // it lay flat, now it hangs with its legs down
    node.position.copy(drive.pos); node.quaternion.copy(drive.quat); node.updateMatrixWorld(true); const e = G.path.t, t = held + e.clamp, up = t > e.lift + 0.35 * (e.release - e.lift); let hit = false, low = false;
    for (const [y, l] of [[0, 0], [0.03, 0.2], [0.03, -0.2], [0.5, 0], [0.5, 0.3], [0.5, -0.3], [0.85, 0.5], [0.85, 0.25], [0.85, 0], [0.85, -0.25], [0.85, -0.5]]) {
      a.set(0, y * hang, l * len).applyQuaternion(node.quaternion).add(node.position); if (node.scale.x > 0.9 && LAY.inArch(a.x, a.y, a.z)) hit = true;
      const g = groundY(a.x, a.z); if (g !== null && a.y > g - 8 && a.y < g - (up ? 0 : 0.3) && (up || !y && !l)) low = true; // while it rises only the feet are asked: the tail lay on the slope before
    }
    if (hit) r.stone++; if (low) r.under++; if ((hit || low) && !r.first) r.first = `${G.beat} ${G.u.toFixed(2)} at ${node.position.toArray().map((v) => v.toFixed(0))}`;
  } return r;
}
// where the hosts let two fight (openSky in drive.js): there 0 is asked for. Under stone nobody is taken; those starts are flown too, but only counted
if (process.env.GRAB_WORLD) test('body clear of stone and ground', () => {
  const R = mulberry32(5), w = process.env.GRAB_WORLD, bad = [], n = { free: 0, under: 0, stuck: 0, longest: 0 };
  const go = (kind, x, z, yaw, s) => { const r = flight(kind, x, z, yaw, s), under = !openSky(x, z, KINDS[kind][1] * 0.2); n.longest = Math.max(n.longest, r.time); n[under ? 'under' : 'free']++; if (r.stone + r.under + r.bird) { if (under) n.stuck++; else bad.push(`${w} spot ${s} ${kind} ${x.toFixed(1)},${z.toFixed(1)} stone ${r.stone} ground ${r.under} bird ${r.bird}: ${r.first}`); } };
  LAY.ISLANDS.forEach((I, s) => { for (const kind of ['runner', 'raptor', 'horn', 'plate', 'rex', 'spino', 'longneck']) {
    const at = Object.values(SPOTS).map((l) => l[s]).filter((m) => m && groundY(m[0], m[1]) !== null).map((m) => [m[0], m[1]]);
    for (let i = 0, k = 0; i < 8 && k < 900; k++) { const a = R() * TAU, q = Math.sqrt(R()) * I.R * 0.9, x = I.c[0] + Math.cos(a) * q, z = I.c[2] + Math.sin(a) * q; if (groundY(x, z) === null || LAY.noGo?.(x, z) || Math.hypot(x - I.station.x, z - I.station.z) < 13) continue; at.push([x, z]); i++; }
    for (const [x, z] of at) go(kind, x, z, R() * TAU, s);
  } });
  // where it was seen: Ember 3 times through an arch, Frost once with the feet under the ground
  for (const [k, x, z, s] of { ember: [['rex', -58.1, 25.9, 0], ['rex', -69, -12.7, 2], ['spino', -52.4, -20.2, 2]], frost: [['rex', -71.9, -18.2, 2]] }[w] || []) for (let i = 0; i < 24; i++) { const b = i * 0.7, q = i % 4 * 1.3, X = x + Math.sin(b) * q, Z = z + Math.cos(b) * q; if (groundY(X, Z) !== null) go(k, X, Z, i, s); }
  console.log(`  ${w}: ${n.free} grabs clear, ${n.under} where no fight may be (${n.stuck} of them touch stone), longest ${n.longest.toFixed(1)} s`);
  // the search in slices: the same way as in one go, no slice long. Every search 3 times, the quickest of each slice: what the machine does beside it does not count
  let worst = 0, most = 0, clean = 0; const Q = mulberry32(8), a = V(), b = V(), many = 60;
  for (let i = 0, k = 0; i < many && k < 5000; k++) {
    const I = LAY.ISLANDS[i % LAY.ISLANDS.length], [hang, len] = Object.values(KINDS)[i % 7], g = Q() * TAU, q = Math.sqrt(Q()) * I.R * 0.88, x = I.c[0] + Math.cos(g) * q, z = I.c[2] + Math.sin(g) * q; if (groundY(x, z) === null || !openSky(x, z, len * 0.2) || LAY.noGo?.(x, z) || Math.hypot(x - I.station.x, z - I.station.z) < 13) continue; i++;
    const P = { x, y: Math.max(groundY(x, z) + hang * 0.6, (WATER(x, z) ?? -99) + 0.4), z, yaw: g, hang, len, span: span(len) }, ms = []; let p;
    for (let k = 0; k < 3; k++) { const G = searchPath(P, I.station, [], i); for (let j = 0; ; j++) { const t0 = performance.now(), r = seekOn(G), t = performance.now() - t0; ms[j] = Math.min(ms[j] ?? 99, t); if (r.done) { p = r.value; break; } } }
    if (i > 10) worst = Math.max(worst, ...ms); most = Math.max(most, ms.length); if (!p.bad) clean++; const o = buildPath(P, I.station, [], i); for (let t = 0; t < p.len; t += 0.5) assert.equal(p.at(t, a).distanceTo(o.at(t, b)), 0, 'slices find another way');
  }
  console.log(`  ${w}: search in slices, grabs clear of trouble ${clean} of ${many}, at most ${most} slices, longest slice ${worst.toFixed(1)} ms`); assert.ok(most <= 125 && clean >= many * 0.95); assert.ok(worst < 8, 'a slice of ' + worst + ' ms'); // 4 wanted, twice that for a busy machine
  assert.deepEqual(bad, []); assert.ok(n.free > 100); assert.ok(n.longest < LONGEST, 'a grab of ' + n.longest);
});
else for (const w of ['sky', 'redrock', 'ember', 'frost']) test('all spots of ' + w + ': the body never goes through an arch or the ground', () => {
  const env = { ...process.env, GRAB_WORLD: w }; delete env.NODE_TEST_CONTEXT;
  const r = spawnSync(process.execPath, ['--test-name-pattern=body clear', fileURLToPath(import.meta.url)], { env, encoding: 'utf8' }); console.log((r.stdout.match(/^.*grabs clear.*$/mg) || []).join('\n')); assert.equal(r.status, 0, r.stdout.slice(0, 3000) + r.stderr.slice(0, 1000));
});

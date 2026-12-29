// Skyward dinosaurs: animation and behaviour (maker D). Everything is procedural, nothing is keyframed.
// Order inside one creature step: brain -> locomotion -> foot planner -> body and neck pose -> leg IK.
// Behaviour is a small state machine per animal; `force(name, seconds)` on each one starts any state by hand (tests).
// A shot dinosaur becomes a ghost: `gh.on` switches its step to a floating pose (legs dangle by plain rotation, no IK, no steps).
// The eight kinds: long-neck, flyer and runners live here, the new ones in beast-*.js on the `kit` built below. Each visit shows a mix (kinds.js);
// `live(l)` = belongs to this landing. Everybody else is switched off: no step, no matrices, not drawn, not in any list.
// Model space: facing +Z, up +Y, left = +X. Rotation signs: +x nose down, +y turn left, +z left side up.
import * as THREE from '../vendor/three.module.js';
import { TAU, clamp, lerp, smooth, mulberry32, groundY, edgeT, ISLANDS, LAKE, LONGNECK_HOME, FLYER_PATH, ISLETS, TARGET_SPOTS, HOMES as HOMES_AT, noGo } from './layout.js';
import { makeCreature, prepareCreatures } from './sculpt.js';
import { baking } from './bake.js';
import { LONGNECK, FLYER, RUNNER } from './dinoshapes.js';
import { HORN } from './shape-horn.js';
import { PLATE } from './shape-plate.js';
import { REX } from './shape-rex.js';
import { SPINO } from './shape-spino.js';
import { RAPTOR } from './shape-raptor.js';
import { KINDS, MIN_PREY, SPOTS, kindOf, pickKinds } from './kinds.js';

import { V, damp, wrap, hump, UP, XA, sp, spring, Rig, Legs, headPos, lookAngles, LA, dangle, makeGhost, HIT, t1, t2, t3, t4, t5, t6, q1, q2, q3 } from './dinorig.js';
import { makeDrive, clearDrive, applyDrive, undrive, hang, unhang, mend, forget, keepPose, openSky, openPair, onWay } from './drive.js';

// Fetched at once, awaited later. A file that does not load costs its own kinds, never the old three.
const later = (p) => { p.catch(() => {}); return p; };
const BEASTS = [
  [later(import('./beast-hunters.js')), [['rex', REX, 'createRex'], ['spino', SPINO, 'createSpino']]], // big ones first: they get the first choice of a place
  [later(import('./beast-quads.js')), [['plate', PLATE, 'createPlate'], ['horn', HORN, 'createHorn']]],
  [later(import('./beast-raptors.js')), [['raptor', RAPTOR, 'createRaptors']]],
];

export async function createDinos(ctx) {
  const OLD = [LONGNECK, RUNNER, FLYER]; let ready = true; // all in one go; when a new shape fails, the old three alone and the new ones one by one
  const lazy = !baking(); // no workers and nothing saved (no graphics chip): a new kind is built when a visit asks for it, the others one by one behind the picture
  try { await prepareCreatures(lazy ? OLD : [...OLD, ...BEASTS.flatMap((b) => b[1].map((k) => k[1]))]); } catch (e) { ready = false; await prepareCreatures(OLD); }
  const streams = [], stream = (f) => { let r; const go = () => { r = mulberry32(f(ctx.seed | 0)); }; go(); streams.push(go); return () => r(); }; // every random stream can start over: see reseed
  const tw = (k, d) => { const v = ctx.tw ? ctx.tw(k) : undefined; return v === undefined ? d : v; };
  const group = new THREE.Group(); group.name = 'dinos'; ctx.scene.add(group);
  // Emitted payloads come from a ring so nothing is allocated per step.
  const pay = Array.from({ length: 24 }, () => ({ who: '', pos: V(), big: false, water: false, kind: '', call: '' })); let payI = 0;
  const emit = (name, who, pos, big = false, water = false) => { const p = pay[payI = (payI + 1) % 24]; p.who = who; p.pos.copy(pos); p.big = big; p.water = water; ctx.bus.emit(name, p); };
  // Every voice goes through here, so the herd knows how long it has been quiet.
  const say = (who, call, pos, big = false) => { const p = pay[payI = (payI + 1) % 24]; p.who = who; p.kind = kindOf(who); p.call = call; p.pos.copy(pos); p.big = big; p.water = false; world.quiet = 0; ctx.bus.emit('dinocall', p); };
  const chat = (who, call, pos) => { if (world.quiet > 2.4) say(who, call, pos); }; // small talk waits for a quiet moment
  const fun = () => tw('dinoFun', 1.8);
  const world = { t: 0, arrow: V(), arrowOn: false, arrowT: 99, spot: V(), spotT: 99, archer: V(), view: V(), riding: false, quiet: 0, nextCall: 3, arena: [], shy: V(), shyOn: false }; // arena: middles of the fights that run, shy: what the flyer keeps clear of while the pterosaur works
  // ---- one home per island: where the herd stands, what it must stay clear of
  const trees = ctx.api?.flora?.trees || [];
  const HOMES = HOMES_AT.map((h, id) => { // marks: [x, z, r] per runner, near ones first in view, far ones to the sides of the lake
    const I = ISLANDS[id], st = I.station, hard = trees.filter((q) => (q.islet === undefined || q.islet < 0) && (q.isl ?? 0) === I.land && Math.hypot(q.x - h.px, q.z - h.pz) < (h.postR ?? 90)).map((q) => ({ x: q.x, z: q.z, r: 1.3, hard: 0.95 }));
    const posts = [...hard, ...TARGET_SPOTS[id].filter((s) => s.islet < 0).map((s) => ({ x: s.x, z: s.z, r: 1.7, hard: 0.7 })), { x: I.beacon.x, z: I.beacon.z, r: 5, hard: 3 }, { x: st.x, z: st.z, r: 8, hard: 5 }, ...h.ruins.map((q) => ({ x: q[0], z: q[1], r: q[2], hard: q[2] * 0.7 }))];
    if (h.lake) posts.push({ x: LAKE.x, z: LAKE.z, r: LAKE.r + 0.6, hard: 0, lake: true });
    return { ...h, id, I, st, f: Math.cos(st.yaw) > 0 ? -1 : 1, cx: I.c[0], cz: I.c[2], posts, marks: h.marks.map((m) => ({ x: m[0], z: m[1], r: m[2] })) };
  });
  let home = HOMES[ctx.station | 0];
  const front = (h, z) => (z - h.st.z) * h.f; // metres in front of the archer
  const dry = (h, x, z) => { if (edgeT(h.I, x, z) > h.rim || noGo(x, z)) return false; if (!h.lake) return true; return Math.hypot(x - LAKE.x, z - LAKE.z) > LAKE.r + 0.4 && groundY(x, z) > LAKE.y + 0.05; };
  const fair = (h, x, z, pad = 0.6) => { if (front(h, z) < 11 || !dry(h, x, z)) return false; for (const p of h.posts) if (Math.hypot(x - p.x, z - p.z) < p.r + pad) return false; return true; }; // a good place to stand
  const roam = (x, z, r) => (home0.lake ? Math.hypot(x - LAKE.x, z - LAKE.z) < r : Math.hypot(x - LONGNECK_HOME.x, z - LONGNECK_HOME.z) < r && !noGo(x, z)), home0 = HOMES.find((h) => h.ln), landNeck = !home0.lake; // where the long-neck may go. landNeck: a world without the lake, there it lives on dry ground and fights like the other big ones
  const archerPos = () => { const st = ISLANDS[ctx.station | 0].station; return world.archer.set(st.x, st.y + 1.6, st.z); };

  const list = []; // everybody: {who, kind, i (number in its kind), o (the animal), rig, gh, body, taken (hits so far), node (what is shown or hidden), sp (hit balls), chest}
  const make = (shape, scale, who, bound, opts) => {
    const c = makeCreature(shape, ctx, opts), rig = new Rig(c, scale); group.add(c.root);
    if (c.mesh) { c.mesh.boundingSphere = new THREE.Sphere(V(bound[0], bound[1], bound[2]), bound[3]); c.mesh.frustumCulled = true; c.mesh.castShadow = true; c.mesh.receiveShadow = true; }
    rig.who = who; rig.on = true; return rig;
  };

  // ================================================================ LONG-NECK
  const longneck = (() => {
    const rig = make(LONGNECK, 1, 'longneck', [0, 5, 0, 17]), B = rig.B, R = stream((s) => s + 11), dr = rig.drive = makeDrive(); let was = false, ease = 1; // steered from outside: was = in the step before, ease = 0..1 what is left of its own tricks
    const hipH = rig.rest.BLUp.y;
    const legs = new Legs(rig, ['BL', 'FL', 'BR', 'FR'], [0, 0.75, 0.5, 0.25], { pole: [1, -1, 1, -1], stride0: 0.42 * hipH, stride1: 0.32 * hipH, dutyWalk: 0.74, dutyRun: 0.68, vWalk: 0.5, vRun: 2, vMin: 0.07, settle: 0.34, settleDur: 1.25, maxDur: 1.5, maxSwing: 1, over: 0.7, lift0: 0.16 * hipH, lift1: 0.02 * hipH, toeOff: 0.22, curl: 0.38, reachUp: 0.12, maxRoll: 0.3, minLen: 0.8 });
    const a = { x: LONGNECK_HOME.x, z: LONGNECK_HOME.z, y: 6, yaw: LONGNECK_HOME.yaw, yawRate: 0, speed: 0, hop: 0 }; a.y = groundY(a.x, a.z); // side on to both stations: the whole outline reads
    const goal = V(a.x, 0, a.z); let walking = false;
    const NK = ['neck1', 'neck2', 'neck3', 'neck4', 'neck5', 'neck6'], chain = ['chest', ...NK, 'head'], ex = rig.extent.head;
    rig.headAbs = 0.95; rig.chain(chain, ex ? [ex.tipY - rig.rest.head.y - 0.06, (ex.maxZ - rig.rest.head.z) * 0.92] : [-0.2, 0.9]);
    const zero = new Float32Array(8), base = new Float32Array(8);
    const POSE = { // pitch offsets per neck joint, chest first, head last
      cruise: [0.02, 0.2, 0.16, 0.1, 0.04, -0.06, -0.12, 0], tall: [-0.02, -0.1, -0.08, -0.05, 0, 0.05, 0.08, 0], drink: [0.1, 0.5, 0.42, 0.36, 0.3, 0.2, 0.1, -0.2],
      coil: [0.06, 0.24, 0.16, 0.02, -0.16, -0.2, -0.1, 0], roar: [-0.09, -0.16, -0.1, -0.02, 0.02, -0.03, -0.08, 0] };
    const pit = NK.map(() => sp()), yaw = NK.map(() => sp()), tailY = [0, 1, 2, 3, 4].map(() => sp()), tailP = [0, 1, 2, 3, 4].map(() => sp());
    const jaw = sp(), headR = sp(), headP = sp(), sway = sp(), heave = sp(), crouch = sp(); let bodyPitch = 0, bodyRoll = 0;
    const gh = makeGhost(); let rearT = -1, stomped = false, song = 0, swish = 0, shk = 0, said = false, tailSp = 0;
    let state = 'look', T = 5, st = 0, drink = 0, roarT = -1, gulp = 0, nextDrip = 0, tilt = 0, tiltT = 0, roared = false, curious = 0, delay = 0;
    const gaze = V(), gz = { y: 0, p: 0 }; let gazeW = 0, scan = 0;
    legs.onStep = (l) => { heave.v -= 0.12; crouch.v -= 0.1; t1.copy(l.pos); const w = l.pos.y < LAKE.y - 0.05; if (w) t1.y = LAKE.y; emit('step', 'longneck', t1, true, w); };
    const tricky = () => state === 'rear' || state === 'song' || state === 'swish' || state === 'snort';
    const trick = (n) => { state = n; st = 0; said = false; T = { rear: 6.6, song: 8, swish: 4.2, snort: 3.2 }[n]; if (n === 'rear') { rearT = 0; stomped = false; } };
    const tailTip = (out) => out.setFromMatrixPosition(B.tail4.matrixWorld);
    const pick = () => { // next thing to do
      const r = R(); st = 0; said = false; const night = ctx.U ? ctx.U.uNight.value : 0;
      if (R() < 0.42 * fun() && !tricky()) { const q = R(); trick(q < 0.3 ? 'rear' : q < 0.6 ? 'song' : q < 0.8 ? 'swish' : 'snort'); return; }
      if (state !== 'walk' && r < 0.4) { state = 'walk'; T = 26; for (let i = 0; i < 12; i++) { const an = R() * TAU, d = 3 + R() * 5, x = LONGNECK_HOME.x + Math.sin(an) * d, z = LONGNECK_HOME.z + Math.cos(an) * d * 0.7; if (roam(x, z, 15) && Math.hypot(x - a.x, z - a.z) > 4) { goal.set(x, 0, z); break; } } }
      else if (r < 0.68 && state !== 'drink') { state = 'drink'; T = 8 + R() * 5; }
      else { state = r < 0.86 ? 'look' : 'scan'; T = 4 + R() * 5 + night * 4; }
    };
    const POSE_T = { rear: 1, song: 1, swish: 1, snort: 1 };
    legs.reset(a);
    const o = {
      who: 'longneck', rig, a, legs, drive: dr, get state() { return gh.on ? 'ghost' : roarT >= 0 ? 'roar' : state; }, gh,
      reset() { clearDrive(dr); forget(rig); was = false; ease = 1; a.x = LONGNECK_HOME.x; a.z = LONGNECK_HOME.z; a.y = groundY(a.x, a.z); a.yaw = LONGNECK_HOME.yaw; a.yawRate = a.speed = 0; legs.reset(a); state = 'look'; T = 6; st = 0; roarT = -1; curious = delay = 0; goal.set(a.x, 0, a.z); rig.pulseT = -1; rig.glowBoost = 0; rearT = -1; for (const q of [...pit, ...yaw, ...tailY, ...tailP, jaw, headR, headP, sway, heave, crouch]) q.x = q.v = 0; bodyPitch = bodyRoll = gz.y = gz.p = tilt = tiltT = gulp = nextDrip = tailSp = 0; gaze.set(a.x, 10, a.z); legs.phase = legs.drop = 0; legs.moving = said = false; song = swish = shk = 0; drink = 0; gh.on = gh.back = false; gh.k = 0; rig.c.setGhost?.(0); rig.c.root.scale.setScalar(rig.s); for (const l of legs.L) l.hold = false; },
      ghost() { if (gh.on) return false; if (dr.k > 0) for (let i = 0; i < 6; i++) { pit[i].x = B[NK[i]].rotation.x; yaw[i].x = B[NK[i]].rotation.y; } clearDrive(dr); keepPose(rig); was = false; ease = 1; Object.assign(gh, { on: true, back: false, t: 0, x: a.x, z: a.z, y: a.y, ph: R() * TAU, flip: -1, nextCall: 9 + R() * 8, cry: 0, gig: 0 }); gh.lift.x = 0; gh.lift.v = 1.2; gh.sq.x = 0; gh.sq.v = 2.4; a.speed = a.yawRate = 0; roarT = rearT = -1; drink = 0; for (const l of legs.L) l.hold = l.swing = false; rig.startPulse(0.9, 3, 1.2); return true; },
      revive() { if (gh.on) { gh.on = false; gh.back = true; gh.t = 0; } }, // sinks back and turns solid while in view
      voice(n) { if (gh.on || dr.on || dr.carried) return false; if (n && !tricky() && roarT < 0 && T < 6) trick(n); return tricky(); },
      float(dt, t) {
        gh.t += dt; if (gh.back) { gh.k = 1 - smooth(0, 1.2, gh.t); } else gh.k = smooth(0.05, HIT + 0.25, gh.t); rig.c.setGhost?.(gh.k);
        const e = gh.back ? gh.k : smooth(1, 6, gh.t), jolt = gh.back ? 0 : hump(0, 0.35, 1.1, 2.6, gh.t), tt = t + gh.ph;
        spring(gh.lift, gh.back ? 0 : 2.3 + 0.3 * Math.sin(tt * 0.6), gh.back ? 2.6 : 1.5, 0.75, dt); spring(gh.sq, 0, 9, 0.3, dt);
        a.x = gh.x + e * (2.2 * Math.sin(t * 0.13) + Math.sin(tt * 0.21) - Math.sin(gh.ph)); a.z = gh.z + e * 1.6 * Math.sin(t * 0.16 + 0.5); if (gh.back && gh.t > 0.1) { gh.x = damp(gh.x, a.x, 0, dt); }
        a.yawRate = damp(a.yawRate, 0.05 * Math.sin(t * 0.21), 0.8, dt); a.yaw += a.yawRate * dt;
        const bed = groundY(a.x, a.z) ?? a.y; a.y = damp(a.y, bed, 1.2, dt);
        const p = rig.c.root, q = 0.07 * gh.sq.x; p.scale.set(rig.s * (1 + q), rig.s * (1 - q * 1.4), rig.s * (1 + q)); p.position.set(a.x, a.y + Math.max(0, gh.lift.x), a.z); p.rotation.set(gh.k * (0.045 * Math.sin(t * 0.4) - 0.07) - jolt * 0.06, a.yaw, gh.k * 0.05 * Math.sin(t * 0.33 + 1));
        const sk = 1 - Math.exp(-(2.5 + 9 * smooth(0.5, 2, gh.t)) * dt); B.hips.position.lerp(rig.rp.hips, sk); rig.soft('hips', 0, 0, 0.03 * Math.sin(gh.t * 21) * jolt, sk); rig.soft('spine1', 0.03 * Math.sin(t * 0.7), 0.04 * Math.sin(t * 0.5), 0, sk); rig.soft('spine2', 0.03 * Math.sin(t * 0.7 - 0.6), 0.04 * Math.sin(t * 0.5 - 0.6), 0, sk); rig.soft('chest', 0.02 * Math.sin(t * 0.7 - 1.2), 0.03 * Math.sin(t * 0.5 - 1.2), 0, sk); rig.breathe(0.02 * Math.sin(t * 0.9));
        lookAngles(rig, a.yaw, archerPos(), LA); gz.y = damp(gz.y, clamp(LA.y, -1.9, 1.9) * (1 - 0.5 * smooth(2.1, 3.1, Math.abs(LA.y))), 0.9, dt); gz.p = damp(gz.p, clamp(LA.p, -0.5, 0.6), 1, dt);
        let sumP = 0, sumY = 0; const wv = 0.35 + 0.65 * gh.k; // seaweed: a slow wave runs up the neck
        for (let i = 0; i < 6; i++) { spring(pit[i], wv * 0.11 * Math.sin(t * 0.75 - i * 0.7) + jolt * POSE.roar[i + 1] * 1.5 + 0.03, 2.4 - i * 0.12, 0.6, dt); spring(yaw[i], gz.y * (0.06 + 0.03 * i) + wv * 0.17 * Math.sin(t * 0.52 - i * 0.75), 2.4 - i * 0.12, 0.6, dt); rig.rot(NK[i], pit[i].x, yaw[i].x, yaw[i].x * -0.12); sumP += pit[i].x; sumY += yaw[i].x; }
        spring(headP, lerp(gz.p, -0.55, jolt), 3, 0.6, dt); spring(headR, 0.16 * Math.sin(t * 0.6), 3, 0.6, dt); rig.rot('head', clamp(headP.x - sumP, -1.1, 1.2), clamp(gz.y - sumY, -0.6, 0.6), headR.x);
        gh.cry = damp(gh.cry, 0, 0.9, dt); spring(jaw, 0.03 + jolt * 0.4 + gh.cry * 0.34, 7, 0.7, dt); rig.rot('jaw', Math.max(0, jaw.x));
        for (let i = 0; i < 5; i++) { spring(tailY[i], Math.sin(t * 0.7 - i * 0.7) * (0.09 + 0.035 * i), 2.4, 0.5, dt); spring(tailP[i], 0.05 + Math.sin(t * 0.55 - i * 0.8) * 0.06, 2.4, 0.5, dt); rig.rot('tail' + (i + 1), tailP[i].x, tailY[i].x, 0); }
        dangle(rig, legs, t * 0.7, dt, 0.16 * gh.k, 0.22 * gh.k, 0.3 * gh.k, 0.12 * gh.k); p.updateMatrixWorld(true);
        if (!gh.back) { if (gh.t >= 0.5 && gh.t - dt < 0.5) { gh.cry = 1; say('longneck', 'wail', headPos(rig, t2), true); } gh.nextCall -= dt; if (gh.nextCall < 0) { gh.nextCall = 15 + R() * 14; gh.cry = 1; say('longneck', R() < 0.8 ? 'wail' : 'giggle', headPos(rig, t2), true); } }
        else if (gh.t > 1.2 && gh.lift.x < 0.03) { gh.back = false; gh.k = 0; rig.c.setGhost?.(0); p.scale.setScalar(rig.s); legs.reset(a); legs.drop = 0; bodyPitch = bodyRoll = 0; goal.set(a.x, 0, a.z); state = 'look'; T = 5; st = 0; }
        rig.skin(dt, R, 0.25);
      },
      roar() { if (roarT < 0 && rearT < 0 && !gh.on && !dr.on && !dr.carried) { roarT = 0; roared = false; } },
      calm: () => !gh.on && !dr.on && !dr.carried && roarT < 0 && !tricky(),
      touch() { if (gh.on || gh.back || dr.on || dr.carried) return; curious = 7; tiltT = 0; rig.startPulse(1.3, 2, 0.8); const p = archerPos(), dx = p.x - a.x, dz = p.z - a.z, d = Math.hypot(dx, dz) || 1; const x = a.x + dx / d * 5, z = a.z + dz / d * 5; if (roam(x, z, 18)) { goal.set(x, 0, z); state = 'walk'; st = 0; T = 18; } else { state = 'look'; T = 6; st = 0; } },
      notice(d) { if (dr.on || dr.carried) return; delay = d; if (state === 'drink' || state === 'scan') { state = 'look'; st = 0; T = 4; } },
      force(s, t, x, z) { if (POSE_T[s]) { trick(s); return; } state = s; st = 0; T = t || 8; if (x !== undefined) goal.set(x, 0, z); },
      step(dt, t) {
        if (gh.on || gh.back) { this.float(dt, t); return; }
        if (dr.carried) { rearT = roarT = -1; song = swish = shk = drink = 0; state = 'look'; was = true; ease = 0; hang(rig, legs, dr, dt, t); return; }
        const on = dr.on; if (on && !was) { said = stomped = roared = true; curious = 0; } else if (!on && was) { state = 'look'; T = 4 + R() * 3; st = 0; goal.set(a.x, 0, a.z); } was = on;
        ease = on ? Math.max(0, ease - dt / 0.35) : 1; if (on && ease === 0) { rearT = roarT = -1; if (state !== 'look') { state = 'look'; st = 0; } } // a trick it was in dies down, nothing is cut
        st += dt; T -= dt; delay -= dt; curious -= dt; if (T < 0 && roarT < 0 && !on) pick();
        // ---- rearing up: lean back, front feet fly, hang there, come down hard
        if (rearT >= 0) { const o0 = rearT; rearT += dt; if (!on && o0 < 1.1 && rearT >= 1.1) say('longneck', 'song', headPos(rig, t2), true);
          if (!stomped && rearT > 4.15) { stomped = true; heave.v -= 1.5; crouch.v -= 0.8; rig.startPulse(0.8, 1, 0.7); t2.set(0, 0, 0); for (const l of [legs.L[1], legs.L[3]]) { t3.copy(l.pos); t3.y = Math.max(LAKE.y, t3.y); if (l.pos.y < LAKE.y) emit('splash', 'longneck', t3, true, true); t2.addScaledVector(t3, 0.5); } say('longneck', 'stomp', t2, true); }
          if (rearT > 6) { rearT = -1; if (state === 'rear') { state = 'look'; T = 4; st = 0; } } }
        const up = rearT >= 0 ? ease * hump(0.7, 2.3, 3.55, 4.15, rearT) : 0, load = rearT >= 0 ? ease * (hump(0, 0.6, 0.8, 1.4, rearT) + 0.8 * hump(4.1, 4.3, 4.4, 5.6, rearT)) : 0;
        for (let i = 1; i < 4; i += 2) { const l = legs.L[i]; l.hold = rearT > 0.75 && rearT < 4.15; const w = Math.sin(t * 3.1 + i) * 0.25; l.hy = up * (3.6 + w); l.hzo = up * (1.15 + w); l.hp = 0.7 * up; if (rearT > 4.15 && rearT < 4.3) l.lift = Math.min(l.lift, 0.1); }
        song = damp(song, state === 'song' && T > 1.2 && !on ? 1 : 0, on ? 8 : 1.2, dt); swish = damp(swish, state === 'swish' && T > 0.8 && !on ? 1 : 0, on ? 8 : 2.2, dt); shk = state === 'snort' ? ease * hump(0.5, 0.8, 1.6, 2.3, st) : 0;
        if (state === 'song' && !said && st > 0.8) { said = true; say('longneck', 'song', headPos(rig, t2), true); }
        if (state === 'swish') { if (!said && st > 0.7) { said = true; say('longneck', 'swish', tailTip(t2), true); } tailSp -= dt; if (tailSp < 0 && swish > 0.6) { tailSp = 0.75; tailTip(t2); if (t2.y < LAKE.y + 1.4) { t2.y = LAKE.y; emit('splash', 'longneck', t2, false, true); } } }
        if (state === 'snort' && !said && st > 0.5) { said = true; say('longneck', 'snort', headPos(rig, t2), true); t2.set(a.x, LAKE.y, a.z); if (a.y < LAKE.y) emit('splash', 'longneck', t2, false, true); }
        // ---- walk
        const x0 = a.x, z0 = a.z, dx = goal.x - a.x, dz = goal.z - a.z, d = Math.hypot(dx, dz); walking = state === 'walk' && roarT < 0 && d > 1.2 && !on; if (state === 'walk' && !walking && roarT < 0) T = Math.min(T, 0.2);
        const want = walking ? wrap(Math.atan2(dx, dz) - a.yaw) : 0;
        a.yawRate = damp(a.yawRate, on ? clamp(dr.turn, -0.45, 0.45) : walking ? clamp(want * 0.35, -0.17, 0.17) : 0, on ? 3 : 1.4, dt); a.yaw += a.yawRate * dt;
        a.speed = damp(a.speed, on ? clamp(dr.v, -1, 1.7) : walking ? smooth(0.15, 1.3, st) * 1.05 * smooth(2.2, 0.5, Math.abs(want)) * smooth(0.6, 4, d) + 0.05 : 0, on ? 2.2 : 0.9, dt); if (Math.abs(a.speed) < 0.02 && !walking) a.speed = 0; if (on) { a.x += dr.sx * dt; a.z += dr.sz * dt; }
        a.x += Math.sin(a.yaw) * a.speed * dt; a.z += Math.cos(a.yaw) * a.speed * dt;
        if (landNeck && on && !dry(home0, a.x, a.z) && dry(home0, x0, z0)) { a.x = x0; a.z = z0; a.speed = 0; } // a fight never pushes it onto hot rock, into a gorge or over the rim
        const went = legs.moving; if (walking && st - dt < 0.02) { crouch.v -= 0.3; } legs.update(dt, a); if (went && !legs.moving) { crouch.v -= 0.35; heave.v -= 0.2; } // gathers itself before the first step, sinks in after the last
        // ---- body rides on the feet: height, slope, weight shift to the loaded side
        const L = legs.L, back = (L[0].pos.y + L[2].pos.y) / 2, front = (L[1].pos.y + L[3].pos.y) / 2, len = Math.abs(L[1].hz - L[0].hz) || 5;
        a.y = damp(a.y, (back + front) / 2, 1.8, dt);
        let side = 0; for (const l of L) if (l.swing) side += (l.hx > 0 ? -1 : 1) * Math.sin(Math.PI * l.u); // lean away from the lifted leg
        spring(sway, side, 2.6, 0.7, dt); spring(heave, 0, 5, 0.35, dt); spring(crouch, 0, 4, 0.5, dt);
        const breath = Math.sin(t * 1.15), rr = roarT;
        const inhale = rr >= 0 ? ease * hump(0, 0.75, 1.0, 2.6, rr) : 0, thrust = rr >= 0 ? ease * hump(0.8, 1.35, 3.0, 4.2, rr) : 0, coil = rr >= 0 ? ease * hump(0, 0.65, 0.85, 1.3, rr) : 0;
        bodyPitch = damp(bodyPitch, -Math.atan2(front - back, len) * 0.75, 1.5, dt); bodyRoll = damp(bodyRoll, sway.x * 0.028, 6, dt);
        const p = rig.c.root; p.position.set(a.x, a.y, a.z); p.rotation.set(0, a.yaw, 0);
        const h = B.hips, h0 = rig.rp.hips; h.position.set(h0.x + sway.x * 0.16, h0.y - legs.drop - 0.1 + heave.x * 0.5 + breath * 0.03 - drink * 0.25 - coil * 0.28 - load * 0.3 - up * 0.25, h0.z + drink * 0.25 - coil * 0.3 + thrust * 0.15 - load * 0.35 - up * 0.15);
        const hp = bodyPitch + crouch.x * 0.05 + drink * 0.05 + coil * 0.03 - thrust * 0.05 - up * 0.52 + load * 0.04; const wet = Math.sin(t * 19) * shk;
        rig.rot('hips', hp, sway.x * 0.03, bodyRoll + wet * 0.02); rig.rot('spine1', breath * 0.004, -sway.x * 0.03, -bodyRoll * 0.5); rig.rot('spine2', -thrust * 0.02 - up * 0.1, -sway.x * 0.03, wet * 0.02);
        rig.breathe(0.012 * breath + 0.045 * inhale);
        // ---- neck pose: blend of poses, each joint a softer spring than the one before = follow-through
        drink = damp(drink, state === 'drink' && roarT < 0 && T > 1.2 && !on ? 1 : 0, on ? 4 : state === 'drink' ? 0.95 : 1.3, dt);
        const mv = smooth(0.1, 0.7, Math.abs(a.speed)), kD = drink > 0.01 ? rig.reach(this.hpBase(hp), POSE.drink, Math.max(LAKE.y, a.y) + 0.03 - a.y + legs.drop + 0.1 + 0.25 * drink) : 0;
        const tall = roarT >= 0 ? 0 : on ? 0.4 : state === 'look' || curious > 0 ? 1 : 0;
        const step2 = Math.sin((legs.phase * 2) * TAU) * mv; // neck nods twice per stride
        // ---- gaze
        let has = false; gazeW = damp(gazeW, 0, 0, dt);
        if (on) { if (dr.gaze > 0.01) { gaze.lerp(dr.look, 1 - Math.exp(-6 * dt)); has = true; } }
        else if (world.arrowOn && delay < 0) { gaze.lerp(world.arrow, 1 - Math.exp(-5 * dt)); has = true; }
        else if (world.riding) { gaze.lerp(ctx.camera.position, 1 - Math.exp(-3 * dt)); has = true; }
        else if (world.spotT < 3) { gaze.lerp(world.spot, 1 - Math.exp(-3 * dt)); has = true; }
        else if (state === 'look' || curious > 0) { gaze.lerp(ctx.station === 1 ? archerPos() : world.view, 1 - Math.exp(-1.2 * dt)); has = true; }
        lookAngles(rig, a.yaw, gaze, LA); has = has && roarT < 0; const gw = on ? dr.gaze : 1;
        scan = Math.sin(t * 0.31) * 0.5 + Math.sin(t * 0.17 + 2) * 0.35;
        const gy = song > 0.05 ? (has ? LA.y * 0.25 : 0) + 1.15 * Math.sin(st * 1.15) * song : has ? gw * clamp(LA.y, -2.1, 2.1) * (1 - 0.5 * smooth(2.1, 3.1, Math.abs(LA.y))) : state === 'drink' ? 0.12 * Math.sin(t * 0.4) : scan * (state === 'scan' ? 0.9 : 0.35) + a.yawRate * 2.5;
        const gp = has ? gw * clamp(LA.p, -0.75, 0.7) : 0.08 + 0.06 * Math.sin(t * 0.4);
        gz.y = damp(gz.y, gy, on ? 4 : 1.9, dt); gz.p = damp(gz.p, gp, on ? 4 : 2.2, dt);
        let sumP = hp, sumY = 0; const kD1 = kD * drink, dY = 1 - 0.75 * drink;
        rig.rot('chest', POSE.drink[0] * kD1 + POSE.cruise[0] * mv + POSE.roar[0] * thrust + POSE.coil[0] * coil - breath * 0.006, sway.x * 0.03, 0); sumP += B.chest.rotation.x;
        for (let i = 0; i < 6; i++) {
          const k = i + 1, w = 3.4 - i * 0.24, lag = Math.sin(t * 0.55 - i * 0.55) * 0.02;
          const pt = POSE.cruise[k] * (0.3 + 0.7 * mv) * (1 - tall) * (1 - drink) * (roarT >= 0 ? 0 : 1) + POSE.tall[k] * tall + POSE.drink[k] * kD1 + POSE.coil[k] * coil * 1.3 + POSE.roar[k] * thrust * 1.35 + up * 0.07 + POSE.tall[k] * song * 1.4 + lag + step2 * 0.014 * (i < 3 ? 1 : -1);
          spring(pit[i], pt, w * (1 + thrust * 0.7), 0.62, dt);
          spring(yaw[i], gz.y * dY * (0.1 + 0.026 * i) + Math.sin(t * 0.42 - i * 0.5) * 0.02 - sway.x * 0.012 + song * 0.1 * Math.sin(st * 1.15 - i * 0.45) + wet * 0.05, w * 0.9, 0.66, dt);
          rig.rot(NK[i], pit[i].x + (thrust > 0 ? Math.sin(t * 27 + i) * 0.004 * thrust : 0), yaw[i].x, yaw[i].x * -0.12 * dY); sumP += pit[i].x; sumY += yaw[i].x;
        }
        // ---- head: always aims itself, whatever the neck does under it
        tiltT += dt; tilt = curious > 0 ? 0.42 * Math.sin(tiltT * 1.1) * smooth(0, 0.6, tiltT) : 0; spring(headR, tilt + wet * 0.5, shk > 0 ? 16 : 5, 0.6, dt);
        spring(headP, roarT >= 0 ? lerp(lerp(gz.p, 0.35 * coil, ease), -0.62, thrust) : lerp(gz.p, 0.95, drink) - song * 0.45 - up * 0.25 + (state === 'snort' ? ease * 0.4 * hump(0.35, 0.5, 0.55, 0.8, st) : 0), 4.6, 0.62, dt);
        rig.rot('head', clamp(headP.x - sumP, -1.25, 1.35), clamp(gz.y * dY - sumY, -0.6, 0.6), headR.x);
        // ---- jaw: sips, chewing, roar
        const sip = drink > 0.85 ? Math.max(0, Math.sin(t * 4.2)) * 0.09 : 0; gulp = damp(gulp, drink > 0.3 && T < 1.2 ? 1 : 0, 2, dt);
        spring(jaw, sip + gulp * 0.12 * Math.max(0, Math.sin(t * 5)) + thrust * (0.52 + 0.04 * Math.sin(t * 21)) + 0.012 + song * (0.2 + 0.08 * Math.sin(st * 2.3)) + up * 0.3 + (state === 'snort' ? ease * 0.3 * hump(0.4, 0.5, 0.6, 1, st) : 0), 14, 0.7, dt); rig.rot('jaw', Math.max(0, jaw.x));
        nextDrip -= dt; if (drink > 0.9 && nextDrip < 0) { nextDrip = 1.1 + R() * 0.8; headPos(rig, t2); t2.x += Math.sin(a.yaw) * 0.6; t2.z += Math.cos(a.yaw) * 0.6; t2.y = LAKE.y; if (a.y < LAKE.y && Math.hypot(t2.x - LAKE.x, t2.z - LAKE.z) < LAKE.r) emit('splash', 'longneck', t2, false, true); }
        // ---- tail: slow heavy wave from the hips, lags turns
        for (let i = 0; i < 5; i++) { const w = 2.5 - i * 0.24; spring(tailY[i], -a.yawRate * (0.55 + 0.15 * i) + Math.sin(t * 0.62 - i * 0.62) * (0.04 + 0.014 * i) - sway.x * 0.045 + swish * Math.sin(st * 2.1 - i * 0.55) * (0.24 + 0.05 * i) + wet * 0.05, w, 0.5, dt); spring(tailP[i], -hp * (i ? 0 : 0.8) + Math.sin(t * 0.47 - i * 0.7) * 0.015 - thrust * 0.075 + coil * 0.03 - heave.x * 0.03 + up * (i ? 0.04 : 0.36) + swish * (i ? 0.02 : 0.14), w * (1 + swish * 0.8 + up * 0.6), 0.5, dt); rig.rot('tail' + (i + 1), tailP[i].x, tailY[i].x, 0); }
        // ---- roar timeline
        if (roarT >= 0 && !on) { if (!roared && roarT > 0.4 && rig.pulseT < 0) rig.startPulse(0.95, 3, 0.9); roarT += dt; if (!roared && roarT > 1.0) { roared = true; emit('roar', 'longneck', headPos(rig, t2), true); } if (roarT > 4.4) { roarT = -1; state = 'look'; T = 5; st = 0; } }
        p.updateMatrixWorld(true); legs.solve(dt, a.yaw);
        rig.skin(dt, R, thrust * 0.75 + (drink > 0.6 ? 0.35 : 0));
      },
      hpBase(hp) { base.set(zero); base[0] = hp; return base; },
    };
    return o;
  })();

  // ================================================================ FLYER
  const flyer = (() => {
    const rig = make(FLYER, 1, 'flyer', [0, 0, 0, 9]), B = rig.B, R = stream((s) => s + 23), P = { ...FLYER_PATH }, dr = rig.drive = makeDrive(); let was = false;
    const holder = rig.node = new THREE.Group(); group.add(holder); holder.add(rig.c.root); rig.c.root.position.copy(rig.rest.chest || V()).multiplyScalar(-1); // turns about the chest
    if (rig.c.mesh) rig.c.mesh.boundingSphere.center.copy(rig.rest.chest || V());
    const pos = V(P.cx + P.rx, P.cy, P.cz), vel = V(), prev = V(), off = V(), goal = V(), W = V(), sv = V(), push = V(), camF = V(), cp = V(); let yaw = Math.PI, pitch = 0, bank = 0, v = 14, mode = 'orbit', mt = 0;
    const roll = sp(), headY = sp(), headP = sp(), legP = sp(), jaw = sp(), wing = [sp(), sp(), sp()]; let amp = 0, ampT = 0, beats = 0, ph = 0, rest = 2, tuck = 0, call = -1, spin = -1, side = 1, delay = 0, fold = 0, trick = 8, vlo = 9, near = 0, whoosh = false, flutter = 0, click = -1, leaving = false;
    const gh = makeGhost();
    const sideOf = (n) => ((rig.rest[n] ? rig.rest[n].x : 1) >= 0 ? 1 : -1), sL = sideOf('wingL2'), sR = -sL;
    const orbit = (th, out) => out.set(P.cx + Math.cos(th) * P.rx, P.cy + 4.5 * Math.sin(th * 2 + 0.6) + 2 * Math.sin(world.t * 0.13), P.cz + Math.sin(th) * P.rz);
    const flap = (n) => { if (beats < n) beats = n; };
    // low, close loops in front of whoever is watching; the wide lap between the islands only behind the menu
    const lap = (k) => { const q = gh.on ? HOMES[ctx.station | 0].dream : ctx.state === 'menu' ? FLYER_PATH : HOMES[ctx.station | 0].lap; for (const n in FLYER_PATH) P[n] += (q[n] - P[n]) * k; };
    const circle = () => { clearDrive(dr); forget(rig); was = false; push.set(0, 0, 0); leaving = false; gh.on = gh.back = false; gh.k = 0; rig.c.setGhost?.(0); rig.c.root.scale.setScalar(1); trick = 7 + R() * 4; vlo = 9; near = flutter = 0; click = -1; for (const q of [...wing, headY, headP, legP, jaw]) q.x = q.v = 0; amp = ampT = beats = ph = tuck = fold = delay = 0; rest = 2; side = 1; whoosh = false; lap(1); const st1 = ctx.station ? 1 : 0, th = st1 ? 3.75 : 0.62; pos.set(P.cx + Math.cos(th) * P.rx, P.cy + 2, P.cz + Math.sin(th) * P.rz); yaw = Math.atan2(-Math.sin(th) * P.rx, Math.cos(th) * P.rz); pitch = bank = 0; v = 14; mode = 'orbit'; mt = 0; spin = -1; call = -1; sv.set(Math.sin(yaw) * v, 0, Math.cos(yaw) * v); prev.copy(pos); roll.x = roll.v = 0; rig.pulseT = -1; rig.glowBoost = 0; };
    const cut = () => { if (mode === 'hover') { v = Math.max(3, sv.length()); vlo = 3; pitch = 0; } if (mode === 'loop') pitch = wrap(pitch); mode = 'orbit'; mt = 0; whoosh = false; };
    const start = (n) => { if (gh.on || mode === 'ride' || dr.on || dr.carried || world.shyOn) return false; cut(); mode = n; near = 0; const h = HOMES[ctx.station | 0], s = h.st;
      if (n === 'loop') { flap(3); pitch = 0; }
      if (n === 'hover') { side = R() < 0.5 ? -1 : 1; W.set(s.x + side * (3 + R() * 3), s.y + 6.5 + R() * 1.5, s.z + h.f * (15 + R() * 4)); }
      if (n === 'skim') { side = pos.x > s.x ? -1 : 1; W.set(s.x - side * 24, 0, s.z + h.f * h.skim); } // comes in from its own side, crosses in front of the archer
      return true; };
    return {
      who: 'flyer', rig, node: holder, pos, W, gh, start, drive: dr, get yaw() { return yaw; }, vel: sv, calm: () => !gh.on && !dr.on && !dr.carried && !leaving && (mode === 'orbit' || mode === 'skim' || mode === 'hover'), get leaving() { return leaving; }, get mode() { return mode; }, get v() { return v; }, get bank() { return roll.x; },
      reset: circle,
      force(n) { if (n === 'orbit') cut(); else if (n === 'dive') this.dive(); else start(n); },
      ghost() { if (gh.on) return false; clearDrive(dr); keepPose(rig); was = false; if (mode !== 'ride') cut(); Object.assign(gh, { on: true, back: false, t: 0, ph: R() * TAU, flip: 0, nextFlip: 7 + R() * 5, nextCall: 9 + R() * 8, cry: 0, gig: 0, dir: R() < 0.5 ? -1 : 1 }); gh.sq.x = 0; gh.sq.v = 3; gh.lift.x = 0; gh.lift.v = 4; vlo = 5.5; spin = -1; beats = 0; call = -10; side = gh.dir; rig.startPulse(0.8, 3, 1.2); return true; },
      revive() { if (gh.on) { gh.on = false; gh.back = true; gh.t = 0; vlo = 9; } },
      voice(n) { if (gh.on || dr.on || dr.carried) return false; if (n === 'click') { click = 0; say('flyer', 'click', headPos(rig, t2)); } else { call = -0.02 - 1.15; say('flyer', 'caw', headPos(rig, t2)); } return true; },
      dive() { if (mode === 'ride' || gh.on || gh.back || dr.on || dr.carried || world.shyOn) return; cut(); mode = 'dive'; mt = -0.5; flap(2); const s = ISLANDS[ctx.station | 0].station, f = HOMES[ctx.station | 0].f; side = R() < 0.5 ? -1 : 1; W.set(s.x + side * 3, s.y + 9, s.z + f * 27); rig.startPulse(0.9, 2, 0.8); },
      touch() { if (gh.on || gh.back || dr.on || dr.carried) return; spin = 0; rig.startPulse(0.8, 3, 1); call = 0.35; if (mode === 'orbit') { this.dive(); mt = -1.2; } },
      join() { circle(); const cam = ctx.camera; cam.getWorldDirection(t1); const fl = Math.hypot(t1.x, t1.z) || 1; pos.copy(cam.position).addScaledVector(t1, -30); pos.x -= t1.z / fl * 14; pos.z += t1.x / fl * 14; pos.y += 8; prev.copy(pos); yaw = Math.atan2(t1.x, t1.z); sv.copy(t1).multiplyScalar(20); }, // was off: comes from behind the camera
      leave() { if (leaving || mode === 'ride' || dr.on || dr.carried) return; cut(); leaving = true; const l = Math.hypot(sv.x, sv.z) || 1; W.set(pos.x + sv.x / l * 260, pos.y + 40, pos.z + sv.z / l * 260); flap(6); }, // straight on and gone
      ride() { clearDrive(dr); was = false; leaving = false; cut(); mode = 'ride'; mt = 0; off.copy(pos).sub(ctx.camera.position); if (off.length() > 170) off.setLength(170); camF.set(0, 0, 0); cp.copy(ctx.camera.position); side = 1; flap(6); call = 1.6; },
      endRide() { if (mode !== 'ride') return; mode = 'orbit'; mt = 0; v = clamp(sv.length(), 12, 30); if (sv.lengthSq() > 4) { yaw = Math.atan2(sv.x, sv.z); pitch = clamp(Math.asin(clamp(sv.y / sv.length(), -1, 1)), -0.6, 0.5); } },
      step(dt, t) {
        if (dr.carried && !gh.on) { was = true; mode = 'fight'; pos.copy(dr.pos); prev.copy(pos); hang(rig, null, dr, dt, t); return; }
        undrive(rig); if (unhang(rig)) { sv.set(0, 0, 0); v = 8; pitch = 0; }
        if (dr.on && !was) { cut(); mode = 'fight'; mt = 0; } else if (!dr.on && was) { mode = 'fight'; cut(); v = Math.max(8, v); flap(4); } was = dr.on;
        if (gh.on || gh.back) { gh.t += dt; gh.k = gh.back ? 1 - smooth(0, 1.2, gh.t) : smooth(0.05, HIT + 0.1, gh.t); rig.c.setGhost?.(gh.k); if (gh.back && gh.t > 1.2) gh.back = false;
          spring(gh.sq, 0, 11, 0.3, dt); const q = 0.09 * gh.sq.x; rig.c.root.scale.set(1 - q, 1 + q * 1.4, 1 - q);
          if (gh.on) { if (gh.t >= 0.4 && gh.t - dt < 0.4) { gh.cry = 1; say('flyer', 'wail', pos, true); } gh.nextCall -= dt; if (gh.nextCall < 0) { gh.nextCall = 13 + R() * 13; gh.cry = 1; say('flyer', R() < 0.6 ? 'wail' : 'giggle', pos); }
            if (gh.flip >= 0) { gh.flip += dt / (gh.t < 2 ? 1 : 3.4); if (gh.flip >= 1) gh.flip = -1; } else if ((gh.nextFlip -= dt) < 0) { gh.nextFlip = 8 + R() * 7; gh.flip = 0; gh.dir = R() < 0.5 ? -1 : 1; } } }
        vlo = Math.min(gh.on ? 5.5 : 9, vlo + 4 * dt);
        if (mode === 'orbit' && !gh.on && !leaving) { trick -= dt * fun(); if (trick < 0) { trick = 9 + R() * 8; const q = R(); start(ctx.state === 'menu' || q < 0.3 ? 'loop' : q < 0.68 ? 'hover' : 'skim'); } }
        const shy = world.shyOn && mode !== 'ride' && !dr.on; if (shy && mode !== 'orbit') cut(); // it gives the big one a wide berth
        mt += dt; prev.copy(pos); lap(1 - Math.exp(-0.5 * dt)); t1.copy(pos).sub(world.shy); { const d = Math.max(0.1, Math.hypot(t1.x, t1.z)), k = shy ? smooth(68, 40, t1.length()) * 30 : 0; push.x = damp(push.x, t1.x / d * k, 2.5, dt); push.z = damp(push.z, t1.z / d * k, 2.5, dt); if (shy || push.lengthSq() > 0.01) pos.addScaledVector(push, dt); }
        if (mode === 'ride') { // offset to the camera eases to "just ahead, beside you"
          const cam = ctx.camera; cam.getWorldDirection(t1); if (camF.lengthSq() < 0.1) camF.copy(t1); camF.lerp(t1, 1 - Math.exp(-4 * dt)).normalize();
          const fl = Math.hypot(camF.x, camF.z) || 1, rx = -camF.z / fl, rz = camF.x / fl, dr = Math.sin(mt * 0.9) * 1.6;
          const land = cam.aspect > 1 ? 1.7 : 1; goal.set(camF.x * 20 + rx * side * (4.6 * land + dr), camF.y * 20 + 1.8 + Math.sin(mt * 1.3) * 0.9, camF.z * 20 + rz * side * (4.6 * land + dr));
          const k = smooth(0, 2.0, mt); off.lerp(goal, 1 - Math.exp(-(0.6 + 5 * k) * dt)); pos.copy(cam.position).add(off); const g = groundY(pos.x, pos.z); if (g !== null && pos.y < g + 4.5) { pos.y = g + 4.5; off.y = pos.y - cam.position.y; }
          t2.copy(pos).sub(prev).multiplyScalar(1 / Math.max(dt, 1e-4)); if (t2.length() < 110) sv.lerp(t2, 1 - Math.exp(-4 * dt)); // a camera cut must not whip the body round
          if (sv.lengthSq() > 1) { const ny = Math.atan2(sv.x, sv.z), yr = wrap(ny - yaw); yaw += yr * (1 - Math.exp(-4 * dt)); bank = clamp(yr * 1.4 + Math.sin(mt * 0.9) * 0.16, -0.8, 0.8); pitch = damp(pitch, clamp(Math.asin(clamp(sv.y / sv.length(), -1, 1)), -0.6, 0.6), 3, dt); }
          v = clamp(sv.length(), 10, 40); if (beats <= 0 && R() < dt * 0.9) flap(3); if (mt > 16) this.endRide(); // admin default: safety if 'rideend' never comes
        } else if (mode === 'fight') { // steered from outside; it holds itself up on hard beats. dr.y = wanted height
          v = damp(v, clamp(dr.v, -1, 24), 3, dt); const yr = clamp(dr.turn, -3, 3); yaw += yr * dt; bank = clamp(yr * 0.35, -0.8, 0.8); t1.set(Math.sin(yaw) * v + dr.sx, dr.y !== undefined ? clamp((dr.y - pos.y) * 3, -14, 14) : 0, Math.cos(yaw) * v + dr.sz); sv.lerp(t1, 1 - Math.exp(-6 * dt)); pos.addScaledVector(sv, dt); const g = groundY(pos.x, pos.z); if (g !== null && pos.y < g + 3) pos.y = damp(pos.y, g + 3, 6, dt); // admin default
          pitch = damp(pitch, clamp(Math.atan2(sv.y, Math.max(4, v)), -0.9, 0.7), 4, dt); flutter = damp(flutter, 0.6 * smooth(12, 4, v), 4, dt); if (beats < 2) beats = 2;
        } else if (mode === 'loop') { // over the top and round: pitch runs through a full turn
          const u = clamp(mt / 3.5, 0, 1); pitch = TAU * (u - Math.sin(TAU * u) * 0.06); v = damp(v, 15 - 4 * Math.sin(Math.PI * u), 2, dt); bank = 0; if (!whoosh && mt > 1.9) { whoosh = true; say('flyer', 'whoosh', pos, true); } if (u >= 1) { cut(); if (R() < 0.6) this.voice('caw'); }
        } else if (mode === 'hover') { // hangs in the air in front of the archer on fast wings
          t1.copy(W).sub(pos); const hd = Math.hypot(t1.x, t1.z), dst = t1.length(); t1.y += smooth(8, 26, hd) * 9 + Math.sin(mt * 2.1) * 0.25; t1.multiplyScalar(0.95); if (t1.length() > 15) t1.setLength(15); sv.lerp(t1, 1 - Math.exp(-1.7 * dt)); pos.addScaledVector(sv, dt); const g = groundY(pos.x, pos.z); if (g !== null && pos.y < g + 3) pos.y = damp(pos.y, g + 3, 6, dt);
          const n = smooth(9, 3, dst), ap = archerPos(); if (dst < 5) { if (!near) this.voice('caw'); near += dt; } const ty = n > 0.4 ? Math.atan2(ap.x - pos.x, ap.z - pos.z) + 0.5 * side : Math.atan2(sv.x, sv.z), yr = clamp(wrap(ty - yaw) * 2.6, -2, 2); yaw += yr * dt; bank = clamp(yr * 0.22, -0.4, 0.4); v = sv.length(); pitch = damp(pitch, n * 0.62, 2.6, dt);
          flutter = damp(flutter, n, 3, dt); if (beats < 2) beats = 2; if (near > 4.2 || mt > 14) { cut(); flap(4); }
        } else if (mode === 'skim') { // low pass, one wing tip almost in the grass or the water
          const h = HOMES[ctx.station | 0], along = (pos.x - h.st.x) * side, run = near > 0; if (!run && (Math.hypot(W.x - pos.x, W.z - pos.z) < 9 || mt > 6)) { near = 0.01; } if (run) { near += dt; W.set(h.st.x + side * 60, 0, h.st.z + h.f * h.skim); if (!whoosh && along > -9) { whoosh = true; say('flyer', 'whoosh', pos, true); } }
          const yr = clamp(wrap(Math.atan2(W.x - pos.x, W.z - pos.z) - yaw) * 1.6, -1.3, 1.3), low = run && along < 7, wt = h.lake ? LAKE.y : -99; let gy = wt; for (let i = 0; i < 4; i++) { const g = groundY(pos.x + sv.x * i * 0.35, pos.z + sv.z * i * 0.35); if (g !== null && g > gy) gy = g; } if (gy < -90) gy = 0;
          yaw += yr * dt; bank = clamp(yr * 0.7, -0.9, 0.9) + (low ? 0.42 * side : 0); v = damp(v, low ? 15 : 14, 1, dt); const want = clamp((gy + (low ? 3.1 : run ? 16 : 9) - pos.y) * 1.3, -9, 10); sv.y = damp(sv.y, want, 3.2, dt); if (gy + 2.2 > pos.y) sv.y = Math.max(sv.y, 4); sv.x = Math.sin(yaw) * v; sv.z = Math.cos(yaw) * v; pos.addScaledVector(sv, dt); pitch = damp(pitch, Math.atan2(sv.y, v), 6, dt);
          if (h.lake && low && R() < dt * 5 && pos.y < LAKE.y + 4 && Math.hypot(pos.x - LAKE.x, pos.z - LAKE.z) < LAKE.r - 1) { t2.set(pos.x, LAKE.y, pos.z); emit('splash', 'flyer', t2, false, true); }
          if (run && along > 20 || mt > 14) { cut(); flap(3); }
        } else {
          if (mode === 'dive') { if (mt > 0) { if (!whoosh) { whoosh = true; say('flyer', 'whoosh', pos, true); } const d = pos.distanceTo(W); if (d < 11 || mt > 7 || (d < 60 && mt > 1 && t1.copy(W).sub(pos).dot(sv) < 0)) { mode = 'orbit'; mt = 0; flap(5); if (call < 0) call = 0.1; } } }
          const th = Math.atan2((pos.z - P.cz) / P.rz, (pos.x - P.cx) / P.rx); if (leaving || (mode === 'dive' && mt > 0)) goal.copy(W); else orbit(th + 0.42, goal); if (shy && t1.copy(pos).sub(world.shy).length() < 55) goal.set(pos.x + t1.x, pos.y + 6, pos.z + t1.z);
          const dx = goal.x - pos.x, dy = goal.y - pos.y, dz = goal.z - pos.z, hd = Math.hypot(dx, dz), dv = mode === 'dive' && mt > 0;
          const rate = clamp(wrap(Math.atan2(dx, dz) - yaw) * (dv ? 1.8 : 0.9), dv ? -1.5 : -0.9, dv ? 1.5 : 0.9); bank = clamp(Math.atan(v * rate / (dv ? 32 : 13)), -1.12, 1.12);
          let pw = clamp(Math.atan2(dy, hd), -0.95, 0.42) + (mode === 'dive' && mt < 0 ? 0.28 : 0); const g = groundY(pos.x + sv.x * 0.7, pos.z + sv.z * 0.7); if (g !== null && pos.y + sv.y * 0.7 < g + 6) pw = 0.5; if (gh.on) pw *= 0.7;
          for (const I of ISLETS) { const q = Math.hypot(pos.x + sv.x - I.x, pos.y + sv.y - I.y, pos.z + sv.z - I.z); if (q < I.r + 7) pw = 0.45; }
          pitch = damp(pitch, pw, dv ? 2.4 : 1.5, dt); v += (-Math.sin(pitch) * 7 + ((gh.on ? 6.6 : dv ? lerp(20, clamp(hd / 2.4, 25, 50), smooth(1.3, 0.3, Math.abs(wrap(Math.atan2(dx, dz) - yaw)))) : 13.5) - v) * (dv ? 1.3 : 0.55) + amp * 1.6) * dt; v = clamp(v, vlo, 52); // a far flyer stoops fast so the answer to a bullseye is seen in time
        }
        spring(roll, bank, 2.8, 0.8, dt);
        if (mode === 'orbit' || mode === 'dive' || mode === 'loop') { if (mode !== 'loop') yaw += (mode === 'dive' ? 32 : gh.on ? 8 : 13) * Math.tan(roll.x) / Math.max(v, 6) * dt; const c = Math.cos(pitch); sv.set(Math.sin(yaw) * c * v, Math.sin(pitch) * v, Math.cos(yaw) * c * v); pos.addScaledVector(sv, dt); }
        // ---- flapping comes in bursts; long glides between
        flutter = damp(flutter, mode === 'hover' || mode === 'fight' ? flutter : 0, 4, dt); rest -= dt * (gh.on ? 0.55 : 1); if (rest < 0) { flap(gh.on ? 1 : 2 + (R() * 4 | 0)); rest = 5 + R() * 6; } if (pitch > 0.16 && pitch < 1 && beats < 1 && !gh.on) flap(2);
        const dv = mode === 'dive' && mt > 0 && pitch < -0.12; ampT = beats > 0 && !dv ? 1 : 0; amp = damp(amp, ampT, ampT ? 4.5 : 2.2, dt); tuck = damp(tuck, dv ? 1 : 0, 2.6, dt);
        if (amp > 0.03) { const down = Math.sin(ph) < 0 ? 1 : 1.0, o = ph; ph += dt * TAU * (mode === 'ride' ? 1.05 : gh.on ? 0.5 : 0.88 + 1.25 * flutter) * (Math.cos(ph) < 0 ? 1.25 : 0.85) * down; // power stroke faster than recovery
          if (o < Math.PI / 2 && ph >= Math.PI / 2 && amp > 0.3 && !gh.on) emit('flap', 'flyer', pos, amp > 0.7); if (ph > TAU) { ph %= TAU; beats--; } } else ph = 0;
        const air = Math.sin(t * 1.7) * 0.025 + Math.sin(t * 0.9 + 1) * 0.03, up = Math.max(0, Math.cos(ph)) * amp; fold = damp(fold, up, 14, dt);
        spring(wing[0], 0.09 + air + amp * (0.62 * Math.sin(ph) + 0.06) - tuck * 0.12, 16, 0.8, dt); spring(wing[1], 0.02 + air * 1.2 + amp * 0.46 * Math.sin(ph - 0.75), 13, 0.7, dt); spring(wing[2], 0.05 + air * 1.6 + amp * 0.42 * Math.sin(ph - 1.45), 10, 0.55, dt);
        const f1 = 0.16 * fold + 0.3 * tuck, f2 = -0.3 * fold - 0.16 * tuck, f3 = 0.36 * fold + 0.62 * tuck, tw1 = amp * 0.16 * Math.cos(ph); // leading edge dips on the down stroke
        for (const sd of [sL, sR]) { const n = sd === sL ? 'wingL' : 'wingR', ail = roll.v * 0.05 * sd, lift = roll.v * -0.07 * sd, buzz = Math.sin(t * 19 + sd) * 0.02 * smooth(13, 30, v) * (1 - amp); rig.rot(n + '1', -tw1 + ail, sd * f1, sd * (wing[0].x + lift)); rig.rot(n + '2', -tw1 * 0.6, sd * f2, sd * (wing[1].x + lift * 0.6)); rig.rot(n + '3', buzz, sd * f3, sd * (wing[2].x + lift * 0.4 + buzz)); } // the wings start the roll, the tips shiver at speed
        // ---- body answers the wings
        const heave = -amp * 0.3 * Math.sin(ph - 0.35); let rl = -roll.x; if (spin >= 0) { spin += dt / 1.25; rl += TAU * smooth(0, 1, spin) * side; if (spin >= 1) spin = -1; }
        if (gh.on && gh.flip >= 0) rl += TAU * smooth(0, 1, gh.flip) * gh.dir; const fl = gh.k * Math.sin(t * 0.8 + gh.ph) * 0.5;
        holder.position.set(pos.x, pos.y + heave + fl, pos.z); holder.rotation.set(-pitch + amp * 0.05 * Math.sin(ph + 0.6), yaw, rl, 'YXZ');
        rig.rot('hips', amp * 0.07 * Math.sin(ph - 0.8)); rig.rot('spine1', amp * 0.03 * Math.sin(ph - 0.4)); rig.breathe(0.012 * Math.sin(t * 2.4));
        spring(legP, clamp(wrap(pitch), -0.8, 0.8) * 0.25 + flutter * 0.55 + gh.k * (0.25 + 0.2 * Math.sin(t * 0.9)) + amp * 0.16 * Math.sin(ph - 1.6) + 0.05 * Math.sin(t * 1.3), 6, 0.45, dt);
        rig.rot('BLUp', legP.x, 0, roll.x * 0.1); rig.rot('BRUp', legP.x * 0.9 + 0.02 * Math.sin(t * 1.9), 0, roll.x * 0.1); rig.rot('BLLo', legP.x * 0.8); rig.rot('BRLo', legP.x * 0.8 + 0.03); rig.rot('BLFt', legP.v * 0.06 + 0.07 * Math.sin(t * 1.1)); rig.rot('BRFt', legP.v * 0.06 + 0.07 * Math.sin(t * 1.1 - 1.3));
        // ---- eyes on the arrow or the archer, head stays level through banks
        delay -= dt; let gy = clamp(bank * 0.55, -0.6, 0.6), gp = 0.06; const tg = dr.on ? (dr.gaze > 0.01 ? dr.look : null) : world.arrowOn ? world.arrow : mode === 'ride' ? ctx.camera.position : mode === 'dive' || mode === 'hover' || gh.on ? archerPos() : world.spotT < 2.5 ? world.spot : null;
        if (tg && (delay < 0 || dr.on) && pos.distanceTo(tg) < 160) { t1.copy(tg).sub(pos); q1.copy(holder.quaternion).invert(); t1.applyQuaternion(q1); const y = Math.atan2(t1.x, t1.z); if (Math.abs(y) < 2.4) { gy = clamp(y, -1.15, 1.15) * (mode === 'ride' ? 0.5 + 0.5 * Math.sin(mt * 1.1) : 1); gp = clamp(-Math.atan2(t1.y, Math.hypot(t1.x, t1.z)), -0.6, 0.8) * 0.8; } }
        spring(headY, gy, 4.5, 0.65, dt); spring(headP, gp + clamp(wrap(pitch), -0.8, 0.8) * 0.35 + flutter * 0.3 - heave * 0.12, 5, 0.65, dt);
        rig.rot('neck1', headP.x * 0.3, headY.x * 0.33, roll.x * 0.15); rig.rot('neck2', headP.x * 0.3, headY.x * 0.33, roll.x * 0.2); rig.rot('head', headP.x * 0.4, headY.x * 0.34, clamp(roll.x, -0.7, 0.7) * 0.35);
        if (call >= 0) { const c0 = call; call -= dt; if (c0 > 0 && call <= 0) { call = -1.2; emit('roar', 'flyer', pos, false); } } else if (call > -9 && call < -0.01) { call = Math.min(0, call + dt); if (call > -0.02) call = -10; }
        const cry = call > -1.21 && call < -0.01 ? Math.sin(clamp(-call / 1.2, 0, 1) * Math.PI) : 0; gh.cry = damp(gh.cry, 0, 1.3, dt); if (click >= 0) { click += dt; if (click > 0.75) click = -1; } spring(jaw, 0.02 + cry * 0.5 + gh.cry * 0.4 + (click >= 0 ? 0.24 * Math.max(0, Math.sin(click * 34)) : 0), click >= 0 ? 40 : 16, 0.6, dt); rig.rot('jaw', Math.max(0, jaw.x));
        mend(rig, dt, false); mend(rig, dt, true); if (dr.k > 0) applyDrive(rig, dr); // no feet on the ground: the pose goes on last
        rig.skin(dt, R, tuck * 0.35);
      },
    };
  })();

  // ================================================================ RUNNERS
  const N = 7, SIZE = [1.24, 1.12, 0.72, 1.3, 1.16, 1.08, 1.22]; // index 2 is the young one and stays in at tier 0
  const TINT = [null, '#fff0cc', '#fffbe0', '#f3dcff', '#ffd9cc', '#e6ffe6', '#ffe9dc'];
  const beasts = []; // the rows of `list` that hold new kinds
  const HR = stream((s) => s + 37), herd = { get home() { return home; } };
  const runners = [];
  // A spot to stand on near mark m that is dry, in front of the archer and clear of trees and posts.
  const spot = (m, R, out, near = 0.4, far = 1) => { for (let k = 0; k < 14; k++) { const an = R() * TAU, d = m.r * (near + R() * (far - near)), x = m.x + Math.cos(an) * d, z = m.z + Math.sin(an) * d * 0.85; if (fair(home, x, z)) { out.x = x; out.z = z; return out; } } out.x = m.x; out.z = m.z; return out; };
  const makeRunner = (id) => {
    const s = SIZE[id], rig = make(RUNNER, s, 'runner' + id, [0, 1, 0, 2.6], TINT[id] ? { tint: TINT[id] } : undefined), B = rig.B, R = stream((sd) => sd * 13 + 101 * id + 5), hipH = rig.rest.BLUp.y, baby = s < 0.7, dr = rig.drive = makeDrive(); let was = false;
    const headS = baby ? 1.22 : 1; B.head.scale.setScalar(headS);
    const legs = new Legs(rig, ['BL', 'BR'], [0, 0.5], { narrow: 0.72, stride0: 0.62 * hipH, stride1: 0.34 * hipH, dutyWalk: 0.62, dutyRun: 0.33, vWalk: 1.2, vRun: 5, ahead: 0.38, vMin: 0.16, settle: 0.13 * hipH / 0.95, settleDur: 0.26, maxDur: 0.42, maxSwing: 1, over: 0.35, lift0: 0.13 * hipH, lift1: 0.012 * hipH, toeOff: 0.75, curl: 1.0, reachUp: 0.32, maxRoll: 1.0, minLen: 0.76 });
    const a = { x: 0, z: 0, y: 0, yaw: 0, yawRate: 0, speed: 0, hop: 0 };
    const mark = () => home.marks[id];
    const place = () => { // spread round the lawn, mostly side on to the archer
      for (let k = 0; k < 20; k++) { spot(mark(), R, a, 0, 1); if (runners.every((q) => q.id >= id || Math.hypot(q.a.x - a.x, q.a.z - a.z) > 2.6)) break; }
      a.yaw = Math.atan2(home.st.x - a.x, home.st.z - a.z) + (R() < 0.5 ? 1 : -1) * (1.25 + R() * 0.6); a.y = groundY(a.x, a.z); a.yawRate = a.speed = a.hop = 0; legs.air = false; legs.reset(a); };
    place();
    const chain = ['hips', 'spine1', 'spine2', 'chest', 'neck1', 'neck2', 'head'], ex = rig.extent.head; rig.headAbs = 1.05; rig.chain(chain, ex ? [ex.tipY - rig.rest.head.y - 0.02, ex.maxZ - rig.rest.head.z] : [0, 0.2]);
    const GR = [0.46, 0.03, 0.05, 0.08, 0.62, 0.42, 0], base = new Float32Array(7);
    const pit = [sp(), sp()], ny = [sp(), sp()], tY = [sp(), sp(), sp()], tP = [sp(), sp(), sp()], hY = sp(), hP = sp(), hR = sp(), jaw = sp(), crouch = sp(), lean = sp(), roll = sp(), bodyP = sp();
    const goal = V(a.x, 0, a.z), gaze = V(), dart = { y: 0, p: 0, t: 0 }; let state = id % 3 === 1 ? 'idle' : id === 5 ? 'preen' : 'graze', T = 2 + R() * 6, st = 0, graze = 0, preen = 0, lie = 0, shake = -1, vHop = 0, pre = -1, tiltS = 1, prevSpeed = 0, delay = 0, follow = 9, cry = 0, side = 1, fearX = 0, fearZ = 0, stepDamp = 0, look = 0, gait = 0, prevYaw = a.yaw, chirp = -1, said = false, foot = 0, noise = null;
    const gh = makeGhost(), W = { call: 0, stretch: 0, growl: 0, strut: 0, dig: 0, coil: 0 }, kid = { x: 0, z: 0, r: 3 }, ch = { x: 0, z: 0, mate: null, lead: true, dir: 1 }; let wag = 0, tuneN = 'trill';
    legs.onStep = (l) => { crouch.v -= 0.1 + a.speed * 0.06; if (a.speed > 2.2 && t3.copy(l.pos).distanceTo(ctx.camera.position) < 80) emit('step', rig.who, l.pos, false); };
    const set = (n, t) => { state = n; st = 0; T = t; said = false; };
    const calm = () => !gh.on && !dr.on && !dr.carried && (state === 'idle' || state === 'graze' || state === 'preen' || state === 'walk');
    const TRICKS = { call: 2.4, dig: 3.4, stretch: 3, strut: 3.4, sneeze: 2.2, growl: 2.8, pounce: 1.6 };
    const trick = (me, n) => {
      if (n === 'chase') { let m = null, md = 14; for (const q of runners) if (q !== me && q.rig.on && q.calm()) { const d = Math.hypot(q.a.x - a.x, q.a.z - a.z); if (d < md) { md = d; m = q; } }
        const cx = m ? (a.x + m.a.x) / 2 : 0, cz = m ? (a.z + m.a.z) / 2 : 0; let ok = !!m; for (let k = 0; k < 6 && ok; k++) ok = fair(home, cx + Math.cos(k * 1.047) * 3.6, cz + Math.sin(k * 1.047) * 3.6, 0.2);
        if (ok) { const dir = R() < 0.5 ? -1 : 1, TT = 4.6 + R() * 1.6; me.join(cx, cz, m, true, dir, TT); m.join(cx, cz, me, false, dir, TT); return true; } n = 'pounce'; }
      if (n === 'pounce' && !fair(home, a.x + Math.sin(a.yaw) * 4, a.z + Math.cos(a.yaw) * 4, 0.3)) n = 'dig';
      if (n === 'dig') foot = R() < 0.5 ? 0 : 1; if (n === 'call') tuneN = R() < 0.6 ? 'trill' : 'bark'; if (n === 'strut') side = R() < 0.5 ? -1 : 1;
      set(n, TRICKS[n] || 3); return true; };
    const next = (me) => {
      const night = ctx.U ? ctx.U.uNight.value : 0, r = R(), m = mark(), far = Math.hypot(a.x - m.x, a.z - m.z) > m.r + 1.6;
      if (state === 'rest' && night > 0.55 && r < 0.85) return set('rest', 8 + R() * 10); if (night > 0.7 && r < 0.4 && !far && id !== 0) return set('rest', 14 + R() * 14); // one keeps watch
      if (!far && night < 0.75 && R() < 0.36 * fun()) { const q = R(); return void trick(me, q < 0.15 ? 'call' : q < 0.31 ? 'chase' : q < 0.44 ? 'pounce' : q < 0.58 ? 'dig' : q < 0.72 ? 'stretch' : q < 0.87 ? 'strut' : 'sneeze'); }
      if (far || r < 0.2) { const mom = runners[0]; if (baby && mom.rig.on && !mom.gh.on && Math.hypot(mom.a.x - m.x, mom.a.z - m.z) < 9) { kid.x = mom.a.x; kid.z = mom.a.z; spot(kid, R, goal, 0.6, 1.1); } else spot(m, R, goal); return set('walk', 9); }
      if (r < 0.48) return set('graze', 5 + R() * 8); if (r < 0.62) { side = R() < 0.5 ? -1 : 1; return set('preen', 3 + R() * 2.5); } if (r < 0.68) { shake = 0; noise = 'sniff'; }
      set('idle', 3 + R() * 4); look = R() < 0.55 ? 1 : 0;
    };
    return {
      who: rig.who, id, rig, a, legs, gh, W, calm, drive: dr, mark, trick(n) { return trick(this, n); },
      join(x, z, m, lead, dir, TT) { ch.x = x; ch.z = z; ch.mate = m; ch.lead = lead; ch.dir = dir; set('chase', TT); if (lead) chirp = 0.1; },
      voice(n) { if (gh.on || dr.on || dr.carried) return false; if (state === 'walk') { cry = 1; say(rig.who, n === 'growl' ? 'chatter' : n, headPos(rig, t2)); return true; } if (!calm()) return false; tuneN = n; set('call', 2.4); return true; },
      answer(d) { if (calm() && state !== 'walk') { tuneN = 'bark'; set('call', 1.9); delay = 0; st = -d; T += d; } },
      ghost() {
        if (gh.on) return false; if (dr.k > 0) { for (let i = 0; i < 2; i++) { const q = B['neck' + (i + 1)].rotation; pit[i].x = q.x; ny[i].x = q.y; } for (let i = 0; i < 3; i++) { const q = B['tail' + (i + 1)].rotation; tP[i].x = q.x; tY[i].x = q.y; } } clearDrive(dr); keepPose(rig); was = false; // the springs go on from the pose of the fight
        Object.assign(gh, { on: true, t: 0, x: a.x, z: a.z, y: a.y + a.hop, ph: R() * TAU, dir: R() < 0.5 ? -1 : 1, flip: -1, nextFlip: 6 + R() * 8, nextCall: 9 + R() * 12, cry: 0, gig: 0, kind: R() * 3 | 0 }); gh.lift.x = a.hop; gh.lift.v = 3.4; B.neck2.scale.setScalar(1); B.head.scale.setScalar(headS); gh.sq.x = 0; gh.sq.v = gh.kind === 1 ? -9 : 7; gh.lean.x = lean.x; gh.lean.v = -5;
        set('ghost', 1e9); legs.air = false; for (const l of legs.L) l.hold = l.swing = false; a.hop = vHop = 0; a.speed = 0; shake = pre = chirp = -1; graze = preen = lie = 0; rig.startPulse(0.7, 3, 1.2); return true;
      },
      float(dt, t) { // a ghost: hangs in the air like something under water, near where it was hit
        const g = gh, tt = t + g.ph, h = home, m = mark(), p = archerPos(); g.t += dt; g.k = smooth(0.05, HIT, g.t); rig.c.setGhost?.(g.k);
        const e = smooth(0.8, 5, g.t), dm = Math.hypot(g.x - m.x, g.z - m.z); if (dm > 5 || !dry(h, g.x, g.z)) { const q = 0.5 * e * dt / (dm || 1); g.x += (m.x - g.x) * q; g.z += (m.z - g.z) * q; } // strays float home
        for (const q of runners) if (q !== this && q.gh.on && q.rig.on) { const dx = g.x - q.gh.x, dz = g.z - q.gh.z, d = Math.hypot(dx, dz) || 1; if (d < 3.4) { const w = 0.35 * e * dt * (3.4 - d) / d; g.x += dx * w; g.z += dz * w; } }
        a.x = g.x + e * (1.5 * Math.sin(tt * 0.24) + 0.5 * Math.sin(tt * 0.53 + 1)); a.z = g.z + e * (1.1 * Math.cos(tt * 0.21) + 0.4 * Math.sin(tt * 0.47));
        for (const q of h.posts) if (q.hard) { const dx = a.x - q.x, dz = a.z - q.z, d = Math.hypot(dx, dz) || 1, r0 = q.hard + 1.2 * s; if (d < r0) { a.x += dx / d * (r0 - d); a.z += dz / d * (r0 - d); } }
        let gy = groundY(a.x, a.z) ?? a.y; if (h.lake && gy < LAKE.y) gy = LAKE.y; a.y = damp(a.y, gy, 2.5, dt); if (a.y < gy) a.y = damp(a.y, gy, 6, dt);
        spring(g.lift, (0.68 + 0.13 * Math.sin(tt * 0.95)) , 3.4, 0.42, dt); spring(g.sq, 0, 13, 0.28, dt); spring(g.lean, 0, 5, 0.4, dt); g.gig = damp(g.gig, 0, 1.1, dt); g.cry = damp(g.cry, 0, 1.2, dt);
        const ba = Math.atan2(p.x - a.x, p.z - a.z); a.yawRate = damp(a.yawRate, clamp(wrap(ba + g.dir * (1.25 + 0.5 * Math.sin(tt * 0.19)) - a.yaw) * 0.45, -0.5, 0.5) * e, 2, dt); a.yaw += a.yawRate * dt;
        if (g.flip >= 0) { g.flip += dt / 3.6; if (g.flip >= 1) g.flip = -1; } else if ((g.nextFlip -= dt) < 0) { g.nextFlip = 11 + R() * 14; g.flip = 0; }
        const u0 = clamp(g.t / 0.95, 0, 1), turn0 = TAU * u0 * u0 * (3 - 2 * u0), spinY = g.kind === 0 ? turn0 * g.dir : 0, flipX = (g.flip >= 0 ? TAU * smooth(0, 1, g.flip) * (g.dir > 0 ? 1 : -1) : 0) - (g.kind === 2 ? turn0 : 0), hopY = g.kind === 2 ? 0.7 * Math.sin(Math.PI * u0) : 0;
        const root = rig.c.root, q = clamp(0.1 * g.sq.x, -0.35, 0.35), jig = Math.sin(t * 19) * g.gig, cH = hipH * s, y = a.y + Math.max(0, g.lift.x) + hopY + cH + jig * 0.03;
        root.scale.set(s * (1 - q * 0.6), s * (1 + q), s * (1 - q * 0.6)); root.rotation.set(flipX + g.k * (0.1 * Math.sin(tt * 0.6) - 0.06) + g.lean.x * 0.25, a.yaw + spinY, g.k * 0.11 * Math.sin(tt * 0.5 + 1), 'YXZ'); q3.setFromEuler(root.rotation); t2.set(0, cH * (1 + q), 0).applyQuaternion(q3); root.position.set(a.x - t2.x, y - t2.y, a.z - t2.z);
        const sk = 1 - Math.exp(-(9 + 20 * smooth(0.4, 1.2, g.t)) * dt); B.hips.position.lerp(rig.rp.hips, sk); rig.soft('hips', 0.04 * Math.sin(tt * 1.1), 0.05 * Math.sin(tt * 0.9), 0, sk); rig.soft('spine1', 0.05 * Math.sin(tt * 1.1 - 0.5), 0.06 * Math.sin(tt * 0.9 - 0.5), 0, sk); rig.soft('spine2', 0.05 * Math.sin(tt * 1.1 - 0.9), 0.06 * Math.sin(tt * 0.9 - 0.9), 0, sk); rig.soft('chest', jig * 0.05, 0.05 * Math.sin(tt * 0.9 - 1.3), 0, sk); rig.breathe(0.03 * Math.sin(tt * 1.2));
        lookAngles(rig, a.yaw, p, LA); const upset = g.flip >= 0 || g.t < 1 ? 0.2 : 1; spring(ny[0], clamp(LA.y, -1.9, 1.9) * 0.36 * upset + 0.08 * Math.sin(tt * 0.8), 3.4, 0.6, dt); spring(ny[1], clamp(LA.y, -1.9, 1.9) * 0.36 * upset + 0.08 * Math.sin(tt * 0.8 - 0.8), 3, 0.6, dt); spring(pit[0], -0.14 + 0.1 * Math.sin(tt * 0.7), 4, 0.6, dt); spring(pit[1], 0.02 + 0.1 * Math.sin(tt * 0.7 - 0.9), 4, 0.6, dt);
        spring(hY, clamp(LA.y, -1.9, 1.9) * 0.28 * upset, 4, 0.6, dt); spring(hP, clamp(LA.p, -0.5, 0.5) * upset - g.cry * 0.35, 4, 0.6, dt); spring(hR, 0.22 * Math.sin(tt * 0.45) + jig * 0.2, 6, 0.6, dt);
        rig.rot('neck1', pit[0].x, ny[0].x, 0); rig.rot('neck2', pit[1].x, ny[1].x, 0); rig.rot('head', clamp(hP.x - pit[0].x - pit[1].x, -1.2, 1.2), hY.x, hR.x); spring(jaw, 0.04 + g.cry * 0.55 + Math.abs(jig) * 0.35, 18, 0.7, dt); rig.rot('jaw', Math.max(0, jaw.x));
        for (let i = 0; i < 3; i++) { spring(tY[i], Math.sin(tt * 1.15 - i * 0.95) * (0.16 + 0.09 * i), 4, 0.45, dt); spring(tP[i], 0.1 + Math.sin(tt * 0.8 - i * 0.9) * 0.13, 4, 0.45, dt); rig.rot('tail' + (i + 1), tP[i].x, tY[i].x, 0); }
        dangle(rig, legs, tt, dt, 0.42, 0.5, 0.75, 0.2); root.updateMatrixWorld(true);
        if (g.t >= 0.45 && g.t - dt < 0.45) { g.cry = 1; say(rig.who, 'wail', headPos(rig, t2)); } g.nextCall -= dt; if (g.nextCall < 0) { g.nextCall = 13 + R() * 15; g.cry = 1; if (R() < 0.6) { g.gig = 1; say(rig.who, 'giggle', headPos(rig, t2)); } else say(rig.who, 'wail', headPos(rig, t2)); }
        rig.skin(dt, R, 0.2);
      },
      reset() { clearDrive(dr); forget(rig); was = false; gh.on = false; gh.k = 0; rig.c.setGhost?.(0); rig.c.root.scale.setScalar(s); for (const n in W) W[n] = 0; wag = 0; said = false; noise = null; for (const q of [...pit, ...ny, ...tY, ...tP, hY, hP, hR, jaw, crouch, lean, roll, bodyP]) q.x = q.v = 0; gaze.set(a.x, 1, a.z); look = gait = dart.y = dart.p = dart.t = 0; legs.phase = legs.drop = 0; legs.moving = false; place(); prevYaw = a.yaw; prevSpeed = 0; state = id % 3 === 1 ? 'idle' : id === 5 ? 'preen' : 'graze'; T = 2 + R() * 6; st = graze = preen = lie = vHop = cry = 0; shake = pre = chirp = -1; delay = 0; follow = 9; goal.set(a.x, 0, a.z); rig.pulseT = -1; rig.glowBoost = 0; }, get state() { return state; }, get lookT() { return follow; }, force(n, t, x, z) { if (n === 'ghost') { this.ghost(); return; } if (n === 'chase') { trick(this, n); return; } if (n === 'growl') { fearX = goal.x + 5; fearZ = goal.z; } foot = 0; set(n, t || TRICKS[n] || 8); if (x !== undefined) goal.set(x, 0, z); if (n === 'preen') side = 1; },
      growl(p, d) { if (gh.on || dr.on || dr.carried || state === 'startle' || state === 'flee') return; fearX = p.x; fearZ = p.z; delay = d; set('growl', 2.8 + d); },
      startle(p, d) { if (gh.on || dr.on || dr.carried || state === 'startle' || (state === 'flee' && st < 0.6)) return; fearX = p.x; fearZ = p.z; world.spot.copy(p); gaze.copy(p); delay = d; pre = -1; set('startle', d + 0.62); shake = -1; },
      glance(d) { if (gh.on || dr.on || dr.carried) return; delay = d; follow = 0; if (state === 'graze' || state === 'preen') set('idle', 1.8 + R() * 1.6); look = 1; },
      touch() { if (gh.on || dr.on || dr.carried) return; rig.startPulse(0.85, 2, 1); tiltS = R() < 0.5 ? -1 : 1; chirp = 0.35; set('curious', 7); const q = archerPos(), dx = q.x - a.x, dz = q.z - a.z, d = Math.hypot(dx, dz) || 1, go = clamp(d - 9, 0, 5); goal.set(a.x + dx / d * go, 0, a.z + dz / d * go); if (d > 80) goal.set(a.x, 0, a.z); crouch.v -= 0.5; },
      step(dt, t) {
        if (gh.on) { this.float(dt, t); return; }
        if (dr.carried) { if (state !== 'idle') set('idle', 2); was = true; legs.air = false; a.hop = vHop = 0; graze = preen = lie = 0; shake = pre = chirp = -1; for (const n in W) W[n] = 0; prevSpeed = 0; hang(rig, legs, dr, dt, t); return; }
        const on = dr.on; if (on && !was) { set('idle', 1); look = 0; shake = pre = chirp = -1; noise = null; } else if (!on && was) { set('idle', 1.2 + R() * 1.6); look = 1; delay = 0; } was = on;
        st += dt; T -= dt; delay -= dt; follow += dt; const I = home.I;
        // ---- brain: pick speed and heading
        let vT = 0, dirX = Math.sin(a.yaw), dirZ = Math.cos(a.yaw), turn = 0, acc = 2.4, maxTurn = 2.6, steer = false; if (on) { vT = clamp(dr.v, -1, 12); turn = clamp(dr.turn, -6.5, 6.5); acc = 14; }
        if (state === 'walk' || state === 'curious') { const dx = goal.x - a.x, dz = goal.z - a.z, d = Math.hypot(dx, dz); if (d > 0.7 && (state !== 'curious' || st > 1.1)) { dirX = dx / d; dirZ = dz / d; vT = (state === 'curious' ? 0.95 : d > 7 ? 2.6 : 1.25) * smooth(0, 1.6, d) + 0.25; steer = true; } else if (state === 'walk') T = -1; }
        else if (state === 'startle') { if (delay < 0 && pre < 0) { pre = 0; crouch.v -= 1.9 * s; } if (pre >= 0) { pre += dt; if (pre > 0.1 && !legs.air && vHop === 0) { vHop = 2.3 + R() * 0.6; legs.air = true; a.hop = 0.001; if (R() < 0.6) chirp = 0; } } if (pre > 0.1) { dirX = a.x - fearX; dirZ = a.z - fearZ; vT = 5; acc = 12; maxTurn = 6.5; steer = true; } }
        else if (state === 'flee') { dirX = a.x - fearX + (HR() - 0.5) * 0.4; dirZ = a.z - fearZ; vT = (baby ? 5.2 : 7.6 - id * 0.22) * smooth(-0.1, 0.5, T); acc = 13; maxTurn = 4.6; steer = true; }
        else if (state === 'lookback') { const w = wrap(Math.atan2(fearX - a.x, fearZ - a.z) - a.yaw); if (st > 0.2 && Math.abs(w) > 0.7) turn = Math.sign(w) * 2.4; acc = 9; }
        else if (state === 'growl') { const w = wrap(Math.atan2(fearX - a.x, fearZ - a.z) - a.yaw); if (delay < 0 && Math.abs(w) > 0.35 && st < 1.4) turn = Math.sign(w) * 2.6; acc = 9; if (!said && delay < 0 && st > 0.3) { said = true; say(rig.who, 'growl', headPos(rig, t2)); } }
        else if (state === 'chase') { const m = ch.mate, th = Math.atan2(a.z - ch.z, a.x - ch.x) + ch.dir * 0.75, gx = ch.x + Math.cos(th) * 3.1 - a.x, gz = ch.z + Math.sin(th) * 3.1 - a.z, d = Math.hypot(gx, gz) || 1, dm = m ? Math.hypot(m.a.x - a.x, m.a.z - a.z) : 9; dirX = gx / d; dirZ = gz / d; vT = (baby ? 3.7 : 4.4) * smooth(0, 0.5, T) * (ch.lead ? 1 : smooth(1, 3.4, dm) * 0.35 + 0.75); acc = 9; maxTurn = 4.4; steer = true; if (!said && st > 1.3 && !ch.lead) { said = true; cry = 1; chat(rig.who, 'chatter', headPos(rig, t2)); } if (m && m.state !== 'chase' && T > 0.6) T = 0.6; }
        else if (state === 'pounce') { if (!said && st > 0.55) { said = true; vHop = 3.6 + R() * 0.5; legs.air = true; a.hop = 0.001; crouch.v -= 0.6; a.speed = 3.2; cry = 1; if (R() < 0.6) chat(rig.who, 'bark', headPos(rig, t2)); } if (legs.air) { vT = 4.2; acc = 14; } else if (said && st > 1) { vT = 0; acc = 9; } }
        else if (state === 'strut') { vT = fair(home, a.x + dirX * 2.5, a.z + dirZ * 2.5, 0.3) ? 0.75 : 0; turn = side * 0.35; if (!said && st > 0.5) { said = true; chat(rig.who, 'chatter', headPos(rig, t2)); } }
        else if (state === 'call') { if (!said && st > 0.4) { said = true; const ans = T > 1.6 && st < 1; say(rig.who, tuneN, headPos(rig, t2)); if (ans && tuneN !== 'chatter') { let b = null, bd = 20; for (const q of runners) if (q !== this && q.rig.on && q.calm()) { const d = Math.hypot(q.a.x - a.x, q.a.z - a.z); if (d < bd) { bd = d; b = q; } } if (b && R() < 0.6) b.answer(0.9 + R() * 0.5); } } }
        else if (state === 'sneeze') { if (!said && st > 0.8) { said = true; crouch.v -= 1; cry = 0.9; chat(rig.who, 'sniff', headPos(rig, t2)); } if (st > 1.15 && shake < 0 && st < 1.3) shake = 0; }
        if (steer) { // soft avoidance: rim, posts, station, neighbours
          let l = Math.hypot(dirX, dirZ) || 1; dirX /= l; dirZ /= l; const e = edgeT(I, a.x + dirX * 2.5, a.z + dirZ * 2.5), k = smooth(0.62, 0.86, e) * 3, ox = a.x - home.cx, oz = a.z - home.cz, cl = Math.hypot(ox, oz) || 1, tx = -oz / cl, tz = ox / cl, sg = tx * Math.sin(a.yaw) + tz * Math.cos(a.yaw) >= 0 ? 1 : -1; // run along the rim, not into it
          dirX += (-ox / cl + tx * sg * 0.9) * k; dirZ += (-oz / cl + tz * sg * 0.9) * k;
          { const lx = home.px - a.x, lz = home.pz - a.z, ld = Math.hypot(lx, lz) || 1, w = smooth(home.reach * 0.6, home.reach, ld) * 2.2; dirX += lx / ld * w; dirZ += lz / ld * w + smooth(10, 5, front(home, a.z)) * 3 * home.f; } // stays in view, in front of the archer
          for (const p of home.posts) { const dx = a.x - p.x, dz = a.z - p.z, d = Math.hypot(dx, dz) || 1, w = smooth(p.r + 3.2, p.r, d) * 2.4; dirX += dx / d * w; dirZ += dz / d * w; }
          for (const q of runners) if (q !== this && q.rig.on && !q.gh.on && !(state === 'chase' && q === ch.mate)) { const dx = a.x - q.a.x, dz = a.z - q.a.z, d = Math.hypot(dx, dz) || 1, w = smooth(2.6, 0.8, d) * 1.5; dirX += dx / d * w; dirZ += dz / d * w; if (state === 'flee' && d < 9) { dirX += Math.sin(q.a.yaw) * 0.12; dirZ += Math.cos(q.a.yaw) * 0.12; } }
          for (const q of beasts) if (q.rig.on && !q.gh.on && !q.held) { const dx = a.x - q.o.a.x, dz = a.z - q.o.a.z, d = Math.hypot(dx, dz) || 1, r = q.body + 0.75 * s, w = smooth(r + 2.4, r, d) * 2; dirX += dx / d * w; dirZ += dz / d * w; }
          for (let i = 0; i < world.arena.length; i++) { const q = world.arena[i], dx = a.x - q.x, dz = a.z - q.z, d = Math.hypot(dx, dz) || 1, w = smooth(11, 7.5, d) * 3; dirX += dx / d * w; dirZ += dz / d * w; } // nobody runs into a fight
          const w = wrap(Math.atan2(dirX, dirZ) - a.yaw); turn = clamp(w * 5, -maxTurn, maxTurn); vT *= Math.max(state === 'flee' || state === 'startle' ? 0.35 : 0.12, smooth(2.1, 0.4, Math.abs(w)));
        }
        if (T < 0 && !on) { if (state === 'startle') set('flee', 1.15 + R() * 0.8); else if (state === 'flee') set('lookback', 2.6 + R() * 2); else if (state === 'lookback') { if (R() < 0.6) shake = 0; look = 1; set('idle', 1 + R() * 1.5); } else if (state === 'chase' || state === 'pounce') { look = 1; if (R() < 0.5) shake = 0; set('idle', 2 + R() * 2.5); } else next(this); }
        a.yawRate = damp(a.yawRate, turn, state === 'flee' ? 11 : 7, dt); a.yaw += a.yawRate * dt;
        a.speed += clamp(vT - a.speed, -acc * dt, acc * dt); if (Math.abs(a.speed) < 0.03 && !vT) a.speed = 0;
        let nx = a.x + Math.sin(a.yaw) * a.speed * dt, nz = a.z + Math.cos(a.yaw) * a.speed * dt; if (on) { nx += dr.sx * dt; nz += dr.sz * dt; }
        for (const q of runners) if (q !== this && q.rig.on && !q.gh.on && q.a.speed <= a.speed) { const dx = nx - q.a.x, dz = nz - q.a.z, d = Math.hypot(dx, dz), m = 0.75 * (s + q.rig.s); if (d < m && d > 0.001) { nx += dx / d * (m - d) * Math.min(1, 6 * dt); nz += dz / d * (m - d) * Math.min(1, 6 * dt); } }
        for (const p of home.posts) if (p.hard) { const dx = nx - p.x, dz = nz - p.z, d = Math.hypot(dx, dz) || 1, r0 = p.hard + 0.35 * s; if (d < r0) { nx += dx / d * Math.min(r0 - d, 5 * dt); nz += dz / d * Math.min(r0 - d, 5 * dt); } } // never inside a trunk or a post
        if (dry(home, nx, nz)) { a.x = nx; a.z = nz; } else { a.speed *= Math.exp(-8 * dt); if (!on) a.yaw += wrap(Math.atan2(home.px - a.x, home.pz - a.z) - a.yaw) * Math.min(1, 4 * dt); }
        // ---- hop (startle): crouch, leave the ground, land with give
        if (legs.air) { a.hop += vHop * dt; vHop -= 9.8 * dt; if (a.hop <= 0 && vHop < 0) { a.hop = 0; crouch.v -= Math.min(1.5, -vHop * 0.55); vHop = 0; legs.air = false; for (const l of legs.L) { l.lift = 0; l.to.y = 0; } legs.phase = legs.duty + 0.01; if (a.speed > 2) emit('step', rig.who, legs.L[0].pos, false); } }
        const gY = groundY(a.x, a.z) ?? a.y; a.y = damp(a.y, legs.air ? gY : Math.min(gY, legs.meanY() + 0.02), 16, dt); const went = legs.moving; legs.update(dt, a); if (went !== legs.moving && !legs.air) crouch.v -= went ? 0.5 : 0.35; // a dip into the first step, a give after the last
        for (let i = 0; i < 2; i++) { const l = legs.L[i], on = state === 'dig' && i === foot && st > 0.45 && T > 0.5 && a.speed < 0.2; l.hold = on || l.driven; if (on) { const w = (st - 0.45) * 7.2; l.hzo = (0.04 + 0.2 * Math.cos(w)) * s; l.hy = (0.05 + 0.15 * Math.max(0, Math.sin(w))) * s; l.hp = 0.5 + 0.55 * Math.cos(w + 2); const c0 = Math.floor((w - 7.2 * dt) / TAU), c1 = Math.floor(w / TAU); if (c1 > c0 && c1 % 2 === 1) { noise = null; t2.copy(l.pos); if (c1 === 1) chat(rig.who, 'sniff', headPos(rig, t3)); const p = pay[payI = (payI + 1) % 24]; p.who = rig.who; p.kind = 'runner'; p.call = 'dig'; p.pos.copy(t2); p.big = p.water = false; ctx.bus.emit('dinocall', p); } } } // 'dig' = one scrape, for the dust
        if (noise && shake > 0.1) { chat(rig.who, noise, headPos(rig, t2)); noise = null; }
        // ---- weights
        const ease = (n, on, up, dn) => { W[n] = damp(W[n], on ? 1 : 0, on ? up : dn, dt); }; ease('call', state === 'call' && st > 0 && T > 0.5, 8, 5); ease('stretch', state === 'stretch' && T > 0.8, 3.2, 4.5); ease('growl', state === 'growl' && delay < 0 && T > 0.4, 6, 4); ease('strut', state === 'strut' && T > 0.4, 5, 4); ease('dig', state === 'dig' && T > 0.4, 5, 5); ease('coil', state === 'pounce' && !said, 7, 12);
        const wgl = W.coil * Math.sin(st * 21), inh = state === 'sneeze' ? hump(0.1, 0.65, 0.74, 0.84, st) : 0, snz = state === 'sneeze' ? hump(0.74, 0.84, 0.95, 1.3, st) : 0; wag += dt * 13 * W.strut; const wagS = Math.sin(wag) * W.strut;
        const run = smooth(1.8, 5.5, a.speed / Math.sqrt(s)), mv = smooth(0.1, 0.9, Math.abs(a.speed)); gait = damp(gait, mv, 8, dt);
        const pause = state === 'graze' && Math.sin(st * 0.9 + id) > 0.86 ? 0.55 : 1; graze = damp(graze, state === 'graze' && a.speed < 0.3 ? pause : state === 'dig' ? 0.42 : 0, state === 'startle' ? 14 : on ? 9 : 3.4, dt); preen = damp(preen, state === 'preen' ? 1 : 0, on ? 9 : 4, dt); lie = damp(lie, state === 'rest' ? 1 : 0, state === 'startle' ? 12 : on ? 8 : 1.7, dt);
        const ac = (a.speed - prevSpeed) / Math.max(dt, 1e-4); prevSpeed = a.speed; spring(lean, clamp(ac * 0.022, -0.3, 0.26), 9, 0.7, dt); spring(crouch, 0, 13, 0.42, dt); spring(roll, clamp(-a.yawRate * a.speed * 0.022, -0.34, 0.34), 8, 0.75, dt);
        const f = legs.phase, mid = legs.duty / 2, bob = Math.cos((f - mid) * 2 * TAU) * lerp(0.016, -0.05, run) * gait, sw = Math.cos((f - mid) * TAU) * gait * (1 - 0.6 * run), breath = Math.sin(t * (2.1 + run * 5) + id * 1.7) * (1 + run);
        if (shake >= 0) { shake += dt / 0.9; if (shake > 1) shake = -1; } const sh = shake >= 0 ? Math.sin(shake * 46) * Math.sin(shake * Math.PI) : 0;
        // ---- body
        const slope = (() => { const e = 0.5, y1 = groundY(a.x + Math.sin(a.yaw) * e, a.z + Math.cos(a.yaw) * e) ?? a.y, y0 = groundY(a.x - Math.sin(a.yaw) * e, a.z - Math.cos(a.yaw) * e) ?? a.y; return -Math.atan2(y1 - y0, 2 * e); })();
        base.fill(0); base[0] = 0; const alert = (state === 'lookback' || state === 'curious' || (state === 'idle' && look)) ? 1 : 0;
        spring(bodyP, slope * 0.45 + 0.13 * run + (alert ? -0.1 : 0) - lie * 0.04 + W.stretch * 0.5 + W.growl * 0.14 + W.coil * 0.16 - W.call * 0.16 - W.strut * 0.14 - inh * 0.12 + snz * 0.18 - (legs.air && state === 'pounce' ? clamp(vHop * 0.09, -0.3, 0.3) : 0), 7, 0.75, dt); base[0] = bodyP.x + lean.x;
        const low = -legs.drop - 0.035 * hipH - run * 0.05 * hipH - lie * 0.6 * hipH - graze * 0.2 * hipH - W.stretch * 0.2 * hipH - W.growl * 0.13 * hipH - W.coil * 0.24 * hipH + Math.abs(wagS) * 0.02 * hipH + crouch.x * 0.6 / s + bob * hipH, root = rig.c.root;
        root.position.set(a.x, a.y + a.hop, a.z); root.rotation.set(0, a.yaw, 0);
        B.hips.position.set(rig.rp.hips.x + sw * 0.035 + sh * 0.012 + wgl * 0.05 + W.dig * (foot ? 0.055 : -0.055), rig.rp.hips.y + low, rig.rp.hips.z);
        const kG = graze > 0.01 ? rig.reach(base, GR, 0.05 - low - a.hop + Math.max(0, -slope) * 0.0) : 0, nib = graze * Math.max(0, Math.sin(t * 5.2 + id)) * 0.5 * (Math.sin(t * 1.1 + id * 2) > -0.3 ? 1 : 0), kg = kG * graze;
        const hp = base[0] + GR[0] * kg; rig.rot('hips', hp, sw * 0.07 + sh * 0.05 + wgl * 0.07 + wagS * 0.12, roll.x + sw * 0.035 + sh * 0.12); rig.rot('spine1', GR[1] * kg + bob * 0.4, -sw * 0.05, -sh * 0.06); rig.rot('spine2', GR[2] * kg, -sw * 0.04 + ny[0].x * 0.08, sh * 0.1); rig.rot('chest', GR[3] * kg, ny[0].x * 0.12, -sh * 0.12);
        rig.breathe(0.014 * breath);
        // ---- attention: bird-like darts, but smooth pursuit while an arrow is in the air
        let has = false, tight = false; if (on) { if (dr.gaze > 0.01) { gaze.copy(dr.look); has = tight = true; } } else if (delay < 0) { if (world.arrowOn && follow < 6) { gaze.copy(world.arrow); has = tight = true; } else if (state === 'startle' || state === 'lookback' || state === 'growl') { t2.set(fearX, a.y + 1.2, fearZ); gaze.copy(t2); has = state !== 'startle' || pre > 0; } else if (world.riding && a.speed < 2) { gaze.copy(ctx.camera.position); has = tight = true; } else if (state === 'curious' || (state === 'idle' && look) || state === 'strut') { gaze.copy(home.id === (ctx.station | 0) ? archerPos() : world.view); has = true; } }
        dart.t -= dt; if (tight || dart.t < 0) { if (has) { lookAngles(rig, a.yaw, gaze, LA); const m = state === 'startle' ? 1 : 1; dart.y = clamp(LA.y, -2.2, 2.2) * m; dart.p = clamp(LA.p, -0.9, 0.6); if (!tight) { dart.y += (R() - 0.5) * 0.22; dart.t = 0.35 + R() * 0.7; } } else { dart.t = 0.5 + R() * 1.5; dart.y = (R() - 0.5) * (state === 'idle' ? 1.9 : 0.5) * (1 - run); dart.p = (R() - 0.45) * 0.35; } }
        const seeW = (1 - graze * 0.9) * (1 - preen) * (on ? dr.gaze : state === 'flee' || state === 'chase' ? 0.12 : 1) * (1 - lie * 0.5) * (1 - 0.6 * W.call) * (1 - 0.8 * W.stretch), gy = dart.y * seeW + a.yawRate * 0.1 + preen * side * 2.75, throat = W.call * Math.max(0, Math.sin((st - 0.4) * 15)) * (st > 0.4 ? 1 : 0), gp = lerp(dart.p * seeW, 0.75, preen) - W.call * (0.62 - throat * 0.14) - W.stretch * 0.35 + W.growl * 0.12 - inh * 0.6 + snz * 1.05 - W.strut * 0.12;
        const thrust = Math.sin(f * 2 * TAU + 0.9) * gait * (1 - run) * 0.13, wn = tight ? 11 : 13; // walking head-bob
        spring(pit[0], GR[4] * kg + nib * 0.1 + 0.42 * run + lie * 0.5 + (alert ? -0.16 : 0) + thrust + preen * 0.25 - lean.x * 0.6 - W.call * 0.34 + W.stretch * 0.1 + W.growl * 0.5 + W.coil * 0.35 - W.strut * (0.26 + 0.1 * wagS) - inh * 0.35 + snz * 0.6, 12, 0.7, dt); spring(pit[1], GR[5] * kg + 0.16 * run + lie * 0.15 - thrust * 1.5 + (alert ? -0.08 : 0) + preen * 0.45 - W.call * (0.2 - throat * 0.12) + W.stretch * 0.2 + W.growl * 0.22 + W.coil * 0.1 + snz * 0.3, 13, 0.62, dt);
        spring(ny[0], gy * 0.36, wn, 0.72, dt); spring(ny[1], gy * 0.36, wn, 0.66, dt); rig.rot('neck1', pit[0].x, ny[0].x, -ny[0].x * 0.15); rig.rot('neck2', pit[1].x, ny[1].x, sh * 0.16); const nk = B.neck2; if (nk) { const w = 1 + throat * 0.16 + inh * 0.1; nk.scale.setScalar(w); B.head.scale.setScalar(headS / w); }
        const sum = hp + (GR[1] + GR[2] + GR[3]) * kg + pit[0].x + pit[1].x, tl = state === 'curious' ? tiltS * 0.52 * (Math.sin(st * 1.7) > -0.2 ? 1 : -0.8) * smooth(0.15, 0.4, st) : state === 'lookback' && st > 1 ? 0.3 * Math.sin(st * 2.2 + id) : 0;
        spring(hY, gy - ny[0].x - ny[1].x + preen * Math.sin(t * 13) * 0.1, 15, 0.7, dt); spring(hP, lerp(gp - roll.x * 0, 1.05 + nib * 0.28, graze) + lie * 0.12, 15, 0.7, dt); spring(hR, tl + sh * 0.35 - (roll.x + sw * 0.035) * 0.8, 13, 0.6, dt);
        rig.rot('head', clamp(hP.x - sum, -1.5, 1.4), clamp(hY.x, -1.1, 1.1), hR.x);
        if (chirp >= 0) { chirp -= dt; if (chirp < 0) { cry = 1; emit('chirp', rig.who, headPos(rig, t2)); } } cry = damp(cry, 0, 5, dt);
        spring(jaw, 0.01 + cry * 0.55 + nib * 0.35 + throat * 0.5 + W.call * 0.1 + W.growl * (0.24 + 0.05 * Math.sin(t * 38)) + W.stretch * 0.5 * hump(0.9, 1.4, 2, 2.4, st) + preen * Math.max(0, Math.sin(t * 13)) * 0.16 + run * 0.1 * (0.5 + 0.5 * breath / 2), 24, 0.7, dt); rig.rot('jaw', Math.max(0, jaw.x));
        // ---- tail: counterweight. Rises when the body tips, whips against turns, waves down its length
        for (let i = 0; i < 3; i++) { const w = 11 - i * 2.2; spring(tY[i], -a.yawRate * (0.09 + 0.05 * i) - sw * (0.09 + 0.04 * i) + Math.sin(t * 1.3 + id - i * 0.8) * 0.05 * (1 + (state === 'curious' ? 2.6 : 0)) + sh * 0.2 + wagS * (0.34 + 0.06 * i) + wgl * 0.14, w * (1 + W.strut), 0.42, dt); spring(tP[i], (i ? 0 : -hp * 0.72 - run * 0.02) - bob * (1.2 + i) + crouch.v * 0.05 - lie * (i ? 0.03 : 0.2) + (alert && !i ? 0.12 : 0) + W.stretch * (i ? 0.1 : 0.4) + W.growl * (i ? -0.02 : 0.16) + W.strut * (i ? 0.12 : 0.3) + W.call * (i ? 0 : -0.05) + Math.sin(t * 0.9 + id - i) * 0.02, w, 0.45, dt); rig.rot('tail' + (i + 1), tP[i].x, tY[i].x, 0); }
        root.updateMatrixWorld(true); legs.solve(dt, a.yaw); rig.skin(dt, R, Math.max(lie * 0.95 * (world.arrowOn || follow < 2 ? 0.4 : 1), preen * 0.6, W.stretch * 0.85, snz, W.growl * 0.35, shake >= 0 ? 0.9 : 0));
      },
    };
  };
  for (let i = 0; i < N; i++) runners.push(makeRunner(i));

  // ================================================================ THE NEW KINDS (beast-*.js)
  // World balls from live bones: hits, aim help, pictures.
  const SPH = { longneck: [['hips', 2.1], ['chest', 2.0], ['neck2', 1.2], ['neck4', 0.95], ['head', 0.95], ['tail2', 1.0]], flyer: [['chest', 1.5], ['head', 0.8], ['wingL2', 0.9], ['wingR2', 0.9]], runner: [['spine2', 0.55], ['head', 0.36], ['tail1', 0.36]] };
  const rowOf = {}; // who -> its row
  const enlist = (o, kind, i, sph, k, chest, r, body) => {
    const sp = sph.filter((q) => o.rig.B[q[0]]).map((q) => ({ b: o.rig.B[q[0]], r: q[1] * k })), heart = o.rig.B[sph[chest]?.[0]] || sp[0].b;
    const l = { who: o.who, kind, i, o, rig: o.rig, gh: o.gh, body, big: !!KINDS[kind].big, taken: 0, far: false, foe: null, held: false, flung: false, fade: false, node: o.node || o.rig.c.root, sp, chest: heart };
    l.seen = { who: o.who, kind, a: o.a, r: body, body, rig: o.rig, gh: o.gh, o }; // what others(me) hands out: r = room it takes on the ground
    l.out = { who: o.who, kind, ghost: false, pos: V(), r, big: l.big, hp: 1, max: 1 }; list.push(l); rowOf[l.who] = l; if (KINDS[kind].fresh) beasts.push(l); return l;
  };
  enlist(longneck, 'longneck', 0, SPH.longneck, 1, 1, 5, 4.5); enlist(flyer, 'flyer', 0, SPH.flyer, 1, 0, 2.2, 0);
  runners.forEach((r, i) => enlist(r, 'runner', i, SPH.runner, r.rig.s, 0, 0.9 * r.rig.s, 0.75 * r.rig.s));

  let placing = null, onSet = 0; const placed = [], seenBy = new Map(); // placing = the animal that is getting its spot right now, placed = those that have one
  const others = (me) => { // living or ghost, everybody on the ground but me. The array is reused until somebody comes or goes
    if (placing) return placed.filter((l) => l.o !== me && l.o.a).map((l) => l.seen);
    let e = seenBy.get(me); if (!e) seenBy.set(me, e = { v: -1, a: [] }); if (e.v !== onSet) { e.v = onSet; e.a.length = 0; for (const l of list) if (l.rig.on && !l.held && l.o !== me && l.o.a) e.a.push(l.seen); } return e.a;
  };
  const wades = (kind) => kind === 'spino' && home.lake; // lives in the lake, near the shore
  const inLake = (x, z) => { const d = Math.hypot(x - LAKE.x, z - LAKE.z); return d < LAKE.r - 1.5 && d > 12.5; }; // knee to hip deep, never the middle
  const good = (kind, x, z, pad) => (wades(kind) ? inLake(x, z) : fair(home, x, z, pad));
  const crowd = (l, x, z) => { let m = 9; for (const q of placed) if (q !== l && q.o.a) m = Math.min(m, Math.hypot(q.o.a.x - x, q.o.a.z - z) - q.body - l.body); return m; }; // metres of air to the nearest neighbour
  const kitSpot = (kind, R, out, pad = 0.6) => {
    const S = SPOTS[kind]?.[home.id] || [home.px, home.pz, 8], me = placing;
    for (let k = 0; k < 40; k++) { const an = R() * TAU, d = S[2] * Math.sqrt(R()) * (k < 16 ? 1 : 1 + (k - 16) * 0.05), x = S[0] + Math.cos(an) * d, z = S[1] + Math.sin(an) * d; if (good(kind, x, z, pad) && (!me || crowd(me, x, z) > 0.4)) { out.x = x; out.z = z; return out; } }
    out.x = S[0]; out.z = S[1]; return out;
  };
  const steer = (me, dir, pad = 0) => {
    const a = me.a, l0 = Math.hypot(dir.x, dir.z) || 1, body = me.body || 1; let x = dir.x / l0, z = dir.z / l0;
    if (wades(me.kind)) { const ox = a.x - LAKE.x, oz = a.z - LAKE.z, d = Math.hypot(ox, oz) || 1, w = smooth(LAKE.r - 5, LAKE.r - 2, d) * 2.5 - smooth(16, 13, d) * 2.5; x -= ox / d * w; z -= oz / d * w; } // between shore and deep water
    else {
      const e = edgeT(home.I, a.x + x * (2.5 + body), a.z + z * (2.5 + body)), k = smooth(0.62, home.rim, e) * 3, ox = a.x - home.cx, oz = a.z - home.cz, cl = Math.hypot(ox, oz) || 1, tx = -oz / cl, tz = ox / cl, sg = tx * Math.sin(a.yaw) + tz * Math.cos(a.yaw) >= 0 ? 1 : -1; x += (-ox / cl + tx * sg * 0.9) * k; z += (-oz / cl + tz * sg * 0.9) * k; // along the rim, not into it
      for (const p of home.posts) { const dx = a.x - p.x, dz = a.z - p.z, d = Math.hypot(dx, dz) || 1, r = p.r + pad, w = smooth(r + 3.2, r, d) * 2.4; x += dx / d * w; z += dz / d * w; }
    }
    const S = SPOTS[me.kind]?.[home.id]; if (S) { const dx = S[0] - a.x, dz = S[1] - a.z, d = Math.hypot(dx, dz) || 1, w = smooth(S[2] + 3, S[2] + 11, d) * 2.2; x += dx / d * w; z += dz / d * w; } // stays in its part of the picture
    z += smooth(15.5, 11.5, front(home, a.z)) * 3 * home.f;
    for (let i = 0; i < world.arena.length; i++) { const q = world.arena[i], dx = a.x - q.x, dz = a.z - q.z, d = Math.hypot(dx, dz) || 1, w = smooth(body + 11, body + 7.5, d) * 3; x += dx / d * w; z += dz / d * w; } // nobody walks into a fight
    const O = others(me); for (let i = 0; i < O.length; i++) { const q = O[i]; if (q.gh.on || (q.foe && q.foe === me.who)) continue; const dx = a.x - q.a.x, dz = a.z - q.a.z, d = Math.hypot(dx, dz) || 1, r = body + q.r, w = smooth(r + 2.6, r, d) * 2; x += dx / d * w; z += dz / d * w; }
    dir.x = x; dir.z = z; return dir;
  };
  const kit = { ctx, world, make, stream, tw, fun, emit, say, chat, home: () => home, front, dry, fair, spot: kitSpot, archerPos, others, steer };
  const broken = new Set(); // kinds that failed: never picked again
  const fail = (kind, e) => { console.error(`[skyward] dinosaur "${kind}" is left out`, e); broken.add(kind); for (const l of list) if (l.kind === kind) setOn(l, false); };
  const waiting = new Map(), RANK = ['longneck', 'flyer', 'runner']; // kinds that are not built yet; the one order of `list`, however late somebody comes
  function raise(kind) { // builds one kind; false when it breaks
    const [mod, fn] = waiting.get(kind), kids = group.children.length, n0 = streams.length; waiting.delete(kind);
    try {
      if (mod.error) throw mod.error; const made = [mod[fn](kit)].flat();
      if (!made.length) throw new Error(fn + ' made nothing');
      for (const o of made) for (const k of ['who', 'rig', 'a', 'gh', 'SPH', 'reset', 'step', 'ghost']) if (!o[k]) throw new Error(`${fn}: ${k} is missing`);
      made.forEach((o, i) => enlist(o, kind, i, o.SPH, 1, o.CHEST | 0, o.r || 2, o.body || (o.r || 2) * 0.6)); return true;
    } catch (e) { for (const c of group.children.slice(kids)) group.remove(c); streams.length = n0; fail(kind, e); return false; }
  }
  for (const [file, kinds] of BEASTS) {
    const mod = await file.catch((error) => ({ error }));
    for (const [kind, shape, fn] of kinds) { RANK.push(kind); waiting.set(kind, [mod, fn]); if (lazy) continue; if (!ready) await prepareCreatures([shape]).catch(() => {}); raise(kind); } // a shape that fails here fails again in raise, which reports it
  }

  // ================================================================ events
  const near = (r, p) => Math.hypot(r.a.x - p.x, (r.a.y - p.y) * 0.6, r.a.z - p.z);
  const order = runners.slice();
  // A noise at p: raptors within `small` metres and the others within `large` startle, up to `far` they look.
  function alarm(p, small, large, far, not) { for (const l of beasts) if (l.rig.on && !l.gh.on && l.who !== not) { const d = near(l.o, p); if (d < (l.kind === 'raptor' ? small : large)) l.o.startle?.(p, 0.05 + d * 0.014 + HR() * 0.12); else if (d < far) l.o.glance?.(0.2 + HR() * 0.4); } }
  const on = (n, f) => ctx.bus && ctx.bus.on(n, f), offA = () => { world.arrowOn = false; };
  on('release', () => { const p = archerPos(); world.arrowOn = true; world.arrowT = 0; world.arrow.copy(p); longneck.notice(0.35);
    if (home.id === (ctx.station | 0)) { for (const l of beasts) if (l.rig.on) l.o.glance?.(0.1 + near(l.o, p) * 0.006 + HR() * 0.15); order.sort((a, b) => near(a, p) - near(b, p)); order.forEach((r, i) => { if (i < 5) r.glance(0.08 + i * 0.13); }); } });
  on('arrowmove', (e) => { if (e && e.pos) { world.arrow.copy(e.pos); world.arrowT = 0; } });
  on('hit', (e) => { offA(); if (!e || !e.pos) return; world.spot.copy(e.pos); world.spotT = 0; for (const r of runners) { const d = near(r, e.pos); if (d < 45) r.startle(e.pos, 0.04 + d * 0.012 + HR() * 0.12); else if (d < 90) r.glance(0.2 + HR() * 0.4); } alarm(e.pos, 45, 30, 90);
    if (e.bull || e.score >= 10) { if (longneck.rig.on) longneck.roar(); if (isOn('flyer')) flyer.dive(); } });
  on('miss', (e) => { offA(); if (!e || !e.pos) return; world.spot.copy(e.pos); world.spotT = 0.8; if (e.surface === 'ground') for (const r of runners) { const d = near(r, e.pos); if (d < 4) r.startle(e.pos, 0.03 + HR() * 0.1); else if (d < 12) r.growl(e.pos, 0.1 + HR() * 0.3); } if (e.surface === 'ground') alarm(e.pos, 5, 5, 16); }); // admin default: a close miss makes them skip aside
  on('dinotouch', (e) => { offA(); if (!e) return; const w = String(e.who || ''); if (w === 'longneck') longneck.touch(); else if (w === 'flyer') flyer.touch(); else for (const r of runners) if (r.who === w) r.touch(); else if (e.pos && r.state !== 'startle' && near(r, e.pos) < 8) r.glance(0.2 + HR() * 0.3); for (const l of beasts) if (l.rig.on) { if (l.who === w) l.o.touch?.(); else if (e.pos && near(l.o, e.pos) < 10 + l.body) l.o.glance?.(0.2 + HR() * 0.3); } });
  on('beacon', () => { offA(); }); on('ridestart', () => { world.riding = true; if (!flyer.rig.on) { flyer.join(); setOn(rowOf.flyer, true); } flyer.ride(); for (const r of runners) r.glance(HR() * 0.6); for (const l of beasts) if (l.rig.on) l.o.glance?.(HR() * 0.6); });
  on('rideend', () => { world.riding = false; flyer.endRide(); if (flyer.rig.on && !isOn('flyer')) flyer.leave(); if (!sinceVisit) stage(true); }); // no frame since the visit = the ride was skipped, nobody saw a thing
  on('roar', (e) => { if (e && e.who === 'longneck') for (const r of runners) if (r.state === 'graze' || r.state === 'idle' || r.state === 'preen') r.glance(0.7 + HR() * 0.6); if (e && e.who === 'longneck') for (const l of beasts) if (l.rig.on && l.o.calm?.()) l.o.glance?.(0.7 + HR() * 0.6); });

  on('dinocall', (e) => { if (e && e.call === 'stomp') for (const r of runners) if (r.calm() && near(r, e.pos) < 70) { r.glance(0.15 + HR() * 0.4); } // the ground shook
    if (e && e.who === 'rex' && e.call === 'roar') { for (const r of runners) if (r.rig.on) { const d = near(r, e.pos); if (d < 16) r.startle(e.pos, 0.1 + d * 0.015 + HR() * 0.15); else if (d < 70) r.glance(0.2 + HR() * 0.5); } alarm(e.pos, 16, 0, 70, 'rex'); } }); // small ones jump, big ones look up

  // ================================================================ ghosts, prey, moving house
  let mix = [], prev = [], visits = 0, count = 0, unseen = false, sinceVisit = 0, cutNow = false; const mixes = [], camWas = V(), fr = new THREE.Frustum(), frM = new THREE.Matrix4(), ball = new THREE.Sphere();
  const isOn = (kind) => mix.includes(kind);
  const live = (l) => l.rig.on && !l.flung && (isOn(l.kind) || (l.kind === 'longneck' && !home.ln)); // from station 0 the long-neck is scenery on the other isle; a flyer that only keeps a ride company is not
  const maxOf = (l) => (l.big ? Math.max(1, Math.round(tw('bigHits', 3))) : 1);
  const scare = (d, p) => { for (const r of runners) if (r !== d && r.rig.on) { const q = near(r, p); if (q < 16) r.startle(p, 0.05 + q * 0.02 + HR() * 0.12); else if (q < 60) r.glance(0.2 + HR() * 0.4); } alarm(p, 16, 9, 60, d.who); if (d !== longneck) longneck.notice(0.4); };
  function ghost(name, pos) {
    const l = rowOf[name], d = l?.o; if (!l || !live(l) || l.held || !d.ghost()) return false; offA();
    l.rig.c.mesh.castShadow = false; l.taken = maxOf(l); if (d === longneck) headPos(d.rig, t4); else if (l.kind === 'runner') t4.set(d.a.x, d.a.y + 1, d.a.z); else if (d === flyer) t4.copy(flyer.pos); else t4.setFromMatrixPosition(l.chest.matrixWorld);
    scare(d, pos || t4.clone()); return true;
  }
  // One arrow in a living one: how many it still needs after this. 0 = the caller makes it a ghost.
  function hurt(name, pos) {
    const l = rowOf[name]; if (!l || !live(l) || l.gh.on || l.held) return 0; const left = maxOf(l) - l.taken - 1; if (left <= 0) return 0;
    l.taken++; offA(); const p = V().copy(pos || t4.setFromMatrixPosition(l.chest.matrixWorld)); l.o.hurt?.(p, left); scare(l.o, p); return left;
  }

  // ---- who is on
  const still = () => {}, room = (l) => l.i < (tierNow <= 0 ? KINDS[l.kind].n0 : KINDS[l.kind].n);
  function setOn(l, on) { if (l.flung) on = false; if (l.rig.on === on && l.node.visible === on) return; l.rig.on = l.node.visible = on; if (on) delete l.node.updateMatrixWorld; else l.node.updateMatrixWorld = still; onSet++; } // three walks hidden trees too: off means not even that
  const away = (p, r, far) => { // out of the picture, or too far to notice
    const c = ctx.camera; if (c.position.distanceTo(p) > far) return true;
    c.updateMatrixWorld(); fr.setFromProjectionMatrix(frM.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)); ball.center.copy(p); ball.radius = r; return !fr.intersectsSphere(ball);
  };
  // The two that are seen across the gap come and go only unseen. now = nobody is looking (skipped ride, camera cut, new seed)
  function stage(now) {
    const ln = rowOf.longneck, fl = rowOf.flyer, want = (!home.ln || isOn('longneck')) && !ln.flung;
    if (ln.rig.on !== want && (now || away(t4.set(longneck.a.x, longneck.a.y + 5, longneck.a.z), 13, 120))) { if (want) { longneck.reset(); ln.taken = 0; } setOn(ln, want); group.updateMatrixWorld(true); }
    if (!world.riding && fl.rig.on && !fl.foe && !isOn('flyer')) { if (now || away(flyer.pos, 7, 90)) setOn(fl, false); else flyer.leave(); }
  }
  function choose(st, visit) {
    const ok = (k) => !broken.has(k), ks = pickKinds({ seed: ctx.seed, play: ctx.mixPlay | 0, visit, station: st, count, last: prev }); if (ks.every(ok)) return ks;
    const out = ks.filter(ok), pool = Object.keys(KINDS).filter((k) => ok(k) && !out.includes(k) && (KINDS[k].only === undefined || KINDS[k].only === st)); // a broken kind's place goes to the next one
    while (out.length < ks.length && pool.length) out.push(pool.splice((visit * 3 + out.length) % pool.length, 1)[0]);
    for (const k of ['raptor', 'runner']) if (out.reduce((s, q) => s + KINDS[q].n0, 0) < MIN_PREY && pool.includes(k)) out.push(k);
    return out;
  }
  // A kind that comes late: hidden, in its place in the lists, in the detail of the moment.
  function wake(kind) {
    if (!raise(kind)) return false; const by = (p, q) => RANK.indexOf(p.kind) - RANK.indexOf(q.kind) || p.i - q.i; list.sort(by); beasts.sort(by); onSet++;
    for (const l of list) if (l.kind === kind) { setOn(l, false); const u = l.rig.c.mat?.userData; if (u?.low) u.low.value = tierNow <= 1 ? 1 : 0; } return true;
  }
  const pick = () => { let ks; do ks = choose(home.id, visits - 1); while (!ks.every((k) => !waiting.has(k) || wake(k))); return ks; }; // the mix of this landing, everybody in it built
  let resting = false; // the rest of them, one per quiet moment, once the game is on screen
  const quietly = () => { if (resting || !waiting.size) return; resting = true; const go = () => { resting = false; if (!gone && waiting.size) wake(waiting.keys().next().value); }; if (typeof requestIdleCallback === 'function') requestIdleCallback(go); else setTimeout(go, 60); };
  const moveTo = (l, x, z) => { const a = l.o.a; a.x = x; a.z = z; a.y = groundY(x, z) ?? a.y; l.o.legs?.reset(a); l.node.position.set(a.x, a.y, a.z); };
  // Back to the pose it was built in, so nothing of the visit before (a gaze reads the head bone, a cry the jaw) leaks into this one.
  const rest = (l) => { const g = l.rig; for (const n in g.B) { g.B[n].position.copy(g.rp[n]); g.B[n].quaternion.identity(); } g.breathe(0); l.gh.cry = l.gh.gig = l.gh.t = 0; Object.getPrototypeOf(l.node).updateMatrixWorld.call(l.node, true); };
  // Gives one animal its spot: clear of everybody who already has one.
  function seat(l) {
    placing = l; const rough = () => l.o.a && crowd(l, l.o.a.x, l.o.a.z) < (l.kind === 'runner' ? 0.15 : 0) && (l.kind !== 'runner' || placed.some((q) => q.kind !== 'runner' && q.o.a && Math.hypot(q.o.a.x - l.o.a.x, q.o.a.z - l.o.a.z) < q.body + l.body + 0.15)); // runners sort it out among themselves, as always
    try {
      l.taken = 0; rest(l); l.o.reset(); for (let k = 0; k < 5 && rough(); k++) l.o.reset();
      if (rough()) { const x0 = l.o.a.x, z0 = l.o.a.z; find: for (let r = 1; r < 26; r += 0.8) for (let k = 0; k < 16; k++) { const x = x0 + Math.cos(k * 0.3927 + r) * r, z = z0 + Math.sin(k * 0.3927 + r) * r; if (good(l.kind, x, z, Math.min(1, l.body * 0.5)) && crowd(l, x, z) > 0.3) { moveTo(l, x, z); break find; } } }
      placed.push(l);
    } finally { placing = null; }
  }
  // Makes the picture fit `mix`. fresh(kind) = this kind starts anew. False when somebody broke on the way.
  const SEATS = ['rex', 'spino', 'plate', 'horn', 'raptor', 'runner'];
  function cast(fresh) {
    placed.length = 0; if (rowOf.longneck.rig.on || !home.ln || isOn('longneck')) placed.push(rowOf.longneck);
    for (const l of list) if (isOn(l.kind) && !fresh(l.kind) && l.kind !== 'longneck' && l.o.a) placed.push(l);
    for (const kind of SEATS) for (const l of list) if (l.kind === kind) {
      if (!isOn(kind)) { setOn(l, false); continue; } setOn(l, room(l) || !!l.foe);
      if (fresh(kind)) try { seat(l); } catch (e) { fail(kind, e); return false; }
    }
    return true;
  }
  const note = () => { const e = { visit: visits - 1, station: home.id, kinds: mix.slice() }; if (mixes.length && mixes[mixes.length - 1].visit === e.visit) mixes.pop(); mixes.push(e); if (mixes.length > 8) mixes.shift(); };
  const settle = () => { for (let i = 0; i < 24; i++) tick(1 / 30); group.updateMatrixWorld(true); detail(); };
  // Everybody alive again, the mix of this landing on island st. Same seed, same visit: same scene. During a ride the two big ones fade back to life where they are.
  function visit(st) {
    const soft = world.riding; home = HOMES[st | 0]; if (unseen && visits) visits--; else prev = mix; // reseed() and then a landing before any frame: that landing is the first one
    for (const l of list) letGo(l); world.arena.length = 0; world.shyOn = grabs = false; unseen = false; sinceVisit = 0; count = Math.round(tw('kindsPerVisit', 6)); visits++;
    world.quiet = 0; world.nextCall = 3; if (!soft) { Object.assign(world, { t: 0, arrowOn: false, arrowT: 99, spotT: 99 }); odd = 0; for (const l of list) { l.rig.lid = 0; l.rig.blinkT = 1; } }
    do { mix = pick(); for (const go of streams) go(); if (soft) { longneck.revive(); if (flyer.rig.on) flyer.revive(); } else { longneck.reset(); longneck.rig.c.root.position.set(longneck.a.x, longneck.a.y, longneck.a.z); longneck.rig.c.root.rotation.set(0, longneck.a.yaw, 0); rest(rowOf.longneck); rest(rowOf.flyer); flyer.reset(); } } while (!cast(() => true)); // fail() takes a kind out, so this ends
    rowOf.longneck.taken = rowOf.flyer.taken = 0; const fl = rowOf.flyer; if (!soft) setOn(fl, isOn('flyer')); else if (isOn('flyer') && !fl.rig.on) { flyer.reset(); setOn(fl, true); }
    note(); stage(!soft); if (!soft) settle(); else if (!pose(() => true)) repick(); else { group.updateMatrixWorld(true); detail(); }
  }
  // A few steps for those that just got their spot: bones, prey() and the next goal are right at once, also when the ride is skipped in this very frame.
  function pose(fresh) {
    for (const l of list) if (l.rig.on && l.o.a && l.kind !== 'longneck' && fresh(l.kind)) try { for (let i = 0; i < 8; i++) l.o.step(1 / 30, world.t + i / 30); } catch (e) { fail(l.kind, e); return false; }
    return true;
  }
  // The Tweak changed or a kind broke: a new pick for this landing. Who stays is left alone, ghosts too.
  function repick() {
    const was = mix; count = Math.round(tw('kindsPerVisit', 6)); do { mix = pick(); } while (!cast((k) => !was.includes(k)));
    const fl = rowOf.flyer; if (isOn('flyer') && !was.includes('flyer') && !world.riding) { flyer.reset(); fl.taken = 0; setOn(fl, true); }
    note(); stage(!world.riding); if (!pose((k) => !was.includes(k))) return repick(); group.updateMatrixWorld(true); detail();
  }
  // Last word on room: two bodies that still meet are eased apart, never faster than a slow step.
  function part(dt) {
    for (let i = 0; i < beasts.length; i++) { const p = beasts[i]; if (!p.rig.on || p.gh.on || p.held) continue;
      for (let j = 0; j < list.length; j++) { const q = list[j]; if (q === p || !q.rig.on || q.gh.on || q.held || !q.o.a || (q.foe && q.foe === p.who) || (KINDS[q.kind].fresh && beasts.indexOf(q) < i)) continue;
        const A = p.o.a, C = q.o.a, dx = A.x - C.x, dz = A.z - C.z, d = Math.hypot(dx, dz) || 0.01, over = p.body + q.body - d; if (over <= 0) continue;
        const go = Math.min(over, 0.9 * dt), f = q.kind === 'longneck' ? 1 : q.body / (p.body + q.body); nudge(p, dx / d * go * f, dz / d * go * f); if (f < 1) nudge(q, -dx / d * go * (1 - f), -dz / d * go * (1 - f)); } }
  }
  const nudge = (l, x, z) => { const a = l.o.a; if (wades(l.kind) ? inLake(a.x + x, a.z + z) : dry(home, a.x + x, a.z + z)) { a.x += x; a.z += z; } };

  // ================================================================ hit test: world spheres from live bones
  const outOn = [], preyOn = [], hitR = { who: '', pos: V() }, A = V(), D = V();
  function hitTest(p0, p1) {
    D.subVectors(p1, p0); const L2 = D.lengthSq() || 1e-9; let best = 2; const big = tw('dinoHit', 1.3) ** 2;
    for (const l of list) { if (!live(l) || l.gh.on || l.held) continue; for (const q of l.sp) { A.setFromMatrixPosition(q.b.matrixWorld); const k = clamp(t1.subVectors(A, p0).dot(D) / L2, 0, 1); if (k < best && t1.copy(p0).addScaledVector(D, k).distanceToSquared(A) < q.r * q.r * big) { best = k; hitR.who = l.who; hitR.pos.copy(t1); } } }
    return best <= 1 ? hitR : null;
  }
  // The point of the skin closest to p, from every 4th vertex. Only for the moment of a hit.
  function skinPoint(name, p) {
    const m = rowOf[name]?.rig.c.mesh; if (!m) return null; const n = m.geometry.attributes.position.count, q = V(), c = m.worldToLocal(t4.copy(p)), out = V(); let best = 1e9;
    for (let i = 0; i < n; i += 4) { const d = m.getVertexPosition(i, q).distanceToSquared(c); if (d < best) { best = d; out.copy(q); } }
    return m.localToWorld(out);
  }
  function prey() { // what can be shot from here. The array and its objects are reused
    preyOn.length = 0; for (const l of list) { if (!live(l) || l.held || (l.kind === 'longneck' && !home.ln)) continue; const o = l.out; o.pos.setFromMatrixPosition(l.chest.matrixWorld); o.ghost = l.gh.on; o.max = maxOf(l); o.hp = o.ghost ? 0 : Math.max(1, o.max - l.taken); preyOn.push(o); }
    return preyOn;
  }
  function positions() { outOn.length = 0; for (const l of list) if (live(l) && !l.held) { l.out.pos.setFromMatrixPosition(l.sp[0].b.matrixWorld); outOn.push(l.out); } return outOn; }

  // ================================================================ fights: what the director (src/fight/) may do with the animals of a hunt landing
  let fading = 0;
  function letGo(l) { l.foe = l.seen.foe = null; l.fade = l.held = l.flung = false; if (l.o.drive) clearDrive(l.o.drive); forget(l.rig); } // a new landing: nobody is held, nobody is missing
  const setFoe = (l, q) => { l.foe = l.seen.foe = q ? q.who : null; };
  function fadeOut(dt) { fading = 0; for (const l of list) if (l.fade) { const d = l.o.drive; d.k = Math.max(0, d.k - dt / 0.4); if (d.k > 0) fading++; else { l.fade = false; if (!d.on && !d.carried) clearDrive(d); } } } // the last of the fight's pose dies down, however suddenly it ended
  const HURRY = { startle: 1, flee: 1, lookback: 1, hurt: 1, ghost: 1 };
  function fighter(l) { // made once per animal
    const o = l.o, a = o.a, P = l.rig.c.mesh?.geometry.attributes.position, p = a ? V(a.x, a.y, a.z) : o.pos; let y1 = 0, z0 = 0, z1 = 0;
    if (P) for (let i = 0; i < P.count; i++) { const y = P.getY(i), z = P.getZ(i); if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; }
    const alive = () => l.rig.on && !l.flung && !l.gh.on;
    return { who: l.who, kind: l.kind, item: l, rig: l.rig, root: l.node, drive: o.drive, body: l.body || 2, height: y1 * l.rig.s, len: (z1 - z0) * l.rig.s, scale: l.rig.s, air: !a, vel: o.vel,
      get pos() { return a ? p.set(a.x, a.y, a.z) : p; }, get yaw() { return a ? a.yaw : o.yaw; }, bone: (n, out) => out.setFromMatrixPosition((l.rig.B[n] || l.sp[0].b).matrixWorld), alive,
      free: () => alive() && live(l) && !l.foe && !l.held && !o.drive.on && !o.drive.carried && !world.riding && !HURRY[o.state] && (!o.legs || !o.legs.air) };
  }
  const ring = [], inWater = (l) => home.lake && !!l.o.a && Math.hypot(l.o.a.x - LAKE.x, l.o.a.z - LAKE.z) < LAKE.r - 0.5;
  const fightHost = {
    mode: 'hunt',
    fighters() { ring.length = 0; for (const l of list) if (l.o.drive && live(l) && !l.gh.on && (l.kind !== 'longneck' || home.ln)) ring.push(l.fighter || (l.fighter = fighter(l))); return ring; },
    may(a, b) {
      const p = a.item, q = b.item; if (world.riding) return false;
      if (!landNeck && (p.kind === 'longneck' || q.kind === 'longneck')) { const o = p.kind === 'longneck' ? q : p; if (o.kind !== 'spino' || !inWater(p) || !inWater(q)) return false; }
      return a.free() && b.free() && openPair(a, b);
    },
    mayTake(f) { // the pterosaur may have it only if enough living prey stays for the hits this landing still asks for, never fewer than 2, and grabMin were there with it
      let n = 0; for (const l of list) if (l !== f.item && live(l) && !l.gh.on && !l.held && (l.kind !== 'longneck' || home.ln)) n++;
      return n >= Math.max(2, ctx.api.hunt?.left ?? 3, (ctx.tw?.('grabMin') ?? 3) - 1);
    },
    begin(a, b) { for (const f of [a, b]) { const l = f.item; l.fade = false; clearDrive(f.drive); f.drive.on = true; l.x0 = f.pos.x; l.z0 = f.pos.z; } setFoe(a.item, b.item); setFoe(b.item, a.item); },
    end(f) { // steering goes back to the animal. Also called when somebody else has already ended it (a hit, a new landing)
      const l = f.item, d = f.drive, a = l.o.a; if (l.flung) return; setFoe(l, null); const was = d.carried; d.on = d.carried = false; d.v = d.turn = d.sx = d.sz = d.gaze = d.wriggle = 0; d.y = undefined;
      if (l.held) { l.held = false; onSet++; }
      if (was && a) { const g = groundY(d.pos.x, d.pos.z); if (g === null || Math.abs(d.pos.y - g) > 1.2 || !this.stand(d.pos.x, d.pos.z, f)) { forget(l.rig); moveTo(l, l.x0, l.z0); } } // broken off high in the air: back where it stood
      if (d.k > 0 && !l.gh.on) { l.fade = true; fading++; } else clearDrive(d);
    },
    startle(f, pos) { const o = f.item.o; if (f.drive.on) this.end(f); if (!f.alive()) return; if (o.startle) o.startle(pos, 0.05); else if (o.notice) o.notice(0.1); else o.glance?.(0.1); },
    carry(f) { f.item.held = true; onSet++; },
    gone(f) { const l = f.item; setFoe(l, null); l.held = l.fade = false; l.flung = true; setOn(l, false); clearDrive(f.drive); forget(l.rig); onSet++; }, // out of this landing. visit() brings it back
    stand(x, z, f) { const k = f.item.kind; return k === 'longneck' && !landNeck ? !!home.lake && Math.hypot(x - LAKE.x, z - LAKE.z) < LAKE.r - 1 : wades(k) ? inLake(x, z) : f.air || (fair(home, x, z, Math.min(1.2, f.body * 0.4)) && (openSky(x, z, f.body) || onWay(f, rowOf[f.item.foe]?.fighter))); },
    max: () => (tierNow >= 2 ? 2 : 1),
  };
  // The others look up when two of them fight, and once more at the end; the small ones run when the big shadow comes down.
  const watch = (e, r, run) => { if (!e?.pos || (ctx.mode && ctx.mode !== 'hunt')) return; for (const l of list) if (l.o.a && l.rig.on && !l.gh.on && !l.foe && !l.held) { const d = near(l.o, e.pos); if (d < run && l.o.startle) l.o.startle(e.pos, 0.05 + d * 0.02); else if (d < r) { if (l.o.glance) l.o.glance(0.15 + d * 0.03); else l.o.notice?.(0.4); } } };
  // Room for a fight: whoever stands too close leaves, the small ones at a run, the big ones at a walk. Looked at again and again while it lasts.
  let roomT = 0, grabs = false; on('grabstart', () => { grabs = true; }); on('grabend', () => { grabs = false; }); const spotOut = V();
  const wayOut = (l, c) => { const a = l.o.a, y0 = Math.atan2(a.x - c.x, a.z - c.z), far = 10.5 + l.body; for (let k = 0; k < 15; k++) { const y = y0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.35; spotOut.set(c.x + Math.sin(y) * far, 0, c.z + Math.cos(y) * far); if (good(l.kind, spotOut.x, spotOut.z, 0.3)) return spotOut; } return null; };
  function clearRing(c, first) {
    for (const l of list) { if (!l.o.a || !l.rig.on || l.gh.on || l.foe || l.held || (l.kind === 'longneck' && !landNeck)) continue; const a = l.o.a, d = Math.hypot(a.x - c.x, a.z - c.z), small = l.kind === 'runner' || l.kind === 'raptor';
      if (d > (small ? 8 : 9 + l.body) || HURRY[l.o.state]) continue;
      if (small && (first || d < 7)) { l.o.startle(c, first ? 0.05 + d * 0.02 : 0); continue; }
      if (!small && !first && l.o.state === 'walk' && l.out2 > world.t) continue; const p = wayOut(l, c); if (p) { l.out2 = world.t + 4; l.o.force('walk', 7, p.x, p.z); } }
  }
  const pool = [V(), V(), V(), V()];
  function arenas(dt) { // no random number, nothing at all without a fight
    const A = world.arena, had = A.length; A.length = 0; world.shyOn = false;
    for (const l of list) { if (l.held && l.o.a) { world.shyOn = true; world.shy.copy(l.o.drive.pos); } if (!l.foe || !l.o.a || A.length > 3) continue; const q = rowOf[l.foe], both = q && q.foe === l.who && !q.held && !l.held; if (both && l.who > q.who) continue; if (l.held) continue; const c = pool[A.length].set(l.o.a.x, l.o.a.y, l.o.a.z); if (both) { c.x = (c.x + q.o.a.x) / 2; c.z = (c.z + q.o.a.z) / 2; } A.push(c); }
    if (!world.shyOn && (grabs || ctx.state === 'grab') && A.length) { world.shyOn = true; world.shy.copy(A[0]); world.shy.y += 12; }
    if (!A.length) { roomT = 0; return; } if ((roomT -= dt) < 0) { roomT = 0.4; for (const c of A) clearRing(c, !had); }
  }
  on('fightstart', (e) => watch(e, 16, 0)); on('fightend', (e) => watch(e, 16, 0)); on('grab', (e) => watch(e, 45, 13));

  let odd = 0, tierNow = 2, gone = false;
  // Detail by distance: full mesh and eyes close up, light mesh further out, shadows only where the shadow map looks.
  const LODM = { longneck: [45, 60, 80, 400], flyer: [22, 32, 48, 200], runner: [9, 11, 17, 40], horn: [14, 16, 18, 120], plate: [14, 16, 18, 120], rex: [18, 21, 23, 200], spino: [18, 21, 23, 200], raptor: [8, 10, 13, 60] }; // full mesh for the hit picture, light one from the archer's place: 420K triangles is the limit at tier 2
  function detail() {
    const c = ctx.camera.position, f = ctx.focus || c;
    for (const l of list) { if (!l.rig.on) continue; const p = t1.setFromMatrixPosition(l.sp[0].b.matrixWorld), d = p.distanceTo(c), m = LODM[l.kind][tierNow] * (l.far ? 0.92 : 1.05); l.far = d > m; l.rig.c.setLight?.(l.far, d < m * (l.kind === 'runner' || l.kind === 'raptor' ? 1.5 : 1)); l.rig.c.mesh.castShadow = tierNow >= 1 && !l.gh.on && l.gh.k < 0.05 && Math.hypot(p.x - f.x, p.z - f.z) < 62; }
  }
  function setTier(t) {
    tierNow = clamp(t | 0, 0, 3); for (const l of list) if (l.kind !== 'longneck' && l.kind !== 'flyer') setOn(l, isOn(l.kind) && (room(l) || !!l.foe));
    for (const l of list) { const u = l.rig.c.mat?.userData; if (u?.low) u.low.value = t <= 1 ? 1 : 0; }
    detail();
  }
  // Somebody says something every 3 to 6 seconds, whoever is near the archer and has the time.
  const RCALL = ['trill', 'bark', 'chatter', 'trill', 'sniff'];
  const WORDS = { horn: ['snort', 'bellow', 'snort', 'stamp'], plate: ['rumble', 'swish', 'rumble', 'thump'], rex: ['growl', 'sniff', 'roar', 'yawn'], raptor: ['click', 'screech', 'chatter', 'click', 'hiss'], spino: ['hiss', 'bellow', 'snap', 'splash'] };
  function voices() {
    world.nextCall = 3.6 + HR() * 2.6; world.quiet = 0; const r = HR(), here = home.id === (ctx.station | 0), fresh = mix.filter((k) => KINDS[k].fresh);
    if (fresh.length && HR() * mix.length < fresh.length) { // a kind first, then one of it: five raptors do not drown the rest
      const k0 = HR() * fresh.length | 0; for (let i = 0; i < fresh.length; i++) { const k = fresh[(k0 + i) % fresh.length], w = WORDS[k], j0 = HR() * KINDS[k].n | 0; for (const l of beasts) if (l.kind === k && l.rig.on && !l.gh.on && (l.i >= j0 || !j0) && l.o.voice?.(w[HR() * w.length | 0])) return; } }
    if (here && ctx.station && isOn('longneck') && longneck.rig.on && r < 0.26 && longneck.voice(HR() < 0.55 ? 'song' : HR() < 0.6 ? 'snort' : 'swish')) return;
    if (r > 0.8 && isOn('flyer') && flyer.voice(HR() < 0.6 ? 'caw' : 'click')) return;
    const k0 = HR() * N | 0; for (let i = 0; i < N; i++) { const q = runners[(k0 + i) % N]; if (q.rig.on && q.voice(RCALL[HR() * 5 | 0])) return; }
    if (isOn('flyer')) flyer.voice('caw');
  }
  function tick(dt) {
    world.t += dt; world.arrowT += dt; world.spotT += dt; if (world.arrowT > 2.5) world.arrowOn = false;
    world.view.copy(ctx.camera.position); world.quiet += dt;
    if (world.quiet > world.nextCall) voices();
    if (longneck.rig.on) longneck.step(dt, world.t); if (flyer.rig.on) flyer.step(dt, world.t); odd ^= 1; const far = world.riding && Math.hypot(ctx.camera.position.x - home.px, ctx.camera.position.z - home.pz) > 130; // mid-ride, across the gap, the herd runs at half rate (never by camera alone: same seed, same scene)
    for (const r of runners) if (r.rig.on) { if (!far) r.step(dt, world.t); else if ((r.id & 1) === odd) r.step(dt * 2, world.t); }
    let bad = false; for (const l of beasts) if (l.rig.on) try { l.o.step(dt, world.t); } catch (e) { fail(l.kind, e); bad = true; } // one that breaks goes home, the game runs on
    if (bad) repick(); part(dt); arenas(dt); if (fading) fadeOut(dt);
  }
  function update(dt) {
    if (waiting.size) quietly();
    unseen = false; sinceVisit++; cutNow = camWas.distanceToSquared(ctx.camera.position) > 625; camWas.copy(ctx.camera.position); if (Math.round(tw('kindsPerVisit', 6)) !== count) repick(); stage(cutNow); // 25 m in one frame = a camera cut, not a ride
    // dt already carries slow motion; long steps are split so springs and feet stay exact
    const k = tw('dinoSpeed', 1), D2 = Math.min(dt, 0.05) * k; if (!(D2 > 1e-6)) return; const n = Math.min(5, Math.ceil(D2 / 0.034)); for (let i = 0; i < n; i++) tick(D2 / n);
    detail();
  }
  function reseed() { // same seed, same scene: everyone back to their marks
    world.riding = false; visits = 0; mix = []; prev = []; mixes.length = 0; unseen = false; order.splice(0, N, ...runners); visit(ctx.station | 0); unseen = true;
  }
  function dispose() { gone = true; ctx.scene.remove(group); for (const l of list) if (l.rig.c.mesh) { l.rig.c.mesh.geometry.dispose(); l.rig.c.mesh.skeleton && l.rig.c.mesh.skeleton.dispose(); } }
  setTier(ctx.tier ?? 2); reseed();
  return { fightHost, update, setTier, reseed, dispose, hitTest, skinPoint, positions, prey, ghost, hurt, visit, group, get mix() { return mix; }, mixes,
    _dbg: { longneck, flyer, runners, list, broken, kit, world, herd, homes: HOMES, dry, ghosts: () => list.filter((l) => l.rig.on && l.gh.on).map((l) => l.who), states: () => ({ ...Object.fromEntries(beasts.filter((l) => l.rig.on).map((l) => [l.who, l.gh.on ? 'ghost' : l.o.state])), longneck: longneck.state, flyer: flyer.gh.on ? 'ghost' : flyer.mode, runners: runners.map((r) => r.state) }) } };
}

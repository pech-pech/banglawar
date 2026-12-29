// Skyward raptors (maker R): a hunting pack of five. Quicker and slyer than the runners.
// One `pack` mind (driven by the first living raptor, the leader) picks what the pack does: idle, roam, stalk, dash, sleep.
// Each raptor has its own small state machine and joins in, a little late and in its own way. `force(name, seconds)` starts any state by hand.
// Order inside one step: pack mind -> own brain -> locomotion -> foot planner -> body and neck pose -> leg IK. A ghost only floats.
// They play at hunting: a stalk ends in a dash PAST the other animal, and nobody ever goes for the archer.
import * as THREE from '../vendor/three.module.js';
import { TAU, clamp, lerp, smooth, groundY, LAKE } from './layout.js';
import * as SHAPE from './shape-raptor.js';
import { SPOTS } from './kinds.js';
import { V, damp, wrap, hump, sp, spring, Legs, headPos, lookAngles, LA, dangle, makeGhost, HIT, t2, t3, q3 } from './dinorig.js';
import { makeDrive, clearDrive, forget, hang, keepPose } from './drive.js';

const LOOKS = SHAPE.RAPTOR_LOOKS || [{ name: 'Striped', tint: '#ffe0b8', look: {}, crest: 0 }, { name: 'Spotted', tint: '#c8e4ff', look: { stripes: 9, spots: 1 }, crest: 0 }, { name: 'Crested', tint: '#ffc4b0', look: { stripes: 40 }, crest: 1 }]; // admin default until the real looks are there
const PICK = [0, 1, 2, 0, 1], SIZE = [1.12, 1.02, 1.08, 0.95, 1.0];
const SLOT = [[0, 0], [1.9, -2.1], [-2, -2.5], [3.5, -4.3], [-3.7, -4.6]]; // [left, ahead] of the leader, by rank
const ARC = [0, 0.62, -0.66, 1.15, -1.2]; // where each one stands round the animal they stalk
const TOP = 10.4; // m/s in a dash, a runner flees at 7.6
const qS = new THREE.Quaternion();
const slew = (b, p, max) => { const w = p.angleTo(b.quaternion); if (w > max) b.quaternion.copy(qS.copy(p).slerp(b.quaternion, max / w)); p.copy(b.quaternion); }; // a neck that looks round quickly, but never in one frame

export function createRaptors(kit) {
  const { ctx, world, make, stream, emit, say, chat, fun } = kit, list = [], alive = (q) => q.rig.on && !q.gh.on;
  const busy = (q) => q.drive.on || q.drive.carried, free = (q) => alive(q) && !busy(q); // one that fights or hangs in the claws is no part of the pack just then
  const PR = stream((sd) => sd * 7 + 411), C = { x: 0, z: 0, r: 7 };
  const centre = () => { const m = SPOTS.raptor[kit.home().id]; C.x = m[0]; C.z = m[1]; C.r = m[2]; return C; };
  const good = (x, z, pad = 0.6) => Math.hypot(x - centre().x, z - C.z) < 15 && kit.fair(kit.home(), x, z, pad); // their hunting ground
  const pack = { mode: 'idle', t: 0, T: 2.4, n: 0, prey: null, fx: 0, fz: 0, near: 6, ang: 0, hd: 0, hdg: 0, hush: 0, nextHush: 2, side: 1, lead: null };
  const leader = () => { for (const q of list) if (free(q)) return q; return null; };
  const rankOf = (me) => { let n = 0; for (const q of list) { if (q === me) break; if (free(q)) n++; } return n; };
  const all = (f) => { let i = 0; for (const q of list) if (free(q)) f(q, i++); };
  const answer = (me, d, max) => { let n = 0; for (const q of list) if (q !== me && free(q) && n < max) q.reply(d + 0.24 * n++ + PR() * 0.12); }; // clicks come back one after the other

  function plan(mode, me) { // the pack changes its mind
    pack.mode = mode; pack.t = 0; pack.lead = me; const a = me.a;
    if (mode === 'stalk') { // somebody else's animal close by, else a rustle in the grass
      let best = null, bd = 24; for (const q of kit.others(me)) { if (list.includes(q) || !q.a || (q.gh && q.gh.on) || Math.abs(q.a.y - a.y) > 4 || !good(q.a.x, q.a.z, -0.5)) continue; const d = Math.hypot(q.a.x - a.x, q.a.z - a.z); if (d > 6 && d < bd) { bd = d; best = q; } }
      pack.prey = best; if (best) { pack.fx = best.a.x; pack.fz = best.a.z; } else { let ok = false; for (let k = 0; k < 14 && !ok; k++) { const an = PR() * TAU, d = 9 + PR() * 5; pack.fx = a.x + Math.cos(an) * d; pack.fz = a.z + Math.sin(an) * d; ok = good(pack.fx, pack.fz); } if (!ok) return plan('roam', me); }
      pack.T = 6.5 + PR() * 3; pack.near = Math.hypot(a.x - pack.fx, a.z - pack.fz); pack.ang = Math.atan2(a.x - pack.fx, a.z - pack.fz); pack.hush = 0; pack.nextHush = 1.3 + PR(); all((q, i) => q.join('stalk', pack.T + 0.1, i * 0.16)); if (PR() < 0.6) me.reply(0.1);
    } else if (mode === 'dash') {
      pack.T = 9; pack.n = 3 + (PR() * 3 | 0); all((q, i) => q.join('dash', 8, i ? 0.05 + i * 0.13 : 0)); // the leader breaks first
    } else if (mode === 'roam') {
      let ok = false; for (let k = 0; k < 16 && !ok; k++) { const an = PR() * TAU, d = 3 + PR() * 9; pack.fx = centre().x + Math.cos(an) * d; pack.fz = C.z + Math.sin(an) * d * 0.7; ok = good(pack.fx, pack.fz) && Math.hypot(pack.fx - a.x, pack.fz - a.z) > 5; }
      pack.T = 9; pack.hdg = a.yaw; all((q, i) => q.join(i ? 'follow' : 'walk', 9, i * 0.22, pack.fx, pack.fz));
    } else if (mode === 'sleep') { pack.T = 16 + PR() * 14; all((q, i) => { if (i !== 1) q.join('rest', pack.T + PR() * 3, 0.4 + i * 0.7); }); } // number two keeps watch
    else pack.T = 5 + PR() * 5;
  }
  function think(dt, me) { // only the leader calls this
    pack.t += dt; pack.T -= dt; pack.hdg += wrap(me.a.yaw - pack.hdg) * Math.min(1, 2.2 * dt); if (pack.lead !== me) pack.lead = me; // the old leader is a ghost: the next one takes over
    if (me.upset()) { if (pack.mode !== 'idle') { pack.mode = 'idle'; pack.t = 0; } pack.T = Math.max(pack.T, 2.5); return; }
    const night = ctx.U ? ctx.U.uNight.value : 0;
    if (pack.mode === 'stalk') {
      const q = pack.prey; if (q) { if (!q.rig.on || (q.gh && q.gh.on)) pack.prey = null; else { pack.fx = damp(pack.fx, q.a.x, 3, dt); pack.fz = damp(pack.fz, q.a.z, 3, dt); } }
      if (pack.hush > 0) pack.hush -= dt; else { pack.near = Math.max(6, pack.near - 0.95 * dt); if ((pack.nextHush -= dt) < 0) { pack.hush = 0.55 + PR() * 0.8; pack.nextHush = 1.3 + PR() * 1.4; } } // all of them freeze at once
      if (pack.T < 0) { if (PR() < 0.72) { pack.hd = Math.atan2(pack.fx - me.a.x, pack.fz - me.a.z) + (PR() < 0.5 ? -0.5 : 0.5); plan('dash', me); } else { me.voice('screech'); plan('idle', me); } }
    } else if (pack.mode === 'dash') {
      let busy = false; all((q) => { if (q.state === 'dash') busy = true; }); if (!busy || pack.T < 0) { plan('idle', me); if (PR() < 0.7) me.voice('screech'); else { me.reply(0.25); answer(me, 0.6, 2); } }
    } else if (pack.T < 0 || (pack.mode === 'roam' && me.state !== 'walk')) {
      if (pack.mode === 'roam') { all((q, i) => q.join('freeze', 0.8 + PR() * 0.9, i * 0.09)); plan('idle', me); return; } // walk, walk, stop: every head up
      if (night > 0.6 && PR() < 0.8) return plan('sleep', me);
      const r = PR(), f = clamp(fun(), 0, 2); if (r < 0.3 * f) { pack.hd = Math.atan2(centre().x - me.a.x, C.z - me.a.z) + (PR() - 0.5) * 1.4; plan('dash', me); } else if (r < 0.62 * f) plan('stalk', me); else if (r < 0.62 * f + 0.28) plan('roam', me); else plan('idle', me);
    }
  }

  const makeRaptor = (id) => {
    const lk = LOOKS[PICK[id] % LOOKS.length], s = SIZE[id], rig = make(SHAPE.RAPTOR, s, 'raptor' + id, [0, 1.05, -0.2, 2.9], { tint: lk.tint, look: lk.look }), B = rig.B, R = stream((sd) => sd * 17 + 113 * id + 415);
    const rest = rig.rest, hipH = rest.BLUp.y, crest = lk.crest || 0; if (B.crest) B.crest.scale.setScalar(crest || 0.001); // no crest: folded away to nothing
    const cfg = { narrow: 0.62, stride0: 0.6 * hipH, stride1: 0.27 * hipH, dutyWalk: 0.64, dutyRun: 0.22, vWalk: 1.3, vRun: 6, ahead: 0.42, vMin: 0.16, settle: 0.13 * hipH, settleDur: 0.2, maxDur: 0.42, maxSwing: 1, over: 0.32, lift0: 0.08 * hipH, lift1: 0.006 * hipH, toeOff: 0.7, curl: 0.5, reachUp: 0.28, maxRoll: 1.0, minLen: 0.47 };
    const legs = new Legs(rig, ['BL', 'BR'], [0, 0.5], cfg), a = { x: 0, z: 0, y: 0, yaw: 0, yawRate: 0, speed: 0, hop: 0 };
    const chain = ['hips', 'spine1', 'spine2', 'chest', 'neck1', 'neck2', 'head'], ex = rig.extent.head; rig.headAbs = 0.8; rig.chain(chain, ex ? [ex.tipY - rest.head.y - 0.03, ex.maxZ - rest.head.z] : [-0.08, 0.34]);
    const GR = [0.34, 0.04, 0.05, 0.08, 0.6, 0.44, 0], base = new Float32Array(7);
    const pit = [sp(), sp()], ny = [sp(), sp()], tY = [sp(), sp(), sp()], tP = [sp(), sp(), sp()], hY = sp(), hP = sp(), hR = sp(), jaw = sp(), crouch = sp(), lean = sp(), roll = sp(), bodyP = sp(), fan = sp(), springs = [...pit, ...ny, ...tY, ...tP, hY, hP, hR, jaw, crouch, lean, roll, bodyP, fan];
    const W = { stalk: 0, screech: 0, sniff: 0, preen: 0, stretch: 0, hiss: 0, lie: 0, alert: 0, tap: 0, coil: 0 }, gh = makeGhost(), goal = V(), gaze = V(), dir = { x: 0, z: 0 }, dart = { y: 0, p: 0, r: 0, t: 0 };
    let state = 'idle', T = 2, st = 0, delay = 0, follow = 9, look = 0, side = 1, foot = 0, zig = 1, hd = 0, left = 0, legT = 0, hold = 0, slip = 0, hops = 0, vHop = 0, pre = -1, fearX = 0, fearZ = 0, said = false, shake = -1, cry = 0, nod = -1, ans = -1, prevSpeed = 0, gait = 0, held = -1, pace = 1.4, wait = 0, sway = 0, bph = 0, fresh = true;
    const drive = rig.drive = makeDrive(), neckQ = [new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Quaternion()], off = () => gh.on || drive.on || drive.carried; // off = deaf to the world
    legs.onStep = (l) => { crouch.v -= 0.06 + a.speed * 0.045; if (a.speed > 2.2 && t3.copy(l.pos).distanceTo(ctx.camera.position) < 80) emit('step', rig.who, l.pos, false); };
    const set = (n, t) => { state = n; st = 0; T = t; said = false; };
    const upset = () => state === 'startle' || state === 'flee' || state === 'lookback' || state === 'curious';
    const LEN = { tap: 3, sniff: 4.2, stretch: 2.8, screech: 2.1, hop: 2.4, preen: 3.6, hiss: 2, freeze: 1.4 };
    const next = (me) => { // own small things between two pack moves
      if (pack.mode === 'stalk') return set('stalk', pack.T + 0.1); if (pack.mode === 'sleep' && (state === 'rest' || R() < 0.7) && rankOf(me) !== 1) return set('rest', 6 + R() * 6);
      const L = leader(), k = rankOf(me); if (k && L && (pack.mode === 'roam' || Math.hypot(L.a.x - a.x, L.a.z - a.z) > 7.5)) return set('follow', 7);
      if (!good(a.x, a.z, 0) || (!k && R() < 0.16)) { kit.spot('raptor', R, goal, 0.8); pace = 1.5; return set('walk', 8); }
      const r = R(); look = 0; side = R() < 0.5 ? -1 : 1;
      if (R() < 0.62 * fun()) { const n = r < 0.2 ? 'tap' : r < 0.4 ? 'sniff' : r < 0.54 ? 'stretch' : r < 0.72 ? 'hop' : 'preen'; foot = side > 0 ? 0 : 1; hops = R() < 0.5 ? 2 : 1; return set(n, LEN[n] * (0.85 + R() * 0.4)); }
      if (r < 0.12) shake = 0; else if (r < 0.34) ans = 0.2; look = R() < 0.5 ? 1 : 0; set('idle', 1.6 + R() * 2.6);
    };
    const cut = () => { // next corner of the zigzag: a sharp turn to the other side, always onto good ground
      zig = -zig; legT = 0; for (let k = 0; k < 8; k++) { const sg = k & 1 ? -zig : zig, an = hd + sg * (0.5 + R() * 0.38 + (k >> 1) * 0.55), d = 3.6 + R() * 2.4, x = a.x + Math.sin(an) * d, z = a.z + Math.cos(an) * d; if (good(x, z, 0.4) && good((x + a.x) / 2, (z + a.z) / 2, 0.1)) { goal.set(x, 0, z); if (k > 3) hd = an; return; } }
      hd = Math.atan2(centre().x - a.x, C.z - a.z); goal.set(a.x + (C.x - a.x) * 0.4, 0, a.z + (C.z - a.z) * 0.4); };
    const shriek = (me, call) => { cry = 1; say(rig.who, call, headPos(rig, t2)); if (call === 'screech') { rig.startPulse(0.6, 2, 1.1); answer(me, 0.75, 3); } };
    return {
      who: rig.who, kind: 'raptor', id, look: lk.name, rig, a, legs, gh, W, drive, r: 1.0 * s, body: 0.75 * s, CHEST: 0, upset,
      SPH: [['spine2', 0.42 * s], ['hips', 0.42 * s], ['neck2', 0.3 * s], ['head', 0.32 * s], ['tail1', 0.3 * s]],
      get state() { return gh.on ? 'ghost' : state; }, get lookT() { return follow; },
      calm: () => !off() && !upset() && state !== 'dash' && state !== 'screech',
      join(n, t, d, x, z) { if (off() || upset()) return; legs.L[0].hold = legs.L[1].hold = false; wait = d; if (n === 'dash') { hd = pack.hd + (id % 2 ? 0.16 : -0.16) * id; zig = id % 2 ? 1 : -1; left = pack.n; hold = 0; set(n, t + d); cut(); return; } if (n === 'walk') { goal.set(x, 0, z); pace = 3; } set(n, t + d); },
      reply(d) { if (!off()) ans = d; },
      voice(n) { if (off() || upset()) return false; if (n === 'click' || n === 'chatter' || state === 'dash') { if (state === 'rest') return false; nod = 0; cry = 0.5; say(rig.who, n === 'screech' ? 'click' : n, headPos(rig, t2)); return true; } wait = 0; set(n === 'hiss' ? 'hiss' : 'screech', LEN[n] || 2); if (n === 'hiss') { fearX = gaze.x; fearZ = gaze.z; } return true; },
      startle(p, d = 0) { if (off() || state === 'startle' || (state === 'flee' && st < 0.6)) return; fearX = p.x; fearZ = p.z; gaze.copy(p); delay = d; wait = 0; pre = -1; shake = -1; hold = 0; set('startle', d + 0.42); },
      glance(d = 0) { if (off()) return; delay = d; follow = 0; look = 1; if (state === 'sniff' || state === 'preen' || state === 'tap' || state === 'stretch') set('freeze', 1.2 + R() * 1.4); },
      touch() { if (off()) return; rig.startPulse(0.8, 2, 1); side = R() < 0.5 ? -1 : 1; ans = 0.35; wait = 0; set('curious', 6); const q = kit.archerPos(), dx = q.x - a.x, dz = q.z - a.z, d = Math.hypot(dx, dz) || 1, go = d > 80 ? 0 : clamp(d - 12, 0, 4); goal.set(a.x + dx / d * go, 0, a.z + dz / d * go); },
      ghost() {
        clearDrive(drive); keepPose(rig); if (gh.on) return false;
        Object.assign(gh, { on: true, t: 0, x: a.x, z: a.z, y: a.y + a.hop, ph: R() * TAU, dir: R() < 0.5 ? -1 : 1, flip: -1, nextFlip: 6 + R() * 8, nextCall: 8 + R() * 11, cry: 0, gig: 0, kind: R() * 3 | 0 }); gh.lift.x = a.hop; gh.lift.v = 3.8; gh.sq.x = 0; gh.sq.v = gh.kind === 1 ? -9 : 7; gh.lean.x = lean.x; gh.lean.v = -5;
        set('ghost', 1e9); legs.air = false; for (const l of legs.L) l.hold = l.swing = false; a.hop = vHop = slip = 0; a.speed = 0; shake = pre = nod = ans = -1; for (const n in W) W[n] = 0; rig.startPulse(0.6, 3, 1.2); return true;
      },
      float(dt, t) { // same water as the runners' ghosts, a little livelier: a long body that swims in a slow S
        const g = gh, tt = t + g.ph, h = kit.home(), m = centre(), p = kit.archerPos(); g.t += dt; g.k = smooth(0.05, HIT, g.t); rig.c.setGhost?.(g.k);
        const e = smooth(0.8, 5, g.t), dm = Math.hypot(g.x - m.x, g.z - m.z); if (dm > m.r || !kit.dry(h, g.x, g.z)) { const q = 0.5 * e * dt / (dm || 1); g.x += (m.x - g.x) * q; g.z += (m.z - g.z) * q; }
        for (const q of list) if (q !== this && q.gh.on && q.rig.on) { const dx = g.x - q.gh.x, dz = g.z - q.gh.z, d = Math.hypot(dx, dz) || 1; if (d < 3.6) { const w = 0.35 * e * dt * (3.6 - d) / d; g.x += dx * w; g.z += dz * w; } }
        a.x = g.x + e * (1.6 * Math.sin(tt * 0.27) + 0.5 * Math.sin(tt * 0.58 + 1)); a.z = g.z + e * (1.1 * Math.cos(tt * 0.23) + 0.4 * Math.sin(tt * 0.5));
        for (const q of h.posts) if (q.hard) { const dx = a.x - q.x, dz = a.z - q.z, d = Math.hypot(dx, dz) || 1, r0 = q.hard + 1.3 * s; if (d < r0) { a.x += dx / d * (r0 - d); a.z += dz / d * (r0 - d); } }
        let gy = groundY(a.x, a.z) ?? a.y; if (h.lake && gy < LAKE.y) gy = LAKE.y; a.y = damp(a.y, gy, a.y < gy ? 6 : 2.5, dt);
        spring(g.lift, 0.74 + 0.14 * Math.sin(tt * 0.95), 3.4, 0.42, dt); spring(g.sq, 0, 13, 0.28, dt); spring(g.lean, 0, 5, 0.4, dt); g.gig = damp(g.gig, 0, 1.1, dt); g.cry = damp(g.cry, 0, 1.2, dt);
        const ba = Math.atan2(p.x - a.x, p.z - a.z); a.yawRate = damp(a.yawRate, clamp(wrap(ba + g.dir * (1.25 + 0.5 * Math.sin(tt * 0.19)) - a.yaw) * 0.45, -0.55, 0.55) * e, 2, dt); a.yaw += a.yawRate * dt;
        if (g.flip >= 0) { g.flip += dt / 3.2; if (g.flip >= 1) g.flip = -1; } else if ((g.nextFlip -= dt) < 0) { g.nextFlip = 11 + R() * 14; g.flip = 0; }
        const u0 = clamp(g.t / 0.95, 0, 1), turn0 = TAU * u0 * u0 * (3 - 2 * u0), spinY = g.kind === 0 ? turn0 * g.dir : 0, flipX = (g.flip >= 0 ? TAU * smooth(0, 1, g.flip) * g.dir : 0) - (g.kind === 2 ? turn0 : 0), hopY = g.kind === 2 ? 0.7 * Math.sin(Math.PI * u0) : 0;
        const root = rig.c.root, q = clamp(0.1 * g.sq.x, -0.35, 0.35), jig = Math.sin(t * 21) * g.gig, cH = hipH * s, y = a.y + Math.max(0, g.lift.x) + hopY + cH + jig * 0.03;
        root.scale.set(s * (1 - q * 0.6), s * (1 + q), s * (1 - q * 0.6)); root.rotation.set(flipX + g.k * (0.1 * Math.sin(tt * 0.6) - 0.08) + g.lean.x * 0.25, a.yaw + spinY, g.k * 0.13 * Math.sin(tt * 0.5 + 1), 'YXZ'); q3.setFromEuler(root.rotation); t2.set(0, cH * (1 + q), 0).applyQuaternion(q3); root.position.set(a.x - t2.x, y - t2.y, a.z - t2.z);
        const sk = 1 - Math.exp(-(9 + 20 * smooth(0.4, 1.2, g.t)) * dt), sn = (k) => Math.sin(tt * 1.05 - k); B.hips.position.lerp(rig.rp.hips, sk); rig.soft('hips', 0.04 * Math.sin(tt * 1.1), 0.07 * sn(0), 0, sk); rig.soft('spine1', 0.05 * Math.sin(tt * 1.1 - 0.5), 0.08 * sn(0.5), 0, sk); rig.soft('spine2', 0.05 * Math.sin(tt * 1.1 - 0.9), 0.08 * sn(0.9), 0, sk); rig.soft('chest', jig * 0.05, 0.07 * sn(1.3), 0, sk); rig.breathe(0.03 * Math.sin(tt * 1.2));
        lookAngles(rig, a.yaw, p, LA); const up = g.flip >= 0 || g.t < 1 ? 0.2 : 1, gy2 = clamp(LA.y, -1.9, 1.9); spring(ny[0], gy2 * 0.36 * up + 0.08 * Math.sin(tt * 0.8), 3.4, 0.6, dt); spring(ny[1], gy2 * 0.36 * up + 0.08 * Math.sin(tt * 0.8 - 0.8), 3, 0.6, dt); spring(pit[0], -0.1 + 0.1 * Math.sin(tt * 0.7), 4, 0.6, dt); spring(pit[1], 0.02 + 0.1 * Math.sin(tt * 0.7 - 0.9), 4, 0.6, dt);
        spring(hY, gy2 * 0.28 * up, 4, 0.6, dt); spring(hP, clamp(LA.p, -0.5, 0.5) * up - g.cry * 0.35, 4, 0.6, dt); spring(hR, 0.24 * Math.sin(tt * 0.45) + jig * 0.2, 6, 0.6, dt);
        rig.rot('neck1', pit[0].x, ny[0].x, 0); rig.rot('neck2', pit[1].x, ny[1].x, 0); rig.rot('head', clamp(hP.x - pit[0].x - pit[1].x, -1.2, 1.2), hY.x, hR.x); spring(jaw, 0.04 + g.cry * 0.6 + Math.abs(jig) * 0.35, 18, 0.7, dt); rig.rot('jaw', Math.max(0, jaw.x)); spring(fan, 0.4 + 0.3 * Math.sin(tt * 0.9), 5, 0.5, dt); if (crest) rig.rot('crest', -0.24 + 0.3 * fan.x);
        for (let i = 0; i < 3; i++) { spring(tY[i], Math.sin(tt * 1.05 - 1.6 - i * 0.95) * (0.17 + 0.08 * i), 4, 0.45, dt); spring(tP[i], 0.07 + Math.sin(tt * 0.8 - i * 0.9) * 0.11, 4, 0.45, dt); rig.rot('tail' + (i + 1), tP[i].x, tY[i].x, 0); }
        dangle(rig, legs, tt, dt, 0.45, 0.45, 0.7, 0.2); root.updateMatrixWorld(true);
        if (g.t >= 0.45 && g.t - dt < 0.45) { g.cry = 1; say(rig.who, 'wail', headPos(rig, t2)); } g.nextCall -= dt; if (g.nextCall < 0) { g.nextCall = 13 + R() * 15; g.cry = 1; if (R() < 0.6) { g.gig = 1; say(rig.who, 'giggle', headPos(rig, t2)); } else say(rig.who, 'wail', headPos(rig, t2)); }
        rig.skin(dt, R, 0.2);
      },
      reset() {
        clearDrive(drive); forget(rig); fresh = true; bph = 0;
        if (id === 0 || pack.t > 0) Object.assign(pack, { mode: 'idle', t: 0, T: 2.4, n: 0, prey: null, hd: 0, hdg: 0, hush: 0, nextHush: 2, lead: null });
        gh.on = false; gh.k = 0; rig.c.setGhost?.(0); rig.c.root.scale.setScalar(s); for (const n in W) W[n] = 0; for (const q of springs) q.x = q.v = 0; for (const l of legs.L) l.reach = 0;
        for (let k = 0; k < 24; k++) { kit.spot('raptor', R, a, 0.8); if (list.every((q) => q.id >= id || Math.hypot(q.a.x - a.x, q.a.z - a.z) > 2.8)) break; }
        const q = kit.home().st; a.yaw = Math.atan2(q.x - a.x, q.z - a.z) + (R() < 0.5 ? 1 : -1) * (1.25 + R() * 0.6); a.y = groundY(a.x, a.z); a.yawRate = a.speed = a.hop = 0; legs.air = false; legs.phase = legs.drop = legs.freq = 0; legs.moving = false; legs.reset(a);
        goal.set(a.x, 0, a.z); gaze.set(a.x, 1, a.z); dart.y = dart.p = dart.r = dart.t = 0; look = gait = prevSpeed = delay = cry = slip = vHop = hold = wait = legT = left = hops = sway = 0; follow = 9; shake = pre = nod = ans = held = -1; side = zig = 1; rig.pulseT = -1; rig.glowBoost = 0; rig.lid = 0; rig.blinkT = 1 + R() * 2;
        set(['idle', 'tap', 'idle', 'sniff', 'preen'][id], 1.6 + R() * 2); foot = id & 1;
      },
      force(n, t, x, z) {
        if (n === 'ghost') { this.ghost(); return; } delay = wait = 0; foot = 0; side = 1; hops = 1; if (n === 'dash') { if (x !== undefined) hd = Math.atan2(x - a.x, z - a.z); left = 4; hold = 0; set(n, t || 8); cut(); return; }
        if (n === 'stalk' && pack.mode !== 'stalk') { pack.prey = null; pack.fx = x ?? a.x + Math.sin(a.yaw) * 10; pack.fz = z ?? a.z + Math.cos(a.yaw) * 10; pack.near = 9; pack.hush = 0; pack.ang = Math.atan2(a.x - pack.fx, a.z - pack.fz); }
        if (n === 'startle' || n === 'flee' || n === 'lookback' || n === 'hiss') { fearX = x ?? a.x + 5; fearZ = z ?? a.z; pre = -1; } else if (x !== undefined) goal.set(x, 0, z); set(n, t || LEN[n] || 6); },
      step(dt, t) {
        if (gh.on) { this.float(dt, t); return; }
        if (drive.carried) { hang(rig, legs, drive, dt, t); return; }
        const on = drive.on;
        if (on && state !== 'fight') { set('fight', 1e9); wait = delay = hold = 0; ans = pre = held = -1; for (const l of legs.L) l.hold = false; } // drops whatever it was doing: the poses fade out, none is cut
        else if (!on && state === 'fight') { look = 1; set('idle', 0.8 + R() * 1.6); }
        const lead = leader() === this, h = kit.home(); if (lead) think(dt, this);
        delay -= dt; follow += dt; if (ans >= 0 && (ans -= dt) < 0) { nod = 0; if (state !== 'rest') (world.quiet > 2.4 || pack.t < 3 ? say : chat)(rig.who, R() < 0.8 ? 'click' : 'chatter', headPos(rig, t2)); }
        const late = wait > 0; if (late) wait -= dt; else st += dt; T -= dt; // `wait` = the moment before one follows the others
        // ---- brain: pick speed and heading
        let vT = 0, turn = 0, acc = 4, maxTurn = 3.4, steer = false, keep = 0.12; dir.x = Math.sin(a.yaw); dir.z = Math.cos(a.yaw);
        const to = (x, z) => { const dx = x - a.x, dz = z - a.z, d = Math.hypot(dx, dz); if (d > 1e-3) { dir.x = dx / d; dir.z = dz / d; } return d; };
        const face = (x, z, w0, sp0) => { const w = wrap(Math.atan2(x - a.x, z - a.z) - a.yaw); if (Math.abs(w) > w0) turn = clamp(w * 4, -sp0, sp0); };
        if (on) { vT = clamp(drive.v, -1, TOP * 1.6); turn = clamp(drive.turn, -8.5, 8.5); acc = 17; }
        else if (late) { acc = 9; }
        else if (state === 'walk' || state === 'curious') { if (state === 'walk' || st > 0.9) { const d = to(goal.x, goal.z); if (d > 0.8) { vT = (state === 'curious' ? 1 : pace) * smooth(0, 1.8, d) + 0.25; steer = true; } else if (state === 'walk') T = -1; } }
        else if (state === 'follow') { const L = leader(), sl = SLOT[rankOf(this)], sn = Math.sin(pack.hdg), cs = Math.cos(pack.hdg), d = to(L.a.x + sl[0] * cs + sl[1] * sn, L.a.z - sl[0] * sn + sl[1] * cs); if (d > 0.9) { vT = clamp(L.a.speed * 0.7 + d * 0.8, 0.5, 6.2) * smooth(0.5, 1.8, d); acc = 7; maxTurn = 4.2; steer = true; } if (d < 1.6 && L.a.speed < 0.4 && st > 1) T = Math.min(T, 0.1); }
        else if (state === 'stalk') { // creep closer on an arc round it, low and slow; when one stops they all stop
          const an = pack.ang + ARC[rankOf(this)] * smooth(0, 3.5, st), nr = pack.near + 0.4 * (id % 3), d = to(pack.fx + Math.sin(an) * nr, pack.fz + Math.cos(an) * nr); if (pack.hush <= 0 && d > 0.5) { vT = clamp(0.35 + d * 0.5, 0.4, 1.7) * (0.8 + 0.2 * Math.sin(st * 3 + id)); steer = true; maxTurn = 2.2; } else { face(pack.fx, pack.fz, 0.5, 1.6); acc = 14; } }
        else if (state === 'dash') { acc = 17; maxTurn = 8.5; keep = 0.42; if (hold > 0) { hold -= dt; acc = 27; if (hold <= 0) cut(); } else { legT += dt; const d = to(goal.x, goal.z); vT = TOP * (1 - id * 0.012); steer = true; if (d < 1.3 || legT > 1.1) { if (--left <= 0) { set('freeze', 0.9 + R() * 0.8); look = R() < 0.6 ? 1 : 0; vT = 0; acc = 27; steer = false; } else if (R() < 0.3) hold = 0.28 + R() * 0.3; else cut(); } if (st < 0.14 && a.speed < 0.5) vT = 0; } } // gathers itself first; stop dead, go again
        else if (state === 'startle') { if (delay < 0 && pre < 0) { pre = 0; crouch.v -= 2.4; } if (pre >= 0) { pre += dt; if (pre > 0.07 && !legs.air && vHop === 0) { vHop = 1.9 + R() * 0.7; legs.air = true; a.hop = 0.001; slip = (wrap(Math.atan2(a.x - fearX, a.z - fearZ) - a.yaw) > 0 ? 1 : -1) * 2.4; } } if (pre > 0.07) { dir.x = a.x - fearX; dir.z = a.z - fearZ; vT = 6; acc = 16; maxTurn = 8; steer = true; keep = 0.35; } }
        else if (state === 'flee') { const q = (Math.floor(st / 0.36 + id * 0.5) & 1 ? 1 : -1) * 0.75 + (id - 2) * 0.16, dx = a.x - fearX, dz = a.z - fearZ; dir.x = dx * Math.cos(q) + dz * Math.sin(q); dir.z = dz * Math.cos(q) - dx * Math.sin(q); vT = (TOP - 0.5) * smooth(-0.05, 0.22, T); acc = 20; maxTurn = 8; steer = true; keep = 0.4; } // zigzag away, each on its own line
        else if (state === 'lookback') { acc = 27; if (st > 0.12) face(fearX, fearZ, 0.35, 5); if (!said && st > 0.6) { said = true; if (R() < 0.6) chat(rig.who, 'hiss', headPos(rig, t2)); else ans = 0.3; } }
        else if (state === 'hiss') { acc = 14; face(fearX, fearZ, 0.4, 3); if (!said && st > 0.35) { said = true; shriek(this, 'hiss'); } }
        else if (state === 'screech') { acc = 20; if (!said && st > 0.34) { said = true; shriek(this, 'screech'); } }
        else if (state === 'hop') { if (!legs.air && hops > 0 && st > 0.45) { const c = Math.cos(a.yaw) * side, z = -Math.sin(a.yaw) * side; if (!kit.fair(h, a.x + c * 1.8, a.z + z * 1.8, 0.4)) side = -side; if (kit.fair(h, a.x + Math.cos(a.yaw) * side * 1.8, a.z - Math.sin(a.yaw) * side * 1.8, 0.4)) { vHop = 2.7 + R() * 0.4; legs.air = true; a.hop = 0.001; slip = side * 2.7; } hops--; side = -side; st = -0.05; } }
        else if (state === 'sniff') { vT = kit.fair(h, a.x + dir.x * 2.2, a.z + dir.z * 2.2, 0.3) ? 0.5 * Math.max(0, Math.sin(st * 1.7)) : 0; turn = side * 0.3; }
        else if (state === 'freeze') acc = 27;
        if (steer) { // the kit knows rim, posts, archer and the others
          kit.steer(this, dir, 0.4); const w = wrap(Math.atan2(dir.x, dir.z) - a.yaw); turn = clamp(w * (state === 'dash' || state === 'flee' ? 9 : 5), -maxTurn, maxTurn); vT *= Math.max(keep, smooth(2.1, 0.4, Math.abs(w)));
        }
        if (T < 0 && !late) { if (state === 'startle') set('flee', 0.95 + R() * 0.6); else if (state === 'flee') set('lookback', 2 + R() * 1.6); else if (state === 'lookback' || state === 'freeze') { if (R() < 0.3) shake = 0; look = R() < 0.5 ? 1 : 0; set('idle', 0.8 + R() * 1.6); } else next(this); }
        a.yawRate = damp(a.yawRate, turn, a.speed > 4 ? 17 : 9, dt); a.yaw += a.yawRate * dt; a.speed += clamp(vT - a.speed, -Math.max(acc, a.speed > 3 ? 14 : 0) * dt, acc * dt); if (Math.abs(a.speed) < 0.03 && !vT) a.speed = 0;
        if (!legs.air) slip = 0; const sn = Math.sin(a.yaw), cs = Math.cos(a.yaw); let nx = a.x + (sn * a.speed + cs * slip + (on ? drive.sx : 0)) * dt, nz = a.z + (cs * a.speed - sn * slip + (on ? drive.sz : 0)) * dt;
        if (!on) for (const q of kit.others(this)) if (q.a && q.rig.on && !(q.gh && q.gh.on) && Math.abs(q.a.y - a.y) < 4 && !(q.kind === 'raptor' && q.a.speed > a.speed)) { const dx = nx - q.a.x, dz = nz - q.a.z, d = Math.hypot(dx, dz), m = 0.75 * s + (q.kind === 'raptor' ? 0.6 : Math.min(q.body ?? q.r ?? 0.9, 3)); if (d < m && d > 0.001) { const w = Math.min(m - d, 3.5 * dt) / d; nx += dx * w; nz += dz * w; } }
        for (const p of h.posts) if (p.hard) { const dx = nx - p.x, dz = nz - p.z, d = Math.hypot(dx, dz) || 1, r0 = p.hard + 0.4 * s; if (d < r0) { const w = Math.min(r0 - d, 11 * dt) / d; nx += dx * w; nz += dz * w; } } // never inside a trunk or a post
        const f1 = kit.front(h, nz); if (kit.dry(h, nx, nz) && (f1 > 10.5 || f1 >= kit.front(h, a.z))) { a.x = nx; a.z = nz; } else { a.speed *= Math.exp(-12 * dt); if (!on) a.yaw += wrap(Math.atan2(h.px - a.x, h.pz - a.z) - a.yaw) * Math.min(1, 5 * dt); if (state === 'dash') legT = 9; }
        if (legs.air) { a.hop += vHop * dt; vHop -= 9.8 * dt; if (a.hop <= 0 && vHop < 0) { a.hop = 0; crouch.v -= Math.min(1.3, -vHop * 0.5); vHop = slip = 0; legs.air = false; for (const l of legs.L) { l.lift = 0; l.to.y = 0; } legs.phase = legs.duty + 0.01; if (a.speed > 2) emit('step', rig.who, legs.L[0].pos, false); } }
        const W1 = (n, yes, up, dn) => { W[n] = damp(W[n], yes ? 1 : 0, yes ? up : on ? Math.max(dn, 12) : dn, dt); }, frozen = pack.hush > 0 && state === 'stalk';
        W1('stalk', state === 'stalk' && !late, 3.4, 5); W1('screech', state === 'screech' && st > 0.3 && T > 0.35, 13, 6); W1('sniff', state === 'sniff' && T > 0.4 && a.speed < 1, 3.6, 7); W1('preen', state === 'preen' && T > 0.3, 5, 6); W1('stretch', state === 'stretch' && T > 0.7, 3.4, 5); W1('hiss', state === 'hiss' || (state === 'lookback' && st > 0.25), 8, 4); W1('lie', state === 'rest' && !late, 1.7, upset() ? 14 : 3.5); W1('alert', state === 'freeze' || state === 'curious' || (state === 'idle' && look), 12, 4); W1('tap', state === 'tap', 6, 5); W1('coil', (state === 'screech' && st < 0.3) || (state === 'hop' && !legs.air && hops > 0 && st > 0.1) || (state === 'dash' && st < 0.14 && a.speed < 1), 16, 14);
        cfg.lift0 = hipH * (0.08 + 0.02 * W.stalk); const gY = groundY(a.x, a.z) ?? a.y; a.y = damp(a.y, legs.air ? gY : Math.min(gY, legs.meanY() + 0.02), 16, dt); legs.update(dt, a);
        // A claw that taps while it thinks, or one foot left hanging when the whole pack freezes in mid-creep.
        if (state === 'tap' && !late && st > 0.35 && T > 0.4 && a.speed < 0.2) { held = foot; const w = st % 1.15, k = hump(0, 0.05, 0.07, 0.15, w) + hump(0.2, 0.25, 0.27, 0.35, w), l = legs.L[foot]; l.hy = 0.025 * s; l.hzo = 0.1 * s; l.hp = -0.42 * (1 - k); if (w >= 0.07 && w - dt < 0.07 && st < 1.5 && !said) { said = true; chat(rig.who, 'click', l.pos); } }
        else if (frozen && id % 2 === 0 && a.speed < 0.25) { if (held < 0) held = legs.L[0].swing ? 0 : legs.L[1].swing ? 1 : id >> 1 & 1; const l = legs.L[held]; l.hy = 0.1 * s; l.hzo = 0.05 * s; l.hp = 0.3; } else held = -1;
        if (!on) for (let i = 0; i < 2; i++) legs.L[i].hold = i === held; // in a fight the drive owns the feet
        const run = smooth(2.4, 7, a.speed), mv = smooth(0.1, 0.9, a.speed), low1 = W.stalk; gait = damp(gait, mv, 9, dt);
        if (prevSpeed < 0.15 && a.speed >= 0.15) crouch.v -= 0.3; else if (prevSpeed > 0.4 && a.speed <= 0.4 && a.speed > -0.4) { crouch.v -= 0.22; pit[0].v += 1.4; tP[0].v += 0.7; } // dips into the first step; head and tail swing on when it stops
        const ac = (a.speed - prevSpeed) / Math.max(dt, 1e-4); prevSpeed = a.speed; spring(lean, clamp(ac * 0.02, -0.42, 0.26), 11, 0.6, dt); spring(crouch, 0, 14, 0.42, dt); spring(roll, clamp(-a.yawRate * a.speed * 0.016 - slip * 0.07, -0.46, 0.46), 11, 0.7, dt); // leans hard into its corners
        const f = legs.phase, bob = Math.cos((f - legs.duty / 2) * 2 * TAU) * lerp(0.014, -0.05, run) * gait * (1 - 0.7 * low1), sw = Math.cos((f - legs.duty / 2) * TAU) * gait * (1 - 0.55 * run), breath = Math.sin((bph += dt * (2.3 + run * 6)) + id * 1.7) * (1 + run) * (frozen ? 0.3 : 1);
        if (shake >= 0) { shake += dt / 0.7; if (shake > 1) shake = -1; } const sh = shake >= 0 ? Math.sin(shake * 40) * Math.sin(shake * Math.PI) : 0; if (nod >= 0) { nod += dt / 0.5; if (nod > 1) nod = -1; } const nd = nod >= 0 ? Math.pow(Math.sin(nod * TAU), 2) : 0; // two quick nods with a click of the jaw each
        // ---- body: long, low and level, a tail that balances it
        const e = 0.6, slope = -Math.atan2((groundY(a.x + sn * e, a.z + cs * e) ?? a.y) - (groundY(a.x - sn * e, a.z - cs * e) ?? a.y), 2 * e), tr = Math.sin(t * 47) * W.screech * 0.02;
        spring(bodyP, slope * 0.5 + 0.09 * run + 0.07 * low1 - 0.1 * W.alert - 0.24 * W.screech + 0.34 * W.stretch + 0.12 * W.hiss + 0.14 * W.coil - 0.02 * W.lie - (legs.air ? clamp(vHop * 0.06, -0.2, 0.2) : 0), 9, 0.7, dt); base[0] = bodyP.x + lean.x;
        const low = -legs.drop / s + hipH * (-0.03 - run * 0.07 - low1 * 0.12 - W.lie * 0.6 - W.sniff * 0.16 - W.stretch * 0.14 - W.hiss * 0.15 - W.coil * 0.18 + bob) + crouch.x * 0.6 + Math.min(0, lean.x) * 0.3, root = rig.c.root;
        root.position.set(a.x, a.y + a.hop, a.z); root.rotation.set(0, a.yaw, 0); sway = damp(sway, held < 0 ? 0 : held ? 0.045 : -0.045, 8, dt); B.hips.position.set(rig.rp.hips.x + sw * 0.03 + sh * 0.012 + sway, rig.rp.hips.y + low, rig.rp.hips.z);
        const kG = W.sniff > 0.01 ? rig.reach(base, GR, 0.13 - low) * W.sniff : 0, hp = base[0] + GR[0] * kG, bend = clamp(a.yawRate * 0.035, -0.22, 0.22);
        rig.rot('hips', hp, sw * 0.06 + sh * 0.05 - bend, roll.x + sw * 0.03 + sh * 0.12); rig.rot('spine1', GR[1] * kG + bob * 0.4, bend - sw * 0.04, -sh * 0.06); rig.rot('spine2', GR[2] * kG, bend - sw * 0.04 + ny[0].x * 0.08, sh * 0.1); rig.rot('chest', GR[3] * kG, bend + ny[0].x * 0.12, -sh * 0.12); rig.breathe(0.014 * breath + 0.04 * W.screech);
        // ---- attention: locks on like a hawk, snaps from thing to thing; smooth while an arrow flies
        let has = false, tight = false;
        if (on) { if (drive.gaze > 0.01) { gaze.copy(drive.look); has = tight = true; } } else
        if (delay < 0) { if (world.arrowOn && follow < 6) { gaze.copy(world.arrow); has = tight = true; } else if (state === 'startle' || state === 'lookback' || state === 'hiss') { gaze.set(fearX, a.y + 1.2, fearZ); has = state !== 'startle' || pre > 0; } else if (state === 'stalk') { gaze.set(pack.fx, a.y + 0.7, pack.fz); has = tight = true; } else if (world.riding && a.speed < 2) { gaze.copy(ctx.camera.position); has = tight = true; } else if (state === 'curious' || ((state === 'idle' || state === 'freeze') && look)) { gaze.copy(h.id === (ctx.station | 0) ? kit.archerPos() : world.view); has = true; } }
        dart.t -= dt; if (tight || dart.t < 0) { if (has) { lookAngles(rig, a.yaw, gaze, LA); if (Math.abs(LA.y) > 2.6 && LA.y * dart.y < 0) LA.y = -LA.y; const g = on ? drive.gaze : 1; dart.y = clamp(LA.y, -2.3, 2.3) * g; dart.p = clamp(LA.p, -0.8, 0.5) * g; if (!tight) { dart.t = 0.5 + R() * 0.9; dart.r = R() < 0.4 ? (R() - 0.5) * 0.9 : 0; } else dart.r = 0; } else { dart.t = 0.3 + R() * 1.2; dart.y = (R() - 0.5) * (state === 'idle' || state === 'freeze' ? 2.3 : 0.6) * (1 - run); dart.p = (R() - 0.45) * 0.3; dart.r = R() < 0.3 ? (R() - 0.5) * 0.8 : 0; } } // bird-like: the head cocks over in one snap
        const seeW = (1 - W.sniff * 0.9) * (1 - W.preen) * lerp(1, 0.2, on ? 0 : run) * (1 - W.lie * 0.6) * (1 - 0.7 * W.screech) * (1 - 0.8 * W.stretch), gy = dart.y * seeW + a.yawRate * 0.06 + W.preen * side * 2.5 + W.sniff * 0.5 * Math.sin(st * 2.4), wav = W.screech * Math.sin((st - 0.34) * 9) * 0.12;
        const gp = lerp(dart.p * seeW, 0.7, W.preen) - W.screech * 0.42 - W.stretch * 0.3 + W.hiss * 0.08 + nd * 0.24 + W.coil * 0.3 + 0.05 * low1, thrust = Math.sin(f * 2 * TAU + 0.9) * gait * (1 - run) * 0.1 * (1 - low1 * 0.6);
        spring(pit[0], GR[4] * kG + 0.48 * run + 0.56 * low1 + 0.42 * W.lie - 0.26 * W.alert + thrust + 0.22 * W.preen - lean.x * 0.7 - 0.22 * W.screech + 0.2 * W.stretch + 0.46 * W.hiss + 0.4 * W.coil + nd * 0.08, 14, 0.68, dt); spring(pit[1], GR[5] * kG + 0.2 * run + 0.3 * low1 + 0.16 * W.lie - 0.12 * W.alert - thrust * 1.5 + 0.4 * W.preen + 0.06 * W.screech + wav * 0.6 + 0.1 * W.stretch + 0.2 * W.hiss + 0.2 * W.coil, 15, 0.62, dt);
        spring(ny[0], gy * 0.36, 15, 0.72, dt); spring(ny[1], gy * 0.36, 15, 0.66, dt); rig.rot('neck1', pit[0].x, ny[0].x, -ny[0].x * 0.15); rig.rot('neck2', pit[1].x, ny[1].x, sh * 0.16);
        const most = fresh ? 9 : (shake >= 0 || state === 'startle' || state === 'flee' || state === 'dash' ? 24 : 11) * dt; slew(B.neck1, neckQ[0], most); slew(B.neck2, neckQ[1], most); // the gaze behind a stalk or a shot used to whip the head round in two frames
        const sum = hp + (GR[1] + GR[2] + GR[3]) * kG + pit[0].x + pit[1].x, tl = (state === 'curious' ? side * 0.55 * (Math.sin(st * 2.1) > -0.2 ? 1 : -0.8) * smooth(0.1, 0.25, st) : dart.r * seeW) + wav;
        spring(hY, gy - ny[0].x - ny[1].x + W.preen * Math.sin(t * 14) * 0.1, 19, 0.7, dt); spring(hP, lerp(gp, 0.62, W.sniff) + W.lie * 0.1, 19, 0.7, dt); spring(hR, tl + sh * 0.35 - (roll.x + sw * 0.03) * 0.85, 18, 0.6, dt); rig.rot('head', clamp(hP.x - sum, -1.5, 1.4), clamp(hY.x, -1.1, 1.1), hR.x); slew(B.head, neckQ[2], most); fresh = false;
        if (state === 'hiss' || state === 'startle' || state === 'lookback') rig.glowBoost = Math.max(rig.glowBoost, 0.8); // the stripes flare when it is cross or frightened
        cry = damp(cry, 0, 5, dt); spring(jaw, 0.01 + W.screech * 0.72 + cry * 0.25 + nd * 0.3 + W.hiss * (0.3 + 0.04 * Math.sin(t * 38)) + W.stretch * 0.5 * hump(0.8, 1.2, 1.8, 2.2, st) + W.preen * Math.max(0, Math.sin(t * 14)) * 0.15 + run * 0.14, 28, 0.7, dt); rig.rot('jaw', Math.max(0, jaw.x) + tr);
        spring(fan, W.screech * 1.2 + W.hiss * 0.8 + W.alert * 0.45 + nd * 0.4 - run * 0.35 - low1 * 0.2, 12, 0.45, dt); if (crest) rig.rot('crest', -0.26 + 0.36 * fan.x); // the crest pops up with every feeling
        // ---- tail: stiff counterweight in a dash, whips against each corner, a slow tip twitch in the stalk
        const twitch = low1 * Math.sin(t * 2.6 + id) * 0.2;
        for (let i = 0; i < 3; i++) { const w = 12.5 - i * 2.2; spring(tY[i], -clamp(a.yawRate, -5, 5) * (0.055 + 0.03 * i) - sw * (0.08 + 0.04 * i) + Math.sin(t * 1.4 + id - i * 0.8) * 0.06 * (1 - run) + sh * 0.2 + twitch * i * 0.7 + slip * 0.06, w, 0.42, dt); spring(tP[i], (i ? 0 : -hp * 0.75) - bob * (1.2 + i) + crouch.v * 0.04 - W.lie * (i ? 0.02 : 0.12) + W.screech * (i ? 0.05 : 0.12) + W.hiss * (i ? 0.02 : 0.2) + W.alert * (i ? 0 : 0.08) - Math.min(0, lean.x) * 0.4 + run * (i ? 0.03 : 0.08) + Math.sin(t * 0.9 + id - i) * 0.02, w, 0.45, dt); rig.rot('tail' + (i + 1), tP[i].x, tY[i].x, 0); }
        root.updateMatrixWorld(true); legs.solve(dt, a.yaw); rig.skin(dt, R, Math.max(W.lie * 0.95 * (world.arrowOn || follow < 2 ? 0.4 : 1), W.preen * 0.6, W.stretch * 0.85, low1 * 0.22, W.hiss * 0.3, W.screech * 0.35, shake >= 0 ? 0.9 : 0));
      },
    };
  };
  for (let i = 0; i < 5; i++) list.push(makeRaptor(i));
  list.pack = pack; // for tests
  return list;
}

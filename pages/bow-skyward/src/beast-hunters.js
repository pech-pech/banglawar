// Skyward: the two giants, big hunter (rex) and spinosaurus. Both walk on two legs, both take several hits.
// One body engine, `giant(kit, C)`; the C tables hold what makes each of them itself. Order in a step: brain -> move -> feet -> body, neck, tail -> leg IK.
// A hit that does not beat them runs through hurt(): the body is knocked first, the feet catch it late, then the cry. Weight = everything arrives a little after its cause.
import { TAU, clamp, lerp, smooth, groundY, LAKE } from './layout.js';
import { REX } from './shape-rex.js';
import { SPINO } from './shape-spino.js';
import { V, damp, wrap, hump, sp, spring, Legs, headPos, lookAngles, LA, dangle, makeGhost, HIT, t2, t3 } from './dinorig.js';
import { makeDrive, clearDrive, forget, hang, keepPose } from './drive.js';

const four = () => [sp(), sp(), sp(), sp()];
// The near shore of the lake as an arc round its middle: p = angle (0 towards the archer), rr = distance from the middle. 19..22 m keeps the water at the thigh, off the belly.
const ARC = { p0: -0.95, p1: 0.75, r0: 19, r1: 21.4 };
const arcP = (x, z) => Math.atan2(x - LAKE.x, LAKE.z - z), arcR = (x, z) => Math.hypot(x - LAKE.x, z - LAKE.z);

function giant(kit, C) {
  const { world, ctx } = kit, who = C.kind, rig = kit.make(C.shape, C.scale, who, C.bound, {}), B = rig.B, R = kit.stream((s) => s + C.seed), s = rig.s, hipH = rig.rest.BLUp.y;
  const legs = new Legs(rig, ['BL', 'BR'], [0, 0.5], { narrow: 0.86, hz: C.footZ, stride0: 0.5 * hipH, stride1: 0.42 * hipH, dutyWalk: 0.7, dutyRun: 0.6, vWalk: 0.6, vRun: 3, ahead: 0.46, vMin: 0.08, settle: 0.3, settleDur: 0.85, maxDur: 1.05, maxSwing: 1, over: 0.5, lift0: 0.1 * hipH, lift1: 0.03 * hipH, toeOff: 0.5, curl: 0.4, reachUp: 0.24, maxRoll: 0.75, minLen: 0.68 });
  const a = { x: 0, z: 0, y: 0, yaw: 0, yawRate: 0, speed: 0, hop: 0 }, gh = makeGhost();
  // ---- neck: angles by joint, chest first; the head aims itself in absolute pitch
  const NK = ['neck1', 'neck2', 'neck3'].filter((n) => B[n]), nn = NK.length, chain = ['hips', 'spine1', 'spine2', 'chest', ...NK, 'head'], ex = rig.extent.head;
  rig.headAbs = C.lowHead; rig.chain(chain, ex ? [ex.tipY - rig.rest.head.y - 0.1, ex.maxZ - rig.rest.head.z] : [-0.25, 1.1]);
  const base = new Float32Array(chain.length), GR = C.reach;
  const pit = four(), yaw = four(), tY = four(), tP = four(), jaw = sp(), hP = sp(), hR = sp(), sway = sp(), heave = sp(), crouch = sp(), roll = sp(), tip = sp(), shX = sp(), shZ = sp(), twist = sp();
  const all = [...pit, ...yaw, ...tY, ...tP, jaw, hP, hR, sway, heave, crouch, roll, tip, shX, shZ, twist];
  const goal = V(), gaze = V(), noise = V(), under = V(), dir = { x: 0, z: 0 }, gz = { y: 0, p: 0 }, push = { x: 0, z: 0 };
  let state = 'look', T = 4, st = 0, said = 0, low = 0, delay = 0, follow = 9, alarm = 0, eye = 0, eyeT = 5, foot = 0, stuck = 0, gait = 0, slope = 0, growl = 0, shiver = 0, wet = false, arcDir = 1, arcRR = 20, moved = false;
  let mute = 0, drove = false, going = false, fire = 0; // mute: 0..1 the own trick fading out under a fight; fire: the fight glow
  const r0 = [0.84, 0.84], drive = rig.drive = makeDrive(); // r0: how far each leg was stretched when it last stood
  const E = new Float32Array(9); // the acts' envelopes as the body plays them: never faster than 5 a second, so a cut act eases out instead of popping
  const ease = (i, to, dt) => (E[i] = clamp(to, E[i] - 5 * dt, E[i] + 5 * dt));
  let roarT = -1, roarV = 1, roared = false, hurtT = -1, hits = 0, anger = 0, flash = 0, side = 1, rate = 1, breathPh = 0, yelp = 0;

  legs.onStep = (l) => { const w = wet && l.pos.y < LAKE.y - 0.05; heave.v -= C.thud * (1 + 0.5 * anger); hP.v += 0.25; t3.copy(l.pos); if (w) t3.y = LAKE.y; kit.emit('step', who, t3, true, w); if (w && hurtT >= 0) kit.emit('splash', who, t3, true, true); };
  const set = (n, t) => { state = n; st = 0; T = t; said = 0; };
  const tricky = () => state in C.tricks;
  const calm = () => !drive.on && !gh.on && hurtT < 0 && roarT < 0 && !tricky();
  const cry = (call) => kit.say(who, call, headPos(rig, t2), true);
  const splash = (big) => { headPos(rig, t2); if (state !== 'dip') { t2.x = a.x; t2.z = a.z; } else { t2.x += Math.sin(a.yaw) * C.snout; t2.z += Math.cos(a.yaw) * C.snout; } t2.y = LAKE.y; kit.emit('splash', who, t2, big, true); };
  const roar = (at, v, vol) => { roarT = at; roarV = v; roared = false; growl = 0; rig.startPulse(0.95 / v, 3, 0.8 + vol); };
  const trick = (n) => { set(n, C.tricks[n]); if (n === C.roar) roar(0, 1, 0.5 * anger); if (n === 'stomp' || n === 'scratch') foot = R() < 0.5 ? 0 : 1; if (n === 'shiver') rig.startPulse(1.1, 4, 1.5); };
  const front = (x, z) => kit.front(kit.home(), z);
  // metres of climb per metre: legs this long and stiff cannot stand on a hill flank
  const steep = (x, z) => { const y = (u, v) => groundY(u, v) ?? -99; return Math.hypot(y(x + 1.6, z) - y(x - 1.6, z), y(x, z + 1.6) - y(x, z - 1.6)) / 3.2; };
  const roomy = (x, z) => { for (const o of kit.others(me)) if (o.a && Math.hypot(o.a.x - x, o.a.z - z) < C.body + (o.r || 1)) return false; return true; };
  const level = (o) => { let bx = 0, bz = 0, b = 1e9; for (let i = 0; i < 8; i++) { kit.spot(who, R, o, C.pad); const q = steep(o.x, o.z) + (front(o.x, o.z) < 13 ? 1 : 0); if (q < b) { b = q; bx = o.x; bz = o.z; } if (q < 0.24) break; }
    const F = C.flat && C.flat[kit.home().id]; moved = !!F && b > 0.3; // the kind's spot is a hillside: own flat place instead
    if (moved) { bx = F[0]; bz = F[1]; for (let i = 0; i < 24; i++) { const n = R() * TAU, d = F[2] * Math.sqrt(R()), x = F[0] + Math.sin(n) * d, z = F[1] + Math.cos(n) * d; if (front(x, z) < 16 || steep(x, z) > 0.26 || !kit.fair(kit.home(), x, z, 1.4)) continue; bx = x; bz = z; if (roomy(x, z)) break; } }
    o.x = bx; o.z = bz; return o; };
  // may the body stand here? wet = the arc in the lake, dry = the island minus trunks, posts and the archer's place
  const okay = (x, z) => {
    if (groundY(x, z) === null || front(x, z) < 13) return false;
    if (wet) { const r = arcR(x, z), p = arcP(x, z); return r > 16.5 && r < 22.3 && p > ARC.p0 - 0.25 && p < ARC.p1 + 0.25; }
    const h = kit.home(); if (!kit.dry(h, x, z) || steep(x, z) > 0.42) return false;
    for (const q of h.posts) if (q.hard && Math.hypot(x - q.x, z - q.z) < q.hard + 1.1) return false;
    return true;
  };
  const wander = () => { // a new place to walk to
    stuck = 0;
    if (wet) { const p = arcP(a.x, a.z), f = Math.sin(a.yaw) * Math.cos(p) + Math.cos(a.yaw) * Math.sin(p) >= 0 ? 1 : -1; arcDir = f * (R() < 0.8 ? 1 : -1); if ((arcDir > 0 ? ARC.p1 - p : p - ARC.p0) < 0.3) arcDir = -arcDir; // mostly on, not round
      const q = clamp(p + arcDir * (0.35 + R() * 0.5), ARC.p0, ARC.p1); arcRR = lerp(ARC.r0, ARC.r1, R()); goal.set(LAKE.x + Math.sin(q) * arcRR, 0, LAKE.z - Math.cos(q) * arcRR); }
    else for (let i = 0; i < 6; i++) { level(goal); if (Math.hypot(goal.x - a.x, goal.z - a.z) > 5) break; }
    set('walk', 24);
  };
  const next = () => {
    const night = ctx.U ? ctx.U.uNight.value : 0, was = state;
    if (!tricky() && was !== 'walk' && R() < (0.5 + 0.3 * anger) * kit.fun() * (1 - 0.4 * night)) { let q = R(); for (const n in C.odds) if ((q -= C.odds[n]) < 0) return trick(n); }
    if (was !== 'walk' && R() < 0.62) return wander();
    set('look', (3 + R() * 4) * (1 + night) * (1 - 0.4 * anger)); eye = R() < 0.5 ? 1 : 0;
  };
  const place = () => {
    const h = kit.home(); wet = !!(C.wade && h.lake); if (wet) kit.spot(who, R, a, C.pad); else level(a); arcRR = 20;
    if (wet) { const p = clamp(arcP(a.x, a.z), ARC.p0 + 0.2, ARC.p1 - 0.2); arcRR = clamp(arcR(a.x, a.z), ARC.r0, ARC.r1); a.x = LAKE.x + Math.sin(p) * arcRR; a.z = LAKE.z - Math.cos(p) * arcRR; arcDir = R() < 0.5 ? 1 : -1; a.yaw = Math.atan2(arcDir * Math.cos(p), arcDir * Math.sin(p)); }
    else a.yaw = Math.atan2(h.st.x - a.x, h.st.z - a.z) + (R() < 0.5 ? 1 : -1) * (1.3 + R() * 0.4); // side on: the whole outline reads
    a.y = groundY(a.x, a.z) ?? 0; a.yawRate = a.speed = a.hop = 0; goal.set(a.x, 0, a.z); legs.reset(a);
  };

  const me = {
    who, kind: who, rig, drive, a, legs, gh, r: C.r, body: C.body, SPH: C.SPH.filter((q) => B[q[0]]), CHEST: 0, calm,
    get state() { return gh.on ? 'ghost' : hurtT >= 0 ? 'hurt' : roarT >= 0 ? 'roar' : state; }, get hits() { return hits; }, get wet() { return wet; },
    reset() {
      clearDrive(drive); forget(rig); mute = fire = 0; drove = going = false; r0[0] = r0[1] = 0.84; E.fill(0);
      for (const q of all) q.x = q.v = 0; gh.on = gh.back = false; gh.k = 0; rig.c.setGhost?.(0); rig.c.setFlash?.(0); rig.c.root.scale.setScalar(s); rig.pulseT = -1; rig.glowBoost = rig.lid = 0; rig.blinkT = 1;
      roarT = hurtT = -1; hits = anger = flash = yelp = low = delay = alarm = eye = stuck = gait = slope = growl = shiver = gz.y = gz.p = push.x = push.z = breathPh = 0; follow = 9; eyeT = 4; rate = 1; side = 1; foot = 0;
      for (const l of legs.L) { l.hold = l.swing = false; l.u = l.reach = 0; l.to.set(0, 0, 0); } legs.phase = legs.drop = 0; legs.moving = legs.air = false; legs.cfg.settle = 0.3; legs.cfg.settleDur = 0.85;
      place(); gaze.set(a.x + Math.sin(a.yaw) * 20, a.y + hipH, a.z + Math.cos(a.yaw) * 20); set('look', 2 + R() * 3);
    },
    // Hit, not beaten. left = hits still needed.
    hurt(pos, left = 1) {
      if (gh.on) return; clearDrive(drive); hits++; anger = clamp(hits / (hits + Math.max(0, left)), 0, 1); rate = 0.9 + 0.55 * anger;
      let dx = a.x - pos.x, dz = a.z - pos.z, d = Math.hypot(dx, dz); if (d < 0.05) { dx = -Math.sin(a.yaw); dz = -Math.cos(a.yaw); d = 1; } dx /= d; dz /= d;
      const lx = dx * Math.cos(a.yaw) - dz * Math.sin(a.yaw), lz = dx * Math.sin(a.yaw) + dz * Math.cos(a.yaw), k = 0.85 + 0.45 * anger; // the push in body axes: +x = to its left
      side = lx >= 0 ? 1 : -1; push.x = dx * 2.7 * k; push.z = dz * 2.7 * k; a.speed *= 0.3;
      shX.v += lx * 4.4 * k; shZ.v += lz * 3.4 * k; roll.v -= lx * 2.3 * k; tip.v -= lz * 0.9 * k; twist.v += lx * 0.9 * k; crouch.v -= 5 * k; // knocked over the far leg, knees give
      for (let i = 0; i < nn; i++) { yaw[i].v -= lx * (2.2 + 0.7 * i) * k; pit[i].v += (1.2 + 0.6 * i) * k; } hR.v += lx * 3.2 * k; // the head stays behind: whips towards the arrow
      for (let i = 0; i < 4; i++) { tY[i].v += lx * (1 + 0.6 * i) * k; tP[i].v -= 0.7 * k; }
      hurtT = 0; flash = 1; yelp = 1; roarT = -1; roared = false; growl = 0; for (const l of legs.L) l.hold = false; noise.copy(pos); alarm = 0; delay = 0; follow = 0;
      rig.c.setFlash?.(1); rig.startPulse(0.6 / rate, 2 + hits, 1 + 1.6 * anger); set('look', 9); if (wet) splash(true);
    },
    ghost() {
      if (gh.on) return false; clearDrive(drive); keepPose(rig); mute = fire = 0; drove = false; Object.assign(gh, { on: true, back: false, t: 0, x: a.x, z: a.z, y: a.y, ph: R() * TAU, dir: R() < 0.5 ? -1 : 1, flip: -1, nextCall: 9 + R() * 8, cry: 0, gig: 0 });
      gh.lift.x = 0; gh.lift.v = 1.5; gh.sq.x = 0; gh.sq.v = 3; gh.lean.x = 0; gh.lean.v = -2; a.speed = a.yawRate = a.hop = push.x = push.z = 0; roarT = hurtT = -1; flash = yelp = growl = 0; rig.c.setFlash?.(0);
      for (const l of legs.L) l.hold = l.swing = false; rig.startPulse(0.9, 3, 1.2); if (wet) splash(true); return true;
    },
    float(dt, t) { // like the long-neck's ghost: something huge that weighs nothing, hanging in slow water
      const g = gh, tt = t + g.ph; g.t += dt; g.k = smooth(0.05, HIT + 0.2, g.t); rig.c.setGhost?.(g.k); const e = smooth(1, 6, g.t), jolt = hump(0, 0.3, 1, 2.4, g.t);
      spring(g.lift, C.lift + 0.25 * Math.sin(tt * 0.65), 1.7, 0.7, dt); spring(g.sq, 0, 9.5, 0.3, dt); spring(g.lean, 0, 3, 0.4, dt); g.gig = damp(g.gig, 0, 1, dt); g.cry = damp(g.cry, 0, 0.95, dt);
      for (const q of kit.others(me)) if (q.gh && q.gh.on && q.a) { const dx = g.x - q.a.x, dz = g.z - q.a.z, d = Math.hypot(dx, dz) || 1, n = C.body + (q.r || 1); if (d < n) { const w = 0.3 * e * dt * (n - d) / d; g.x += dx * w; g.z += dz * w; } }
      a.x = g.x + e * (1.7 * Math.sin(t * 0.14) + 0.7 * (Math.sin(tt * 0.23) - Math.sin(g.ph))); a.z = g.z + e * 1.3 * Math.sin(t * 0.17 + 0.5);
      const p = kit.archerPos(), ba = Math.atan2(p.x - a.x, p.z - a.z); a.yawRate = damp(a.yawRate, clamp(wrap(ba + g.dir * (1.2 + 0.4 * Math.sin(tt * 0.15)) - a.yaw) * 0.3, -0.22, 0.22) * e, 1, dt); a.yaw += a.yawRate * dt; // slowly turns its flank to the archer
      let gy = groundY(a.x, a.z) ?? a.y; if (wet && gy < LAKE.y - 1.1) gy = LAKE.y - 1.1; a.y = damp(a.y, gy, 1.4, dt);
      const root = rig.c.root, q = 0.07 * g.sq.x, jig = Math.sin(t * 15) * g.gig; root.scale.set(s * (1 + q), s * (1 - q * 1.4), s * (1 + q)); root.position.set(a.x, a.y + Math.max(0, g.lift.x) + jig * 0.05, a.z); root.rotation.set(g.k * (0.05 * Math.sin(t * 0.43) - 0.09) - jolt * 0.08 + g.lean.x * 0.12, a.yaw, g.k * 0.07 * Math.sin(tt * 0.36 + 1));
      const sk = 1 - Math.exp(-(2.5 + 9 * smooth(0.5, 2, g.t)) * dt); B.hips.position.lerp(rig.rp.hips, sk); rig.soft('hips', 0, 0, 0.03 * Math.sin(g.t * 20) * jolt, sk); rig.soft('spine1', 0.03 * Math.sin(t * 0.7), 0.05 * Math.sin(t * 0.5), 0, sk); rig.soft('spine2', 0.03 * Math.sin(t * 0.7 - 0.6), 0.05 * Math.sin(t * 0.5 - 0.6), 0, sk); rig.soft('chest', 0.03 * Math.sin(t * 0.7 - 1.2), 0.04 * Math.sin(t * 0.5 - 1.2), 0, sk); rig.breathe(0.02 * Math.sin(t * 0.9));
      lookAngles(rig, a.yaw, p, LA); gz.y = damp(gz.y, clamp(LA.y, -1.5, 1.5) * (1 - 0.5 * smooth(2.1, 3.1, Math.abs(LA.y))), 0.9, dt); gz.p = damp(gz.p, clamp(LA.p, -0.4, 0.5), 1, dt); let sP = 0, sY = 0;
      for (let i = 0; i < nn; i++) { spring(pit[i], g.k * (0.12 * Math.sin(t * 0.8 - i * 0.8) + 0.05) - jolt * 0.28 - g.cry * 0.1, 2.6, 0.6, dt); spring(yaw[i], gz.y * 0.24 + g.k * 0.14 * Math.sin(t * 0.55 - i * 0.8), 2.6, 0.6, dt); rig.rot(NK[i], pit[i].x, yaw[i].x, -yaw[i].x * 0.12); sP += pit[i].x; sY += yaw[i].x; }
      spring(hP, lerp(gz.p, -0.5, Math.max(jolt, g.cry * 0.7)), 3.2, 0.6, dt); spring(hR, 0.16 * Math.sin(t * 0.6) + jig * 0.1, 3.4, 0.6, dt); rig.rot('head', clamp(hP.x - sP, -1, 1), clamp(gz.y - sY, -0.6, 0.6), hR.x);
      spring(jaw, 0.05 + jolt * 0.4 + g.cry * 0.42 + Math.abs(jig) * 0.25, 8, 0.7, dt); rig.rot('jaw', Math.max(0, jaw.x));
      for (let i = 0; i < 4; i++) { spring(tY[i], Math.sin(t * 0.72 - i * 0.75) * (0.11 + 0.05 * i), 2.6, 0.5, dt); spring(tP[i], 0.05 + Math.sin(t * 0.58 - i * 0.8) * 0.08, 2.6, 0.5, dt); rig.rot('tail' + (i + 1), tP[i].x, tY[i].x, 0); }
      dangle(rig, legs, t * 0.75, dt, 0.36 * g.k, 0.4 * g.k, 0.55 * g.k, 0.14 * g.k); root.updateMatrixWorld(true);
      if (g.t >= 0.5 && g.t - dt < 0.5) { g.cry = 1; cry('wail'); } g.nextCall -= dt; if (g.nextCall < 0) { g.nextCall = 14 + R() * 14; g.cry = 1; if (R() < 0.35) { g.gig = 1; cry('giggle'); } else cry('wail'); }
      rig.skin(dt, R, 0.22);
    },
    // Too big to be scared: it turns its head to the noise and grumbles; close by, it stamps or roars.
    startle(p, d = 0) { if (drive.on || gh.on || hurtT >= 0) return; const near = Math.hypot(p.x - a.x, p.z - a.z); noise.copy(p); delay = d; alarm = d + 3.2; if (roarT >= 0) return; crouch.v -= 0.5; const q = R(); if (near < 14 && calm()) { trick(C.warn[q < 0.5 ? 0 : 1]); st = -d; T += d; } else { if (state !== 'walk') { set('look', 3.5 + d); eye = 0; } } },
    glance(d = 0) { if (drive.on || gh.on) return; delay = d; follow = 0; if (state === C.nose && st < 1) set('look', 3); },
    touch() { if (drive.on || gh.on) return; rig.startPulse(1.2, 2, 0.8); eye = 1; eyeT = 5; if (calm()) set('look', 5); },
    voice(n) { if (!calm() || state === 'walk' && T < 1) return false; const w = C.voices[n] ? n : C.say[R() * C.say.length | 0], tr = C.voices[w]; if (state === 'walk' && tr !== 'growl' && tr !== 'hiss') { growl = 1; cry(C.grumble); return true; } trick(tr); return true; },
    force(n, t, x, z) { if (n === 'ghost') return void me.ghost(); if (n === 'hurt') { t2.set(a.x + Math.cos(a.yaw), a.y + hipH, a.z - Math.sin(a.yaw)); return void me.hurt(t2, t || 1); } hurtT = roarT = -1; for (const l of legs.L) l.hold = false; if (C.tricks[n]) { trick(n); if (t) T = t; return; } set(n, t || 8); if (x !== undefined) goal.set(x, 0, z); else if (n === 'walk') wander(); },
    step(dt, t) {
      if (gh.on) { me.float(dt, t); return; }
      const d = drive, on = d.on;
      if (d.carried) { hang(rig, legs, d, dt, t); push.x = push.z = 0; return; }
      // a fight takes over: a walk ends at once, a trick or roar fades out in 0.3 s, then the brain waits; given back, it just looks
      mute = on ? Math.min(1, mute + dt / 0.3) : Math.max(0, mute - dt / 0.3); const live = 1 - smooth(0, 1, mute);
      if (on) { if (state === 'walk' || mute >= 1 && (tricky() || roarT >= 0)) { set('look', 2); roarT = -1; } alarm = delay = 0; } else if (drove) set('look', 2);
      drove = on; fire = damp(fire, on ? 1 : 0, 3, dt);
      const h = kit.home(), still = a.speed < 0.03 && legs.settled(), planted = state === 'stomp' || state === 'scratch';
      delay -= dt; alarm -= dt; follow += dt; T -= dt; if (!(planted && st <= 0.01 && !still)) st += dt; else T += dt; // a foot trick waits until both feet are down
      // ---- the hit: flash out, catch steps, then the cry
      if (flash > 0) { flash = Math.max(0, flash - dt / 0.45); rig.c.setFlash?.(flash * flash * (3 - 2 * flash)); }
      if (hurtT >= 0) { const o = hurtT; hurtT += dt * rate; if (o < 0.16 && hurtT >= 0.16) roar(0, rate, anger * 1.4); if (hurtT > 0.6 && roarT < 0) { hurtT = -1; if (hits > 1 && !wet && C.tricks.stomp && R() < 0.7) trick('stomp'); else wander(); } } // walks it off, never at the archer
      const stagger = hurtT >= 0 ? hump(0, 0.02, 0.75, 1.2, hurtT) : 0; legs.cfg.settle = planted && st > 0.1 ? 9 : lerp(0.3, 0.17, stagger); legs.cfg.settleDur = lerp(0.85, 0.4, stagger);
      if (!on && T < 0 && hurtT < 0 && roarT < 0) next();
      // ---- walk
      let vT = 0, turn = 0;
      if (state === 'walk' && hurtT < 0 && roarT < 0) {
        dir.x = goal.x - a.x; dir.z = goal.z - a.z; const d = Math.hypot(dir.x, dir.z) || 1; dir.x /= d; dir.z /= d;
        if (moved || wet) {
          if (wet) { // follow the shore, not the chord
          const p = arcP(a.x, a.z), q = p + clamp(wrap(arcP(goal.x, goal.z) - p), -0.24, 0.24); if (d > 3) { dir.x = LAKE.x + Math.sin(q) * arcRR - a.x; dir.z = LAKE.z - Math.cos(q) * arcRR - a.z; const l = Math.hypot(dir.x, dir.z) || 1; dir.x /= l; dir.z /= l; }
          } else for (const q of h.posts) { const dx = a.x - q.x, dz = a.z - q.z, l = Math.hypot(dx, dz) || 1, w = smooth(q.r + 4.5, q.r + 1.2, l) * 2.2; dir.x += dx / l * w; dir.z += dz / l * w; }
          for (const o of kit.others(me)) if (o.a && !(o.gh && o.gh.on)) { const dx = a.x - o.a.x, dz = a.z - o.a.z, l = Math.hypot(dx, dz) || 1, n = C.body + (o.r || 1), w = smooth(n + 3, n, l) * 1.6; dir.x += dx / l * w; dir.z += dz / l * w; if (w > 0.8) stuck += dt; } // own steering: kit.steer pulls to the kind's spot
        } else kit.steer(me, dir, C.pad);
        const w = wrap(Math.atan2(dir.x, dir.z) - a.yaw); turn = clamp(w * 0.7, -0.36, 0.36) * (1 + 0.3 * anger); vT = C.speed * (1 + 0.4 * anger) * smooth(0.3, 3.5, d) * Math.max(0.24, smooth(1.7, 0.4, Math.abs(w))) + 0.12;
        if (d < 1.3 || stuck > 2.5) { T = Math.min(T, 0); vT = 0; stuck = 0; }
        if (st < 0.4 && a.speed < 0.05) vT = turn = 0; // gathers itself first: see the push-off below
      }
      if (on) { turn = clamp(d.turn, -2, 2); vT = clamp(d.v, -1, 1.6 * 1.4 * C.speed); }
      a.yawRate = damp(a.yawRate, turn, on ? 3 : 1.7, dt); a.yaw += a.yawRate * dt; a.speed = damp(a.speed, vT, hurtT >= 0 ? 6 : on ? 2.6 : vT > a.speed ? 1 : 1.6, dt); if (Math.abs(a.speed) < 0.03 && !vT) a.speed = 0; // admin default: brisker in a fight
      const pk = Math.exp(-3.1 * dt); push.x *= pk; push.z *= pk; const px = push.x + (on ? d.sx : 0), pz = push.z + (on ? d.sz : 0), nx = a.x + (Math.sin(a.yaw) * a.speed + px) * dt, nz = a.z + (Math.cos(a.yaw) * a.speed + pz) * dt;
      if (okay(nx, nz) || !okay(a.x, a.z) && edgeSafe(h, a, nx, nz)) { a.x = nx; a.z = nz; } else { a.speed *= Math.exp(-6 * dt); push.x = push.z = 0; if (state === 'walk') { stuck += dt * 2; a.yaw += clamp(wrap(Math.atan2((wet ? LAKE.x + Math.sin(arcP(a.x, a.z)) * 20.4 : h.px) - a.x, (wet ? LAKE.z - Math.cos(arcP(a.x, a.z)) * 20.4 : h.pz) - a.z) - a.yaw), -1, 1) * 0.35 * dt; } }
      // ---- one foot under direct control: stomp and scratch
      for (let i = 0; i < 2; i++) { const l = legs.L[i]; if (l.driven) continue; /* the fight has this foot */ const up1 = planted && i === foot && st > 0.55 && hurtT < 0 && mute < 1 && (state === 'stomp' ? st < 1.65 : T > 0.7); if (up1 !== l.hold) { l.hold = up1; if (up1) l.hy = l.hzo = l.hp = 0; }
        if (up1 && state === 'stomp') { const u = hump(0.55, 1.25, 1.55, 1.68, st); l.hy = 0.34 * hipH * u * s; l.hzo = 0.12 * hipH * u * s; l.hp = 0.3 * u; }
        else if (up1) { const w = (st - 0.55) * 4.4; l.hzo = (0.05 - 0.2 * Math.cos(w)) * hipH * 0.7 * s * -1; l.hy = (0.03 + 0.12 * Math.max(0, Math.sin(w + Math.PI))) * hipH * s; l.hp = 0.3 + 0.3 * Math.sin(w); if (Math.floor(w / TAU) > Math.floor((w - 4.4 * dt) / TAU)) kit.say(who, 'dig', l.pos, false); }
        if (up1) { l.hy *= live; l.hp *= live; l.hzo *= live; } }
      if (!on && state === 'stomp' && said < 1 && st > 1.8) { said = 1; heave.v -= 2.4; crouch.v -= 1.2; hP.v += 1; t2.copy(legs.L[foot].pos); kit.say(who, 'stomp', t2, true); rig.startPulse(0.8, 1, 0.8 + anger); }
      const lifted = ease(0, planted ? live * (state === 'stomp' ? hump(0.05, 0.6, 1.6, 2.1, st) : hump(0.05, 0.6, C.tricks.scratch - 0.8, C.tricks.scratch - 0.1, st)) : 0, dt);
      // ---- feet, then the body on them
      if (stagger > 0.2) for (const l of legs.L) if (l.swing) l.dur = Math.min(l.dur, 0.4); // a slow walking step becomes a catch step
      if (!legs.moving && legs.settled()) for (const l of legs.L) if (l.reach > 1.004 && !l.hold && !planted) { legs.begin(l, 0.36); break; } // pushed further than the leg is long: that foot comes along at once
      legs.update(dt, a); // backing off, shoves and turns on the spot are stepped out there
      // a lifting or landing leg keeps its stance length and only then shortens to the swing's: no knee snap at either end
      let fold = planted ? 0.68 : 0.84;
      for (let i = 0; i < 2; i++) { const l = legs.L[i]; if (l.driven) fold = Math.min(fold, r0[i] * 0.995) - 0.16 * smooth(0, 0.3 * hipH * s, l.lift); else if (!l.swing) { if (!l.hold) r0[i] = l.reach || 0.84; } else if (!planted) fold = Math.min(fold, lerp(Math.min(0.84, r0[i] * 0.995), 0.84, smooth(0, 0.45, l.u) * (1 - smooth(0.6, 1, l.u)))); } // both can be in the air at once: the more stretched-out limit would snap the other knee
      legs.cfg.minLen = fold;
      for (const l of legs.L) if (l.swing) l.nrm.lerp(legs.normal(l.to, under), smooth(0.45, 1, l.u)).normalize(); // the sole meets the slope in the air: no flick and no toe skid on landing
      // start: the weight drops and rocks forward; stop: it runs on a little and settles back
      const moving = Math.abs(a.speed) > 0.2;
      if (state === 'walk' && st - dt <= 0 && a.speed < 0.05) { crouch.v -= 0.7; tip.v -= 0.3; hP.v += 0.6; }
      if (going && !moving && hurtT < 0) { tip.v += 0.35; heave.v -= 0.6; hP.v += 0.5; for (let i = 0; i < 4; i++) tP[i].v -= 0.25; }
      going = moving;
      a.y = damp(a.y, legs.meanY(), 3.2, dt);
      const e = 1.6 * s, y1 = groundY(a.x + Math.sin(a.yaw) * e, a.z + Math.cos(a.yaw) * e) ?? a.y, y0 = groundY(a.x - Math.sin(a.yaw) * e, a.z - Math.cos(a.yaw) * e) ?? a.y; slope = damp(slope, -Math.atan2(y1 - y0, 2 * e) * 0.55, 1.6, dt);
      let sd = 0; for (const l of legs.L) if (l.swing) sd += (l.hx > 0 ? -1 : 1) * Math.sin(Math.PI * l.u); if (lifted > 0) sd = lifted * (foot ? 1.7 : -1.7); // over the leg that carries
      gait = damp(gait, smooth(0.1, 0.8, Math.abs(a.speed)), 2.5, dt); const f = legs.phase, bob = Math.cos((f - legs.duty / 2) * 2 * TAU) * gait;
      spring(sway, sd, 3.4, 0.62, dt); spring(heave, 0, 6.5, 0.32, dt); spring(crouch, 0, 5.2, 0.42, dt); spring(roll, 0, 5, 0.4, dt); spring(tip, 0, 5, 0.45, dt); spring(shX, 0, 5.4, 0.42, dt); spring(shZ, 0, 5.4, 0.45, dt); spring(twist, 0, 4.4, 0.4, dt);
      // ---- roar: fill the chest, load, then all of it forward and held
      let inh = 0, thr = 0, coil = 0; if (roarT >= 0) { roarT += dt * roarV * (hurtT >= 0 && roarT < 1 ? 1.45 : 1); const r = roarT; inh = hump(0, 0.8, 1, 2.6, r); coil = hump(0, 0.75, 0.9, 1.35, r); thr = hump(0.85, 1.3, 2.9, 3.9, r); inh *= live; coil *= live; thr *= live; if (!on && !roared && r > 0.95) { roared = true; heave.v -= 0.7; cry(C.roar); if (wet) splash(true); } if (r > 4) { roarT = -1; if (state === C.roar) set('look', 2 + R() * 2); } }
      inh = ease(1, inh, dt); coil = ease(2, coil, dt); thr = ease(3, thr, dt);
      const quake = thr * Math.sin(t * 26) * (0.7 + 0.5 * anger);
      // ---- small acts
      const yawn = ease(4, state === 'yawn' ? live * hump(0.4, 1.3, 2.3, 3.1, st) : 0, dt), shk = ease(5, state === 'shake' ? live * hump(0.35, 0.8, 1.7, 2.6, st) : 0, dt), wetS = Math.sin(t * 17) * shk, dip = ease(6, state === 'dip' ? live * hump(0.2, 1.6, 3.6, 3.85, st) : 0, dt), up = ease(7, state === 'dip' ? live * hump(3.6, 3.95, 4.5, 5.6, st) : 0, dt);
      growl = damp(growl, 0, 0.7, dt); const snarl = ease(8, live * Math.max(growl, state === 'growl' || state === 'hiss' ? hump(0.1, 0.6, 1.9, 2.6, st) : 0), dt); shiver = damp(shiver, !on && state === 'shiver' && T > 0.8 ? 1 : 0, on ? 9 : 2.5, dt); if (on) said = 9; // no more cries from the dropped trick
      if (state === 'yawn' && said < 1 && st > 0.7) { said = 1; cry('yawn'); }
      if (state === 'shake' && said < 2 && st > 0.6 + said * 0.7) { said++; if (wet) { splash(said < 2); kit.say(who, 'splash', t2, false); } else if (said < 2) kit.chat(who, C.grumble, headPos(rig, t2)); }
      if (state === 'dip') { if (said < 1 && st > 1.45) { said = 1; if (wet) splash(false); } if (said < 2 && st > 3.68) { said = 2; heave.v += 0.5; cry('snap'); if (wet) splash(true); } }
      if ((state === 'growl' || state === 'hiss') && said < 1 && st > 0.3) { said = 1; cry(state); } if (state === 'shiver' && said < 1 && st > 1.2) { said = 1; kit.chat(who, 'hiss', headPos(rig, t2)); }
      if (state === 'sniff' && said < 3 && st > 1.3 + said * 1.05) { said++; kit.chat(who, 'sniff', headPos(rig, t2)); }
      const nose = Math.max(dip, state === 'sniff' ? live * hump(0.1, 1.5, C.tricks.sniff - 1.3, C.tricks.sniff, st) * (delay < 0 && follow < 2.5 ? 0.35 : 1) : 0); low = damp(low, nose, nose > low ? 2.6 : state === 'dip' ? 9 : 2, dt);
      // ---- hips
      breathPh += dt * (1.25 + 1.5 * anger + 0.5 * gait + 1.6 * fire); const breath = Math.sin(breathPh), root = rig.c.root, H = B.hips, h0 = rig.rp.hips;
      const drop = -legs.drop / s - hipH * (0.03 + 0.17 * low + 0.1 * thr + 0.05 * coil + 0.05 * snarl + 0.03 * lifted) + crouch.x * 0.45 + heave.x * 0.5 + bob * 0.02 * hipH + breath * 0.012 * hipH * 0.5;
      root.position.set(a.x, a.y, a.z); root.rotation.set(0, a.yaw, 0);
      H.position.set(h0.x + sway.x * 0.06 * hipH + shX.x + wetS * 0.05, h0.y + drop, h0.z - 0.16 * low - 0.28 * coil + 0.2 * thr - 0.12 * snarl + shZ.x);
      base.fill(0); base[0] = slope + tip.x + 0.02 * gait - 0.07 * coil + 0.13 * thr - 0.07 * inh * (1 - thr) + 0.06 * snarl - 0.05 * yawn - 0.12 * up + crouch.x * -0.08;
      const kG = low > 0.01 ? rig.reach(base, GR, ((wet ? LAKE.y - 0.35 : (groundY(a.x + Math.sin(a.yaw) * C.ahead, a.z + Math.cos(a.yaw) * C.ahead) ?? a.y) + 0.3) - a.y) / s - drop) * low : 0;
      const hp = base[0] + GR[0] * kG, rl = roll.x - sway.x * 0.035 + wetS * 0.09;
      rig.rot('hips', hp, sway.x * 0.05 + twist.x + wetS * 0.03, rl); rig.rot('spine1', GR[1] * kG + bob * 0.01, -sway.x * 0.04 - twist.x * 0.35, -roll.x * 0.25 - wetS * 0.05); rig.rot('spine2', GR[2] * kG, -sway.x * 0.03 + gz.y * 0.05, wetS * 0.09 + shiver * 0.012 * Math.sin(t * 31));
      const cP = GR[3] * kG - 0.05 * inh + 0.06 * thr; rig.rot('chest', cP, gz.y * 0.1, -wetS * 0.08 + shiver * 0.012 * Math.sin(t * 31 - 1)); rig.breathe(0.012 * (1 + anger) * breath + 0.06 * inh * (1 - 0.6 * thr) + 0.03 * yawn);
      // ---- eyes: the arrow first, then the noise, now and then the archer
      eyeT -= dt; if (eyeT < 0) { eye = eye ? 0 : 1; eyeT = eye ? 2.5 + R() * 2.5 : 4 + R() * 6; }
      let has = false, k = 1.4; if (on && d.gaze > 0) { gaze.lerp(d.look, 1 - Math.exp(-7 * dt)); has = true; k = 4.5; } else if (delay < 0 || hurtT >= 0) { if (world.arrowOn) { gaze.lerp(world.arrow, 1 - Math.exp(-5 * dt)); has = true; k = 3; } else if (alarm > 0) { gaze.lerp(noise, 1 - Math.exp(-6 * dt)); has = true; k = 2.4; } else if (world.riding && a.speed < 2) { gaze.lerp(ctx.camera.position, 1 - Math.exp(-3 * dt)); has = true; } else if (eye || hurtT >= 0) { gaze.lerp(h.id === (ctx.station | 0) ? kit.archerPos() : world.view, 1 - Math.exp(-2.5 * dt)); has = true; } }
      if (has) { lookAngles(rig, a.yaw, gaze, LA); if (on) { LA.y *= d.gaze; LA.p *= d.gaze; } if (Math.abs(LA.y) > 2.5) has = false; } // behind its back: does not break its neck
      const calmK = (1 - 0.85 * low) * (1 - 0.7 * thr), wl = Math.sin(t * 0.37) * 0.42 + Math.sin(t * 0.21 + 2) * 0.3; // slow search left and right
      gz.y = damp(gz.y, ((has ? clamp(LA.y, -1.25, 1.25) : wl * (state === 'look' ? 1 : 0.4) + a.yawRate * 1.6) + (state === 'sniff' ? 0.3 * Math.sin(st * 1.3) / 0.15 * low * 0.3 : 0)) * calmK, k, dt); gz.p = damp(gz.p, has ? clamp(LA.p, -0.6, 0.6) : C.level + 0.05 * Math.sin(t * 0.33), k, dt);
      // ---- neck: each joint a softer spring than the one before
      let sP = hp + (GR[1] + GR[2]) * kG + cP, sY = gz.y * 0.15 + twist.x * 0.65; const stiff = 1 + 0.6 * thr + 0.9 * (up + stagger * 0.5), nod = Math.sin(f * 2 * TAU + 0.7) * gait * 0.035;
      for (let i = 0; i < nn; i++) { const w = (5 - 0.45 * i) * stiff, u = nn > 1 ? i / (nn - 1) : 0;
        spring(pit[i], GR[4 + i] * kG + C.coil[i] * (coil + 0.6 * up) + C.thrust[i] * thr + C.snarl[i] * snarl - 0.16 * yawn - 0.08 * inh * (1 - thr) + nod * (i ? -1 : 1) - hp * 0.3 / nn * (1 - low) + 0.02 * Math.sin(t * 0.6 - i * 0.6), w, 0.6, dt);
        spring(yaw[i], gz.y * lerp(0.26, 0.2, u) - sway.x * 0.02 + wetS * 0.12, w, 0.62, dt); rig.rot(NK[i], pit[i].x + quake * 0.008, yaw[i].x, -yaw[i].x * 0.14 + wetS * 0.1); sP += pit[i].x; sY += yaw[i].x; }
      const sway2 = thr * 0.13 * Math.sin(roarT * 2.6 + side); // the roar is swept over the land
      spring(hP, lerp(gz.p, C.lowHead, low) + 0.55 * -coil + C.roarHead * thr * (1 - 0) - 0.5 * yawn - 0.5 * up + 0.12 * snarl - (state === 'sniff' ? low * 0.06 * Math.sin(st * 11) : 0), 5.6 * stiff, 0.6, dt); spring(hR, 0.12 * Math.sin(t * 0.29) * (state === 'look' ? 1 : 0.3) + wetS * 0.4 - rl * 0.5 + sway2, 5.5, 0.5, dt);
      rig.rot('head', clamp(hP.x - sP, -1.15, 1.2), clamp(gz.y - sY + sway2, -0.55, 0.55), hR.x);
      // ---- jaw
      yelp = damp(yelp, 0, 4.2, dt); const gape = Math.min(1, thr * 1.05) * (1 + 0.05 * Math.sin(t * 23)) + yelp * 0.6 + yawn * 0.85 + snarl * (0.24 + 0.03 * Math.sin(t * 34)) + (state === 'dip' ? 0.42 * hump(2.7, 3.35, 3.55, 3.66, st) + 0.3 * hump(4.2, 4.35, 4.4, 4.5, st) : 0) + gait * 0.05 + anger * 0.09 * (0.5 + 0.5 * breath);
      spring(jaw, 0.015 + C.jaw * gape, state === 'dip' ? 26 : 12, 0.72, dt); rig.rot('jaw', clamp(jaw.x, 0, C.jaw * 1.15));
      // ---- tail: the counterweight. Heavy, late, never quite still; lashes when it has been hit
      const lash = anger * 0.13 * Math.sin(t * 2.3); for (let i = 0; i < 4; i++) { const w = (4 - 0.45 * i) * (1 + 0.25 * anger + 0.5 * stagger);
        spring(tY[i], -a.yawRate * (0.35 + 0.16 * i) + Math.sin(t * 0.7 - i * 0.65) * (0.03 + 0.016 * i) - sway.x * (0.05 + 0.025 * i) - twist.x * 0.4 + wetS * (0.1 + 0.06 * i) + (i ? 0.7 + 0.3 * i : 0.6) * anger * 0.13 * Math.sin(t * 2.3 - i * 0.7) + lash * 0.1, w, 0.44, dt);
        spring(tP[i], (i ? 0.02 : -hp * 0.75) - heave.x * 0.05 * (1 + i) + (i ? 0.04 : 0.02) * coil - (i ? 0.05 : 0.08) * thr + 0.02 * Math.sin(t * 0.5 - i * 0.7) + C.tail, w, 0.45, dt); rig.rot('tail' + (i + 1), tP[i].x, tY[i].x, shiver * 0.01 * Math.sin(t * 31 - i)); }
      root.updateMatrixWorld(true); legs.solve(dt, a.yaw);
      rig.skin(dt, R, Math.max(thr * 0.35, yawn * 0.95, shk * 0.9, yelp * 0.9, snarl * 0.3, wet ? dip * 0.6 : 0)); rig.glow.value += anger * (0.35 + 0.25 * Math.sin(breathPh)) + shiver * (0.5 + 0.35 * Math.sin(t * 9)) + thr * (0.3 + 1.1 * anger) + fire * (0.5 + 0.25 * Math.sin(breathPh)); // skin() writes glow anew every step
    },
  };
  me.CHEST = Math.max(0, me.SPH.findIndex((q) => q[0] === 'chest')); me.reset(); return me;
}
// Outside its allowed place (moved there by a visit or a push): only steps that lead back to the middle count.
const edgeSafe = (h, a, x, z) => groundY(x, z) !== null && Math.hypot(x - h.px, z - h.pz) <= Math.hypot(a.x - h.px, a.z - h.pz);

/** Big hunter: patrols with a level head, sniffs, stamps, yawns, and roars so the island hears it. */
export const createRex = (kit) => giant(kit, {
  kind: 'rex', shape: REX, scale: 1, seed: 311, bound: [0, 3, -0.7, 8.5], r: 3.8, body: 2.8, pad: 2.4, speed: 1.25, footZ: 0.16, thud: 0.75, lift: 1.7, tail: 0, level: 0.02, snout: 1.1, ahead: 4,
  reach: [0.34, 0.05, 0.06, 0.12, 0.42, 0.36, 0], lowHead: 0.85, coil: [-0.3, -0.26], thrust: [0.42, 0.2], snarl: [0.24, 0.08], roarHead: -0.36, jaw: 0.74,
  roar: 'roar', grumble: 'growl', nose: 'sniff', warn: ['growl', 'stomp'], say: ['growl', 'sniff', 'growl', 'roar'], voices: { roar: 'roar', growl: 'growl', stomp: 'stomp', sniff: 'sniff', yawn: 'yawn' },
  tricks: { roar: 5, stomp: 3.2, sniff: 6, yawn: 3.4, scratch: 4.6, growl: 2.8 }, odds: { roar: 0.24, sniff: 0.28, stomp: 0.18, yawn: 0.12, scratch: 0.1, growl: 1 },
  SPH: [['hips', 1.15], ['spine2', 1.1], ['chest', 0.95], ['head', 0.9], ['tail1', 0.7], ['BLLo', 0.5], ['BRLo', 0.5]],
});
/** Spinosaurus: wades along the near shore of the lake, fishes, lets the sail shine. On island 0 it does the same on grass. */
export const createSpino = (kit) => giant(kit, {
  kind: 'spino', shape: SPINO, scale: 1, seed: 331, wade: true, bound: [0, 3.2, -0.5, 9.2], r: 4.2, body: 3, pad: 2.4, speed: 1.05, footZ: 0.3, thud: 0.6, lift: 1.9, tail: 0.01, level: 0.08, snout: 1.3, ahead: 5,
  reach: [0.2, 0.04, 0.05, 0.12, 0.4, 0.42, 0.3, 0], lowHead: 0.8, coil: [-0.2, -0.24, -0.18], thrust: [0.3, 0.26, 0.05], snarl: [0.18, 0.16, 0.02], roarHead: -0.24, jaw: 0.6,
  roar: 'bellow', grumble: 'hiss', nose: 'dip', warn: ['hiss', 'bellow'], say: ['hiss', 'snap', 'bellow', 'splash'], voices: { hiss: 'hiss', bellow: 'bellow', snap: 'dip', splash: 'shake' },
  tricks: { bellow: 5, dip: 6, shiver: 4.6, shake: 3, hiss: 2.8 }, odds: { dip: 0.38, shiver: 0.24, shake: 0.14, bellow: 0.12, hiss: 1 },
  SPH: [['hips', 1.2], ['spine2', 1.4], ['chest', 1.1], ['head', 0.85], ['tail1', 0.8], ['BLLo', 0.5], ['BRLo', 0.5]],
});

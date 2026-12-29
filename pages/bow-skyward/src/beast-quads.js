// Skyward four-legged beasts: horn-face and plate-back (maker Q). One shared body `quad`, two characters on top.
// Order inside one step: brain -> locomotion -> foot planner -> pose -> leg IK, like the long-neck in dinos.js.
// A character only fills M (where to go) and P (pose wishes). Every wish runs through a spring, so any trick can be cut off at any moment.
// Model space: facing +Z, up +Y, left = +X. Rotation signs: +x nose down (a tail goes up), +y turn left, +z left side up.
import { TAU, clamp, lerp, smooth, groundY, LAKE } from './layout.js';
import { SPOTS } from './kinds.js';
import { HORN } from './shape-horn.js';
import { PLATE } from './shape-plate.js';
import { V, damp, wrap, hump, UP, sp, spring, Rig, Legs, headPos, lookAngles, LA, dangle, makeGhost, HIT, t1, t2, q3 } from './dinorig.js';
import { makeDrive, clearDrive, hang, undrive, unhang, forget, keepPose } from './drive.js';

const BL = 0, FL = 1, BR = 2, FR = 3, NL = V();
const WISH = ['hp', 'hr', 'hy', 'low', 'x', 'nk', 'head', 'gy', 'hr2', 'jaw', 'tw', 'tp', 'ts', 'lid', 'shake']; // trick wishes that fade out when a fight takes over

// The shared planner only walks forward. These two also turn on the spot and back off, so feet follow the signed speed and the turn.
class QuadLegs extends Legs {
  update(dt, a) {
    const c = this.cfg, s = this.rig.s, fx = Math.sin(a.yaw), fz = Math.cos(a.yaw), sx = a.sx || 0, sz = a.sz || 0, shove = Math.hypot(sx, sz), vx = fx * a.speed + sx, vz = fz * a.speed + sz, sp0 = Math.hypot(vx, vz), g = sp0 + Math.abs(a.yawRate) * c.arm, v = g / Math.sqrt(s), stride = (c.stride0 + c.stride1 * v) * s * (a.speed < -0.05 || shove > 0.2 ? 0.75 : 1), dir = a.speed < 0 ? -1 : 1, ux = sp0 > 0.05 ? vx / sp0 : fx * dir, uz = sp0 > 0.05 ? vz / sp0 : fz * dir; // u = the way the body really travels
    this.a = a; undrive(this.rig); if (unhang(this.rig)) { a.y = groundY(a.x, a.z) ?? a.y; this.reset(a); } // put down again: the feet go under the body
    const D = this.rig.drive; for (const l of this.L) { // a foot the fight lifts, as in Legs.update
      const q = D && D.k > 0.02 && D.lift[l.n], up = q ? q[0] * D.k : 0, fw = q ? q[1] * D.k : 0;
      if (Math.abs(up) > 0.01 || Math.abs(fw) > 0.02) { l.hold = l.driven = true; l.hy = Math.max(0, up) * s; l.hzo = fw * s; l.hp = 0.5 * smooth(0, 0.4 * (l.a + l.b), up); } else if (l.driven) l.hold = l.driven = false;
    }
    this.duty = lerp(c.dutyWalk, c.dutyRun, smooth(c.vWalk, c.vRun, v)); this.freq = g / stride;
    const trot = 0.25 * smooth(c.vWalk, c.vRun, v); this.L[FL].off = 0.75 - trot; this.L[FR].off = 0.25 - trot; // walk: one foot after the other. Trot: diagonal pairs
    this.vx = vx; this.vz = vz; const was = this.moving; this.moving = g > c.vMin;
    if (this.moving && !was) { // the foot left furthest behind goes first
      let best = this.L[0], bz = 1e9; for (const l of this.L) { this.home(l, a.x, a.z, a.yaw, t1); const d = (l.pos.x - t1.x) * ux + (l.pos.z - t1.z) * uz; if (d < bz && !l.swing && !l.hold) { bz = d; best = l; } }
      this.phase = this.duty - best.off + 0.001; this.phase -= Math.floor(this.phase);
    }
    if (this.moving) { this.phase += this.freq * dt; this.phase -= Math.floor(this.phase); }
    let up = 0; for (const l of this.L) if (l.swing || l.hold) up++;
    const stance = this.moving ? Math.min(1.3, this.duty / this.freq) : 0; // capped: at a crawl the next print must not run ahead
    if (!this.moving && !up && !this.lying) { // standing: one tidy step at a time
      let w = null, wd = c.settle * s; for (const l of this.L) { this.home(l, a.x, a.z, a.yaw, t1); const d = Math.hypot(l.pos.x - t1.x, l.pos.z - t1.z) + Math.abs(wrap(a.yaw - l.yaw)) * c.settle * s * 0.9; if (d > wd) { wd = d; w = l; } }
      if (w) { this.begin(w, c.settleDur); up++; }
    }
    for (const l of this.L) {
      if (l.hold) { this.home(l, a.x + fx * l.hzo, a.z + fz * l.hzo, a.yaw, t1); l.pos.x = damp(l.pos.x, t1.x, 14, dt); l.pos.z = damp(l.pos.z, t1.z, 14, dt); this.ground(l.pos, a.y); l.lift = damp(l.lift, l.hy, 18, dt); l.pitch = damp(l.pitch, l.hp, 14, dt); l.yaw = a.yaw; l.swing = false; continue; }
      if (!l.swing) {
        l.lift = Math.max(0, l.lift - (0.8 + 8 * l.lift / s) * dt * s); const f = (this.phase + l.off) % 1; let pt = 0;
        if (this.moving) {
          this.home(l, a.x, a.z, a.yaw, t1); const off = Math.hypot(t1.x - l.pos.x, t1.z - l.pos.z), back = (t1.x - l.pos.x) * ux + (t1.z - l.pos.z) * uz;
          pt = c.toeOff * smooth(0.5, 1, f / this.duty) * clamp(back * dir / (0.3 * stride), 0, 1); // heel peels off while the toe stays
          const late = off > stride * this.duty * 0.5 + c.over * s || l.reach > 1.02 && back > 0;
          if (up < (l.reach > 1.02 ? 3 : 2) && (f >= this.duty && f < 0.97 || late)) { this.begin(l, Math.min(c.maxDur, (1 - this.duty) / this.freq)); up++; } // two feet stay down, one only when a leg has run out
        }
        l.pitch = damp(l.pitch, pt, 16, dt);
      }
      if (l.swing) {
        if (this.moving) l.dur = Math.min(l.dur, Math.max(0.16, (1 - this.duty) / this.freq * 1.15));
        l.u = Math.min(1, l.u + dt / l.dur); const rem = (1 - l.u) * l.dur + stance * 0.5, y2 = a.yaw + a.yawRate * rem * 0.85;
        if (l.u < 0.9 || !l.to.y) { this.home(l, a.x + (Math.sin(y2) * a.speed + sx) * rem, a.z + (Math.cos(y2) * a.speed + sz) * rem, y2, l.to); this.ground(l.to, l.from.y); }
        const e = l.u * l.u * (3 - 2 * l.u);
        l.pos.lerpVectors(l.from, l.to, e); l.yaw = l.yaw0 + wrap(y2 - l.yaw0) * e; const w = Math.max(0, Math.sin(Math.PI * Math.pow(l.u, 0.8))); l.lift = (c.lift0 + c.lift1 * v) * s * w * Math.sqrt(w); // soft off the ground and soft down
        l.nrm.lerp(l.u < 0.55 ? UP : this.normal(l.to, NL), Math.min(1, dt * 12)).normalize(); // the sole meets the slope before it lands
        l.pitch = damp(l.pitch, l.u < 0.45 ? c.curl * (0.35 + 0.65 * Math.min(1, v / c.vRun)) * smooth(0, 0.3, l.u) * dir : l.u < 0.9 ? -c.reachUp * dir : 0, 13, dt);
        if (l.u >= 1) { l.swing = false; l.lift = 0; l.pitch = Math.min(0, l.pitch); l.pos.copy(l.to); this.normal(l.pos, l.nrm); if (this.onStep) this.onStep(l, a); }
      }
    }
  }
  // Sinks the body just before a planted leg would run out of length, so no heel has to pop up in a jerk.
  solve(dt, yaw) {
    const s = this.rig.s, D = this.rig.drive, low = D && D.k > 0 ? (D.hy - D.squash * 0.12 * this.rig.rest.hips.y) * D.k * s : 0; let over = -9; for (const l of this.L) { // a foot in the air counts for the place it is about to land on
      if (l.hold || l.swing && l.u < 0.2) continue; const p = t1.setFromMatrixPosition(l.up.matrixWorld), T = t2; p.y += low; if (l.swing) { const r = (1 - l.u) * l.dur; T.copy(l.to); T.y += l.sole * s; p.x += this.vx * r; p.z += this.vz * r; } else this.ankle(l, l.pitch, T);
      const m = (l.a + l.b) * s * 0.965, r = Math.min(m * 0.6, Math.hypot(p.x - T.x, p.z - T.z)); let e = p.y - T.y - Math.sqrt(m * m - r * r); if (l.swing && e > 0) e *= smooth(0.2, 0.85, l.u); over = Math.max(over, e); }
    this.give = clamp(damp(this.give, this.give + over, over > 0 ? 18 : 2.2, dt), 0, lerp(0.3, 0.13, smooth(1, 2, Math.hypot(this.vx, this.vz))) * (this.L[0].a + this.L[0].b) * s); // in a trot the heels roll instead
    super.solve(dt, yaw);
  }
}

// ================================================================ the shared body
function quad(kit, K) {
  const { ctx, world } = kit, rig = kit.make(K.shape, 1, K.who, K.bound), B = rig.B, s = rig.s, rest = rig.rest, ext = rig.extent, R = kit.stream((sd) => sd + K.seed), H = rest.BLUp.y, d = rig.drive = makeDrive();
  const arm = Math.hypot(rest.FLFt.x, Math.max(Math.abs(rest.FLFt.z), Math.abs(rest.BLFt.z)));
  const legs = new QuadLegs(rig, ['BL', 'FL', 'BR', 'FR'], [0, 0.75, 0.5, 0.25], { pole: [1, -1, 1, -1], arm, stride0: 0.44 * H, stride1: 0.24 * H, dutyWalk: 0.72, dutyRun: 0.54, vWalk: 1.2, vRun: 2.3, vMin: 0.09, settle: 0.14 * H, settleDur: K.stepT, maxDur: 0.95, over: 0.12 * H, lift0: 0.1 * H, lift1: 0.015 * H, toeOff: 0.3, curl: 0.5, reachUp: 0.14, maxRoll: 0.45, minLen: 0.52 });
  const a = { x: 0, z: 0, y: 0, yaw: 0, yawRate: 0, speed: 0, hop: 0 }, gh = makeGhost(), goal = V(), gaze = V(), at = V(), fear = V(), dir = { x: 0, z: 0 }, dart = { y: 0, p: 0, t: 0 }, spotAt = { x: 0, z: 0 };
  const TN = K.tail, chain = ['hips', 'spine1', 'spine2', 'chest', 'neck1', 'neck2', 'head'], eh = ext.jaw || ext.head; // the lower beak tip: the foremost point of the head may be a horn
  rig.headAbs = K.headAbs; rig.chain(chain, eh ? [eh.tipY - rest.head.y - 0.02, eh.maxZ - rest.head.z] : [-0.2, 0.7]);
  const snoutZ = (eh ? eh.maxZ : rest.head.z + 0.7) * 0.85, last = rest['tail' + TN], el = ext['tail' + TN], tipZ = el ? el.minZ - last.z : -0.7, tipY = el ? Math.max(el.minY - last.y, -0.3) : -0.1; // the end of the tail as it was really sculpted
  let belly = 1e9; for (const n of ['hips', 'spine1', 'spine2', 'chest']) if (ext[n]) belly = Math.min(belly, ext[n].minY); belly = clamp(belly, 0.3 * H, 0.6 * H); // how far the body can sink before it lies on the grass
  let leg0 = 0, sink0 = 0; for (const l of legs.L) { const d = rest[l.n + 'Up'].distanceTo(rest[l.n + 'Ft']); leg0 += d / 4; sink0 = Math.max(sink0, d - 0.955 * (l.a + l.b)); } // a leg sculpted straight gets a soft knee: a straight one snaps
  const springs = [], S = () => { const q = sp(); springs.push(q); return q; };
  const hipP = S(), hipR = S(), hipY = S(), low = S(), shift = S(), sway = S(), heave = S(), headP = S(), headY = S(), headR = S(), jaw = S(), pit = [S(), S(), S()], ny = [S(), S(), S()], tY = [], tP = []; for (let i = 0; i < TN; i++) { tY.push(S()); tP.push(S()); }
  const base = new Float32Array(7), P = {}, M = {}, L = legs.L, NS = [0.14, 0.27, 0.27];
  // q = the mind, shared with the character
  const q = { kit, K, rig, B, a, legs, L, R, H, P, M, goal, fear, belly, state: 'idle', st: 0, T: 0, u: -1, said: false, n: 0, foot: FL, side: 1, look: 0, cry: 0, last: '', swing: 0, swingT: 0, dt: 0 };
  let delay = 0, follow = 9, graze = 0, lie = 0, bodyPitch = 0, bodyRoll = 0, dip = 0, stuck = 0, flash = 0, gait = 0, seen = false, squat = 0, wasOn = false, fade = 0, wind = 0, rolling = 0;
  const last0 = new Float32Array(WISH.length);
  const home = () => kit.home(), mark = () => { const m = SPOTS[K.who][home().id]; spotAt.x = m[0]; spotAt.z = m[1]; return spotAt; };
  const set = q.set = (n, T) => { q.state = n; q.st = 0; q.T = T; q.u = -1; q.said = false; q.n = 0; };
  const say = q.say = (call, pos) => kit.say(K.who, call, pos || headPos(rig, at), true), chat = q.chat = (call) => kit.chat(K.who, call, headPos(rig, at));
  q.thud = (pos, call, k = 1) => { heave.v -= 1.1 * k; at.copy(pos); say(call, at); say('dig', at); }; // 'dig' = the dust
  q.once = (n, t) => { if (q.n === n && q.st >= t) { q.n++; return true; } return false; }; // beat n of a trick
  q.held = (i) => { const l = L[i]; if (Math.abs(a.speed) > 0.2 || l.swing) return null; l.hold = true; return l; };
  q.tailTip = (out) => { out.set(0, tipY * 0.5, tipZ).applyMatrix4(B['tail' + TN].matrixWorld); const g = groundY(out.x, out.z); if (g !== null && out.y < g + 0.4) out.y = g; return out; };
  // Room for the whole length: nothing hard at x,z.
  const room = q.room = (x, z, pad) => { const h = home(); if (!kit.dry(h, x, z)) return false; for (const p of h.posts) if (p.hard && Math.hypot(x - p.x, z - p.z) < p.hard + pad) return false; return true; };
  const calm = () => !gh.on && !d.on && (q.state === 'idle' || q.state === 'graze' || q.state === 'walk' || q.state === 'rest' || q.state === 'sit');
  const fresh = q.fresh = () => { let ok = false; for (let i = 0; i < 6 && !ok; i++) { kit.spot(K.who, R, goal, K.body); ok = Math.hypot(goal.x - a.x, goal.z - a.z) > 2.5; } return ok; };
  const place = () => { // side on to the archer, nose and tail clear of trees
    const st = home().st; for (let i = 0; i < 14; i++) { kit.spot(K.who, R, a, K.body); a.yaw = Math.atan2(st.x - a.x, st.z - a.z) + (R() < 0.5 ? 1 : -1) * (1.25 + R() * 0.45); const sx = Math.sin(a.yaw), cz = Math.cos(a.yaw); if (room(a.x + sx * K.nose, a.z + cz * K.nose, 0.9) && room(a.x - sx * K.back, a.z - cz * K.back, 0.6)) break; }
    a.yaw = wrap(a.yaw); a.y = groundY(a.x, a.z) ?? 0;
  };
  const trick = (n) => { const t = K.tricks[n]; if (!t) return false; q.last = n; q.foot = R() < 0.5 ? FL : FR; q.side = R() < 0.5 ? -1 : 1; set(n, t[1]); K.start?.(q, n); return true; };
  const next = () => {
    const night = ctx.U ? ctx.U.uNight.value : 0, r = R(), m = mark(), far = Math.hypot(a.x - m.x, a.z - m.z) > SPOTS[K.who][home().id][2] + 2;
    if (night > 0.55 && r < (q.state === 'rest' ? 0.85 : 0.35) && !far) return set('rest', 12 + R() * 12);
    if (!far && R() < 0.5 * kit.fun()) { let w = 0; for (const n in K.tricks) if (n !== q.last) w += K.tricks[n][0]; w *= R(); for (const n in K.tricks) if (n !== q.last && (w -= K.tricks[n][0]) <= 0) { trick(n); return; } } // never the same trick twice running
    if (far || r < 0.3) { if (fresh()) return set('walk', 24); }
    if (r < 0.74) return set('graze', 7 + R() * 8);
    q.look = R() < 0.5 ? 1 : 0; set('idle', 3 + R() * 4);
  };
  legs.onStep = (l) => { heave.v -= 0.16 + 0.18 * Math.abs(a.speed); if (ctx.camera ? l.pos.distanceTo(ctx.camera.position) < 80 : true) kit.emit('step', K.who, l.pos, false); }; // admin default: small steps, a big one shakes the camera while aiming

  const me = {
    who: K.who, kind: K.who, rig, a, legs, gh, drive: d, r: K.r, body: K.body, SPH: K.SPH, CHEST: K.CHEST, calm, trick, get state() { return gh.on ? 'ghost' : q.state; },
    reset() {
      gh.on = gh.back = false; gh.k = 0; rig.c.setGhost?.(0); rig.c.setFlash?.(0); rig.c.root.scale.setScalar(s); for (const v of springs) v.x = v.v = 0; for (const l of L) { l.hold = l.swing = false; l.to.y = 0; l.hy = l.hzo = l.hp = 0; }
      a.yawRate = a.speed = a.hop = 0; q.u = -1; q.n = q.cry = q.look = q.swing = q.swingT = 0; q.said = false; q.last = ''; q.side = 1; q.foot = FL; delay = graze = lie = bodyPitch = bodyRoll = dip = stuck = flash = gait = squat = 0; follow = 9; seen = false; dart.y = dart.p = dart.t = 0;
      legs.phase = legs.drop = legs.give = legs.freq = 0; legs.moving = false; rig.pulseT = -1; rig.pulseN = 0; rig.glowBoost = 0; rig.lid = 0; rig.blinkT = 1;
      forget(rig); clearDrive(d); wasOn = false; fade = wind = rolling = 0; a.sx = a.sz = 0; legs.lying = false;
      place(); legs.reset(a); goal.set(a.x, 0, a.z); gaze.set(a.x + Math.sin(a.yaw) * 9, a.y + 1.5, a.z + Math.cos(a.yaw) * 9); set(R() < 0.6 ? 'graze' : 'idle', 3 + R() * 5);
    },
    ghost() {
      if (gh.on) return false;
      clearDrive(d); keepPose(rig); wasOn = false; a.sx = a.sz = 0; legs.lying = false;
      Object.assign(gh, { on: true, back: false, t: 0, x: a.x, z: a.z, y: a.y, ph: R() * TAU, dir: R() < 0.5 ? -1 : 1, flip: -1, nextFlip: 9 + R() * 9, nextCall: 9 + R() * 10, cry: 0, gig: 0, kind: R() * 3 | 0 }); gh.lift.x = 0; gh.lift.v = 2.6; gh.sq.x = 0; gh.sq.v = gh.kind === 1 ? -6 : 5; gh.lean.x = 0; gh.lean.v = -3;
      for (const l of L) l.hold = l.swing = false; a.speed = 0; graze = lie = flash = 0; rig.c.setFlash?.(0); rig.startPulse(0.9, 3, 1.2); return true;
    },
    hurt(pos, left) { if (gh.on) return; clearDrive(d); wasOn = false; flash = 1; rig.startPulse(0.7 / (1 + 0.3 * Math.max(0, 3 - left)), 2, 1.6); this.startle(pos, 0); heave.v -= 1; q.cry = 1; say(K.cry); },
    startle(p, dl = 0) { if (gh.on || d.on || q.state === 'startle' && q.st < 1.2) return; fear.copy(p); delay = dl; set('startle', dl + 12); q.side = R() < 0.5 ? -1 : 1; q.foot = R() < 0.5 ? FL : FR; }, // the character ends it
    glance(dl = 0) { if (gh.on || d.on) return; delay = dl; follow = 0; if (q.state === 'graze') set('idle', 2.4 + R() * 2); if (q.state === 'idle') q.look = 1; },
    touch() { if (gh.on || d.on) return; rig.startPulse(1.1, 2, 1); q.side = R() < 0.5 ? -1 : 1; set('curious', 6); q.look = 1; q.cry = 0.7; say(K.soft); },
    voice(n) { if (!calm()) return false; const t = K.voices[n]; if (t && q.state !== 'walk' && q.state !== 'rest') return trick(t); q.cry = 0.8; say(n || K.soft); return true; },
    force(n, t, x, z) { if (n === 'ghost') return this.ghost(); if (n === 'startle') { if (x === undefined) { const p = kit.archerPos(); x = p.x; z = p.z; } at.set(x, a.y + 1, z); return this.startle(at, 0); } if (K.tricks[n]) { trick(n); if (t) q.T = t; } else { set(n, t || 8); if (n === 'walk' && x === undefined) fresh(); } if (x !== undefined) goal.set(x, 0, z); },

    float(dt, t) { // hangs in the air like something under water, a little lower and slower than the runners
      const g = gh, tt = t * 0.8 + g.ph, h = home(), m = mark(), p = kit.archerPos(), root = rig.c.root; g.t += dt; g.k = smooth(0.05, HIT, g.t); rig.c.setGhost?.(g.k);
      const e = smooth(0.8, 5, g.t), dm = Math.hypot(g.x - m.x, g.z - m.z); if (dm > 5 || !kit.dry(h, g.x, g.z)) { const w = 0.5 * e * dt / (dm || 1); g.x += (m.x - g.x) * w; g.z += (m.z - g.z) * w; } // strays float home
      for (const o of kit.others(me)) if (o.gh && o.gh.on) { const dx = g.x - o.a.x, dz = g.z - o.a.z, d = Math.hypot(dx, dz) || 1, n = K.body + 2.6; if (d < n) { const w = 0.35 * e * dt * (n - d) / d; g.x += dx * w; g.z += dz * w; } }
      a.x = g.x + e * (1.5 * Math.sin(tt * 0.24) + 0.5 * Math.sin(tt * 0.53 + 1)); a.z = g.z + e * (1.1 * Math.cos(tt * 0.21) + 0.4 * Math.sin(tt * 0.47));
      for (const o of h.posts) if (o.hard) { const dx = a.x - o.x, dz = a.z - o.z, d = Math.hypot(dx, dz) || 1, r0 = o.hard + K.body; if (d < r0) { const w = (r0 - d) * smooth(0, 3, g.t) / d; a.x += dx * w; a.z += dz * w; } }
      let gy = groundY(a.x, a.z) ?? a.y; if (h.lake && gy < LAKE.y) gy = LAKE.y; a.y = damp(a.y, gy, 2.5, dt);
      const ba = Math.atan2(p.x - a.x, p.z - a.z); a.yawRate = damp(a.yawRate, clamp(wrap(ba + g.dir * (1.25 + 0.4 * Math.sin(tt * 0.19)) - a.yaw) * 0.4, -0.35, 0.35) * e, 1.6, dt); a.yaw += a.yawRate * dt;
      if (g.flip >= 0) { g.flip += dt / 5; if (g.flip >= 1) g.flip = -1; } else if ((g.nextFlip -= dt) < 0) { g.nextFlip = 14 + R() * 16; g.flip = 0; } // a slow somersault, higher up so the nose clears the grass
      const u0 = clamp(g.t / 1.5, 0, 1), turn0 = TAU * u0 * u0 * (3 - 2 * u0), spinY = g.kind === 0 ? turn0 * g.dir : 0, flipX = (g.flip >= 0 ? TAU * smooth(0, 1, g.flip) * g.dir : 0) - (g.kind === 2 ? turn0 : 0), over = Math.max(g.flip >= 0 ? Math.sin(Math.PI * smooth(0, 1, g.flip)) : 0, g.kind === 2 ? Math.sin(Math.PI * u0) : 0);
      spring(g.lift, 1.15 + 0.2 * Math.sin(tt * 0.95) + over * K.over, 2.8, 0.55, dt); spring(g.sq, 0, 10, 0.28, dt); spring(g.lean, 0, 4, 0.4, dt); g.gig = damp(g.gig, 0, 1.1, dt); g.cry = damp(g.cry, 0, 1, dt);
      const w = clamp(0.1 * g.sq.x, -0.3, 0.3), jig = Math.sin(t * 16) * g.gig, cH = H * 0.95 * s, y = a.y + Math.max(0, g.lift.x) + cH + jig * 0.04;
      root.scale.set(s * (1 - w * 0.6), s * (1 + w), s * (1 - w * 0.6)); root.rotation.set(flipX + g.k * (0.08 * Math.sin(tt * 0.6) - 0.05) + g.lean.x * 0.2, a.yaw + spinY, g.k * 0.09 * Math.sin(tt * 0.5 + 1), 'YXZ'); q3.setFromEuler(root.rotation); t2.set(0, cH * (1 + w), 0).applyQuaternion(q3); root.position.set(a.x - t2.x, y - t2.y, a.z - t2.z);
      const sk = 1 - Math.exp(-(3 + 12 * smooth(0.4, 1.4, g.t)) * dt); B.hips.position.lerp(rig.rp.hips, sk); rig.soft('hips', 0.04 * Math.sin(tt * 1.1), 0.05 * Math.sin(tt * 0.9), 0, sk); rig.soft('spine1', 0.04 * Math.sin(tt * 1.1 - 0.5), 0.05 * Math.sin(tt * 0.9 - 0.5), 0, sk); rig.soft('spine2', 0.04 * Math.sin(tt * 1.1 - 0.9), 0.05 * Math.sin(tt * 0.9 - 0.9), 0, sk); rig.breathe(0.025 * Math.sin(tt * 1.2));
      lookAngles(rig, a.yaw, p, LA); const see = clamp(LA.y, -K.gaze, K.gaze) * (over > 0.05 || g.t < 1 ? 0.2 : 1); let sumP = 0, sumY = 0;
      for (let i = 0; i < 3; i++) { spring(pit[i], (i ? -0.05 : 0) + 0.08 * Math.sin(tt * 0.8 - i * 0.8), 3.4, 0.6, dt); spring(ny[i], see * NS[i] + 0.06 * Math.sin(tt * 0.8 - i * 0.8), 3.2, 0.6, dt); rig.rot(chain[i + 3], pit[i].x + (i ? 0 : jig * 0.04), ny[i].x, 0); sumP += pit[i].x; sumY += ny[i].x; }
      spring(headP, clamp(LA.p, -0.5, 0.5) * (over > 0.05 ? 0.2 : 1) - g.cry * 0.3, 3.6, 0.6, dt); spring(headY, see, 3.6, 0.6, dt); spring(headR, 0.18 * Math.sin(tt * 0.45) + jig * 0.15, 5, 0.6, dt); rig.rot('head', clamp(headP.x - sumP, K.headMin, 0.9), clamp(headY.x - sumY, -0.6, 0.6), headR.x);
      spring(jaw, 0.04 + g.cry * 0.45 + Math.abs(jig) * 0.3, 14, 0.7, dt); rig.rot('jaw', Math.max(0, jaw.x));
      for (let i = 0; i < TN; i++) { spring(tY[i], Math.sin(tt * 1.05 - i * 0.85) * (0.13 + 0.06 * i), 3.4, 0.45, dt); spring(tP[i], 0.07 + Math.sin(tt * 0.8 - i * 0.9) * 0.1, 3.4, 0.45, dt); rig.rot('tail' + (i + 1), tP[i].x, tY[i].x, 0); }
      dangle(rig, legs, tt, dt, 0.3 * g.k, 0.4 * g.k, 0.55 * g.k, 0.17 * g.k); root.updateMatrixWorld(true);
      if (g.t >= 0.5 && g.t - dt < 0.5) { g.cry = 1; say('wail'); } g.nextCall -= dt; if (g.nextCall < 0) { g.nextCall = 15 + R() * 15; g.cry = 1; if (R() < 0.5) { g.gig = 1; say('giggle'); } else say('wail'); }
      rig.skin(dt, R, 0.22);
    },

    step(dt, t) {
      if (gh.on) { this.float(dt, t); return; }
      if (d.carried) { hang(rig, legs, d, dt, t); return; }
      const on = d.on;
      if (on !== wasOn) { wasOn = on; if (on) { fade = 0.3; q.look = q.swing = 0; delay = -1; set('idle', 0); } else { q.look = 1; set('idle', 2.5); } } // the fight takes over, or hands back to a quiet look round
      const h = home(), x0 = q.state; q.dt = dt; delay -= dt; follow += dt; q.T -= dt; if (delay < 0 || x0 !== 'startle') q.st += dt; // a startle waits for its delay
      if (world.arrowOn && !seen) { seen = true; if (delay < 0) delay = 0.25 + R() * 0.3; } else if (!world.arrowOn) seen = false;
      // ---- brain
      M.v = M.turn = 0; M.acc = 1.4; M.max = K.turn; M.go = false;
      P.hp = P.hr = P.hy = P.low = P.x = P.nk = P.head = P.gy = P.hr2 = P.jaw = P.tw = P.tp = P.ts = P.lid = P.shake = 0; P.see = 1; P.w = 1; P.tw0 = 0;
      for (const l of L) l.hold = false;
      if (on) { // tricks fade out, legs do as told
        if (fade > 0) { fade = Math.max(0, fade - dt); for (let i = 0; i < WISH.length; i++) P[WISH[i]] = last0[i] * fade / 0.3; }
        P.w = 1.4; M.acc = K.acc; M.v = clamp(d.v, -1, 1.6 * K.run); M.turn = clamp(d.turn, -2.5, 2.5);
      } else if (q.state === 'walk') { if (this.toGoal(K.walk) < 0.9 || q.T < 0) { q.look = R() < 0.4 ? 1 : 0; if (R() < 0.6) set('graze', 6 + R() * 8); else set('idle', 2 + R() * 3); } }
      else if (q.state === 'startle' && delay >= 0) P.see = 1;
      else K.brain(q, dt, t);
      if (!on) { for (let i = 0; i < WISH.length; i++) last0[i] = P[WISH[i]]; if (q.T < 0) next(); }
      if (M.go) { const l = Math.hypot(M.x, M.z) || 1; dir.x = M.x / l; dir.z = M.z / l; kit.steer(me, dir, K.body); const w = wrap(Math.atan2(dir.x, dir.z) - a.yaw); M.turn = clamp(w * 1.6, -M.max, M.max); M.v *= Math.max(0.12, smooth(1.5, 0.35, Math.abs(w))); }
      // ---- get up before walking off; a start winds up first
      legs.lying = lie > 0.15 || low.x > 0.25;
      if (lie > 0.12 || !on && q.state !== 'startle' && low.x > 0.2) M.v = M.turn = 0;
      if (!M.v) wind = 0; else if (!on && !a.speed && q.state !== 'startle' && (wind += dt) < 0.3) { M.v = 0; P.hp -= 0.035; P.low += 0.03 * H; P.head -= 0.1; }
      // ---- stop short of rim, water, trunks, the archer and other animals. Turning on the spot always works
      const way = (M.v || a.speed) < 0 ? -1 : 1, reach = way > 0 ? K.nose : K.back * 0.8, sx = Math.sin(a.yaw) * way, cz = Math.cos(a.yaw) * way, ax = a.x + sx * reach, az = a.z + cz * reach;
      let block = !on && (!room(ax, az, 0.7) || kit.front(h, a.z) < 11.5 && cz * h.f < 0); // the fight picks its own ground
      if (!on && !block && (M.v || a.speed)) for (const o of kit.others(me)) { if (o.gh && o.gh.on) continue; const dx = o.a.x - a.x, dz = o.a.z - a.z, d = Math.hypot(dx, dz); if (d < K.body + Math.min(o.r || 1, 3) * 0.9 && dx * sx + dz * cz > 0) { block = true; break; } }
      if (block) { M.v = 0; M.acc = 4; stuck += dt; if (stuck > 2.5 && q.state === 'walk') { stuck = 0; q.T = 0; } } else stuck = 0;
      a.speed += clamp(M.v - a.speed, -M.acc * dt, M.acc * dt); if (!M.v && Math.abs(a.speed) < 0.02) a.speed = 0;
      a.yawRate = damp(a.yawRate, M.turn, 3.2, dt); if (!M.turn && Math.abs(a.yawRate) < 0.004) a.yawRate = 0; a.yaw += a.yawRate * dt; a.sx = on ? d.sx : 0; a.sz = on ? d.sz : 0; const px = a.x, pz = a.z; a.x += (Math.sin(a.yaw) * a.speed + a.sx) * dt; a.z += (Math.cos(a.yaw) * a.speed + a.sz) * dt;
      if (on && groundY(a.x, a.z) === null) { a.x = px; a.z = pz; a.speed = a.sx = a.sz = 0; } // never off the rim
      legs.update(dt, a);
      if (a.speed) rolling = a.speed; else if (rolling) { heave.v -= 0.25 * Math.min(1, Math.abs(rolling)); hipP.v += 0.14 * rolling; headP.v += 0.6 * rolling; rolling = 0; } // the weight runs on after a stop
      // ---- the body rides on the feet
      const back = (L[BL].pos.y + L[BR].pos.y) / 2, front = (L[FL].pos.y + L[FR].pos.y) / 2, len = Math.abs(L[FL].hz - L[BL].hz) || 2, wide = Math.abs(L[FL].hx - L[FR].hx) + 0.6; a.y = damp(a.y, (back + front) / 2, 5, dt);
      let side = 0; for (const l of L) if (l.swing) side += (l.hx > 0 ? -1 : 1) * Math.sin(Math.PI * l.u); else if (l.hold) side += (l.hx > 0 ? -1 : 1) * 0.9;
      const gs = Math.hypot(legs.vx, legs.vz), mv = smooth(0.1, 0.7, gs + Math.abs(a.yawRate) * 0.6), trot = smooth(1.3, 2.2, a.speed), breath = Math.sin(t * 1.35 + K.seed), f = legs.phase; gait = damp(gait, mv, 5, dt);
      spring(sway, side * (1 - 0.6 * trot), 4.5, 0.7, dt); spring(heave, 0, 9, 0.4, dt);
      bodyPitch = damp(bodyPitch, -Math.atan2(front - back, len) * 0.95, 4, dt); bodyRoll = damp(bodyRoll, Math.atan2((L[BL].pos.y + L[FL].pos.y - L[BR].pos.y - L[FR].pos.y) / 2, wide) * 0.5, 4, dt); dip = damp(dip, (back - front) / 2 * 0.95, 4, dt);
      const pause = Math.sin(q.st * 0.62 + K.seed) > 0.8 || world.arrowOn && delay < 0 ? 0.3 : 1; // head up now and then, and for every arrow
      graze = damp(graze, q.state === 'graze' && a.speed < 0.3 ? pause : 0, on || q.state === 'startle' ? 7 : 1.9, dt); lie = damp(lie, q.state === 'rest' ? 1 : 0, on || q.state === 'startle' ? 6 : 1.1, dt);
      const bob = Math.cos((f - legs.duty / 2) * 2 * TAU) * gait * lerp(0.008, 0.03, trot) * H, sh = Math.sin(t * 23) * P.shake;
      spring(hipP, bodyPitch + P.hp + bob * 0.05 - lie * 0.02, 5 * P.w, 0.75, dt); spring(hipR, bodyRoll + sway.x * 0.035 + P.hr, 6, 0.7, dt); spring(hipY, P.hy, 6, 0.7, dt); spring(low, P.low + lie * (belly - 0.04), 4 * P.w, 0.85, dt); spring(shift, P.x + sway.x * 0.05 * H, 6, 0.8, dt);
      const half = legs.moving ? Math.min(0.6 * leg0, 0.5 * legs.duty * gs / Math.max(legs.freq, 0.2) / s + 0.1 * H * mv) : 0; squat = damp(squat, leg0 - Math.sqrt(leg0 * leg0 - half * half), 5, dt); // long strides need a lower body
      const root = rig.c.root, p0 = rig.rp.hips, sink = -sink0 - squat - (legs.drop + legs.give) / s - Math.max(0, low.x) + dip / s + heave.x * 0.5 + bob + breath * 0.008 * (1 + lie * 2); root.position.set(a.x, a.y, a.z); root.rotation.set(0, a.yaw, 0); B.hips.position.set(p0.x + shift.x, p0.y + sink, p0.z);
      // ---- where to look: arrow, fright, rider, ring that was hit, archer, or just about
      let has = false; const tight = !on && world.arrowOn && delay < 0 && follow < 60;
      if (on) { if (d.gaze > 0) { gaze.copy(d.look); has = true; } }
      else if (delay < 0) {
        if (q.state === 'startle') { gaze.set(fear.x, a.y + 1.2, fear.z); has = true; } else if (tight) { gaze.lerp(world.arrow, 1 - Math.exp(-9 * dt)); has = true; } else if (world.riding && ctx.camera) { gaze.copy(ctx.camera.position); has = true; }
        else if (world.spotT < 2.5) { gaze.copy(world.spot); has = true; } else if (q.look && (q.state === 'idle' || q.state === 'curious' || q.state === 'sit')) { gaze.copy(kit.archerPos()); has = true; }
      }
      if (has) { lookAngles(rig, a.yaw, gaze, LA); dart.y = clamp(LA.y, -K.gaze, K.gaze) * (1 - 0.6 * smooth(2.2, 3.1, Math.abs(LA.y))); dart.p = clamp(LA.p, -0.5, 0.5); if (on) { dart.y *= d.gaze; dart.p *= d.gaze; } dart.t = 0.6; }
      else if ((dart.t -= dt) < 0) { dart.t = 1.2 + R() * 2.6; dart.y = (R() - 0.5) * (q.state === 'idle' || q.state === 'sit' ? 1.7 : 0.6); dart.p = (R() - 0.4) * 0.22; }
      const gy = dart.y * P.see * (1 - graze * 0.85) * (1 - lie * 0.4) + P.gy + a.yawRate * 0.3, gp = dart.p * P.see + P.head + lie * 0.14;
      // ---- neck: solved so the mouth meets the grass, whatever slope and body do
      base.fill(0); base[0] = hipP.x; let kg = 0;
      if (graze > 0.01) { const gx = a.x + Math.sin(a.yaw) * snoutZ * s, gz = a.z + Math.cos(a.yaw) * snoutZ * s; kg = rig.reach(base, K.GR, ((groundY(gx, gz) ?? a.y) - a.y) / s + 0.03 - sink) * graze; }
      const nod = Math.sin(f * 2 * TAU + 0.6) * gait * (1 - 0.5 * trot) * K.nod, nib = graze * Math.max(0, Math.sin(t * 3.6)) * (Math.sin(t * 0.9 + 1) > -0.3 ? 1 : 0), tug = nib * 0.05;
      const hp = hipP.x + K.GR[0] * kg; rig.rot('hips', hp, hipY.x + sway.x * 0.03, hipR.x + sh * 0.03); rig.rot('spine1', K.GR[1] * kg + breath * 0.003, -sway.x * 0.03 - hipY.x * 0.4, -sh * 0.03); rig.rot('spine2', K.GR[2] * kg, -sway.x * 0.03 - hipY.x * 0.4, sh * 0.04); rig.breathe((0.011 + 0.006 * trot) * breath + 0.03 * smooth(0, 1, q.cry));
      let sumP = hp + (K.GR[1] + K.GR[2]) * kg, sumY = 0; const nw = (tight ? 6 : 4.6) * P.w;
      for (let i = 0; i < 3; i++) { const u = i ? 1 : 0.35; spring(pit[i], P.nk * (i ? 0.42 : 0.16) + (q.look || tight ? -0.05 : 0) * u + nod * u + dart.p * P.see * 0.12 * u, nw * (1.1 - i * 0.06), 0.66, dt); spring(ny[i], gy * NS[i], nw * (1.05 - i * 0.06), 0.68, dt); const r = pit[i].x + K.GR[i + 3] * kg + (i ? tug : 0); rig.rot(chain[i + 3], r, ny[i].x, sh * 0.05 - ny[i].x * 0.08); sumP += r; sumY += ny[i].x; }
      const tilt = q.state === 'curious' ? q.side * 0.34 * Math.sin(q.st * 1.5) * smooth(0, 0.6, q.st) : 0;
      spring(headP, gp + P.nk * 0.55 - nod * 0.8, nw * 1.15, 0.62, dt); spring(headY, gy, nw * 1.1, 0.64, dt); spring(headR, tilt + P.hr2 + sh * 0.55 - hipR.x * 0.7, (P.shake ? 26 : 6.5) * (P.shake ? 1 : P.w), P.shake ? 0.9 : 0.62, dt);
      const kh = Math.min(1, graze * 1.2); rig.rot('head', clamp(lerp(headP.x, K.headAbs + nib * 0.12, kh) - sumP, K.headMin, K.headMax), clamp(headY.x - sumY, -0.55, 0.55), headR.x);
      q.cry = damp(q.cry, 0, 1.6, dt); const chew = graze > 0.05 && pause < 1 ? Math.max(0, Math.sin(t * 6.5)) * 0.09 : 0; spring(jaw, 0.008 + P.jaw + q.cry * 0.36 + nib * 0.2 + chew + 0.016 * Math.max(0, breath) * (1 - graze), 15, 0.7, dt); rig.rot('jaw', Math.max(0, jaw.x));
      // ---- tail: lags every turn, swings when told, never sinks into the ground
      for (let i = 0; i < TN; i++) {
        const w = (4.4 - i * 0.35) * (1 + P.ts); spring(tY[i], P.tw0 * 0.3 - a.yawRate * (0.3 + 0.12 * i) + Math.sin(t * 0.85 - i * 0.7) * (0.035 + 0.02 * i) - sway.x * 0.05 + sh * 0.12 + P.tw * Math.sin(q.swingT - i * 0.5) * (0.8 + 0.16 * i), w, 0.5, dt);
        spring(tP[i], (i ? 0 : -hipP.x * 0.85 - K.GR[0] * kg * 0.8) + P.tp * (i ? 0.45 : 1) + Math.sin(t * 0.6 - i * 0.7) * 0.018 - heave.x * 0.12 - bob * 0.5, w * (P.tp < 0 ? 1.9 : 1.1), P.tp < 0 ? 0.8 : 0.5, dt);
      }
      let lift = 0; for (let k = 0; k < 2; k++) { // height of every tail joint in the side view; the deepest one sets how much the root must rise
        let th = hp, dy = rest.tail1.y - rest.hips.y, dz = rest.tail1.z - rest.hips.z, y = rest.hips.y + sink + dy * Math.cos(th) - dz * Math.sin(th), z = 0, need = 0;
        for (let i = 0; i < TN; i++) { th += tP[i].x + (i ? 0 : lift); const c = rest['tail' + (i + 1)], n = i + 1 < TN ? rest['tail' + (i + 2)] : null; dy = n ? n.y - c.y : tipY; dz = n ? n.z - c.z : tipZ; y += dy * Math.cos(th) - dz * Math.sin(th); z += Math.hypot(dy, dz); const wz = rest.tail1.z - z, g = (groundY(a.x + Math.sin(a.yaw) * wz * s, a.z + Math.cos(a.yaw) * wz * s) ?? a.y) - a.y; need = Math.max(need, (g / s + (n ? 0.2 : 0.06) - y) / z); }
        lift += need; }
      for (let i = 0; i < TN; i++) rig.rot('tail' + (i + 1), tP[i].x + (i ? 0 : lift), tY[i].x, 0);
      root.updateMatrixWorld(true); legs.solve(dt, a.yaw);
      if (flash > 0) { flash = Math.max(0, flash - dt / 0.45); rig.c.setFlash?.(flash); }
      rig.skin(dt, R, Math.max(P.lid, lie * (tight || follow < 2 ? 0.35 : 0.92)));
    },
    toGoal(v) { M.x = goal.x - a.x; M.z = goal.z - a.z; const d = Math.hypot(M.x, M.z); M.v = v * smooth(0.2, 2.2, d) + 0.12; M.go = d > 0.5; if (!M.go) M.v = 0; return d; },
  };
  q.me = me; me.reset(); return me;
}

// ---- moves both characters use
// Lift one front foot and bring it down hard. u runs 0..1 over the stamp; call each step.
const stamp = (q, i, u, u0, big = 1) => { if (u > 0 && u < 0.86) { const l = q.held(i); if (l) { l.hy = 0.2 * q.H * Math.sin(Math.PI * Math.min(1, u / 0.86) ** 0.8) * big; l.hzo = 0.1 * q.H * u; l.hp = 0.5 * (1 - u); } } if (u0 < 0.92 && u >= 0.92) { q.L[i].lift = Math.min(q.L[i].lift, 0.04); q.thud(q.L[i].pos, q.K.stampCall, big); } };
const face = (q, yaw, rate) => { const w = wrap(yaw - q.a.yaw); q.M.turn = clamp(w * 2.4, -rate, rate); return Math.abs(w); };

// ================================================================ HORN-FACE: proud, heavy in front, all bluff
export function createHorn(kit) {
  return quad(kit, {
    shape: HORN, who: 'horn', seed: 211, bound: [0, 1.7, -0.2, 4.6], r: 3, body: 2.3, nose: 3.1, back: 3.2, tail: 3, stepT: 0.42, walk: 1.05, run: 2.6, acc: 3, turn: 0.75, over: 2, stampCall: 'stamp', cry: 'bellow', soft: 'snort',
    GR: [0.1, 0.03, 0.05, 0.34, 0.42, 0.34, 0], headAbs: 0.5, headMin: -0.42, headMax: 0.85, gaze: 1.15, nod: 0.045,
    SPH: [['hips', 0.95], ['spine2', 1.05], ['chest', 0.95], ['head', 0.85], ['tail1', 0.5]], CHEST: 2,
    tricks: { paw: [0.24, 4.6], bluff: [0.22, 9], frill: [0.22, 3.4], scratch: [0.18, 5], snort: [0.14, 2.2], bellow: [0.12, 3] }, voices: { snort: 'snort', bellow: 'bellow', stamp: 'paw' },
    start(q, n) { // a bluff needs a free lane that does not lead to the archer
      if (n !== 'bluff') return; const { a, kit, R } = q, h = kit.home(), f0 = kit.front(h, a.z);
      for (let i = 0; i < 12; i++) { const an = a.yaw + (R() - 0.5) * 2.2, d = 6 + R() * 2.5, sx = Math.sin(an), cz = Math.cos(an); let ok = kit.front(h, a.z + cz * d) > Math.max(14, f0 - 1.5); for (let k = 2; k < d + 3.5 && ok; k += 1.5) ok = q.room(a.x + sx * k, a.z + cz * k, 1.6); if (ok) { q.goal.set(a.x + sx * d, 0, a.z + cz * d); return; } }
      q.set('paw', 4.6);
    },
    brain(q, dt) {
      const { st, P, M, H, rig, a } = q, u0 = q.u;
      switch (q.state) {
        case 'paw': { // scrapes with one front foot, then tosses its head
          P.nk = 0.75 * hump(0.1, 0.7, 2.9, 3.3, st); P.hp = 0.05 * hump(0.1, 0.7, 2.9, 3.3, st); P.see = 0.4;
          if (st > 0.5 && st < 2.95) { const l = q.held(q.foot), w = (st - 0.5) * 5.1; if (l) { l.hzo = (0.04 + 0.2 * Math.cos(w)) * H; l.hy = (0.03 + 0.13 * Math.max(0, Math.sin(w))) * H; l.hp = 0.35 + 0.4 * Math.cos(w + 2); if (Math.floor(w / TAU + 0.5) > Math.floor((w - 5.1 * dt) / TAU + 0.5)) q.say('dig', l.pos); } }
          toss(q, st - 3); break; }
        case 'bluff': { // short trot, head down, stops dead and acts as if nothing happened
          if (q.u < 0) { M.acc = 1.7; M.max = 1.1; const d = q.me.toGoal(2.6); M.v = Math.max(M.v, d > 1.6 ? 1.6 : 0); P.nk = 0.5; P.hp = 0.04; P.see = 0.3; if (q.once(0, 0.15)) q.chat('snort'); if (d < 1.5 || st > 5.5 || st > 1.5 && Math.abs(a.speed) < 0.1) { q.u = 0; q.T = 3; } }
          else { q.u += dt; M.acc = 5; P.nk = 0.5 * (1 - smooth(0, 0.6, q.u)); P.hp = 0.12 * hump(0, 0.15, 0.3, 0.8, q.u); stamp(q, q.foot, (q.u - 0.35) / 0.5, (u0 - 0.35) / 0.5); toss(q, q.u - 0.9, 'bellow'); if (q.u > 2) q.look = 1; }
          break; }
        case 'frill': // light runs over the frill while it rattles
          P.head = -0.12 + 0.3 * hump(0, 0.4, 0.5, 0.9, st); P.shake = hump(0.7, 0.95, 1.9, 2.5, st) * 0.62; P.see = 0.5; P.lid = P.shake > 0.1 ? 0.8 : 0; if (q.once(0, 0.55)) rig.startPulse(0.75, 3, 2.2); if (q.once(1, 0.8)) q.chat('snort'); break;
        case 'scratch': { // rubs one brow horn on the ground beside its foot
          const k = hump(0.1, 1, 3.8, 4.6, st), rub = Math.sin(st * 6.2) * hump(0.9, 1.3, 3.5, 3.9, st); P.nk = 1.05 * k; P.hp = 0.1 * k; P.gy = q.side * (0.55 * k + rub * 0.05); P.hr2 = q.side * (0.55 * k + rub * 0.1); P.head = rub * 0.13; P.see = 1 - k; P.lid = 0.75 * k; if (q.once(0, 4.1)) q.chat('snort'); break; }
        case 'snort': P.head = -0.22 * hump(0.1, 0.5, 0.6, 0.8, st) + 0.5 * hump(0.66, 0.8, 0.9, 1.4, st); P.w = st < 1.4 ? 1.6 : 1; P.jaw = 0.12 * hump(0.7, 0.8, 0.95, 1.2, st); if (q.once(0, 0.74)) q.say('snort'); break;
        case 'bellow': { const k = hump(0.3, 0.8, 1.7, 2.4, st); P.nk = 0.3 * hump(0, 0.3, 0.4, 0.8, st) - 0.3 * k; P.head = -0.42 * k; P.hp = -0.05 * k; P.jaw = 0.42 * k; P.lid = 0.5 * k; P.tp = 0.15 * k; if (q.once(0, 0.6)) { q.say('bellow'); rig.startPulse(0.9, 1, 1); } break; }
        case 'startle': { // faces the noise, head low, stamps, backs off
          P.w = 1.5; P.see = 0.8; P.nk = 0.62 * smooth(0.15, 0.7, st); P.hp = 0.07 * smooth(0.1, 0.6, st); P.low = 0.08 * H * smooth(0, 0.3, st); P.tp = 0.22; if (q.once(0, 0)) { rig.startPulse(0.6, 2, 1.4); q.legs.rig.lid = 0; } if (q.once(1, 0.25)) q.say('snort');
          const w = face(q, Math.atan2(q.fear.x - a.x, q.fear.z - a.z), 1.35);
          if (q.u < 0) { if (st > 0.4 && w < 0.3 || st > 3.2) q.u = 0; }
          else { const u = q.u += dt, o = q.foot === FL ? FR : FL; if (u < 1.7) M.turn *= 0.25; stamp(q, q.foot, (u - 0.15) / 0.55, (u0 - 0.15) / 0.55); stamp(q, o, (u - 0.95) / 0.55, (u0 - 0.95) / 0.55); if (u0 < 1.6 && u >= 1.6) { q.say('bellow'); q.cry = 1; }
            if (u > 1.7) { M.v = -0.48 * hump(1.7, 2, 3.4, 3.9, u); M.acc = 1.6; P.gy = 0.25 * Math.sin(u * 3.4); }
            if (u > 4) { if (q.R() < 0.35 && q.fresh() && Math.hypot(q.goal.x - q.fear.x, q.goal.z - q.fear.z) > 7) q.set('flee', 6); else { q.look = 1; q.set('idle', 3 + q.R() * 2); } } }
          break; }
        case 'flee': { M.acc = 1.8; M.max = 1.2; const d = q.me.toGoal(2.5); P.tp = 0.25; P.see = 0.3; if (d < 1.2) { q.look = 1; q.set('idle', 4); } break; }
        case 'rest': P.see = 0.5; break;
      }
    },
  });
}
// Head down, then thrown up and to the side.
function toss(q, u, call = 'snort') { if (u < 0) return; const P = q.P, up = hump(0.28, 0.45, 0.55, 1, u); P.w = u < 1.2 ? 1.9 : 1; P.nk += 0.45 * hump(0, 0.18, 0.24, 0.4, u) - 0.35 * up; P.head -= 0.42 * up; P.hr2 += q.side * 0.3 * up; P.jaw += 0.18 * up; if (!q.said && u > 0.34) { q.said = true; q.say(call); if (call === 'bellow') q.cry = 0.9; } }

// ================================================================ PLATE-BACK: slow, dreamy, a dangerous tail
export function createPlate(kit) {
  return quad(kit, {
    shape: PLATE, who: 'plate', seed: 223, bound: [0, 2, -0.6, 5.6], r: 3.4, body: 2.5, nose: 3.4, back: 4.3, tail: 4, stepT: 0.55, walk: 0.72, run: 1.4, acc: 2, turn: 0.5, over: 2.2, stampCall: 'thump', cry: 'rumble', soft: 'rumble',
    GR: [0.06, 0.03, 0.05, 0.2, 0.26, 0.2, 0], headAbs: 0.75, headMin: -0.6, headMax: 0.9, gaze: 1.35, nod: 0.03,
    SPH: [['hips', 1.25], ['spine2', 1.15], ['chest', 0.9], ['head', 0.6], ['tail1', 0.75], ['tail3', 0.5]], CHEST: 1,
    tricks: { wave: [0.28, 6], swish: [0.24, 5.4], sit: [0.2, 15], around: [0.16, 8], shiver: [0.12, 3.2] }, voices: { rumble: 'wave', swish: 'swish', thump: 'swish' },
    brain(q, dt) {
      const { st, P, M, H, rig, a } = q;
      switch (q.state) {
        case 'wave': { // hums, and light travels through the plates
          const k = hump(0.2, 1.3, 4.6, 5.8, st); P.nk = -0.3 * k; P.head = -0.16 * k; P.gy = 0.3 * k * Math.sin(st * 1.1); P.hr = 0.025 * k * Math.sin(st * 2.2); P.see = 1 - 0.6 * k; P.lid = 0.6 * k; P.jaw = 0.07 * k; P.tw = 0.1 * k; q.swingT += 1.6 * dt; if (q.once(0, 0.6)) { rig.startPulse(1.35, 3, 2.4); q.say('rumble'); } break; }
        case 'swish': swing(q, dt, 0.26 * hump(0.2, 0.9, 2.9, 3.5, st), 2.9); thump(q, st - 3.5); P.see = 0.6; break;
        case 'sit': { // hindquarters down like a big dog, looks about, gets up again
          const k = hump(0.2, 2, q.st + q.T - 2.2, q.st + q.T - 0.4, st); P.low = q.belly * 0.9 * k; P.hp = -0.2 * k; P.nk = -0.12 * k; P.see = 1.1; P.hr = 0.02 * k * Math.sin(st * 0.5); if (q.once(0, 1.7)) { q.thud(a, 'thump', 0.7); q.look = q.R() < 0.6 ? 1 : 0; } if (q.once(1, 6)) { q.look = 0; q.chat('rumble'); } break; }
        case 'around': { const k = hump(0.1, 1.2, 6.6, 7.8, st); P.nk = -0.22 * k; P.gy = q.side * 1.25 * k * Math.sin((st - 0.4) * 0.95); P.see = 1 - k; P.hy = P.gy * 0.05; if (q.once(0, 3.4)) q.chat('rumble'); break; }
        case 'shiver': P.shake = hump(0.5, 0.8, 1.7, 2.4, st) * 0.4; P.lid = P.shake * 2; P.low = 0.04 * H * hump(0.1, 0.5, 1.9, 2.4, st); if (q.once(0, 0.6)) rig.startPulse(0.6, 2, 1.4); break;
        case 'startle': { // turns its back and lets the spikes speak
          P.w = 1.4; P.low = 0.11 * H * smooth(0, 0.4, st); P.nk = 0.18; P.hp = 0.06 * smooth(0.3, 1, st); if (q.once(0, 0)) rig.startPulse(0.6, 3, 1.8); if (q.once(1, 0.3)) q.say('rumble');
          const w = face(q, Math.atan2(a.x - q.fear.x, a.z - q.fear.z) + q.side * 0.3, 0.88); q.swing = damp(q.swing, w < 1.2 ? 1 : 0.35, 2.5, dt);
          if (q.u < 0) { swing(q, dt, 0.4 * q.swing, 4.3); if (w < 0.35 && st > 0.6 || st > 4.5) q.u = 0; }
          else { q.u += dt; swing(q, dt, 0.4 * q.swing * (1 - smooth(2.9, 3.3, q.u)), 4.3); if (q.u > 1.5) M.v = 0.35 * hump(1.5, 2, 2.6, 3, q.u); thump(q, q.u - 3.2); if (q.u > 4.8) { q.swing = 0; q.look = 1; q.set('idle', 3 + q.R() * 3); } }
          break; }
        case 'rest': P.see = 0.5; break;
      }
    },
  });
}
// The tail sweeps from side to side, the body answers. One swish call for each full stroke.
function swing(q, dt, amp, rate) { const P = q.P, o = q.swingT; q.swingT += rate * dt; P.tw = amp; P.ts = 0.5 + amp * 2; P.tp += 0.12 * Math.min(1, amp * 5); P.hy -= amp * 0.16 * Math.sin(q.swingT + 0.4); P.hr += amp * 0.06 * Math.sin(q.swingT); if (amp > 0.12 && Math.floor(o / Math.PI) !== Math.floor(q.swingT / Math.PI)) q.say('swish', q.tailTip(t2)); }
// Up, hang, and down on the grass.
function thump(q, u) { if (u < 0) return; const P = q.P; P.tp += 0.32 * hump(0, 0.45, 0.6, 0.72, u) - 0.5 * hump(0.66, 0.8, 1.05, 1.5, u); if (!q.said && u > 0.92) { q.said = true; q.thud(q.tailTip(t2), 'thump', 0.8); q.rig.startPulse(0.8, 1, 1); } }

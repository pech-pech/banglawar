// Skyward dinosaurs: animation and behaviour (maker D). Everything is procedural, nothing is keyframed.
// Order inside one creature step: brain -> locomotion -> foot planner -> body and neck pose -> leg IK.
// Model space: facing +Z, up +Y, left = +X. Rotation signs: +x nose down, +y turn left, +z left side up.
import * as THREE from 'three';
import { TAU, clamp, lerp, smooth, mulberry32, groundY, edgeT, ISLANDS, LAKE, HERD_HOME, HERD_STAGE, LONGNECK_HOME, FLYER_PATH, ISLETS, TARGET_SPOTS } from './layout.js';
import { makeCreature } from './sculpt.js';
import { LONGNECK, FLYER, RUNNER } from './dinoshapes.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const damp = (x, to, rate, dt) => to + (x - to) * Math.exp(-rate * dt);
const wrap = (a) => a - TAU * Math.round(a / TAU);
const hump = (a, b, c, d, t) => smooth(a, b, t) * (1 - smooth(c, d, t)); // 0, rise a..b, hold, fall c..d
const UP = V(0, 1, 0), XA = V(1, 0, 0);

// Damped spring on a tiny {x,v} object. zeta < 1 overshoots: that is the follow-through.
const sp = (x = 0) => ({ x, v: 0 });
function spring(s, to, w, z, dt) {
  const n = Math.ceil(dt * w / 0.5) || 1, h = dt / n;
  for (let i = 0; i < n; i++) { s.v += (w * w * (to - s.x) - 2 * z * w * s.v) * h; s.x += s.v * h; }
  return s.x;
}

// ---------------------------------------------------------------- rig
const t1 = V(), t2 = V(), t3 = V(), t4 = V(), t5 = V(), t6 = V(), tm = new THREE.Matrix4(), tm2 = new THREE.Matrix4();
const q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), q3 = new THREE.Quaternion(), qp = new THREE.Quaternion();

class Rig {
  constructor(creature, scale) {
    this.c = creature; this.B = creature.bones; this.s = scale;
    const root = creature.root; root.scale.setScalar(1); root.position.set(0, 0, 0); root.rotation.set(0, 0, 0); root.updateMatrixWorld(true);
    this.rest = {}; this.rp = {};
    for (const n in this.B) { this.rest[n] = V().setFromMatrixPosition(this.B[n].matrixWorld); this.rp[n] = this.B[n].position.clone(); }
    this.extent = this.probe();
    root.scale.setScalar(scale);
    const u = creature.mat && creature.mat.userData ? creature.mat.userData : {};
    this.glow = u.glow || { value: 1 }; this.pulse = u.pulse || { value: 0 };
    this.glow0 = this.glow.value; this.pulse0 = this.pulse.value;
    this.breathKids = [];
    if (this.B.chest) for (const k of this.B.chest.children) if (k.isBone) this.breathKids.push(k);
    this.lid = 0; this.blinkT = 1; this.glowBoost = 0; this.pulseT = -1; this.pulseDur = 1; this.pulseN = 0;
  }
  // Reads the real mesh so feet and snout touch things whatever the sculptor changes.
  probe() {
    const e = {}, mesh = this.c.mesh, g = mesh && mesh.geometry, sk = mesh && mesh.skeleton;
    if (!g || !sk || !g.attributes.skinIndex) return e;
    const P = g.attributes.position, I = g.attributes.skinIndex, W = g.attributes.skinWeight;
    for (let i = 0; i < P.count; i++) {
      let b = 0, w = -1; for (let k = 0; k < 4; k++) { const ww = W.getComponent(i, k); if (ww > w) { w = ww; b = I.getComponent(i, k); } }
      if (w < 0.5 || !sk.bones[b]) continue;
      const n = sk.bones[b].name, x = P.getX(i), y = P.getY(i), z = P.getZ(i);
      const q = e[n] || (e[n] = { minY: 1e9, maxZ: -1e9, minZ: 1e9, tipY: 0, maxX: -1e9, minX: 1e9 });
      if (y < q.minY) q.minY = y; if (z > q.maxZ) { q.maxZ = z; q.tipY = y; } if (z < q.minZ) q.minZ = z; if (x > q.maxX) q.maxX = x; if (x < q.minX) q.minX = x;
    }
    return e;
  }
  rot(n, x, y = 0, z = 0) { const b = this.B[n]; if (b) b.rotation.set(x, y, z, 'YXZ'); }
  // Head pitch chain in the sagittal plane: height of the snout above the root plane for summed pitches.
  chain(names, tip) {
    this.cy = []; this.cz = []; this.cn = names;
    for (let i = 0; i < names.length; i++) {
      const a = this.rest[names[i]], b = i + 1 < names.length ? this.rest[names[i + 1]] : null;
      if (b) { this.cy.push(b.y - a.y); this.cz.push(b.z - a.z); } else { this.cy.push(tip[0]); this.cz.push(tip[1]); }
    }
    this.c0 = this.rest[names[0]].y;
  }
  snout(base, add, k) { let th = 0, y = this.c0; for (let i = 0; i < this.cy.length; i++) { th += base[i] + add[i] * k; if (i === this.cy.length - 1) th = this.headAbs * Math.min(1, k * 1.5); y += this.cy[i] * Math.cos(th) - this.cz[i] * Math.sin(th); } return y; }
  // Scale k of pose `add` (on top of `base`) that puts the snout at model height h.
  reach(base, add, h) { let a = 0, b = 1.7; if (this.snout(base, add, b) > h) return b; for (let i = 0; i < 12; i++) { const m = (a + b) / 2; if (this.snout(base, add, m) > h) a = m; else b = m; } return (a + b) / 2; }
  breathe(k) { const b = this.B.chest; if (!b) return; const s = 1 + k; b.scale.setScalar(s); for (const c of this.breathKids) c.scale.setScalar(1 / s); }
  startPulse(dur, n = 1, boost = 2) { this.pulseT = 0; this.pulseDur = dur; this.pulseN = n; this.glowBoost = Math.max(this.glowBoost, boost); }
  skin(dt, rnd, hold = 0) { // blink + glow
    this.blinkT -= dt;
    if (this.blinkT < 0) this.blinkT = rnd() < 0.18 ? 0.3 : 1.6 + rnd() * 4.2;
    const t = this.blinkT, b = t < 0.16 ? 1 - Math.abs(t - 0.08) / 0.08 : 0; // fast shut, fast open
    this.lid = Math.max(b, damp(this.lid, hold, 7, dt), 0);
    if (this.c.blink) this.c.blink(clamp(this.lid, 0, 1));
    if (this.pulseT >= 0) { this.pulseT += dt / this.pulseDur; if (this.pulseT >= 1) { this.pulseN--; this.pulseT = this.pulseN > 0 ? 0 : -1; } }
    this.pulse.value = this.pulseT >= 0 ? smooth(0, 1, this.pulseT) * 0.35 + this.pulseT * 0.65 : this.pulse0;
    if (this.pulseT < 0) this.glowBoost = damp(this.glowBoost, 0, 1.6, dt);
    this.glow.value = this.glow0 + this.glowBoost;
  }
}

// ---------------------------------------------------------------- legs
// Foot planner + analytic two-bone IK. A planted foot is a fixed world point, so it cannot slide.
class Legs {
  constructor(rig, names, offs, cfg) {
    this.rig = rig; this.cfg = cfg; this.phase = 0; this.duty = 0.6; this.freq = 0; this.moving = false; this.air = false; this.drop = 0; this.onStep = null;
    this.L = names.map((n, i) => {
      const r = rig.rest, h = r[n + 'Up'], k = r[n + 'Lo'], a = r[n + 'Ft'], ex = rig.extent[n + 'Ft'];
      const up = k.clone().sub(h), lo = a.clone().sub(k), ha = a.clone().sub(h).normalize();
      const pole = up.clone().addScaledVector(ha, -up.dot(ha)); pole.x *= 0.3;
      const fwd = cfg.pole ? cfg.pole[i] : 1;
      if (pole.length() < 0.06 * up.length() || pole.z * fwd < 0) pole.set(0, 0, fwd); // admin default: near-straight rest leg bends the anatomical way
      pole.normalize();
      const hinge = V().crossVectors(ha, pole).normalize();
      const basis = (d) => { const u = d.clone().normalize(), hn = hinge.clone().addScaledVector(u, -hinge.dot(u)).normalize(), w = V().crossVectors(u, hn); return new THREE.Matrix4().makeBasis(u, hn, w).transpose(); };
      return { n, up: rig.B[n + 'Up'], lo: rig.B[n + 'Lo'], ft: rig.B[n + 'Ft'], a: up.length(), b: lo.length(), pole, mu: basis(up), ml: basis(lo),
        hx: a.x * (cfg.narrow || 1), hz: a.z + (cfg.hz || 0), sole: a.y - (ex ? Math.min(ex.minY, a.y) : 0), toe: ex ? Math.max(0.02, ex.maxZ - a.z) : a.y * 0.8, off: offs[i],
        swing: false, u: 0, dur: 0.3, pos: V(), from: V(), to: V(), yaw: 0, yaw0: 0, lift: 0, pitch: 0, nrm: V(0, 1, 0), hop: 0, ankle: V(), reach: 0 };
    });
  }
  home(l, x, z, yaw, out) { const s = this.rig.s, c = Math.cos(yaw), n = Math.sin(yaw); out.x = x + s * (l.hx * c + l.hz * n); out.z = z + s * (l.hz * c - l.hx * n); return out; }
  ground(o, fallback) { const y = groundY(o.x, o.z); o.y = y === null ? fallback : y; return o; }
  normal(p, out) { const e = 0.3 * this.rig.s + 0.1, a = groundY(p.x + e, p.z) ?? p.y, b = groundY(p.x - e, p.z) ?? p.y, c = groundY(p.x, p.z + e) ?? p.y, d = groundY(p.x, p.z - e) ?? p.y; return out.set(b - a, 2 * e, d - c).normalize().lerp(UP, 0.25).normalize(); }
  reset(a) { for (const l of this.L) { this.home(l, a.x, a.z, a.yaw, l.pos); this.ground(l.pos, a.y); this.normal(l.pos, l.nrm); l.yaw = a.yaw; l.swing = false; l.lift = l.pitch = 0; } }
  begin(l, dur) { l.swing = true; l.u = 0; l.dur = dur; l.from.copy(l.pos); l.yaw0 = l.yaw; }
  // a = {x,y,z,yaw,yawRate,speed}
  update(dt, a) {
    const c = this.cfg, s = this.rig.s, v = a.speed / Math.sqrt(s), vabs = a.speed;
    const stride = (c.stride0 + c.stride1 * v) * s; this.duty = lerp(c.dutyWalk, c.dutyRun, smooth(c.vWalk, c.vRun, v));
    this.freq = vabs / stride;
    const was = this.moving; this.moving = vabs > c.vMin;
    if (this.moving && !was) { // first step: the foot left furthest behind goes first
      let best = 0, bz = 1e9; const fx = Math.sin(a.yaw), fz = Math.cos(a.yaw);
      this.L.forEach((l, i) => { this.home(l, a.x, a.z, a.yaw, t1); const d = (l.pos.x - t1.x) * fx + (l.pos.z - t1.z) * fz; if (d < bz && !l.swing) { bz = d; best = i; } });
      this.phase = this.duty - this.L[best].off + 0.001; this.phase -= Math.floor(this.phase);
    }
    if (this.moving) { this.phase += this.freq * dt; this.phase -= Math.floor(this.phase); }
    let swinging = 0; for (const l of this.L) if (l.swing) swinging++;
    const stance = this.moving ? this.duty / this.freq : 0, fx = Math.sin(a.yaw), fz = Math.cos(a.yaw);
    if (this.air) { // both feet leave the ground and tuck under the body
      for (const l of this.L) { const lead = (l.off ? -0.34 : 0.3) * s * Math.min(1, a.speed / 3); this.home(l, a.x + fx * lead, a.z + fz * lead, a.yaw, t1); l.pos.x = damp(l.pos.x, t1.x, 16, dt); l.pos.z = damp(l.pos.z, t1.z, 16, dt); this.ground(l.pos, a.y); l.hop = a.hop; l.lift = damp(l.lift, a.hop + (l.off ? 0.3 : 0.24) * s * smooth(0.02, 0.2, a.hop), 24, dt); l.pitch = damp(l.pitch, l.off ? 1.0 : 0.35, 12, dt); l.yaw = a.yaw; l.swing = false; }
      return;
    }
    if (!this.moving && !swinging) { // standing: one tidy step at a time when a foot is off its mark
      let w = null, wd = c.settle * s; for (const l of this.L) { this.home(l, a.x, a.z, a.yaw, t1); const d = Math.hypot(l.pos.x - t1.x, l.pos.z - t1.z) + Math.abs(wrap(a.yaw - l.yaw)) * c.settle * s * 0.9; if (d > wd) { wd = d; w = l; } }
      if (w) this.begin(w, c.settleDur * Math.sqrt(s));
    }
    for (const l of this.L) {
      if (!l.swing) {
        l.lift = Math.max(0, l.lift - 6 * dt * s); if (l.lift > 0.001) l.pitch = damp(l.pitch, 0, 20, dt);
        const f = (this.phase + l.off) % 1;
        if (this.moving) {
          this.home(l, a.x, a.z, a.yaw, t1); const back = (t1.x - l.pos.x) * fx + (t1.z - l.pos.z) * fz, off = Math.hypot(t1.x - l.pos.x, t1.z - l.pos.z);
          l.pitch = damp(l.pitch, c.toeOff * smooth(0.5, 1, f / this.duty) * clamp(back / (0.3 * stride), 0, 1), 18, dt); // heel peels off while the toe stays
          const late = off > stride * this.duty * 0.5 + c.over * s && swinging < c.maxSwing;
          if (f >= this.duty && f < 0.97 || late || l.reach > 1.05 && back > 0) { this.begin(l, Math.min(c.maxDur, (1 - this.duty) / this.freq)); swinging++; }
        } else l.pitch = damp(l.pitch, 0, 8, dt);
      }
      if (l.swing) {
        if (this.moving) l.dur = Math.min(l.dur, Math.max(0.12, (1 - this.duty) / this.freq * 1.15));
        l.u = Math.min(1, l.u + dt / l.dur);
        const rem = (1 - l.u) * l.dur + stance * (c.ahead || 0.5), y2 = a.yaw + a.yawRate * rem * 0.7;
        if (l.u < 0.9 || !l.to.y) { this.home(l, a.x + Math.sin(y2) * vabs * rem, a.z + Math.cos(y2) * vabs * rem, y2, l.to); this.ground(l.to, l.from.y); }
        const e = l.u * l.u * (3 - 2 * l.u), hi = (c.lift0 + c.lift1 * v) * s * Math.sin(Math.PI * Math.pow(l.u, 0.8));
        l.pos.lerpVectors(l.from, l.to, e); l.yaw = l.yaw0 + wrap(y2 - l.yaw0) * e; l.lift = hi; l.nrm.lerp(UP, Math.min(1, dt * 12)).normalize();
        l.pitch = damp(l.pitch, l.u < 0.45 ? c.curl * (0.35 + 0.65 * Math.min(1, v / c.vRun)) : l.u < 0.9 ? -c.reachUp : 0, 16, dt);
        if (l.u >= 1) { l.swing = false; l.lift = 0; l.pitch = Math.min(0, l.pitch); l.pos.copy(l.to); this.normal(l.pos, l.nrm); if (this.onStep) this.onStep(l, a); }
      }
    }
  }
  settled() { for (const l of this.L) if (l.swing) return false; return true; }
  meanY() { let y = 0; for (const l of this.L) y += l.pos.y; return y / this.L.length; }
  // Ankle target for a foot rolled by `p` about its toe tip.
  ankle(l, p, out) {
    const s = this.rig.s, cy = Math.cos(p), sy = Math.sin(p), y = l.sole * cy + l.toe * Math.max(0, sy), z = l.toe + l.sole * sy - l.toe * (p > 0 ? cy : 1);
    q1.setFromUnitVectors(UP, l.nrm); out.set(Math.sin(l.yaw) * z * s, y * s, Math.cos(l.yaw) * z * s).applyQuaternion(q1); out.add(l.pos); out.y += l.lift; return out;
  }
  solve(dt, yaw) { // call after the body pose is set and matrices are updated
    const s = this.rig.s; let need = 0;
    for (const l of this.L) {
      const p = t1.setFromMatrixPosition(l.up.matrixWorld), a = l.a * s, b = l.b * s, max = (a + b) * 0.995; let pit = l.pitch, T = this.ankle(l, pit, t2);
      let d = T.distanceTo(p); for (let i = 0; i < 6 && d > max && pit < this.cfg.maxRoll; i++) { pit += 0.13; T = this.ankle(l, pit, t2); d = T.distanceTo(p); }
      if ((l.swing || this.air) && d < this.cfg.minLen * (a + b)) { T.sub(p).multiplyScalar(this.cfg.minLen * (a + b) / Math.max(d, 1e-4)).add(p); d = this.cfg.minLen * (a + b); } // a lifted leg folds only so far, else the knee climbs over the back
      l.reach = d / max; need = Math.max(need, d - max); l.ankle.copy(T);
      const n = t3.copy(T).sub(p).multiplyScalar(1 / Math.max(d, 1e-5)); d = clamp(d, Math.abs(a - b) * 1.05 + 0.01, max);
      q2.setFromAxisAngle(UP, yaw); const w = t4.copy(l.pole).applyQuaternion(q2); w.addScaledVector(n, -w.dot(n)).normalize();
      const ca = clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1), sa = Math.sqrt(1 - ca * ca), h = t5.crossVectors(n, w).normalize();
      const U = t6.copy(n).multiplyScalar(ca).addScaledVector(w, sa).normalize();
      l.up.parent.getWorldQuaternion(qp);
      tm.makeBasis(U, h, t4.crossVectors(U, h)).multiply(l.mu); q2.setFromRotationMatrix(tm); l.up.quaternion.copy(qp.invert()).multiply(q2); // world -> local
      t1.addScaledVector(U, a); const Lw = t6.copy(n).multiplyScalar(d).addScaledVector(U, 0); // knee -> ankle
      Lw.copy(n).multiplyScalar(d).sub(t2.copy(t1).sub(t3.setFromMatrixPosition(l.up.matrixWorld))).normalize();
      tm.makeBasis(Lw, h, t4.crossVectors(Lw, h)).multiply(l.ml); q3.setFromRotationMatrix(tm); l.lo.quaternion.copy(q2).invert().multiply(q3);
      q1.setFromUnitVectors(UP, l.nrm); q2.setFromAxisAngle(UP, l.yaw); q1.multiply(q2); q2.setFromAxisAngle(XA, pit); q1.multiply(q2);
      l.ft.quaternion.copy(q3).invert().multiply(q1);
    }
    this.drop = damp(this.drop, this.drop + need * 1.0 - (need > 0 ? 0 : this.drop), need > 0 ? 14 : 1.5, dt);
    this.drop = clamp(this.drop, 0, 0.35 * (this.L[0].a + this.L[0].b) * s);
  }
}

// ---------------------------------------------------------------- shared little helpers for creatures
const headPos = (rig, out) => out.setFromMatrixPosition(rig.B.head.matrixWorld);
// Direction from the head to a point, as yaw/pitch relative to body yaw.
function lookAngles(rig, yaw, target, out) { headPos(rig, t1); const dx = target.x - t1.x, dy = target.y - t1.y, dz = target.z - t1.z; out.y = wrap(Math.atan2(dx, dz) - yaw); out.p = -Math.atan2(dy, Math.hypot(dx, dz)); return out; }
const LA = { y: 0, p: 0 };

export function createDinos(ctx) {
  const streams = [], stream = (f) => { let r; const go = () => { r = mulberry32(f(ctx.seed | 0)); }; go(); streams.push(go); return () => r(); }; // every random stream can start over: see reseed
  const tw = (k, d) => { const v = ctx.tw ? ctx.tw(k) : undefined; return v === undefined ? d : v; };
  const group = new THREE.Group(); group.name = 'dinos'; ctx.scene.add(group);
  // Emitted payloads come from a ring so nothing is allocated per step.
  const pay = Array.from({ length: 24 }, () => ({ who: '', pos: V(), big: false, water: false })); let payI = 0;
  const emit = (name, who, pos, big = false, water = false) => { const p = pay[payI = (payI + 1) % 24]; p.who = who; p.pos.copy(pos); p.big = big; p.water = water; ctx.bus.emit(name, p); };
  const world = { t: 0, arrow: V(), arrowOn: false, arrowT: 99, spot: V(), spotT: 99, archer: V(), view: V(), riding: false };
  const archerPos = () => { const st = ISLANDS[ctx.station ? 1 : 0].station; return world.archer.set(st.x, st.y + 1.6, st.z); };

  const list = []; // {who, rig, spheres:[{b,o,r}]}
  const make = (shape, scale, who, bound, tint) => {
    const c = makeCreature(shape, ctx, tint ? { tint } : undefined), rig = new Rig(c, scale); group.add(c.root);
    if (c.mesh) { c.mesh.boundingSphere = new THREE.Sphere(V(bound[0], bound[1], bound[2]), bound[3]); c.mesh.frustumCulled = true; c.mesh.castShadow = true; c.mesh.receiveShadow = true; }
    rig.who = who; rig.on = true; return rig;
  };

  // ================================================================ LONG-NECK
  const longneck = (() => {
    const rig = make(LONGNECK, 1, 'longneck', [0, 5, 0, 17]), B = rig.B, R = stream((s) => s + 11);
    const hipH = rig.rest.BLUp.y;
    const legs = new Legs(rig, ['BL', 'FL', 'BR', 'FR'], [0, 0.75, 0.5, 0.25], { pole: [1, -1, 1, -1], stride0: 0.42 * hipH, stride1: 0.32 * hipH, dutyWalk: 0.74, dutyRun: 0.68, vWalk: 0.5, vRun: 2, vMin: 0.07, settle: 0.34, settleDur: 1.25, maxDur: 1.5, maxSwing: 1, over: 0.7, lift0: 0.16 * hipH, lift1: 0.02 * hipH, toeOff: 0.22, curl: 0.38, reachUp: 0.12, maxRoll: 0.3, minLen: 0.8 });
    const a = { x: LONGNECK_HOME.x, z: LONGNECK_HOME.z, y: 6, yaw: -1.25, yawRate: 0, speed: 0, hop: 0 }; a.y = groundY(a.x, a.z); // side on to both stations: the whole outline reads
    const goal = V(a.x, 0, a.z); let walking = false;
    const NK = ['neck1', 'neck2', 'neck3', 'neck4', 'neck5', 'neck6'], chain = ['chest', ...NK, 'head'], ex = rig.extent.head;
    rig.headAbs = 0.95; rig.chain(chain, ex ? [ex.tipY - rig.rest.head.y - 0.06, (ex.maxZ - rig.rest.head.z) * 0.92] : [-0.2, 0.9]);
    const zero = new Float32Array(8), base = new Float32Array(8);
    const POSE = { // pitch offsets per neck joint, chest first, head last
      cruise: [0.02, 0.2, 0.16, 0.1, 0.04, -0.06, -0.12, 0], tall: [-0.02, -0.1, -0.08, -0.05, 0, 0.05, 0.08, 0], drink: [0.1, 0.5, 0.42, 0.36, 0.3, 0.2, 0.1, -0.2],
      coil: [0.06, 0.24, 0.16, 0.02, -0.16, -0.2, -0.1, 0], roar: [-0.09, -0.16, -0.1, -0.02, 0.02, -0.03, -0.08, 0] };
    const pit = NK.map(() => sp()), yaw = NK.map(() => sp()), tailY = [0, 1, 2, 3, 4].map(() => sp()), tailP = [0, 1, 2, 3, 4].map(() => sp());
    const jaw = sp(), headR = sp(), headP = sp(), sway = sp(), heave = sp(), crouch = sp(); let bodyPitch = 0, bodyRoll = 0;
    let state = 'look', T = 5, st = 0, drink = 0, roarT = -1, gulp = 0, nextDrip = 0, tilt = 0, tiltT = 0, roared = false, curious = 0, delay = 0;
    const gaze = V(), gz = { y: 0, p: 0 }; let gazeW = 0, scan = 0;
    legs.onStep = (l) => { heave.v -= 0.12; crouch.v -= 0.1; t1.copy(l.pos); const w = l.pos.y < LAKE.y - 0.05; if (w) t1.y = LAKE.y; emit('step', 'longneck', t1, true, w); };
    const pick = () => { // next thing to do
      const r = R(); st = 0; const night = ctx.U ? ctx.U.uNight.value : 0;
      if (state !== 'walk' && r < 0.4) { state = 'walk'; T = 26; for (let i = 0; i < 12; i++) { const an = R() * TAU, d = 3 + R() * 5, x = LONGNECK_HOME.x + Math.sin(an) * d, z = LONGNECK_HOME.z + Math.cos(an) * d * 0.7; if (Math.hypot(x - LAKE.x, z - LAKE.z) < 15 && Math.hypot(x - a.x, z - a.z) > 4) { goal.set(x, 0, z); break; } } }
      else if (r < 0.68 && state !== 'drink') { state = 'drink'; T = 8 + R() * 5; }
      else { state = r < 0.86 ? 'look' : 'scan'; T = 4 + R() * 5 + night * 4; }
    };
    legs.reset(a);
    const o = {
      who: 'longneck', rig, a, legs, get state() { return roarT >= 0 ? 'roar' : state; },
      reset() { a.x = LONGNECK_HOME.x; a.z = LONGNECK_HOME.z; a.y = groundY(a.x, a.z); a.yaw = -1.25; a.yawRate = a.speed = 0; legs.reset(a); state = 'look'; T = 6; st = 0; roarT = -1; curious = delay = 0; goal.set(a.x, 0, a.z); rig.pulseT = -1; rig.glowBoost = 0; },
      roar() { if (roarT < 0) { roarT = 0; roared = false; } },
      touch() { curious = 7; tiltT = 0; rig.startPulse(1.3, 2, 0.8); const p = archerPos(), dx = p.x - a.x, dz = p.z - a.z, d = Math.hypot(dx, dz) || 1; const x = a.x + dx / d * 5, z = a.z + dz / d * 5; if (Math.hypot(x - LAKE.x, z - LAKE.z) < 18) { goal.set(x, 0, z); state = 'walk'; st = 0; T = 18; } else { state = 'look'; T = 6; st = 0; } },
      notice(d) { delay = d; if (state === 'drink' || state === 'scan') { state = 'look'; st = 0; T = 4; } },
      force(s, t, x, z) { state = s; st = 0; T = t || 8; if (x !== undefined) goal.set(x, 0, z); },
      step(dt, t) {
        st += dt; T -= dt; delay -= dt; curious -= dt; if (T < 0 && roarT < 0) pick();
        // ---- walk
        const dx = goal.x - a.x, dz = goal.z - a.z, d = Math.hypot(dx, dz); walking = state === 'walk' && roarT < 0 && d > 1.2; if (state === 'walk' && !walking && roarT < 0) T = Math.min(T, 0.2);
        const want = walking ? wrap(Math.atan2(dx, dz) - a.yaw) : 0;
        a.yawRate = damp(a.yawRate, walking ? clamp(want * 0.35, -0.17, 0.17) : 0, 1.4, dt); a.yaw += a.yawRate * dt;
        a.speed = damp(a.speed, walking ? 1.05 * smooth(2.2, 0.5, Math.abs(want)) * smooth(0.6, 4, d) + 0.05 : 0, 0.9, dt); if (a.speed < 0.02 && !walking) a.speed = 0;
        a.x += Math.sin(a.yaw) * a.speed * dt; a.z += Math.cos(a.yaw) * a.speed * dt;
        legs.update(dt, a);
        // ---- body rides on the feet: height, slope, weight shift to the loaded side
        const L = legs.L, back = (L[0].pos.y + L[2].pos.y) / 2, front = (L[1].pos.y + L[3].pos.y) / 2, len = Math.abs(L[1].hz - L[0].hz) || 5;
        a.y = damp(a.y, (back + front) / 2, 1.8, dt);
        let side = 0; for (const l of L) if (l.swing) side += (l.hx > 0 ? -1 : 1) * Math.sin(Math.PI * l.u); // lean away from the lifted leg
        spring(sway, side, 2.6, 0.7, dt); spring(heave, 0, 5, 0.35, dt); spring(crouch, 0, 4, 0.5, dt);
        const breath = Math.sin(t * 1.15), rr = roarT;
        const inhale = rr >= 0 ? hump(0, 0.75, 1.0, 2.6, rr) : 0, thrust = rr >= 0 ? hump(0.8, 1.35, 3.0, 4.2, rr) : 0, coil = rr >= 0 ? hump(0, 0.65, 0.85, 1.3, rr) : 0;
        bodyPitch = damp(bodyPitch, -Math.atan2(front - back, len) * 0.75, 1.5, dt); bodyRoll = damp(bodyRoll, sway.x * 0.028, 6, dt);
        const p = rig.c.root; p.position.set(a.x, a.y, a.z); p.rotation.set(0, a.yaw, 0);
        const h = B.hips, h0 = rig.rp.hips; h.position.set(h0.x + sway.x * 0.16, h0.y - legs.drop - 0.1 + heave.x * 0.5 + breath * 0.03 - drink * 0.25 - coil * 0.28, h0.z + drink * 0.25 - coil * 0.3 + thrust * 0.15);
        const hp = bodyPitch + drink * 0.05 + coil * 0.03 - thrust * 0.05;
        rig.rot('hips', hp, sway.x * 0.03, bodyRoll); rig.rot('spine1', breath * 0.004, -sway.x * 0.03, -bodyRoll * 0.5); rig.rot('spine2', -thrust * 0.02, -sway.x * 0.03, 0);
        rig.breathe(0.012 * breath + 0.045 * inhale);
        // ---- neck pose: blend of poses, each joint a softer spring than the one before = follow-through
        drink = damp(drink, state === 'drink' && roarT < 0 && T > 1.2 ? 1 : 0, state === 'drink' ? 0.95 : 1.3, dt);
        const mv = smooth(0.1, 0.7, a.speed), kD = drink > 0.01 ? rig.reach(this.hpBase(hp), POSE.drink, LAKE.y + 0.03 - a.y + legs.drop + 0.1 + 0.25 * drink) : 0;
        const tall = roarT >= 0 ? 0 : state === 'look' || curious > 0 ? 1 : 0;
        const step2 = Math.sin((legs.phase * 2) * TAU) * mv; // neck nods twice per stride
        // ---- gaze
        let has = false; gazeW = damp(gazeW, 0, 0, dt);
        if (world.arrowOn && delay < 0) { gaze.lerp(world.arrow, 1 - Math.exp(-5 * dt)); has = true; }
        else if (world.riding) { gaze.lerp(ctx.camera.position, 1 - Math.exp(-3 * dt)); has = true; }
        else if (world.spotT < 3) { gaze.lerp(world.spot, 1 - Math.exp(-3 * dt)); has = true; }
        else if (state === 'look' || curious > 0) { gaze.lerp(ctx.station === 1 ? archerPos() : world.view, 1 - Math.exp(-1.2 * dt)); has = true; }
        lookAngles(rig, a.yaw, gaze, LA); has = has && roarT < 0;
        scan = Math.sin(t * 0.31) * 0.5 + Math.sin(t * 0.17 + 2) * 0.35;
        const gy = has ? clamp(LA.y, -2.1, 2.1) * (1 - 0.5 * smooth(2.1, 3.1, Math.abs(LA.y))) : state === 'drink' ? 0.12 * Math.sin(t * 0.4) : scan * (state === 'scan' ? 0.9 : 0.35) + a.yawRate * 2.5;
        const gp = has ? clamp(LA.p, -0.75, 0.7) : 0.08 + 0.06 * Math.sin(t * 0.4);
        gz.y = damp(gz.y, gy, 1.9, dt); gz.p = damp(gz.p, gp, 2.2, dt);
        let sumP = hp, sumY = 0; const kD1 = kD * drink, dY = 1 - 0.75 * drink;
        rig.rot('chest', POSE.drink[0] * kD1 + POSE.cruise[0] * mv + POSE.roar[0] * thrust + POSE.coil[0] * coil - breath * 0.006, sway.x * 0.03, 0); sumP += B.chest.rotation.x;
        for (let i = 0; i < 6; i++) {
          const k = i + 1, w = 3.4 - i * 0.24, lag = Math.sin(t * 0.55 - i * 0.55) * 0.02;
          const pt = POSE.cruise[k] * (0.3 + 0.7 * mv) * (1 - tall) * (1 - drink) * (roarT >= 0 ? 0 : 1) + POSE.tall[k] * tall + POSE.drink[k] * kD1 + POSE.coil[k] * coil * 1.3 + POSE.roar[k] * thrust * 1.35 + lag + step2 * 0.014 * (i < 3 ? 1 : -1);
          spring(pit[i], pt, w * (1 + thrust * 0.7), 0.62, dt);
          spring(yaw[i], gz.y * dY * (0.1 + 0.026 * i) + Math.sin(t * 0.42 - i * 0.5) * 0.02 - sway.x * 0.012, w * 0.9, 0.66, dt);
          rig.rot(NK[i], pit[i].x + (thrust > 0 ? Math.sin(t * 27 + i) * 0.004 * thrust : 0), yaw[i].x, yaw[i].x * -0.12 * dY); sumP += pit[i].x; sumY += yaw[i].x;
        }
        // ---- head: always aims itself, whatever the neck does under it
        tiltT += dt; tilt = curious > 0 ? 0.42 * Math.sin(tiltT * 1.1) * smooth(0, 0.6, tiltT) : 0; spring(headR, tilt, 5, 0.6, dt);
        spring(headP, roarT >= 0 ? lerp(0.35 * coil, -0.62, thrust) : lerp(gz.p, 0.95, drink), 4.6, 0.62, dt);
        rig.rot('head', clamp(headP.x - sumP, -1.25, 1.35), clamp(gz.y * dY - sumY, -0.6, 0.6), headR.x);
        // ---- jaw: sips, chewing, roar
        const sip = drink > 0.85 ? Math.max(0, Math.sin(t * 4.2)) * 0.09 : 0; gulp = damp(gulp, drink > 0.3 && T < 1.2 ? 1 : 0, 2, dt);
        spring(jaw, sip + gulp * 0.12 * Math.max(0, Math.sin(t * 5)) + thrust * (0.52 + 0.04 * Math.sin(t * 21)) + 0.012, 14, 0.7, dt); rig.rot('jaw', Math.max(0, jaw.x));
        nextDrip -= dt; if (drink > 0.9 && nextDrip < 0) { nextDrip = 1.1 + R() * 0.8; headPos(rig, t2); t2.x += Math.sin(a.yaw) * 0.6; t2.z += Math.cos(a.yaw) * 0.6; t2.y = LAKE.y; if (Math.hypot(t2.x - LAKE.x, t2.z - LAKE.z) < LAKE.r) emit('splash', 'longneck', t2, false, true); }
        // ---- tail: slow heavy wave from the hips, lags turns
        for (let i = 0; i < 5; i++) { const w = 2.5 - i * 0.24; spring(tailY[i], -a.yawRate * (0.55 + 0.15 * i) + Math.sin(t * 0.62 - i * 0.62) * (0.04 + 0.014 * i) - sway.x * 0.045, w, 0.5, dt); spring(tailP[i], -hp * (i ? 0 : 0.8) + Math.sin(t * 0.47 - i * 0.7) * 0.015 - thrust * 0.075 + coil * 0.03 - heave.x * 0.03, w, 0.5, dt); rig.rot('tail' + (i + 1), tailP[i].x, tailY[i].x, 0); }
        // ---- roar timeline
        if (roarT >= 0) { if (!roared && roarT > 0.4 && rig.pulseT < 0) rig.startPulse(0.95, 3, 0.9); roarT += dt; if (!roared && roarT > 1.0) { roared = true; emit('roar', 'longneck', headPos(rig, t2), true); } if (roarT > 4.4) { roarT = -1; state = 'look'; T = 5; st = 0; } }
        p.updateMatrixWorld(true); legs.solve(dt, a.yaw);
        rig.skin(dt, R, thrust * 0.75 + (drink > 0.6 ? 0.35 : 0));
      },
      hpBase(hp) { base.set(zero); base[0] = hp; return base; },
    };
    return o;
  })();

  // ================================================================ FLYER
  const flyer = (() => {
    const rig = make(FLYER, 1, 'flyer', [0, 0, 0, 9]), B = rig.B, R = stream((s) => s + 23), P = { ...FLYER_PATH };
    const holder = new THREE.Group(); group.add(holder); holder.add(rig.c.root); rig.c.root.position.copy(rig.rest.chest || V()).multiplyScalar(-1); // turns about the chest
    if (rig.c.mesh) rig.c.mesh.boundingSphere.center.copy(rig.rest.chest || V());
    const pos = V(P.cx + P.rx, P.cy, P.cz), vel = V(), prev = V(), off = V(), goal = V(), W = V(), sv = V(), camF = V(), cp = V(); let yaw = Math.PI, pitch = 0, bank = 0, v = 14, mode = 'orbit', mt = 0;
    const roll = sp(), headY = sp(), headP = sp(), legP = sp(), jaw = sp(), wing = [sp(), sp(), sp()]; let amp = 0, ampT = 0, beats = 0, ph = 0, rest = 2, tuck = 0, call = -1, spin = -1, side = 1, delay = 0, fold = 0;
    const sideOf = (n) => ((rig.rest[n] ? rig.rest[n].x : 1) >= 0 ? 1 : -1), sL = sideOf('wingL2'), sR = -sL;
    const orbit = (th, out) => out.set(P.cx + Math.cos(th) * P.rx, P.cy + 4.5 * Math.sin(th * 2 + 0.6) + 2 * Math.sin(world.t * 0.13), P.cz + Math.sin(th) * P.rz);
    const flap = (n) => { if (beats < n) beats = n; };
    // low, close loops in front of whoever is watching; the wide lap between the islands only behind the menu
    const LAPS = [{ cx: 4, cy: 18, cz: -56, rx: 40, rz: 40 }, { cx: 6, cy: 29, cz: -176, rx: 40, rz: 40 }];
    const lap = (k) => { const q = ctx.state === 'menu' ? FLYER_PATH : LAPS[ctx.station ? 1 : 0]; for (const n in LAPS[0]) P[n] += (q[n] - P[n]) * k; };
    const home = () => { lap(1); const st1 = ctx.station ? 1 : 0, th = st1 ? 3.75 : 0.62; pos.set(P.cx + Math.cos(th) * P.rx, P.cy + 2, P.cz + Math.sin(th) * P.rz); yaw = Math.atan2(-Math.sin(th) * P.rx, Math.cos(th) * P.rz); pitch = bank = 0; v = 14; mode = 'orbit'; mt = 0; spin = -1; call = -1; sv.set(Math.sin(yaw) * v, 0, Math.cos(yaw) * v); prev.copy(pos); roll.x = roll.v = 0; rig.pulseT = -1; rig.glowBoost = 0; };
    return {
      who: 'flyer', rig, pos, W, get mode() { return mode; }, get v() { return v; }, get bank() { return roll.x; },
      reset: home,
      dive() { if (mode === 'ride') return; mode = 'dive'; mt = -0.5; flap(2); const s = ISLANDS[ctx.station ? 1 : 0].station, f = ctx.station ? 1 : -1; side = R() < 0.5 ? -1 : 1; W.set(s.x + side * 3, s.y + 9, s.z + f * 27); rig.startPulse(0.9, 2, 0.8); },
      touch() { spin = 0; rig.startPulse(0.8, 3, 1); call = 0.35; if (mode === 'orbit') { this.dive(); mt = -1.2; } },
      ride() { mode = 'ride'; mt = 0; off.copy(pos).sub(ctx.camera.position); if (off.length() > 170) off.setLength(170); camF.set(0, 0, 0); cp.copy(ctx.camera.position); side = 1; flap(6); call = 1.6; },
      endRide() { if (mode !== 'ride') return; mode = 'orbit'; mt = 0; v = clamp(sv.length(), 12, 30); if (sv.lengthSq() > 4) { yaw = Math.atan2(sv.x, sv.z); pitch = clamp(Math.asin(clamp(sv.y / sv.length(), -1, 1)), -0.6, 0.5); } },
      step(dt, t) {
        mt += dt; prev.copy(pos); lap(1 - Math.exp(-0.5 * dt));
        if (mode === 'ride') { // offset to the camera eases to "just ahead, beside you"
          const cam = ctx.camera; cam.getWorldDirection(t1); if (camF.lengthSq() < 0.1) camF.copy(t1); camF.lerp(t1, 1 - Math.exp(-4 * dt)).normalize();
          const fl = Math.hypot(camF.x, camF.z) || 1, rx = -camF.z / fl, rz = camF.x / fl, dr = Math.sin(mt * 0.9) * 1.6;
          const land = cam.aspect > 1 ? 1.7 : 1; goal.set(camF.x * 20 + rx * side * (4.6 * land + dr), camF.y * 20 + 1.8 + Math.sin(mt * 1.3) * 0.9, camF.z * 20 + rz * side * (4.6 * land + dr));
          const k = smooth(0, 2.0, mt); off.lerp(goal, 1 - Math.exp(-(0.6 + 5 * k) * dt)); pos.copy(cam.position).add(off); const g = groundY(pos.x, pos.z); if (g !== null && pos.y < g + 4.5) { pos.y = g + 4.5; off.y = pos.y - cam.position.y; }
          t2.copy(pos).sub(prev).multiplyScalar(1 / Math.max(dt, 1e-4)); if (t2.length() < 110) sv.lerp(t2, 1 - Math.exp(-4 * dt)); // a camera cut must not whip the body round
          if (sv.lengthSq() > 1) { const ny = Math.atan2(sv.x, sv.z), yr = wrap(ny - yaw); yaw += yr * (1 - Math.exp(-4 * dt)); bank = clamp(yr * 1.4 + Math.sin(mt * 0.9) * 0.16, -0.8, 0.8); pitch = damp(pitch, clamp(Math.asin(clamp(sv.y / sv.length(), -1, 1)), -0.6, 0.6), 3, dt); }
          v = clamp(sv.length(), 10, 40); if (beats <= 0 && R() < dt * 0.9) flap(3); if (mt > 16) this.endRide(); // admin default: safety if 'rideend' never comes
        } else {
          if (mode === 'dive') { if (mt > 0) { const d = pos.distanceTo(W); if (d < 11 || mt > 7 || (d < 60 && mt > 1 && t1.copy(W).sub(pos).dot(sv) < 0)) { mode = 'orbit'; mt = 0; flap(5); if (call < 0) call = 0.1; } } }
          const th = Math.atan2((pos.z - P.cz) / P.rz, (pos.x - P.cx) / P.rx); if (mode === 'dive' && mt > 0) goal.copy(W); else orbit(th + 0.42, goal);
          const dx = goal.x - pos.x, dy = goal.y - pos.y, dz = goal.z - pos.z, hd = Math.hypot(dx, dz), dv = mode === 'dive' && mt > 0;
          const rate = clamp(wrap(Math.atan2(dx, dz) - yaw) * (dv ? 1.8 : 0.9), dv ? -1.5 : -0.9, dv ? 1.5 : 0.9); bank = clamp(Math.atan(v * rate / (dv ? 32 : 13)), -1.12, 1.12);
          let pw = clamp(Math.atan2(dy, hd), -0.95, 0.42) + (mode === 'dive' && mt < 0 ? 0.28 : 0); const g = groundY(pos.x + sv.x * 0.7, pos.z + sv.z * 0.7); if (g !== null && pos.y + sv.y * 0.7 < g + 6) pw = 0.5;
          for (const I of ISLETS) { const q = Math.hypot(pos.x + sv.x - I.x, pos.y + sv.y - I.y, pos.z + sv.z - I.z); if (q < I.r + 7) pw = 0.45; }
          pitch = damp(pitch, pw, dv ? 2.4 : 1.5, dt); v += (-Math.sin(pitch) * 7 + ((dv ? lerp(20, clamp(hd / 2.4, 25, 50), smooth(1.3, 0.3, Math.abs(wrap(Math.atan2(dx, dz) - yaw)))) : 13.5) - v) * (dv ? 1.3 : 0.55) + amp * 1.6) * dt; v = clamp(v, 9, 52); // a far flyer stoops fast so the answer to a bullseye is seen in time
        }
        spring(roll, bank, 2.8, 0.8, dt);
        if (mode !== 'ride') { yaw += (mode === 'dive' ? 32 : 13) * Math.tan(roll.x) / v * dt; const c = Math.cos(pitch); sv.set(Math.sin(yaw) * c * v, Math.sin(pitch) * v, Math.cos(yaw) * c * v); pos.addScaledVector(sv, dt); }
        // ---- flapping comes in bursts; long glides between
        rest -= dt; if (rest < 0) { flap(2 + (R() * 4 | 0)); rest = 5 + R() * 6; } if (pitch > 0.16 && beats < 1) flap(2);
        const dv = mode === 'dive' && mt > 0 && pitch < -0.12; ampT = beats > 0 && !dv ? 1 : 0; amp = damp(amp, ampT, ampT ? 4.5 : 2.2, dt); tuck = damp(tuck, dv ? 1 : 0, 2.6, dt);
        if (amp > 0.03) { const down = Math.sin(ph) < 0 ? 1 : 1.0, o = ph; ph += dt * TAU * (mode === 'ride' ? 1.05 : 0.88) * (Math.cos(ph) < 0 ? 1.25 : 0.85) * down; // power stroke faster than recovery
          if (o < Math.PI / 2 && ph >= Math.PI / 2 && amp > 0.3) emit('flap', 'flyer', pos, amp > 0.7); if (ph > TAU) { ph -= TAU; beats--; } } else ph = 0;
        const air = Math.sin(t * 1.7) * 0.025 + Math.sin(t * 0.9 + 1) * 0.03, up = Math.max(0, Math.cos(ph)) * amp; fold = damp(fold, up, 14, dt);
        spring(wing[0], 0.09 + air + amp * (0.62 * Math.sin(ph) + 0.06) - tuck * 0.12, 16, 0.8, dt); spring(wing[1], 0.02 + air * 1.2 + amp * 0.46 * Math.sin(ph - 0.75), 13, 0.7, dt); spring(wing[2], 0.05 + air * 1.6 + amp * 0.42 * Math.sin(ph - 1.45), 10, 0.55, dt);
        const f1 = 0.16 * fold + 0.3 * tuck, f2 = -0.3 * fold - 0.16 * tuck, f3 = 0.36 * fold + 0.62 * tuck, tw1 = amp * 0.16 * Math.cos(ph); // leading edge dips on the down stroke
        for (const sd of [sL, sR]) { const n = sd === sL ? 'wingL' : 'wingR', ail = roll.v * 0.05 * sd; rig.rot(n + '1', -tw1 + ail, sd * f1, sd * wing[0].x); rig.rot(n + '2', -tw1 * 0.6, sd * f2, sd * wing[1].x); rig.rot(n + '3', 0, sd * f3, sd * wing[2].x); }
        // ---- body answers the wings
        const heave = -amp * 0.3 * Math.sin(ph - 0.35); let rl = -roll.x; if (spin >= 0) { spin += dt / 1.25; rl += TAU * smooth(0, 1, spin) * side; if (spin >= 1) spin = -1; }
        holder.position.set(pos.x, pos.y + heave, pos.z); holder.rotation.set(-pitch + amp * 0.05 * Math.sin(ph + 0.6), yaw, rl, 'YXZ');
        rig.rot('hips', amp * 0.07 * Math.sin(ph - 0.8)); rig.rot('spine1', amp * 0.03 * Math.sin(ph - 0.4)); rig.breathe(0.012 * Math.sin(t * 2.4));
        spring(legP, pitch * 0.25 + amp * 0.16 * Math.sin(ph - 1.6) + 0.05 * Math.sin(t * 1.3), 6, 0.45, dt);
        rig.rot('BLUp', legP.x, 0, roll.x * 0.1); rig.rot('BRUp', legP.x * 0.9 + 0.02 * Math.sin(t * 1.9), 0, roll.x * 0.1); rig.rot('BLLo', legP.x * 0.8); rig.rot('BRLo', legP.x * 0.8 + 0.03); rig.rot('BLFt', legP.v * 0.03); rig.rot('BRFt', legP.v * 0.03);
        // ---- eyes on the arrow or the archer, head stays level through banks
        delay -= dt; let gy = clamp(bank * 0.55, -0.6, 0.6), gp = 0.06; const tg = world.arrowOn ? world.arrow : mode === 'ride' ? ctx.camera.position : mode === 'dive' ? archerPos() : world.spotT < 2.5 ? world.spot : null;
        if (tg && delay < 0 && pos.distanceTo(tg) < 160) { t1.copy(tg).sub(pos); q1.copy(holder.quaternion).invert(); t1.applyQuaternion(q1); const y = Math.atan2(t1.x, t1.z); if (Math.abs(y) < 2.4) { gy = clamp(y, -1.15, 1.15) * (mode === 'ride' ? 0.5 + 0.5 * Math.sin(mt * 1.1) : 1); gp = clamp(-Math.atan2(t1.y, Math.hypot(t1.x, t1.z)), -0.6, 0.8) * 0.8; } }
        spring(headY, gy, 4.5, 0.65, dt); spring(headP, gp + pitch * 0.35 - heave * 0.12, 5, 0.65, dt);
        rig.rot('neck1', headP.x * 0.3, headY.x * 0.33, roll.x * 0.15); rig.rot('neck2', headP.x * 0.3, headY.x * 0.33, roll.x * 0.2); rig.rot('head', headP.x * 0.4, headY.x * 0.34, clamp(roll.x, -0.7, 0.7) * 0.35);
        if (call >= 0) { const c0 = call; call -= dt; if (c0 > 0 && call <= 0) { call = -1.2; emit('roar', 'flyer', pos, false); } } else if (call > -9 && call < -0.01) { call = Math.min(0, call + dt); if (call > -0.02) call = -10; }
        const cry = call > -1.21 && call < -0.01 ? Math.sin(clamp(-call / 1.2, 0, 1) * Math.PI) : 0; spring(jaw, 0.02 + cry * 0.5, 16, 0.6, dt); rig.rot('jaw', Math.max(0, jaw.x));
        rig.skin(dt, R, tuck * 0.35);
      },
    };
  })();

  // ================================================================ RUNNERS
  const N = 7, SIZE = [1.24, 1.12, 0.72, 1.3, 1.16, 1.08, 1.22]; // index 2 is the young one and stays in at tier 0
  const TINT = [null, '#fff0cc', '#fffbe0', '#f3dcff', '#ffd9cc', '#e6ffe6', '#ffe9dc'];
  const herd = { goal: V(HERD_STAGE.x, 0, HERD_STAGE.z), t: 16, calm: 99 }, HR = stream((s) => s + 37), I0 = ISLANDS[0];
  const posts = TARGET_SPOTS[0].filter((s) => s.islet < 0).map((s) => ({ x: s.x, z: s.z, r: 1.7 })); posts.push({ x: I0.beacon.x, z: I0.beacon.z, r: 5 }, { x: I0.station.x, z: I0.station.z, r: 8 });
  for (const q of ctx.api?.flora?.trees || []) if (q.islet === undefined || q.islet < 0) if (q.isl === 0 || q.isl === undefined) posts.push({ x: q.x, z: q.z, r: 1.3 });
  const runners = [];
  // Lanes from the archer to the near targets: the herd may cross them, but does not stand in them.
  const LANES = TARGET_SPOTS[0].filter((s) => s.islet < 0).map((s) => { const dx = s.x - I0.station.x, dz = s.z - I0.station.z, l = Math.hypot(dx, dz); return [dx / l, dz / l]; });
  const free = (x, z) => LANES.every(([dx, dz]) => Math.abs((x - I0.station.x) * dz - (z - I0.station.z) * dx) > 0.95);
  const spot = (id, R, out, q = herd.goal, near = 1.2, far = 5.2) => { const wide = id === 4 || id === 6 ? 1.7 : 1; for (let k = 0; k < 14; k++) { const an = R() * TAU, d = (near + R() * (far - near)) * wide; out.x = q.x + Math.cos(an) * d; out.z = q.z + Math.sin(an) * d * 0.85; if (free(out.x, out.z) && out.z < 14.5) break; } return out; };
  const makeRunner = (id) => {
    const s = SIZE[id], rig = make(RUNNER, s, 'runner' + id, [0, 1, 0, 2.6], TINT[id]), B = rig.B, R = stream((sd) => sd * 13 + 101 * id + 5), hipH = rig.rest.BLUp.y, baby = s < 0.7;
    if (baby && B.head) B.head.scale.setScalar(1.22);
    const legs = new Legs(rig, ['BL', 'BR'], [0, 0.5], { narrow: 0.72, stride0: 0.62 * hipH, stride1: 0.34 * hipH, dutyWalk: 0.62, dutyRun: 0.33, vWalk: 1.2, vRun: 5, ahead: 0.38, vMin: 0.16, settle: 0.13 * hipH / 0.95, settleDur: 0.26, maxDur: 0.42, maxSwing: 1, over: 0.35, lift0: 0.13 * hipH, lift1: 0.012 * hipH, toeOff: 0.75, curl: 1.0, reachUp: 0.32, maxRoll: 1.0, minLen: 0.76 });
    const a = { x: 0, z: 0, y: 0, yaw: 0, yawRate: 0, speed: 0, hop: 0 };
    const place = () => { // spread round the lawn, mostly side on to the archer
      for (let k = 0; k < 20; k++) { spot(id, R, a, HERD_STAGE, 1, 6); if (runners.every((q) => q.id >= id || Math.hypot(q.a.x - a.x, q.a.z - a.z) > 2.6)) break; }
      a.yaw = (R() < 0.5 ? 1 : -1) * (1.2 + R() * 0.7); a.y = groundY(a.x, a.z); a.yawRate = a.speed = a.hop = 0; legs.air = false; legs.reset(a); };
    place();
    const chain = ['hips', 'spine1', 'spine2', 'chest', 'neck1', 'neck2', 'head'], ex = rig.extent.head; rig.headAbs = 1.05; rig.chain(chain, ex ? [ex.tipY - rig.rest.head.y - 0.02, ex.maxZ - rig.rest.head.z] : [0, 0.2]);
    const GR = [0.46, 0.03, 0.05, 0.08, 0.62, 0.42, 0], base = new Float32Array(7);
    const pit = [sp(), sp()], ny = [sp(), sp()], tY = [sp(), sp(), sp()], tP = [sp(), sp(), sp()], hY = sp(), hP = sp(), hR = sp(), jaw = sp(), crouch = sp(), lean = sp(), roll = sp(), bodyP = sp();
    const goal = V(a.x, 0, a.z), gaze = V(), dart = { y: 0, p: 0, t: 0 }; let state = id % 3 === 1 ? 'idle' : id === 5 ? 'preen' : 'graze', T = 2 + R() * 6, st = 0, graze = 0, preen = 0, lie = 0, shake = -1, vHop = 0, pre = -1, tiltS = 1, prevSpeed = 0, delay = 0, follow = 9, cry = 0, side = 1, fearX = 0, fearZ = 0, stepDamp = 0, look = 0, gait = 0, prevYaw = a.yaw, chirp = -1;
    legs.onStep = (l) => { crouch.v -= 0.1 + a.speed * 0.06; if (a.speed > 2.2 && t3.copy(l.pos).distanceTo(ctx.camera.position) < 80) emit('step', rig.who, l.pos, false); };
    const set = (n, t) => { state = n; st = 0; T = t; };
    const next = () => {
      const night = ctx.U ? ctx.U.uNight.value : 0, r = R(), far = Math.hypot(a.x - herd.goal.x, a.z - herd.goal.z) > (id === 4 || id === 6 ? 11 : 7);
      if (state === 'rest' && night > 0.55 && r < 0.85) return set('rest', 8 + R() * 10); if (night > 0.7 && r < 0.4 && !far && id !== 0) return set('rest', 14 + R() * 14); // one keeps watch
      if (far || r < 0.22) { if (baby) spot(id, R, goal, runners[0].a, 1.8, 3.4); else spot(id, R, goal); return set('walk', 9); }
      if (r < 0.6) return set('graze', 5 + R() * 8); if (r < 0.74) { side = R() < 0.5 ? -1 : 1; return set('preen', 3 + R() * 2.5); } if (r < 0.8) { shake = 0; }
      set('idle', 2 + R() * 4); look = R() < 0.55 ? 1 : 0;
    };
    return {
      who: rig.who, id, rig, a, legs, reset() { place(); prevYaw = a.yaw; prevSpeed = 0; state = id % 3 === 1 ? 'idle' : id === 5 ? 'preen' : 'graze'; T = 2 + R() * 6; st = graze = preen = lie = vHop = cry = 0; shake = pre = chirp = -1; delay = 0; follow = 9; goal.set(a.x, 0, a.z); rig.pulseT = -1; rig.glowBoost = 0; }, get state() { return state; }, get lookT() { return follow; }, force(n, t = 8, x, z) { set(n, t); if (x !== undefined) goal.set(x, 0, z); if (n === 'preen') side = 1; },
      startle(p, d) { if (state === 'startle' || (state === 'flee' && st < 0.6)) return; fearX = p.x; fearZ = p.z; world.spot.copy(p); gaze.copy(p); delay = d; pre = -1; set('startle', d + 0.62); shake = -1; },
      glance(d) { delay = d; follow = 0; if (state === 'graze' || state === 'preen') set('idle', 1.8 + R() * 1.6); look = 1; },
      touch() { rig.startPulse(0.85, 2, 1); tiltS = R() < 0.5 ? -1 : 1; chirp = 0.35; set('curious', 7); const q = archerPos(), dx = q.x - a.x, dz = q.z - a.z, d = Math.hypot(dx, dz) || 1, go = clamp(d - 9, 0, 5); goal.set(a.x + dx / d * go, 0, a.z + dz / d * go); if (d > 80) goal.set(a.x, 0, a.z); crouch.v -= 0.5; },
      step(dt, t) {
        st += dt; T -= dt; delay -= dt; follow += dt;
        // ---- brain: pick speed and heading
        let vT = 0, dirX = Math.sin(a.yaw), dirZ = Math.cos(a.yaw), turn = 0, acc = 2.4, maxTurn = 2.6, steer = false;
        if (state === 'walk' || state === 'curious') { const dx = goal.x - a.x, dz = goal.z - a.z, d = Math.hypot(dx, dz); if (d > 0.7 && (state !== 'curious' || st > 1.1)) { dirX = dx / d; dirZ = dz / d; vT = (state === 'curious' ? 0.95 : d > 7 ? 2.6 : 1.25) * smooth(0, 1.6, d) + 0.25; steer = true; } else if (state === 'walk') T = -1; }
        else if (state === 'startle') { if (delay < 0 && pre < 0) { pre = 0; crouch.v -= 1.9 * s; } if (pre >= 0) { pre += dt; if (pre > 0.1 && !legs.air && vHop === 0) { vHop = 2.3 + R() * 0.6; legs.air = true; a.hop = 0.001; if (R() < 0.6) chirp = 0; } } if (pre > 0.1) { dirX = a.x - fearX; dirZ = a.z - fearZ; vT = 5; acc = 12; maxTurn = 6.5; steer = true; } }
        else if (state === 'flee') { dirX = a.x - fearX + (HR() - 0.5) * 0.4; dirZ = a.z - fearZ; vT = (baby ? 5.2 : 7.6 - id * 0.22) * smooth(-0.1, 0.5, T); acc = 13; maxTurn = 4.6; steer = true; }
        else if (state === 'lookback') { const w = wrap(Math.atan2(fearX - a.x, fearZ - a.z) - a.yaw); if (st > 0.2 && Math.abs(w) > 0.7) turn = Math.sign(w) * 2.4; acc = 9; }
        else if (state === 'curious' || state === 'idle') { /* stands */ }
        if (steer) { // soft avoidance: rim, posts, station, neighbours
          let l = Math.hypot(dirX, dirZ) || 1; dirX /= l; dirZ /= l; const e = edgeT(I0, a.x + dirX * 2.5, a.z + dirZ * 2.5), k = smooth(0.62, 0.86, e) * 3, cl = Math.hypot(a.x, a.z) || 1, tx = -a.z / cl, tz = a.x / cl, sg = tx * Math.sin(a.yaw) + tz * Math.cos(a.yaw) >= 0 ? 1 : -1; // run along the rim, not into it
          dirX += (-a.x / cl + tx * sg * 0.9) * k; dirZ += (-a.z / cl + tz * sg * 0.9) * k;
          for (const p of posts) { const dx = a.x - p.x, dz = a.z - p.z, d = Math.hypot(dx, dz) || 1, w = smooth(p.r + 3.2, p.r, d) * 2.4; dirX += dx / d * w; dirZ += dz / d * w; }
          for (const q of runners) if (q !== this && q.rig.on) { const dx = a.x - q.a.x, dz = a.z - q.a.z, d = Math.hypot(dx, dz) || 1, w = smooth(2.6, 0.8, d) * 1.5; dirX += dx / d * w; dirZ += dz / d * w; if (state === 'flee' && d < 9) { dirX += Math.sin(q.a.yaw) * 0.12; dirZ += Math.cos(q.a.yaw) * 0.12; } }
          const w = wrap(Math.atan2(dirX, dirZ) - a.yaw); turn = clamp(w * 5, -maxTurn, maxTurn); vT *= Math.max(state === 'flee' || state === 'startle' ? 0.35 : 0.12, smooth(2.1, 0.4, Math.abs(w)));
        }
        if (T < 0) { if (state === 'startle') set('flee', 1.5 + R() * 1.1); else if (state === 'flee') set('lookback', 2.6 + R() * 2); else if (state === 'lookback') { if (R() < 0.6) shake = 0; look = 1; set('idle', 1 + R() * 1.5); } else next(); }
        a.yawRate = damp(a.yawRate, turn, state === 'flee' ? 11 : 7, dt); a.yaw += a.yawRate * dt;
        a.speed += clamp(vT - a.speed, -acc * dt, acc * dt); if (a.speed < 0.03 && !vT) a.speed = 0;
        let nx = a.x + Math.sin(a.yaw) * a.speed * dt, nz = a.z + Math.cos(a.yaw) * a.speed * dt;
        for (const q of runners) if (q !== this && q.rig.on && q.a.speed <= a.speed) { const dx = nx - q.a.x, dz = nz - q.a.z, d = Math.hypot(dx, dz), m = 0.75 * (s + q.rig.s); if (d < m && d > 0.001) { nx += dx / d * (m - d) * Math.min(1, 6 * dt); nz += dz / d * (m - d) * Math.min(1, 6 * dt); } }
        if (edgeT(I0, nx, nz) < 0.88) { a.x = nx; a.z = nz; } else { a.speed *= Math.exp(-8 * dt); a.yaw += wrap(Math.atan2(-a.x, -a.z) - a.yaw) * Math.min(1, 4 * dt); }
        // ---- hop (startle): crouch, leave the ground, land with give
        if (legs.air) { a.hop += vHop * dt; vHop -= 9.8 * dt; if (a.hop <= 0 && vHop < 0) { a.hop = 0; crouch.v -= Math.min(1.5, -vHop * 0.55); vHop = 0; legs.air = false; for (const l of legs.L) { l.lift = 0; l.to.y = 0; } legs.phase = legs.duty + 0.01; if (a.speed > 2) emit('step', rig.who, legs.L[0].pos, false); } }
        const gY = groundY(a.x, a.z) ?? a.y; a.y = damp(a.y, legs.air ? gY : Math.min(gY, legs.meanY() + 0.02), 16, dt); legs.update(dt, a);
        // ---- weights
        const run = smooth(1.8, 5.5, a.speed / Math.sqrt(s)), mv = smooth(0.1, 0.9, a.speed); gait = damp(gait, mv, 8, dt);
        const pause = state === 'graze' && Math.sin(st * 0.9 + id) > 0.86 ? 0.55 : 1; graze = damp(graze, state === 'graze' && a.speed < 0.3 ? pause : 0, state === 'startle' ? 14 : 3.4, dt); preen = damp(preen, state === 'preen' ? 1 : 0, 4, dt); lie = damp(lie, state === 'rest' ? 1 : 0, state === 'startle' ? 12 : 1.7, dt);
        const ac = (a.speed - prevSpeed) / Math.max(dt, 1e-4); prevSpeed = a.speed; spring(lean, clamp(ac * 0.022, -0.3, 0.26), 9, 0.7, dt); spring(crouch, 0, 13, 0.42, dt); spring(roll, clamp(-a.yawRate * a.speed * 0.022, -0.34, 0.34), 8, 0.75, dt);
        const f = legs.phase, mid = legs.duty / 2, bob = Math.cos((f - mid) * 2 * TAU) * lerp(0.016, -0.05, run) * gait, sw = Math.cos((f - mid) * TAU) * gait * (1 - 0.6 * run), breath = Math.sin(t * (2.1 + run * 5) + id * 1.7) * (1 + run);
        if (shake >= 0) { shake += dt / 0.9; if (shake > 1) shake = -1; } const sh = shake >= 0 ? Math.sin(shake * 46) * Math.sin(shake * Math.PI) : 0;
        // ---- body
        const slope = (() => { const e = 0.5, y1 = groundY(a.x + Math.sin(a.yaw) * e, a.z + Math.cos(a.yaw) * e) ?? a.y, y0 = groundY(a.x - Math.sin(a.yaw) * e, a.z - Math.cos(a.yaw) * e) ?? a.y; return -Math.atan2(y1 - y0, 2 * e); })();
        base.fill(0); base[0] = 0; const alert = (state === 'lookback' || state === 'curious' || (state === 'idle' && look)) ? 1 : 0;
        spring(bodyP, slope * 0.45 + 0.13 * run + (alert ? -0.1 : 0) - lie * 0.04, 7, 0.75, dt); base[0] = bodyP.x + lean.x;
        const low = -legs.drop - 0.035 * hipH - run * 0.05 * hipH - lie * 0.6 * hipH - graze * 0.2 * hipH + crouch.x * 0.6 / s + bob * hipH, root = rig.c.root;
        root.position.set(a.x, a.y + a.hop, a.z); root.rotation.set(0, a.yaw, 0);
        B.hips.position.set(rig.rp.hips.x + sw * 0.035 + sh * 0.012, rig.rp.hips.y + low, rig.rp.hips.z);
        const kG = graze > 0.01 ? rig.reach(base, GR, 0.05 - low - a.hop + Math.max(0, -slope) * 0.0) : 0, nib = graze * Math.max(0, Math.sin(t * 5.2 + id)) * 0.5 * (Math.sin(t * 1.1 + id * 2) > -0.3 ? 1 : 0), kg = kG * graze;
        const hp = base[0] + GR[0] * kg; rig.rot('hips', hp, sw * 0.07 + sh * 0.05, roll.x + sw * 0.035 + sh * 0.12); rig.rot('spine1', GR[1] * kg + bob * 0.4, -sw * 0.05, -sh * 0.06); rig.rot('spine2', GR[2] * kg, -sw * 0.04 + ny[0].x * 0.08, sh * 0.1); rig.rot('chest', GR[3] * kg, ny[0].x * 0.12, -sh * 0.12);
        rig.breathe(0.014 * breath);
        // ---- attention: bird-like darts, but smooth pursuit while an arrow is in the air
        let has = false, tight = false; if (delay < 0) { if (world.arrowOn && follow < 6) { gaze.copy(world.arrow); has = tight = true; } else if (state === 'startle' || state === 'lookback') { t2.set(fearX, a.y + 1.2, fearZ); gaze.copy(t2); has = state !== 'startle' || pre > 0; } else if (world.riding && a.speed < 2) { gaze.copy(ctx.camera.position); has = tight = true; } else if (state === 'curious' || (state === 'idle' && look)) { gaze.copy(ctx.station === 0 ? archerPos() : world.view); has = true; } }
        dart.t -= dt; if (tight || dart.t < 0) { if (has) { lookAngles(rig, a.yaw, gaze, LA); const m = state === 'startle' ? 1 : 1; dart.y = clamp(LA.y, -2.2, 2.2) * m; dart.p = clamp(LA.p, -0.9, 0.6); if (!tight) { dart.y += (R() - 0.5) * 0.22; dart.t = 0.35 + R() * 0.7; } } else { dart.t = 0.5 + R() * 1.5; dart.y = (R() - 0.5) * (state === 'idle' ? 1.9 : 0.5) * (1 - run); dart.p = (R() - 0.45) * 0.35; } }
        const seeW = (1 - graze * 0.9) * (1 - preen) * (state === 'flee' ? 0.12 : 1) * (1 - lie * 0.5), gy = dart.y * seeW + a.yawRate * 0.1 + preen * side * 2.75, gp = lerp(dart.p * seeW, 0.75, preen);
        const thrust = Math.sin(f * 2 * TAU + 0.9) * gait * (1 - run) * 0.13, wn = tight ? 11 : 13; // walking head-bob
        spring(pit[0], GR[4] * kg + nib * 0.1 + 0.42 * run + lie * 0.5 + (alert ? -0.16 : 0) + thrust + preen * 0.25 - lean.x * 0.6, 12, 0.7, dt); spring(pit[1], GR[5] * kg + 0.16 * run + lie * 0.15 - thrust * 1.5 + (alert ? -0.08 : 0) + preen * 0.45, 13, 0.62, dt);
        spring(ny[0], gy * 0.36, wn, 0.72, dt); spring(ny[1], gy * 0.36, wn, 0.66, dt); rig.rot('neck1', pit[0].x, ny[0].x, -ny[0].x * 0.15); rig.rot('neck2', pit[1].x, ny[1].x, sh * 0.16);
        const sum = hp + (GR[1] + GR[2] + GR[3]) * kg + pit[0].x + pit[1].x, tl = state === 'curious' ? tiltS * 0.52 * (Math.sin(st * 1.7) > -0.2 ? 1 : -0.8) * smooth(0.15, 0.4, st) : state === 'lookback' && st > 1 ? 0.3 * Math.sin(st * 2.2 + id) : 0;
        spring(hY, gy - ny[0].x - ny[1].x + preen * Math.sin(t * 13) * 0.1, 15, 0.7, dt); spring(hP, lerp(gp - roll.x * 0, 1.05 + nib * 0.28, graze) + lie * 0.12, 15, 0.7, dt); spring(hR, tl + sh * 0.35 - (roll.x + sw * 0.035) * 0.8, 13, 0.6, dt);
        rig.rot('head', clamp(hP.x - sum, -1.5, 1.4), clamp(hY.x, -1.1, 1.1), hR.x);
        if (chirp >= 0) { chirp -= dt; if (chirp < 0) { cry = 1; emit('chirp', rig.who, headPos(rig, t2)); } } cry = damp(cry, 0, 5, dt);
        spring(jaw, 0.01 + cry * 0.55 + nib * 0.35 + preen * Math.max(0, Math.sin(t * 13)) * 0.16 + run * 0.1 * (0.5 + 0.5 * breath / 2), 24, 0.7, dt); rig.rot('jaw', Math.max(0, jaw.x));
        // ---- tail: counterweight. Rises when the body tips, whips against turns, waves down its length
        for (let i = 0; i < 3; i++) { const w = 11 - i * 2.2; spring(tY[i], -a.yawRate * (0.09 + 0.05 * i) - sw * (0.09 + 0.04 * i) + Math.sin(t * 1.3 + id - i * 0.8) * 0.05 * (1 + (state === 'curious' ? 2.6 : 0)) + sh * 0.2, w, 0.42, dt); spring(tP[i], (i ? 0 : -hp * 0.72 - run * 0.02) - bob * (1.2 + i) + crouch.v * 0.05 - lie * (i ? 0.03 : 0.2) + (alert && !i ? 0.12 : 0) + Math.sin(t * 0.9 + id - i) * 0.02, w, 0.45, dt); rig.rot('tail' + (i + 1), tP[i].x, tY[i].x, 0); }
        root.updateMatrixWorld(true); legs.solve(dt, a.yaw); rig.skin(dt, R, Math.max(lie * 0.95 * (world.arrowOn || follow < 2 ? 0.4 : 1), preen * 0.6, shake >= 0 ? 0.9 : 0));
      },
    };
  };
  for (let i = 0; i < N; i++) runners.push(makeRunner(i));

  // ================================================================ events
  const near = (r, p) => Math.hypot(r.a.x - p.x, (r.a.y - p.y) * 0.6, r.a.z - p.z);
  const order = runners.slice();
  const on = (n, f) => ctx.bus && ctx.bus.on(n, f), offA = () => { world.arrowOn = false; };
  on('release', () => { const p = archerPos(); world.arrowOn = true; world.arrowT = 0; world.arrow.copy(p); longneck.notice(0.35);
    if (ctx.station === 0) { order.sort((a, b) => near(a, p) - near(b, p)); order.forEach((r, i) => { if (i < 5) r.glance(0.08 + i * 0.13); }); } });
  on('arrowmove', (e) => { if (e && e.pos) { world.arrow.copy(e.pos); world.arrowT = 0; } });
  on('hit', (e) => { offA(); if (!e || !e.pos) return; world.spot.copy(e.pos); world.spotT = 0; for (const r of runners) { const d = near(r, e.pos); if (d < 45) r.startle(e.pos, 0.04 + d * 0.012 + HR() * 0.12); else if (ctx.station === 0) r.glance(0.2 + HR() * 0.4); }
    if (e.bull || e.score >= 10) { longneck.roar(); flyer.dive(); } });
  on('miss', (e) => { offA(); if (!e || !e.pos) return; world.spot.copy(e.pos); world.spotT = 0.8; if (e.surface === 'ground') for (const r of runners) if (near(r, e.pos) < 9) r.startle(e.pos, 0.03 + HR() * 0.1); }); // admin default: a close miss makes them skip aside
  on('dinotouch', (e) => { offA(); if (!e) return; const w = String(e.who || ''); if (w === 'longneck') longneck.touch(); else if (w === 'flyer') flyer.touch(); else for (const r of runners) if (r.who === w) r.touch(); else if (e.pos && near(r, e.pos) < 8) r.glance(0.2 + HR() * 0.3); });
  on('beacon', () => { offA(); }); on('ridestart', () => { world.riding = true; flyer.ride(); for (const r of runners) r.glance(HR() * 0.6); }); on('rideend', () => { world.riding = false; flyer.endRide(); });
  on('roar', (e) => { if (e && e.who === 'longneck') for (const r of runners) if (r.state === 'graze' || r.state === 'idle' || r.state === 'preen') r.glance(0.7 + HR() * 0.6); });

  // ================================================================ hit test: world spheres from live bones
  const SPH = { longneck: [['hips', 2.1], ['chest', 2.0], ['neck2', 1.2], ['neck4', 0.95], ['head', 0.95], ['tail2', 1.0]], flyer: [['chest', 1.5], ['head', 0.8], ['wingL2', 0.9], ['wingR2', 0.9]], runner: [['spine2', 0.55], ['head', 0.36], ['tail1', 0.36]] };
  for (const d of [longneck, flyer, ...runners]) { const k = d.who.startsWith('runner') ? 'runner' : d.who; list.push({ who: d.who, kind: k, far: false, rig: d.rig, sp: SPH[k].filter((q) => d.rig.B[q[0]]).map((q) => ({ b: d.rig.B[q[0]], r: q[1] * d.rig.s })) }); }
  const out = list.map((l) => ({ who: l.who, pos: V(), r: { longneck: 5, flyer: 2.2 }[l.who] || 0.9 * l.rig.s })), outOn = [], hitR = { who: '', pos: V() }, A = V(), D = V();
  function hitTest(p0, p1) {
    D.subVectors(p1, p0); const L2 = D.lengthSq() || 1e-9; let best = 2;
    for (const l of list) { if (!l.rig.on) continue; for (const q of l.sp) { A.setFromMatrixPosition(q.b.matrixWorld); const k = clamp(t1.subVectors(A, p0).dot(D) / L2, 0, 1); if (k < best && t1.copy(p0).addScaledVector(D, k).distanceToSquared(A) < q.r * q.r) { best = k; hitR.who = l.who; hitR.pos.copy(t1); } } }
    return best <= 1 ? hitR : null;
  }
  function positions() { outOn.length = 0; list.forEach((l, i) => { if (!l.rig.on) return; out[i].pos.setFromMatrixPosition(l.sp[0].b.matrixWorld); outOn.push(out[i]); }); return outOn; }

  let odd = 0, tierNow = 2;
  // Detail by distance: full mesh and eyes close up, light mesh further out, shadows only where the shadow map looks.
  const LODM = { longneck: [45, 60, 80, 400], flyer: [22, 32, 48, 200], runner: [9, 11, 17, 40] };
  function detail() {
    const c = ctx.camera.position, f = ctx.focus || c;
    for (const l of list) { if (!l.rig.on) continue; const p = t1.setFromMatrixPosition(l.sp[0].b.matrixWorld), d = p.distanceTo(c), m = LODM[l.kind][tierNow] * (l.far ? 0.92 : 1.05); l.far = d > m; l.rig.c.setLight?.(l.far, d < m * (l.kind === 'runner' ? 1.5 : 1)); l.rig.c.mesh.castShadow = tierNow >= 1 && Math.hypot(p.x - f.x, p.z - f.z) < 62; }
  }
  function setTier(t) {
    const n = t <= 0 ? 4 : N; runners.forEach((r, i) => { r.rig.on = i < n; r.rig.c.root.visible = i < n; });
    tierNow = clamp(t | 0, 0, 3); for (const l of list) { const u = l.rig.c.mat?.userData; if (u?.low) u.low.value = t <= 1 ? 1 : 0; }
    detail();
  }
  function tick(dt) {
    world.t += dt; world.arrowT += dt; world.spotT += dt; if (world.arrowT > 2.5) world.arrowOn = false;
    world.view.copy(ctx.camera.position); herd.t -= dt;
    if (herd.t < 0) { herd.t = 18 + HR() * 16; const an = HR() * TAU, d = Math.sqrt(HR()) * 2.4; herd.goal.set(HERD_STAGE.x + Math.cos(an) * d, 0, HERD_STAGE.z + Math.sin(an) * d); }
    longneck.step(dt, world.t); flyer.step(dt, world.t); odd ^= 1; const far = Math.hypot(ctx.camera.position.x - HERD_HOME.x, ctx.camera.position.z - HERD_HOME.z) > 130; // across the gap the herd runs at half rate
    for (const r of runners) if (r.rig.on) { if (!far) r.step(dt, world.t); else if ((r.id & 1) === odd) r.step(dt * 2, world.t); }
  }
  function update(dt) { // dt already carries slow motion; long steps are split so springs and feet stay exact
    const k = tw('dinoSpeed', 1), D2 = Math.min(dt, 0.05) * k; if (!(D2 > 1e-6)) return; const n = Math.min(5, Math.ceil(D2 / 0.034)); for (let i = 0; i < n; i++) tick(D2 / n);
    detail();
  }
  function reseed() { // same seed, same scene: everyone back to their marks
    for (const go of streams) go(); herd.goal.set(HERD_STAGE.x, 0, HERD_STAGE.z); herd.t = 16; Object.assign(world, { arrowOn: false, arrowT: 99, spotT: 99, riding: false });
    longneck.reset(); flyer.reset(); for (const r of runners) r.reset(); for (let i = 0; i < 24; i++) tick(1 / 30); group.updateMatrixWorld(true); detail();
  }
  function dispose() { ctx.scene.remove(group); for (const l of list) if (l.rig.c.mesh) { l.rig.c.mesh.geometry.dispose(); l.rig.c.mesh.skeleton && l.rig.c.mesh.skeleton.dispose(); } }
  setTier(ctx.tier ?? 2); reseed();
  return { update, setTier, reseed, dispose, hitTest, positions, group, _dbg: { longneck, flyer, runners, world, herd } };
}

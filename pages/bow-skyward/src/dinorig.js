// Skyward dinosaur body kit (cut out of dinos.js, unchanged): springs, the bone rig, the foot planner with leg IK, small helpers.
// Used by dinos.js and every beast-*.js. The scratch vectors t1..t6, q1..q3 are shared: never keep one across a call.
import * as THREE from '../vendor/three.module.js';
import { TAU, clamp, lerp, smooth, groundY } from './layout.js';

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
  soft(n, x, y, z, k) { const b = this.B[n]; if (b) { const r = b.rotation; b.rotation.set(r.x + (x - r.x) * k, r.y + (y - r.y) * k, r.z + (z - r.z) * k, 'YXZ'); } } // eases from whatever pose it had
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
        swing: false, u: 0, dur: 0.3, pos: V(), from: V(), to: V(), yaw: 0, yaw0: 0, lift: 0, pitch: 0, nrm: V(0, 1, 0), hold: false, hy: 0, hzo: 0, hp: 0, hop: 0, ankle: V(), reach: 0 };
    });
  }
  home(l, x, z, yaw, out) { const s = this.rig.s, c = Math.cos(yaw), n = Math.sin(yaw); out.x = x + s * (l.hx * c + l.hz * n); out.z = z + s * (l.hz * c - l.hx * n); return out; }
  ground(o, fallback) { const y = groundY(o.x, o.z); o.y = y === null ? fallback : y; return o; }
  normal(p, out) { const e = 0.3 * this.rig.s + 0.1, a = groundY(p.x + e, p.z) ?? p.y, b = groundY(p.x - e, p.z) ?? p.y, c = groundY(p.x, p.z + e) ?? p.y, d = groundY(p.x, p.z - e) ?? p.y; return out.set(b - a, 2 * e, d - c).normalize().lerp(UP, 0.25).normalize(); }
  reset(a) { for (const l of this.L) { this.home(l, a.x, a.z, a.yaw, l.pos); this.ground(l.pos, a.y); this.normal(l.pos, l.nrm); l.yaw = a.yaw; l.swing = l.hold = false; l.lift = l.pitch = 0; } }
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
      let w = null, wd = c.settle * s; for (const l of this.L) { if (l.hold) continue; this.home(l, a.x, a.z, a.yaw, t1); const d = Math.hypot(l.pos.x - t1.x, l.pos.z - t1.z) + Math.abs(wrap(a.yaw - l.yaw)) * c.settle * s * 0.9; if (d > wd) { wd = d; w = l; } }
      if (w) this.begin(w, c.settleDur * Math.sqrt(s));
    }
    for (const l of this.L) {
      if (l.hold) { // a lifted foot under direct control: hy up, hzo forward, hp roll
        this.home(l, a.x + fx * l.hzo, a.z + fz * l.hzo, a.yaw, t1); l.pos.x = damp(l.pos.x, t1.x, 14, dt); l.pos.z = damp(l.pos.z, t1.z, 14, dt); this.ground(l.pos, a.y); l.lift = damp(l.lift, l.hy, 18, dt); l.pitch = damp(l.pitch, l.hp, 14, dt); l.yaw = a.yaw; l.swing = false; continue;
      }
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
      if ((l.swing || l.hold || this.air) && d < this.cfg.minLen * (a + b)) { T.sub(p).multiplyScalar(this.cfg.minLen * (a + b) / Math.max(d, 1e-4)).add(p); d = this.cfg.minLen * (a + b); } // a lifted leg folds only so far, else the knee climbs over the back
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
const eRot = new THREE.Euler(0, 0, 0, 'YXZ'), qT = new THREE.Quaternion();
// Ghost legs: hang down and trail behind, each a little out of time. Plain rotations, so a somersault is safe.
function dangle(rig, legs, t, dt, up, lo, ft, amp) {
  const k = 1 - Math.exp(-5 * dt);
  for (let i = 0; i < legs.L.length; i++) { const l = legs.L[i], w = Math.sin(t * 1.35 + i * 1.9) * amp, w2 = Math.sin(t * 1.35 + i * 1.9 - 0.8) * amp;
    l.up.quaternion.slerp(qT.setFromAxisAngle(XA, up + w), k); l.lo.quaternion.slerp(qT.setFromAxisAngle(XA, lo + w2 * 1.3), k); l.ft.quaternion.slerp(qT.setFromAxisAngle(XA, ft + w2), k); }
}
const makeGhost = () => ({ on: false, back: false, k: 0, t: 0, x: 0, z: 0, y: 0, lift: sp(), sq: sp(), lean: sp(), ph: 0, dir: 1, flip: -1, nextFlip: 9, nextCall: 9, cry: 0, gig: 0 });
const HIT = 0.7; // seconds of the hit reaction, skin fades to ghost meanwhile

export { V, damp, wrap, hump, UP, XA, sp, spring, Rig, Legs, headPos, lookAngles, LA, dangle, makeGhost, HIT, t1, t2, t3, t4, t5, t6, q1, q2, q3 };

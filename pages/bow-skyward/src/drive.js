// Skyward: how something outside (a fight, the pterosaur) steers an animal. One `drive` per animal, written by the fight, read by the animal's own step.
// The animal keeps its step (feet, springs, breath, blink); applyDrive lays the fight's pose on top, right before the leg IK, and undrive takes it off again
// before the next step writes its own pose. So the animal's springs and soft() never see the added pose, and a bone it does not write cannot pile it up.
import * as THREE from '../vendor/three.module.js';
import { ARCHES, groundY } from './layout.js';

// y: flyers only, the wanted height of the body centre (world metres, undefined = keep the height).
const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion();

// Room for a fight: no stone arch overhead or right beside, or the pterosaur would pull the loser through it. The same balls as inArch() of layout.js, as a cylinder.
const HEAD = 14, SIDE = 3; // metres free above the ground, and round the body // admin default
/** true: an animal of this body radius may fight at (x, z). y: only for one in the air. Always true in a world without arches. */
export function openSky(x, z, body = 1, y = groundY(x, z) ?? 0) {
  const r = body + SIDE;
  for (const A of ARCHES) for (const b of A) {
    const dx = x - b[0], dz = z - b[2], R = r + b[3], d2 = dx * dx + dz * dz; if (d2 >= R * R) continue;
    const dy = Math.max(0, y - b[1], b[1] - y - HEAD); if (dy >= b[3]) continue;
    const w = r + Math.sqrt(b[3] * b[3] - dy * dy); if (d2 < w * w) return false;
  }
  return true;
}
/** The same for two that may fight, and for the ground between them. Still far apart: a walks up to b, so only where b stands counts (the way there asks openSky step by step). */
export function openPair(a, b) {
  if (!ARCHES.length) return true;
  const p = a.pos, q = b.pos; if (!openSky(q.x, q.z, b.body, b.air ? q.y : undefined)) return false;
  if (Math.hypot(p.x - q.x, p.z - q.z) > a.body + b.body + 8) return true;
  return openSky(p.x, p.z, a.body, a.air ? p.y : undefined) && openSky((p.x + q.x) / 2, (p.z + q.z) / 2, Math.max(a.body, b.body), a.air ? (p.y + q.y) / 2 : undefined);
}

/** Still on the walk up to the other: then it may pass under stone, the fight itself starts only in the open. */
export const onWay = (a, b) => !!b && Math.hypot(a.pos.x - b.pos.x, a.pos.z - b.pos.z) > a.body + b.body + 6.5; // a bit over fightRange

export const makeDrive = () => ({
  on: false, v: 0, turn: 0, sx: 0, sz: 0, look: V(), gaze: 0,
  carried: false, pos: V(), quat: Q(), wriggle: 0,
  y: undefined, k: 0, pose: {}, hx: 0, hy: 0, hz: 0, lift: {}, squash: 0,
});

export function clearDrive(d) {
  d.y = undefined; d.on = d.carried = false; d.v = d.turn = d.sx = d.sz = d.gaze = d.wriggle = d.k = d.hx = d.hy = d.hz = d.squash = 0;
  for (const n in d.pose) { const p = d.pose[n]; if (p) p[0] = p[1] = p[2] = 0; } for (const n in d.lift) { const p = d.lift[n]; if (p) p[0] = p[1] = 0; }
  return d;
}

// What was laid on top: per bone the animal's own angles and the ones written instead.
const memo = (rig) => rig.dm || (rig.dm = { n: 0, b: [], own: new Float64Array(192), put: new Float64Array(192), hips: false, h0: V(), h1: V(), sq: false, sb: null, s0: [] });

// Takes the added pose off again. A bone that somebody wrote since is left alone.
export function undrive(rig) {
  const m = rig.dm; if (!m) return;
  for (let i = 0, j = 0; i < m.n; i++, j += 3) { const r = m.b[i].rotation, o = m.own, p = m.put; if (r.x === p[j] && r.y === p[j + 1] && r.z === p[j + 2]) r.set(o[j], o[j + 1], o[j + 2], 'YXZ'); } m.n = 0;
  if (m.hips) { const h = rig.B.hips.position; if (h.equals(m.h1)) h.copy(m.h0); m.hips = false; }
  if (m.sq) { for (let i = 0; i < m.sb.length; i++) m.sb[i].scale.copy(m.s0[i]); m.sq = false; }
}

// Somebody else takes over the bones (a ghost, the pterosaur): the pose stays where it is and he goes on from it, only the swelling goes at once.
export function keepPose(rig) { const m = rig.dm; if (m) { m.n = 0; m.hips = false; undrive(rig); } }

// Adds pose, hips offset and squash to the bones. Call after the animal wrote its own pose; the matrices are fresh afterwards.
export function applyDrive(rig, d) {
  undrive(rig); const m = memo(rig), B = rig.B, k = d.k; if (!(k > 0)) return;
  for (const n in d.pose) {
    const b = B[n], p = d.pose[n]; if (!b || !p || m.n >= 64 || (!p[0] && !p[1] && !p[2])) continue;
    const r = b.rotation, j = m.n * 3; if (r.order !== 'YXZ') r.reorder('YXZ'); m.b[m.n++] = b; m.own[j] = r.x; m.own[j + 1] = r.y; m.own[j + 2] = r.z;
    r.set(r.x + p[0] * k, r.y + p[1] * k, r.z + p[2] * k, 'YXZ'); m.put[j] = r.x; m.put[j + 1] = r.y; m.put[j + 2] = r.z;
  }
  const h = B.hips; if (h && (d.hx || d.hy || d.hz || d.squash)) { m.hips = true; m.h0.copy(h.position); h.position.x += d.hx * k; h.position.y += (d.hy - d.squash * 0.12 * rig.rest.hips.y) * k; h.position.z += d.hz * k; m.h1.copy(h.position); }
  if (d.squash && B.spine1 && B.chest) { // the body sinks and the trunk swells (minus: it rises and slims); neck and front legs keep their size. One size for all axes: anything else would shear the turned legs
    if (!m.sb) { m.sb = [B.spine1, ...B.chest.children.filter((c) => c.isBone)]; m.s0 = m.sb.map(V); }
    const w = 1 + Math.max(-0.3, Math.min(0.3, d.squash * k)) * 0.4; m.sq = true;
    for (let i = 0; i < m.sb.length; i++) { const s = m.sb[i].scale; m.s0[i].copy(s); s.multiplyScalar(i ? 1 / w : w); }
  }
  (rig.node || rig.c.root).updateMatrixWorld(true);
}

// Inside a step only: hips down by dy model metres, taken off again with the rest of the pose.
export function lowerHips(rig, dy) {
  const m = memo(rig), h = rig.B.hips; if (!h) return false; if (!m.hips) { m.hips = true; m.h0.copy(h.position); } h.position.y -= dy; m.h1.copy(h.position); (rig.node || rig.c.root).updateMatrixWorld(true); return true;
}

// ---------------------------------------------------------------- held by the pterosaur
const eu = new THREE.Euler(0, 0, 0, 'YXZ'), q0 = new THREE.Quaternion(), f0 = V(), noon = () => 0.5; // noon: a steady blink, no random number is drawn
const LIMP = [[/^spine/, 0.05, 0.05], [/^neck/, 0.9, 0.5], [/^head$/, 0.25, 0.2], [/^tail/, -0.8, 0.7], [/Up$/, 0.32, 0.45], [/Lo$/, 0.5, 0.4], [/Ft$/, 0.65, 0.2], [/^(arm|hand|wing)/i, 0.12, 0.18]]; // [bones, droop of all of them together, wave of all of them together]
const cap = (v, m) => Math.max(-m, Math.min(m, v));
function sorted(rig) { // [bone, droop, wave, how late, side]
  const out = [], n = (re) => Object.keys(rig.B).filter((k) => re.test(k)).length;
  for (const k in rig.B) { const w = LIMP.find((q) => q[0].test(k)); if (!w) continue; const row = /^(spine|neck|tail)/.test(k), i = +(k.match(/\d+/) || [1])[0], leg = /(Up|Lo|Ft)$/.test(k); let c = row ? n(w[0]) : 1; if (/^neck/.test(k)) c += 1;
    out.push([rig.B[k], w[1] / c, w[2] / Math.sqrt(c), leg ? { Up: 0, Lo: 0.8, Ft: 1.5 }[k.slice(-2)] + (k[1] === 'R' ? Math.PI * 0.9 : 0) + (k[0] === 'F' ? 1.7 : 0) : /^tail/.test(k) ? -i * 0.75 : i * 0.6, leg]); }
  return out;
}
// One step of an animal that is held: root where the drive says, body limp, legs dangle, tail trails late, breath, blink and glow go on.
export function hang(rig, legs, d, dt, t) {
  const root = rig.node || rig.c.root, B = rig.B, H = rig.hung || (rig.hung = { on: false, bones: sorted(rig), prev: V(), vx: 0, vy: 0, vz: 0, tm: 0, late: 0, roll: 0, lv: 0, rv: 0 });
  if (!H.on) { H.on = true; H.prev.copy(d.pos); H.vx = H.vy = H.vz = 0; H.tm = 0; H.late = H.roll = H.lv = H.rv = 0; keepPose(rig); }
  H.tm += dt; root.position.copy(d.pos); root.quaternion.copy(d.quat);
  // the pull of the way it is swung: everything loose trails behind the movement
  if (dt > 1e-5) { const k = 1 - Math.exp(-8 * dt); H.vx += (cap((d.pos.x - H.prev.x) / dt, 40) - H.vx) * k; H.vy += (cap((d.pos.y - H.prev.y) / dt, 40) - H.vy) * k; H.vz += (cap((d.pos.z - H.prev.z) / dt, 40) - H.vz) * k; } H.prev.copy(d.pos);
  f0.set(H.vx, H.vy, H.vz).applyQuaternion(q0.copy(d.quat).invert()); const n = Math.ceil(dt / 0.02) || 1, h = dt / n;
  for (let i = 0; i < n; i++) { H.lv += (30 * (cap(f0.z * 0.035, 0.5) - H.late) - 4.5 * H.lv) * h; H.late += H.lv * h; H.rv += (30 * (cap(f0.x * 0.035, 0.4) - H.roll) - 4.5 * H.rv) * h; H.roll += H.rv * h; }
  const sc = Math.sqrt(rig.rest.hips ? Math.max(0.5, rig.rest.hips.y * rig.s) : 1), w = d.wriggle, sway = t * 2.2 / sc, kick = t * 13 / sc, ease = 1 - Math.exp(-(3 + 5 * w) * dt);
  for (let i = 0; i < H.bones.length; i++) {
    const o = H.bones[i], b = o[0], droop = o[1], wave = o[2], lag = o[3], leg = o[4], s1 = Math.sin(sway + lag) * 0.35, s2 = Math.sin(kick + lag) * w, a = wave * (s1 + s2);
    if (leg) eu.set(droop + a + H.late, 0, H.roll * 0.5, 'YXZ'); else eu.set(droop + a * 0.35 - (droop < 0 ? H.late * 0.25 : -H.late * 0.15), a + (droop < 0 ? H.roll : -H.roll) * 0.3, 0, 'YXZ');
    b.quaternion.slerp(q0.setFromEuler(eu), ease);
  }
  if (B.jaw) { eu.set(0.1 + 0.32 * w * (0.6 + 0.4 * Math.sin(kick * 0.5)), 0, 0, 'YXZ'); B.jaw.quaternion.slerp(q0.setFromEuler(eu), ease); }
  if (B.hips && rig.rp.hips) { B.hips.position.lerp(rig.rp.hips, ease); eu.set(0, 0.1 * Math.sin(kick) * w, 0.12 * Math.sin(kick + 0.7) * w, 'YXZ'); B.hips.quaternion.slerp(q0.setFromEuler(eu), ease); }
  rig.breathe?.(0.02 * Math.sin(t * (2 + 3 * w) / sc)); rig.skin?.(dt, noon, 0.25 * (1 - w));
  const a = legs && legs.a; if (a) { a.x = d.pos.x; a.z = d.pos.z; a.y = d.pos.y; f0.set(0, 0, 1).applyQuaternion(d.quat); a.yaw = Math.atan2(f0.x, f0.z); a.speed = a.yawRate = 0; for (const l of legs.L) l.hold = l.swing = false; } // others steer round it, and it goes on from here when it is put down
  root.updateMatrixWorld(true);
}

// ---------------------------------------------------------------- given back: from the held pose into its own, softly
// unhang: true once, on the first own step after a carry. The caller then puts the feet back on the ground.
export function unhang(rig) {
  const H = rig.hung; if (!H || !H.on) return false; H.on = false;
  const M = rig.mend || (rig.mend = { t: 1, all: Object.keys(rig.B).map((n) => ({ b: rig.B[n], leg: /(Up|Lo|Ft)$/.test(n), from: Q(), last: Q() })), p: V(), q: Q(), h: V() });
  const root = rig.node || rig.c.root; M.t = 0; M.p.copy(root.position); M.q.copy(root.quaternion); if (rig.B.hips) { M.h.copy(rig.B.hips.position); rig.B.hips.position.copy(rig.rp.hips); }
  for (const e of M.all) { e.from.copy(e.b.quaternion); e.b.quaternion.identity(); e.last.identity(); } return true;
}
export const forget = (rig) => { if (rig.hung) rig.hung.on = false; if (rig.mend) rig.mend.t = 1; if (rig.dm) undrive(rig); }; // reset: nothing of the last visit leaks in
// Runs before the leg IK (legs false) and after it (legs true).
export function mend(rig, dt, legs) {
  const M = rig.mend; if (!M || M.t >= 1) return; if (!legs) M.t = Math.min(1, M.t + dt / 0.4); const e = M.t * M.t * (3 - 2 * M.t);
  for (const q of M.all) if (q.leg === legs) { const c = q.b.quaternion; if (c.equals(q.last)) c.identity(); c.copy(q0.copy(q.from).slerp(c, e)); q.last.copy(c); } // a bone nobody writes goes back to rest
  if (!legs) { const root = rig.node || rig.c.root; root.position.lerpVectors(M.p, root.position, e); root.quaternion.copy(q0.copy(M.q).slerp(root.quaternion, e)); if (rig.B.hips) rig.B.hips.position.lerpVectors(M.h, rig.B.hips.position, e); root.updateMatrixWorld(true); }
}

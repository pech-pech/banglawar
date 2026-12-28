// Skyward FLY mode: pose() for all 8 kinds (maker POSE). Bones only: no scene, no groundY, no solver at run time.
// The far herd bakes it to a few frames, the zoom body calls it live, so both always show the same animal.
//
//   const rest = restOf(creature);                       once per creature, while it still stands in its rest pose
//   pose(kind, creature.bones, rest, phase, o)           sets EVERY bone from rest, so nothing can drift
//   o = { walk 0..1 (default 1), t seconds for idle life (default 0), look: {yaw + = its left, pitch + = nose down},
//         roar 0..1, flinch 0..1, dangle 0..1 (ghost: legs hang) }
//   STRIDE[kind] = metres per cycle for the unscaled body: phase += speed * dt / (STRIDE[kind] * scale) and the feet do not slide.
//
// Leg curves are drawn once, at the first pose() of a creature: foot paths on flat ground become one small table of joint turns per leg.
// Model space: facing +Z, up +Y, left +X. Signs: +x nose down (a tail goes up), +y turn left, +z left side up.
// Gait clock: hind left lands at phase 0, hind right at 0.5; four-legged ones put the front left down at 0.25, the front right at 0.75.
import * as THREE from '../../vendor/three.module.js';

const TAU = Math.PI * 2, N = 64, sin = Math.sin, cos = Math.cos;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), unit = (x) => (x > 0 ? Math.min(1, x) : 0); // NaN and undefined become 0
const wrap = (a) => a - TAU * Math.round(a / TAU);
const ease = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };

// Lengths marked * are parts of the hip height. Angles in radians.
// stride* duty | lift* foot height in swing | drop* hips lower in the walk | bob* sway* roll yaw pitch: trunk | toe heel peel, curl foot fold in swing, up toes up before landing
// narrow: feet closer to the middle line | neck: carry per neck bone, nod: head nod, hold: how level the head stays | tail: yaw swing, lag per bone, lift | roar: neck, head, jaw | look: most yaw, pitch
const K = {
  longneck: { stride: 0.74, duty: 0.7, lift: 0.075, drop: 0.026, bob: 0.007, sway: 0.022, roll: 0.026, yaw: 0.03, pitch: 0.01, toe: 0.3, curl: 0.5, up: 0.1, narrow: 0.86,
    neck: [0.05, 0.03, 0.02, 0, -0.02, -0.03], nod: 0.022, wave: 0.02, hold: 0.8, tail: 0.075, lag: 0.7, tailUp: 0.02, roar: [-0.085, -0.26, 0.58], look: [1.3, 0.6], breath: 0.01, w: 0.8 },
  horn: { stride: 0.86, duty: 0.66, lift: 0.11, drop: 0.045, bob: 0.014, sway: 0.03, roll: 0.045, yaw: 0.045, pitch: 0.018, toe: 0.4, curl: 0.62, up: 0.12, narrow: 0.86,
    neck: [0.07, 0.05], nod: 0.05, wave: 0.02, hold: 0.55, tail: 0.13, lag: 0.7, tailUp: 0.05, roar: [-0.17, -0.2, 0.5], look: [0.8, 0.4], breath: 0.013, w: 1.3 },
  plate: { stride: 0.66, duty: 0.69, lift: 0.085, drop: 0.035, bob: 0.01, sway: 0.026, roll: 0.055, yaw: 0.05, pitch: 0.014, toe: 0.36, curl: 0.55, up: 0.1, narrow: 0.86,
    neck: [0.05, 0.03], nod: 0.045, wave: 0.03, hold: 0.6, tail: 0.15, lag: 0.75, tailUp: 0.05, roar: [-0.28, -0.24, 0.55], look: [1, 0.45], breath: 0.012, w: 1 },
  rex: { stride: 1.2, duty: 0.63, lift: 0.13, drop: 0.055, bob: 0.017, sway: 0.03, roll: 0.055, yaw: 0.09, pitch: 0.022, toe: 0.75, curl: 0.85, up: 0.26, narrow: 0.6,
    neck: [0.06, 0.04], nod: 0.045, wave: 0.02, hold: 0.85, tail: 0.1, lag: 0.65, tailUp: 0.03, roar: [-0.17, -0.14, 0.8], look: [0.95, 0.45], breath: 0.013, w: 1.2, lean: 0.05 },
  spino: { stride: 1.15, duty: 0.65, lift: 0.13, drop: 0.055, bob: 0.013, sway: 0.032, roll: 0.05, yaw: 0.085, pitch: 0.018, toe: 0.7, curl: 0.8, up: 0.24, narrow: 0.6,
    neck: [0.07, 0.03, -0.02], nod: 0.035, wave: 0.03, hold: 0.85, tail: 0.13, lag: 0.8, tailUp: 0.03, roar: [-0.12, -0.14, 0.7], look: [1.1, 0.5], breath: 0.012, w: 1.05, lean: 0.03 },
  raptor: { stride: 1.45, duty: 0.58, lift: 0.17, drop: 0.075, bob: 0.02, sway: 0.022, roll: 0.05, yaw: 0.12, pitch: 0.025, toe: 0.9, curl: 1.05, up: 0.3, narrow: 0.45,
    neck: [0.12, 0.02], nod: 0.05, wave: 0.02, hold: 0.95, tail: 0.1, lag: 0.55, tailUp: 0.04, roar: [-0.22, -0.02, 0.62], look: [1.2, 0.6], breath: 0.016, w: 2.1, lean: 0.07 },
  runner: { stride: 1.5, duty: 0.58, lift: 0.18, drop: 0.07, bob: 0.024, sway: 0.02, roll: 0.045, yaw: 0.11, pitch: 0.03, toe: 0.9, curl: 1.05, up: 0.3, narrow: 0.45,
    neck: [0.05, -0.02], nod: 0.09, wave: 0.02, hold: 0.95, tail: 0.11, lag: 0.6, tailUp: 0.06, roar: [-0.16, -0.18, 0.56], look: [1.3, 0.6], breath: 0.018, w: 2.4, lean: 0.03 },
};
const HIP = { longneck: 4.4, horn: 2.05, plate: 2.6, rex: 3.4, spino: 3, raptor: 1.05, runner: 1.11 }; // hip height of each body
export const STRIDE = { flyer: 7 }; for (const k in K) K[k].hip = HIP[k], STRIDE[k] = +(K[k].stride * HIP[k]).toFixed(3);

const LEGS = ['BL', 'BR', 'FL', 'FR'], OFF = { BL: 0, BR: 0.5, FL: 0.75, FR: 0.25 }; // foot clock = phase + OFF
const TAIL = ['tail1', 'tail2', 'tail3', 'tail4', 'tail5'], NECK = ['neck1', 'neck2', 'neck3', 'neck4', 'neck5', 'neck6'];

// Trunk in the walk at phase p, size w. Used by the table maker and by pose(), so feet and body always agree.
const T = { x: 0, y: 0, hp: 0, hy: 0, hr: 0, sp: 0, sy: 0, sr: 0 };
function trunk(k, p, w, quad) {
  const a = p * TAU, mid = a - k.duty * Math.PI, L = w * k.hip; // mid: 0 when the hind left leg carries the weight
  T.x = L * k.sway * cos(mid); T.y = L * (-k.drop - k.bob * cos(2 * a - 0.55));
  T.hr = w * k.roll * cos(mid); T.hy = -w * k.yaw * cos(a - 0.15); T.hp = w * ((quad ? 0 : k.lean || 0) * 0.35 + k.pitch * sin(2 * a - 0.4));
  // spine1..chest together: undo most of the hip roll and all of the turn (front legs swing against the hind ones)
  T.sr = -T.hr * (quad ? 1.35 : 1.15); T.sy = -T.hy * (quad ? 1.5 : 1.35); T.sp = -T.hp + w * (quad ? k.pitch * 0.6 * sin(2 * a + 1.2) : (k.lean || 0) + k.pitch * 0.5 * sin(2 * a - 1.3));
}

// ---------------------------------------------------------------- rest pose and leg tables
const q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), q3 = new THREE.Quaternion(), qI = new THREE.Quaternion(), eu = new THREE.Euler(0, 0, 0, 'YXZ');
const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), XA = new THREE.Vector3(1, 0, 0), ZA = new THREE.Vector3(0, 0, 1);
const turn = (b, x, y, z) => { if (b) b.quaternion.setFromEuler(eu.set(x, y, z, 'YXZ')); };

/** Call once per creature while its bones are still in the rest pose (right after makeCreature). */
export function restOf(creature) {
  const bones = creature.bones || creature, list = [], at = {};
  const world = (o) => { const p = [o.position.x, o.position.y, o.position.z]; if (o.parent && o.parent.isBone) { const q = world(o.parent); p[0] += q[0]; p[1] += q[1]; p[2] += q[2]; } return p; }; // rest turns are zero in every body
  for (const n in bones) { const b = bones[n]; at[n] = world(b); list.push({ n, p: b.position.clone(), q: b.quaternion.clone(), s: b.scale.clone() }); }
  return { list, at, feet: soles(creature.mesh), legs: null, kind: '' };
}
// Reads the real mesh: lowest point, heel and toe tip of every foot.
function soles(mesh) {
  const out = {}, g = mesh && mesh.geometry, sk = mesh && mesh.skeleton; if (!g || !sk || !g.attributes.skinIndex) return out;
  const P = g.attributes.position, I = g.attributes.skinIndex, W = g.attributes.skinWeight;
  for (let i = 0; i < P.count; i++) for (let k = 0; k < 4; k++) if (W.getComponent(i, k) > 0.6) {
    const n = sk.bones[I.getComponent(i, k)].name; if (!n.endsWith('Ft') || P.getY(i) < -0.5) continue;
    const e = out[n] || (out[n] = { y: 1e9, toe: -1e9, heel: 1e9 }), y = P.getY(i), z = P.getZ(i); e.y = Math.min(e.y, y); e.toe = Math.max(e.toe, z); e.heel = Math.min(e.heel, z);
  }
  return out;
}

const F = { z: 0, y: 0, p: 0 };
// Foot at clock f: on the ground it slides back at exactly walking speed, in the air it swings through and lands with matching speed.
function footPath(k, f, L) {
  const d = k.duty, go = k.stride * L * d, st = k.stride * L * (1 - d);
  if (f < d) { const u = f / d; F.z = go * (0.5 - u); F.y = 0; F.p = k.toe * ease(0.6, 1.0, u) - k.up * 0.55 * (1 - ease(0, 0.14, u)); return; }
  const u = (f - d) / (1 - d), u2 = u * u, u3 = u2 * u, s = sin(Math.PI * Math.pow(u, 0.85));
  F.z = -go / 2 * (2 * u3 - 3 * u2 + 1) + go / 2 * (3 * u2 - 2 * u3) - st * (u3 - 2 * u2 + u) - st * (u3 - u2);
  F.y = k.lift * L * s * s * (1.05 - 0.1 * u); F.p = k.toe + (k.curl - k.toe) * ease(0, 0.35, u) - (k.curl + k.up) * ease(0.3, 0.86, u) + k.up * 0.45 * ease(0.86, 1, u);
}

function solveLeg(l, hipX, hipY, hipZ, par, tx, ty, tz, pit, out, o) { // two-bone triangle in the leg's own plane, written as turns away from rest
  const vx = tx - hipX, vy = ty - hipY, vz = tz - hipZ, y = -Math.sqrt(Math.max(1e-6, vx * vx + vy * vy - l.x0 * l.x0));
  let side = Math.atan2(vy, vx) - Math.atan2(y, l.x0); side = wrap(side);
  const D = clamp(Math.hypot(y, vz), Math.abs(l.a - l.b) * 1.05, (l.a + l.b) * 0.9985); l.reach = Math.max(l.reach, Math.hypot(y, vz) / (l.a + l.b));
  const to = Math.atan2(vz, y), A = Math.acos(clamp((l.a * l.a + D * D - l.b * l.b) / (2 * l.a * D), -1, 1)), B = Math.acos(clamp((l.b * l.b + D * D - l.a * l.a) / (2 * l.b * D), -1, 1));
  const up = wrap(to + l.bend * A - l.fu), lo = wrap(to - l.bend * B - l.fl);
  q1.setFromAxisAngle(ZA, side).multiply(q2.setFromAxisAngle(XA, up)); // world turn of the upper leg
  q3.copy(par).invert().multiply(q1).toArray(out, o); q3.setFromAxisAngle(XA, lo - up).toArray(out, o + 4);
  q1.multiply(q3).invert().multiply(q2.setFromAxisAngle(XA, pit)).toArray(out, o + 8); // the foot keeps its own pitch to the ground
}

function buildLegs(kind, rest) {
  const k = K[kind], at = rest.at, H = k.hip, quad = !!at.FLUp, names = LEGS.filter((n) => at[n + 'Up']);
  const hq = new THREE.Quaternion(), cq = new THREE.Quaternion(), pos = new THREE.Vector3(), leg = {};
  for (const n of names) {
    const h = at[n + 'Up'], m = at[n + 'Lo'], a = at[n + 'Ft'], ft = rest.feet[n + 'Ft'], fu = Math.atan2(m[2] - h[2], m[1] - h[1]), fl = Math.atan2(a[2] - m[2], a[1] - m[1]), ft0 = Math.atan2(a[2] - h[2], a[1] - h[1]);
    leg[n] = { n, a: Math.hypot(m[1] - h[1], m[2] - h[2]), b: Math.hypot(a[1] - m[1], a[2] - m[2]), fu, fl, bend: wrap(fu - ft0) >= 0 ? 1 : -1, x0: a[0] - h[0], h, ank: a,
      sole: a[1] - (ft ? ft.y : 0), base: ft ? ft.y : 0, toe: ft ? Math.max(0.02, ft.toe - a[2]) : a[1] * 0.6, heel: ft ? Math.max(0.01, a[2] - ft.heel) : 0.02, walk: new Float32Array((N + 1) * 12), low: new Float32Array(12), reach: 0 };
  }
  const hipsAt = (p, w, dy) => { // trunk as pose() will set it, without the breath
    trunk(k, p, w, quad); hq.setFromEuler(eu.set(T.hp, T.hy, T.hr, 'YXZ')); pos.set(at.hips[0] + T.x, at.hips[1] + T.y + dy, at.hips[2]); };
  const joint = (l, out) => { // where the top of this leg is, and the turn of the bone it hangs from
    if (l.n[0] === 'B') { cq.copy(hq); return out.set(l.h[0] - at.hips[0], l.h[1] - at.hips[1], l.h[2] - at.hips[2]).applyQuaternion(hq).add(pos); }
    out.copy(pos); cq.copy(hq); let from = at.hips;
    for (const b of ['spine1', 'spine2', 'chest']) { const c = at[b]; out.add(v2.set(c[0] - from[0], c[1] - from[1], c[2] - from[2]).applyQuaternion(cq)); cq.multiply(q3.setFromEuler(eu.set(T.sp / 3, T.sy / 3, T.sr / 3, 'YXZ'))); from = c; }
    return out.add(v2.set(l.h[0] - from[0], l.h[1] - from[1], l.h[2] - from[2]).applyQuaternion(cq)); };
  for (const n of names) {
    const l = leg[n];
    for (let i = 0; i < N; i++) {
      const p = i / N; footPath(k, (p + OFF[n]) % 1, H); hipsAt(p, 1, 0); joint(l, v1);
      const c = cos(F.p), s = sin(F.p), y = l.base + l.sole * c + (s > 0 ? l.toe : -l.heel) * s + F.y, z = l.sole * s + (s > 0 ? l.toe * (1 - c) : 0); // rolls over the toe tip, lands on the heel
      solveLeg(l, v1.x, v1.y, v1.z, cq, l.ank[0] * k.narrow, y, l.ank[2] + F.z + z, F.p, l.walk, i * 12);
    }
    for (let j = 0; j < 3; j++) { const w = l.walk; for (let i = 1; i < N; i++) { let d = 0; for (let c = 0; c < 4; c++) d += w[i * 12 + j * 4 + c] * w[i * 12 - 12 + j * 4 + c]; if (d < 0) for (let c = 0; c < 4; c++) w[i * 12 + j * 4 + c] *= -1; } } // same side of the sphere, so in-betweens are plain mixes
    l.walk.copyWithin(N * 12, 0, 12); // last frame = first frame, to the bit
    hipsAt(0, 0, -FLINCH_DROP * H); joint(l, v1); solveLeg(l, v1.x, v1.y, v1.z, cq, l.ank[0], l.ank[1], l.ank[2], 0, l.low, 0); // knees give way under a hit
  }
  rest.legs = leg; rest.names = names; rest.kind = kind; rest.quad = quad;
}
const FLINCH_DROP = 0.05;

// ---------------------------------------------------------------- the pose
const HANG = { B: [0.08, 0.34, 0.42], F: [0.1, -0.34, 0.6] }; // ghost legs: loose, trailing a little
const HANG2 = [0.16, 0.08, 0.62]; // two-legged ones
const NOTHING = {};

/** Sets every bone. phase 0..1 (any number is wrapped). See the top of the file for `o`. */
export function pose(kind, bones, rest, phase, o = NOTHING) {
  for (let i = 0; i < rest.list.length; i++) { const r = rest.list[i], b = bones[r.n]; if (b) { b.position.copy(r.p); b.quaternion.copy(r.q); b.scale.copy(r.s); } } // always from rest: no drift
  const p = Number.isFinite(phase) ? phase - Math.floor(phase) : 0, t = Number.isFinite(o.t) ? o.t : 0, dg = unit(o.dangle), walk = o.walk === undefined ? 1 : unit(o.walk);
  const roar = unit(o.roar), hit = unit(o.flinch), ly = o.look && Number.isFinite(o.look.yaw) ? o.look.yaw : 0, lp = o.look && Number.isFinite(o.look.pitch) ? o.look.pitch : 0;
  if (kind === 'flyer' || !K[kind]) return fly(bones, rest, p, t, walk, ly, lp, roar, hit, dg);
  if (rest.kind !== kind) buildLegs(kind, rest); // first call only
  const k = K[kind], w = walk * (1 - dg), a = p * TAU, quad = rest.quad, H = k.hip, idle = 1 - 0.6 * w, br = sin(t * k.w), nN = k.neck.length;
  trunk(k, p, w, quad);
  const hips = bones.hips; hips.position.x += T.x; hips.position.y += T.y - hit * FLINCH_DROP * H * (1 - dg);
  turn(hips, T.hp, T.hy, T.hr);
  // ---- back: four-legged ones keep it quiet, their front feet hang on it; two-legged ones throw the whole front of the body
  const free = quad ? dg : 1, bp = free * (roar * (quad ? 0 : 0.07) - hit * 0.12 + dg * 0.05 * sin(t * 1.1)), by = free * (hit * 0.16 + dg * 0.07 * sin(t * 0.7)) + (quad ? 0 : ly * 0.1), bz = free * hit * 0.1;
  for (let i = 0; i < 3; i++) turn(bones[SPINE[i]], (T.sp + bp) / 3, (T.sy + by) / 3, (T.sr + bz) / 3);
  // ---- breath: only the chest swells
  const chest = bones.chest, sw = 1 + k.breath * (br * (1 - roar) + roar * 1.6); chest.scale.setScalar(sw);
  for (let i = 0; i < CHEST.length; i++) { const c = bones[CHEST[i]]; if (c && c.parent === chest) { c.scale.setScalar(1 / sw); if (CHEST[i] !== 'neck1') c.position.multiplyScalar(1 / sw); } }
  // ---- neck and head: a wave runs up the neck, the head stays level and turns to what it looks at
  const wantY = clamp(ly, -k.look[0], k.look[0]), wantP = clamp(lp, -k.look[1], k.look[1]), shake = roar * (0.018 * sin(t * 37) + 0.012 * sin(t * 23 + 1));
  const two = quad ? a * 2 - 0.9 : a * 2 - 0.3; let sumP = T.hp + T.sp + bp, sumY = T.hy + T.sy + by, sumR = T.hr + T.sr + bz;
  for (let i = 0; i < nN; i++) {
    const g = (i + 1) / nN, x = w * (k.neck[i] + k.nod * sin(two - i * 0.7) * (nN > 3 ? 0.5 : 1)) + idle * 0.018 * sin(t * k.w * 0.8 - i * 0.6) + wantP * 0.42 / nN + roar * k.roar[0] * (nN > 3 ? 0.9 : 1) - hit * 0.5 / nN * (i ? 1 : 0.6) - dg * 0.05 * sin(t * 0.9 - i * 0.5);
    const y = wantY * 0.62 / nN * (0.7 + 0.6 * g) + w * k.wave * sin(a - 0.6 - i * 0.6) + idle * 0.02 * sin(t * 0.43 * k.w - i * 0.5) + hit * 0.34 / nN;
    turn(bones[NECK[i]], x, y, 0); sumP += x; sumY += y;
  }
  const carry = roar * k.roar[0] * nN, level = -(sumP - carry * 0.999 - wantP * 0.42 + hit * 0.35) * k.hold * (0.35 + 0.65 * w); // a cry and a wish to look are not levelled away
  turn(bones.head, level + wantP * 0.58 + roar * k.roar[1] - hit * 0.16 + shake, wantY * 0.38 - (sumY - wantY * 0.62 - (quad ? 0 : ly * 0.1) - hit * 0.5) * 0.7 * w + hit * 0.12 + shake * 0.6, -sumR * 0.7 - wantY * 0.1 + hit * 0.16 + idle * 0.02 * sin(t * 0.61));
  turn(bones.jaw, 0.015 + w * 0.02 * (1 + sin(two)) + 0.012 * (1 + br) + roar * (k.roar[2] + 0.03 * sin(t * 31)) + hit * 0.34 + dg * 0.08, 0, 0);
  if (bones.crest) turn(bones.crest, -0.26 + 0.4 * Math.max(roar, hit * 0.8) + 0.05 * sin(t * 1.3) + w * 0.03 * sin(two), 0, 0);
  // ---- tail: carried behind the hips, each bone a little later than the one before; it balances the front
  for (let i = 0; i < 5; i++) {
    const b = bones[TAIL[i]]; if (!b) break; const g = 1 + i * 0.25, first = i ? 0 : 1;
    turn(b, w * (k.tailUp * (first ? 1.6 : 0.5) + k.bob * 1.6 * sin(2 * a - 1.2 - i * k.lag)) - first * T.hp + idle * 0.022 * sin(t * 0.7 * k.w - i * 0.6) + roar * (first ? 0.12 : 0.03) + hit * 0.1 - dg * (0.05 + 0.03 * sin(t * 0.9 - i * 0.7)),
      -first * T.hy + w * k.tail * g * sin(a - 0.5 - i * k.lag) + idle * 0.045 * g * sin(t * 0.55 * k.w - i * 0.7) - hit * 0.16 * g + dg * 0.09 * sin(t * 0.8 - i * 0.7), -first * T.hr * 0.8);
  }
  // ---- legs: read the table, mix toward rest, then a hit or a ghost on top
  const u = p * N, i0 = Math.min(N - 1, Math.floor(u)), f = u - i0, i12 = i0 * 12;
  for (let n = 0; n < rest.names.length; n++) {
    const nm = rest.names[n], l = rest.legs[nm], tr = JOINTS[nm], hang = quad ? HANG[nm[0]] : HANG2, sideK = n * 1.9;
    for (let j = 0; j < 3; j++) {
      const b = bones[tr[j]], c = i12 + j * 4, W = l.walk; if (!b) continue;
      q1.set(W[c] + (W[c + 12] - W[c]) * f, W[c + 1] + (W[c + 13] - W[c + 1]) * f, W[c + 2] + (W[c + 14] - W[c + 2]) * f, W[c + 3] + (W[c + 15] - W[c + 3]) * f).normalize();
      b.quaternion.copy(qI).slerp(q1, w);
      if (hit > 0 && dg < 1) b.quaternion.multiply(q2.copy(qI).slerp(q3.fromArray(l.low, j * 4), hit * (1 - dg)));
      if (dg > 0) b.quaternion.slerp(q2.setFromAxisAngle(XA, hang[j] + 0.16 * sin(t * 1.35 + sideK - j * 0.8)), dg);
    }
  }
}
const JOINTS = { BL: ['BLUp', 'BLLo', 'BLFt'], BR: ['BRUp', 'BRLo', 'BRFt'], FL: ['FLUp', 'FLLo', 'FLFt'], FR: ['FRUp', 'FRLo', 'FRFt'] };
const SPINE = ['spine1', 'spine2', 'chest'], CHEST = ['neck1', 'FLUp', 'FRUp', 'wingL1', 'wingR1'];

// The flyer: phase = one wing beat, walk 1 = full beats, 0 = a long glide. The beat starts at mid-lift, wings going up.
function fly(B, rest, p, t, amp, ly, lp, roar, hit, dg) {
  const a = p * TAU, s = a + 0.28 * sin(a - 0.3), m = amp * (1 - 0.35 * dg), air = 0.025 * sin(t * 1.7) + 0.03 * sin(t * 0.9); // the power stroke is quicker than the lift
  const w1 = 0.1 + air + m * (0.55 * sin(s) + 0.05), w2 = 0.03 + air * 1.2 + m * 0.44 * sin(s - 0.75), w3 = 0.05 + air * 1.6 + m * 0.42 * sin(s - 1.45), up = cos(s), fold = m * (up > 0 ? up * up * (3 - 2 * up) : 0), tw = m * 0.16 * cos(s);
  const f1 = 0.16 * fold + hit * 0.3, f2 = -0.3 * fold - hit * 0.45, f3 = 0.36 * fold + hit * 0.7, heave = -m * 0.045 * sin(s - 0.35);
  B.hips.position.y += heave + 0.05 * (1 - dg); turn(B.hips, m * 0.05 * sin(s - 0.8) - hit * 0.03, 0, hit * 0.14 + 0.02 * sin(t * 0.6)); turn(B.spine1, m * 0.03 * sin(s - 0.4), 0, 0); turn(B.spine2, 0, 0, 0); turn(B.chest, -hit * 0.1, hit * 0.1, 0);
  for (let i = 0; i < 2; i++) { const d = i ? -1 : 1, x = i ? WR : WL; turn(B[x[0]], -tw, d * f1, d * (w1 + hit * 0.45)); turn(B[x[1]], -tw * 0.6, d * f2, d * w2); turn(B[x[2]], 0, d * f3, d * w3); }
  const y = clamp(ly, -1.15, 1.15), q = clamp(lp, -0.6, 0.8), lev = -m * 0.08 * sin(s - 0.7) + hit * 0.1;
  turn(B.neck1, lev * 0.5 + q * 0.3 - roar * 0.14 - hit * 0.2, y * 0.33 + hit * 0.15, 0); turn(B.neck2, lev * 0.5 + q * 0.3 - roar * 0.12 - hit * 0.15, y * 0.33 + hit * 0.15, 0);
  turn(B.head, q * 0.4 + roar * 0.12 + 0.03 * sin(t * 0.8), y * 0.34 + hit * 0.1, -y * 0.1); turn(B.jaw, 0.02 + roar * (0.5 + 0.03 * sin(t * 30)) + hit * 0.3, 0, 0);
  for (let i = 0; i < 2; i++) { const x = i ? FR : FL, r = m * 0.045 * sin(s - 1.6 - i * 0.25) + 0.02 * sin(t * 1.3 + i) + 0.05 + hit * 0.05 - dg * (0.55 + 0.15 * sin(t * 0.9 + i)); turn(B[x[0]], r, 0, 0); turn(B[x[1]], r * 0.8, 0, 0); turn(B[x[2]], r * 0.6, 0, 0); }
}
const WL = ['wingL1', 'wingL2', 'wingL3'], WR = ['wingR1', 'wingR2', 'wingR3'], FL = ['BLUp', 'BLLo', 'BLFt'], FR = ['BRUp', 'BRLo', 'BRFt'];

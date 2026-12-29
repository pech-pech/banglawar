// The sky grab: a pterosaur stoops on the loser of a fight, clamps its back, beats up and out past the rim, swings it and lets go over the open cloud.
// Owner: GRAB. buildPath is pure (node). Everything in the air hangs on one point: the grip, midway between the claws. The path moves the grip,
// the bird is set so that its real claws are there, and the loser hangs from it by the bone in its back.
import * as THREE from '../../vendor/three.module.js';
import * as LAY from '../layout.js';
import { skyNoise } from '../sky.js';

const { TAU, CLOUD_Y, ISLETS, clamp, lerp, smooth, mulberry32, groundY, rimR } = LAY;
const lands = () => LAY.LANDS || LAY.ISLANDS;
const wrap = (a) => a - TAU * Math.round(a / TAU);
const s5 = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * t * (t * (6 * t - 15) + 10); };
/** Seconds of each beat before Tweaks. */
export const TIMES = { down: 0.8, omen: 0.8, dive: 1.2, grab: 0.6, lift: 2, fling: 1.5, exit: 0.8 };
const FLING = 0.045;     // s in which the legs give the last push of the throw
const ARC = 1.3;         // the fall takes this much longer than its beat number: long enough to follow with the eye
const CLAMP = 0.3;       // share of the grab beat at which the claws close
const AWAY = 5;          // s the bird is still seen after the scene
const VMAX = 30;         // m/s at the release

// ---------------------------------------------------------------- path
// Quintic through (p, v) at both ends with no acceleration there: chained pieces have no jump in speed or in push.
const seg = (t0, t1, p0, v0, p1, v1) => { const T = t1 - t0, d = p1 - p0; return { t0, t1, p0, v0, p1, v1, c3: (10 * d - (6 * v0 + 4 * v1) * T) / T ** 3, c4: (-15 * d + (8 * v0 + 7 * v1) * T) / T ** 4, c5: (6 * d - 3 * (v0 + v1) * T) / T ** 5 }; };
const chain = (keys) => keys.slice(1).map((k, i) => seg(keys[i][0], k[0], keys[i][1], keys[i][2], k[1], k[2]));
function val(segs, t) { // straight on before the first and after the last key
  const a = segs[0]; if (t <= a.t0) return a.p0 + a.v0 * (t - a.t0);
  for (const s of segs) if (t <= s.t1) { const u = t - s.t0; return s.p0 + u * (s.v0 + u * u * (s.c3 + u * (s.c4 + u * s.c5))); }
  const z = segs[segs.length - 1]; return z.p1 + z.v1 * (t - z.t1);
}
const VOID = -1e4; // nothing below but cloud. A world without a lake gives null or a level of -1000 for its water
const surface = (x, z) => { const g = groundY(x, z), w = LAY.waterAt ? LAY.waterAt(x, z) : Math.hypot(x - LAY.LAKE.x, z - LAY.LAKE.z) < LAY.LAKE.r ? LAY.LAKE.y : null; return g === null ? (w ?? VOID) > -900 ? w : VOID : w === null ? g : Math.max(g, w); };

/** P = { x, y, z (the back of the loser), hang (back to soles, m), len (loser), span (wings), T? (beat seconds, see TIMES) }
 *  st = place of the archer { x, y, z, yaw }, foes = [{ x, z, r, h }] standing about, or in the air with vel: { air, x, y, z, vx, vy, vz }.
 *  t counts seconds from the start of `omen`. at = the grip point, tang = its velocity m/s. */
export function buildPath(P, st, foes = [], seed = 1) {
  const T = { ...TIMES, ...P.T }, rnd = mulberry32(seed >>> 0), hang = Math.max(0.3, P.hang || 1), len = P.len || 4, span = P.span || clamp(1.8 * len, 9, 28);
  const tDive = T.omen, tGrab = tDive + T.dive, tHold = tGrab + T.grab * CLAMP, tLift = tGrab + T.grab, F = T.fling * ARC;
  const freq = clamp(1.9 - span * 0.03, 1.05, 1.65), heave = span * 0.027, need = Math.max(1.5 * hang, hang + 7) + heave;
  const fx = -Math.sin(st.yaw || 0), fz = -Math.cos(st.yaw || 0), jit = rnd() * 0.4, tie = rnd() < 0.5 ? 0 : 1, sw = clamp(0.6 + hang * 0.065, 0.62, 1), // s before the release at which the legs swing back: a heavy one takes longer
    all = lands();
  // things that stand up: the archer, beacons, ring posts, the winner. A start inside the wanted gap may only move away; a winner that stands right over the loser ducks.
  const posts = [{ x: st.x, z: st.z, r: 12, h: 6 }];
  for (const I of LAY.ISLANDS) if (I.beacon) posts.push({ x: I.beacon.x, z: I.beacon.z, r: 5 + hang * 0.5, h: 10 });
  for (const l of LAY.TARGET_SPOTS || []) for (const s of l) if (!(s.islet >= 0)) posts.push({ x: s.x, z: s.z, r: s.r + 1 + hang * 0.4, h: s.up + s.r + 0.5 });
  for (const f of foes) if (!f.air && Math.hypot(P.x - f.x, P.z - f.z) > (f.r || 1) + hang * 0.4 + 0.5) posts.push({ x: f.x, z: f.z, r: (f.r || 1) + hang * 0.4, h: (f.h || 2) + 0.5 });
  const birds = foes.filter((f) => f.air), inArch = P.inArch || LAY.inArch;
  const rimAt = (x, z, step) => { let D = 0; while (D < 320 && groundY(P.x + x * D, P.z + z * D) !== null) D += step; return D; };

  // a body that lay flat needs its legs' length of air under it soon after the claws close: ph below
  function make(dir) {
    const dx = Math.sin(dir), dz = Math.cos(dir), D = Math.max(24, rimAt(dx, dz, 3) + 7 + len * 0.55);
    const lift = Math.max(T.lift, 1.62 * D / VMAX), tRel = tLift + lift, V = 1.62 * D / lift;
    let top = P.y + Math.max(4, hang); for (let s = 0; s <= D; s += 3) top = Math.max(top, surface(P.x + dx * s, P.z + dz * s) + need);
    // it comes in across the way out, from the side that lies further from the archer
    const back = 26, cand = [dir + 1.15, dir - 1.15], far = cand.map((a) => Math.hypot(P.x - Math.sin(a) * back - st.x, P.z - Math.cos(a) * back - st.z));
    // a wild flyer on that side: how near it comes to the line of the stoop
    const met = cand.map((a) => { let m = 1e9; for (const f of birds) for (let i = 0; i <= 8; i++) { const q = i / 8, b = back * (1 - q), t = tDive + T.dive * q; m = Math.min(m, Math.hypot(P.x - Math.sin(a) * b - f.x - (f.vx || 0) * t, P.y + (32 + span * 0.32) * (1 - q) - f.y - (f.vy || 0) * t, P.z - Math.cos(a) * b - f.z - (f.vz || 0) * t)); } return m; });
    let pick = Math.abs(far[0] - far[1]) < 2 ? tie : far[0] > far[1] ? 0 : 1; if (met[pick] < 12 && met[1 - pick] > met[pick]) pick = 1 - pick;
    const inA = cand[pick], ax = Math.sin(inA), az = Math.cos(inA);
    const high = 32 + span * 0.32, vg = 24, hov = 0.8 + span * 0.03, ph = P.y + Math.max(hang * 0.22, 0.8 * (hang - (P.y - surface(P.x, P.z)))) + 0.25, climb = top - ph, tM = tLift + lift * 0.42;
    const along = chain([[0, -back - vg * T.omen, vg], [tDive, -back, vg], [tGrab, -0.3, 1.2], [tHold, 0, 0]]);
    const out = chain([[tLift, 0, 0], [tRel, D, V]]);
    const up = chain([[0, P.y + high + 4, -3], [tDive, P.y + high, -8], [tGrab, P.y + hov, -5], [tHold, P.y, 0], [tLift, ph, 2.5], [tM, ph + climb * 0.86, climb / lift * 0.6], [tRel, top, 6]]);
    const S = clamp(span * 0.055, 0.6, 1.5), surge = chain([[tRel - sw, 0, 0], [tRel - sw * 0.48, -S, 0], [tRel, S * 0.4, S * 6], [tRel + 0.5, 0, 0]]);
    // every down stroke heaves it up, between two strokes it sinks back
    const wave = (t) => { const k = s5(tHold, tHold + 0.7, t) * (1 - 0.75 * s5(tRel - 0.7, tRel - 0.25, t)) * (1 - s5(tRel + 0.4, tRel + 1.6, t)); return k ? -heave * k * Math.sin(TAU * (freq * (t - tHold) - 0.05)) : 0; };
    // after the throw: light again, it leaps up and banks off to the side where there is no land
    const Rx = P.x + dx * D, Rz = P.z + dz * D, tE = tRel + F + T.exit + AWAY, room = (s) => Math.min(...all.map((I) => Math.hypot(Rx + (dx * 0.5 + dz * s) * 150 - I.c[0], Rz + (dz * 0.5 - dx * s) * 150 - I.c[2]) - I.R)), side = room(1) >= room(-1) ? 1 : -1;
    const go = chain([[tRel, 0, V], [tRel + 1.1, V * 1.05, V * 0.85], [tE, V * 1.05 + 95, 12]]), off = chain([[tRel, 0, 0], [tRel + 1.1, 4, 11], [tE, 215, 44]]), rise = chain([[tRel, top, 6], [tRel + 1.1, top + 9, 9], [tE, top + 58, 9]]);
    const at = (t, o) => {
      const a = t < tHold ? val(along, t) : 0, e = t <= tLift ? 0 : t <= tRel ? val(out, t) : D + val(go, t), q = t > tRel ? val(off, t) * side : 0, m = e + (t > tRel - sw ? val(surge, t) : 0);
      o.x = P.x + ax * a + dx * m + dz * q; o.z = P.z + az * a + dz * m - dx * q; o.y = (t <= tRel ? val(up, t) : val(rise, t)) + wave(t); return o;
    };
    const A = { x: 0, y: 0, z: 0 }, B = { x: 0, y: 0, z: 0 }, h = 0.002;
    const tang = (t, o) => { at(t - h, A); at(t + h, B); o.x = (B.x - A.x) / (2 * h); o.y = (B.y - A.y) / (2 * h); o.z = (B.z - A.z) / (2 * h); return o; };
    const turn = wrap(dir - inA);
    const yaw = (t) => t <= tRel ? inA + turn * s5(tGrab + T.grab * 0.4, tLift + lift * 0.42, t) : dir + Math.atan2(val(off, t + h) - val(off, t - h), Math.max(1e-6, val(go, t + h) - val(go, t - h))) * side * s5(tRel, tRel + 0.5, t);
    const r = at(tRel, { x: 0, y: 0, z: 0 }), v = tang(tRel, { x: 0, y: 0, z: 0 });
    return { len: tE, at, tang, yaw, phase: (t) => freq * (t - tHold), freq, dir, D, F, side, hole: { x: r.x + v.x * F, y: CLOUD_Y, z: r.z + v.z * F }, T: { ...T, lift }, t: { omen: 0, dive: tDive, grab: tGrab, clamp: tHold, lift: tLift, swing: tRel - sw, release: tRel, poof: tRel + F, exit: tRel + F + T.exit, end: tE }, bad: 0 };
  }

  /** 0 = nothing in the way; else how much is wrong. */
  function wrong(p) {
    const o = { x: 0, y: 0, z: 0 }, h = p.hole; let bad = 0;
    for (const I of all) { const q = Math.hypot(h.x - I.c[0], h.z - I.c[2]) - rimR(I, Math.atan2(h.z - I.c[2], h.x - I.c[0])) - 14 - len * 0.3; if (q < 0) bad += 5 - q; }
    for (const r of ISLETS) { const q = Math.hypot(h.x - r.x, h.z - r.z) - r.r - 10 - len * 0.4; if (q < 0) bad += 3 - q; }
    if (bad) return bad + 20; // the cheap questions first: a poor hole needs no closer look
    const v = p.tang(p.t.release, { x: 0, y: 0, z: 0 }), r0 = p.at(p.t.release, { x: 0, y: 0, z: 0 }), acc = (h.y - r0.y - v.y * p.F) / p.F ** 2;
    for (let i = 0; i <= 14; i++) { // the fall
      const s = p.F * i / 14, x = r0.x + v.x * s, z = r0.z + v.z * s, y = r0.y + v.y * s + acc * s * s;
      for (const r of ISLETS) if (y < r.y + 3 + hang && y > r.y - r.r * 1.8 && Math.hypot(x - r.x, z - r.z) < r.r + 1.5 + len * 0.5) bad += 4;
      if (surface(x, z) > y - hang) bad += 4;
    }
    if (bad) return bad + 10;
    if (inArch) { // neither the bird, wing tips and all, nor what it carries or throws goes through an arch
      const hit = (x, y, z, e, w) => { const l = Math.hypot(e.x, e.z) || 1, a = e.z / l * w, b = -e.x / l * w; return inArch(x, y, z) || inArch(x + a, y, z + b) || inArch(x - a, y, z - b); }, e = { x: 0, y: 0, z: 0 };
      for (let t = 0; t <= p.t.exit + 1; t += 0.09) { p.at(t, o); p.tang(t, e); if (hit(o.x, o.y, o.z, e, span / 2) || t > p.t.lift && t < p.t.release && inArch(o.x, o.y - hang, o.z)) bad += 3; }
      for (let q = 0; q <= p.F; q += 0.09) if (hit(r0.x + v.x * q, r0.y + v.y * q + acc * q * q, r0.z + v.z * q, v, len * 0.5)) bad += 3;
      if (bad) return bad + 5;
    }
    for (let i = 0, n = 48; i <= n; i++) { // the way out and off
      const t = p.t.grab + (p.t.exit + 1 - p.t.grab) * i / n, held = t < p.t.release; p.at(t, o); const low = o.y - (held ? hang : 2), wing = held ? 2 + len * 0.4 : span * 0.4, s = surface(o.x, o.z);
      if (t > p.t.lift + p.T.lift * 0.4 && s + (held ? 0.5 * hang : 1) > low + 0.01) bad += 3; else if (t > p.t.lift + 0.12 * p.T.lift && s - 0.2 > low) bad += 2;
      for (const r of ISLETS) if (low < r.y + 2 && o.y > r.y - r.r * 1.8 && Math.hypot(o.x - r.x, o.z - r.z) < r.r + wing) bad += 3;
      if (held) for (let k = 0; k < posts.length; k++) { const q = posts[k], d = Math.hypot(o.x - q.x, o.z - q.z); if (d < Math.min(q.r, Math.hypot(P.x - q.x, P.z - q.z) - 0.05) && (!k || low < surface(q.x, q.z) + q.h)) bad += k ? 2 : 9; }
    }
    return bad;
  }

  // the best ways out first: into the picture of the archer, short, never back over the head
  const list = []; for (let i = 0; i < 40; i++) {
    const dir = (i + jit) / 40 * TAU, x = Math.sin(dir), z = Math.cos(dir), D = rimAt(x, z, 6);
    const hx = P.x + x * (D + 55) - st.x, hz = P.z + z * (D + 55) - st.z, c = (hx * fx + hz * fz) / (Math.hypot(hx, hz) || 1), across = Math.abs(x * fz - z * fx);
    list.push({ dir, s: D / 60 + (c < 0.82 ? (0.82 - c) * 5 : 0) + (1 - across) * 0.5 });
  }
  list.sort((a, b) => a.s - b.s);
  let best = null, bs = Infinity;
  for (const c of list) { const p = make(c.dir); p.bad = wrong(p); if (!p.bad) return p; if (p.bad + c.s < bs) { bs = p.bad + c.s; best = p; } }
  return best; // admin default: no clean way out = the least bad one
}

// ---------------------------------------------------------------- the scene
const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0);
const BACK = ['spine2', 'spine1', 'chest', 'hips', 'root'];

// Height of the cloud skin one sees at (x, z): the H() of the shader in clouds.js, near part, read on the CPU from the same noise picture.
// The big billows stand up to 20 m over CLOUD_Y, so a body is gone long before it gets down to the mean.
let NOISE = null; const HALF = THREE.DataUtils.fromHalfFloat;
function noiseAt(u, v, c) { const N = 256, x = u * N - 0.5, y = v * N - 0.5, i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, g = (p, q) => HALF(NOISE[((q & 255) * N + (p & 255)) * 4 + c]); return lerp(lerp(g(i, j), g(i + 1, j), a), lerp(g(i, j + 1), g(i + 1, j + 1), a), b); }
function cloudTop(ctx, x, z) {
  const sea = ctx.api?.clouds, own = sea?.topAt?.(x, z); if (Number.isFinite(own)) return own;
  const puff = sea?.puffs?.material?.uniforms?.uPuff?.value; if (!puff) return CLOUD_Y + 6; // admin default
  NOISE ||= skyNoise().mipmaps[0].data; const T = ctx.time || 0, k = 0.9 / 0.7, X = x + 120 - k * (puff.x - 0.6 * T) - 0.5 * T, Z = z + 40 - k * puff.y, wx = 0.00085 * T, wz = -0.0006 * T; // the drift of the sea, worked back from the drift of the loose puffs: same wind
  let top = -1e9; for (let i = 0; i < 5; i++) { const qx = X + [0, 4, -4, 0, 0][i], qz = Z + [0, 0, 0, 4, -4][i];
    top = Math.max(top, CLOUD_Y + (noiseAt(qx / 1180, qz / 1180, 0) - 0.62) * 40 + (noiseAt((0.809 * qx - 0.588 * qz) / 330 + wx, (0.588 * qx + 0.809 * qz) / 330 + wz, 0) - 0.62) * 24 + (noiseAt(qz / 97 - wx * 2, qx / 97 - wz * 2, 2) - 0.6) * 8); }
  return top + 2; // the skin is soft: it closes over things a little higher
}

export function createSkyGrab(ctx, { ptero, fx, scene, moves } = {}) {
  const tw = (k, d) => { const v = ctx.tw ? ctx.tw(k) : undefined; return v === undefined ? d : v; };
  const emit = (n, d) => ctx.bus?.emit?.(n, d), group = new THREE.Group(); group.name = 'skygrab'; if (ptero?.group && !ptero.group.parent) group.add(ptero.group);
  const ev = { start: { who: '', camera: false }, grab: { who: '', pos: V(), big: 0.6 }, beat: { pos: V(), big: 1, load: 0 }, fling: { who: '', pos: V() }, poof: { pos: V(), r: 5 }, end: { who: '', skipped: false }, call: { who: 'ptero', kind: 'ptero', call: 'screech', pos: V(), big: true, water: false }, splash: { who: '', pos: V(), big: true, water: true } };
  const info = { side: 1, winner: false, foe: null, contact: 99, byMe: false, n: 0, t: 0, dt: 0 }, cam = { beat: '', u: 0, loser: V(), ptero: V(), winner: V(), hole: V(), size: 1 };
  const flap = { flap: 0, power: 0, fold: 0, claws: 0, bank: 0, jaw: 0, head: { yaw: 0, pitch: 0 } }, put = { pos: V(), quat: Q(), scale: 1 };
  const C = V(), C1 = V(), vel = V(), acc = V(), v1 = V(), v2 = V(), v3 = V(), q1 = Q(), eu = new THREE.Euler(0, 0, 0, 'YXZ');
  const ref = V(), grip = V(), backAt = V(), built = V(), corr = V(), corrV = V(), lastBack = V(), backV = V();
  const local = V(), gap = V(), held = Q(), mid = V(), midV = V(), midWas = V(), r0 = V(), rv = V(), re = V(), q0 = Q(), axis = V(), push = V(), scale0 = V(), ground = V(), poofAt = V();
  const archer = { x: 0, y: 0, z: 0, yaw: 0 }, T = {}, dodge = V(), dodgeV = V(), dodgeTo = V();
  let on = false, beat = null, u = 0, t = 0, W = null, L = null, H = null, path = null, seed = 7, camera = false, wOn = false;
  let clamped = false, thrown = false, gone = false, empty = false, clearT = 0, said = 0, lastBeat = 0, wetGrab = false, hang = 1, girth = 0.4, size = 5, midH = 0, shut = 0, lastYaw = 0;
  let pitch = 0, pitchV = 0, bank = 0, bankV = 0, sx = 0, sz = 0, svx = 0, svz = 0, yaw = 0, yawV = 0, yawTo = 0, spin = 0, spin0 = 0, angle = 0, fallT = 0, gapT = 1;

  const boneAt = (f, out) => { // a bone of the back, else the middle of the body
    for (const n of BACK) { const p = f.rig?.B && !f.rig.B[n] ? null : f.bone?.(n, out); if (p && Number.isFinite(out.x)) return true; }
    out.copy(f.pos); if (!f.air) out.y += (f.height || 2) * 0.45; return false;
  };
  const back = (f, out) => { boneAt(f, out); out.y += girth; return out; };
  const call = (what, pos) => { ev.call.call = what; ev.call.pos.copy(pos); emit('dinocall', ev.call); };
  function others() { // once per path, not per frame
    const a = W ? [{ x: W.pos.x, z: W.pos.z, r: W.body, h: W.height }] : [];
    for (const f of H?.fighters?.() || []) if (f.air && f !== L && f.pos) a.push({ air: true, x: f.pos.x, y: f.pos.y, z: f.pos.z, vx: f.vel?.x, vy: f.vel?.y, vz: f.vel?.z }); return a;
  }
  // After the throw the bird has all the sky: it gives way to a wild flyer that is close, or that stands before or behind it in the picture.
  function giveWay(dt) {
    dodgeTo.set(0, 0, 0); if (path && t > path.t.release && H?.fighters) for (const f of H.fighters() || []) {
      if (!f.air || f === L || !f.pos) continue; v1.subVectors(put.pos, f.pos); const near = v1.length();
      if (near < 14) dodgeTo.addScaledVector(v1, (14 - near) / Math.max(near, 0.5));
      const eye = ctx.camera?.position; if (!eye) continue; v1.subVectors(put.pos, eye); const far = v1.length() || 1; v1.divideScalar(far); v2.subVectors(f.pos, eye); const d = v2.length() || 1; v2.divideScalar(d);
      const lim = 0.6 * (ptero.span || 14) / far + 0.6 * (f.len || 5) / d + 0.02, gap = v1.sub(v2).length(); // both half as wide as they look, and a little air. 2.4: the way it has already given counts in gap
      if (gap < lim) { if (gap < 0.004) v1.set(0, 1, 0); else v1.divideScalar(gap); dodgeTo.addScaledVector(v1, 2.4 * (lim - gap) * far); }
    }
    dodgeTo.clampLength(0, 26); if (dodgeTo.y < 0) dodgeTo.y *= -0.5; // never down into land
    for (let i = 0, n = Math.ceil(dt * 60), h = dt / n; i < n; i++) { dodgeV.addScaledVector(v1.subVectors(dodgeTo, dodge), 6 * h).multiplyScalar(Math.exp(-4.9 * h)); dodge.addScaledVector(dodgeV, h); }
  }
  function makePath() {
    const s = (LAY.ISLANDS[ctx.station || 0] || LAY.ISLANDS[0]).station, p = tw('grabPace', 1); archer.x = s.x; archer.y = s.y || 0; archer.z = s.z; archer.yaw = s.yaw || 0;
    for (const n in TIMES) T[n] = tw('t' + n[0].toUpperCase() + n.slice(1), TIMES[n]) * p;
    built.copy(backAt); path = buildPath({ x: built.x, y: built.y, z: built.z, hang, len: size, span: ptero.span, T }, archer, others(), seed);
  }

  function freeWinner() { if (!wOn) return; wOn = false; H?.end?.(W, true); } // the host eases the pose off
  function loserGone() {
    if (gone || !L) return; gone = true; fx?.stars?.(backAt, false); if (!empty) moves?.clear?.(L);
    if (empty) { if (L.drive.on) H?.end?.(L, false); } else H?.gone?.(L);
    if (thrown && L.root?.scale) { L.root.scale.copy(scale0); L.root.updateMatrixWorld?.(true); } // whole again for its next visit
    L.drive.carried = false;
  }
  function closeScene(skipped) { // the story is over: everything home, the bird may still be on its way
    loserGone(); freeWinner(); if (camera) { camera = false; scene?.end?.(skipped); }
    ev.end.who = L.who; ev.end.skipped = skipped; L = W = H = null; emit('grabend', ev.end);
  }
  function sleep() { on = false; beat = null; u = 0; L = W = H = path = null; ptero.sleep?.(); fx?.shadow?.(false); }
  function breakOff() { empty = true; clearT = 0; loserGone(); freeWinner(); if (t < 0) { closeScene(false); sleep(); } }

  function start(loser, winner, host, opts = {}) {
    if (!loser?.drive || !ptero || on && beat !== 'away') return false;
    if (on) sleep();
    L = loser; W = winner?.drive && winner !== loser ? winner : null; H = host || null; size = Math.max(1.5, loser.len || 4);
    const rest = L.rig?.rest, s = L.rig?.s || L.scale || 1; let r = 0; for (const n of ['spine1', 'spine2', 'chest']) r = Math.max(r, L.rig?.extent?.[n]?.maxX || 0);
    girth = clamp(r > 0 ? r * s * 0.7 : (L.body || size * 0.1) * 0.4, 0.05, 2.2); // the claws close round the top of the trunk; a sail or plates stand between the toes
    hang = clamp((rest?.spine2 && !L.air ? rest.spine2.y * s : (L.height || 2) * (L.air ? 0.5 : 0.6)) + girth, 0.4, 9); midH = L.air ? 0 : hang * 0.75;
    ptero.wake?.(size); back(L, backAt); // no counter: who lies where picks the way, so the same world gives the same grab, also after a reseed
    seed = ((ctx.seed || 1) ^ 0x51c7 ^ Math.imul(Math.round(backAt.x * 8), 0x9e3779b1) ^ Math.imul(Math.round(backAt.z * 8), 0x85ebca6b)) >>> 0; for (const c of String(L.who)) seed = Math.imul(seed ^ c.charCodeAt(0), 0x01000193) >>> 0;
    lastBack.copy(backAt); backV.set(0, 0, 0); corr.set(0, 0, 0); corrV.set(0, 0, 0); dodge.set(0, 0, 0); dodgeV.set(0, 0, 0); makePath();
    // the grip of a level bird with its claws out, seen from its chest: that is what the free flight follows
    put.pos.set(0, 0, 0); put.quat.identity(); put.scale = 1; ptero.set?.(put); flap.claws = 0.65; flap.flap = flap.power = flap.fold = flap.bank = flap.jaw = 0; ptero.pose?.(flap); ptero.claw?.(ref.set(0, -1.5, 0));
    on = true; beat = 'down'; u = 0; t = -T.down; clamped = thrown = gone = empty = wetGrab = false; camera = !!opts.camera; said = 0; lastBeat = Math.floor(path.phase(t)); shut = 0; gapT = 1; clearT = 0;
    pitch = pitchV = bank = bankV = 0; lastYaw = path.yaw(t); wOn = !!W;
    fly(0); fillCam(); if (camera && scene?.begin?.(cam) !== true) camera = false; // the thumb is busy: then it plays in the world. Who asks for the camera has asked scene.may()
    ev.start.who = L.who; ev.start.camera = camera; emit('grabstart', ev.start);
    return true;
  }

  function fillCam() {
    cam.beat = beat; cam.u = u; cam.ptero.copy(put.pos); cam.size = size; cam.loser.copy(thrown ? mid : backAt);
    if (W) cam.winner.copy(W.pos); else cam.winner.copy(built); if (!thrown) path.hole.y = cloudTop(ctx, path.hole.x, path.hole.z); cam.hole.copy(path.hole);
  }

  // The grip now: the path plus the small way the loser has moved since the path was made.
  function gripAt(tt, o) {
    const e = path.t, w = tt < e.clamp ? s5(e.dive, e.clamp, tt) : 1 - s5(e.lift + path.T.lift * 0.2, e.swing - 0.1, tt);
    path.at(tt, o).addScaledVector(corr, w).add(dodge);
    if (thrown) { const k = s5(0, 0.28, tt - e.release) * (1 - smooth(0.7, 2.4, tt - e.release)); o.y += 5.5 * k; o.x -= Math.sin(path.dir) * 3.5 * k; o.z -= Math.cos(path.dir) * 3.5 * k; } // the throw knocks it up and back
    if (empty) o.y += 9 * s5(0, 0.9, clearT); return o; // empty: it pulls out early
  }

  // The throw over its time: legs back, a moment there, then through and forward. Big loads swing less far.
  function kick() { const e = path.t, q = clamp((t - e.swing) / (e.release - e.swing), 0, 1), a = clamp(1.12 - hang * 0.05, 0.7, 1.05); return a * (-1 * smooth(0, 0.42, q) + 2.15 * s5(0.3, 0.96, q)); }

  function fly(dt) { // bird: pose, then place so that the real claws are at the grip
    const e = path.t; gripAt(t, C); if (dt > 0) { v2.copy(vel); vel.subVectors(C, C1).multiplyScalar(1 / dt); acc.subVectors(vel, v2).multiplyScalar(1 / dt).clampLength(0, 60); } else path.tang(t, vel); C1.copy(C);
    const y = path.yaw(t), rate = dt > 0 ? clamp(wrap(y - lastYaw) / dt, -3, 3) : 0; lastYaw = y;
    const dU = clamp((t - e.dive) / (e.grab - e.dive), 0, 1), lU = clamp((t - e.lift) / (e.release - e.lift), 0, 1), left = e.release - t, since = -left;
    let want = 0.1, fold = 0, power = 0.12, claws = 0;
    if (t >= e.dive && t < e.grab) { fold = smooth(0, 0.22, dU) * (1 - smooth(0.66, 0.9, dU)); want = lerp(1.2 * smooth(0, 0.3, dU), -0.62, smooth(0.66, 0.92, dU)); claws = 0.65 * smooth(0.5, 0.86, dU); power = 0.1 + 0.9 * smooth(0.82, 1, dU); }
    else if (t >= e.grab && left > 0) { want = t < e.lift ? -0.4 : lerp(-0.36, 0.1, smooth(0.15, 0.7, lU)); power = 1; claws = 0.65; }
    else if (left <= 0) { want = -0.3 * (1 - smooth(0.5, 1.8, since)) - 0.08; power = 0.85 - 0.5 * smooth(2, 5, since); claws = 0.65 * (1 - smooth(0.15, 0.9, since)); }
    if (empty) { claws *= 1 - smooth(0, 0.4, clearT); fold *= 1 - smooth(0, 0.3, clearT); want = lerp(want, -0.3, smooth(0, 0.3, clearT)); power = Math.max(power, 0.9 * smooth(0, 0.3, clearT) * (1 - smooth(2, 5, since))); }
    else if (left > 0 && t > e.swing) want = lerp(want, -0.6 * kick(), smooth(e.swing, e.swing + 0.12, t)); // the kick: rump up while the load swings back, then the legs come through
    const w = 9 + 6 * smooth(e.swing, e.swing + 0.15, t) * (1 - smooth(0, 0.3, since)), n = Math.ceil(dt * 60) || 1, h = dt / n, bTo = clamp(-rate * 0.7, -0.85, 0.85);
    for (let i = 0; i < n; i++) { pitchV += (w * w * (want - pitch) - 1.5 * w * pitchV) * h; pitch += pitchV * h; bankV += (30 * (bTo - bank) - 8 * bankV) * h; bank += bankV * h; }
    shut = clamp(shut + (clamped && !thrown ? 9 : -16) * dt, 0, 1); // 0.11 s to close
    const ph = path.phase(t), jaw = (at, d) => Math.max(0, 1 - Math.abs(t - at) / d); flap.flap = ph - Math.floor(ph); flap.power = power; flap.fold = fold; flap.claws = claws + 0.35 * shut; flap.bank = bank;
    flap.head.pitch = 0.3 * smooth(0.3, 0.8, dU) * (1 - smooth(0.1, 0.4, lU)); flap.head.yaw = clamp(rate * 0.25, -0.5, 0.5); flap.jaw = clamp(Math.max(jaw(e.dive + 0.35, 0.45), jaw(e.poof + 0.75, 0.5), clamped && !thrown ? 0.12 : 0), 0, 1);
    put.quat.setFromEuler(eu.set(pitch, y, 0, 'YXZ')); put.scale = clamp(Math.min(t / 0.3, (e.end - t) / 0.8), 0.01, 1); // comes out of the haze high up; at the very end, far off, a speck that goes out
    // free flight goes by a fixed point under the chest, so legs that reach out do not push the bird; the real claws take over at the end of the dive
    const real = left > 0 ? s5(0.55, 1, dU) : 1 - s5(0, 1, since);
    put.pos.copy(C).sub(v1.copy(ref).applyQuaternion(q1.setFromAxisAngle(UP, y))); ptero.set?.(put); ptero.pose?.(flap);
    if (real > 0 && ptero.claw) { ptero.claw(grip); if (Number.isFinite(grip.x)) { put.pos.addScaledVector(v3.subVectors(C, grip), real); ptero.set?.(put); } }
    const b = Math.floor(ph - 0.02); // one event per down stroke
    if (b > lastBeat) {
      lastBeat = b; if (t < e.dive || t > e.exit + 1) return; ev.beat.pos.copy(put.pos); ev.beat.big = clamp((ptero.span || 14) / 28, 0.3, 1); ev.beat.load = clamped && !thrown ? 1 : 0.2; emit('wingbeat', ev.beat);
      const g = groundY(put.pos.x, put.pos.z); if (g !== null && put.pos.y - g < 16) fx?.wind?.(ground.set(put.pos.x, g, put.pos.z), 1 - (put.pos.y - g) / 18);
    }
  }

  function close() { // the claws shut
    const d = L.drive; clamped = true; H?.carry?.(L); fx?.stars?.(backAt, false);
    if (L.root?.matrixWorld) { L.root.updateWorldMatrix?.(true, false); L.root.matrixWorld.decompose(r0, held, v1); } else { r0.copy(L.pos); held.setFromAxisAngle(UP, L.yaw || 0); }
    boneAt(L, v1); local.copy(v1).sub(r0).applyQuaternion(q1.copy(held).invert());
    q0.copy(held); yaw = eu.setFromQuaternion(held, 'YXZ').y; yawV = 0; yawTo = yaw + clamp(wrap(path.dir - yaw), -1.9, 1.9); sx = sz = svx = svz = 0;
    d.carried = true; d.on = true; d.v = d.turn = d.sx = d.sz = d.k = 0; // k 0: hang() goes on from the pose it finds
    corrV.copy(backV).clampLength(0, 25); gapT = 0; gap.set(0, 0, 0); hold(0); gap.subVectors(r0, d.pos); hold(0); midV.copy(vel);
    ground.set(L.pos.x, surface(L.pos.x, L.pos.z), L.pos.z); const g = groundY(ground.x, ground.z); wetGrab = g !== null && ground.y > g + 0.15 && L.pos.y < ground.y + 1;
    if (g !== null && L.pos.y - ground.y < 3) { fx?.ring?.(ground, 2 + size * 0.35); fx?.dust?.(ground, clamp(size / 9, 0.4, 1.3)); }
    if (wetGrab) { ev.splash.who = L.who; ev.splash.pos.copy(ground); emit('splash', ev.splash); }
    ev.grab.who = L.who; ev.grab.pos.copy(C); ev.grab.big = clamp(size / 12, 0.25, 1); emit('grab', ev.grab);
  }

  // The animal has made its step of this frame already: put the body where the claws are now, else it is drawn a frame late.
  function carry(d) { const r = L.root; if (!r?.position || !r.updateMatrixWorld) return; r.position.copy(d.pos); r.quaternion.copy(d.quat); r.updateMatrixWorld(true); }

  function hold(dt) { // the loser hangs from the grip: a heavy pendulum that comes late
    const d = L.drive, e = path.t, since = t - e.clamp, dx = Math.sin(path.dir), dz = Math.cos(path.dir);
    const throwK = smooth(e.swing, e.swing + 0.12, t), lp = Math.max(1.1, hang * 0.75), w2 = lerp(24 / lp, 130, throwK), z = lerp(0.9, 12, throwK), aim = throwK * kick();
    const slack = smooth(0, 0.5, since) * (1 - throwK * 0.6) / lp, ax = clamp(acc.x, -16, 16) * slack, az = clamp(acc.z, -16, 16) * slack, n = Math.ceil(dt * 120) || 1, h = dt / n, yw = 3.4 / Math.sqrt(lp);
    for (let i = 0; i < n; i++) {
      svx += (w2 * (dx * aim - sx) - ax - z * svx) * h; sx += svx * h; svz += (w2 * (dz * aim - sz) - az - z * svz) * h; sz += svz * h;
      const m = Math.hypot(sx, sz); if (m > 1.2) { sx *= 1.2 / m; sz *= 1.2 / m; svx *= 0.9; svz *= 0.9; }
      yawV += (yw * yw * (yawTo - yaw) * smooth(0.15, 0.8, since) - 1.1 * yw * yawV) * h; yaw += yawV * h;
    }
    const m = Math.hypot(sx, sz), late = smooth(0.4, 1.4, since);
    held.setFromEuler(eu.set(0.14 * smooth(0.1, 0.9, since) + 0.05 * Math.sin(t * 2.3) * late, yaw, 0.06 * Math.sin(t * 1.7 + 1) * late, 'YXZ')); if (m > 1e-4) held.premultiply(q1.setFromAxisAngle(v1.set(-sz / m, 0, sx / m), m)); // hangs towards (sx, sz)
    gapT = Math.min(1, gapT + dt / 0.25); const g = 1 - s5(0, 1, gapT); d.quat.copy(held); if (g > 0) d.quat.slerp(q0, g);
    // where that bone really is in the body right now (last frame's picture): the skin stays in the claws while the spine goes limp
    if (dt > 0 && L.root?.matrixWorld) { L.root.matrixWorld.decompose(v2, q1, v3); if (boneAt(L, v1)) { v1.sub(v2).applyQuaternion(q1.invert()); if (v1.distanceTo(local) < size) local.lerp(v1, 1 - Math.exp(-22 * dt)); } }
    v1.copy(local); v1.y += girth; d.pos.copy(C).sub(v1.applyQuaternion(d.quat)).addScaledVector(gap, g);
    d.wriggle = clamp(0.15 + 0.85 * smooth(0.2, 0.7, since) * (1 - 0.65 * throwK) * (0.72 + 0.28 * Math.sin(t * 2.6)), 0, 1);
    mid.set(0, midH, 0).applyQuaternion(d.quat).add(d.pos); if (dt > 0) midV.lerp(v1.subVectors(mid, midWas).multiplyScalar(1 / dt), 1 - Math.exp(-30 * dt)); midWas.copy(mid); backAt.copy(C); carry(d);
  }

  function release() {
    thrown = true; fallT = 0; angle = 0; const F = path.F;
    r0.copy(mid); rv.copy(midV).clampLength(0, 60); q0.copy(L.drive.quat); path.hole.y = cloudTop(ctx, path.hole.x, path.hole.z); poofAt.copy(path.hole);
    const dx = Math.sin(path.dir), dz = Math.cos(path.dir), out = 10 * -path.side; push.set(dx * 22 + dz * out, 4, dz * 22 - dx * out); // forward, a little up, and away from the side the bird turns to
    re.subVectors(poofAt, r0).addScaledVector(rv, -F).addScaledVector(push, FLING - F).multiplyScalar(1 / (F * F)); // one steady pull takes it from this speed to the hole
    axis.set(-Math.cos(path.dir), 0, Math.sin(path.dir)).addScaledVector(UP, seed & 1 ? 0.22 : -0.22).normalize(); // legs lead: it goes over backwards
    spin0 = clamp(Math.hypot(svx, svz), 1.5, 6); spin = clamp(26 / Math.sqrt(size), 5.5, 10); if (L.root?.scale) scale0.copy(L.root.scale);
    ev.fling.who = L.who; ev.fling.pos.copy(mid); emit('fling', ev.fling); if (wetGrab) fx?.burst?.(mid, 0.4, [0.7, 0.9, 1]);
  }
  function fall(dt) {
    const d = L.drive, F = path.F, was = fallT; fallT += dt; if (was < F + 0.45 && fallT >= F + 0.45) fx?.glint?.(poofAt); if (gone) return;
    const s = Math.min(fallT, F), k = 1 - 0.55 * smooth(F - 0.1, F, fallT) - 0.43 * smooth(F, F + 0.07, fallT); // goes down through the middle of the hole, small behind its puff: no leg or tail over the front edge
    mid.copy(r0).addScaledVector(rv, s).addScaledVector(re, s * s).addScaledVector(push, s - FLING * (1 - Math.exp(-s / FLING))); if (fallT > F) mid.y -= 12 * (fallT - F);
    angle += lerp(spin0, spin, smooth(0, 0.12, fallT)) * dt; d.quat.setFromAxisAngle(axis, angle).multiply(q0); d.pos.copy(mid).sub(v1.set(0, midH * k, 0).applyQuaternion(d.quat)); d.wriggle = 0.9 - 0.4 * smooth(0, F, fallT);
    if (k < 1 && L.root?.scale) L.root.scale.copy(scale0).multiplyScalar(k); carry(d);
    if (was < F && fallT >= F) { ev.poof.pos.copy(poofAt); ev.poof.r = clamp(size * 0.42, 2.5, 8); fx?.hole?.(poofAt, ev.poof.r); emit('cloudpoof', ev.poof); }
    if (fallT > F + 0.08) loserGone();
  }

  function shadow() { // sweeps over the field before anybody sees the bird, then grows dark under the dive
    const e = path.t; if (!fx?.shadow) return; const r = (ptero.span || 14) * 0.42;
    if (t >= 0 && t < e.dive) { const q = t / e.dive, a = path.yaw(0), s = lerp(-38, 34, q), x = built.x + Math.sin(a) * s, z = built.z + Math.cos(a) * s, g = surface(x, z); if (g > VOID) { fx.shadow(true, ground.set(x, g, z), r, 0.75 * Math.sin(Math.PI * q)); return; } }
    const y = surface(C.x, C.z), up = C.y - y; if (empty || t < e.dive || t > e.release || y === VOID) { fx.shadow(false); return; }
    fx.shadow(true, ground.set(C.x, y, C.z), r * (1 + up * 0.012), clamp(1.05 - up / 45, 0, 0.9) * smooth(e.dive, e.dive + 0.25, t));
  }

  function actor(f, dt, win) { // loser on the ground, winner beside it
    const d = f.drive; d.v = d.turn = d.sx = d.sz = 0; info.winner = win; info.side = win ? 0 : 1; info.foe = win ? L : W; info.t = t + T.down; info.dt = dt; moves?.set?.(f, beat === 'exit' && u > 0.5 ? 'up' : beat, u, info); // 'up': softly home before it is let go
    if (win && t > 0) { d.look.copy(thrown && !gone ? mid : put.pos); d.gaze = Math.max(d.gaze, smooth(0, 0.4, t)); }
  }

  function update(dt) {
    if (!on || !(dt > 0)) return; dt = Math.min(dt, 0.1); t += dt;
    if (L && !clamped && !empty) { // it still lies there: follow it, notice when an arrow took it
      if (!L.drive.on) breakOff(); else {
        back(L, v1); backV.lerp(v2.subVectors(v1, lastBack).multiplyScalar(1 / dt), 1 - Math.exp(-10 * dt)); lastBack.copy(v1); backAt.copy(v1);
        if (t >= 0 && t - dt < 0) { if (backV.length() > 1.5) backAt.addScaledVector(backV, Math.min(path.t.clamp, 3)); if (backAt.distanceTo(built) > 0.8) { makePath(); lastYaw = path.yaw(t); C1.copy(path.at(t - dt, v2)); } backAt.copy(v1); } // it moved: aim at where it will be
        corr.subVectors(backAt, built);
      }
      if (!on) return;
    } else if (clamped && !thrown) { corr.addScaledVector(corrV, dt); corrV.multiplyScalar(Math.exp(-5 * dt)); } // what way it still had runs out softly
    if (empty) clearT += dt;
    const e = path.t;
    if (t < 0) step('down', -T.down, 0); else if (t < e.dive) step('omen', 0, e.dive); else if (t < e.grab) step('dive', e.dive, e.grab); else if (t < e.lift) step('grab', e.grab, e.lift);
    else if (t < e.release) step('lift', e.lift, e.release); else if (t < e.poof) step('fling', e.release, e.poof); else if (t < e.exit) step('exit', e.poof, e.exit); else step('away', e.exit, e.end);
    giveWay(dt); fly(dt);
    if (!said && t > e.dive && !empty) { said = 1; call('screech', put.pos); } if (said < 2 && t > e.poof + 0.3) { said = 2; call('proud', put.pos); }
    if (L && !empty) {
      if (!clamped && t >= e.clamp) close(); else if (!clamped) { actor(L, dt, false); if (t < e.grab) { if (L.bone?.('head', v1)) v1.y += 0.35 * (L.scale || 1); else v1.copy(backAt); fx?.stars?.(v1, true); } }
      else if (!thrown) { hold(dt); if (t >= e.release) release(); } else fall(dt);
    }
    if (wOn) { if (!W.drive.on) freeWinner(); else actor(W, dt, true); }
    shadow(); if (camera) { fillCam(); scene?.update?.(dt, cam); }
    if (L && t >= e.exit && gone) closeScene(false);
    if (t > e.end) { if (L) closeScene(false); sleep(); }
  }
  function step(n, a, b) { beat = n; u = clamp((t - a) / (b - a), 0, 1); }

  return {
    group, start, update,
    /** Ends it now, at any beat: the loser is gone, the winner free, no bird left. */
    skip() { if (!on) return false; if (L) closeScene(true); sleep(); return true; },
    /** Before the claws close: the bird breaks off and leaves with nothing. Later it is too late (false). */
    abort() { if (!on || clamped || empty || !L) return false; breakOff(); return true; },
    get busy() { return on; }, get beat() { return beat; }, get u() { return u; }, get path() { return path; },
  };
}

/* =====================================================================================
 * anim.js: animator core + kicker and wall clips.            CLIP TABLE FORMAT (STABLE)
 * anim-keeper.js:  export const KEEPER_CLIPS = { name: clip, ... };
 *                  export function driveKeeper(player, animator, keeperState, dt) {...}
 *
 * clip = {
 *   dur: 1.2,                  // seconds
 *   loop: false,               // true = wraps (first key == last key)
 *   next: 'catch_fall',        // optional: auto-play when done (else the last key is held)
 *   fade: 0.18,                // optional default crossfade in seconds
 *   abs: false,                // false: hips x/z are ADDED to where the player is when the clip starts (root motion carries)
 *                              // true : hips x/z are absolute in the player.group frame (kicker approach clips)
 *   breathe: 1,                // 0..1 weight of additive breathing (default .25, idles 1)
 *   events: { contact: 0.4 },  // name: time(s); fires once per pass, see animator.on(name, fn)
 *   plant: [ {side:'L', from:0.1, to:0.5} ],   // foot lock by leg IK: foot stays where it was at `from`
 *   keys: [                    // >= 2, ascending t, first at t=0
 *     { t:0,                   // seconds
 *       e:'io',                // optional easing INTO this key: 'io'(default smooth spline) 'in' 'out' 'lin' 'hold'
 *       hips:[x,y,z],          // metres. x = player's right, y = height change from standing (crouch < 0, jump > 0),
 *                              // z = FORWARD (the way the player faces). Missing = previous key's value.
 *       yaw: 0,                // rootYaw in DEGREES (animator converts to rig radians), + = turn to player's left
 *       pitch: 0, roll: 0,     // whole body tilt, degrees: pitch + = fall/lean forward, roll + = lean to player's right
 *       hipL:[flex,abduct,twist], kneeL:flex, ankleL:flex, shoulderL:[flex,abduct,twist], elbowL:flex, spine:[...], neck:[...]
 *       // same for R. Also wristL/R, toeL/R, clavL/R, chest, head (signs per rig.js POSE_DOC). A number = flex only. A joint missing in a key = 0 0 0 (write every non-zero joint in every key).
 *     }, ... ]
 * }
 * A clip may instead be a blend of others (live, by param):  { blend:{ param:'height', at:[0,.5,1], clips:['a','b','c'] } }
 *   (param set by animator.setParam('height', v); events/plant/dur are taken from the middle clip)
 * Sign rules: flex + = anatomical flexion (hip forward, knee bend, ankle toes-up, shoulder raise forward, elbow bend,
 *   spine/neck bend forward); abduct + = away from the body midline (spine/neck: lean to player's right);
 *   twist + = external rotation (spine/neck: turn to player's left).
 * Animator: createAnimator(player) -> { play(name,{fade,speed,mirror,at,restart}), update(dt), time, clip, done,
 *   on(event, fn) -> off, setParam(k,v), getParam(k), drive(fn(player,dt)) (runs after the pose, for IK; null removes),
 *   offset {x,z} (carried root motion, settable), reset() }
 *   `at` = start time inside the clip (s). Playing the current clip again is ignored unless restart:true.
 *   mirror swaps L/R and negates x, yaw, roll.
 *
 * OPTIONAL, for planted feet and exact hands-off footwork (legs by IK instead of hip/knee angles):
 *   key.footL / key.footR = [x, h, z, toeDown, footYaw, weight=1]  ankle target, same frame as hips x/z (abs or carried),
 *     h = height above the flat-on-ground ankle height (0 = planted), toeDown deg, weight 0..1 of the IK (0 = FK legs),
 *     footYaw deg: relative to body yaw in carried clips, absolute in the group frame in abs clips.
 *     Instead of one key list a clip may have parts:{ root:{keys}, upper:{keys}, footL:{keys}, footR:{keys} } (own timing each).
 *     If any key of a clip has footL it must be meant for all of them (missing = previous). Two equal consecutive keys
 *     = the foot does not move at all. hipL/kneeL/ankleL are then ignored for that leg.
 * driveWall / driveKeeper are called INSTEAD of animator.update by the game, so they must call animator.update(dt).
 * Positions are real metres (the animator converts to rig metres for taller/shorter players).
 * anim-keeper.js should not import anim.js at module top level.
 * ===================================================================================== */

import * as THREE from 'three';
import { KEEPER_CLIPS, driveKeeper } from './anim-keeper.js';
export { KEEPER_CLIPS, driveKeeper };

const DEG = Math.PI / 180;
const PAIRS = ['hip', 'knee', 'ankle', 'shoulder', 'elbow', 'wrist', 'toe', 'clav'], MID = ['spine', 'chest', 'neck', 'head'];
export const JOINTS = [...PAIRS.flatMap((n) => [n + 'L', n + 'R']), ...MID];
// channel layout: hips xyz (0..2), yaw pitch roll (3..5), joints x [flex,abduct,twist], 2 feet x [x,h,z,toeDown,yaw,ikWeight]
const J0 = 6, F0 = J0 + JOINTS.length * 3, NCH = F0 + 12;
const ANGLE = new Set([3, F0 + 4, F0 + 10]);

/* ---------------------------------------------------------------- clip compile + sample */
const compiled = new WeakMap();
const vec3 = (v) => (typeof v === 'number' ? [v, 0, 0] : [v[0] || 0, v[1] || 0, v[2] || 0]);
function compile(clip) {
  let c = compiled.get(clip);
  if (c) return c;
  const keys = clip.keys, n = keys.length;
  const t = keys.map((k) => k.t);
  const v = Array.from({ length: NCH }, () => new Float64Array(n));
  const firstWith = (name) => keys.find((k) => k[name] !== undefined);
  const prev = { hips: firstWith('hips')?.hips || [0, 0, 0], footL: firstWith('footL')?.footL, footR: firstWith('footR')?.footR };
  for (let i = 0; i < n; i++) {
    const k = keys[i];
    if (k.hips) prev.hips = k.hips;
    for (let a = 0; a < 3; a++) v[a][i] = prev.hips[a] || 0;
    v[3][i] = k.yaw || 0; v[4][i] = k.pitch || 0; v[5][i] = k.roll || 0;
    JOINTS.forEach((name, j) => { if (k[name] !== undefined) { const a = vec3(k[name]); for (let m = 0; m < 3; m++) v[J0 + j * 3 + m][i] = a[m]; } });
    ['footL', 'footR'].forEach((name, s) => {
      if (k[name]) prev[name] = k[name];
      if (!prev[name]) return;
      for (let m = 0; m < 5; m++) v[F0 + s * 6 + m][i] = prev[name][m] || 0;
      v[F0 + s * 6 + 5][i] = prev[name][5] ?? 1;
    });
  }
  // monotone cubic (Fritsch-Carlson) slopes: C1, no overshoot, equal keys stay exactly still
  const m = v.map((y) => {
    const out = new Float64Array(n), d = [];
    for (let i = 0; i < n - 1; i++) d[i] = (y[i + 1] - y[i]) / (t[i + 1] - t[i]);
    for (let i = 0; i < n; i++) {
      let a = i > 0 ? d[i - 1] : (clip.loop ? d[n - 2] : 0);
      let b = i < n - 1 ? d[i] : (clip.loop ? d[0] : 0);
      if (a === undefined || b === undefined || a * b <= 0) { out[i] = 0; continue; }
      const h0 = i > 0 ? t[i] - t[i - 1] : t[n - 1] - t[n - 2], h1 = i < n - 1 ? t[i + 1] - t[i] : t[1] - t[0];
      const w1 = 2 * h1 + h0, w2 = h1 + 2 * h0;
      out[i] = (w1 + w2) / (w1 / a + w2 / b);
    }
    return out;
  });
  c = { t, v, m, ease: keys.map((k) => k.e || 'io') };
  compiled.set(clip, c);
  return c;
}
function sampleTable(clip, time, out) {
  const c = compile(clip), t = c.t, n = t.length;
  let i = 0;
  while (i < n - 2 && time >= t[i + 1]) i++;
  const h = t[i + 1] - t[i], u = Math.min(1, Math.max(0, (time - t[i]) / h)), e = c.ease[i + 1];
  for (let ch = 0; ch < NCH; ch++) {
    const a = c.v[ch][i], b = c.v[ch][i + 1];
    if (a === b && (e !== 'io' || (c.m[ch][i] === 0 && c.m[ch][i + 1] === 0))) { out[ch] = a; continue; }
    if (e === 'io') {
      const u2 = u * u, u3 = u2 * u;
      out[ch] = (2 * u3 - 3 * u2 + 1) * a + (u3 - 2 * u2 + u) * h * c.m[ch][i] + (-2 * u3 + 3 * u2) * b + (u3 - u2) * h * c.m[ch][i + 1];
    } else {
      const w = e === 'in' ? u * u : e === 'out' ? 1 - (1 - u) * (1 - u) : e === 'hold' ? (u >= 1 ? 1 : 0) : u;
      out[ch] = a + (b - a) * w;
    }
  }
  return out;
}
function mirrorPose(p) {
  p[0] = -p[0]; p[3] = -p[3]; p[5] = -p[5];
  for (let a = 0; a < PAIRS.length * 2; a += 2) for (let m = 0; m < 3; m++) { const i = J0 + a * 3 + m, j = i + 3, x = p[i]; p[i] = p[j]; p[j] = x; }
  for (let j = PAIRS.length * 2; j < JOINTS.length; j++) { p[J0 + j * 3 + 1] *= -1; p[J0 + j * 3 + 2] *= -1; }
  for (let m = 0; m < 6; m++) { const x = p[F0 + m]; p[F0 + m] = p[F0 + 6 + m]; p[F0 + 6 + m] = x; }
  for (const f of [F0, F0 + 6]) { p[f] *= -1; p[f + 4] *= -1; }
}

/* ---------------------------------------------------------------- rig measurements (rig.js dims) */
const _a = new THREE.Vector3(), _t = new THREE.Vector3(), _h = new THREE.Vector3();
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _qg = new THREE.Quaternion(), _qp = new THREE.Quaternion();
const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0);
function measure(player) {
  const d = player.dims, s = d.height / 1.83;
  return { s, thigh: d.thigh, shin: d.shin, ankle: d.ankle, foot: d.foot, hipsY: d.hipHeight, hipX: 0.095 * s, hipDrop: 0.035 * s };
}
function setWorldQuat(bone, qWorld, w) {
  bone.parent.getWorldQuaternion(_qp).invert();
  _qp.multiply(qWorld);
  if (w >= 1) bone.quaternion.copy(_qp); else bone.quaternion.slerp(_qp, w);
  bone.updateWorldMatrix(false, true);
}

/* ---------------------------------------------------------------- animator */
function lookupClip(name) { return CLIPS[name] || (KEEPER_CLIPS && KEEPER_CLIPS[name]); }

export function createAnimator(player) {
  if (player.setPose) player.setPose(null);
  const dims = measure(player);
  const listeners = {};
  const params = { shot: 'curl', height: 0.5, reach: 1.2 };
  let driveFn = null, cur = null, time = 0, fired = 0;
  const out = new Float64Array(NCH), tmp = new Float64Array(NCH), tmp2 = new Float64Array(NCH);
  const last = new Float64Array(NCH), lastVel = new Float64Array(NCH), off = new Float64Array(NCH), offVel = new Float64Array(NCH);
  let have = false, lambda = 0, fading = false, pending = false, fadeDur = 0.18;
  const offset = { x: 0, z: 0 };
  const pose = { hipsPos: [0, 0, 0], rootYaw: 0, joints: {} };
  for (const n of ['hips', ...JOINTS]) pose.joints[n] = { flex: 0, abduct: 0, twist: 0 };
  let clock = 0;
  const tw = [new THREE.Vector3(), new THREE.Vector3()], pole = new THREE.Vector3(), footQ = new THREE.Quaternion();

  const resolve = (name) => {
    let c = lookupClip(name);
    if (typeof c === 'function') c = c(params, dims);
    return c;
  };
  const sampleClip = (c, t, o) => {
    if (c.blend) {
      const { at, clips, param } = c.blend, v = params[param] ?? at[0];
      let i = 0;
      while (i < at.length - 2 && v > at[i + 1]) i++;
      const u = Math.min(1, Math.max(0, (v - at[i]) / (at[i + 1] - at[i])));
      const A = resolve(clips[i]), B = resolve(clips[i + 1]);
      sampleTable(A, t, o); sampleTable(B, t, tmp2);
      for (let k = 0; k < NCH; k++) o[k] += (tmp2[k] - o[k]) * u;
      return o;
    }
    if (c.parts) {
      const u = (c.start || 0) + t, P = c.parts;
      if (P.upper) sampleTable(P.upper, u, o); else o.fill(0);
      if (P.root) { sampleTable(P.root, u, tmp2); for (let k = 0; k < J0; k++) o[k] = tmp2[k]; }
      for (const [name, f] of [['footL', F0], ['footR', F0 + 6]]) if (P[name]) { sampleTable(P[name], u, tmp2); for (let k = f; k < f + 6; k++) o[k] = tmp2[k]; }
      return o;
    }
    return sampleTable(c, t, o);
  };
  const meta = (c) => (c.blend ? resolve(c.blend.clips[c.blend.clips.length >> 1]) : c);

  function play(name, opts = {}) {
    if (opts.shot) params.shot = opts.shot;
    if (cur && cur.name === name && !opts.restart) { if (opts.speed !== undefined) cur.speed = opts.speed; return api; }
    const c = resolve(name);
    if (!c) { console.warn('anim: unknown clip ' + name); return api; }
    const mt = meta(c);
    // asked for the next slice of the track a moment early: let the auto-chain do it, so the boot lands exactly
    if (!opts.restart && !opts.chain && opts.at === undefined && cur && cur.mt.next === name && mt.parts && cur.mt.parts === mt.parts && cur.mt.dur - time < 0.12) return api;
    if (mt.abs) { offset.x = 0; offset.z = 0; } else if (have) {
      sampleClip(c, opts.at || 0, tmp);
      if (opts.mirror) mirrorPose(tmp);
      offset.x = last[0] - tmp[0]; offset.z = last[2] - tmp[2];
    }
    cur = { name, c, mt, speed: opts.speed ?? 1, mirror: !!opts.mirror };
    time = opts.at || 0; fired = time > 0 ? time : -1;
    fadeDur = opts.fade ?? mt.fade ?? 0.18;
    pending = have;
    return api;
  }

  function emit(n) { const l = listeners[n]; if (l) for (const f of [...l]) f(n, api); }

  function update(dt) {
    if (!cur) return;
    const c = cur, dur = c.mt.dur;
    let next = time + dt * c.speed;
    const fire = [];
    if (c.mt.events) {
      const ev = c.mt.events;
      // the contact frame is snapped to the event time, so the pose shown is exactly boot on ball
      if (ev.contact > fired && ev.contact <= next + 1e-9) next = ev.contact;
      for (const n in ev) if (ev[n] > fired && ev[n] <= next + 1e-9) fire.push(n);
    }
    time = next;
    let t = time;
    if (c.mt.loop) { if (time >= dur) { time -= dur; fired = -1; } else if (time < 0) time += dur; t = time; }
    else { if (time < 0) time = 0; t = Math.min(time, dur); }
    sampleClip(c.c, t, out);
    if (c.mirror) mirrorPose(out);
    if (!c.mt.abs) { out[F0 + 4] += out[3]; out[F0 + 10] += out[3]; } // foot yaw is absolute from here on
    out[0] += offset.x; out[2] += offset.z;
    for (const f of [F0, F0 + 6]) if (out[f + 5] > 0) { out[f] += offset.x; out[f + 2] += offset.z; }

    // inertialised crossfade: remember the difference (and its speed) at the switch, then spring it to zero
    if (pending) {
      pending = false; fading = fadeDur > 0; lambda = 4.6 / Math.max(0.03, fadeDur);
      for (let k = 0; k < NCH; k++) {
        const isFoot = k >= F0, f = isFoot ? F0 + (((k - F0) / 6) | 0) * 6 : 0;
        if (isFoot && k !== f + 5 && out[f + 5] === 0) { off[k] = 0; offVel[k] = 0; continue; }
        let d = last[k] + lastVel[k] * dt - out[k];
        if (ANGLE.has(k)) d = ((d + 540) % 360) - 180;
        off[k] = d; offVel[k] = Math.max(-40, Math.min(40, lastVel[k] * 0.4));
      }
    }
    if (fading) {
      const e = Math.exp(-lambda * dt);
      let big = 0;
      for (let k = 0; k < NCH; k++) {
        const j = offVel[k] + lambda * off[k];
        off[k] = (off[k] + j * dt) * e;
        offVel[k] = (offVel[k] - lambda * j * dt) * e;
        out[k] += off[k];
        big = Math.max(big, Math.abs(off[k]));
      }
      if (big < 1e-3) fading = false;
    }
    apply(out, dt);
    if (have && dt > 0) for (let k = 0; k < NCH; k++) lastVel[k] = (out[k] - last[k]) / dt;
    last.set(out); have = true;

    if (fire.length) { fired = time; for (const n of fire) emit(n); }
    if (cur === c && !c.mt.loop && time >= dur) {
      if (!c.done) { c.done = true; emit('end'); if (cur === c && c.mt.next) { const over = time - dur; play(c.mt.next, { speed: c.speed, mirror: c.mirror, fade: 0, chain: true }); pending = false; time = Math.max(0, over); } }
    }
  }

  function apply(p, dt) {
    const breathe = cur.mt.breathe ?? 0.25;
    clock += dt;
    const br = Math.sin(clock * 1.9) * breathe;
    const hx = p[0], hz = p[2];
    let hy = p[1];
    // never let a planted foot be out of reach: sink the hips instead of dragging the boot
    const yawR = p[3] * DEG, cy = Math.cos(yawR), sy = Math.sin(yawR), legLen = dims.thigh + dims.shin;
    for (let s = 0; s < 2; s++) {
      const f = F0 + s * 6, side = s ? 1 : -1;
      const wt = p[f + 5] * Math.max(0, 1 - p[f + 1] / 0.25);
      if (wt <= 0) continue;
      // hip joint in the clip frame (x right, z forward), yaw + = turn left
      const jx = hx + side * dims.hipX * cy, jz = hz + side * dims.hipX * sy;
      const flat = Math.hypot(p[f] - jx, p[f + 2] - jz), max = legLen * 0.975;
      const vert = Math.sqrt(Math.max(0.09, max * max - flat * flat));
      const allow = p[f + 1] + dims.ankle + vert + dims.hipDrop - dims.hipsY;
      if (allow < hy) hy += (allow - hy) * wt;
    }
    const k = 1 / dims.s;
    pose.hipsPos[0] = hx * k; pose.hipsPos[1] = (dims.hipsY + hy) * k; pose.hipsPos[2] = -hz * k;
    pose.rootYaw = yawR;
    JOINTS.forEach((n, j) => { const o = pose.joints[n], i = J0 + j * 3; o.flex = p[i]; o.abduct = p[i + 1]; o.twist = p[i + 2]; });
    const J = pose.joints;
    J.hips.flex = p[4]; J.hips.abduct = p[5];
    J.spine.twist += params.twist || 0;
    J.spine.flex += br * 1.4;
    J.neck.flex -= br * 0.8;
    J.shoulderL.abduct += br * 1.2;
    J.shoulderR.abduct += br * 1.2;
    player.setPose(pose);
    const g = player.group;
    g.updateMatrixWorld(true);
    if (params.look && player.lookAt) { player.lookAt(params.look, params.lookW ?? 0.7); g.updateMatrixWorld(true); }
    g.getWorldQuaternion(_qg);
    for (let s = 0; s < 2; s++) {
      const f = F0 + s * 6, w = Math.min(1, p[f + 5]), side = s ? 'R' : 'L';
      if (w <= 0.001) continue;
      const foot = player.bones['foot' + side], thigh = player.bones['thigh' + side];
      _t.set(p[f], dims.ankle + Math.max(0, p[f + 1]), -p[f + 2]).applyMatrix4(g.matrixWorld);
      if (w < 1) _t.lerp(foot.getWorldPosition(_a), 1 - w);
      // soft knee: never snap dead straight
      thigh.getWorldPosition(_h); _a.copy(_t).sub(_h);
      const d = _a.length(), max = legLen * 0.999, soft = legLen * 0.965;
      if (d > soft) _t.copy(_h).addScaledVector(_a, (soft + (max - soft) * (1 - Math.exp(-(d - soft) / (max - soft)))) / d);
      const fy = p[f + 4] * DEG;
      _a.set(s ? 0.1 : -0.1, 0, -1).applyAxisAngle(Y, (p[3] * 0.4 + p[f + 4] * 0.6) * DEG).applyQuaternion(_qg);
      player.solveLegIK(side, _t, _a);
      _q.copy(_qg).multiply(_q2.setFromAxisAngle(Y, fy)).multiply(_q2.setFromAxisAngle(X, -p[f + 3] * DEG));
      setWorldQuat(foot, _q, w);
    }
    // feet that are FK this frame: read them back so a later IK clip can blend from where they really are
    for (let s = 0; s < 2; s++) {
      const f = F0 + s * 6;
      if (p[f + 5] > 0.001) continue;
      player.bones['foot' + (s ? 'R' : 'L')].getWorldPosition(_a); g.worldToLocal(_a);
      p[f] = _a.x; p[f + 1] = _a.y - dims.ankle; p[f + 2] = -_a.z; p[f + 3] = 0; p[f + 4] = 0; p[f + 5] = 0;
    }
    if (driveFn) driveFn(player, dt);
    if (player.update) player.update(dt);
  }

  const api = {
    play, update, offset,
    get time() { return time; },
    get clip() { return cur ? cur.name : null; },
    get done() { return !!(cur && cur.done); },
    on(event, fn) { (listeners[event] ||= []).push(fn); return () => { const l = listeners[event], i = l.indexOf(fn); if (i >= 0) l.splice(i, 1); }; },
    setParam(k, v) { params[k] = v; return api; },
    getParam: (k) => params[k],
    drive(fn) { driveFn = fn; return api; },
    reset() { cur = null; have = false; fading = false; pending = false; offset.x = offset.z = 0; return api; },
    dims,
  };
  return api;
}

/* ================================================================ KICKER + WALL CLIPS */
const K = (t, o) => ({ t, ...o });
const IDLE = { hips: [-1.9, -0.035, -2.75], yaw: -32, L: [-1.94, 0, -2.6, 0, -34], R: [-1.82, 0, -2.9, 0, -48] };
const RUNUP = 1.14, CONTACT = 0.2, PLANT_END = 0.42, KICK_END = 2.75; // s: run-up length; contact / end of strike after the plant
const END_YAW = 12, END = { x: -0.48, z: 1.04 };
const stand = (x, z, yaw, w = 0.12) => { // feet of a relaxed stance under hips at (x,z) facing yaw
  const c = Math.cos(yaw * DEG) * w, s = Math.sin(yaw * DEG) * w;
  return { L: [x - c, 0, z - s, 0, yaw - 4], R: [x + c, 0, z + s, 0, yaw + 4] };
};
const arms = (lf, la, le, rf, ra, re) => ({ shoulderL: [lf, la, 0], elbowL: le, shoulderR: [rf, ra, 0], elbowR: re });
const RELAX = arms(4, 9, 16, 4, 9, 16);

/* The whole right-footed kick is one continuous performance, sliced into three clips.
 * Group frame: origin = ball spot, +z = toward goal, +x = kicker's right. Ball centre (0, 0.11, 0). */
function kickTrack(shot, dims) {
  const v = {
    //       bow of the arc, follow-through yaw, follow foot [x,h,z,toe] at 0.24 s and 0.40 s, lean
    curl:     { bow: 0,     yaw: 30, f1: [-0.04, 0.3, 0.62, 45], f2: [-0.22, 0.54, 1.1, 36], lean: 6,  side: -11, hop: 0 },
    banana:   { bow: -0.18, yaw: 46, f1: [-0.12, 0.28, 0.56, 45],  f2: [-0.6, 0.5, 0.94, 34],   lean: 5,  side: -15, hop: 0 },
    knuckle:  { bow: 0.12,  yaw: 4,  f1: [0.02, 0.22, 0.48, 40],   f2: [0.0, 0.28, 0.74, 36],   lean: 11, side: -6,  hop: 0 },
    dip:      { bow: 0,     yaw: 20, f1: [-0.02, 0.42, 0.62, 40], f2: [-0.16, 0.82, 1.04, 22],  lean: 2,  side: -10, hop: 0.05 },
    driver:   { bow: 0.1,   yaw: 8,  f1: [0.02, 0.22, 0.6, 50],   f2: [-0.04, 0.3, 1.04, 40], lean: 17, side: -5,  hop: 0 },
  }[shot] || null;
  const V = v || kickTrack.base;
  if (v && shot === 'curl') kickTrack.base = v;
  const P = RUNUP, C = P + CONTACT;

  // instep (middle of the boot) meets the back of the ball, slightly to the right of its centre
  const toeDown = 40, footYaw = -16, s = Math.sin(toeDown * DEG), c = Math.cos(toeDown * DEG);
  const k = dims.s, oy = (-0.0295 * c - 0.0685 * s) * k, ofwd = (-0.0295 * s + 0.0685 * c) * k;
  const contactFoot = [0.025 + Math.sin(footYaw * DEG) * ofwd, 0.115 - oy - dims.ankle, -0.108 - Math.cos(footYaw * DEG) * ofwd, toeDown, footYaw];

  const still = (t0, t1, f) => [K(t0, f), K(t1, f)];
  const foot = (side, list) => ({ keys: list.map(([t, a]) => K(t, { ['foot' + side]: a })) });
  const bow = V.bow;
  const fL = [
    [0, IDLE.L], [0.32, IDLE.L], [0.48, [-1.68 + bow * 0.6, 0.2, -2.2, 25, -36]], [0.64, [-1.29 + bow, 0, -1.72, 0, -32]],
    [0.76, [-1.29 + bow, 0, -1.72, 0, -32]], [0.95, [-0.72 + bow * 0.5, 0.2, -0.9, 20, -20]], [P, [-0.29, 0, -0.03, 0, -7]],
    [P + 0.42, [-0.29, 0, -0.03, 0, -7]], [P + 0.66, [-0.47, 0.16, 0.34, 25, 4]], [P + 1.14, [-0.6, 0, 1.015, 0, 8]], [KICK_END, [-0.6, 0, 1.015, 0, 8]],
  ];
  const fR = [
    [0, IDLE.R], [0.1, IDLE.R], [0.24, [-1.7, 0.16, -2.6, 30, -40]], [0.39, [-1.52 + bow * 0.5, 0, -2.28, 0, -38]],
    [0.57, [-1.52 + bow * 0.5, 0, -2.28, 0, -38]], [0.73, [-1.12 + bow, 0.24, -1.72, 35, -34]], [0.9, [-0.74 + bow * 0.7, 0, -1.08, 0, -28]],
    [1.0, [-0.74 + bow * 0.7, 0, -1.08, 0, -28]], [P, [-0.52, 0.4, -0.86, 50, -26]], [P + 0.11, [-0.26, 0.48, -0.66, 62, -22]],
    [C, contactFoot], [C + 0.1, [V.f1[0], V.f1[1], V.f1[2], V.f1[3], -6]], [C + 0.25, [V.f2[0], V.f2[1], V.f2[2], V.f2[3], 12]],
    [P + 0.68, [-0.36, 0.2, 1.12, 8, 14]], [P + 0.86, [-0.36, 0, 1.065, 0, 16]], [KICK_END, [-0.36, 0, 1.065, 0, 16]],
  ];

  const h = (t, x, y, z, yaw, pitch = 0, roll = 0) => K(t, { hips: [x, y, z], yaw, pitch, roll });
  const root = { keys: [
    h(0, ...IDLE.hips, IDLE.yaw, 2), h(0.2, -1.77 + bow * 0.2, -0.08, -2.56, -34, 6),
    h(0.39, -1.6 + bow * 0.5, -0.06, -2.28, -36, 9, -2), h(0.64, -1.27 + bow, -0.09, -1.73, -38, 10, -6),
    h(0.9, -0.89 + bow * 0.7, -0.08, -1.1, -31, 9, -8), h(1.02, -0.73 + bow * 0.4, -0.04, -0.8, -27, 8, -8),
    h(P, -0.47, -0.1, -0.4, -24, 5, -9),
    h(P + 0.11, -0.36, -0.08, -0.26, -25, 4, V.side * 0.9),
    h(C, -0.27, -0.06, -0.15, -12, V.lean, V.side * 1.25),
    h(C + 0.1, -0.23, -0.03 + V.hop * 0.5, 0.05, V.yaw * 0.35, V.lean * 0.7, V.side),
    h(C + 0.25, -0.27, -0.02 + V.hop, 0.27, V.yaw, V.lean * 0.3, V.side * 0.7),
    h(P + 0.72, -0.38, -0.08, 0.72, V.yaw, 9, -5), h(P + 0.95, -0.46, -0.1, 0.94, (V.yaw + END_YAW) / 2, 8, -2),
    h(P + 1.3, END.x, -0.045, END.z, END_YAW, 2), h(KICK_END, END.x, -0.035, END.z, END_YAW, 2),
  ] };

  const u = (t, spineF, spineT, neckF, a, extra) => K(t, { spine: [spineF, 0, spineT], neck: [neckF, 0, 0], ...a, ...extra });
  const upper = { keys: [
    u(0, 5, 0, 8, RELAX),
    u(0.22, 8, -6, 14, arms(32, 14, 55, -22, 14, 45)),
    u(0.48, 11, 6, 20, arms(-28, 16, 50, 34, 14, 70), { toeR: -20 }),
    u(0.76, 12, -8, 24, arms(42, 20, 60, -32, 20, 55), { toeL: -20 }),
    u(1.0, 9, 5, 28, arms(-8, 48, 40, 30, 24, 65), { toeR: -28 }),
    u(P, 6, 10, 30, arms(38, 68, 28, -26, 30, 40)),
    u(P + 0.11, 5, -12, 32, arms(30, 88, 22, -38, 44, 34), { toeR: 12 }),
    u(C, 10, -4, 34, arms(36, 76, 30, -12, 38, 36), { toeR: 14 }),
    u(C + 0.1, 8, 4, 30, arms(12, 66, 40, 18, 24, 44), { toeR: 8 }),
    u(C + 0.25, 4, 8, 14, arms(-14, 52, 40, 46, 16, 56), { toeL: -24 }),
    u(P + 0.75, 12, 4, 0, arms(8, 46, 36, 18, 36, 38)),
    u(P + 1.0, 13, 0, -4, arms(12, 24, 30, 6, 26, 30)),
    u(P + 1.4, 5, 0, -6, RELAX),
    u(KICK_END, 4, 0, -4, RELAX),
  ] };
  return { root, upper, footL: foot('L', fL), footR: foot('R', fR) };
}

const trackCache = new Map();
function kickParts(params, dims) {
  const shot = ['banana', 'knuckle', 'dip', 'driver'].includes(params.shot) ? params.shot : 'curl';
  const key = shot + dims.s.toFixed(3);
  if (!trackCache.has(key)) {
    if (!kickTrack.base) kickTrack('curl', dims);
    const parts = kickTrack(shot, dims);
    const slice = (start, end, extra) => ({ parts, start, dur: end - start, abs: true, breathe: 0, ...extra });
    trackCache.set(key, {
      runup: slice(0, RUNUP, { next: 'plant_strike', fade: 0.22, events: { step1: 0.39, step2: 0.64, step3: 0.9 } }),
      plant_strike: slice(RUNUP, RUNUP + PLANT_END, { next: 'follow_through', fade: 0.1, events: { plant: 0.001, contact: CONTACT } }),
      follow_through: slice(RUNUP + PLANT_END, KICK_END, { fade: 0.1, events: { land: RUNUP + 0.86 - (RUNUP + PLANT_END) } }),
    });
  }
  return trackCache.get(key);
}

/* ---- kicker idles and reactions ---- */
const idleKey = (t, dx, dy, a, spine, neck) => K(t, { hips: [IDLE.hips[0] + dx, IDLE.hips[1] + dy, IDLE.hips[2]], yaw: IDLE.yaw, pitch: 2,
  footL: IDLE.L, footR: IDLE.R, ...a, spine: [spine, 0, 0], neck: [neck, 0, 0] });
const idle_ready = { dur: 3.6, loop: true, abs: true, breathe: 1, fade: 0.25, keys: [
  idleKey(0, 0, 0, RELAX, 5, 8), idleKey(0.9, 0.028, -0.006, arms(6, 11, 20, 2, 8, 14), 6, 2),
  idleKey(1.9, 0, 0.004, RELAX, 4, -4), idleKey(2.8, -0.028, -0.006, arms(2, 8, 14, 6, 11, 20), 6, 10), idleKey(3.6, 0, 0, RELAX, 5, 8),
] };

const step_back = (() => {
  const a = { L: [-0.42, 0, -0.42, 0, -8], R: [-0.2, 0, -0.52, 0, 4] };
  const mid = (p, q, t = 0.5, h = 0.1) => [p[0] + (q[0] - p[0]) * t, h, p[2] + (q[2] - p[2]) * t, 14, p[4] + (q[4] - p[4]) * t];
  const R1 = [-0.62, 0, -1.25, 0, -18], L1 = [-1.12, 0, -1.55, 0, -28], R2 = [-1.3, 0, -2.3, 0, -40];
  const foot = (side, list) => ({ keys: list.map(([t, f]) => K(t, { ['foot' + side]: f })) });
  const h = (t, x, y, z, yaw) => K(t, { hips: [x, y, z], yaw, pitch: 3 });
  const u = (t, n, sw) => K(t, { spine: [6, 0, 0], neck: [n, 0, 0], ...arms(sw, 9, 18, -sw, 9, 18) });
  return { dur: 2.3, abs: true, breathe: 0.5, next: 'idle_ready', parts: {
    root: { keys: [h(0, -0.33, -0.04, -0.48, -2), h(0.5, -0.58, -0.095, -0.95, -14), h(1.0, -1.0, -0.095, -1.55, -26), h(1.5, -1.45, -0.095, -2.2, -34), h(2.0, -1.86, -0.05, -2.7, -32), h(2.3, IDLE.hips[0], IDLE.hips[1], IDLE.hips[2], IDLE.yaw)] },
    upper: { keys: [u(0, 30, 0), u(0.5, 22, 12), u(1.0, 16, -12), u(1.5, 14, 12), u(1.95, 10, -6), K(2.3, { spine: [5, 0, 0], neck: [8, 0, 0], ...RELAX })] },
    footL: foot('L', [[0, a.L], [0.55, a.L], [0.78, mid(a.L, L1)], [1.02, L1], [1.55, L1], [1.78, mid(L1, IDLE.L)], [2.02, IDLE.L], [2.3, IDLE.L]]),
    footR: foot('R', [[0, a.R], [0.15, a.R], [0.38, mid(a.R, R1)], [0.6, R1], [1.05, R1], [1.28, mid(R1, R2)], [1.5, R2], [1.95, R2], [2.12, mid(R2, IDLE.R, 0.5, 0.07)], [2.3, IDLE.R]]),
  } };
})();

/* relaxed stance after the follow-through: the reactions are carried clips, so these are relative to where the kicker stands */
const rel = stand(0, 0, END_YAW);
const react = (t, y, o) => K(t, { hips: [0, y, 0], yaw: END_YAW, footL: rel.L.map((v, i) => (i === 4 ? v - END_YAW : v)), footR: rel.R.map((v, i) => (i === 4 ? v - END_YAW : v)), ...o });

const hands = (f, a, e, tw) => ({ shoulderL: [f, a, tw], shoulderR: [f, a, tw], elbowL: e, elbowR: e }); // both hands up to the head
const despair = { dur: 3.2, fade: 0.35, breathe: 1, keys: [
  react(0, -0.035, { ...RELAX, spine: [5, 0, 0], neck: [-6, 0, 0] }),
  react(0.45, -0.02, { ...hands(40, 70, 105, 40), spine: [-4, 0, 0], neck: [-14, 0, 0] }),
  react(0.85, -0.04, { ...hands(20, 138, 130, 72), spine: [-7, 0, 0], neck: [-16, 0, 0] }),
  react(1.7, -0.09, { ...hands(40, 130, 130, 62), spine: [20, 0, 0], neck: [22, 0, 0], pitch: 4 }),
  react(2.4, -0.1, { ...hands(40, 128, 130, 62), spine: [24, 0, 6], neck: [24, 0, 14], pitch: 4 }),
  react(3.2, -0.1, { ...hands(40, 128, 130, 62), spine: [23, 0, -4], neck: [24, 0, -10], pitch: 4 }),
] };

const shrugArms = (o, elbow, wrist, clav) => ({ ...arms(8, o, elbow, 8, o, elbow), shoulderL: [8, o, 34], shoulderR: [8, o, 34], wristL: [-18, 0, wrist], wristR: [-18, 0, wrist], clavL: [0, clav, 0], clavR: [0, clav, 0] });
const shrug = { dur: 2.4, fade: 0.3, breathe: 1, keys: [
  react(0, -0.035, { ...RELAX, spine: [5, 0, 0], neck: [0, 0, 0] }),
  react(0.45, -0.025, { ...shrugArms(30, 86, 60, 16), spine: [-3, 0, 0], neck: [-4, 14, 0] }),
  react(1.15, -0.025, { ...shrugArms(33, 90, 65, 18), spine: [-3, 0, 0], neck: [-4, 16, 6] }),
  react(1.8, -0.04, { ...shrugArms(12, 25, 10, 0), spine: [8, 0, 0], neck: [18, 0, -12] }),
  react(2.4, -0.035, { ...RELAX, spine: [6, 0, 0], neck: [10, 0, 0] }),
] };

/* celebrate_a: turn, three hard strides toward the corner, knee slide, arms wide */
const celebrate_a = (() => {
  const Y = 58, dir = [-Math.sin(Y * DEG), Math.cos(Y * DEG)], rt = [Math.cos(Y * DEG), Math.sin(Y * DEG)];
  const at = (d, side = 0) => [dir[0] * d + rt[0] * side, dir[1] * d + rt[1] * side];
  const h = (t, d, y, yaw, pitch, roll = 0) => { const p = at(d); return K(t, { hips: [p[0], y, p[1]], yaw, pitch, roll }); };
  const f = (side, t, d, up, toe, w = 1, yaw = 0) => { const p = at(d, side === 'L' ? -0.11 : 0.11); return K(t, { ['foot' + side]: [p[0], up, p[1], toe, yaw, w] }); };
  const fix = (keys, s) => keys.map((k) => { const a = k['foot' + s]; return K(k.t, { ['foot' + s]: a }); });
  const L0 = rel.L, R0 = rel.R;
  const u = (t, spine, neck, a, extra) => K(t, { spine: [spine, 0, 0], neck: [neck, 0, 0], ...a, ...extra });
  const knees = { hipL: [6, 8, 0], hipR: [6, 8, 0], kneeL: 104, kneeR: 104, ankleL: -40, ankleR: -40 };
  const wide = arms(20, 128, 22, 20, 128, 22), pump = { shoulderL: [20, 100, 88], shoulderR: [20, 100, 88], elbowL: 95, elbowR: 95 };
  return { dur: 3.4, fade: 0.3, breathe: 0.6, events: { slide: 1.36 }, parts: {
    root: { keys: [
      K(0, { hips: [0, -0.035, 0], yaw: END_YAW, pitch: 2 }), h(0.3, 0.18, -0.1, Y * 0.8, 14), h(0.6, 0.92, -0.06, Y, 17), h(0.9, 1.9, -0.06, Y, 14),
      h(1.14, 2.75, -0.12, Y, 2), h(1.38, 3.45, -0.43, Y, -12), h(1.9, 4.35, -0.43, Y, -18), h(2.5, 4.72, -0.42, Y, -12), h(3.4, 4.78, -0.42, Y, -8),
    ] },
    upper: { keys: [
      u(0, 5, -4, RELAX), u(0.3, 14, -6, arms(45, 18, 80, -35, 18, 70)), u(0.6, 16, -8, arms(-40, 18, 70, 60, 18, 90)), u(0.9, 14, -12, arms(62, 24, 90, -38, 24, 70)),
      u(1.14, 4, -14, arms(-20, 60, 50, -20, 60, 50), knees), u(1.45, -10, -18, wide, knees), u(2.0, -14, -22, wide, knees),
      u(2.45, -4, -8, pump, knees), u(2.8, 2, -4, arms(20, 108, 95, 20, 108, 95), knees), u(3.4, -6, -14, pump, knees),
    ] },
    footL: { keys: fix([
      K(0, { footL: [L0[0], 0, L0[2], 0, -4] }), K(0.18, { footL: [L0[0], 0, L0[2], 0, -4] }), f('L', 0.34, 0.45, 0.2, 30), f('L', 0.48, 0.92, 0, 0), f('L', 0.66, 0.92, 0, 0),
      f('L', 0.84, 1.95, 0.32, 40), f('L', 1.0, 2.6, 0, 0), f('L', 1.1, 2.6, 0, 0), f('L', 1.4, 3.0, 0, 50, 0), f('L', 3.4, 3.0, 0, 50, 0),
    ], 'L') },
    footR: { keys: fix([
      K(0, { footR: [R0[0], 0, R0[2], 0, 4] }), f('R', 0.15, 0.0, 0.08, 20), f('R', 0.3, 0.35, 0, 0), f('R', 0.46, 0.35, 0, 0), f('R', 0.62, 1.0, 0.34, 45), f('R', 0.76, 1.62, 0, 0),
      f('R', 0.9, 1.62, 0, 0), f('R', 1.12, 2.7, 0.2, 45), f('R', 1.4, 3.0, 0, 50, 0), f('R', 3.4, 3.0, 0, 50, 0),
    ], 'R') },
  } };
})();

/* celebrate_b: gather, big jump with a fist pump, land, roar */
const celebrate_b = (() => {
  const L = rel.L, R = rel.R;
  const ft = (t, h, toe) => K(t, { footL: [L[0] - 0.03, h, L[2], toe, -4], footR: [R[0] + 0.03, h * 1.25, R[2], toe, 4] });
  const h = (t, y, pitch) => K(t, { hips: [0, y, 0], yaw: END_YAW, pitch });
  const u = (t, spine, neck, a) => K(t, { spine: [spine, 0, 0], neck: [neck, 0, 0], ...a });
  const up = arms(20, 148, 22, 20, 148, 22), punch = arms(25, 142, 30, 20, 30, 105);
  const roar = arms(40, 58, 108, 40, 58, 108);
  return { dur: 3.0, fade: 0.3, breathe: 0.6, events: { land: 1.06 }, parts: {
    root: { keys: [h(0, -0.035, 2), h(0.34, -0.26, 16), h(0.5, -0.02, 2), h(0.74, 0.42, -6), h(1.04, -0.02, 2), h(1.22, -0.22, 14), h(1.6, -0.06, 0), h(2.1, -0.12, -6), h(2.55, -0.07, 0), h(3.0, -0.035, 2)] },
    upper: { keys: [u(0, 5, -4, RELAX), u(0.34, 18, 6, arms(-35, 20, 60, -35, 20, 60)), u(0.58, -4, -12, punch), u(0.76, -12, -18, punch), u(1.06, 0, -8, up),
      u(1.24, 14, 4, roar), u(1.65, -2, -12, roar), u(2.1, -12, -22, arms(30, 70, 100, 30, 70, 100)), u(2.6, 0, -8, arms(25, 140, 40, 10, 14, 30)), u(3.0, 3, -6, RELAX)] },
    footL: { keys: [ft(0, 0, 0), ft(0.44, 0, 0), ft(0.74, 0.3, 40), ft(1.06, 0, 0), ft(3.0, 0, 0)].map((k) => K(k.t, { footL: k.footL })) },
    footR: { keys: [ft(0, 0, 0), ft(0.44, 0, 0), ft(0.74, 0.3, 40), ft(1.06, 0, 0), ft(3.0, 0, 0)].map((k) => K(k.t, { footR: k.footR })) },
  } };
})();

/* ---- wall ---- */
const HW = 0.15;
const wfeet = (h = 0, toe = 0) => ({ footL: [-HW, h, 0.03, toe, -6], footR: [HW, h, -0.03, toe, 6] });
const guard = { shoulderL: [20, -6, -20], shoulderR: [20, -6, -20], elbowL: 34, elbowR: 34, wristL: [10, 0, 0], wristR: [10, 0, 0] };
const wk = (t, y, spine, neck, o = {}, h = 0, toe = 0) => K(t, { hips: [0, y, 0], pitch: 2, ...guard, spine: [spine, 0, 0], neck: [neck, 0, 0], ...wfeet(h, toe), ...o });
const wall_ready = { dur: 2.8, loop: true, abs: true, breathe: 1, keys: [wk(0, -0.05, 7, 6), wk(1.0, -0.065, 9, 4), wk(1.9, -0.045, 6, 8), wk(2.8, -0.05, 7, 6)] };
function wall_jump(params) {
  const lift = params.lift ?? 1; // 0 = the game moves the group up (jumpY), the clip only tucks
  const up = (h) => h * lift;
  return { dur: 1.2, abs: true, breathe: 0, fade: 0.08, next: 'wall_ready', events: { takeoff: 0.28, land: 0.88 }, keys: [
    wk(0, -0.05, 7, 6), wk(0.17, -0.2, 18, 10), wk(0.29, -0.01, 4, 14, {}, 0, 22), wk(0.58, up(0.46) - 0.01, 2, 24, { clavL: [0, 6, 0], clavR: [0, 6, 0] }, up(0.46) + 0.07, 35),
    wk(0.88, -0.02, 6, 14, {}, 0, 12), wk(1.0, -0.18, 17, 8), wk(1.2, -0.05, 7, 6),
  ] };
}
const flinch = { shoulderL: [72, -4, -20], shoulderR: [56, -2, -20], elbowL: 122, elbowR: 116 };
const wall_flinch = { dur: 1.1, abs: true, breathe: 0, fade: 0.08, next: 'wall_ready', keys: [
  wk(0, -0.05, 7, 6), wk(0.16, -0.13, 14, 22, { ...flinch, spine: [14, 0, 18], neck: [22, 0, 38] }), wk(0.5, -0.14, 15, 22, { ...flinch, spine: [15, 0, 22], neck: [22, 0, 45] }), wk(1.1, -0.05, 7, 6),
] };
const wall_turn = { dur: 1.3, abs: true, breathe: 0, fade: 0.1, next: 'wall_ready', keys: [
  wk(0, -0.05, 7, 6), wk(0.22, -0.12, 14, 20, { yaw: 42, ...flinch, spine: [14, -6, 18], neck: [20, 0, 34] }),
  wk(0.6, -0.12, 16, 20, { yaw: 68, ...flinch, spine: [16, -8, 20], neck: [20, 0, 30] }), wk(1.3, -0.05, 7, 6),
] };

export const CLIPS = {
  idle_ready, step_back, celebrate_a, celebrate_b, despair, shrug, wall_ready, wall_jump, wall_flinch, wall_turn,
  runup: (p, d) => kickParts(p, d).runup,
  plant_strike: (p, d) => kickParts(p, d).plant_strike,
  follow_through: (p, d) => kickParts(p, d).follow_through,
};

/** Seconds from the start of `runup`: when the strike begins, when the boot meets the ball, when the follow-through has settled. */
export function kickTimeline() { return { runupTime: RUNUP, contactTime: RUNUP + CONTACT, total: KICK_END }; }

/** One wall player from keeper.js wall state {x,z,h,jumpY,lean}: places him, faces him at the ball, plays ready / jump, updates. */
export function driveWall(player, animator, st, dt) {
  const g = player.group;
  g.position.set(st.x, st.jumpY || 0, st.z);
  g.rotation.y = Math.atan2(-st.x, -st.z); // back to goal, face to the ball (the wall stands on that line)
  if (animator.clip !== 'wall_ready' && animator.clip !== 'wall_jump' && animator.clip !== 'wall_flinch' && animator.clip !== 'wall_turn') animator.play('wall_ready', { fade: 0 });
  if (st.jumpY > 0.005 && !animator.airborne) animator.setParam('lift', 0).play('wall_jump', { at: 0.29, fade: 0.1, restart: true });
  animator.airborne = st.jumpY > 0.005;
  animator.setParam('twist', (st.lean || 0) * 90);
  animator.update(dt);
}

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
 *   twist + = external rotation (spine/neck: turn to player's RIGHT, see rig.js POSE_DOC).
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
 * clip.gaze = [[t, w, u], ...]  optional: head aimed at the ball spot (group origin). w = weight 0..1, u = 0 ball spot .. 1 out along the
 *     flight (far, up). Straight lines between rows. t is on the parts clock when the clip has parts.
 * play('runup', { shot, power }): power 0..1 (default .75) sets run-up time, stride, back-lift and follow-through; kickTimeline(shot, power) agrees.
 * driveWall / driveKeeper are called INSTEAD of animator.update by the game, so they must call animator.update(dt).
 * Positions are real metres (the animator converts to rig metres for taller/shorter players).
 * anim-keeper.js should not import anim.js at module top level.
 * ===================================================================================== */

import * as THREE from 'three';
import { KEEPER_CLIPS, driveKeeper } from './anim-keeper.js';
import { WALL_CLIPS, driveWall } from './anim-wall.js';
import { tweaks } from './config.js';
export { KEEPER_CLIPS, driveKeeper, driveWall };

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
  const params = { shot: 'curl', power: 0.75, height: 0.5, reach: 1.2 };
  let driveFn = null, cur = null, time = 0, fired = 0;
  const out = new Float64Array(NCH), tmp = new Float64Array(NCH), tmp2 = new Float64Array(NCH);
  const last = new Float64Array(NCH), lastVel = new Float64Array(NCH), off = new Float64Array(NCH), offVel = new Float64Array(NCH);
  let have = false, lambda = 0, fading = false, pending = false, fadeDur = 0.18;
  const offset = { x: 0, z: 0 };
  const pose = { hipsPos: [0, 0, 0], rootYaw: 0, joints: {} };
  for (const n of ['hips', ...JOINTS]) pose.joints[n] = { flex: 0, abduct: 0, twist: 0 };
  let clock = 0, breath = 0;
  const gaze = { w: 0, u: 0, cut: true }, gBall = new THREE.Quaternion(), gFar = new THREE.Quaternion(), gUp = new THREE.Quaternion(), gd = new THREE.Vector3(), ONE = new THREE.Quaternion();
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
    if (opts.power !== undefined) params.power = opts.power; else if (name === 'runup') params.power = 0.75;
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
    if (fadeDur === 0 && !opts.chain) gaze.cut = true;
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
    else {
      if (time < 0) time = 0;
      // slices of one track: run on into the next slice, so the hand-over frame does not stutter
      t = c.mt.parts && c.mt.next && time < dur + 0.05 && meta(resolve(c.mt.next)).parts === c.mt.parts ? time : Math.min(time, dur);
    }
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
    breath = have ? breath + (breathe - breath) * Math.min(1, dt * 5) : breathe; // no jump when the clip changes
    const br = Math.sin(clock * 1.9) * breath;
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
    aimHead(dt);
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
      if (gaze.w > 0) { // kick: a leg swung up in front keeps its knee on top, it must never fold the wrong way
        pole.copy(_t).sub(_h).normalize();
        const up = Math.min(1, Math.max(0, (pole.dot(_a) - 0.3) / 0.5)) * gaze.w;
        _a.y += 1.6 * up;
      }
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

  /** Head on the ball: turns neck + head (half each) from the posed angle to the ball spot, then out along the flight. */
  function aimHead(dt) {
    const rows = cur.mt.gaze;
    let w = 0, u = gaze.u;
    if (rows) {
      const t = Math.min(time, cur.mt.dur) + (cur.mt.start || 0);
      let i = 0;
      while (i < rows.length - 2 && t >= rows[i + 1][0]) i++;
      const a = rows[i], b = rows[i + 1], k = Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0]))), e = k * k * (3 - 2 * k);
      w = a[1] + (b[1] - a[1]) * e; u = a[2] + (b[2] - a[2]) * e;
    }
    const f = gaze.cut ? 1 : 1 - Math.exp(-dt / 0.06);
    gaze.cut = false;
    gaze.w += (w - gaze.w) * f; gaze.u += (u - gaze.u) * f;
    if (gaze.w < 0.004) { gaze.w = 0; return; }
    const b = player.bones, g = player.group;
    b.head.getWorldPosition(_h); g.worldToLocal(_h);
    b.chest.getWorldQuaternion(_qp).invert().multiply(g.getWorldQuaternion(_q2)); // group frame -> chest frame
    headQuat(gBall, gd.set(-_h.x, 0.11 - _h.y, -_h.z));
    headQuat(gFar, gd.set(-_h.x, 3 - _h.y, -14 - _h.z));
    gBall.slerp(gFar, gaze.u);
    b.neck.quaternion.slerp(gBall, gaze.w); b.head.quaternion.slerp(gBall, gaze.w);
    b.neck.updateWorldMatrix(false, true);
  }
  /** Half of the turn (one of two joints) that faces direction d (group frame, overwritten). Eyes stay closer to level than the chest. */
  function headQuat(q, d) {
    const turn = (o, v) => {
      const flat = Math.hypot(v.x, v.z), yaw = Math.max(-1.05, Math.min(1.05, Math.atan2(-v.x, -v.z))) * Math.min(1, flat / (0.4 * v.length()));
      return o.setFromAxisAngle(Y, yaw).multiply(_q2.setFromAxisAngle(X, Math.max(-0.8, Math.min(0.45, Math.atan2(v.y, flat)))));
    };
    turn(gUp, d).premultiply(_qp);               // level head
    turn(q, d.applyQuaternion(_qp)).slerp(gUp, 0.5); // head in line with the chest, halfway to level
    const a = ONE.angleTo(q);
    return q.slerp(ONE, 1 - 0.5 * Math.min(1, 1.1 / Math.max(a, 1e-3)));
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
    reset() { cur = null; have = false; fading = false; pending = false; offset.x = offset.z = 0; gaze.w = gaze.u = 0; return api; },
    dims,
  };
  return api;
}

/* ================================================================ KICKER + WALL CLIPS */
const K = (t, o) => ({ t, ...o });
const IDLE = { hips: [-1.9, -0.035, -2.75], yaw: -32, L: [-1.94, 0, -2.6, 0, -34], R: [-1.82, 0, -2.9, 0, -48] };
const RUNUP = 1.14, CONTACT = 0.2, PLANT_END = 0.42, TAIL = 1.61; // s: run-up as keyed (power .75); contact, end of strike, end of all after the plant
const END_YAW = 12;
const stand = (x, z, yaw, w = 0.12) => { // feet of a relaxed stance under hips at (x,z) facing yaw
  const c = Math.cos(yaw * DEG) * w, s = Math.sin(yaw * DEG) * w;
  return { L: [x - c, 0, z - s, 0, yaw - 4], R: [x + c, 0, z + s, 0, yaw + 4] };
};
const arms = (lf, la, le, rf, ra, re) => ({ shoulderL: [lf, la, 0], elbowL: le, shoulderR: [rf, ra, 0], elbowR: re });
const RELAX = arms(4, 9, 16, 4, 9, 16);

/* The whole right-footed kick is one continuous performance, sliced into three clips.
 * Group frame: origin = ball spot, +z = toward goal, +x = kicker's right. Ball centre (0, 0.11, 0).
 * Order of the strike (P = plant, C = contact): plant foot locks, pelvis swings (peak just before C), chest unwinds ~80 ms later,
 * left arm swings from behind to across the body, head stays on the ball until C + 0.12. */
const SHOTS = {
  // bow: arc of the approach. yaw: pelvis after the hit. f1..f3: kicking foot [x,h,z,toeDown] at C + .09, + .23, + .36; land: where it comes down, at `dn` s after C
  // lean: forward over the ball at C. side: lean to the plant side. hop: leaves the ground. rise: chest up in the follow-through. end: where he stops
  curl:    { bow: 0,     yaw: 34, f1: [-0.07, 0.3, 0.5, 42],   f2: [-0.38, 0.62, 0.88, 30], f3: [-0.48, 0.44, 0.9, 24] , land: [-0.24, 0.62], dn: 0.56, lean: 9,  side: -14, hop: 0,    rise: 4,  arm: 1,    end: [-0.4, 0.78] },
  banana:  { bow: -0.18, yaw: 48, f1: [-0.16, 0.28, 0.46, 42], f2: [-0.66, 0.56, 0.72, 28], f3: [-0.76, 0.4, 0.74, 22],  land: [-0.38, 0.56], dn: 0.58, lean: 8,  side: -17, hop: 0,    rise: 3,  arm: 1.1,  end: [-0.52, 0.72] },
  dip:     { bow: 0,     yaw: 20, f1: [-0.03, 0.42, 0.5, 36],  f2: [-0.16, 0.9, 0.7, 12],   f3: [-0.22, 0.66, 0.78, 14],  land: [-0.2, 0.6],   dn: 0.64,  lean: 4,  side: -13, hop: 0.02, rise: -6, arm: 1,    end: [-0.36, 0.76] },
  driver:  { bow: 0.1,   yaw: 14, f1: [0.0, 0.24, 0.56, 50],   f2: [-0.08, 0.68, 1.06, 30], f3: [-0.14, 0.4, 1.22, 22] , land: [-0.18, 1.1],  dn: 0.5,  lean: 17, side: -8,  hop: 0.05, rise: 10, arm: 1.15, end: [-0.36, 1.26] },
  knuckle: { bow: 0.12,  yaw: 2,  f1: [0.03, 0.17, 0.24, 30],  f2: [0.02, 0.2, 0.3, 16],    f3: [-0.02, 0.16, 0.22, 10], land: [-0.08, 0.14], dn: 0.5,  lean: 13, side: -7,  hop: 0,    rise: 9,  arm: 0.6,  end: [-0.22, 0.2] },
};
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const stepOf = (v, d) => Math.round(v / d) * d;
const powerOf = (p) => stepOf(clamp(Number.isFinite(p) ? p : 0.75, 0, 1), 0.05);
const runupTime = (power) => { const p = powerOf(power); return p >= 0.75 ? RUNUP - (p - 0.75) * 0.76 : Math.min(1.3, RUNUP + (0.75 - p) * 0.36); };

function kickTrack(shot, power, lean, dims) {
  const V = SHOTS[shot], bow = V.bow;
  const q = clamp((power - 0.75) / 0.25, -1, 1); // -1 soft .. 0 normal .. 1 full power
  const P = runupTime(power), C = P + CONTACT, KICK_END = P + TAIL, run = P / RUNUP;
  const T = (t) => t * run;                       // run-up keys are written for 1.14 s

  // instep (middle of the boot) meets the back of the ball, slightly to the right of its centre
  const toeDown = 40, footYaw = -16, s = Math.sin(toeDown * DEG), c = Math.cos(toeDown * DEG);
  const k = dims.s, oy = (-0.0295 * c - 0.0685 * s) * k, ofwd = (-0.0295 * s + 0.0685 * c) * k;
  const contactFoot = [0.025 + Math.sin(footYaw * DEG) * ofwd, 0.115 - oy - dims.ankle, -0.108 - Math.cos(footYaw * DEG) * ofwd, toeDown, footYaw];

  const foot = (side, list) => ({ keys: list.map(([t, a]) => K(t, { ['foot' + side]: a })) });
  // rolling up onto the toes: the ankle rises and moves on, the toes stay where they are
  const heel = (f, deg, yaw = f[4]) => { const r = 0.16 * k, a = deg * DEG, w = r * (1 - Math.cos(a)); return [f[0] - Math.sin(yaw * DEG) * w, r * Math.sin(a), f[2] + Math.cos(yaw * DEG) * w, deg, yaw]; };
  const R1 = [-1.52 + bow * 0.5, 0, -2.28, 0, -38], L1 = [-1.3 + bow, 0, -1.72 - 0.08 * q, 0, -32], R2 = [-0.76 + bow * 0.7, 0, -1.12 - 0.14 * q, 0, -30];
  const PL = [-0.3, 0, -0.035, 0, -7], S = stand(V.end[0], V.end[1], END_YAW);
  const D = C + V.dn, air = V.hop > 0.03, soft = shot === 'knuckle';
  const RD = [V.land[0], 0, V.land[1], 0, 10], offL = air ? C + 0.27 : D + 0.03, upL = heel(PL, air ? 42 : soft ? 14 : 46);
  const lift = 0.5 + 0.09 * q, follow = 1 + 0.12 * q;
  const fL = [
    [0, IDLE.L], [T(0.3), IDLE.L], [T(0.37), heel(IDLE.L, 34)], [T(0.51), [-1.66 + bow * 0.6, 0.27, -2.12, 38, -36]], [T(0.65), L1],
    [T(0.76), L1], [T(0.82), heel(L1, 40)], [T(0.97), [-0.78 + bow * 0.5, 0.27, -0.95, 34, -20]], [T(1.08), [-0.38, 0.13, -0.19, -8, -9]], [P, PL],
    [C + 0.2, PL], [offL, upL], [(offL + D + 0.42) / 2, [(PL[0] + S.L[0]) / 2, soft ? 0.07 : 0.17, (PL[2] + S.L[2]) / 2, 22, 2]], [D + 0.42, S.L], [KICK_END, S.L],
  ];
  const F = (f, yaw) => [f[0], f[1] * follow, f[2], f[3], yaw];
  const fR = [
    [0, IDLE.R], [T(0.08), IDLE.R], [T(0.24), [-1.7, 0.2, -2.62, 34, -42]], [T(0.39), R1],
    [T(0.55), R1], [T(0.61), heel(R1, 40)], [T(0.75), [-1.14 + bow, 0.31, -1.74, 46, -34]], [T(0.9), R2],
    [T(1.0), R2], [T(1.06), heel(R2, 46)], [P, [-0.62, 0.36 + 0.04 * q, -0.92 - 0.05 * q, 58, -30]], [P + 0.09, [-0.37, lift, -0.71 - 0.05 * q, 66, -26]],
    [C, contactFoot], [C + 0.09, F(V.f1, -8)], [C + 0.23, F(V.f2, soft ? -4 : 10)], [C + 0.36, F(V.f3, 12)],
    [D, RD], [D + 0.34, RD], [D + 0.5, [(RD[0] + S.R[0]) / 2, Math.min(0.06, Math.hypot(RD[0] - S.R[0], RD[2] - S.R[2])), (RD[2] + S.R[2]) / 2, 8, 14]], [D + 0.66, S.R], [KICK_END, S.R],
  ];

  const h = (t, x, y, z, yaw, pitch = 0, roll = 0) => K(t, { hips: [x, y, z], yaw, pitch, roll });
  const ln = V.lean * lean, sd = V.side * lean, sink = -0.015 * Math.max(0, q);
  const root = { keys: [
    h(0, ...IDLE.hips, IDLE.yaw, 2), h(T(0.18), -1.8 + bow * 0.2, -0.1, -2.58, -34, 9, 3),
    h(T(0.39), -1.6 + bow * 0.5, -0.05, -2.24, -40, 13, -1), h(T(0.47), -1.52 + bow * 0.6, -0.1, -2.1, -38, 13, 3), h(T(0.63), -1.31 + bow, -0.035, -1.74, -30, 13, 1),
    h(T(0.72), -1.18 + bow, -0.1, -1.52, -32, 13, -4), h(T(0.88), -0.91 + bow * 0.7, -0.045, -1.12 - 0.05 * q, -40, 9, -2),
    h(T(0.99), -0.74 + bow * 0.4, -0.115 + sink, -0.82 - 0.03 * q, -34, 4, 1), h(P, -0.53, -0.115 + sink, -0.47, -36, -5, sd * 0.7),
    h(P + 0.07, -0.44, -0.14 + sink, -0.35, -38, -3, sd * 1.05),
    h(C, -0.35, -0.06, -0.25, -6, ln * 0.55, sd * 1.25),
    h(C + 0.09, -0.295, -0.045 + V.hop * 0.4, -0.09, V.yaw * 0.48, ln * 0.6, sd * 1.1),
    h(C + 0.23, -0.27, -0.03 + V.hop, soft ? 0.0 : 0.12 + (air ? 0.12 : 0), V.yaw, ln * 0.35, sd * 0.75),
    h(D, V.land[0] - 0.07, -0.065, V.land[1] - (soft ? 0.12 : 0.2), V.yaw * 0.8, soft ? 5 : 9, 1),
    h(D + 0.13, V.land[0] - 0.05, soft ? -0.075 : -0.12, V.land[1] - (soft ? 0.09 : 0.06), V.yaw * 0.62 + END_YAW * 0.3, soft ? 5 : 11, 3),
    h(D + 0.45, V.end[0] + 0.03, -0.06, V.end[1] - 0.01, END_YAW + 2, 5, -1), h(D + 0.75, V.end[0], -0.035, V.end[1], END_YAW, 2), h(KICK_END, V.end[0], -0.035, V.end[1], END_YAW, 2),
  ] };

  // upper body: sparse tracks, each with its own timing, baked into one key list below
  const track = (rows, f) => ({ keys: rows.map((r) => K(r[0], f(r))) });
  // chest: [t, heading (deg, + = to his left), bend forward, bend to his right]
  const chest = track([
    [0, -32, 5, 0], [T(0.24), -46, 9, 1], [T(0.51), -20, 11, -1], [T(0.79), -42, 10, 2], [T(0.98), -26, 5, 0],
    [P, -10, -7, 5], [P + 0.07, -8, -9, 6], [C - 0.06, -15, 0, 3], [C - 0.005, -15, 10 + ln * 0.5, 0], [C + 0.07, V.yaw * 0.4 - 5, 13 + ln * 0.35, -2],
    [C + 0.2, V.yaw * 0.85, 7 + V.rise * 0.4, -3], [C + 0.38, V.yaw + 7, V.rise, 0], [D + 0.13, V.yaw * 0.7 + 6, 14, -2], [D + 0.5, END_YAW - 3, 7, 1], [D + 0.8, END_YAW, 5, 0], [KICK_END, END_YAW, 4, 0],
  ], (r) => ({ yaw: r[1], spine: [r[2], r[3], 0] }));
  const g = V.arm * (1 + 0.1 * q), rest = [4, 9, 16];
  // arm: [t, forward (- = behind), out, elbow, turn]
  const arm = (rows) => track(rows, (r) => ({ shoulderL: [r[1], r[2], r[4] || 0], elbowL: r[3] }));
  const armL = arm([
    [0, ...rest], [T(0.24), 40, 12, 72], [T(0.51), -44, 20, 58], [T(0.79), 44, 16, 80], [T(0.98), -8, 40, 58],
    [P, -38, 62, 44, 10], [P + 0.08, -40, 70 * g ** 0.3, 36, 12], [C, 16, 54, 42, 4], [C + 0.09, 48 * g, 22, 56, -8], [C + 0.22, 58 * g, 2, 74, -16],
    [C + 0.36, 40 * g, 8, 70, -10], [D + 0.1, 2, 32, 50], [D + 0.4, 10, 14, 34], [D + 0.75, ...rest], [KICK_END, ...rest],
  ]);
  const armR = arm([
    [0, ...rest], [T(0.24), -36, 18, 52], [T(0.51), 46, 12, 84], [T(0.79), -46, 20, 58], [T(0.98), 10, 24, 72],
    [P, 26, 30, 66], [P + 0.08, 20, 36, 58], [C, -8, 38, 48], [C + 0.1, -40 * g, 26, 44], [C + 0.24, -46 * g, 20, 54],
    [C + 0.38, -28 * g, 28, 50], [D + 0.12, 20, 30, 58], [D + 0.45, -4, 15, 32], [D + 0.8, ...rest], [KICK_END, ...rest],
  ]);
  const toes = track([[0, 0, 0], [T(0.3), 0, 0], [T(0.37), -26, 0], [T(0.5), 0, 0], [T(0.55), 0, 0], [T(0.61), 0, -28], [T(0.74), 0, 0], [T(0.76), 0, 0], [T(0.82), -28, 0], [T(0.95), 0, 0], [T(1.0), 0, 0], [T(1.06), 0, -32],
    [P + 0.05, 0, 14], [C + 0.1, 0, 10], [C + 0.2, 0, 0], [offL, soft ? -10 : -34, 0], [offL + 0.16, 0, 0], [KICK_END, 0, 0]], (r) => ({ toeL: r[1], toeR: r[2] }));
  const at = (tr, t, name) => { sampleTable(tr, clamp(t, 0, KICK_END), bakeBuf); return J0 + JOINTS.indexOf(name) * 3; };
  const keys = [], n = Math.ceil(KICK_END * 60);
  for (let i = 0; i <= n; i++) {
    const t = (KICK_END * i) / n, o = {};
    const pelvis = sampleTable(root, t, bakeBuf)[3];
    let j = at(chest, t, 'spine');
    o.spine = [bakeBuf[j], bakeBuf[j + 1], pelvis - bakeBuf[3]]; // spine twist + = chest to his right of the pelvis
    for (const [side, tr] of [['L', armL], ['R', armR]]) { // the forearm and then the hand drag behind the upper arm
      j = at(tr, t, 'shoulderL'); o['shoulder' + side] = [bakeBuf[j], bakeBuf[j + 1], bakeBuf[j + 2]];
      const now = bakeBuf[j]; o['clav' + side] = [clamp(now * 0.16, -7, 9), 0, 0];
      j = at(tr, t - 0.035, 'elbowL'); o['elbow' + side] = bakeBuf[j];
      j = at(tr, t - 0.05, 'shoulderL'); o['wrist' + side] = [10 + clamp((bakeBuf[j] - now) * 0.5, -16, 16), 0, 0];
    }
    j = at(toes, t, 'toeL'); o.toeL = bakeBuf[j]; o.toeR = bakeBuf[j + 3];
    o.neck = [t < C ? 8 * Math.min(1, 1 - (t / C) * 0.4) : 4, 0, 0];
    keys.push(K(t, o));
  }
  const gaze = [[0, 0.2, 0], [T(0.3), 0.85, 0], [P, 1, 0], [C + 0.12, 1, 0], [C + 0.4, 0.95, 1], [D + 0.5, 0.9, 1], [KICK_END, 0.8, 1]];
  return { root, upper: { keys }, footL: foot('L', fL), footR: foot('R', fR), gaze, P };
}
const bakeBuf = new Float64Array(NCH);

const trackCache = new Map();
function kickParts(params, dims) {
  const shot = SHOTS[params.shot] ? params.shot : 'curl', power = powerOf(params.power), lean = stepOf(clamp(tweaks().kickLean ?? 1, 0, 2), 0.05);
  const key = `${shot}|${power.toFixed(2)}|${lean.toFixed(2)}|${dims.s.toFixed(3)}`;
  let out = trackCache.get(key);
  if (!out) {
    const { gaze, P, ...parts } = kickTrack(shot, power, lean, dims), r = P / RUNUP;
    const slice = (start, end, extra) => ({ parts, gaze, start, dur: end - start, abs: true, breathe: 0, ...extra });
    out = {
      runup: slice(0, P, { next: 'plant_strike', fade: 0.22, events: { step1: 0.39 * r, step2: 0.65 * r, step3: 0.9 * r } }),
      plant_strike: slice(P, P + PLANT_END, { next: 'follow_through', fade: 0.1, events: { plant: 0.001, contact: CONTACT } }),
      follow_through: slice(P + PLANT_END, P + TAIL, { fade: 0.1, breathe: 0.5, events: { land: CONTACT + SHOTS[shot].dn - PLANT_END } }),
    };
    if (trackCache.size > 40) trackCache.clear();
    trackCache.set(key, out);
  }
  return out;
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

/* Held goal poses: a bounce on the feet, chest proud, arms alive. First key = last key of the clip before it. */
const party = (dur, base, feet, rows) => ({ dur, loop: true, breathe: 1, fade: 0.25, keys: rows.map(([t, dx, y, roll, spine, twist, a]) => K(t, {
  hips: [base[0] + dx, y, base[1]], yaw: base[2], pitch: -3, roll, ...feet, spine: [spine, 0, twist], neck: [-6 - spine * 0.4, 0, -twist * 0.5], ...a })) });

/* celebrate_a: turn, three hard strides toward the corner, stop tall with arms wide open */
const A_YAW = 58, A_STOP = 3.3;
const aAt = (d, side = 0) => [-Math.sin(A_YAW * DEG) * d + Math.cos(A_YAW * DEG) * side, Math.cos(A_YAW * DEG) * d + Math.sin(A_YAW * DEG) * side];
const aFoot = (d, side, up = 0, toe = 0, yaw = 0) => { const p = aAt(d, side); return [p[0], up, p[1], toe, yaw]; };
const A_FEET = { footL: aFoot(A_STOP + 0.03, -0.18, 0, 0, 8), footR: aFoot(A_STOP - 0.03, 0.18, 0, 0, -8) };
const WIDE = arms(12, 112, 22, 12, 112, 22);
const celebrate_a = (() => {
  const Y = A_YAW, h = (t, d, y, yaw, pitch, roll = 0) => { const p = aAt(d); return K(t, { hips: [p[0], y, p[1]], yaw, pitch, roll }); };
  const L = (t, f) => K(t, { footL: f }), R = (t, f) => K(t, { footR: f });
  const u = (t, spine, neck, a) => K(t, { spine: [spine, 0, 0], neck: [neck, 0, 0], ...a });
  const L0 = [rel.L[0], 0, rel.L[2], 0, -4], R0 = [rel.R[0], 0, rel.R[2], 0, 4], n = -0.11, p = 0.11;
  return { dur: 2.1, fade: 0.3, breathe: 0.6, next: 'party_a', events: { stop: 1.3 }, parts: {
    root: { keys: [
      K(0, { hips: [0, -0.035, 0], yaw: END_YAW, pitch: 2 }), h(0.3, 0.18, -0.1, Y * 0.8, 14), h(0.6, 0.92, -0.06, Y, 15), h(0.9, 1.9, -0.06, Y, 11),
      h(1.14, 2.65, -0.07, Y, 3), h(1.4, 3.18, -0.1, Y, -5), h(1.7, A_STOP, -0.03, Y, -4), h(2.1, A_STOP, -0.035, Y, -3),
    ] },
    upper: { keys: [
      u(0, 5, -4, RELAX), u(0.3, 14, -6, arms(45, 18, 80, -35, 18, 70)), u(0.6, 14, -8, arms(-40, 18, 70, 60, 18, 90)), u(0.9, 8, -10, arms(50, 40, 70, -20, 40, 60)),
      u(1.2, -4, -8, arms(12, 90, 30, 12, 90, 30)), u(1.6, -9, -5, arms(12, 124, 16, 12, 124, 16)), u(2.1, -6, -3.6, WIDE),
    ] },
    footL: { keys: [L(0, L0), L(0.18, L0), L(0.34, aFoot(0.45, n, 0.2, 30)), L(0.48, aFoot(0.92, n)), L(0.66, aFoot(0.92, n)), L(0.84, aFoot(1.95, n, 0.32, 40)), L(1.0, aFoot(2.6, n)), L(1.18, aFoot(2.6, n)),
      L(1.38, aFoot(3.05, -0.15, 0.09, 12, 4)), L(1.54, A_FEET.footL), L(2.1, A_FEET.footL)] },
    footR: { keys: [R(0, R0), R(0.15, aFoot(0, p, 0.08, 20)), R(0.3, aFoot(0.35, p)), R(0.46, aFoot(0.35, p)), R(0.62, aFoot(1.0, p, 0.34, 45)), R(0.76, aFoot(1.62, p)), R(0.94, aFoot(1.62, p)),
      R(1.12, aFoot(2.6, 0.14, 0.24, 30)), R(1.28, A_FEET.footR), R(2.1, A_FEET.footR)] },
  } };
})();
const party_a = party(2.4, [...aAt(A_STOP), A_YAW], A_FEET, [
  [0, 0, -0.035, 0, -6, 0, WIDE], [0.3, 0.025, -0.012, 2, -9, 5, arms(16, 124, 16, 8, 116, 24)], [0.6, 0.035, -0.035, 2, -6, 7, arms(12, 114, 22, 12, 108, 28)],
  [0.9, 0.02, -0.012, 1, -9, 4, arms(10, 122, 18, 14, 122, 18)], [1.2, 0, -0.035, 0, -6, 0, WIDE], [1.5, -0.025, -0.012, -2, -9, -5, arms(8, 116, 24, 16, 124, 16)],
  [1.8, -0.035, -0.035, -2, -6, -7, arms(12, 108, 28, 12, 114, 22)], [2.1, -0.02, -0.012, -1, -9, -4, arms(14, 122, 18, 10, 122, 18)], [2.4, 0, -0.035, 0, -6, 0, WIDE],
]);

/* celebrate_b: gather, big jump with both arms up, land tall, fist punched to the sky */
const B_FEET = { footL: [rel.L[0] - 0.05, 0, rel.L[2], 0, 6], footR: [rel.R[0] + 0.05, 0, rel.R[2], 0, -6] };
const FIST = arms(12, 84, 24, 18, 152, 22), COCK = arms(12, 76, 34, 24, 112, 82);
const celebrate_b = (() => {
  const L = B_FEET.footL, R = B_FEET.footR;
  const h = (t, y, pitch) => K(t, { hips: [0, y, 0], yaw: END_YAW, pitch });
  const u = (t, spine, neck, a) => K(t, { spine: [spine, 0, 0], neck: [neck, 0, 0], ...a });
  const up = arms(16, 146, 18, 16, 146, 18);
  const L0 = [rel.L[0], 0, rel.L[2], 0, -4], R0 = [rel.R[0], 0, rel.R[2], 0, 4];
  const fL = (t, f) => K(t, { footL: f }), fR = (t, f) => K(t, { footR: f }), air = (f, y, toe) => [f[0], y, f[2], toe, f[4]];
  return { dur: 2.0, fade: 0.3, breathe: 0.6, next: 'party_b', events: { land: 1.06 }, parts: {
    root: { keys: [h(0, -0.035, 2), h(0.32, -0.22, 14), h(0.5, -0.02, 2), h(0.74, 0.4, -5), h(1.04, -0.02, 1), h(1.18, -0.13, 6), h(1.42, -0.03, -3), h(2.0, -0.035, -3)] },
    upper: { keys: [u(0, 5, -4, RELAX), u(0.32, 16, 4, arms(-35, 22, 50, -35, 22, 50)), u(0.6, -6, -8, up), u(0.8, -10, -8, up), u(1.1, 2, -4, COCK), u(1.36, -9, -6, FIST), u(1.62, -4, -4, COCK), u(2.0, -7, -3.2, FIST)] },
    footL: { keys: [fL(0, L0), fL(0.46, L0), fL(0.74, air(L, 0.3, 38)), fL(1.06, L), fL(2.0, L)] },
    footR: { keys: [fR(0, R0), fR(0.46, R0), fR(0.74, air(R, 0.38, 38)), fR(1.06, R), fR(2.0, R)] },
  } };
})();
const party_b = party(2.0, [0, 0, END_YAW], B_FEET, [
  [0, 0, -0.035, 0, -7, 0, FIST], [0.26, 0.015, -0.03, 1, -3, -5, COCK], [0.5, 0.025, -0.012, 2, -10, 5, FIST], [0.76, 0.01, -0.035, 1, -4, -4, COCK],
  [1.0, 0, -0.02, 0, -9, 4, arms(12, 90, 18, 18, 150, 20)], [1.5, -0.025, -0.032, -2, -6, -3, arms(14, 80, 28, 18, 144, 28)], [2.0, 0, -0.035, 0, -7, 0, FIST],
]);

export const CLIPS = {
  idle_ready, step_back, celebrate_a, celebrate_b, party_a, party_b, despair, shrug, ...WALL_CLIPS,
  runup: (p, d) => kickParts(p, d).runup,
  plant_strike: (p, d) => kickParts(p, d).plant_strike,
  follow_through: (p, d) => kickParts(p, d).follow_through,
};

/** Seconds from the start of `runup`: when the strike begins, when the boot meets the ball, when the follow-through has settled.
 *  A harder kick has a faster run-up. Pass the same power to play('runup', { shot, power }). */
export function kickTimeline(shot, power = 0.75) { const r = runupTime(power); return { runupTime: r, contactTime: r + CONTACT, total: r + TAIL }; }

// anim-wall.js: wall clips + driveWall. Clip table format: head of anim.js. Never import anim.js here.
import * as THREE from 'three';
import { tweaks } from './config.js';
const K = (t, o) => ({ t, ...o });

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

export const WALL_CLIPS = { wall_ready, wall_jump, wall_flinch, wall_turn };

/* ---- three wall men. Each has ready / dip / jump, plus a signed flinch blend (-1 turns left, 0 none, +1 turns right) ---- */
const STYLES = [
  { hw: 0.15, stag: 0.03, y: -0.05, sp: 7, neck: 6, sh: [20, -6, -20], el: 34, tuck: 0.07, flare: 6, turn: 16, duck: -0.14, face: 118 },
  { hw: 0.2, stag: 0.01, y: -0.025, sp: 1, neck: 2, sh: [12, -11, -34], el: 16, tuck: 0.02, flare: 34, turn: 48, duck: -0.1, face: 92 },
  { hw: 0.17, stag: 0.11, y: -0.085, sp: 13, neck: 8, sh: [30, -2, -18], el: 58, tuck: 0.1, flare: 0, turn: 6, duck: -0.2, face: 128 },
];
STYLES.forEach((v, i) => {
  const pose = (t, o = {}) => {
    const { y = v.y, sp = v.sp, neck = v.neck, h = 0, toe = 0, s = 0, flare = 0, up = 0 } = o;
    const arm = (lead) => (s ? [v.sh[0] + 50 + lead, -4, -20] : [v.sh[0] + up, v.sh[1] + flare, v.sh[2]]);
    return K(t, {
      hips: [0, s ? Math.min(y, y + v.duck - v.y) : y, 0], pitch: 2, yaw: -s * v.turn, // yaw + is left, spine/neck twist + is right: s = +1 turns all of him right
      shoulderL: arm(s > 0 ? 6 : -10), shoulderR: arm(s < 0 ? 6 : -10), elbowL: s ? v.face : v.el, elbowR: s ? v.face : v.el,
      wristL: [10, 0, 0], wristR: [10, 0, 0], clavL: [0, flare * 0.3, 0], clavR: [0, flare * 0.3, 0],
      spine: [s ? sp + 11 : sp, 0, s * 16], neck: [s ? neck + 18 : neck, 0, s * 40],
      footL: [-v.hw, h, v.stag, toe, -6], footR: [v.hw, h, -v.stag, toe, 6],
    });
  };
  const ready = (s) => ({ dur: 2.8, loop: true, abs: true, breathe: 1, keys: [pose(0, { s }),
    pose(1.0, { s, y: v.y - 0.018, sp: v.sp + 2, neck: v.neck - 3 }), pose(1.9, { s, y: v.y + 0.006, sp: v.sp - 1, neck: v.neck + 3 }), pose(2.8, { s })] });
  const jump = (s) => ({ dur: 1.2, abs: true, breathe: 0, fade: 0.08, next: `wb_ready${i}`, keys: [
    pose(0, { s }), pose(0.17, { s, y: -0.2, sp: 18, neck: 10 }), pose(0.29, { s, y: -0.01, sp: 4, neck: 14, toe: 22 }),
    pose(0.58, { s, y: -0.01, sp: 2, neck: 20, h: v.tuck, toe: 35, flare: v.flare, up: v.flare * 0.8 }),
    pose(0.88, { s, y: -0.02, sp: 6, neck: 14, toe: 12 }), pose(1.0, { s, y: -0.18, sp: 17, neck: 8 }), pose(1.2, { s }),
  ] });
  const dip = (s) => ({ dur: 0.55, abs: true, breathe: 0, fade: 0.06, next: `wb_ready${i}`, keys: [
    pose(0, { s }), pose(0.17, { s, y: -0.19, sp: v.sp + 11, neck: v.neck + 6 }), pose(0.55, { s }),
  ] });
  for (const [kind, make] of [['ready', ready], ['jump', jump], ['dip', dip]]) {
    const n = `w_${kind}${i}`;
    WALL_CLIPS[n + 'l'] = make(-1); WALL_CLIPS[n] = make(0); WALL_CLIPS[n + 'r'] = make(1);
    WALL_CLIPS[`wb_${kind}${i}`] = { blend: { param: 'flinch', at: [-1, 0, 1], clips: [n + 'l', n, n + 'r'] } };
  }
});

const _q = new THREE.Quaternion(), _up = new THREE.Vector3(0, 1, 0);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const frac = (v) => v - Math.floor(v);
const hash = (h, n) => frac(Math.sin(h * 917.31 + n * 78.233) * 43758.5453);

function reset(player, animator, st, w, key) {
  const h = (n) => hash(key, n);
  const style = w > 0 ? Math.min(2, Math.floor(h(1) * 3)) : 0;
  const m = animator.wall = {
    key, style, look: [0, 0.11, 0], seen: false, origin: null, last: null, struck: false, air: -1, side: h(8) < 0.5 ? -1 : 1,
    lag: h(2) * 0.08 * Math.min(1, w), turn: 0, react: h(3) * 0.06, tau: 0.04 + h(4) * 0.1, yaw: (h(5) - 0.5) * 0.2 * w, fl: -1, flAmp: 0,
  };
  animator.setParam('flinch', 0).setParam('look', null);
  animator.drive((p) => { // lookAt alone turns a head only a little: add the rest so it visibly follows the ball (rig: -y = right)
    if (!m.turn) return;
    _q.setFromAxisAngle(_up, -m.turn * 0.5);
    p.bones.neck.quaternion.premultiply(_q); p.bones.head.quaternion.premultiply(_q);
  });
  animator.play(`wb_ready${style}`, { fade: 0, restart: true, at: h(6) * 2.8, speed: 1 + (h(7) - 0.5) * 0.35 * w });
  return m;
}

/** One wall player from keeper.js wall state {x,z,h,jumpY,lean}: places him, faces him at the ball, plays ready / jump / flinch,
 *  turns his head after the ball (ballPos: [x,y,z] or Vector3, optional), updates. Feet and hips height follow st.jumpY. */
export function driveWall(player, animator, st, dt, ballPos) {
  const w = tweaks().wallLife ?? 1;
  const key = Math.round(st.h * 1000) / 1000 || 1.8; // h is set once per kick by createWall: a stable id per man
  let m = animator.wall;
  if (!m || m.key !== key || !animator.clip?.startsWith('wb_')) m = reset(player, animator, st, w, key);
  const g = player.group, jy = st.jumpY || 0;
  g.position.set(st.x, jy, st.z);
  const face = Math.atan2(-st.x, -st.z) + m.yaw; // back to goal, face to the ball
  g.rotation.y = face;

  let twist = (st.lean || 0) * 90;
  if (ballPos) {
    const bx = ballPos.x ?? ballPos[0], by = ballPos.y ?? ballPos[1], bz = ballPos.z ?? ballPos[2];
    const moved = m.last && dt > 0 ? Math.hypot(bx - m.last[0], by - m.last[1], bz - m.last[2]) / dt : 0;
    m.last = [bx, by, bz];
    const dx = bx - st.x, dz = bz - st.z, dist = Math.hypot(dx, dz);
    // a ball lying still far from the wall is a ball waiting to be kicked
    if (dist > 7 && moved < 0.05 && jy <= 0) { m.origin = [bx, by, bz]; m.struck = false; m.fl = -1; }
    const gone = m.origin && Math.hypot(bx - m.origin[0], by - m.origin[1], bz - m.origin[2]) > 0.25;
    if (gone && !m.struck) { m.struck = true; if (jy <= 0) animator.play(`wb_dip${m.style}`, { fade: 0.06, restart: true, speed: 1 }); }
    // ball in his own frame: ahead (+ = in front), right (+ = his right)
    const s = Math.sin(face), c = Math.cos(face);
    const ahead = -(dx * s + dz * c), right = dx * c - dz * s;
    if (dist > 0.6 && Math.abs(right) > 0.15 && ahead > 0) m.side = right > 0 ? 1 : -1;
    if (m.struck && m.fl < 0 && moved > 3 && dist < 3.6 && by < st.h + 1.1) {
      const lat = Math.abs(right);
      if (lat < 2.4) { m.fl = 0; m.flAmp = clamp(1.25 - lat * 0.4, 0.35, 1) * Math.min(1, w); m.flSide = right > 0 ? -1 : 1; } // turn away from it
    }
    // head follows: bearing clamped to what a neck can do, keeping the side the ball went by
    let bear = Math.atan2(right, ahead);
    if (Math.abs(bear) > 2) bear = 2 * m.side;
    bear = clamp(bear, -1.05, 1.05);
    const r = clamp(dist, 1.5, 12), lr = Math.sin(bear) * r, la = Math.cos(bear) * r;
    const tx = st.x - s * la + c * lr, tz = st.z - c * la - s * lr, ty = by;
    const k = m.seen ? 1 - Math.exp(-dt / m.tau) : 1;
    m.seen = true;
    m.look[0] += (tx - m.look[0]) * k; m.look[1] += (ty - m.look[1]) * k; m.look[2] += (tz - m.look[2]) * k;
    animator.setParam('look', w > 0 ? m.look : null).setParam('lookW', Math.min(1, 0.85 * w));
    m.bear = m.bear === undefined ? bear : m.bear + (bear - m.bear) * k;
    m.turn = m.bear * 0.6 * Math.min(1, w);
    if (m.struck) twist += clamp(bear * 18, -18, 18) * Math.min(1, w);
  }

  // flinch envelope: per-man reaction, snap in, hold, ease out
  let f = 0;
  if (m.fl >= 0) {
    m.fl += dt;
    const u = m.fl - m.react;
    f = u <= 0 ? 0 : u < 0.11 ? u / 0.11 : u < 0.4 ? 1 : Math.max(0, 1 - (u - 0.4) / 0.5);
    f = f * f * (3 - 2 * f) * m.flAmp * m.flSide;
  }
  m.turn *= 1 - Math.abs(f); // a flinching man is not watching
  animator.setParam('flinch', f);
  animator.setParam('twist', twist);

  if (jy > 0.005) {
    if (m.air < 0) m.air = 0; else m.air += dt;
    if (!m.jumped && m.air >= m.lag) { m.jumped = true; animator.play(`wb_jump${m.style}`, { at: 0.29, fade: 0.1, restart: true, speed: 1 }); }
  } else { m.air = -1; m.jumped = false; }
  animator.update(dt);
}

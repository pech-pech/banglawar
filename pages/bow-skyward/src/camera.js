// Skyward camera (owner P). Cinematic rig: every mode computes an exact pose, mode changes are inertialised
// (the old pose + velocity decays into the new one), so nothing ever pops and fast arrows never leave the frame.
// Conventions: radians. yaw 0 looks down -Z, positive turns left (same as Object3D.rotation.y). pitch up is positive.
// No three import: only ctx.camera is touched, so this file also runs in node.
import { ISLANDS, LANDS, RIDES, ISLETS, CLOUD_Y, clamp, lerp, smooth, edgeT, groundY, waterAt } from './layout.js';

const D2R = Math.PI / 180;
export const wrap = a => { a = (a + Math.PI) % (Math.PI * 2); return (a < 0 ? a + Math.PI * 2 : a) - Math.PI; };
export const dirOf = (yaw, pitch, o = {}) => { const c = Math.cos(pitch); o.x = -Math.sin(yaw) * c; o.y = Math.sin(pitch); o.z = -Math.cos(yaw) * c; return o; };

// ---------- solid world for the camera: a continuous floor (islands slope away steeply past the rim)
export function floorY(x, z) {
  let f = CLOUD_Y - 400;
  for (const I of LANDS) {
    const dx = x - I.c[0], dz = z - I.c[2], d = Math.hypot(dx, dz);
    if (d > I.R * 1.8) continue;
    const t = edgeT(I, x, z);
    let g;
    if (t <= 0.995) g = groundY(x, z);
    else { const k = 0.995 / t; g = groundY(I.c[0] + dx * k, I.c[2] + dz * k); if (g != null) g -= 3 * d * (1 - k); }
    if (g == null) continue;
    const w = t <= 0.995 ? waterAt(x, z) : null; if (w !== null && w > g) g = w;
    if (g > f) f = g;
  }
  for (const s of ISLETS) { const g = s.y - 3 * Math.max(0, Math.hypot(x - s.x, z - s.z) - s.r - 0.6); if (g > f) f = g; }
  return f;
}
export const CAM_CLEAR = 0.6;
// Smooth lift above the floor: exact when far, never closer than CAM_CLEAR, no kink.
export function clearY(x, y, z, m = CAM_CLEAR) {
  const e = 0.45;
  const f = Math.max(floorY(x, z), floorY(x + e, z), floorY(x - e, z), floorY(x, z + e), floorY(x, z - e));
  const d = y - f;
  return d >= 2 * m ? y : d <= 0 ? f + m : f + m + d * d / (4 * m);
}

// ---------- framing, by aspect. `wide` = Tweak fovWide, degrees added to every framed lens (the rig keeps it current)
let wide = 10;
export const setWide = v => { wide = Number.isFinite(v) ? clamp(v, -10, 30) : 10; };
export function framing(aspect) {
  const land = smooth(0.8, 1.3, aspect);
  const narrow = 1 - smooth(0.4, 0.72, aspect);
  return { fov: lerp(62, 48, land) + wide, dist: 3.4 + 1.3 * narrow, up: 0.9 + 0.1 * narrow, tilt: lerp(-4, -2.5, land), side: lerp(0.5, 0.46, land) };
}
export function aimPose(station, yaw, pitch, power, aspect, out = { pos: {} }) {
  const F = framing(aspect), st = ISLANDS[station].station;
  const fov = F.fov - 10 * power, th = Math.tan(fov * D2R / 2) * aspect;
  const k = Math.max(1, Math.tan(F.fov * D2R / 2) / Math.tan((F.fov - wide) * D2R / 2));
  const right = Math.min(1.35 * k, F.side * th * F.dist);        // keeps the archer in the left third at any aspect (the cap widens with the lens)
  const fx = -Math.sin(yaw), fz = -Math.cos(yaw);
  out.pos.x = st.x + fx * -F.dist - fz * right;
  out.pos.z = st.z + fz * -F.dist + fx * right;
  out.pos.y = st.y + 1.45 + F.up;
  out.yaw = yaw; out.pitch = F.tilt * D2R + pitch * 0.4; out.fov = fov; out.roll = 0;
  return out;
}

// ---------- weapon picker view: front three-quarter shot of the archer in the part of the screen the drawer leaves free.
// W,H are CSS px. Drawer: bottom PICK_DRAWER_H px, or a right side panel PICK_PANEL_W px wide when W > H * 1.15.
export const PICK_DRAWER_H = 280, PICK_PANEL_W = 380, PICK_FOV = 52;
export function pickPose(station, yaw, W, H, out = { pos: {} }) {
  const st = ISLANDS[station].station, t = Math.tan(PICK_FOV * D2R / 2), aspect = W / H;
  const land = W > H * 1.15;
  const freeW = land ? Math.max(0.35, (W - PICK_PANEL_W) / W) : 1;                 // share of the width left of the panel
  const top = land ? 0.05 : 0.025, bot = land ? 0.95 : clamp((H - PICK_DRAWER_H) / H + 0.02, 0.4, 0.75);
  const y0 = land ? 0.1 : 0.45, y1 = 2.38, eye = 1.5, HALF = 0.8;                  // box to show: legs up to the tip of an upright spear
  const ang = y => Math.atan((1 - 2 * y) * t), span = ang(top) - ang(bot);
  let lo = 1.2, hi = 14;                                                          // distance at which the box just fills the free height
  for (let i = 0; i < 30; i++) { const d = (lo + hi) / 2; if (Math.atan((y1 - eye) / d) + Math.atan((eye - y0) / d) > span) lo = d; else hi = d; }
  const d = Math.max(hi, HALF / (t * aspect * freeW));                            // and never narrower than archer + weapon
  const pitch = (Math.atan((y1 - eye) / d) - Math.atan((eye - y0) / d)) / 2 - (ang(top) + ang(bot)) / 2;
  const fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = -fz, rz = fx;
  const l = Math.hypot(2.75, 1.37), dx = (fx * 2.75 - rx * 1.37) / l, dz = (fz * 2.75 - rz * 1.37) / l;   // centre -> camera
  const side = (1 - freeW) * t * aspect * d;                                       // slide right so the archer sits left of the panel
  out.pos.x = st.x + rx * 0.32 + dx * d + dz * side;
  out.pos.z = st.z + rz * 0.32 + dz * d - dx * side;
  out.pos.y = st.y + eye;
  out.yaw = Math.atan2(dx, dz); out.pitch = pitch; out.fov = PICK_FOV; out.roll = 0;
  return out;
}
export const PICK_TIME = 0.5;

// ---------- ride path: centripetal-ish Catmull-Rom with an arc length table, plus a directed camera.
// The lens hangs on the arrow and looks where the show is, not where the arrow points: it follows, slides alongside, and at the
// end lets the arrow chase it home, so it lands already facing the aim view and no bend ever whips the picture round.
export function buildRide(to, start, dir) {
  const st = ISLANDS[to].station, fz = -Math.cos(st.yaw);
  const via = RIDES[to].via;
  const P = [[start.x - dir.x * 30, start.y - dir.y * 30, start.z - dir.z * 30], [start.x, start.y, start.z], ...via,
    [st.x, st.y + 1.6, st.z], [st.x, st.y + 1.2, st.z - fz * 12]];
  const n = P.length - 3, SUB = 24, T = [0]; let Q = [];
  const cr = (i, t, k) => {
    const a = P[i][k], b = P[i + 1][k], c = P[i + 2][k], d = P[i + 3][k];
    return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  };
  for (let i = 0; i < n; i++) for (let j = 0; j < SUB; j++) Q.push([cr(i, j / SUB, 0), cr(i, j / SUB, 1), cr(i, j / SUB, 2)]);
  Q.push(P[P.length - 2].slice());
  // even 2 m spacing, then relax the curve so every bend is a wide, camera friendly arc (ends stay put)
  const E = [Q[0]]; let left = 2;
  for (let i = 1; i < Q.length; i++) {
    let a = Q[i - 1], d = Math.hypot(Q[i][0] - a[0], Q[i][1] - a[1], Q[i][2] - a[2]), at0 = 0;
    while (d - at0 >= left) { at0 += left; const k = at0 / d; E.push([0, 1, 2].map(c => lerp(a[c], Q[i][c], k))); left = 2; }
    left -= d - at0;
  }
  const end = Q[Q.length - 1]; if (Math.hypot(...end.map((v, c) => v - E[E.length - 1][c])) < 1) E.pop(); E.push(end); Q = E;
  for (let it = 0; it < 70; it++) {
    const O = Q.map(q => q.slice());
    for (let i = 1; i < Q.length - 1; i++) { const m = 0.5 * Math.min(1, i / 6, (Q.length - 1 - i) / 6); for (let c = 0; c < 3; c++) Q[i][c] = lerp(O[i][c], (O[i - 1][c] + O[i + 1][c]) / 2, m); }
  }
  for (let i = 1; i < Q.length; i++) T.push(T[i - 1] + Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1], Q[i][2] - Q[i - 1][2]));
  const len = T[T.length - 1];
  const at = (s, o = {}) => {
    let i, t;
    if (s <= 0) { i = 0; t = s / T[1]; }
    else if (s >= len) { i = Q.length - 2; t = 1 + (s - len) / (T[i + 1] - T[i]); }
    else { let a = 0, b = T.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (T[m] <= s) a = m; else b = m; } i = a; t = (s - T[a]) / (T[a + 1] - T[a]); }
    o.x = lerp(Q[i][0], Q[i + 1][0], t); o.y = lerp(Q[i][1], Q[i + 1][1], t); o.z = lerp(Q[i][2], Q[i + 1][2], t);
    return o;
  };
  const a = {}, b = {};
  const tan = (s, o = {}) => {                                    // wide central difference: silky tangent
    at(s - 2.5, a); at(s + 2.5, b);
    const x = b.x - a.x, y = b.y - a.y, z = b.z - a.z, l = Math.hypot(x, y, z) || 1;
    o.x = x / l; o.y = y / l; o.z = z / l; return o;
  };
  const VK = RIDES[to].view, N0 = VK.length - 1;
  const view = (s, o = {}) => {                                   // cubic through the keys: yaw and pitch in radians
    const k = clamp(s / len, 0, 1); let i = 0; while (i < N0 - 1 && VK[i + 1][0] < k) i++;
    const A = VK[Math.max(0, i - 1)], B = VK[i], C = VK[i + 1], E = VK[Math.min(N0, i + 2)], h = C[0] - B[0], t = (k - B[0]) / h, t2 = t * t, t3 = t2 * t;
    const v = c => { const m0 = i ? (C[c] - A[c]) / (C[0] - A[0]) : 0, m1 = i < N0 - 1 ? (E[c] - B[c]) / (E[0] - B[0]) : 0; return ((2 * t3 - 3 * t2 + 1) * B[c] + (t3 - 2 * t2 + t) * h * m0 + (3 * t2 - 2 * t3) * C[c] + (t3 - t2) * h * m1) * D2R; };
    o.yaw = v(1); o.pitch = v(2); return o;
  };
  // Pace: slow out, slow in, and brake in the bends like a real flyer, so the view never whips round.
  const N = 240, ds = len / N, c0 = {}, c1 = {}; let inv = [];
  for (let i = 0; i < N; i++) {
    const m = (i + 0.5) * ds; view(m - 3, c0); view(m + 3, c1);
    const bend = Math.abs(c1.yaw - c0.yaw) / 6;
    const k = m / len, v = Math.min(1, 0.32 + k * 4, 0.3 + (1 - k) * 4);
    inv.push(Math.max(1 / v, bend / 0.019));
  }
  for (let it = 0; it < 24; it++) inv = inv.map((v, i) => (inv[Math.max(0, i - 1)] + 2 * v + inv[Math.min(N - 1, i + 1)]) / 4);
  const C = [0]; for (const v of inv) C.push(C[C.length - 1] + v);
  const sAt = u => { const q = clamp(u, 0, 1) * C[N]; let a = 0, b = N; while (b - a > 1) { const m = (a + b) >> 1; if (C[m] <= q) a = m; else b = m; } return (a + (q - C[a]) / (C[a + 1] - C[a])) * ds; };
  return { to, len, at, tan, sAt, view };          // sAt(u 0..1) -> metres along the path
}

// ---------- rig
export function createCamera(ctx) {
  const cam = ctx.camera;
  const tw = (k, d) => { const v = ctx.tw?.(k); return Number.isFinite(v) ? v : d; };
  const lens = () => setWide(ctx.tw?.('fovWide'));
  lens();
  let mode = 'menu', data = {}, fresh = true, first = true, t = 0, w = 8, lastRt = null;
  const cur = { x: 0, y: 40, z: 100, yaw: 0, pitch: 0, roll: 0, fov: 55 };           // clean pose, no shake
  const vel = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 };
  const KEYS = ['x', 'y', 'z', 'yaw', 'pitch', 'roll'];
  const off = {}, offV = {};
  for (const k of KEYS) { off[k] = 0; offV[k] = 0; }
  const D = { pos: { x: 0, y: 0, z: 0 }, look: { x: 0, y: 0, z: 0 }, useLook: false, yaw: 0, pitch: 0, roll: 0, fov: 55 };
  const A = { pos: {} }, v1 = {}, v2 = {}, v3 = {}, v3a = {};
  let trauma = 0, swing = 0, bank = 0, cPitch = 0, side = 1, shPhase = 0;
  let move = null;                                                                 // timed orbit between aim and pick
  let homing = false, far = 1;                                                              // on the way back from a grab scene: keep out of trees like in every other shot
  let punch = 1;                                                                   // seconds since a hatch birth: a short push in

  const aspect = () => (cam.aspect > 0.05 ? cam.aspect : 1);
  const play = () => ctx.api?.play;
  const aimNow = () => play()?.aim || { yaw: ISLANDS[ctx.station || 0].station.yaw, pitch: 0, power: 0 };

  function losClear(p, q) {
    let m = 99;
    for (let i = 0; i <= 8; i++) { const k = i / 8 * 0.88; const o = { x: lerp(p.x, q.x, k), y: lerp(p.y, q.y, k), z: lerp(p.z, q.z, k) }; m = Math.min(m, o.y - floorY(o.x, o.z), (crowns(null, o) - 0.95) * 4); }
    return m;
  }
  // Hatch birth: frame a ball of radius r. In the air, stay above the cloud tops (CLOUD_Y + 28) and look down on it.
  function birthAt(o, s, tt) {
    const P = data.pos, n = data.normal, asp = aspect(), F = framing(asp), r = data.r || 1.2;
    const half = Math.tan(F.fov * D2R / 2) * Math.min(1, asp);
    const e = 1 - Math.exp(-tt * 1.5);
    const ang = Math.atan2(n.x, n.z) + s * lerp(0.42, 0.8, e);
    const R = clamp(r / (0.55 * half), 5.5, 44) * lerp(1, 1.08, e), el = data.big ? 0.2 : 0.36;
    const flat = data.air ? Math.max(28, R) : Math.cos(el) * R;
    o.x = P.x + Math.sin(ang) * flat; o.z = P.z + Math.cos(ang) * flat;
    o.y = data.air ? Math.max(P.y, CLOUD_Y + 22) + 18 : P.y + Math.sin(el) * R;
    return o;
  }
  function impactAt(o, s, tt) {
    if (data.kind === 'birth') return birthAt(o, s, tt);
    const P = data.pos, n = data.normal, asp = aspect(), F = framing(asp);
    const half = Math.tan(F.fov * D2R / 2) * Math.min(1, asp);
    const small = data.kind !== 'target' && data.kind !== 'beacon';
    const R = clamp((data.r || 1.2) / (0.40 * half), 4.5, data.big ? 19 : 13) * (small ? 1.1 : 1); // a 10 m animal needs more room on a tall screen
    const e = 1 - Math.exp(-tt * 1.5);
    const ang = Math.atan2(n.x, n.z) + s * lerp(0.42, 0.95, e);
    const el = small ? 0.42 : lerp(0.12, 0.27, e), RR = R * lerp(1, 1.12, e);
    o.x = P.x + Math.sin(ang) * Math.cos(el) * RR; o.z = P.z + Math.cos(ang) * Math.cos(el) * RR; o.y = P.y + Math.sin(el) * RR;
    return o;
  }

  const MODES = {
    menu() {
      const asp = aspect(), F = framing(asp), th = Math.tan(F.fov * D2R / 2) * asp;
      const R = clamp(88 / th, 175, 320), az = ctx.reduced ? 0.42 : 0.30 + 0.62 * Math.sin(t * 0.07 + 0.2);
      D.pos.x = 6 + Math.sin(az) * R; D.pos.z = -80 + Math.cos(az) * R; D.pos.y = 8 + R * 0.2 + (ctx.reduced ? 0 : 5 * Math.sin(t * 0.05));
      D.look.x = 6; D.look.y = -6; D.look.z = -100; D.useLook = true; D.roll = 0; D.fov = F.fov;
    },
    aim() {
      const a = aimNow();
      aimPose(ctx.station || 0, a.yaw, a.pitch, a.power, aspect(), A);
      Object.assign(D.pos, A.pos); D.useLook = false; D.yaw = A.yaw; D.pitch = A.pitch; D.roll = 0; D.fov = A.fov;
    },
    flight(rdt) {
      const ar = play()?.arrow; if (!ar) return MODES.aim();
      const F = framing(aspect()), v = ar.vel, h = Math.hypot(v.x, v.z), slow = !!play()?.slow;
      swing += ((slow ? 1 : 0) - swing) * (1 - Math.exp(-rdt * 2.6));
      const yaw = Math.atan2(-v.x, -v.z), pit = Math.atan2(v.y, h || 1e-6);
      const pTo = clamp(pit, -0.9, 0.7) * 0.62;                       // softened pitch keeps the horizon in frame
      cPitch = fresh ? pTo : lerp(cPitch, pTo, 1 - Math.exp(-rdt * 9));
      const dist = lerp(4.0, 3.6, swing), fovS = F.fov - 9;                       // slow motion: arrow on one side, its target on the other
      const a = yaw + side * Math.min(0.55, 1.05 * Math.atan(Math.tan(fovS * D2R / 2) * aspect())) * swing;
      dirOf(a, cPitch, v1);
      D.pos.x = ar.pos.x - v1.x * dist; D.pos.y = ar.pos.y - v1.y * dist + lerp(1.05, 0.62, swing); D.pos.z = ar.pos.z - v1.z * dist;
      dirOf(yaw, pit, v2);
      const la = lerp(15, dist, swing);
      D.look.x = ar.pos.x + v2.x * la; D.look.y = ar.pos.y + v2.y * la * 0.8 + 0.35; D.look.z = ar.pos.z + v2.z * la; D.useLook = true;
      D.pos.y = Math.max(D.pos.y, CLOUD_Y + 38);                                // the arrow may dive into the clouds, the lens does not
      const bTo = ctx.reduced ? 0 : side * 0.05 * swing;
      bank += (bTo - bank) * (1 - Math.exp(-rdt * 3)); D.roll = bank;
      D.fov = F.fov + lerp(8, -9, swing);
      const f = ctx.reduced ? 0 : clamp(tw('followCam', 1), 0, 1);      // admin default: reduced motion keeps the camera at the archer
      if (f < 1) {
        const a0 = aimNow(); aimPose(ctx.station || 0, a0.yaw, a0.pitch, 0, aspect(), A);
        for (const k of ['x', 'y', 'z']) { D.pos[k] = lerp(A.pos[k], D.pos[k], f); D.look[k] = lerp(ar.pos[k], D.look[k], f); }
        D.fov = lerp(A.fov - 8, D.fov, f); D.roll *= f;
      }
    },
    impact() {
      if (!data.pos) return MODES.aim();
      const F = framing(aspect());
      impactAt(D.pos, side, ctx.reduced ? 0.6 : t);
      D.look.x = data.pos.x; D.look.z = data.pos.z; D.look.y = data.pos.y + (data.kind === 'target' ? 0.15 : 0.5);
      D.useLook = true; D.roll = 0; D.fov = F.fov - 4;
      if (data.kind === 'birth') D.look.y = data.air ? Math.max(data.pos.y, CLOUD_Y + 22) : data.pos.y + 0.45 * (data.r || 1.2);
      if (data.kind === 'cloud') { // stay in clear air, look down on the puff and out to the horizon
        const x = D.pos.x - data.pos.x, z = D.pos.z - data.pos.z, k = 34 / (Math.hypot(x, z) || 1);
        D.pos.x = data.pos.x + x * k; D.pos.z = data.pos.z + z * k; D.pos.y = CLOUD_Y + 42; D.look.y = CLOUD_Y + 30;
      }
      if (ctx.reduced) { MODES.aim(); D.fov -= 6; }
    },
    pick() {
      const asp = aspect(), H = globalThis.innerHeight || 638, W = globalThis.innerHeight ? globalThis.innerWidth : asp * H;
      pickPose(ctx.station || 0, aimNow().yaw, W, H, A);
      Object.assign(D.pos, A.pos); D.useLook = false; D.yaw = A.yaw; D.pitch = A.pitch; D.roll = 0; D.fov = A.fov;
    },
    ride(rdt) {
      const r = play()?.ride; if (!r?.path) return MODES.aim();
      const F = framing(aspect()), s = r.s, u = r.u;
      r.path.at(s, v1); r.path.view(s, v2);                                       // hang on the arrow, look where the show is
      const dist = lerp(6.2, 5.2, smooth(0.4, 0.8, aspect())) * smooth(-0.05, 0.12, u) + 2 * (1 - smooth(0, 0.12, u));
      dirOf(v2.yaw, v2.pitch, v3a);
      for (const c of ['x', 'y', 'z']) { D.pos[c] = v1[c] - v3a[c] * dist; D.look[c] = v1[c] + v3a[c] * 3; }
      D.pos.y += 0.9; D.look.y += 1.0; D.useLook = true;
      r.path.view(s - 5, v1); const turn = clamp((v2.yaw - v1.yaw) * 1.1, -0.3, 0.3);   // lean into the swing
      bank += (turn - bank) * (1 - Math.exp(-rdt * 3));
      D.roll = bank; D.fov = F.fov + 9 * Math.sin(Math.PI * clamp(u, 0, 1));
      const k = smooth(r.path.len - 30, r.path.len, s);
      if (k > 0) {                                                             // land softly in the exact aim pose
        const st = ISLANDS[r.to].station; aimPose(r.to, st.yaw, aimNow().pitch, 0, aspect(), A);
        const yl = Math.atan2(-(D.look.x - D.pos.x), -(D.look.z - D.pos.z)), pl = Math.atan2(D.look.y - D.pos.y, Math.hypot(D.look.x - D.pos.x, D.look.z - D.pos.z));
        D.yaw = yl + wrap(A.yaw - yl) * k; D.pitch = lerp(pl, A.pitch, k); D.useLook = false;
        for (const c of ['x', 'y', 'z']) D.pos[c] = lerp(D.pos[c], A.pos[c], k);
        D.roll *= 1 - k; D.fov = lerp(D.fov, A.fov, k);
      }
    },
  };
  // The sky grab scene (src/fight/scene.js) works out its own soft path; this only shows it.
  MODES.grab = () => {
    const c = ctx.api?.fight?.scene?.cam; if (!c) return MODES.aim();
    for (const k of ['x', 'y', 'z']) { D.pos[k] = c.pos[k]; D.look[k] = c.look[k]; }
    D.useLook = true; D.roll = 0; D.fov = c.fov;
  };
  // return from impact is a pull-back, long trips ease slower
  const OMEGA = { menu: 2.2, aim: 6.5, flight: 8.5, impact: 6, ride: 3.2, pick: 6.5, grab: 6 };

  // Soft bodies the lens must not enter: tree crowns (flora.trees {x,y,z,s,kind}) and dinosaurs. The push is low-passed,
  // so racing past a crown is a nudge, never a pop, while a resting camera always ends up outside.
  const CROWN = [[6.9, 4.7, 2.3], [5.0, 3.8, 3.4], [6.0, 1.6, 5.6]];             // centre height, radius, half height per kind
  const push = { x: 0, y: 0, z: 0 };
  function shove(o, p, cx, cy, cz, R, H) {
    const x = p.x - cx, y = p.y - cy, z = p.z - cz; if (Math.abs(x) > R * 1.4 || Math.abs(z) > R * 1.4 || Math.abs(y) > H * 1.4) return 9;
    const l = Math.hypot(x / R, y / H, z / R);
    if (o && l < 1.4) { const k = (1 + l * 0.4 / 1.4) / Math.max(l, 0.15) - 1; o.x += x * k; o.y += y * k + (l < 0.3 ? H * (1 - l / 0.3) : 0); o.z += z * k; }
    return l;
  }
  function crowns(o, p) {
    let m = 9; const T = ctx.api?.flora?.trees;
    if (Array.isArray(T)) for (const q of T) { const c = CROWN[q.kind] || CROWN[1], k = q.s || 1; m = Math.min(m, shove(o, p, q.x, q.y + c[0] * k, q.z, c[1] * k, c[2] * k)); }
    return m;
  }
  function avoid(p, rdt, cut) {
    const o = { x: 0, y: 0, z: 0 };
    crowns(o, p);
    const list = ctx.api?.dinos?.positions?.();
    if (Array.isArray(list)) for (const d of list) if (d?.pos) { const R = (d.r || 1) * 0.8 + 0.9; shove(o, p, d.pos.x, d.pos.y, d.pos.z, R, R); }
    const hatched = ctx.mode === 'hatch' ? ctx.api?.hatch?.crowd?.items : null;
    if (hatched) for (const d of hatched) if (d.shown && !d.dying) { const R = (d.r || 1) * 0.8 + 0.9; shove(o, p, d.x, d.air ? d.y : d.y + (d.h || 0) / 2, d.z, R, R); }
    const k = cut ? 1 : 1 - Math.exp(-rdt * 7);
    for (const c of ['x', 'y', 'z']) { push[c] += (o[c] - push[c]) * k; p[c] += push[c]; }
  }

  // Orbit round the archer (never a straight line through them): angle, radius and height about the station are blended,
  // and the yaw is blended relative to "facing the archer", so they stay in the picture all the way.
  function orbit(rdt) {
    move.t += rdt;
    const k = smooth(0, 1, move.t / PICK_TIME), st = ISLANDS[ctx.station || 0].station, yaw = aimNow().yaw;
    const fx = -Math.sin(yaw), fz = -Math.cos(yaw);
    const cyl = q => {
      const x = q.x - st.x, z = q.z - st.z, a = Math.atan2(z * fx - x * fz, x * fx + z * fz);
      return { a: a < 0 ? a + Math.PI * 2 : a, r: Math.hypot(x, z), rel: wrap(q.yaw - Math.atan2(x, z)) };
    };
    const a = cyl(move.from), b = cyl({ x: D.pos.x, z: D.pos.z, yaw: D.yaw });
    const th = lerp(a.a, b.a, k), r = lerp(a.r, b.r, k), c = Math.cos(th) * r, s = Math.sin(th) * r;
    const x = st.x + fx * c - fz * s, z = st.z + fz * c + fx * s;
    cur.yaw = wrap(Math.atan2(x - st.x, z - st.z) + lerp(a.rel, b.rel, k));
    cur.x = x; cur.z = z; cur.y = clearY(x, lerp(move.from.y, D.pos.y, k), z);
    cur.pitch = lerp(move.from.pitch, D.pitch, k); cur.roll = lerp(move.from.roll, D.roll, k); cur.fov = lerp(move.from.fov, D.fov, k);
    for (const c2 in vel) vel[c2] = 0;
    for (const c2 of KEYS) off[c2] = offV[c2] = 0;
    push.x = push.y = push.z = 0; fresh = false; first = false;
    if (move.t >= PICK_TIME) move = null;
  }

  function update(dt) {
    const rt = ctx.rt;
    let rdt = lastRt != null && Number.isFinite(rt) ? rt - lastRt : NaN;
    if (!(rdt > 0)) rdt = dt / Math.max(0.05, ctx.timeScale || 1);
    lastRt = Number.isFinite(rt) ? rt : lastRt;
    rdt = clamp(rdt, 1e-4, 0.05); t += rdt;
    lens();

    (MODES[mode] || MODES.aim)(rdt);
    if (move) orbit(rdt); else rig(rdt);
    present(rt, rdt);
  }
  function rig(rdt) {
    const p = v3, dec = Math.exp(-w * rdt);
    const cut = fresh && (first || data.cut);
    if (fresh) {                                                               // capture old pose as a decaying offset
      const bv = data.baseVel;
      for (const c of ['x', 'y', 'z']) {
        off[c] = cut ? 0 : cur[c] - D.pos[c];
        offV[c] = cut ? 0 : clamp(vel[c], -28, 28) - (bv ? bv[c] : 0);
      }
    } else for (const c of ['x', 'y', 'z']) decay(c, rdt, dec);
    for (const c of ['x', 'y', 'z']) p[c] = D.pos[c] + off[c];
    if (homing) {                                                              // a long way home goes in a low arc, over hills and crowns
      const l = Math.hypot(off.x, off.y, off.z); if (fresh) far = l;
      if (l < 1.5) homing = false; else p.y += 4 * clamp(l / far, 0, 1) * (1 - clamp(l / far, 0, 1)) * Math.min(14, 0.15 * far);
    }
    if ((mode !== 'aim' && mode !== 'menu' && mode !== 'pick') || homing) avoid(p, rdt, cut);
    else for (const c of ['x', 'y', 'z']) { push[c] *= cut ? 0 : Math.exp(-rdt * 7); p[c] += push[c]; }
    p.y = clearY(p.x, p.y, p.z);

    let yaw = D.yaw, pitch = D.pitch;
    if (D.useLook) { const x = D.look.x - p.x, y = D.look.y - p.y, z = D.look.z - p.z; yaw = Math.atan2(-x, -z); pitch = clamp(Math.atan2(y, Math.hypot(x, z)), -1.35, 1.35); }
    if (fresh) {
      off.yaw = cut ? 0 : wrap(cur.yaw - yaw); off.pitch = cut ? 0 : cur.pitch - pitch; off.roll = cut ? 0 : cur.roll - D.roll;
      offV.yaw = cut ? 0 : clamp(vel.yaw, -1.5, 1.5); offV.pitch = cut ? 0 : clamp(vel.pitch, -1.5, 1.5); offV.roll = 0;
      fresh = false;
    } else for (const c of ['yaw', 'pitch', 'roll']) decay(c, rdt, dec);
    yaw += off.yaw; pitch += off.pitch;

    if (!cut) { for (const c of ['x', 'y', 'z']) vel[c] = (p[c] - cur[c]) / rdt; vel.yaw = wrap(yaw - cur.yaw) / rdt; vel.pitch = (pitch - cur.pitch) / rdt; }
    else for (const c in vel) vel[c] = 0;
    cur.x = p.x; cur.y = p.y; cur.z = p.z; cur.yaw = wrap(yaw); cur.pitch = pitch; cur.roll = D.roll + off.roll;
    cur.fov = cut ? D.fov : lerp(cur.fov, D.fov, 1 - Math.exp(-rdt * (homing ? 3 : mode === 'aim' ? 14 : 5)));
    first = false;
  }
  function present(rt, rdt) {
    // handheld life + impact shake: rotation only, so the near plane never moves into anything
    let sy = 0, sp = 0, sr = 0;
    if (!ctx.reduced) {
      const q = Number.isFinite(rt) ? rt : t, hold = mode === 'aim' ? 1 - 0.6 * (aimNow().power || 0) : 1;   // steadier at full draw
      const amp = 0.0032 * hold;
      sy = amp * (Math.sin(q * 0.83) + 0.5 * Math.sin(q * 1.91 + 1.3)); sp = amp * 0.8 * (Math.sin(q * 1.07 + 2) + 0.45 * Math.sin(q * 2.3)); sr = amp * 0.7 * Math.sin(q * 0.61 + 4);
      if (trauma > 0.001) {
        shPhase += rdt; const k = trauma * trauma * 0.055 * tw('shake', 1.9), s = shPhase * 38;
        sy += k * (Math.sin(s) + 0.6 * Math.sin(s * 1.73 + 1)); sp += k * (Math.sin(s * 1.21 + 2) + 0.6 * Math.sin(s * 2.1)); sr += k * 0.8 * Math.sin(s * 0.87 + 3);
      }
    }
    trauma = Math.max(0, trauma - rdt * 1.7);
    cam.position.set(cur.x, cur.y, cur.z);
    cam.rotation.set(cur.pitch + sp, cur.yaw + sy, cur.roll + sr, 'YXZ');
    let fov = cur.fov;
    if (punch < 0.8) { punch += rdt; if (punch < 0.8 && !ctx.reduced) fov -= 4 * Math.sin(Math.PI * punch / 0.8); }
    if (Math.abs(cam.fov - fov) > 0.002) { cam.fov = fov; cam.updateProjectionMatrix?.(); }
    cam.updateMatrixWorld?.();
  }
  function decay(c, h, dec) { const x = off[c], v = offV[c], q = v + w * x; off[c] = (x + q * h) * dec; offV[c] = (v - w * q * h) * dec; }

  const shake = a => { trauma = Math.min(1, trauma + a); };
  const dist = p => (p ? Math.hypot(p.x - cur.x, p.y - cur.y, p.z - cur.z) : 99);
  ctx.bus?.on?.('hit', e => shake(e?.bull ? 0.75 : 0.45));
  ctx.bus?.on?.('beacon', () => shake(0.5));
  ctx.bus?.on?.('hatchborn', () => { punch = 0; });
  ctx.bus?.on?.('hatchgrow', () => { punch = 0; });
  ctx.bus?.on?.('release', e => shake(0.12 + 0.2 * (e?.power || 0)));
  ctx.bus?.on?.('miss', e => { if (e?.surface !== 'cloud') shake(0.22); });
  // only the scene itself shakes: a clash in the grass never moves the aim
  const jolt = (k, e) => { if (mode === 'grab') shake(k * clamp(1 - dist(e?.pos) / 90, 0, 1)); };
  ctx.bus?.on?.('grab', e => jolt(0.3 + 0.35 * (e?.big || 0), e));
  ctx.bus?.on?.('wingbeat', e => jolt(0.16 * (e?.big || 0), e));
  ctx.bus?.on?.('cloudpoof', e => jolt(0.3, e));
  ctx.bus?.on?.('step', e => { if (e?.big) shake(0.2 * clamp(1 - dist(e.pos) / 45, 0, 1)); });
  ctx.bus?.on?.('roar', e => { if (e?.big) shake(0.35 * clamp(1 - dist(e?.pos) / 160, 0, 1)); });

  return {
    get mode() { return mode; },
    pose: cur,
    // modes: menu | aim | pick | flight {baseVel} | impact {pos, normal, r, kind} | ride | grab. data.cut = hard cut
    set(m, d = {}) {
      if (!MODES[m]) m = 'aim';
      lens();
      const from = mode; mode = m; data = d; fresh = true; t = 0; w = d.omega || (m === 'impact' && d.big ? 11 : OMEGA[m]); // a big one is back in the picture while it still flashes
      move = null; homing = m === 'aim' && from === 'grab' && !d.cut;
      if (homing && !d.omega) w = 3;                                          // glides home
      if ((m === 'pick' && from === 'aim') || (m === 'aim' && from === 'pick')) {
        const st = ISLANDS[ctx.station || 0].station;
        if (ctx.reduced) data = { ...d, cut: true };                             // reduced motion: straight cut
        else if (!d.cut && !first && Math.hypot(cur.x - st.x, cur.z - st.z) < 15) move = { t: 0, from: { ...cur } };
      }
      if (m === 'aim' && from === 'menu') w = 2.8;                            // slow swoop down to the archer
      if (m === 'aim' && from === 'ride') w = 9;
      if (m === 'flight') {
        swing = 0; bank = 0;
        // swing to the open side when slow motion starts
        const v = play()?.arrow?.vel; if (v) side = v.x > 0 ? -1 : 1;
      }
      if (m === 'ride') bank = cur.roll;
      if (m === 'impact' && d.pos) {
        if (!d.normal) d.normal = { x: 0, y: 0, z: 1 };
        // take the side the camera already is on, unless a hill hides the target from there
        const cx = cur.x - d.pos.x, cz = cur.z - d.pos.z, s0 = (d.normal.z * cx - d.normal.x * cz) >= 0 ? 1 : -1;
        impactAt(v1, s0, 0.8); const c0 = losClear(v1, d.pos); impactAt(v2, -s0, 0.8); const c1 = losClear(v2, d.pos);
        side = c0 > 0.4 || c0 >= c1 ? s0 : -s0;
      }
    },
    shake,
    sight: losClear,                                                               // clear air between two points in metres, below 0 = hidden by land or a crown
    update,
    setTier() {},
  };
}

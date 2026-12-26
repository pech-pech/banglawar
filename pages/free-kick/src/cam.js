// cam.js: all camera modes. Pose = eased blend from the last mode into the new mode's target, then a critically damped spring.
// solveAim() is pure math (no THREE, no allocation when `out` is passed) so it can be tested in Node.

const DEG = Math.PI / 180;
const HALF_W = 3.72, TOP = 2.5;            // goal frame incl. post radius
const KICK_H = 1.92, KICK_HW = 0.42;       // kicker box
export const KICKER_BEHIND = 2.75, KICKER_LEFT = 1.9; // where idle_ready in anim.js stands
const BALL_Y = -0.58;                      // wanted screen height of the ball (NDC); lower third is below -0.333
const EDGE = 0.9, TOPEDGE = 0.74;

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const smooth = x => { x = clamp(x, 0, 1); return x * x * x * (x * (x * 6 - 15) + 10); };

// scratch for the solver
const S = { dx: 0, dz: -1, px: 0, pz: 0, ph: 0, fx: 0, fz: -1, rx: 1, rz: 0, th: 0, tanH: 1, tanV: 1 };
const PR = { x: 0, y: 0 };
const GB = { l: 0, r: 0, b: 0, t: 0 }, KB = { l: 0, r: 0, b: 0, t: 0 };
let BX = 0, BZ = 0, KX = 0, KZ = 0;

function setYaw(a) {
  const c = Math.cos(a), s = Math.sin(a), rdx = -S.dz, rdz = S.dx;
  S.fx = S.dx * c + rdx * s; S.fz = S.dz * c + rdz * s;
  S.rx = -S.fz; S.rz = S.fx;
}
function proj(x, y, z) {
  const vx = x - S.px, vy = y - S.ph, vz = z - S.pz;
  const a = vx * S.fx + vz * S.fz, xc = vx * S.rx + vz * S.rz;
  const c = Math.cos(S.th), s = Math.sin(S.th);
  const zc = Math.max(0.15, a * c + vy * s);
  PR.x = xc / (zc * S.tanH); PR.y = (vy * c - a * s) / (zc * S.tanV);
}
function grow(B, x, y, z) { proj(x, y, z); if (PR.x < B.l) B.l = PR.x; if (PR.x > B.r) B.r = PR.x; if (PR.y < B.b) B.b = PR.y; if (PR.y > B.t) B.t = PR.y; }
function clearBox(B) { B.l = B.b = 1e9; B.r = B.t = -1e9; }
const elev = (x, y, z) => Math.atan2(y - S.ph, (x - S.px) * S.fx + (z - S.pz) * S.fz);

// yaw + pitch + lens for the current camera position. Returns the lens widening factor used.
function orient(tanH0, tanV0, tilt) {
  let showK = true;
  let m = 1, alpha;
  const gx = -S.px, gz = -S.pz, rdx = -S.dz, rdz = S.dx;
  alpha = Math.atan2(gx * rdx + gz * rdz, gx * S.dx + gz * S.dz); // goal centred
  for (let i = 0; i < 60; i++) {
    S.tanH = tanH0 * m; S.tanV = tanV0 * m;
    setYaw(alpha);
    const beta = elev(BX, 0.11, BZ);
    let lo = beta + Math.atan(0.42 * S.tanV), hi = beta + Math.atan(0.74 * S.tanV);
    const topA = Math.max(elev(-HALF_W, TOP, 0), elev(HALF_W, TOP, 0));
    lo = Math.max(lo, topA - Math.atan(TOPEDGE * S.tanV));
    const fit = lo <= hi;
    S.th = clamp(beta + Math.atan(-BALL_Y * S.tanV) + tilt, lo, fit ? hi : lo);
    clearBox(GB);
    grow(GB, -HALF_W, 0, 0); grow(GB, HALF_W, 0, 0); grow(GB, -HALF_W, TOP, 0); grow(GB, HALF_W, TOP, 0);
    proj(BX, 0.11, BZ);
    const l = Math.min(GB.l, PR.x - 0.04), r = Math.max(GB.r, PR.x + 0.04);
    const over = r - EDGE, under = -EDGE - l;
    if (fit && over <= 1e-3 && under <= 1e-3) {
      if (showK) { // spare room on the right goes to the kicker at the left edge
        showK = false;
        proj(KX, 1.2, KZ);
        const want = -0.8 - PR.x, room = EDGE - r;
        if (want > 0 && room > 0.01) { alpha -= Math.atan(Math.min(want, room) * S.tanH); continue; }
      }
      break;
    }
    if (!fit || (r - l) > 2 * EDGE) m *= 1.05;
    if (over > 0 && under <= 0) alpha += Math.atan(over * S.tanH);
    else if (under > 0 && over <= 0) alpha -= Math.atan(under * S.tanH);
    else if (over > 0 && under > 0) alpha += Math.atan((over - under) * 0.5 * S.tanH);
  }
  return m;
}
// > 0 when the kicker does not cover the goal (screen units)
function kickerGap() {
  clearBox(KB);
  for (let i = -1; i <= 1; i += 2) {
    const x = KX + S.rx * KICK_HW * i, z = KZ + S.rz * KICK_HW * i;
    grow(KB, x, 0, z); grow(KB, x, KICK_H, z);
  }
  return Math.max(GB.l - KB.r, KB.l - GB.r, GB.b - KB.t);
}

// p: { bx,bz, dist,height,side,fov (deg),tilt (deg), aspect, power?, kx?,kz? }
export function solveAim(p, out = { pos: [0, 0, 0], look: [0, 0, 0] }) {
  BX = p.bx; BZ = p.bz;
  const L = Math.hypot(BX, BZ) || 1;
  S.dx = -BX / L; S.dz = -BZ / L;
  const rdx = -S.dz, rdz = S.dx;
  KX = p.kx ?? BX - S.dx * KICKER_BEHIND - rdx * KICKER_LEFT;
  KZ = p.kz ?? BZ - S.dz * KICKER_BEHIND - rdz * KICKER_LEFT;
  const D = p.dist * (1 + 0.1 * (p.power || 0)), h = p.height;
  // camFov is the horizontal view in portrait; wide screens open it sideways by up to 1.4 (goal ~35% of width there)
  const tanF = Math.tan(clamp(p.fov, 20, 56) * DEG / 2), asp = p.aspect || 1;
  const tanH0 = tanF * (1 + 0.4 * smooth((asp - 0.8) / 0.7)), tanV0 = tanH0 / asp;
  const tilt = (p.tilt || 0) * DEG;
  // stand a little to the kicker's side, so ball, goal and the whole kicker share the frame
  const side = p.side - p.dist / 8.5 * (0.95 - 0.35 * smooth((asp - 0.8) / 0.7));
  S.px = BX - S.dx * D + rdx * side; S.pz = BZ - S.dz * D + rdz * side; S.ph = h;
  orient(tanH0, tanV0, tilt);
  let gap = kickerGap();
  if (gap < 0.08) {
    // lift the camera until it looks over the kicker's head (blended so sliders never snap)
    const ka = (KX - S.px) * S.dx + (KZ - S.pz) * S.dz + KICK_HW;
    const dg = -S.px * S.dx - S.pz * S.dz - HALF_W * Math.abs(S.dx); // nearest post, measured along the kick line
    const need = ka > 0 && dg > ka + 1 ? KICK_H * dg / (dg - ka) + 0.15 : KICK_H + 0.6;
    S.ph = h + (Math.max(h, need) - h) * (1 - smooth((gap - 0.01) / 0.07));
    orient(tanH0, tanV0, tilt);
    gap = kickerGap();
    for (let i = 0; i < 30 && gap < 0.006; i++) { S.ph += 0.12; orient(tanH0, tanV0, tilt); gap = kickerGap(); }
  }
  const c = Math.cos(S.th), s = Math.sin(S.th);
  out.pos[0] = S.px; out.pos[1] = S.ph; out.pos[2] = S.pz;
  out.look[0] = S.px + S.fx * c * 12; out.look[1] = S.ph + s * 12; out.look[2] = S.pz + S.fz * c * 12;
  out.fov = 2 * Math.atan(S.tanV) / DEG;
  out.gap = gap;
  return out;
}

function read3(v, out) {
  if (!v) return out;
  if (Array.isArray(v) || ArrayBuffer.isView(v)) { out[0] = v[0]; out[1] = v[1]; out[2] = v[2]; }
  else if (v.p) return read3(v.p, out);
  else if (v.position) return read3(v.position, out);
  else { out[0] = v.x; out[1] = v.y ?? out[1]; out[2] = v.z; }
  return out;
}

// exact critically damped step
function spring(x, v, i, target, w, dt) {
  const e = Math.exp(-w * dt), d = x[i] - target, k = (v[i] + w * d) * dt;
  v[i] = (v[i] - w * k) * e; x[i] = target + (d + k) * e;
}

export function createCam(eng, T) {
  const camera = eng.camera;
  const ball = [0, 0.11, 24], spot = [0, 0.11, 24], kicker = [NaN, 0, NaN], keeper = [0, 1, 0.6], focus = [0, 1, 24];
  // cur/vel: px py pz yaw pitch fov. The view is blended as angles, never as a look point, so it cannot flip or whip.
  const cur = [0, 6, 30, 0, 0, 50], vel = [0, 0, 0, 0, 0, 0], from = cur.slice(), want = cur.slice();
  const goal = [0, 6, 30, 0, 1, 0, 50]; // this frame's shot: position, look point, fov
  let lastYaw = 0, t0 = 0, orbiting = false; // t0: age at which the current blend began
  const aim = { pos: [0, 0, 0], look: [0, 0, 0], fov: 50, gap: 0 };
  const P = { bx: 0, bz: 24, dist: 7.5, height: 2.4, side: 0, fov: 52, tilt: 0, aspect: 1, power: 0, kx: undefined, kz: undefined };
  let mode = 'menu', age = 0, dur = 0, opts = {}, first = true, seed = 1, angles = [0, 1, 2], shot = -1;
  let shakeAmp = 0, shakeT = 0, scorer = null, keeperObj = null, hasKeeper = false, focused = false;

  const reduced = () => !!(typeof eng.reduced === 'function' ? eng.reduced() : eng.reduced);
  const set = (px, py, pz, lx, ly, lz, fov) => { goal[0] = px; goal[1] = py; goal[2] = pz; goal[3] = lx; goal[4] = ly; goal[5] = lz; goal[6] = fov; };
  // vertical fov for scripted shots, from the horizontal view wanted on a tall screen (wide screens open it by 1.4)
  const lens = h => {
    const a = camera.aspect || 1;
    return 2 * Math.atan(Math.tan(h * DEG / 2) * (1 + 0.4 * smooth((a - 0.8) / 0.7)) / a) / DEG;
  };
  // lens that keeps the goal at about 70% of a tall screen (45% of a wide one) from where the camera is now
  const goalLens = () => {
    const a = camera.aspect || 1, d = Math.max(4, Math.hypot(cur[0], cur[1] - 1.2, cur[2]));
    const t = a < 1 ? clamp(3.72 / d / 0.7, 0.2, 0.34) : clamp(3.72 / d / 0.45, 0.27, 0.55);
    return 2 * Math.atan(t / a) / DEG;
  };

  function solve(power) {
    P.bx = spot[0]; P.bz = spot[2]; P.dist = T.camDist ?? 7.5; P.height = T.camHeight ?? 2.4; P.side = T.camSide ?? 0;
    P.fov = T.camFov ?? 27; P.tilt = T.camTilt ?? 0; P.aspect = camera.aspect || 1; P.power = reduced() ? 0 : power;
    return solveAim(P, aim);
  }
  const fromAim = () => set(aim.pos[0], aim.pos[1], aim.pos[2], aim.look[0], aim.look[1], aim.look[2], aim.fov);

  function setFocus(dist, k) {
    if (!eng.post || !eng.post.setFocus) return;
    if (k > 0 || focused) eng.post.setFocus(dist, k);
    focused = k > 0;
  }

  function target(t, ctx) {
    const still = reduced();
    const L = Math.hypot(spot[0], spot[2]) || 1, dx = -spot[0] / L, dz = -spot[2] / L, rx = -dz, rz = dx;
    const side = ball[0] >= 0 ? 1 : -1;
    switch (mode) {
      case 'menu': {
        const a = still ? 0.35 : Math.sin(t * 0.07) * 0.75;
        set(Math.sin(a) * 27, 5.5 + (still ? 0 : Math.sin(t * 0.11) * 0.8), Math.cos(a) * 27, 0, 1.8, 2, lens(46));
        break;
      }
      case 'map': {
        const a = still ? 0 : Math.sin(t * 0.05) * 0.2;
        set(Math.sin(a) * 30, 34, 14 + Math.cos(a) * 30, 0, 0, 12, lens(52));
        break;
      }
      case 'intro': {
        solve(0); fromAim();
        if (still) break;
        const u = smooth(age / 2.2), v = 1 - u;
        const s0 = spot[0] >= 0 ? -1 : 1;
        // quadratic path: high corner of the ground, past the goal mouth, down to the aim pose
        const a = v * v, b = 2 * v * u, c = u * u;
        goal[0] = a * s0 * 12 + b * (s0 * 7 + spot[0] * 0.5) + c * aim.pos[0];
        goal[1] = a * 9 + b * 5.5 + c * aim.pos[1];
        goal[2] = a * 9 + b * (spot[2] * 0.75) + c * aim.pos[2];
        goal[3] = v * 0 + u * aim.look[0]; goal[4] = v * 1.4 + u * aim.look[1]; goal[5] = v * 0 + u * aim.look[2];
        goal[6] = v * lens(44) + u * aim.fov;
        break;
      }
      case 'aim': solve(ctx.power || 0); fromAim(); break;
      case 'strike': {
        solve(0); fromAim();
        if (still) break;
        const k = 0.07 * smooth(age / 1.2);
        goal[0] += (spot[0] - goal[0]) * k; goal[1] += (1.2 - goal[1]) * k * 0.6; goal[2] += (spot[2] - goal[2]) * k;
        goal[6] -= 2 * smooth(age);
        break;
      }
      case 'flight': {
        solve(0);
        if (still) { fromAim(); break; } // hold the aim frame: ball and goal are both in it
        // trail the ball, stop short of the goal so the keeper stays readable
        const along = Math.max(7.5, (ball[0] - spot[0]) * dx + (ball[2] - spot[2]) * dz > 0 ? Math.hypot(ball[0], ball[2]) + 6.5 : L + 6.5);
        const back = Math.min(along, L + (T.camDist ?? 7.5));
        const px = -dx * back + rx * (T.camSide ?? 0) * 0.5 + ball[0] * 0.25;
        const pz = -dz * back + rz * (T.camSide ?? 0) * 0.5;
        const near = smooth(1 - ball[2] / Math.max(1, spot[2]));
        set(px, clamp(1.7 + ball[1] * 0.35, 1.6, 4), pz,
          ball[0] * (1 - 0.3 * near), ball[1] * (1 - 0.3 * near) + 0.35, ball[2] - 1.5 * (1 - near),
          goalLens());
        break;
      }
      case 'result_goal': {
        const s = opts.side ?? (seed & 1 ? 1 : -1);
        if (still || (age < 2.4 && !opts.celebrate)) {
          const k = still ? 0 : smooth(age / 2.4);
          set(s * (7.2 - 0.9 * k), 3.3, -3.8 + 0.4 * k, ball[0] * 0.3, 1.1, 0.6, lens(36));
        } else {
          if (!orbiting) { orbiting = true; for (let i = 0; i < 6; i++) from[i] = cur[i]; t0 = age; dur = -1; } // ease over to the scorer
          const a = (age - 2.4) * 0.22 * s + s * 0.6;
          if (scorer) read3(scorer, focus);
          const fx = focus[0], fz = focus[2], fl = Math.hypot(fx, fz) || 1;
          // start on the goal side of the scorer (faces the celebration)
          const base = Math.atan2(-fx / fl, -fz / fl);
          set(fx + Math.sin(base + a) * 5.2, 1.7, fz + Math.cos(base + a) * 5.2, fx, 1.05, fz, lens(30));
        }
        break;
      }
      case 'result_save': {
        if (keeperObj) read3(keeperObj, keeper);
        const kx = hasKeeper ? keeper[0] : clamp(ball[0], -3, 3), s = kx >= 0 ? -1 : 1, k = still ? 0 : smooth(age / 4);
        set(kx + s * (4.2 - 0.8 * k), 1.7, 6.8 - k, kx * 0.7 + clamp(ball[0], -4, 4) * 0.3, 1.05, 0.5, lens(30));
        break;
      }
      case 'replay': {
        const p = ctx.progress;
        const i = Math.min(2, p != null ? Math.floor(clamp(p, 0, 0.999) * 3) : Math.floor(age / clamp((opts.duration || 5.7) / 3, 1.1, 4)));
        const fresh = i !== shot; shot = i;
        const s = seed & 2 ? 1 : -1, k = still ? 0 : clamp(age * 0.12, 0, 1);
        const mx = spot[0] * 0.5, mz = spot[2] * 0.5;
        switch (angles[i]) {
          case 0: set(mx + rx * s * 11, 1.3, mz + rz * s * 11, ball[0], ball[1], ball[2], lens(20)); break;       // side on
          case 1: set(s * 2.2, 5.3, -4.3, ball[0], ball[1], ball[2], lens(22)); break;                           // behind the net
          case 2: set(s * 5.6, 0.55, 1.6, ball[0], ball[1], ball[2], lens(28)); break;                           // low by the post
          case 3: set(spot[0] - dx * 3.4 + rx * s * 1.5, 0.6, spot[2] - dz * 3.4 + rz * s * 1.5, ball[0], ball[1] + 0.2, ball[2], lens(28)); break;
          default: set(mx + rx * s * 6 - dx * (k * 2), 7.5, mz + rz * s * 6 - dz * (k * 2), ball[0], ball[1], ball[2], lens(24)); // crane
        }
        setFocus(Math.hypot(ball[0] - cur[0], ball[1] - cur[1], ball[2] - cur[2]), 0.15 + 0.3 * smooth(age / 1.5));
        return fresh; // broadcast cut between replay angles
      }
    }
    return false;
  }

  function pickAngles() {
    let a = seed >>> 0 || 1;
    const pool = [0, 1, 2, 3, 4];
    for (let i = 0; i < 3; i++) {
      a = (Math.imul(a, 1664525) + 1013904223) >>> 0;
      angles[i] = pool.splice((a >>> 16) % pool.length, 1)[0];
    }
  }

  const api = {
    get mode() { return mode; },
    get done() { return mode !== 'intro' || age >= 2.2; },
    // { ball|spot: kick position, kicker, keeper, focus: celebrating player }  (arrays, {x,y,z} or objects with .position)
    setAnchors(a = {}) {
      const b = a.spot || a.ball;
      if (b) { read3(b, spot); spot[1] = 0.11; ball[0] = spot[0]; ball[1] = 0.11; ball[2] = spot[2]; read3(spot, focus); P.kx = P.kz = undefined; }
      if (a.kicker) {
        // a player group that starts ON the ball (root motion walks him back) is not where he is seen: keep the default
        read3(a.kicker, kicker);
        if (Math.hypot(kicker[0] - spot[0], kicker[2] - spot[2]) > 1) { P.kx = kicker[0]; P.kz = kicker[2]; } else P.kx = P.kz = undefined;
        scorer = a.kicker.position ? a.kicker : null; // followed live for the celebration orbit
      }
      if (a.keeper) { read3(a.keeper, keeper); keeperObj = a.keeper.position ? a.keeper : null; hasKeeper = true; } else if (a.keeper === null) { keeperObj = null; hasKeeper = false; }
      if (a.focus) read3(a.focus, focus);
    },
    to(m, o = {}) {
      if (m === mode && m !== 'replay' && m !== 'intro' && !o.cut) return api;
      opts = o; if (o.seed != null) seed = o.seed >>> 0;
      mode = m; age = 0; t0 = 0; orbiting = !!o.celebrate; shot = -1;
      for (let i = 0; i < 6; i++) from[i] = cur[i];
      if (m === 'replay') pickAngles();
      else setFocus(0, 0);
      // intro starts on its own path (a new scene); reduced motion always cuts
      const cut = o.cut || first || reduced() || m === 'intro' || m === 'replay'; // the ball jumps back for a replay, so does the camera
      dur = cut ? 0 : -1; // -1: length is chosen on the first frame, from the distance
      return api;
    },
    skip() { if (mode === 'intro') api.to('aim'); },
    shake(amp = 0.05, time = 0.35) { if (!reduced()) { shakeAmp = Math.min(0.09, amp * 0.3); shakeT = time; } },
    update(dt, t = 0, ctx = {}) {
      dt = clamp(dt || 0, 0, 0.1);
      if (ctx.ball) read3(ctx.ball, ball);
      if (ctx.keeper) read3(ctx.keeper, keeper);
      if (ctx.focus) read3(ctx.focus, focus);
      age += dt;
      const fresh = target(t, ctx);
      if (ctx.panel && mode.startsWith('result')) goal[4] -= camera.aspect < 1 ? 1.1 : 0.25; // the result panel covers the lower half: keep the subject above it
      const still = reduced();
      if (fresh && mode === 'replay' && age > 0.05) dur = 0;
      // tracking shots aim from where the camera really is, so a lagging body never loses the ball
      const track = !first && dur !== 0 && (mode === 'flight' || mode === 'replay');
      const ex = goal[3] - (track ? cur[0] : goal[0]), ey = goal[4] - (track ? cur[1] : goal[1]), ez = goal[5] - (track ? cur[2] : goal[2]);
      want[0] = goal[0]; want[1] = goal[1]; want[2] = goal[2]; want[5] = goal[6];
      want[3] = Math.atan2(ex, -ez); want[4] = Math.atan2(ey, Math.hypot(ex, ez));
      const ref = dur < 0 || age <= dt + 1e-9 ? from[3] : lastYaw; // keep the yaw unwrapped
      want[3] = ref + Math.atan2(Math.sin(want[3] - ref), Math.cos(want[3] - ref));
      lastYaw = want[3];
      if (dur < 0) {
        const move = Math.hypot(want[0] - from[0], want[1] - from[1], want[2] - from[2]), turn = Math.hypot(want[3] - from[3], want[4] - from[4]);
        dur = clamp(Math.max(move / 13, turn / 0.9), 0.55, 2.8);
      }
      const snap = first || (dur === 0 && (fresh || age <= dt + 1e-9));
      // reduced motion: a changed shot inside one mode (net view to scorer) is a cut too
      const jump = still && mode !== 'flight' && mode !== 'aim' && Math.hypot(want[0] - cur[0], want[1] - cur[1], want[2] - cur[2]) > 3;
      if (snap || jump) {
        for (let i = 0; i < 6; i++) { cur[i] = want[i]; vel[i] = 0; }
        first = false; dur = 0;
      } else {
        const u = dur > 0 ? smooth((age - t0) / dur) : 1;
        const wp = still ? 2.5 : mode === 'flight' ? 3.6 : mode === 'aim' ? 7 : mode === 'intro' ? 14 : 6;
        const wa = still ? 3 : mode === 'flight' ? 9 : mode === 'replay' ? 30 : wp;
        for (let i = 0; i < 6; i++) {
          let g = want[i];
          if (u < 1) g = from[i] + (g - from[i]) * u;
          spring(cur, vel, i, g, i === 3 || i === 4 ? wa : i === 5 ? 5 : wp, dt);
        }
        // long sweeps past the goal go over the bar, not through the net
        if (u < 1 && (from[2] > 0) !== (goal[2] > 0)) cur[1] = Math.max(cur[1], 3.1 * Math.exp(-cur[2] * cur[2] / 8));
      }
      if (mode === 'intro' && age >= 2.2) {
        const done = opts.onDone; opts = {};
        mode = 'aim'; age = 0; t0 = 0; dur = 0.0001;
        if (done) done();
      }
      let ox = 0, oy = 0;
      if (shakeT > 0) {
        shakeT -= dt;
        const k = shakeAmp * clamp(shakeT / 0.35, 0, 1);
        ox = Math.sin(t * 61) * k; oy = Math.sin(t * 47 + 1.7) * k * 0.7;
      }
      camera.position.set(cur[0] + ox, Math.max(0.35, cur[1] + oy), cur[2]);
      const cp = Math.cos(cur[4]);
      camera.lookAt(camera.position.x + Math.sin(cur[3]) * cp * 10, camera.position.y + Math.sin(cur[4]) * 10, camera.position.z - Math.cos(cur[3]) * cp * 10);
      if (Math.abs(camera.fov - cur[5]) > 0.01) { camera.fov = cur[5]; camera.updateProjectionMatrix(); }
    },
    dispose() { setFocus(0, 0); }
  };
  return api;
}

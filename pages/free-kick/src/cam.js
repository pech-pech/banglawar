// cam.js: all camera modes. Pose = eased blend from the last mode into the new mode's target, then a critically damped spring.
// solveAim() is pure math (no THREE, no allocation when `out` is passed) so it can be tested in Node.

const DEG = Math.PI / 180;
const HALF_W = 3.72, TOP = 2.5;            // goal frame incl. post radius
const KICK_H = 1.92, KICK_HW = 0.42;       // kicker box
export const KICKER_BEHIND = 2.75, KICKER_LEFT = 1.9; // where idle_ready in anim.js stands
const BALL_Y = -0.58;                      // wanted screen height of the ball (NDC); a tall bottom deck lifts it
const DECK_GAP = 34;                       // px between deck and ball
const EDGE = 0.9, TOPEDGE = 0.74;
const NET_VIEW = 1.2;                     // s behind the net after a goal, then the scorer (the replay starts at 2.6 s)

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const smooth = x => { x = clamp(x, 0, 1); return x * x * x * (x * (x * 6 - 15) + 10); };

// scratch for the solver
const S = { dx: 0, dz: -1, px: 0, pz: 0, ph: 0, fx: 0, fz: -1, rx: 1, rz: 0, th: 0, tanH: 1, tanV: 1 };
const PR = { x: 0, y: 0 };
const GB = { l: 0, r: 0, b: 0, t: 0 }, KB = { l: 0, r: 0, b: 0, t: 0 };
let BX = 0, BZ = 0, KX = 0, KZ = 0, BY = BALL_Y, FLOOR = 0.74; // BY: wanted ball height, -FLOOR: lowest allowed
let LIFT = 0.42;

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
    let lo = beta + Math.atan(LIFT * S.tanV), hi = beta + Math.atan(FLOOR * S.tanV);
    const topA = Math.max(elev(-HALF_W, TOP, 0), elev(HALF_W, TOP, 0));
    lo = Math.max(lo, topA - Math.atan(TOPEDGE * S.tanV));
    const fit = lo <= hi;
    S.th = clamp(beta + Math.atan(-BY * S.tanV) + tilt, lo, fit ? hi : lo);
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

// p: { bx,bz, dist,height,side,fov (deg),tilt (deg), aspect, power?, kx?,kz?, floor?: lowest ball height on screen (NDC, set by the deck),
//      push?: 0.. slow push-in, a share of the view }
export function solveAim(p, out = { pos: [0, 0, 0], look: [0, 0, 0] }) {
  BX = p.bx; BZ = p.bz;
  const deck = p.floor ?? -1;
  BY = clamp(deck, BALL_Y, 0.1); FLOOR = Math.min(0.74, deck > -1 ? -BY : 0.74); LIFT = Math.min(0.42, -BY - 0.16);
  if (deck <= BALL_Y && deck > -0.74) FLOOR = -deck;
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
  if (p.push > 0) {
    // narrow the view round the ball: it keeps its place, and the goal never leaves the frame
    proj(BX, 0.11, BZ);
    const by = PR.y, beta = elev(BX, 0.11, BZ);
    let k = 1 - Math.min(0.3, p.push);
    k = Math.max(k, Math.min(1, Math.max(-GB.l, GB.r, Math.abs(PR.x) + 0.03) / 0.95), Math.min(1, (GB.t - by) / (0.82 - by)));
    S.tanH *= k; S.tanV *= k;
    S.th = beta - Math.atan(by * S.tanV);
  }
  const c = Math.cos(S.th), s = Math.sin(S.th);
  out.pos[0] = S.px; out.pos[1] = S.ph; out.pos[2] = S.pz;
  out.look[0] = S.px + S.fx * c * 12; out.look[1] = S.ph + s * 12; out.look[2] = S.pz + S.fz * c * 12;
  out.fov = 2 * Math.atan(S.tanV) / DEG;
  out.gap = gap;
  return out;
}

// ---- framing a set of points: the flight and the low run-up shot ----
const PTS = new Float32Array(64 * 3);
let N = 0;
const FIT = { yaw: 0, pitch: 0, tanV: 1 };
function add(x, y, z) { if (N < 64) { PTS[N * 3] = x; PTS[N * 3 + 1] = y; PTS[N * 3 + 2] = z; N++; } }
function addGoal() { add(-HALF_W, 0, 0); add(HALF_W, 0, 0); add(-HALF_W, TOP, 0); add(HALF_W, TOP, 0); }
const MAN = 0.34; // half a wall player's width with elbows
function addWall(wall, rx, rz) {
  if (wall) for (let i = 0; i < wall.length && i < 8; i++) {
    const q = wall[i], y1 = (q.jumpY || 0) + (q.h || 1.85) + 0.05;
    add(q.x - rx * MAN, 0, q.z - rz * MAN); add(q.x + rx * MAN, 0, q.z + rz * MAN);
    add(q.x - rx * MAN, y1, q.z - rz * MAN); add(q.x + rx * MAN, y1, q.z + rz * MAN);
  }
}
function pose(pos, yaw, pitch) {
  S.px = pos[0]; S.ph = pos[1]; S.pz = pos[2]; S.fx = Math.sin(yaw); S.fz = -Math.cos(yaw); S.rx = -S.fz; S.rz = S.fx;
  S.th = pitch; S.tanH = S.tanV = 1;
}
// Smallest lens (at least minV) and the angles that hold every point: |x| <= edge, -bot <= y <= top, the goal near `high`.
function fitPoints(pos, base, asp, minV, edge, top, bot, high) {
  pose(pos, base, 0);
  let l = 9, r = -9;
  for (let i = 0; i < N; i++) {
    const vx = PTS[i * 3] - S.px, vz = PTS[i * 3 + 2] - S.pz, a = Math.atan2(vx * S.rx + vz * S.rz, Math.max(0.5, vx * S.fx + vz * S.fz));
    if (a < l) l = a; if (a > r) r = a;
  }
  FIT.yaw = base + (l + r) / 2;
  pose(pos, FIT.yaw, FIT.pitch);
  let e0 = 9, e1 = -9;
  for (let i = 0; i < N; i++) { const e = elev(PTS[i * 3], PTS[i * 3 + 1], PTS[i * 3 + 2]); if (e < e0) e0 = e; if (e > e1) e1 = e; }
  const goalE = elev(0, 1.2, 0);
  for (let pass = 0; pass < 3; pass++) {
    let x = 0;
    for (let i = 0; i < N; i++) { proj(PTS[i * 3], PTS[i * 3 + 1], PTS[i * 3 + 2]); x = Math.max(x, Math.abs(PR.x)); }
    let tv = Math.max(minV, x / edge / asp);
    if (Math.atan(top * tv) + Math.atan(bot * tv) < e1 - e0) {
      let a = tv, b = 3;
      for (let i = 0; i < 18; i++) { const m = (a + b) / 2; if (Math.atan(top * m) + Math.atan(bot * m) < e1 - e0) a = m; else b = m; }
      tv = b;
    }
    const lo = e1 - Math.atan(top * tv), hi = e0 + Math.atan(bot * tv);
    S.th = clamp(goalE - Math.atan(high * tv), lo, Math.max(lo, hi));
    FIT.tanV = tv;
  }
  FIT.pitch = S.th;
  return FIT;
}
// The lens the present pose needs to hold every point.
function lensFor(pos, yaw, pitch, asp, edge, top, bot) {
  pose(pos, yaw, pitch);
  let t = 0;
  for (let i = 0; i < N; i++) { proj(PTS[i * 3], PTS[i * 3 + 1], PTS[i * 3 + 2]); t = Math.max(t, Math.abs(PR.x) / edge / asp, PR.y > 0 ? PR.y / top : -PR.y / bot); }
  return Math.min(t, 2);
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
  const P = { bx: 0, bz: 24, dist: 7.5, height: 2.4, side: 0, fov: 52, tilt: 0, aspect: 1, power: 0, kx: undefined, kz: undefined, floor: undefined, push: 0 };
  let mode = 'menu', age = 0, dur = 0, opts = {}, first = true, seed = 1, angles = [0, 1, 2], shot = -1;
  let deck = 0, viewH = 0, press = 0, punchK = 0, punchT = 9, fitted = false, wall = null;
  eng.onResize?.(() => { viewH = 0; });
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

  // the ball as a framing point: far misses and a ball that comes back at the camera stop pulling the view
  function addBall() {
    const f = (ball[0] - cur[0]) * Math.sin(cur[3]) - (ball[2] - cur[2]) * Math.cos(cur[3]), w = smooth((f - 1.2) / 2.5);
    const lim = 6.5 + Math.abs(spot[0]) * clamp(ball[2] / Math.max(1, spot[2]), 0, 1), x = clamp(ball[0], -lim, lim), y = clamp(ball[1], 0, 5.5), z = Math.max(ball[2], -2);
    const r = 0.16 * w;
    for (let i = -1; i <= 1; i += 2) add(x * w + r * i, 1.2 * (1 - w) + y * w + r * i, z * w);
  }
  function useFit(base, minV, edge, top, bot, high) {
    fitPoints(cur, base, camera.aspect || 1, minV, edge, top, bot, high); fitted = true;
    goal[6] = 2 * Math.atan(FIT.tanV) / DEG;
  }
  const wide = () => clamp(T.flightWide ?? 1, 0.7, 1.6);
  // a head (top at y) in a result shot needs 0.25 m of air above it: returns the lowest pitch that gives it
  function headPitch(x, y, z, tanV, now) {
    const vx = x - goal[0], vz = z - goal[2], yaw = want[3], f = vx * Math.sin(yaw) - vz * Math.cos(yaw), s = vx * Math.cos(yaw) + vz * Math.sin(yaw);
    if (f < 1.2 || Math.abs(s) - 0.3 > f * tanV * (camera.aspect || 1)) return now;
    return Math.max(now, Math.atan2(y + 0.25 - goal[1], f) - Math.atan(0.9 * tanV));
  }

  function solve(power) {
    P.bx = spot[0]; P.bz = spot[2]; P.dist = T.camDist ?? 7.5; P.height = T.camHeight ?? 2.4; P.side = T.camSide ?? 0;
    P.fov = T.camFov ?? 27; P.tilt = T.camTilt ?? 0; P.aspect = camera.aspect || 1; P.power = reduced() ? 0 : power;
    if (deck > 0) {
      if (!viewH) viewH = (eng.canvas || eng.renderer?.domElement)?.clientHeight || globalThis.innerHeight || 882;
      const r = 4 + viewH * P.aspect * 0.23 / clamp(P.dist, 4, 13); // ball radius on screen, px
      P.floor = (deck + DECK_GAP + r) / viewH * 2 - 1;
    } else P.floor = undefined;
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
      case 'aim': {
        const amt = still ? 0 : clamp(T.pushIn ?? 1, 0, 3);
        P.push = 0.06 * amt * smooth(press);
        solve((ctx.power || 0) * (ctx.press == null ? 1 : 1 - Math.min(1, amt))); // the push-in takes the place of the old ease-back
        P.push = 0; fromAim();
        break;
      }
      case 'strike': {
        solve(0); fromAim();
        if (still) break;
        if ((opts.node || ctx.node)?.type === 'boss' && (T.lowCam ?? 1) > 0) {
          N = 0; addGoal(); addWall(wall, rx, rz); addBall();
          // boss kick: low over the kicker's right shoulder, running in with him
          let kx = focus[0], kz = focus[2];
          if (Math.hypot(kx - spot[0], kz - spot[2]) > 6) { kx = spot[0]; kz = spot[2]; }
          set(kx - dx * 3.5 + rx * 0.8, 0.7, kz - dz * 3.5 + rz * 0.8, 0, 1, 0, 50);
          const dk = Math.max(2, (kx - cur[0]) * dx + (kz - cur[2]) * dz);
          for (let i = -1; i <= 1; i += 2) { add(kx + rx * 0.4 * i, 0, kz + rz * 0.4 * i); add(kx + rx * 0.4 * i, 2, kz + rz * 0.4 * i); }
          useFit(Math.atan2(dx, -dz), (camera.aspect > 0.8 ? 2.8 : 2.5) / dk, 0.94, TOPEDGE, 0.8, -0.1); // he fills about 0.42 of the height
          break;
        }
        const k = 0.07 * smooth(age / 1.2);
        goal[0] += (spot[0] - goal[0]) * k; goal[1] += (1.2 - goal[1]) * k * 0.6; goal[2] += (spot[2] - goal[2]) * k;
        goal[6] -= 2 * smooth(age);
        break;
      }
      case 'flight': {
        solve(0);
        const men = wall && wall.length ? wall : null;
        N = 0; addGoal(); addWall(men, rx, rz);
        if (still) { fromAim(); break; } // hold the aim frame: ball, wall and goal are all in it
        addBall();
        // trail the ball, but never walk into the wall: wall, ball and goal share the frame until the end
        let dw = 0;
        if (men) for (let i = 0; i < men.length; i++) dw = Math.max(dw, -(men[i].x * dx + men[i].z * dz));
        const along = Math.max(7.5, Math.hypot(ball[0], ball[2]) + 6.5, men ? dw + 7 : 0);
        const back = Math.min(along, L + (T.camDist ?? 7.5));
        // high enough to see the keeper's feet over the wall
        const over = men ? 2.05 * back / Math.max(3, back - dw) : 1.7;
        set(-dx * back + rx * (T.camSide ?? 0) * 0.5 + ball[0] * (men ? 0.1 : 0.25), clamp(over + ball[1] * 0.3, 1.6, 4.2),
          -dz * back + rz * (T.camSide ?? 0) * 0.5, 0, 1.2, 0, 50);
        const w = wide();
        useFit(Math.atan2(dx, -dz), Math.tan(goalLens() * DEG / 2) * w, Math.min(0.96, 0.88 / w), Math.min(0.85, TOPEDGE / w), 0.74, 0.14);
        break;
      }
      case 'result_goal': {
        const s = opts.side ?? (seed & 1 ? 1 : -1);
        if (still || (age < NET_VIEW && !opts.celebrate)) {
          // from behind the net: the ball drops towards the lens, keeper and scorer beyond it
          const k = still ? 0 : smooth(age / NET_VIEW);
          set(s * (2.3 - 0.7 * k), 2.5 - 0.2 * k, -6.1 + 0.3 * k, clamp(ball[0], -3.3, 3.3) * 0.75, 1.05, -0.8, lens(40));
        } else {
          const turn = !orbiting && !opts.celebrate;
          orbiting = true;
          const a = (age - NET_VIEW + 0.35) * 0.22 * s + s * 0.6;
          if (scorer) read3(scorer, focus);
          const fx = focus[0], fz = focus[2], fl = Math.hypot(fx, fz) || 1;
          // start on the goal side of the scorer (faces the celebration)
          const base = Math.atan2(-fx / fl, -fz / fl);
          set(fx + Math.sin(base + a) * 5.2, 1.7, fz + Math.cos(base + a) * 5.2, fx, 1.05, fz, lens(30));
          if (turn) return true; // a clean cut to the scorer, no sweep through the net
        }
        break;
      }
      case 'result_save': {
        if (keeperObj) read3(keeperObj, keeper);
        const kx = hasKeeper ? keeper[0] : clamp(ball[0], -3, 3), s = opts.netSide ??= kx >= 0 ? -1 : 1, k = still ? 0 : smooth(age / 4);
        // stand on the goal side of the wall, never inside it
        let zc = 6.8;
        if (wall) for (let i = 0; i < wall.length; i++) zc = Math.min(zc, wall[i].z - 1.2);
        set(kx + s * (4.2 - 0.8 * k), 1.7, Math.max(4.6, zc - k), kx + clamp((ball[0] - kx) * 0.3, -0.7, 0.7), 1.05, 0.5, lens(30));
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
      opts = { ...o }; if (o.seed != null) seed = o.seed >>> 0;
      const back = m === 'aim' && (mode === 'replay' || mode.startsWith('result')); // next try: no slow sweep across the ground
      mode = m; age = 0; t0 = 0; orbiting = !!o.celebrate; shot = -1; press = 0;
      for (let i = 0; i < 6; i++) from[i] = cur[i];
      if (m === 'replay') pickAngles();
      else setFocus(0, 0);
      // intro starts on its own path (a new scene); reduced motion always cuts
      const cut = o.cut || first || reduced() || m === 'intro' || m === 'replay' || m === 'result_goal' || m === 'result_save' || back; // the ball jumps back for a replay, so does the camera; both result views are cuts: a sweep there shows empty grass
      dur = cut ? 0 : -1; // -1: length is chosen on the first frame, from the distance
      return api;
    },
    skip() { if (mode === 'intro') api.to('aim'); },
    shake(amp = 0.05, time = 0.35) { if (!reduced()) { shakeAmp = Math.min(0.09, amp * 0.3); shakeT = time; } },
    // height of the bottom deck in css px: the aim frame keeps the ball above it
    setDeck(px) { px = Math.max(0, +px || 0); if (Math.abs(px - deck) > 0.5) { deck = px; viewH = 0; } },
    // short lens kick on the strike, k 0..1
    punch(k = 1) { if (!reduced()) { punchK = Math.min(0.08, 0.05 * clamp(k, 0, 1.5) * (T.punch ?? 1)); punchT = 0; } },
    update(dt, t = 0, ctx = {}) {
      dt = clamp(dt || 0, 0, 0.1);
      if (ctx.ball) read3(ctx.ball, ball);
      if (ctx.keeper) read3(ctx.keeper, keeper);
      if (ctx.focus) read3(ctx.focus, focus);
      if ('wall' in ctx) wall = ctx.wall;
      press = clamp(press + (ctx.press ? dt : -dt * 2.5), 0, 1);
      age += dt; fitted = false;
      const fresh = target(t, ctx);
      const res = mode.startsWith('result');
      if (ctx.panel && res) { // the result panel covers the lower half: keep the subject above it
        goal[4] -= camera.aspect < 1 ? 1.1 : 0.25;
        if (camera.aspect < 1) goal[6] = Math.max(goal[6], 49); // room for a whole player in the upper half
      }
      const still = reduced();
      if (fresh && age > 0.05) dur = 0;
      // tracking shots aim from where the camera really is, so a lagging body never loses the ball
      const track = !first && dur !== 0 && mode === 'replay';
      const ex = goal[3] - (track ? cur[0] : goal[0]), ey = goal[4] - (track ? cur[1] : goal[1]), ez = goal[5] - (track ? cur[2] : goal[2]);
      want[0] = goal[0]; want[1] = goal[1]; want[2] = goal[2]; want[5] = goal[6];
      want[3] = Math.atan2(ex, -ez); want[4] = Math.atan2(ey, Math.hypot(ex, ez));
      if (fitted) { want[3] = FIT.yaw; want[4] = FIT.pitch; }
      if (res) {
        const tv = Math.tan(goal[6] * DEG / 2);
        let p = want[4];
        if (hasKeeper || ctx.keeper) p = headPitch(keeper[0], 1.92 + Math.max(0, keeper[1] - 1.2), keeper[2], tv, p);
        if (ctx.focus || scorer) p = headPitch(focus[0], Math.max(1.92, focus[1] + 0.97), focus[2], tv, p);
        if (wall) for (let i = 0; i < wall.length; i++) p = headPitch(wall[i].x, wall[i].h + (wall[i].jumpY || 0), wall[i].z, tv, p);
        want[4] = p;
      }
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
        if (mode === 'flight' || (mode === 'strike' && fitted)) {
          // the promise: whatever the springs do, the lens opens enough to hold wall, ball and goal
          const w = wide(), need = 2 * Math.atan(lensFor(cur, cur[3], cur[4], camera.aspect || 1, Math.min(0.97, 0.92 / w), 0.8, 0.8)) / DEG;
          if (need > cur[5]) { cur[5] += (need - cur[5]) * (still ? 1 : smooth(age / 0.22)); vel[5] = Math.max(0, vel[5]); }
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
      let fov = cur[5];
      if (punchT < 0.3) {
        punchT += dt; // in within 50 ms, out over the next 250
        const e = punchT < 0.05 ? smooth(punchT / 0.05) : 1 - smooth((punchT - 0.05) / 0.25);
        fov = 2 * Math.atan(Math.tan(fov * DEG / 2) * (1 - punchK * e)) / DEG;
      }
      if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); }
    },
    dispose() { setFocus(0, 0); }
  };
  return api;
}

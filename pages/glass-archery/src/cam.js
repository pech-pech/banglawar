// Camera (maker C). Pure maths, no THREE and no DOM needed: runs in node with a stub camera.
// Every pose is an eye point + a look point + fov, so any blend between two poses keeps the action framed.
// The lens moves in REAL time: while the glass falls in slow motion the camera still glides.
//
// Language of the shots
//   aim      high and still, whole yard inside the safe rect, solved exactly for each screen
//   flight   always faces the far window (backlight). It leans up to 40 deg toward where the arrow is going and
//            never whips round: an arrow that comes back flies at the lens while the camera backs off.
//   shatter  low, opposite the sun, slow arc round the disc
//   home     one curve that keeps the speed the lens already had, .6 s
import { YARD, BOW, AH, WALL_H, BLOCK_H, SUN, clamp, smooth } from './layout.js';

const RAD = Math.PI / 180, EYE = 0, LOOK = 3, FOV = 6, ROLL = 7, N = 8;   // pose = [ex,ey,ez, lx,ly,lz, fov, roll]
// The contract keeps x -5.3..5.3, z -7..14 above y 1.8 empty: the free air of the yard.
const AIR = { x: 4.75, z0: -5.9, z1: 13.6, y: 2.25 };
const HOME_T = 0.58, VMAX = 58;                                             // admin default: s, m/s
const MODES = ['aim', 'home', 'regrow', 'flight', 'shatter', 'menu', 'end'];

/** Ease 0..1: speeds up, cruises, slows down. Lower top speed than a smoothstep. */
const cruise = (u) => { const a = 0.24, p = 1 / (1 - a); return u < a ? p * u * u / (2 * a) : u > 1 - a ? 1 - p * (1 - u) * (1 - u) / (2 * a) : p * (u - a / 2); };

/** Path point at length s, written to out (x, z). */
function pathAt(path, s, out) {
  const g = path.segs; let i = 0;
  while (i + 1 < g.length && g[i + 1].s0 <= s) i++;
  const q = g[i], k = clamp(s - q.s0, 0, q.len);
  out[0] = q.x + q.dx * k; out[1] = q.z + q.dz * k;
  return i;
}

/**
 * Nearest eye point, for a fixed view direction, that keeps all points inside the frustum.
 * tL tR tT tB: tangents from the centre ray to the edges of the wanted rect. k: 0..1, how low the subject may sit.
 * Writes the eye to out[0..2] and returns the mean depth of the points.
 */
function fitEye(yaw, pitch, tL, tR, tT, tB, pts, n, k, out) {
  const sy = Math.sin(yaw), cy = Math.cos(yaw), sp = Math.sin(pitch), cp = Math.cos(pitch);
  const fx = sy * cp, fy = -sp, fz = -cy * cp, ux = sy * sp, uy = cp, uz = -cy * sp;   // right = (cy, 0, sy)
  let mR = -1e9, mL = -1e9, mT = -1e9, mB = -1e9, mean = 0;
  for (let i = 0; i < n; i++) {
    const x = pts[i * 3], y = pts[i * 3 + 1], z = pts[i * 3 + 2];
    const a = x * cy + z * sy, b = x * ux + y * uy + z * uz, d = x * fx + y * fy + z * fz;
    mR = Math.max(mR, a - tR * d); mL = Math.max(mL, -a - tL * d);
    mT = Math.max(mT, b - tT * d); mB = Math.max(mB, -b - tB * d); mean += d / n;
  }
  const d = Math.min(-(mR + mL) / (tR + tL), -(mT + mB) / (tT + tB));
  const a = (mR + tR * d - mL - tL * d) / 2, lo = mT + tT * d, hi = -mB - tB * d, b = lo + (hi - lo) * k;
  out[0] = a * cy + b * ux + d * fx; out[1] = b * uy + d * fy; out[2] = a * sy + b * uz + d * fz;
  return mean - d;
}

/** Rest pose for a screen. inset = {top,right,bottom,left} safe area in px. Returns {pose, pitch}. */
export function solveRest(w, h, tiltDeg, inset) {
  const aspect = w / h, fov = 38 + 18 * smooth(1.05, 0.4, aspect), t = Math.tan(fov * RAD / 2);
  const s = inset || { top: 0, right: 0, bottom: 0, left: 0 }, pad = 4;   // pad leaves room for the sway
  const tT = t * (1 - 2 * (64 + s.top + pad) / h), tB = t * (1 - 2 * (20 + s.bottom + pad) / h);
  const tL = t * aspect * (1 - 2 * (8 + s.left + pad) / w), tR = t * aspect * (1 - 2 * (8 + s.right + pad) / w);
  const pts = [];
  for (const x of [YARD.x0, YARD.x1]) for (const z of [YARD.z0, YARD.z1]) pts.push(x, 0, z, x, WALL_H, z);
  // tilt = angle of the ray to the yard's middle; the lens itself points higher when the yard sits low in the frame
  const e = [0, 0, 0]; let lo = 8 * RAD, hi = 89 * RAD, pitch = 0, depth = 0;
  for (let i = 0; i < 40; i++) {
    pitch = (lo + hi) / 2; depth = fitEye(0, pitch, tL, tR, tT, tB, pts, 8, 0.75, e);
    if (Math.atan2(e[1] - AH, Math.hypot(e[0], e[2])) > tiltDeg * RAD) hi = pitch; else lo = pitch;
  }
  return { pitch, pose: [e[0], e[1], e[2], e[0], e[1] - Math.sin(pitch) * depth, e[2] - Math.cos(pitch) * depth, fov, 0] };
}

/** Quaternion [x,y,z,w] of a lens at pose p (looks down -z), with roll. */
function quatOf(p, out) {
  const x = p[3] - p[0], y = p[4] - p[1], z = p[5] - p[2], yaw = Math.atan2(-x, -z), pit = Math.atan2(y, Math.hypot(x, z));
  const a = Math.sin(yaw / 2), b = Math.cos(yaw / 2), c = Math.sin(pit / 2), d = Math.cos(pit / 2);
  const s = Math.sin(p[ROLL] / 2), k = Math.cos(p[ROLL] / 2), qx = b * c, qy = a * d, qz = -a * c, qw = b * d;
  out[0] = qx * k + qy * s; out[1] = qy * k - qx * s; out[2] = qz * k + qw * s; out[3] = qw * k - qz * s;
}

export function createCam(ctx) {
  const cam = ctx.camera, bus = ctx.bus, el = ctx.renderer && ctx.renderer.domElement;
  const cur = new Float64Array(N), vel = new Float64Array(N), tgt = new Float64Array(N), from = new Float64Array(N);
  const fromV = new Float64Array(N), out = new Float64Array(N), old = new Float64Array(N);
  const pts = new Float64Array(3 * 16), eye = [0, 0, 0], a2 = [0, 0], b2 = [0, 0], q = [0, 0, 0, 1];
  const inset = { top: 0, right: 0, bottom: 0, left: 0 };
  let rest = new Float64Array(N), W = 0, H = 0, tilt = 0, mode = 'aim', t = 0, dur = HOME_T, lastRt = NaN;
  let sway = 0, dragging = false, trauma = 0, shakeT = 0, shown = 0, clock = 0, bow = [0, 0, 0, 0];
  let plan = null, won = false, reach = 8, dive = 1, probe = null;
  const shot = { disc: -1, x: 0, z: 0, az: 0, side: 1, r: 5, y: 2, t: 0 };
  const api = { update, setTier() {}, set, screenToYard, shake, isHome: () => mode === 'aim', restMatrix: null,
    get mode() { return mode; }, pose: cur, restPose: rest };
  if (cam.matrixWorld) api.restMatrix = new cam.matrixWorld.constructor();

  const tw = (k, d) => { const v = ctx.tw ? ctx.tw(k) : d; return Number.isFinite(v) ? v : d; };
  const high = () => ctx.reduced ? 0 : clamp(tw('dive', 1), 0, 1);

  /* ---------- rest pose ---------- */
  function readInsets() {
    if (typeof document === 'undefined' || !document.body) return;
    if (!probe) {
      probe = document.createElement('div');
      probe.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;width:0;height:0;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)';
      document.body.appendChild(probe);
    }
    const c = getComputedStyle(probe);
    inset.top = parseFloat(c.paddingTop) || 0; inset.right = parseFloat(c.paddingRight) || 0;
    inset.bottom = parseFloat(c.paddingBottom) || 0; inset.left = parseFloat(c.paddingLeft) || 0;
  }
  function resize() {
    const w = ctx.w || (el && el.clientWidth) || (typeof innerWidth !== 'undefined' ? innerWidth : 475);
    const h = ctx.h || (el && el.clientHeight) || (typeof innerHeight !== 'undefined' ? innerHeight : 638), k = tw('tilt', 53);
    if (w === W && h === H && k === tilt) return;
    W = w; H = h; tilt = k; readInsets();
    rest.set(solveRest(w, h, k, inset).pose);
    if (api.restMatrix) {
      quatOf(rest, q);
      api.restMatrix.compose(cam.position.clone().set(rest[0], rest[1], rest[2]), cam.quaternion.clone().set(q[0], q[1], q[2], q[3]), cam.scale.clone().set(1, 1, 1));
    }
    // yard step per screen pixel at the bow, on the plane y = AH (2x2 matrix, exact derivative of the raycast)
    const p = Math.atan2(rest[1] - rest[4], Math.hypot(rest[3] - rest[0], rest[5] - rest[2])), sp = Math.sin(p), cp = Math.cos(p);
    const rx = BOW.x - rest[0], ry = AH - rest[1], rz = BOW.z - rest[2], depth = -ry * sp - rz * cp;
    const px = 2 * Math.tan(rest[FOV] * RAD / 2) / h * depth, g = 1 / ry;
    // moving 1 px right shifts the ray by (px,0,0); 1 px down by -px * up, up = (0, cp, -sp)
    bow = [px, px * cp * rx * g, 0, px * sp + px * cp * rz * g];
    cam.aspect = w / h; shown = 0;
  }
  /** Screen pixels -> yard metres at the bow. Returns {x, z, angle}, angle = atan2(z, x). */
  function screenToYard(dx, dy) {
    resize();
    const x = bow[0] * dx + bow[1] * dy, z = bow[2] * dx + bow[3] * dy;
    return { x, z, angle: Math.atan2(z, x) };
  }

  /* ---------- modes ---------- */
  function set(m, data) {
    if (m === 'home' && (mode === 'aim' || mode === 'home')) return;
    if (m === 'aim') { if (mode === 'aim' || mode === 'home' || mode === 'regrow') return; m = 'home'; }
    if (!MODES.includes(m) || m === mode) return;
    if (m === 'flight' && mode === 'shatter' && ctx.flight === plan) return;
    if (m === 'shatter' && !(data && data.disc >= 0) && shot.disc < 0) return;
    from.set(cur); fromV.set(vel);
    if (m === 'flight') { plan = null; won = false; reach = 8; dive = high(); shot.disc = -1; }
    if (m === 'shatter' && data && data.disc >= 0) stageShot(data.disc);
    mode = m; t = 0;
    dur = m === 'home' ? HOME_T : m === 'regrow' ? clamp(tw('regrow', 2.2) * 0.7, 0.5, 1.6) : 2.4;
    if (ctx.reduced && m !== 'home') dur = 0.01;   // calm motion: cut instead of a sweep
    // a flight that ends in the first menu or a reload has no speed worth keeping
    if (m === 'menu' || m === 'end') for (let i = 0; i < N; i++) fromV[i] *= 0.4;
  }
  function cut() { cur.set(tgt); vel.fill(0); t = dur; }

  /* ---------- flight ---------- */
  /** Path length of the first bounce or disc after `after`; its place goes to `spot`. Infinity when none is left. */
  function nextHit(f, after, spot) {
    let s = Infinity;
    for (let i = 1; i < f.path.segs.length; i++) { const g = f.path.segs[i]; if (g.s0 > after + 1e-3) { s = g.s0; spot[0] = g.x; spot[1] = g.z; break; } }
    const hits = f.hits || [];
    for (let i = 0; i < hits.length; i++) {
      const d = ctx.stage.discs[hits[i].disc];
      if (hits[i].at > after + 1e-3 && hits[i].at < s && d) { s = hits[i].at; spot[0] = d.x; spot[1] = d.z; }
    }
    return s;
  }
  function flightPose(f, dt) {
    const near = nextHit(f, f.s, b2), len = f.path.len; let want = 7;
    if (near < 1e9) {                         // open the frame for the hit after this one before the arrow gets here
      const then = Math.min(nextHit(f, near, a2), len), gap = near - f.s;
      want = clamp(Math.max(gap + 1.5, gap + (then - near) * smooth(8, 2, gap)), 7, 22);
    }
    reach += (want - reach) * (1 - Math.exp(-dt * (want > reach ? 18 : 5)));
    // where the arrow will be on average: turns smoothly through a bounce because the look-ahead already saw it
    pathAt(f.path, f.s, a2); const x0 = a2[0], z0 = a2[1];
    pathAt(f.path, Math.min(len, f.s + 7), a2);
    const dx = (a2[0] - x0) / 7, dz = (a2[1] - z0) / 7;
    const yaw = 0.7 * dx, pitch = (27 + 7 * Math.max(0, dz)) * RAD;
    let n = 0;
    for (let i = 0; i <= 12; i++) {
      pathAt(f.path, clamp(f.s - 0.8 + (reach + 0.8) * i / 12, 0, len), a2);
      pts[n++] = a2[0]; pts[n++] = AH; pts[n++] = a2[1];
    }
    if (near < 1e9) { pts[n++] = b2[0]; pts[n++] = AH; pts[n++] = b2[1]; }
    const as = W / H, fov = 50 + 12 * smooth(1, 0.45, as), k = Math.tan(fov * RAD / 2);
    fitEye(yaw, pitch, k * as * 0.74, k * as * 0.74, k * 0.6, k * 0.66, pts, n / 3, 0.5, eye);
    // never closer than 5.5 m: speed needs some floor rushing under the lens
    const cp = Math.cos(pitch), fx = Math.sin(yaw) * cp, fy = -Math.sin(pitch), fz = -Math.cos(yaw) * cp;
    const back = Math.max(0, 5.5 - ((x0 - eye[0]) * fx + (AH - eye[1]) * fy + (z0 - eye[2]) * fz));
    for (let i = 0; i < 3; i++) eye[i] -= back * (i === 0 ? fx : i === 1 ? fy : fz);
    const d = (eye[1] - AH) / -fy;             // the look point lies on the arrow's plane
    tgt[3] = eye[0] + fx * d; tgt[4] = AH; tgt[5] = eye[2] + fz * d;
    tgt[0] = clamp(eye[0], -AIR.x, AIR.x); tgt[1] = Math.max(AIR.y, eye[1]); tgt[2] = clamp(eye[2], AIR.z0, AIR.z1);
    tgt[FOV] = fov; tgt[ROLL] = -0.05 * dx;
  }

  /* ---------- last break ---------- */
  function hidden(x, y, z, dx, dz) {          // does a blocker stand between the lens and the disc?
    const bl = ctx.stage.blocks || [];
    for (let i = 1; i < 12; i++) {
      const k = i / 12, px = x + (dx - x) * k, pz = z + (dz - z) * k, py = y + (AH - y) * k;
      for (const b of bl) if (py < BLOCK_H + 0.1 && px > b.x - 0.15 && px < b.x + b.w + 0.15 && pz > b.z - 0.15 && pz < b.z + b.h + 0.15) return true;
    }
    return false;
  }
  function stageShot(i) {
    const d = ctx.stage.discs[i], as = W / H, base = Math.atan2(-SUN[0], -SUN[2]);   // azimuth facing the sun, from +z
    const k = Math.tan(27 * RAD) * Math.min(1, as * 1.05);
    shot.disc = i; shot.x = d.x; shot.z = d.z; shot.t = 0; shot.r = clamp(1.75 * (ctx.stage.R || 0.93) / 0.93 / k, 3.6, 7.5);
    let best = Infinity;
    for (let j = -5; j <= 5; j++) for (let up = 0; up < 2; up++) for (let side = -1; side <= 1; side += 2) {
      const az = base + j * 0.17, y = up ? 3.3 : 2.0; let c = Math.abs(Math.abs(j) - 3) * 0.35 + up * 1.6;
      for (let m = 0; m < 3; m++) {           // the whole arc must work, not only its first frame
        const a = az + side * 0.2 * m, x = d.x + Math.sin(a) * shot.r, z = d.z + Math.cos(a) * shot.r;
        c += 2.5 * Math.max(0, Math.abs(x) - AIR.x) + (hidden(clamp(x, -AIR.x, AIR.x), y, z, d.x, d.z) ? 4 : 0);
        for (let v = 0; v < 0.7; v += 0.2) c += 0.8 * Math.max(0, 1.2 - bowGap(x + (d.x - x) * v, z + (d.z - z) * v));   // bow and spare arrows must not fill the frame
      }
      c += 0.12 * Math.hypot(d.x + Math.sin(az) * shot.r - cur[0], d.z + Math.cos(az) * shot.r - cur[2]);
      if (c < best) { best = c; shot.az = az; shot.side = side; shot.y = y; }
    }
  }
  /** Ground distance to the bow and the fan of spare arrows on its right. */
  function bowGap(x, z) { return Math.hypot(Math.max(0, BOW.x - 0.9 - x, x - BOW.x - 2.1), z - BOW.z); }
  /** Lowest safe lens height here: over blockers and the bow, free air elsewhere. */
  function floorAt(x, z) {
    let g = bowGap(x, z);
    for (const b of ctx.stage.blocks || []) g = Math.min(g, Math.hypot(Math.max(b.x - x, 0, x - b.x - b.w), Math.max(b.z - z, 0, z - b.z - b.h)));
    return 1.7 + 0.65 * smooth(1.6, 0.5, g);
  }
  function shatterPose(dt) {
    shot.t += dt;
    const turn = 0.4 * (1 - Math.exp(-shot.t * 0.55)), a = shot.az + shot.side * turn, r = shot.r * (1 - 0.1 * smooth(0, 3, shot.t));
    tgt[0] = clamp(shot.x + Math.sin(a) * r, -AIR.x, AIR.x); tgt[2] = clamp(shot.z + Math.cos(a) * r, AIR.z0, AIR.z1);
    tgt[1] = Math.max(shot.y, floorAt(tgt[0], tgt[2]) + 0.05);
    let lx = shot.x, lz = shot.z;
    if (plan && plan.s < plan.lastAt) { pathAt(plan.path, plan.s, a2); lx += (a2[0] - lx) * 0.22; lz += (a2[1] - lz) * 0.22; }
    tgt[3] = lx; tgt[4] = AH + 0.3; tgt[5] = lz;   // look a little over the disc, so window light stands behind it
    tgt[FOV] = 54; tgt[ROLL] = 0.035 * shot.side;
  }

  /* ---------- slow beauty shots ---------- */
  function menuPose(c) {
    if (ctx.reduced) c = 0;
    tgt[0] = 1.5 + 1.5 * Math.sin(c * 0.11); tgt[1] = 2.9 - 0.95 * Math.cos(c * 0.13); tgt[2] = 9.4 - 1.5 * Math.sin(c * 0.09 + 0.6);
    tgt[3] = -0.7 + 0.9 * Math.sin(c * 0.08 + 1); tgt[4] = 3.5 - 0.35 * Math.cos(c * 0.13); tgt[5] = -8.5;
    tgt[FOV] = 46 + 8 * smooth(0.9, 0.45, W / H); tgt[ROLL] = 0.012 * Math.sin(c * 0.1);
  }
  function endPose(c) {                       // looks below the shards: they lie in the upper half, the card sits low
    if (ctx.reduced) { tgt.set(rest); return; }
    const x = 2.3 * Math.sin(c * 0.13 + 0.5), z = 9.2 + 0.7 * Math.cos(c * 0.1);
    tgt[0] = x; tgt[1] = 2.75 + 0.35 * Math.sin(c * 0.16); tgt[2] = z;
    tgt[3] = x * 0.25; tgt[4] = -0.75; tgt[5] = 0.6; tgt[FOV] = 50 + 6 * smooth(0.9, 0.45, W / H); tgt[ROLL] = 0;
  }

  /* ---------- movers ---------- */
  function spring(T, dt) {                    // critically damped, with a speed limit: soft start, no overshoot
    const w = 2 / T, e = Math.exp(-w * dt);
    for (let o = 0; o < N; o += 3) {
      const m = o === FOV ? 2 : 3; let k = 1;
      if (o < FOV) { const l = Math.hypot(cur[o] - tgt[o], cur[o + 1] - tgt[o + 1], cur[o + 2] - tgt[o + 2]); k = Math.min(1, VMAX * T / Math.max(l, 1e-6)); }
      for (let i = o; i < o + m; i++) {
        const d = (cur[i] - tgt[i]) * k, goal = cur[i] - d, h = (vel[i] + w * d) * dt;
        vel[i] = (vel[i] - w * h) * e; cur[i] = goal + (d + h) * e;
      }
    }
  }
  function glide(dt) {                        // curve from the pose and speed we had to a (moving) target at rest
    const u = clamp(t / dur, 0, 1), u2 = u * u, u3 = u2 * u, h0 = 1 - cruise(u), h1 = (u3 - 2 * u2 + u) * dur;
    for (let i = 0; i < N; i++) {
      const p = h0 * from[i] + h1 * fromV[i] + (1 - h0) * tgt[i];
      if (dt > 1e-5) vel[i] = (p - cur[i]) / dt;
      cur[i] = p;
    }
    return u >= 1;
  }

  function shake(a) { if (!ctx.reduced && Number.isFinite(a)) trauma = Math.min(1, trauma + a * tw('shake', 1)); }

  function update(dt) {
    dt = Number.isFinite(dt) ? clamp(dt, 0, 0.05) : 0;
    let real = ctx.rt - lastRt; lastRt = ctx.rt;
    if (!(real > 0)) real = dt;
    real = Math.min(real, 0.05); t += real; clock += real;
    resize();

    const f = ctx.flight;
    if ((mode === 'flight' || mode === 'shatter') && !f && !won && t > 0.1) set('home');
    if (mode === 'flight' && f) {
      if (f !== plan) { plan = f; shot.disc = -1; }
      if (f.lastAt >= 0 && f.s > f.lastAt - 0.2 * (f.speed || 24) && dive > 0) {
        let d = -1; for (const h of f.hits) if (h.at <= f.lastAt + 1e-3) d = h.disc;
        if (d >= 0) set('shatter', { disc: d });
      }
    }

    if (mode === 'flight' || mode === 'shatter') {
      if (mode === 'shatter') shatterPose(real); else if (f) flightPose(f, real);
      if (!f && mode === 'flight') tgt.set(rest);
      if (dive < 1) for (let i = 0; i < N; i++) tgt[i] = rest[i] + (tgt[i] - rest[i]) * dive;
      spring(mode === 'shatter' ? 0.34 : 0.14, real);
      if (dive === 1 && cur[1] < 3) cur[1] = Math.max(cur[1], floorAt(cur[0], cur[2]));
    } else if (mode === 'aim') {
      cur.set(rest); vel.fill(0);
    } else {
      if (mode === 'menu') menuPose(clock); else if (mode === 'end') endPose(clock); else tgt.set(rest);
      const done = glide(real);
      if (done && (mode === 'home' || mode === 'regrow')) { mode = 'aim'; cur.set(rest); vel.fill(0); }
    }

    /* what the lens shows = pose + breath + shake */
    out.set(cur);
    if (mode === 'aim' && !ctx.reduced) {
      if (!dragging && !ctx.aim) sway += real;
      const k = 0.003 * Math.hypot(rest[0] - rest[3], rest[1] - rest[4], rest[2] - rest[5]) * smooth(0, 1.5, sway);
      out[0] += k * Math.sin(sway * 0.5); out[1] += k * 0.6 * Math.sin(sway * 0.37);
    } else if (mode !== 'aim') sway = 0;
    trauma = Math.max(0, trauma - real * 1.9);
    if (dragging && mode === 'aim') trauma = 0;
    if (trauma > 0) {
      shakeT += dt + real * 0.25;             // slow motion also slows the tremble
      const s = trauma * trauma * 0.02 * Math.hypot(out[0] - out[3], out[1] - out[4], out[2] - out[5]);
      out[3] += s * (Math.sin(shakeT * 61) + 0.6 * Math.sin(shakeT * 97 + 1));
      out[4] += s * (Math.sin(shakeT * 71 + 2) + 0.6 * Math.sin(shakeT * 113));
      out[ROLL] += trauma * trauma * 0.014 * Math.sin(shakeT * 53 + 4);
    }
    quatOf(out, q);
    cam.position.set(out[0], out[1], out[2]); cam.quaternion.set(q[0], q[1], q[2], q[3]);
    if (Math.abs(out[FOV] - shown) > 1e-4) { shown = cam.fov = out[FOV]; cam.updateProjectionMatrix && cam.updateProjectionMatrix(); }
    cam.updateMatrixWorld && cam.updateMatrixWorld();
    // focal point for depth of field in the beauty shots (play owns it the rest of the time)
    if (ctx.focus && (mode === 'shatter' || mode === 'menu' || mode === 'end')) ctx.focus.set(cur[3], Math.max(0.3, cur[4]), cur[5]);
  }

  /* ---------- wiring ---------- */
  const on = (n, fn) => bus && bus.on(n, fn);
  on('draw', () => { dragging = true; });
  on('cancel', () => { dragging = false; });
  on('release', () => { dragging = false; set('flight'); });
  on('bounce', (e) => shake(0.3 + 0.05 * Math.min(3, (e && e.mult) || 1)));
  on('break', (e) => { if (e && e.last) won = true; shake(e && e.last ? 0.75 : 0.45); });
  on('arrowend', () => { if (!won) set('home'); });
  on('shotdone', () => { if (!won) set('home'); });
  on('stage', () => { won = false; dragging = false; plan = null; shot.disc = -1; if (mode !== 'aim') set('regrow'); });
  on('state', (e) => {
    const s = e && e.s;
    if (s === 'menu' || s === 'end' || s === 'flight' || s === 'regrow' && mode !== 'aim') set(s);
    else if (s === 'aim') { won = false; set('home'); }
  });

  resize(); tgt.set(rest); cut();
  if (ctx.state === 'menu') { mode = 'menu'; menuPose(0); cut(); }
  update(0);
  return api;
}

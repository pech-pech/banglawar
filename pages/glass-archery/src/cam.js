// Camera (maker C). Pure maths, no THREE and no DOM needed: runs in node with a stub camera.
// Every pose is an eye point + a look point + fov, so any blend between two poses keeps the action framed.
// The lens moves in REAL time: while the glass falls in slow motion the camera still glides.
//
// Language of the shots
//   aim      high and still, whole yard inside the safe rect, solved exactly for each screen
//   flight   always faces the far window (backlight). It leans up to 40 deg toward where the arrow is going and
//            never whips round: an arrow that comes back flies at the lens while the camera backs off.
//   shatter  low, opposite the sun, slow arc round the disc
//   tail     (finger held in flight) chase lens behind the arrow, laid over whatever mode runs below: weight w 0..1
//   third    rest pose of ctx.view 'third': low behind the bow, turns with the aim
//   home     one curve that keeps the speed the lens already had, .6 s
import { BIG, YARD, VIEW, BOW, AH, WALL_H, BLOCK_H, SUN, clamp, smooth } from './layout.js';

const RAD = Math.PI / 180, EYE = 0, LOOK = 3, FOV = 6, ROLL = 7, N = 8;   // pose = [ex,ey,ez, lx,ly,lz, fov, roll]
// The contract keeps the yard above y 1.8 empty, and the near side is open: the free air for the lens.
const AIR = { x: YARD.x1 - 0.25, z0: YARD.z0 + 0.6, z1: 22.6, y: 2.25 };
const BOX = { x: YARD.x1 - 0.3, z0: YARD.z0 + 0.3, z1: 15.2, y: 1.2 };      // tail camera stays in here
const TURN = 345 * RAD, BEAT = 0.28, NEAR = 0.05;                           // admin default: fastest swing rad/s, still beat at the arrow's end s
const HOME_T = 0.58, VMAX = 58;                                             // admin default: s, m/s
const HOME_MAX = BIG ? 0.86 : Infinity, SEE = BIG ? 26 : 22;                 // Big: the way home is long but never slow; metres of path kept in the frame
const MODES = ['aim', 'home', 'regrow', 'flight', 'shatter', 'menu', 'end'];

/** Ease 0..1: speeds up, cruises, slows down. Lower top speed than a smoothstep. */
const cruise = (u) => { const a = 0.24, p = 1 / (1 - a); return u < a ? p * u * u / (2 * a) : u > 1 - a ? 1 - p * (1 - u) * (1 - u) / (2 * a) : p * (u - a / 2); };

const wrap = (a) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));

/** Ground distance from a point to a blocker: box, round trunk or turned mirror (slice 3). 0 inside. */
export function gapTo(b, x, z) {
  if (b.kind === 'round') return Math.max(0, Math.hypot(x - b.cx, z - b.cz) - b.r);
  if (b.kind !== 'mirror') return Math.hypot(Math.max(b.x - x, 0, x - b.x - b.w), Math.max(b.z - z, 0, z - b.z - b.h));
  const c = Math.cos(b.ang), s = Math.sin(b.ang), rx = x - b.cx, rz = z - b.cz;
  return Math.hypot(Math.max(0, Math.abs(rx * c + rz * s) - b.w / 2), Math.max(0, Math.abs(rz * c - rx * s) - b.h / 2));
}
/** Where a ray enters a blocker, or Infinity when it misses or starts inside. */
export function enterAt(b, x, z, dx, dz) {
  if (b.kind === 'round') {
    const px = b.cx - x, pz = b.cz - z, k = b.r * b.r - (px * dz - pz * dx) ** 2;
    if (k <= 0) return Infinity;
    const a = px * dx + pz * dz - Math.sqrt(k); return a > -1e-3 ? a : Infinity;
  }
  let hw = b.w / 2, hh = b.h / 2, px = b.x + hw - x, pz = b.z + hh - z;
  if (b.kind === 'mirror') {                 // the same slab test in the mirror's own axes
    const c = Math.cos(b.ang), s = Math.sin(b.ang), rx = b.cx - x, rz = b.cz - z, ux = dx * c + dz * s;
    px = rx * c + rz * s; pz = rz * c - rx * s; dz = dz * c - dx * s; dx = ux;
  }
  let a = -1e9, e = 1e9;
  if (Math.abs(dx) < 1e-6) { if (Math.abs(px) >= hw) return Infinity; } else { const m = px / dx, n = hw / Math.abs(dx); a = m - n; e = m + n; }
  if (Math.abs(dz) < 1e-6) { if (Math.abs(pz) >= hh) return Infinity; } else { const m = pz / dz, n = hh / Math.abs(dz); a = Math.max(a, m - n); e = Math.min(e, m + n); }
  return e > Math.max(a, 1e-4) && a > -1e-3 ? a : Infinity;
}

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

const FAR_Y = 2;                                                            // admin default: far wall seen at least up to here, m
/** Rest pose for a screen. inset = {top,right,bottom,left} safe area in px. Returns {pose, pitch}. */
export function solveRest(w, h, tiltDeg, inset) {
  const aspect = w / h, fov = 38 + 18 * smooth(1.05, 0.4, aspect), t = Math.tan(fov * RAD / 2);
  const s = inset || { top: 0, right: 0, bottom: 0, left: 0 }, pad = 4;   // pad leaves room for the sway
  const tT = t * (1 - 2 * (64 + s.top + pad) / h), tB = t * (1 - 2 * (20 + s.bottom + pad) / h);
  const tL = t * aspect * (1 - 2 * (8 + s.left + pad) / w), tR = t * aspect * (1 - 2 * (8 + s.right + pad) / w);
  const pts = [];
  for (const x of [VIEW.x0, VIEW.x1]) for (const z of [VIEW.z0, VIEW.z1]) pts.push(x, 0, z, x, WALL_H, z);
  // tilt = angle of the ray to the yard's middle; the lens itself points higher when the yard sits low in the frame
  const e = [0, 0, 0]; let pitch = 0, depth = 0;
  for (let more = 0; more < 24; more++) {     // give the yard a little less height until the foot of the far wall shows too
    const top = tT - more * 0.01 * t; let lo = 8 * RAD, hi = 89 * RAD;
    for (let i = 0; i < 40; i++) {
      pitch = (lo + hi) / 2; depth = fitEye(0, pitch, tL, tR, top, tB, pts, 8, 0.75, e);
      if (Math.atan2(e[1] - AH, Math.hypot(e[0], e[2])) > tiltDeg * RAD) hi = pitch; else lo = pitch;
    }
    const dy = FAR_Y - e[1], dz = e[2] - (VIEW.z0 - 4), sp = Math.sin(pitch), cp = Math.cos(pitch);
    if (dy * cp + dz * sp < t * (dz * cp - dy * sp)) break;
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
  const base = new Float64Array(N), tail = new Float64Array(N), slid = new Float64Array(N);   // base = where the lens rests in this view
  let aimYaw = 0, w = 0, wRaw = 0, wUp = false, wDur = 0.3, beat = 0, chased = null, chaseYaw = 0, chaseD = 0, viewYaw = 0, twist = 0, passed = 0, jumped = false, vCap = 33, leaps = 0;
  const near0 = cam.near || 0.1;
  const shot = { disc: -1, x: 0, z: 0, az: 0, side: 1, r: 5, y: 2, t: 0 };
  const api = { update, setTier() {}, set, screenToYard, shake, isHome: () => mode === 'aim' && w === 0, restMatrix: null,
    get mode() { return mode; }, get tail() { return w; }, pose: cur, restPose: rest };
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

  /* ---------- 3rd person rest pose: low behind the bow, no roll ---------- */
  function restPose(dt) {
    if (ctx.view !== 'third') { base.set(rest); aimYaw = 0; return; }
    const a = ctx.aim ? wrap(ctx.aim.angle + Math.PI / 2) : 0;              // 0 = straight up the yard
    aimYaw = wrap(aimYaw + wrap(a - aimYaw) * (1 - Math.exp(-dt / 0.12)));
    // a narrow screen needs a wider lens and a step back, or the bow's tips leave the frame
    const as = W / H, want = 0.42, fov = tw('thirdFov', 66), t0 = Math.tan(fov * RAD / 2);
    const k = Math.max(t0, Math.min(want / as, Math.tan(39 * RAD))), far = tw('thirdBack', 2.7) * Math.max(1, Math.min(1.4, want / (k * as)));
    const dx = Math.sin(aimYaw), dz = -Math.cos(aimYaw);
    base[0] = clamp(BOW.x - dx * far, -4.9, 4.9); base[2] = clamp(BOW.z - dz * far, BOX.z0, 18.9);
    base[1] = Math.max(tw('thirdUp', 2.05), overBlocks(base[0], base[2]));
    base[3] = BOW.x + dx * 7; base[4] = 0.75; base[5] = BOW.z + dz * 7;
    base[FOV] = 2 * Math.atan(k) / RAD; base[ROLL] = 0;
  }
  /** Lowest height for a low lens: clears a blocker's top when it stands over one. */
  function overBlocks(x, z) {
    let g = 9; const bl = (ctx.stage && ctx.stage.blocks) || [];
    for (let i = 0; i < bl.length; i++) g = Math.min(g, gapTo(bl[i], x, z));
    return BOX.y + (BLOCK_H + 0.17 - BOX.y) * smooth(0.75, 0.12, g);
  }

  /* ---------- tail camera ---------- */
  /** Heading of the chase lens at path length s: swings through each bounce, starting a hair before the wall. */
  function headingAt(f, s, v) {
    const g = f.path.segs; let yaw = Math.atan2(g[0].dx, -g[0].dz);
    for (let i = 1; i < g.length; i++) {
      let d = wrap(Math.atan2(g[i].dx, -g[i].dz) - Math.atan2(g[i - 1].dx, -g[i - 1].dz));
      if (g[i].jump) { if (s >= g[i].s0) yaw += d; continue; }              // through a portal: no swing before it, the lens cuts
      if (Math.abs(d) > 2.88) {               // straight back: swing through the open side of the yard
        const m = Math.atan2(g[i - 1].dx, -g[i - 1].dz) + d / 2;
        if (Math.sin(m) * g[i].x < 0) d -= Math.sign(d) * 2 * Math.PI;
      }
      const win = v * Math.max(0.35, Math.abs(d) * 1.316 / TURN);
      yaw += d * cruise(clamp((s - g[i].s0) / win + 0.12, 0, 1));
    }
    return yaw;
  }
  /** Free distance behind the arrow before a blocker stands between it and the lens. */
  function roomBehind(x, z, dx, dz, want) {
    const bl = ctx.stage.blocks || [];
    for (let i = 0; i < bl.length; i++) want = Math.min(want, Math.max(0, enterAt(bl[i], x, z, dx, dz) - 0.15));
    return want;
  }
  function tailPose(f, dt) {
    const v = f.speed * (ctx.hold ? clamp(tw('holdSlow', 0.5), 0.1, 1) : 1), want = headingAt(f, f.s, v), back = tw('tailBack', 2.05);
    // the arrow came out of a portal since the last frame: the lens starts afresh behind it at the exit
    let n = 0; const J = f.path.jumps; if (J) for (let i = 0; i < J.length; i++) if (J[i].s <= f.s) n++;
    jumped = w > 0 && n !== passed; passed = n; const fresh = w === 0 || jumped;
    if (fresh) chaseYaw = want; else chaseYaw += clamp(wrap(want - chaseYaw), -TURN * 1.03 * dt, TURN * 1.03 * dt);
    const dx = Math.sin(chaseYaw), dz = -Math.cos(chaseYaw);
    pathAt(f.path, f.s, a2); const x = a2[0], z = a2[1], room = roomBehind(x, z, -dx, -dz, back);
    if (fresh) chaseD = room; else chaseD += clamp((room - chaseD) * (1 - Math.exp(-dt * (room < chaseD ? 25 : 7))), -22 * dt, 22 * dt);
    const ex = clamp(x - dx * chaseD, -BOX.x, BOX.x), ez = clamp(z - dz * chaseD, BOX.z0, BOX.z1);
    // pressed against a wall: a bit higher and looking down, so the arrow stays in the picture
    const k = smooth(0.1, 0.8, ((x - ex) * dx + (z - ez) * dz) / back), ahead = 2.4 + 2.6 * k;
    tail[0] = ex; tail[1] = Math.max(AH + tw('tailUp', 0.5) + 0.35 * (1 - k), overBlocks(ex, ez)); tail[2] = ez;
    // aim at the point ahead of the arrow; never closer than 4 m to the lens, or a corner would whip the view round
    const lx = x + dx * ahead - ex, lz = z + dz * ahead - ez, fore = Math.max(lx * dx + lz * dz, 4), side = lz * dx - lx * dz;
    const see = chaseYaw + Math.atan2(side, fore), cap = 380 * RAD * dt, far = Math.hypot(fore, side);
    if (fresh) viewYaw = see; else viewYaw += clamp(wrap(see - viewYaw), -cap, cap);
    tail[3] = ex + Math.sin(viewYaw) * far; tail[5] = ez - Math.cos(viewYaw) * far;
    tail[4] = tail[1] - (tail[1] - AH - 0.12) * fore / Math.max(ahead + 2 * k, 2.4); tail[FOV] = tw('tailFov', 68); tail[ROLL] = 0;
  }
  const yawOf = (p) => Math.atan2(p[3] - p[0], p[2] - p[5]);
  const pitchOf = (p) => Math.atan2(p[4] - p[1], Math.hypot(p[3] - p[0], p[5] - p[2]));
  /** Lays the tail camera over the running mode. Reads cur, writes out. */
  function overlay(dt) {
    const f = ctx.flight, want = !!(f && ctx.hold);
    out.set(cur); jumped = false;
    if (f && f !== chased) {                  // new arrow while the last swing home still runs: go on from what is seen
      if (w > 0) { cur.set(old); vel.fill(0); out.set(cur); w = wRaw = 0; wUp = false; }
      chased = f;
    }
    if (f) {
      if (want || w > 0) tailPose(f, dt);
      beat = BEAT;
    } else if (w > 0 && beat > 0 && wUp) beat -= dt;
    if (!want && w === 0) { wUp = false; return; }
    const up = want || (!f && wUp && beat > 0), yb = yawOf(cur), dy = yawOf(tail) - yb;
    if (w === 0) twist = wrap(dy);
    twist = dy + 2 * Math.PI * Math.round((twist - dy) / (2 * Math.PI));   // no flip of the short way round
    if (w === 1) twist = wrap(twist);
    if (up !== wUp) {
      wUp = up;
      const run = Math.hypot(tail[0] - cur[0], tail[1] - cur[1], tail[2] - cur[2]);
      wDur = Math.max(up ? 0.3 : 0.4, 1.316 * run / (f ? 26 : 34), 1.316 * Math.abs(twist) / (f ? 330 * RAD : 400 * RAD));
      vCap = 33;
      if (BIG && !up && !f) { wDur = Math.min(wDur, HOME_MAX - BEAT); vCap = Math.max(33, 1.6 * run / wDur); }   // with the still beat at the arrow's end: home in under .9 s
    }
    // no faster than ~33 m/s and ~380 deg/s: a long way takes longer
    const r0 = wRaw, was = w; let step = (up ? dt : -dt) / wDur;
    for (let i = 0; i < 16; i++, step *= 0.82) {
      wRaw = clamp(r0 + step, 0, 1); w = wRaw >= 1 ? 1 : wRaw <= 0 ? 0 : cruise(wRaw);
      mix(yb, w);
      if (was === 0 || jumped || was === 1 && w === 1) break;   // after a portal the cut is meant
      const yo = yawOf(old), po = pitchOf(old), ya = yawOf(out), pa = pitchOf(out);
      const turn = Math.acos(clamp(Math.sin(po) * Math.sin(pa) + Math.cos(po) * Math.cos(pa) * Math.cos(ya - yo), -1, 1));
      if (Math.hypot(out[0] - old[0], out[1] - old[1], out[2] - old[2]) < vCap * dt && turn < 380 * RAD * dt) break;
    }
    old.set(out);
  }
  function mix(yb, w) {
    if (w <= 0) { out.set(cur); return; }
    const pb = pitchOf(cur), yaw = yb + twist * w, pit = pb + (pitchOf(tail) - pb) * w;
    const lb = Math.hypot(cur[3] - cur[0], cur[4] - cur[1], cur[5] - cur[2]), l = lb + (5 - lb) * w, c = Math.cos(pit) * l;
    for (let i = 0; i < 3; i++) out[i] = cur[i] + (tail[i] - cur[i]) * w;
    out[1] = Math.max(out[1], overBlocks(out[0], out[2]));
    out[3] = out[0] + Math.sin(yaw) * c; out[4] = out[1] + Math.sin(pit) * l; out[5] = out[2] - Math.cos(yaw) * c;
    out[FOV] = cur[FOV] + (tail[FOV] - cur[FOV]) * w; out[ROLL] = cur[ROLL] * (1 - w);
  }

  /* ---------- modes ---------- */
  function set(m, data) {
    if (m === 'home' && (mode === 'aim' || mode === 'home')) return;
    if (m === 'aim') { if (mode === 'aim' || mode === 'home' || mode === 'regrow') return; m = 'home'; }
    if (!MODES.includes(m) || m === mode) return;
    if (m === 'flight' && mode === 'shatter' && ctx.flight === plan) return;
    if (m === 'shatter' && !(data && data.disc >= 0) && shot.disc < 0) return;
    from.set(cur); fromV.set(vel);
    if (m === 'flight') { plan = null; won = false; leaps = 0; reach = 8; dive = high(); shot.disc = -1; }
    if (m === 'shatter' && data && data.disc >= 0) stageShot(data.disc);
    mode = m; t = 0;
    const way = Math.hypot(cur[0] - base[0], cur[1] - base[1], cur[2] - base[2]);
    dur = m === 'home' ? Math.min(HOME_MAX, Math.max(HOME_T, 1.316 * way / 32)) : m === 'regrow' ? clamp(tw('regrow', 2.2) * 0.7, 0.5, 1.6) : 2.4;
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
    const covers = f.covers || [];                          // plants on the way count like glass
    for (let i = 0; i < covers.length; i++) {
      const d = ctx.stage.discs[covers[i].disc];
      if (covers[i].at > after + 1e-3 && covers[i].at < s && d) { s = covers[i].at; spot[0] = d.x; spot[1] = d.z; }
    }
    return s;
  }
  function flightPose(f, dt) {
    const near = nextHit(f, f.s, b2), len = f.path.len; let want = 7;
    if (near < 1e9) {                         // open the frame for the hit after this one before the arrow gets here
      const then = Math.min(nextHit(f, near, a2), len), gap = near - f.s;
      want = clamp(Math.max(gap + 1.5, gap + (then - near) * smooth(8, 2, gap)), 7, SEE);
    }
    reach += (want - reach) * (1 - Math.exp(-dt * (want > reach ? 18 : 5)));
    // where the arrow will be on average: turns smoothly through a bounce because the look-ahead already saw it
    pathAt(f.path, f.s, a2); const x0 = a2[0], z0 = a2[1];
    pathAt(f.path, Math.min(len, f.s + 7), a2);
    let dx = (a2[0] - x0) / 7, dz = (a2[1] - z0) / 7;
    if (f.path.jumps) for (const j of f.path.jumps) if (j.s > f.s && j.s <= Math.min(len, f.s + 7)) { dx -= (j.to.x - j.from.x) / 7; dz -= (j.to.z - j.from.z) / 7; }   // a portal is not a turn
    const yaw = 0.7 * dx, pitch = (27 + 7 * Math.max(0, dz)) * RAD;
    const as = W / H, fov = 50 + 12 * smooth(1, 0.45, as), k = Math.tan(fov * RAD / 2);
    let j0 = 0, j1 = len;                     // Big: never frame both ends of a portal, they can be 40 m apart
    if (BIG && f.path.jumps) for (const j of f.path.jumps) if (j.s <= f.s) j0 = Math.max(j0, j.s + 1e-3); else j1 = Math.min(j1, j.s - 1e-3);
    const fit = (r) => {                      // the eye that sees the next r metres of the path
      let n = 0;
      for (let i = 0; i <= 12; i++) {
        pathAt(f.path, clamp(f.s - 0.8 + (r + 0.8) * i / 12, j0, j1), a2);
        pts[n++] = a2[0]; pts[n++] = AH; pts[n++] = a2[1];
      }
      if (near < 1e9 && (r === reach || near - f.s <= r) && (near <= j1 || j1 === len)) { pts[n++] = b2[0]; pts[n++] = AH; pts[n++] = b2[1]; }
      fitEye(yaw, pitch, k * as * 0.74, k * as * 0.74, k * 0.6, k * 0.66, pts, n / 3, 0.5, eye);
    };
    fit(reach);
    if (BIG && eye[2] > AIR.z1) {             // a wide crossing near the bow: the lens has no more room to back off, so look less far ahead or the arrow leaves the side
      let lo = 2, hi = reach;
      for (let i = 0; i < 8; i++) { const r = (lo + hi) / 2; fit(r); if (eye[2] > AIR.z1) hi = r; else lo = r; }
      fit(lo);
    }
    // never closer than 5.5 m: speed needs some floor rushing under the lens
    const cp = Math.cos(pitch), fx = Math.sin(yaw) * cp, fy = -Math.sin(pitch), fz = -Math.cos(yaw) * cp;
    const back = Math.max(0, 5.5 - ((x0 - eye[0]) * fx + (AH - eye[1]) * fy + (z0 - eye[2]) * fz));
    for (let i = 0; i < 3; i++) eye[i] -= back * (i === 0 ? fx : i === 1 ? fy : fz);
    const d = (eye[1] - AH) / -fy;             // the look point lies on the arrow's plane
    tgt[3] = eye[0] + fx * d; tgt[4] = AH; tgt[5] = eye[2] + fz * d;
    tgt[0] = clamp(eye[0], -AIR.x, AIR.x); tgt[1] = Math.max(AIR.y, eye[1]); tgt[2] = clamp(eye[2], AIR.z0, AIR.z1);
    tgt[FOV] = fov; tgt[ROLL] = -0.05 * dx;
    if (BIG) keepIn(tgt, x0, z0, 0.72);       // where a wall held the lens back
  }

  /** Turns pose p sideways just enough to keep the arrow at (x, z) off the side edges. edge: 1 = the screen's rim. */
  function keepIn(p, x, z, edge) {
    const ax = x - p[0], az = z - p[2], lx = p[3] - p[0], lz = p[5] - p[2], pit = Math.atan2(p[1] - p[4], Math.hypot(lx, lz)), hd = Math.max(0.5, Math.hypot(ax, az));
    const off = wrap(Math.atan2(ax, -az) - Math.atan2(lx, -lz)), dep = Math.max(0.5, hd * Math.cos(off) * Math.cos(pit) + (p[1] - AH) * Math.sin(pit));
    const lim = Math.asin(Math.min(1, edge * Math.tan(p[FOV] * RAD / 2) * W / H * dep / hd)), more = clamp(off - clamp(off, -lim, lim), -0.7, 0.7), c = Math.cos(more), s = Math.sin(more);
    p[3] = p[0] + lx * c - lz * s; p[5] = p[2] + lz * c + lx * s;
  }
  /** Calm motion in Big: the rest picture, slid along (x and z, no turn) far enough to keep the arrow in it. */
  function slidePose(f) {
    pathAt(f.path, f.s, a2); const third = ctx.view === 'third';
    const x = third ? a2[0] - BOW.x : a2[0] - clamp(a2[0], VIEW.x0 + 2.5, VIEW.x1 - 2.5), z = third ? a2[1] - BOW.z : Math.min(0, a2[1] - VIEW.z0 - 4);
    slid.set(base); slid[0] += x; slid[2] += z; slid[3] += x; slid[5] += z;
    if (third) { slid[0] = clamp(slid[0], -AIR.x, AIR.x); slid[1] = Math.max(slid[1], floorAt(slid[0], slid[2])); }
  }

  /* ---------- last break ---------- */
  function hidden(x, y, z, dx, dz) {          // does a blocker stand between the lens and the disc?
    const bl = ctx.stage.blocks || [];
    for (let i = 1; i < 12; i++) {
      const k = i / 12, px = x + (dx - x) * k, pz = z + (dz - z) * k, py = y + (AH - y) * k;
      for (const b of bl) if (py < BLOCK_H + 0.1 && gapTo(b, px, pz) < 0.15) return true;
    }
    return false;
  }
  function stageShot(i) {
    const d = ctx.stage.discs[i], as = W / H, base = Math.atan2(-SUN[0], -SUN[2]);   // azimuth facing the sun, from +z
    const k = Math.tan(27 * RAD) * Math.min(1, as * 1.05);
    shot.disc = i; shot.x = d.x; shot.z = d.z; shot.t = 0; shot.r = clamp(1.75 * (d.r ?? (ctx.stage.R || 0.93)) / 0.93 / k, 3.6, 7.5);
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
    for (const b of ctx.stage.blocks || []) g = Math.min(g, gapTo(b, x, z));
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
    tgt[0] = 1.5 + 1.5 * Math.sin(c * 0.11); tgt[1] = 2.9 - 0.95 * Math.cos(c * 0.13); tgt[2] = 18.4 - 1.5 * Math.sin(c * 0.09 + 0.6);
    tgt[3] = -0.7 + 0.9 * Math.sin(c * 0.08 + 1); tgt[4] = 3.5 - 0.35 * Math.cos(c * 0.13); tgt[5] = -8.5;
    tgt[FOV] = 46 + 8 * smooth(0.9, 0.45, W / H); tgt[ROLL] = 0.012 * Math.sin(c * 0.1);
  }
  function endPose(c) {                       // looks below the shards: they lie in the upper half, the card sits low
    if (ctx.reduced) { tgt.set(base); return; }
    const x = 2.3 * Math.sin(c * 0.13 + 0.5), z = 18.2 + 0.7 * Math.cos(c * 0.1);
    tgt[0] = x; tgt[1] = 2.75 + 0.35 * Math.sin(c * 0.16); tgt[2] = z;
    tgt[3] = x * 0.25; tgt[4] = -0.75; tgt[5] = 9.6; tgt[FOV] = 50 + 6 * smooth(0.9, 0.45, W / H); tgt[ROLL] = 0;
  }

  /* ---------- movers ---------- */
  function spring(T, dt) {                    // critically damped, with a speed limit: soft start, no overshoot
    const w = 2 / T, e = Math.exp(-w * dt), vmax = clamp(2.8 * (plan ? plan.speed : 12), 33, VMAX);   // slow arrows, slow lens
    for (let o = 0; o < N; o += 3) {
      const m = o === FOV ? 2 : 3; let k = 1;
      if (o < FOV) { const l = Math.hypot(cur[o] - tgt[o], cur[o + 1] - tgt[o + 1], cur[o + 2] - tgt[o + 2]); k = Math.min(1, vmax * T / Math.max(l, 1e-6)); }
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
    resize(); restPose(real);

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
      if (!f && mode === 'flight') tgt.set(base);
      if (dive < 1) { if (!BIG) slid.set(base); else if (f) slidePose(f); for (let i = 0; i < N; i++) tgt[i] = slid[i] + (tgt[i] - slid[i]) * dive; }
      let far = false;
      if (BIG && f && f.path.jumps) {         // Big: a portal can be 40 m away. The lens cuts there with the arrow, like the tail camera
        let n = 0; for (const j of f.path.jumps) if (j.s <= f.s) { n++; far = Math.hypot(j.to.x - j.from.x, j.to.z - j.from.z) > 8; }
        if (n <= leaps) far = false; leaps = n;
      }
      if (far && mode === 'flight') { cur.set(tgt); vel.fill(0); } else spring(mode === 'shatter' ? 0.34 : 0.14, real);
      if (BIG && f && mode === 'flight' && dive === 1) { pathAt(f.path, f.s, a2); keepIn(cur, a2[0], a2[1], 0.9); }   // the lens trails a sharp turn a little
      if (dive === 1 && cur[1] < 3) cur[1] = Math.max(cur[1], floorAt(cur[0], cur[2]));
    } else if (mode === 'aim') {
      cur.set(base); vel.fill(0);
    } else {
      if (mode === 'menu') menuPose(clock); else if (mode === 'end') endPose(clock); else tgt.set(base);
      const done = glide(real);
      if (ctx.view === 'third') cur[1] = Math.max(cur[1], overBlocks(cur[0], cur[2]));
      if (done && (mode === 'home' || mode === 'regrow')) { mode = 'aim'; cur.set(base); vel.fill(0); }
    }

    /* what the lens shows = pose, tail camera over it, breath, shake */
    overlay(real);
    if (mode === 'aim' && w === 0 && !ctx.reduced) {
      if (!dragging && !ctx.aim) sway += real;
      const k = 0.003 * Math.hypot(base[0] - base[3], base[1] - base[4], base[2] - base[5]) * smooth(0, 1.5, sway);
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
    const nr = w > 0 || ctx.view === 'third' ? NEAR : near0;
    if (cam.near !== nr) { cam.near = nr; shown = 0; }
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
  on('arrowend', () => {
    if (won) return;
    if (w === 1) { mode = 'aim'; cur.set(base); vel.fill(0); } else set('home');   // behind the tail camera nobody sees the cut: one clean way home
  });
  on('view', () => {                          // .6 s glide between the two rest poses
    if (mode !== 'aim' && mode !== 'home' && mode !== 'regrow') return;
    from.set(cur); fromV.set(vel); mode = 'home'; t = 0; dur = 0.6;
  });
  on('shotdone', () => { if (!won) set('home'); });
  on('stage', () => { won = false; dragging = false; plan = null; shot.disc = -1; if (mode !== 'aim') set('regrow'); });
  on('state', (e) => {
    const s = e && e.s;
    if (s === 'menu' || s === 'end' || s === 'flight' || s === 'regrow' && mode !== 'aim') set(s);
    else if (s === 'aim') { won = false; set('home'); }
  });

  resize(); restPose(0); tgt.set(base); cut();
  if (ctx.state === 'menu') { mode = 'menu'; menuPose(0); cut(); }
  update(0);
  return api;
}

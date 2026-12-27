// PURE: ball flight. No imports, no DOM, no three. World frame: CONTRACT section 2.
// Constants mirror config.js C (kept local so this module stands alone).
const R = 0.11, POST_R = 0.06, HALF = 3.66, BAR = 2.44, NET = 2.0, DT = 1 / 120, WALL_DIST = 9.15;
const DRAG_K = 0.06;      // T.drag 0.22 -> 0.0132 1/m (real football)
const MAGNUS_K = 0.0045;  // accel = K * magnus * spin(rad/s) * speed
const TAU = Math.PI * 2;
const STORM_SLIP = 0.6;    // 0 dry gloves .. 1 no rebound at all
const LATE_DIP = 14;       // m/s2 down once the late dip is tapped
const CORNER = { time: 0.25, low: 1.7, reach: 1.2, inside: 0.08 }; // cornerWide: last seconds, lowest ball, m along the bar from the post // admin default

// per shot: speed x, side spin x, top = base + gain*input.top + lean*|side|
const SHOTS = {
  curl:    { speed: 1,    side: 1,    base: 0,    gain: 0.8,  lean: 0.3 },
  banana:  { speed: 0.9,  side: 1.6,  base: 0,    gain: 0.7,  lean: 0.3 },
  dip:     { speed: 1,    side: 0.45, base: 0.75, gain: 0.45, lean: 0 },
  knuckle: { speed: 1,    side: 0.04, base: 0,    gain: 0.05, lean: 0 },
  driver:  { speed: 1.12, side: 0.3,  base: 0.1,  gain: 0.35, lean: 0 },
};

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const num = (v, d) => Number.isFinite(v) ? v : d;

function hash(n, k) {
  let h = Math.imul((n >>> 0) ^ Math.imul(k + 1, 0x9e3779b1), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Unit forward (ball -> goal centre) and screen-right on the ground. */
export function kickFrame(ball) {
  const d = Math.hypot(ball.x, ball.z) || 1;
  const f = [-ball.x / d, -ball.z / d];
  return { f, r: [-f[1], f[0]], d };
}

/** Consumes exactly 7 values from r, whatever the input. */
export function launch(input, node, mods, T, r) {
  const n = [];
  for (let i = 0; i < 7; i++) n.push(r ? r() * 2 - 1 : 0);
  const m = mods || {};
  // a custom shot (mods.shotDefs) is a SHOTS-shaped row plus `flight`, the built-in behaviours it borrows
  const D = m.shotDefs?.[input.shot];
  const shot = D || SHOTS[input.shot] ? input.shot : 'curl';
  const S = D || SHOTS[shot];
  const fl = D ? D.flight || [] : [shot];
  const quality = clamp(num(input.quality, 1), 0, 1);
  const e = num(T.inputError, 1) * num(m.errorMul, 1) * (1 - quality);

  const yaw = num(input.yaw, 0) + e * 0.07 * n[0];
  let pitch = clamp(num(input.pitch, 0.2) + e * 0.045 * n[1], 0.03, 0.55);
  if (fl.includes('driver')) pitch = Math.min(pitch, 0.12);
  const power = clamp(num(input.power, 0.6), 0, 1);
  const speed = (T.minSpeed + (T.maxSpeed - T.minSpeed) * power) * num(m.powerMul, 1) * S.speed * (1 + e * 0.07 * num(m.powerErrMul, 1) * n[2]);
  const side = clamp(num(input.side, 0) + e * 0.3 * n[3], -1, 1);
  const top = clamp(num(input.top, 0) + e * 0.25 * n[4], -1, 1);

  const bx = node.ball.x, bz = node.ball.z;
  const { f, r: rt, d } = kickFrame(node.ball);
  const c = Math.cos(yaw), sn = Math.sin(yaw);
  const hx = f[0] * c + rt[0] * sn, hz = f[1] * c + rt[1] * sn;
  const cp = Math.cos(pitch);
  const v = [hx * cp * speed, Math.sin(pitch) * speed, hz * cp * speed];

  const wSide = side * S.side * T.spinMax;
  const wTop = clamp(S.base + S.gain * top + S.lean * Math.abs(side), -1, 1.3) * T.spinMax;
  // w = -side*up - top*right(of the velocity); right of (hx,hz) is (-hz,hx)
  const w = [wTop * hz, -wSide, -wTop * hx];

  // knuckle wobble phases come from the node seed, so predict() matches; only bad strikes shift them
  const seed = num(node.seed, 1);
  const ph = [0, 1, 2].map(i => hash(seed, i) * TAU + e * 2.5 * n[5 + (i & 1)]);

  return {
    p: [bx, R, bz], v, w, t: 0, shot, alive: true, inGoal: false,
    z0: bz, dist: d, ph, late: fl.includes('dip'), wob: fl.includes('knuckle') ? (D?.wobble ?? 1) : 0, flipped: false, mag: null, touched: false, cool: {},
    dipNow: false, rat: !!r && num(m.rattle, 0) > 0 && hash(seed, 11) < m.rattle, // a plan (no rng) never knows a lucky rattle
  };
}

function segClosest(a, b, p) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  const l = dx * dx + dy * dy + dz * dz;
  const u = l ? clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy + (p[2] - a[2]) * dz) / l, 0, 1) : 0;
  return [a[0] + dx * u, a[1] + dy * u, a[2] + dz * u];
}

/** Push ball out to `min` from point q and bounce. Returns the normal if it was moving in, else null. */
function bounceOff(s, q, min, rest, keep) {
  const p = s.p, v = s.v;
  const dx = p[0] - q[0], dy = p[1] - q[1], dz = p[2] - q[2];
  const d2 = dx * dx + dy * dy + dz * dz;
  if (d2 >= min * min) return null;
  const d = Math.sqrt(d2);
  const n = d > 1e-6 ? [dx / d, dy / d, dz / d] : [0, 0, 1];
  p[0] = q[0] + n[0] * min; p[1] = q[1] + n[1] * min; p[2] = q[2] + n[2] * min;
  const vn = v[0] * n[0] + v[1] * n[1] + v[2] * n[2];
  if (vn >= 0) return null;
  for (let i = 0; i < 3; i++) v[i] = (v[i] - vn * n[i]) * keep - rest * vn * n[i];
  return { n, depth: d / min, speed: -vn };
}

const FRAME = [
  { a: [-HALF - POST_R, 0, 0], b: [-HALF - POST_R, BAR + POST_R, 0], type: 'post' },
  { a: [HALF + POST_R, 0, 0], b: [HALF + POST_R, BAR + POST_R, 0], type: 'post' },
  { a: [-HALF - POST_R, BAR + POST_R, 0], b: [HALF + POST_R, BAR + POST_R, 0], type: 'bar' },
];

function emit(out, s, type, speed, p) {
  out.push({ type, t: s.t, p: [...(p || s.p)], speed: speed ?? Math.hypot(...s.v) });
}

/** cornerWide: where the ball will cross the line, and the steady push that brings a near miss just inside the top corner. */
function cornerPull(s, h, env, T, wide) {
  const c = { ...s, p: [...s.p], v: [...s.v], w: [...s.w], cool: {} };
  const calm = { ...env, colliders: {}, mods: { ...env.mods, cornerWide: 0 } };
  for (let i = 0; i < 400 && c.alive && c.p[2] > 0.4; i++) substep(c, h, calm, T, []);
  if (!c.alive || c.v[2] > -3) return null;
  const left = Math.max(0, c.p[2]) / -c.v[2], time = c.t - s.t + left;
  const x = c.p[0] + c.v[0] * left, y = c.p[1] + c.v[1] * left - 0.5 * T.gravity * left * left, ax = Math.abs(x);
  if (y <= CORNER.low || y > BAR + wide || ax > HALF + wide || ax < HALF - CORNER.reach) return null;
  if (ax < HALF - R && y < BAR - R) return null; // going in on its own
  const tx = Math.sign(x) * Math.min(ax, HALF - R - CORNER.inside), ty = Math.min(y, BAR - R - CORNER.inside);
  return time > 0.02 ? [2 * (tx - x) / (time * time), 2 * (ty - y) / (time * time)] : null;
}

function substep(s, h, env, T, out) {
  const p = s.p, v = s.v, w = s.w, m = env.mods || {};
  const wm = num(T.windMul, 1) * num(m.windMul, 1);
  const wind = env.wind || [0, 0, 0];
  const rx = v[0] - wind[0] * wm, ry = v[1], rz = v[2] - wind[2] * wm;
  const kd = T.drag * DRAG_K * num(m.dragMul, 1) * Math.hypot(rx, ry, rz);
  const speed = Math.hypot(v[0], v[1], v[2]);
  const travelled = clamp((s.z0 - p[2]) / (s.z0 || 1), 0, 1);

  let ax = -kd * rx, ay = -T.gravity - kd * ry, az = -kd * rz;

  // Magnus: w x v. Vertical spin bends sideways, horizontal spin lifts or dips.
  const km = MAGNUS_K * T.magnus;
  const bend = km * num(m.bendMul, 1);
  let dip = km * num(m.dipMul, 1);
  if (s.late) { const u = clamp((travelled - 0.3) / 0.35, 0, 1); dip *= 0.2 + 1.9 * u * u * (3 - 2 * u); }
  ax += bend * (w[1] * v[2]) - dip * (w[2] * v[1]);
  ay += dip * (w[2] * v[0] - w[0] * v[2]);
  az += -bend * (w[1] * v[0]) + dip * (w[0] * v[1]);

  if (s.wob && !s.touched && speed > 8 && p[2] > 0) {
    const ramp = clamp(travelled * 2.5, 0, 1), A = 16 * T.knuckle * ramp * s.wob;
    const side = A * (Math.sin(s.t * 10 + s.ph[0]) * 0.8 + Math.sin(s.t * 17 + s.ph[1]) * 0.4);
    const hl = Math.hypot(v[0], v[2]) || 1;
    ax += -v[2] / hl * side; az += v[0] / hl * side;
    ay += A * 0.4 * Math.sin(s.t * 14 + s.ph[2]);
  }

  // magnet perk: late steer toward the nearer top corner
  const mg = num(m.magnet, 0);
  if (mg > 0 && !s.touched && p[2] > 0.3 && v[2] < -3) {
    const tta = p[2] / -v[2];
    if (tta < 0.7 && tta > 0.08) {
      const px = p[0] + v[0] * tta, py = p[1] + v[1] * tta - 0.5 * T.gravity * tta * tta;
      s.mag ??= px < 0 ? -1 : 1;
      const lim = 16 * mg;
      ax += clamp(mg * 2 * (s.mag * (HALF - 0.45) - px) / (tta * tta), -lim, lim);
      ay += clamp(mg * 2 * (BAR - 0.4 - py) / (tta * tta), -lim, lim);
    }
  }

  if (s.dipNow && !s.touched && p[2] > 0) ay -= LATE_DIP;

  const wide = num(m.cornerWide, 0);
  if (wide > 0 && !s.touched && p[2] > 0 && v[2] < -3) {
    if (s.pull === undefined && p[2] / -v[2] <= CORNER.time) s.pull = cornerPull(s, h, env, T, wide);
    if (s.pull) { ax += s.pull[0]; ay += s.pull[1]; }
  }

  const prevZ = p[2], prevX = p[0], prevY = p[1];
  v[0] += ax * h; v[1] += ay * h; v[2] += az * h;
  p[0] += v[0] * h; p[1] += v[1] * h; p[2] += v[2] * h;
  s.t += h;
  const decay = 1 - 0.25 * h;
  w[0] *= decay; w[1] *= decay; w[2] *= decay;

  if (m.doubleCurve && !s.flipped && !s.touched && p[2] < s.z0 * 0.5) { w[1] = -w[1] * 1.15; s.flipped = true; }

  // turf
  if (p[1] < R) {
    p[1] = R;
    const wet = num(env.wet, 0);
    if (v[1] < -0.9) {
      const hit = -v[1];
      v[1] = hit * T.bounce * (1 - 0.3 * wet);
      const keep = 0.84 * (1 - T.wetSlow * wet * 0.3);
      v[0] *= keep; v[2] *= keep;
      w[0] *= 0.5; w[1] *= 0.5; w[2] *= 0.5;
      emit(out, s, 'ground', hit);
    } else {
      v[1] = 0;
      const f = Math.max(0, 1 - h * (0.8 + T.wetSlow * wet));
      v[0] *= f; v[2] *= f;
      const hs = Math.hypot(v[0], v[2]), hn = Math.max(0, hs - 1.6 * h);
      if (hs > 0) { v[0] *= hn / hs; v[2] *= hn / hs; }
      w[0] *= 0.9; w[1] *= 0.9; w[2] *= 0.9;
    }
  }

  const c = env.colliders || {};
  // wall
  if (!m.ghostWall && !s.inGoal && c.wall) {
    for (const q of c.wall) {
      const y = clamp(p[1], q.y0, q.y1);
      const hit = bounceOff(s, [q.x, y, q.z], q.r + R, 0.3, 0.6);
      if (hit) {
        s.touched = true; w[0] *= 0.3; w[1] *= 0.3; w[2] *= 0.3;
        if (!(s.t < s.cool.wall)) emit(out, s, 'wall', speed);
        s.cool.wall = s.t + 0.25;
      }
    }
  }
  // keeper
  if (!s.inGoal && c.keeper) {
    for (const k of c.keeper) {
      // a storm or heavy ball skids off the gloves: less rebound, more of the shot carries on
      const slip = k.hands ? Math.max(num(env.slip, 0), num(m.heavy, 0)) : 0;
      const hit = bounceOff(s, segClosest(k.a, k.b, p), k.r + R, (k.hands ? 0.45 : 0.2) * (1 - slip), k.hands ? 0.7 + 0.3 * slip : 0.45);
      if (hit) {
        s.touched = true; w[0] *= 0.3; w[1] *= 0.3; w[2] *= 0.3;
        // a clean hit goes back out; a fingertip graze may still sneak in
        if (hit.depth < 0.8 - 0.3 * slip && v[2] < 0) v[2] = Math.abs(v[2]) * 0.3 + 1;
        if (!(s.t < s.cool.keeper)) emit(out, s, 'keeper', speed);
        s.cool.keeper = s.t + 0.3;
      }
    }
  }
  // posts and bar
  if (Math.abs(p[2]) < 0.4) {
    for (const g of FRAME) {
      const hit = bounceOff(s, segClosest(g.a, g.b, p), POST_R + R, 0.7, 0.9);
      if (hit) {
        s.touched = true;
        if (!(s.t < s.cool[g.type])) emit(out, s, g.type, hit.speed);
        s.cool[g.type] = s.t + 0.15;
        if ((m.postCounts || s.rat) && !s.inGoal) { // admin default: any woodwork kisses in
          const tx = clamp(p[0], -HALF + 0.7, HALF - 0.7) - p[0], ty = 1 - p[1], tz = -1.2 - p[2];
          const k = Math.max(9, Math.hypot(...v) * 0.6) / Math.hypot(tx, ty, tz);
          v[0] = tx * k; v[1] = ty * k + 1; v[2] = tz * k;
        }
      }
    }
  }

  // goal line
  if (!s.inGoal && prevZ > 0 && p[2] <= 0) {
    const u = prevZ / (prevZ - p[2]);
    const at = [prevX + (p[0] - prevX) * u, prevY + (p[1] - prevY) * u, 0];
    if (Math.abs(at[0]) < HALF && at[1] < BAR) { s.inGoal = true; emit(out, s, 'goal', speed, at); }
    else { s.alive = false; emit(out, s, 'out', speed, at); return; }
  }
  if (s.inGoal) {
    let net = false;
    if (p[2] < -NET + R) { p[2] = -NET + R; v[2] = Math.abs(v[2]) * 0.08; net = true; }
    if (Math.abs(p[0]) > HALF - R && p[2] < -R) { p[0] = Math.sign(p[0]) * (HALF - R); v[0] *= -0.08; net = true; }
    if (p[1] > BAR - R && p[2] < -R) { p[1] = BAR - R; v[1] = -Math.abs(v[1]) * 0.08; net = true; }
    if (p[2] > -R && v[2] > 0) { p[2] = -R; v[2] = 0; }
    if (net) {
      if (!s.netted) { s.netted = true; emit(out, s, 'net', speed); }
      v[0] *= 0.55; v[1] *= 0.7; v[2] *= 0.55; w[0] *= 0.2; w[1] *= 0.2; w[2] *= 0.2;
    }
  } else if (Math.abs(p[0]) > 30 || p[2] > 62 || p[2] < -6) {
    s.alive = false; emit(out, s, 'out', speed);
  }
}

/** Advance one tick. Mutates s, returns PhysEvent[]. */
export function step(s, dt, env, T) {
  const out = [];
  if (!s.alive) return out;
  const n = clamp(Math.ceil(Math.hypot(...s.v) * dt / 0.07), 1, 12);
  for (let i = 0; i < n && s.alive; i++) substep(s, dt / n, env, T, out);
  if (s.alive && (s.t > 6 || (s.p[1] <= R + 0.01 && Math.hypot(...s.v) < 0.35 && s.t > 0.3))) {
    s.alive = false; emit(out, s, 'stop');
  }
  return out;
}

export function envFor(node, mods) {
  return { wind: [num(node.wind?.x, 0), 0, num(node.wind?.z, 0)], wet: num(node.wet, 0), slip: node.type === 'storm' ? STORM_SLIP : 0, colliders: { wall: [], keeper: [] }, mods: mods || {} };
}

/** Error-free flight without wall or keeper. pts every 2nd tick, ends at the goal line. */
function flight(input, node, mods, T) {
  const s = launch({ ...input, quality: 1 }, node, mods, T, null);
  const env = envFor(node, mods);
  const pts = [[...s.p]];
  let end = null;
  for (let i = 1; s.alive && !end; i++) {
    const ev = step(s, DT, env, T);
    const line = ev.find(e => e.type === 'goal' || e.type === 'out');
    if (line) end = line;
    if (end) pts.push([...end.p]);
    else if (i % 2 === 0) pts.push([...s.p]);
  }
  return { pts, end, t: s.t };
}

/** The wind (m/s) that really acts on the ball; steady for the whole kick. */
export function windNow(node, mods, T) {
  const k = num(T?.windMul, 1) * num(mods?.windMul, 1);
  return { x: num(node?.wind?.x, 0) * k, z: num(node?.wind?.z, 0) * k };
}

export function predict(input, node, mods, T, frac = 1) {
  const { pts } = flight(input, node, mods, T);
  const n = clamp(Math.ceil(pts.length * clamp(frac, 0, 1)), 2, pts.length);
  const a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set(pts[i], i * 3);
  return a;
}

export function zoneOf(p) {
  if (Math.abs(p[0]) < HALF / 3) return 'centre';
  return (p[1] > BAR / 2 ? 'top-' : 'low-') + (p[0] < 0 ? 'left' : 'right');
}

export function classify(events, s) {
  const find = t => events.find(e => e.type === t);
  const offPost = events.some(e => e.type === 'post' || e.type === 'bar');
  const goal = find('goal');
  if (goal) return { outcome: 'goal', zone: zoneOf(goal.p), offPost };
  let outcome = 'short';
  const out = find('out');
  if (find('keeper')) outcome = 'saved';
  else if (offPost) outcome = 'post';
  else if (find('wall')) outcome = 'wall';
  else if (out && out.p[2] < 1) outcome = Math.abs(out.p[0]) >= HALF || out.p[1] < BAR ? 'wide' : 'over';
  else if (out) outcome = 'wide';
  else if (s && !s.alive && s.p[2] <= 0) outcome = 'wide';
  return { outcome, zone: null, offPost };
}

/** Wall cylinders where createWall should stand them; used only to plan bot kicks. */
function planWall(node, T, m) {
  const w = node.wall || {};
  const count = clamp((w.count || 0) + (w.count ? num(T.wallCountAdd, 0) : 0), 0, 8);
  const { f, r } = kickFrame(node.ball);
  const top = w.tall > 0 ? w.tall : 1.84 + (w.jump ? num(T.wallJump, 0.55) * num(m.wallJumpMul, 1) : 0);
  const out = [];
  for (let i = 0; i < count; i++) {
    const lat = num(w.offset, 0) + (i - (count - 1) / 2) * 0.5;
    out.push({ x: node.ball.x + f[0] * WALL_DIST + r[0] * lat, z: node.ball.z + f[1] * WALL_DIST + r[1] * lat, top });
  }
  return out;
}

/** Smallest gap (m) between a path and the wall; negative = blocked. */
function wallGap(pts, wall) {
  let gap = 9;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i];
    for (const q of wall) {
      const c = segClosest(a, b, [q.x, (a[1] + b[1]) / 2, q.z]);
      const side = Math.hypot(c[0] - q.x, c[2] - q.z) - 0.27 - R;
      const over = c[1] - R - q.top;
      gap = Math.min(gap, Math.max(side, over));
    }
  }
  return gap;
}

function solve(base, node, mods, T, tx, ty) {
  const { d } = kickFrame(node.ball);
  const inp = { ...base };
  let fl, miss = 99;
  for (let i = 0; i < 6; i++) {
    fl = flight(inp, node, mods, T);
    const p = fl.end ? fl.end.p : fl.pts[fl.pts.length - 1];
    const short = !fl.end;
    const ex = tx - p[0], ey = ty - p[1];
    miss = Math.hypot(ex, ey) + (short ? p[2] : 0);
    if (miss < 0.12) break;
    inp.yaw = clamp(inp.yaw + Math.atan2(ex, d), -0.8, 0.8);
    if (short) inp.power = clamp(inp.power + 0.1, 0, 1);
    else inp.pitch = clamp(inp.pitch + clamp(ey / d * 0.85, -0.1, 0.1), 0.03, 0.55);
  }
  return { inp, fl, miss };
}

/** Bot plan: corner away from the keeper, solve it, then add human error by skill. Uses 6 values of r. */
export function autoInput(node, mods, T, r, skill = 0.7) {
  const n = [];
  for (let i = 0; i < 6; i++) n.push(r() * 2 - 1);
  const m = mods || {};
  const shots = m.shots || ['curl'];
  const startX = num(node.keeper?.startX, 0);
  const away = Math.abs(startX) > 0.15 ? -Math.sign(startX) : (n[0] < 0 ? -1 : 1);
  const zone = node.zone;
  const sides = zone ? [zone.endsWith('left') ? -1 : 1] : [away, -away];
  const tys = zone ? [zone.startsWith('top') ? 1.85 : 0.55] : [1.8, 0.6];
  const wall = planWall(node, T, m);
  const far = kickFrame(node.ball).d > 24;
  const tries = [];
  for (const sx of sides) {
    const tx = sx * (zone ? 2.6 : HALF - 0.65);
    for (const ty of tys) {
      // curl in toward the far corner: spin away from the target side, swinging out then back
      for (const side of [-sx * 0.75, sx * 0.6]) tries.push({ tx, ty, shot: 'curl', side, power: 0.58, top: 0.3, pitch: 0.24, sx });
      // from range the kick has to be struck harder: a human winds up the power bar
      if (far) for (const side of [-sx * 0.6, sx * 0.4]) tries.push({ tx, ty, shot: 'curl', side, power: 0.85, top: 0.3, pitch: 0.2, sx });
    }
  }
  if (shots.includes('dip')) tries.push({ tx: away * 2.9, ty: 1.7, shot: 'dip', side: 0, power: 0.6, top: 0.5, pitch: 0.28, sx: away });
  if (far && shots.includes('knuckle')) tries.push({ tx: away * 2.7, ty: 1.4, shot: 'knuckle', side: 0, power: 0.85, top: 0, pitch: 0.2, sx: away });
  if (shots.includes('driver') && (far || !wall.length)) tries.push({ tx: away * 3, ty: 0.6, shot: 'driver', side: 0, power: 0.9, top: 0, pitch: 0.08, sx: away });

  let best = null, bestScore = -1e9;
  for (const c of tries) {
    const base = { yaw: Math.atan2(c.tx, node.ball.z) * 0.5, pitch: c.pitch, power: c.power, side: c.side, top: c.top, shot: c.shot, quality: 1 };
    // a knuckle's wobble cannot be foreseen, so it is aimed against some other wobble
    const s = solve(base, (m.shotDefs?.[c.shot]?.flight || [c.shot]).includes('knuckle') ? { ...node, seed: (num(node.seed, 1) ^ 0x5bd1e995) >>> 0 } : node, m, T, c.tx, c.ty);
    const gap = wall.length && !m.ghostWall ? wallGap(s.fl.pts, wall) : 1;
    const score = -Math.min(s.miss, 8) * 6 + Math.min(gap, 0.3) * 12 - s.fl.t * (far ? 8 : 2) + (c.sx === away ? 1.5 : 0);
    if (score > bestScore) { bestScore = score; best = s.inp; }
    if (!far && best && score > 0 && gap > 0.25 && c.sx === away) break;
  }

  // no hand is perfect: even the best player keeps a floor of error, and a bad one is not hopeless
  const e = 0.18 + 0.55 * (1 - clamp(skill, 0, 1));
  return {
    yaw: best.yaw + n[1] * 0.17 * e,
    pitch: clamp(best.pitch + n[2] * 0.11 * e, 0.03, 0.55),
    power: clamp(best.power + n[3] * 0.15 * e, 0, 1),
    side: clamp(best.side + n[4] * 0.35 * e, -1, 1),
    top: clamp(best.top + n[5] * 0.3 * e, -1, 1),
    shot: best.shot,
    quality: clamp(1 - e * 0.95, 0, 1),
  };
}

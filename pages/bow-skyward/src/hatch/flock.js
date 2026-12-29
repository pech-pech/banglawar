// Hatch mode: where the flyers go (maker FLOCK). Pure maths: no three, no DOM, no allocation in step().
// Born in the air (a miss): get clear of the rock, then circle in front of the archer's station, wherever that is now.
// Born on land: stand on folded wings on the spot, run, then low slow circles round that spot for good.
import { TAU, clamp, mulberry32, groundY, rimR, ISLANDS, LANDS, ISLETS, BIG } from '../layout.js';

const PI = Math.PI;
const RA = LANDS.map((I) => I.R * 1.18 + 6);              // horizontal keep-out round the hanging rock
export const STAND = 4, RUN = 1;                            // on land: seconds stood (once stepped), then the take-off run
const SHY = 58;                                             // metres: from here a flyer turns away from a pterosaur at work // admin default
const frac = (v) => v - Math.floor(v);
const wrap = (a) => a - TAU * Math.round(a / TAU);

/** Index in LANDS of the land whose rock column is nearest (negative gap = inside it). */
function nearest(x, z) {
  let best = 0, gap = Infinity;
  for (let k = 0; k < LANDS.length; k++) { const q = Math.hypot(x - LANDS[k].c[0], z - LANDS[k].c[2]) - RA[k]; if (q <= gap) { gap = q; best = k; } }
  return best;
}

export function createFlock(ctx) {
  const R = mulberry32(9173);
  let n = 0; // births so far: spreads heights and lanes so they do not stack
  const flyY = () => { const v = ctx?.tw?.('hatchFlyY'); return Number.isFinite(v) ? v : 30; };

  function start(item, vel) {
    const m = item.m || (item.m = {});
    const i = nearest(item.x, item.z), I = LANDS[i], dx = item.x - I.c[0], dz = item.z - I.c[2], d = Math.hypot(dx, dz);
    let vx = vel ? vel.x || 0 : 0, vy = vel ? vel.y || 0 : 0, vz = vel ? vel.z || 0 : 0;
    const vh = Math.hypot(vx, vz), out = d > 0.5 ? Math.atan2(dx, dz) : vh > 0.1 ? Math.atan2(vx, vz) : R() * TAU;
    n++;
    m.t = R() * 7; m.born = m.t; m.wy = 0; m.wg = 0; m.g = 0; m.v = 9; m.run = 0; m.wait = 0; m.islet = -1; m.dir = R() < 0.5 ? -1 : 1;
    // the lane in front of the station: how far out, how far aside, how wide, how deep, how high, how fast
    m.fd = 72 + 13 * R(); m.side = (frac(n * 0.381966) - 0.5) * 16; m.ax = 17 + 11 * frac(n * 0.7548777 + R() * 0.1); m.az = 19 + 11 * R();
    m.alt = 14 + 13 * frac(n * 0.618034); m.spd = 8 + 3 * R();
    // the low ring round a birth spot
    m.hx = item.x; m.hy = item.y; m.hz = item.z; m.ring = 13 + 6 * frac(n * 0.618034); m.up = 9 + 4 * frac(n * 0.381966);
    const gy = groundY(item.x, item.z), under = d < RA[i] && item.y < I.c[1] + 8 && (gy === null || item.y < gy - 2);
    let yaw = vh > 0.1 ? Math.atan2(vx, vz) : out;
    if (!item.air) { // born on land: stands where it is, as it faces
      for (let k = 0; k < ISLETS.length; k++) { const L = ISLETS[k]; if (Math.hypot(item.x - L.x, item.z - L.z) < L.r * 1.2 && Math.abs(item.y - L.y) < 4) m.islet = k; }
      m.clear = -1e9; // height it must reach over its own spot before the ring opens out
      if (BIG && m.islet < 0) for (let k = 0; k < 96; k++) { // buttes and walls beside it: the ring goes over them
        const a = (k % 24) / 24 * TAU, q = k < 24 ? m.ring * 0.5 : m.ring + 7 * (Math.floor(k / 24) - 1), g = groundY(item.x + Math.sin(a) * q, item.z + Math.cos(a) * q);
        if (g !== null && g - item.y + 6 > m.up) { m.up = g - item.y + 6; m.clear = g + 2; }
      }
      m.mode = 0; m.v = 0; item.pitch = 0; item.roll = 0; item.walk = 0; item.phase = 0; item.idle = 0;
      return;
    }
    m.mode = 2; m.g = clamp(Math.atan2(vy, vh || 1), -0.45, 0.5);
    if (d < RA[i] + 10 && item.y < I.c[1] + 9 && (gy === null || item.y < gy)) yaw = out;
    if (under && d < I.R * 0.95) {
      m.g = -0.6; m.v = 16;
      const q = (I.c[1] + 10 - item.y) / I.depth; // inside the stone tip itself: drop out below it, hidden in the cloud // admin default
      if (q > 0 && q < 1 && d < rimR(I, Math.atan2(dz, dx)) * 0.95 * Math.pow(Math.min(1, (1 - q) / 0.91), 1.28)) item.y = I.c[1] - I.depth - 2;
    }
    if (item.air) for (let k = 0; k < ISLETS.length; k++) { // born beside or under a small rock: face away from it
      const L = ISLETS[k], ux = item.x - L.x, uz = item.z - L.z;
      if (Math.hypot(ux, uz) < L.r * 1.25 + 4 && item.y < L.y + 3 && item.y > L.y - 2.3 * L.r - 10) { const u = Math.hypot(ux, uz) || 1, near = d < RA[i] + 4 && item.y < I.c[1] + 9 ? 0.7 / (d || 1) : 0; // and from the big cliff beside it
        item.yaw = yaw = Math.atan2(ux / u + dx * near, uz / u + dz * near); m.g = Math.min(m.g, 0); }
    }
    item.yaw = yaw; item.pitch = -m.g; item.roll = 0; item.walk = 1; item.phase = R(); item.idle = 0;
  }

  function step(item, dt, items) {
    const m = item.m;
    if (!(dt > 0)) return;
    if (dt > 0.1) dt = 0.1;
    m.t += dt;
    const x = item.x, y = item.y, z = item.z;
    item.phase = (item.phase + dt * 0.75) % 1;

    if (m.mode === 0) { // stands on folded wings, then runs
      if (m.wait < STAND) { m.wait += dt; item.walk = 0; item.phase = 0; return; }
      m.run += dt; m.v = Math.min(8, m.v + 8 * dt); item.walk = 1;
      const nx = x + Math.sin(item.yaw) * m.v * dt, nz = z + Math.cos(item.yaw) * m.v * dt;
      const L = m.islet >= 0 ? ISLETS[m.islet] : null;
      const gy = L ? (Math.hypot(nx - L.x, nz - L.z) < L.r ? y : null) : groundY(nx, nz);
      item.x = nx; item.z = nz; if (gy !== null) item.y = gy;
      if (m.run >= RUN || gy === null) { // lift off; from here y is the body centre
        m.mode = 3; item.air = true; item.y += (item.h || 1) * 0.5; m.g = 0.15; // admin default
      }
      item.pitch = -m.g;
      return;
    }

    const hx = Math.sin(item.yaw), hz = Math.cos(item.yaw);
    const i = nearest(x, z), I = LANDS[i], ix = x - I.c[0], iz = z - I.c[2], d = Math.hypot(ix, iz), out = d > 0.5 ? Math.atan2(ix, iz) : item.yaw;
    const gy = groundY(x, z), under = m.mode === 2 && d < RA[i] && y < I.c[1] + 8 && (gy === null || y < gy - 0.5);
    let yawd, gd, vd;

    if (under) { // get clear of the rock first: straight out, and below the hanging tips
      yawd = out;
      const low = I.c[1] - I.depth * 1.3;
      gd = d < I.R * 0.75 ? clamp((low - y) * 0.1, -0.6, 0) : d < I.R * 0.95 ? 0.05 : 0.4;
      vd = 34;
    } else {
      if (m.mode === 3) { // low and slow round the birth spot
        const ux = x - m.hx, uz = z - m.hz, u = Math.hypot(ux, uz), o = u > 0.5 ? Math.atan2(ux, uz) : item.yaw;
        yawd = o + m.dir * (PI / 2 + clamp((u - (y < m.clear ? 5 : m.ring)) / 7, -1.3, 1.1)); // beside a butte: up first, then out
        gd = clamp((m.hy + m.up - y) * 0.15, -0.3, 0.5);
        vd = 6.5 + (m.spd - 8) * 0.5;
      } else { // the lane in front of the archer, whichever station that is now
        const st = ISLANDS[ctx?.station || 0].station, fx = -Math.sin(st.yaw), fz = -Math.cos(st.yaw);
        const cx = st.x + fx * m.fd - fz * m.side, cz = st.z + fz * m.fd + fx * m.side, cy = st.y + m.alt * flyY() / 30;
        const a = (x - cx) * -fz + (z - cz) * fx, b = (x - cx) * fx + (z - cz) * fz; // aside, ahead
        const th = Math.atan2(a / m.ax, b / m.az) + m.dir * 18 / ((m.ax + m.az) / 2);
        const sa = Math.sin(th) * m.ax, sb = Math.cos(th) * m.az;
        const dc = Math.hypot(x - cx, z - cz), off = dc - Math.max(m.ax, m.az), rise = cy - y;
        yawd = off > 15 ? Math.atan2(cx - x, cz - z) : Math.atan2(cx - fz * sa + fx * sb - x, cz + fx * sa + fz * sb - z);
        gd = clamp((rise + 1.5 * Math.sin(m.t * 0.31)) * 0.1, -0.5, 0.62);
        vd = clamp(m.spd + Math.max(off * 0.8, (rise - 8) * 0.8), m.spd, 44); // hurry while far
        if (Math.abs(wrap(yawd - item.yaw)) > 0.8) vd = Math.min(vd, Math.max(m.spd, dc * 0.55)); // and slow to turn onto it
      }
      // keep well over the ground, looking ahead
      if (d < RA[i] + 20 && (y > I.c[1] + 8 || (gy !== null && y > gy - 0.5))) {
        const a = groundY(x + hx * 14, z + hz * 14), b = groundY(x + hx * 28, z + hz * 28);
        const floor = Math.max(gy === null ? -99 : gy, a === null ? -99 : a, b === null ? -99 : b) + 6;
        if (y < floor) gd = Math.max(gd, Math.min(0.6, (floor - y) * 0.15));
      }
    }

    // flyers give each other room
    if (items && !under) for (let k = 0; k < items.length; k++) {
      const o = items[k];
      if (o === item || o.kind !== 'flyer' || !o.air || o.dying) continue;
      const ox = o.x - x, oy = o.y - y, oz = o.z - z, q = ox * ox + oy * oy + oz * oz;
      if (q > 144) continue;
      const w = 1 - Math.sqrt(q) / 12;
      yawd += (ox * hz - oz * hx > 0 ? -0.35 : 0.35) * w; // other on the left: turn right
      gd += (oy > 0 ? -0.3 : 0.3) * w;
    }

    // small floating rocks: over them or round them
    for (let k = 0; k < ISLETS.length; k++) {
      if (m.mode === 3 && k === m.islet) continue; // its own rock: already circling above it
      const L = ISLETS[k], ux = x - L.x, uz = z - L.z, u = Math.hypot(ux, uz), rk = L.r * 1.25 + 4;
      const bot = L.y - 2.3 * L.r - 10, top = L.y + 9;
      if (u > rk + 40 || y < bot || y > top + 4) continue;
      const o = Math.atan2(ux, uz), side = wrap(item.yaw - o) < 0 ? -1 : 1;
      const ahead = -(ux * hx + uz * hz), miss = Math.abs(ux * hz - uz * hx);
      if (u < rk) { yawd = o + side * (y < L.y ? 0.2 : 0.9); gd = y > L.y - 1 ? Math.max(gd, 0.55) : Math.min(gd, -0.1); }
      else if (ahead > 0 && miss < rk + 8 && y < top) { // round it, and over its top or under its tip, whichever is nearer
        if (miss < rk + 3) yawd = o + side * (PI - Math.asin(Math.min(1, (rk + 5) / u)));
        if (y > L.y - 1.2 * L.r) gd = Math.max(gd, 0.55); else if (y > L.y - 2.3 * L.r - 3) gd = Math.min(gd, -0.35);
      }
    }

    // a pterosaur at work (hatchfight.js): nobody within 20 m of it or of the loser, so turn off early, from where both will be soon
    const shy = ctx?.hatchClear;
    if (shy && shy.n > 0 && !under) for (let k = 0; k < shy.n; k++) {
      const p = shy.pts[k], v = Math.cos(m.g) * m.v, rx = x - p.x, ry = y - p.y, rz = z - p.z, sx = hx * v - p.vx, sy = Math.sin(m.g) * m.v - p.vy, sz = hz * v - p.vz;
      const T = clamp(-(rx * sx + ry * sy + rz * sz) / (sx * sx + sy * sy + sz * sz + 0.01), 0, 4), ax = rx + sx * T, ay = ry + sy * T, az = rz + sz * T, q = Math.min(Math.hypot(ax, ay, az), Math.hypot(rx, ry, rz) - 6);
      if (q > SHY) continue;
      const w = clamp((SHY - q) / 20, 0, 1), away = Math.hypot(ax, az) > 1 ? Math.atan2(ax, az) : Math.atan2(rx, rz);
      yawd = item.yaw + wrap(yawd - item.yaw) * (1 - w) + wrap(away - item.yaw) * w; gd += ((ay >= 0 ? 0.5 : -0.15) - gd) * w; vd = Math.max(vd, 8 + 22 * w);
    }

    // the big islands come last, they win: straight out from under, or slide past a cliff ahead while low
    if (under) yawd = out;
    else if (m.mode === 2) for (let k = 0; k < LANDS.length; k++) {
      const J = LANDS[k], ux = x - J.c[0], uz = z - J.c[2], u = Math.hypot(ux, uz);
      if (y < J.c[1] + 9 && u < RA[k] + 22 && (gy === null || y < gy) && Math.sin(yawd) * ux + Math.cos(yawd) * uz < (u < RA[k] + 6 ? u * 0.25 : -u * 0.25)) {
        const o = Math.atan2(ux, uz); yawd = o + (wrap(item.yaw - o) < 0 ? -1.35 : 1.35);
      }
    }

    // ease the turn and the climb: together never above 1.5 rad/s
    const wy = clamp(wrap(yawd - item.yaw) * 2.2, -1.15, 1.15), wg = clamp((clamp(gd, -0.6, 0.6) - m.g) * 1.8, -0.8, 0.8);
    m.wy += clamp(wy - m.wy, -3 * dt, 3 * dt);
    m.wg += clamp(wg - m.wg, -3 * dt, 3 * dt);
    item.yaw = wrap(item.yaw + m.wy * dt);
    m.g = clamp(m.g + m.wg * dt, -0.62, 0.62);
    m.v += clamp(vd - m.v, -16 * dt, (under || m.t - m.born > 1 ? 24 : 6) * dt);
    const c = Math.cos(m.g) * m.v * dt;
    item.x = x + Math.sin(item.yaw) * c; item.z = z + Math.cos(item.yaw) * c; item.y = y + Math.sin(m.g) * m.v * dt;
    item.pitch = -m.g;
    item.roll += (clamp(-m.wy * 0.65, -0.65, 0.65) - item.roll) * Math.min(1, 3 * dt);
    const beat = m.g > 0.08 || vd - m.v > 1.5 || vd > 20 || m.t % 7 < 2.6 ? 1 : 0; // beat, then glide
    item.walk += clamp(beat - item.walk, -1.6 * dt, 2.5 * dt);
  }

  return { start, step };
}

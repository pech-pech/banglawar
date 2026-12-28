// The rules, pure: no THREE, no DOM. Port of pages/bow-ricochet/js/game-b.js (trace, cast, passes, ring,
// multipliers, layout) in metres on YARD. z is the old y. This is the only truth about a shot.
import { YARD, ZONE_Z, BOW, DISC_COUNT, DISC_R, BLOCK_T, BLOCK_H, AH, RUNES_SIDE, RUNES_FAR, WORLD, BIG, NEED, VIEW, HALLS, HALL_WALLS, mulberry32, clamp } from './layout.js';
import { countFor, placeBarriers, castBarriers, ringCross, portalAt, portalOut, placeBig } from './barriers.js';

export const RULES = { bounces: BIG ? 8 : 2, flightLen: BIG ? 2 : 2.2, bounceMult: 1, hitMult: 1, discR: 1, blockers: 2, arrows: 4, spareBonus: 15, speed: BIG ? 9 : 12 };
export const MAX_FLIGHT_S = BIG ? 22 : 14;      // only a guard for very long tweaked flights: past it the arrow gets faster
export const ICE_CAP = 3;             // most speed a flight can gain from ice walls
const EPS = 3e-8;          // 1e-6 px of the old game, in metres
const FLAT = 1e-9;         // direction part that counts as zero
const DISC_GAP = 0.43, BLOCK_GAP = 0.25, WALL_GAP = 0.19;   // old 14, 8 and 6 px
const MIRROR_W = [1.5, 2.1], MIRROR_T = 0.3;      // a mirror is thinner than a wall, so it is nearly always a face that answers
const FORGE_DISC = 1.1;                           // two layers to break with the same four arrows: a little more glass to hit
// A blocker hides this much behind it in the aim view. Tilt 53 is the ray to mid-yard; on the 22 m yard the ray to the
// far end is flatter (46 deg on every screen shape), so the gap is taken there.
const HIDE_GAP = (BLOCK_H - AH) / Math.tan(46 * Math.PI / 180) + 0.05;

/** 1..10 inside the disc, 0 outside. */
export function ringScore(d, r) {
  if (!(r > 0) || d > r) return 0;
  return Math.max(1, Math.min(10, 10 - Math.floor(d / r * 10)));
}

/* ---- the clock of a stage (slice 3) ----
   stage.t runs while no arrow flies (tick) and follows the arrow's path length in flight (flyTo), so slow motion, holding
   and skipping slow the glass with the arrow. stage.still = clock time spent in flights: mirrors do not turn in it.
   Hall and fields stages have no clock and none of these fields. */
/** Where a sliding disc is in its range, -1..1: the one offset the clock, movingPasses and the layout ranges go by.
 *  World drift has no `from`. Score discs stand still while from = null (plants up) and start softly, over 1 s, at from. */
export function sway(m, t) {
  if (m.from === undefined) return Math.sin(m.w * t + m.ph);
  const u = m.from === null ? 0 : t - m.from;
  if (!(u > 0)) return 0;
  return Math.sin(m.w * u + m.ph) * (u < 1 ? u * u * (3 - 2 * u) : 1);
}
/** A disc's own radius: only score stages give one. */
export const discR = (stage, d) => d.r ?? stage.R;
function setClock(stage, t) {
  stage.t = t;
  for (const d of stage.discs) if (d.drift) { const k = sway(d.drift, t); d.x = d.x0 + d.drift.ax * k; d.z = d.z0 + d.drift.az * k; }
}
/** Time passes with no arrow in the air. */
export function tick(stage, dt) {
  if (stage.t === undefined) return;
  setClock(stage, stage.t + dt);
  for (const b of stage.blocks) if (b.kind === 'mirror') b.ang = b.ang0 + b.rate * (stage.t - stage.still);
}
/** The stage as it stands when the planned arrow has flown s metres. */
export function flyTo(stage, plan, s) {
  if (stage.t === undefined) return;
  const ds = s / plan.speed;
  stage.still = plan.still + ds;
  setClock(stage, plan.t0 + ds);
}
/** One planned event becomes fact on the stage. play.js does it event by event, bots all at once with settle(). */
export function applyEvent(stage, e) {
  if (e.type === 'break') stage.discs[e.disc].up = false;
  else if (e.type === 'cover') {
    const d = stage.discs[e.disc];
    d.cover = false;
    if (d.drift && d.drift.from === null) d.drift = { ...d.drift, from: stage.t };   // a copy: shallow copies of a stage share it
  }
  else if (e.type === 'lid') stage.discs[e.disc].lid = false;
  else if (e.type === 'lantern') stage.lanterns[e.i].lit = true;
}
export function settle(stage, plan) { for (const e of plan.events) { flyTo(stage, plan, e.at); applyEvent(stage, e); } flyTo(stage, plan, plan.path.len); }

/* Ray against a round trunk: the true normal goes into h. */
function castRound(b, x, z, dx, dz, h) {
  const px = b.cx - x, pz = b.cz - z, along = px * dx + pz * dz;
  if (along <= 0) return;
  const side = px * dz - pz * dx, k = b.r * b.r - side * side;
  if (k <= 0) return;
  const half = Math.sqrt(k), t = Math.max(0, along - half);
  if (along - half < -EPS || 2 * half <= EPS || t >= h.t) return;
  const nx = (dx * t - px) / b.r, nz = (dz * t - pz) / b.r, l = Math.hypot(nx, nz);
  h.t = t; h.nx = nx / l; h.nz = nz / l; h.block = b;
}
/* Ray against a box turned by ang about its middle: the slab test in the box's own axes. ang turns +x toward +z. */
function castTurned(b, x, z, dx, dz, h) {
  const c = Math.cos(b.ang), s = Math.sin(b.ang), rx = x - b.cx, rz = z - b.cz;
  const px = rx * c + rz * s, pz = rz * c - rx * s, ux = dx * c + dz * s, uz = dz * c - dx * s;
  let ax = -Infinity, bx = Infinity, az = -Infinity, bz = Infinity;
  if (Math.abs(ux) < FLAT) { if (Math.abs(px) >= b.w / 2) return; }
  else { const m = -px / ux, n = b.w / 2 / Math.abs(ux); ax = m - n; bx = m + n; }
  if (Math.abs(uz) < FLAT) { if (Math.abs(pz) >= b.h / 2) return; }
  else { const m = -pz / uz, n = b.h / 2 / Math.abs(uz); az = m - n; bz = m + n; }
  const enter = Math.max(ax, az), exit = Math.min(bx, bz);
  if (enter < -EPS || exit <= enter + EPS || enter >= h.t) return;
  const nx = ax >= az - EPS ? -Math.sign(ux) : 0, nz = az >= ax - EPS ? -Math.sign(uz) : 0, l = Math.hypot(nx, nz) || 1;
  h.t = Math.max(0, enter); h.nx = (nx * c - nz * s) / l; h.nz = (nx * s + nz * c) / l; h.block = b;
}

const odd = { t: 0, nx: 0, nz: 0, block: null };
/** Nearest surface along a unit ray: yard walls from inside, blockers from outside. block = -1 for a wall.
 *  A round trunk or a turned mirror gives its normal in nx, nz; straight surfaces give fx, fz as before. */
export function cast(x, z, dx, dz, blocks) {
  const tx = dx > FLAT ? (YARD.x1 - x) / dx : dx < -FLAT ? (YARD.x0 - x) / dx : Infinity;
  const tz = dz > FLAT ? (YARD.z1 - z) / dz : dz < -FLAT ? (YARD.z0 - z) / dz : Infinity;
  let t = Math.max(0, Math.min(tx, tz)), fx = tx <= tz + EPS, fz = tz <= tx + EPS, block = -1, curved = false, nx = 0, nz = 0;
  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i];
    if (b.kind === 'round' || b.kind === 'mirror') {
      odd.t = t; odd.block = null;
      (b.kind === 'round' ? castRound : castTurned)(b, x, z, dx, dz, odd);
      if (odd.block) { t = odd.t; nx = odd.nx; nz = odd.nz; curved = true; fx = fz = false; block = i; }
      continue;
    }
    let ax, bx, az, bz, s;
    if (Math.abs(dx) < FLAT) { if (x <= b.x || x >= b.x + b.w) continue; ax = -Infinity; bx = Infinity; }
    else { ax = (b.x - x) / dx; bx = (b.x + b.w - x) / dx; if (ax > bx) { s = ax; ax = bx; bx = s; } }
    if (Math.abs(dz) < FLAT) { if (z <= b.z || z >= b.z + b.h) continue; az = -Infinity; bz = Infinity; }
    else { az = (b.z - z) / dz; bz = (b.z + b.h - z) / dz; if (az > bz) { s = az; az = bz; bz = s; } }
    const enter = Math.max(ax, az), exit = Math.min(bx, bz);
    if (enter < -EPS || exit <= enter + EPS || enter >= t) continue;
    t = Math.max(0, enter);
    fx = ax >= az - EPS;
    fz = az >= ax - EPS;
    block = i; curved = false;
  }
  return curved ? { t, fx, fz, block, nx, nz } : { t, fx, fz, block };
}

function bounceInfo(x, z, dx, dz, hit, s, seg) {
  if (hit.nx !== undefined) return { s, seg, x, z, nx: hit.nx, nz: hit.nz, kind: 'block', block: hit.block, wall: '', idx: -1 };
  let nx = hit.fx ? -Math.sign(dx) : 0, nz = hit.fz ? -Math.sign(dz) : 0;
  const l = Math.hypot(nx, nz) || 1;
  nx /= l; nz /= l;
  if (hit.block >= 0) return { s, seg, x, z, nx, nz, kind: 'block', block: hit.block, wall: '', idx: -1 };
  const wall = hit.fx ? (dx < 0 ? 'L' : 'R') : (dz < 0 ? 'F' : 'N');
  const idx = hit.fx ? clamp(Math.floor((z - YARD.z0) / YARD.h * RUNES_SIDE), 0, RUNES_SIDE - 1)
    : clamp(Math.floor((x - YARD.x0) / YARD.w * RUNES_FAR), 0, RUNES_FAR - 1);
  return { s, seg, x, z, nx, nz, kind: wall === 'N' ? 'near' : 'wall', block: -1, wall, idx };
}

/** Whole flight as straight segments {x,z,dx,dz,len,s0}; bounces[k] sits where segs[k+1] starts.
 *  live = {list, t0, speed}: barriers in the way too (traceLive); there a bounce sits where segs[bounce.seg] starts. */
export function trace(x, z, angle, maxBounce, maxLen, blocks, live) {
  if (live && live.list && live.list.length) return traceLive(x, z, angle, maxBounce, maxLen, blocks, live);
  let dx = Math.cos(angle), dz = Math.sin(angle), total = 0;
  const segs = [], bounces = [];
  for (let guard = 0; guard < 64 && total < maxLen - EPS; guard++) {
    const hit = cast(x, z, dx, dz, blocks);
    const len = Math.min(hit.t, maxLen - total);
    segs.push({ x, z, dx, dz, len, s0: total });
    total += len;
    x += dx * len; z += dz * len;
    if (len < hit.t || bounces.length >= maxBounce || total >= maxLen) break;
    bounces.push(bounceInfo(x, z, dx, dz, hit, total, bounces.length + 1));
    if (hit.nx !== undefined) {
      const k = 2 * (dx * hit.nx + dz * hit.nz);
      dx -= k * hit.nx; dz -= k * hit.nz;
      const l = Math.hypot(dx, dz);
      dx /= l; dz /= l;
      continue;
    }
    if (hit.fx) dx = -dx;
    if (hit.fz) dz = -dz;
  }
  return { segs, len: total, bounces };
}

/* The same flight past barriers. They stand where the clock t0 + s / speed says; speed Infinity = frozen (aim line).
   Free bounces and portals cost no bounce. path.jumps = [{seg, s, bar, from, to}], only there when a portal was used. */
const MAX_SEGS = 400;
const BUMPED = 1e-3;          // least part of its speed with which an arrow leaves a moving face
function traceLive(x, z, angle, maxBounce, maxLen, blocks, { list, t0 = 0, speed = Infinity }) {
  let dx = Math.cos(angle), dz = Math.sin(angle), total = 0, used = 0, skip = -1, jump = false;
  const segs = [], bounces = [], jumps = [], moving = Number.isFinite(speed);
  while (segs.length < MAX_SEGS && total < maxLen - EPS) {
    const hit = cast(x, z, dx, dz, blocks), far = Math.min(hit.t, maxLen - total);
    const bar = castBarriers(x, z, dx, dz, far, list, t0, total, speed, skip), end = bar ? bar.t : hit.t, len = Math.min(end, maxLen - total);
    const seg = { x, z, dx, dz, len, s0: total };
    if (jump) seg.jump = true;
    segs.push(seg);
    jump = false; skip = -1;
    total += len;
    x += dx * len; z += dz * len;
    if (len < end || total >= maxLen) break;
    if (bar) {
      const { nx, nz } = bar, free = !!bar.free;
      if (!free && used >= maxBounce) break;
      if (!free) used++;
      bounces.push({ s: total, seg: segs.length, x, z, nx, nz, kind: 'bar', block: -1, wall: '', idx: -1, bar: bar.bar, barType: list[bar.bar].type, free });
      /* mirrored in the frame of the face (u = its own speed), then back to the arrow's speed */
      const un = moving ? (bar.ux * nx + bar.uz * nz) / speed : 0, k = 2 * (dx * nx + dz * nz - un);
      dx -= k * nx; dz -= k * nz;
      let l = Math.hypot(dx, dz);
      dx /= l; dz /= l;
      const out = dx * nx + dz * nz, least = Math.min(1, un + BUMPED);
      if (out < least) {        // a face faster than the arrow may not swallow it
        const side = (dx * -nz + dz * nx) < 0 ? -1 : 1, q = side * Math.sqrt(1 - least * least);
        dx = nx * least - nz * q; dz = nz * least + nx * q;
        l = Math.hypot(dx, dz); dx /= l; dz /= l;
      }
      skip = bar.bar;
      continue;
    }
    if (hit.block < 0 && hit.nx === undefined) {
      const p = portalAt(list, hit.fx ? (dx < 0 ? 'L' : 'R') : (dz < 0 ? 'F' : 'N'), x, z);
      if (p) {
        const o = portalOut(list[p.bar], p.from, x, z, dx, dz);
        jumps.push({ seg: segs.length, s: total, bar: p.bar, from: { x, z, dx, dz }, to: { x: o.x, z: o.z, dx: o.dx, dz: o.dz } });
        ({ x, z, dx, dz } = o);
        jump = true;
        continue;
      }
    }
    if (used >= maxBounce) break;
    used++;
    bounces.push(bounceInfo(x, z, dx, dz, hit, total, segs.length));
    if (hit.nx !== undefined) {
      const k = 2 * (dx * hit.nx + dz * hit.nz);
      dx -= k * hit.nx; dz -= k * hit.nz;
      const l = Math.hypot(dx, dz);
      dx /= l; dz /= l;
      continue;
    }
    if (hit.fx) dx = -dx;
    if (hit.fz) dz = -dz;
  }
  const path = { segs, len: total, bounces };
  if (jumps.length) path.jumps = jumps;
  return path;
}

/** Point and direction at path length s, written into `out`. */
export function at(path, s, out = {}) {
  let g = path.segs[0];
  for (let i = 1; i < path.segs.length && path.segs[i].s0 <= s; i++) g = path.segs[i];
  const k = Math.max(0, Math.min(g.len, s - g.s0));
  out.x = g.x + g.dx * k; out.z = g.z + g.dz * k; out.dx = g.dx; out.dz = g.dz;
  return out;
}

/** One pass per segment per disc within reach, in path order. ring = closest distance on that segment,
 *  at = path length of that closest point (glass breaks there), enter = where the arrow comes into the disc, exit = where the arrow leaves the disc
 *  (the 2D game knocked out there; discs never overlap, so order and score are the same). */
export function passesFor(path, discs, stageR) {
  const out = [];
  path.segs.forEach((g, seg) => {
    discs.forEach((c, disc) => {
      const R = c.r ?? stageR;
      const along = (c.x - g.x) * g.dx + (c.z - g.z) * g.dz;
      const n = Math.max(0, Math.min(g.len, along));
      const off = Math.hypot(g.x + g.dx * n - c.x, g.z + g.dz * n - c.z), ring = ringScore(off, R);
      if (ring <= 0) return;
      const perp = Math.abs((c.x - g.x) * g.dz - (c.z - g.z) * g.dx);
      const half = Math.sqrt(Math.max(0, R * R - perp * perp));
      const pass = { disc, seg, ring, at: g.s0 + n, enter: g.s0 + clamp(along - half, 0, g.len), exit: g.s0 + Math.max(0, Math.min(g.len, along + half)) };
      if (c.r !== undefined) pass.off = off;       // closest distance, for the bullseye of a score stage
      out.push(pass);
    });
  });
  return out.sort(byExit);
}

/* Drifting discs: the same passes with the disc where it is when the arrow gets there, time = t0 + s / speed.
   The distance along a segment is walked in small steps and the lowest dip is refined, so no fast or slow frame,
   and no step size a player could notice, takes part in it. */
const STEP = 0.12;
const byExit = (a, b) => a.exit - b.exit || a.seg - b.seg || a.disc - b.disc;
const slides = (d) => !!d.drift && d.drift.from !== null;
function movingPasses(path, stage, t0, speed) {
  const out = [];
  /* discs that stand for the whole flight get the exact pass */
  for (const h of passesFor(path, stage.discs, stage.R)) if (!slides(stage.discs[h.disc])) out.push(h);
  path.segs.forEach((g, seg) => stage.discs.forEach((c, disc) => {
    const pass = slides(c) && slidePass(g, seg, c, disc, stage.R, t0, speed);
    if (pass) out.push(pass);
  }));
  return out.sort(byExit);
}
/* One sliding disc on one segment: its pass or null. */
function slidePass(g, seg, c, disc, stageR, t0, speed) {
  const m = c.drift, R = c.r ?? stageR;
  const away = (k) => {
    const q = sway(m, t0 + (g.s0 + k) / speed);
    return Math.hypot(g.x + g.dx * k - c.x0 - m.ax * q, g.z + g.dz * k - c.z0 - m.az * q);
  };
  /* only the part of the segment that can touch the whole range of the disc */
  const mid = (c.x0 - g.x) * g.dx + (c.z0 - g.z) * g.dz, far = R + Math.hypot(m.ax, m.az);
  const side = Math.abs((c.x0 - g.x) * g.dz - (c.z0 - g.z) * g.dx);
  if (side > far) return null;
  const half = Math.sqrt(far * far - side * side), lo = Math.max(0, mid - half), hi = Math.min(g.len, mid + half);
  if (hi < lo) return null;
  const n = Math.max(2, Math.ceil((hi - lo) / STEP)), h = (hi - lo) / n;
  let d0 = Infinity, d1 = away(lo), best = d1, k = lo;
  for (let i = 0; i <= n; i++) {
    const d2 = i < n ? away(lo + h * (i + 1)) : Infinity;
    if (d1 <= d0 && d1 <= d2) {
      let a = Math.max(lo, lo + h * (i - 1)), b = Math.min(hi, lo + h * (i + 1));
      for (let j = 0; j < 42; j++) { const p = a + (b - a) / 3, q = b - (b - a) / 3; if (away(p) <= away(q)) b = q; else a = p; }
      const e = (a + b) / 2, de = away(e);
      if (de < best) { best = de; k = e; }
      if (d1 < best) { best = d1; k = lo + h * i; }
    }
    d0 = d1; d1 = d2;
  }
  const ring = ringScore(best, R);
  if (ring <= 0) return null;
  let a = k, b = k;
  while (b < g.len && away(b) <= R) { a = b; b = Math.min(g.len, b + STEP); }
  if (away(b) <= R) a = b;
  else for (let j = 0; j < 40; j++) { const p = (a + b) / 2; if (away(p) <= R) a = p; else b = p; }
  /* plants break at the rim: walk up from the near end of the segment to the first place within R */
  let enter = k;
  if (c.cover) {
    let p = lo, q = lo;
    while (q < k && away(q) > R) { p = q; q = Math.min(k, q + STEP); }
    for (let j = 0; j < 40 && p < q; j++) { const e = (p + q) / 2; if (away(e) <= R) q = e; else p = e; }
    enter = q;
  }
  const pass = { disc, seg, ring, at: g.s0 + k, enter: g.s0 + enter, exit: g.s0 + a };
  if (c.r !== undefined) pass.off = best;
  return pass;
}

/** First touch of a still circle on the path: enter = path length where the arrow comes within r, at = the closest point
 *  of that segment. null when it never does. */
export function touch(path, c, r = c.r) {
  for (let seg = 0; seg < path.segs.length; seg++) {
    const g = path.segs[seg], along = (c.x - g.x) * g.dx + (c.z - g.z) * g.dz, k = clamp(along, 0, g.len);
    if (Math.hypot(g.x + g.dx * k - c.x, g.z + g.dz * k - c.z) > r) continue;
    const side = (c.x - g.x) * g.dz - (c.z - g.z) * g.dx;
    return { seg, at: g.s0 + k, enter: g.s0 + clamp(along - Math.sqrt(Math.max(0, r * r - side * side)), 0, g.len) };
  }
  return null;
}

export function multAt(bounces, knocks, o = RULES) { return 1 + o.bounceMult * bounces + o.hitMult * knocks; }

const RANK = { pace: -1, bounce: 0, portal: 0, fire: 1, ring: 1, lantern: 2, lid: 3, break: 4, cover: 5 };   // same place: this order

/** Which of the four break effects plays: 1..4, seeded by (seed, n = plant breaks so far), never `last` again. */
export function pickFx(seed, n, last) {
  const r = mulberry32((Math.imul(seed | 0, 2654435761) + Math.imul(n + 1, 40503)) >>> 0)();
  if (!(last >= 1 && last <= 4)) return 1 + Math.floor(r * 4);
  const fx = 1 + Math.floor(r * 3);
  return fx >= last ? fx + 1 : fx;
}
/* The path and the speed that carries the clock. Barriers move by that speed, so with them it is settled before the last trace. */
function fly(stage, angle, o, bars, t0 = stage.t || 0) {
  const tw = stage.twist || {}, max = o.flightLen * (tw.flightLen || 1) * YARD.h;
  const go = (speed) => trace(BOW.x, BOW.z, angle, o.bounces + (tw.bounces || 0), max, stage.blocks, bars && { list: bars, t0, speed });
  let path = go(o.speed), speed = Math.max(o.speed, path.len / MAX_FLIGHT_S);
  if (bars && speed > o.speed) { speed = max / MAX_FLIGHT_S; path = go(speed); }
  return { path, speed, t0 };
}
/** Everything one arrow will do, without changing the stage. The stage's own clock is the time of release.
 *  hits = only passes that break a standing disc; events = bounces, breaks, lids, fire and lanterns in path order.
 *  speed = release speed (no ice): it carries the clock. A bounce event has boost = ice speed after it.
 *  Plants (disc.cover) only come off: {type:'cover'} where the arrow enters the disc, and it flies on. That pass leaves
 *  the glass whole; a later one (after a bounce) breaks it. plan.covers = [{disc, at}], only there when plants broke.
 *  With stage.barriers also {type:'portal', bar, from, to}, {type:'ring', bar} (first ring only; the next break has x2: true),
 *  {type:'pace', boost} where a bumper's extra speed ends, and plan.use = how often each type took part. */
export function planShot(stage, angle, opts) {
  const o = opts ? { ...RULES, ...opts } : RULES, tw = stage.twist || {};
  const bars = stage.barriers && stage.barriers.length ? stage.barriers : null;
  const { path, speed, t0 } = fly(stage, angle, o, bars);
  const up = stage.discs.map((d) => d.up), lid = stage.discs.map((d) => !!d.lid), hidden = stage.discs.map((d) => !!d.cover);
  const some = stage.need !== undefined;               // Big: the need-th glass clears the stage, the rest stays
  let left = some ? stillToHit(stage) : up.filter(Boolean).length, knocks = 0, pts = 0, lastAt = -1;
  const hits = [], extra = [], covers = [];
  let fire = null;
  (stage.fires || []).forEach((f, i) => {
    const h = touch(path, f);
    if (h && (!fire || h.enter < fire.at)) fire = { type: 'fire', i, at: h.enter, seg: h.seg };
  });
  if (fire) extra.push(fire);
  (stage.lanterns || []).forEach((l, i) => {
    const h = l.lit ? null : touch(path, l);
    if (h) { extra.push({ type: 'lantern', i, at: h.at, seg: h.seg, pts: tw.lanterns.pts }); pts += tw.lanterns.pts; }
  });
  let passes = stage.discs.some((d) => d.drift) ? movingPasses(path, stage, t0, speed) : passesFor(path, stage.discs, stage.R);
  for (let n = 0; n < passes.length; n++) {
    const h = passes[n];
    if (!up[h.disc]) continue;
    if (hidden[h.disc]) {                             // plants only, fire or not; the glass (and its lid) waits
      hidden[h.disc] = false;
      extra.push({ type: 'cover', disc: h.disc, ring: h.ring, at: h.enter, seg: h.seg, pts: 0 });
      covers.push({ disc: h.disc, at: h.enter });
      const d = stage.discs[h.disc];
      if (d.drift && d.drift.from === null) {         // it starts to slide now: its later passes are new ones
        const c = { ...d, cover: false, drift: { ...d.drift, from: t0 + h.enter / speed } }, rest = passes.slice(n + 1).filter((p) => p.disc !== h.disc);
        for (let seg = h.seg + 1; seg < path.segs.length; seg++) { const p = slidePass(path.segs[seg], seg, c, h.disc, stage.R, t0, speed); if (p) rest.push(p); }
        passes = passes.slice(0, n + 1).concat(rest.sort(byExit));
      }
      continue;
    }
    if (lid[h.disc]) {
      lid[h.disc] = false;
      pts += h.ring;                                   // a lid pays its ring once, no multiplier  // admin default
      extra.push({ type: 'lid', disc: h.disc, ring: h.ring, at: h.at, seg: h.seg, pts: h.ring });
      if (!fire || fire.at > h.at) continue;           // a cold arrow leaves the glass standing
    }
    if (some && left <= 0) continue;                   // cleared: this glass stays and pays nothing
    up[h.disc] = false;
    left--;
    if (stage.score !== undefined) {                  // score attack: points are run.js's job, the rules only say what was hit
      const d = stage.discs[h.disc];
      if (left === 0) lastAt = h.at;
      hits.push({ type: 'break', disc: h.disc, ring: h.ring, at: h.at, seg: h.seg, size: d.size, bull: h.off <= (o.bullZone ?? 0.25) * d.r,
        moving: d.moving, knocks: ++knocks, last: left === 0, mult: 1, pts: 0 });
      continue;
    }
    const mult = multAt(h.seg, knocks, o), p = h.ring * mult;
    knocks++;
    pts += p;
    if (left === 0) lastAt = h.at;
    hits.push({ type: 'break', disc: h.disc, ring: h.ring, at: h.at, seg: h.seg, mult, pts: p, knocks, last: left === 0 });
  }
  if (bars) {
    const ring = firstRing(path, bars);
    if (ring) {
      extra.push(ring);
      let next = null;
      for (const h of hits) if (h.at >= ring.at && h.seg >= ring.seg && (!next || h.at < next.at)) next = h;
      if (next) next.x2 = true;
    }
    for (const j of path.jumps || []) extra.push({ type: 'portal', at: j.s, seg: j.seg, bar: j.bar, from: j.from, to: j.to });
  }
  const events = hits.concat(extra);
  let ice = 1, bump = 1, rest = 0, since = 0;          // rest = seconds of bumper speed still to come at path length since
  const pace = (to) => {
    if (bump === 1) return;
    const v = speed * ice * bump, end = since + rest * v;
    if (end < to) { bump = 1; events.push({ type: 'pace', at: end, seg: path.segs.findIndex((g) => end <= g.s0 + g.len), boost: ice }); }
    else { rest -= (to - since) / v; since = to; }
  };
  for (const b of path.bounces) {
    if (bars) pace(b.s);
    const k = hits.filter((h) => h.seg < b.seg).length;
    const e = { type: 'bounce', at: b.s, seg: b.seg, mult: multAt(b.seg, k, o), bounce: b };
    if (tw.iceSpeed) { if (b.kind === 'wall') ice = Math.min(ICE_CAP, ice * tw.iceSpeed); e.boost = ice * bump; }
    if (b.barType === 'bumper') { bump = stage.barCfg?.bumpBoost ?? 1.3; rest = stage.barCfg?.bumpTime ?? 2; since = b.s; e.boost = ice * bump; }
    events.push(e);
  }
  if (bars) pace(path.len);
  /* a break belongs to its segment, so a break right at a wall still comes before (or after) that bounce */
  events.sort((a, b) => a.at - b.at || a.seg - b.seg || RANK[a.type] - RANK[b.type]);
  const plan = { angle, path, hits, events, pts, lastAt, left, mult: multAt(path.bounces.length, knocks, o), speed, t0, still: stage.still || 0 };
  if (covers.length) plan.covers = covers;
  if (bars) {
    plan.use = { slide: 0, paddle: 0, gate: 0, bumper: 0, portal: 0, ring: 0 };
    for (const e of events) if (e.type === 'portal' || e.type === 'ring') plan.use[e.type]++; else if (e.type === 'bounce' && e.bounce.kind === 'bar') plan.use[e.bounce.barType]++;
  }
  return plan;
}

/* Where the arrow first flies through a bonus ring, as an event, or null. */
function firstRing(path, bars) {
  let ring = null;
  bars.forEach((b, bar) => {
    if (b.type !== 'ring') return;
    for (let seg = 0; seg < path.segs.length; seg++) {
      const g = path.segs[seg], k = ringCross(b, g.x, g.z, g.dx, g.dz, g.len);
      if (!(k >= 0)) continue;
      if (!ring || g.s0 + k < ring.at) ring = { type: 'ring', at: g.s0 + k, seg, bar };
      return;
    }
  });
  return ring;
}

export const standing = (stage) => stage.discs.reduce((n, d) => n + (d.up ? 1 : 0), 0);
/* Big: how many more glasses must break. */
const stillToHit = (stage) => { const up = standing(stage); return Math.max(0, Math.min(up, stage.need - (stage.discs.length - up))); };
/** Is this stage done? Small: no glass left. Big: stage.need glasses are broken. */
export const cleared = (stage) => (stage.need === undefined ? standing(stage) : stillToHit(stage)) === 0;
export const starsFor = (win, spare) => (win ? Math.min(3, spare + 1) : 0);

/** Aim angle from a drag, launch = start minus finger. null inside the cancel zone. toYard maps screen to yard. */
export function dragAngle(sx, sy, x, y, pullMin, toYard) {
  const dx = sx - x, dy = sy - y;
  if (Math.hypot(dx, dy) < pullMin) return null;
  const v = toYard ? toYard(dx, dy) : null;
  if (v) {
    const a = Math.atan2(v.z, v.x);
    if (Number.isFinite(a) && (v.x || v.z)) return a;
  }
  return Math.atan2(dy, dx);
}

export function rectDist(x, z, b) {
  return Math.hypot(Math.max(b.x - x, 0, x - b.x - b.w), Math.max(b.z - z, 0, z - b.z - b.h));
}

/* Bounds a blocker can ever fill: a turning mirror fills its whole circle. */
const reachOf = (b) => Math.hypot(b.w, b.h) / 2;
/** Gap between a disc centre with its whole drift range (+-ax, +-az) and a blocker in any turn. */
export function clearOf(x, z, b, ax = 0, az = 0) {
  if (b.kind === 'round' || b.kind === 'mirror') {
    return Math.hypot(Math.max(0, Math.abs(b.cx - x) - ax), Math.max(0, Math.abs(b.cz - z) - az)) - (b.kind === 'round' ? b.r : reachOf(b));
  }
  return Math.hypot(Math.max(b.x - (x + ax), 0, x - ax - b.x - b.w), Math.max(b.z - (z + az), 0, z - az - b.z - b.h));
}
/** Smallest distance two drifting centres could ever have (ranges as boxes, whatever the phase). */
export function rangeGap(x, z, ax, az, d) {
  const m = d.drift;
  if (!m && !ax && !az) return Math.hypot(d.x - x, d.z - z);
  return Math.hypot(Math.max(0, Math.abs(d.x0 - x) - ax - (m ? m.ax : 0)), Math.max(0, Math.abs(d.z0 - z) - az - (m ? m.az : 0)));
}
/* Free room round a disc centre: < 0 means too close to a disc or blocker, or hidden behind a blocker. */
function roomAt(x, z, R, discs, blocks, ax = 0, az = 0) {
  let gap = Infinity;
  for (const d of discs) gap = Math.min(gap, rangeGap(x, z, ax, az, d) - R - (d.r ?? R) - DISC_GAP);
  for (const b of blocks) {
    gap = Math.min(gap, clearOf(x, z, b, ax, az) - R - BLOCK_GAP);
    const m = b.kind === 'mirror' ? reachOf(b) : 0;
    const bx0 = m ? b.cx - m : b.x, bx1 = m ? b.cx + m : b.x + b.w, bz = m ? b.cz - m : b.z;
    if (z - az < bz && x + ax + R > bx0 && x - ax - R < bx1) gap = Math.min(gap, bz - (z + az) - R - HIDE_GAP);
  }
  return gap;
}

/* Trunks and mirrors: circles that keep clear of the walls, the shooting zone and one another. */
function placeRounds(rng, n, make, wall) {
  const blocks = [];
  for (let i = 0; i < n; i++) for (let t = 0; t < 200; t++) {
    const b = make(rng), m = b.kind === 'mirror' ? reachOf(b) : b.r, k = m + wall;
    b.cx = YARD.x0 + k + rng() * (YARD.w - 2 * k);
    b.cz = YARD.z0 + k + rng() * (ZONE_Z - 1.5 - YARD.z0 - 2 * k);
    b.x = b.cx - b.w / 2; b.z = b.cz - b.h / 2;
    if (blocks.every((o) => Math.hypot(o.cx - b.cx, o.cz - b.cz) >= m + (o.kind === 'mirror' ? reachOf(o) : o.r) + BLOCK_GAP * 2)) { blocks.push(b); break; }
  }
  return blocks;
}
const trunk = (r0) => (rng) => { const r = r0 * (0.75 + rng() * 0.3); return { x: 0, z: 0, w: 2 * r, h: 2 * r, kind: 'round', cx: 0, cz: 0, r }; };
const mirror = (rate) => (rng) => {
  const ang0 = rng() * Math.PI * 2, way = rng() < 0.5 ? -1 : 1;
  return { x: 0, z: 0, w: MIRROR_W[0] + rng() * (MIRROR_W[1] - MIRROR_W[0]), h: MIRROR_T, kind: 'mirror', cx: 0, cz: 0, ang: ang0, ang0, rate: rate * way };
};

function placeBlocks(rng, max) {
  const blocks = [], field = ZONE_Z - YARD.z0;
  const n = max > 0 ? 1 + Math.floor(rng() * max) : 0;
  for (let i = 0; i < n; i++) {
    for (let t = 0; t < 200; t++) {
      const flat = rng() < 0.65, len = YARD.w * (0.18 + rng() * 0.12);
      const b = { x: 0, z: 0, w: flat ? len : BLOCK_T, h: flat ? BLOCK_T : len };
      b.x = YARD.x0 + 1.05 + rng() * (YARD.w - b.w - 2.1);
      b.z = YARD.z0 + 1.05 + rng() * (field - b.h - 2.6);
      const g = 0.93;
      if (blocks.every((o) => b.x > o.x + o.w + g || o.x > b.x + b.w + g || b.z > o.z + o.h + g || o.z > b.z + b.h + g)) {
        blocks.push(b);
        break;
      }
    }
  }
  return blocks;
}

function makeBlocks(rng, max, tw) {
  const many = (n) => Math.round(n * max / RULES.blockers);     // the blockers tweak scales trunks and mirrors too
  return tw.trunks ? placeRounds(rng, many(tw.trunks.n), trunk(tw.trunks.r), 0.6)
    : tw.mirrors ? placeRounds(rng, many(tw.mirrors.n), mirror(tw.mirrors.rate), 0.25) : placeBlocks(rng, max);
}

/* Disc 1 stands in plain sight of the bow, disc 2 on the bounced line behind it, the rest anywhere clear. */
function tryLayout(rng, R, maxBlocks, tw = {}, ex = null, amp = 1) {
  const blocks = makeBlocks(rng, maxBlocks, tw), discs = [];
  const ax = tw.drift && tw.drift.axis === 'x' ? tw.drift.amp * amp : 0, az = tw.drift && tw.drift.axis === 'z' ? tw.drift.amp * amp : 0;
  const m = R + WALL_GAP, x0 = YARD.x0 + m + ax, x1 = YARD.x1 - m - ax, z0 = YARD.z0 + m + az, z1 = ZONE_Z - m - az;
  let worst = Infinity, line = null, from = 0;
  for (let i = 0; i < DISC_COUNT; i++) {
    let best = null, bestGap = -Infinity;
    for (let t = 0; t < 250; t++) {
      let x, z;
      if (line) {
        const q = at(line, from + rng() * (line.len - from));
        x = q.x; z = q.z;
        if (x < x0 || x > x1 || z < z0 || z > z1) continue;
        /* not also on the first leg: the double needs the bounce */
        const g = line.segs[0], k = clamp((x - g.x) * g.dx + (z - g.z) * g.dz, 0, g.len);
        if (Math.hypot(g.x + g.dx * k - x, g.z + g.dz * k - z) <= R) continue;
      } else {
        x = x0 + rng() * (x1 - x0);
        z = z0 + rng() * (z1 - z0);
      }
      const gap = roomAt(x, z, R, discs, blocks, ax, az);
      if (gap > bestGap) { bestGap = gap; best = { x, z, up: true }; }
      if (gap >= 0) break;
    }
    if (!best) return null;
    if (tw.drift) {
      best.x0 = best.x; best.z0 = best.z;
      best.drift = { ax, az, w: 2 * Math.PI / (tw.drift.period * (0.88 + ex() * 0.24)), ph: ex() * 2 * Math.PI };
    }
    discs.push(best);
    worst = Math.min(worst, bestGap);
    line = null;
    if (i === 0) {
      const reach = Math.hypot(best.x - BOW.x, best.z - BOW.z);
      line = trace(BOW.x, BOW.z, Math.atan2(best.z - BOW.z, best.x - BOW.x), RULES.bounces, RULES.flightLen * YARD.h, blocks);
      if (line.segs[0].len < reach || line.segs.length < 2) return null;
      from = Math.max(reach + 2 * R + DISC_GAP, line.segs[1].s0);
      if (line.len < from + 0.5) return null;
    }
  }
  return { discs, blocks, worst };
}

/* Fires and lanterns: circles clear of every disc range and blocker. on = lines {x,z,dx,dz,a,b} to stand on, spot by spot. */
function placeSpots(rng, n, r, R, st, on = [], ok = null) {
  const spots = [];
  for (let i = 0; i < n; i++) for (let t = 0; t < 400; t++) {
    const line = t < 200 ? on[i] : null, k = line ? line.a + rng() * (line.b - line.a) : 0;
    const x = line ? line.x + line.dx * k : YARD.x0 + r + 0.3 + rng() * (YARD.w - 2 * r - 0.6);
    const z = line ? line.z + line.dz * k : YARD.z0 + r + 0.3 + rng() * (ZONE_Z - YARD.z0 - 2 * r - 0.6);
    if (Math.abs(x) > -YARD.x0 - r || z > ZONE_Z - r || z < YARD.z0 + r) continue;
    if (ok && !ok(x, z, r)) continue;
    if (st.discs.some((d) => rangeGap(x, z, 0, 0, { x0: d.x, z0: d.z, ...d }) < (d.r ?? R) + r + 0.2)) continue;
    if (st.blocks.some((b) => clearOf(x, z, b) < r + 0.15) || spots.some((q) => Math.hypot(q.x - x, q.z - z) < 2 * r + 0.8)) continue;
    spots.push({ x, z, r });
    break;
  }
  return spots;
}
/* Forge: which discs wear a lid, and a fire on the straight way to each of them that the bow can see. */
function dressForge(rng, st, R, tw, ids = [0, 1, 2, 3], ok = null) {
  const order = ids.map((i) => [rng(), i]).sort((a, b) => a[0] - b[0]).map((q) => q[1]).slice(0, tw.lids);
  st.discs.forEach((d, i) => { d.lid = order.includes(i); });
  const on = [];
  for (const i of order) {
    const d = st.discs[i], l = Math.hypot(d.x - BOW.x, d.z - BOW.z), dx = (d.x - BOW.x) / l, dz = (d.z - BOW.z) / l;
    if (cast(BOW.x, BOW.z, dx, dz, st.blocks).t > l) on.push({ x: BOW.x, z: BOW.z, dx, dz, a: 2.5, b: l - (d.r ?? R) - tw.fires.r - 0.25 });
  }
  st.fires = placeSpots(rng, tw.fires.n, tw.fires.r, R, st, on, ok);
}
/** Can a plain greedy player clear it with n arrows? Works on a copy. wait = clock between arrows. */
export function solvable(stage, n = RULES.arrows, rays = 240, wait = 1, opts) {
  const st = { ...stage, discs: stage.discs.map((d) => ({ ...d })), blocks: stage.blocks.map((b) => ({ ...b })) };
  if (stage.lanterns) st.lanterns = stage.lanterns.map((l) => ({ ...l }));
  for (let k = 0; k < n; k++) {
    let best = null, top = -1;
    for (let i = 0; i < rays; i++) {
      const p = planShot(st, -Math.PI * (i + 0.5) / rays, opts), v = p.hits.length * 2 + p.events.filter((e) => e.type === 'lid' || e.type === 'cover').length;
      if (v > top) { top = v; best = p; }
    }
    settle(st, best);
    if (best.left === 0) return true;
    tick(st, wait);
  }
  return false;
}

/* ---- score attack (slice 5): four glasses of three sizes, some sliding ---- */
/* One try: the widest glass is placed first. worst < 0: something is too close somewhere. */
function tryScore(rng, want, maxBlocks, tw) {
  const blocks = makeBlocks(rng, maxBlocks, tw), discs = [], placed = [];
  let worst = Infinity;
  const order = want.map((_, i) => i).sort((a, b) => want[b].r + want[b].ax + want[b].az - (want[a].r + want[a].ax + want[a].az) || a - b);
  for (const i of order) {
    const { r, ax, az } = want[i], m = r + WALL_GAP;
    const x0 = YARD.x0 + m + ax, x1 = YARD.x1 - m - ax, z0 = YARD.z0 + m + az, z1 = ZONE_Z - m - az;
    let best = null, bestGap = -Infinity;
    for (let t = 0; t < 120 && bestGap < 0; t++) {
      const x = x0 + rng() * (x1 - x0), z = z0 + rng() * (z1 - z0);
      const gap = Math.min(roomAt(x, z, r, placed, blocks, ax, az), x1 - x0, z1 - z0);
      if (gap > bestGap) { bestGap = gap; best = { x, z }; }
    }
    worst = Math.min(worst, bestGap);
    if (worst < 0 && !best) return null;
    discs[i] = { x: best.x, z: best.z, up: true, x0: best.x, z0: best.z, r };
    placed.push({ ...discs[i], drift: want[i].moving ? { ax, az } : null });
  }
  return { discs, blocks, worst };
}
/* Barriers go in last and change nothing else. Every glass must still be within reach: 90 ways to aim at three moments. */
const RAYS = 90, WAITS = [0, 1.7, 3.9];
function reachable(st, o, bars) {
  const todo = new Set(st.discs.keys());
  for (const t of WAITS) for (let i = 0; i < RAYS; i++) {
    const { path, speed } = fly(st, -Math.PI * ((i * 37) % RAYS + 0.5) / RAYS, o, bars, t);
    for (const h of movingPasses(path, st, t, speed)) todo.delete(h.disc);
    if (!todo.size) return true;
  }
  return false;
}
function addBarriers(st, o, cfg) {
  const want = countFor(st.score, cfg);
  if (!(want > 0)) return;
  let good = [], last = [];
  for (let k = 0; k < 7; k++) {                        // the stage's own seed, then up to 6 others
    const list = placeBarriers((st.seed + k * 15485863) >>> 0, st.score, st, cfg);
    if (list.length > last.length) last = list;
    if (list.length > good.length && reachable(st, o, list)) good = list;
    if (good.length >= want) break;
  }
  for (last = last.slice(); last.length > good.length; last.pop()) if (reachable(st, o, last)) { good = last; break; }
  if (good.length) { st.barriers = good; st.barCfg = cfg; }
}
/* cfg = {n stage from 1, big, med, small size factors, movers, speed factors, span m each way} */
function makeScoreStage(seed, o, tw, cfg) {
  const R = DISC_R * o.discR, n = Math.max(1, Math.round(cfg.n || 1));
  const pick = mulberry32((seed ^ 0x51ce5eed) >>> 0);
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(pick() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const SIZES = ['big', 'medium', 'small'];
  const sizes = shuffle(['big', 'small', SIZES[Math.floor(pick() * 3)], SIZES[Math.floor(pick() * 3)]]);
  const factor = { big: cfg.big ?? 1.4, medium: cfg.med ?? 1, small: cfg.small ?? 0.65 };            // admin default
  const count = clamp(Math.round((n <= 2 ? 1 : n <= 5 ? 2 : 3) * (cfg.movers ?? 1)), 0, DISC_COUNT);
  const movers = shuffle([0, 1, 2, 3]).slice(0, count), span = cfg.span ?? 1.2;
  const axis = [0, 1, 2, 3].map(() => (pick() < 0.5 ? 'x' : 'z')).map((a) => tw.drift?.axis || a);    // river z, clouds x
  const w = 2 * Math.PI * Math.min(2, 1.1 ** (n - 1)) * (cfg.speed || 1) / 8;

  /* score mode drops world drift and lids, and lanterns pay nothing */
  const twist = { ...tw };
  delete twist.drift; delete twist.lids;
  if (twist.lanterns) twist.lanterns = { ...twist.lanterns, pts: 0 };

  let best = null, spare = null;
  for (let k = 0; k < 120; k++) {
    /* crowded tweaks: first shorter slides, then fewer blockers, at last smaller glass */
    const level = Math.floor(k / 6), slide = span * Math.max(0.25, 1 - level * 0.25);
    const shrink = Math.max(0.4, 1 - Math.max(0, level - 3) * 0.08);
    const want = sizes.map((size, i) => {
      const moving = movers.includes(i);
      return { r: R * factor[size] * shrink, moving, ax: moving && axis[i] === 'x' ? slide : 0, az: moving && axis[i] === 'z' ? slide : 0 };
    });
    const s = (seed + k * 104729) >>> 0, got = tryScore(mulberry32(s), want, Math.max(0, o.blockers - Math.max(0, level - 1)), tw);
    if (!got) continue;
    got.discs.forEach((d, i) => {
      const { moving, ax, az } = want[i];
      d.size = sizes[i]; d.moving = moving;
      if (moving) d.drift = { ax, az, w, ph: 0, from: 0 };
    });
    let full = got.worst >= 0;
    if (full) {
      const ex = mulberry32((s ^ 0x5eedf00d) >>> 0);
      if (tw.fires) dressForge(ex, got, R, tw);
      if (tw.lanterns) got.lanterns = placeSpots(ex, tw.lanterns.n, tw.lanterns.r, R, got).map((l) => ({ ...l, lit: false }));
      full = !(tw.fires && got.fires.length < tw.fires.n) && !(tw.lanterns && got.lanterns.length < tw.lanterns.n);
    }
    if (full) { best = got; break; }
    if (got.worst >= 0) { spare ??= got; if (k >= 5) break; }          // good glass, poor dressing
    else if (!spare && (!best || got.worst > best.worst)) best = got;
  }
  best = spare && !(best && best.worst >= 0) ? spare : best;

  const cover = clamp(Number(o.cover) || 0, 0, 1.2);
  const st = { seed: seed >>> 0, R, discs: best.discs, blocks: best.blocks };
  const mark = (o, value) => Object.defineProperty(o, 'cover', { value, writable: true, configurable: true, enumerable: cover > 0 });
  mark(st, cover);
  for (const d of st.discs) {
    mark(d, cover > 0);
    if (d.drift && cover > 0) d.drift.from = null;       // stays put until its plants break
    if (tw.fires) d.lid = false;
  }
  if (Object.keys(tw).length) for (const b of st.blocks) if (!b.kind) { b.kind = 'box'; b.cx = b.x + b.w / 2; b.cz = b.z + b.h / 2; }
  if (tw.lanterns) st.lanterns = best.lanterns || [];
  if (tw.fires) st.fires = best.fires || [];
  Object.assign(st, { twist, score: n, t: 0, still: 0 });
  if (o.barriers) addBarriers(st, o, o.barriers);
  return st;
}

/* ---- Big stage (slice 8): three halls, ten glasses, any NEED of them clear it ---- */
const SPLIT = [2, 4, 4];                            // near, middle, far; fewer glass: the far hall gives first, then the middle
const HALL_SIZES = [['big', 'medium'], ['big', 'medium', 'medium', 'small'], ['medium', 'small', 'small', 'small']];
/* Where the glass of a hall may stand. Near: only what the aim lens shows. */
const AREAS = BIG ? HALLS.map((h, i) => ({ x0: i ? YARD.x0 : VIEW.x0, x1: i ? YARD.x1 : VIEW.x1, z0: h.z0, z1: i ? h.z1 : ZONE_Z })) : [];
/* Fires and lanterns keep out of the doorways, where the slides and the gate run. */
const inHall = (x, z, r) => HALLS.some((h) => z - r > h.z0 + 0.3 && z + r < h.z1 - 0.3);
const RAYS_BIG = 360, MISS_BIG = 2;                 // this many far glasses may be out of reach
const APART = 1.5;                                  // m of free floor asked between two glasses, less when it gets tight  // admin default

/* One try: the widest glass first, each in its own hall. */
function tryBig(rng, want, apart) {
  const discs = [], placed = [], blocks = HALL_WALLS.map((b) => ({ ...b, kind: 'box', cx: b.x + b.w / 2, cz: b.z + b.h / 2 }));
  let worst = Infinity;
  const order = want.map((_, i) => i).sort((a, b) => want[b].r + want[b].ax + want[b].az - (want[a].r + want[a].ax + want[a].az) || a - b);
  for (const i of order) {
    const { r, ax, az, hall } = want[i], m = r + WALL_GAP, A = AREAS[hall - 1];
    const x0 = A.x0 + m + ax, x1 = A.x1 - m - ax, z0 = A.z0 + m + az, z1 = A.z1 - m - az;
    let best = null, bestGap = -Infinity;
    for (let t = 0; t < 80 && bestGap < apart; t++) {
      const x = x0 + rng() * (x1 - x0), z = z0 + rng() * (z1 - z0);
      const room = Math.min(roomAt(x, z, r, [], blocks, ax, az), x1 - x0, z1 - z0);       // walls: 0 is enough
      const gap = Math.min(room < 0 ? room : Infinity, roomAt(x, z, r, placed, [], ax, az));
      if (gap > bestGap) { bestGap = gap; best = { x, z }; }
    }
    worst = Math.min(worst, bestGap);
    discs[i] = { x: best.x, z: best.z, up: true, x0: best.x, z0: best.z, r };
    placed.push({ ...discs[i], drift: want[i].moving ? { ax, az } : null });
  }
  return { discs, blocks, worst };
}
/* All near and middle glass and all but MISS_BIG of the far glass can be touched. */
function reachableBig(st, o, bars) {
  let todo = st.discs.filter((d) => d.hall < 3), far = st.discs.filter((d) => d.hall === 3), miss = Math.min(MISS_BIG, far.length);
  for (const t of WAITS) for (let i = 0; i < RAYS_BIG; i++) {
    const { path, speed } = fly(st, -Math.PI * ((i * 37) % RAYS_BIG + 0.5) / RAYS_BIG, o, bars, t);
    const left = todo.concat(far), got = new Set(movingPasses(path, { discs: left, R: st.R }, t, speed).map((h) => left[h.disc]));
    if (!got.size) continue;
    todo = todo.filter((d) => !got.has(d)); far = far.filter((d) => !got.has(d));
    if (!todo.length && far.length <= miss) return true;
  }
  return false;
}
/* cfg as for a score stage, plus glass (how many, 4..10) and disc (size factor) */
function makeBigStage(seed, o, tw, cfg) {
  const R = DISC_R * o.discR * (cfg.disc ?? 1), n = Math.max(1, Math.round(cfg.n || 1));
  const pick = mulberry32((seed ^ 0x51ce5eed) >>> 0);
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(pick() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const split = SPLIT.slice();
  for (let over = DISC_COUNT - clamp(Math.round(cfg.glass ?? DISC_COUNT), NEED, DISC_COUNT); over > 0; over--) split[split[2] ? 2 : 1]--;
  const factor = { big: cfg.big ?? 1.4, medium: cfg.med ?? 1, small: cfg.small ?? 0.65 };
  const base = HALL_SIZES.flatMap((sizes, h) => shuffle(sizes.slice()).slice(0, split[h]).map((size) => ({ size, hall: h + 1 })));
  const ids = base.map((_, i) => i), inH = (h) => ids.filter((i) => base[i].hall === h);
  const count = clamp(Math.round((n <= 2 ? 3 : n <= 5 ? 4 : 6) * (cfg.movers ?? 1)), 0, base.length);
  const [far, mid, near] = [3, 2, 1].map((h) => shuffle(inH(h))), span = cfg.span ?? 1.2;
  if (n <= 2 && count > 1 && mid.length) far.unshift(mid.shift());                 // stages 1 and 2: one in the middle hall too  // admin default
  const movers = [...far, ...mid, ...near].slice(0, count);                        // else the far hall first
  const axis = ids.map(() => (pick() < 0.5 ? 'x' : 'z')).map((a) => tw.drift?.axis || a);
  const w = 2 * Math.PI * Math.min(2, 1.1 ** (n - 1)) * (cfg.speed || 1) / 8;

  const twist = { ...tw };
  for (const k of ['drift', 'lids', 'trunks', 'mirrors']) delete twist[k];
  if (twist.lanterns) twist.lanterns = { ...twist.lanterns, pts: 0 };
  const cover = clamp(Number(o.cover) || 0, 0, 1.2);
  const mark = (o, value) => Object.defineProperty(o, 'cover', { value, writable: true, configurable: true, enumerable: cover > 0 });

  /* one whole stage without barriers from layout seed k */
  const build = (k) => {
    const s = (seed + k * 104729) >>> 0, level = Math.floor(k / 3), slide = span * Math.max(0.25, 1 - level * 0.25);
    const shrink = Math.max(0.4, 1 - Math.max(0, level - 2) * 0.08);
    const want = base.map((b, i) => {
      const moving = movers.includes(i);
      return { ...b, r: R * factor[b.size] * shrink, moving, ax: moving && axis[i] === 'x' ? slide : 0, az: moving && axis[i] === 'z' ? slide : 0 };
    });
    const got = tryBig(mulberry32(s), want, level ? 0 : APART), ex = mulberry32((s ^ 0x5eedf00d) >>> 0);
    got.discs.forEach((d, i) => {
      const { moving, ax, az, size, hall } = want[i];
      d.size = size; d.hall = hall; d.moving = moving;
      if (moving) d.drift = { ax, az, w, ph: 0, from: 0 };
    });
    if (tw.fires) dressForge(ex, got, R, { ...tw, lids: tw.lids ?? tw.fires.n }, inH(1), inHall);       // on the straight way to the near glass
    if (tw.lanterns) got.lanterns = placeSpots(ex, tw.lanterns.n, tw.lanterns.r, R, got, [], inHall).map((l) => ({ ...l, lit: false }));
    const st = { seed: seed >>> 0, R, size: 'big', need: NEED, discs: got.discs, blocks: got.blocks };
    mark(st, cover);
    for (const d of st.discs) { mark(d, cover > 0); if (tw.fires) d.lid = false; }
    if (tw.lanterns) st.lanterns = got.lanterns;
    if (tw.fires) st.fires = got.fires;
    Object.assign(st, { twist, score: n, t: 0, still: 0 });
    return { st, worst: got.worst };
  };
  /* first a layout with room, then barriers that leave enough glass within reach, else the next layout */
  let best = null, tries = 0;
  for (let k = 0; k < 60 && tries < 3; k++) {
    const got = build(k);
    if (got.worst >= 0) tries++;
    if (!best || (best.worst < 0 && got.worst > best.worst)) best = got;
    if (got.worst >= 0 && addBig(got.st, o, o.barriers)) { best = got; tries = 9; }
  }
  const st = best.st;
  if (tries < 9 && o.barriers) {                       // nothing passed: drop them from the end, the doors' own three last
    for (const list = placeBig(st.seed, st.score, st, o.barriers); list.length; list.splice(Math.max(3, list.length - 3))) {
      if (list.length > 3 && !reachableBig(st, o, list)) continue;
      st.barriers = list; st.barCfg = o.barriers;
      break;
    }
  }
  for (const d of st.discs) if (d.drift && cover > 0) d.drift.from = null;       // stays put until its plants break
  return st;
}
/* Barriers for a Big stage, from its own seed or one other. true: enough glass is within reach. */
function addBig(st, o, cfg) {
  for (let k = 0; k < 2; k++) {
    const list = cfg ? placeBig((st.seed + k * 15485863) >>> 0, st.score, st, cfg) : [];
    if (!reachableBig(st, o, list.length ? list : null)) { if (list.length) continue; return false; }
    if (list.length) { st.barriers = list; st.barCfg = cfg; }
    return true;
  }
  return false;
}

/** Same seed and options, same yard. opts: discR (scale), blockers (most), twist (default: this page's level),
 *  cover (plant growth, default 0 = none; the layout is the same with and without), score (a score attack stage),
 *  On a Big page always the Grand Arena (score adds glass and disc: how many, size factor).
 *  barriers (barrierCfg(tw) of barriers.js: score stages only; none or amount 0 = no such field, the stage of old). */
export function makeStage(seed, opts) {
  const o = opts ? { ...RULES, ...opts } : RULES, tw = o.twist || WORLD.twist || {}, plain = !Object.keys(tw).length;
  if (BIG) return makeBigStage(seed, o, tw, o.score || {});
  if (o.score) return makeScoreStage(seed, o, tw, o.score);
  const R = DISC_R * o.discR * (tw.lids ? FORGE_DISC : 1);
  let best = null;
  for (let k = 0; k < 160; k++) {
    /* very large discs may not fit beside many blockers: later tries use fewer, and drift less */
    const s = (seed + k * 104729) >>> 0, ex = plain ? null : mulberry32((s ^ 0x5eedf00d) >>> 0);
    const got = tryLayout(mulberry32(s), R, Math.max(0, o.blockers - Math.floor(k / 50)), tw, ex, k < 60 ? 1 : 1 - Math.floor((k - 40) / 20) * 0.16);
    if (got && got.worst >= 0 && !plain) {
      if (tw.lids) dressForge(ex, got, R, tw);
      if (tw.lanterns) got.lanterns = placeSpots(ex, tw.lanterns.n, tw.lanterns.r, R, got).map((l) => ({ ...l, lit: false }));
      const short = (tw.fires && got.fires.length < tw.fires.n) || (tw.lanterns && got.lanterns.length < tw.lanterns.n);
      if (short || (tw.lids && !solvable({ ...got, R, twist: tw }))) got.worst = -1e-6 * (short ? 2 : 1);   // good glass, poor dressing: only if nothing better comes
    }
    if (got && (!best || got.worst > best.worst)) best = got;
    if (best && best.worst >= 0) break;
  }
  const cover = clamp(Number(o.cover) || 0, 0, 1.2);
  const st = { seed: seed >>> 0, R, discs: best.discs, blocks: best.blocks };
  /* without plants the two fields read 0 / false but stay out of the stage's own data, so it is the old stage exactly */
  const mark = (o, value) => Object.defineProperty(o, 'cover', { value, writable: true, configurable: true, enumerable: cover > 0 });
  mark(st, cover);
  for (const d of st.discs) mark(d, cover > 0);
  if (plain) return st;
  for (const d of st.discs) { d.x0 ??= d.x; d.z0 ??= d.z; }
  for (const b of st.blocks) if (!b.kind) { b.kind = 'box'; b.cx = b.x + b.w / 2; b.cz = b.z + b.h / 2; }
  if (tw.lanterns) st.lanterns = best.lanterns || [];
  if (tw.fires) { st.fires = best.fires || []; for (const d of st.discs) d.lid ??= false; }
  Object.assign(st, { twist: tw, t: 0, still: 0 });
  setClock(st, 0);
  return st;
}

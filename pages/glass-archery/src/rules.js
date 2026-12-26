// The rules, pure: no THREE, no DOM. Port of pages/bow-ricochet/js/game-b.js (trace, cast, passes, ring,
// multipliers, layout) in metres on YARD. z is the old y. This is the only truth about a shot.
import { YARD, ZONE_Z, BOW, DISC_COUNT, DISC_R, BLOCK_T, BLOCK_H, AH, RUNES_SIDE, RUNES_FAR, mulberry32, clamp } from './layout.js';

export const RULES = { bounces: 2, flightLen: 2.2, bounceMult: 1, hitMult: 1, discR: 1, blockers: 2, arrows: 4, spareBonus: 15 };
const EPS = 3e-8;          // 1e-6 px of the old game, in metres
const FLAT = 1e-9;         // direction part that counts as zero
const DISC_GAP = 0.43, BLOCK_GAP = 0.25, WALL_GAP = 0.19;   // old 14, 8 and 6 px
// A blocker hides this much behind it in the aim view. Tilt 53 is the ray to mid-yard; on the 22 m yard the ray to the
// far end is flatter (46 deg on every screen shape), so the gap is taken there.
const HIDE_GAP = (BLOCK_H - AH) / Math.tan(46 * Math.PI / 180) + 0.05;

/** 1..10 inside the disc, 0 outside. */
export function ringScore(d, r) {
  if (!(r > 0) || d > r) return 0;
  return Math.max(1, Math.min(10, 10 - Math.floor(d / r * 10)));
}

/** Nearest surface along a unit ray: yard walls from inside, blockers from outside. block = -1 for a wall. */
export function cast(x, z, dx, dz, blocks) {
  const tx = dx > FLAT ? (YARD.x1 - x) / dx : dx < -FLAT ? (YARD.x0 - x) / dx : Infinity;
  const tz = dz > FLAT ? (YARD.z1 - z) / dz : dz < -FLAT ? (YARD.z0 - z) / dz : Infinity;
  let t = Math.max(0, Math.min(tx, tz)), fx = tx <= tz + EPS, fz = tz <= tx + EPS, block = -1;
  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i];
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
    block = i;
  }
  return { t, fx, fz, block };
}

function bounceInfo(x, z, dx, dz, hit, s, seg) {
  let nx = hit.fx ? -Math.sign(dx) : 0, nz = hit.fz ? -Math.sign(dz) : 0;
  const l = Math.hypot(nx, nz) || 1;
  nx /= l; nz /= l;
  if (hit.block >= 0) return { s, seg, x, z, nx, nz, kind: 'block', block: hit.block, wall: '', idx: -1 };
  const wall = hit.fx ? (dx < 0 ? 'L' : 'R') : (dz < 0 ? 'F' : 'N');
  const idx = hit.fx ? clamp(Math.floor((z - YARD.z0) / YARD.h * RUNES_SIDE), 0, RUNES_SIDE - 1)
    : clamp(Math.floor((x - YARD.x0) / YARD.w * RUNES_FAR), 0, RUNES_FAR - 1);
  return { s, seg, x, z, nx, nz, kind: wall === 'N' ? 'near' : 'wall', block: -1, wall, idx };
}

/** Whole flight as straight segments {x,z,dx,dz,len,s0}; bounces[k] sits where segs[k+1] starts. */
export function trace(x, z, angle, maxBounce, maxLen, blocks) {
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
    if (hit.fx) dx = -dx;
    if (hit.fz) dz = -dz;
  }
  return { segs, len: total, bounces };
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
 *  at = path length of that closest point (glass breaks there), exit = where the arrow leaves the disc
 *  (the 2D game knocked out there; discs never overlap, so order and score are the same). */
export function passesFor(path, discs, R) {
  const out = [];
  path.segs.forEach((g, seg) => {
    discs.forEach((c, disc) => {
      const along = (c.x - g.x) * g.dx + (c.z - g.z) * g.dz;
      const n = Math.max(0, Math.min(g.len, along));
      const ring = ringScore(Math.hypot(g.x + g.dx * n - c.x, g.z + g.dz * n - c.z), R);
      if (ring <= 0) return;
      const perp = Math.abs((c.x - g.x) * g.dz - (c.z - g.z) * g.dx);
      const half = Math.sqrt(Math.max(0, R * R - perp * perp));
      out.push({ disc, seg, ring, at: g.s0 + n, exit: g.s0 + Math.max(0, Math.min(g.len, along + half)) });
    });
  });
  return out.sort((a, b) => a.exit - b.exit || a.seg - b.seg || a.disc - b.disc);
}

export function multAt(bounces, knocks, o = RULES) { return 1 + o.bounceMult * bounces + o.hitMult * knocks; }

/** Everything one arrow will do, without changing the stage.
 *  hits = only passes that break a standing disc; events = bounces and breaks in path order. */
export function planShot(stage, angle, opts) {
  const o = opts ? { ...RULES, ...opts } : RULES;
  const path = trace(BOW.x, BOW.z, angle, o.bounces, o.flightLen * YARD.h, stage.blocks);
  const up = stage.discs.map((d) => d.up);
  let left = up.filter(Boolean).length, knocks = 0, pts = 0, lastAt = -1;
  const hits = [];
  for (const h of passesFor(path, stage.discs, stage.R)) {
    if (!up[h.disc]) continue;
    up[h.disc] = false;
    left--;
    const mult = multAt(h.seg, knocks, o), p = h.ring * mult;
    knocks++;
    pts += p;
    if (left === 0) lastAt = h.at;
    hits.push({ type: 'break', disc: h.disc, ring: h.ring, at: h.at, seg: h.seg, mult, pts: p, knocks, last: left === 0 });
  }
  const events = hits.slice();
  for (const b of path.bounces) {
    const k = hits.filter((h) => h.seg < b.seg).length;
    events.push({ type: 'bounce', at: b.s, seg: b.seg, mult: multAt(b.seg, k, o), bounce: b });
  }
  /* a break belongs to its segment, so a break right at a wall still comes before (or after) that bounce */
  events.sort((a, b) => a.at - b.at || a.seg - b.seg || (a.type === 'bounce' ? -1 : 1));
  return { angle, path, hits, events, pts, lastAt, left, mult: multAt(path.bounces.length, knocks, o) };
}

export const standing = (stage) => stage.discs.reduce((n, d) => n + (d.up ? 1 : 0), 0);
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

/* Free room round a disc centre: < 0 means too close to a disc or blocker, or hidden behind a blocker. */
function roomAt(x, z, R, discs, blocks) {
  let gap = Infinity;
  for (const d of discs) gap = Math.min(gap, Math.hypot(d.x - x, d.z - z) - 2 * R - DISC_GAP);
  for (const b of blocks) {
    gap = Math.min(gap, rectDist(x, z, b) - R - BLOCK_GAP);
    if (z < b.z && x + R > b.x && x - R < b.x + b.w) gap = Math.min(gap, b.z - z - R - HIDE_GAP);
  }
  return gap;
}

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

/* Disc 1 stands in plain sight of the bow, disc 2 on the bounced line behind it, the rest anywhere clear. */
function tryLayout(rng, R, maxBlocks) {
  const blocks = placeBlocks(rng, maxBlocks), discs = [];
  const m = R + WALL_GAP, x0 = YARD.x0 + m, x1 = YARD.x1 - m, z0 = YARD.z0 + m, z1 = ZONE_Z - m;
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
      const gap = roomAt(x, z, R, discs, blocks);
      if (gap > bestGap) { bestGap = gap; best = { x, z, up: true }; }
      if (gap >= 0) break;
    }
    if (!best) return null;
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

/** Same seed and options, same yard. opts: discR (scale), blockers (most). */
export function makeStage(seed, opts) {
  const o = opts ? { ...RULES, ...opts } : RULES;
  const R = DISC_R * o.discR;
  let best = null;
  for (let k = 0; k < 160; k++) {
    /* very large discs may not fit beside many blockers: later tries use fewer */
    const got = tryLayout(mulberry32((seed + k * 104729) >>> 0), R, Math.max(0, o.blockers - Math.floor(k / 50)));
    if (got && (!best || got.worst > best.worst)) best = got;
    if (best && best.worst >= 0) break;
  }
  return { seed: seed >>> 0, R, discs: best.discs, blocks: best.blocks };
}

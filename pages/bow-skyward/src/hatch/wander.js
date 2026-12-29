// Skyward HATCH mode, maker WANDER: slow walks of the ground dinosaurs. Pure maths (node), no allocation in step.
// item.yaw: +Z forward, heading (sin yaw, cos yaw). item.pitch: + = nose down. Flyers and air items belong to flock.js.
import { ISLANDS, ISLETS, LAKE, RIVER, FALLS, TAU, clamp, noise2, smooth, mulberry32, islandAt, edgeT, groundY, BIG, LANDS, poolAt, noGo } from '../layout.js';
import { cramped } from './rules.js';
import { STRIDE } from '../fly/flypose.js'; // the packer bundles it into hatch.js (contract, SPINE)

const IDLE = 0, WALK = 1, LOOK = 2, FLEE = 3; // FLEE: standing somewhere forbidden (grown, born there), walking out
const HOME = 12, RIM = 0.93, STEEP = 0.75, ISLET_IN = 0.55, OFF = 1e9;
const HURRY = 2.3;                       // a walk out of a fight's ring: times the stroll // admin default
const HEIGHT = { longneck: 9, runner: 1.8, horn: 3, plate: 4, rex: 5, raptor: 1.8, spino: 5, flyer: 3 }; // only if item.h is missing

const wrap = (a) => a - TAU * Math.floor((a + Math.PI) / TAU);
const radius = (it) => it.r || (it.h || HEIGHT[it.kind] || 2) * 0.45;
/** same surface as isletY() of terrain.js, which node cannot load */
function isletTop(i, x, z) { const I = ISLETS[i], d = Math.hypot(x - I.x, z - I.z) / I.r; return I.y + 0.35 * noise2(x * 0.3 + 5, z * 0.3) * smooth(0.12, 0.5, d) - 1.6 * smooth(0.6, 1.1, d) ** 2; }
/** metres of water over ground height y (0 on dry land) */
function waterDepth(I, x, z, y) {
  if (BIG) { const p = poolAt(x, z); return p && p.kind !== 'ice' ? 9 : 0; }
  if (I.id !== 1) return 0;
  if (Math.hypot(x - LAKE.x, z - LAKE.z) < LAKE.r * 1.25) return Math.max(0, LAKE.y - y);
  if (z > RIVER.z0 - 4 && Math.abs(x - RIVER.x) < RIVER.half * 1.8 + 1.2) return Math.max(0, FALLS.topY - y);
  return 0;
}

// cramped() for every step would cost 8 height looks each: remembered per half metre (0 unknown, 1 free, 2 cramped).
const CELLS = 641, seen = BIG ? new Uint8Array(CELLS * CELLS) : null;
function tight(x, z) {
  const i = Math.round(x * 2) + 320, j = Math.round(z * 2) + 320;
  if (i < 0 || j < 0 || i >= CELLS || j >= CELLS) return true;
  const k = j * CELLS + i;
  return (seen[k] || (seen[k] = cramped((i - 320) / 2, (j - 320) / 2) ? 2 : 1)) === 2;
}

/** Big lands: may a walk go from here to there, also in a hurry? 2 = noGo, 1 = cramped, 0 = fine: only who stands in such a place already may cross more of it. */
const rough = (x, z) => (!BIG ? 0 : noGo(x, z) ? 2 : tight(x, z) ? 1 : 0);
const passes = (x0, z0, x, z) => { const b = rough(x, z); return b === 0 || b <= rough(x0, z0); };
function openWay(x0, z0, x, z) { if (!BIG) return true; const n = Math.ceil(Math.hypot(x - x0, z - z0)); for (let i = 1; i <= n; i++) if (!passes(x0, z0, x0 + (x - x0) * i / n, z0 + (z - z0) * i / n)) return false; return true; }

export function createWander(ctx) {
  let seed = 0x77a1;
  /** 0 = a fine place to stand, else how far from fine; OFF = no ground there */
  function cost(it, x, z) {
    const m = it.m, blocks = ctx.hatchBlocks, ring = ctx.hatchClear;
    let c = 0;
    if (ring && ring.on && m.islet < 0) { const d = Math.hypot(x - ring.x, z - ring.z), r = ring.r + radius(it) * 0.6; if (d < r) c += r - d; } // hatchfight.js: room round a fight
    if (blocks) for (let i = 0; i < blocks.length; i++) { const b = blocks[i], d = Math.hypot(x - b.x, z - b.z); if (d < b.r) c += b.r - d; }
    if (m.islet >= 0) { const I = ISLETS[m.islet], d = Math.hypot(x - I.x, z - I.z); return d > I.r * ISLET_IN ? c + d - I.r * ISLET_IN : c; }
    const I = islandAt(x, z); if (!I) return OFF;
    for (let i = 0; i < ISLANDS.length; i++) {
      const s = ISLANDS[i].station, b = ISLANDS[i].beacon;
      const ds = Math.hypot(x - s.x, z - s.z), db = Math.hypot(x - b.x, z - b.z);
      if (ds < 5) c += 5 - ds;
      if (db < 4) c += 4 - db;
    }
    const t = edgeT(I, x, z); if (t > RIM) c += (t - RIM) * I.R;
    const y = groundY(x, z), ax = groundY(x + 1, z), az = groundY(x, z + 1);
    const wade = clamp((it.h || HEIGHT[it.kind] || 2) * 0.25, 0.3, 1.6), depth = waterDepth(I, x, z, y);
    if (depth > wade) c += (depth - wade) * 4;
    const slope = Math.hypot((ax === null ? y : ax) - y, (az === null ? y : az) - y);
    if (slope > STEEP) c += (slope - STEEP) * 3;
    if (BIG && c === 0 && (noGo(x, z) || tight(x, z))) c = 6; // gorge and its lip, hot rock, steep wall, arch foot
    return c;
  }
  const height = (it, x, z) => (it.m.islet >= 0 ? isletTop(it.m.islet, x, z) : groundY(x, z));

  function rest(it, min, span) { const m = it.m; m.state = IDLE; m.timer = min + m.rng() * span; }
  /** a new goal near home with a clear straight way there; false = none found (stand a bit longer) */
  function newGoal(it) {
    const m = it.m, h = it.home, islet = m.islet >= 0;
    const reach = islet ? ISLETS[m.islet].r * ISLET_IN * 0.85 : HOME;
    for (let k = 0; k < 6; k++) {
      const a = m.rng() * TAU, d = Math.sqrt(m.rng()) * reach, x = h.x + Math.sin(a) * d, z = h.z + Math.cos(a) * d;
      if (Math.hypot(x - it.x, z - it.z) < (islet ? 1 : 3)) continue;
      if (cost(it, x, z) > 0 || cost(it, (x + it.x) / 2, (z + it.z) / 2) > 0) continue;
      m.gx = x; m.gz = z; m.state = WALK; m.timer = 30; return true;
    }
    return false;
  }
  /** nearest fine spot on rings round the item (islets: the middle) */
  function flee(it) {
    const m = it.m; m.state = FLEE; m.timer = 2;
    if (m.islet >= 0) { m.gx = ISLETS[m.islet].x; m.gz = ISLETS[m.islet].z; return; }
    const ring = ctx.hatchClear, wide = ring && ring.on ? Math.hypot(it.x - ring.x, it.z - ring.z) : 0, inRing = wide > 0 && wide < ring.r + radius(it) * 0.6;
    const a0 = inRing ? Math.atan2(it.x - ring.x, it.z - ring.z) : it.yaw;
    for (let any = BIG ? 0 : 1; any < 2; any++) for (let d = 1.5; d < 60; d *= 1.4) for (let k = 0; k < 16; k++) { // big lands: first a spot with a clear straight way, else the nearest
      const a = a0 + (inRing ? (k & 1 ? -1 : 1) * ((k + 1) >> 1) : k) * TAU / 16; // out of a fight: straight away from it first, never across it
      if (inRing && k > 10 && d < wide * 2) continue;
      const x = it.x + Math.sin(a) * d, z = it.z + Math.cos(a) * d;
      if (cost(it, x, z) === 0 && (any || openWay(it.x, it.z, x, z))) { m.gx = x; m.gz = z; return; }
    }
    const I = islandAt(it.x, it.z) || ISLANDS[0]; m.gx = I.c[0]; m.gz = I.c[2];
  }

  function start(item, islet = -1) {
    const m = item.m || (item.m = {}), home = item.home || (item.home = { x: 0, z: 0 });
    if (!(islet >= 0)) {
      islet = -1;
      if (!islandAt(item.x, item.z)) for (let i = 0; i < ISLETS.length; i++) if (Math.hypot(item.x - ISLETS[i].x, item.z - ISLETS[i].z) <= ISLETS[i].r * 1.2) { islet = i; break; }
    }
    m.islet = islet;
    if (islet >= 0) {
      const I = ISLETS[islet], d = Math.hypot(item.x - I.x, item.z - I.z);
      if (d > I.r * 0.9) { item.x = I.x + (item.x - I.x) / d * I.r * 0.9; item.z = I.z + (item.z - I.z) / d * I.r * 0.9; }
      home.x = I.x; home.z = I.z;
    } else {
      if (!islandAt(item.x, item.z)) { // should not happen: pull in from off the island
        let I = LANDS[0]; for (const J of LANDS) if (Math.hypot(item.x - J.c[0], item.z - J.c[2]) - J.R < Math.hypot(item.x - I.c[0], item.z - I.c[2]) - I.R) I = J;
        for (let k = 0; k < 80 && !(islandAt(item.x, item.z) && edgeT(I, item.x, item.z) < 0.92); k++) { item.x += (I.c[0] - item.x) * 0.05; item.z += (I.c[2] - item.z) * 0.05; }
      }
      home.x = item.x; home.z = item.z;
    }
    if (!(item.yaw === +item.yaw)) item.yaw = 0;
    if (!(item.phase >= 0)) item.phase = 0;
    if (!(item.t >= 0)) item.t = 0;
    item.walk = 0; item.pitch = 0; item.roll = 0; item.y = height(item, item.x, item.z);
    m.rng = mulberry32(seed = (seed + 0x9E37) | 0);
    m.wr = 0; m.hu = 1; m.gx = item.x; m.gz = item.z; m.lx = 0; m.lz = 0;
    rest(item, 1.5, 3);
  }

  function step(item, dt, items) {
    const m = item.m;
    if (!(dt > 0) || item.air || !m || !m.rng) return;
    if (dt > 0.1) dt = 0.1;
    item.t += dt;
    if (item.shown === false) return; // the birth show stands on the same spot: do not move before the swap
    const x = item.x, z = item.z, r = radius(item), sc = item.sc > 0 ? item.sc : 1;
    const h = item.h || HEIGHT[item.kind] || 2, tweak = ctx.tw ? ctx.tw('hatchWalk') : undefined, pace = tweak === undefined ? 1.3 : tweak;
    const stride = (STRIDE[item.kind] || h * 0.8) * sc;
    const vmax = Math.min(stride * clamp(1 / Math.sqrt(h), 0.3, 0.65), 2.2) * pace * (m.hu || (m.hu = 1)); // m/s at walk 1: a stroll, giants too
    const here = cost(item, x, z), ring = ctx.hatchClear, haste = ring && ring.on && m.state === FLEE && !item.dying ? HURRY : 1;
    if (haste !== m.hu) { m.hu += (haste - m.hu) * Math.min(1, dt * 3); if (Math.abs(haste - m.hu) < 0.01) m.hu = haste; }
    m.timer -= dt;
    if (item.dying) { if (m.state !== IDLE) m.state = IDLE; m.timer = 9; }
    else if (here > 0 && m.state !== FLEE) flee(item);
    else if (m.state === FLEE) { if (here === 0) rest(item, 1, 2); else if (m.timer <= 0) flee(item); }
    else if (m.timer <= 0) {
      if (m.state !== IDLE) rest(item, 2, 5);
      else if (pace <= 0 || !newGoal(item)) rest(item, 2, 3);
    }

    // where to face, how hard to walk
    let want = 0, err = 0, turn = 0;
    if (m.state !== IDLE) {
      const dx = (m.state === LOOK ? m.lx : m.gx) - x, dz = (m.state === LOOK ? m.lz : m.gz) - z, d = Math.hypot(dx, dz);
      const near = clamp(r * 0.3, 0.4, 1.5);
      if (m.state === WALK && d < near) rest(item, 2, 5);
      else if (d > 0.05) {
        err = wrap(Math.atan2(dx, dz) - item.yaw);
        const top = clamp(2.4 / Math.sqrt(h), 0.6, 1.5) * (0.4 + 0.6 * m.hu);
        turn = clamp(err * 1.6, -top, top);
        if (m.state !== LOOK && Math.abs(err) < 1.4) want = clamp(d / 2, 0.35, 1) * Math.max(0.3, Math.cos(err));
      }
    }
    m.wr += (turn - m.wr) * Math.min(1, dt * 4);
    item.yaw = wrap(item.yaw + m.wr * dt);
    const s = Math.sin(item.yaw), c = Math.cos(item.yaw);
    let brake = 1.4;
    if (m.state !== FLEE && item.walk > 0) { // see trouble early, slow down softly
      const look = vmax * item.walk * 0.8 + 0.6;
      if (cost(item, x + s * look, z + c * look) > 0) { want = 0; brake = 2.5; if (m.state === WALK && Math.abs(err) < 0.5) rest(item, 1, 2); }
    }
    let walk = item.walk > 0 ? item.walk : 0;
    walk += clamp(want - walk, -brake * dt, 0.9 * m.hu * dt);

    let nx = x, nz = z, moved = vmax * walk * dt;
    if (moved > 0) {
      nx = x + s * moved; nz = z + c * moved;
      if (BIG && m.state === FLEE && m.islet < 0 && !passes(x, z, nx, nz)) { if (passes(x, z, nx, z)) nz = z; else if (passes(x, z, x, nz)) nx = x; } // along the edge of hot rock or a gorge
      const next = cost(item, nx, nz);
      // fleeing may cross bad ground, never over the edge, and in the big lands not into a forbidden place from outside
      const ok = (m.state !== FLEE || m.islet >= 0 || passes(x, z, nx, nz)) && (m.state === FLEE ? next < OFF && (m.islet >= 0 || next <= here || edgeT(islandAt(nx, nz), nx, nz) <= RIM) : next === 0);
      if (!ok) { nx = x; nz = z; moved = 0; walk = Math.max(0, walk - 3 * dt); if (m.state === WALK && Math.abs(err) < 0.5) rest(item, 0.8, 1.5); }
    }
    item.walk = walk;
    if (moved > 0) { item.phase = (item.phase + moved / stride) % 1; } // feet and ground agree

    // neighbours push each other apart, softly
    if (items && !item.dying) {
      let px = 0, pz = 0;
      for (let i = 0; i < items.length; i++) {
        const o = items[i];
        if (o === item || o.air || o.dying || o.shown === false || Math.abs(o.y - item.y) > 4) continue;
        const dx = nx - o.x, dz = nz - o.z, min = (r + radius(o)) * 0.8, d2 = dx * dx + dz * dz;
        if (d2 >= min * min) continue;
        const d = Math.sqrt(d2), over = min - d;
        let ux, uz;
        if (d > 1e-3) { ux = dx / d; uz = dz / d; } else { ux = item.id < o.id ? 1 : -1; uz = 0; }
        px += ux * over; pz += uz * over;
        if (m.state === WALK && over > 0.3 && ux * s + uz * c < -0.6) rest(item, 1, 2); // walking into a friend: stop
      }
      const p = Math.hypot(px, pz);
      if (p > 0) {
        const k = Math.min(p, 0.7) / p * dt, qx = nx + px * k, qz = nz + pz * k;
        const q = cost(item, qx, qz);
        if (q === 0 || (m.state === FLEE && q <= here && (m.islet >= 0 || passes(nx, nz, qx, qz)))) { nx = qx; nz = qz; }
      }
    }

    let y = item.y;
    if (nx !== x || nz !== z) { const g = height(item, nx, nz); if (g !== null) { item.x = nx; item.z = nz; y = g; } }
    else { const g = height(item, x, z); if (g !== null) y = g; }
    item.y = y;

    // lean with the slope
    const L = clamp(r * 0.6, 0.5, 2.5), yf = height(item, item.x + s * L, item.z + c * L), yb = height(item, item.x - s * L, item.z - c * L);
    const tilt = clamp(Math.atan2((yb === null ? y : yb) - (yf === null ? y : yf), 2 * L), -0.22, 0.22);
    item.pitch += (tilt - item.pitch) * Math.min(1, dt * 3);
    item.roll += (0 - item.roll) * Math.min(1, dt * 3);
  }

  /** those near a newcomer turn and look at it for 2 to 3 s */
  function greet(newItem, items) {
    for (let i = 0; i < items.length; i++) {
      const o = items[i], m = o.m;
      if (o === newItem || o.air || o.dying || !m || !m.rng || m.state === FLEE) continue;
      if (Math.hypot(o.x - newItem.x, o.y - newItem.y, o.z - newItem.z) > 25) continue;
      m.state = LOOK; m.timer = 2 + m.rng(); m.lx = newItem.x; m.lz = newItem.z;
    }
  }

  return { start, step, greet };
}

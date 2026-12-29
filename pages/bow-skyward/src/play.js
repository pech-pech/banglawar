// Skyward play (owner P): one-thumb input, arrow flight, hits, slow motion, ride. Pure maths first (no DOM, no three).
// Aim angles are radians everywhere (archer.setAim, play.aim): absolute world yaw, 0 = -Z, positive = left; pitch up positive.
import { ISLANDS, ISLETS, LAKE, RIVER, FALLS, CLOUD_Y, TARGET_SPOTS, clamp, lerp, smooth, edgeT, groundY, islandAt, BIG, POOLS, poolAt, inArch, nextStation, prevStation } from './layout.js';
import { buildRide, dirOf, wrap } from './camera.js';

const D2R = Math.PI / 180, R2D = 180 / Math.PI;
export const DRAW_PX = 40, STEP = 1 / 120, DRAG = 0.015, MUZZLE_UP = 1.45, REACH_PX = 260, BEACON_R = 3.2, HOME_R = 10;
export const DEF = { gravity: 9.8, powerMax: 80, pullMax: 140, aimSensX: 0.09, aimSensY: 0.1, lookSens: 0.2, aimHelp: 1, dinoHit: 1.3, preview: 0.9, slowmo: 0.25, autoCenter: 1, rideSec: 6, targetR: 1, targetsUp: 3 };

// Pull (px) -> power 0..1 and pitch in degrees. Up to 70% pull mostly charges power, then the aim climbs 0.1 deg/px,
// and past full power the climb quickens gently: fine control near the horizon, high beacons inside one thumb stroke.
export function pullToAim(dy, o = DEF) {
  const pm = o.pullMax, s = o.aimSensY, k = dy - 0.7 * pm, x = Math.max(0, dy - pm);
  return { power: clamp(dy / pm, 0, 1), pitch: clamp(-4 + k * s * (k < 0 ? 0.25 : 1) + x * x * s * 0.0035, -20, 60) };
}
export function pitchToPull(deg, o = DEF) { let a = DRAW_PX, b = 900; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (pullToAim(m, o).pitch < deg) a = m; else b = m; } return (a + b) / 2; }
// A stroke that starts low on the screen is geared up so its full range still fits above the bottom edge.
export function strokeGain(startY, height) { return clamp((REACH_PX - DRAW_PX) / Math.max(40, height - startY - 10 - DRAW_PX), 1, 2.4); }
export const gearDy = (dy, gain) => (dy <= DRAW_PX ? dy : DRAW_PX + (dy - DRAW_PX) * gain);

// Turns the speed towards c without changing it.
function bend(p, v, c, q) {
  const x = c.x - p.x, y = c.y - p.y, z = c.z - p.z, d = Math.hypot(x, y, z), sp = Math.hypot(v.x, v.y, v.z);
  const nx = lerp(v.x / sp, x / d, q), ny = lerp(v.y / sp, y / d, q), nz = lerp(v.z / sp, z / d, q), l = sp / Math.hypot(nx, ny, nz);
  v.x = nx * l; v.y = ny * l; v.z = nz * l;
}
// env: {g, beacon?:{x,y,z}, help?:{x,y,z}}. beacon = the ring to fly home into, help = a dinosaur just beside the path
export function stepArrow(p, v, h, env) {
  const k = 1 - DRAG * h, vx = v.x, vy = v.y, vz = v.z;
  v.x *= k; v.y = v.y * k - env.g * h; v.z *= k;
  const b = env.beacon;
  if (b) {
    const x = b.x - p.x, y = b.y - p.y, z = b.z - p.z, d = Math.hypot(x, y, z), sp = Math.hypot(v.x, v.y, v.z);
    if (d < HOME_R && d > 0.4 && x * v.x + y * v.y + z * v.z > 0) bend(p, v, b, 1 - Math.exp(-7 * h * Math.min(1, sp / 40))); // gentle pull into the ring
  }
  if (env.help) bend(p, v, env.help, 1 - Math.exp(-7 * h));
  p.x += (vx + v.x) * 0.5 * h; p.y += (vy + v.y) * 0.5 * h; p.z += (vz + v.z) * 0.5 * h;
}
// Segment against a disc. Returns {t, dist} or null. Both faces count.
export function discHit(a, b, c, n, r) {
  const da = (a.x - c.x) * n.x + (a.y - c.y) * n.y + (a.z - c.z) * n.z, db = (b.x - c.x) * n.x + (b.y - c.y) * n.y + (b.z - c.z) * n.z;
  if (da === db || da * db > 0) return null;
  const t = da / (da - db), d = Math.hypot(lerp(a.x, b.x, t) - c.x, lerp(a.y, b.y, t) - c.y, lerp(a.z, b.z, t) - c.z);
  return d <= r ? { t, dist: d } : null;
}
export const ringScore = (dist, r) => clamp(10 - Math.floor(dist / r * 10), 1, 10);

const POOL_TOP = POOLS.reduce((m, p) => Math.max(m, p.y), -1e9);
const stationOf = (i) => clamp(i | 0, 0, ISLANDS.length - 1);
// Is this point inside something solid or wet? -> 'ground' | 'rock' | 'water' | 'ice' | 'lava' | 'cloud' | null
export function solidAt(x, y, z) {
  if (y < CLOUD_Y) return 'cloud';
  if (BIG && inArch(x, y, z)) return 'rock';
  const I = islandAt(x, z);
  if (I) {
    const g = groundY(x, z);
    if (BIG && y < POOL_TOP && g != null) { // river, ice and lava of the new lands
      const p = poolAt(x, z); if (p && y < p.y && y > p.y - 8 && g <= p.y + 0.05) return p.kind === 'river' ? 'water' : p.kind;
    }
    if (!BIG && I.id === 1 && g != null) {
      if (y < LAKE.y && g < LAKE.y && Math.hypot(x - LAKE.x, z - LAKE.z) < LAKE.r) return 'water';
      if (y < FALLS.topY && g < FALLS.topY && z > RIVER.z0 - 4 && Math.abs(x - RIVER.x) < RIVER.half + 1.4) return 'water';
    }
    if (g != null && y < g) { const t = edgeT(I, x, z); if (y > g - 1.5 - I.depth * (1 - t * t)) return t > 0.96 ? 'rock' : 'ground'; }
  }
  for (const s of ISLETS) {
    const d = s.y - y; if (d < 0 || d > s.r * 1.6) continue;
    if (Math.hypot(x - s.x, z - s.z) < s.r * Math.sqrt(1 - d / (s.r * 1.6))) return 'rock';
  }
  return null;
}
export function worldHit(a, b) {
  const s = solidAt(b.x, b.y, b.z); if (!s) return null;
  let lo = 0, hi = 1;
  for (let i = 0; i < 7; i++) { const m = (lo + hi) / 2; if (solidAt(lerp(a.x, b.x, m), lerp(a.y, b.y, m), lerp(a.z, b.z, m))) hi = m; else lo = m; }
  return { t: hi, surface: s };
}
export function spotTargets(station, scale = 1) {
  const st = ISLANDS[station].station;
  return TARGET_SPOTS[station].map((s, id) => { const x = st.x - s.x, z = st.z - s.z, l = Math.hypot(x, z); return { id, pos: { x: s.x, y: s.cy, z: s.z }, r: s.r * scale, active: true, normal: { x: x / l, y: 0, z: z / l } }; });
}
export function beaconDisc(i) {
  const I = ISLANDS[i], st = ISLANDS[prevStation(i)].station, x = st.x - I.beacon.x, z = st.z - I.beacon.z, l = Math.hypot(x, z);
  return { pos: { x: I.beacon.x, y: I.beacon.cy, z: I.beacon.z }, r: BEACON_R, normal: { x: x / l, y: 0, z: z / l } };
}
export const muzzleOf = station => { const s = ISLANDS[station].station; return { x: s.x, y: s.y + MUZZLE_UP, z: s.z }; };
// Whole flight, pure. targets: list like spotTargets. -> {kind:'target'|'beacon'|'miss', ...}
export function simulate({ from, yaw, pitch, speed, g = DEF.gravity, targets = [], beacon = null, max = 12 }) {
  const p = { ...from }, d = dirOf(yaw, pitch), v = { x: d.x * speed, y: d.y * speed, z: d.z * speed }, a = {};
  const env = { g, beacon: beacon?.pos };
  for (let t = 0; t < max; t += STEP) {
    a.x = p.x; a.y = p.y; a.z = p.z; stepArrow(p, v, STEP, env);
    let best = null;
    for (const T of targets) { const h = discHit(a, p, T.pos, T.normal, T.r); if (h && (!best || h.t < best.t)) best = { kind: 'target', id: T.id, t: h.t, dist: h.dist, score: ringScore(h.dist, T.r) }; }
    if (beacon) { const h = discHit(a, p, beacon.pos, beacon.normal, beacon.r); if (h && (!best || h.t < best.t)) best = { kind: 'beacon', t: h.t, dist: h.dist }; }
    const w = worldHit(a, p); if (w && (!best || w.t < best.t)) best = { kind: 'miss', t: w.t, surface: w.surface };
    if (best) { best.time = t + best.t * STEP; best.pos = { x: lerp(a.x, p.x, best.t), y: lerp(a.y, p.y, best.t), z: lerp(a.z, p.z, best.t) }; return best; }
  }
  return { kind: 'miss', surface: 'cloud', time: max, pos: p };
}
// Yaw and pitch (radians) that put the arrow through `to`. null when out of range.
export function solveShot({ from, to, speed, g = DEF.gravity }) {
  const dx = to.x - from.x, dz = to.z - from.z, dist = Math.hypot(dx, dz), base = Math.atan2(-dx, -dz), fx = dx / dist, fz = dz / dist;
  let yaw = base, pitch = Math.atan2(to.y - from.y, dist) + g * dist / (2 * speed * speed);
  const env = { g };
  for (let i = 0; i < 24; i++) {
    const p = { ...from }, d = dirOf(yaw, pitch), v = { x: d.x * speed, y: d.y * speed, z: d.z * speed }; let a = { ...p }, along = 0, prev = 0, ok = false;
    for (let t = 0; t < 12; t += STEP) { a = { ...p }; prev = along; stepArrow(p, v, STEP, env); along = (p.x - from.x) * fx + (p.z - from.z) * fz; if (along >= dist) { ok = true; break; } }
    if (!ok) return null;
    const k = (dist - prev) / (along - prev), x = lerp(a.x, p.x, k), y = lerp(a.y, p.y, k), z = lerp(a.z, p.z, k);
    const ey = to.y - y, el = (to.x - x) * fz - (to.z - z) * fx;
    if (Math.abs(ey) < 1e-3 && Math.abs(el) < 1e-3) return { yaw, pitch };
    pitch += ey / dist * Math.cos(pitch) ** 2; yaw += el / dist;
    if (Math.abs(pitch) > 1.05) return null;
  }
  return null;
}

// ---------------------------------------------------------------------------------------------------------------
export function createPlay(ctx) {
  const api = () => ctx.api || {}, V3 = ctx.camera.position.constructor, el = ctx.renderer?.domElement;
  const tw = k => { const v = ctx.tw?.(k); return Number.isFinite(v) ? v : DEF[k]; };
  const opts = { get pullMax() { return tw('pullMax'); }, get aimSensY() { return tw('aimSensY'); } };
  const now = () => (typeof performance !== 'undefined' ? performance.now() : 0);
  const H = () => (ctx.mode === 'hatch' ? api().hatch : null);                  // the egg mode; null in the hunt
  const IDLE = pullToAim(DRAW_PX).pitch * D2R;

  const aim = { yaw: 0, pitch: IDLE, power: 0 };                                // smoothed: what everyone sees
  const want = { yaw: 0, pitch: IDLE, power: 0 }, aimV = { yaw: 0, pitch: 0, power: 0 };
  const arrow = { pos: new V3(), vel: new V3(), live: false };
  const p0 = new V3(), p1 = new V3(), sv = new V3(), from = new V3();
  const stats = { shots: 0, hits: 0, best: 0, last: 0, longest: 0, streak: 0, bestStreak: 0, bulls: 0, rides: 0, dinos: 0, ghosts: 0, hurts: 0 };
  const shots = [], timers = [], broken = new Set();
  let state = null, acc = 0, flown = 0, slow = false, impT = 0, impHold = 0, impSlow = 0, lastRt = null, held = null, freeze = false, arcOn = false, shot = null, ride = null;
  let felt = null;                                                              // what the last dinosaur made of the arrow: 'ghost' | 'hurt'
  let turnDue = false, turnR = 0, turnV = 0;                                    // auto turn to the next target: what is left to turn, and its speed
  let pausedBy = null, pausedT = 0;                                             // a short scene has the camera ('grab'): no input but a tap to skip
  let placed = -1, ptr = null;                                                               // {id,x0,y0,x,y,gain,draw,moved,t0,early,hist}

  // ----- helpers
  const env = { g: 9.8, beacon: null, help: null };
  const isOpen = () => (api().hunt ? api().hunt.open : true);                   // the beacon waits for enough ghosts
  const prey = () => api().dinos?.prey?.() || [];
  function beacon() {
    const i = nextStation(ctx.station), b = beaconDisc(i), q = api().targets?.beacon?.(i);
    if (q?.pos && Number.isFinite(q.pos.x)) b.pos = q.pos; b.r = Math.max(BEACON_R, q?.r || 0); return b;
  }
  let fallback = [];
  function targets() { const l = api().targets?.list?.(); return Array.isArray(l) ? l : fallback; }
  function normalOf(T) { if (T.normal) return T.normal; const m = muzzleOf(ctx.station), x = m.x - T.pos.x, z = m.z - T.pos.z, l = Math.hypot(x, z) || 1; return { x: x / l, y: 0, z: z / l }; }
  function muzzle(o) {
    const m = muzzleOf(ctx.station); o.set(NaN, NaN, NaN);
    try { api().archer?.muzzle?.(o); } catch { /* fallback below */ }
    if (!(Math.hypot(o.x - m.x, o.y - m.y, o.z - m.z) < 2.5)) o.set(m.x, m.y, m.z);
    return o;
  }
  function setState(s) { state = s; ctx.state = s; ctx.bus?.emit?.('state', { s }); }
  function arc(on) {
    if (on) { api().targets?.showArc?.(predict(tw('preview')), aim.power); arcOn = true; }
    else if (arcOn) { api().targets?.showArc?.(null, 0); arcOn = false; }
  }
  // The dotted arc: what the bow will really do, gravity included.
  const pool = [];
  function predict(sec = tw('preview'), dots = 30) {
    const out = []; if (!(sec > 0)) return out;
    muzzle(p0); const d = dirOf(aim.yaw, aim.pitch, {}), sp = Math.max(1, aim.power * tw('powerMax'));
    const p = { x: p0.x, y: p0.y, z: p0.z }, v = { x: d.x * sp, y: d.y * sp, z: d.z * sp }, e = { g: tw('gravity') };
    const n = Math.max(1, Math.round(sec / dots / STEP));
    for (let i = 0; i < dots; i++) {
      for (let j = 0; j < n; j++) stepArrow(p, v, STEP, e);
      if (solidAt(p.x, p.y, p.z)) break;
      out.push((pool[i] ||= new V3()).set(p.x, p.y, p.z));
    }
    return out;
  }

  // ----- state changes
  function toAim(cut) {
    ctx.timeScale = 1; slow = false; freeze = false; arrow.live = false; ride = null;
    api().archer?.setVisible?.(true); api().archer?.setArrow?.(arrow.pos, arrow.vel, false);
    want.pitch = IDLE; want.power = 0; held = null;
    setState('aim'); api().cam?.set?.('aim', { cut }); faceNext();
    if (ptr) { rebase(ptr); }                                                   // a thumb already down starts drawing at once
  }
  // A scene takes over: only from a quiet aim view. A thumb on the glass, a pull or a turn to the next target blocks it. The aim is not touched.
  const still = () => state === 'aim' && !held && !ptr && Math.abs(turnR) < 0.01 && !api().armory?.picking;
  function pauseFor(name) {
    if (!still()) return false;
    pausedBy = name; pausedT = 0; want.power = 0; arc(false); setState(name); return true;
  }
  function resume(d = {}) {
    if (!pausedBy || state !== pausedBy) return false;
    pausedBy = null; ctx.timeScale = 1; setState('aim'); api().cam?.set?.('aim', d);
    if (ptr) rebase(ptr); return true;                                          // a thumb already down starts drawing at once
  }
  // After a hit or a landing the view turns to the next target. A miss keeps the player's own aim.
  function faceNext() {
    if (!turnDue) return; turnDue = false; turnR = turnV = 0;
    const g = tw('autoCenter') >= 0.5 ? api().hunt?.goal?.() : null; if (!g?.pos) return;
    const m = muzzleOf(ctx.station); turnR = wrap(want.yaw - Math.atan2(-(g.pos.x - m.x), -(g.pos.z - m.z)));
  }
  function turnStep(rdt) {                                                       // added on top of the thumb, so a pull during the turn still counts
    if (!turnR) return;
    const w = 6, q = turnV + w * turnR, e = Math.exp(-w * rdt); let r = (turnR + q * rdt) * e; turnV = (turnV - w * q * rdt) * e;
    if (Math.abs(r) < 1e-4) r = turnV = 0;
    const d = r - turnR; turnR = r; want.yaw += d; aim.yaw += d; if (ptr) for (const h of ptr.hist) h.yaw += d;
  }
  function toStation(i) {
    turnDue = true;
    ctx.station = placed = i; broken.clear(); timers.length = 0;
    fallback = spotTargets(i, tw('targetR')).slice(0, tw('targetsUp'));
    api().archer?.setStation?.(i); api().targets?.activate?.(i); api().hunt?.visit?.(i);
    want.yaw = aim.yaw = ISLANDS[i].station.yaw; aimV.yaw = 0;
    want.pitch = aim.pitch = IDLE; want.power = aim.power = 0; aimV.pitch = aimV.power = 0;
    api().archer?.setAim?.(aim.yaw, aim.pitch, 0);
  }
  function toMenu(cut) {
    if (ptr?.draw) ctx.bus?.emit?.('cancel', {});
    ptr = null; arrow.live = false; ride = null; held = null; slow = false; want.power = 0; ctx.timeScale = 1; arc(false);
    api().archer?.setArrow?.(arrow.pos, arrow.vel, false); setState('menu'); api().cam?.set?.('menu', { cut });
  }
  function fire(yaw, pitch, power) {
    turnR = turnV = 0; aim.yaw = want.yaw = yaw; aim.pitch = want.pitch = pitch; aim.power = power; aimV.yaw = aimV.pitch = aimV.power = 0;
    api().archer?.setAim?.(yaw, pitch, power);
    muzzle(from); const d = dirOf(yaw, pitch, {}), sp = power * tw('powerMax');
    arrow.pos.copy(from); p0.copy(from); p1.copy(from); sv.set(d.x * sp, d.y * sp, d.z * sp); arrow.vel.copy(sv); arrow.live = true;
    acc = 0; flown = 0; brushed.clear(); slow = false; held = null; stats.shots++;
    shot = { n: stats.shots, station: ctx.station, yaw: +(wrap(yaw - ISLANDS[ctx.station].station.yaw) * R2D).toFixed(2), pitch: +(pitch * R2D).toFixed(2), power: +power.toFixed(3), res: null };
    shots.push(shot); if (shots.length > 40) shots.shift();
    arc(false); api().archer?.release?.(); want.power = 0;
    setState('flight'); ctx.bus?.emit?.('release', { power });
    api().archer?.setArrow?.(arrow.pos, arrow.vel, true);
    api().cam?.set?.('flight', { baseVel: { x: sv.x, y: sv.y, z: sv.z } });
  }
  let cutTo = false;                                                            // skipped flights cut to the hit, they do not race across the sky
  const camImpact = d => api().cam?.set?.('impact', cutTo ? { ...d, cut: true } : d);
  function endFlight() { arrow.live = false; arrow.pos.copy(p1); }
  function impact(hold, slowFor) { impT = 0; impHold = hold; impSlow = slowFor; ctx.timeScale = slowFor > 0 ? tw('slowmo') : 1; setState('impact'); }

  function resolve(ev) {
    p1.set(ev.pos.x, ev.pos.y, ev.pos.z); endFlight();
    const pos = p1.clone(), dir = sv.clone().normalize(), back = Math.hypot(dir.x, dir.z) || 1, n = { x: -dir.x / back, y: 0, z: -dir.z / back };
    const dist = from.distanceTo(pos), A = api();
    if (ctx.focus) ctx.focus.copy(pos);
    if (ev.kind === 'target') {
      A.archer?.setArrow?.(arrow.pos, sv, false);
      stats.hits++; stats.streak++; stats.bestStreak = Math.max(stats.bestStreak, stats.streak); stats.last = ev.score; stats.best = Math.max(stats.best, ev.score);
      stats.longest = Math.max(stats.longest, dist); const bull = ev.score >= 9; if (bull) stats.bulls++;   // admin default: gold (9 and 10) counts as bullseye
      shot.res = ev.score; shot.dist = +dist.toFixed(1);
      broken.add(ev.T.id); ev.T.active = A.targets ? ev.T.active : false;
      const c = ev.T.pos, r = ev.T.r;
      impact(bull ? 1.7 : 1.3, bull ? 0.75 : 0.45);
      camImpact({ pos: { x: c.x, y: c.y, z: c.z }, normal: normalOf(ev.T), r, kind: 'target' });
      A.targets?.hit?.(ev.T.id, pos, ev.score); A.hunt?.round?.(); turnDue = true;
      timers.push({ t: 3, id: ev.T.id });
      ctx.bus?.emit?.('hit', { pos, score: ev.score, kind: 'target', id: ev.T.id, dist, bull });
      return;
    }
    if (ev.kind === 'beacon') { shot.res = 'beacon'; stats.streak++; stats.bestStreak = Math.max(stats.bestStreak, stats.streak); stats.longest = Math.max(stats.longest, dist); stats.rides++; startRide(nextStation(ctx.station), pos, dir); return; }
    if (ev.kind === 'dino' && H()) {                                            // a standing one: it grows, nothing is hurt
      shot.res = 'dino'; shot.who = ev.who; shot.dist = +dist.toFixed(1); A.archer?.setArrow?.(arrow.pos, sv, false);
      stats.streak++; stats.bestStreak = Math.max(stats.bestStreak, stats.streak); stats.longest = Math.max(stats.longest, dist);
      born(H().struck?.(ev.who, pos, dist), pos, n, false);
      return;
    }
    if (ev.kind === 'dino') {
      shot.res = 'dino'; shot.who = ev.who; shot.dist = +dist.toFixed(1); A.archer?.setArrow?.(arrow.pos, sv, false);
      stats.streak++; stats.bestStreak = Math.max(stats.bestStreak, stats.streak); stats.longest = Math.max(stats.longest, dist);
      const q = prey().find(d => d.who === ev.who);
      impact(1.9, 0.45); camImpact({ pos: { x: pos.x, y: pos.y, z: pos.z }, normal: n, r: clamp((q?.r || 1.2) * 1.5, 1.9, 5.5), kind: 'dino', big: !!q?.big });
      touched(ev.who, pos, dist); turnDue = true;
      if (felt) shot.res = felt;
      if (felt === 'hurt') { impHold = 1.5; impSlow = 0.35; }                   // not the last hit: the moment is a little shorter
      return;
    }
    stats.streak = 0; shot.res = ev.surface;
    const egg = H();
    if (egg) {                                                                  // the weapon turns into the dinosaur: nothing sticks
      A.archer?.setArrow?.(arrow.pos, sv, false);
      born(egg.landed?.(ev.surface, pos, sv.clone()), pos, n, ev.surface === 'cloud');
      ctx.bus?.emit?.('miss', { pos, surface: ev.surface });
      return;
    }
    const solid = ev.surface === 'ground' || ev.surface === 'rock' || ev.surface === 'ice';
    if (solid) A.archer?.stick?.(pos, dir);
    A.archer?.setArrow?.(arrow.pos, sv, false);
    impact(0.8, 0); camImpact({ pos: { x: pos.x, y: pos.y, z: pos.z }, normal: n, r: ev.surface === 'cloud' ? 2.2 : 1.1, kind: ev.surface });
    ctx.bus?.emit?.('miss', { pos, surface: ev.surface });
  }

  // Hatch: hold on the birth at normal speed (it runs on world time).
  function born(b, pos, n, air) {
    impact(b?.hold ?? 0.8, 0);
    camImpact({ pos: b?.pos || pos, normal: n, r: b?.r || 1.2, big: !!b?.big, air: b?.air ?? air, kind: 'birth' });
  }

  function touched(who, pos, dist, through) {                                   // an arrow met a dinosaur: it feels it, then turns into a ghost
    stats.dinos++; ctx.bus?.emit?.('dinotouch', through ? { pos, who, through } : { pos, who });
    felt = null;
    if (api().hunt?.hit?.(who, pos, dist)) { stats.ghosts++; felt = 'ghost'; }
  }

  // ----- ride
  function startRide(to, pos, dir) {
    ctx.timeScale = 1; slow = false; setState('ride');
    ctx.bus?.emit?.('beacon', { to, pos });
    ride = { to, u: 0, s: 0, t: 0, swapped: false, path: ctx.reduced ? null : buildRide(to, pos, dir), fade: !!ctx.reduced };
    ctx.bus?.emit?.('ridestart', { to });
    if (ride.fade) { api().archer?.setArrow?.(arrow.pos, sv, false); api().ui?.fade?.(true, 0.4); }
    else api().cam?.set?.('ride', {});
  }
  function swap() { if (!ride.swapped) { ride.swapped = true; toStation(ride.to); if (ride.fade) api().cam?.set?.('aim', { cut: true }); } }
  function endRide(cut) {
    const to = ride.to, fade = ride.fade; swap(); toAim(cut || fade); if (fade) api().ui?.fade?.(false, 0.4);
    ctx.bus?.emit?.('rideend', { to });
  }
  const move = { pos: arrow.pos, vel: arrow.vel };
  function updateRide(rdt) {
    ride.t += rdt;
    if (ride.fade) { if (ride.t >= 0.42) endRide(true); return; }
    const sec = Math.max(1, tw('rideSec')) * (BIG ? clamp(ride.path.sAt(1) / 380, 1, 1.4) : 1); ride.u = Math.min(1, ride.t / sec);
    const s1 = ride.path.sAt(ride.u), sp = (s1 - ride.s) / rdt; ride.s = s1;
    ride.path.at(s1, arrow.pos); ride.path.tan(s1, arrow.vel); arrow.vel.multiplyScalar(Math.max(8, sp));
    if (ride.u > 0.35) swap();                                                  // old and new stations are both out of view here
    api().archer?.setArrow?.(arrow.pos, arrow.vel, ride.s < ride.path.len - 3);
    ctx.focus?.copy(arrow.pos); ctx.bus?.emit?.('arrowmove', move);
    if (ride.u >= 1) endRide(false);
  }

  // ----- flight
  function testStep(a, b, list, B, full) {
    let best = null;
    for (const T of list) {
      const dead = !T.active;
      if (dead && (broken.has(T.id) || T.broken || T.brk > 0 || T.visible === false)) continue;
      const h = discHit(a, b, T.pos, normalOf(T), T.r);
      if (h && (!best || h.t < best.t)) best = dead ? { kind: 'miss', surface: 'rock', t: h.t } : { kind: 'target', T, t: h.t, score: ringScore(h.dist, T.r) };
    }
    const h = B && discHit(a, b, B.pos, B.normal, B.r); if (h && (!best || h.t < best.t)) best = { kind: 'beacon', t: h.t };
    if (full) {
      const w = worldHit(a, b); if (w && (!best || w.t < best.t)) best = { kind: 'miss', surface: w.surface, t: w.t };
      const d = full === true && flown > 0.05 ? api().dinos?.hitTest?.(a, b) : null;
      if (d) { const L = a.distanceTo(b) || 1, q = d.pos ? clamp(Math.hypot(d.pos.x - a.x, d.pos.y - a.y, d.pos.z - a.z) / L, 0, 1) : 0.5; if (!best || q < best.t) best = { kind: 'dino', who: d.who, t: q }; }
    }
    if (best) best.pos = { x: lerp(a.x, b.x, best.t), y: lerp(a.y, b.y, best.t), z: lerp(a.z, b.z, best.t) };
    return best;
  }
  function stepFlight() {                                                       // one fixed step. true when it ended
    p0.copy(p1); aimHelp(); stepArrow(p1, sv, STEP, env); flown += STEP;
    let ev = testStep(p0, p1, curList, curB, true);
    if (ev?.kind === 'dino') {
      const end = pathEnd();
      if (end?.kind === 'beacon') {                                             // on course for the ring: a dino feels it, the arrow flies on
        if (!H() && !brushed.has(ev.who)) { brushed.add(ev.who); touched(ev.who, p1.clone().copy(ev.pos), from.distanceTo(p1), true); }
        ev = end.now ? end : null;
      }
    }
    if (ev) { resolve(ev); return true; }
    if (flown > 9) { resolve({ kind: 'miss', surface: 'cloud', pos: { x: p1.x, y: p1.y, z: p1.z } }); return true; }
    return false;
  }
  let curList = [], curB = null;
  function prepFlight() { curList = targets(); for (const T of curList) if (T.active) broken.delete(T.id); curB = isOpen() ? beacon() : null; env.g = tw('gravity'); env.beacon = curB?.pos || null; env.help = null; }
  function aimHelp() {                                                          // close to a living dinosaur: the arrow bends a little its way
    env.help = null; const help = H() ? 0 : tw('aimHelp'); if (!(help > 0)) return;
    const sp = sv.length() || 1; let best = 1e9;
    for (const d of prey()) {
      if (d.ghost) continue;
      const x = d.pos.x - p1.x, y = d.pos.y - p1.y, z = d.pos.z - p1.z, al = (x * sv.x + y * sv.y + z * sv.z) / sp;
      if (al < 0.5 || al > 22 || al > best) continue;
      const off = Math.sqrt(Math.max(0, x * x + y * y + z * z - al * al)), r = d.kind === 'longneck' ? 2 : d.r * 0.6;
      if (off > r && off < r + help + 0.3) { best = al; env.help = d.pos; }
    }
  }
  function preyNear(a, b) {
    const x = b.x - a.x, y = b.y - a.y, z = b.z - a.z, L = x * x + y * y + z * z || 1e-9;
    for (const d of prey()) if (!d.ghost) { const k = clamp(((d.pos.x - a.x) * x + (d.pos.y - a.y) * y + (d.pos.z - a.z) * z) / L, 0, 1); if (Math.hypot(a.x + x * k - d.pos.x, a.y + y * k - d.pos.y, a.z + z * k - d.pos.z) < Math.min(2.2, d.r * 1.1)) return true; }
    return false;
  }
  const q0 = {}, q1 = {}, qv = {}, brushed = new Set();
  function pathEnd() {                                                          // what this arrow meets if no dino is in the way
    const e = testStep(p0, p1, curList, curB, 'world'); if (e) { e.now = true; return e; }
    q1.x = p1.x; q1.y = p1.y; q1.z = p1.z; qv.x = sv.x; qv.y = sv.y; qv.z = sv.z;
    for (let t = flown; t < 9; t += STEP) { q0.x = q1.x; q0.y = q1.y; q0.z = q1.z; stepArrow(q1, qv, STEP, env); const h = testStep(q0, q1, curList, curB, 'world'); if (h) return h; }
    return null;
  }
  function willHit(sec) {
    q1.x = p1.x; q1.y = p1.y; q1.z = p1.z; qv.x = sv.x; qv.y = sv.y; qv.z = sv.z;
    const live = curList.filter(T => T.active);
    for (let t = 0; t < sec; t += STEP) { q0.x = q1.x; q0.y = q1.y; q0.z = q1.z; stepArrow(q1, qv, STEP, env); if (testStep(q0, q1, live, curB, false) || preyNear(q0, q1)) return true; }
    return false;
  }
  function updateFlight(dt) {
    prepFlight();
    if (!slow && willHit(0.35)) { slow = true; ctx.timeScale = tw('slowmo'); }
    acc += dt;
    while (acc >= STEP) { acc -= STEP; if (stepFlight()) return; }
    arrow.pos.lerpVectors(p0, p1, acc / STEP); arrow.vel.copy(sv);               // interpolated: slow motion stays perfectly smooth
    ctx.focus?.copy(arrow.pos);
    api().archer?.setArrow?.(arrow.pos, arrow.vel, true);
    ctx.bus?.emit?.('arrowmove', move);
  }
  function skip() {
    if (state === 'flight') { prepFlight(); cutTo = true; for (let i = 0; i < 1300 && state === 'flight'; i++) stepFlight(); cutTo = false; if (state === 'impact') { impSlow = Math.min(impSlow, 0.25); if (!H() && typeof shot?.res !== 'number' && !['dino', 'ghost', 'hurt'].includes(shot?.res)) toAim(); } }
    else if (state === 'impact') { if (!H() || impT > 0.25) toAim(); }           // hatch: the tap that skipped does not skip the birth too
    else if (state === 'ride' && ride) endRide(true);
    else if (state === pausedBy) { api().fight?.skip?.(); resume(); }            // skip() ends the scene, resume() is the safety net
  }

  // ----- input
  const evT = e => (Number.isFinite(e.timeStamp) && e.timeStamp > 0 ? e.timeStamp : now());
  function rebase(p) {
    p.x0 = p.x; p.y0 = p.y; p.draw = false; p.early = false; p.moved = 0; p.locked = false;
    p.gain = strokeGain(p.y0, el?.clientHeight || 640); p.hist = [];
  }
  function sample(p, x, y, t) {
    const dx = x - p.x, dyRaw = y - p.y0; p.x = x; p.y = y;
    p.moved = Math.max(p.moved, Math.hypot(x - p.x0, y - p.y0));
    if (p.early || state !== 'aim') return;
    const was = p.draw, egg = H();
    p.draw = dyRaw >= DRAW_PX;
    if (egg && (p.locked || (p.draw && !egg.armed))) {                           // no egg open: this stroke only looks around
      if (!p.locked) { p.locked = true; ctx.bus?.emit?.('hatchlocked', {}); if (was) ctx.bus?.emit?.('cancel', {}); }
      p.draw = false;
    }
    if (!p.draw && Math.abs(x - p.x0) > 14) turnR = turnV = 0;                    // looking around by hand wins
    want.yaw -= dx * (p.draw ? tw('aimSensX') : tw('lookSens')) * D2R;
    if (p.draw) { const a = pullToAim(gearDy(dyRaw, p.gain), opts); want.pitch = a.pitch * D2R; want.power = a.power; }
    else { want.pitch = IDLE; want.power = 0; }
    p.hist.push({ t, x, y, draw: p.draw, yaw: want.yaw, pitch: want.pitch, power: want.power }); if (p.hist.length > 40) p.hist.shift();
  }
  function down(e) {
    if (ptr || (e.button != null && e.button > 0) || state === 'menu' || state == null || api().armory?.picking) return;
    e.preventDefault?.();
    try { el.setPointerCapture?.(e.pointerId); } catch { /* synthetic pointer */ }
    ptr = { id: e.pointerId, x: e.clientX, y: e.clientY, t0: evT(e) }; rebase(ptr);
    if (state === 'impact' && impT > 0.25) toAim();                             // next shot starts the moment you touch
    else if (state !== 'aim') ptr.early = true;
    held = null;
  }
  function moveEv(e) {
    if (!ptr || e.pointerId !== ptr.id) return;
    const l = e.getCoalescedEvents?.(); if (l && l.length > 1) for (const c of l) sample(ptr, c.clientX, c.clientY, evT(c)); else sample(ptr, e.clientX, e.clientY, evT(e));
  }
  function up(e) {
    if (!ptr || e.pointerId !== ptr.id) return;
    const p = ptr, t = evT(e);
    if (p.early) { ptr = null; if (p.moved < 14 && t - p.t0 < 450) skip(); return; }
    if (state !== 'aim') { ptr = null; return; }
    const wasDraw = p.draw;
    if (e.clientX !== p.x || e.clientY !== p.y) sample(p, e.clientX, e.clientY, t);
    ptr = null;
    if (p.locked) { stopDraw(false); return; }
    if (p.y - p.y0 < DRAW_PX) { stopDraw(wasDraw || p.hist.some(h => h.draw)); return; }
    let s = p.hist[p.hist.length - 1]; const T = t - 60;
    for (let i = p.hist.length - 1; i >= 0 && p.hist[i].draw; i--) if (p.hist[i].t <= T) {   // the aim before the thumb rolled off the glass;
      if (Math.hypot(p.hist[i].x - p.x, p.hist[i].y - p.y) < 16) s = p.hist[i]; break;        // a bigger move is a real pull and counts in full
    }
    if (!s) { stopDraw(true); return; }
    fire(s.yaw, s.pitch, s.power);
  }
  function stopDraw(was) { want.pitch = IDLE; want.power = 0; arc(false); if (was) ctx.bus?.emit?.('cancel', {}); }
  function cancel(e) { if (!ptr || (e && e.pointerId !== ptr.id)) return; const p = ptr; ptr = null; if (!p.early && state === 'aim') stopDraw(p.draw); }
  const lost = e => { if (ptr && e.pointerId === ptr.id) cancel(e); }, blur = () => cancel(), nope = e => e.preventDefault?.();
  if (el?.addEventListener) {
    if (el.style) { el.style.touchAction = 'none'; el.style.userSelect = 'none'; el.style.webkitUserSelect = 'none'; }
    el.addEventListener('pointerdown', down); el.addEventListener('pointermove', moveEv); el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', cancel); el.addEventListener('lostpointercapture', lost); el.addEventListener('contextmenu', nope);
    if (typeof window !== 'undefined') window.addEventListener?.('blur', blur);
  }

  // ----- frame
  function spring(k, w, h) { const d = aim[k] - want[k], q = aimV[k] + w * d, e = Math.exp(-w * h); aim[k] = want[k] + (d + q * h) * e; aimV[k] = (aimV[k] - w * q * h) * e; }
  function update(dt) {
    const rt = ctx.rt; let rdt = lastRt != null && Number.isFinite(rt) ? rt - lastRt : NaN;
    if (!(rdt > 0)) rdt = dt / Math.max(0.05, ctx.timeScale || 1);
    if (Number.isFinite(rt)) lastRt = rt; rdt = clamp(rdt, 1e-4, 0.05);
    if (state !== ctx.state) {                                                  // ui or engine changed the state directly
      if (ctx.state === 'menu' || ctx.state == null) toMenu(state == null); else if (ctx.state === 'aim') start(); else ctx.state = state || 'menu';
    }
    if (state === 'aim' && !held) turnStep(rdt);
    if (state === 'aim' && !held) { spring('yaw', 45, rdt); spring('pitch', 45, rdt); spring('power', 45, rdt); }
    else if (held) { aim.yaw = want.yaw = held.yaw; aim.pitch = want.pitch = held.pitch; aim.power = want.power = held.power; }
    else if (state !== 'menu') spring('power', 16, rdt);
    aim.power = clamp(aim.power, 0, 1);
    api().archer?.setAim?.(aim.yaw, aim.pitch, state === 'aim' ? aim.power : 0);

    if (state === 'aim') {
      const st = ISLANDS[ctx.station].station; if (ctx.focus) { p0.set(st.x, st.y + 1, st.z); ctx.focus.lerp(p0, 1 - Math.exp(-rdt * 6)); }
      const drawing = !!(held || ptr?.draw);
      if (drawing) ctx.bus?.emit?.('draw', { power: aim.power });
      arc(drawing);
    } else if (state === 'flight') updateFlight(dt);
    else if (state === 'impact') { impT += rdt; if (impT > impSlow) ctx.timeScale = 1; if (impT > impHold && !freeze) toAim(); }
    else if (state === 'ride' && ride) updateRide(rdt);
    else if (state === pausedBy) { pausedT += rdt; if (pausedT > 40 || (pausedT > 0.5 && !api().fight?.scene)) resume(); } // the scene is gone without a word: give the game back

    for (let i = timers.length - 1; i >= 0; i--) if ((timers[i].t -= dt) <= 0) {
      const T = timers.splice(i, 1)[0];
      if (api().targets) api().targets.pickNext?.(); else { const f = fallback.find(q => q.id === T.id); if (f) f.active = true; }
    }
  }
  function start(i) {
    if (ctx.station == null) ctx.station = 0;
    const s = Number.isInteger(i) && i >= 0 && i < ISLANDS.length ? i : ctx.station; if (s !== placed) toStation(s); else if (state === 'aim') return;
    toAim(false);
  }

  // Exact aim at a target id or 'beacon' or a dinosaur's name (tests, screenshots).
  function solve(id) {
    const T = id === 'beacon' ? beacon() : typeof id === 'string' ? prey().find(q => q.who === id) : targets().find(q => q.id === id) || targets().filter(q => q.active)[0]; if (!T) return null;
    let s = null; const A = api().archer;
    for (let i = 0; i < 4; i++) {                                               // the arrow tip moves with the aim: settle both together
      if (s) A?.setAim?.(s.yaw, s.pitch, 1);
      muzzle(from); s = solveShot({ from: { x: from.x, y: from.y, z: from.z }, to: T.pos, speed: tw('powerMax'), g: tw('gravity') }); if (!s) break;
    }
    A?.setAim?.(aim.yaw, aim.pitch, state === 'aim' ? aim.power : 0);
    return s && { ...s, power: 1 };
  }
  function nearestActive() { const g = api().hunt?.goal?.(); if (g) return g.id; const m = muzzleOf(ctx.station); return targets().filter(q => q.active).sort((a, b) => Math.hypot(a.pos.x - m.x, a.pos.z - m.z) - Math.hypot(b.pos.x - m.x, b.pos.z - m.z))[0]?.id; }
  // Ready-made moments for __test.goto and screenshots
  function goto(name, id) {
    if (name === 'menu') { toMenu(true); return true; }
    const s = name === 'aim-falls' ? 1 : name === 'aim' ? 0 : ctx.station || 0;
    toStation(s);                                                                 // always from the default view
    if (ptr) cancel(); toAim(true); api().cam?.update?.(1e-4);                    // settle the cut before the next mode starts from it
    if (id != null && typeof id !== 'string' && !targets().find(q => q.id === id)?.active) id = null;
    if (name === 'draw') { const a = solve(id ?? nearestActive()); if (a) { held = a; aim.yaw = want.yaw = a.yaw; } }
    else if (name === 'flight') { const a = solve(id ?? 'beacon'); if (a) fire(a.yaw, a.pitch, 1); }
    else if (name === 'impact') { const a = solve(id ?? nearestActive()); if (a) { fire(a.yaw, a.pitch, 1); prepFlight(); cutTo = true; for (let i = 0; i < 1300 && state === 'flight'; i++) stepFlight(); cutTo = false; freeze = state === 'impact'; } }
    else if (name === 'ride') { const b = beacon(); fire(aim.yaw, 0.1, 1); p1.set(b.pos.x, b.pos.y, b.pos.z); resolve({ kind: 'beacon', pos: b.pos }); }
    return true;
  }

  ctx.bus?.on?.('dinohurt', () => { felt = 'hurt'; stats.hurts++; });           // hunt says it took the hit and stayed
  ctx.bus?.on?.('ui', e => { if (e?.name === 'play') start(); else if (e?.name === 'menu') toMenu(); });
  toStation(stationOf(ctx.station));
  if (ctx.state === 'aim') toAim(true); else toMenu(true);

  return {
    aim, arrow, stats, shots,
    get slow() { return slow; }, get ride() { return ride; }, get drawing() { return !!(held || ptr?.draw); }, get still() { return still(); },
    pauseFor, resume,
    predict, start, menu: () => toMenu(), skip, goto, solve,
    fire: (yawDeg, pitchDeg, power = 1) => { if (state !== 'aim') toAim(true); fire(yawDeg * D2R, pitchDeg * D2R, clamp(power, 0.05, 1)); },
    setStation(i) { toStation(stationOf(i)); if (state !== 'menu') toAim(true); },
    resetStats() { for (const k in stats) stats[k] = 0; shots.length = 0; },
    update, setTier() {},
    dispose() {
      if (!el?.removeEventListener) return;
      el.removeEventListener('pointerdown', down); el.removeEventListener('pointermove', moveEv); el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', cancel); el.removeEventListener('lostpointercapture', lost); el.removeEventListener('contextmenu', nope);
      if (typeof window !== 'undefined') window.removeEventListener?.('blur', blur);
    },
  };
}

// SHARED CONTRACT FILE (owner: lead). The world in play, behind one set of names. No three import, runs in node, page and workers.
// Which world: chosen once, when this file loads (worlds/pick.js). Another world = save the pick, reload the page.
import { clamp, lerp, smooth, fbm2, TAU } from './worlds/num.js';
import { WORLD_ID, LAND_K } from './worlds/pick.js';
import sky from './worlds/sky.js';
import redrock from './worlds/redrock.js';
import ember from './worlds/ember.js';
import frost from './worlds/frost.js';
export * from './worlds/num.js';

export const WORLDS = [sky, redrock, ember, frost];
export const WORLD = WORLDS.find((w) => w.id === WORLD_ID) || sky;
export const BIG = WORLD !== sky;                                             // one of the big lands (120 m), drawn by worlds/*.js
/** Land size Tweak: the new worlds are written for 1. Everything in x and z (and radii) is multiplied by it, heights are not. */
export const K = BIG ? LAND_K : 1;
const P = (o) => { if (K === 1) return { ...o }; const q = { ...o }; for (const k of ['x', 'z', 'r', 'cx', 'cz', 'rx', 'rz', 'half', 'z0', 'z1']) if (typeof q[k] === 'number') q[k] *= K; return q; };

// Metres, Y up.
export const CLOUD_Y = -46;                       // mean top of the cloud sea
const NONE = -1000;                               // "no such water here": below everything
// ---- stations by index. A world has 2 or more archer spots; several can share one piece of land, so:
//   ISLANDS[st] = archer spot st with the land it stands on; LANDS = every piece of land once (loop over this one); ISLANDS[st].land = its index in LANDS.
const centre = new Map();
export const ISLANDS = WORLD.stations.map((s) => {
  if (!centre.has(s.c)) centre.set(s.c, { land: centre.size, c: [s.c[0] * K, s.c[1], s.c[2] * K] });
  const { land, c } = centre.get(s.c);
  return { ...s, land, c, R: s.R * K, station: BIG ? P(s.station) : s.station, beacon: BIG ? P(s.beacon) : s.beacon, seed: BIG ? 5 + WORLDS.indexOf(WORLD) * 11 : s.id };
});
export const LANDS = ISLANDS.filter((I, i) => ISLANDS.findIndex((J) => J.land === I.land) === i);
const pads = LANDS.map((L) => ISLANDS.filter((I) => I.land === L.land).flatMap((I) => [I.station, I.beacon]));
export const nextStation = (st) => (st + 1) % ISLANDS.length;                // where the beacon you see from spot st takes you
export const prevStation = (st) => (st + ISLANDS.length - 1) % ISLANDS.length; // from where the beacon of spot st is seen
export const LAKE = WORLD.lake || { x: 0, z: 0, r: 1, y: NONE, depth: 0 };    // the lake animals wade in; water surface y
export const RIVER = WORLD.river || { x: 0, z0: 1e6, z1: 1e6, half: 1 };      // lake -> front rim, runs +Z, falls off the rim
export const FALLS = WORLD.falls || { x: 0, width: 1, topY: NONE, bottomY: NONE }; // z of the lip = rimZ() below
export const HERD_HOME = P(WORLD.herdHome);
export const HERD_STAGE = P(WORLD.herdStage);                                 // where the herd likes to be: in front of the archer, in the default view
export const LONGNECK_HOME = P(WORLD.longneck);
export const FLYER_PATH = P(WORLD.flyer);                                     // wide lap behind the menu
export const ISLETS = WORLD.islets.map(P);                                    // small floating rocks, flat-ish top at y
/** Water, ice and lava of the new worlds: discs { kind, x, z, r, y } and ribbons { kind, y, pts: [[x, z, half width], ...] }. kind: 'river' | 'ice' | 'lava'. */
export const POOLS = (WORLD.pools || []).map((p) => { const q = P(p); if (p.pts) q.pts = p.pts.map((a) => a.map((v) => v * K)); return q; });
/** Things that stand in the air and stop an arrow, besides the ground: chains of balls [[x, y, z, r], ...] (stone and ice arches). The land size moves the balls, it does not make them thicker. */
export const ARCHES = (WORLD.arches || []).map((a) => a.map(([x, y, z, r]) => [x * K, y, z * K, r]));
/** Points where steam comes out, birds sit ...: { kind, x, z, ... }, for worlds/air.js */
export const VENTS = (WORLD.vents || []).map((v) => { const q = P(v); if (typeof v.r === 'number') q.r = v.r; return q; });

export function rimR(isl, ang) { const k = (isl.seed ?? isl.id) * 37.7; return isl.R * (1 + 0.15 * fbm2(Math.cos(ang) * 1.7 + k, Math.sin(ang) * 1.7 + k, 3)); }
export function rimZ() { // z of the waterfall lip on island 1 at x = FALLS.x (Sky Meadows only)
  if (!WORLD.falls) return NONE;
  const I = ISLANDS[1]; let z = I.c[2] + I.R * 0.7; while (edgeT(I, FALLS.x, z) < 0.985) z += 0.25; return z; }
let eI = null, eX = 0, eZ = 0, eT = 0; // the last answer: the same spot is asked for two or three times in a row (islandAt, groundY, then the caller)
export function edgeT(isl, x, z) { if (isl === eI && x === eX && z === eZ) return eT; const dx = x - isl.c[0], dz = z - isl.c[2]; eT = Math.hypot(dx, dz) / rimR(isl, Math.atan2(dz, dx)); eI = isl; eX = x; eZ = z; return eT; } // 0 centre, 1 rim
export function islandAt(x, z) { for (const I of LANDS) { const dx = x - I.c[0], dz = z - I.c[2]; if (dx * dx + dz * dz < 1.44 * I.R * I.R && edgeT(I, x, z) <= 1) return I; } return null; } // the rim never reaches 1.2 R
const raw = (x, z, I, t) => WORLD.height(x / K, z / K, I, t);
// Top surface height of the ground (lake and river beds included). null when off every land.
export function groundY(x, z) {
  const I = islandAt(x, z); if (!I) return null;
  const t = edgeT(I, x, z); let y = raw(x, z, I, t);
  for (const p of pads[I.land]) { const d = Math.hypot(x - p.x, z - p.z); if (d < 6.5) { if (p.flat === undefined) p.flat = WORLD.pad ? WORLD.pad(I) : raw(p.x, p.z, I, edgeT(I, p.x, p.z)); y = lerp(p.flat, y, smooth(2.2, 6.5, d)); } }
  return y - 2.6 * smooth(0.93, 1.0, t) ** 2;
}
/** Distance to the middle line of a ribbon pool as a share of its half width there (1 = bank), 99 far away. */
export function ribbonQ(p, x, z) {
  let m = 99;
  for (let i = 1; i < p.pts.length; i++) { const a = p.pts[i - 1], b = p.pts[i], ux = b[0] - a[0], uz = b[1] - a[1], k = clamp(((x - a[0]) * ux + (z - a[1]) * uz) / (ux * ux + uz * uz || 1), 0, 1); m = Math.min(m, Math.hypot(x - a[0] - ux * k, z - a[1] - uz * k) / lerp(a[2], b[2], k)); }
  return m;
}
/** Height of the lake or river surface here, null where there is none (ice and lava are not water). LAKE.y alone = the lake animals wade in; far below everything in a world without one. */
export function waterAt(x, z) {
  if (BIG) { for (const p of POOLS) if (p.kind === 'river' && islandAt(x, z) && (p.pts ? ribbonQ(p, x, z) < 1 : Math.hypot(x - p.x, z - p.z) < p.r)) return p.y; return null; }
  if (Math.hypot(x - LAKE.x, z - LAKE.z) < LAKE.r) return LAKE.y;
  return z > RIVER.z0 - 4 && z < RIVER.z1 + 12 && Math.abs(x - RIVER.x) < RIVER.half + 1.4 && islandAt(x, z) ? FALLS.topY : null;
}
/** The pool (POOLS entry) under this point, or null. */
export function poolAt(x, z) { for (const p of POOLS) if (p.pts ? ribbonQ(p, x, z) < 1 : Math.hypot(x - p.x, z - p.z) < p.r) return p; return null; }
/** true where no animal may stand although there is ground (a gorge, hot rock, a steep wall). Cheap enough for every step. */
export function noGo(x, z) {
  if (!BIG) return false;
  const q = poolAt(x, z); if (q && q.kind !== 'ice') return true;
  if (WORLD.noGo && WORLD.noGo(x / K, z / K)) return true;
  const y = groundY(x, z), a = groundY(x + 1.2, z), b = groundY(x, z + 1.2); return y === null || a === null || b === null || Math.hypot(a - y, b - y) > 1.0; // steeper than about 40 degrees
}
/** true inside a stone or ice arch */
export function inArch(x, y, z) { for (const A of ARCHES) for (const b of A) { const dx = x - b[0], dy = y - b[1], dz = z - b[2]; if (dx * dx + dy * dy + dz * dz < b[3] * b[3]) return true; } return false; }

// One home per station: where the herd stands. marks: [x, z, r] per runner, near ones first in view. ruins: [x, z, r] things to keep clear of. lap, dream: the flyer's loop, and its loop as a ghost.
// skim: metres in front of the archer where the flyer crosses. lake: the wading lake is in this home. ln: the long-neck can be hunted from here (else it is scenery).
const xz = (l) => l.map(([x, z, r]) => [x * K, z * K, r]);
export const HOMES = WORLD.homes.map((h) => (BIG ? { ...h, px: h.px * K, pz: h.pz * K, reach: h.reach * K, postR: h.reach * K + 8, marks: xz(h.marks), ruins: xz(h.ruins), lap: P(h.lap), dream: P(h.dream) } : h));

// Ring target spots per station. base = foot of post (y filled below), r = target radius m. Targets never move.
export const TARGET_SPOTS = WORLD.spots.map((l) => l.map((s) => ({ ...s, x: s.x * K, z: s.z * K })));
for (const list of TARGET_SPOTS) for (const s of list) { s.y = s.islet >= 0 ? ISLETS[s.islet].y : groundY(s.x, s.z); s.cy = s.y + s.up; } // cy = target centre
for (const I of ISLANDS) { I.station.y = groundY(I.station.x, I.station.z); I.beacon.y = groundY(I.beacon.x, I.beacon.z); I.beacon.cy = I.beacon.y + 6; }

// The ride to station i. via: points on the way. view: [share of the path, yaw deg, pitch deg], ends facing the way that station faces.
// Big lands: one wide turn round the land from the beacon to the archer spot, high enough over everything, looking inwards; a world may bring its own (rides[i]).
const D = 180 / Math.PI;
function autoRide(i) {
  const I = ISLANDS[i], B = I.beacon, S = I.station, cx = I.c[0], cz = I.c[2], f = Math.cos(S.yaw) > 0 ? -1 : 1, end = [S.x, S.z + f * 13];
  const a0 = Math.atan2(B.z - cz, B.x - cx), a1 = Math.atan2(end[1] - cz, end[0] - cx), r0 = Math.hypot(B.x - cx, B.z - cz), r1 = Math.hypot(end[0] - cx, end[1] - cz);
  let turn = a1 - a0; while (turn < 0) turn += TAU; if (turn < 2.2) turn -= TAU; // the way round that shows more land
  const n = 11, via = [];
  const top = (x, z) => { let m = I.c[1]; for (let k = 0; k < 9; k++) { const g = groundY(x + (k % 3 - 1) * 9, z + (Math.floor(k / 3) - 1) * 9); if (g !== null && g > m) m = g; } for (const A of ARCHES) for (const b of A) if (Math.hypot(b[0] - x, b[2] - z) < b[3] + 9 && b[1] + b[3] > m) m = b[1] + b[3]; return m; };
  for (let k = 0; k < n; k++) {
    const u = (k + 0.6) / n, a = a0 + turn * u, r = lerp(r0, r1, smooth(0, 1, u)) + (I.R * 0.78 - Math.max(r0, r1) * 0.6) * Math.sin(Math.PI * u) ** 1.2, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
    via.push([x, top(x, z) + lerp(9, 12, Math.sin(Math.PI * u)), z]);
  }
  for (let it = 0; it < 3; it++) for (let k = 1; k < n - 1; k++) via[k][1] = Math.max(via[k][1], (via[k - 1][1] + via[k + 1][1]) / 2); // no dips
  via.push([end[0], S.y + 5.5, end[1]]);
  const from = ISLANDS[prevStation(i)].station, view = [[0, Math.atan2(-(B.x - from.x), -(B.z - from.z)) * D, -4]]; let last = view[0][1];
  const near = (y) => { while (y - last > 180) y -= 360; while (y - last < -180) y += 360; return (last = y); };
  for (const k of [1, 3, 5, 7, 9]) { // half along the path, half towards the middle of the land
    const p = via[k], q = via[k + 1], tx = q[0] - p[0], tz = q[2] - p[2], tl = Math.hypot(tx, tz) || 1, mx = cx - p[0], mz = cz - p[2], ml = Math.hypot(mx, mz) || 1;
    view.push([(k + 1) / (n + 1.6), near(Math.atan2(-(tx / tl + 0.8 * mx / ml), -(tz / tl + 0.8 * mz / ml)) * D), -11]);
  }
  view.push([1, near(S.yaw * D), -4]);
  for (let it = 0; it < 120; it++) { // even out the swing: no key may turn faster than the hand-made rides do
    let worst = 0; for (let k = 1; k < view.length; k++) worst = Math.max(worst, Math.abs(view[k][1] - view[k - 1][1]) / (view[k][0] - view[k - 1][0]));
    if (worst < 320) break;
    for (let k = 1; k < view.length - 1; k++) { const A = view[k - 1], B = view[k], C = view[k + 1]; B[1] = lerp(B[1], lerp(A[1], C[1], (B[0] - A[0]) / (C[0] - A[0])), 0.35); }
  }
  return { via, view };
}
export const RIDES = ISLANDS.map((I, i) => WORLD.rides?.[i] || autoRide(i));

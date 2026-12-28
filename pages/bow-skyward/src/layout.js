// SHARED CONTRACT FILE (owner: lead). World numbers + seeded helpers. No three import, runs in node. Do not edit.
export const TAU = Math.PI * 2;
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const h2 = (x, y) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export function noise2(x, y) { // value noise -1..1
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  return lerp(lerp(h2(xi, yi), h2(xi + 1, yi), u), lerp(h2(xi, yi + 1), h2(xi + 1, yi + 1), u), v) * 2 - 1;
}
export const fbm2 = (x, y, o = 4) => { let a = 0.5, s = 0, f = 1; for (let i = 0; i < o; i++) { s += a * noise2(x * f, y * f); f *= 2.03; a *= 0.5; } return s; };

// Metres, Y up. Archer on island 0 faces -Z, towards island 1. On island 1 archer faces +Z, back over the lake.
export const CLOUD_Y = -46;                       // mean top of the cloud sea
export const ISLANDS = [
  { id: 0, name: 'Meadow Isle', c: [0, 0, 0], R: 48, depth: 44, station: { x: 0, z: 27, yaw: 0 }, beacon: { x: -34, z: -12 },
    hills: [{ x: -32, z: 6, r: 17, h: 9 }, { x: 31, z: 16, r: 15, h: 6 }, { x: 24, z: -26, r: 12, h: 4 }] },
  { id: 1, name: 'Falls Isle', c: [10, 10, -215], R: 66, depth: 62, station: { x: 6, z: -254, yaw: Math.PI }, beacon: { x: -18, z: -170 },
    hills: [{ x: -30, z: -222, r: 22, h: 17 }, { x: 52, z: -232, r: 18, h: 12 }, { x: 42, z: -182, r: 13, h: 5 }] },
];
export const LAKE = { x: 14, z: -205, r: 25, y: 9.0, depth: 4 };           // water surface y
export const RIVER = { x: 14, z0: -182, z1: -146, half: 3.6 };               // lake -> front rim, runs +Z, falls off the rim
export const FALLS = { x: 14, width: 7.2, topY: 8.8, bottomY: -58 };        // z of the lip = rimZ() below
export const HERD_HOME = { x: 6, z: -6, r: 16 };                             // small herd on island 0
export const HERD_STAGE = { x: 3.2, z: 10.2, r: 6 };                               // where the herd likes to be: in front of the archer, in the default view
export const LONGNECK_HOME = { x: 16, z: -207, yaw: -1.25 };                             // wades in the lake, in the default view of station 1
export const FLYER_PATH = { cx: 8, cy: 34, cz: -105, rx: 62, rz: 88 };       // ellipse between the islands
export const ISLETS = [                                                      // small floating rocks, flat-ish top at y
  { x: -30, y: 6, z: -72, r: 7 }, { x: 34, y: 14, z: -88, r: 8 }, { x: -8, y: -7, z: -98, r: 6 }, { x: -46, y: 19, z: -118, r: 9 },
  { x: 58, y: 3, z: -124, r: 7 }, { x: -62, y: 28, z: -172, r: 8 }, { x: 88, y: 24, z: -196, r: 10 } ];
// ---- stations by index. A world has 2 or more archer spots; several can share one piece of land, so:
//   ISLANDS[st] = archer spot st with the land it stands on; LANDS = every piece of land once (loop over this one); ISLANDS[st].land = its index in LANDS.
export const LANDS = ISLANDS.filter((I, i) => { const k = ISLANDS.findIndex((J) => J.c === I.c); I.land = k === i ? ISLANDS.slice(0, i).filter((J, j) => ISLANDS.findIndex((Q) => Q.c === J.c) === j).length : ISLANDS[k].land; return k === i; });
export const nextStation = (st) => (st + 1) % ISLANDS.length;                // where the beacon you see from spot st takes you
export const prevStation = (st) => (st + ISLANDS.length - 1) % ISLANDS.length; // from where the beacon of spot st is seen
/** Height of the lake or river surface here, null where there is none. (LAKE.y alone = the lake animals wade in; far below everything in a world without one.) */
export function waterAt(x, z) {
  if (Math.hypot(x - LAKE.x, z - LAKE.z) < LAKE.r) return LAKE.y;
  return z > RIVER.z0 - 4 && z < RIVER.z1 + 12 && Math.abs(x - RIVER.x) < RIVER.half + 1.4 && islandAt(x, z) ? FALLS.topY : null;
}
/** true where no animal may stand although there is ground (a gorge, hot rock, a steep wall). */
export function noGo() { return false; }
// One home per station: where the herd stands. marks: [x, z, r] per runner, near ones first in view. ruins: [x, z, r] things to keep clear of. lap, dream: the flyer's loop, and its loop as a ghost.
// skim: metres in front of the archer where the flyer crosses. lake: the wading lake is in this home. ln: the long-neck can be hunted from here (else it is scenery).
export const HOMES = [
  { px: 0, pz: 2, reach: 30, rim: 0.86, marks: [[4.5, 12.5, 2.6], [-7, 5, 3.4], [2, 11, 2.4], [9, 1, 3.6], [-5, -7, 4], [-2.5, 13, 2], [8, -11, 4]], ruins: [[-19, 14, 3.5], [24, -20, 5]],
    lap: { cx: 4, cy: 18, cz: -44, rx: 36, rz: 34 }, dream: { cx: 1, cy: 13, cz: -13, rx: 15, rz: 10 }, skim: 24, lake: false, ln: false },
  { px: 9, pz: -237, reach: 29, rim: 0.86, marks: [[9.5, -239.5, 2.6], [20, -235, 2.8], [7, -238, 2.4], [-8.5, -231, 3.4], [30, -229, 3], [1, -238, 2.4], [-9.5, -223, 2.8]], ruins: [[-21, -207, 6]],
    lap: { cx: 6, cy: 29, cz: -186, rx: 36, rz: 34 }, dream: { cx: 5, cy: 27, cz: -213, rx: 16, rz: 10 }, skim: 33, lake: true, ln: true },
];
// The ride to station i. via: points on the way. view: [share of the path, yaw deg, pitch deg], ends facing the way that station faces.
export const RIDES = [
  { // to island 0 (beacon west of the meadow): climb over the herd, out over the east rim, past the falls front, home over the meadow
    via: [[-26, 15, -3], [-9, 20, 9], [17, 24, 5], [36, 26, -20], [35, 25, -54], [13, 22, -78], [-13, 20, -66], [-19, 17, -34], [-10, 11, -4], [-2.5, 5.5, 15]],
    view: [[0, 170, -4], [0.07, 200, -14], [0.16, 290, -15], [0.25, 352, -11], [0.34, 366, -7], [0.46, 364, -5], [0.60, 354, -4], [0.76, 340, -5], [0.9, 356, -5], [1, 360, -4]] },
  { // to island 1 (beacon by the river): over the rim, out in front of the island, up the great waterfall, round the long-neck, home over the lake
    via: [[-27, 27, -192], [-43, 32, -186], [-51, 33, -156], [-61, 31, -122], [-46, 25, -92], [-18, 15, -84], [5, 8, -92], [13, 9, -114], [14, 15, -140], [11, 17.5, -168], [2, 16.5, -200], [2, 15.5, -230]],
    view: [[0, 5, -4], [0.1, 0, -12], [0.24, -22, -14], [0.40, -30, -8], [0.52, -10, 3], [0.66, -2, 1], [0.75, -30, -6], [0.87, -115, -5], [0.96, -172, -4], [1, -180, -4]] },
];
export function rimR(isl, ang) { const k = isl.id * 37.7; return isl.R * (1 + 0.15 * fbm2(Math.cos(ang) * 1.7 + k, Math.sin(ang) * 1.7 + k, 3)); }
export function rimZ() { // z of the waterfall lip on island 1 at x = FALLS.x
  const I = ISLANDS[1]; let z = I.c[2] + I.R * 0.7; while (edgeT(I, FALLS.x, z) < 0.985) z += 0.25; return z; }
let eI = null, eX = 0, eZ = 0, eT = 0; // the last answer: the same spot is asked for two or three times in a row (islandAt, groundY, then the caller)
export function edgeT(isl, x, z) { if (isl === eI && x === eX && z === eZ) return eT; const dx = x - isl.c[0], dz = z - isl.c[2]; eT = Math.hypot(dx, dz) / rimR(isl, Math.atan2(dz, dx)); eI = isl; eX = x; eZ = z; return eT; } // 0 centre, 1 rim
export function islandAt(x, z) { for (const I of LANDS) { const dx = x - I.c[0], dz = z - I.c[2]; if (dx * dx + dz * dz < 1.44 * I.R * I.R && edgeT(I, x, z) <= 1) return I; } return null; } // the rim never reaches 1.2 R
// Top surface height of the ground (lake and river beds included). null when off both islands.
export function groundY(x, z) {
  const I = islandAt(x, z); if (!I) return null;
  const t = edgeT(I, x, z), y0 = I.c[1];
  let y = y0 + 0.9 * fbm2(x * 0.045 + 9, z * 0.045 - 4, 4) + 0.16 * noise2(x * 0.35, z * 0.35);
  for (const h of I.hills) { const d = Math.hypot(x - h.x, z - h.z) / h.r; if (d < 1.6) y += h.h * Math.exp(-d * d * 2.2) * (1 + 0.25 * fbm2(x * 0.12, z * 0.12, 3)); }
  if (I.id === 1) {
    const d = Math.hypot(x - LAKE.x, z - LAKE.z) / LAKE.r;
    if (d < 1.25) y = lerp(LAKE.y - LAKE.depth * (1 - Math.min(1, d) ** 2), y, smooth(0.93, 1.25, d));
    if (z > RIVER.z0 - 4) { const q = Math.abs(x - RIVER.x - 1.2 * Math.sin(z * 0.16) * smooth(RIVER.z0, RIVER.z0 + 8, z) * (1 - smooth(-160, -150, z))) / RIVER.half; if (q < 1.8) y = lerp(FALLS.topY - 0.9, y, smooth(0.7, 1.8, q)); }
  }
  for (const p of [I.station, I.beacon]) y = lerp(y0 + (I.id ? 1.4 : 1.0), y, smooth(2.2, 6.5, Math.hypot(x - p.x, z - p.z)));
  return y - 2.6 * smooth(0.93, 1.0, t) ** 2;
}
// Ring target spots per station. base = foot of post (y filled below), r = target radius m. Targets never move.
const S = (x, z, r, up = 2.2, islet = -1) => ({ x, z, r, up, islet });
export const TARGET_SPOTS = [
  [S(-9, -4, 1.1), S(12, -14, 1.1), S(-24, -18, 1.2, 2.6), S(3, -36, 1.3), S(-30, -72, 1.8, 2.6, 0), S(34, -88, 1.9, 2.6, 1), S(-8, -98, 1.9, 2.6, 2), S(-46, -118, 2.3, 3, 3), S(58, -124, 2.3, 3, 4)],
  [S(-14, -232, 1.1), S(32, -230, 1.1), S(-10, -196, 1.3, 2.8), S(40, -196, 1.4, 2.8), S(4, -166, 1.5, 3), S(-62, -172, 2.1, 3, 5), S(88, -196, 2.1, 3, 6), S(58, -124, 2.4, 3, 4), S(-46, -118, 2.4, 3, 3)],
];
for (const list of TARGET_SPOTS) for (const s of list) { s.y = s.islet >= 0 ? ISLETS[s.islet].y : groundY(s.x, s.z); s.cy = s.y + s.up; } // cy = target centre
for (const I of ISLANDS) { I.station.y = groundY(I.station.x, I.station.z); I.beacon.y = groundY(I.beacon.x, I.beacon.z); I.beacon.cy = I.beacon.y + 6; }

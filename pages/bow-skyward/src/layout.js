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
export const LONGNECK_HOME = { x: 16, z: -207 };                             // wades in the lake, in the default view of station 1
export const FLYER_PATH = { cx: 8, cy: 34, cz: -105, rx: 62, rz: 88 };       // ellipse between the islands
export const ISLETS = [                                                      // small floating rocks, flat-ish top at y
  { x: -30, y: 6, z: -72, r: 7 }, { x: 34, y: 14, z: -88, r: 8 }, { x: -8, y: -7, z: -98, r: 6 }, { x: -46, y: 19, z: -118, r: 9 },
  { x: 58, y: 3, z: -124, r: 7 }, { x: -62, y: 28, z: -172, r: 8 }, { x: 88, y: 24, z: -196, r: 10 } ];
export function rimR(isl, ang) { const k = isl.id * 37.7; return isl.R * (1 + 0.15 * fbm2(Math.cos(ang) * 1.7 + k, Math.sin(ang) * 1.7 + k, 3)); }
export function rimZ() { // z of the waterfall lip on island 1 at x = FALLS.x
  const I = ISLANDS[1]; let z = I.c[2] + I.R * 0.7; while (edgeT(I, FALLS.x, z) < 0.985) z += 0.25; return z; }
let eI = null, eX = 0, eZ = 0, eT = 0; // the last answer: the same spot is asked for two or three times in a row (islandAt, groundY, then the caller)
export function edgeT(isl, x, z) { if (isl === eI && x === eX && z === eZ) return eT; const dx = x - isl.c[0], dz = z - isl.c[2]; eT = Math.hypot(dx, dz) / rimR(isl, Math.atan2(dz, dx)); eI = isl; eX = x; eZ = z; return eT; } // 0 centre, 1 rim
export function islandAt(x, z) { for (const I of ISLANDS) { const dx = x - I.c[0], dz = z - I.c[2]; if (dx * dx + dz * dz < 1.44 * I.R * I.R && edgeT(I, x, z) <= 1) return I; } return null; } // the rim never reaches 1.2 R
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

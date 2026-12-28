// Shared world constants (lead's file, finished: read only). Metres, Y up. Pure: no THREE, no DOM.
// Yard maths are 2D in (x, z). z grows toward the viewer, so shooting "up the screen" is -z.
// The level is fixed for the life of the page: switching saves the pick and reloads (engine.js goLevel), so every
// module may bake these constants into geometry and shaders. Both levels share the yard, so rules never differ.
import { WORLDS, LEVEL_IDS } from './worlds.js';
export { WORLDS, LEVEL_IDS };
export const SAVE_KEY = 'glass-archery-v1';
export const LEVEL = pickLevel();               // a key of WORLDS
export const WORLD = WORLDS[LEVEL], OUTDOOR = WORLD.outdoor;   // OUTDOOR: every level but the hall
export const FIELDS = LEVEL === 'fields';      // only the green fields themselves (their own frames, grass)
export const NEW_WORLD = OUTDOOR && !FIELDS;   // built by src/world/<id>.js
// Stage size, fixed for the life of the page like LEVEL. Big = the Grand Arena (SLICE 8): the bow end stays, the yard grows away and sideways.
export const SIZE = pickSize(), BIG = SIZE === 'big';
export const YARD = BIG ? { x0: -17, x1: 17, z0: -46.5, z1: 15.5, w: 34, h: 62 } : { x0: -5, x1: 5, z0: -6.5, z1: 15.5, w: 10, h: 22 };
export const VIEW = BIG ? { x0: -11.5, x1: 11.5, z0: -11.5, z1: 15.5 } : YARD;   // what the aim lens must frame
export const HALLS = [{ z0: -9.5, z1: 15.5 }, { z0: -28.5, z1: -10.5 }, { z0: -46.5, z1: -29.5 }];   // near, middle, far (Big only)
export const HALL_WALLS = BIG ? [                // {x,z,w,h} like stage.blocks, 1 m thick, BLOCK_H high
  { x: -17, z: -10.5, w: 6, h: 1 }, { x: -3, z: -10.5, w: 6, h: 1 }, { x: 11, z: -10.5, w: 6, h: 1 },   // doorways x -11..-3 and 3..11
  { x: -17, z: -29.5, w: 12, h: 1 }, { x: 5, z: -29.5, w: 12, h: 1 }] : [];                             // doorway x -5..5
export const ZONE_Z = 15.5 - 22 * 0.18;         // no targets or blockers nearer than this line
export const BOW = { x: 0, z: 14.33 };
export const AH = 1.05;                          // height of the arrow, disc centres, runes, aim line
export const WALL_H = WORLD.wallH;       // balustrade / drystone wall height: far, left, right. Near side = thin rail only
export const NEED = 4, DISC_COUNT = BIG ? 10 : 4, NLIT = 4;   // NEED hits clear a stage; NLIT = disc slots in the shaders
export const DISC_R = 0.93;      // radius at tweak 1.0
export const DISC_TILT = 8 * Math.PI / 180;      // disc leans toward the camera (+z)
export const BLOCK_T = 0.5, BLOCK_H = 1.75;      // blocker thickness and height
// Room (glasshouse). Near side is open: the aim camera hangs out there, above the eaves.
const K = BIG ? 45 / 21 : 1;                     // far window wall, eaves and ridge scale as one, so the rose stays round
export const ROOM = { x0: -10.5 * K, x1: 10.5 * K, z0: BIG ? -50.5 : -10.5, z1: 20, eaves: 9 * K, ridge: 13 * K };
// Far wall windows, in far-wall plane coords (x, y). uWinTex covers x ROOM.x0..x1, y 0..ROOM.ridge.
export const WIN = {
  rose: { x: 0, y: 7.3 * K, r: 3.1 * K },
  lancets: [-7.6, -5.0, 5.0, 7.6].map((x) => ({ x: x * K, w: 1.9 * K, y0: 1.9 * K, y1: 8.6 * K })),   // pointed tops
  low: [-2.2, 0, 2.2].map((x) => ({ x: x * K, w: 1.7 * K, y0: 1.9 * K, y1: 3.7 * K })),               // small arches under the rose
};
// Fields: free-standing stone window frames on the plane z = ROOM.z0. Same uWinTex mapping as the hall wall.
export const FRAMES = [{ x: -3.5, w: 4.3, y0: 1.25, ys: 4.7, two: true }, { x: 4.5, w: 1.9, y0: 1.25, ys: 3.5 }]
  .map((f) => ({ ...f, x: f.x * K, w: f.w * K, y0: f.y0 * K, ys: f.ys * K }));
export const SUN = norm(WORLD.sun);   // unit vector TO the sun (low, behind the far wall, a bit left)
export const RUNES_SIDE = BIG ? 62 : 22, RUNES_FAR = BIG ? 34 : 10;    // one rune plate per metre of balustrade
export const RING_COLORS = [                     // outside in: ring 1-2, 3-4, 5-6, 7-8, 9-10 (sRGB hex)
  0x2f6f8f, 0x3b3fa8, 0x8a2fa0, 0xd2334a, 0xffc24a];
export const ARCANE = 0x6ff2e0, EMBER = 0xffb45a; // school light colours: rune teal, candle gold

function pickSize() {                            // ?size=big counts on realm.html only: the shell page itself is never Big
  if (globalThis.GA_SIZE === 'big') return 'big';                                          // node tests
  try {
    const l = globalThis.location;
    if (l && /realm(\.html)?$/.test(l.pathname) && new URLSearchParams(l.search).get('size') === 'big') return 'big';
  } catch (_) { /* no page: small */ }
  return 'small';
}
function pickLevel() {
  const ok = (v) => LEVEL_IDS.includes(v);
  try {
    if (ok(globalThis.GA_LEVEL)) return globalThis.GA_LEVEL;                               // node tests
    const q = new URLSearchParams(globalThis.location?.search || '').get('level'); if (ok(q)) return q;   // links and tests, no lock check
    const s = JSON.parse(globalThis.localStorage?.getItem(SAVE_KEY) || 'null');
    if (s && ok(s.level) && s.unlocked && s.unlocked.fields) return s.level;
  } catch (_) { /* no storage: first level */ }
  return 'hall';
}
function norm(v) { const l = Math.hypot(...v); return v.map((c) => c / l); }
export function mulberry32(a) {
  a >>>= 0;
  return function () {
    a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function hash2(x, y, s = 0) {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1274126177)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
export function noise2(x, y, s = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), f = (t) => t * t * (3 - 2 * t), u = f(x - xi), v = f(y - yi);
  const a = hash2(xi, yi, s), b = hash2(xi + 1, yi, s), c = hash2(xi, yi + 1, s), d = hash2(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export function fbm2(x, y, o = 4, s = 0) {
  let v = 0, a = 0.5; for (let i = 0; i < o; i++) { v += a * noise2(x, y, s + i); x *= 2.03; y *= 2.03; a *= 0.5; } return v;
}
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// Wrenlight alphabet: 32 soft, drawn marks (leaf, moon, key, wren, moth, bell...), box about x -28..28, y -40..40. Curves only, so none reads as a real rune, cross or emblem.
export const MARKS = [
  'M12-34C-32-28-32 28 12 34C-10 18-10-18 12-34', 'M0 40Q-4 28 0 20C-26 14-22-16 4-38C24-14 24 14 0 20Q4 2 2-12',
  'M-13-24A13 13 0 1 0 13-24A13 13 0 1 0-13-24M0-11C5 8-5 22 0 38Q10 40 14 32M-1 20Q8 22 12 14', 'M-27-13Q-14-32 0-18Q8 0 27-27Q26 22-2 22Q-20 18-17-9M0 22Q2 31-5 38',
  'M2 0C8-8 18 2 8 10C-6 20-22 4-12-12C0-30 28-20 24 6C20 30-4 34-12 38', 'M0-37C20-6 25 29 0 31C-25 29-20-6 0-37M-9 13Q-6 23 4 21',
  'M-25-14Q-12-33 0-14T25-14M-25 16Q-12-3 0 16T25 16', 'M-16 38C-12 24-10 18-8 12C-24 0-14-26 18-37C24-10 14 12-8 12Q2-6 10-20',
  'M0 38C-18 24 12 14 0-2C-22-8-14-32 2-38C14-28 20-10 0-2', 'M-22 30C-16-6 10-2 4 14C-2 26-18 12-8-6C0-20 14-20 22-34',
  'M-20-34C4-16 4 16-20 34M16-26C0-12 0 14 16 28', 'M-10 38C-16 6-14-34 10-34C27-34 27-11 12-11C1-11 3-25 12-24M-13 12Q6 16 12 2',
  'M-24 36Q-20 32-16 26C-28-8 0-34 24-32C28 0 6 28-16 26Q0 10 10-12', 'M0 32C-34 10-26-28 0-28C26-28 34 10 0 32Q-10 4-12-20M0 32Q10 4 12-20',
  'M2 38Q-8 18 0 2C-24 4-28-16-22-30C-6-24 0-12 0 2C6-14 16-20 27-14C24 2 12 8 0 2', 'M0-4C-10-36-36-20-22 2C-30 22-10 30 0 8C10 30 30 22 22 2C36-20 10-36 0-4',
  'M-21 18C-14 10-18-24 0-26C18-24 14 10 21 18Q0 30-21 18M0-26Q0-39 13-37', 'M0 8C-18-6-2-18 2-38C17-18 17-2 0 8M-21 14Q0 42 21 14',
  'M-27-6C-20 30 20 30 27-6C14 12-14 12-27-6M0-8C-10-18 0-26 2-37C11-24 11-16 0-8', 'M0 35C-36 8-24-30 0-13C24-30 36 8 0 35M0-13Q0-30 12-37',
  'M-20-8C-20-30 20-30 20-8Q0 0-20-8M-16-5C-16 16-6 24 0 34C6 24 16 16 16-5M0-25Q0-34 8-38', 'M-26 27Q6 34 26 21M6 25C-22 20-20-22 4-21C27-18 22 15 4 11C-6 6 0-6 6-4',
  'M-20 20A9 9 0 1 0-2 20A9 9 0 1 0-20 20M5 14A8 8 0 1 0 21 14A8 8 0 1 0 5 14M-11 11C-12-8-4-20 6-36M13 6C13-8 11-20 6-36', 'M-24 26C-22-14 0-34 26-34C24-20 14-14 4-12C16-8 10 5-4 4C3 12-8 24-24 26',
  'M-26-2C-22-40 22-40 26-2Q0 9-26-2M-6 5Q-2 20-9 34Q0 40 9 34Q4 20 6 5', 'M-27 3C-20 36 20 36 27 3Q0 15-27 3M-16 2C-20-22 2-22 0 6M0 2C2-18 20-16 15 3',
  'M-7-36Q-3-14-8-10C-30 2-24 34 0 34C24 34 30 2 8-10Q3-14 7-36M-20 12Q-9 3 0 12T20 12', 'M-14-37C24-24 24 24-14 37Q-22 0-14-37M-2-6Q6 0-2 6',
  'M-4 37C-8 8-28 4-24-15C-20-29-4-22-10-10M-4 37C0 10 24 0 20-23C16-37 0-28 8-18', 'M0 12C-30 9-22-20-18-33Q-8-22 0-35Q8-22 18-33C22-20 30 9 0 12Q-6 25 4 38',
  'M-19-22A9 9 0 1 0-1-22A9 9 0 1 0-19-22M-5 2A11 11 0 1 0 17 2A11 11 0 1 0-5 2M-15 27A7 7 0 1 0-1 27A7 7 0 1 0-15 27', 'M-18 4C-34 2-28-20-14-16C-10-34 14-32 14-16C32-18 30 6 16 4Q0 8-18 4M-10 16Q-14 24-10 32M6 16Q2 24 6 32',
];

// Shared world constants (lead's file, finished: read only). Metres, Y up. Pure: no THREE, no DOM.
// Yard maths are 2D in (x, z). z grows toward the viewer, so shooting "up the screen" is -z.
export const YARD = { x0: -5, x1: 5, z0: -6.5, z1: 6.5, w: 10, h: 13 };
export const ZONE_Z = 6.5 - 13 * 0.18;          // no targets or blockers nearer than this line
export const BOW = { x: 0, z: 5.33 };
export const AH = 1.05;                          // height of the arrow, disc centres, runes, aim line
export const WALL_H = 1.7;                       // balustrade height: far, left, right. Near side = thin rail only
export const DISC_COUNT = 4, DISC_R = 0.93;      // radius at tweak 1.0
export const DISC_TILT = 8 * Math.PI / 180;      // disc leans toward the camera (+z)
export const BLOCK_T = 0.5, BLOCK_H = 1.75;      // blocker thickness and height
// Room (glasshouse). Near side is open: the aim camera hangs out there, above the eaves.
export const ROOM = { x0: -10.5, x1: 10.5, z0: -10.5, z1: 11, eaves: 9, ridge: 13 };
// Far wall windows, in far-wall plane coords (x, y). uWinTex covers x -10.5..10.5, y 0..13.
export const WIN = {
  rose: { x: 0, y: 7.3, r: 3.1 },
  lancets: [-7.6, -5.0, 5.0, 7.6].map((x) => ({ x, w: 1.9, y0: 1.9, y1: 8.6 })),   // pointed tops
  low: [-2.2, 0, 2.2].map((x) => ({ x, w: 1.7, y0: 1.9, y1: 3.7 })),               // small arches under the rose
};
export const SUN = norm([-0.30, 0.46, -0.84]);   // unit vector TO the sun (low, behind the far wall, a bit left)
export const RUNES_SIDE = 13, RUNES_FAR = 10;    // one rune plate per metre of balustrade
export const RING_COLORS = [                     // outside in: ring 1-2, 3-4, 5-6, 7-8, 9-10 (sRGB hex)
  0x2f6f8f, 0x3b3fa8, 0x8a2fa0, 0xd2334a, 0xffc24a];
export const ARCANE = 0x6ff2e0, EMBER = 0xffb45a; // school light colours: rune teal, candle gold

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

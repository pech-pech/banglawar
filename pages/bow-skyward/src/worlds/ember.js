// Ember Crown: volcano ring round a glowing crater lake, black sand, steam, dusk. Data only, runs in node. Format: CONTRACT-WORLDS.md
// The plan (metres, land size 1, seen from above, -z is "north"):
//   crater centre CRATER = (24, 8), lava disc r 27 at y 3.2, low crest at r 38, three jagged summits (the "crown") on it.
//   spot 0 outer beach (south west, looks -z): flat black sand, the great summit straight behind the herd.
//   spot 1 crater rim (north east, looks +z): a broad terrace 18 m up that runs down to the crest; the lake and the far summits beyond.
//   spot 2 vent field (north west, looks +z): flat ground with steam, two great lava-rib arches, the great summit up to the left.
import { fbm2, noise2, smooth, clamp, lerp } from './num.js';

const c = [0, 0, 0], R = 120, depth = 84;
export const CRATER = { x: 24, z: 8, lake: 27, y: 3.2, crest: 38 };
/** Summits of the crown: [x, z, height, foot radius]. */
export const PEAKS = [[-34, -1, 29, 25], [22, 64, 27, 25], [-8, 52, 17, 19], [68, 34, 17, 19]];
/** Big rocks the art builds and animals walk round: [x, z, footprint radius, kind (0 basalt columns, 1 glassy boulders, 2 lava rib), height or turn]. */
export const ROCKS = [
  // spot 0, outer beach
  [-60, 36, 3.2, 0, 9], [-15, 30, 2.6, 0, 7], [-66, 62, 2.4, 1, 0], [-17, 55, 1.6, 1, 1], [-57, 66, 1.4, 2, 0.7], [-19, 66, 1.6, 2, 2.6],
  // spot 1, crater rim
  [70, -52, 3, 0, 7], [14, -56, 2.6, 0, 5], [66, -12, 2.6, 1, 2], [6, -36, 1.3, 2, 5.6], [68, -64, 1.6, 1, 3],
  // spot 2, vent field
  [-90, -20, 3.4, 0, 11], [-34, -34, 2.6, 0, 7], [-92, -44, 2.4, 1, 4], [-41, 14, 2.8, 0, 8], [-72, -52, 1.3, 2, 4.0], [-38, -52, 1.6, 2, 2.2], [-70, 28, 3, 0, 12],
  // round the ring
  [-90, 24, 3, 1, 5], [-20, -76, 3.2, 0, 8], [10, -68, 2.2, 2, 1.1], [86, 6, 3.4, 0, 10], [78, 58, 3, 1, 6], [-48, 84, 3, 0, 8], [-4, 92, 2.4, 2, 3.3], [30, -94, 2.6, 1, 7], [98, -28, 2.4, 2, 5.0], [-100, 48, 3, 0, 9],
];
/** Arches of cooled lava, over the ground: [x0, z0, x1, z1, apex height over the feet, thickness]. */
export const RIBS = [[-88, 4, -66, 14, 8.2, 1.8], [-92, -8, -77, -1, 7, 1.4], [-77, 44, -66, 30, 8.5, 1.5]];

const T = (x, z, r, up = 2.4, islet = -1) => ({ x, z, r, up, islet });
const home = (px, pz, f, o = {}) => ({ px, pz, reach: 44, rim: 0.86, skim: 24, lake: false, ln: false, // f: 1 looks +z, -1 looks -z
  ruins: ROCKS.filter((q) => Math.hypot(q[0] - px, q[1] - pz) < 55).map((q) => [q[0], q[1], q[2]]),
  marks: [[px + 4, pz - f * 14, 2.6], [px - 7, pz - f * 8, 3.4], [px + 2, pz - f * 12, 2.4], [px + 10, pz - f * 4, 3.6], [px - 6, pz + f * 6, 4], [px - 3, pz - f * 13, 2.2], [px + 9, pz + f * 10, 4]],
  lap: { cx: px, cy: 36, cz: pz + f * 28, rx: 30, rz: 24 }, dream: { cx: px, cy: 17, cz: pz + f * 6, rx: 13, rz: 9 }, ...o });

const atMark = (h, i, x, z) => { h.marks[i] = [x, z, h.marks[i][2]]; return h; };
const D2 = Math.PI / 180, bump = (a, at) => { const k = Math.max(0, Math.cos(a - at * D2)); return k * k * k * k * k * k; };
// Spot 1's terrace runs from the archer spot towards the crater.
const S1 = { x: 40, z: -62, y: 18 }, ul = Math.hypot(CRATER.x - S1.x, CRATER.z - S1.z), UX = (CRATER.x - S1.x) / ul, UZ = (CRATER.z - S1.z) / ul;

const SPOT = [[-38, 72], [40, -62], [-60, -58]];
function height(x, z) {
  const n = fbm2(x * 0.03 + 9, z * 0.03 - 4, 3), grit = noise2(x * 0.16 + 3, z * 0.16 - 7);
  let y = 0.6 + 0.9 * n + 0.12 * grit;
  const dx = x - CRATER.x, dz = z - CRATER.z, d = Math.hypot(dx, dz);
  // ---- the low crown wall and its long outer flank
  if (d < 58) {
    const a = Math.atan2(dz, dx);
    const H = 7 - 2.4 * bump(a, -73) - 2.4 * bump(a, 207) - 2.2 * bump(a, 148) + 2.5 * bump(a, 25) + 1.2 * bump(a, 100) + 0.5 * grit; // low towards the terrace and the west notch
    if (d >= CRATER.crest) y = lerp(y, H + 0.45 * n, 1 - smooth(CRATER.crest, 57, d));
    else y = lerp(2.0, H, clamp((d - 26.5) / (CRATER.crest - 26.5), 0, 1));
  }
  // ---- spot 1: the terrace (wider to the east, where the long-neck walks)
  const ax = x - S1.x, az = z - S1.z, along = ax * UX + az * UZ, side = az * UX - ax * UZ; // side < 0: towards +x
  if (along < 56 && along > -52 && side > -70 && side < 56 && d > 30) {
    const w = (side < 0 ? 1 - smooth(40, 68, -side) : 1 - smooth(24, 52, side)) * (1 - smooth(48, 56, along)) * smooth(30, CRATER.crest, d) * smooth(-52, -30, along);
    if (w > 0) { const t = along > 0 ? S1.y - 0.33 * Math.min(along, 39) : S1.y + 0.1 * along; y = lerp(y, t + 0.35 * n + 0.1 * grit, w); }
  }
  // ---- the summits, ragged
  const keep = smooth(25.5, 33, d); // the lake stays a lake
  let top = 0, rag = 0;
  for (let i = 0; i < PEAKS.length; i++) {
    const p = PEAKS[i], px = x - p[0], pz = z - p[1];
    if (px > p[3] || px < -p[3] || pz > p[3] || pz < -p[3]) continue;
    const q = Math.hypot(px, pz) / p[3];
    if (q < 1) { if (!rag) rag = 1 + 0.34 * noise2(x * 0.19 - 11, z * 0.19 + 5) + 0.16 * noise2(x * 0.47, z * 0.47); const k = 1 - q, v = p[2] * k * k * (0.55 + 0.45 * k) * (q < 0.16 ? 0.93 + q * 0.45 : 1); if (v > top) top = v; } // a small notch in the tip
  }
  if (top > 0) y += top * rag * keep;
  // ---- wind ripples in the black sand, round the archer spots
  if (d > 40) { let near = 0; for (let i = 0; i < 3; i++) { const q = SPOT[i], k = 1 - ((x - q[0]) ** 2 + (z - q[1]) ** 2) / 1600; if (k > near) near = k; } if (near > 0) y += 0.045 * near * Math.sin(x * 0.9 + z * 2.2 + 2.2 * n + 1.4 * grit); }
  // ---- the lake bed
  if (d < 27.6) y = d < 24 ? 0.8 : lerp(0.8, y, smooth(24, 27.6, d));
  return y;
}

/** No animals: the inner wall of the crater and the feet of the lava arches. */
function noGo(x, z) {
  const dx = x - CRATER.x, dz = z - CRATER.z; if (dx * dx + dz * dz < 33 * 33) return true;
  for (let i = 0; i < ROCKS.length; i++) { const q = ROCKS[i], a = x - q[0], b = z - q[1]; if (a * a + b * b < q[2] * q[2]) return true; }
  for (let i = 0; i < RIBS.length; i++) { const r = RIBS[i], w = r[5] * 1.4; if ((x - r[0]) ** 2 + (z - r[1]) ** 2 < w * w || (x - r[2]) ** 2 + (z - r[3]) ** 2 < w * w) return true; }
  return false;
}

// The arches as chains of balls (they stop arrows, land.js builds the stone from them). Feet go down into the ground.
const arches = RIBS.map(([x0, z0, x1, z1, h, th]) => {
  const len = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil((len + h * 1.7) / (th * 0.64)), out = [];
  const g0 = height(x0, z0), g1 = height(x1, z1);
  for (let i = 0; i <= n; i++) {
    const u = i / n, k = Math.sin(Math.PI * u), x = lerp(x0, x1, u), z = lerp(z0, z1, u);
    out.push([x, lerp(g0, g1, u) - 0.8 + (h + 0.8) * Math.pow(k, 0.72), z, th * (1.25 - 0.5 * k) * (1 + 0.09 * Math.sin(i * 2.4))]);
  }
  return out;
});

// colours are linear
const look = {
  ground: {
    low: [0.038, 0.032, 0.046], high: [0.064, 0.052, 0.064], steep: [0.072, 0.048, 0.047], dark: [0.012, 0.010, 0.017], pathCol: [0.115, 0.090, 0.092],
    band: 0.4, bandB: [0.15, 0.045, 0.024], snow: 0, gloss: 0.3, glow: [3.0, 0.72, 0.07], grassA: [0.20, 0.018, 0.014], grassB: [0.40, 0.085, 0.018], dust: [0.115, 0.078, 0.078],
  },
  // -> [plant cover, black sand, path, bare rock]
  mix(x, z, y, slope, edgeT) {
    const d = Math.hypot(x - CRATER.x, z - CRATER.z), n = noise2(x * 0.075 + 4, z * 0.075 - 9), m = noise2(x * 0.021 - 3, z * 0.021 + 8);
    const rock = clamp(Math.max(smooth(0.45, 0.85, slope), 1 - smooth(34, 45, d), smooth(16, 24, y)), 0, 1);
    const cover = smooth(-0.25, 0.45, n + 0.6 * m) * (1 - rock) * smooth(40, 52, d) * (1 - smooth(0.88, 0.97, edgeT));
    const sand = clamp(Math.max(smooth(0.5, 0.72, edgeT), smooth(0.15, 0.5, -m)) * (1 - rock), 0, 1);
    const ring = Math.abs(d - 66 - 7 * noise2(x * 0.04, z * 0.04)); // the old track round the crown
    let ash = 0; // long pale drifts of ash round the archer
    for (let i = 0; i < 3; i++) { const q = SPOT[i], r = Math.hypot(x - q[0], z - q[1]); if (r < 42) ash = Math.max(ash, (1 - smooth(20, 42, r)) * smooth(0.12, 0.6, noise2(x * 0.1 + z * 0.05 + 7, z * 0.34 - x * 0.09))); }
    return [cover * (1 - ash * 0.8), sand, Math.max((1 - smooth(1.1, 2.8, ring)) * 0.85, ash * 0.9) * (1 - rock), rock];
  },
};

export default {
  id: 'ember', name: 'Ember Crown', line: 'Volcano ring round a glowing lake',
  stations: [
    { id: 0, name: 'Outer Beach', c, R, depth, station: { x: -38, z: 72, yaw: 0 }, beacon: { x: -50, z: 40 } },
    { id: 1, name: 'Crater Rim', c, R, depth, station: { x: S1.x, z: S1.z, yaw: Math.PI }, beacon: { x: -4, z: -25 } },
    { id: 2, name: 'Vent Field', c, R, depth, station: { x: -60, z: -58, yaw: Math.PI }, beacon: { x: 41, z: 40 } },
  ],
  herdHome: { x: -37, z: 43, r: 16 }, herdStage: { x: -36, z: 55, r: 6 }, longneck: { x: 29, z: -35, yaw: -1.4 }, flyer: { cx: 0, cy: 48, cz: 0, rx: 92, rz: 92 },
  islets: [{ x: -128, y: 13, z: 16, r: 6 }, { x: 136, y: 26, z: -6, r: 8 }, { x: -137, y: 20, z: -17, r: 7 }, { x: 34, y: 18, z: -154, r: 9 }, { x: -62, y: 7, z: 150, r: 7 }],
  homes: [atMark(home(-38, 44, -1), 6, -31, 35), atMark(atMark(home(33, -34, 1, { ln: true }), 4, 29, -31), 6, 45, -29), home(-60, -28, 1)],
  spots: [
    [T(-45, 56, 1.1), T(-29, 46, 1.2), T(-49, 34, 1.3), T(-24, 33, 1.4, 3.2), T(-44, 18, 1.6, 2.6), T(-33, 11, 1.7), T(-60, 14, 1.8), T(-128, 16, 2.3, 3, 0)],
    [T(33, -47, 1.1), T(49, -42, 1.2), T(27, -36, 1.3), T(41, -24, 1.4), T(18, -26, 1.5), T(62, -12, 1.7, 3), T(54, 14, 2.2, 3), T(58, 4, 2.2, 3)],
    [T(-68, -43, 1.1), T(-52, -36, 1.2), T(-72, -22, 1.3), T(-48, -17, 1.4), T(-66, -4, 1.6), T(-52, 3, 1.7, 3), T(-45, -10, 1.8, 2.6), T(-137, -17, 2.3, 3, 2)],
  ],
  kinds: {
    horn: [[-46, 45, 6], [31, -45, 6], [-71, -33, 6]], plate: [[-27, 42, 6], [47, -41, 6], [-49, -31, 6]], rex: [[-49, 32, 8], [21, -31, 8], [-71, -15, 8]],
    spino: [[-25, 31, 8], [42, -28, 8], [-52, -15, 8]], raptor: [[-41, 56, 5], [39, -48, 5], [-59, -41, 5]],
  },
  pools: [{ kind: 'lava', x: CRATER.x, z: CRATER.z, r: CRATER.lake, y: CRATER.y }],
  arches,
  vents: [
    // vent field
    { kind: 'steam', x: -82, z: -34, r: 1.6 }, { kind: 'steam', x: -39, z: -26, r: 1.3 }, { kind: 'geyser', x: -84, z: -12, r: 2.2 }, { kind: 'steam', x: -59, z: 8, r: 2 },
    { kind: 'steam', x: -46, z: 20, r: 1.5 }, { kind: 'steam', x: -70, z: 4, r: 1.2 },
    // beach and ring
    { kind: 'steam', x: -70, z: 46, r: 1.4 }, { kind: 'geyser', x: 80, z: -46, r: 2.4 }, { kind: 'steam', x: 17, z: -44, r: 1.5 },
    // the glow round the crater
    { kind: 'ember', x: -16, z: 18, r: 4 }, { kind: 'ember', x: 14, z: -25, r: 3.5 }, { kind: 'ember', x: 61, z: -1, r: 4 },
  ],
  noGo, look, height,
  deco: { crater: CRATER, peaks: PEAKS, rocks: ROCKS }, // for ember-art.js
};

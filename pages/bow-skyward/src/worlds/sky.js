// Sky Meadows: the first world, two isles. Data only, same numbers as always. Format: CONTRACT-WORLDS.md
import { lerp, smooth, noise2, fbm2 } from './num.js';

// Archer on island 0 faces -Z, towards island 1. On island 1 archer faces +Z, back over the lake.
const stations = [
  { id: 0, name: 'Meadow Isle', c: [0, 0, 0], R: 48, depth: 44, station: { x: 0, z: 27, yaw: 0 }, beacon: { x: -34, z: -12 },
    hills: [{ x: -32, z: 6, r: 17, h: 9 }, { x: 31, z: 16, r: 15, h: 6 }, { x: 24, z: -26, r: 12, h: 4 }] },
  { id: 1, name: 'Falls Isle', c: [10, 10, -215], R: 66, depth: 62, station: { x: 6, z: -254, yaw: Math.PI }, beacon: { x: -18, z: -170 },
    hills: [{ x: -30, z: -222, r: 22, h: 17 }, { x: 52, z: -232, r: 18, h: 12 }, { x: 42, z: -182, r: 13, h: 5 }] },
];
const LAKE = { x: 14, z: -205, r: 25, y: 9.0, depth: 4 };           // water surface y
const RIVER = { x: 14, z0: -182, z1: -146, half: 3.6 };               // lake -> front rim, runs +Z, falls off the rim
const FALLS = { x: 14, width: 7.2, topY: 8.8, bottomY: -58 };        // z of the lip = rimZ() below
const HERD_HOME = { x: 6, z: -6, r: 16 };                             // small herd on island 0
const HERD_STAGE = { x: 3.2, z: 10.2, r: 6 };                               // where the herd likes to be: in front of the archer, in the default view
const LONGNECK_HOME = { x: 16, z: -207, yaw: -1.25 };                             // wades in the lake, in the default view of station 1
const FLYER_PATH = { cx: 8, cy: 34, cz: -105, rx: 62, rz: 88 };       // ellipse between the islands
const islets = [                                                      // small floating rocks, flat-ish top at y
  { x: -30, y: 6, z: -72, r: 7 }, { x: 34, y: 14, z: -88, r: 8 }, { x: -8, y: -7, z: -98, r: 6 }, { x: -46, y: 19, z: -118, r: 9 },
  { x: 58, y: 3, z: -124, r: 7 }, { x: -62, y: 28, z: -172, r: 8 }, { x: 88, y: 24, z: -196, r: 10 } ];
const homes = [
  { px: 0, pz: 2, reach: 30, rim: 0.86, marks: [[4.5, 12.5, 2.6], [-7, 5, 3.4], [2, 11, 2.4], [9, 1, 3.6], [-5, -7, 4], [-2.5, 13, 2], [8, -11, 4]], ruins: [[-19, 14, 3.5], [24, -20, 5]],
    lap: { cx: 4, cy: 18, cz: -44, rx: 36, rz: 34 }, dream: { cx: 1, cy: 13, cz: -13, rx: 15, rz: 10 }, skim: 24, lake: false, ln: false },
  { px: 9, pz: -237, reach: 29, rim: 0.86, marks: [[9.5, -239.5, 2.6], [20, -235, 2.8], [7, -238, 2.4], [-8.5, -231, 3.4], [30, -229, 3], [1, -238, 2.4], [-9.5, -223, 2.8]], ruins: [[-21, -207, 6]],
    lap: { cx: 6, cy: 29, cz: -186, rx: 36, rz: 34 }, dream: { cx: 5, cy: 27, cz: -213, rx: 16, rz: 10 }, skim: 33, lake: true, ln: true },
];
// The ride to station i.
const rides = [
  { // to island 0 (beacon west of the meadow): climb over the herd, out over the east rim, past the falls front, home over the meadow
    via: [[-26, 15, -3], [-9, 20, 9], [17, 24, 5], [36, 26, -20], [35, 25, -54], [13, 22, -78], [-13, 20, -66], [-19, 17, -34], [-10, 11, -4], [-2.5, 5.5, 15]],
    view: [[0, 170, -4], [0.07, 200, -14], [0.16, 290, -15], [0.25, 352, -11], [0.34, 366, -7], [0.46, 364, -5], [0.60, 354, -4], [0.76, 340, -5], [0.9, 356, -5], [1, 360, -4]] },
  { // to island 1 (beacon by the river): over the rim, out in front of the island, up the great waterfall, round the long-neck, home over the lake
    via: [[-27, 27, -192], [-43, 32, -186], [-51, 33, -156], [-61, 31, -122], [-46, 25, -92], [-18, 15, -84], [5, 8, -92], [13, 9, -114], [14, 15, -140], [11, 17.5, -168], [2, 16.5, -200], [2, 15.5, -230]],
    view: [[0, 5, -4], [0.1, 0, -12], [0.24, -22, -14], [0.40, -30, -8], [0.52, -10, 3], [0.66, -2, 1], [0.75, -30, -6], [0.87, -115, -5], [0.96, -172, -4], [1, -180, -4]] },
];
// Ring target spots per station.
const S = (x, z, r, up = 2.2, islet = -1) => ({ x, z, r, up, islet });
const spots = [
  [S(-9, -4, 1.1), S(12, -14, 1.1), S(-24, -18, 1.2, 2.6), S(3, -36, 1.3), S(-30, -72, 1.8, 2.6, 0), S(34, -88, 1.9, 2.6, 1), S(-8, -98, 1.9, 2.6, 2), S(-46, -118, 2.3, 3, 3), S(58, -124, 2.3, 3, 4)],
  [S(-14, -232, 1.1), S(32, -230, 1.1), S(-10, -196, 1.3, 2.8), S(40, -196, 1.4, 2.8), S(4, -166, 1.5, 3), S(-62, -172, 2.1, 3, 5), S(88, -196, 2.1, 3, 6), S(58, -124, 2.4, 3, 4), S(-46, -118, 2.4, 3, 3)],
];

export default {
  id: 'sky', name: 'Sky Meadows', line: 'Green isles, one great waterfall', stations, lake: LAKE, river: RIVER, falls: FALLS, herdHome: HERD_HOME, herdStage: HERD_STAGE, longneck: LONGNECK_HOME, flyer: FLYER_PATH, islets, homes, rides, spots,
  // Raw ground height on station entry I (t = edgeT); layout.js adds the flat pads and the soft rim.
  height(x, z, I, t) {
    let y = I.c[1] + 0.9 * fbm2(x * 0.045 + 9, z * 0.045 - 4, 4) + 0.16 * noise2(x * 0.35, z * 0.35);
    for (const h of I.hills) { const d = Math.hypot(x - h.x, z - h.z) / h.r; if (d < 1.6) y += h.h * Math.exp(-d * d * 2.2) * (1 + 0.25 * fbm2(x * 0.12, z * 0.12, 3)); }
    if (I.id === 1) {
      const d = Math.hypot(x - LAKE.x, z - LAKE.z) / LAKE.r;
      if (d < 1.25) y = lerp(LAKE.y - LAKE.depth * (1 - Math.min(1, d) ** 2), y, smooth(0.93, 1.25, d));
      if (z > RIVER.z0 - 4) { const q = Math.abs(x - RIVER.x - 1.2 * Math.sin(z * 0.16) * smooth(RIVER.z0, RIVER.z0 + 8, z) * (1 - smooth(-160, -150, z))) / RIVER.half; if (q < 1.8) y = lerp(FALLS.topY - 0.9, y, smooth(0.7, 1.8, q)); }
    }
    return y;
  },
  pad: (I) => I.c[1] + (I.id ? 1.4 : 1.0),
};

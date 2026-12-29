// Redrock Reach: one long red mesa split by a deep gorge, stone arches, table rocks, dawn gold. Data only. Format: CONTRACT-WORLDS.md
// All numbers for land size 1; layout.js scales x and z. Rides are the one thing layout.js takes as they are, so this file scales them (pick.js has no imports).
import { fbm2, noise2, smooth, lerp, mulberry32 } from './num.js';
import { LAND_K } from './pick.js';

const c = [0, 0, 0], R = 120, depth = 86;
const DEG = 180 / Math.PI;

// ---------- the gorge: middle line from the south rim to the north rim. Spot one stands on its west lip.
const GORGE = [[-6, 140], [-8, 108], [-10, 80], [-11, 56], [-14, 36], [-13, 18], [-4, 0], [8, -18], [10, -42], [-2, -64], [-14, -92], [-20, -140]];
const FLOOR = -18, WATER = -17.2;
export function gorgeD(x, z) { // metres from the middle line
  let m = 1e9;
  for (let i = 1; i < GORGE.length; i++) {
    const a = GORGE[i - 1], b = GORGE[i], ux = b[0] - a[0], uz = b[1] - a[1];
    let k = ((x - a[0]) * ux + (z - a[1]) * uz) / (ux * ux + uz * uz); k = k < 0 ? 0 : k > 1 ? 1 : k;
    const dx = x - a[0] - ux * k, dz = z - a[1] - uz * k, d = dx * dx + dz * dz; if (d < m) m = d;
  }
  return Math.sqrt(m);
}
// cliff profile: distance from the middle -> height; two ledges make the layers. Past the last point the mesa top takes over.
const WALL = [[0, FLOOR], [4.6, FLOOR], [6.2, -12], [7.6, -11.2], [8.8, -5.6], [10.2, -4.9], [11.4, -1.2], [13, 0]];

// ---------- stepped buttes [x, z, r, h] (the far landmarks) and small flat table rocks [x, z, r, h] (high ground for rings)
export const BUTTES = [[-92, 10, 17, 22], [-46, -98, 18, 30], [60, 88, 18, 28], [-76, 92, 13, 24], [94, -24, 15, 18], [30, -100, 13, 15], [78, 40, 12, 13]];
export const TABLES = [[-68, 12, 6, 5], [68, 2, 6, 10], [74, -40, 5, 10], [25, -34, 4, 9], [-84, -18, 6, 6], [30, 62, 5, 4]];
// The big table rock of spot two: a flat top 9 m up, cliffs all round, the herd on the ground below. The archer stands on a knob 2 m higher, so
// the eye clears the lip. The front lip is LIP metres ahead at every land size (the camera does not grow with the land).
const TABLE = { x: 48, z: -70, h: 9, knob: 2, half: 9 };
export const LIP = 6.2;
// a side bay of the gorge right in front of spot one, with a still pool in it: the drop you look into from the lip
const BAY = { x0: -20.5, x1: -10, z: 59 };
const bayD = (x, z) => Math.hypot(x - (x < BAY.x0 ? BAY.x0 : x > BAY.x1 ? BAY.x1 : x), z - BAY.z);

function height(x, z) {
  let y = 1.15 * fbm2(x * 0.03 + 9, z * 0.03 - 4, 3) + 0.14 * noise2(x * 0.31, z * 0.31);
  for (let i = 0; i < BUTTES.length; i++) {
    const b = BUTTES[i], dx = x - b[0], dz = z - b[1], q = dx * dx + dz * dz, o = b[2] * 1.5;
    if (q >= o * o) continue;
    const d = Math.sqrt(q) / b[2] + 0.11 * noise2(x * 0.14 + i * 7, z * 0.14);
    y += b[3] * (0.16 * smooth(1.42, 1.12, d) + 0.3 * smooth(1.12, 0.98, d) + 0.54 * smooth(0.82, 0.68, d)) + 0.5 * noise2(x * 0.2, z * 0.2) * smooth(0.7, 0.3, d);
  }
  for (let i = 0; i < TABLES.length; i++) {
    const b = TABLES[i], dx = x - b[0], dz = z - b[1], q = dx * dx + dz * dz, o = b[2] + 3;
    if (q >= o * o) continue;
    y = lerp(y, b[3], smooth(b[2] + 2.4, b[2] - 0.8, Math.sqrt(q) + 0.5 * noise2(x * 0.3, z * 0.3)));
  }
  const tx = Math.abs(x - TABLE.x), tz = z - TABLE.z;
  if (tx < 14 && tz > -17 && tz < 16) {
    const w = 0.7 * noise2(x * 0.22, z * 0.22);
    const k = smooth(TABLE.half + 2.6, TABLE.half, tx + w) * smooth(-15, -12, tz + w) * smooth(LIP + 2.6, LIP, tz * LAND_K + 0.6 * w);
    y = lerp(y, TABLE.h + TABLE.knob * smooth(4.5, 0.5, Math.hypot(tx, tz) * LAND_K), k);
  }
  const rise = Math.hypot(x + 28, z - 80); // spot one stands on a low outcrop over the bay
  if (rise < 12) y += 3 * smooth(12, 7, rise);
  let d = gorgeD(x, z);
  if (d < 15) {
    d += 1.3 * noise2(x * 0.11 + 3, z * 0.11) * smooth(4, 8, d);
    if (d < 13) {
      let i = 1; while (i < WALL.length - 1 && d > WALL[i][0]) i++;
      const a = WALL[i - 1], b = WALL[i], k = smooth(a[0], b[0], d), w = lerp(a[1], b[1], k);
      y = i === WALL.length - 1 ? lerp(a[1], y, k) : w + (i > 2 ? 0.35 * noise2(x * 0.4, z * 0.4) : 0);
    }
  }
  let e = bayD(x, z);
  if (e < 10) {
    e += 0.6 * noise2(x * 0.3, z * 0.3 + 5);
    const bay = e < 5.6 ? -7 : e < 6.9 ? lerp(-7, -3.6, smooth(5.6, 6.9, e)) : e < 7.6 ? -3.4 : lerp(-3.4, y, smooth(7.6, 9.2, e));
    if (bay < y) y = bay;
  }
  return y;
}

// ---------- stone arches: chains of balls from one foot to the other, thick at the feet, thin over the top
function arch(ax, az, bx, bz, foot, top, rFoot, rTop, seed) {
  const rnd = mulberry32(seed), out = [];
  const at = (u) => { const s = lerp(u, 0.5 - 0.5 * Math.cos(Math.PI * u), 0.62); return [lerp(ax, bx, s), foot + (top - foot) * Math.pow(Math.max(0, Math.sin(Math.PI * u)), 0.62), lerp(az, bz, s)]; };
  const rad = (u) => lerp(rTop, rFoot, Math.pow(Math.abs(2 * u - 1), 1.7));
  let last = null;
  for (let i = 0; i <= 600; i++) {
    const u = i / 600, p = at(u), r = rad(u);
    if (last && i < 600 && Math.hypot(p[0] - last[0], p[1] - last[1], p[2] - last[2]) < 0.66 * r) continue;
    last = p; out.push([+p[0].toFixed(2), +p[1].toFixed(2), +p[2].toFixed(2), +(r * (0.9 + 0.2 * rnd())).toFixed(2)]);
  }
  return out;
}
const arches = [
  arch(-38, 20, 12, 18, -3, 29, 5.2, 2.9, 11),   // the great arch over the gorge
  arch(-49, -37, -75, -23, -3, 15, 3.1, 1.7, 12), // over the ground in front of spot three
  arch(58, 26, 76, 10, -3, 12, 2.6, 1.3, 13),     // east, on the way round
];

// ---------- the three spots, all on the one mesa
const stations = [
  { id: 0, name: 'Gorge Lip', c, R, depth, station: { x: -28, z: 76, yaw: 0 }, beacon: { x: -52, z: 40 } },
  { id: 1, name: 'Table Rock', c, R, depth, station: { x: 48, z: -70, yaw: Math.PI }, beacon: { x: -8, z: -25 } },
  { id: 2, name: 'Arch Foot', c, R, depth, station: { x: -60, z: -58, yaw: Math.PI }, beacon: { x: 34, z: 32 } },
];

// ---------- herds
const home = (px, pz, marks, o) => ({ px, pz, reach: 40, rim: 0.86, marks, skim: 24, lake: false, ln: false, ...o });
const homes = [
  home(-38, 50, [[-31, 61, 2.6], [-45, 55, 3.4], [-36, 48, 2.4], [-29, 41, 3.6], [-47, 60, 4], [-40, 37, 2.2], [-50, 30, 4]],
    { ruins: [[-38, 20, 6], [-68, 12, 9]], lap: { cx: -40, cy: 38, cz: 24, rx: 32, rz: 30 }, dream: { cx: -37, cy: 14, cz: 56, rx: 13, rz: 9 } }),
  home(49, -34, [[50, -42, 2.6], [42, -38, 3.4], [53, -36, 2.4], [60, -33, 3.6], [40, -28, 4], [47, -23, 2.2], [57, -25, 4]],
    { ln: true, ruins: [[68, 2, 9]], lap: { cx: 46, cy: 28, cz: -20, rx: 34, rz: 30 }, dream: { cx: 48, cy: 18, cz: -40, rx: 15, rz: 10 } }),
  home(-60, -28, [[-58, -43, 2.6], [-65, -36, 3.4], [-57, -33, 2.4], [-51, -23, 3.6], [-67, -16, 4], [-60, -12, 2.2], [-46, -13, 4]],
    { ruins: [[-49, -37, 4], [-75, -23, 4], [-84, -18, 9]], lap: { cx: -52, cy: 34, cz: -6, rx: 30, rz: 30 }, dream: { cx: -60, cy: 22, cz: -30, rx: 13, rz: 9 } }),
];
const kinds = { // [spot one, spot two, spot three]
  horn: [[-34, 52, 6], [43, -41, 6], [-55, -38, 6]],
  plate: [[-46, 50, 6], [56, -40, 6], [-69, -33, 6]],
  rex: [[-39, 42, 10], [50, -30, 10], [-58, -25, 9]],
  spino: [[-49, 58, 8], [38, -31, 8], [-70, -16, 7]],
  raptor: [[-33, 58, 5], [52, -43, 5], [-50, -27, 5]],
};

// ---------- ring targets: near ground, far ground, across the gorge, table rock tops, islets
const S = (x, z, r, up = 2.4, islet = -1) => ({ x, z, r, up, islet });
const islets = [{ x: -145, y: 14, z: 24, r: 9 }, { x: 142, y: 24, z: 40, r: 8 }, { x: 30, y: 18, z: -152, r: 9 }, { x: -74, y: 8, z: -146, r: 7 }, { x: 58, y: 12, z: 148, r: 9 }, { x: -129.5, y: 14, z: -6, r: 4 }];
const spots = [
  [S(-41, 58, 1.1), S(-30, 44, 1.2), S(-48, 34, 1.3), S(-30, 8, 1.5), S(-68, 12, 1.4, 2.4), S(4, 44, 1.6, 2.6), S(-20, -6, 1.8, 2.8)],
  [S(43, -42, 1.2), S(57, -37, 1.3), S(40, -22, 1.4), S(68, 2, 1.5, 2.4), S(34, -2, 1.6), S(30, 12, 1.7), S(16, 4, 1.9, 2.8)],
  [S(-64, -40, 1.1), S(-53, -28, 1.2), S(-66, -12, 1.3), S(-84, -18, 1.4, 2.4), S(-60, 4, 1.5), S(-44, 6, 1.7), S(-50, 27, 1.9, 2.8), S(-129.5, -6, 2.3, 3, 5)],
];

// ---------- the rides: every one runs under the great arch or beside the gorge
const K = LAND_K;
function ride(i, pts, look, lean) {
  const I = stations[i], S0 = I.station, B = I.beacon, f = Math.cos(S0.yaw) > 0 ? -1 : 1, from = stations[(i + 2) % 3].station;
  const via = pts.map((p) => [p[0] * K, p[1], p[2] * K]);
  via.push([S0.x * K, height(S0.x, S0.z) + 5.6, S0.z * K + f * 13]);
  // the view turns the short way from the beacon shot to the spot, evenly, and only leans (lean 0..1) towards the path and the sight
  const short = (a) => a - 360 * Math.round(a / 360);
  const y0 = Math.atan2(-(B.x - from.x), -(B.z - from.z)) * DEG, y1 = y0 + short(S0.yaw * DEG - y0);
  const view = [[0, y0, -4]];
  for (let k = 1; k < via.length - 2; k += 2) {
    const p = via[k], q = via[k + 1], tx = q[0] - p[0], tz = q[2] - p[2], tl = Math.hypot(tx, tz) || 1, mx = look[0] * K - p[0], mz = look[1] * K - p[2], ml = Math.hypot(mx, mz) || 1;
    const m = ml < 14 ? 0 : 0.7; // under the arch: look where the arrow goes
    const u = (k + 0.7) / via.length, even = y0 + (y1 - y0) * u, sight = Math.atan2(-(tx / tl + m * mx / ml), -(tz / tl + m * mz / ml)) * DEG;
    view.push([u, even + lean * short(sight - even), -10]);
  }
  view.push([1, y1, -4]);
  return { via, view };
}
const rides = [
  ride(0, [[-30, 14, 46], [-15, 14, 34], [-13, 14, 18], [-13, 15, 2], [-28, 18, -10], [-52, 18, -2], [-58, 15, 24], [-46, 13, 43], [-34, 10, 53]], [-13, 18], 0.5),
  ride(1, [[4, 13, -24], [3, 13, -10], [-8, 14, 4], [-13, 14, 19], [-12, 15, 38], [2, 17, 54], [30, 18, 48], [54, 18, 20], [58, 17, -12], [52, 14, -40]], [-13, 18], 0.45),
  ride(2, [[24, 18, 52], [2, 17, 50], [-13, 15, 34], [-13, 14, 18], [-18, 15, 2], [-36, 18, -4], [-55, 18, 4], [-59, 11, -14], [-59, 8, -30]], [-20, 14], 0.6),
];

export default {
  id: 'redrock', name: 'Redrock Reach', line: 'Red canyon, stone arches, dawn gold',
  stations,
  herdHome: { x: -38, z: 48, r: 16 }, herdStage: { x: -36, z: 56, r: 6 }, longneck: { x: 57, z: -20, yaw: 1.3 }, flyer: { cx: 0, cy: 44, cz: 0, rx: 92, rz: 92 },
  islets, homes, kinds, spots, rides, arches,
  pools: [{ kind: 'river', y: WATER, pts: [[-9, 100, 2.6], [-10, 80, 2.2], [-11, 56, 2.8], [-14, 36, 2.4], [-13, 18, 3], [-4, 0, 2.4], [8, -18, 2.6], [10, -42, 2.2], [-2, -64, 2.8], [-14, -92, 2.4], [-16, -110, 2.6]] }, { kind: 'river', x: -22, z: 59, r: 4.2, y: -6.3 }],
  vents: [{ kind: 'dust', x: -44, z: 44, r: 10 }, { kind: 'dust', x: 52, z: -34, r: 10 }, { kind: 'dust', x: -62, z: -20, r: 9 }, { kind: 'dust', x: 20, z: 40, r: 14 }, { kind: 'dust', x: -13, z: 18, r: 8 }],
  height,
  noGo: (x, z) => gorgeD(x, z) < 13.2 || bayD(x, z) < 9.6,
  look: {
    ground: {
      low: [0.45, 0.17, 0.065], high: [0.56, 0.27, 0.11], steep: [0.34, 0.095, 0.045], dark: [0.13, 0.042, 0.04], pathCol: [0.62, 0.36, 0.17],
      band: 0.95, bandB: [0.66, 0.39, 0.21], snow: 0, gloss: 0, glow: null, grassA: [0.3, 0.22, 0.055], grassB: [0.72, 0.5, 0.16], dust: [0.72, 0.43, 0.22],
    },
    // [plant cover, sand, path, bare rock]; x, z come at land size 1
    mix(x, z, y, slope, t) {
      const bare = Math.max(smooth(0.35, 0.8, slope), smooth(12, 18, y), smooth(17, 12, gorgeD(x, z)), smooth(11, 8.5, bayD(x, z)), smooth(0.88, 0.97, t));
      const sand = Math.max(smooth(-14, -17, y), smooth(0.15, 0.6, noise2(x * 0.045 - 7, z * 0.045 + 3)) * (1 - bare));
      let path = 0;
      for (let i = 0; i < 3; i++) { const h = homes[i], s = stations[i].station, ux = h.px - s.x, uz = h.pz - s.z; // a trodden trail from each spot to its herd ground
        let k = ((x - s.x) * ux + (z - s.z) * uz) / (ux * ux + uz * uz); k = k < 0 ? 0 : k > 1 ? 1 : k;
        path = Math.max(path, smooth(3.4, 1, Math.hypot(x - s.x - ux * k, z - s.z - uz * k) + 1.6 * noise2(x * 0.18, z * 0.18))); }
      const cover = (1 - bare) * (1 - 0.8 * path) * smooth(-0.5, 0.35, noise2(x * 0.07 + 11, z * 0.07) + 0.4 * noise2(x * 0.21, z * 0.21));
      return [cover, sand, path * (1 - bare), bare];
    },
  },
};

// Frostspine: a snowy ridge like a dragon's spine, a frozen mirror lake, a snow bowl and ice arches. Data only (runs in node). Format: CONTRACT-WORLDS.md
// The lie of the land (from above, -z is up the page): the SPINE runs across the far north (z -55..-90) with the saddle where spot 1 stands;
// the mirror LAKE lies west of the middle, south of it spot 0 on the shore; spot 2 looks south through the great ice arch; the BOWL opens in front of spot 1.
import { fbm2, noise2, lerp, smooth, clamp } from './num.js';

const c = [0, 0, 0], R = 120, depth = 88;
const LAKE = { x: -28, z: 27, r: 32, y: -1.2 };              // ice: the ground is exactly y here
const BOWL = { x: 46, z: -27, y: 0.6 };
// the spine's crest line: [x, z, crest height, half width]
const SPINE = [[-114, -48, 8, 20], [-84, -78, 23, 27], [-31, -95, 34, 33], [-8, -82, 22, 27], [20, -84, 31, 29], [48, -73, 11.5, 27], [77, -66, 30, 28], [98, -44, 19, 24], [112, -12, 9, 18]];
const SEG = []; { let s = 0; for (let i = 1; i < SPINE.length; i++) { const a = SPINE[i - 1], b = SPINE[i], ux = b[0] - a[0], uz = b[1] - a[1], len = Math.hypot(ux, uz); SEG.push({ a, b, ux, uz, ll: len * len, len, s }); s += len; } }
// snow hills: [x, z, radius, height]; some carry targets
const MOUNDS = [[-64, 27, 10, 5.5], [-49, -18, 11, 4.5], [-78, 6, 10, 5], [73, -37, 11, 6], [-74, 88, 24, 19], [2, 104, 30, 14], [88, 52, 28, 17], [-96, -14, 20, 13], [-39, 81, 21, 2.9]]; // the last: the low bluff spot 0 stands on

/** How much of the spine stands here, in metres (0 away from it). */
function spine(x, z) {
  let m = 0;
  for (let i = 0; i < SEG.length; i++) {
    const g = SEG[i], k = clamp(((x - g.a[0]) * g.ux + (z - g.a[1]) * g.uz) / g.ll, 0, 1), dx = x - g.a[0] - g.ux * k, dz = z - g.a[1] - g.uz * k, w = lerp(g.a[3], g.b[3], k), d2 = dx * dx + dz * dz;
    if (d2 >= w * w) continue;
    const q = 1 - Math.sqrt(d2) / w, s = g.s + g.len * k, tooth = 1 - Math.abs(Math.sin(s * 0.19)); // vertebrae: a sharp tooth every 16 m
    const v = lerp(g.a[2], g.b[2], k) * q * Math.sqrt(q) * (0.9 + 0.3 * tooth * tooth * q);
    if (v > m) m = v;
  }
  return m;
}
function height(x, z) {
  let y = 1.1 * fbm2(x * 0.03 + 9, z * 0.03 - 4, 3) + 0.14 * noise2(x * 0.22, z * 0.22);
  // the snow bowl in front of the saddle: a flat floor with a raised lip to the east and west, open towards the far side
  const bx = x - BOWL.x, bz = z - BOWL.z, bd = Math.sqrt(bx * bx + bz * bz);
  if (bd < 56) {
    y = lerp(BOWL.y + 0.25 * y, y, smooth(20, 34, bd));
    const side = smooth(0.45, 0.85, Math.abs(bx) / (bd || 1)), u = (bd - 36) / 8;
    y += 5.5 * side * Math.exp(-u * u);
  }
  for (let i = 0; i < MOUNDS.length; i++) { const m = MOUNDS[i], dx = x - m[0], dz = z - m[1], q = (dx * dx + dz * dz) / (m[2] * m[2]); if (q < 3) y += m[3] * Math.exp(-q * 2.2) * (1 - smooth(2, 3, q)); }
  const s = spine(x, z);
  if (s > 0) y += s * (1 + 0.3 * fbm2(x * 0.09 - 7, z * 0.09 + 3, 3)) + Math.min(s, 6) * 0.22 * Math.abs(noise2(x * 0.24, z * 0.24));
  // the lake: dead flat ice with a low shore
  const lx = x - LAKE.x, lz = z - LAKE.z, ld = Math.sqrt(lx * lx + lz * lz) / LAKE.r;
  if (ld < 1.4) y = lerp(LAKE.y, y, smooth(1.015, 1.4, ld));
  return y;
}

// ---------------- ice arches: chains of balls, seated on the ground ----------------
function arch(cx, cz, ax, az, high, rFoot, rTop, lean = 0) { // feet at (cx -+ ax, cz -+ az)
  const y0 = height(cx - ax, cz - az) - 0.8, y1 = height(cx + ax, cz + az) - 0.8, pts = [], n = 400;
  const at = (i) => { const t = (i / n) * Math.PI, u = (1 - Math.cos(t)) / 2, s = Math.sin(t), j = noise2(i * 0.044 + cx, cz * 0.3);
    return [cx - ax * Math.cos(t) - az * 0.02 * j, lerp(y0, y1, u) + high * Math.pow(s, 0.72), cz - az * Math.cos(t) + lean * s + j * 0.5, lerp(rFoot, rTop, Math.pow(s, 0.6)) * (1 + 0.16 * noise2(i * 0.076 - cz, cx * 0.7))]; };
  let last = at(0); pts.push(last);
  for (let i = 1; i <= n; i++) { const p = at(i); if (i === n || Math.hypot(p[0] - last[0], p[1] - last[1], p[2] - last[2]) >= last[3] * 0.52) { pts.push(p); last = p; } }
  return pts.map((p) => p.map((v) => Math.round(v * 100) / 100));
}
const arches = [
  arch(-59.5, -36, 11.5, 0, 14, 2.7, 1.35, 1.2),   // the frame of spot 2
  arch(33, 66, 19, -4, 25, 3.8, 1.9),              // the far gate, seen from the saddle
  arch(12, 12, 4, 7.5, 8.5, 2.1, 1.0, -1),         // a small one on the lake's east shore
];

// Big things animals walk round [x, z, r, kind]: frost-art.js builds them. 0 boulder, 1 ice spires, 2 fossil.
const rocks = [
  [-53, 60, 2.2, 0], [-15, 57, 2.8, 1], [-62, 50, 3.2, 1], [-12, 68, 2, 0],   // lake shore
  [70, -54, 2.6, 0], [27, -52, 3, 1], [69, -20, 3.2, 1], [25, -20, 4, 2],     // the bowl
  [-78, -30, 2.8, 1], [-42, -27, 2.4, 0], [-81, -10, 3, 0],                   // the arch ground
  [-34, 2, 4, 2], [4, 44, 3, 1], [22, -40, 2.4, 0],
];

const T = (x, z, r, up = 2.4, islet = -1) => ({ x, z, r, up, islet });
const ring = (l) => l.map(([x, z, r]) => [x, z, r]);
const home = (px, pz, f, marks, ruins, o = {}) => ({ px, pz, reach: 42, rim: 0.86, marks: ring(marks), ruins, skim: 24, lake: false, ln: false,
  lap: { cx: px, cy: 30, cz: pz + f * 28, rx: 34, rz: 30 }, dream: { cx: px, cy: 19, cz: pz + f * 8, rx: 15, rz: 10 }, ...o });

export default {
  id: 'frost', name: 'Frostspine', line: 'Ice arches, blue pines, northern lights',
  stations: [
    { id: 0, name: 'Lake Shore', c, R, depth, station: { x: -38, z: 72, yaw: 0 }, beacon: { x: -50, z: 40 } },
    { id: 1, name: 'Spine Saddle', c, R, depth, station: { x: 48, z: -70, yaw: Math.PI }, beacon: { x: 0, z: -24 } },
    { id: 2, name: 'Ice Arch', c, R, depth, station: { x: -60, z: -58, yaw: Math.PI }, beacon: { x: 34, z: 32 } },
  ],
  herdHome: { x: -36, z: 50, r: 16 }, herdStage: { x: -36, z: 53, r: 6 }, longneck: { x: 62, z: -8, yaw: 1.3 }, flyer: { cx: 0, cy: 50, cz: 0, rx: 92, rz: 92 },
  islets: [{ x: -158, y: 16, z: 22, r: 9 }, { x: 150, y: 27, z: 44, r: 8 }, { x: 34, y: 34, z: -162, r: 9 }, { x: -76, y: 12, z: -152, r: 7 }, { x: -22, y: 22, z: 160, r: 10 }, { x: 118, y: 9, z: -112, r: 6 }],
  homes: [
    home(-36, 50, -1, [[-33, 55], [-45, 51], [-37, 57], [-24, 49], [-45, 40], [-30, 52], [-49, 47]], [[-53, 60, 2.6], [-15, 57, 3.2], [-62, 50, 3.6]]),
    home(48, -40, 1, [[48, -44], [38, -36], [55, -42], [58, -30], [40, -24], [43, -47], [53, -20]], [[70, -54, 3], [25, -20, 4.4], [27, -52, 3.4]], { ln: true }),
    home(-60, -26, 1, [[-58, -29], [-66, -22], [-55, -24], [-57, -6], [-66, -9], [-59, -20], [-62, 0]], [[-71, -36, 3.6], [-48, -36, 3.6], [-42, -27, 3], [-81, -10, 3.4]], { skim: 34 }),  // skim: the flyer crosses beyond the frame arch, not through it
  ],
  spots: [
    [T(-44.5, 56, 1.1), T(-29, 46, 1.2), T(-49, 34, 1.3), T(-31, 24, 1.4), T(-64, 27, 1.6), T(-19, 6, 1.6), T(-46, -13, 1.9), T(-24, -12, 2)],
    [T(41, -43, 1.1), T(59, -44, 1.2), T(33, -34, 1.3), T(73, -37, 1.5), T(54, -16, 1.5), T(29, -2, 1.7), T(64, 8, 1.8), T(42, 14, 1.9)],
    [T(-64.5, -43, 1.1), T(-55, -28, 1.2), T(-67, -15, 1.3), T(-49, -18, 1.4, 2.6), T(-78, 6, 1.7), T(-53, 14, 1.7), T(-55, 28, 2)],
  ],
  kinds: {
    horn: [[-49, 46, 6], [58, -38, 6], [-70, -25, 6]],
    plate: [[-26, 45, 6], [37, -40, 6], [-54, -28, 6]],
    rex: [[-40, 42, 7], [47, -28, 8], [-66, -15, 7]],
    spino: [[-27, 33, 7], [55, -27, 7], [-60, -18, 7]],
    raptor: [[-45, 55, 5], [44, -51, 5], [-63, -28, 5]],
  },
  pools: [{ kind: 'ice', x: LAKE.x, z: LAKE.z, r: LAKE.r, y: LAKE.y }],
  arches,
  vents: [
    { kind: 'snowdrift', x: -32, z: -95, r: 16 }, { kind: 'snowdrift', x: 20, z: -84, r: 13 }, { kind: 'snowdrift', x: 77, z: -66, r: 13 }, { kind: 'snowdrift', x: -84, z: -78, r: 11 },
    { kind: 'snowdrift', x: -28, z: 8, r: 18 }, { kind: 'snowdrift', x: -10, z: 24, r: 10 }, { kind: 'snowdrift', x: -74, z: 88, r: 10 },
  ],
  rocks, spine: SPINE, mere: LAKE,
  height,
  /** Extra ban for animals: the feet of the arches and the big rocks. */
  noGo(x, z) {
    for (const A of arches) { const a = A[0], b = A[A.length - 1]; if ((x - a[0]) ** 2 + (z - a[2]) ** 2 < 12 || (x - b[0]) ** 2 + (z - b[2]) ** 2 < 12) return true; }
    for (const r of rocks) if ((x - r[0]) ** 2 + (z - r[1]) ** 2 < r[2] * r[2]) return true;
    return false;
  },
  look: {
    ground: { low: [0.56, 0.66, 0.84], high: [0.8, 0.85, 0.94], steep: [0.095, 0.14, 0.24], dark: [0.04, 0.06, 0.12], pathCol: [0.4, 0.5, 0.68], band: 0.45, bandB: [0.17, 0.34, 0.55], snow: 1, gloss: 0.4, glow: null, grassA: [0.07, 0.13, 0.22], grassB: [0.2, 0.31, 0.46], dust: [0.82, 0.88, 1] },
    /** [plant cover, snow, path, bare rock] */
    mix(x, z, y, slope, edgeT) {
      const n = fbm2(x * 0.055 + 3, z * 0.055 + 8, 3), lx = x - LAKE.x, lz = z - LAKE.z, shore = smooth(1.0, 1.25, Math.sqrt(lx * lx + lz * lz) / LAKE.r);
      const rock = clamp(smooth(0.55, 1.05, slope + 0.25 * n) + 0.55 * smooth(18, 32, y + 9 * n), 0, 1);
      // trodden snow: a track from the lake shore round to the bowl and on under the great arch
      const track = Math.min(Math.abs(z - 56 - 0.12 * x - 5 * Math.sin(x * 0.07)) + 40 * smooth(14, 34, x), Math.abs(x - 24 - 14 * Math.sin(z * 0.055)) + 40 * smooth(52, 74, z) + 40 * smooth(-22, -44, z));
      // spot 0: nothing grows between the archer and the ice
      const clear = z > 46 && z < 82 ? smooth(0, 6, Math.abs(x + 38) - 7 - 0.5 * Math.max(0, 72 - z)) : 1;
      return [0.7 * clear * clamp(0.34 + 1.3 * n, 0, 1) * (1 - rock) * shore * (1 - smooth(0.9, 1, edgeT)), clamp(1 - rock * 0.9, 0, 1), smooth(2.6, 0.6, track) * (1 - rock) * shore, rock];
    },
  },
};

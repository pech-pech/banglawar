// The ten plant looks, one per level: palette and the 2x2 leaf atlas painted on a canvas. No THREE, no DOM beyond a canvas.
// Atlas: tile i at (i%2, floor(i/2)) from the top left; 0..2 leaves (grow from the bottom middle upward), 3 the flower.
// rgb = light shading (the shader multiplies the tint), a = cut-out, colour bled past the edge (alpha there is BLEED, well under any alpha test).
import { LEVEL, mulberry32 } from './layout.js';

const leaf = (tile, share, lo, hi, a, b, tip, gloss, thru, curl) => ({ tile, share, size: [lo, hi], a, b, tip, gloss, thru, curl });
const look = (leaves, flower, stem, sway, petal, ash, ember, dust, glowEdge) => ({ leaves, flower, stem, sway, petal, ash, ember, dust, glowEdge });
const bloom = (n, size, col, col2, glow) => ({ n, size, col, col2, glow });

export const LOOKS = {
  hall: look([   // magic ivy and heart leaves, small star flowers
    leaf(0, .62, .22, .36, 0x1fb574, 0x55e08a, 0xc8ffd0, .45, .45, .3),
    leaf(1, .38, .20, .32, 0x2bc7a6, 0x8fe06a, 0xf2ffb8, .35, .55, .35),
  ], bloom(10, .17, 0xfff2c0, 0xff9be8, 1.1), 0x2f6b46, .35, [0xffe9a8, 0xff9be8, 0x8ff5d8], 0x4a4450, 0xffa648, 0xb9c8b0, .25),
  fields: look([   // meadow leaves, clover, daisies (leaf kind 3) and poppies (flower)
    leaf(0, .50, .24, .40, 0x1f8a32, 0x4fae2a, 0xd8f060, .2, .6, .4),
    leaf(1, .40, .18, .28, 0x0f7a4a, 0x2fa550, 0x9fe080, .15, .45, .2),
    leaf(2, .10, .17, .24, 0xfffdf2, 0xffffff, 0xffffff, .05, .5, .15),
  ], bloom(9, .26, 0xff2f1c, 0xff7a1e, .15), 0x3f7a22, .6, [0xff3b25, 0xffffff, 0xffd23a], 0x55504a, 0xff8c30, 0xc9b98a, 0),
  lake: look([   // frosted fern fronds and ice leaves, crystal buds
    leaf(0, .60, .30, .48, 0x9fdcff, 0xe2f7ff, 0xffffff, .75, .7, .35),
    leaf(1, .40, .20, .34, 0x6fc4f2, 0xc4ecff, 0xffffff, .9, .8, .15),
  ], bloom(9, .20, 0xe8fbff, 0x9fb8ff, 1.0), 0x7fb4cc, .25, [0xffffff, 0xaee6ff, 0xb6c2ff], 0x241c1a, 0xff5a08, 0xdff4ff, .35),
  clouds: look([   // fluffy cream and pink feather leaves, dawn blossoms
    leaf(0, .60, .28, .46, 0xff6fa0, 0xffaa98, 0xffecc8, .15, .75, .5),
    leaf(1, .40, .20, .32, 0xffd090, 0xff8ab8, 0xfff6e6, .2, .7, .45),
  ], bloom(11, .24, 0xfff4e0, 0xff5f98, .35), 0xb06a78, .7, [0xfff0dc, 0xff9fc0, 0xffc978], 0x2a1c1a, 0xff5a08, 0xffe9dc, .15),
  desert: look([   // agave blades and succulent spoons, coral cactus bloom
    leaf(0, .58, .28, .48, 0x1f8f86, 0x5ab89a, 0xd86a52, .35, .2, .25),
    leaf(1, .42, .20, .32, 0x45a878, 0x84c4a4, 0xf07a78, .4, .25, .4),
  ], bloom(8, .26, 0xff4f6a, 0xff9a2e, .3), 0x3d7a62, .12, [0xff5a70, 0xffa040, 0xffe0a0], 0x5c5248, 0xff7a28, 0xe8c890, 0),
  river: look([   // lotus pads and reeds, warm glowing lotus
    leaf(0, .55, .24, .42, 0x1fa85a, 0x5fd070, 0xd4f088, .5, .35, .3),
    leaf(1, .45, .32, .52, 0x4fae48, 0xa8d458, 0xffd884, .2, .5, .45),
  ], bloom(8, .30, 0xffd0a0, 0xff72a8, 1.6), 0x3c7838, .45, [0xffc070, 0xff80b0, 0xfff0c0], 0x4c4248, 0xffa040, 0xd8b890, .1),
  autumn: look([   // maple and oak leaves, berries
    leaf(0, .48, .24, .40, 0xd41018, 0xff3c1c, 0xffc23a, .25, .7, .4),
    leaf(1, .37, .22, .36, 0x8c1438, 0xc22c24, 0xf8a030, .2, .55, .5),
    leaf(2, .15, .17, .26, 0xc80c38, 0xff1c30, 0xff6a50, .9, .15, .05),
  ], bloom(6, .17, 0xffe27a, 0xff9a20, .3), 0x6a2c1a, .65, [0xff4a18, 0xffb428, 0xc01830], 0x4a3c34, 0xff7a20, 0xe39a4a, .1),
  forge: look([   // black thorn leaves with ember-lit edges, fire lily
    leaf(0, .60, .24, .40, 0x40304a, 0x704058, 0xff7a18, .55, .05, .3),
    leaf(1, .40, .26, .44, 0x3c2c3c, 0x8a3428, 0xffaa28, .5, .05, .45),
  ], bloom(9, .28, 0xff1470, 0xc80cc0, 2.2), 0x241418, .2, [0xff2878, 0xd010a0, 0x800828], 0x38302e, 0xffb030, 0x8a6a5a, 1),
  moon: look([   // silver round leaves, pale blue glowing moonflowers
    leaf(0, .58, .20, .34, 0x6f86d8, 0xb4c6ff, 0xf0f4ff, .85, .4, .25),
    leaf(1, .42, .26, .40, 0x5a6cb8, 0x9aa4ec, 0xdce4ff, .75, .45, .3),
  ], bloom(10, .25, 0xd8f2ff, 0x66b8ff, 2.0), 0x44508a, .3, [0xffffff, 0x8fd0ff, 0xb8a8ff], 0x1e1c22, 0xff5a08, 0xe6ebff, .3),
  storm: look([   // wind-torn kelp and sea holly blades, small bioluminescent buds
    leaf(0, .55, .32, .54, 0x0f9c8c, 0x2fd0a8, 0xa8ffe0, .7, .45, .55),
    leaf(1, .45, .24, .38, 0x2aa8b8, 0x6fd8d0, 0xd8fff8, .45, .3, .2),
  ], bloom(12, .17, 0x8ffff0, 0x48b8ff, 2.4), 0x1c6660, 1, [0x6ff2e0, 0x48b8ff, 0xd8fff8], 0x46545a, 0x50f0d0, 0xa9c4d2, .3),
};
export const LOOK = LOOKS[LEVEL];

// ---------------- painter ----------------
// Tile space: x -.5..+.5, y 0 (root, bottom) .. 1 (top).
const BLEED = 8, TAU = Math.PI * 2;
const grey = (v, al = 1) => `rgba(${v | 0},${v | 0},${v | 0},${al})`;

function canvas(w, h) {
  if (typeof OffscreenCanvas !== 'undefined' && typeof document === 'undefined') return new OffscreenCanvas(w, h);
  const c = document.createElement('canvas'); c.width = w; c.height = h; return c;
}
function path(g, pts) { g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); }
function line(g, pts, w, col) {
  g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(...pts[0]);
  if (pts.length === 3) g.quadraticCurveTo(...pts[1], ...pts[2]); else for (const p of pts.slice(1)) g.lineTo(...p);
  g.stroke();
}
// outline of a blade: half width w(t) either side of a spine bent sideways by bend(t), from y0 to y1
function blade(w, y0 = 0.02, y1 = 0.98, bend = () => 0, n = 48) {
  const L = [], R = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, y = y0 + (y1 - y0) * t, m = bend(t);
    L.push([m - w(t, -1), y]); R.push([m + w(t, 1), y]);
  }
  return L.concat(R.reverse());
}
// a filled shape with soft shading, one half darker, and a bright rim
function fill(g, pts, { base = 185, tip = 250, side = 0.16, rim = 0.018, rimV = 255, y0 = 0, y1 = 1 } = {}) {
  g.save(); path(g, pts);
  const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, grey(base)); gr.addColorStop(1, grey(tip));
  g.fillStyle = gr; g.fill(); g.clip();
  if (side) {
    const s = g.createLinearGradient(-0.4, 0, 0.4, 0);
    s.addColorStop(0, grey(255, side)); s.addColorStop(0.49, grey(255, 0)); s.addColorStop(0.51, grey(0, side)); s.addColorStop(1, grey(0, 0));
    g.fillStyle = s; g.fillRect(-0.5, 0, 1, 1);
  }
  if (rim) { path(g, pts); g.strokeStyle = grey(rimV, 0.92); g.lineWidth = rim * 2; g.stroke(); }
  g.restore();
}
function speckle(g, pts, rnd, n, v, al, r) {
  g.save(); path(g, pts); g.clip(); g.fillStyle = grey(v, al);
  for (let i = 0; i < n; i++) { g.beginPath(); g.arc(rnd() - 0.5, rnd(), r * (0.4 + rnd()), 0, TAU); g.fill(); }
  g.restore();
}
// midrib plus paired side veins
function veins(g, { y0 = 0, y1 = 0.9, n = 5, len = 0.26, rise = 0.14, w = 0.022, v = 250, dark = 120, bend = () => 0 } = {}) {
  const mid = (y) => bend(Math.max(0, Math.min(1, (y - y0) / (y1 - y0 || 1))));
  const spine = []; for (let i = 0; i <= 10; i++) { const y = y0 + (y1 - y0) * i / 10; spine.push([mid(y), y]); }
  line(g, spine.map((p) => [p[0] + w * 0.6, p[1]]), w * 0.8, grey(dark, 0.6));
  line(g, spine, w, grey(v, 0.9));
  for (let i = 0; i < n; i++) {
    const y = y0 + (y1 - y0) * (0.14 + 0.72 * i / n), x = mid(y), l = len * (1 - 0.55 * i / n);
    for (const s of [-1, 1]) {
      const p = [[x, y], [x + s * l * 0.55, y + rise * 0.3], [x + s * l, y + rise]];
      line(g, p.map((q) => [q[0], q[1] - w * 0.5]), w * 0.4, grey(dark, 0.45));
      line(g, p, w * 0.45, grey(v, 0.75));
    }
  }
}
const stalk = (g, y1, w = 0.035, v = 170) => line(g, [[0, 0.015], [0.015, y1 * 0.5], [0, y1]], w, grey(v));
// mirrored outline from a right-hand half list
const mirror = (half) => half.concat(half.slice(1, -1).reverse().map(([x, y]) => [-x, y]));
// polar outline round (0, cy)
function polar(cy, r, n = 120) { const p = []; for (let i = 0; i < n; i++) { const a = i / n * TAU, k = r(a); p.push([Math.sin(a) * k, cy + Math.cos(a) * k]); } return p; }
// draw fn with its bottom root at (x, y), turned by rot (0 = up), scaled
function at(g, x, y, rot, s, fn) { g.save(); g.translate(x, y); g.rotate(-rot); g.scale(s, s); fn(); g.restore(); }
// one petal from the flower centre outward
function petal(g, a, len, wid, o = {}) {
  const { base = 165, tip = 255, shape = 0.75, notch = 0, point = 1, cx = 0, cy = 0.5, rim = 0.012 } = o;
  at(g, cx, cy, a, 1, () => {
    const pts = blade((t) => wid * Math.pow(Math.sin(Math.PI * Math.min(0.999, Math.pow(t, shape))), point), 0, len);
    if (notch) { const top = pts.findIndex((p) => p[1] >= len - 1e-6); pts.splice(top, 1, [-wid * 0.34, len], [0, len - notch], [wid * 0.34, len]); }
    fill(g, pts, { base, tip, side: 0.1, rim, y0: 0, y1: len });
    line(g, [[0, len * 0.1], [0, len * 0.72]], 0.008, grey(150, 0.5));
    for (const s of [-1, 1]) line(g, [[0, len * 0.1], [s * wid * 0.35, len * 0.35], [s * wid * 0.45, len * 0.65]], 0.006, grey(150, 0.35));
  });
}
function disc(g, x, y, r, inner, outer) {
  const gr = g.createRadialGradient(x - r * 0.3, y + r * 0.3, 0, x, y, r); gr.addColorStop(0, inner); gr.addColorStop(1, outer);
  g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
}
function stamens(g, rnd, n, r, dot, col, stemCol) {
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU + rnd() * 0.4, k = r * (0.6 + 0.4 * rnd()), x = Math.sin(a) * k, y = 0.5 + Math.cos(a) * k;
    line(g, [[0, 0.5], [x, y]], 0.009, stemCol); disc(g, x, y, dot, col, col);
  }
}

// ---- leaf shapes ----
function ivy(g, rnd) {
  stalk(g, 0.22);
  const R = [[0, 0.20], [0.14, 0.11], [0.30, 0.13], [0.29, 0.30], [0.47, 0.44], [0.36, 0.52], [0.24, 0.55], [0.27, 0.70], [0.13, 0.75], [0, 0.98]];
  const pts = mirror(R);
  fill(g, pts, { base: 175, tip: 245, y0: 0.1 }); speckle(g, pts, rnd, 40, 255, 0.35, 0.011);
  for (const [x, y] of [[0, 0.92], [0.40, 0.45], [-0.40, 0.45], [0.26, 0.16], [-0.26, 0.16]]) {
    line(g, [[0, 0.23], [x * 0.45, (y + 0.23) / 2 + 0.05], [x, y]], 0.02, grey(255, 0.9));
    line(g, [[x * 0.45, y * 0.5 + 0.17], [x * 0.55 + 0.07, y * 0.5 + 0.25]], 0.008, grey(255, 0.65));
  }
}
function heart(g, rnd) {
  stalk(g, 0.27);
  const pts = mirror([[0, 0.27], [0.07, 0.15], [0.18, 0.09], [0.32, 0.11], [0.43, 0.22], [0.47, 0.37], [0.43, 0.52], [0.30, 0.66], [0.15, 0.78], [0.05, 0.89], [0, 0.99]]);
  fill(g, pts, { base: 180, tip: 252, y0: 0.1 });
  g.save(); path(g, pts); g.clip(); veins(g, { y0: 0.27, y1: 0.93, n: 4, len: 0.30, rise: 0.14 });
  for (const s of [-1, 1]) line(g, [[0, 0.27], [s * 0.2, 0.19], [s * 0.34, 0.23]], 0.011, grey(255, 0.75));
  g.restore(); speckle(g, pts, rnd, 25, 120, 0.3, 0.012);
}
function meadow(g, rnd) {
  stalk(g, 0.14);
  const w = (t) => 0.30 * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.7)), 0.95) * (1 - 0.13 * ((t * 11) % 1)) + 0.004;
  const pts = blade(w, 0.10, 0.98);
  fill(g, pts, { base: 170, tip: 250, y0: 0.1 }); veins(g, { y0: 0.08, y1: 0.93, n: 6, len: 0.23, rise: 0.12 });
  speckle(g, pts, rnd, 30, 255, 0.25, 0.009);
}
function clover(g) {
  stalk(g, 0.52, 0.04, 190);
  for (const a of [-1.95, 1.95, 0]) at(g, 0, 0.52, a, a ? 0.45 : 0.46, () => {
    const pts = mirror([[0, 0], [0.22, 0.24], [0.44, 0.58], [0.45, 0.82], [0.32, 0.97], [0.15, 0.98], [0, 0.82]]);
    fill(g, pts, { base: 150, tip: 235, rim: 0.035 });
    line(g, [[0, 0], [0, 0.78]], 0.035, grey(255, 0.8));
    for (const s of [-1, 1]) {
      line(g, [[s * 0.30, 0.62], [s * 0.13, 0.55], [0, 0.45]], 0.075, grey(255, 0.55));   // the pale clover chevron
      for (const y of [0.18, 0.38]) line(g, [[0, y], [s * (0.12 + y * 0.4), y + 0.2]], 0.014, grey(255, 0.55));
    }
  });
}
function daisy(g) {
  stalk(g, 0.4, 0.04, 140);
  for (let i = 0; i < 16; i++) petal(g, i / 16 * TAU + 0.2, i % 2 ? 0.45 : 0.47, 0.075, { base: 205, shape: 0.9, point: 0.6, rim: 0.008 });
  disc(g, 0, 0.5, 0.15, '#ffe860', '#e89000');
  for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 0.026 * Math.sqrt(i); disc(g, Math.sin(a) * r, 0.5 + Math.cos(a) * r, 0.012, '#fff4a0', '#c87800'); }
}
function frond(g, rnd) {
  const bend = (t) => 0.07 * Math.sin(t * 2.6) - 0.03 * t;
  for (let i = 0; i < 9; i++) {
    const t = 0.06 + i * 0.098, y = 0.03 + 0.93 * t, l = 0.46 * (1 - t * 0.68);
    for (const s of [-1, 1]) at(g, bend(t), y, s * (1.12 - t * 0.35), 1, () => {
      const pts = blade((u) => l * 0.17 * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.65)), 0.8) * (1 - 0.3 * ((u * 5) % 1)) + 0.003, 0, l, () => 0, 24);
      fill(g, pts, { base: 185, tip: 250, rim: 0.011, y1: l });
      line(g, [[0, 0], [0, l * 0.85]], 0.008, grey(140, 0.6));
    });
  }
  at(g, bend(0.9), 0.84, 0, 1, () => fill(g, blade((u) => 0.035 * Math.sin(Math.PI * u), 0, 0.15), { base: 220, rim: 0.008 }));
  line(g, [[0, 0.02], [0.085, 0.45], [bend(0.95), 0.92]], 0.022, grey(235));
  for (let i = 0; i < 60; i++) { const y = rnd(), x = (rnd() - 0.5) * (1 - y) * 0.8; disc(g, x, y, 0.004 + rnd() * 0.006, grey(255, 0.9), grey(255, 0)); }
}
function iceLeaf(g, rnd) {
  stalk(g, 0.14, 0.03, 210);
  const pts = mirror([[0, 0.10], [0.09, 0.22], [0.25, 0.34], [0.19, 0.40], [0.31, 0.56], [0.17, 0.62], [0.20, 0.74], [0.08, 0.80], [0, 0.98]]);
  fill(g, pts, { base: 170, tip: 250, side: 0.3, rim: 0.025 });
  veins(g, { y0: 0.1, y1: 0.94, n: 4, len: 0.22, rise: 0.11, w: 0.018, v: 255, dark: 150 });
  speckle(g, pts, rnd, 50, 255, 0.8, 0.008);
}
function feather(g, rnd) {
  const bend = (t) => 0.09 * t * t - 0.01;
  const w = (s) => (t) => 0.26 * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.75)), 0.7) * (1 - 0.3 * ((t * 7 + (s > 0 ? 0.5 : 0)) % 1)) + 0.004;
  const pts = blade((t, s) => w(s)(t), 0.08, 0.98, bend, 90);
  fill(g, pts, { base: 200, tip: 255, side: 0.1, rim: 0.012 });
  g.save(); path(g, pts); g.clip();
  for (let i = 0; i < 34; i++) {
    const t = i / 34, y = 0.08 + 0.85 * t, x = bend(t), j = rnd() * 0.04;
    for (const s of [-1, 1]) line(g, [[x, y], [x + s * 0.13, y + 0.05 + j], [x + s * 0.3, y + 0.16 + j]], 0.008, i % 2 ? grey(150, 0.45) : grey(255, 0.8));
  }
  g.restore();
  line(g, [[0, 0.01], [bend(0.4), 0.45], [bend(0.92), 0.9]], 0.022, grey(255));
  for (let i = 0; i < 16; i++) { const s = i % 2 ? 1 : -1; line(g, [[0, 0.07], [s * (0.05 + rnd() * 0.08), 0.09], [s * (0.08 + rnd() * 0.14), 0.05 + rnd() * 0.13]], 0.008, grey(245, 0.9)); }
}
function puff(g) {
  stalk(g, 0.2, 0.03, 200);
  const pts = polar(0.56, (a) => (0.34 + 0.055 * Math.abs(Math.sin(a * 5.5))) * (1 + 0.20 * Math.max(0, Math.cos(a)) ** 4 - 0.08 * Math.max(0, -Math.cos(a))));
  fill(g, pts, { base: 195, tip: 255, side: 0.1, rim: 0.03 });
  veins(g, { y0: 0.18, y1: 0.9, n: 4, len: 0.24, rise: 0.13, w: 0.018, dark: 160 });
}
function agave(g) {
  const half = (t) => t < 0.3 ? 0.17 + 0.11 * Math.sin(t / 0.3 * Math.PI / 2) : 0.28 * Math.pow(1 - (t - 0.3) / 0.7, 0.85);
  const pts = blade((t) => half(t) + 0.003, 0.02, 0.98, (t) => 0.035 * t * t);
  for (let i = 1; i < 8; i++) for (const s of [-1, 1]) {
    const t = i / 9 + (s > 0 ? 0.05 : 0), y = 0.02 + 0.96 * t, x = 0.035 * t * t + s * half(t);
    g.fillStyle = grey(255); path(g, [[x - s * 0.02, y - 0.035], [x + s * 0.045, y + 0.022], [x - s * 0.02, y + 0.025]]); g.fill();
  }
  fill(g, pts, { base: 160, tip: 235, side: 0.38, rim: 0.022 });
  line(g, [[0, 0.05], [0.005, 0.5], [0.033, 0.95]], 0.015, grey(255, 0.55));
  for (const s of [-1, 1]) line(g, [[s * 0.1, 0.06], [s * 0.15, 0.42], [0.02, 0.8]], 0.012, grey(255, 0.4));   // bud imprint
}
function spoon(g, rnd) {
  const pts = mirror([[0, 0.02], [0.11, 0.06], [0.19, 0.20], [0.29, 0.40], [0.33, 0.56], [0.31, 0.70], [0.23, 0.82], [0.12, 0.89], [0.04, 0.92], [0, 0.99]]);
  fill(g, pts, { base: 165, tip: 250, side: 0.25, rim: 0.035 });
  g.save(); path(g, pts); g.clip(); disc(g, -0.11, 0.66, 0.2, grey(255, 0.55), grey(255, 0)); g.restore();
  line(g, [[0, 0.05], [0.02, 0.5], [0, 0.93]], 0.014, grey(130, 0.5));
  speckle(g, pts, rnd, 60, 255, 0.45, 0.008);
}
function pad(g, rnd) {
  stalk(g, 0.3, 0.04, 150);
  const notch = (a) => { const d = Math.abs(a - Math.PI); return d < 0.3 ? 0.12 + 0.88 * d / 0.3 : 1; };
  const pts = polar(0.54, (a) => 0.43 * notch(a) * (1 + 0.025 * Math.sin(a * 9)));
  fill(g, pts, { base: 200, tip: 215, side: 0.12, rim: 0.028 });
  g.save(); path(g, pts); g.clip(); disc(g, 0, 0.54, 0.34, grey(120, 0.55), grey(120, 0)); g.restore();
  for (let i = 0; i < 13; i++) {
    const a = i / 13 * TAU + 0.24; if (Math.abs(a - Math.PI) < 0.3) continue;
    const x = Math.sin(a), y = Math.cos(a);
    line(g, [[0, 0.54], [x * 0.2 + y * 0.025, 0.54 + y * 0.2 - x * 0.025], [x * 0.39, 0.54 + y * 0.39]], 0.014, grey(255, 0.85));
  }
  disc(g, 0, 0.54, 0.045, grey(255), grey(190));
  for (let i = 0; i < 5; i++) { const x = (rnd() - 0.5) * 0.5, y = 0.35 + rnd() * 0.4, r = 0.014 + rnd() * 0.016; disc(g, x, y, r, grey(255), grey(150, 0.5)); }
}
function reed(g) {
  const one = (bx, bend, top, wd, base) => {
    const pts = blade((t) => wd * Math.pow(1 - t, 0.6) * Math.min(1, 0.45 + t * 4) + 0.003, 0.01, top, (t) => bx * t + bend * t * t * t);
    fill(g, pts, { base, tip: 250, side: 0.3, rim: 0.012 });
    const rib = []; for (let i = 0; i <= 10; i++) { const t = i / 11; rib.push([bx * t + bend * t * t * t, 0.01 + (top - 0.01) * t]); }
    line(g, rib, 0.012, grey(255, 0.75));
  };
  one(-0.12, -0.24, 0.70, 0.085, 150); one(0.10, 0.28, 0.78, 0.085, 165); one(0.02, 0.07, 0.98, 0.11, 185);
}
function maple(g, rnd) {
  stalk(g, 0.26, 0.03, 150);
  const pts = mirror([[0, 0.24], [0.17, 0.12], [0.18, 0.24], [0.36, 0.22], [0.31, 0.34], [0.48, 0.49], [0.36, 0.52], [0.41, 0.66], [0.25, 0.60], [0.15, 0.54],
    [0.19, 0.76], [0.09, 0.74], [0.10, 0.84], [0, 0.98]]);
  fill(g, pts, { base: 195, tip: 250, side: 0.14 });
  for (const [x, y] of [[0, 0.91], [0.40, 0.49], [-0.40, 0.49], [0.30, 0.24], [-0.30, 0.24], [0.34, 0.62], [-0.34, 0.62]])
    line(g, [[0, 0.27], [x * 0.5, (y + 0.27) / 2 + 0.02], [x, y]], 0.015, grey(255, 0.9));
  speckle(g, pts, rnd, 45, 110, 0.35, 0.011);
}
function oak(g, rnd) {
  stalk(g, 0.16, 0.035, 150);
  const w = (t) => (0.13 + 0.20 * Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.08))) * (0.55 + 0.45 * Math.abs(Math.sin(t * Math.PI * 4.2 + 0.5))) * Math.min(1, (1 - t) * 6 + 0.25) * Math.min(1, t * 5 + 0.1);
  const pts = blade(w, 0.10, 0.98, () => 0, 100);
  fill(g, pts, { base: 180, tip: 245 }); veins(g, { y0: 0.1, y1: 0.92, n: 4, len: 0.24, rise: 0.11 });
  speckle(g, pts, rnd, 35, 100, 0.35, 0.012);
}
function berries(g) {
  stalk(g, 0.42, 0.035, 120);
  const at2 = [[-0.2, 0.55], [0.17, 0.52], [-0.02, 0.45], [-0.27, 0.74], [0.02, 0.69], [0.27, 0.72], [-0.12, 0.85], [0.14, 0.86]];
  for (const [x, y] of at2) line(g, [[0, 0.3], [x * 0.3, y * 0.9], [x, y]], 0.02, grey(130));
  for (const [x, y] of at2) { disc(g, x, y, 0.13, grey(255), grey(135)); disc(g, x - 0.04, y + 0.045, 0.033, '#fff', grey(255, 0.2)); disc(g, x + 0.04, y - 0.06, 0.018, grey(60), grey(60)); }
}
function thornLeaf(g, rnd) {
  stalk(g, 0.16, 0.045, 190);
  const pts = mirror([[0, 0.10], [0.11, 0.19], [0.40, 0.14], [0.15, 0.31], [0.13, 0.38], [0.43, 0.38], [0.15, 0.51], [0.12, 0.57], [0.34, 0.64], [0.10, 0.70], [0.07, 0.76], [0.19, 0.84], [0.04, 0.84], [0, 0.99]]);
  fill(g, pts, { base: 150, tip: 215, side: 0.3, rim: 0.034 });
  veins(g, { y0: 0.1, y1: 0.93, n: 4, len: 0.26, rise: 0.13, w: 0.024, v: 255, dark: 70 });
  speckle(g, pts, rnd, 30, 255, 0.5, 0.009);
}
function thornSprig(g) {
  const stem = [[0, 0.02], [-0.05, 0.25], [0.04, 0.48], [-0.03, 0.72], [0.05, 0.97]];
  line(g, stem, 0.065, grey(175)); line(g, stem, 0.02, grey(255, 0.85));
  for (let i = 1; i < 4; i++) for (const s of [-1, 1]) {
    const [x, y] = stem[i];
    at(g, x, y, s * 1.05, 0.48 - i * 0.05, () => {
      const pts = mirror([[0, 0], [0.16, 0.28], [0.40, 0.32], [0.19, 0.50], [0.27, 0.74], [0, 1]]);
      fill(g, pts, { base: 140, tip: 235, side: 0.25, rim: 0.05 }); line(g, [[0, 0], [0, 0.85]], 0.035, grey(255, 0.8));
    });
    g.fillStyle = grey(255); path(g, [[x, y + 0.04], [x + s * 0.13, y + 0.14], [x, y + 0.09]]); g.fill();
  }
}
function silver(g, rnd) {
  stalk(g, 0.2, 0.03, 190);
  const pts = polar(0.57, (a) => 0.39 + 0.02 * Math.cos(a) + 0.04 * Math.max(0, Math.cos(a)) ** 12);
  fill(g, pts, { base: 170, tip: 250, side: 0.2, rim: 0.03 });
  g.save(); path(g, pts); g.clip(); disc(g, -0.13, 0.7, 0.27, grey(255, 0.6), grey(255, 0)); g.restore();
  veins(g, { y0: 0.18, y1: 0.92, n: 4, len: 0.29, rise: 0.15, w: 0.016, v: 255, dark: 150 });
  speckle(g, pts, rnd, 45, 255, 0.55, 0.007);
}
function coins(g, rnd) {
  line(g, [[0, 0.02], [0.05, 0.5], [0, 0.82]], 0.026, grey(180));
  for (const [x, y, r] of [[-0.21, 0.26, 0.17], [0.23, 0.40, 0.19], [-0.19, 0.58, 0.19], [0.02, 0.80, 0.18]]) {
    line(g, [[0.02, y - 0.1], [x, y]], 0.018, grey(180));
    const pts = polar(y, () => r).map(([px, py]) => [px + x, py]);
    fill(g, pts, { base: 165, tip: 250, side: 0, rim: 0.022, y0: y - r, y1: y + r });
    line(g, [[x, y - r * 0.8], [x + 0.02, y], [x, y + r * 0.8]], 0.011, grey(255, 0.85));
    speckle(g, pts, rnd, 40, 255, 0.45, 0.007);
  }
}
function kelp(g, rnd) {
  const bend = (t) => 0.13 * Math.sin(t * 5.2) * t;
  const w = (t, s) => {
    const torn = (s > 0 && t > 0.56 && t < 0.66) || (s < 0 && t > 0.34 && t < 0.42) ? 0.3 : 1;
    return (0.16 * Math.pow(Math.sin(Math.PI * Math.min(0.97, t * 0.9 + 0.06)), 0.7) * (1 + 0.28 * Math.sin(t * 34 + s * 1.3))) * torn + 0.008;
  };
  const pts = blade(w, 0.02, 0.98, bend, 100);
  // ragged split tip
  const mid = pts.length / 2; pts.splice(mid - 1, 2, [bend(1) - 0.12, 0.99], [bend(0.9), 0.82], [bend(1) + 0.03, 0.97], [bend(0.92) + 0.06, 0.84], [bend(1) + 0.14, 0.93]);
  fill(g, pts, { base: 160, tip: 245, side: 0.25, rim: 0.025 });
  const rib = []; for (let i = 0; i <= 20; i++) rib.push([bend(i / 22), 0.02 + 0.96 * i / 22]);
  line(g, rib, 0.028, grey(255, 0.85));
  for (let i = 0; i < 9; i++) { const t = 0.12 + i * 0.085, s = i % 2 ? 1 : -1; disc(g, bend(t) + s * 0.06, t, 0.017 + rnd() * 0.012, grey(255), grey(170, 0.7)); }
}
function holly(g) {
  stalk(g, 0.2, 0.04, 200);
  const half = [[0, 0.14], [0.11, 0.20], [0.38, 0.14], [0.21, 0.32], [0.20, 0.36], [0.47, 0.44], [0.20, 0.50], [0.18, 0.55], [0.40, 0.72], [0.14, 0.68], [0.11, 0.74], [0.18, 0.90], [0.04, 0.82], [0, 0.99]];
  fill(g, mirror(half), { base: 165, tip: 240, side: 0.22, rim: 0.022 });
  for (const [x, y] of [[0, 0.95], [0.43, 0.44], [0.35, 0.15], [0.36, 0.70]]) for (const s of x ? [-1, 1] : [1])
    line(g, [[0, y > 0.6 ? 0.5 : 0.24], [s * x * 0.4, y * 0.8 + 0.08], [s * x, y]], 0.018, grey(255, 0.95));
}

// ---- flowers (centre of the tile) ----
const ring = (g, n, len, wid, o, off = 0) => { for (let i = 0; i < n; i++) petal(g, i / n * TAU + off, len, wid, o); };
const FLOWERS = {
  hall(g) { ring(g, 5, 0.47, 0.13, { base: 215, shape: 0.55, point: 1.5 }); ring(g, 5, 0.22, 0.06, { base: 255, tip: 215 }, TAU / 10); disc(g, 0, 0.5, 0.075, '#ffffff', '#ffd860'); },
  fields(g, rnd) {   // poppy
    ring(g, 3, 0.47, 0.30, { base: 120, shape: 1.5, point: 0.55 }, 0.1); ring(g, 3, 0.40, 0.26, { base: 110, tip: 235, shape: 1.5, point: 0.55 }, TAU / 6 + 0.1);
    disc(g, 0, 0.5, 0.14, 'rgba(20,10,15,.95)', 'rgba(20,10,15,.2)'); stamens(g, rnd, 16, 0.16, 0.017, '#181014', '#221418'); disc(g, 0, 0.5, 0.06, '#5a6838', '#14100e');
  },
  lake(g) {          // crystal bud: faceted shards
    const shard = (a, l, w) => at(g, 0, 0.5, a, 1, () => {
      fill(g, [[0, 0], [-w, l * 0.62], [0, l]], { base: 190, tip: 255, side: 0, rim: 0.008 });
      fill(g, [[0, 0], [w, l * 0.62], [0, l]], { base: 130, tip: 215, side: 0, rim: 0.008 });
    });
    for (let i = 0; i < 6; i++) shard(i / 6 * TAU, 0.47, 0.105);
    for (let i = 0; i < 6; i++) shard(i / 6 * TAU + TAU / 12, 0.29, 0.085);
    disc(g, 0, 0.5, 0.10, '#ffffff', 'rgba(220,245,255,.6)');
  },
  clouds(g, rnd) { ring(g, 5, 0.47, 0.22, { base: 180, shape: 1.3, point: 0.6, notch: 0.07 }); ring(g, 5, 0.26, 0.11, { base: 215, shape: 1.2 }, TAU / 10); stamens(g, rnd, 11, 0.18, 0.022, '#ffd050', '#f0b070'); disc(g, 0, 0.5, 0.05, '#fff0a0', '#e8a030'); },
  desert(g, rnd) {
    ring(g, 14, 0.47, 0.085, { base: 150, shape: 0.9 }); ring(g, 11, 0.36, 0.08, { base: 140, tip: 245 }, 0.22); ring(g, 8, 0.24, 0.07, { base: 175 }, 0.05);
    stamens(g, rnd, 22, 0.14, 0.018, '#ffe860', '#ffd040'); disc(g, 0, 0.5, 0.045, '#d8f070', '#788830');
  },
  river(g, rnd) {
    ring(g, 10, 0.48, 0.11, { base: 140, point: 1.1 }); ring(g, 8, 0.37, 0.10, { base: 165 }, 0.3); ring(g, 6, 0.25, 0.085, { base: 195 }, 0.1);
    disc(g, 0, 0.5, 0.10, '#fff6b0', '#f0a020'); stamens(g, rnd, 20, 0.135, 0.014, '#ffd040', '#ffc850');
  },
  autumn(g, rnd) {   // small aster-like late blooms
    for (const [x, y, s] of [[-0.19, 0.38, 0.55], [0.21, 0.45, 0.5], [-0.02, 0.71, 0.55]]) {
      for (let i = 0; i < 10; i++) petal(g, i / 10 * TAU + rnd() * 0.2, 0.44 * s, 0.11 * s, { cx: x, cy: y, base: 180 });
      disc(g, x, y, 0.065, '#fff0a0', '#a85808');
    }
  },
  forge(g, rnd) {    // fire lily
    ring(g, 3, 0.48, 0.15, { base: 255, tip: 140, shape: 0.65, point: 1.4 }); ring(g, 3, 0.45, 0.11, { base: 245, tip: 165, shape: 0.65, point: 1.4 }, TAU / 6);
    for (let i = 0; i < 24; i++) { const a = rnd() * TAU, r = 0.09 + rnd() * 0.16; disc(g, Math.sin(a) * r, 0.5 + Math.cos(a) * r, 0.011, grey(90), grey(90)); }
    stamens(g, rnd, 6, 0.34, 0.028, '#fff6c0', '#fff0d0'); disc(g, 0, 0.5, 0.09, '#ffffff', 'rgba(255,240,190,.4)');
  },
  moon(g) {          // moonflower: one round five-pointed face
    const pts = polar(0.5, (a) => 0.43 + 0.045 * Math.cos(a * 5), 150);
    fill(g, pts, { base: 200, tip: 225, side: 0, rim: 0.022 });
    g.save(); path(g, pts); g.clip(); disc(g, 0, 0.5, 0.47, grey(130, 0.75), grey(255, 0.1)); g.restore();
    ring(g, 5, 0.46, 0.055, { base: 255, tip: 240, point: 1.3, rim: 0 }); disc(g, 0, 0.5, 0.10, '#ffffff', 'rgba(255,255,255,0)'); disc(g, 0, 0.5, 0.032, '#fff8c0', '#e0d080');
  },
  storm(g) {         // cluster of glowing buds
    const b = [[-0.24, 0.62, 0.15], [0.23, 0.68, 0.14], [0.02, 0.83, 0.12], [0.27, 0.34, 0.13], [-0.2, 0.28, 0.12], [0.01, 0.49, 0.18]];
    for (const [x, y] of b) line(g, [[0, 0.1], [x * 0.4, y * 0.75], [x, y]], 0.022, grey(150));
    for (const [x, y, r] of b) {
      disc(g, x, y, r, '#ffffff', grey(165));
      for (const s of [-1, 1]) at(g, x, y - r * 1.05, s * 0.55, r, () => fill(g, blade((t) => 0.33 * Math.sin(Math.PI * t) + 0.03, 0, 1.25), { base: 110, tip: 185, rim: 0.06, y1: 1.25 }));
    }
  },
};

const SHAPES = {
  hall: [ivy, heart], fields: [meadow, clover, daisy], lake: [frond, iceLeaf], clouds: [feather, puff], desert: [agave, spoon],
  river: [pad, reed], autumn: [maple, oak, berries], forge: [thornLeaf, thornSprig], moon: [silver, coins], storm: [kelp, holly],
};

// spread edge colour into the clear texels so mipmaps never pull in black
function bleed(g, s) {
  const img = g.getImageData(0, 0, s, s), d = img.data, q = new Int32Array(s * s), seen = new Uint8Array(s * s);
  let head = 0, tail = 0;
  for (let i = 0; i < s * s; i++) if (d[i * 4 + 3] > 96) { seen[i] = 1; q[tail++] = i; }
  while (head < tail) {
    const i = q[head++], x = i % s;
    for (const j of [x ? i - 1 : -1, x < s - 1 ? i + 1 : -1, i - s, i + s]) {
      if (j < 0 || j >= s * s || seen[j]) continue;
      seen[j] = 1; q[tail++] = j;
      if (d[j * 4 + 3] < BLEED) { d[j * 4] = d[i * 4]; d[j * 4 + 1] = d[i * 4 + 1]; d[j * 4 + 2] = d[i * 4 + 2]; d[j * 4 + 3] = BLEED; }
    }
  }
  g.putImageData(img, 0, 0);
}

export function paintLeaves(level, size = 512) {
  const id = SHAPES[level] ? level : 'hall', kinds = SHAPES[id], t = size >> 1;
  const atlas = canvas(size, size), out = atlas.getContext('2d');
  for (let i = 0; i < 4; i++) {
    const c = canvas(t, t), g = c.getContext('2d', { willReadFrequently: true });
    const rnd = mulberry32(9001 + i * 131 + [...id].reduce((h, ch) => h * 31 + ch.charCodeAt(0) | 0, 7));
    g.translate(t / 2, t * 0.98); g.scale(t * 0.96, -t * 0.96);   // tile space, 2% margin
    g.lineCap = 'round'; g.lineJoin = 'round';
    if (i === 3) FLOWERS[id](g, rnd); else kinds[i % kinds.length](g, rnd);   // unused leaf tiles repeat a leaf
    g.setTransform(1, 0, 0, 1, 0, 0); bleed(g, t);
    out.drawImage(c, (i % 2) * t, (i >> 1) * t);
  }
  return atlas;
}

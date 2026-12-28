// Stained glass discs: real lead-cut cells, crack, shatter, settle, regrow. Everything is "pieces" posed by one data texture.
import * as THREE from 'three';
import { LEVEL, WORLD, OUTDOOR, NEW_WORLD, BIG, DISC_COUNT, NLIT, BOW, ROOM, WIN, AH, DISC_R, DISC_TILT, SUN, YARD, WALL_H, BLOCK_H, RING_COLORS, mulberry32, noise2, clamp, smooth } from './layout.js';

const TAU = Math.PI * 2, HT = 0.0115;                         // glass half thickness (unit disc space)
const INTACT = 0, WAIT = 1, FLY = 2, SLEEP = 3, REGROW = 4, HIDE = 5, FOLLOW = 6, SETTLE = 7, SINK = 8;
const GLASS = 0, LEAD = 1, RIM = 2, SLIVER = 3, CELL = 4, LID = 5, STAND = 9;
const REST = [0.30, 0.06, 0.26, 0.34, 0.24, 0.28], MU = [0.34, 0.6, 0.4, 0.3, 0.34, 0.4];
const SH = NEW_WORLD ? WORLD.shard : OUTDOOR ? { bounce: .4, grip: .85, drag: 3.6, g: 1, bed: .024 } : { bounce: 1, grip: .6, drag: 2.2, g: 1, bed: 0 };   // fields: grass swallows the shards, they lie on top of the short blades
const BOUNCE = SH.bounce, GRIP = SH.grip, DRAG = SH.drag, BED = SH.bed, GRAV = SH.g ?? 1;
// where broken glass goes: snow = turns into flakes, float = rises and fades, water / cloud = goes under. null = lies on the ground
const LAND = { lake: 'snow', moon: 'float', river: 'water', clouds: 'cloud' }[LEVEL] || null, SNOW = LAND === 'snow', FLOAT = LAND === 'float', UNDER = LAND === 'water' || LAND === 'cloud', SURF = LAND === 'cloud' ? .15 : .01;
const HAS_STAND = WORLD.stand !== false, BEAM = !!WORLD.twist?.beam, LIDS = Math.min(4, WORLD.twist?.lids | 0), LID_R = .995, LID_UP = .065;
const ND = DISC_COUNT, IDS = Array.from({ length: ND }, (_, i) => i);   // Big: ten discs, four designs (tile = d % 4), NLIT of them lit in the shaders
const num = (v) => { const t = String(+v.toFixed(4)); return /\./.test(t) ? t : t + '.'; };
const RX = num(ROOM.x1), RW = num(ROOM.x1 * 2), RH = num(ROOM.ridge), RZ = num(ROOM.z0), ROSE = num(WIN.rose.y), GK = ROOM.ridge / 13;   // far window wall in GLSL
const v3 = (c) => `vec3(${c.map((x) => (+x).toFixed(4)).join(',')})`;
const RINGS = [1, 0.8, 0.6, 0.4, 0.3];                       // lead circles; heart cell inside the last, gold drawn to .2
const DESIGNS = [                                            // cells per band, swirl, ring wave amplitude, waves
  { n: [16, 12, 12, 6], swirl: 0.0, amp: 0.022, wave: 12, sharp: 0 },   // wren: petals
  { n: [14, 14, 10, 8], swirl: 0.55, amp: 0.016, wave: 14, sharp: 0 },  // moth: turning wings
  { n: [18, 12, 9, 6], swirl: -0.9, amp: 0.0, wave: 9, sharp: 0 },      // moon and leaf: slow spiral
  { n: [16, 16, 8, 8], swirl: 0.0, amp: 0.03, wave: 16, sharp: 1 },     // sun and key: rays
];

/* ---------- 2D cutting ---------- */
function curve(D, k, th) {
  let r = RINGS[k];
  if (k > 0 && k < 4 && D.amp) {
    const c = Math.cos(th * D.wave);
    r += D.amp * (D.sharp ? 1 - 2 * Math.acos(clamp(c, -1, 1)) / Math.PI : c) * (k === 3 ? 0.5 : 1);
  }
  return r;
}
function at(D, r, th) { const a = th + D.swirl * (1 - r); return [r * Math.cos(a), r * Math.sin(a)]; }
const area = (p) => { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
function centroid(p) {
  let x = 0, y = 0, s = 0;
  for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], c = a[0] * b[1] - b[0] * a[1]; s += c; x += (a[0] + b[0]) * c; y += (a[1] + b[1]) * c; }
  return [x / (3 * s), y / (3 * s)];
}
// points carry [x, y, cut] where cut = the edge that STARTS here is a fracture (not under lead)
function clipHalf(p, nx, ny, d) {
  const o = [];
  for (let i = 0; i < p.length; i++) {
    const a = p[i], b = p[(i + 1) % p.length], da = a[0] * nx + a[1] * ny - d, db = b[0] * nx + b[1] * ny - d;
    if (da <= 0) o.push(a);
    if ((da <= 0) !== (db <= 0)) { const t = da / (da - db); o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, da <= 0 ? 1 : a[2]]); }
  }
  return o;
}
function tidy(p) {
  const o = [];
  for (const q of p) { const l = o[o.length - 1]; if (l && Math.hypot(l[0] - q[0], l[1] - q[1]) < 0.006) { l[2] = q[2]; continue; } o.push(q.slice()); }
  if (o.length > 3) { const a = o[0], b = o[o.length - 1]; if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.006) o.pop(); }
  return o;
}
function shatterCell(poly, m, rnd) {
  if (m < 2) return [poly];
  let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const p of poly) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
  const inside = (x, y) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  const S = [];
  for (let k = 0; k < m; k++) { let best = null, bd = -1; for (let t = 0; t < 14; t++) { const x = x0 + (x1 - x0) * rnd(), y = y0 + (y1 - y0) * rnd(); if (!inside(x, y)) continue; let d = 9; for (const s of S) d = Math.min(d, Math.hypot(s[0] - x, s[1] - y)); if (d * (0.5 + rnd()) > bd) { bd = d; best = [x, y]; } } if (best) S.push(best); }
  const out = [];
  for (const s of S) { let p = poly; for (const q of S) { if (q === s) continue; const nx = q[0] - s[0], ny = q[1] - s[1]; p = clipHalf(p, nx, ny, (q[0] * q[0] + q[1] * q[1] - s[0] * s[0] - s[1] * s[1]) / 2); if (p.length < 3) break; } p = tidy(p); if (p.length > 2 && area(p) > 0.0008) out.push(p); }
  return out.length ? out : [poly];
}

function cutDisc(di, rnd) {
  const D = DESIGNS[di], cells = [], leads = [], off = rnd() * 0.2;
  const arc = (k, a, b, n) => { const o = []; for (let i = 0; i <= n; i++) { const th = a + (b - a) * i / n; o.push(at(D, curve(D, k, th), th)); } return o; };
  for (let b = 0; b < 4; b++) {
    const n = D.n[b], st = TAU / n, a0 = D.amp ? 0 : off * b;
    const seg = D.amp ? 4 : Math.max(3, Math.ceil(st / 0.17));
    for (let i = 0; i < n; i++) {
      const a = a0 + i * st, c = a + st, outer = arc(b, a, c, seg), inner = arc(b + 1, a, c, Math.max(2, seg - (b > 1 ? 1 : 0))).reverse();
      const poly = [...outer];
      if (D.swirl) { const rm = (curve(D, b, c) + curve(D, b + 1, c)) / 2; poly.push(at(D, rm, c)); }
      poly.push(...inner);
      if (D.swirl) { const rm = (curve(D, b, a) + curve(D, b + 1, a)) / 2; poly.push(at(D, rm, a)); }
      cells.push({ band: b, i, poly: tidy(poly.map((p) => [p[0], p[1], 0])) });
      const r0 = curve(D, b, a), r1 = curve(D, b + 1, a);
      leads.push({ w: 0.0092, pts: (D.swirl ? [0, 0.5, 1] : [0, 1]).map((t) => at(D, r0 + (r1 - r0) * t, a)) });
    }
  }
  cells.push({ band: 4, i: 0, poly: arc(4, 0, TAU, 20).slice(0, -1).map((p) => [p[0], p[1], 0]) });
  const chunks = [0, 8, 7, 4, 3], segs = [0, 48, 48, 24, 18];
  for (let k = 1; k < 5; k++) { const n = chunks[k], s = Math.round(segs[k] / n); for (let i = 0; i < n; i++) { const j = 0.13; leads.push({ w: k === 4 ? 0.0105 : 0.014, pts: arc(k, (i + j) * TAU / n, (i + 1 + j) * TAU / n, s) }); } }
  for (const c of cells) { const A = area(c.poly); c.c = centroid(c.poly); c.frags = shatterCell(c.poly, c.band === 4 ? 9 : clamp(Math.round(A / 0.03 + rnd() * 0.9 - 0.2), 1, 4), rnd); }
  return { cells, leads };
}

/* ---------- painting ---------- */
function paint(cuts, rnd, S = 1024) {          // S = pixels per disc design
  const cv = document.createElement('canvas'); cv.width = cv.height = S * 2;
  const g = cv.getContext('2d'), col = new THREE.Color(), hsl = {};
  const css = (hex, dh, ds, dl) => { col.setHex(hex).getHSL(hsl); return col.setHSL((hsl.h + dh + 1) % 1, clamp(hsl.s + ds, 0, 1), clamp(hsl.l + dl, 0, 1)).getStyle(); };
  const path = (p) => { g.beginPath(); p.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); };
  const INK = 'rgba(34,12,10,.86)';
  for (let d = 0; d < 4; d++) {
    const D = DESIGNS[d];
    g.save(); g.beginPath(); g.rect((d % 2) * S, (1 - (d >> 1)) * S, S, S); g.clip();
    g.translate((d % 2) * S + S / 2, (1 - (d >> 1)) * S + S / 2); g.scale(S * 0.48, -S * 0.48);
    g.fillStyle = css(RING_COLORS[0], 0, 0, 0); g.fillRect(-1.1, -1.1, 2.2, 2.2);
    for (const c of cuts[d].cells) {
      if (c.band === 4) continue;
      const k = c.band, hx = RING_COLORS[k], v = (c.i % 2 ? 0.055 : -0.02) + (rnd() - 0.5) * 0.07, h = (rnd() - 0.5) * 0.035;
      const [cx, cy] = c.c, gr = g.createRadialGradient(cx, cy, 0.01, cx, cy, 0.2);
      gr.addColorStop(0, css(hx, h, 0.12, 0.15 + v)); gr.addColorStop(0.55, css(hx, h, 0.1, 0.05 + v)); gr.addColorStop(1, css(hx, h - 0.02, 0.05, -0.07 + v));
      path(c.poly); g.closePath(); g.fillStyle = gr; g.fill(); g.strokeStyle = gr; g.lineWidth = 0.008; g.stroke();
      g.save(); path(c.poly); g.closePath(); g.clip();
      for (let s = 0, a = rnd() * 3; s < 5; s++) { g.strokeStyle = s % 2 ? 'rgba(255,240,220,.13)' : 'rgba(10,0,40,.13)'; g.lineWidth = 0.008 + rnd() * 0.03; const o = (rnd() - 0.5) * 0.24, X = Math.cos(a), Y = Math.sin(a); g.beginPath(); g.moveTo(cx - X * .3 - Y * o, cy - Y * .3 + X * o); g.quadraticCurveTo(cx + Y * .05, cy - X * .05, cx + X * .3 - Y * o * 1.3, cy + Y * .3 + X * o * 1.3); g.stroke(); }
      g.strokeStyle = 'rgba(20,6,16,.42)'; g.lineWidth = 0.028; path(c.poly); g.closePath(); g.stroke();
      // fired-on ornament, one motif per band
      const a = Math.atan2(cy, cx); g.translate(cx, cy); g.rotate(a); g.strokeStyle = 'rgba(24,8,20,.6)'; g.fillStyle = 'rgba(24,8,20,.5)'; g.lineWidth = 0.007; g.lineCap = 'round';
      if (k === 0) { g.beginPath(); g.moveTo(-.075, 0); g.quadraticCurveTo(0, .07, .075, 0); g.quadraticCurveTo(0, -.07, -.075, 0); g.moveTo(-.075, 0); g.lineTo(.04, 0); for (const s of [-1, 1]) for (const t of [-.035, 0, .03]) { g.moveTo(t - .012, 0); g.lineTo(t + .012, s * .024); } g.stroke(); }
      else if (k === 1) { for (const r of [0.018, 0.045]) { g.beginPath(); g.arc(0, 0, r, 0, TAU); r < .03 ? g.fill() : g.stroke(); } for (const s of [-1, 1]) { g.beginPath(); g.arc(0, s * .085, .011, 0, TAU); g.fill(); } }
      else if (k === 2) { g.beginPath(); for (let j = 0; j <= 10; j++) { const r = j % 2 ? 0.017 : 0.05, t = j * TAU / 10; g.lineTo(r * Math.cos(t), r * Math.sin(t)); } D.sharp ? g.fill() : g.stroke(); }
      else { g.beginPath(); g.moveTo(-.03, 0); g.lineTo(.03, 0); g.stroke(); }
      g.restore();
    }
    // heart: red field, gold sun ground, dark painted motif with scratched lights
    let gr = g.createRadialGradient(0, 0, 0, 0, 0, 0.31);
    gr.addColorStop(0, '#ffe9a8'); gr.addColorStop(0.4, '#ffcf5c'); gr.addColorStop(0.64, '#ffb732'); gr.addColorStop(0.7, '#e2503c'); gr.addColorStop(1, '#b51f3c');
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 0.306, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(60,14,10,.7)'; g.lineWidth = 0.008; g.beginPath(); g.arc(0, 0, 0.207, 0, TAU); g.stroke();
    for (let j = 0; j < 24; j++) { const t = j * TAU / 24; g.beginPath(); g.moveTo(.22 * Math.cos(t), .22 * Math.sin(t)); g.lineTo((j % 2 ? .25 : .278) * Math.cos(t), (j % 2 ? .25 : .278) * Math.sin(t)); g.stroke(); }
    g.fillStyle = g.strokeStyle = INK; g.lineJoin = 'round'; g.lineWidth = 0.009;
    const lite = () => { g.strokeStyle = 'rgba(255,214,120,.95)'; g.lineWidth = 0.0055; };
    if (d === 0) { // wren: round body, cocked tail, on a twig
      g.beginPath(); g.moveTo(.135, .062); g.lineTo(.088, .082); g.bezierCurveTo(.07, .115, .012, .112, -.004, .07); g.bezierCurveTo(-.03, .035, -.06, .025, -.078, .04); g.lineTo(-.125, .15); g.lineTo(-.15, .135); g.lineTo(-.118, .0); g.bezierCurveTo(-.09, -.09, .02, -.105, .062, -.05); g.bezierCurveTo(.09, -.01, .1, .03, .092, .058); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(-.02, -.08); g.lineTo(-.03, -.125); g.moveTo(.02, -.08); g.lineTo(.02, -.125); g.moveTo(-.15, -.13); g.quadraticCurveTo(0, -.11, .15, -.14); g.stroke();
      lite(); g.beginPath(); g.arc(.055, .078, .009, 0, TAU); g.moveTo(.02, .02); g.quadraticCurveTo(-.03, -.03, -.09, -.01); g.moveTo(.03, -.0); g.quadraticCurveTo(-.02, -.055, -.075, -.035); g.moveTo(-.095, .03); g.lineTo(-.137, .135); g.stroke();
    } else if (d === 1) { // moth
      for (const s of [-1, 1]) { g.beginPath(); g.moveTo(0, .04); g.bezierCurveTo(s * .05, .13, s * .15, .14, s * .175, .095); g.bezierCurveTo(s * .17, .03, s * .1, -.01, s * .03, -.01); g.bezierCurveTo(s * .11, -.03, s * .12, -.1, s * .075, -.145); g.bezierCurveTo(s * .04, -.12, s * .01, -.06, 0, -.03); g.closePath(); g.fill(); g.beginPath(); g.moveTo(s * .008, .07); g.quadraticCurveTo(s * .02, .13, s * .06, .165); g.stroke(); }
      lite(); for (const s of [-1, 1]) { g.beginPath(); g.arc(s * .105, .075, .024, 0, TAU); g.moveTo(s * .078, -.07); g.arc(s * .062, -.07, .016, 0, TAU); g.moveTo(s * .02, .045); g.quadraticCurveTo(s * .08, .115, s * .15, .11); g.stroke(); }
      g.fillStyle = 'rgba(255,220,130,.95)'; for (const s of [-1, 1]) { g.beginPath(); g.arc(s * .105, .075, .01, 0, TAU); g.fill(); }
    } else if (d === 2) { // moon holding a leaf
      g.beginPath(); g.arc(-.01, 0, .155, .75, TAU - .75); g.bezierCurveTo(.0, -.11, .0, .11, .103, .106); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(.02, -.09); g.bezierCurveTo(.13, -.05, .14, .05, .075, .12); g.bezierCurveTo(.0, .06, -.01, -.02, .02, -.09); g.fill();
      lite(); g.beginPath(); g.moveTo(.015, -.12); g.quadraticCurveTo(.06, 0, .073, .1); for (const t of [-.05, -.01, .03, .065]) { g.moveTo(.045 + t * .2, t - .01); g.lineTo(.095, t + .025); g.moveTo(.045 + t * .2, t - .01); g.lineTo(.018, t + .025); } g.moveTo(-.12, .05); g.quadraticCurveTo(-.145, 0, -.12, -.05); g.stroke();
    } else { // key with a sun bow
      for (let j = 0; j < 12; j++) { const t = j * TAU / 12, c = Math.cos(t), s = Math.sin(t), r = j % 2 ? .1 : .125; g.beginPath(); g.moveTo(.062 * c - .016 * s, .065 + .062 * s + .016 * c); g.lineTo(r * c, .065 + r * s); g.lineTo(.062 * c + .016 * s, .065 + .062 * s - .016 * c); g.fill(); }
      g.beginPath(); g.arc(0, .065, .056, 0, TAU); g.arc(0, .065, .03, 0, TAU, true); g.fill('evenodd'); g.fillRect(-.012, -.18, .024, .2); g.fillRect(0, -.17, .06, .022); g.fillRect(0, -.125, .042, .02);
      lite(); g.beginPath(); g.moveTo(-.004, 0); g.lineTo(-.004, -.165); g.stroke();
    }
    g.restore();
  }
  const own = new THREE.CanvasTexture(cv); own.colorSpace = THREE.SRGBColorSpace; own.anisotropy = 4;
  const c2 = document.createElement('canvas'); c2.width = c2.height = 1024; const h = c2.getContext('2d'); h.drawImage(cv, 0, 0, 1024, 1024);
  h.globalCompositeOperation = 'destination-out'; h.lineCap = 'round';
  for (let d = 0; d < 4; d++) {
    h.save(); h.translate((d % 2) * 512 + 256, (1 - (d >> 1)) * 512 + 256); h.scale(512 * .48, -512 * .48);
    for (const l of cuts[d].leads) { h.lineWidth = l.w * 2.3; h.beginPath(); l.pts.forEach((p, i) => (i ? h.lineTo(p[0], p[1]) : h.moveTo(p[0], p[1]))); h.stroke(); }
    h.lineWidth = .2; h.beginPath(); h.arc(0, 0, 1.08, 0, TAU); h.stroke(); h.restore();
  }
  const shared = new THREE.CanvasTexture(c2); shared.colorSpace = THREE.SRGBColorSpace;
  return { own, shared };
}
function detailTex() { // rg = ream normal, b = streak, a = bubbles
  const n = 256, h = new Float32Array(n * n), d = new Uint8Array(n * n * 4), rnd = mulberry32(991), bub = new Float32Array(n * n);
  const per = (x, y, f, s) => { const u = x / n * f, v = y / n * f, a = x / n, b = y / n, q = (i, j) => noise2(u + i * f, v + j * f, s); return (q(0, 0) * (1 - a) + q(-1, 0) * a) * (1 - b) + (q(0, -1) * (1 - a) + q(-1, -1) * a) * b; };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) h[y * n + x] = per(x, y, 5, 1) + per(x, y, 13, 2) * .3;
  for (let k = 0; k < 46; k++) { const cx = rnd() * n, cy = rnd() * n, r = 1.3 + rnd() * rnd() * 4, e = 1 + rnd(); for (let y = -8; y <= 8; y++) for (let x = -12; x <= 12; x++) { const q = Math.hypot(x / e, y) / r; if (q < 1.15) { const i = ((cy + y | 0) + n) % n * n + ((cx + x | 0) + n) % n; bub[i] = Math.max(bub[i], 1 - Math.abs(q - .8) / .35); h[i] += .12 * Math.sqrt(Math.max(0, 1 - q * q)); } } }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x, r = y * n + (x + 1) % n, u = ((y + 1) % n) * n + x; d[i * 4] = clamp(128 + (h[r] - h[i]) * 1500, 0, 255); d[i * 4 + 1] = clamp(128 + (h[u] - h[i]) * 1500, 0, 255); d[i * 4 + 2] = per(x, y * .25, 16, 5) * 255; d[i * 4 + 3] = clamp(bub[i], 0, 1) * 255; }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}

/* ---------- geometry ---------- */
class Buf {
  constructor() { this.p = []; this.n = []; this.c = []; this.i = []; this.a = []; this.low = []; this.sh = []; }   // i: seen from above only, low: also needed from below, sh: shadow stand-in
  v(x, y, z, nx, ny, nz, cx, cy, id, tile, e, kind) { const l = Math.hypot(nx, ny, nz) || 1; this.p.push(x, y, z); this.n.push(nx / l, ny / l, nz / l); this.c.push(cx, cy, tile, id); this.a.push(e, kind); return this.p.length / 3 - 1; }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('aC', new THREE.Float32BufferAttribute(this.c, 4)); g.setAttribute('aE', new THREE.Float32BufferAttribute(this.a, 2)); const i = this.i, n = i.length, l = this.low, s = this.sh; g.setIndex(new THREE.Uint32BufferAttribute(i.concat(l, s), 1));
    g.userData.ranges = { main: [0, n + l.length], mirror: [n, l.length], shadow: s.length ? [n + l.length, s.length] : [0, n + l.length] }; return g; }
}
// kinds: 0 top, 1 bevel, 2 ground edge under lead, 3 fracture wall, 4 bottom ; +10 when the face edge is a fracture
function addGlass(B, poly, cc, dome, id, tile, h = HT, bev = 0.02) {
  const n = poly.length, [cx, cy] = cc, E = [];
  for (let i = 0; i < n; i++) { const a = poly[i], b = poly[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; E.push([(b[1] - a[1]) / l, -(b[0] - a[0]) / l, a[2] ? 0 : bev]); }
  const Q = poly.map((p, i) => { // offset-line intersection
    const e = E[(i + n - 1) % n], f = E[i], c1 = e[0] * p[0] + e[1] * p[1] - e[2], c2 = f[0] * p[0] + f[1] * p[1] - f[2], det = e[0] * f[1] - e[1] * f[0];
    if (Math.abs(det) < 0.12) return [p[0] - f[0] * Math.max(e[2], f[2]), p[1] - f[1] * Math.max(e[2], f[2])];
    const x = (c1 * f[1] - c2 * e[1]) / det, y = (e[0] * c2 - f[0] * c1) / det, dx = x - p[0], dy = y - p[1], L = Math.hypot(dx, dy), m = bev * 1.9; return L > m ? [p[0] + dx * m / L, p[1] + dy * m / L] : [x, y];
  });
  const dn = (x, y, s) => [(x - dome[0]) * 1.15, (y - dome[1]) * 1.15, s], w = h * 0.4;
  const V = (x, y, z, nx, ny, nz, e, k) => B.v(x - cx, y - cy, z, nx, ny, nz, cx, cy, id, tile, e, k);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, a = Q[i], b = Q[j], P = poly[i], R = poly[j], cut = poly[i][2] ? 10 : 0, [nx, ny] = E[i];
    const o = dn(cx, cy, 1), s = dn(a[0], a[1], 1), t = dn(b[0], b[1], 1);
    B.i.push(V(cx, cy, h, ...o, 1, cut), V(a[0], a[1], h, ...s, 0, cut), V(b[0], b[1], h, ...t, 0, cut));
    if (cut) {
      const pts = [[a, h], [P, w], [P, -h], [R, -h], [R, w], [b, h]], id0 = pts.map(([q, z]) => V(q[0], q[1], z, nx, ny, 0, z / h, 3));
      for (let k = 1; k < 5; k++) B.low.push(id0[0], id0[k], id0[k + 1]);
    } else {
      const A = V(P[0], P[1], w, nx, ny, 0.75, 0, 1), C = V(R[0], R[1], w, nx, ny, 0.75, 0, 1), F = V(a[0], a[1], h, nx, ny, 0.95, 1, 1), G = V(b[0], b[1], h, nx, ny, 0.95, 1, 1);
      B.i.push(A, C, G, A, G, F);
      const q0 = V(P[0], P[1], w, nx, ny, 0, 1, 2), q1 = V(P[0], P[1], -h, nx, ny, 0, 0, 2), q2 = V(R[0], R[1], -h, nx, ny, 0, 0, 2), q3 = V(R[0], R[1], w, nx, ny, 0, 1, 2);
      B.low.push(q0, q1, q2, q0, q2, q3);
    }
  }
  const b0 = poly.map((p) => V(p[0], p[1], -h, 0, 0, -1, .5, 4)); for (let i = 1; i < n - 1; i++) B.low.push(b0[0], b0[i + 1], b0[i]);
}
// bar swept along a polyline; sec = [[side, up]...] ; kind: 0 lead, 1 brass
function addBar(B, pts, sec, cc, id, tile, kind) {
  const m = sec.length, rows = [], [cx, cy] = cc;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (b[1] - a[1]) / l, ny = -(b[0] - a[0]) / l, r = [];
    for (let k = 0; k < m; k++) { const [s, u] = sec[k], ln = Math.hypot(s * 1.0, u * 0.8) || 1; r.push(B.v(pts[i][0] + nx * s - cx, pts[i][1] + ny * s - cy, u, nx * s / ln, ny * s / ln, u * 0.8 / ln, cx, cy, id, tile, i / (pts.length - 1), kind)); }
    rows.push(r);
  }
  for (let i = 0; i < rows.length - 1; i++) for (let k = 0; k < m; k++) { const a = rows[i][k], b = rows[i][(k + 1) % m], c = rows[i + 1][(k + 1) % m], d = rows[i + 1][k]; (k < 3 ? B.i : B.low).push(a, b, c, a, c, d); }
  for (let i = 0; i < rows.length - 1; i++) { const a = rows[i][0], b = rows[i][3], c = rows[i + 1][3], d = rows[i + 1][0]; B.sh.push(a, b, c, a, c, d); }   // a flat ribbon throws the same shadow
  for (const [r, f] of [[rows[0], 1], [rows[rows.length - 1], 0]]) for (let k = 1; k < m - 1; k++) f ? B.i.push(r[0], r[k + 1], r[k]) : B.i.push(r[0], r[k], r[k + 1]);
}
function addStand(B0, id, tile) { // local z up here is world y (posed with identity quat: x, y up, z)
  const top = AH - 0.13, prof = [[.0, .0], [.17, .0], [.175, .018], [.12, .035], [.05, .055], [.026, .1], [.017, .2], [.014, .42], [.03, .46], [.034, .485], [.016, .52], [.012, .74], [.02, .8], [.036, .84], [.02, .87], [.0, .88]].map(([r, y]) => [r, y / .88 * top]);
  const tri = [], B = { i: tri };
  const R = 10, V = (x, y, z, a, b, c) => B0.v(x, y, z, a, b, c, 0, 0, id, tile, .5, 2);
  let prev = null;
  prof.forEach(([r, y], j) => { const a = prof[Math.max(0, j - 1)], b = prof[Math.min(prof.length - 1, j + 1)], nr = b[1] - a[1], ny = a[0] - b[0], row = []; for (let i = 0; i <= R; i++) { const t = i / R * TAU, c = Math.cos(t), s = Math.sin(t); row.push(V(r * c, y, r * s, nr * c, ny, nr * s)); } if (prev) for (let i = 0; i < R; i++) B.i.push(prev[i], row[i], row[i + 1], prev[i], row[i + 1], prev[i + 1]); prev = row; });
  for (let l = 0; l < 3; l++) { // cup of three leaves, two sided
    const a = l * TAU / 3 + .5, N = 5, rows = [];
    for (let i = 0; i <= N; i++) { const t = i / N, r = .02 + .19 * Math.sin(t * 1.5), y = top - .035 + .115 * t * t, w = .062 * Math.sin(Math.PI * Math.pow(t, .75)) + .002; rows.push([-1, 0, 1].map((s) => { const x = r, z = s * w, yy = y + Math.abs(s) * w * .35; return [x * Math.cos(a) - z * Math.sin(a), yy, x * Math.sin(a) + z * Math.cos(a), -Math.cos(a) * t * .8 - s * -Math.sin(a) * .4, 1, -Math.sin(a) * t * .8 - s * Math.cos(a) * .4]; })); }
    for (const f of [1, -1]) { const id0 = rows.map((r) => r.map((q) => V(q[0], q[1] - (f < 0 ? .004 : 0), q[2], q[3] * f, q[4] * f, q[5] * f))); for (let i = 0; i < N; i++) for (let k = 0; k < 2; k++) { const a0 = id0[i][k], b0 = id0[i][k + 1], c0 = id0[i + 1][k + 1], d0 = id0[i + 1][k]; f > 0 ? B.i.push(a0, b0, c0, a0, c0, d0) : B.i.push(a0, c0, b0, a0, d0, c0); } }
  }
  B0.low.push(...tri); B0.sh.push(...tri);
}

/* ---------- shaders ---------- */
const POSE = /* glsl */`
uniform highp sampler2D uPose;${BEAM ? ` uniform float uLit[${ND}];` : ''}
vec4 poseTex(float id, int k){ int i=int(id+.5); return texelFetch(uPose, ivec2((i%128)*3+k, i/128), 0); }
vec3 qrot(vec4 q, vec3 v){ return v+2.*cross(q.xyz, cross(q.xyz,v)+q.w*v); }
// a flying shard (w = .55) close to the lens (the tail camera flies through the burst) slides off the view axis and shrinks: it never fills the screen
${LAND ? 'float poseMorph(inout vec4 d){ float m=floor(d.w*.5+.01); d.w-=m*2.; return m*.01; }' : ''}   // w = state + 2 * floor(100 * morph)
void nearLens(inout vec4 a, float w){ if(w<.4||w>.9) return; vec3 d=a.xyz-cameraPosition; float l=length(d); if(l>1.35) return;
 vec3 f=-vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]); vec3 s=d-f*dot(d,f)-vec3(0.,.12,0.);
 a.xyz+=s/max(length(s),1e-3)*(1.-smoothstep(.45,1.35,l))*.4; a.w*=1.-.72*(1.-smoothstep(.3,1.25,l)); }
`;
const FALLBACK = /* glsl */`
uniform vec3 uSunDir,uSunCol,uSkyCol,uGndCol,uFogCol; uniform float uFogDen; uniform sampler2D uWinTex;
vec3 skyCol(vec3 d){ float h=clamp(d.y,-1.,1.); return mix(vec3(.9,.42,.24),vec3(.16,.13,.36),smoothstep(-.05,.6,h))*(.5+.5*smoothstep(-.4,.1,h)); }
vec3 sunAt(vec3 p){ float t=(${RZ}-p.z)/uSunDir.z; vec3 h=p+uSunDir*t; vec4 w=texture2D(uWinTex,vec2((h.x+${RX})/${RW},h.y/${RH})); return w.rgb*w.a; }
vec3 glowAt(vec3 p, vec3 n){ return vec3(0.); }
vec3 applyFog(vec3 c, vec3 p, vec3 o){ return mix(uFogCol,c,exp(-uFogDen*distance(p,o))); }
`;

export async function createGlass(ctx) {
  const { scene, bus, U, stage } = ctx, tw = (k, d) => { const v = ctx.tw?.(k); return v == null ? d : v; };
  let A = ctx.api?.atmos; if (!A?.ATMOS_GLSL) { try { A = await import('./atmos.js'); } catch (e) { A = null; } }
  const rnd = mulberry32(40417), cuts = [0, 1, 2, 3].map((i) => cutDisc(i, rnd)), tex = paint(cuts, rnd, (ctx.tier ?? 2) <= 1 ? 512 : 1024), detail = detailTex();
  U.uGlassTex.value = tex.shared;

  /* pieces */
  const P = [], GB = new Buf(), OB = new Buf(), SLIV = 60, NCH = 9;
  const piece = (o) => { o.id = P.length; P.push(o); return o; };
  const cellsOf = IDS.map(() => []);
  const hull = (poly, c) => { const o = [], N = 6; for (let k = 0; k < N; k++) { const a = k * TAU / N + .3, x = Math.cos(a), y = Math.sin(a); let b = null, bd = -9; for (const p of poly) { const d = (p[0] - c[0]) * x + (p[1] - c[1]) * y; if (d > bd) { bd = d; b = p; } } o.push(b[0] - c[0], b[1] - c[1]); } return o; };
  const radOf = (h) => { let r = 0; for (let i = 0; i < h.length; i += 2) r = Math.max(r, Math.hypot(h[i], h[i + 1])); return r; };
  for (let d = 0; d < ND; d++) {
    for (const c of cuts[d % 4].cells) {
      const cell = { d, kind: CELL, c: c.c, hull: hull(c.poly, c.c), fr: [], band: c.band }; cellsOf[d].push(cell);
      for (const f of c.frags) { const fc = centroid(f), p = piece({ d, kind: GLASS, c: fc, hull: hull(f, fc), h: HT, cell }); cell.fr.push(p); addGlass(GB, f, fc, c.c, p.id, d); }
    }
    for (let i = 0; i < SLIV; i++) {
      const a = rnd() * TAU, r = Math.sqrt(rnd()) * .93, c = [r * Math.cos(a), r * Math.sin(a)], L = .022 + .06 * rnd() * rnd(), w = L * (.18 + .4 * rnd()), t = rnd() * TAU, X = Math.cos(t), Y = Math.sin(t);
      let q = [[-L * .5, -w * .4], [L * .7, -w * .1], [-L * .2, w * .6]].map(([x, y]) => [c[0] + x * X - y * Y, c[1] + x * Y + y * X, 1]); const cc = centroid(q);
      const p = piece({ d, kind: SLIVER, c: cc, hull: hull(q, cc), h: HT * .55, n: i }); addGlass(GB, q, cc, cc, p.id, d, HT * .55);
    }
  }
  for (let d = 0; d < ND; d++) {
    for (const l of cuts[d % 4].leads) {
      const m = l.pts.length, c = m % 2 ? l.pts[m >> 1].slice() : [(l.pts[m / 2 - 1][0] + l.pts[m / 2][0]) / 2, (l.pts[m / 2 - 1][1] + l.pts[m / 2][1]) / 2], w = l.w, h = .017;
      const p = piece({ d, kind: LEAD, c, hull: hull(l.pts, c), h: h }); addBar(OB, l.pts, [[w, 0], [w * .55, h], [-w * .55, h], [-w, 0], [-w * .5, -h], [w * .5, -h]], c, p.id, d, 0);
    }
    for (let i = 0; i < NCH; i++) {
      const pts = [], n = 6; for (let k = 0; k <= n; k++) { const a = (i + k / n) * TAU / NCH; pts.push([1.018 * Math.cos(a), 1.018 * Math.sin(a)]); }
      const c = pts[3].slice(), p = piece({ d, kind: RIM, c, hull: hull(pts, c), h: .022 }); addBar(OB, pts, [[.022, .004], [.01, .025], [-.012, .026], [-.026, .009], [-.022, -.016], [.014, -.019]], c, p.id, d, 1);
    }
  }
  const stands = IDS.map((d) => { const p = piece({ d, kind: STAND, c: [0, 0], hull: [0, 0], h: 0 }); if (HAS_STAND) addStand(OB, p.id, d); return p; });
  // black lids (forge): a small pool, each one is lent to a covered disc
  const LB = new Buf(), lids = [];
  for (let k = 0; k < LIDS; k++) {
    const ring = []; for (let i = 0; i < 24; i++) ring.push([LID_R * Math.cos(i * TAU / 24), LID_R * Math.sin(i * TAU / 24), 0]);
    lids.push({ d: -1, on: false, ids: shatterCell(ring, 20, rnd).map((f) => { const c = centroid(f), p = piece({ d: 0, kind: LID, c, hull: hull(f, c), h: .016 }); addGlass(LB, f, c, [c[0] * .6, c[1] * .6], p.id, k, .016, .012); return p.id; }) });
  }
  const NP = P.length; for (const cs of cellsOf) for (const c of cs) { c.id = P.length; c.h = HT; P.push(c); }
  const N = P.length;

  /* state */
  const F = () => new Float32Array(N), px = F(), py = F(), pz = F(), vx = F(), vy = F(), vz = F(), qx = F(), qy = F(), qz = F(), qw = F().fill(1), wx = F(), wy = F(), wz = F();
  const mode = new Uint8Array(N), kind = new Uint8Array(N), dsc = new Uint8Array(N), rad = F(), hh = F(), cx = F(), cy = F(), scl = F().fill(1), heat = F(), glint = F(), bend = F(), bendT = F(), timer = F(), age = F(), parent = new Int32Array(N).fill(-1), layer = new Uint8Array(N), gcell = new Int32Array(N).fill(-1), HV = new Float32Array(N * 12);
  const sx = F(), sy = F(), sz = F(), s0x = F(), s0y = F(), s0z = F(), s0w = F(), t0 = F(), t1 = F(), rnA = F(), rnB = F(), s0b = F(), crk = F(), mor = F(), s0k = F(), s0m = F();
  for (const p of P) { const i = p.id; kind[i] = p.kind; dsc[i] = p.d; cx[i] = p.c[0]; cy[i] = p.c[1]; hh[i] = p.h; rad[i] = Math.max(.012, radOf(p.hull)); for (let k = 0; k < 12; k++) HV[i * 12 + k] = p.hull[k % p.hull.length]; rnA[i] = rnd(); rnB[i] = rnd(); if (p.kind === SLIVER || p.kind === CELL || p.kind === LID) mode[i] = HIDE; }
  const rows = Math.ceil(NP / 128), data = new Float32Array(128 * 3 * rows * 4), pose = new THREE.DataTexture(data, 384, rows, THREE.RGBAFormat, THREE.FloatType);
  const uPose = { value: pose }, uWake = { value: BIG ? new Float32Array(ND) : new THREE.Vector4() }, uHitL = { value: IDS.map(() => new THREE.Vector4(0, 0, -1, 0)) }, uDesign = { value: tex.own }, uDetail = { value: detail }, uR = { value: DISC_R }, uBull = { value: 0 }, uLit = { value: IDS.map(() => 1) };
  const put1 = (u, d, v) => { if (BIG) u.value[d] = v; else u.value.setComponent(d, v); };
  const G = IDS.map((i) => ({ x: 0, z: 0, state: 'up', t: 9, light: 1, bob: i * 1.7, Q: new THREE.Quaternion(), X: new THREE.Vector3(), Y: new THREE.Vector3(), N: new THREE.Vector3(), C: new THREE.Vector3(), near: 0, heatT: 0, vx: 0, vz: 0, lit: 1, lid: 0, dip: 0 }));
  let R = DISC_R, tier = ctx.tier ?? 2, regT = -1, regDur = 2.2, regK = 1, pull = 0, pullV = 0, breaks = 0, lands = 0, blocks = stage?.blocks || [];
  const DR = IDS.map(() => DISC_R);   // each disc's own radius: d.r, else the stage's R
  const GW = YARD.w + 4, GZ = YARD.z0 - 1.5, GL = YARD.h + 4, NG = Math.round(GW * 96 / 14), NZ = Math.round(GL * 176 / 26), grid = new Uint8Array(NG * NZ), cellAt = (x, z) => { const a = Math.floor((x + GW / 2) / GW * NG), b = Math.floor((z - GZ) / GL * NZ); return a < 0 || b < 0 || a >= NG || b >= NZ ? -1 : b * NG + a; };
  const unGrid = (i) => { if (gcell[i] >= 0) { if (grid[gcell[i]]) grid[gcell[i]]--; gcell[i] = -1; } };
  const stats = { ms: 0, msMax: 0, awake: 0, pieces: NP, bodies: N };

  /* materials */
  const have = A?.ATMOS_GLSL || FALLBACK, decl = (type, n, arr = '') => (new RegExp('uniform[^;]*\\b' + n + '\\b').test(have) ? '' : `uniform ${type} ${n}${arr};\n`);
  const uni = { ...(A?.atmosUniforms ? A.atmosUniforms(ctx) : {}), uTime: U.uTime, uSunDir: U.uSunDir, uSunCol: U.uSunCol, uSkyCol: U.uSkyCol, uGndCol: U.uGndCol, uFogCol: U.uFogCol, uFogDen: U.uFogDen, uWinTex: U.uWinTex, uPose, uWake, uHitL, uDesign, uDetail, uR, uBull, uLit };
  const gmat = new THREE.ShaderMaterial({
    uniforms: uni, transparent: true, depthWrite: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
    vertexShader: /* glsl */`precision highp float; attribute vec4 aC; attribute vec2 aE; ${POSE}
varying vec3 vW,vN,vL; varying float vE; flat varying vec3 vX,vY; flat varying vec4 vD; flat varying float vK,vT;${LAND ? ' flat varying float vM; varying vec2 vP;' : ''}
void main(){ vec4 a=poseTex(aC.w,0), q=poseTex(aC.w,1); vD=poseTex(aC.w,2);${LAND ? ' vM=poseMorph(vD); vP=vec2(0.);' : ''} nearLens(a,vD.w); vK=aE.y; vE=aE.x; vT=aC.z;
 vec3 p=position; vL=vec3(p.xy+aC.xy,p.z);
 float hide=(vK==3.&&vD.y<.5)?0.:1.;            // fracture walls stay folded until the piece is loose
 vX=qrot(q,vec3(1,0,0)); vY=qrot(q,vec3(0,1,0)); vN=qrot(q,normal);
 vW=a.xyz+qrot(q,p*a.w*hide);${SNOW ? `
 if(vM>.01){ // a flake: faces the lens in the air, lies flat on the ice, only its soft face is left
  float s=smoothstep(.2,.7,vM); vec3 cr=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]);
  vec3 nn=normalize(mix(vec3(0.,1.,0.),normalize(cameraPosition-a.xyz),smoothstep(.03,.5,a.y))), X=normalize(cr-nn*dot(cr,nn)), Y=cross(nn,X); vec2 u2=(vK==0.||vK==10.)&&vE<.5?normalize(p.xy+1e-5)*2.:vec2(0.); vP=u2; vec2 r2=u2*(.05+.035*fract(aC.w*.618));
  vW=mix(vW,a.xyz+(X*r2.x+Y*r2.y)*a.w,s); vN=normalize(mix(vN,nn,s)+vec3(0.,1e-3,0.)); }` : ''} gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); if(a.w<1e-4) gl_Position=vec4(2,2,2,1); }`,
    fragmentShader: /* glsl */`precision highp float; ${have}
${decl('float', 'uTime')}${decl('vec3', 'uSunDir')}${decl('vec3', 'uSunCol')}${decl('vec3', 'uGndCol')}${decl('sampler2D', 'uWinTex')}${decl('vec3', 'uSkyCol')}uniform sampler2D uDesign,uDetail; ${BIG ? `uniform float uWake[${ND}]; uniform vec4 uHitL[${ND}];` : 'uniform vec4 uWake,uHitL[4];'} uniform float uBull;${BEAM ? ` uniform float uLit[${ND}];` : ''}${LAND ? ' flat varying float vM; varying vec2 vP;' : ''}
varying vec3 vW,vN,vL; varying float vE; flat varying vec3 vX,vY; flat varying vec4 vD; flat varying float vK,vT;
float h11(float p){ return fract(sin(p*127.1)*43758.5453); }
// what a ray sees: the lit far wall, the dim hall, or the wet floor mirroring both
vec3 winEnv(vec3 p, vec3 d){ float k=1.;
 if(d.y<0.){ float tf=-p.y/min(d.y,-1e-3); if(d.z>-.02||tf<(${RZ}-p.z)/d.z){ p+=d*tf; d.y=-d.y; ${NEW_WORLD ? `return ${v3(WORLD.refl)};` : OUTDOOR ? 'return vec3(.10,.17,.05);' : 'k=.42;'} } }
 vec3 s=${NEW_WORLD && /vec3 skySoft\(/.test(have) ? 'skySoft' : 'skyCol'}(d)*.55;
 if(d.z<-.02){ vec2 h=p.xy+d.xy*((${RZ}-p.z)/d.z); if(abs(h.x)<${RX}&&h.y<${RH}&&h.y>0.){ vec4 w=texture2D(uWinTex,vec2((h.x+${RX})/${RW},h.y/${RH}));
  vec3 g=mix(vec3(3.4,1.55,.62),vec3(1.1,.62,1.15),smoothstep(${num(GK)},${num(10 * GK)},h.y)); s=mix(s*.3,w.rgb*g,w.a${OUTDOOR ? '*step(.02,1.-min(w.r,min(w.g,w.b)))' : ''}); } }
 s+=uSunCol*pow(max(dot(d,uSunDir),0.),220.)*1.6; return s*k; }
void main(){
 vec2 l=vL.xy; int ti=int(vT+.5); vec2 tuv=(vec2(mod(vT,2.),${BIG ? 'mod(floor(vT*.5+.01),2.)' : 'floor(vT*.5+.01)'})+.5+l*.48)*.5;
 vec3 T=texture2D(uDesign,tuv).rgb; T=T*.8+T*T*mix(.3,.42,step(.5,vD.y));
 vec4 dt=texture2D(uDetail,l*1.35+vT*.37); vec2 rp=(dt.rg-.5)*2.;
 vec3 Vv=normalize(cameraPosition-vW), n0=normalize(vN), n=n0;
 bool wall=vK==3.; float loose=step(.5,vD.y);
 if(wall){ float c=sin(vE*9.+l.x*90.+sin(l.y*140.)*1.5); n=normalize(n0+cross(vX,vY)*c*.35+vX*rp.x*.5+vY*rp.y*.5); }   // conchoidal ridges
 else n=normalize(n0+(vX*rp.x+vY*rp.y)*.22);
 float nv=abs(dot(n,Vv)); vec3 nf=dot(n,Vv)<0.?-n:n;
 vec3 r=reflect(-Vv,nf), tr=normalize(-Vv-nf*.22+(vX*rp.x+vY*rp.y)*.12);
 vec3 er=winEnv(vW,r), et=winEnv(vW,tr), sun=sunAt(vW+uSunDir*.12)*uSunCol;
 float ns=abs(dot(n,uSunDir)), fw=max(dot(-Vv,uSunDir),0.); fw*=fw*fw;
 float wake=uWake[ti]; float lamp=vD.w;                                  // lamp = the disc's own enchanted light
 float shim=.5+.5*sin(uTime*.9+l.x*3.+sin(l.y*4.+uTime*.6)*2.+vT*2.);
 float path=1./clamp(nv,.5,1.); vec3 Tt=pow(max(T,vec3(.002)),vec3(mix(1.,1.45,path-1.)));
 vec3 light=et*.95+sun*(.10+.26*ns+1.1*fw)+lamp*(1.+.18*shim+wake*(.55+.5*shim));
 vec3 c=Tt*light*(.86+.3*dt.b)+T*glowAt(vW,nf)*.7;
 float F=.045+.955*pow(1.-nv,5.);
 if(vK==1.){ F=min(1.,F+.10); c*=1.18; }
 vec3 hv=normalize(Vv+uSunDir); float sp=pow(max(dot(nf,hv),0.),420.)*26.+pow(max(dot(nf,hv),0.),70.)*.16;
 vec3 spec=er*F*${OUTDOOR ? 'mix(.30+T*.55,vec3(1.5),loose)' : 'mix(1.15,1.8,loose)'}+sun*sp;
 // tumbling flash: when the flat face mirrors the rose window toward the lens
 float fl=pow(max(dot(r,normalize(vec3(0.,${ROSE},${RZ})-vW)),0.),90.); spec+=mix(vec3(1.),T,.35)*vec3(2.6,1.7,1.)*fl*loose*step(.4,vD.w)*1.5;
 spec=mix(min(spec,vec3(1.1)+T*.6),spec,loose); spec=spec/(1.+dot(spec,vec3(.05)));
 spec*=mix(vec3(1.),.22+T*1.2,loose*.65);                                 // loose shards flash in their own colour, not white
 if(wall){ c=mix(pow(T,vec3(.75)),vec3(.6,.9,.8),.07)*(light*1.05+er*.3); spec*=1.2; }
 c+=dt.a*T*light*.35*(1.-step(1.5,vK));
 // cracks: a spider of spokes and rungs running out from the hit
 vec4 hl=uHitL[ti]; float cr=0.; 
 if(hl.z>0.&&vK!=3.){ vec2 q=l-hl.xy; float rr=length(q)+1e-4, an=atan(q.y,q.x)/6.2831853+.5; float NS=23.; float wk=rr*9.+hl.w; float wob=(mix(h11(floor(wk)),h11(floor(wk)+1.),fract(wk))-.5)*.05;
  float u=(an+wob*.35/(rr+.25))*NS, id=floor(u), f=abs(fract(u)-.5); float ds=(.5-f)*6.28*rr/NS; float aa=min(fwidth(rr)*.6+.0015,.012); float keep=step(h11(id+hl.w)*.45,1.15-rr);
  cr=(1.-smoothstep(aa*.5,aa*1.6,ds))*keep; float g=rr*7.+h11(id*3.1+hl.w)*1.; float dr=abs(fract(g)-.5); cr=max(cr,(1.-smoothstep(aa*.5,aa*1.8,(.5-dr)/7.))*step(h11(floor(g)*7.7+id),.62)*smoothstep(1.1,.2,rr));
  float ahead=step(rr,hl.z), hot=exp(-max(hl.z-rr,0.)*5.); vec3 cc=mix(vec3(1.,.93,.8),T,.25); float held=step(.2,vD.y); c*=1.+cr*ahead*held*.45; c+=cc*cr*ahead*(.5*(1.-held)*(lamp+dot(light,vec3(.2)))+2.*hot*max(vD.z,lamp)); 
  float impact=exp(-rr*rr*90.); c=mix(c,vec3(1.,.95,.88)*(light*.35+.2)*(.4+T),impact*ahead*.4*(.5+dt.b)); }
 // seams: fresh fracture edge, and the knitting glow of a regrown one
 float ed=1.-smoothstep(0.,.16,vE); if(vK==0.||vK==10.){ if(vK==10.) c+=mix(T,vec3(1.),.25)*ed*loose*(.18+.25*light); c+=vec3(1.5,.75,.28)*vD.x*(ed*2.6+.22)+T*vD.x*.9; } else if(vK<3.5) c+=vec3(1.6,.8,.3)*vD.x*1.3;
 c+=mix(T,vec3(1.),.1)*vD.z*loose*.3;
 // score stages: the bullseye zone is a gold centre with a bright edge, readable on the smallest disc
 float bz=0.; if(uBull>0.&&!wall){ float rr=length(l), aw=fwidth(rr)*.7+.004; bz=1.-smoothstep(uBull-aw,uBull+aw,rr); float lit=.35+.65*clamp(vD.w,0.,1.);
  c=mix(c,vec3(1.55,.8,.05)*(.8+.4*dt.b)*lit,bz*.66); c+=vec3(.9,.66,.18)*lit*(1.-smoothstep(.012,.012+2.*aw,abs(rr-uBull-.012)))*(1.-loose); }
 c+=spec*(1.-bz*.6); float al=mix(.92,.8,loose); if(wall) al=.9; al=min(1.,al+F*.4);
 c=applyFog(c,vW,cameraPosition); c=min(c,vec3(24.)); if(!(c.r+c.g+c.b<1e4)) c=vec3(0.);
 ${SNOW ? `if(vM>.01){ float s=smoothstep(.15,.7,vM); vec3 w=vec3(.93,.98,1.04)*(dot(uSkyCol*.75+uSunCol*.24,vec3(.3,.5,.2))+.12); w=applyFog(w,vW,cameraPosition); float sa=(vK==0.||vK==10.)?smoothstep(1.,.25,length(vP))*.88:0.; al=mix(al,sa,s); c=mix(c*mix(al,1.,.35),w*al,s); if(al<.03) discard; gl_FragColor=vec4(c,al); return; }` : ''}${UNDER ? `float up=1.-vM; if(up<.02) discard; c=mix(${LAND === 'cloud' ? 'uSkyCol*.6+uSunCol*.14' : v3(WORLD.refl)},c,up); c*=up; al*=up;` : ''}${BEAM ? 'float lit=vD.w>.9?uLit[ti]:1.; if(lit<.015) discard; c*=lit; al*=lit;' : ''}
 gl_FragColor=vec4(c*mix(al,1.,.35),al); }`,
  });
  const omat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .42, metalness: .85 });
  A?.atmos?.(omat, { sun: true });
  const patch = (m, lit) => {
    const old = m.onBeforeCompile, key = m.customProgramCacheKey?.bind(m);
    m.onBeforeCompile = (s, r) => {
      old?.call(m, s, r); s.uniforms.uPose = uPose; if (BEAM) s.uniforms.uLit = uLit;
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 aC; attribute vec2 aE; varying vec4 vGl; varying vec3 vGp; varying vec2 vMo; ${POSE}`)
        .replace('#include <beginnormal_vertex>', 'vec4 gq=poseTex(aC.w,1),gd=poseTex(aC.w,2); vec3 objectNormal=qrot(gq,normalize(normal-vec3(2.*gd.y*position.xy,0.)*step(aE.y,1.5)));')
        .replace('#include <begin_vertex>', `vec4 ga=poseTex(aC.w,0); ${lit ? '' : 'vec4 gq=poseTex(aC.w,1),gd=poseTex(aC.w,2);'} vMo=vec2(0.,1.); ${LAND ? 'vMo.x=poseMorph(gd); ' : ''}${BEAM ? 'if(gd.w>.9||aE.y>1.5) vMo.y=uLit[int(aC.z+.5)]; ' : ''}${lit ? 'nearLens(ga,gd.w); ' : BEAM ? 'if(vMo.y<.5) ga.w=0.; ' : ''}vec3 gp=position; if(aE.y>1.5) gp.xz*=1.+gd.y*smoothstep(${(.82 * (AH - .13)).toFixed(3)},${(.93 * (AH - .13)).toFixed(3)},gp.y); if(aE.y<1.5) gp.z+=gd.y*dot(gp.xy,gp.xy)+gd.y*.8*gp.x*gp.y; vec3 transformed=ga.xyz+qrot(gq,gp*ga.w); vGl=vec4(gd.x,aE.y,gd.z,gd.w); vGp=position+vec3(aC.xy,aC.w);`);
      if (lit) s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vGl; varying vec3 vGp; varying vec2 vMo;')
        .replace('#include <color_fragment>', `#include <color_fragment>
 float gn=.5+.5*sin(vGp.x*71.+sin(vGp.y*53.)*2.+vGp.z*3.); if(vGl.y<.5) diffuseColor.rgb=mix(vec3(.018,.02,.032),vec3(.03,.033,.05),gn); else diffuseColor.rgb=mix(vec3(.44,.23,.07),vec3(.62,.35,.115),gn);${SNOW ? ' diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.72,.86,.95),vMo.x*(.55+.45*gn));' : ''}${LAND === 'cloud' ? ' diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.9),vMo.x);' : ''}${BEAM ? ' if(vMo.y<.98&&fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))>=(vMo.y-.07)/.91) discard;' : ''}`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(vGl.y<.5 ? .66 : .36+.14*gn, .95, vMo.x);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = (vGl.y<.5 ? .25 : .9)*(1.-vMo.x*.9);')
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
 float gh=vGl.x; totalEmissiveRadiance+=vec3(2.6,.95,.22)*gh*gh+vec3(.7,.12,.02)*gh; if(vGl.y>.5) totalEmissiveRadiance+=vec3(.8,.36,.09)*max(vGl.w-.55,0.)*.8; totalEmissiveRadiance+=vec3(1.,.62,.3)*vGl.z*vGl.z*.12;`);
    };
    m.customProgramCacheKey = () => 'glassP' + (lit ? 1 : 0) + (key ? key() : '');
  };
  patch(omat, true);
  const dmat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); patch(dmat, false);
  const glass = new THREE.Mesh(GB.geo(), gmat), metal = new THREE.Mesh(OB.geo(), omat); omat.shadowSide = THREE.DoubleSide; for (const m of [glass, metal]) A?.passRanges?.(m, m.geometry.userData.ranges); metal.customDepthMaterial = dmat; metal.castShadow = true; metal.receiveShadow = true; glass.renderOrder = 5;
  // coloured light that loose shards throw on the wet floor: slides in to meet each shard as it lands
  const cq = { p: [], c: [], i: [] }; for (const p of P) if (p.kind === GLASS) { const b = cq.p.length / 3; for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { cq.p.push(x, y, rad[p.id]); cq.c.push(p.c[0], p.c[1], p.d, p.id); } cq.i.push(b, b + 2, b + 1, b, b + 3, b + 2); }
  const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.Float32BufferAttribute(cq.p, 3)); cg.setAttribute('aC', new THREE.Float32BufferAttribute(cq.c, 4)); cg.setIndex(cq.i);
  const uCau = { value: 1 }, uVeil = { value: BIG ? new Float32Array(ND).fill(1) : new THREE.Vector4(1, 1, 1, 1) };                                      // rising shards still hang in a stack: their light must not pile up to a false target
  const caus = new THREE.Mesh(cg, new THREE.ShaderMaterial({ uniforms: { ...uni, uCau, uVeil }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */`precision highp float; attribute vec4 aC; ${POSE} uniform vec3 uSunDir; ${BIG ? `uniform float uVeil[${ND}];` : 'uniform vec4 uVeil;'} varying vec2 vQ; varying vec4 vC; varying vec3 vW; flat varying vec2 vU;
void main(){ vec4 a=poseTex(aC.w,0), q=poseTex(aC.w,1), d=poseTex(aC.w,2); vec3 n=qrot(q,vec3(0,0,1)); float y=max(a.y,0.);
 vec2 dir=-uSunDir.xz/uSunDir.y; vec2 c=a.xz+dir*(y+.035); float s=position.z*a.w*(1.15+y*.55); vec2 ax=normalize(dir), sd=vec2(-ax.y,ax.x);
 float face=abs(dot(n,uSunDir)); vW=vec3(c+sd*position.x*s+ax*position.y*s*(1.25+.9*face),.014).xzy; vQ=position.xy; 
 ${LAND ? 'float mo=poseMorph(d); ' : ''}float on=step(.5,d.y)*step(.01,a.w)${LAND ? '*max(0.,1.-mo*1.6)*step(0.,a.y)' : ''}; vC=vec4(0,0,0,on*uVeil[int(aC.z+.5)]*(.25+face)/(1.+y*y*1.6)); vU=(vec2(mod(aC.z,2.),${BIG ? 'mod(floor(aC.z*.5+.01),2.)' : 'floor(aC.z*.5+.01)'})+.5+aC.xy*.48)*.5;
 gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); if(on<.5) gl_Position=vec4(2,2,2,1); }`,
    fragmentShader: /* glsl */`precision highp float; ${have} ${decl('vec3', 'uSunCol')} uniform sampler2D uDesign; varying vec2 vQ; varying vec4 vC; varying vec3 vW; flat varying vec2 vU;
uniform float uCau; void main(){ float r=length(vQ); float f=smoothstep(1.,.1,r); f=f*f*(.75+.5*smoothstep(.75,.5,r)); vec3 T=textureLod(uDesign,vU,3.).rgb; vec3 L=sunAt(vW)*uSunCol*.17+vec3(.16,.13,.15); gl_FragColor=vec4(T*L*f*vC.a*uCau*1.7,1.); }` }));
  caus.renderOrder = 4;
  // obsidian lid: black mirror face, red heat in the fracture lines, hot walls when it is torn apart
  const lid = LIDS ? new THREE.Mesh(LB.geo(), new THREE.ShaderMaterial({ uniforms: uni,
    vertexShader: /* glsl */`precision highp float; attribute vec4 aC; attribute vec2 aE; ${POSE} varying vec3 vW,vN,vL; varying float vE; flat varying vec4 vD; flat varying float vK;
void main(){ vec4 a=poseTex(aC.w,0), q=poseTex(aC.w,1); vD=poseTex(aC.w,2); nearLens(a,vD.w); vK=aE.y; vE=aE.x; vL=vec3(position.xy+aC.xy,position.z); vN=qrot(q,normal);
 vW=a.xyz+qrot(q,position*a.w); gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); if(a.w<1e-4) gl_Position=vec4(2,2,2,1); }`,
    fragmentShader: /* glsl */`precision highp float; ${have} ${decl('float', 'uTime')}${decl('vec3', 'uSunDir')}${decl('vec3', 'uSunCol')}uniform sampler2D uDetail; varying vec3 vW,vN,vL; varying float vE; flat varying vec4 vD; flat varying float vK;
void main(){ vec3 V=normalize(cameraPosition-vW), n=normalize(vN); vec4 dt=texture2D(uDetail,vL.xy*.9); n=normalize(n+vec3(dt.r-.5,0.,dt.g-.5)*.5); if(dot(n,V)<0.) n=-n; float nv=max(dot(n,V),0.), loose=step(vD.w,.9), k=mod(vK,10.);
 vec3 r=reflect(-V,n), sky=r.y>0.?skyCol(r):${v3(WORLD.refl || [0, 0, 0])}; float F=.05+.95*pow(1.-nv,5.);
 vec3 c=vec3(.012,.010,.014)*(sunAt(vW)*uSunCol*max(dot(n,uSunDir),0.)+.6)+min(sky,vec3(1.6))*F*.8+uSunCol*pow(max(dot(n,normalize(V+uSunDir)),0.),160.)*1.1+glowAt(vW,n)*.05;
 float beat=.78+.22*sin(uTime*2.1+vL.x*3.+vL.y*2.), crack=vK>9.5&&k<.5?exp(-vE*vE*260.)+.22*exp(-vE*9.):0.;
 float vein=1.-smoothstep(.0,.035,abs(dt.b-.5)); crack+=vein*.10*smoothstep(.75,.1,vE)*step(k,.5);
 float lr=length(vL.xy), iron=smoothstep(.90,.915,lr)*step(k,1.5); crack=mix(crack,0.,iron); crack+=(1.-smoothstep(.006,.016,abs(lr-.90)))*step(k,.5)*1.1; c=mix(c,vec3(.035,.028,.028)*(.5+dt.b+max(dot(n,uSunDir),0.)*1.2),iron);   // dark iron band, one red-hot line inside it
 float hot=mix(beat,.12+vD.x*1.5,loose); c+=vec3(3.4,.42,.05)*crack*hot; if(k==3.) c+=vec3(2.6,.42,.06)*(hot*.7);
 if(k==1.) c+=vec3(.10,.025,.012)*(1.-loose);                                 // thin warm lip: the black disc keeps an edge on black rock
 c+=vec3(1.,.5,.25)*vD.z*loose*.12; c=applyFog(c,vW,cameraPosition); gl_FragColor=vec4(min(c,vec3(12.)),1.); }` })) : null;
  if (lid) { lid.renderOrder = 6; lid.layers.enable(1); A?.passRanges?.(lid, lid.geometry.userData.ranges); }
  for (const m of lid ? [glass, metal, caus, lid] : [glass, metal, caus]) { m.frustumCulled = false; m.matrixAutoUpdate = false; scene.add(m); } glass.layers.enable(1); metal.layers.enable(1);

  /* poses */
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _e = new THREE.Vector3(), LP = { x: 0, y: 0, z: 0 };
  // plants over a disc hold back most of the light it throws, so the floor does not show where it hides
  const veil = (d) => { const v = ctx.api.cover?.amount?.(d); return v > 0 ? Math.min(1, v) : 0; };
  const LU = BIG ? [0, 1, 2].map(() => IDS.map(() => new THREE.Vector4())) : [U.uDisc.value, U.uDiscX.value, U.uDiscY.value];   // Big: all ten, slots() copies the lit ones
  const lit = ctx.lit?.length === NLIT ? ctx.lit : (ctx.lit = new Int8Array(NLIT)), slotK = new Float32Array(NLIT).fill(1), far = new Float32Array(ND), want = IDS.slice(); for (let j = 0; j < NLIT; j++) lit[j] = j;
  /* Big: the NLIT discs nearest to the action (arrow, else 8 m up the aim line, else the look point) own the shader slots */
  function slots(dt) {
    const a = ctx.aim, ar = U.uArrow.value, f = ctx.focus; let x = f?.x || 0, z = f?.z || 0;
    if (ctx.flight) { x = ar.x; z = ar.z; } else if (a && Number.isFinite(a.angle)) { x = BOW.x + 8 * Math.cos(a.angle); z = BOW.z + 8 * Math.sin(a.angle); }
    const dead = (g) => g.state === 'none' || (g.state === 'down' && g.t > .12);
    for (const d of IDS) far[d] = Math.hypot(G[d].x - x, G[d].z - z) - (lit.includes(d) ? 1 : 0) + (dead(G[d]) ? 1e4 : 0);
    want.sort((p, q) => far[p] - far[q] || p - q);
    for (let j = 0; j < NLIT; j++) {
      let g = G[lit[j]];
      if (want.indexOf(lit[j]) < NLIT) slotK[j] = Math.min(1, slotK[j] + dt / .3);
      else if (dead(g) || g.light < .02 || dt <= 0 || (slotK[j] -= dt / .12) <= 0) { for (let k = 0; k < NLIT; k++) if (!lit.includes(want[k])) { lit[j] = want[k]; break; } g = G[lit[j]]; slotK[j] = g.light < .02 || dt <= 0 ? 1 : 0; }
      const d = lit[j]; U.uDisc.value[j].copy(LU[0][d]); U.uDiscX.value[j].copy(LU[1][d]); const y = U.uDiscY.value[j].copy(LU[2][d]); y.w *= smooth(0, 1, slotK[j]);
    }
  }
  /* Big: index buffers hold only what can be seen. Whole disc: no fracture walls, no slivers; far from the lens also no leads, no underside */
  const lod = BIG ? lodSets() : null;
  function lodSets() {
    const cut = (mesh, B, part) => { // part(kind of piece, list 0 seen from above | 1 low | 2 shadow, vertex kind) -> lowest level that draws it
      const sets = IDS.map(() => [0, 1].map(() => [[], [], []])), all = mesh.geometry.index, ix = [B.i, B.low, B.sh];
      ix.forEach((L, l) => { for (let t = 0; t < L.length; t += 3) { const id = B.c[L[t] * 4 + 3], v = part(kind[id], l, B.a[L[t] * 2 + 1]); sets[dsc[id]][l === 2 ? 1 : 0][v].push(L[t], L[t + 1], L[t + 2]); } });
      all.setUsage(THREE.DynamicDrawUsage); return { index: all, r: mesh.geometry.userData.ranges, sets: sets.map((s) => s.map((q) => q.map((e) => new Uint32Array(e)))) };
    };
    return { level: new Int8Array(ND).fill(-2), parts: [cut(glass, GB, (k, l, v) => (k === SLIVER || v === 3 ? 2 : l)), cut(metal, OB, (k) => (k === LEAD ? 1 : 0))] };
  }
  function relod() {
    const c = ctx.camera?.position; let ch = false;
    for (const d of IDS) { const g = G[d], was = lod.level[d], q = c ? Math.hypot(g.C.x - c.x, g.C.y - c.y, g.C.z - c.z) : 0, v = g.state === 'none' ? -1 : g.state !== 'up' ? 2 : q < (was === 0 ? 28 : 31) ? 1 : 0; if (v !== was) { lod.level[d] = v; ch = true; } }
    caus.visible = tier > 0 && G.some((g) => g.state === 'down' || g.state === 'grow');
    if (!ch) return;
    for (const p of lod.parts) {
      let n = 0; const a = p.index.array, run = (h) => { const n0 = n; for (const d of IDS) for (let v = 0; v <= lod.level[d]; v++) { a.set(p.sets[d][h][v], n); n += p.sets[d][h][v].length; } return [n0, n - n0]; };
      const [m0, m1] = run(0), [s0, s1] = run(1); for (const k of ['main', 'mirror']) { p.r[k][0] = m0; p.r[k][1] = m1; } p.r.shadow[0] = s0; p.r.shadow[1] = s1; p.index.needsUpdate = true;
    }
  }
  // fewer than ten on this stage: the rest of the discs do not exist
  function drop() { if (BIG) for (let i = 0; i < NP; i++) if (G[dsc[i]].state === 'none' && kind[i] !== LID) { unGrid(i); mode[i] = HIDE; scl[i] = 0; } }
  function frame(d) {
    const g = G[d], t = ctx.time, s = t * .7 + g.bob, tl = DISC_TILT + Math.sin(s * .9) * .022, rl = Math.sin(s * .63 + 1) * .026, yw = Math.sin(s * .31) * .07;
    const cy1 = Math.cos(yw), sy1 = Math.sin(yw), st = Math.sin(tl), ct = Math.cos(tl);
    g.Y.set(0, st, -ct); g.X.set(1, rl, 0).normalize(); g.X.addScaledVector(g.Y, -g.X.dot(g.Y)).normalize();
    _e.copy(g.X); g.X.multiplyScalar(cy1).addScaledVector(g.Y, sy1); g.Y.multiplyScalar(cy1).addScaledVector(_e, -sy1); g.N.crossVectors(g.X, g.Y);
    g.Q.setFromRotationMatrix(_m.makeBasis(g.X, g.Y, g.N)); g.C.set(g.x, AH + Math.sin(s) * .016 - g.dip, g.z);
    LU[0][d].set(g.C.x, g.C.y, g.C.z, DR[d]); LU[1][d].set(g.X.x, g.X.y, g.X.z, d % 4); LU[2][d].set(g.Y.x, g.Y.y, g.Y.z, g.light * g.lit * (1 - .85 * g.lid) * (1 - .75 * veil(d)));
  }
  const seat = (i) => { const g = G[dsc[i]], k = DR[dsc[i]], a = cx[i] * k, b = cy[i] * k; px[i] = g.C.x + g.X.x * a + g.Y.x * b; py[i] = g.C.y + g.X.y * a + g.Y.y * b; pz[i] = g.C.z + g.X.z * a + g.Y.z * b; qx[i] = g.Q.x; qy[i] = g.Q.y; qz[i] = g.Q.z; qw[i] = g.Q.w; if (kind[i] === LID) { px[i] += g.N.x * LID_UP; py[i] += g.N.y * LID_UP; pz[i] += g.N.z * LID_UP; } };
  // the stage is the truth: glass that floats or sails is read again every frame
  function live(d, dt) { const g = G[d], q = ctx.stage?.discs?.[d]; if (!q) return; const dx = q.x - g.x, dz = q.z - g.z; if (dt > 0) { const j = Math.abs(dx) + Math.abs(dz) > .5 ? 0 : 1 / dt; g.vx = clamp(dx * j, -3, 3); g.vz = clamp(dz * j, -3, 3); } g.x = q.x; g.z = q.z; }
  function setLid(k, d, m) { const l = lids[k]; l.d = d; l.on = d >= 0; for (const i of l.ids) { unGrid(i); dsc[i] = Math.max(0, d); mode[i] = l.on ? m : HIDE; if (m === INTACT) { scl[i] = 1; crk[i] = 0; heat[i] = 0; } } }
  function syncLids(dt) {
    for (let d = 0; d < ND; d++) {
      const g = G[d], want = !!ctx.stage?.discs?.[d]?.lid && g.state !== 'down'; let k = lids.findIndex((l) => l.on && l.d === d);
      if (want && k < 0 && g.state === 'up') { k = lids.findIndex((l) => l.d < 0); if (k >= 0) setLid(k, d, INTACT); } else if (!want && k >= 0) { setLid(k, -1, HIDE); k = -1; }
      g.lid += ((k >= 0 ? 1 : 0) - g.lid) * (1 - Math.exp(-dt * 9));
    }
  }
  function restore(d) { const g = G[d]; g.state = 'up'; g.light = 1; uHitL.value[d].z = -1; for (let i = 0; i < N; i++) if (dsc[i] === d && kind[i] === LID) { if (mode[i] === REGROW) { mode[i] = INTACT; scl[i] = 1; crk[i] = 0; } } else if (dsc[i] === d && kind[i] !== STAND) { unGrid(i); mode[i] = kind[i] === SLIVER || kind[i] === CELL ? HIDE : INTACT; scl[i] = 1; bend[i] = bendT[i] = 0; parent[i] = -1; crk[i] = mor[i] = 0; } }
  function place(st) { R = st.R || DISC_R; uR.value = R; uBull.value = st.score ? tw('bullZone', .25) : 0; blocks = st.blocks || []; st.discs.forEach((q, d) => { if (G[d]) { G[d].x = q.x; G[d].z = q.z; DR[d] = q.r ?? R; } }); if (BIG) for (const g of G) { const on = G.indexOf(g) < st.discs.length; if (!on) { g.state = 'none'; g.light = 0; } else if (g.state === 'none') g.state = 'up'; } }

  /* break */
  function lidBreak(ev) { // the black glass bursts, hot at every edge; the coloured glass under it only takes the knock
    const d = ev.disc, g = G[d], l = lids.find((q) => q.on && q.d === d); if (!g || !l) return;
    live(d, 0); frame(d); l.on = false; g.dip = .05;
    const dir = ev.dir || { x: 0, y: 0, z: -1 }, p = ev.pos || g.C, ox = p.x - g.C.x, oz = p.z - g.C.z;
    for (const i of l.ids) {
      if (mode[i] === REGROW) scl[i] = 1; mode[i] = INTACT; seat(i);
      const lx = px[i] - g.C.x, lz = pz[i] - g.C.z, hx = lx - ox, hz = lz - oz, r = Math.hypot(hx, hz) + .01, q = Math.hypot(lx, lz) + .01, side = hx * -dir.z + hz * dir.x, near = Math.exp(-r * r * 2.2), nl = Math.exp(-side * side * 9), a = rnA[i], b = rnB[i];
      const out = .9 + 1.3 * a + 1.1 * near, fwd = .4 + 2.6 * nl * (.4 + b);
      vx[i] = (lx / q * .6 + hx / r * .6) * out + dir.x * fwd + g.vx; vz[i] = (lz / q * .6 + hz / r * .6) * out + dir.z * fwd + g.vz; vy[i] = 1.3 + 1.6 * b + 1.8 * near * a;
      wx[i] = hz / r * (4 + 9 * a); wz[i] = -hx / r * (4 + 9 * b); wy[i] = (a - .5) * 8;
      mode[i] = WAIT; timer[i] = .004 + r * .03; age[i] = 0; heat[i] = 1.5 + near; glint[i] = 0; parent[i] = -1;
    }
    for (let i = 0; i < NP; i++) if (dsc[i] === d && mode[i] === INTACT && kind[i] !== STAND) heat[i] = Math.max(heat[i], .45 * Math.exp(-3 * Math.hypot(px[i] - p.x, pz[i] - p.z)));
    impulse(p, 1.6, .5);
  }
  function shatter(ev) {
    const d = ev.disc, g = G[d]; if (!g || g.state === 'down' || g.state === 'none') return;
    if (g.state === 'grow') { restore(d); for (let i = 0; i < N; i++) if (dsc[i] === d) heat[i] *= .3; }
    live(d, 0); frame(d); if (LIDS && lids.some((l) => l.on && l.d === d)) lidBreak(ev); breaks++;
    const rn = mulberry32(((ctx.stage?.seed ?? ctx.seed ?? 1) * 31 + breaks * 977 + d * 131) | 0), dir = ev.dir || { x: 0, y: 0, z: -1 }, amt = tw('shards', 1);
    const ox = ev.pos.x - g.C.x, oy = ev.pos.y - g.C.y, oz = ev.pos.z - g.C.z; let hx = (ox * g.X.x + oy * g.X.y + oz * g.X.z) / DR[d], hy = (ox * g.Y.x + oy * g.Y.y + oz * g.Y.z) / DR[d]; const hl = Math.hypot(hx, hy); if (hl > .94) { hx *= .94 / hl; hy *= .94 / hl; }
    let ax = dir.x * g.X.x + dir.y * g.X.y + dir.z * g.X.z, ay = dir.x * g.Y.x + dir.y * g.Y.y + dir.z * g.Y.z; const al = Math.hypot(ax, ay) || 1; ax /= al; ay /= al;
    uHitL.value[d].set(hx, hy, .001, 1 + rn() * 40); g.state = 'down'; g.t = 0;
    const last = ev.last ? 1 : 0, size = DR[d] / R, bull = !!ev.bull, throwK = Math.sqrt(size) * (bull ? 1.1 : 1);   // flight length goes with speed squared: a big disc spreads wider; a bullseye bursts a bit harder
    const launch = (i, k) => {
      const lx = cx[i] - hx, ly = cy[i] - hy, r = Math.hypot(lx, ly) + .001, along = lx * ax + ly * ay, side = lx * -ay + ly * ax, nl = Math.exp(-side * side * 14), nh = Math.exp(-r * r * 4.5);
      const K = kind[i], m = K === LEAD ? .62 : K === RIM ? .5 : K === SLIVER ? 1.5 : 1, sz = clamp(.16 / rad[i], .7, 1.7) ** .5, j = () => rn() - .5;
      let out = (.7 + 2.5 * nh + 1.1 * rn()) * m * sz, fwd = (.5 + 3.6 * nl * (.4 + rn() * .9) + 1.6 * nh * rn()) * m, up = (.5 + rn() * 1.7 + 2.7 * nh * rn() + 1.5 * nl * rn() + last * .8) * m * sz;
      if (K !== RIM && rn() < .16 + last * .14) { fwd *= -.7; up *= 1.25; }                       // spall thrown back at the archer
      if (K === GLASS && r > .7 && rn() < .3) { up *= .25; out *= .4; fwd *= .35; }                  // far cells just lose their hold and drop
      out *= throwK; fwd *= throwK; up *= throwK; if (bull) heat[i] = Math.max(heat[i], .35 + .55 * nh);
      const ux = lx / r, uy = ly / r, sd = Math.sign(side) * nl * 1.1 * m, U0 = ux * out + ax * fwd - ay * sd + j() * .9 * m, V0 = uy * out + ay * fwd + ax * sd + j() * .9 * m;
      vx[i] = g.vx + g.X.x * U0 + g.Y.x * V0 + g.N.x * up; vy[i] = g.X.y * U0 + g.Y.y * V0 + g.N.y * up; vz[i] = g.vz + g.X.z * U0 + g.Y.z * V0 + g.N.z * up;
      const sp = (K === SLIVER ? 26 : K === LEAD ? 7 : K === RIM ? 3 : 4 + 11 * nh + 6 * rn()) * sz, tw2 = 1.5 + rn() * sp * .5;   // tumble about the axis across its flight
      wx[i] = (-uy * g.X.x + ux * g.Y.x) * tw2 + j() * sp; wy[i] = (-uy * g.X.y + ux * g.Y.y) * tw2 + j() * sp; wz[i] = (-uy * g.X.z + ux * g.Y.z) * tw2 + j() * sp;
      timer[i] = (.010 + r * .037 + rn() * .016 + (K === LEAD ? .02 : K === RIM ? .035 : 0)) * (k || 1); mode[i] = WAIT; age[i] = 0; glint[i] = 0;
      if (K === LEAD) bendT[i] = j() * 5.5 * (.4 + nh) * Math.min(1, .2 / rad[i]); else if (K === RIM) bendT[i] = j() * .55;
    };
    for (const c of cellsOf[d]) {
      const r = Math.hypot(c.c[0] - hx, c.c[1] - hy), split = LAND || c.fr.length < 2 || (tier > 0 && (c.band === 4 || rn() < (1.25 - r * 1.05) * Math.min(1.3, .35 + .65 * amt)));
      if (split || (tier === 0 && c.band === 4)) for (const f of c.fr) launch(f.id);
      else { launch(c.id); for (const f of c.fr) { mode[f.id] = WAIT; timer[f.id] = timer[c.id]; parent[f.id] = c.id; } }
    }
    const ns = Math.round((tier === 0 ? 14 : tier === 1 ? 34 : 60) * Math.min(1, amt * (last || bull ? 1.2 : .85)));
    for (let i = 0; i < NP; i++) if (dsc[i] === d) { if (kind[i] === LEAD || kind[i] === RIM) launch(i); else if (kind[i] === SLIVER) { if (P[i].n < ns) { launch(i); scl[i] = .7 + rn() * .7; vy[i] *= 1.15; } } }
    // older debris on the floor feels the blast
    impulse(ev.pos, 2.1 * size, bull ? 1.05 : .9);
  }
  function split(c, k) { // a cell that stayed whole bursts where it lands
    for (const f of P[c].fr) {
      const i = f.id; mode[i] = FLY; parent[i] = -1; crk[i] = 1; glint[i] = Math.max(glint[i], .9); age[i] = 0;
      const rx = px[i] - px[c], ry = py[i] - py[c], rz = pz[i] - pz[c], l = Math.hypot(rx, rz) + .01, a = rnA[i], b = rnB[i];
      vx[i] = vx[c] * .8 + wy[c] * rz - wz[c] * ry + rx / l * k * (.3 + a); vy[i] = Math.abs(vy[c]) * .35 + k * (.12 + .4 * b); vz[i] = vz[c] * .8 + wx[c] * ry - wy[c] * rx + rz / l * k * (.3 + b);
      wx[i] = wx[c] + (a - .5) * 9; wy[i] = wy[c] + (b - .5) * 5; wz[i] = wz[c] + (a + b - 1) * 9;
    }
    mode[c] = HIDE;
  }
  function wakeUp(i, x, y, z, s) { unGrid(i); mode[i] = FLY; age[i] = 0; vx[i] = x; vy[i] = y; vz[i] = z; wx[i] = z * 2.5 * s; wz[i] = -x * 2.5 * s; wy[i] = (rnA[i] - .5) * 6 * s; }
  function impulse(pos, r, pw) {
    for (let i = 0; i < NP; i++) {
      if (mode[i] !== SLEEP && mode[i] !== SETTLE) continue; const dx = px[i] - pos.x, dz = pz[i] - pos.z, d2 = dx * dx + dz * dz; if (d2 > r * r) continue;
      const l = Math.sqrt(d2) + .05, f = (1 - l / (r + .05)) * pw * (kind[i] === LEAD ? .4 : kind[i] === RIM ? .3 : 1); if (f < .04) continue;
      wakeUp(i, dx / l * f * (.8 + rnA[i]), f * (.5 + 1.1 * rnB[i]), dz / l * f * (.8 + rnB[i]), 1);
    }
  }

  /* regrow */
  function regrow() {
    const st = ctx.stage; if (!st) return; const first = regT === -1 && !breaks && !regrow.done; regrow.done = true;
    for (let i = 0; i < NP; i++) if (kind[i] !== STAND && mode[i] === HIDE && kind[i] !== SLIVER && kind[i] !== LID) mode[i] = INTACT;
    const was = DR.slice(); place(st); for (let i = 0; i < NP; i++) if (kind[i] !== STAND && kind[i] !== LID) scl[i] *= was[dsc[i]] / DR[dsc[i]];
    regDur = clamp(tw('regrow', 2.2), .3, 6); regT = 0; regK = 1; if (LIDS) { lids.forEach((l, k) => setLid(k, -1, HIDE)); let k = 0; st.discs.forEach((q, d) => { if (q.lid && G[d] && k < LIDS) setLid(k++, d, REGROW); }); }
    drop(); for (let d = 0; d < ND; d++) { if (G[d].state !== 'none') G[d].state = 'grow'; G[d].light = G[d].vx = G[d].vz = 0; uHitL.value[d].z = -1; frame(d); }
    for (let i = NP; i < N; i++) mode[i] = HIDE;
    for (let i = 0; i < NP; i++) {
      if (kind[i] === 9) { sx[i] = px[i]; sz[i] = pz[i]; s0x[i] = first ? 0 : scl[i]; continue; }
      if (mode[i] === HIDE) continue; unGrid(i);
      if (kind[i] === LID) { const g = G[dsc[i]]; px[i] = g.x + (rnA[i] - .5) * 3; pz[i] = g.z + (rnB[i] - .5) * 3; py[i] = .03; scl[i] = 0; }
      if (first && LAND && kind[i] !== LID) { scl[i] = FLOAT ? .15 : SNOW ? 1.4 : 0; mor[i] = SNOW ? 1 : 0; }
      if (first) { const a = rnA[i] * TAU, r = .4 + 2.2 * rnB[i], g = G[dsc[i]]; px[i] = clamp(g.x + r * Math.cos(a), YARD.x0 + .3, YARD.x1 - .3); pz[i] = clamp(g.z + r * Math.sin(a), YARD.z0 + .3, YARD.z1 - .7); py[i] = FLOAT ? 2 + 2.5 * rnB[i] : UNDER ? -.3 : .02 + BED; _q.setFromAxisAngle(_e.set(1, 0, 0), -Math.PI / 2); _q2.setFromAxisAngle(_e.set(0, 1, 0), a * 3); _q.premultiply(_q2); qx[i] = _q.x; qy[i] = _q.y; qz[i] = _q.z; qw[i] = _q.w; }
      sx[i] = px[i]; sy[i] = py[i]; sz[i] = pz[i]; s0x[i] = qx[i]; s0y[i] = qy[i]; s0z[i] = qz[i]; s0w[i] = qw[i]; s0b[i] = bend[i]; s0k[i] = scl[i]; s0m[i] = mor[i]; bendT[i] = 0; parent[i] = -1; mode[i] = REGROW; crk[i] = 1; glint[i] = 0;
      const r = Math.min(1, Math.hypot(cx[i], cy[i])), late = kind[i] === LEAD ? .035 : kind[i] === RIM ? -.05 : 0;
      t0[i] = regDur * (.01 + .16 * rnA[i]); t1[i] = regDur * clamp(.46 + .44 * (1 - r) + .06 * rnB[i] + late, .3, .97);
      if (kind[i] === LID) { t0[i] = regDur * (.45 + .1 * rnA[i]); t1[i] = regDur * (.86 + .12 * r); }
      if (kind[i] === SLIVER) t1[i] = regDur * (.35 + .4 * rnB[i]);
    }
  }
  function stepRegrow(dt) {
    regT += dt * regK; let busy = false;
    for (let i = 0; i < NP; i++) {
      if (kind[i] === 9 && !HAS_STAND) { scl[i] = 0; continue; }
      if (BIG && G[dsc[i]].state === 'none') continue;
      if (kind[i] === 9) { const u = regT / regDur, g = G[dsc[i]]; if (u < .28) { scl[i] = s0x[i] * (1 - smooth(0, .26, u)); px[i] = sx[i]; pz[i] = sz[i]; } else { px[i] = g.x; pz[i] = g.z; const v = clamp((u - .3) / .42, 0, 1); scl[i] = v <= 0 ? 0 : 1 + Math.exp(-5 * v) * Math.cos(v * 9) * -1 * (1 - v); heat[i] = Math.max(heat[i], v > 0 && v < 1 ? .5 * (1 - v) : 0); } continue; }
      if (mode[i] !== REGROW) continue;
      const u = clamp((regT - t0[i]) / (t1[i] - t0[i]), 0, 1), g = G[dsc[i]], a = cx[i] * DR[dsc[i]], b = cy[i] * DR[dsc[i]];
      const tx = g.C.x + g.X.x * a + g.Y.x * b, ty = g.C.y + g.X.y * a + g.Y.y * b + (kind[i] === LID ? g.N.y * LID_UP : 0), tz = g.C.z + g.X.z * a + g.Y.z * b + (kind[i] === LID ? g.N.z * LID_UP : 0);
      const e = u * u * (3 - 2 * u) * .75 + (1 - (1 - u) ** 3) * .25 * u, f = 1 - e, dx = tx - g.C.x, dz = tz - g.C.z;
      // lift, sweep round the new heart, drop into place from above
      const ang = rnA[i] * TAU + 2.4, h1 = 1 + 1.3 * rnB[i], p1x = sx[i] + Math.cos(ang) * .5, p1y = sy[i] + h1, p1z = sz[i] + Math.sin(ang) * .5, sw = 1.05 + rnA[i] * .8, p2x = tx - dz * sw + dx * .9, p2y = ty + .55 + rnB[i] * .7, p2z = tz + dx * sw + dz * .9;
      const b0 = f * f * f, b1 = 3 * f * f * e, b2 = 3 * f * e * e, b3 = e * e * e, wv = Math.sin(regT * 5 + rnA[i] * 20) * .05 * f * Math.min(1, u * 4);
      px[i] = sx[i] * b0 + p1x * b1 + p2x * b2 + tx * b3 + wv; py[i] = sy[i] * b0 + p1y * b1 + p2y * b2 + ty * b3 + wv; pz[i] = sz[i] * b0 + p1z * b1 + p2z * b2 + tz * b3 - wv;
      _q.set(s0x[i], s0y[i], s0z[i], s0w[i]).slerp(g.Q, smooth(.1, .96, u)); _e.set(rnA[i] - .5, .7, rnB[i] - .5).normalize(); _q2.setFromAxisAngle(_e, Math.sin(Math.PI * e) * (2 + 3 * rnB[i]) * f); _q.premultiply(_q2); qx[i] = _q.x; qy[i] = _q.y; qz[i] = _q.z; qw[i] = _q.w;
      bend[i] = s0b[i] * f; if (kind[i] !== SLIVER && s0k[i] !== 1) scl[i] = s0k[i] + (1 - s0k[i]) * smooth(.02, .55, u); if (s0m[i] > 0) mor[i] = s0m[i] * (1 - smooth(.06, .5, u)); if (u > 0) heat[i] = Math.max(heat[i], (.12 + .3 * u * u) * Math.min(1, u * 5)); if (kind[i] === SLIVER) scl[i] *= u > .5 ? Math.exp(-dt * 7) : 1;
      if (u >= 1) { if (kind[i] === SLIVER) mode[i] = HIDE; else { mode[i] = INTACT; scl[i] = 1; mor[i] = 0; heat[i] = kind[i] === LEAD ? 1.25 : .85; crk[i] = 0; } } else busy = true;
    }
    const l = smooth(.6, 1, regT / regDur); for (const g of G) if (g.state === 'grow') { g.light = l; if (!busy && regT >= regDur) { g.state = 'up'; g.light = 1; } }
    if (!busy && regT >= regDur) regT = -2;
  }

  /* worlds where glass does not simply fall. All return true when the piece is done for this step */
  function hitBlock(i, r, e) { // any blocker kind, the piece as a small ball. Mirror angle: x to z, as Math.atan2(z, x)
    if (py[i] >= BLOCK_H) return 0; let h = 0;
    for (let b = 0; b < blocks.length; b++) {
      const B = blocks[b], X = B.cx ?? B.x + B.w / 2, Z = B.cz ?? B.z + B.h / 2, q = r * .3, dx = px[i] - X, dz = pz[i] - Z; let nx = 0, nz = 0, out = 0;
      if (B.kind === 'round') { const l = Math.hypot(dx, dz); out = B.r + q - l; if (out <= 0) continue; nx = l > 1e-4 ? dx / l : 1; nz = l > 1e-4 ? dz / l : 0; }
      else { const a = B.kind === 'mirror' ? B.ang || 0 : 0, c = Math.cos(a), s = Math.sin(a), lx = dx * c + dz * s, lz = dz * c - dx * s, ax = B.w / 2 + q - Math.abs(lx), az = B.h / 2 + q - Math.abs(lz); if (ax <= 0 || az <= 0) continue; const sx1 = lx < 0 ? -1 : 1, sz1 = lz < 0 ? -1 : 1; if (ax < az) { out = ax; nx = c * sx1; nz = s * sx1; } else { out = az; nx = -s * sz1; nz = c * sz1; } }
      if (BLOCK_H - py[i] < out) { h = Math.max(h, Math.abs(vy[i])); py[i] = BLOCK_H; vy[i] = Math.abs(vy[i]) * e; vx[i] += nx * .3; vz[i] += nz * .3; continue; }
      px[i] += nx * out; pz[i] += nz * out; const vn = vx[i] * nx + vz[i] * nz; if (vn < 0) { h = Math.max(h, -vn); vx[i] -= nx * vn * (1 + e); vz[i] -= nz * vn * (1 + e); }
    }
    return h;
  }
  const oddBlock = (B) => B.kind && B.kind !== 'box', FLAKE = 1;
  function drift(i, dt, grav) {
    const t = ctx.time, a = rnA[i], b = rnB[i];
    if (SNOW) { // glass goes soft, then sinks through the air as snow
      const m = mor[i] = Math.max(mor[i], smooth(.10 + .2 * a, .55 + .3 * a, age[i])), k = Math.exp(-(.12 + 2 * m) * dt); vy[i] -= grav * (1 - m) * dt; vy[i] += (-(.5 + .55 * b) - vy[i]) * (1 - Math.exp(-5 * m * dt)); vx[i] *= k; vz[i] *= k;
      vx[i] += Math.sin(t * 2.1 + a * 40) * 1.1 * m * dt; vz[i] += Math.cos(t * 1.7 + b * 40) * 1.1 * m * dt; scl[i] += (FLAKE - scl[i]) * (1 - Math.exp(-7 * m * dt));
    } else { // moon: the burst loses its push, then every piece climbs slowly, turns, and goes out like a star
      const k = Math.exp(-1.3 * dt), w = Math.exp(-.7 * dt); vx[i] *= k; vz[i] *= k; vy[i] += (.28 + .5 * a - vy[i]) * (1 - Math.exp(-1.7 * dt)); vx[i] += Math.sin(t * .5 + a * 9 + py[i]) * .15 * dt; vz[i] += Math.cos(t * .4 + b * 9 + py[i]) * .15 * dt; wx[i] *= w; wy[i] *= w; wz[i] *= w;
      scl[i] *= Math.exp(-1.4 * smooth(1.6, 4.2, py[i]) * dt); if (Math.sin(t * 2.6 + a * 50) > .985) glint[i] = Math.max(glint[i], .7); if (scl[i] < .06) { mode[i] = HIDE; return; }
    }
    px[i] += vx[i] * dt; py[i] += vy[i] * dt; pz[i] += vz[i] * dt; spin(i, wx[i], wy[i], wz[i], dt);
    if (py[i] < WALL_H && Math.abs(px[i]) < YARD.x1 + .4 && Math.abs(px[i]) > YARD.x1 - .1) { px[i] = Math.sign(px[i]) * (YARD.x1 - .1); vx[i] *= -.3; } if (py[i] < WALL_H && pz[i] < YARD.z0 + .1) { pz[i] = YARD.z0 + .1; vz[i] = Math.abs(vz[i]) * .3; }
    const h = hitBlock(i, rad[i] * DR[dsc[i]], .3); if (h > 1.2 && mor[i] < .4) knock(i, h);
    if (SNOW) { if (py[i] < .03) { if (mor[i] < .5) land(i, 1.2, rad[i] * DR[dsc[i]]); py[i] = .012 + .02 * b; vx[i] = vy[i] = vz[i] = 0; mode[i] = SLEEP; } } else if (py[i] < .1) { py[i] = .1; vy[i] = Math.abs(vy[i]) * .5; }
  }
  function sink(i, dt) { // under water or into the cloud: slow, swaying, gone
    age[i] += dt; const k = Math.exp(-2.4 * dt), w = Math.exp(-1.5 * dt), met = kind[i] === LEAD || kind[i] === RIM; vx[i] *= k; vz[i] *= k; vy[i] += (-(met ? .34 : .2) - vy[i]) * (1 - Math.exp(-5 * dt)); wx[i] *= w; wy[i] *= w; wz[i] *= w;
    px[i] += (vx[i] + Math.sin(age[i] * 4 + rnA[i] * 9) * .06) * dt; py[i] += vy[i] * dt; pz[i] += vz[i] * dt; spin(i, wx[i], wy[i], wz[i], dt);
    mor[i] = smooth(.05, 1.1 + .5 * rnB[i], age[i]); if (met && age[i] > .3) scl[i] *= Math.exp(-1.8 * dt); if (mor[i] >= .995) { mode[i] = HIDE; scl[i] = 0; mor[i] = 0; }
  }
  /* what goes on after landing: snow spreads, bare lead crumbles to frost */
  function frost(dt) {
    for (let i = 0; i < NP; i++) {
      const m = mode[i], K = kind[i]; if (m !== FLY && m !== SLEEP && m !== SETTLE) continue;
      if (K === LEAD || K === RIM) { mor[i] = Math.min(K === LEAD ? 1 : .8, mor[i] + dt * 1.4); if (K === LEAD && mor[i] > .5) { scl[i] *= Math.exp(-1.9 * dt); if (scl[i] < .04) { unGrid(i); mode[i] = HIDE; scl[i] = 0; } } }
      else if (m === SLEEP && K !== STAND) { mor[i] = Math.min(1, mor[i] + dt * 2); scl[i] += (FLAKE * 1.6 - scl[i]) * (1 - Math.exp(-2.5 * dt)); }
    }
  }

  const ZMIN = BIG ? YARD.z0 - 3.4 : -9.9, XMAX = BIG ? YARD.x1 + 4.8 : 9.8;   // glass over the balustrade stops here
  /* physics: one rigid plate per piece, 6 hull points, impulses at the deepest */
  function step(dt) {
    const grav = tw('gravity', 9.8) * GRAV, kd = Math.exp(-.12 * dt), kw = Math.exp(-.35 * dt); let awake = 0;
    for (let i = 0; i < N; i++) {
      const m = mode[i];
      if (m === WAIT) { if ((timer[i] -= dt) <= 0) { if (parent[i] >= 0) { mode[i] = FOLLOW; crk[i] = .3; } else { mode[i] = FLY; crk[i] = 1; const t = -timer[i]; seat(i); px[i] += vx[i] * t; py[i] += vy[i] * t; pz[i] += vz[i] * t; } glint[i] = 1; } continue; }
      if (m === SETTLE) {
        awake++; age[i] += dt; const k = 1 - Math.exp(-13 * dt), fr = Math.exp(-6 * dt); vx[i] *= fr; vz[i] *= fr; wy[i] *= fr; px[i] += vx[i] * dt; pz[i] += vz[i] * dt; py[i] += (sy[i] - py[i]) * k;
        // ease the plate normal onto its rest normal, keep turning about up a little
        const nx = 2 * (qx[i] * qz[i] + qw[i] * qy[i]), ny = 2 * (qy[i] * qz[i] - qw[i] * qx[i]), nz = 1 - 2 * (qx[i] * qx[i] + qy[i] * qy[i]), s = ny < 0 ? -1 : 1;
        spin(i, (ny * s0z[i] * s - nz * s) * k / dt, wy[i] + (nz * s0x[i] * s - nx * s0z[i] * s) * k / dt, (nx * s - ny * s0x[i] * s) * k / dt, dt);
        if (age[i] > .8) { mode[i] = SLEEP; } continue;
      }
      if (m === SINK) { awake++; sink(i, dt); continue; }
      if (m !== FLY) continue;
      if ((SNOW || FLOAT) && (kind[i] === GLASS || kind[i] === SLIVER)) { awake++; age[i] += dt; drift(i, dt, grav); continue; }
      awake++; age[i] += dt; const K = kind[i], R = DR[dsc[i]], r = rad[i] * R * scl[i];
      vy[i] -= grav * dt; vx[i] *= kd; vz[i] *= kd; wx[i] *= kw; wy[i] *= kw; wz[i] *= kw;
      let x = qx[i], y = qy[i], z = qz[i], w = qw[i]; const nx = 2 * (x * z + w * y), ny = 2 * (y * z - w * x), nz = 1 - 2 * (x * x + y * y);
      if (K !== LEAD && K !== RIM) { const vn = vx[i] * nx + vy[i] * ny + vz[i] * nz, dr = -vn * Math.min(.5, .1 * Math.abs(vn) * dt * 2); vx[i] += nx * dr; vy[i] += ny * dr; vz[i] += nz * dr; }   // plates plane on the air
      const opx = px[i], opz = pz[i]; px[i] += vx[i] * dt; py[i] += vy[i] * dt; pz[i] += vz[i] * dt; spin(i, wx[i], wy[i], wz[i], dt);
      if (pz[i] < ZMIN) { pz[i] = ZMIN; vz[i] = Math.abs(vz[i]) * .3; } if (pz[i] > ROOM.z1 - .3) { pz[i] = ROOM.z1 - .3; vz[i] = -Math.abs(vz[i]) * .3; } if (Math.abs(px[i]) > XMAX) { px[i] = Math.sign(px[i]) * XMAX; vx[i] *= -.3; }
      // balustrade and blockers
      const pad = .1 + r * .35, e = REST[K];
      if (py[i] < WALL_H) { let hit = 0; if (Math.abs(opx) < YARD.x1 && Math.abs(px[i]) > YARD.x1 - pad) { hit = Math.abs(vx[i]); px[i] = Math.sign(px[i]) * (YARD.x1 - pad); if (vx[i] * px[i] > 0) vx[i] *= -e; } if (opz > YARD.z0 && pz[i] < YARD.z0 + pad) { hit = Math.max(hit, Math.abs(vz[i])); pz[i] = YARD.z0 + pad; if (vz[i] < 0) vz[i] *= -e; } if (hit > 1.2) { knock(i, hit); if (K === CELL && mode[i] === HIDE) continue; } }
      if (py[i] < BLOCK_H) for (let b = 0; b < blocks.length; b++) { const B = blocks[b]; if (B.kind && B.kind !== 'box') continue; const q = r * .3, x0 = B.x - q, x1 = B.x + B.w + q, z0 = B.z - q, z1 = B.z + B.h + q; if (px[i] > x0 && px[i] < x1 && pz[i] > z0 && pz[i] < z1) { const a = px[i] - x0, c = x1 - px[i], f = pz[i] - z0, g = z1 - pz[i], t = BLOCK_H - py[i], mn = Math.min(a, c, f, g, t); let h; if (mn === t) { py[i] = BLOCK_H; h = Math.abs(vy[i]); vy[i] = Math.abs(vy[i]) * e; vx[i] += (rnA[i] - .5) * .6; vz[i] += .4; } else if (mn === a) { px[i] = x0; h = Math.abs(vx[i]); vx[i] = -Math.abs(vx[i]) * e; } else if (mn === c) { px[i] = x1; h = Math.abs(vx[i]); vx[i] = Math.abs(vx[i]) * e; } else if (mn === f) { pz[i] = z0; h = Math.abs(vz[i]); vz[i] = -Math.abs(vz[i]) * e; } else { pz[i] = z1; h = Math.abs(vz[i]); vz[i] = Math.abs(vz[i]) * e; } if (h > 1.2) knock(i, h); } }
      if (NEW_WORLD && blocks.some(oddBlock)) { const h = hitBlock(i, r, e); if (h > 1.2) knock(i, h); }
      if (mode[i] !== FLY) continue;
      if (UNDER) { if (py[i] < SURF) { land(i, Math.abs(vy[i]), r); mode[i] = SINK; age[i] = 0; vx[i] *= .3; vz[i] *= .3; vy[i] = Math.max(-.7, vy[i] * .25); wx[i] *= .25; wy[i] *= .25; wz[i] *= .25; } continue; }
      if (py[i] > r + .05) continue;
      // floor
      x = qx[i]; y = qy[i]; z = qz[i]; w = qw[i];
      const Xx = 1 - 2 * (y * y + z * z), Xy = 2 * (x * y + w * z), Xz = 2 * (x * z - w * y), Yx = 2 * (x * y - w * z), Yy = 1 - 2 * (x * x + z * z), Yz = 2 * (y * z + w * x), Ny = 2 * (y * z - w * x), th = hh[i] * R * Math.abs(Ny), S = R * scl[i], I = .3 * r * r + 1e-5;
      let low = 9, kx = 0, ky = 0; for (let k = i * 12, q = k + 12; k < q; k += 2) { const yy = HV[k] * Xy + HV[k + 1] * Yy; if (yy < low) { low = yy; kx = HV[k]; ky = HV[k + 1]; } }
      const pen = th - (py[i] + low * S); if (pen < 0) continue;
      const rx = (kx * Xx + ky * Yx) * S, ry = low * S - th, rz = (kx * Xz + ky * Yz) * S;
      const cvx = vx[i] + wy[i] * rz - wz[i] * ry, cvy = vy[i] + wz[i] * rx - wx[i] * rz, cvz = vz[i] + wx[i] * ry - wy[i] * rx;
      py[i] += pen;
      if (cvy < 0) {
        const er = cvy < -.45 ? e * BOUNCE * (.7 + .6 * rnB[i]) : 0, jn = -(1 + er) * cvy / (1 + (rx * rx + rz * rz) / I), vt = Math.hypot(cvx, cvz), jt = Math.min(MU[K] * jn, vt * GRIP), fx = vt > 1e-4 ? -cvx / vt * jt : 0, fz = vt > 1e-4 ? -cvz / vt * jt : 0;
        vx[i] += fx; vy[i] += jn; vz[i] += fz; const o = .82 / I; wx[i] += (ry * fz - rz * jn) * o; wy[i] += (rz * fx - rx * fz) * o; wz[i] += (rx * jn - ry * fx) * o;
        const w2 = Math.hypot(wx[i], wy[i], wz[i]), wm = Math.min(40, 5 / r); if (w2 > wm) { const q = wm / w2; wx[i] *= q; wy[i] *= q; wz[i] *= q; }
        if (-cvy > 1.1) { knock(i, -cvy); land(i, -cvy, r); if (mode[i] !== FLY) continue; }
      }
      // topple and lose energy on the floor
      const s = Ny < 0 ? -1 : 1, tq = (16 + 45 * Math.max(0, age[i] - .8)) * clamp(.13 / r, 1, 4) * dt, g2 = Math.exp(-(DRAG + 7 * Math.max(0, age[i] - .8)) * dt); wx[i] = (wx[i] - nz * s * tq) * g2; wz[i] = (wz[i] + nx * s * tq) * g2; wy[i] *= g2; vx[i] *= g2; vz[i] *= g2;
      const v2 = vx[i] * vx[i] + vy[i] * vy[i] + vz[i] * vz[i], ww = (wx[i] * wx[i] + wz[i] * wz[i]) * r * r;
      if ((Math.abs(Ny) > .93 && v2 + ww < .35) || age[i] > 3.2) {
        if (K === CELL) { split(i, .3); continue; }
        mode[i] = SETTLE; age[i] = 0; const g = cellAt(px[i], pz[i]); let ly = 0; if (g >= 0) { ly = Math.min(3, grid[g]); if (grid[g] < 250) grid[g]++; gcell[i] = g; } layer[i] = ly;
        sy[i] = BED + hh[i] * R + ly * .011 + rnB[i] * .006 + (K === LEAD ? Math.abs(bendT[i]) * rad[i] * rad[i] * .4 * R : 0); const tl = ly ? .04 + .07 * rnA[i] : .012, ta = rnB[i] * TAU; s0x[i] = Math.sin(tl) * Math.cos(ta); s0z[i] = Math.sin(tl) * Math.sin(ta);
      }
    }
    stats.awake = awake;
  }
  function spin(i, ax, ay, az, dt) { const h = dt * .5, x = qx[i], y = qy[i], z = qz[i], w = qw[i], a = ax * h, b = ay * h, c = az * h; let X = x + a * w + b * z - c * y, Y = y + b * w + c * x - a * z, Z = z + c * w + a * y - b * x, W = w - a * x - b * y - c * z; const l = 1 / Math.sqrt(X * X + Y * Y + Z * Z + W * W); qx[i] = X * l; qy[i] = Y * l; qz[i] = Z * l; qw[i] = W * l; }
  function knock(i, v) { glint[i] = Math.min(1.2, glint[i] + v * .22); if (kind[i] === CELL && v > 1.6 && tier > 0) { followCell(i); split(i, Math.min(2.2, v * .42)); } }
  function land(i, v, r) { if (lands >= 6 || age[i] < .04) return; lands++; (ctx.api.floor || ctx.api.arena || ctx.api.world)?.ripple?.(px[i], pz[i], clamp(v * r * 1.1, .05, 1)); ctx.api.audio?.tinkle?.(clamp(r / .2, .05, 1), clamp(px[i] / (YARD.x1 + 1), -1, 1)); }
  function followCell(c) { const g = P[c], R = DR[dsc[c]]; for (const f of g.fr) { const i = f.id; const a = (cx[i] - cx[c]) * R, b = (cy[i] - cy[c]) * R, x = qx[c], y = qy[c], z = qz[c], w = qw[c]; px[i] = px[c] + (1 - 2 * (y * y + z * z)) * a + 2 * (x * y - w * z) * b; py[i] = py[c] + 2 * (x * y + w * z) * a + (1 - 2 * (x * x + z * z)) * b; pz[i] = pz[c] + 2 * (x * z - w * y) * a + 2 * (y * z + w * x) * b; qx[i] = x; qy[i] = y; qz[i] = z; qw[i] = w; } }

  function write() {
    for (const cs of cellsOf) for (const c of cs) if (mode[c.id] === FLY || mode[c.id] === SETTLE) followCell(c.id);
    for (let i = 0; i < NP; i++) {
      const m = mode[i], o = i * 12; if (kind[i] === 9) { data[o] = px[i]; data[o + 1] = 0; data[o + 2] = pz[i]; data[o + 3] = scl[i]; data[o + 7] = 1; data[o + 4] = data[o + 5] = data[o + 6] = 0; data[o + 8] = heat[i]; data[o + 9] = Math.sqrt(DR[dsc[i]] / R) - 1; data[o + 10] = 0; data[o + 11] = .2; continue; }
      if (m === INTACT || m === WAIT) seat(i);
      const g = G[dsc[i]], sl = kind[i] === SLIVER, met = kind[i] === LEAD || kind[i] === RIM;
      data[o] = px[i]; data[o + 1] = py[i]; data[o + 2] = pz[i]; data[o + 3] = m === HIDE || (sl && m === WAIT) ? 0 : DR[dsc[i]] * scl[i];
      data[o + 4] = qx[i]; data[o + 5] = qy[i]; data[o + 6] = qz[i]; data[o + 7] = qw[i];
      data[o + 8] = heat[i]; data[o + 9] = met ? bend[i] : crk[i]; data[o + 10] = glint[i];
      data[o + 11] = m === INTACT || m === WAIT ? .95 : m === SLEEP || m === SETTLE ? .3 : .55; if (LAND && mor[i] > 0) data[o + 11] += 2 * Math.floor(mor[i] * 100);
    }
    pose.needsUpdate = true;
  }

  function update(dt) {
    const T0 = performance.now(); lands = 0; uCau.value += ((ctx.state === 'regrow' ? .18 : 1) - uCau.value) * (ctx.state === 'regrow' ? 1 : 1 - Math.exp(-dt * 3));
    pullV += ((ctx.state === 'aim' ? pull : 0) - pullV) * (1 - Math.exp(-dt * 7));
    const ar = U.uArrow.value;
    for (let d = 0; d < ND; d++) {
      const g = G[d]; live(d, dt); if (g.dip) g.dip = g.dip < .001 ? 0 : g.dip * Math.exp(-dt * 9);
      if (BEAM) { const v = g.state === 'down' ? 1 : ctx.api.world?.discLit?.(d); uLit.value[d] = g.lit = v == null || !(v >= 0) ? 1 : Math.min(1, v); }
      if (regT < 0 && HAS_STAND && g.state !== 'down') { px[stands[d].id] = g.x; pz[stands[d].id] = g.z; }
      frame(d); put1(uVeil, d, 1 - .75 * veil(d)); if (g.state === 'down') { g.t += dt; g.light = Math.max(0, 1 - g.t / .1); uHitL.value[d].z = Math.max(.001, g.t * 38 / DR[d]); }
      const n = ar.w > .1 && g.state === 'up' ? clamp(1.2 - (Math.hypot(ar.x - g.C.x, ar.z - g.C.z) - (DR[d] - R)) / 3.4, 0, 1) : 0; g.near += (n - g.near) * (1 - Math.exp(-dt * 14)); put1(uWake, d, pullV + g.near * 1.1);
    }
    if (BIG) slots(dt);
    if (LIDS) syncLids(dt);
    if (regT >= 0) stepRegrow(dt);
    const n = Math.max(1, Math.ceil(dt / .0171 - .001)); if (dt > 0) for (let k = 0; k < n; k++) step(dt / n);
    if (SNOW && dt > 0) frost(dt);
    const kh = Math.exp(-dt * 2.3), kg = Math.exp(-dt * 7), kb = 1 - Math.exp(-dt * 16); for (let i = 0; i < NP; i++) { heat[i] *= kh; glint[i] *= kg; if (mode[i] === FLY && bendT[i]) bend[i] += (bendT[i] - bend[i]) * kb; }
    write(); if (BIG) relod(); const ms = performance.now() - T0; stats.ms += (ms - stats.ms) * .1; stats.msMax = Math.max(stats.msMax * .995, ms);
  }

  bus.on('break', shatter); if (LIDS) bus.on('lid', lidBreak); bus.on('stage', regrow); bus.on('ready', () => { if (regT >= 0) regK = 5; });
  bus.on('draw', (e) => { pull = e?.pull || 0; }); bus.on('cancel', () => { pull = 0; }); bus.on('release', () => { pull = 0; });
  bus.on('arrowmove', (e) => { // slipstream: loose glass under the arrow stirs
    for (let i = 0; i < NP; i++) if (mode[i] === SLEEP) { const dx = px[i] - e.pos.x, dz = pz[i] - e.pos.z; if (dx * dx + dz * dz < .3 && rnA[i] < .55) wakeUp(i, e.dir.x * .7 * rnB[i] + dx, .25 + .5 * rnA[i], e.dir.z * .7 * rnB[i] + dz, .8); }
  });
  if (stage?.discs?.length) place(stage); else { for (let i = 0; i < NP; i++) if (kind[i] === 9) scl[i] = 0; else mode[i] = HIDE; for (const g of G) g.light = 0; }
  if (!HAS_STAND) for (const p of stands) scl[p.id] = 0;
  if (LIDS) syncLids(1); drop();
  for (let d = 0; d < ND; d++) { frame(d); px[stands[d].id] = G[d].x; pz[stands[d].id] = G[d].z; }
  write(); if (BIG) { slots(0); relod(); }
  return { update, setTier(t) { tier = t; caus.visible = t > 0; }, discPos(i, out) { return out.copy(G[i].C); }, impulse, stats, meshes: { glass, metal, caus, lid } };
}

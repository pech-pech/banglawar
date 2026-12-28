// Room: the glasshouse of Wrenlight. Far wall with rose window, iron side walls, roof, balustrade with runes, blockers.
// Everything static is merged into a few meshes; all light tricks (window bleed, lamps, metal sheen) are analytic.
import * as THREE from 'three';
import { YARD, AH, WALL_H, BLOCK_H, ROOM, WIN as WINW, RUNES_SIDE, RUNES_FAR, ARCANE, MARKS, BIG, mulberry32, noise2, fbm2, clamp, smooth } from './layout.js';

const PI = Math.PI, TAU = PI * 2;
const lin = (hex, k = 1) => { const c = new THREE.Color(hex); return [c.r * k, c.g * k, c.b * k]; };
const STONE = lin(0xb3a291), STONE_D = lin(0x82757a), SOIL = lin(0x2b211c), IRON = lin(0x2c4244), LEAD = lin(0x35383f), BRASS = lin(0xd6a850), BRASS_D = lin(0x8a6a38), BRONZE = lin(0x3b2f2a);
// The hall is built in Small-hall units. Big is the same hall grown by SK about (0, 0, Z0), so nothing is stretched; it gets one bay more.
const Z0 = ROOM.z0, SK = ROOM.x1 / 10.5, NBAY = BIG ? 8 : 7, BAY = BIG ? 8.8 / SK : 4.3, FRAMES = Array.from({ length: NBAY + 1 }, (_, k) => Z0 + k * BAY), END = FRAMES[NBAY]; // last frame 19.6 (Big 19.9 grown), just inside ROOM.z1
const grow = (p) => { if (BIG) for (let i = 0; i < p.length; i += 3) { p[i] *= SK; p[i + 1] *= SK; p[i + 2] = Z0 + (p[i + 2] - Z0) * SK; } return p; };
const ZN = YARD.z1, MIDZ = (Z0 + END) / 2, LENZ = END - Z0;
// layout.js gives the far windows in world metres: back to hall units, so they grow once, with the hall
const shrink = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v / SK]));
const WIN = !BIG ? WINW : { rose: shrink(WINW.rose), lancets: WINW.lancets.map(shrink), low: WINW.low.map(shrink) };
const LANCET_H = 1.65, LOW_H = 1.1;
const TILT = 0.62;                               // rune plates lean back so the high camera can read them
const NB = 8, NRUNE = RUNES_SIDE * 2 + RUNES_FAR;

/* ---------- geometry builder ---------- */
class Build {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; this.m = new THREE.Matrix4(); this.v = new THREE.Vector3(); this.w = new THREE.Vector3(); this.jit = 0; }
  at(x = 0, y = 0, z = 0, ry = 0, rx = 0) { this.m.makeRotationFromEuler(new THREE.Euler(rx, ry, 0, 'YXZ')).setPosition(x, y, z); return this; }
  vert(P, N, col, uv) {
    const p = this.v.set(P[0], P[1], P[2]).applyMatrix4(this.m), n = this.w.set(N[0], N[1], N[2]).transformDirection(this.m);
    this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z); this.c.push(col[0], col[1], col[2]);
    if (uv) this.u.push(uv[0], uv[1]);
    else { const a = Math.abs(n.x), b = Math.abs(n.y), c = Math.abs(n.z); if (b > a && b > c) this.u.push(p.x / 3, p.z / 3); else if (a > c) this.u.push(p.z / 3, p.y / 3); else this.u.push(p.x / 3, p.y / 3); }
    return this.p.length / 3 - 1;
  }
  tri(a, b, c) { // winding always follows the given normal
    const p = this.p, n = this.n, q = (i, k) => p[i * 3 + k];
    const ux = q(b, 0) - q(a, 0), uy = q(b, 1) - q(a, 1), uz = q(b, 2) - q(a, 2), vx = q(c, 0) - q(a, 0), vy = q(c, 1) - q(a, 1), vz = q(c, 2) - q(a, 2);
    const d = (uy * vz - uz * vy) * (n[a * 3] + n[b * 3] + n[c * 3]) + (uz * vx - ux * vz) * (n[a * 3 + 1] + n[b * 3 + 1] + n[c * 3 + 1]) + (ux * vy - uy * vx) * (n[a * 3 + 2] + n[b * 3 + 2] + n[c * 3 + 2]);
    if (d >= 0) this.i.push(a, b, c); else this.i.push(a, c, b);
  }
  quad(A, B, C, D, N, col, uvs) {
    const f = (P, k) => this.vert(P, Array.isArray(N[0]) ? N[k] : N, col, uvs && uvs[k]);
    const a = f(A, 0), b = f(B, 1), c = f(C, 2), d = f(D, 3); this.tri(a, b, c); this.tri(a, c, d);
  }
  box(cx, cy, cz, sx, sy, sz, col, ch = 0.02) { // chamfered box
    const h = [sx / 2, sy / 2, sz / 2], C = [cx, cy, cz]; ch = Math.min(ch, h[0] * .6, h[1] * .6, h[2] * .6); if (Math.min(sx, sy, sz) < .06) ch = 0; // too thin for a bevel to show
    const P = (s, ax) => s.map((v, k) => C[k] + v * (h[k] - (k === ax ? 0 : ch)));
    for (let ax = 0; ax < 3; ax++) for (const s of [-1, 1]) {
      const a = (ax + 1) % 3, b = (ax + 2) % 3, V = (i, j) => { const q = [0, 0, 0]; q[ax] = s; q[a] = i; q[b] = j; return P(q, ax); }, N = [0, 0, 0]; N[ax] = s;
      this.quad(V(-1, -1), V(1, -1), V(1, 1), V(-1, 1), N, col);
      if (ch > 0) for (const t of [-1, 1]) { // edge between ax=s and a=t, running along b
        const E = (axis, j) => { const q = [0, 0, 0]; q[ax] = s; q[a] = t; q[b] = j; return P(q, axis); }, M = [0, 0, 0]; M[ax] = s * .707; M[a] = t * .707;
        this.quad(E(ax, -1), E(ax, 1), E(a, 1), E(a, -1), M, col);
      }
    }
    if (ch > 0) for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) { const N = [x * .577, y * .577, z * .577], q = [x, y, z]; this.tri(this.vert(P(q, 0), N, col), this.vert(P(q, 1), N, col), this.vert(P(q, 2), N, col)); }
  }
  lathe(prof, cx, cz, seg, col, colFn) { // prof [[r,y]..] smooth along the turn, hard where the profile bends hard
    for (let k = 0; k < prof.length - 1; k++) {
      const [r0, y0] = prof[k], [r1, y1] = prof[k + 1], l = Math.hypot(r1 - r0, y1 - y0) || 1, nr = (y1 - y0) / l, ny = -(r1 - r0) / l, c = colFn ? colFn((y0 + y1) / 2) : col;
      const ids = [];
      for (let s = 0; s <= seg; s++) { const a = s / seg * TAU, x = Math.cos(a), z = Math.sin(a), uu = a * Math.max(r0, r1) / 3; ids.push(this.vert([cx + x * r0, y0, cz + z * r0], [x * nr, ny, z * nr], c, [uu, y0 / 3]), this.vert([cx + x * r1, y1, cz + z * r1], [x * nr, ny, z * nr], c, [uu, y1 / 3])); }
      for (let s = 0; s < seg; s++) { const a = ids[s * 2], b = ids[s * 2 + 1], d = ids[s * 2 + 2], e = ids[s * 2 + 3]; if (r0 > 1e-4) this.tri(a, b, d); if (r1 > 1e-4) this.tri(b, e, d); }
    }
  }
  sweep(pts, N, prof, closed, col) { // planar path, plane normal N, closed profile polygon in (side, N)
    const n = pts.length, m = prof.length; let ar = 0; for (let k = 0; k < m; k++) { const a = prof[k], b = prof[(k + 1) % m]; ar += a[0] * b[1] - a[1] * b[0]; } const sg = ar > 0 ? 1 : -1;
    const fr = pts.map((p, i) => {
      const a = pts[closed ? (i - 1 + n) % n : Math.max(0, i - 1)], b = pts[closed ? (i + 1) % n : Math.min(n - 1, i + 1)];
      let t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; const l = Math.hypot(...t) || 1; t = t.map((v) => v / l);
      return [N[1] * t[2] - N[2] * t[1], N[2] * t[0] - N[0] * t[2], N[0] * t[1] - N[1] * t[0]];
    });
    for (let k = 0; k < m; k++) {
      const a = prof[k], b = prof[(k + 1) % m], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ns = (b[1] - a[1]) / l * sg, nb = -(b[0] - a[0]) / l * sg, ids = []; let run = 0;
      for (let i = 0; i < n + (closed ? 1 : 0); i++) {
        const j = i % n, p = pts[j], S = fr[j]; if (i) { const q = pts[(i - 1) % n]; run += Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); }
        const nn = [0, 1, 2].map((x) => S[x] * ns + N[x] * nb);
        for (const [e, o] of [[a, 0], [b, .06]]) ids.push(this.vert([0, 1, 2].map((x) => p[x] + S[x] * e[0] + N[x] * e[1]), nn, col, [run / 3, k * .13 + o]));
      }
      for (let i = 0; i < ids.length / 2 - 1; i++) { this.tri(ids[i * 2], ids[i * 2 + 1], ids[i * 2 + 2]); this.tri(ids[i * 2 + 1], ids[i * 2 + 3], ids[i * 2 + 2]); }
    }
  }
  bar(a, b, r, col, sides = 6) { // straight round-ish bar between two points
    const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), h = Math.abs(d.y) > .9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0), N = h.cross(d).normalize();
    this.sweep([a, b], [N.x, N.y, N.z], poly(r, sides), false, col);
  }
  geo(geom, col) { const g = geom.index ? geom.toNonIndexed() : geom, p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i += 3) { const v = [0, 1, 2].map((k) => this.vert([p.getX(i + k), p.getY(i + k), p.getZ(i + k)], [n.getX(i + k), n.getY(i + k), n.getZ(i + k)], col)); this.tri(...v); } geom.dispose(); }
  cull(hid) { // drop triangles no camera inside the hall can see: hid(x, y, nx, ny, nz) true for all three corners
    const p = this.p, n = this.n, k = (i) => hid(p[i * 3], p[i * 3 + 1], n[i * 3], n[i * 3 + 1], n[i * 3 + 2]), out = [];
    for (let t = 0; t < this.i.length; t += 3) { const a = this.i[t], b = this.i[t + 1], c = this.i[t + 2]; if (!(k(a) && k(b) && k(c))) out.push(a, b, c); } this.i = out; return this;
  }
  done(stone) {
    grow(this.p); if (BIG && stone) this.u = this.u.map((v) => v * SK); // stone courses keep their real size
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); return g;
  }
}
const poly = (r, n, rn = r) => Array.from({ length: n }, (_, k) => { const a = (k + .5) / n * TAU; return [Math.cos(a) * r, Math.sin(a) * rn]; });
const mould = (w, d) => [[-w, 0], [-w, d * .35], [-w * .62, d * .5], [-w * .5, d * .85], [-w * .15, d], [w * .15, d], [w * .5, d * .85], [w * .62, d * .5], [w, d * .35], [w, 0]];
const circle = (x, y, z, r, n) => Array.from({ length: n }, (_, k) => [x + Math.cos(k / n * TAU) * r, y + Math.sin(k / n * TAU) * r, z]);
// pointed opening: sill y0, apex y1, half width a, arch height H
function arch(x, a, y0, y1, H, n = 9) {
  const r = (a * a + H * H) / (2 * a), ys = y1 - H, t = Math.atan2(H, r - a), out = [[x - a, y0]];
  for (let k = 0; k <= n; k++) { const q = k / n * t; out.push([x - a + r - Math.cos(q) * r, ys + Math.sin(q) * r]); }
  for (let k = n - 1; k >= 0; k--) { const q = k / n * t; out.push([x + a - r + Math.cos(q) * r, ys + Math.sin(q) * r]); }
  out.push([x + a, y0]); return out;
}
const OPEN = [...WIN.lancets.map((l) => ({ ...l, H: LANCET_H, big: true })), ...WIN.low.map((l) => ({ ...l, H: LOW_H }))];

/* ---------- painters ---------- */
function trace(g, pts) { g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); }
// The school wren: plump body, cocked tail, thin beak, arrow behind. Unit size, y up, own drawing.
export function drawWren(g, x, y, s, arrow = true) {
  g.save(); g.translate(x, y); g.scale(s, s); g.lineCap = 'round';
  if (arrow) { g.lineWidth = .07; g.beginPath(); g.moveTo(-1.02, -.62); g.lineTo(.98, .66); g.stroke(); g.beginPath(); g.moveTo(1.16, .78); g.lineTo(.86, .74); g.lineTo(.99, .52); g.closePath(); g.fill(); for (const k of [0, .13, .26]) { g.beginPath(); g.moveTo(-1.02 + k, -.62 + k * .64); g.lineTo(-1.18 + k, -.54 + k * .64); g.moveTo(-1.02 + k, -.62 + k * .64); g.lineTo(-.99 + k, -.8 + k * .64); g.stroke(); } }
  g.beginPath(); g.moveTo(.86, .36); g.quadraticCurveTo(.66, .44, .54, .46); g.bezierCurveTo(.46, .62, .2, .62, .1, .42); g.bezierCurveTo(-.02, .24, -.22, .2, -.36, .14);
  g.lineTo(-.5, .84); g.quadraticCurveTo(-.62, .9, -.7, .8); g.lineTo(-.6, .02); g.bezierCurveTo(-.54, -.34, -.2, -.5, .1, -.44); g.bezierCurveTo(.44, -.36, .58, .0, .54, .3); g.quadraticCurveTo(.68, .32, .86, .36); g.closePath(); g.fill();
  g.lineWidth = .045; g.beginPath(); g.moveTo(-.04, -.4); g.lineTo(0, -.6); g.lineTo(-.14, -.63); g.moveTo(0, -.6); g.lineTo(.14, -.62); g.moveTo(.14, -.4); g.lineTo(.2, -.58); g.lineTo(.08, -.62); g.moveTo(.2, -.58); g.lineTo(.33, -.6); g.stroke();
  g.restore();
}
function paintWindows(W, aniso) {
  const H = Math.round(W * 13 / 21), cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'), s = W / 21, rnd = mulberry32(4711);
  g.setTransform(s, 0, 0, -s, 10.5 * s, H);
  const mix = (hex, j = .1) => { const c = new THREE.Color(hex), k = 1 - rnd() * j; const o = new THREE.Color(c.r * k, c.g * k, c.b * k * (1 - rnd() * j * .5)); return '#' + o.getHexString(); };
  const cell = (pts, hex, lw = .034) => { trace(g, pts); g.fillStyle = mix(hex, .3); g.fill(); g.globalCompositeOperation = 'destination-out'; g.lineWidth = lw; g.strokeStyle = '#000'; g.stroke(); g.globalCompositeOperation = 'source-over'; };
  const HON = 0xffe3ad, AMB = 0xffc878, ROSE = 0xf7aeb0, LIL = 0xdccfff, BLUE = 0x7fa6f2, TEAL = 0xa9e6dc, PALE = 0xfff1dc;
  const sector = (cx, cy, r0, r1, a0, a1, n = 6) => { const o = []; for (let k = 0; k <= n; k++) { const a = a0 + (a1 - a0) * k / n; o.push([cx + Math.cos(a) * r1, cy + Math.sin(a) * r1]); } for (let k = n; k >= 0; k--) { const a = a0 + (a1 - a0) * k / n; o.push([cx + Math.cos(a) * r0, cy + Math.sin(a) * r0]); } return o; };
  const disc = (x, y, r) => circle(x, y, 0, r, 28);
  // rose
  const { x: rx, y: ry, r: R } = WIN.rose, st = TAU / 12;
  g.save(); trace(g, disc(rx, ry, R).length && circle(rx, ry, 0, R, 90)); g.clip();
  for (let k = 0; k < 24; k++) { cell(sector(rx, ry, 1.95, 2.5, k * st / 2, (k + 1) * st / 2), k % 4 < 2 ? LIL : TEAL); cell(sector(rx, ry, 2.45, 2.95, k * st / 2, (k + 1) * st / 2), k % 2 ? BLUE : LIL); }
  for (let k = 0; k < 48; k++) cell(sector(rx, ry, 2.86, 3.12, k * st / 4, (k + 1) * st / 4, 2), k % 4 === 0 ? AMB : BLUE);
  for (let k = 0; k < 12; k++) {
    const a = k * st, ca = Math.cos(a), sa = Math.sin(a), P = (r, t) => [rx + ca * r - sa * t, ry + sa * r + ca * t];
    for (const q of [-1, 1]) cell(sector(rx, ry, .9, 1.97, a, a + q * st / 2, 4), k % 2 ? LIL : PALE);
    for (const q of [-1, 1]) { cell([P(.92, 0), P(1.3, q * .17), P(1.62, q * .24), P(1.62, 0)], k % 2 ? HON : ROSE); cell([P(1.62, 0), P(1.62, q * .24), P(1.8, q * .14), P(1.94, 0)], k % 2 ? AMB : HON); }
    const c = P(2.49, 0); for (let j = 0; j < 6; j++) cell(sector(c[0], c[1], .17, .46, a + j * TAU / 6, a + (j + 1) * TAU / 6, 4), k % 2 ? (j % 2 ? ROSE : HON) : (j % 2 ? AMB : PALE)); cell(disc(c[0], c[1], .17), k % 2 ? AMB : ROSE);
  }
  for (let k = 0; k < 24; k++) cell(sector(rx, ry, .74, .92, k * st / 2, (k + 1) * st / 2, 2), k % 2 ? BLUE : HON);
  for (let k = 0; k < 8; k++) cell(sector(rx, ry, .001, .74, k * TAU / 8 + .2, (k + 1) * TAU / 8 + .2, 5), k % 2 ? PALE : HON, .02);
  g.globalCompositeOperation = 'destination-out'; g.fillStyle = g.strokeStyle = '#000'; drawWren(g, rx, ry - .02, .56); g.globalCompositeOperation = 'source-over'; g.restore();
  // lancets and low arches: diamond quarries, coloured border, medallions
  OPEN.forEach((o, w) => {
    g.save(); trace(g, arch(o.x, o.w / 2, o.y0, o.y1, o.H, 14)); g.clip();
    const q = o.big ? .3 : .26;
    for (let j = 0; j * q < o.y1 - o.y0 + q; j++) for (let i = -5; i <= 5; i++) { const cx = o.x + (i + (j % 2) / 2) * q, cy = o.y0 + j * q; cell([[cx - q / 2, cy], [cx, cy - q], [cx + q / 2, cy], [cx, cy + q]], rnd() < .34 ? [ROSE, TEAL, LIL, BLUE][rnd() * 4 | 0] : rnd() < .62 ? PALE : HON, .022); }
    if (o.big) {
      for (const sd of [-1, 1]) for (let m = 0; m < 4; m++) {
        const cx = o.x + sd * .475, cy = 2.75 + m * 1.12, hue = [ROSE, TEAL, AMB, LIL][(m + w) % 4];
        for (let j = 0; j < 8; j++) cell(sector(cx, cy, .2, .36, j * TAU / 8, (j + 1) * TAU / 8, 3), j % 2 ? hue : BLUE, .026); cell(disc(cx, cy, .2), PALE, .026);
        g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; const k = (m + w * 2 + (sd > 0)) % 4; g.beginPath(); // moon, star, leaf, key
        if (k === 0) { g.arc(cx, cy, .12, .9, TAU - .9); g.arc(cx + .05, cy, .09, TAU - 1.1, 1.1, true); } else if (k === 1) for (let j = 0; j < 10; j++) { const a = j * PI / 5, r = j % 2 ? .05 : .14; g[j ? 'lineTo' : 'moveTo'](cx + Math.sin(a) * r, cy + Math.cos(a) * r); }
        else if (k === 2) { g.moveTo(cx, cy - .15); g.quadraticCurveTo(cx + .15, cy, cx, cy + .15); g.quadraticCurveTo(cx - .15, cy, cx, cy - .15); } else { g.arc(cx, cy + .07, .06, 0, TAU); g.rect(cx - .015, cy - .14, .03, .16); g.rect(cx, cy - .13, .07, .03); }
        g.fill(); g.globalCompositeOperation = 'source-over';
      }
      for (let j = 0; j < 8; j++) cell(sector(o.x, 7.5, .1, .4, j * TAU / 8, (j + 1) * TAU / 8, 3), j % 2 ? AMB : ROSE); cell(disc(o.x, 7.5, .11), BLUE);
    } else { for (let j = 0; j < 9; j++) cell(sector(o.x, o.y0, .3, .72, j * PI / 9, (j + 1) * PI / 9, 3), j % 2 ? AMB : ROSE); cell(sector(o.x, o.y0, .01, .3, 0, PI, 8), HON); }
    g.globalCompositeOperation = 'source-over'; g.restore();
  });
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t;
}
function stoneTextures(S) { // 3 m tile, 6 courses of worn ashlar: colour + normal, roughness in colour alpha is not needed
  const h = new Float32Array(S * S), col = new Uint8Array(S * S * 4), nor = new Uint8Array(S * S * 4), rnd = mulberry32(99), rows = 6, cols = 4;
  const tone = Array.from({ length: rows * cols }, () => rnd()), off = Array.from({ length: rows }, (_, r) => (r % 2) * .5 + rnd() * .25);
  const wrapN = (x, y, f, s) => { // tileable value noise via blend at the seam
    const u = x / S * f, v = y / S * f, bx = smooth(.86, 1, x / S), by = smooth(.86, 1, y / S), a = noise2(u, v, s), b = noise2(u - f, v, s), c = noise2(u, v - f, s), d = noise2(u - f, v - f, s); return (a + (b - a) * bx) * (1 - by) + (c + (d - c) * bx) * by; };
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const v = y / S * rows, r = Math.floor(v), u = (x / S * cols + off[r]) % cols, c = Math.floor(u), n1 = wrapN(x, y, 9, 1), n2 = wrapN(x, y, 42, 2), n3 = wrapN(x, y, 130, 3);
    const ed = Math.min((u - c) * .75, (c + 1 - u) * .75, (v - r) * .5, (r + 1 - v) * .5) + (n2 - .5) * .022, j = smooth(.006, .034, ed), t = tone[r * cols + c], pit = smooth(.72, .9, n2 * .6 + n3 * .4);
    h[y * S + x] = j * 1.0 + n1 * .35 + n2 * .22 + n3 * .1 - pit * .5 + t * .15;
    const L = (.5 + .5 * j) * (.72 + .24 * t + .2 * (n1 - .5) + .16 * (n2 - .5) + .08 * (n3 - .5)) * (1 - pit * .25), k = (y * S + x) * 4;
    col[k] = clamp(L * 262, 0, 255); col[k + 1] = clamp(L * (250 + 8 * t), 0, 255); col[k + 2] = clamp(L * (244 + 22 * (1 - t)), 0, 255); col[k + 3] = 255;
  }
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const g = (a, b) => h[((b + S) % S) * S + (a + S) % S], dx = (g(x - 1, y) - g(x + 1, y)) * 1.25, dy = (g(x, y - 1) - g(x, y + 1)) * 1.25, l = Math.hypot(dx, dy, 1), k = (y * S + x) * 4; nor[k] = (dx / l * .5 + .5) * 255; nor[k + 1] = (dy / l * .5 + .5) * 255; nor[k + 2] = (1 / l * .5 + .5) * 255; nor[k + 3] = 255; }
  const mk = (d, srgb) => { const t = new THREE.DataTexture(d, S, S); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
  return [mk(col, true), mk(nor)];
}
function paintGlyphs() {
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 512; const g = cv.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 512); g.lineCap = g.lineJoin = 'round';
  MARKS.forEach((def, i) => {
    const path = new Path2D(def), draw = () => g.stroke(path);
    g.setTransform(1, 0, 0, 1, (i % 8) * 128 + 64, (i / 8 | 0) * 128 + 64); g.globalCompositeOperation = 'lighter';
    g.strokeStyle = '#ff0000'; g.lineWidth = 7; draw();
    g.save(); g.beginPath(); g.rect(-63, -63, 126, 126); g.clip(); for (const [w, a] of [[36, .1], [28, .12], [21, .15], [15, .2], [10, .3]]) { g.strokeStyle = `rgba(0,255,0,${a})`; g.lineWidth = w; draw(); } g.restore();
  });
  const t = new THREE.CanvasTexture(cv); t.anisotropy = 4; return t;
}
function paintBanner() { // left half plum, right half teal; bottom strip = motto
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 1024; const g = cv.getContext('2d'), rnd = mulberry32(5);
  [['#4a1f49', '#6d2f5c'], ['#143f49', '#1f6064']].forEach(([a, b], i) => {
    const x0 = i * 512; const gr = g.createLinearGradient(0, 0, 0, 860); gr.addColorStop(0, b); gr.addColorStop(1, a); g.fillStyle = gr; g.fillRect(x0, 0, 512, 860);
    g.globalAlpha = .1; for (let k = 0; k < 420; k++) { g.fillStyle = rnd() < .5 ? '#000' : '#fff'; g.fillRect(x0 + rnd() * 512, rnd() * 860, 1.5, 60 + rnd() * 200); } g.globalAlpha = 1;
    g.save(); g.translate(x0 + 256, 330); g.scale(1, -1); g.strokeStyle = g.fillStyle = '#eebd62';
    g.lineWidth = 9; g.beginPath(); g.arc(0, 0, 178, 0, TAU); g.stroke(); g.lineWidth = 4; g.beginPath(); g.arc(0, 0, 128, 0, TAU); g.stroke();
    for (let k = 0; k < 12; k++) { const q = k * TAU / 12; g.beginPath(); g.arc(Math.cos(q) * 152, Math.sin(q) * 152, 19, 0, TAU); g.stroke(); }
    drawWren(g, 0, 4, 100); g.restore();
    g.strokeStyle = '#d9a24c'; g.lineWidth = 10; g.strokeRect(x0 + 24, -20, 464, 900); g.lineWidth = 3; g.strokeRect(x0 + 42, -20, 428, 900);
    for (let k = 0; k < 5; k++) { g.save(); g.translate(x0 + 256, 580 + k * 44); g.rotate(PI / 4); const z = 18 - k * 2.6; g.strokeRect(-z / 2, -z / 2, z, z); g.restore(); }
  });
  g.fillStyle = '#000'; g.fillRect(0, 880, 1024, 144); g.fillStyle = '#ffc870'; g.font = '600 62px "Palatino Linotype",Palatino,"Book Antiqua",Georgia,serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const s = 'MEND WHAT YOU BREAK', gap = 8, ws = [...s].map((c) => g.measureText(c).width + gap), tot = ws.reduce((a, b) => a + b, 0), k = Math.min(1, 960 / tot); g.save(); g.translate(512 - tot * k / 2, 952); g.scale(k, 1); let x = 0; [...s].forEach((c, i) => { g.fillText(c, x + ws[i] / 2, 0); x += ws[i]; }); g.restore();
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

/* ---------- shared GLSL ---------- */
const glf = (v) => (Number.isInteger(v) ? v + '.' : String(v));
const LAMP_SMALL = /* glsl */`
uniform float uLamp; uniform vec3 uSunDir;
float r_l1(vec3 d, vec3 n, float k){ float q=dot(d,d); return (.55-.45*dot(n,d)/sqrt(q+.02))/(1.+k*q); }
vec3 roomLamps(vec3 p, vec3 n){
  vec3 d=vec3(abs(p.x)-9.6,p.y-4.3,mod(p.z+1.9+2.15,4.3)-2.15); vec3 m=vec3(n.x*sign(p.x),n.y,n.z);
  float s=r_l1(d,m,1.6)*smoothstep(-9.4,-7.6,p.z)*(1.-smoothstep(${(END - 2.5).toFixed(2)},${(END - .7).toFixed(2)},p.z));
  if(p.z<-6.){ float ax=abs(p.x); s+=r_l1(vec3(ax-1.1,p.y-2.85,p.z+10.05),m,3.2)*.8+r_l1(vec3(ax-6.3,p.y-3.1,p.z+10.0),m,2.2); }
  return vec3(1.,.50,.19)*s*uLamp; }
vec3 roomEnv(vec3 r){ // cheap dusk hall reflection
  float h=r.y; vec3 c=mix(vec3(.05,.035,.08),vec3(.20,.17,.46),smoothstep(-.25,.75,h));
  float f=max(-r.z,0.); c+=vec3(1.5,.62,.42)*f*f*exp(-(h-.2)*(h-.2)*7.); c+=vec3(5.,2.7,1.1)*pow(max(dot(r,uSunDir),0.),14.); c+=vec3(.5,.24,.1)*exp(-h*h*30.)*(1.-f); return c; }`;
const LAMP_GLSL = !BIG ? LAMP_SMALL : LAMP_SMALL // Big: ask in Small-hall units, the hall's own far wall at z -10.5
  .replace('vec3 d=vec3(', `p=vec3(p.x,p.y,p.z-(${Z0.toFixed(1)}))/${SK.toFixed(6)}-vec3(0.,0.,10.5); vec3 d=vec3(`)
  .replace('mod(p.z+1.9+2.15,4.3)-2.15', `mod(p.z+${(10.5 + BAY / 2).toFixed(4)},${BAY.toFixed(4)})-${(BAY / 2).toFixed(4)}`)
  .replace(`smoothstep(${(END - 2.5).toFixed(2)},${(END - .7).toFixed(2)},p.z)`, `smoothstep(${(NBAY * BAY - 13).toFixed(2)},${(NBAY * BAY - 11.2).toFixed(2)},p.z)`);
const FLASH_GLSL = /* glsl */`
uniform vec4 uFlash[3];
vec3 roomFlash(vec3 p){ vec3 c=vec3(0.); for(int i=0;i<3;i++){ vec4 f=uFlash[i]; if(f.w>2.5) continue; float d=distance(p,f.xyz), r=d-f.w*7.; c+=vec3(.16,.9,.75)*(exp(-d*d*5.)*4.*exp(-f.w*3.5)+exp(-r*r*10.)*1.1*exp(-f.w*2.8)); } return c; }`;
const CRACK_GLSL = /* glsl */`
uniform vec4 uCrack[${NB}]; uniform float uHeal;
float r_h(float n){ return fract(sin(n*91.345)*47453.5); }
vec2 roomCrack(vec3 p, vec3 n){ // x line, y heat
  vec2 o=vec2(0.); for(int i=0;i<${NB};i++){ vec4 k=uCrack[i]; if(k.w>900.) continue; vec3 d=p-k.xyz; float r3=dot(d,d); if(r3>1.7) continue;
    vec2 q=abs(n.x)>.6?d.zy:(abs(n.y)>.75?d.xz:d.xy); float r=length(q)+1e-4, R=1.15*(1.-exp(-k.w*11.))*uHeal, sd=k.x*3.1+k.z*1.7;
    float kink=abs(fract(r*2.7+sd)-.5)*1.1+abs(fract(r*7.3+sd*2.)-.5)*.3; float a=mod(atan(q.y,q.x)/6.2831853*11.+kink+sd,11.), c=floor(a), h=r_h(c+floor(sd*7.)), w=.0012+.0022*max(1.-r*1.2,0.); float lim=R*(.35+.65*h);
    float dl=abs(fract(a)-.5-(h-.5)*.6)*.571*r, aa=length(fwidth(q))*.6+.0008; float l=(1.-smoothstep(w,w+aa,dl))*step(r,lim);
    float g=abs(fract(r*4.2+h*.8)-.5)/4.2; l=max(l,(1.-smoothstep(w*.7,w*.7+aa,g))*step(r,lim*.72)*step(.35,r_h(c*3.+floor(r*4.2+h*.8))));
    o.x=max(o.x,l); o.y+=l*exp(-k.w*2.4)*3.+exp(-r*r*22.)*exp(-k.w*2.5)*uHeal; } return o; }`;

export function createRoom(ctx) {
  const { scene, bus, U } = ctx, A = ctx.api.atmos, hasSun = !!A?.ATMOS_GLSL, aniso = Math.min(4, ctx.renderer.capabilities.getMaxAnisotropy());
  const own = {
    uLamp: { value: 1 }, uFlash: { value: [0, 1, 2].map(() => new THREE.Vector4(0, -50, 0, 9)) }, uCrack: { value: Array.from({ length: NB }, () => new THREE.Vector4(0, -50, 0, 999)) }, uHeal: { value: 1 },
    uRune: { value: new Float32Array(BIG ? 1 : NRUNE) }, uOver: { value: 1 }, uPull: { value: 0 },
  };
  U.uWinTex.value = paintWindows(1024, aniso);
  const winHi = ctx.tier === 0 ? U.uWinTex.value : paintWindows(2048, aniso);
  const room = new THREE.Group(); room.name = 'room'; const overhead = new THREE.Group(); overhead.name = 'overhead'; room.add(overhead); scene.add(room);

  /* materials */
  const patch = (mat, key, frag, head = '', vert = '') => {
    mat.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { uWinTexR: U.uWinTex, uTimeR: U.uTime, uSunDir: s.uniforms.uSunDir || U.uSunDir, uLamp: own.uLamp, uFlash: own.uFlash, uOver: own.uOver });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying highp vec3 vRoomP; uniform float uTimeR;').replace('#include <begin_vertex>', '#include <begin_vertex>\n' + vert).replace('#include <project_vertex>', '#include <project_vertex>\nvRoomP=(modelMatrix*vec4(transformed,1.)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying highp vec3 vRoomP; uniform sampler2D uWinTexR; uniform float uTimeR; uniform float uOver;\n//ROOMHEAD').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{ vec3 rN=inverseTransformDirection(normal,viewMatrix); vec3 rV=normalize(vRoomP-cameraPosition);\n' + frag + '}');
    };
    mat.customProgramCacheKey = () => 'room-' + key;
    A?.atmos?.(mat, { sun: true });
    // atmos declares uSunDir itself: add our helpers last, and drop the double declaration
    const prev = mat.onBeforeCompile; mat.onBeforeCompile = function (s, r) {
      prev.call(this, s, r); const has = /uniform\s+(?:highp\s+)?vec3\s+uSunDir\s*;/.test(s.fragmentShader.replace('//ROOMHEAD', '')); s.uniforms.uSunDir = U.uSunDir;
      const lib = has ? LAMP_GLSL.replace('uniform vec3 uSunDir;', '').replace(/uSunDir/g, 'uSunDirR').replace('uniform float uLamp;', 'uniform float uLamp; uniform vec3 uSunDirR;') : LAMP_GLSL; s.uniforms.uSunDirR = U.uSunDir;
      s.fragmentShader = s.fragmentShader.replace('//ROOMHEAD', lib + FLASH_GLSL + head);
    };
    const ck = mat.customProgramCacheKey; mat.customProgramCacheKey = function () { return 'room-' + key + '|' + ck.call(this); };
    return mat;
  };
  // Big: the light round the far windows is looked up where it sits in the Small hall
  const hallUnits = (f) => !BIG ? f : f.replace('smoothstep(-8.6,-10.2,vRoomP.z)', `smoothstep(-8.6,-10.2,(vRoomP.z-(${Z0.toFixed(1)}))/${SK.toFixed(6)}-10.5)`)
    .replace('vec2((vRoomP.x+10.5)/21.,vRoomP.y/13.)', `vec2(vRoomP.x/${(21 * SK).toFixed(4)}+.5,vRoomP.y/${ROOM.ridge.toFixed(4)})`).replace('step(vRoomP.z,-10.48)', `step(vRoomP.z,${(Z0 + .04).toFixed(2)})`);
  const [stC, stN] = stoneTextures(ctx.tier === 0 ? 256 : 512);
  const stoneMat = patch(new THREE.MeshStandardMaterial({ map: stC, normalMap: stN, normalScale: new THREE.Vector2(.9, .9), vertexColors: true, roughness: .86, metalness: 0 }), 'stone', hallUnits(/* glsl */`
    float farK=smoothstep(-8.6,-10.2,vRoomP.z); vec2 wuv=vec2((vRoomP.x+10.5)/21.,vRoomP.y/13.);
    vec4 wb=textureLod(uWinTexR,wuv,5.2), wc=textureLod(uWinTexR,wuv,6.6);   // light bleeding round the windows
    vec3 bleed=(wb.rgb*wb.a*vec3(.50,.27,.24)+wc.rgb*vec3(.12,.08,.16))*farK; float rev=1.+2.2*smoothstep(.5,.95,1.-abs(rN.z))*step(vRoomP.z,-10.48);
    float low=smoothstep(2.6,0.,vRoomP.y), mn=texture2D(map,vRoomP.xy*.21+vRoomP.zz*.17).g; float moss=smoothstep(.55,.8,low*.75+mn*.45)*smoothstep(-.4,.7,rN.y+low*.6);
    diffuseColor.rgb*=mix(vec3(.62,.60,.72),vec3(.9,.86,.84),mn); diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.35*low),vec3(.035,.075,.03)*(.6+mn),moss*.75);
    totalEmissiveRadiance+=diffuseColor.rgb*(bleed*rev+roomLamps(vRoomP,rN)*1.9+roomFlash(vRoomP)*.35);`));
  const METAL_FRAG = /* glsl */`
    float fr=pow(1.-max(dot(-rV,rN),0.),4.); vec3 rr=reflect(rV,rN); float wear=texture2D(map,vRoomP.xy*.9+vRoomP.zz*.7).g;
    diffuseColor.rgb*=mix(vec3(.62,.80,.72),vec3(1.12),smoothstep(.35,.85,wear)); vec3 sp=mix(diffuseColor.rgb,vec3(1.),fr*.35);
    totalEmissiveRadiance+=sp*(roomEnv(rr)*(.32+.4*wear)+roomLamps(vRoomP,normalize(rN+rr*.6))*1.3)+roomFlash(vRoomP)*(.25+2.*diffuseColor.rgb);`;
  const wear = (() => { const n = 128, d = new Uint8Array(n * n * 4), b = (x, y) => fbm2(x / n * 7, y / n * 7, 4, 31); // soft tarnish, tiles by cross blend
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x / n, w = y / n, v = (b(x, y) * (1 - u) + b(x - n, y) * u) * (1 - w) + (b(x, y - n) * (1 - u) + b(x - n, y - n) * u) * w, k = clamp((v - .47) * 3.2 + .72, .3, 1) * 255; d.set([k, k, k, 255], (y * n + x) * 4); }
    const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t; })();
  const metal = (key, extra = '') => patch(new THREE.MeshStandardMaterial({ map: wear, vertexColors: true, roughness: .38, metalness: .55 }), key, METAL_FRAG + extra);
  const metalMat = metal('metal'), overMat = metal('over', 'if(uOver<.995 && fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))>uOver) discard;');
  const add = (geo, mat, o = {}) => { geo.computeBoundingSphere(); const m = new THREE.Mesh(geo, mat); m.castShadow = !!o.cast; m.receiveShadow = !!o.recv; m.renderOrder = o.order || 0; if (o.mirror) m.layers.enable(1); (o.parent || room).add(m); m.matrixAutoUpdate = !!o.move; m.updateMatrix(); return m; };

  // far and near half of a long mesh share their buffers, so the half behind a low camera is culled
  const add2 = (build, mat, o, stone) => {
    const far = build.done(stone), near = far.clone(), P = build.p, ix = [[], []], g2 = [far, near]; near.attributes = { ...far.attributes };
    for (let t = 0; t < build.i.length; t += 3) { const q = build.i.slice(t, t + 3); ix[(P[q[0] * 3 + 2] + P[q[1] * 3 + 2] + P[q[2] * 3 + 2]) / 3 < (BIG ? Z0 + (MIDZ - Z0) * SK : MIDZ) ? 0 : 1].push(...q); }
    g2.forEach((g, k) => { g.setIndex(ix[k]); add(g, mat, o); const b = new THREE.Box3(), w = new THREE.Vector3(); for (const i of ix[k]) b.expandByPoint(w.fromArray(P, i * 3)); b.getBoundingSphere(g.boundingSphere); });
  };

  /* ---- far wall ---- */
  const S = new Build(), M = new Build(), K = new Build(), B = new Build(), O = new Build(), W = new Build(), C = new Build(); // W: flat wall for the mirror only, C: plain boxes, the balustrade in the shadow and mirror passes; stone far, metal walls, stone sides, balustrade metal, overhead metal
  {
    const sh = new THREE.Shape([[-10.7, -.1], [10.7, -.1], [10.7, 9.1], [0, 13.2], [-10.7, 9.1]].map((p) => new THREE.Vector2(...p)));
    const hole = (pts) => sh.holes.push(new THREE.Path(pts.map((p) => new THREE.Vector2(p[0], p[1]))));
    hole(circle(WIN.rose.x, WIN.rose.y, 0, WIN.rose.r, 56)); OPEN.forEach((o) => hole(arch(o.x, o.w / 2, o.y0, o.y1, o.H, 9)));
    S.at(0, 0, Z0 - .7); S.geo(new THREE.ExtrudeGeometry(sh, { depth: .7, bevelEnabled: false }), STONE); W.at(0, 0, Z0); W.geo(new THREE.ShapeGeometry(sh), STONE);
    const z = Z0, F = [0, 0, 1], R = WIN.rose, zt = Z0 - .42; S.at();
    // rose: deep stepped rim, then tracery
    S.sweep(circle(R.x, R.y, z, R.r + .16, 56), F, mould(.19, .24), true, STONE); S.sweep(circle(R.x, R.y, z - .2, R.r - .02, 56), F, poly(.09, 6), true, STONE_D);
    for (let k = 0; k < 16; k++) { const a = (k + .5) / 16 * TAU, r = R.r + .16; S.at(R.x + Math.cos(a) * r, R.y + Math.sin(a) * r, z + .24); S.box(0, 0, 0, .09, .09, .07, STONE, .035); } S.at(); // rim studs
    S.sweep(circle(R.x, R.y, zt, .84, 40), F, poly(.075, 6, .12), true, STONE); S.sweep(circle(R.x, R.y, zt, 1.98, 48), F, poly(.075, 6, .13), true, STONE);
    for (let k = 0; k < 12; k++) {
      const st = TAU / 12, a = k * st, h = a + st / 2, P = (r, q) => [R.x + Math.cos(q) * r, R.y + Math.sin(q) * r, zt];
      S.sweep([P(.88, h), P(1.95, h)], F, poly(.055, 6, .11), false, STONE);
      S.sweep([P(1.5, a - st / 2), P(1.72, a - st * .4), P(1.86, a - st * .22), P(1.95, a), P(1.86, a + st * .22), P(1.72, a + st * .4), P(1.5, a + st / 2)], F, poly(.04, 5, .09), false, STONE);
      S.sweep(circle(...P(2.5, a).slice(0, 2), zt, .5, 18), F, poly(.055, 5, .11), true, STONE);
      S.sweep([P(2.02, h), P(2.36, h)], F, poly(.05, 5, .1), false, STONE); S.sweep([P(2.36, h), P(2.7, h - st * .12), P(3.08, h - st * .2)], F, poly(.035, 5, .08), false, STONE); S.sweep([P(2.36, h), P(2.7, h + st * .12), P(3.08, h + st * .2)], F, poly(.035, 5, .08), false, STONE);
    }
    for (const o of OPEN) {
      const a = o.w / 2, out = arch(o.x, a + .1, o.y0 - .05, o.y1 + .14, o.H + .06, 7).map((p) => [p[0], p[1], z]); S.sweep(out, F, mould(.12, .17), false, STONE);
      S.sweep(arch(o.x, a - .03, o.y0, o.y1 - .05, o.H - .02, 9).map((p) => [p[0], p[1], z - .24]), F, poly(.07, 6), false, STONE_D);
      S.box(o.x, o.y0 - .1, z + .1, o.w + .5, .16, .42, STONE, .05); // sill
      if (o.big) {
        S.sweep([[o.x, o.y0, zt], [o.x, 7.05, zt]], F, poly(.055, 6, .12), false, STONE);
        for (const sd of [-1, 1]) S.sweep(arch(o.x + sd * a / 2, a / 2 - .02, o.y0, 7.02, .78, 6).slice(1, -1).map((p) => [p[0], p[1], zt]), F, poly(.04, 5, .1), false, STONE);
        S.sweep(circle(o.x, 7.5, zt, .43, 22), F, poly(.05, 6, .11), true, STONE);
        M.at(); for (let y = 2.85; y < 6.8; y += 1.12) M.bar([o.x - a, y - .55, zt + .06], [o.x + a, y - .55, zt + .06], .014, IRON, 4);
      } else for (const q of [-.28, .28]) S.sweep([[o.x + q, o.y0, zt], [o.x + q, 3.35, zt]], F, poly(.04, 5, .09), false, STONE);
    }
    // clustered shafts, base plinth, string courses, raking cornice
    for (const x of [-9.35, -6.3, -3.74, 3.74, 6.3, 9.35]) { const top = Math.abs(x) < 4 ? 8.3 : 8.45; column(S, x, z + .1, .13, top, 8); for (const q of [-.19, .19]) column(S, x + q, z + .04, .075, top - .02, 5); S.box(x, .55, z + .12, .74, 1.1, .5, STONE, .06); S.box(x, top + .22, z + .1, .66, .16, .5, STONE, .05); }
    const cour = (x0, x1, y, w, d) => S.sweep([[x0, y, z], [x1, y, z]], F, mould(w, d), false, STONE);
    cour(-10.5, 10.5, 1.62, .06, .16); cour(-10.5, 10.5, 1.0, .05, .12); cour(-10.5, -3.4, 8.95, .11, .22); cour(3.4, 10.5, 8.95, .11, .22);
    S.box(0, .16, z + .1, 21, .36, .42, STONE_D, .08);
    for (const s of [-1, 1]) S.sweep([[s * 10.6, 8.95, z], [0, 13.0, z]], F, mould(.16, .3), false, STONE);
    for (const s of [-1, 1]) for (let k = 1; k < 8; k++) { const t = k / 8; S.at(s * 10.6 * (1 - t), 8.95 + 4.05 * t - .3, z + .08); S.box(0, 0, 0, .17, .2, .18, STONE, .05); } S.at(); // corbels
    // crest boss over the rose
    S.sweep(circle(0, 11.55, z, .44, 32), F, mould(.08, .14), true, STONE);
    for (let k = 0; k < 8; k++) { const a = k * TAU / 8; S.sweep(circle(Math.cos(a) * .62, 11.55 + Math.sin(a) * .62, z, .12, 10), F, mould(.035, .08), true, STONE_D); }
    // far wall lamps
    for (const [x, y] of [[-1.1, 2.6], [1.1, 2.6], [-6.3, 2.85], [6.3, 2.85]]) sconce(M, x, y, z + .02, 0);
  }
  function column(b, x, z, r, top, seg, y0 = 0) {
    b.lathe([[r * 2, y0], [r * 2, y0 + .14], [r * 1.6, y0 + .18], [r * 1.75, y0 + .24], [r * 1.2, y0 + .32], [r, y0 + .4], [r * .96, top * .5 - .06], [r * 1.35, top * .5 - .03], [r * 1.35, top * .5 + .03], [r * .96, top * .5 + .06], [r * .92, top - .42], [r * 1.3, top - .39], [r * 1.02, top - .34], [r * 1.25, top - .18], [r * 1.95, top], [r * 2.05, top + .1], [0, top + .1]], x, z, seg, STONE);
  }
  function sconce(b, x, y, z, ry) { // brass bracket, open cage with two petal wings; the light itself is a sprite
    b.at(x, y, z, ry); b.box(0, .02, .03, .14, .42, .05, BRASS_D, .02);
    b.sweep([[0, -.1, .05], [0, -.16, .16], [0, -.12, .3], [0, 0, .36], [0, .08, .4]], [1, 0, 0], poly(.018, 5), false, BRASS);
    b.lathe([[0, .04], [.05, .06], [.11, .12], [.115, .14], [.1, .15], [0, .13]], 0, .4, 7, BRASS); for (let k = 0; k < 4; k++) { const a = k * PI / 2 + .78, c = Math.cos(a), s = Math.sin(a); b.bar([c * .1, .14, .4 + s * .1], [c * .085, .4, .4 + s * .085], .009, BRASS_D, 4); }
    b.lathe([[.12, .4], [.11, .43], [.05, .5], [.02, .56], [.03, .59], [0, .63]], 0, .4, 8, BRASS);
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const a = .35 + k * .5, l = .26 - k * .05; b.sweep([[s * .09, .12, .4], [s * (.09 + Math.cos(a) * l * .6), .12 + Math.sin(a) * l * .7, .38], [s * (.09 + Math.cos(a) * l), .14 + Math.sin(a) * l * 1.15, .34]], [0, 0, 1], [[-.028, 0], [0, .012], [.028, 0], [0, -.012]], false, BRASS); }
    b.at();
  }

  /* ---- side walls, aisles, near end ---- */
  const G = { p: [], n: [], q: [], k: [], i: [] }; // pane geometry: q = uv metres + size, k = kind, seed
  const pane = (T, P, U1, V1, w, h, kind, seed) => { // centre P, unit axes U1,V1
    const n = [U1[1] * V1[2] - U1[2] * V1[1], U1[2] * V1[0] - U1[0] * V1[2], U1[0] * V1[1] - U1[1] * V1[0]], b = T.p.length / 3;
    for (const [a, c] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { for (let k = 0; k < 3; k++) T.p.push(P[k] + U1[k] * a * w / 2 + V1[k] * c * h / 2); T.n.push(...n); T.q.push(a * w / 2, c * h / 2, w, h); T.k.push(kind, seed); }
    T.i.push(b, b + 1, b + 2, b, b + 2, b + 3);
  };
  const paneGeo = (T) => { grow(T.p); if (BIG) T.q = T.q.map((v) => v * SK); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(T.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(T.n, 3)); g.setAttribute('aQ', new THREE.Float32BufferAttribute(T.q, 4)); g.setAttribute('aK', new THREE.Float32BufferAttribute(T.k, 2)); g.setIndex(T.i); return g; };
  function bay(b, len) { // iron pointed window in local space: x along the wall, z = 0 plane, faces +z
    const a = len / 2 - .3, F = [0, 0, 1]; b.sweep(arch(0, a, 1.2, 8.35, 2.6, 8).map((p) => [p[0], p[1], 0]), F, poly(.075, 6, .1), false, IRON); b.sweep(arch(0, a - .16, 1.2, 8.12, 2.5, 6).map((p) => [p[0], p[1], .02]), F, poly(.022, 3), false, BRASS_D);
    for (const q of [-1, 0, 1]) b.bar([q * a / 2, 1.2, 0], [q * a / 2, q ? 6.1 : 5.7, 0], q ? .026 : .038, IRON, 5);
    for (const s of [-1, 1]) { b.sweep(arch(s * a / 2, a / 2, 1.2, 6.9, 1.5, 5).slice(1, -1).map((p) => [p[0], p[1], 0]), F, poly(.034, 5), false, IRON); b.sweep(circle(s * a / 2, 5.95, 0, .3, 12), F, poly(.022, 3), true, IRON); }
    b.sweep(circle(0, 7.15, 0, .52, 18), F, poly(.036, 4), true, IRON); for (let k = 0; k < 6; k++) { const q = k * TAU / 6; b.sweep(circle(Math.cos(q) * .27, 7.15 + Math.sin(q) * .27, 0, .19, 7), F, poly(.014, 3), true, BRASS_D); }
    b.bar([-a, 3.4, 0], [a, 3.4, 0], .028, IRON, 5); b.bar([-a, 5.2, 0], [a, 5.2, 0], .028, IRON, 5);
    b.bar([-len / 2, 9, 0], [len / 2, 9, 0], .1, IRON, 8); b.bar([-len / 2, 8.72, .03], [len / 2, 8.72, .03], .03, BRASS_D, 5);
    for (let x = -len / 2 + .2; x < len / 2; x += .61) b.sweep(circle(x, 8.86, .03, .11, 5), F, poly(.014, 3), true, BRASS_D);
  }
  for (const s of [-1, 1]) {
    const X = s * 10.45, ry = -s * PI / 2;
    for (let k = 0; k < NBAY; k++) { const zc = FRAMES[k] + BAY / 2; M.at(X, 0, zc, ry); bay(M, BAY); pane(G, [X + s * .03, 5.1, zc], [0, 0, s], [0, 1, 0], BAY, 7.8, 0, k + (s > 0 ? NBAY : 0)); }
    K.at(); K.box(s * 10.5, .55, MIDZ, .5, 1.1, LENZ + .1, STONE_D, .06); K.box(s * 10.42, 1.14, MIDZ, .5, .12, LENZ + .1, STONE, .04);
    FRAMES.forEach((z, k) => {
      if (k === 0) return; const zz = k === NBAY ? END - .2 : z; column(K, s * 10.12, zz, .19, 6.2, 9); for (const q of [-.27, .27]) column(K, s * 10.2, zz + q, .09, 6.18, 5); K.box(s * 10.12, .4, zz, .72, .8, .9, STONE, .08); K.box(s * 10.12, 6.42, zz, .62, .2, .78, STONE, .06);
      if (k < NBAY) sconce(M, s * 9.98, 4.0, z, ry);
    });
    // bed kerbs and soil, side
    if (BIG) continue; // the arena stands where the beds were; 12 m near-end bays would block the aim lens
    K.at(); for (let j = 0; j < 23; j++) K.box(s * 7.55, .19, -7.6 + j * 1.0243, .26, .4, 1.005, STONE, 0); K.box(s * 6.45, .1, (ZN - 6.9) / 2, 2.0, .22, ZN + 6.9, SOIL, .02); K.box(s * 6.45, .19, ZN + .16, 2.42, .4, .28, STONE, .05);
    // near end: iron bay on each side of the open court, seen when the camera looks back
    M.at(s * 8.1, 0, END - .1, PI); M.m.multiply(new THREE.Matrix4().makeScale(1, .62, 1)); bay(M, 4.4); K.at(); K.box(s * 8.1, .5, END, 4.6, 1.0, .4, STONE_D, .06); column(K, s * 5.75, END - .1, .2, 5.6, 10); K.lathe([[.2, 5.7], [.3, 5.8], [.22, 5.95], [.08, 6.2], [.12, 6.28], [0, 6.42]], s * 5.75, END - .1, 10, STONE);
    pane(G, [s * 8.1, 3.4, END - .05], [-1, 0, 0], [0, 1, 0], 4.5, 4.6, 0, 20 + s);
  }
  if (!BIG) {
  for (let j = 0; j < 15; j++) K.box(-7.3 + j * 1.043, .19, -8.65, 1.02, .4, .26, STONE, .05); K.box(0, .1, -7.85, 14.8, .22, 1.5, SOIL, .02);
  for (let j = 0; j < 9; j++) K.box(-4.6 + j * 1.15, .2, END - .1, 1.13, .4, .42, STONE, .06); // low near kerb
  } else { // paving between the arena's outer walls and the glasshouse (world metres, set back into hall units)
    const hz = (z) => Z0 + (z - Z0) / SK, col = STONE_D.map((v) => v * .6);
    const flag = (x0, x1, z0, z1) => { const P = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(([x, z]) => [x / SK, -.01, hz(z)]); K.quad(...P, [0, 1, 0], col); };
    K.at(); flag(ROOM.x0, -17.4, Z0, END); flag(17.4, ROOM.x1, Z0, END); flag(-17.4, 17.4, Z0, YARD.z0 - .4); flag(-17.4, 17.4, ZN + .2, Z0 + (END - Z0) * SK);
  }

  /* ---- roof: hidden from above ---- */
  {
    const F = [0, 0, 1]; O.at();
    for (const z of FRAMES) {
      const curve = [], rnd = 9; for (let k = 0; k <= rnd; k++) { const t = k / rnd, u = 1 - t, bz = (a, b, c, d) => u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d; curve.push([bz(10.2, 10.0, 6.2, 0), bz(6.4, 9.9, 11.3, 12.55), z]); }
      for (const s of [-1, 1]) {
        const c = curve.map((p) => [p[0] * s, p[1], z]); O.sweep(c, F, poly(.1, 6, .13), false, IRON); O.sweep(c.map((p) => [p[0], p[1] - .11, z]), F, poly(.022, 4, .06), false, BRASS_D);
        O.bar([s * 10.5, 9, z], [0, 13, z], .075, IRON, 6);
        for (const [x, y, r] of [[8.75, 9.02, .42], [7.15, 9.88, .23], [9.75, 8.75, .2]]) { O.sweep(circle(s * x, y, z, r, r > .4 ? 16 : 10), F, poly(.028, r > .4 ? 4 : 3), true, IRON); if (r > .4) O.sweep(circle(s * x, y, z, r * .55, 10), F, poly(.016, 3), true, BRASS_D); }
      }
      O.lathe([[0, 11.7], [.05, 11.78], [.1, 11.95], [.22, 12.1], [.26, 12.3], [.2, 12.5], [0, 12.6]], 0, z, 8, BRASS);
    }
    for (const s of [-1, 1]) for (const t of [.25, .5, .75]) O.bar([s * 10.5 * (1 - t), 9 + 4 * t, Z0], [s * 10.5 * (1 - t), 9 + 4 * t, END], .045, IRON, 5);
    O.bar([0, 13, Z0], [0, 13, END], .1, IRON, 6);
    for (const s of [-1, 1]) for (let z = Z0 + BAY / 4; z < END - (BIG ? .01 : 0); z += BAY / 4) O.bar([s * 10.5, 9.03, z], [0, 13.03, z], .02, IRON, 4);
    // lantern chains
    for (const s of [-1, 1]) for (let k = 1; k < NBAY; k++) { const z = FRAMES[k], x = s * 6.6, y = 6.6 + (k % 2) * .7, top = 10.9; for (let j = 0, n = Math.floor((top - y - .75) / .34); j < n; j++) { O.at(x, y + .86 + j * .34, z, j % 2 ? PI / 2 : 0); O.sweep([[0, .195, 0], [.045, .11, 0], [.045, -.11, 0], [0, -.195, 0], [-.045, -.11, 0], [-.045, .11, 0]], F, poly(.009, 3), true, BRASS_D); } lantern(O, x, y, z); }
    const T = { p: [], n: [], q: [], k: [], i: [] }, l = Math.hypot(10.5, 4); for (const s of [-1, 1]) for (let k = 0; k < NBAY; k++) pane(T, [s * 5.25, 11.05, FRAMES[k] + BAY / 2], [0, 0, 1], [-s * 10.5 / l, 4 / l, 0], BAY, l, 3, 30 + k + s * NBAY);
    overhead.userData.panes = paneGeo(T);
  }
  function lantern(b, x, y, z) {
    b.at(x, y, z); b.lathe([[0, -.12], [.03, -.1], [.05, -.04], [.16, 0], [.17, .05], [0, .05]], 0, 0, 6, BRASS); b.lathe([[.21, .5], [.19, .54], [.09, .66], [.05, .72], [.07, .75], [0, .8]], 0, 0, 6, BRASS);
    for (let k = 0; k < 6; k++) { const a = k * TAU / 6, c = Math.cos(a), s = Math.sin(a); b.bar([c * .15, .04, s * .15], [c * .2, .51, s * .2], .012, BRASS_D, 4); } b.at();
  }

  /* ---- balustrade: one module per metre, local x along, z = 0 inner face, +z away from the yard ---- */
  const RU = { p: [], u: [], id: [], n: [] }, runeRnd = mulberry32(2207); let lastG = -1;
  const mtx = new THREE.Matrix4(), vv = new THREE.Vector3(), runeXYZ = new Float32Array(NRUNE * 3);
  const modules = []; if (!BIG) for (let k = 0; k < RUNES_SIDE; k++) modules.push([YARD.x0, YARD.z0 + .5 + k, -PI / 2]); if (!BIG) for (let k = 0; k < RUNES_SIDE; k++) modules.push([YARD.x1, YARD.z0 + .5 + k, PI / 2]); if (!BIG) for (let k = 0; k < RUNES_FAR; k++) modules.push([YARD.x0 + .5 + k, YARD.z0, PI]);
  modules.forEach(([x, z, ry], id) => {
    K.at(x, 0, z, ry); K.box(0, .13, .22, .985, .28, .4, STONE, .045);
    B.at(x, 0, z, ry); const F = [0, 0, 1], zc = .2;
    B.box(-.5, .95, zc, .075, 1.42, .1, IRON, .02); B.lathe([[.06, 1.66], [.085, 1.7], [.05, 1.74], [.07, 1.79], [.045, 1.85], [0, 1.9]], -.5, zc, 5, BRASS);
    B.box(0, .3, zc, .93, .05, .08, BRASS_D, .012); B.box(0, .83, zc - .02, .93, .045, .08, IRON, .012); B.box(0, 1.3, zc + .08, .93, .04, .07, IRON, .012);
    B.sweep([[-.5, WALL_H - .04, zc], [.5, WALL_H - .04, zc]], F, [[-.035, -.07], [-.045, 0], [-.035, .07], [.015, .09], [.045, .05], [.055, 0], [.045, -.05], [.015, -.09]], false, BRASS); // hand rail
    B.sweep(circle(0, 1.485, zc, .135, 12), F, poly(.014, 3), true, BRASS); for (const s of [-1, 1]) B.sweep([[s * .14, 1.485, zc], [s * .24, 1.6, zc], [s * .36, 1.58, zc], [s * .4, 1.47, zc], [s * .33, 1.4, zc], [s * .27, 1.45, zc], [s * .3, 1.5, zc]], F, poly(.012, 3), false, BRASS_D);
    C.at(x, 0, z, ry); C.box(-.5, .92, zc, .08, 1.84, .1, IRON, 0); C.box(0, WALL_H - .02, zc, 1, .1, .16, BRASS, 0); for (const y of [.3, .83, 1.3]) C.box(0, y, zc, .93, .05, .08, IRON, 0); C.box(0, 1.485, zc, .2, .22, .02, IRON, 0);
    B.at(x, 0, z, ry); mtx.makeRotationX(TILT).setPosition(0, AH + .02, .14); B.m.multiply(mtx); B.box(0, 0, 0, .86, .46, .05, BRONZE, .014); C.m.multiply(mtx); C.box(0, 0, 0, .88, .46, .05, BRONZE, 0); // plate, leaning back
    for (const s of [-1, 1]) { B.box(0, s * .215, -.032, .88, .026, .02, BRASS, .006); B.box(s * .425, 0, -.032, .026, .43, .02, BRASS, .006); B.box(s * .36, 0, -.03, .05, .05, .015, BRASS, .012); }
    let gl; do gl = runeRnd() * MARKS.length | 0; while (gl === lastG); lastG = gl;
    const base = [[1, -1], [-1, -1], [-1, 1], [1, -1], [-1, 1], [1, 1]]; for (const [a, c] of base) { vv.set(a * .41, c * .205, -.0285).applyMatrix4(B.m); RU.p.push(vv.x, vv.y, vv.z); RU.u.push(-a, c, gl % 8, gl / 8 | 0); RU.id.push(id); vv.set(0, 0, -1).transformDirection(B.m); RU.n.push(vv.x, vv.y, vv.z); }
    vv.set(0, 0, -.03).applyMatrix4(B.m); runeXYZ.set([vv.x, vv.y, vv.z], id * 3); B.m.makeRotationY(ry).setPosition(x, 0, z);
    const c = Math.cos(ry), s = Math.sin(ry), U1 = [-c, 0, s], at = (y) => [x + s * zc, y, z + c * zc]; // faces the yard
    pane(G, at(.565), U1, [0, 1, 0], .92, .5, 1, 40 + id); pane(G, at(1.485), U1, [0, 1, 0], .92, .32, 1, 90 + id);
  });
  for (const [x, z] of BIG ? [] : [[-5.2, -6.7], [5.2, -6.7], [-5.2, ZN + .12], [5.2, ZN + .12]]) { // newels
    K.at(); K.box(x, .2, z, .5, .4, .5, STONE, .06); C.at(); C.box(x, 1.1, z, .22, 2.2, .22, IRON, 0); B.at(); B.box(x, .95, z, .2, 1.5, .2, IRON, .04); for (const y of [.5, 1.05, 1.6]) B.box(x, y, z, .25, .07, .25, BRASS, .02);
    B.lathe([[.17, 1.7], [.19, 1.76], [.07, 1.83], [.1, 1.9], [.15, 2.0], [.14, 2.1], [.06, 2.24], [.03, 2.34], [0, 2.4]], x, z, 10, BRASS);
  }
  if (!BIG) { // near rail: own mesh, so the low 3rd person view can hide it while aiming; too thin to need a shadow
    const N = new Build(), z = ZN + .06; N.bar([-5.1, AH, z], [5.1, AH, z], .032, BRASS, 8); N.bar([-5.1, AH - .14, z], [5.1, AH - .14, z], .012, BRASS_D, 5);
    for (const x of [-3.4, -1.7, 0, 1.7, 3.4]) N.lathe([[.07, 0], [.07, .04], [.025, .09], [.018, .5], [.032, .53], [.018, .56], [.018, AH - .1], [.04, AH - .03], [0, AH]], x, z, 7, BRASS_D);
    const rail = add(N.done(), metalMat), sync = () => { rail.visible = !(ctx.view === 'third' && (ctx.state === 'aim' || ctx.state === 'draw')); };
    bus.on('view', sync); bus.on('state', sync); sync();
  }
  const hidSide = (x, y, nx, ny) => (Math.abs(x) > 9.9 && nx * Math.sign(x) > .93) || (ny < -.9 && y < .3);
  if (BIG) { // near end: a wall for the tail camera after a bounce back. Only faces that look into the hall, so the aim lens outside sees through it
    const E = new Build(), z = END - .03, N = [0, 0, -1], q = (x0, x1, y0, y1, d, col) => E.quad([x0, y0, z - d], [x1, y0, z - d], [x1, y1, z - d], [x0, y1, z - d], N, col), dim = STONE.map((v) => v * .5), wood = lin(0x4a3226);
    q(-10.6, 10.6, -.1, 9.1, 0, dim); E.tri(E.vert([-10.6, 9.1, z], N, dim), E.vert([10.6, 9.1, z], N, dim), E.vert([0, 13.2, z], N, dim));
    for (const x of [-9.9, -6.2, -2.5, 2.5, 6.2, 9.9]) q(x - .28, x + .28, 0, 8.6, .1, STONE);
    for (const [y, h] of [[0, .5], [4.6, .22], [8.6, .5]]) q(-10.6, 10.6, y, y + h, .14, STONE_D);
    q(-1.5, 1.5, .5, 4.1, .12, STONE_D); q(-1.2, -.03, .1, 3.8, .16, wood); q(.03, 1.2, .1, 3.8, .16, wood); for (const y of [.8, 2, 3.2]) q(-1.2, 1.2, y, y + .1, .18, IRON);
    add(E.done(true), stoneMat);
  }
  add(S.cull((x, y, nx, ny, nz) => nz < -.9 || (ny < -.9 && y < .3)).done(true), stoneMat); if (!BIG) add(W.done(), stoneMat).layers.set(1); add2(K.cull(hidSide), stoneMat, { recv: true }, true); add2(M.cull(hidSide), metalMat); if (!BIG) { const n = B.i.length, o = B.p.length / 3; B.p.push(...C.p); B.n.push(...C.n); B.u.push(...C.u); B.c.push(...C.c); for (const i of C.i) B.i.push(i + o); const m = add(B.done(), metalMat, { mirror: true, cast: true }); A?.passRanges?.(m, { main: [0, n], shadow: [n, C.i.length], mirror: [n, C.i.length] }); } add2(O, overMat, { parent: overhead });

  /* ---- glass shaders ---- */
  const base = { uTime: U.uTime, uSunDir: U.uSunDir, uSunCol: U.uSunCol, uFogCol: U.uFogCol, uFogDen: U.uFogDen, uWinTex: U.uWinTex, uSkyCol: U.uSkyCol, ...own };
  const farP = { p: [], n: [], q: [], k: [], i: [] }; const zg = Z0 - .5;
  for (const o of OPEN) pane(farP, [o.x, (o.y0 + o.y1) / 2, zg], [1, 0, 0], [0, 1, 0], o.w + .1, o.y1 - o.y0 + .1, 0, 0); pane(farP, [0, WIN.rose.y, zg], [1, 0, 0], [0, 1, 0], WIN.rose.r * 2 + .1, WIN.rose.r * 2 + .1, 0, 1);
  const VERT = /* glsl */`attribute vec4 aQ; attribute vec2 aK; varying highp vec3 vP; varying vec3 vN; varying vec4 vQ; varying vec2 vK; void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; vN=normal; vQ=aQ; vK=aK; gl_Position=projectionMatrix*viewMatrix*w; }`;
  // far glass: S + D*S, so the real sky shines through, tinted, on top of the glass's own glow
  const farMat = new THREE.ShaderMaterial({
    uniforms: { ...base, uHi: { value: winHi } }, vertexShader: VERT, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.SrcColorFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    fragmentShader: /* glsl */`precision highp float; varying highp vec3 vP; varying vec4 vQ; uniform sampler2D uHi; uniform float uTime,uLamp; uniform vec3 uSunDir;
    float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
    float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y); }
    void main(){ vec2 u=vec2((vP.x+${glf(ROOM.x1)})/${glf(ROOM.x1 * 2)},vP.y/${glf(ROOM.ridge)}); float w=n2(vP.xy*9.),w2=n2(vP.xy*vec2(26.,5.)); vec4 t=texture2D(uHi,u+(vec2(w,w2)-.5)*.0006);
      float gl=dot(t.rgb,vec3(.3,.5,.2)); vec3 c=max(mix(vec3(gl),t.rgb,1.12),0.); c=pow(c,vec3(1.8))*1.12; vec3 d=normalize(vP-cameraPosition); float s=max(dot(d,uSunDir),0.);
      float breathe=.9+.1*sin(uTime*.5+vP.x*.7+vP.y*.4); float k=(.42+.24*w+.12*w2)*breathe;
      vec3 warm=mix(vec3(.80,.74,1.08),vec3(1.1,.90,.80),smoothstep(${glf(9.5 * SK)},${glf(1.5 * SK)},vP.y)); c*=warm*k*(1.+1.1*pow(s,10.)+2.2*pow(s,60.));
      gl_FragColor=vec4(mix(vec3(.012,.010,.016),c,t.a),1.); }`,
  });
  add(paneGeo(farP), farMat, { order: 5, mirror: true });
  const paneFrag = /* glsl */`precision highp float; ${hasSun ? A.ATMOS_GLSL : 'uniform vec3 uSunDir; vec3 sunAt(vec3 p){return vec3(.3);} vec3 glowAt(vec3 p,vec3 n){return vec3(0.);}'}
    varying highp vec3 vP; varying vec3 vN; varying vec4 vQ; varying vec2 vK; ${hasSun ? '' : 'uniform float uTime; uniform vec3 uSunCol;'}
    ${LAMP_GLSL.replace('uniform vec3 uSunDir;', '')} ${FLASH_GLSL} ${CRACK_GLSL}
    float hh(vec2 p){ return fract(sin(dot(mod(p,289.),vec2(127.1,311.7)))*43758.5453); }
    float nn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+1.),f.x),f.y); }
    void main(){ float kd=vK.x, kS=floor(vK.y+.5); vec2 q=vQ.xy; vec3 V=normalize(vP-cameraPosition), n=dot(vN,V)>0.?-vN:vN; vec2 id; float lead; vec3 tint; float edge=min(vQ.z*.5-abs(q.x),vQ.w*.5-abs(q.y));
      vec2 cr=roomCrack(vP,vN); vec3 col; float a;
      if(kd<.5||kd>2.5){ // big plain glazing: old, wavy, a little dirty
        vec2 g=kd>2.5?vec2(1.075,.94):vec2(.4775,.56); vec2 c=q/g+vec2(0.,.5); id=floor(c)+kS*17.; vec2 f=abs(fract(c)-.5)*g; vec2 e=g*.5-f; float px=fwidth(q.x)+fwidth(q.y); lead=smoothstep(.014+px*.5,.012-px*.2,min(e.x,e.y))*.8;
        float r=hh(id), wv=nn(q*vec2(1.3,.7)+r*9.), rim=exp(-min(e.x,e.y)*14.); vec3 nb=normalize(n+vec3(r-.5,hh(id+3.)-.5,wv-.5)*.22); vec3 R=reflect(V,nb); float F=.05+.95*pow(1.-abs(dot(V,nb)),4.);
        tint=r>.93?vec3(.9,.42,.30):r>.87?vec3(.30,.70,.62):vec3(.34,.33,.62); float dirt=.10+.22*rim*nn(q*7.)+.10*smoothstep(.45,.9,nn(q*2.1+4.));
        col=roomEnv(R)*F*1.3+tint*(.05+.16*(r>.87?1.:0.)+.10*wv)*dirt*4.; col+=vec3(1.,.5,.19)*roomLamps(vP,n).r*.10; a=clamp(dirt+F*.5,0.,.8); col=mix(col,vec3(.010,.013,.018),lead); a=mix(a,1.,lead);
      } else { // leaded diamond quarries
        float bl=step(1.5,kd); vec2 g=mix(vec2(.115,.155),vec2(.155,.215),bl); vec2 c=vec2(q.x/g.x+q.y/g.y,q.x/g.x-q.y/g.y)*.5+.25; id=floor(c)+kS*7.; vec2 f=.5-abs(fract(c)-.5); float px=max(fwidth(c.x),fwidth(c.y));
        float bw=.035; float eb=smoothstep(bw+.012,bw+.006,abs(edge-bw)<.012?0.:1.); lead=(1.-smoothstep(.028,.028+px*1.2,min(f.x,f.y)))*clamp(.09/px,.35,1.); float inB=step(edge,bw+.012); if(inB>.5){ id=floor(q*7.)+kS; lead=0.; } lead=max(lead,1.-smoothstep(.007,.011,abs(edge-bw-.012)));
        float r=hh(id), r2=hh(id+11.); vec3 nb=normalize(n+(vec3(r,r2,hh(id+5.))-.5)*.34); vec3 R=reflect(V,nb); float F=.05+.9*pow(1.-abs(dot(V,nb)),4.);
        vec3 pal=bl>.5?(r<.42?vec3(.20,.42,.26):r<.76?vec3(.30,.46,.22):r<.88?vec3(.70,.47,.18):vec3(.14,.38,.36)):(r<.5?vec3(.46,.42,.52):r<.72?vec3(.60,.42,.24):r<.88?vec3(.26,.46,.46):vec3(.52,.26,.38)); if(inB>.5) pal=bl>.5?vec3(.62,.40,.15):vec3(.28,.34,.56);
        vec3 sl=sunAt(vP)*uSunCol; float back=pow(max(dot(V,uSunDir),0.),3.);
        float bub=.8+.4*nn(q*38.+r*7.); col=pal*bub*(.06+sl*(.05+.16*back+.10*abs(dot(vN,uSunDir)))*mix(1.,.55,bl)+roomEnv(V*vec3(1.,.4,1.))*mix(.2,.10,bl)+vec3(.10,.09,.14)*(1.-bl))+roomEnv(R)*F*.9+pal*roomLamps(vP,n)*.4+pal*glowAt(vP,n)*.5;
        if(bl>.5){ float up=abs(vN.y); float ht=clamp(vP.y/1.75,0.,1.); float core=mix(exp(-ht*1.4),.62,up)*exp(-dot(q.x,q.x)/(vQ.z*vQ.z)*3.); float br=.88+.12*sin(uTime*1.1+kS); // something small and green glows within
          vec2 pq=q-V.xz*.5; float leaf=smoothstep(.35,.7,nn(pq*vec2(5.,3.)+kS*3.)); col+=pal*mix(vec3(.55,.75,.42),vec3(1.1,.72,.3),leaf)*core*br*.85; a=.9; } else a=.62;
        col=mix(col,vec3(.018,.019,.024)+roomEnv(R)*.05,lead); a=mix(a,1.,lead); }
      col=mix(col,vec3(.62,.72,.80)*.6,cr.x*.75)+vec3(.30,1.,.85)*cr.y*1.4+roomFlash(vP)*.4; a=max(a,cr.x*.9);
      gl_FragColor=vec4(col,a); }`;
  const paneMat = new THREE.ShaderMaterial({ uniforms: { ...(hasSun ? A.atmosUniforms?.(ctx) : {}), ...base }, vertexShader: VERT, fragmentShader: paneFrag, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
  add(paneGeo(G), paneMat, { order: 5, mirror: true }); add(overhead.userData.panes, paneMat, { order: 5, parent: overhead });

  /* ---- runes ---- */
  if (!BIG) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(RU.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(RU.n, 3)); g.setAttribute('aU', new THREE.Float32BufferAttribute(RU.u, 4)); g.setAttribute('aId', new THREE.Float32BufferAttribute(RU.id, 1));
    add(g, new THREE.ShaderMaterial({
      uniforms: { ...base, uGl: { value: paintGlyphs() }, uCol: { value: new THREE.Color(ARCANE) } }, side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
      vertexShader: /* glsl */`attribute vec4 aU; attribute float aId; uniform float uRune[${NRUNE}]; uniform float uTime,uPull; varying vec4 vU; varying float vE,vB; varying highp vec3 vP; varying vec3 vN;
        void main(){ vP=position; vN=normal; vU=aU; vE=uRune[int(aId+.5)]; vB=.12+.04*sin(uTime*.9+aId*1.7)+uPull*(.16+.12*sin(uTime*5.-aId*.8)); gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`,
      fragmentShader: /* glsl */`precision highp float; varying vec4 vU; varying float vE,vB; varying highp vec3 vP; varying vec3 vN; uniform sampler2D uGl; uniform vec3 uCol; uniform float uTime; ${CRACK_GLSL}
        void main(){ vec2 q=vU.xy; vec2 c=vec2(q.x*2.,q.y); vec2 uv=vec2(clamp(c.x*.5+.5,.01,.99),clamp(c.y*.5+.5,.01,.99)); vec3 g=texture2D(uGl,(vec2(vU.z,3.-vU.w)+uv)/vec2(8.,4.)).rgb; float in1=step(abs(c.x),1.);
          float e=vB+vE; float line=max(g.r,0.)*in1, halo=g.g*in1; float tick=smoothstep(.05,.0,abs(abs(q.x)-.62))*smoothstep(.55,.2,abs(q.y)); float wash=exp(-dot(q*vec2(.8,1.),q*vec2(.8,1.))*1.6);
          vec3 col=uCol*(line*e*2.6+halo*e*.9+tick*e*.7+wash*max(e-.2,0.)*.22)+vec3(1.,.95,.85)*line*max(vE-1.2,0.)*1.6; vec2 k=roomCrack(vP,vN); col+=uCol*k.y*.5; gl_FragColor=vec4(col,1.); }`,
    }), { order: 5, mirror: true });
  }

  /* ---- lamp sprites ---- */
  const lampMat = new THREE.ShaderMaterial({
    uniforms: base, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    vertexShader: /* glsl */`attribute vec3 aO; varying vec2 vO; varying float vS; void main(){ vO=aO.xy; vS=aO.z; vec4 v=viewMatrix*vec4(position,1.); v.xy+=aO.xy*${BIG ? '1.8' : '.85'}; v.z+=${BIG ? '.26' : '.12'}; gl_Position=projectionMatrix*v; }`,
    fragmentShader: /* glsl */`precision highp float; varying vec2 vO; varying float vS; uniform float uTime,uLamp; void main(){ float t=uTime*6.+vS*9., f=.9+.1*sin(t)*sin(t*.37+vS); vec2 p=vO*.85; p.x+=sin(t*.8+p.y*20.)*.012*smoothstep(-.05,.15,p.y); float r=length(vO);
      float fl=smoothstep(.055,.0,length(p*vec2(1.5-min(p.y,0.)*2.+max(p.y,0.)*5.,.62))); float cage=smoothstep(.17,.05,length(p*vec2(1.,.75))); float halo=pow(max(1.-r,0.),3.);
      gl_FragColor=vec4((vec3(5.,2.9,1.1)*fl+vec3(1.1,.5,.16)*cage*.8+vec3(1.,.46,.16)*halo*.34)*f*uLamp,1.); }`,
  });
  const lamps = (list) => { const p = [], o = [], ix = []; list.forEach((l, i) => { grow(l); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { p.push(...l); o.push(a, b, i * 1.37 % 5); } ix.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aO', new THREE.Float32BufferAttribute(o, 3)); g.setIndex(ix); return g; };
  const wl = [[-1.1, 2.88, Z0 + .42], [1.1, 2.88, Z0 + .42], [-6.3, 3.13, Z0 + .42], [6.3, 3.13, Z0 + .42]], ol = []; for (const s of [-1, 1]) for (let k = 1; k < NBAY; k++) { wl.push([s * 9.58, 4.28, FRAMES[k]]); ol.push([s * 6.6, 6.87 + (k % 2) * .7, FRAMES[k]]); }
  add(lamps(wl), lampMat, { order: 9, mirror: true }); add(lamps(ol), lampMat, { order: 9, parent: overhead });

  /* ---- banners and motto ---- */
  {
    const tex = paintBanner(), C = new Build(), nx = 5, ny = 12, z = Z0 + .42;
    for (const [x, y1, y0, w, t] of [[-3.74, 6.15, 3.2, .92, 0], [3.74, 6.15, 3.2, .92, 1], [-9.35, 7.6, 3.6, 1.2, 1], [9.35, 7.6, 3.6, 1.2, 0]]) {
      const ids = []; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const u = i / nx, v = j / ny, tail = Math.abs(u - .5) * 2; ids.push(C.vert([x + (u - .5) * w, y1 - v * (y1 - y0) - v * v * v * tail * .32, z], [0, 0, 1], [1, 1, v], [t * .5 + u * .5, 1 - v * .84])); }
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = ids[j * (nx + 1) + i], b = ids[j * (nx + 1) + i + 1], c = ids[(j + 1) * (nx + 1) + i], d = ids[(j + 1) * (nx + 1) + i + 1]; C.tri(a, c, b); C.tri(b, c, d); }
    }
    const m = patch(new THREE.MeshStandardMaterial({ map: tex, vertexColors: true, roughness: .9, side: THREE.DoubleSide }), 'cloth', /* glsl */`
      vec3 base=texture2D(map,vMapUv).rgb; diffuseColor.rgb=base; float fold=.75+.25*sin(vRoomP.x*17.+vRoomP.y*.8+uTimeR*.5); diffuseColor.rgb*=fold; float gold=smoothstep(.25,.5,base.r-base.b);
      totalEmissiveRadiance+=diffuseColor.rgb*(roomLamps(vRoomP,rN)*2.2+vec3(.30,.22,.30)+gold*vec3(.55,.4,.25));`, '', 'float bs=color.b; transformed.z+=(sin(position.x*9.+uTimeR*.9)*.045+sin(uTimeR*.7+position.y*1.6+position.x)*.09)*bs; ');
    add(C.done(), m, { mirror: true });
    const P = new Build(); for (const [x, y, w] of [[-3.74, 6.18, 1.12], [3.74, 6.18, 1.12], [-9.35, 7.63, 1.42], [9.35, 7.63, 1.42]]) { P.at(); P.bar([x - w / 2, y, z], [x + w / 2, y, z], .028, BRASS, 6); P.bar([x, y, z], [x, y + .1, Z0], .018, BRASS_D, 5); for (const s of [-1, 1]) { P.at(x + s * w / 2, y, z); P.lathe([[0, -.06], [.05, -.03], [.055, .02], [0, .08]], 0, 0, 7, BRASS); } }
    // motto and wren in brass inlay, one merged draw with the poles
    add(P.done(), metalMat, { mirror: true });
    const g = new THREE.PlaneGeometry(6.5, .46), uv = g.attributes.uv; for (let i = 0; i < 4; i++) uv.setY(i, uv.getY(i) * .125 + .0078); g.translate(0, 1.31, Z0 + .015); grow(g.attributes.position.array);
    add(g, new THREE.ShaderMaterial({ uniforms: { ...base, uT: { value: tex } }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, vertexShader: 'varying vec2 vU; varying float vX; void main(){ vU=uv; vX=position.x; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }', fragmentShader: 'precision highp float; varying vec2 vU; varying float vX; uniform sampler2D uT; uniform float uTime,uLamp; void main(){ vec3 t=texture2D(uT,vU).rgb; float s=sin(vX*.6-uTime*.45); gl_FragColor=vec4(t*(.62+.7*pow(max(s,0.),12.))*uLamp,1.); }' }), { order: 5 });
  }

  /* ---- blockers: glass plant cases in lead and brass ---- */
  const blk = new THREE.Group(); room.add(blk); let blkM = null, blkP = null, rise = 1, riseV = 1, pend = false;
  // half shadow: every other texel, PCF turns it into tinted-glass shade
  const halfDepth = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide }); halfDepth.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('void main() {', 'void main() { if(mod(floor(gl_FragCoord.x)+floor(gl_FragCoord.y),2.)<.5) discard;'); }; halfDepth.customProgramCacheKey = () => 'room-half';
  function buildBlocks() {
    if (blkM) { blk.remove(blkM, blkP); blkM.geometry.dispose(); blkP.geometry.dispose(); blkM = blkP = null; }
    const list = ctx.stage?.blocks || []; if (BIG || !list.length) return; // Big: arena.js draws the hall walls
    const b = new Build(), T = { p: [], n: [], q: [], k: [], i: [] };
    list.forEach((o, n) => {
      const cx = o.x + o.w / 2, cz = o.z + o.h / 2, w = o.w, d = o.h, H = BLOCK_H, t = .07; b.at(cx, 0, cz);
      b.box(0, .07, 0, w + .04, .14, d + .04, LEAD, .035); b.box(0, .165, 0, w - .02, .05, d - .02, BRASS_D, .015);
      for (const x of [-1, 1]) for (const z of [-1, 1]) { const X = x * (w - t) / 2, Z = z * (d - t) / 2; b.box(X, H / 2, Z, t, H - .06, t, BRASS, .016); b.lathe([[.05, H - .04], [.062, H - .01], [.03, H + .015], [.04, H + .04], [0, H + .05]], X, Z, 8, BRASS); }
      for (const s of [-1, 1]) {
        b.box(0, H - .055, s * (d - t) / 2, w - t, .07, t * .9, BRASS, .016); b.box(s * (w - t) / 2, H - .055, 0, t * .9, .07, d - t, BRASS, .016);
        const nw = Math.max(1, Math.round(w / .62)), nd = Math.max(1, Math.round(d / .62));
        for (let k = 1; k < nw; k++) b.box((k / nw - .5) * w, H / 2, s * (d / 2 - .025), .032, H - .3, .034, LEAD, .01); for (let k = 1; k < nd; k++) b.box(s * (w / 2 - .025), H / 2, (k / nd - .5) * d, .034, H - .3, .032, LEAD, .01);
        for (const y of [.62, 1.2]) { b.box(0, y, s * (d / 2 - .025), w - t, .026, .03, LEAD, .008); b.box(s * (w / 2 - .025), y, 0, .03, .026, d - t, LEAD, .008); }
        pane(T, [cx, .93, cz + s * (d / 2 - .03)], [s, 0, 0], [0, 1, 0], w - t, 1.5, 2, n * 5 + s); pane(T, [cx + s * (w / 2 - .03), .93, cz], [0, 0, -s], [0, 1, 0], d - t, 1.5, 2, n * 5 + 2 + s);
      }
      const L = Math.max(w, d), nr = Math.round(L / .62); for (let k = 1; k < nr; k++) w > d ? b.box((k / nr - .5) * w, H - .045, 0, .032, .03, d - t, LEAD, .008) : b.box(0, H - .045, (k / nr - .5) * d, w - t, .03, .032, LEAD, .008);
      w > d ? pane(T, [cx, H - .05, cz], [1, 0, 0], [0, 0, -1], w - t, d - t, 2, n * 5 + 4) : pane(T, [cx, H - .05, cz], [0, 0, 1], [1, 0, 0], d - t, w - t, 2, n * 5 + 4);
    });
    blkM = add(b.done(), metalMat, { mirror: true, cast: true, recv: true, parent: blk }); blkP = add(paneGeo(T), paneMat, { order: 5, mirror: true, cast: true, parent: blk }); blkP.customDepthMaterial = halfDepth;
  }
  buildBlocks();

  /* ---- events ---- */
  const target = new Float32Array(NRUNE), delay = new Float32Array(NRUNE).fill(-1), amp = new Float32Array(NRUNE), rv = own.uRune.value; let cN = 0, fN = 0, healing = false, pulse = 0, pull = 0;
  const base0 = { L: 0, R: RUNES_SIDE, F: RUNES_SIDE * 2 };
  const slot = (w, i) => (w in base0 ? base0[w] + clamp(i | 0, 0, (w === 'F' ? RUNES_FAR : RUNES_SIDE) - 1) : -1);
  const queue = (id, t, a) => { if (delay[id] < 0 || a > amp[id]) { delay[id] = t; amp[id] = a; } };
  bus.on('bounce', (e) => {
    const p = e.pos; own.uCrack.value[cN++ % NB].set(p.x, p.y, p.z, 0); own.uFlash.value[fN++ % 3].set(p.x, p.y, p.z, 0); pulse = Math.max(pulse, .25);
    if (BIG || e.kind !== 'wall') return; const w = e.wall, n = w === 'F' ? RUNES_FAR : RUNES_SIDE, i = clamp(Math.floor(w === 'F' ? p.x - YARD.x0 : p.z - YARD.z0), 0, n - 1), id = slot(w, i); if (id < 0) return; // index from the position: always agrees with the plates
    target[id] = 1.05; queue(id, 0, 4.2); for (let k = 1; k < 6; k++) for (const s of [-1, 1]) if (i + s * k >= 0 && i + s * k < n) queue(id + s * k, k * .06, 1.5 * Math.pow(.62, k - 1));
  });
  bus.on('break', (e) => { pulse = Math.max(pulse, e.last ? .9 : .45); });
  bus.on('end', (e) => { if (e.win && !BIG) for (let i = 0; i < NRUNE; i++) queue(i, i * .035, 1.6); });
  bus.on('draw', (e) => { pull = e.pull; }); bus.on('cancel', () => { pull = 0; }); bus.on('release', () => { pull = 0; });
  bus.on('stage', () => { healing = true; target.fill(0); pend = true; riseV = -1; if (!blkM) { buildBlocks(); pend = false; rise = 0; riseV = 1; } });

  const v = new THREE.Vector3();
  return {
    group: room, overhead,
    runePos(wall, idx, out = new THREE.Vector3()) { const id = BIG ? -1 : slot(wall, idx); if (id < 0) return out.set(YARD.x0 + .5 + idx, AH, YARD.z1); return out.set(runeXYZ[id * 3], runeXYZ[id * 3 + 1], runeXYZ[id * 3 + 2]); },
    setTier(t) { metalMat.roughness = t ? .38 : .45; },
    update(dt) {
      const t = U.uTime.value, k = 1 - Math.exp(-dt * 3.2);
      for (let i = 0; i < rv.length; i++) { if (delay[i] >= 0) { delay[i] -= dt; if (delay[i] < 0) { rv[i] = Math.max(rv[i], amp[i]); amp[i] = 0; } } rv[i] += (target[i] - rv[i]) * k; }
      for (let i = 0; i < 3; i++) own.uFlash.value[i].w += dt;
      for (let i = 0; i < NB; i++) { const c = own.uCrack.value[i]; if (c.w < 900) c.w += dt; }
      if (healing) { own.uHeal.value = Math.max(0, own.uHeal.value - dt / (Math.max(.3, ctx.tw('regrow')) * .7)); if (own.uHeal.value === 0) { for (let i = 0; i < NB; i++) own.uCrack.value[i].w = 999; own.uHeal.value = 1; healing = false; } }
      if (riseV < 0) { rise = Math.max(0, rise - dt / .3); if (rise === 0) { if (pend) buildBlocks(); pend = false; riseV = 1; } } else if (rise < 1) rise = Math.min(1, rise + dt / .85);
      blk.scale.y = Math.max(.001, rise < 1 && riseV > 0 ? 1 - Math.pow(1 - rise, 3) * Math.cos(rise * 7) : rise); blk.visible = rise > .002;
      pulse *= Math.exp(-dt * 2.2); own.uLamp.value = 1 + pulse * 1.2 + .05 * Math.sin(t * 2.3) * Math.sin(t * 5.1); own.uPull.value += ((pull || ctx.aim?.pull || 0) - own.uPull.value) * Math.min(1, dt * 10);
      ctx.camera.getWorldPosition(v); const o = v.z > ROOM.z1 + 1.5 || Math.abs(v.x) > 11 * SK ? 0 : 1 - smooth(6.8 * SK, 8.2 * SK, v.y); own.uOver.value = o; overhead.visible = o > .02; /* 0, 1 = iron, then panes and lamps */ for (let i = 2; i < overhead.children.length; i++) overhead.children[i].visible = o > .5;
    },
  };
}

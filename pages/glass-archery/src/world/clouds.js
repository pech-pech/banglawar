// Cloud harbor at sunrise (owner CLOUDS): cloud sea, wooden piers, crates, sky ships under the discs, fleet at anchor,
// floating islands, cloud banks, birds, sun rays. All art is code; everything is drawn in about 15 calls.
import * as THREE from 'three';
import { WORLD, YARD, AH, BLOCK_H, SUN, BIG, DISC_COUNT, mulberry32, noise2, clamp, smooth } from '../layout.js';
import { spread, shift } from '../spread.js';
import { PI, V, lerp, SHADE, Kit, M4 } from '../field-land.js';
import { noise, runePlates, nearRail, weather } from '../world-kit.js';

// kinds of surface, one number per vertex
const WOOD = 0, SAIL = 1, BRASS = 2, LAMP = 3, ROPE = 4, CLOTH = 5, WALLS = 6, ROCK = 7;     // SAIL takes the ship's own colour, CLOTH does not
const NSH = +(/uBlk\[(\d+)\]/.exec(SHADE)?.[1] || 2);        // how many blockers the shared shade code reads
const v3 = (a) => `vec3(${a.map((c) => c.toFixed(3)).join(',')})`;
const MID = BIG ? (YARD.z0 + YARD.z1) / 2 : 4.5, WIDE = BIG ? 70 : 30;              // middle of the cloud sea, reach of its fine grid
const box = new THREE.BoxGeometry(1, 1, 1), cyl = new THREE.CylinderGeometry(1, 1, 1, 10), ball = new THREE.SphereGeometry(1, 12, 8);

class Rig extends Kit {
  constructor() { super(); this.k = []; this.kind = WOOD; }
  as(k) { this.kind = k; return this; }
  fill() { for (let n = this.p.length / 3; this.k.length < n;) this.k.push(this.kind); return this; }
  add(...a) { const b = this.n.length; super.add(...a);
    for (let i = b; i < this.n.length; i += 3) if (!(Math.hypot(this.n[i], this.n[i + 1], this.n[i + 2]) > .5)) { this.n[i] = this.n[i + 2] = 0; this.n[i + 1] = 1; }   // a zero normal is a NaN pixel, and bloom spreads it
    return this.fill(); }
  tube(...a) { super.tube(...a); return this.fill(); }
  /** Bent sheet from f(u, v) -> Vector3. */
  sheet(nu, nv, f, col, m, jit = 0, rnd) {
    const p = [], ix = [], w = nu + 1; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const q = f(i / nu, j / nv); p.push(q.x, q.y, q.z); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * w + i; ix.push(a, a + 1, a + w, a + 1, a + w + 1, a + w); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals();
    const N = g.attributes.normal, bad = (k) => Math.hypot(N.getX(k), N.getY(k), N.getZ(k)) < .5;                    // pointed ends: take the normal of the next row
    for (let k = 0; k < N.count; k++) if (bad(k)) for (const o of [w, -w, 1, -1]) if (k + o >= 0 && k + o < N.count && !bad(k + o)) { N.setXYZ(k, N.getX(k + o), N.getY(k + o), N.getZ(k + o)); break; }
    return this.add(g, m, col, jit, rnd);
  }
  geo() { const g = super.geo(); g.setAttribute('aK', new THREE.Float32BufferAttribute(this.k, 1)); return g; }
}

/* ---------- textures ---------- */
// Heaps of round puffs, tiles. r: height, gb: slope
function puffTex() {
  const n = 256, h = new Float32Array(n * n), oct = [[5, .60], [11, .27], [23, .13]];
  oct.forEach(([f, a], o) => { const c = []; for (let i = 0; i < f * f; i++) { const r = mulberry32(i * 31 + o * 7919 + 5); c.push(r(), r(), .72 + .36 * r()); }
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x / n * f, v = y / n * f, iu = u | 0, iv = v | 0; let m = 0;
      for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) { const k = (((iv + q + f) % f) * f + (iu + p + f) % f) * 3, dx = iu + p + c[k] - u, dy = iv + q + c[k + 1] - v, e = 1 - (dx * dx + dy * dy) / (c[k + 2] * c[k + 2]); if (e > m) m = e; }
      h[y * n + x] += a * Math.sqrt(m); } });
  const d = new Uint8Array(n * n * 4), at = (x, y) => h[((y + n) % n) * n + (x + n) % n], enc = (s) => clamp(.5 + s * n / 2 / 24, 0, 1) * 255;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) d.set([h[y * n + x] * 255, enc(at(x + 1, y) - at(x - 1, y)), enc(at(x, y + 1) - at(x, y - 1)), 255], (y * n + x) * 4);
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
// Four cumulus heaps. rg: normal, b: how deep inside, a: cover
function heapTex() {
  const S = 256, n = S * 2, d = new Uint8Array(n * n * 4);
  for (let q = 0; q < 4; q++) { const r = mulberry32(900 + q), B = [];
    for (let i = 0; i < 46; i++) { const a = (r() - .5) * 2, top = (1 - a * a) * (.52 + .2 * Math.sin(a * 5 + q * 2)), y = r() * top, s = lerp(.24, .10, y / .8) * (.7 + .6 * r()); B.push([a * .72 * (1 - y * .35), y - .42, r() * .3, s]); }
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const u = x / S * 2 - 1, v = y / S * 2 - 1; let w = 0, nx = 0, ny = 0, c = 0;
      const wu = u + (noise2(u * 9 + 40, v * 9 + 40, q) - .5) * .07 + (noise2(u * 22 + 40, v * 22 + 40, q) - .5) * .03, wv = v + (noise2(u * 9 + 80, v * 9 + 40, q) - .5) * .07 + (noise2(u * 22 + 80, v * 22 + 40, q) - .5) * .03;
      for (const b of B) { const dx = wu - b[0], dy = wv - b[1], e = (dx * dx + dy * dy) / (b[3] * b[3]); if (e >= 1) continue; const z = Math.sqrt(1 - e), k = Math.exp((b[2] + z * b[3]) * 16) * z; w += k; nx += k * dx / b[3]; ny += k * dy / b[3]; c = Math.max(c, 1 - e); }
      const a = smooth(0, .42, c) * smooth(-.78, -.38, v + .12 * (noise2(u * 5 + 9, 3, q) - .5)); if (w) { nx /= w; ny /= w; }
      d.set([(nx * .5 + .5) * 255, (ny * .5 + .5) * 255, clamp(c, 0, 1) * 255, a * 255], (((q >> 1) * S + y) * n + (q & 1) * S + x) * 4); } }
  const t = new THREE.DataTexture(d, n, n); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}

/* ---------- ship parts, bow at -z ---------- */
function hull(K, o, m, rnd) {      // clinker planks: every strake is its own sheet
  const { L, W, D, rise, ns, nr, cols, trim } = o;
  const wide = (t) => W * (t < .55 ? Math.pow(Math.sin(t / .55 * PI / 2), .75) : 1 - .38 * ((t - .55) / .45) ** 2), sheer = (t) => rise * (1 - 2 * t) ** 2 * (t < .5 ? 1 : .6);
  const at = (t, a, g = 0) => { const s = Math.sin(a), c = Math.max(Math.cos(a), 0), w = wide(t) + g; return V(Math.sign(s) * Math.pow(Math.abs(s), .8) * w, sheer(t) - D * (.5 + .5 * Math.sin(PI * Math.min(1, t * .9 + .12))) * Math.pow(c, .75), (t - .5) * L); };
  K.as(WOOD);
  for (let j = 0; j < nr; j++) { const a0 = (j / nr - .5) * PI, a1 = ((j + 1.06) / nr - .5) * PI, e = Math.min(j, nr - 1 - j); K.sheet(ns, 1, (u, v) => at(u, Math.min(lerp(a0, a1, v), PI / 2), (j < nr / 2 ? 1 - v : v) * W * .035), e === 0 ? trim : cols[e % cols.length], m, .22, rnd); }
  K.sheet(1, nr, (u, v) => { const q = at(1, (v - .5) * PI); return V(q.x * u, lerp(sheer(1), q.y, u), q.z); }, cols[0], m);                          // transom
  for (let i = 0; i < 4; i++) K.sheet(ns, 1, (u, v) => { const t = .03 + u * .97; return V(wide(t) * .94 * lerp(-1, 1, (i + v) / 4), sheer(t) - D * .16, (t - .5) * L); }, 0xb98a58, m, .3, rnd);   // deck
  K.as(BRASS); for (const s of [-1, 1]) K.tube(Array.from({ length: ns + 1 }, (_, i) => V(s * wide(i / ns), sheer(i / ns) + W * .03, (i / ns - .5) * L).applyMatrix4(m)), W * .05, W * .05, 0xd9a24a, 5);
  return { wide, sheer };
}
function envelope(K, rx, ry, rz, n, m, seg, ca) {   // balloon of n sewn gores, pointed a little at the tail
  for (let i = 0; i < n; i++) { K.as(i & 1 ? CLOTH : SAIL); K.sheet(2, seg, (u, v) => { const a = (i + u) / n * 2 * PI, b = v * PI, bulge = 1 + .035 * Math.sin(u * PI), r = Math.pow(Math.sin(b), .82) * (1 - .10 * Math.cos(b) * -1) * bulge; return V(Math.cos(a) * r * rx, Math.sin(a) * r * ry, -Math.cos(b) * rz); }, i & 1 ? ca : 0xffffff, m); }
}
function lantern(K, x, y, z, s, m = new THREE.Matrix4()) {
  const P = (...a) => m.clone().multiply(M4(...a)); K.as(LAMP).add(cyl, P(x, y, z, .55 * s, 1.0 * s, .55 * s), 0xffc070);
  K.as(BRASS).add(cyl, P(x, y - .58 * s, z, .72 * s, .16 * s, .72 * s), 0xc98f3c).add(cyl, P(x, y + .58 * s, z, .8 * s, .16 * s, .8 * s), 0xc98f3c).add(ball, P(x, y + .75 * s, z, .3 * s, .35 * s, .3 * s), 0xc98f3c);
  for (let i = 0; i < 4; i++) { const a = i * PI / 2 + .78; K.add(box, P(x + Math.cos(a) * .6 * s, y, z + Math.sin(a) * .6 * s, .1 * s, 1.05 * s, .1 * s), 0xb07a30); }
}
function smallShip() {              // carrier of one disc. Everything stays under y .96, the disc hangs at AH
  const K = new Rig(), r = mulberry32(5), m = M4(0, .47, 0), L = 3.15, h = hull(K, { L, W: .56, D: .42, rise: .20, ns: 12, nr: 8, cols: [0xa8683a, 0x8e5430, 0xb87a44], trim: 0xf0dcc0 }, m, r);
  // side sails, two fans like fins: their tips look out from under the glass
  for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) { K.as(i & 1 ? CLOTH : SAIL); K.sheet(3, 4, (u, v) => { const k = (i + u) / 4, z = lerp(-.62, .95, k), reach = (.86 - .30 * k - .045 * Math.sin(u * PI)) * v; return V(s * (.46 + reach), .52 + .24 * v - .10 * Math.sin(v * PI) * Math.sin(u * PI), z * (.55 + .45 * v) + .28 * v); }, i & 1 ? 0xffeedd : 0xffffff, new THREE.Matrix4()); }
    K.as(BRASS); for (let i = 0; i < 5; i++) { const k = i / 4, z = lerp(-.62, .95, k), e = .46 + .87 - .30 * k; K.tube([V(s * .46, .53, z * .55), V(s * e, .775, z + .28)], .016, .010, 0xd9a24a, 4); } }
  envelope(K, .27, .22, .40, 8, M4(0, .70, 1.42), 6, 0xffeedd);                                             // tiny balloon behind the stern
  K.as(ROPE); for (const s of [-1, 1]) K.tube([V(s * .2, .60, 1.15), V(s * .3, .52, 1.3)], .012, .012, 0xcaa878, 4);
  K.as(BRASS).tube([V(0, .58, -1.42), V(0, .76, -1.72), V(0, .86, -1.76)], .026, .018, 0xd9a24a, 6); lantern(K, 0, .70, -1.80, .13);
  K.as(BRASS).add(cyl, M4(0, .55, 0, .07, .5, .07), 0xd9a24a); const ring = new THREE.TorusGeometry(.40, .022, 6, 28); ring.rotateX(PI / 2); K.add(ring, M4(0, .90, 0), 0xf0c060);   // cradle under the glass
  for (let i = 0; i < 4; i++) { const a = i * PI / 2 + .78; K.tube([V(0, .66, 0), V(Math.cos(a) * .27, .74, Math.sin(a) * .27), V(Math.cos(a) * .40, .90, Math.sin(a) * .40)], .02, .014, 0xd9a24a, 5); }
  K.as(WOOD).sheet(1, 1, (u, v) => V(0, lerp(.50, .22, v), 1.45 + u * .28), 0x8e5430, new THREE.Matrix4()); return K.geo();
}
function bigShip() {                // about 15 m long
  const K = new Rig(), r = mulberry32(8), I = new THREE.Matrix4(), h = hull(K, { L: 15, W: 2.2, D: 2.5, rise: 1.5, ns: 18, nr: 12, cols: [0x9a5f36, 0x7d4729, 0xad7040], trim: 0xf3e2c8 }, I, r);
  K.as(WOOD).add(box, M4(0, .75, 5.2, 2.7, 1.7, 3.2), 0x8a5230).add(box, M4(0, 1.72, 5.2, 3.1, .2, 3.6), 0xc09058); K.as(LAMP); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) K.add(box, M4(s * 1.36, .85, 4.2 + i, .06, .55, .5), 0xffc070);
  K.add(box, M4(0, .85, 6.82, 1.6, .6, .06), 0xffc070); lantern(K, 0, 2.1, -7.9, .42); lantern(K, 0, 2.5, 7.2, .42);
  envelope(K, 3.1, 2.8, 8.4, 16, M4(0, 8.0, -.2), 14, 0xffeedd);
  K.as(BRASS).add(ball, M4(0, 8, -8.7, .35, .35, .6), 0xe0aa50); const hoop = new THREE.TorusGeometry(1, .02, 5, 32); for (const z of [-3.6, 3.2]) { const q = Math.pow(Math.sqrt(1 - ((z) / 8.4) ** 2), .82); K.add(hoop, M4(0, 8, z - .2, 3.2 * q, 2.92 * q, 3), 0xd9a24a); }
  K.as(ROPE); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const z = -5 + i * 2.5; K.tube([V(s * h.wide((z / 15) + .5), h.sheer(z / 15 + .5), z), V(s * 2.4, 6.4, z * .9)], .045, .045, 0xd8bd92, 4); }
  for (const s of [-1, 1]) { K.as(SAIL).sheet(5, 6, (u, v) => V(s * (2.1 + 4.6 * v), .8 + 2.6 * v + .7 * Math.sin(u * PI) * Math.sin(v * PI), lerp(-3.4, 2.6, u) * (1 - .55 * v) + 1.4 * v), 0xffffff, I);     // side sails
    K.as(BRASS); for (let i = 0; i < 4; i++) { const u = i / 3, z = lerp(-3.4, 2.6, u); K.tube([V(s * 2.1, .8, z), V(s * 6.8, 3.42, z * .45 + 1.45)], .07, .04, 0xc08a40, 5); } }
  for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4, c = Math.cos(a), s = Math.sin(a); K.as(SAIL).sheet(3, 3, (u, v) => V(c * (1.0 + 2.5 * v), 8 + s * (1.0 + 2.5 * v), lerp(5.4, 8.6, u) + v * 1.3 * (1 - u * .5)), 0xffffff, I); }   // tail fins
  K.as(BRASS); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + .5; K.add(box, M4(Math.cos(a) * .75, -.6 + Math.sin(a) * .75, 7.9, 1.4, .36, .07, .4, 0, a), 0xd9a24a); }
  K.as(WOOD).sheet(2, 2, (u, v) => V(0, lerp(.2, -2.4, v), 7.3 + u * 1.5 * (1 - v * .3)), 0x7d4729, I); K.tube([V(0, 1.2, -7.2), V(0, 2.3, -10)], .13, .05, 0x8a5230, 6); K.as(SAIL).sheet(2, 4, (u, v) => V(.2 * Math.sin(v * PI), lerp(2.2, 5.6, v), lerp(-9.7, -6.9, u * (1 - v) + v * .9)), 0xffffff, I);
  return K.geo();
}
function island(K, cx, cy, cz, R, seed) {
  const r = mulberry32(seed), n = 26, m = M4(cx, cy, cz), rim = (a) => R * (.78 + .42 * noise2(Math.cos(a) * 1.6 + 20, Math.sin(a) * 1.6 + 20, seed));
  const top = (a, k) => V(Math.cos(a) * rim(a) * k, R * .16 * (1 - k * k) + R * .05 * noise2(Math.cos(a) * k * 4 + 20, Math.sin(a) * k * 4 + 20, seed), Math.sin(a) * rim(a) * k);
  K.as(ROCK).sheet(n, 5, (u, v) => top(u * 2 * PI, v), 0x86a352, m); K.sheet(n, 1, (u, v) => { const q = top(u * 2 * PI, 1); q.y -= v * R * .07; q.multiplyScalar(1 + v * .02); return q; }, 0x6c8a40, m);
  K.sheet(n, 8, (u, v) => { const a = (u % 1) * 2 * PI, k = Math.pow(1 - v, .62) * (.80 + .40 * noise2(Math.cos(a) * 3 + 20, v * 5 + Math.sin(a) * 3 + 20, seed + 1)), q = top(a, 1); return V(q.x * k, -R * .06 - R * 1.25 * v - R * .16 * noise2(Math.cos(a) * 5 + 9, Math.sin(a) * 5 + 9, seed), q.z * k); }, 0xa98a86, m);
  const tw = (x, z, w, h) => { const y = R * .08; K.as(WALLS).add(cyl, m.clone().multiply(M4(x * R, y + h / 2, z * R, w, h, w)), 0xe9d6c2); K.add(cyl, m.clone().multiply(M4(x * R, y + h, z * R, w * 1.25, w * .5, w * 1.25)), 0xd8bfa8); K.as(CLOTH).add(new THREE.ConeGeometry(1, 1, 10), m.clone().multiply(M4(x * R, y + h + w * 1.5, z * R, w * 1.5, w * 2.8, w * 1.5)), 0x4a6a9a); K.as(BRASS).add(ball, m.clone().multiply(M4(x * R, y + h + w * 3, z * R, w * .16, w * .4, w * .16)), 0xf0c060); };
  tw(0, 0, R * .13, R * .95); tw(-.27, .12, R * .09, R * .55); tw(.26, .08, R * .10, R * .68); tw(.08, .34, R * .07, R * .36); K.as(WALLS).add(box, m.clone().multiply(M4(0, R * .2, R * .06, R * .55, R * .28, R * .16)), 0xe2ccb6);
  K.as(ROCK); for (let i = 0; i < 9; i++) { const a = r() * 6.28, k = .5 + .38 * r(), q = top(a, k), s = R * (.05 + .05 * r()); K.add(ball, m.clone().multiply(M4(q.x, q.y + s * .9, q.z, s, s * 1.3, s)), i % 3 ? 0x5f8440 : 0xd98f86); }
  for (let i = 0; i < 3; i++) { const a = r() * 6.28, s = R * (.05 + .06 * r()); K.add(ball, m.clone().multiply(M4(Math.cos(a) * R * 1.35, -R * (.3 + .5 * r()), Math.sin(a) * R * 1.35, s, s * 1.4, s)), 0x9a7f80); }
}

export function createWorld(ctx) {
  const { scene, U, bus } = ctx, A = ctx.api.atmos, G = new THREE.Group(), rnd = mulberry32(3131); G.name = 'clouds'; scene.add(G);
  ctx.camera.far = 700; ctx.camera.updateProjectionMatrix();
  { const t = new THREE.DataTexture(new Uint8Array(64).fill(255), 4, 4); t.needsUpdate = true; U.uWinTex.value = t; }          // open air: no window frames here
  const uNo = { value: noise() }, uPuf = { value: puffTex() }, uLag = { value: new THREE.Vector4(0, 60, 0, 0) }, uBlk = { value: Array.from({ length: NSH }, () => new THREE.Vector4()) }, uShip = { value: Array.from({ length: 4 }, () => new THREE.Vector4(0, -90, 0, 0)) };
  const S = WORLD.sky, SKY = /* glsl */`
uniform sampler2D uNo, uPuf;
vec3 harborSky(vec3 d){ float h = max(d.y,0.), s = max(dot(d,uSunDir),0.); vec3 c = mix(${v3(S.hor)}*.80, ${v3(S.mid)}, smoothstep(0.,.36,h)); c = mix(c, ${v3(S.zen)}, smoothstep(.28,.95,h));
  float away = .5-.5*dot(normalize(d.xz+1e-5),normalize(uSunDir.xz)); c = mix(c, vec3(.62,.44,.66), .55*away*smoothstep(.40,.0,h));
  return c*.74 + ${v3(S.glow)}*(.09*pow(s,5.)+.40*pow(s,40.)); }`;
  const HEAD = A.ATMOS_GLSL + SKY;
  const shader = (vs, fs, o = {}, u = {}) => new THREE.ShaderMaterial({ uniforms: { ...A.atmosUniforms(ctx), uNo, uPuf, ...u }, vertexShader: HEAD + vs, fragmentShader: HEAD + fs, ...o });
  const put = (g, m, o = {}, parent = G) => { const q = new THREE.Mesh(g, m); q.frustumCulled = false; q.matrixAutoUpdate = false; Object.assign(q, o); parent.add(q); return q; };
  const quads = (n, name, a, size) => { const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(2, 2); g.index = q.index; g.setAttribute('position', q.attributes.position); a.forEach((arr, i) => g.setAttribute(name[i], new THREE.InstancedBufferAttribute(arr, size))); g.instanceCount = n; return g; };

  /* ---------- sky: sunrise with fan of rays and high feather clouds ---------- */
  put(new THREE.SphereGeometry(600, 32, 16), shader('varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position = p.xyww; gl_Position.z *= .99999; }', /* glsl */`
varying vec3 vD; void main(){ vec3 d = normalize(vD); float s = max(dot(d,uSunDir),0.); vec3 c = harborSky(d);
  if (d.y > .01) { vec2 h = d.xz/(d.y+.18); h = mat2(.82,.57,-.57,.82)*h; float a = texture2D(uNo, h*vec2(.10,.34)+uTime*.0012).r, b = texture2D(uNo, h*vec2(.30,.95)+.4).g; float m = smoothstep(.50,.86,a+.22*b)*smoothstep(.03,.24,d.y);
    c = mix(c, mix(vec3(.62,.46,.68), vec3(1.10,.72,.56), clamp(a*1.3-.4+.5*pow(s,3.),0.,1.)), m*.50); }
  vec3 x = normalize(cross(uSunDir,vec3(0.,1.,0.))), y = cross(x,uSunDir); float an = atan(dot(d,y),dot(d,x)); vec2 ring = vec2(cos(an),sin(an));
  float ray = texture2D(uNo, ring*.31+vec2(.2,uTime*.0016)).r*.7 + texture2D(uNo, ring*.83+uTime*.0011).r*.5; c += vec3(1.25,.70,.38)*smoothstep(.52,.86,ray)*exp(-acos(min(s,1.))*2.1)*.30;      // long warm rays
  c += vec3(6.,4.4,2.6)*smoothstep(.9986,.9992,s) + vec3(1.6,.95,.5)*pow(s,260.);
  gl_FragColor = vec4(c,1.); }`, { side: THREE.BackSide, depthWrite: false }), { renderOrder: -10 });

  /* ---------- cloud sea. One sheet: flat and low in the yard, rolling hills of vapour outside ---------- */
  const seaGeo = [150, 84].map((n) => { const g = new THREE.PlaneGeometry(1, 1, n, n), P = g.attributes.position, w = (u) => { const a = Math.abs(u); return Math.sign(u) * (a * WIDE + a ** 5 * 420); }; for (let i = 0; i < P.count; i++) P.setXYZ(i, w(P.getX(i) * 2), 0, MID - w(P.getY(i) * 2)); g.deleteAttribute('normal'); g.deleteAttribute('uv'); return g; });
  const SEA = SHADE + /* glsl */`
uniform vec4 uArrow, uHit, uLag, uShip[4];
float yd(vec2 p){ return length(max(abs(p-${BIG ? `vec2(0.,${MID.toFixed(1)}))-vec2(${YARD.x1.toFixed(1)},${(YARD.h / 2).toFixed(1)})` : 'vec2(0.,4.5))-vec2(5.,11.)'},0.)); }
// xyz: height 0..1 and slope of the slowly turning heaps at two sizes
vec3 heap(vec2 p, float f, vec2 v, float l){ mat2 R = mat2(.8,.6,-.6,.8); vec3 a = textureLod(uPuf, p*f + v*uTime, l).xyz, b = textureLod(uPuf, R*p*f*1.31 - v.yx*uTime*.9 + .37, l).xyz; a.yz = (a.yz-.5)*48.*f; b.yz = ((b.yz-.5)*48.*f*1.31)*R; return a*.55 + b*.45; }
// the arrow parts the vapour: 1 in the furrow, and how far beside it
float furrow(vec2 p){ vec2 a = uArrow.xz, ab = uLag.xy-a; float s = clamp(dot(p-a,ab)/max(dot(ab,ab),1e-4),0.,1.); vec2 d = p-a-ab*s; float w = .30+.55*s; return exp(-dot(d,d)/(w*w))*(1.-.75*s)*uArrow.w; }
float ringAt(vec2 p){ float x = (length(p-uHit.xz)-.2-uHit.w*5.)/(.5+uHit.w*.6); return exp(-x*x-uHit.w*1.8); }
float hull4(vec2 p){ float m = 0.; for (int i=0;i<4;i++){ vec2 q = p-uShip[i].xy; q = vec2(q.x*cos(uShip[i].z)-q.y*sin(uShip[i].z), q.x*sin(uShip[i].z)+q.y*cos(uShip[i].z)); q /= vec2(.62,1.62); m = max(m, uShip[i].w*exp(-pow(dot(q,q),1.5))); } return m; }
float seaY(vec2 p){ float d = yd(p), o = smoothstep(.6,9.,d), y = heap(p,.092,vec2(.0040,.0026),0.).x; float yard = y*.24*(1.-.9*furrow(p)) + .05*ringAt(p)*step(d,.01); 
  float big = heap(p,.022,vec2(.0010,.0006),0.).x, far = heap(p,.0062,vec2(.0003,.0002),0.).x; return ${BIG ? '(yard-.32)' : 'min(yard,.245)'}*(1.-o) + o*(-2.3 + 1.3*y*.6 + 2.6*big*smoothstep(4.,26.,d) + 9.*(far-.35)*smoothstep(30.,140.,d)); }`;
  const sea = put(seaGeo[0], shader(SEA + 'varying vec3 vP; void main(){ vP = vec3(position.x, seaY(position.xz), position.z); gl_Position = projectionMatrix*viewMatrix*vec4(vP,1.); }', SEA + /* glsl */`
varying vec3 vP; void main(){ vec2 p = vP.xz; float d = yd(p), in_ = 1.-smoothstep(.3,2.5,d), dist = length(cameraPosition-vP), lod = max(0., log2(dist*.0035*256.*.092)); vec3 rd = (vP-cameraPosition)/dist;
  vec3 a = heap(p,.092,vec2(.0040,.0026),lod), b = heap(p,.34,vec2(-.007,.005),lod+1.5), g = heap(p,.022,vec2(.0010,.0006),max(0.,lod-2.4)), f = heap(p,.0062,vec2(.0003,.0002),max(0.,lod-4.2));
  float fu = furrow(p), h = a.x*.62+b.x*.38; vec2 sl = a.yz*.58 + b.yz*.075*smoothstep(60.,10.,dist) + (g.yz*2.0*smoothstep(4.,26.,d) + f.yz*6.*smoothstep(30.,140.,d))*(1.-in_);
  vec2 fs = vec2(furrow(p+vec2(.08,0.))-fu, furrow(p+vec2(0.,.08))-fu)/.08; sl -= fs*.55; float ri = ringAt(p); vec3 n = normalize(vec3(-sl.x,1.,-sl.y));
  float nl = clamp((dot(n,uSunDir)+.30)/1.05,0.,1.), hol = smoothstep(.28,.80,mix(h, g.x*.5+h*.5, smoothstep(8.,40.,d))), sh = d < 14. ? wallShade(vP) : 1., boat = d < .01 ? hull4(p) : 0.;
  vec3 L = sunAt(vP)*mix(.50,1.,sh), sun = uSunCol*vec3(1.16,1.0,.90);
  vec3 c = mix(vec3(.24,.23,.46), vec3(.55,.50,.65), hol)*(.75+.35*n.y);                                                 // lilac in the hollows
  c += L*sun*nl*nl*mix(.034,.112,hol);                                                                       // peach on the crowns
  float back = pow(max(dot(rd,uSunDir),0.),3.); c += sun*L*back*(.05+.16*(1.-hol))*(1.-in_*.5);                              // light through the thin parts
  c = mix(c, vec3(.17,.20,.42), .82*smoothstep(.15,.8,fu)); c += sun*.075*smoothstep(.05,.22,fu)*smoothstep(.6,.25,fu); // furrow: blue depth, bright lips
  c *= 1.-.50*boat; c += sun*.05*ri; c *= mix(.62,.40,in_); c += glowAt(vP,n)*.45;      // tuned with post.js: bloom of a brighter floor would veil the glass
  c = applyFog(c, vP, cameraPosition); c = mix(c, harborSky(normalize(vec3(rd.x,.012,rd.z))), smoothstep(90.,430.,dist)); gl_FragColor = vec4(c,1.); }`, {}, { uArrow: U.uArrow, uHit: U.uHit, uLag, uBlk, uShip }), { name: 'cloud-sea' });

  /* ---------- one lit material for everything built ---------- */
  const mat = () => { const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .85, vertexColors: true, side: THREE.DoubleSide });
    m.onBeforeCompile = (s) => { s.uniforms.uNo = uNo; s.uniforms.uT = U.uTime;
      s.vertexShader = 'attribute float aK; varying float vK; varying vec3 vL; uniform float uT;\n' + s.vertexShader.replace('#include <color_vertex>', `#include <color_vertex>
  vK = aK; vL = position;
  #ifdef USE_INSTANCING_COLOR
  if (abs(aK-1.) > .5) vColor.rgb = color.rgb;
  #endif`).replace('#include <begin_vertex>', '#include <begin_vertex>\n if (abs(aK-1.) < .5) transformed += normal*sin(uT*2.3+position.x*1.7+position.z*1.1)*.010*clamp(length(position),0.,4.);');
      s.fragmentShader = 'uniform sampler2D uNo; varying float vK; varying vec3 vL;\n#define IS(k) (abs(vK-k)<.5)\n' + s.fragmentShader.replace('#include <color_fragment>', /* glsl */`#include <color_fragment>
  { vec3 fn = normalize(cross(dFdx(vL),dFdy(vL))); vec2 q = abs(fn.y)>.6 ? vL.xz : (abs(fn.x)>abs(fn.z) ? vL.zy : vL.xy); float nr = smoothstep(26.,5.,length(cameraPosition-atmP)), n = texture2D(uNo,q*.31).r, f = texture2D(uNo,q*1.3).g;
    if (IS(0.)) { float gr = texture2D(uNo, q*vec2(.55,3.1)).b*.6 + texture2D(uNo, q.yx*vec2(.55,3.1)+.3).b*.4; diffuseColor.rgb *= (.62+.42*n+.30*f)*vec3(.62,.47,.37); diffuseColor.rgb *= mix(1., .55+.9*gr, .75*nr); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.50,.42,.42), .16*smoothstep(.5,.8,n)); }
    else if (IS(1.) || IS(5.)) diffuseColor.rgb *= (.86+.22*n)*.62; else if (IS(4.)) diffuseColor.rgb *= .65+.5*step(.5,fract((q.x+q.y)*9.));
    else if (IS(7.)) diffuseColor.rgb *= .28+.38*texture2D(uNo,q*.09).r+.32*texture2D(uNo,q*.23).g;
    else if (IS(6.)) diffuseColor.rgb *= .48+.2*n; }`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n if (IS(2.)) roughnessFactor = .34;').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n if (IS(2.)) metalnessFactor = .85;')
        .replace('#include <emissivemap_fragment>', /* glsl */`#include <emissivemap_fragment>
  if (IS(3.)) totalEmissiveRadiance += vec3(2.3,1.0,.28); if (IS(2.)) totalEmissiveRadiance += diffuseColor.rgb*.10;
  if (IS(1.) || IS(5.)) totalEmissiveRadiance += diffuseColor.rgb*uSunCol*.055*(1.+1.6*pow(max(dot(normalize(atmP-cameraPosition),uSunDir),0.),3.));       // sun shines through cloth
  if (IS(6.)) { vec3 wn = normalize(cross(dFdx(vL),dFdy(vL))); vec2 w = vec2(atan(wn.x,wn.z)*2.+vL.x*.3, vL.y*.55), e = abs(fract(w)-.5); if (abs(wn.y)<.4) totalEmissiveRadiance += vec3(1.5,.8,.3)*step(e.x,.14)*step(e.y,.24)*step(.5,fract(sin(dot(floor(w),vec2(12.9,78.2)))*437.5)); }`); };
    return A.atmos(m); };
  const built = mat();

  /* ---------- piers: left, right, far. Local: s along, u outward ---------- */
  { const K = new Rig(), r = mulberry32(77), wood = [0xb98a5c, 0xa87848, 0xc79a6a, 0x9c6c42, 0xb08256];
    const pier = (len, M) => { const P = (...a) => M.clone().multiply(M4(...a)), T = (pts, a, b, c, n) => K.tube(pts.map((q) => q.applyMatrix4(M)), a, b, c, n), pick = () => wood[r() * 5 | 0]; K.as(WOOD);
      if (!BIG) for (let i = 0; i < 4; i++) for (let s = 0; s < len - .1;) { const l = Math.min(len - s, 2.2 + r() * 1.6); K.add(box, P(s + l / 2, .10 + i * .27, .07 + r() * .02, l - .03, .235, .09), pick(), .25, r); s += l; }   // inner face boards
      if (!BIG) K.add(box, P(len / 2, .45, .24, len, 1.05, .14), 0x4a3040); if (!BIG) K.add(box, P(len / 2, 1.07, .17, len, .13, .32), 0xd0a678, .1, r);
      for (let s = .15; s < len; s += .31) K.add(box, P(s, .985 + r() * .012, 1.42, .29, .07, 2.15 + r() * .08), pick(), .3, r);                                                             // deck
      for (let s = .6; s < len; s += 2.35) { K.add(cyl, P(s, -.9, .16, .15, 4.0, .15), 0x8a5c3a); K.add(cyl, P(s, -.55, 2.32, .17, 4.6, .17), 0x8a5c3a, .2, r); K.as(BRASS).add(cyl, P(s, 1.22, .36, .035, .40, .035), 0xd9a24a).add(ball, P(s, 1.45, .36, .06, .06, .06), 0xf0c060).add(cyl, P(s, 1.76, 2.32, .19, .09, .19), 0xd9a24a); 
        if (s + 2.35 < len) { K.as(ROPE); T(Array.from({ length: 9 }, (_, i) => V(s + 2.35 * i / 8, 1.62 - .30 * Math.sin(i / 8 * PI), 2.32)), .035, .035, 0xd9bb8c, 5); } K.as(WOOD); }
      K.as(BRASS); if (!BIG) T([V(.1, 1.36, .36), V(len - .1, 1.36, .36)], .036, .036, 0xe2ab52, 6); };
    const ry = (x, z, a) => new THREE.Matrix4().makeRotationY(a).setPosition(x, 0, z);
    const PX = BIG ? YARD.x1 + .55 : 5.0, PZ = BIG ? YARD.z0 - .55 : -6.5, SL = BIG ? YARD.h + 3.2 : 25.2;   // Big: decks stand outside the arena walls
    pier(SL, ry(-PX, 16.1, PI / 2).multiply(new THREE.Matrix4().makeScale(1, 1, -1))); pier(SL, ry(PX, 16.1, PI / 2)); pier(BIG ? 2 * PX + .2 : 10.2, ry(-PX - .1, PZ, 0).multiply(new THREE.Matrix4().makeScale(1, 1, -1)));
    const at = (x, z) => { K.move = shift(x, z); };                                                              // one whole object per anchor
    // goods on the decks, lamp posts, mooring masts, two jetties
    const crate = (x, y, z, s, a) => { at(x, z); const m = M4(x, y + s / 2, z, 1, 1, 1, 0, a, 0); crateAt(K, m, s, s, s, r); };
    for (const s of [-1, 1]) { for (const z of [12.2, 6.8, 1.2, -4.4]) { at(s * 7.0, z); K.as(WOOD).add(cyl, M4(s * 7.0, 2.1, z, .06, 2.3, .06), 0x6d4630); K.as(BRASS).tube([V(s * 7.0, 3.1, z), V(s * 6.8, 3.32, z), V(s * 6.55, 3.22, z)], .03, .025, 0xd9a24a, 5); lantern(K, s * 6.55, 2.98, z, .17); }
      at(s * 7.35, -8.5); K.as(WOOD).add(cyl, M4(s * 7.35, 4.4, -8.5, .15, 9, .15), 0x7a5034).add(box, M4(s * 7.35, 7.4, -8.5, 2.6, .12, .12), 0x7a5034); K.as(BRASS).add(ball, M4(s * 7.35, 9, -8.5, .22, .22, .22), 0xf0c060);
      for (let i = 0; i < 2; i++) K.as(i ? CLOTH : SAIL).sheet(5, 2, (u, v) => V(s * 7.35 + s * u * 2.4, 8.6 - i * 2.0 - v * .75 * (1 - u * .75) - .18 * u, -8.5 + .22 * Math.sin(u * 6 + i)), i ? 0xffd9a0 : 0xe8735a, new THREE.Matrix4()); 
      at(s * 7.7, s < 0 ? -5.6 : -1.2); K.as(WOOD); for (let i = 0; i < 16; i++) K.add(box, M4(s * (7.7 + i * .36), .93, s < 0 ? -5.6 : -1.2, .34, .08, 1.7), wood[i % 5], .3, r); for (const q of [7.9, 10.4, 13.1]) for (const e of [-.85, .85]) K.add(cyl, M4(s * q, -.8, (s < 0 ? -5.6 : -1.2) + e, .13, 4.6, .13), 0x8a5c3a); }
    for (const [x, z, s, a] of [[6.6, 9.8, .62, .2], [6.7, 9.1, .5, -.3], [-6.7, 4.2, .66, .1], [-6.5, 3.4, .5, .5], [-6.8, 10.1, .55, .3], [6.7, -3.2, .7, .15], [2.6, -8.2, .62, .2], [3.35, -8.1, .5, -.2], [-3.4, -8.2, .66, .1]]) crate(x, 1.02, z, s, a); crate(-6.65, 1.68, 4.15, .42, .5); crate(6.7, 1.72, -3.2, .45, .6);
    for (const [x, z] of [[6.75, 4.2], [6.35, 3.75], [-6.8, -1.6], [-6.75, 8.2], [.9, -8.3], [-1.6, -8.25]]) { at(x, z); barrel(K, x, 1.02, z, .27, .72); }
    K.as(ROPE); for (const [x, z] of [[6.3, 6.0], [-6.3, 6.1], [-6.35, -3.3], [6.3, .2]]) for (let i = 0; i < 3; i++) { at(x, z); K.add(new THREE.TorusGeometry(.24 - i * .03, .05, 5, 14).rotateX(PI / 2), M4(x, 1.08 + i * .08, z), 0xd2b07c); }
    // mooring lines to the two near ships
    K.move = [0, 0]; const rope = (...p) => K.tube(p.map(([x, y, z]) => { const q = spread(x, z); return V(q[0], y, q[1]); }), .05, .05, 0xd9bb8c, 5);
    rope([-7.35, 1.7, -5.6], [-10, 1.2, -7], [-13, 3.4, -9]); rope([7.35, 1.7, -1.2], [10, 1.3, -3], [13, 3.6, -6]);
    put(K.geo(), built, { castShadow: true, receiveShadow: true, name: 'piers' });
    if (!BIG) { const R = new Rig(); R.as(BRASS).tube([V(-5.1, 1.0, 15.75), V(5.1, 1.0, 15.75)], .04, .04, 0xe2ab52, 6); for (const x of [-4.9, -1.65, 1.65, 4.9]) { R.as(WOOD).add(cyl, M4(x, .1, 15.75, .09, 2.0, .09), 0x9c6c42); R.as(BRASS).add(ball, M4(x, 1.12, 15.75, .10, .10, .10), 0xf0c060); }
    R.as(ROPE); for (let k = 0; k < 3; k++) R.tube(Array.from({ length: 9 }, (_, i) => V(-4.9 + k * 3.27 + i * .408, .78 - .26 * Math.sin(i / 8 * PI), 15.75)), .03, .03, 0xd9bb8c, 5);
    nearRail(ctx, put(R.geo(), built, { name: 'near-rail' })); } }
  function crateAt(K, m, w, h, d, r) { const c = [0xc08a54, 0xa9713f, 0xd0a06a, 0x9a6844][r() * 4 | 0], P = (...a) => m.clone().multiply(M4(...a)), t = Math.min(w, h, d) * .13; K.as(WOOD).add(box, P(0, 0, 0, w - t * .7, h - t * .7, d - t * .7), c, .2, r);
    for (const s of [-1, 1]) for (const q of [-1, 1]) { K.add(box, P(s * (w - t) / 2, 0, q * (d - t) / 2, t, h, t), 0xe0b67e, .15, r); K.add(box, P(0, s * (h - t) / 2, q * (d - t) / 2, w - 2 * t, t, t), 0xe0b67e, .15, r); K.add(box, P(s * (w - t) / 2, q * (h - t) / 2, 0, t, t, d - 2 * t), 0xe0b67e, .15, r); }
    for (const s of [-1, 1]) for (const q of [-1, 1]) K.as(BRASS).add(box, P(s * (w / 2 - t * .5), h / 2 - t * .4, q * (d / 2 - t * .5), t * 1.25, t, t * 1.25), 0xd9a24a); }
  function barrel(K, x, y, z, r, h) { K.as(WOOD).sheet(12, 4, (u, v) => { const a = u * 2 * PI, q = r * (.82 + .18 * Math.sin(v * PI)); return V(Math.cos(a) * q, v * h, Math.sin(a) * q); }, 0xa56e40, M4(x, y, z)); K.add(cyl, M4(x, y + h - .03, z, r * .8, .03, r * .8), 0xc79a6a); K.as(BRASS); for (const v of [.16, .5, .84]) K.add(cyl, M4(x, y + h * v, z, r * (.85 + .18 * Math.sin(v * PI)), .045, r * (.85 + .18 * Math.sin(v * PI))), 0xc08a40); }

  /* ---------- blockers: crates roped together, buoys where the rule says round ---------- */
  const blk = new THREE.Group(), bMesh = put(new THREE.BufferGeometry(), built, { castShadow: true, receiveShadow: true, visible: false }, blk); G.add(blk);
  function buildBlocks() {
    if (BIG) return;                                             // arena.js draws the hall walls
    const list = ctx.stage?.blocks || [], K = new Rig(), r = mulberry32(60 + (ctx.stage?.seed | 0));
    for (let i = 0; i < NSH; i++) { const b = list[i]; if (b) uBlk.value[i].set(b.x, b.z, b.w, b.h); else uBlk.value[i].set(0, 0, 0, 0); }
    for (const b of list) { const cx = b.x + b.w / 2, cz = b.z + b.h / 2;
      if (b.kind === 'round') { const q = b.r || b.w / 2; for (let i = 0; i < 5; i++) K.as(CLOTH).add(cyl, M4(cx, .2 + i * .3, cz, q * (1 - i * .02), .3, q * (1 - i * .02)), i & 1 ? 0xfff0e0 : 0xe8735a); K.as(BRASS).add(cyl, M4(cx, 1.58, cz, q * .8, .1, q * .8), 0xd9a24a); lantern(K, cx, 1.68, cz, .1); continue; }
      const lx = b.w > b.h, L = lx ? b.w : b.h, T = lx ? b.h : b.w, yaw = b.ang || 0;
      for (let y = .06, row = 0; row < 3; row++) { const h = [.66, .56, .42][row]; let n = Math.max(1, Math.round(L / (row === 1 ? .82 : .66))), s = -L / 2; const w = Array.from({ length: n }, () => .8 + r() * .4), sum = w.reduce((a, c) => a + c, 0);
        for (const e of w) { const l = e / sum * L, o = s + l / 2; s += l; crateAt(K, M4(cx, 0, cz, 1, 1, 1, 0, (lx ? 0 : PI / 2) + yaw, 0).multiply(M4(o, y + h / 2, 0)), l - .015, h - .01, T, r); } y += h; }
      const M = M4(cx, 0, cz, 1, 1, 1, 0, (lx ? 0 : PI / 2) + yaw, 0); K.as(ROPE); for (const o of [-.28, .28]) K.tube([V(o * L, .05, T / 2 + .02), V(o * L, 1.72, T / 2 + .02), V(o * L, 1.72, -T / 2 - .02), V(o * L, .05, -T / 2 - .02)].map((q) => q.applyMatrix4(M)), .028, .028, 0xe6cfa2, 5); }
    bMesh.geometry.dispose(); bMesh.visible = list.length > 0; if (list.length) bMesh.geometry = K.geo();
  }

  /* ---------- sky ships: four small ones carry the glass, the fleet lies at anchor ---------- */
  const fleetOf = (g, n, o) => { const m = new THREE.InstancedMesh(g, built, n); m.frustumCulled = false; m.matrixAutoUpdate = false; Object.assign(m, o); G.add(m); return m; };
  const TINT = [0xe8603c, 0x2f9c9c, 0xf0952c, 0x8a62c8].map((c) => new THREE.Color(c)), GREY = new THREE.Color(0x6a5a78), col = new THREE.Color();
  const boats = fleetOf(smallShip(), DISC_COUNT, { castShadow: true, receiveShadow: true, name: 'carriers' }), boat = Array.from({ length: DISC_COUNT }, (_, i) => ({ x: 0, z: -90, px: 0, dir: 1, v: 0, dim: 0, ph: i * 1.9, on: false }));
  const FLEET = [[-15.5, 3.4, -11, 1, 2.7, 0], [15.5, 3.2, -8, .95, .35, 1], [-30, 10, -46, 1.3, 1.9, 2], [25, 14, -58, 1.4, -.9, 0], [-4, 26, -120, 2.0, 1.2, 3], [-70, 18, -95, 2.4, 2.3, 1], [58, 7, -34, 1.5, -.5, 2], [-24, 5, 40, 1.2, .8, 3], [27, 8, 46, 1.3, 2.6, 0]];
  const fleet = fleetOf(bigShip(), FLEET.length, { name: 'fleet' }); FLEET.forEach((f, i) => fleet.setColorAt(i, TINT[f[5]])); boat.forEach((b, i) => boats.setColorAt(i, TINT[i % 4]));
  for (const f of FLEET) [f[0], f[2]] = spread(f[0], f[2]);
  const isl = new THREE.Group(); G.add(isl); { const K = new Rig(); for (const a of [[20, 13, -96, 15, 3], [-46, 22, -130, 20, 4], [62, 30, -150, 22, 5], [-34, 5, -30, 5, 6], [40, 6, 12, 7, 7], [-44, 12, 34, 9, 8], [12, 15, 78, 11, 9]]) { [a[0], a[2]] = spread(a[0], a[2]); island(K, ...a); } put(K.geo(), built, { name: 'islands' }, isl); }

  /* ---------- cloud banks: heaps with real relief, back to front ---------- */
  let banks, bankMax; { const L = [], add = (x, y, z, s, k = 1) => L.push([...((p) => [p[0], y, p[1]])(spread(x, z)), s, rnd() * 4 | 0, rnd(), k]);
    for (let i = 0; i < 46; i++) { const a = i / 46 * 6.283 + rnd() * .1, R = 170 + rnd() * 120; add(Math.sin(a) * R, 6 + rnd() * 16, 4 - Math.cos(a) * R, 38 + rnd() * 34); }
    for (let i = 0; i < 44; i++) { const a = rnd() * 6.283, R = 48 + rnd() * 80, x = Math.sin(a) * R, z = 4 - Math.cos(a) * R; add(x, rnd() * 4 - 1 + (rnd() < .2 ? 14 + rnd() * 12 : 0), z, 10 + rnd() * 14); }
    for (let i = 0; i < 34; i++) { const s = i & 1 ? 1 : -1; add(s * (11 + rnd() * 18), -1.2 + rnd() * 1.2, -32 + rnd() * 42, 3 + rnd() * 3.2, .9); } for (let i = 0; i < 12; i++) add(-16 + rnd() * 32, -1.0 + rnd(), -15 - rnd() * 22, 3.5 + rnd() * 4, .9);
    L.sort((a, b) => Math.hypot(b[0], b[2] - 4) - Math.hypot(a[0], a[2] - 4)); const a = new Float32Array(L.length * 4), b = new Float32Array(L.length * 4); L.forEach((e, i) => { a.set(e.slice(0, 4), i * 4); b.set([e[4], e[5], e[6], 0], i * 4); });
    bankMax = L.length; banks = quads(bankMax, ['aP', 'aQ'], [a, b], 4);
    put(banks, shader(/* glsl */`attribute vec4 aP, aQ; varying vec2 vU, vS; varying vec3 vP; varying float vA; void main(){ vec3 c = aP.xyz; c.x += 1.2*sin(uTime*.05+aQ.y*20.)*(1.+aP.w*.05); c.y += .25*sin(uTime*.21+aQ.y*9.);
  vec3 f = normalize(cameraPosition-c), x = normalize(cross(vec3(0.,1.,0.),f)), y = normalize(mix(cross(f,x), vec3(0.,1.,0.), .5)); float fl = aQ.y<.5?-1.:1.; vP = c + (x*position.x*1.25+y*position.y*.86)*aP.w; vec2 uv = position.xy*.5+.5; if (fl<0.) uv.x = 1.-uv.x; vU = (uv*.98+.01+vec2(mod(aQ.x,2.),floor(aQ.x*.5)))*.5;
  vS = vec2(dot(uSunDir,x)*fl, dot(uSunDir,y)); vA = aQ.z*smoothstep(3.,9.,length(cameraPosition-c)-aP.w*.4); gl_Position = projectionMatrix*viewMatrix*vec4(vP,1.); }`, /* glsl */`uniform sampler2D uHeap; varying vec2 vU, vS; varying vec3 vP; varying float vA;
void main(){ vec4 t = texture2D(uHeap,vU); if (t.a < .01) discard; vec2 n = t.xy*2.-1.; vec3 rd = normalize(vP-cameraPosition); float s = max(dot(rd,uSunDir),0.), z = sqrt(max(0.,1.-dot(n,n)));
  float out_ = max(abs(vP.x)-${BIG ? '19.6' : '7.6'}, max(${BIG ? '-49.5' : '-9.5'}-vP.z, vP.z-19.)); if (out_ < 0.) discard; float l = clamp(.50+.62*dot(n,normalize(vS+vec2(0.,.35)))+.12*z,0.,1.); vec3 c = mix(vec3(.36,.29,.52), vec3(.80,.55,.62), smoothstep(.1,.6,l)); c = mix(c, vec3(1.16,.88,.72), smoothstep(.5,1.,l));
  c += vec3(1.5,.85,.42)*pow(s,6.)*(1.-t.b)*.55; float d = length(vP-cameraPosition); c = mix(c, harborSky(normalize(vec3(rd.x,max(rd.y,.012),rd.z))), .72*smoothstep(30.,330.,d)); gl_FragColor = vec4(c*.80, t.a*vA*.96*smoothstep(0.,1.6,out_)); }`, { transparent: true, depthWrite: false }, { uHeap: { value: heapTex() } }), { renderOrder: 3, name: 'banks' }); }

  /* ---------- birds ---------- */
  let birds; { const n = 26, g = birds = new THREE.InstancedBufferGeometry(), a = new Float32Array(n * 4); for (let i = 0; i < a.length; i++) a[i] = rnd(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -.32, .55, 0, -.02, 0, 0, .26, 1.25, 0, .22, -.55, 0, -.02, -1.25, 0, .22], 3)); g.setIndex([0, 1, 2, 1, 3, 2, 0, 2, 4, 4, 2, 5]); g.setAttribute('aR', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = n;
    put(g, shader(/* glsl */`attribute vec4 aR; varying vec3 vP; varying float vT; void main(){ float k = floor(aR.x*4.), R = 20.+k*13.+7.*aR.y, t = uTime*(.16-.02*k)*(k==1.?-1.:1.)+k*1.7+aR.y*1.1, dir = k==1.?-1.:1.; vec3 c = vec3(sin(t)*R*1.2, 9.+k*4.5+3.*aR.z+.6*sin(uTime*.7+aR.w*9.), -16.-k*11.+cos(t)*R*.55);
  vec2 v = normalize(vec2(cos(t)*1.2,-sin(t)*.55))*dir; float fl = sin(uTime*(6.+2.*aR.w)+aR.z*20.)*(.5+.5*sin(uTime*.6+aR.w*12.)); vec3 p = position*(.62+.3*aR.w); p.y = abs(position.x)*(.25+.55*fl)*.7; vP = c + vec3(-v.y,0.,v.x)*p.x + vec3(0.,p.y,0.) - vec3(v.x,0.,v.y)*p.z; vT = abs(position.x); gl_Position = projectionMatrix*viewMatrix*vec4(vP,1.); }`,
      'varying vec3 vP; varying float vT; void main(){ vec3 c = mix(vec3(.75,.62,.68), vec3(.20,.16,.28), smoothstep(.8,1.2,vT)); gl_FragColor = vec4(applyFog(c,vP,cameraPosition),1.); }', { side: THREE.DoubleSide }), { name: 'birds' }); }

  /* ---------- long warm sun rays ---------- */
  let rays, rayMesh; const uBeam = { value: 1 }; { const at = [[-7.6, -9, 1.5], [6.8, -12, 1.8], [9.5, -4, 1.3], [-12, -2, 2.0], [-8.4, 6, 1.1], [1.5, -13, 1.4], [-18, -24, 3.2], [14, -28, 3.4], [22, -16, 2.6], [-4, -36, 4]]; for (const a of at) [a[0], a[1]] = spread(a[0], a[1]); const g = rays = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0], 3)); g.setIndex([0, 1, 2, 2, 1, 3]); g.setAttribute('aB', new THREE.InstancedBufferAttribute(new Float32Array(at.flat()), 3)); g.instanceCount = at.length;
    rayMesh = put(g, shader(/* glsl */`attribute vec3 aB; uniform float uBeam; varying vec2 vU; varying float vA, vS; varying vec3 vP; void main(){ float hi = smoothstep(4.,16.,cameraPosition.y), ph = aB.x*1.7+aB.y; vec3 p = vec3(aB.x+1.2*sin(uTime*.08+ph), -.6, aB.y) + uSunDir*position.y*42., x = normalize(cross(uSunDir,cameraPosition-p)); p += x*position.x*aB.z*(1.+.35*position.y); vU = position.xy; vP = p; vS = aB.x*.37;
  vA = uBeam*(.75+.25*sin(uTime*.31+ph))*mix(.115,.050,hi); gl_Position = projectionMatrix*viewMatrix*vec4(p,1.); }`, /* glsl */`varying vec2 vU; varying float vA, vS; varying vec3 vP; void main(){ float e = 1.-vU.x*vU.x, l = length(vP-cameraPosition); vec3 rd = (vP-cameraPosition)/l; float st = texture2D(uNo, vec2(vU.x*.21+vS, vU.y*.05+uTime*.003)).r;
  float a = e*e*(.35+1.2*smoothstep(.38,.72,st))*smoothstep(-.8,2.,vP.y)*smoothstep(.95,.2,vU.y)*vA*smoothstep(1.5,8.,l); for (int i=0;i<4;i++) a *= 1.-.8*uDiscY[i].w*(1.-smoothstep(.9,2.,length(cross(uDisc[i].xyz-cameraPosition,rd))/max(uDisc[i].w,.01)));
  gl_FragColor = vec4(uSunCol*vec3(1.,.92,.86)*a,1.); }`, { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }, { uBeam }), { renderOrder: 8, name: 'rays' }); }

  /* ---------- shared kit: rune plates, light motes ---------- */
  const runes = BIG ? null : runePlates(ctx, { color: 0x6ff2e0, slate: 0x6a6f92, glow: 1, y: 1.20, inset: .06, tilt: .8, w: .82, h: .70 });
  const motes = weather(ctx, { kind: 'dust', count: 260, box: [30, 9, 34], color: 0xffe2c0, size: .035, speed: .25 });

  /* ---------- live ---------- */
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), eu = new THREE.Euler(0, 0, 0, 'YXZ'), pv = V(0, 0, 0), sv = V(1, 1, 1); let rise = 1, riseV = 1, pend = false, kick = 0;
  buildBlocks(); bus.on('stage', () => { pend = true; riseV = -1; }); bus.on('bounce', (e) => { if (e.kind !== 'wall') kick = 1; });
  function setTier(t) { const lo = t < 2; sea.geometry = seaGeo[lo ? 1 : 0]; banks.instanceCount = bankMax; birds.instanceCount = lo ? 12 : 26; rays.instanceCount = lo ? 6 : 10; fleet.count = lo ? 6 : FLEET.length; motes?.setCount?.(lo ? .5 : 1); }
  function place(dt) {
    const list = ctx.stage?.discs || [], t = ctx.time, sunk = 1 - (rise < 1 && riseV > 0 ? 1 - Math.pow(1 - rise, 3) * Math.cos(rise * 7) : rise);
    for (let i = 0; i < DISC_COUNT; i++) { const b = boat[i], d = list[i];
      if (d && riseV > 0) { if (!b.on || Math.abs(d.x - b.px) > 2) { b.px = d.x; b.v = 0; } const dx = d.x - b.px; if (Math.abs(dx) > 1e-5) b.dir = Math.sign(dx); b.px = d.x; b.x = d.x; b.z = d.z; b.on = true;
        // speed from the place on the swing, not from dt: slow motion and pauses never shake the ship
        const ax = Math.abs(d.drift?.ax ?? 0), u = d.x0 == null || !ax || d.drift.from === null ? 1 : clamp((d.x - d.x0) / ax, -1, 1), v = b.dir * Math.sqrt(1 - u * u);   /* no drift, or not yet: the ship lies still */ b.v += (v - b.v) * Math.min(1, dt * 5); } else if (!d) b.on = false;
      const up = d ? d.up !== false : false; b.dim += ((up ? 0 : 1) - b.dim) * Math.min(1, dt * 2.5);
      const flip = i & 1, yaw = (flip ? PI : 0) + (flip ? 1 : -1) * b.v * 1.15 + .10 * Math.sin(t * .37 + b.ph), k = b.on ? 1 : 0, dip = .03 * Math.sin(t * 1.25 + b.ph) - b.dim * .05;
      eu.set(.030 * Math.sin(t * .93 + b.ph * 2), yaw, .035 * Math.sin(t * 1.07 + b.ph) - Math.abs(b.v) * .07 * (flip ? -b.dir : b.dir)); pv.set(b.x, Math.min(.015, dip) - sunk * 1.3, b.z); sv.setScalar(k || 1e-4); boats.setMatrixAt(i, m4.compose(pv, q4.setFromEuler(eu), sv));
      boats.setColorAt(i, col.copy(TINT[i % 4]).lerp(GREY, b.dim * .72)); if (i < 4) uShip.value[i].set(b.x, b.z, yaw, k * clamp(1 - sunk, 0, 1)); }
    boats.instanceMatrix.needsUpdate = true; boats.instanceColor.needsUpdate = true;
    sv.setScalar(1); for (let i = 0; i < FLEET.length; i++) { const f = FLEET[i], p = i * 2.1; eu.set(.018 * Math.sin(t * .31 + p), f[4] + .04 * Math.sin(t * .13 + p), .030 * Math.sin(t * .42 + p)); pv.set(f[0] + .4 * Math.sin(t * .11 + p), f[1] + .35 * Math.sin(t * .37 + p) * f[3], f[2]); fleet.setMatrixAt(i, m4.compose(pv, q4.setFromEuler(eu), sv.setScalar(f[3]))); }
    fleet.instanceMatrix.needsUpdate = true; blk.position.y = -sunk * 2.1 + .025 * Math.sin(t * 1.1) - .07 * kick * Math.sin(kick * 9); blk.visible = rise > .002; isl.position.y = .5 * Math.sin(t * .17);
  }
  function update(dt = 0) {
    if (riseV < 0) { rise = Math.max(0, rise - dt / .3); if (rise === 0) { if (pend) buildBlocks(); pend = false; riseV = 1; for (const b of boat) b.on = false; } } else if (rise < 1) rise = Math.min(1, rise + dt / .85);
    kick = Math.max(0, kick - dt * 1.6); uBeam.value = ctx.tw('beams') ?? 1; rayMesh.visible = uBeam.value > 0;
    const a = U.uArrow.value, l = uLag.value, e = a.w < .02 || Math.hypot(a.x - l.x, a.z - l.y) > 14 ? 1 : 1 - Math.exp(-dt * 1.7); l.x += (a.x - l.x) * e; l.y += (a.z - l.y) * e;   // the furrow closes behind the arrow
    place(dt); runes?.update?.(dt); motes?.update?.(dt);
  }
  setTier(ctx.tier ?? 2); update(0);
  return { group: G, update, setTier, runePos: (w, i, out = V(0, 0, 0)) => (runes ? runes.runePos(w, i, out) : out.set(0, AH, YARD.z0)) };
}

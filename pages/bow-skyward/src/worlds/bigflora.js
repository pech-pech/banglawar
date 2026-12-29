// Plants of the three big lands (maker FLORA): the world's own plants (<id>-art.js `plants`) scattered once over the whole land, drawn in
// three rings (full, lite, flat card), plus a wrapped near-ground cover. Data parts (floraPart) run in node and in the workers.
import * as THREE from '../../vendor/three.module.js';
import { take } from '../bake.js';
import { isleMaterial, isleUniforms, updateWind } from '../terrain.js';
import { TAU, clamp, lerp, smooth, mulberry32, noise2, WORLD, K, ISLANDS, LANDS, POOLS, ARCHES, VENTS, HOMES, TARGET_SPOTS, nextStation, edgeT, groundY, poolAt, ribbonQ } from '../layout.js';

// written out one by one so the packer sees them
const ART = { redrock: () => import('./redrock-art.js'), ember: () => import('./ember-art.js'), frost: () => import('./frost-art.js') };
let PLANTS = [];
if (ART[WORLD.id]) { try { PLANTS = ((await ART[WORLD.id]()).plants || []).slice(0, 8); } catch (e) { console.warn('[skyward] no plants for ' + WORLD.id, e); } }

export const FLORA_KEYS = ['plants', 'spread', 'gmap'];
const CELL = 128, COLS = 4, ROWS = 2, AMAX = 1.5, STRIDE = 8; // instance: x, y, z, scale, yaw, tint, rank, phase

/* ================================================================ plant shapes + card pictures */
function flat(g) { // any art geometry -> plain arrays + triangle index
  const P = g.attributes.position, n = P.count;
  if (!g.attributes.normal) g.computeVertexNormals();
  const N = g.attributes.normal, C = g.attributes.color, B = g.attributes.aBend;
  let top = 1e-3; for (let i = 0; i < n; i++) top = Math.max(top, P.getY(i));
  const p = new Float32Array(n * 3), nn = new Float32Array(n * 3), c = new Float32Array(n * 3), b = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    p[i * 3] = P.getX(i); p[i * 3 + 1] = P.getY(i); p[i * 3 + 2] = P.getZ(i);
    nn[i * 3] = N.getX(i); nn[i * 3 + 1] = N.getY(i); nn[i * 3 + 2] = N.getZ(i);
    c[i * 3] = C ? C.getX(i) : 0.2; c[i * 3 + 1] = C ? C.getY(i) : 0.2; c[i * 3 + 2] = C ? C.getZ(i) : 0.2;
    b[i] = B ? B.getX(i) : clamp(P.getY(i) / top, 0, 1) ** 2;
  }
  const ix = g.index ? Array.from(g.index.array) : Array.from({ length: n }, (_, i) => i);
  return { p, n: nn, c, b, ix, count: n };
}
const S = CELL * 2; let zb, id, bu, bv; // raster buffers, reused from plant to plant
/** Side view (looking -z) of one plant into two RGBA cells: colour (square-rooted) + cover, and normal. No canvas, so it runs in a worker. */
function raster(m, w, h) {
  if (!zb) { zb = new Float32Array(S * S); id = new Int32Array(S * S); bu = new Float32Array(S * S); bv = new Float32Array(S * S); }
  zb.fill(-1e9); id.fill(-1);
  const P = m.p, ix = m.ix, sx = S / w, sy = S / h, ox = 0.5 * S;
  for (let t = 0; t < ix.length; t += 3) {
    const a = ix[t] * 3, b = ix[t + 1] * 3, c = ix[t + 2] * 3, ax = P[a] * sx + ox, ay = P[a + 1] * sy, bx = P[b] * sx + ox, by = P[b + 1] * sy, cx = P[c] * sx + ox, cy = P[c + 1] * sy, A = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
    if (A < 1e-6 && A > -1e-6) continue;
    const x0 = Math.max(0, Math.floor(Math.min(ax, bx, cx))), x1 = Math.min(S - 1, Math.ceil(Math.max(ax, bx, cx))), y0 = Math.max(0, Math.floor(Math.min(ay, by, cy))), y1 = Math.min(S - 1, Math.ceil(Math.max(ay, by, cy)));
    const k = 1 / A, dux = (by - cy) * k, duy = (cx - bx) * k, dvx = (cy - ay) * k, dvy = (ax - cx) * k, az = P[a + 2], bz = P[b + 2], cz = P[c + 2];
    let ur = ((bx - x0 - .5) * (cy - y0 - .5) - (by - y0 - .5) * (cx - x0 - .5)) * k, vr = ((cx - x0 - .5) * (ay - y0 - .5) - (cy - y0 - .5) * (ax - x0 - .5)) * k;
    for (let y = y0; y <= y1; y++, ur += duy, vr += dvy) {
      let u = ur, v = vr, o = y * S + x0;
      for (let x = x0; x <= x1; x++, o++, u += dux, v += dvx) {
        if (u < -0.002 || v < -0.002 || u + v > 1.002) continue;
        const z = u * az + v * bz + (1 - u - v) * cz;
        if (z <= zb[o]) continue; zb[o] = z; id[o] = t; bu[o] = u; bv[o] = v;
      }
    }
  }
  const C = new Float32Array(CELL * CELL * 4), Nn = new Float32Array(CELL * CELL * 4), mc = m.c, mn = m.n;
  for (let y = 0; y < CELL; y++) for (let x = 0; x < CELL; x++) {
    let cnt = 0, r = 0, g = 0, bl = 0, nx = 0, ny = 0, nz = 0;
    for (let s = 0; s < 4; s++) {
      const k = (y * 2 + (s >> 1)) * S + x * 2 + (s & 1), t = id[k]; if (t < 0) continue;
      const a = ix[t] * 3, b = ix[t + 1] * 3, c = ix[t + 2] * 3, u = bu[k], v = bv[k], q = 1 - u - v; cnt++;
      r += Math.sqrt(Math.max(0, u * mc[a] + v * mc[b] + q * mc[c])); g += Math.sqrt(Math.max(0, u * mc[a + 1] + v * mc[b + 1] + q * mc[c + 1])); bl += Math.sqrt(Math.max(0, u * mc[a + 2] + v * mc[b + 2] + q * mc[c + 2]));
      let X = u * mn[a] + v * mn[b] + q * mn[c], Y = u * mn[a + 1] + v * mn[b + 1] + q * mn[c + 1], Z = u * mn[a + 2] + v * mn[b + 2] + q * mn[c + 2];
      if (Z < 0) { X = -X; Y = -Y; Z = -Z; } nx += X; ny += Y; nz += Z;
    }
    if (cnt) { const o = (y * CELL + x) * 4, f = 1 / cnt; C[o] = r * f; C[o + 1] = g * f; C[o + 2] = bl * f; C[o + 3] = cnt / 4; Nn[o] = nx * f; Nn[o + 1] = ny * f; Nn[o + 2] = nz * f; Nn[o + 3] = 1; }
  }
  return { C, Nn };
}
/** Mip chain of the atlas. Cover is rescaled per cell so thin plants do not melt away far off; empty texels carry their neighbours' colour. */
function atlasMips(cells, key) {
  let w = CELL * COLS, h = CELL * ROWS, src = new Float32Array(w * h * 4);
  for (let k = 0; k < cells.length; k++) { const ox = (k % COLS) * CELL, oy = Math.floor(k / COLS) * CELL, a = cells[k][key]; for (let y = 0; y < CELL; y++) src.set(a.subarray(y * CELL * 4, (y + 1) * CELL * 4), ((oy + y) * w + ox) * 4); }
  const n = cells.length, cover = new Float32Array(n), mean = new Float32Array(COLS * ROWS * 3);
  for (let k = 0; k < n; k++) {
    const C = cells[k].C, V = cells[k][key]; let cv = 0, s = 0, r = 0, g = 0, b = 0;
    for (let i = 0; i < C.length; i += 4) { if (C[i + 3] >= 0.5) cv++; if (V[i + 3] > 0) { s++; r += V[i]; g += V[i + 1]; b += V[i + 2]; } }
    cover[k] = cv / (CELL * CELL); s = s || 1; mean[k * 3] = r / s; mean[k * 3 + 1] = g / s; mean[k * 3 + 2] = b / s;
  }
  const mips = [], hist = new Uint32Array(1024), scale = new Float32Array(COLS * ROWS), isC = key === 'C', mul = isC ? 255 : 127.5, add = isC ? 0 : 127.5;
  for (let level = 0; ; level++) {
    const o = new Uint8ClampedArray(w * h * 4), cw = Math.max(1, CELL >> level);
    scale.fill(1);
    if (isC && level > 0 && cw >= 4) for (let k = 0; k < n; k++) { // the alpha that keeps the same share of texels, from a histogram
      const ox = (k % COLS) * cw, oy = Math.floor(k / COLS) * cw, want = Math.round(cover[k] * cw * cw); hist.fill(0);
      for (let y = 0; y < cw; y++) for (let x = 0; x < cw; x++) hist[(src[((oy + y) * w + ox + x) * 4 + 3] * 1023) | 0]++;
      let c = 0, b = 1023; while (b > 1 && c + hist[b] <= want) c += hist[b--];
      scale[k] = Math.min(6, Math.max(0.3, 0.45 * 1023 / (b + 0.5)));
    }
    for (let y = 0, i = 0; y < h; y++) { const row = Math.floor(y / cw) * COLS; for (let x = 0; x < w; x++, i += 4) {
      let k = row + Math.min(COLS - 1, (x / cw) | 0); if (k > n - 1) k = n - 1;
      const a = src[i + 3];
      if (a > 0) { o[i] = src[i] * mul + add; o[i + 1] = src[i + 1] * mul + add; o[i + 2] = src[i + 2] * mul + add; }
      else { o[i] = mean[k * 3] * mul + add; o[i + 1] = mean[k * 3 + 1] * mul + add; o[i + 2] = mean[k * 3 + 2] * mul + add; }
      o[i + 3] = a * scale[k] * 255;
    } }
    mips.push({ data: new Uint8Array(o.buffer), width: w, height: h });
    if (w === 1 && h === 1) break;
    const nw = Math.max(1, w >> 1), nh = Math.max(1, h >> 1), d = new Float32Array(nw * nh * 4), stepx = w > 1 ? 4 : 0, stepy = h > 1 ? w * 4 : 0;
    for (let y = 0, t = 0; y < nh; y++) for (let x = 0; x < nw; x++, t += 4) {
      const s0 = ((h > 1 ? y * 2 : 0) * w + (w > 1 ? x * 2 : 0)) * 4, s1 = s0 + stepx, s2 = s0 + stepy, s3 = s2 + stepx, a0 = src[s0 + 3], a1 = src[s1 + 3], a2 = src[s2 + 3], a3 = src[s3 + 3], sum = a0 + a1 + a2 + a3;
      if (sum > 0) { const f = 1 / sum; d[t] = (src[s0] * a0 + src[s1] * a1 + src[s2] * a2 + src[s3] * a3) * f; d[t + 1] = (src[s0 + 1] * a0 + src[s1 + 1] * a1 + src[s2 + 1] * a2 + src[s3 + 1] * a3) * f; d[t + 2] = (src[s0 + 2] * a0 + src[s1 + 2] * a1 + src[s2 + 2] * a2 + src[s3 + 2] * a3) * f; d[t + 3] = sum / 4; }
    }
    src = d; w = nw; h = nh;
  }
  return mips;
}
let shapeCache = null;
function shapes() {
  if (shapeCache) return shapeCache;
  const cells = [], list = PLANTS.map((pl) => {
    const gf = pl.geo(), gl = pl.lite ? pl.lite() : null, f = flat(gf), l = gl ? flat(gl) : null, nf = f.count, nl = l ? l.count : 0;
    gf.dispose(); gl?.dispose();
    const join = (k, s) => { const a = new Float32Array((nf + nl) * s); a.set(f[k]); if (l) a.set(l[k], nf * s); return a; };
    let H = 0.05, rad = 0.05, ax = 0.05; for (let i = 0; i < nf; i++) { H = Math.max(H, f.p[i * 3 + 1]); rad = Math.max(rad, Math.hypot(f.p[i * 3], f.p[i * 3 + 2])); ax = Math.max(ax, Math.abs(f.p[i * 3])); }
    const cw = Math.max(pl.card?.w || 0, ax * 2.04), ch = Math.max(pl.card?.h || 0, H * 1.02);
    cells.push(raster(f, cw, ch));
    const nv = nf + nl, Idx = nv > 65535 ? Uint32Array : Uint16Array;
    return { name: pl.name, H, rad, cw, ch, pos: join('p', 3), nor: join('n', 3), col: join('c', 3), bend: join('b', 1), full: new Idx(f.ix), lite: l ? new Idx(l.ix.map((i) => i + nf)) : null };
  });
  return (shapeCache = { list, C: cells.length ? atlasMips(cells, 'C') : null, N: cells.length ? atlasMips(cells, 'Nn') : null });
}

/* ================================================================ where the plants stand */
const segD2 = (px, pz, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, t = clamp(((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz || 1), 0, 1), ex = px - ax - dx * t, ez = pz - az - dz * t; return ex * ex + ez * ez; };
const within = (dx, dz, r) => dx * dx + dz * dz < r * r;
/** Lines that stay open: from every archer spot to its targets, its beacon and the middle of its first view. [x0, z0, x1, z1, half width] */
export function sightLines() {
  const out = [];
  ISLANDS.forEach((I, st) => {
    const S = I.station, B = ISLANDS[nextStation(st)].beacon, f = -Math.cos(S.yaw);
    for (const t of TARGET_SPOTS[st]) out.push([S.x, S.z, t.x, t.z, t.r + 1.0]);
    out.push([S.x, S.z, B.x, B.z, 3.5]);
    out.push([S.x, S.z, S.x, S.z + f * 55, 3.0]);
  });
  return out;
}
/** true where a plant of canopy radius rad and height top may not stand. tall = over 1 m. */
function banned(L, lines, x, z, y, rad, top, tall, solid) {
  if (edgeT(L, x, z) > 0.965) return true;
  for (const I of ISLANDS) {
    const S = I.station, B = I.beacon;
    if (within(x - S.x, z - S.z, 3 + Math.min(rad, 1)) || (tall && within(x - S.x, z - S.z, 9 + rad))) return true;
    if (within(x - B.x, z - B.z, 5 + rad)) return true;
  }
  for (const list of TARGET_SPOTS) for (const t of list) if (t.islet < 0 && within(x - t.x, z - t.z, Math.max(1.2, rad + 0.9))) return true;
  if (tall) for (const s of lines) if (segD2(x, z, s[0], s[1], s[2], s[3]) < (s[4] + rad) ** 2) return true;
  for (const p of POOLS) {
    const pad = rad * 0.6 + 0.6;
    if (p.pts) { for (let i = 1; i < p.pts.length; i++) { const a = p.pts[i - 1], b = p.pts[i]; if (segD2(x, z, a[0], a[1], b[0], b[1]) < (Math.max(a[2], b[2]) + pad) ** 2 && ribbonQ(p, x, z) < 1 + pad / Math.max(1, Math.min(a[2], b[2]))) return true; } }
    else if (within(x - p.x, z - p.z, p.r + pad)) return true;
  }
  for (const A of ARCHES) for (const b of A) if (b[1] - b[3] < y + top && b[1] + b[3] > y - 1 && within(x - b[0], z - b[2], b[3] + rad * 0.7 + 0.4)) return true;
  for (const v of VENTS) if (v.kind !== 'dust' && v.kind !== 'snowdrift' && within(x - v.x, z - v.z, (v.r || 2) + 0.5)) return true;
  for (const h of HOMES) {
    for (const q of h.ruins) if (within(x - q[0], z - q[1], q[2] + Math.min(rad, 2))) return true;
    if (tall || solid) for (const m of h.marks) if (within(x - m[0], z - m[1], m[2] + rad + 1)) return true;
  }
  return false;
}
function spread() {
  const { list } = shapes(), lines = sightLines(), trees = [], inst = list.map(() => new Float32Array(0)), solids = [];
  const order = list.map((_, i) => i).sort((a, b) => list[b].H - list[a].H); // tall ones choose their places first
  for (const k of order) {
    const pl = PLANTS[k], sh = list[k], R = mulberry32(7001 + k * 131 + WORLD.stations.length), solid = pl.r > 0, out = [];
    const want = Math.round((pl.count || 0) * K * K * (solid ? 1 : AMAX)), s0 = pl.scale?.[0] ?? 0.8, s1 = pl.scale?.[1] ?? 1.2;
    let n = 0;
    for (let tries = 0; tries < want * 60 && n < want; tries++) {
      const L = LANDS[tries % LANDS.length], a = R() * TAU, d = Math.sqrt(R()) * L.R * 1.12, x = L.c[0] + Math.cos(a) * d, z = L.c[2] + Math.sin(a) * d, roll = R();
      const et = edgeT(L, x, z); if (et > 0.965) continue;
      const chance = pl.place ? pl.place(x / K, z / K, L.R / K) : 1;
      if (!(roll < chance * (0.55 + 0.9 * smooth(-0.25, 0.45, noise2(x * 0.075 + k * 7.3, z * 0.075))))) continue; // loose groves, not a grid
      const y = groundY(x, z); if (y === null) continue;
      const ax = groundY(x + 1, z), bz = groundY(x, z + 1); if (ax === null || bz === null) continue;
      const slope = Math.hypot(ax - y, bz - y); if (slope > 0.8) continue;
      const s = lerp(s0, s1, R() ** 1.4), rad = sh.rad * s, top = sh.H * s;
      if (WORLD.look?.mix) { const m = WORLD.look.mix(x / K, z / K, y, slope, et); if (m && R() < m[2]) continue; } // not on the paths
      if (banned(L, lines, x, z, y, rad, top, top > 1, solid)) continue;
      if (solid) { const r = pl.r * s; let near = false; for (let j = 0; j < solids.length; j++) { const q = solids[j]; if (within(x - q.x, z - q.z, (r + q.r) * 1.2 + Math.min(rad, q.rad) * 0.7)) { near = true; break; } } if (near) continue; solids.push({ x, z, r, rad }); }
      const py = y - 0.04 - slope * Math.min(0.5, rad * 0.25), rank = R();
      out.push(x, py, z, s, R() * TAU, R(), rank, R() * 6.283); n++;
      if (solid) trees.push({ x, y: py, z, s: top / 9, r: pl.r * s, kind: sh.name, isl: L.land, islet: -1 }); // s is read by camera.js as crown size (5 s up, 3.8 s wide)
    }
    inst[k] = new Float32Array(out);
  }
  return { inst, trees };
}

/* ================================================================ ground map for the near cover */
const MAPN = 256;
function gmap() {
  const L = LANDS[0], half = L.R * 1.17, N = MAPN, cs = 2 * half / N, base = L.c[1], h = new Float32Array(N * N), d = new Uint16Array(N * N * 4), den = new Float32Array(N * N), H = THREE.DataUtils.toHalfFloat;
  for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++, k++) h[k] = groundY(L.c[0] - half + (i + 0.5) * cs, L.c[2] - half + (j + 0.5) * cs) ?? NaN;
  const look = WORLD.look || {};
  for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++, k++) {
    let y = h[k], g = 0, sx = 0, sz = 0;
    if (y === y) {
      const x = L.c[0] - half + (i + 0.5) * cs, z = L.c[2] - half + (j + 0.5) * cs, a = i ? h[k - 1] : y, b = i < N - 1 ? h[k + 1] : y, c = j ? h[k - N] : y, e = j < N - 1 ? h[k + N] : y;
      sx = ((b === b ? b : y) - (a === a ? a : y)) / (2 * cs); sz = ((e === e ? e : y) - (c === c ? c : y)) / (2 * cs);
      const slope = Math.hypot(sx, sz), et = edgeT(L, x, z), m = look.mix ? look.mix(x / K, z / K, y, slope, et) : [1, 0, 0, 0];
      g = clamp(m[0], 0, 1) * (1 - 0.9 * clamp(m[2], 0, 1)) * (1 - 0.8 * clamp(m[3], 0, 1)) * (1 - smooth(0.6, 0.95, slope)) * (1 - smooth(0.95, 0.99, et));
      if (g > 0.01) {
        for (const I of ISLANDS) g *= smooth(1.5, 3, Math.hypot(x - I.station.x, z - I.station.z)) * 0.65 + 0.35 * smooth(0.8, 1.6, Math.hypot(x - I.station.x, z - I.station.z));
        for (const I of ISLANDS) g *= smooth(3, 5.5, Math.hypot(x - I.beacon.x, z - I.beacon.z));
        const p = poolAt(x, z); if (p) g = 0; else for (const q of POOLS) if (!q.pts) g *= smooth(0.2, 1.6, Math.hypot(x - q.x, z - q.z) - q.r);
      }
    } else y = base - 3;
    den[k] = g; d[k * 4] = H(y - base); d[k * 4 + 1] = H(g); d[k * 4 + 2] = H(sx); d[k * 4 + 3] = H(sz);
    if (!(h[k] === h[k])) h[k] = y;
  }
  return { d, h, den, half, base, cx: L.c[0], cz: L.c[2] };
}
export function floraPart(name) { return name === 'plants' ? shapes() : name === 'spread' ? spread() : name === 'gmap' ? gmap() : undefined; }

/* ================================================================ materials */
const DITHER = /* glsl */`
void iFadeCut(float w){ float d = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))); if (w >= 0. ? d < w : d >= -w) discard; }
`;
// aP = place + scale, aQ = yaw, tint, phase, fade
const PLANT_V = /* glsl */`
attribute vec3 aC; attribute float aBend; attribute vec4 aP, aQ; uniform float uSway; varying vec4 vK; varying float vF;
vec3 iPlant(vec3 p, inout vec3 n){
  float c = cos(aQ.x), s = sin(aQ.x); mat2 m = mat2(c, s, -s, c); p.xz = m * p.xz; n.xz = m * n.xz; p *= aP.w;
  float gu = iGustAt(aP.xz), ph = aQ.z + iTime * (1.7 + aQ.y), k = aBend * uSway * max(.35, p.y);
  vec2 q = aP.xz - iHit.xz; float md = length(q) + 1e-3, dm = md - iHit.w * 15., b = exp(-dm * dm * .12) * exp(-iHit.w * 1.5) * smoothstep(60., 20., md);
  vec2 push = iWDir * (.05 * iSway + .26 * gu + .030 * sin(ph)) + vec2(sin(ph * 1.7 + p.y), cos(ph * 1.3)) * .014 + q / md * b * .45;
  p.xz += push * k; p.y -= dot(push, push) * k * .5;
  return p + aP.xyz;
}
`;
function plantMaterial(ctx, uSway) {
  return isleMaterial(ctx, 'bigplant', { side: THREE.DoubleSide }, {
    pars: PLANT_V,
    normal: `vec3 objectNormal = normal; vec3 iPos = iPlant(position, objectNormal);`,
    begin: `vec3 transformed = iPos; vF = aQ.w; vK = vec4(aC * (.86 + .28 * aQ.y) * vec3(1. + .12 * fract(aQ.y * 7.), 1., 1. - .1 * fract(aQ.y * 3.)), clamp(position.y * aP.w * 1.6, 0., 1.)); vK.a = mix(.55, 1., vK.a) + aBend;`,
  }, {
    pars: `varying vec4 vK; varying float vF;` + DITHER,
    map: `iFadeCut(vF); diffuseColor.rgb = vK.rgb * min(vK.a, 1.); gWrap = .3; gTrans = .5 * clamp(vK.a - .7, 0., 1.); gTransCol = vec3(1.3, 1.05, .65);`,
    normal: `normal = normalize(vNormal);`,
    out: `outgoingLight += diffuseColor.rgb * iGlow * .10;`,
  }, { uSway });
}
function plantDepth(ctx, src) {
  const u = src.userData.iUni, m = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + src.userData.glsl + PLANT_V).replace('#include <begin_vertex>', 'vec3 iN = vec3(0., 1., 0.); vec3 transformed = iPlant(position, iN); vF = aQ.w; vK = vec4(0.);');
  };
  m.customProgramCacheKey = () => 'isle-bigplant-depth'; return m;
}
function cardMaterial(ctx, C, N, size) { // aP = place + scale, aQ = kind, tint, mirror, fade
  return isleMaterial(ctx, 'bigcard', { side: THREE.DoubleSide }, {
    pars: `attribute vec4 aP, aQ; uniform vec4 uSize[8]; varying vec2 vU; varying vec4 vR; varying float vF;`,
    normal: /* glsl */`
    vec3 objectNormal = vec3(0., 1., 0.), iPos;
    { int k = int(aQ.x + .5); vec4 S = uSize[k]; vec2 d = normalize(cameraPosition.xz - aP.xz + 1e-4), r = vec2(d.y, -d.x);
      float y = position.y, gu = iGustAt(aP.xz);
      iPos = aP.xyz + vec3(r.x, 0., r.y) * position.x * S.x * aP.w; iPos.y += y * S.y * aP.w;
      iPos.xz += iWDir * (.05 * iSway + .26 * gu + .03 * sin(iTime * (1.7 + aQ.y) + aQ.y * 40.)) * S.z * y * y * S.y * aP.w;
      vU = (vec2(mod(aQ.x + .5, ${COLS}.) - .5, floor((aQ.x + .5) / ${COLS}.)) + clamp(vec2(position.x * aQ.z + .5, y), .004, .996)) / vec2(${COLS}., ${ROWS}.);
      vR = vec4(r * aQ.z, d); vF = aQ.w;
    }`,
    begin: `vec3 transformed = iPos;`,
  }, {
    pars: `uniform sampler2D uC, uN; varying vec2 vU; varying vec4 vR; varying float vF; vec3 gCN; float gShade;` + DITHER,
    map: /* glsl */`
    { vec4 c = texture2D(uC, vU); if (c.a < .45) discard; iFadeCut(vF); vec3 n = texture2D(uN, vU).xyz * 2. - 1.;
      gCN = normalize(vec3(vR.x, 0., vR.y) * n.x + vec3(0., 1., 0.) * (n.y + .15) + vec3(vR.z, 0., vR.w) * n.z);
      float h = fract(vU.y * ${ROWS}.); diffuseColor.rgb = c.rgb * c.rgb * (.78 + .22 * smoothstep(0., .5, h)); gWrap = .3; gTrans = .15 * h; gTransCol = vec3(1.3, 1.05, .65); }`,
    normal: `normal = normalize((viewMatrix * vec4(gCN, 0.)).xyz);`,
    out: `outgoingLight += diffuseColor.rgb * iGlow * .10;`,
  }, { uC: { value: C }, uN: { value: N }, uSize: { value: size } });
}

/* ---------- near ground cover: wrapped tiles that slide with the camera ---------- */
// per world: layers of { tile, h, w, hole, ring: [t, half width factor], blades, counts per tier (clumps), lead, splay, droop, wind, patch: [lo, hi] of a slow noise, shade, tip }
const GRASS = [[0, 1], [0.5, 0.72], [1, 0]];
const COVER = {
  redrock: [
    { tile: 26, h: 0.5, w: 0.018, hole: 0, ring: GRASS, blades: 7, counts: [1100, 2400, 4200, 7000], lead: 0.36, splay: 0.42, droop: 0.28, wind: 1, patch: [0, 0], shade: 1, tip: [1.3, 1.2, 0.9] },
    { tile: 84, h: 0.55, w: 0.05, hole: 7, ring: [[0, 1], [1, 0]], blades: 5, counts: [900, 2200, 4200, 8000], lead: 0.36, splay: 0.5, droop: 0.3, wind: 0.9, patch: [0, 0], shade: 1, tip: [1.25, 1.15, 0.9] }],
  ember: [
    { tile: 30, h: 0.55, w: 0.085, hole: 0, ring: [[0, 0.15], [0.3, 1], [0.45, 0.45], [0.62, 0.9], [0.76, 0.35], [1, 0]], blades: 5, counts: [450, 950, 1700, 3000], lead: 0.36, splay: 0.75, droop: 0.62, wind: 0.8, patch: [0.42, 0.6], shade: 1, tip: [1.35, 0.95, 0.8], fern: true },
    { tile: 44, h: 0.24, w: 0.022, hole: 0, ring: [[0, 1], [1, 0]], blades: 7, counts: [900, 1900, 3200, 6000], lead: 0.36, splay: 0.65, droop: 0.18, wind: 0.6, patch: [0, 0], shade: 0.32, tip: [1.1, 1.0, 1.0], dark: true }],
  frost: [
    { tile: 28, h: 0.46, w: 0.009, hole: 0, ring: [[0, 1], [0.72, 0.8], [0.86, 2.6], [1, 0]], blades: 5, counts: [350, 800, 1500, 2800], lead: 0.36, splay: 0.22, droop: 0.05, wind: 0.35, patch: [0.3, 0.55], shade: 1, tip: [1.6, 1.7, 1.9] },
    { tile: 80, h: 0.5, w: 0.035, hole: 8, ring: [[0, 1], [1, 0]], blades: 4, counts: [500, 1200, 2400, 4500], lead: 0.36, splay: 0.25, droop: 0.06, wind: 0.35, patch: [0.35, 0.6], shade: 1, tip: [1.5, 1.6, 1.8] }],
};
const WRAP = /* glsl */`
attribute vec4 aI; attribute vec4 aB; uniform sampler2D iHMap; uniform vec4 iMap, iL, iS, iPatch; uniform vec2 iCen; uniform vec3 iFocus, uA, uB, uTip; uniform float uShade, uAmt;
varying vec3 vCol; varying float vT;
// iL = tile size, blade height, blade width, inner hole. iS = splay, droop, wind, unused. aI = 4 randoms per clump. aB = side, t, blade id
float iH1(float n){ return fract(sin(n * 91.345) * 4375.85); }
`;
function coverMaterial(ctx, key, uni) {
  return isleMaterial(ctx, key, { side: THREE.DoubleSide }, {
    pars: WRAP,
    normal: /* glsl */`
    vec3 objectNormal = vec3(0., 1., 0.), iPos = vec3(0., -900., 0.); vCol = vec3(0.); vT = 0.;
    {
      float id = aB.z + aI.z * 57.; vec2 r2 = vec2(iH1(id + .13), iH1(id + 7.7)); float r3 = iH1(id + 3.1);
      vec2 p = aI.xy + iL.x * floor((iCen - aI.xy) / iL.x + .5);
      vec4 g = textureLod(iHMap, (p - iMap.xy) * iMap.z + .5, 0.);
      vec2 e = abs(p - iCen) / iL.x; float edge = 1. - smoothstep(.36, .49, max(e.x, e.y));
      float dist = distance(p, cameraPosition.xz); edge *= mix(1., smoothstep(iL.w * .55, iL.w, dist), step(.01, iL.w));
      float patchy = textureLod(iNoise, p * .035, 1.).r, den = g.y * edge * uAmt;
      if (iPatch.y > 0.) den *= smoothstep(iPatch.x, iPatch.y, textureLod(iNoise, p * .021 + .31, 1.).r + (aI.z - .5) * .2);
      float h = iL.y * (.55 + .8 * r3) * mix(.7, 1.35, smoothstep(.35, .8, patchy)) * smoothstep(.02, .45, den) * step(aI.w * .9, den * 1.3);
      if (h > .02) {
        float t = aB.y, gu = iGustAt(p), fl = sin(iTime * (3.6 + r3 * 2.4) + p.x * 1.7 + p.y * 1.3 + r2.x * 6.28) * (.03 + .10 * gu + .04 * iSway);
        float ang = aB.z * 2.39996 + aI.z * 6.283 + r2.y * .8; vec2 dir = vec2(cos(ang), sin(ang));
        float y0 = g.x + iMap.w;
        vec2 d = p - iFocus.xz; float l = length(d) + 1e-3, a = exp(-l * l * .55) * step(abs(iFocus.y - y0), 3.);
        vec2 q = p - iHit.xz; float m = length(q) + 1e-3, b = exp(-(m - iHit.w * 15.) * (m - iHit.w * 15.) * .12) * exp(-iHit.w * 1.1) * smoothstep(60., 20., m) * step(abs(iHit.y - y0), 14.);
        vec2 bend = dir * iS.x * (.5 + r2.x) + iWDir * iS.z * (.14 * iSway + .9 * gu + fl) + d / l * a * .9 + q / m * b * 1.8;
        float bl = length(bend); bend *= min(1., 1.3 / max(bl, 1e-4)); bl = min(bl, 1.3);
        vec2 tv = normalize(p - cameraPosition.xz), flat_ = vec2(-dir.y, dir.x), face = vec2(-tv.y, tv.x);
        vec2 sd = normalize(mix(flat_, face * (dot(face, flat_) < 0. ? -1. : 1.), .55));
        float w = max(iL.z * (.75 + .5 * r2.x), dist * .0009);
        iPos = vec3(p.x, y0 - .03, p.y);
        iPos.xz += bend * h * t * (.35 + .65 * t) + dir * .06 * r2.y + sd * position.x * w; iPos.y += h * t * (1. - .38 * bl * bl * t - iS.y * t * t) * (1. - .45 * a);
        objectNormal = normalize(vec3(-g.z, 1., -g.w) + vec3(sd.x, 0., sd.y) * position.x * .25 - vec3(bend.x, 0., bend.y) * .25 * t);
        float hue = textureLod(iNoise, p * .013 + .7, 1.).r;
        vCol = mix(uA, uB, smoothstep(.32, .68, hue + (r3 - .5) * .35)) * uShade * (.82 + .36 * r2.y) * mix(vec3(.6), uTip, t) * (1. + .5 * gu * t);
        vT = t;
      }
    }`,
    begin: `vec3 transformed = iPos;`,
  }, {
    pars: `varying vec3 vCol; varying float vT;`,
    map: `diffuseColor.rgb = vCol; gWrap = .5; gTrans = .65 * vT * vT + .05; gTransCol = vec3(1.3, 1.1, .6);`,
    normal: `normal = normalize(vNormal);`,
    out: `outgoingLight += vCol * iGlow * .10 * vT;`,
  }, uni);
}
function clump(L, maxN, R) {
  const P = [], B = [], X = [], rg = L.ring;
  for (let b = 0; b < L.blades; b++) {
    const s = P.length / 3; let n = 0; const at = [];
    for (const [t, w] of rg) { if (w > 0) { at.push(n, n + 1); for (const sd of [-1, 1]) { P.push(sd * w, t, 0); B.push(sd, t, b, 0); n++; } } else { at.push(n, -1); P.push(0, t, 0); B.push(0, t, b, 0); n++; } }
    for (let i = 0; i < rg.length - 1; i++) { const a = s + at[i * 2], a2 = s + at[i * 2 + 1], c = s + at[i * 2 + 2], c2 = at[i * 2 + 3] < 0 ? -1 : s + at[i * 2 + 3]; if (c2 < 0) X.push(a, a2, c); else X.push(a, a2, c, a2, c2, c); }
  }
  const g = new THREE.InstancedBufferGeometry(), I = new Float32Array(maxN * 4);
  for (let i = 0; i < maxN; i++) { I[i * 4] = R() * L.tile; I[i * 4 + 1] = R() * L.tile; I[i * 4 + 2] = R(); I[i * 4 + 3] = R(); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setAttribute('aB', new THREE.Float32BufferAttribute(B, 4)); g.setIndex(X);
  g.setAttribute('aI', new THREE.InstancedBufferAttribute(I, 4).setUsage(THREE.DynamicDrawUsage)); g.instanceCount = 0;
  return g;
}

/* ================================================================ module */
const RING_D = [0.6, 0.8, 1, 1.35], THIN = [0.45, 0.7, 1, 1.2], CAP_FULL = [9000, 16000, 24000, 40000], CAP_LITE = [6000, 11000, 16000, 28000], BINS = 32;

export async function createBigFlora(ctx) {
  const pause = () => new Promise((r) => setTimeout(r, 0)), group = new THREE.Group(); group.name = 'flora';
  const tw = (k) => { const v = ctx.tw?.(k); return Number.isFinite(v) ? v : 1; };
  const shape = await take('flora:plants', () => floraPart('plants')); await pause();
  const spot = await take('flora:spread', () => floraPart('spread')); await pause();
  const gm = await take('flora:gmap', () => floraPart('gmap')); await pause();
  const disposables = [];
  const mesh = (g, m, o = {}) => { const s = new THREE.Mesh(g, m); s.frustumCulled = false; s.matrixAutoUpdate = false; s.receiveShadow = o.recv !== false; s.castShadow = !!o.cast; group.add(s); disposables.push(g); return s; };
  const dyn = (n, s) => new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, n) * s), s).setUsage(THREE.DynamicDrawUsage);
  const range = () => ({ start: 0, count: 0 });
  const send = (a, rg, n) => { if (!n) return; rg.count = n * a.itemSize; a.updateRanges.length = 0; a.updateRanges.push(rg); a.needsUpdate = true; };

  /* plants: a full and a lite mesh per kind, all cards in one */
  const kinds = [];
  let total = 0;
  const size = Array.from({ length: 8 }, () => new THREE.Vector4(1, 1, 0.5, 0));
  shape.list.forEach((sh, k) => {
    const pl = PLANTS[k], data = spot.inst[k], n = data.length / STRIDE; if (!n) return;
    total += n;
    const sway = clamp(pl.sway ?? 0.5, 0, 1); size[k].set(sh.cw, sh.ch, sway, 0);
    const base = {}; for (const [name, arr, s] of [['position', sh.pos, 3], ['normal', sh.nor, 3], ['aC', sh.col, 3], ['aBend', sh.bend, 1]]) base[name] = new THREE.BufferAttribute(arr, s);
    const mat = plantMaterial(ctx, { value: sway });
    const ring = (ix, cast) => {
      const g = new THREE.InstancedBufferGeometry(); for (const nm in base) g.setAttribute(nm, base[nm]); g.setIndex(ix); g.setAttribute('aP', dyn(n, 4)); g.setAttribute('aQ', dyn(n, 4)); g.instanceCount = 0;
      const m = mesh(g, mat, { cast }); m.visible = false; return { m, g, P: g.attributes.aP, Q: g.attributes.aQ, rp: range(), rq: range(), n: 0, tris: ix.count / 3 };
    };
    const fullIx = new THREE.BufferAttribute(sh.full, 1), liteIx = sh.lite && sh.lite.length ? new THREE.BufferAttribute(sh.lite, 1) : null;
    const K0 = {
      k, pl, sh, data, n, solid: pl.r > 0, mat, liteIx, cast: !!pl.shadow, near: pl.near ?? 30, far: pl.far ?? 70, tall: sh.H * (pl.scale?.[1] ?? 1.2),
      full: ring(fullIx, !!pl.shadow), lite: null, dist: new Float32Array(n), rad: new Float32Array(n),
    };
    for (let i = 0; i < n; i++) { const s = data[i * STRIDE + 3]; K0.rad[i] = Math.max(sh.H * 0.6, sh.rad) * s + 0.4 + (K0.cast ? 2 : 0); }
    K0.fullIx = fullIx;
    kinds.push(K0);
  });
  // draw calls: every kind near + lite + the cards + the cover + shadows must stay within 18; the smallest kinds give up their lite ring first
  const cover = COVER[WORLD.id] || COVER.redrock;
  const bySize = kinds.slice().sort((a, b) => a.tall - b.tall);
  let calls = 1 + cover.length;
  for (const K0 of kinds) { K0.wantLite = !!K0.liteIx && K0.full.tris > 44; calls += 1 + (K0.wantLite ? 1 : 0) + (K0.cast ? 1 : 0); }
  for (const K0 of bySize) if (calls > 18 && K0.wantLite && !K0.cast) { K0.wantLite = false; calls--; }
  for (const K0 of bySize) if (calls > 18 && K0.cast) { K0.cast = false; K0.full.m.castShadow = false; calls--; }
  for (const K0 of bySize) if (calls > 18 && K0.wantLite) { K0.wantLite = false; calls--; }
  for (const K0 of kinds) {
    if (K0.wantLite) {
      const g = new THREE.InstancedBufferGeometry(), f = K0.full.g; for (const nm of ['position', 'normal', 'aC', 'aBend']) g.setAttribute(nm, f.attributes[nm]); g.setIndex(K0.liteIx); g.setAttribute('aP', dyn(K0.n, 4)); g.setAttribute('aQ', dyn(K0.n, 4)); g.instanceCount = 0;
      const m = mesh(g, K0.mat); m.visible = false; K0.lite = { m, g, P: g.attributes.aP, Q: g.attributes.aQ, rp: range(), rq: range(), n: 0, tris: K0.liteIx.count / 3 };
    }
    if (K0.cast) {
      const m = K0.full.m, lite = K0.liteIx, hi = K0.fullIx;
      m.customDepthMaterial = plantDepth(ctx, K0.mat);
      if (lite) { m.onBeforeShadow = (r, o, c, sc, geo) => { geo.setIndex(lite); }; m.onAfterShadow = (r, o, c, sc, geo) => { geo.setIndex(hi); }; } // shadows are soft: the light twin is enough
    }
  }
  await pause();
  let card = null, texC = null, texN = null;
  if (kinds.length) {
    const tex = (mips) => { const t = new THREE.DataTexture(mips[0].data, mips[0].width, mips[0].height, THREE.RGBAFormat); t.mipmaps = mips; t.generateMipmaps = false; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 2; t.needsUpdate = true; return t; };
    texC = tex(shape.C); texN = tex(shape.N);
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    g.setAttribute('aP', dyn(total, 4)); g.setAttribute('aQ', dyn(total, 4)); g.instanceCount = 0;
    const m = mesh(g, cardMaterial(ctx, texC, texN, size), { recv: false }); card = { m, g, P: g.attributes.aP, Q: g.attributes.aQ, rp: range(), rq: range(), n: 0 };
  }

  /* near cover */
  const hmap = new THREE.DataTexture(gm.d, MAPN, MAPN, THREE.RGBAFormat, THREE.HalfFloatType); hmap.minFilter = hmap.magFilter = THREE.LinearFilter; hmap.needsUpdate = true;
  const mapVec = new THREE.Vector4(gm.cx, gm.cz, 1 / (2 * gm.half), gm.base), focus = new THREE.Vector3(0, -999, 0), look = WORLD.look || {};
  const col = (a, d) => new THREE.Vector3(...(a || d)), amt = { value: 1 }, R = mulberry32(5150);
  const layers = cover.map((L, li) => {
    const max = L.counts[3], g = clump(L, max, R);
    const A = col(look.grassA, [0.2, 0.16, 0.05]), B = col(look.grassB, [0.35, 0.26, 0.09]);
    if (L.dark) { A.lerp(B, 0.15); B.copy(A).multiplyScalar(1.6); }
    const cen = { value: new THREE.Vector2() };
    const uni = { iHMap: { value: hmap }, iMap: { value: mapVec }, iFocus: { value: focus }, iCen: cen, iL: { value: new THREE.Vector4(L.tile, L.h, L.w, L.hole) }, iS: { value: new THREE.Vector4(L.splay, L.droop, L.wind, 0) }, iPatch: { value: new THREE.Vector4(L.patch[0], L.patch[1], 0, 0) },
      uA: { value: A }, uB: { value: B }, uTip: { value: new THREE.Vector3(...L.tip) }, uShade: { value: L.shade }, uAmt: amt };
    const m = mesh(g, coverMaterial(ctx, 'bigcover' + li, uni)), a = g.attributes.aI;
    // where anything can grow within reach of a clump root
    const reach = Math.ceil((L.h * 1.6 + 0.4) * MAPN / (2 * gm.half)), N = MAPN, row = new Uint8Array(N * N), grow = new Uint8Array(N * N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (gm.den[j * N + i] > 0.02) row.fill(1, j * N + Math.max(0, i - reach), j * N + Math.min(N, i + reach + 1));
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (row[j * N + i]) for (let q = Math.max(0, j - reach); q <= Math.min(N - 1, j + reach); q++) grow[q * N + i] = 1;
    return { L, m, g, a, src: a.array.slice(), cen, grow, rg: range(), n: 0 };
  });
  ctx.scene.add(group);

  /* culling */
  const cPl = new Float32Array(20), cM = new THREE.Matrix4(), cPos = new THREE.Vector3(9e9, 0, 0), cDir = new THREE.Vector3(), cNow = new THREE.Vector3(), fwd = new THREE.Vector3(), hist = new Float32Array(BINS);
  let cP0 = 0, cP5 = 0, tier = 2, amount = -1, grass = -1, drawFar = -1, stale = true;
  function viewMoved(cam) { // true (and planes refreshed) when the view left the slack that seen() allows for
    cam.updateMatrixWorld(); cam.getWorldDirection(cNow); const e = cam.projectionMatrix.elements;
    if (cam.position.distanceToSquared(cPos) < 0.04 && cNow.dot(cDir) > 0.99996 && Math.abs(e[0] - cP0) < 0.004 && Math.abs(e[5] - cP5) < 0.004) return false;
    cPos.copy(cam.position); cDir.copy(cNow); cP0 = e[0]; cP5 = e[5];
    const m = cM.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).elements;
    for (let k = 0; k < 5; k++) { const a = k >> 1, s = k & 1 ? -1 : 1, x = m[3] + s * m[a], y = m[7] + s * m[4 + a], z = m[11] + s * m[8 + a], w = m[15] + s * m[12 + a], l = 1 / Math.hypot(x, y, z); cPl[k * 4] = x * l; cPl[k * 4 + 1] = y * l; cPl[k * 4 + 2] = z * l; cPl[k * 4 + 3] = w * l; }
    return true;
  }
  function seen(x, y, z, r) { r += 0.15 + 0.01 * (Math.abs(x - cPos.x) + Math.abs(z - cPos.z)); for (let k = 0; k < 20; k += 4) if (cPl[k] * x + cPl[k + 1] * y + cPl[k + 2] * z + cPl[k + 3] < -r) return false; return true; }
  function squeeze(cap) { // how far a ring may reach (1 = as asked) so its triangles stay under cap; hist holds triangles by distance / reach
    let sum = 0; for (let b = 0; b < BINS; b++) { sum += hist[b]; if (sum > cap) return Math.max(0.25, b * 1.5 / BINS); } return 1;
  }
  const put = (r, D, q, a, b, c, w) => { const i = r.n * 4, P = r.P.array, Q = r.Q.array; P[i] = D[q]; P[i + 1] = D[q + 1]; P[i + 2] = D[q + 2]; P[i + 3] = D[q + 3]; Q[i] = a; Q[i + 1] = b; Q[i + 2] = c; Q[i + 3] = w; r.n++; };
  const show = (r) => { r.g.instanceCount = r.n; r.m.visible = r.n > 0; send(r.P, r.rp, r.n); send(r.Q, r.rq, r.n); };
  function cullPlants() {
    const DF = RING_D[tier] * drawFar;
    // 1: what is in view, and how far
    hist.fill(0);
    for (const K0 of kinds) {
      const D = K0.data, dist = K0.dist, thin = K0.solid ? Math.min(1, amount) : Math.min(1, amount * THIN[tier] / AMAX), N = Math.max(4, (K0.lite ? K0.near : (K0.near + K0.far) * 0.5) * DF);
      for (let i = 0, q = 0; i < K0.n; i++, q += STRIDE) {
        const x = D[q], y = D[q + 1] + K0.sh.H * D[q + 3] * 0.5, z = D[q + 2];
        if (D[q + 6] >= thin || !seen(x, y, z, K0.rad[i])) { dist[i] = -1; continue; }
        const d = Math.hypot(x - cPos.x, y - cPos.y, z - cPos.z); dist[i] = d;
        const u = d / N; if (u < 1.5) hist[Math.floor(u * BINS / 1.5)] += K0.full.tris;
      }
    }
    const sqF = squeeze(CAP_FULL[tier]);
    hist.fill(0);
    for (const K0 of kinds) {
      if (!K0.lite) continue;
      const N = Math.max(4, K0.near * DF) * sqF, F = Math.max(N * 1.3 + 3, K0.far * DF);
      for (let i = 0; i < K0.n; i++) { const d = K0.dist[i]; if (d < N) continue; const u = d / F; if (u < 1.5) hist[Math.floor(u * BINS / 1.5)] += K0.lite.tris; }
    }
    const sqL = squeeze(CAP_LITE[tier]);
    // 2: hand every plant to its ring(s). Hand-over: the old shape stays solid while the new one dithers in, only then does it dither out (no holes although the two silhouettes differ)
    if (card) card.n = 0;
    for (const K0 of kinds) {
      const D = K0.data, full = K0.full, lite = K0.lite;
      full.n = 0; if (lite) lite.n = 0;
      const N = Math.max(4, (lite ? K0.near : (K0.near + K0.far) * 0.5) * DF) * sqF, F = lite ? Math.max(N * 1.3 + 3, K0.far * DF * sqL) : N;
      const bn = 2, bf = 3, end = Math.max(F + 25, K0.tall * 150 * DF);
      for (let i = 0, q = 0; i < K0.n; i++, q += STRIDE) {
        const d = K0.dist[i]; if (d < 0 || d > end) continue;
        const yaw = D[q + 4], tint = D[q + 5], ph = D[q + 7];
        const t1 = lite ? clamp((d - N + bn / 2) / bn, 0, 1) : 0, t2 = clamp((d - F + bf / 2) / bf, 0, 1);
        const out1 = clamp(2 * t1 - 1, 0, 1), out2 = clamp(2 * t2 - 1, 0, 1); // share of the leaving shape that is cut away
        if (lite) {
          if (out1 < 1) put(full, D, q, yaw, tint, ph, out1);
          if (t1 > 0 && out2 < 1) put(lite, D, q, yaw, tint, ph, t1 < 0.5 ? -2 * t1 : out2); // negative = share of the arriving shape that shows
        } else if (out2 < 1) put(full, D, q, yaw, tint, ph, out2);
        if (t2 > 0) { const t3 = clamp((d - end + 12) / 12, 0, 1); if (t3 < 1) put(card, D, q, K0.k, tint, tint < 0.5 ? -1 : 1, t2 < 0.5 ? -2 * t2 : t3); }
      }
      show(full); if (lite) show(lite);
    }
    if (card) show(card);
  }
  function cullCover(w) { // same wrap as the shader; only clumps that can show a blade are sent
    const { src, L } = w, tile = L.tile, A = w.a.array, cx = w.cen.value.x, cz = w.cen.value.y, inv = mapVec.z, N = MAPN, n = Math.floor(L.counts[tier] * Math.min(1, grass)), reach = 0.4 + L.h * 2; let c = 0;
    for (let i = 0; i < n; i++) {
      const q = i * 4, x = src[q] + tile * Math.floor((cx - src[q]) / tile + 0.5), z = src[q + 1] + tile * Math.floor((cz - src[q + 1]) / tile + 0.5);
      const u = Math.floor(((x - mapVec.x) * inv + 0.5) * N), v = Math.floor(((z - mapVec.y) * inv + 0.5) * N); if (u < 0 || v < 0 || u >= N || v >= N) continue;
      const t = v * N + u; if (!w.grow[t] || !seen(x, gm.h[t] + L.h * 0.5, z, reach)) continue;
      if (L.hole && Math.hypot(x - cPos.x, z - cPos.z) < L.hole * 0.55) continue;
      const d = c++ * 4; A[d] = src[q]; A[d + 1] = src[q + 1]; A[d + 2] = src[q + 2]; A[d + 3] = src[q + 3];
    }
    w.n = c; w.g.instanceCount = c; send(w.a, w.rg, c);
  }

  const scroll = isleUniforms(ctx).iScroll; let lastScroll = NaN;
  const api = {
    group, trees: spot.trees,
    stats: () => ({ total, cards: card?.n || 0, kinds: kinds.map((q) => [q.pl.name, q.n, q.full.n, q.lite?.n ?? '-']), cover: layers.map((w) => w.n) }),
    update(dt) {
      if (dt > 0 && scroll.value === lastScroll) updateWind(ctx, dt); // the land module owns the wind; only if it does not, we do
      lastScroll = scroll.value;
      const a = clamp(tw('plantAmount'), 0, 1.5), g = clamp(tw('grass'), 0, 1.5), f = clamp(tw('drawFar'), 0.5, 1.5);
      if (a !== amount || g !== grass || f !== drawFar) { amount = a; grass = g; drawFar = f; amt.value = Math.max(1, g); stale = true; }
      if (ctx.focus) focus.copy(ctx.focus);
      const cam = ctx.camera;
      cam.getWorldDirection(fwd); const l = Math.hypot(fwd.x, fwd.z) || 1, kk = Math.min(1, l * 1.6);
      for (const w of layers) { const s = w.L.tile * w.L.lead * kk / l; w.cen.value.set(cam.position.x + fwd.x * s, cam.position.z + fwd.z * s); }
      if (!viewMoved(cam) && !stale) return;
      stale = false;
      cullPlants();
      const ground = groundY(cPos.x, cPos.z) ?? gm.base;
      for (const w of layers) { const on = grass > 0 && cPos.y - ground < w.L.tile * 0.9; if (on) cullCover(w); else w.n = 0; w.m.visible = on && w.n > 0; }
    },
    setTier(t) { tier = t; for (const q of kinds) q.full.m.castShadow = q.cast && t >= 1; stale = true; },
    dispose() {
      for (const g of disposables) g.dispose(); group.traverse((o) => { o.material?.dispose?.(); o.customDepthMaterial?.dispose(); });
      hmap.dispose(); texC?.dispose(); texN?.dispose(); ctx.scene.remove(group);
    },
  };
  return api;
}

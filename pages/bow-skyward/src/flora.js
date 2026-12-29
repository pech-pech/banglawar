// Skyward plants (maker I): endless wrapped grass + flowers, trees, vines, ferns, mushrooms, bell plants.
import * as THREE from '../vendor/three.module.js';
import { take } from './bake.js';
import { TAU, clamp, lerp, smooth, mulberry32, noise2, ISLANDS, ISLETS, LAKE, HERD_STAGE, TARGET_SPOTS, rimR, edgeT, groundY, BIG } from './layout.js';
import { isleMaterial, treeSpots, isletY, RUINS, pathDist, riverQ, lakeD, blocksSight } from './terrain.js';

const F32 = (a, n) => new THREE.Float32BufferAttribute(a, n);
const inst = (a, n) => new THREE.InstancedBufferAttribute(new Float32Array(a), n);

/* ---------- ground map per island: height, grass density, slope x, slope z ---------- */
const MAPN = 256;
export function groundData(id) { // plain data: half floats for the picture, heights and reach masks for the culling
  const I = ISLANDS[id];
  const N = MAPN, half = I.R * 1.2, d = new Uint16Array(N * N * 4), h = new Float32Array(N * N), H = THREE.DataUtils.toHalfFloat, cs = 2 * half / N, base = I.c[1];
  for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++, k++) h[k] = groundY(I.c[0] - half + (i + 0.5) * cs, I.c[2] - half + (j + 0.5) * cs) ?? NaN;
  const trees = treeSpots().filter(t => t.isl === I.id && t.islet < 0);
  for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++, k++) {
    let y = h[k], den = 0, sx = 0, sz = 0;
    if (y === y) {
      const x = I.c[0] - half + (i + 0.5) * cs, z = I.c[2] - half + (j + 0.5) * cs, hx0 = h[k - 1], hx1 = h[k + 1], hz0 = h[k - N], hz1 = h[k + N];
      sx = ((hx1 === hx1 ? hx1 : y) - (hx0 === hx0 ? hx0 : y)) / (2 * cs); sz = ((hz1 === hz1 ? hz1 : y) - (hz0 === hz0 ? hz0 : y)) / (2 * cs);
      const et = edgeT(I, x, z), lip = smooth(0.9, 0.95, et) * 1.9; // shaggy lip: grass keeps growing over the edge
      den = (1 - smooth(0.6 + lip, 1.0 + lip, Math.hypot(sx, sz))) * (1 - smooth(0.985, 0.999, et));
      den *= smooth(1.8, 2.8, Math.hypot(x - I.station.x, z - I.station.z)) * smooth(3, 5, Math.hypot(x - I.beacon.x, z - I.beacon.z)) * smooth(0.55, 1.25, pathDist(I, x, z));
      if (I.id === 1) den *= smooth(LAKE.y + 0.15, LAKE.y + 0.8, y + (lakeD(x, z) > 1.4 ? 9 : 0)) * smooth(1.35, 1.8, riverQ(x, z));
      if (I.id === 0) den *= lerp(0.40, 1, smooth(HERD_STAGE.r - 1, HERD_STAGE.r + 5, Math.hypot(x - HERD_STAGE.x, (z - HERD_STAGE.z) * 1.1))); // the herd keeps its lawn short
      if (den > 0) for (const t of trees) { const q = Math.hypot(x - t.x, z - t.z); if (q < 2) den *= lerp(0.25, 1, smooth(0.5, 2, q)); }
    } else y = base - 3;
    d[k * 4] = H(y - base); d[k * 4 + 1] = H(den); d[k * 4 + 2] = H(sx); d[k * 4 + 3] = H(sz);
  }
  return { d, half, base, ...cpuData(d, N, 1 / (2 * half)) };
}
const groundMap = (I, D) => Object.assign(mapTex(D.d, MAPN, I.c[0], I.c[2], D.half, D.base), { N: D.N, h: D.h, grow: D.grow });
function mapTex(d, N, cx, cz, half, base) {
  const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
  return { tex: t, vec: new THREE.Vector4(cx, cz, 1 / (2 * half), base) };
}
function isletMap(S, k) { // so close-ups of ring targets on floating rocks have grass too
  const N = 48, half = S.r * 1.45, d = new Uint16Array(N * N * 4), H = THREE.DataUtils.toHalfFloat, cs = 2 * half / N, J = { id: k + 3, R: S.r * 1.08 };
  for (let j = 0, q = 0; j < N; j++) for (let i = 0; i < N; i++, q += 4) {
    const x = S.x - half + (i + 0.5) * cs, z = S.z - half + (j + 0.5) * cs, y = isletY(k, x, z), r = Math.hypot(x - S.x, z - S.z), t = r / rimR(J, Math.atan2(z - S.z, x - S.x));
    d[q] = H(y - S.y); d[q + 1] = H((1 - smooth(0.93, 1, t)) * smooth(0.9, 1.7, r) * 0.9); d[q + 2] = H((isletY(k, x + 0.2, z) - isletY(k, x - 0.2, z)) / 0.4); d[q + 3] = H((isletY(k, x, z + 0.2) - isletY(k, x, z - 0.2)) / 0.4);
  }
  return Object.assign(mapTex(d, N, S.x, S.z, half, S.y), cpuData(d, N, 1 / (2 * half)));
}
const REACH = [0.8, 1.9, 4.0, 0.3]; // metres a clump of each wrapped layer (3 grass, flowers) spreads from its root point
function cpuData(d, N, z) { // height + "anything grows within reach" for the culling below
  const F = THREE.DataUtils.fromHalfFloat, h = new Float32Array(N * N), on = new Uint8Array(N * N); for (let k = 0; k < N * N; k++) { h[k] = F(d[k * 4]); on[k] = d[k * 4 + 1] > 0 ? 1 : 0; }
  const grow = REACH.map(R => { const r = Math.ceil(R * z * N) + 1, a = new Uint8Array(N * N), b = new Uint8Array(N * N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (on[j * N + i]) a.fill(1, j * N + Math.max(0, i - r), j * N + Math.min(N, i + r + 1));
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (a[j * N + i]) for (let q = Math.max(0, j - r); q <= Math.min(N - 1, j + r); q++) b[q * N + i] = 1; return b; });
  return { N, h, grow };
}

/* ---------- grass ---------- */
const WRAP_GLSL = /* glsl */`
attribute vec4 aI; attribute vec4 aB; uniform sampler2D iHMap; uniform vec4 iMap; uniform vec2 iCen; uniform vec4 iL; uniform vec3 iFocus; uniform float iFade;
varying vec4 vG; varying vec3 vTint;
// iL = tile size, blade height, blade width, inner hole. aI = 4 randoms per clump. aB = side, t, blade id, spread
float iH1(float n){ return fract(sin(n * 91.345) * 4375.85); }
vec2 iWrap(vec2 o){ return o + iL.x * floor((iCen - o) / iL.x + .5); }
vec3 iShove(vec2 p, float h){ // archer / dino focus parting + shock ring of the last hit. xz push, y = flatten
  vec2 d = p - iFocus.xz; float l = length(d) + 1e-3, a = exp(-l * l * .55) * step(abs(iFocus.y - h), 3.);
  vec2 q = p - iHit.xz; float m = length(q) + 1e-3, r = iHit.w * 15., b = exp(-(m - r) * (m - r) * .12) * exp(-iHit.w * 1.1) * smoothstep(60., 20., m) * step(abs(iHit.y - h), 14.);
  return vec3(d / l * a * .9 + q / m * b * 2.4, 0.).xzy + vec3(0., a * .5, 0.);
}
`;
function bladeClump(blades, segs) {
  const P = [], B = [], X = [];
  for (let b = 0; b < blades; b++) {
    const s = P.length / 3;
    for (let i = 0; i <= segs; i++) { const t = i / segs; if (i === segs) { P.push(0, 1, 0); B.push(0, 1, b, 1); } else for (const sd of [-1, 1]) { P.push(sd, t, 0); B.push(sd, t, b, 1); } }
    for (let i = 0; i < segs; i++) { const a = s + i * 2; if (i === segs - 1) X.push(a, a + 1, a + 2); else X.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', F32(P, 3)); g.setAttribute('normal', F32(P.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setAttribute('aB', F32(B, 4)); g.setIndex(X); return g;
}
function wrapInstances(g, n, tile, R) { const a = new Float32Array(n * 4); for (let i = 0; i < n; i++) { a[i * 4] = R() * tile; a[i * 4 + 1] = R() * tile; a[i * 4 + 2] = R(); a[i * 4 + 3] = R(); } g.setAttribute('aI', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = n; }
function grassMaterial(ctx, uni) {
  return isleMaterial(ctx, 'grass', { side: THREE.DoubleSide }, {
    pars: WRAP_GLSL,
    normal: /* glsl */`
    vec3 objectNormal = vec3(0., 1., 0.), iPos = vec3(0., -900., 0.); vG = vec4(0.); vTint = vec3(0.);
    {
      float id = aB.z + aI.z * 57.; vec2 r2 = vec2(iH1(id + .13), iH1(id + 7.7)); float r3 = iH1(id + 3.1);
      vec2 p = iWrap(aI.xy) + (r2 - .5) * iL.x * .055;
      vec4 g = textureLod(iHMap, (p - iMap.xy) * iMap.z + .5, 0.);
      vec2 e = abs(p - iCen) / iL.x; float edge = (1. - smoothstep(.36, .48, max(e.x, e.y))) * iFade;
      float dist = distance(p, cameraPosition.xz); edge *= mix(1., smoothstep(iL.w * .55, iL.w, dist), step(.01, iL.w));
      float patchy = textureLod(iNoise, p * .035, 1.).r, den = g.y * edge;
      float h = iL.y * (.50 + .85 * r3 * r3 + .25 * r3) * mix(.62, 1.45, smoothstep(.35, .8, patchy)) * smoothstep(.02, .8, den) * step(r2.x * .9, den * 1.4);
      if (h > .03) {
        float t = aB.y, wx = textureLod(iNoise, p * .11 + iTime * .02, 0.).g;
        float gu = iGustAt(p), fl = sin(iTime * (4.2 + r3 * 2.6) + p.x * 1.7 + p.y * 1.3 + r2.x * 6.28) * (.05 + .13 * gu + .05 * iSway);
        float ang = r2.y * 6.2832; vec2 dir = vec2(cos(ang), sin(ang));
        float y0 = g.x + iMap.w; vec3 sh = iShove(p, y0);
        vec2 bend = dir * (.22 + .30 * r2.x) + iWDir * (.14 * iSway + 1.05 * gu + fl + (wx - .5) * .3) + sh.xz;
        float bl = length(bend); bend *= min(1., 1.35 / bl); bl = min(bl, 1.35);
        vec2 tv = normalize(p - cameraPosition.xz), sd = normalize(mix(vec2(-dir.y, dir.x), vec2(-tv.y, tv.x) * (dot(vec2(-tv.y, tv.x), vec2(-dir.y, dir.x)) < 0. ? -1. : 1.), .6));
        h *= 1. - sh.y; float w = max(iL.z * (.7 + .6 * r2.x), dist * .0011) * (1. - .55 * t * t);
        iPos = vec3(p.x, y0 - .03, p.y);
        iPos.xz += bend * h * t * t + sd * aB.x * w; iPos.y += h * t * (1. - .36 * bl * bl * t) ;
        vec3 fn = normalize(vec3(-sd.y, .0, sd.x)); if (dot(fn, cameraPosition - iPos) < 0.) fn = -fn;
        objectNormal = normalize(vec3(-g.z, 1., -g.w) + fn * .55 + vec3(sd.x, 0., sd.y) * aB.x * .45 - vec3(bend.x, 0., bend.y) * .35 * t);
        vTint = iGrassTint(p) * (.82 + .36 * r3); vG = vec4(t, min(1.4, gu + length(sh.xz) * .6 * step(iHit.w, 6.)), r2.x, smoothstep(6., 45., dist));
      }
    }`,
    begin: `vec3 transformed = iPos;`,
  }, {
    pars: `varying vec4 vG; varying vec3 vTint;`,
    map: /* glsl */`
    { float t = vG.x; vec3 c = vTint * mix(mix(.30, .85, vG.w), 1.45, smoothstep(0., .9, t));
      c = mix(c, c * vec3(1.35, 1.12, .55), smoothstep(.72, 1., vG.z) * t * .7); // some dry straws
      c = mix(c, c * 1.5 + vec3(.155, .175, .085), vG.y * smoothstep(.1, .8, t));
      diffuseColor.rgb = c; gWrap = .55; gTrans = .95 * t * t + .08; gTransCol = vec3(1.3, 1.2, .5); gSpec = .02 * t; }`,
    normal: `normal = normalize(vNormal);`,
    out: `outgoingLight += vTint * iGlow * .10 * vG.x;`,
  }, uni);
}
function flowerMaterial(ctx, uni) { // cup + stem, patchy, 5 colours
  return isleMaterial(ctx, 'flower', { side: THREE.DoubleSide }, {
    pars: WRAP_GLSL,
    normal: /* glsl */`
    vec3 objectNormal = vec3(0., 1., 0.), iPos = vec3(0., -900., 0.); vG = vec4(0.); vTint = vec3(0.);
    { vec2 p = iWrap(aI.xy); vec4 g = textureLod(iHMap, (p - iMap.xy) * iMap.z + .5, 0.); vec2 e = abs(p - iCen) / iL.x;
      float n = textureLod(iNoise, p * .019 + .6, 1.).r, on = smoothstep(.50, .62, n + (aI.z - .5) * .16) * g.y * iFade * (1. - smoothstep(.36, .48, max(e.x, e.y)));
      if (on > .15) {
        float h = iL.y * (.6 + .7 * aI.w), t = clamp(position.y, 0., 1.), gu = iGustAt(p), y0 = g.x + iMap.w; vec3 sh = iShove(p, y0); float dist = distance(p, cameraPosition.xz);
        vec2 bend = iWDir * (.12 * iSway + .7 * gu + .1 * sin(iTime * 3.7 + p.x * 2. + aI.z * 6.)) + sh.xz + (aI.zw - .5) * .5;
        float s = iL.z * on * (1. + dist * .035), a = aI.z * 40., ca = cos(a), sa = sin(a); vec3 q = position; q.xz = mat2(ca, sa, -sa, ca) * q.xz;
        iPos = vec3(p.x, y0, p.y) + vec3(bend.x, 0., bend.y) * h * t * t; iPos.y += h * t * on * (1. - sh.y);
        vec3 head = aB.x > 0. ? vec3(q.x, position.y - 1., q.z) * s : vec3(q.x, 0., q.z) * .022 * (1. + dist * .06); head.xz += head.y * bend * .5; head.y -= dot(head.xz, bend) * .5; iPos += head;
        objectNormal = normalize(vec3(q.x * .5 + bend.x * .3, 1., q.z * .5 + bend.y * .3));
        float k = fract(n * 7. + aI.w * .22); vec3 c = k < .25 ? vec3(.95, .88, .78) : k < .45 ? vec3(.98, .30, .20) : k < .65 ? vec3(.42, .24, .85) : k < .85 ? vec3(1., .62, .10) : vec3(.95, .35, .62);
        vTint = aB.x > .9 ? vec3(1., .72, .15) : aB.x > 0. ? c * (.6 + .5 * aB.y) : vec3(.06, .13, .03); vG = vec4(aB.x, t, 0., 0.);
      } }`,
    begin: `vec3 transformed = iPos;`,
  }, {
    pars: `varying vec4 vG; varying vec3 vTint;`,
    map: `diffuseColor.rgb = vTint; gWrap = .6; gTrans = .9 * step(.01, vG.x); gTransCol = vec3(1.1, 1., .9);`,
    normal: `normal = normalize(vNormal);`, out: `outgoingLight += vTint * iNight * .10 * step(.01, vG.x);`,
  }, uni);
}
function flowerGeo() {
  const P = [], B = [], X = []; for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; P.push(Math.cos(a), 0, Math.sin(a), Math.cos(a) * 0.6, 1, Math.sin(a) * 0.6); B.push(0, 0, 0, 0, 0, 1, 0, 0); } for (let i = 0; i < 1; i++) { const a = i * 2, b = (i + 1) % 3 * 2; X.push(a, a + 1, b, b, a + 1, b + 1); }
  for (let k = 0; k < 6; k++) { const a = k / 6 * TAU, s = P.length / 3, f = (aa, r, y, sh) => { P.push(Math.cos(aa) * r, 1 + y, Math.sin(aa) * r); B.push(0.5, sh, 0, 0); }; f(a, 0.1, 0, 0.3); f(a - 0.42, 0.75, 0.3, 0.9); f(a, 1.12, 0.26, 1.1); f(a + 0.42, 0.75, 0.3, 0.9); X.push(s, s + 1, s + 2, s, s + 2, s + 3); }
  const s = P.length / 3; for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; P.push(Math.cos(a) * 0.26, 1.12, Math.sin(a) * 0.26); B.push(1, 1, 0, 0); } P.push(0, 1.25, 0); B.push(1, 1, 0, 0); for (let k = 0; k < 5; k++) X.push(s + k, s + (k + 1) % 5, s + 5);
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', F32(P, 3)); g.setAttribute('normal', F32(P, 3)); g.setAttribute('aB', F32(B, 4)); g.setIndex(X); return g;
}

/* ---------- trees ---------- */
export function leafData() { // left: soft round leaves, right: needle spray. R = shade, A = coverage. Mips keep coverage.
  const W = 256, H = 128, f = new Float32Array(W * H * 2), R = mulberry32(8123), leaves = [];
  for (let i = 0; i < 34; i++) { const a = R() * TAU, r = Math.sqrt(R()) * 0.72; leaves.push([Math.cos(a) * r, Math.sin(a) * r, a + (R() - 0.5) * 1.6, 0.17 + R() * 0.12, 0.55 + R() * 0.45]); }
  const nd = []; for (let i = 0; i < 46; i++) { const a = R() * TAU; nd.push([Math.cos(a), Math.sin(a), 0.55 + R() * 0.42, 0.5 + R() * 0.5, (R() - 0.5) * 0.3, (R() - 0.5) * 0.3]); }
  const turn = leaves.map((l) => [Math.cos(l[2]), Math.sin(l[2])]);
  for (let y = 0; y < H; y++) for (let x = 0; x < H; x++) {
    const u = (x + 0.5) / H * 2 - 1, v = (y + 0.5) / H * 2 - 1; let k = (y * W + x) * 2;
    for (let i = 0; i < 34; i++) { const L = leaves[i], s = L[3], sh = L[4], ca = turn[i][0], sa = turn[i][1], dx = u - L[0], dy = v - L[1], lx = (dx * ca + dy * sa) / s, ly = (-dx * sa + dy * ca) / (s * 0.52), w = 1 - lx * lx; if (w > 0 && Math.abs(ly) < w) { f[k] = sh * (0.8 + 0.2 * Math.min(1, Math.abs(ly) * 5)) * (0.75 + 0.25 * lx); f[k + 1] = 1; } }
    k = (y * W + x + H) * 2; for (let i = 0; i < 46; i++) { const N = nd[i], cx = N[0], cy = N[1], l = N[2], sh = N[3], ox = N[4], oy = N[5], dx = u - ox, dy = v - oy, t = clamp((dx * cx + dy * cy) / l, 0, 1), d = Math.hypot(dx - cx * l * t, dy - cy * l * t); if (d < 0.05 * (1.15 - t)) { f[k] = sh * (0.6 + 0.4 * t); f[k + 1] = 1; } }
  }
  const mips = []; let w = W, h = H, src = f;
  const pack = (s, w, h, target) => { // scale alpha so the share of texels over the cutoff stays the same
    let k = 1; if (target > 0) { let lo = 0.2, hi = 8; for (let i = 0; i < 12; i++) { k = (lo + hi) / 2; let c = 0; for (let j = 0; j < w * h; j++) if (s[j * 2 + 1] * k > 0.42) c++; if (c / (w * h) < target) lo = k; else hi = k; } }
    const o = new Uint8Array(w * h * 4); for (let j = 0; j < w * h; j++) { const a = s[j * 2 + 1], r = a > 0.001 ? s[j * 2] / a : 0.6; o[j * 4] = o[j * 4 + 1] = o[j * 4 + 2] = 255 * clamp(r, 0, 1); o[j * 4 + 3] = 255 * clamp(a * k, 0, 1); } return o; };
  let cov = 0; for (let j = 0; j < W * H; j++) if (f[j * 2 + 1] > 0.42) cov++; cov /= W * H;
  mips.push({ data: pack(src, w, h, 0), width: w, height: h });
  while (w > 1 || h > 1) { const nw = Math.max(1, w >> 1), nh = Math.max(1, h >> 1), d = new Float32Array(nw * nh * 2); for (let y = 0; y < nh; y++) for (let x = 0; x < nw; x++) for (let c = 0; c < 2; c++) { let s = 0; for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) s += src[(Math.min(h - 1, y * 2 + j) * w + Math.min(w - 1, x * 2 + i)) * 2 + c]; d[(y * nw + x) * 2 + c] = s / 4; } src = d; w = nw; h = nh; mips.push({ data: pack(src, w, h, Math.min(1, cov * 1.05)), width: w, height: h }); }
  return mips;
}
function leafAtlas(mips) {
  const t = new THREE.DataTexture(mips[0].data, mips[0].width, mips[0].height, THREE.RGBAFormat); t.mipmaps = mips; t.generateMipmaps = false; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 2; t.needsUpdate = true; return t;
}
const V = (x, y, z) => new THREE.Vector3(x, y, z);
class TreeGeo {
  constructor(seed, lite = 0) { this.lite = lite; this.p = []; this.n = []; this.l = []; this.c = []; this.i = []; this.R = mulberry32(seed); }
  v(p, n, u, v, sway, ao, r, g, b, leaf) { this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z); this.l.push(u, v, sway, ao); this.c.push(r, g, b, leaf); return this.p.length / 3 - 1; }
  tube(pts, r0, r1, M, col, roots = 0) { // smooth tapered limb
    const cv = new THREE.CatmullRomCurve3(pts), K = this.lite ? 2 : Math.max(3, pts.length * 2), t = V(), a = V(), b = V(), n = V(), up = V(0.13, 0.2, 1).normalize(); let prev = -1;
    if (this.lite) M = 4;
    for (let j = 0; j <= K; j++) { const q = j / K, c = cv.getPoint(q); cv.getTangent(q, t); a.crossVectors(t, up).normalize(); b.crossVectors(t, a); const st = this.p.length / 3;
      for (let i = 0; i < M; i++) { const an = i / M * TAU, r = lerp(r0, r1, Math.pow(q, 0.8)) * (1 + roots * Math.exp(-q * 9) * (0.8 + 0.7 * Math.cos(an * 3 + 1))); n.copy(a).multiplyScalar(Math.cos(an)).addScaledVector(b, Math.sin(an)); this.v(c.clone().addScaledVector(n, r), n, -1, q * 6, c.y * 0.004 * c.y * 0.12, 0.6 + 0.4 * q, col[0], col[1], col[2], 0); }
      if (prev >= 0) for (let i = 0; i < M; i++) { const k = (i + 1) % M; this.i.push(prev + i, prev + k, st + i, prev + k, st + k, st + i); } prev = st; }
  }
  blob(c, rx, ry, rz, n, size, cell, col, core, flat = 0) { // canopy pad: dark core + leaf cards hugging an ellipsoid
    const R = this.R; if (this.lite) { n = Math.round(n * 0.42); size *= 1.42; } if (core) { const g = new THREE.IcosahedronGeometry(this.lite ? 1.12 : 1, this.lite ? 0 : 1), P = g.attributes.position, m = new Map(), id = []; for (let k = 0; k < P.count; k++) { const q = V().fromBufferAttribute(P, k), key = q.toArray().map(v => v.toFixed(2)).join(); if (!m.has(key)) m.set(key, this.v(V(c.x + q.x * rx * core, c.y + q.y * ry * core, c.z + q.z * rz * core), q, -2, 0, 0.35, 0.62 + 0.25 * q.y, col[0], col[1], col[2], 0.5)); id.push(m.get(key)); } this.i.push(...id); g.dispose(); }
    const d = V(), nn = V(), a = V(), b = V();
    for (let k = 0; k < n; k++) {
      const y = 1 - 2 * (k + 0.5) / n, yy = flat ? lerp(y, Math.abs(y) * 0.9 + 0.05, flat) : y, an = k * 2.39996 + R() * 0.5, rr = Math.sqrt(1 - yy * yy); d.set(Math.cos(an) * rr, yy, Math.sin(an) * rr);
      const q = 0.8 + R() * 0.28, pc = V(c.x + d.x * rx * q, c.y + d.y * ry * q, c.z + d.z * rz * q); nn.set(d.x / rx, d.y / ry, d.z / rz).normalize();
      const face = nn.clone().add(V(R() - 0.5, R() - 0.5, R() - 0.5).multiplyScalar(1.1)).normalize(); a.set(R() - 0.5, R() * 0.4, R() - 0.5).cross(face).normalize(); b.crossVectors(face, a);
      const s = size * (0.75 + R() * 0.5), st = this.p.length / 3, ao = clamp(0.52 + 0.4 * d.y + 0.16 * R(), 0.25, 1), j = 0.85 + R() * 0.3, sw = 0.55 + 0.45 * R(), sn = nn.clone().multiplyScalar(0.8).add(V(0, 0.35, 0));
      for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) this.v(pc.clone().addScaledVector(a, u * s).addScaledVector(b, v * s), sn.clone().addScaledVector(a, u * 0.25).addScaledVector(b, v * 0.25).normalize(), cell * 0.5 + (u * 0.5 + 0.5) * 0.496 + 0.002, v * 0.5 + 0.5, sw + (u + v) * 0.1, ao, col[0] * j, col[1] * j, col[2] * j, 1);
      this.i.push(st, st + 1, st + 2, st, st + 2, st + 3);
    }
  }
  geo(lite) { // lite = few-triangle twin, appended to the same buffers; userData.lite = its index
    const nHi = this.p.length / 3, liteIx = lite.i.map(k => k + nHi), hiIx = this.i.slice(); for (const k of ['p', 'n', 'l', 'c']) for (const v of lite[k]) this[k].push(v); this.i = hiIx;
    const g = this.geo0(); g.userData.lite = new THREE.Uint16BufferAttribute(liteIx, 1); return g;
  }
  geo0() { // userData.far = index for trees across the gap: every other leaf card, same buffers
    let card = 0; const far = []; for (let k = 0; k < this.i.length;) { if (this.c[this.i[k] * 4 + 3] > 0.75) { if (card++ & 1) far.push(...this.i.slice(k, k + 6)); k += 6; } else { far.push(this.i[k], this.i[k + 1], this.i[k + 2]); k += 3; } }
    const g = new THREE.InstancedBufferGeometry(); g.userData.far = new THREE.Uint16BufferAttribute(far, 1); g.setAttribute('position', F32(this.p, 3)); g.setAttribute('normal', F32(this.n, 3)); g.setAttribute('aL', F32(this.l, 4)); g.setAttribute('aC', F32(this.c, 4)); g.setIndex(this.i); return g; }
}
export function treeGeos() { const a = growTrees(0), b = growTrees(1); return a.map((t, i) => t.geo(b[i])); }
function growTrees(lite) {
  const bark = [0.13, 0.085, 0.06], pine = new TreeGeo(11, lite), blo = new TreeGeo(23, lite), pop = new TreeGeo(37, lite);
  { // umbrella pine: leaning bare trunk, flat stacked pads
    const fork = V(0.75, 4.6, 0.1); pine.tube([V(0, -0.4, 0), V(0.1, 1.4, 0.12), V(0.62, 3.1, -0.1), fork], 0.36, 0.2, 8, bark, 0.9);
    const pads = [[-1.9, 6.1, 0.6, 2.2, 0.62], [2.9, 6.6, -0.5, 2.3, 0.62], [0.6, 7.3, -2.0, 2.0, 0.58], [0.9, 7.0, 2.1, 2.0, 0.58], [0.5, 8.2, 0.1, 2.35, 0.72]];
    for (const [x, y, z, r, h] of pads) { pine.tube([fork.clone(), V(lerp(fork.x, x, 0.45), lerp(fork.y, y, 0.45) + 0.25, lerp(fork.z, z, 0.45)), V(x, y - 0.1, z)], 0.17, 0.05, 5, bark); pine.blob(V(x, y, z), r, h, r * 0.95, 46, 0.66, 1, [0.062, 0.125, 0.045], 0.72, 0.55); }
  }
  { // blossom tree: round clouds of petals
    const f = V(-0.2, 2.6, 0.15); blo.tube([V(0, -0.4, 0), V(0.25, 1.0, 0), V(-0.05, 1.9, 0.1), f], 0.34, 0.22, 8, [0.12, 0.075, 0.07], 0.8);
    for (const [x, y, z, r] of [[-1.7, 4.5, 0.5, 1.55], [1.5, 4.4, 0.9, 1.6], [0.2, 4.7, -1.6, 1.6], [0.1, 6.3, 0.2, 1.85], [-0.4, 4.4, 1.9, 1.35], [1.5, 5.8, -0.9, 1.25]]) { blo.tube([f.clone(), V(lerp(f.x, x, 0.5), lerp(f.y, y, 0.4), lerp(f.z, z, 0.5)), V(x, y - 0.4, z)], 0.15, 0.05, 5, [0.12, 0.075, 0.07]); blo.blob(V(x, y, z), r, r * 0.8, r, 44, 0.6, 0, [0.78, 0.30, 0.34], 0.74); }
  }
  { // slender poplar flame
    pop.tube([V(0, -0.4, 0), V(0.06, 2, 0.03), V(-0.05, 5, 0), V(0, 9, 0)], 0.22, 0.05, 7, bark, 0.6);
    for (const [y, r, h, n] of [[2.7, 0.95, 1.3, 40], [4.6, 1.2, 1.6, 54], [6.8, 1.05, 1.6, 48], [8.9, 0.72, 1.4, 34], [10.4, 0.36, 1.1, 16]]) pop.blob(V(Math.sin(y * 1.7) * 0.14, y, Math.cos(y * 2.1) * 0.14), r, h, r, n, 0.52, 0, [0.17, 0.215, 0.045], 0.78);
  }
  return [pine, blo, pop];
}
const TREE_V = /* glsl */`
attribute vec4 aL, aC, aP, aQ; varying vec4 vL, vC; varying vec3 vWN;
// aP = root xyz, scale. aQ = yaw, tint 0..1, phase, far flag. aL = uv, sway weight, ao
vec3 iTree(vec3 q, inout vec3 n){
  float c = cos(aQ.x), s = sin(aQ.x); mat2 m = mat2(c, s, -s, c); q.xz = m * q.xz; n.xz = m * n.xz; q *= aP.w;
  float gu = iGustAt(aP.xz + q.xz), k = smoothstep(0., 9., q.y); k *= k;
  float lean = (.18 * iSway + .85 * gu) * k + sin(iTime * 1.1 + aQ.z) * .07 * k; q.xz += iWDir * lean * (.6 + aP.w * .5); q.y -= lean * lean * .08;
  if (aC.w > .4) { float f = iTime * (2.3 + aL.z) + aQ.z + dot(q, vec3(1.9, 1.3, 1.6)); q += vec3(sin(f), cos(f * 1.3) * .7, sin(f * .8 + 1.)) * aL.z * (.025 + .085 * gu); }
  return q + aP.xyz;
}`;
function treeMaterial(ctx, tex) {
  return isleMaterial(ctx, 'tree', { side: THREE.DoubleSide }, {
    pars: TREE_V, normal: `vec3 objectNormal = normal; vec3 iPos = iTree(position, objectNormal);`,
    begin: `vec3 transformed = iPos; vL = aL; vC = aC; vWN = objectNormal; { float j = .82 + .36 * aQ.y; vC.rgb *= vec3(j, .9 + .2 * fract(aQ.y * 7.), .8 + .4 * fract(aQ.y * 3.)); }`,
  }, {
    pars: `varying vec4 vL, vC; varying vec3 vWN; uniform sampler2D iLeaf;`,
    map: /* glsl */`
    { vec3 c = vC.rgb; if (vC.w > .75) { vec4 l = texture2D(iLeaf, vL.xy); if (l.a < .42) discard; c *= .55 + .6 * l.r; gWrap = .5; gTrans = .75 * vL.w; gTransCol = mix(vec3(1.35, 1.2, .55), vec3(1.4, .85, .75), step(.5, vC.r)); }
      else if (vC.w > .3) { c *= .72; gWrap = .5; gTrans = .3; }
      else { vec4 n = texture2D(iNoise, vec2(vL.y * .12, atan(vWN.z, vWN.x) * .3)); c *= .55 + .9 * n.g; }
      diffuseColor.rgb = c * mix(.45, 1.12, vL.w); }`,
    normal: `normal = normalize(vNormal);`,
    out: `{ vec3 V = normalize(-vAtmosRel); float fr = pow(1. - abs(dot(normalize(vWN), V)), 3.); outgoingLight += iGlow * (fr * .10 + .05 * vC.rgb) * vL.w * step(.3, vC.w); }`,
  }, { iLeaf: { value: tex } });
}
function depthOf(ctx, src, tex) { // same sway in the shadow pass
  const u = src.userData.iUni, m = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide });
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, u, { iLeaf: { value: tex } });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + src.userData.glsl + TREE_V).replace('#include <begin_vertex>', 'vec3 iN = vec3(0., 1., 0.); vec3 transformed = iTree(position, iN); vL = aL; vC = aC; vWN = iN;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vL, vC; uniform sampler2D iLeaf;').replace('#include <map_fragment>', 'if (vC.w > .75 && texture2D(iLeaf, vL.xy).a < .42) discard;');
  };
  m.customProgramCacheKey = () => 'isle-tree-depth'; return m;
}

/* ---------- small plants: one geometry per kind, one material ---------- */
// aK = colour rgb, glow weight. aS = sway weight, ao
class PlantGeo {
  constructor() { this.p = []; this.n = []; this.k = []; this.s = []; this.i = []; }
  v(p, n, c, glow, sw, ao) { this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z); this.k.push(c[0], c[1], c[2], glow); this.s.push(sw, ao); return this.p.length / 3 - 1; }
  lathe(prof, c, M, ox, oy, oz, sw, tilt = 0) { // prof: [r, y, glow, shade]
    let pr = -1; for (let j = 0; j < prof.length; j++) { const [r, y, g, sh] = prof[j], a0 = prof[Math.max(0, j - 1)], a1 = prof[Math.min(prof.length - 1, j + 1)], ny = -(a1[0] - a0[0]), nr = a1[1] - a0[1], st = this.p.length / 3;
      for (let i = 0; i < M; i++) { const a = i / M * TAU, x = Math.cos(a), z = Math.sin(a); this.v(V(ox + x * r + y * tilt, oy + y, oz + z * r), V(x * nr, ny, z * nr).normalize(), c.map(v => v * sh), g, sw, 0.8); }
      if (pr >= 0) for (let i = 0; i < M; i++) { const k = (i + 1) % M; this.i.push(pr + i, st + i, pr + k, pr + k, st + i, st + k); } pr = st; } }
  geo() { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', F32(this.p, 3)); g.setAttribute('normal', F32(this.n, 3)); g.setAttribute('aK', F32(this.k, 4)); g.setAttribute('aS', F32(this.s, 2)); g.setIndex(this.i); return g; }
}
function plantGeos() {
  const R = mulberry32(601), fern = new PlantGeo(), mush = new PlantGeo(), bell = new PlantGeo();
  for (let f = 0; f < 8; f++) { // arching fronds with paired leaflets
    const a = f / 8 * TAU + R() * 0.4, ca = Math.cos(a), sa = Math.sin(a), L = 0.8 + R() * 0.35, at = t => V(ca * L * t, 0.62 * Math.sin(t * 2.15) * L, sa * L * t), N = 8;
    for (let i = 0; i < N; i++) { const t0 = i / N, t = (i + 0.55) / N, p0 = at(t0), p1 = at((i + 1) / N), w = 0.27 * Math.sin(Math.PI * Math.pow(t, 0.6)) * L + 0.02, c = [0.07 + 0.05 * t, 0.17 + 0.10 * t, 0.045]; for (const sd of [-1, 1]) { const tip = at(Math.min(1, t + 0.1)).add(V(-sa * sd * w, -w * 0.25, ca * sd * w)), n = V(-sa * sd * 0.3, 1, ca * sd * 0.3).normalize(), x = this_(fern, p0, n, c, t), y = this_(fern, p1, n, c, t), z = this_(fern, tip, n, c.map(v => v * 1.35), t); fern.i.push(x, y, z); } }
  }
  const caps = [[0, 0, 0.34, 0.3], [0.3, 0.12, 0.2, 0.2], [-0.16, 0.26, 0.24, 0.17], [-0.26, -0.18, 0.14, 0.12]];
  for (const [x, z, h, r] of caps) { mush.lathe([[r * 0.24, -0.05, 0, 0.7], [r * 0.16, h, 0.35, 1]], [0.62, 0.56, 0.46], 5, x, 0, z, 0.05); const cp = r => [[r * 0.15, h, 1, 1], [r * 0.95, h - r * 0.06, 0.75, 1], [r, h + r * 0.05, 0.3, 0.9], [r * 0.82, h + r * 0.42, 0.22, 1], [r * 0.45, h + r * 0.66, 0.16, 1.1], [0.001, h + r * 0.74, 0.14, 1.15]]; mush.lathe(cp(r), [0.16, 0.42, 0.50], 8, x, 0, z, 0.08); }
  for (let s = 0; s < 3; s++) { // bent stems, hanging lanterns
    const a = s * 2.1 + 0.4, H = 1.0 + s * 0.22, ca = Math.cos(a), sa = Math.sin(a), at = t => V(ca * 0.62 * t * t * H, H * (t * 1.25 - 0.42 * t * t * t), sa * 0.62 * t * t * H); let pr = -1;
    for (let j = 0; j <= 7; j++) { const t = j / 7, c = at(t), st = bell.p.length / 3; for (let i = 0; i < 4; i++) { const b = i / 4 * TAU, r = 0.022 * (1.3 - t); bell.v(V(c.x + Math.cos(b) * r, c.y, c.z + Math.sin(b) * r), V(Math.cos(b), 0.2, Math.sin(b)), [0.09, 0.17, 0.08], 0.03, t * 0.5, 0.8); } if (pr >= 0) for (let i = 0; i < 4; i++) { const k = (i + 1) % 4; bell.i.push(pr + i, st + i, pr + k, pr + k, st + i, st + k); } pr = st; }
    for (let k = 0; k < 4; k++) { const t = 0.52 + k * 0.155, c = at(t), r = 0.095 - k * 0.011; bell.lathe([[0.012, 0.02, 0.1, 0.8], [r * 0.7, -r * 0.5, 0.45, 1], [r * 0.86, -r * 1.4, 0.8, 1], [r * 1.3, -r * 2.1, 1, 1.1], [r * 0.5, -r * 1.3, 1, 1.2]], [0.52, 0.40, 0.86], 5, c.x, c.y - 0.03, c.z, t * 0.6 + 0.1); }
    for (let k = 0; k < 2; k++) { const b = a + 2 + k * 2, n = V(0, 1, 0), x = bell.v(V(0, 0, 0), n, [0.05, 0.12, 0.04], 0, 0, 0.6), y = bell.v(V(Math.cos(b - 0.3) * 0.3, 0.16, Math.sin(b - 0.3) * 0.3), n, [0.08, 0.18, 0.06], 0, 0.1, 0.9), y2 = bell.v(V(Math.cos(b + 0.3) * 0.3, 0.16, Math.sin(b + 0.3) * 0.3), n, [0.08, 0.18, 0.06], 0, 0.1, 0.9), z = bell.v(V(Math.cos(b) * 0.62, 0.1, Math.sin(b) * 0.62), n, [0.11, 0.24, 0.08], 0, 0.1, 1); bell.i.push(x, y, z, x, z, y2); }
  }
  return [fern.geo(), mush.geo(), bell.geo()];
}
const this_ = (g, p, n, c, t) => g.v(p, n, c, 0.02, 0.15 + t * 0.6, 0.55 + 0.45 * t);
function plantMaterial(ctx) {
  return isleMaterial(ctx, 'plant', { side: THREE.DoubleSide }, {
    pars: `attribute vec4 aK, aP, aQ; attribute vec2 aS; varying vec4 vK; varying float vA;`,
    normal: `vec3 objectNormal = normal; vec3 iPos = position; { float c = cos(aQ.x), s = sin(aQ.x); mat2 m = mat2(c, s, -s, c); iPos.xz = m * iPos.xz; objectNormal.xz = m * objectNormal.xz; iPos *= aP.w;
      float gu = iGustAt(aP.xz), ph = aQ.z + iTime * 2.6; vec2 q = aP.xz - iHit.xz; float md = length(q) + 1e-3, b = exp(-pow(md - iHit.w * 15., 2.) * .12) * exp(-iHit.w * 1.5) * smoothstep(60., 20., md);
      iPos.xz += (iWDir * (.10 * iSway + .42 * gu + .05 * sin(ph)) + vec2(sin(ph * 1.7), cos(ph * 1.3)) * .02 + q / md * b * .8) * aS.x * aP.w; iPos += aP.xyz; }`,
    begin: `vec3 transformed = iPos; vK = aK; vK.rgb *= mix(vec3(1.), vec3(.7 + .6 * aQ.y, 1., .75 + .5 * fract(aQ.y * 5.)), .8); vA = aS.y; vK.a *= .8 + .2 * sin(iTime * .8 + aQ.z * 3.);`,
  }, {
    pars: `varying vec4 vK; varying float vA;`,
    map: `diffuseColor.rgb = vK.rgb * mix(.5, 1., vA); gWrap = .5; gTrans = .6; gTransCol = vec3(1.2, 1.1, .7);`,
    normal: `normal = normalize(vNormal);`,
    out: `outgoingLight += (vK.rgb * vK.rgb * 2.2 + vK.rgb * .5) * smoothstep(.04, 1., vK.a) * (iNight * 1.5 + iDusk * .45);`,
  });
}

/* ---------- hanging vines ---------- */
function vineGeo() {
  const g = new PlantGeo(), N = 14, R = mulberry32(88);
  for (let i = 0; i < N; i++) { const t0 = i / N, t1 = (i + 1) / N, c = [0.10, 0.075, 0.045], w = 0.03, n = V(0, 0.2, 1), a = g.v(V(-w, -t0, 0), n, c, t0, 0, 0.6), b = g.v(V(w, -t0, 0), n, c, t0, 0, 0.6), d = g.v(V(0, -t1, 0), n, c, t1, 0, 0.6); g.i.push(a, b, d);
    for (const sd of [-1, 1]) { const y = -t0 - R() * 0.05, s = (0.30 - 0.17 * t0) * (0.7 + R() * 0.6), z = (R() - 0.5) * 0.3, k = 0.75 + R() * 0.5, c2 = [0.075 * k, 0.155 * k, 0.04 * k], nn = V(sd * 0.5, 0.7, 0.5).normalize(), p = [g.v(V(0, y, 0), nn, c2, t0, 0.0, 0.7), g.v(V(sd * s * 0.55, y + 0.0, z + s * 0.3), nn, c2, t0, 0.12, 1), g.v(V(sd * s, y, z), nn, c2, t0, 0.3, 1), g.v(V(sd * s * 0.45, y, z - s * 0.3), nn, c2, t0, 0.3, 0.8)]; g.i.push(p[0], p[1], p[2], p[0], p[2], p[3]); } }
  return g.geo();
}
function vineMaterial(ctx) { // aP = anchor xyz, length. aQ = yaw, tint, phase, width scale. aS.x = leaf droop
  return isleMaterial(ctx, 'vine', { side: THREE.DoubleSide }, {
    pars: `attribute vec4 aK, aP, aQ; attribute vec2 aS; varying vec4 vK;`,
    normal: `vec3 objectNormal = normal; vec3 iPos = position; { float t = aK.w, c = cos(aQ.x), s = sin(aQ.x); mat2 m = mat2(c, s, -s, c); iPos.xz = m * iPos.xz * aQ.w; objectNormal.xz = m * objectNormal.xz; iPos.y = iPos.y * aP.w - aS.x * aQ.w * .8;
      float gu = iGustAt(aP.xz), f = iTime * 1.3 + aQ.z - t * 2.6; iPos.xz += iWDir * t * t * aP.w * (.05 * iSway + .20 * gu) + vec2(sin(f), cos(f * .83)) * t * aP.w * .035; iPos += aP.xyz; }`,
    begin: `vec3 transformed = iPos; vK = aK; vK.rgb *= .75 + .5 * aQ.y; vK.w = aS.y;`,
  }, { pars: `varying vec4 vK;`, map: `diffuseColor.rgb = vK.rgb * vK.w; gWrap = .5; gTrans = .7; gTransCol = vec3(1.3, 1.15, .5);`, normal: `normal = normalize(vNormal);` });
}

/* ---------- instance culling: only what the camera can see goes to the GPU, nothing on screen changes ---------- */
const cPl = new Float32Array(20), cM = new THREE.Matrix4(), cPos = new THREE.Vector3(9e9, 0, 0), cDir = new THREE.Vector3(), cNow = new THREE.Vector3(); let cP0 = 0, cP5 = 0;
function viewMoved(cam) { // true (and planes refreshed) when the view left the slack that seen() allows for
  cam.updateMatrixWorld(); cam.getWorldDirection(cNow); const e = cam.projectionMatrix.elements;
  if (cam.position.distanceToSquared(cPos) < 0.02 && cNow.dot(cDir) > 0.99996 && Math.abs(e[0] - cP0) < 0.004 && Math.abs(e[5] - cP5) < 0.004) return false;
  cPos.copy(cam.position); cDir.copy(cNow); cP0 = e[0]; cP5 = e[5];
  const m = cM.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).elements;
  for (let k = 0; k < 5; k++) { const a = k >> 1, s = k & 1 ? -1 : 1, x = m[3] + s * m[a], y = m[7] + s * m[4 + a], z = m[11] + s * m[8 + a], w = m[15] + s * m[12 + a], l = 1 / Math.hypot(x, y, z); cPl[k * 4] = x * l; cPl[k * 4 + 1] = y * l; cPl[k * 4 + 2] = z * l; cPl[k * 4 + 3] = w * l; } // left, right, bottom, top, near
  return true;
}
function seen(x, y, z, r) { r += 0.2 + 0.013 * (Math.abs(x - cPos.x) + Math.abs(z - cPos.z)); for (let k = 0; k < 20; k += 4) if (cPl[k] * x + cPl[k + 1] * y + cPl[k + 2] * z + cPl[k + 3] < -r) return false; return true; }
function cullable(g, names, ball) { // ball(src arrays, i, out4) = bounding sphere of instance i
  const at = names.map(n => { const a = g.attributes[n]; a.setUsage(THREE.DynamicDrawUsage); return { a, src: a.array.slice() }; }), N = at[0].a.count, B = new Float32Array(N * 4), o = [0, 0, 0, 0]; for (let i = 0; i < N; i++) { ball(at[0].src, i * 4, o); B.set(o, i * 4); }
  return (n, all) => { let head = 0, tail = n; for (let i = 0; i < n; i++) { const q = i * 4, d = (all || seen(B[q], B[q + 1], B[q + 2], B[q + 3]) ? head++ : --tail) * 4; for (const { a, src } of at) { const A = a.array; A[d] = src[q]; A[d + 1] = src[q + 1]; A[d + 2] = src[q + 2]; A[d + 3] = src[q + 3]; } } for (const { a } of at) a.needsUpdate = true; g.instanceCount = head; return head; }; // seen ones first, the rest behind them (tree shadows still use all)
}

/* ---------- module ---------- */
export async function createFlora(ctx) {
  if (BIG) return (await import('./worlds/bigflora.js')).createBigFlora(ctx); // the three big lands grow their own plants
  const pause = () => new Promise(r => setTimeout(r, 0)), group = new THREE.Group(); group.name = 'flora';
  const tw = k => { const v = ctx.tw?.(k); return Number.isFinite(v) ? v : 1; };
  const mesh = (g, m, o = {}) => { const s = new THREE.Mesh(g, m); s.frustumCulled = false; s.matrixAutoUpdate = false; s.receiveShadow = o.recv !== false; s.castShadow = !!o.cast; group.add(s); return s; };
  // grass: three nested wrapped tiles that slide with the camera; blades keep their world place
  const grounds = []; for (const I of ISLANDS) grounds.push(groundMap(I, await take('map' + I.id, () => groundData(I.id))));
  const maps = [...grounds, ...ISLETS.map(isletMap)], fade = { value: 1 }; let cur = 0; await pause();
  const hm = { value: maps[0].tex }, mv = { value: maps[0].vec }, focus = { value: new THREE.Vector3(0, -999, 0) };
  const R = mulberry32(6021), wraps = [];
  //           tile  h    w     hole clump segs blades per tier                   lead (share of tile pushed ahead)
  const LAY = [[20, 0.60, 0.022, 0, 5, 3, [3800, 8500, 17000, 40000], 0.36],
    [58, 0.74, 0.036, 5, 5, 2, [4400, 9000, 15000, 34000], 0.38],
    [132, 0.92, 0.085, 20, 4, 1, [2500, 5000, 8000, 16000], 0.34]];
  for (const [tile, h, w, hole, blades, segs, counts, lead] of LAY) {
    const g = bladeClump(blades, segs); wrapInstances(g, Math.ceil(counts[3] * 1.5 / blades), tile, R);
    const cen = { value: new THREE.Vector2() }, uni = { iHMap: hm, iMap: mv, iFocus: focus, iFade: fade, iCen: cen, iL: { value: new THREE.Vector4(tile, h, w, hole) } };
    const m = mesh(g, grassMaterial(ctx, uni)), a = g.attributes.aI.setUsage(THREE.DynamicDrawUsage); m.userData.noMirror = wraps.length < 2; wraps.push({ m, counts: counts.map(c => c / blades), cen, tile, lead, h, a, src: a.array.slice(), n: 0 });
  }
  { const g = flowerGeo(), tile = 64; wrapInstances(g, 6000, tile, R); const cen = { value: new THREE.Vector2() }, a = g.attributes.aI.setUsage(THREE.DynamicDrawUsage); wraps.push({ h: 0.62, a, src: a.array.slice(), n: 0, m: mesh(g, flowerMaterial(ctx, { iHMap: hm, iMap: mv, iFocus: focus, iFade: fade, iCen: cen, iL: { value: new THREE.Vector4(tile, 0.62, 0.085, 0) } })), counts: [500, 1000, 1600, 3600], cen, tile, lead: 0.36 }); }
  await pause();
  // trees
  const leaf = leafAtlas(await take('leaf', leafData)), treeBase = await take('trees', treeGeos), trees = treeSpots(), tMat = treeMaterial(ctx, leaf), tDepth = depthOf(ctx, tMat, leaf), treeMeshes = [];
  treeBase.forEach((base, k) => { for (const I of ISLANDS) {
    const L = trees.filter(t => t.kind === k && t.isl === I.id), g = new THREE.InstancedBufferGeometry(); for (const n in base.attributes) g.setAttribute(n, base.attributes[n]); g.setIndex(base.index);
    g.setAttribute('aP', inst(L.flatMap(t => [t.x, t.y, t.z, t.s]), 4)); g.setAttribute('aQ', inst(L.flatMap(t => [t.rot, t.tint, t.tint * 40, 0]), 4)); g.instanceCount = L.length;
    const m = mesh(g, tMat, { cast: true }); m.customDepthMaterial = tDepth; m.userData = { isl: I.id, hi: base.index, lo: base.userData.far, lite: base.userData.lite };
    const u = m.userData; u.n = L.length; u.cull = cullable(g, ['aP', 'aQ'], (s, q, o) => { o[0] = s[q]; o[1] = s[q + 1] + 5.5 * s[q + 3]; o[2] = s[q + 2]; o[3] = 8 * s[q + 3] + 1; });
    m.onBeforeShadow = (r, o, c, sc, geo) => { u.keep = geo.index; u.vis = geo.instanceCount; geo.instanceCount = u.n; geo.setIndex(u.lite); }; m.onAfterShadow = (r, o, c, sc, geo) => { geo.setIndex(u.keep); geo.instanceCount = u.vis; }; // shadows are soft: the light twin is enough
    treeMeshes.push(m);
  } });
  await pause();
  // small plants, one set per island; only the near set is drawn
  const pMat = plantMaterial(ctx), vMat = vineMaterial(ctx), sets = ISLANDS.map(() => []);
  const clear = (I, x, z, hTop) => {
    if (Math.hypot(x - I.station.x, z - I.station.z) < 2.6 || Math.hypot(x - I.beacon.x, z - I.beacon.z) < 4 || pathDist(I, x, z) < 1.1) return false;
    if (I.id === 1 && (lakeD(x, z) < 1.12 || riverQ(x, z) < 1.8)) return false;
    for (const t of TARGET_SPOTS[I.id]) if (t.islet < 0 && Math.hypot(x - t.x, z - t.z) < 0.9) return false;
    return hTop < 1 || Math.hypot(x - I.station.x, z - I.station.z) > 10 || !blocksSight(x, z, 0.6, 0, 99); };
  for (const I of ISLANDS) {
    const L = [[], [], []], T = trees.filter(t => t.isl === I.id && t.islet < 0), put = (k, x, z, s) => { if (edgeT(I, x, z) > 0.965 || !clear(I, x, z, s * [0.7, 0.5, 1.2][k])) return; const y = groundY(x, z); L[k].push([x, y - 0.03, z, s, R() * TAU, R(), R() * 40]); };
    for (const t of T) { for (let i = 0; i < 5; i++) { const a = R() * TAU, d = 0.7 + R() * 2.2; put(R() < 0.62 ? 0 : 1, t.x + Math.cos(a) * d, t.z + Math.sin(a) * d, 0.7 + R() * 0.7); } }
    for (const q of RUINS) if (edgeT(I, q.x, q.z) < 1) for (let i = 0; i < 22; i++) { const a = R() * TAU, d = 2 + R() * 4; put(i % 3, q.x + Math.cos(a) * d, q.z + Math.sin(a) * d, 0.7 + R() * 0.6); }
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + R() * 0.4, d = 3.4 + R() * 6; put(2 - (i % 3), I.station.x + Math.cos(a) * d, I.station.z + Math.sin(a) * d, 0.6 + R() * 0.45); }
    if (I.id === 1) for (let i = 0; i < 90; i++) { const a = R() * TAU, d = LAKE.r * (1.13 + R() * 0.16); put(R() < 0.45 ? 2 : R() < 0.7 ? 0 : 1, LAKE.x + Math.cos(a) * d, LAKE.z + Math.sin(a) * d, 0.75 + R() * 0.7); }
    for (let i = 0; i < (I.id ? 150 : 110); i++) { const a = R() * TAU, r = Math.sqrt(R()) * I.R, x = I.c[0] + Math.cos(a) * r, z = I.c[2] + Math.sin(a) * r; if (noise2(x * 0.09 + 3, z * 0.09) < -0.05) continue; put(Math.floor(R() * 3), x, z, 0.7 + R() * 0.7); }
    L.forEach((l, k) => { const g = plantGeos.cache[k].clone(); g.setAttribute('aP', inst(l.flatMap(p => p.slice(0, 4)), 4)); g.setAttribute('aQ', inst(l.flatMap(p => [p[4], p[5], p[6], 0]), 4)); g.instanceCount = l.length; const m = mesh(g, pMat); m.userData.n = m.userData.full = l.length; m.userData.cull = cullable(g, ['aP', 'aQ'], (s, q, o) => { o[0] = s[q]; o[1] = s[q + 1] + 0.7 * s[q + 3]; o[2] = s[q + 2]; o[3] = 2 * s[q + 3] + 0.8; }); sets[I.id].push(m); });
    // vines: rim of this island + its islets
    const VN = [], hang = (x, y, z, a, len) => VN.push([x, y, z, len, Math.PI / 2 - a, R(), R() * 40, 0.8 + R() * 0.9]);
    for (let i = 0, n = I.id ? 260 : 200; i < n; i++) { const a = (i + R()) / n * TAU; if (noise2(Math.cos(a) * 5 + I.id * 9, Math.sin(a) * 5) < -0.25) continue; const r = rimR(I, a) * 0.999, x = I.c[0] + Math.cos(a) * r, z = I.c[2] + Math.sin(a) * r, y = groundY(I.c[0] + Math.cos(a) * r * 0.995, I.c[2] + Math.sin(a) * r * 0.995); if (I.id === 1 && riverQ(x, z) < 2) continue; hang(x + Math.cos(a) * 0.35, y + 0.1, z + Math.sin(a) * 0.35, a, 2 + R() * R() * 8); }
    ISLETS.forEach((S, k) => { if ((S.z < -108 ? 1 : 0) !== I.id) return; const J = { id: k + 3, c: [S.x, S.y, S.z], R: S.r * 1.08 }; for (let i = 0; i < 14; i++) { const a = (i + R()) / 14 * TAU, r = rimR(J, a), x = S.x + Math.cos(a) * r, z = S.z + Math.sin(a) * r; hang(x + Math.cos(a) * 0.12, isletY(k, x, z) + 0.05, z + Math.sin(a) * 0.12, a, 1.2 + R() * R() * 4.5); } });
    const vg = vineGeo(); vg.setAttribute('aP', inst(VN.flatMap(p => p.slice(0, 4)), 4)); vg.setAttribute('aQ', inst(VN.flatMap(p => p.slice(4)), 4)); vg.instanceCount = VN.length; const vm = mesh(vg, vMat); vm.userData.n = vm.userData.full = VN.length; vm.userData.vine = true; vm.userData.cull = cullable(vg, ['aP', 'aQ'], (s, q, o) => { o[0] = s[q]; o[1] = s[q + 1] - s[q + 3] / 2; o[2] = s[q + 2]; o[3] = s[q + 3] * 0.8 + 1; }); sets[I.id].push(vm);
    await pause();
  }
  ctx.scene.add(group);
  let tier = 2, amount = -1; const fwd = new THREE.Vector3();
  let stale = true; const counts = () => { for (const w of wraps) w.n = Math.min(w.a.count, Math.floor(w.counts[tier] * amount)); stale = true; };
  function cullWrap(w, k, M) { // same wrap as iWrap() in the shader; keeps the first n clumps that can show at least one blade
    const { src, tile, n } = w, A = w.a.array, cx = w.cen.value.x, cz = w.cen.value.y, V4 = M.vec, N = M.N, G = M.grow[k], all = tier > 2 && !w.m.userData.noMirror, r = REACH[k] + w.h * 2.3; let c = 0;
    for (let i = 0; i < n; i++) { const q = i * 4, x = src[q] + tile * Math.floor((cx - src[q]) / tile + 0.5), z = src[q + 1] + tile * Math.floor((cz - src[q + 1]) / tile + 0.5);
      if (!all) { const u = Math.floor(((x - V4.x) * V4.z + 0.5) * N), v = Math.floor(((z - V4.y) * V4.z + 0.5) * N); if (u < 0 || v < 0 || u >= N || v >= N) continue; const t = v * N + u; if (!G[t] || !seen(x, V4.w + M.h[t] + w.h, z, r)) continue; }
      const d = c++ * 4; A[d] = src[q]; A[d + 1] = src[q + 1]; A[d + 2] = src[q + 2]; A[d + 3] = src[q + 3]; }
    w.m.geometry.instanceCount = c; w.a.clearUpdateRanges(); if (c) { w.a.addUpdateRange(0, c * 4); w.a.needsUpdate = true; }
  }
  const api = {
    group, trees,
    update(dt) {
      const g = clamp(tw('grass'), 0, 1.5); if (g !== amount) { amount = g; counts(); }
      const cam = ctx.camera.position; let near = 0, best = 1e9;
      for (const I of ISLANDS) { const d = Math.hypot(cam.x - I.c[0], cam.z - I.c[2]) - I.R; if (d < best) { best = d; near = I.id; } }
      let at = near, bestI = 11; ISLETS.forEach((S, k) => { const d = Math.hypot(cam.x - S.x, (cam.y - S.y) * 0.6, cam.z - S.z) - S.r; const h = cur === k + 2 ? 3 : 0; if (d < bestI + h && d < best + h) { bestI = d; at = k + 2; } });
      if (at !== cur) { cur = at; fade.value = 0; stale = true; } fade.value = Math.min(1, fade.value + (dt || 0) * 2.5); if (at > 1) best = 0;
      hm.value = maps[at].tex; mv.value = maps[at].vec;
      ctx.camera.getWorldDirection(fwd); const l = Math.hypot(fwd.x, fwd.z) || 1, k = Math.min(1, l * 1.6);
      for (const w of wraps) { const a = w.tile * w.lead * k / l; w.cen.value.set(cam.x + fwd.x * a, cam.z + fwd.z * a); const on = amount > 0 && best < w.tile * 0.86; if (on && !w.m.visible) stale = true; w.m.visible = on; }
      for (const m of treeMeshes) { const u = m.userData, on = u.isl === near && best < 45, ix = on ? (tier > 0 ? u.hi : u.lo) : tier > 2 ? u.lo : u.lite; if (m.geometry.index !== ix) m.geometry.setIndex(ix); m.castShadow = on && tier >= 1; }
      if (ctx.focus) focus.value.copy(ctx.focus);
      for (const I of ISLANDS) { const d = Math.hypot(cam.x - I.c[0], cam.z - I.c[2]) - I.R; for (const m of sets[I.id]) m.visible = d < (m.userData.vine ? 95 : 40); }
      if (viewMoved(ctx.camera) || stale) { stale = false; const all = tier > 2; // the tier 3 mirror looks elsewhere, so it keeps everything
        wraps.forEach((w, i) => { if (w.m.visible) cullWrap(w, i, maps[at]); }); for (const m of treeMeshes) m.userData.cull(m.userData.n, all); for (const s of sets) for (const m of s) m.userData.cull(m.userData.n, all); }
    },
    setTier(t) {
      tier = t; if (amount >= 0) counts();
      for (const s of sets) for (const m of s) m.userData.n = Math.floor(m.userData.full * [0.5, 0.8, 1, 1][t]); stale = true;
    },
    dispose() { group.traverse(o => { o.geometry?.dispose(); o.material?.dispose?.(); }); leaf.dispose(); tDepth.dispose(); maps.forEach(m => m.tex.dispose()); ctx.scene.remove(group); },
  };
  return api;
}
plantGeos.cache = plantGeos();

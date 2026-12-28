// The plant clump that hides every disc (owner A, slice 4): leaves + flowers, stems, glint = 3 draws.
// All leaf motion lives in the vertex shader. Per frame the CPU only moves uCov / uCovHit / uCovDir (one vec4 per disc each).
import * as THREE from 'three';
import { BIG, DISC_COUNT, AH, DISC_R, DISC_TILT, WORLD, LEVEL, RING_COLORS, mulberry32, clamp, smooth } from './layout.js';
import { LOOK, paintLeaves } from './cover-looks.js';
import { COVER_FX, FX_LEN } from './cover-fx.js';

const TAU = Math.PI * 2, ND = DISC_COUNT, LK = BIG ? 0.85 : 1, NL = Math.round(530 * LK);                       // leaves per disc, flowers included
const NFEW = 90, FEWBIG = 1.7;                                   // leaves per disc in the mirror and shadow passes, and how much larger they are
const N = { mat: Math.round(118 * LK), tufts: 14, skirt: Math.round(104 * LK), stem: Math.round(22 * LK) }, NFLOWER = Math.round(LOOK.flower.n * LK), STAND = WORLD.stand !== false;
const REACH = 1.12 * DISC_R, TOP = 0.66, SLOPE = Math.tan(DISC_TILT);
const V = (x, y, z) => new THREE.Vector3(x, y, z), lerp = (a, b, k) => a + (b - a) * k;
const f3 = (v) => { const s = String(+v.toFixed(4)); return /[.e]/.test(s) ? s : s + '.'; };

/* ================================ leaf pictures ================================ */
// One layer per tile, so far mips never mix neighbours. fill = share of a tile that is leaf.
function leafLayers(size) {
  const cv = paintLeaves(LEVEL, size), h = size >> 1, out = new Uint8Array(h * h * 16), fill = [];
  const src = cv.getContext('2d').getImageData(0, 0, size, size).data;
  for (let t = 0; t < 4; t++) {
    const ox = (t % 2) * h, oy = (t >> 1) * h, m = [0, 0, 0]; let n = 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < h; x++) { const i = ((oy + y) * size + ox + x) * 4; if (src[i + 3] > 200) { m[0] += src[i]; m[1] += src[i + 1]; m[2] += src[i + 2]; n++; } }
    for (let y = 0; y < h; y++) for (let x = 0; x < h; x++) {      // row 0 of a layer = the leaf's root
      const i = ((oy + y) * size + ox + x) * 4, o = (t * h * h + (h - 1 - y) * h + x) * 4, bare = src[i + 3] < 40;
      for (let c = 0; c < 3; c++) out[o + c] = bare ? m[c] / Math.max(1, n) : src[i + c];
      out[o + 3] = bare ? 0 : src[i + 3];
    }
    fill.push(n / (h * h));
  }
  const tex = new THREE.DataArrayTexture(out, h, h, 4);
  tex.colorSpace = THREE.SRGBColorSpace; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter; tex.anisotropy = 4; tex.needsUpdate = true;
  return { tex, fill, res: h };
}

/* ================================ where every leaf sits ================================ */
// Local metres round the disc centre, for the normal disc size. The rosettes (tufts) give the bush its lumps.
function plan(rnd, fill) {
  const L = [], kinds = LOOK.leaves, up = V(0, 1, 0), a = V(0, 0, 0);
  const kind = () => { let r = rnd(); for (const k of kinds) { r -= k.share; if (r <= 0) return k; } return kinds[0]; };
  const high = (r) => 0.10 + 0.30 * Math.sqrt(Math.max(0, 1 - r * r * 0.9));
  const put = (o) => {                                            // o: k kind, p root, d growth way, n face, s size, ao, born, rank, hue
    const { p, d, n } = o; d.normalize(); n.addScaledVector(d, -n.dot(d)); if (n.lengthSq() < 1e-4) n.set(d.y, -d.x, 0.01); n.normalize();
    a.copy(p).addScaledVector(d, o.s * (o.flower ? 0.5 : 0.92)); const r = Math.hypot(a.x, a.z);   // what you see is what you hit: nothing far outside the circle
    const m = o.reach || REACH; if (r > m) { p.x -= a.x / r * (r - m); p.z -= a.z / r * (r - m); }
    if (a.y > TOP - 0.08) p.y -= a.y - TOP + 0.08;
    L.push(o);
  };
  const daisy = (k) => LEVEL === 'fields' && k.tile === 2;
  // 1 floor of the bush: broad leaves lying close over the glass. This layer closes the last gaps.
  const area = Math.PI * REACH * REACH, avg = kinds.reduce((s, k) => s + k.share * fill[k.tile], 0) || 0.4, sm = clamp(Math.sqrt(3.2 * area / (N.mat * avg)), 0.26, 0.56);
  const holes = Array.from({ length: 5 }, () => [Math.sqrt(rnd()) * 0.75, rnd() * TAU, 0.2 + 0.2 * rnd()]).map(([r, t, w]) => [r * Math.cos(t), r * Math.sin(t), w]);
  const open = (x, z) => { let h = 0; for (const [hx, hz, w] of holes) h = Math.max(h, 1 - Math.hypot(x - hx, z - hz) / (w * 1.7)); return clamp(h, 0, 1); };   // 1 = a window that only thick growth closes
  for (let i = 0; i < N.mat; i++) {
    const r = Math.sqrt((i + 0.5) / N.mat) * 0.98, t = i * 2.39996 + rnd() * 0.3, x = r * Math.cos(t), z = r * Math.sin(t), y = t + (rnd() - 0.5) * (r > 0.72 ? 0.9 : 2.4);
    let k = kind(); if (daisy(k)) k = kinds[0];
    const d = V(Math.cos(y), 0.10 + 0.2 * rnd(), Math.sin(y)), s = sm * (0.85 + 0.3 * rnd());
    put({ k, p: V(x * DISC_R - d.x * s * (r > 0.72 ? 0.3 : 0.4), 0.05 + 0.10 * (1 - r * r) + 0.05 * rnd(), z * DISC_R - d.z * s * (r > 0.72 ? 0.3 : 0.4)), d, n: V((rnd() - 0.5) * 0.5, 1, (rnd() - 0.5) * 0.5), s, ao: 0.42, born: 0.52 + 0.2 * (1 - r), rank: 0.12 + 0.72 * open(x, z) + 0.16 * rnd(), hue: rnd() * 0.5 });
  }
  // 2 the dome: rosettes, inner leaves upright, outer ones flat
  const nd = NL - N.mat - N.skirt - N.stem - NFLOWER, tufts = [];
  for (let i = 0; i < N.tufts; i++) {
    const r = i ? 0.80 * Math.sqrt((i + 0.1) / (N.tufts - 1)) : 0.06, t = i * 2.39996 + rnd() * 0.5;
    const x = r * Math.cos(t), z = r * Math.sin(t); tufts.push({ x, z, r, h: high(r) - 0.07 + 0.09 * rnd(), n: V(x * 0.85, 1, z * 0.85).normalize(), hue: rnd(), rank: open(x, z), tw: rnd() * TAU, k: 0 });
  }
  const mean = kinds.reduce((s, k) => s + k.share * (k.size[0] + k.size[1]) / 2, 0), grow = clamp(Math.sqrt(2.6 * area / (nd * avg)) / mean, 0.85, 1.35);
  for (let i = 0; i < nd; i++) {
    const q = tufts[i % N.tufts], j = q.k++, m = Math.ceil(nd / N.tufts), f = (j + 0.5) / m, t = q.tw + j * 2.39996 + rnd() * 0.25, k = kind(), fl = daisy(k);
    const e = lerp(1.15, 0.02, Math.pow(f, 0.75)), side = V(Math.cos(t), 0, Math.sin(t)).addScaledVector(q.n, -(Math.cos(t) * q.n.x + Math.sin(t) * q.n.z)).normalize();
    const d = side.clone().multiplyScalar(Math.cos(e)).addScaledVector(q.n, Math.sin(e)), n = q.n.clone().multiplyScalar(Math.cos(e) + 0.15).addScaledVector(side, -Math.sin(e) * 0.9);
    const s = lerp(k.size[0], k.size[1], rnd()) * grow * lerp(0.72, 1.08, f);
    if (fl) { d.set(Math.cos(t), 0.2, Math.sin(t)); n.copy(q.n).add(V(0, 0.2, 0.35)); }
    put({ k, flower: fl, p: V(q.x * DISC_R + side.x * 0.05, q.h + (fl ? 0.14 : 0.05 * (1 - f)), q.z * DISC_R + side.z * 0.05), d, n, s: fl ? k.size[0] : s, ao: lerp(1, 0.72, f) * lerp(0.86, 1, q.h / 0.4), born: clamp(0.64 + 0.22 * (1 - q.r) + 0.14 * f, 0, 0.98), rank: q.rank * 0.72 + 0.22 * rnd() + 0.08 * f - (q.r > 0.7 ? 0.15 : 0), hue: q.hue * 0.55 + rnd() * 0.45 });
  }
  // 3 the skirt: hangs over the rim
  for (let i = 0; i < N.skirt; i++) {
    const t = (i + rnd() * 0.8) / N.skirt * TAU * 3, row = [0, 1, 0, 2][i % 4], x = Math.cos(t), z = Math.sin(t), k = daisy(kind()) ? kinds[0] : kind(), y = [0.19, 0.06, STAND ? -0.10 : -0.18][row] + (rnd() - 0.5) * 0.06, q = DISC_R * [0.90, 1.0, 0.92][row];
    const s = lerp(k.size[0], k.size[1], rnd()) * grow * 0.95 * clamp(Math.sqrt(0.46 / avg), 1, 1.35), tw = (rnd() - 0.5) * 0.8, d = V(x * 0.42 - z * tw, -(0.62 + row * 0.2), z * 0.42 + x * tw);
    put({ k, p: V(x * q, y, z * q), d, n: V(x * 0.8, 0.75 - row * 0.2, z * 0.8), s, ao: [0.85, 0.62, 0.42][row], born: 0.42 - 0.1 * row + 0.14 * rnd(), rank: 0.42 * rnd() + (row ? 0 : 0.12), hue: rnd(), bend: 0.25, reach: 1.16 * DISC_R });
  }
  // 4 a few along the stems
  for (let i = 0; i < N.stem; i++) {
    const v = rnd(), t = rnd() * TAU, x = Math.cos(t), z = Math.sin(t), k = daisy(kind()) ? kinds[0] : kind(), s = k.size[0] * (0.55 + 0.35 * rnd());
    const p = STAND ? V(x * lerp(0.16, 0.34, v * v), -AH + 0.10 + 0.72 * v, z * lerp(0.16, 0.34, v * v)) : V(x * DISC_R * 0.8, -0.12 - 0.34 * v, z * DISC_R * 0.8);
    put({ k, p, d: V(x, STAND ? 0.35 : -0.9, z), n: V(x * 0.3, 1, z * 0.3), s, ao: 0.4, born: STAND ? 0.05 + 0.25 * v : 0.4 + 0.2 * v, rank: rnd() * 0.8, hue: rnd() });
  }
  // 5 flowers: on top, faces up and toward the player
  const nf = NFLOWER, F = { tile: 3, curl: 0 };
  for (let i = 0; i < nf; i++) {
    const r = 0.88 * Math.sqrt((i + 0.45) / nf), t = i * 2.39996 + 0.9 + rnd() * 0.5, x = r * Math.cos(t), z = r * Math.sin(t), y = rnd() * TAU;
    put({ k: F, flower: true, p: V(x * DISC_R, high(r) + 0.15 + 0.05 * rnd(), z * DISC_R), d: V(Math.cos(y), 0, Math.sin(y)), n: V(x * 0.6 + (rnd() - 0.5) * 0.3, 1, z * 0.6 + 0.45), s: LOOK.flower.size * (1.05 + 0.45 * rnd()), ao: 1, born: 0.88 + 0.12 * rnd(), rank: -1 + rnd() * 0.1, hue: rnd() });
  }
  for (const o of L) o.p.y -= o.p.z * SLOPE;                      // the disc leans toward the player
  L.sort((p, q) => p.rank - q.rank);
  const few = [], rest = [], step = Math.floor(NL * 0.5) / NFEW; let next = 0;   // the first NFEW leaves are an even pick of the ones that always stand: enough for mirror and shadow
  L.forEach((o, i) => { if (few.length < NFEW && i >= next) { few.push(o); next += step; } else rest.push(o); });
  return few.concat(rest);
}

function leafGeo(fill) {
  const g = new THREE.InstancedBufferGeometry(), pos = [], idx = [];
  for (let j = 0; j < 4; j++) for (const u of [-0.5, 0.5]) pos.push(u, j / 3, 0);
  for (let j = 0; j < 3; j++) { const b = j * 2; idx.push(b, b + 1, b + 3, b, b + 3, b + 2); }
  idx.push(0, 1, 7, 0, 7, 6);                                     // flat stand-in for shadow and mirror
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  const n = NL * ND, A = { aP: 4, aD: 4, aN: 4, aR: 4, aT: 4 }; for (const k in A) A[k] = new Float32Array(n * 4);
  for (let d = 0; d < ND; d++) {
    const rnd = mulberry32(0xc07e + d * 7919);
    plan(rnd, fill).forEach((o, k) => { const i = (k * ND + d) * 4;   // disc by disc in turn, so a shorter count thins all four alike
      A.aP.set([o.p.x, o.p.y, o.p.z, o.ao], i); A.aD.set([o.d.x, o.d.y, o.d.z, o.s], i); A.aN.set([o.n.x, o.n.y, o.n.z, (o.flower ? -0.5 : (0.35 + 1.5 * o.k.curl) * (o.bend || 1)) * (0.7 + 0.6 * rnd())], i);
      A.aR.set([rnd(), rnd(), rnd(), rnd()], i); A.aT.set([o.k.tile * ND + d, o.hue, o.flower ? 1 : 0, o.born], i); });
  }
  for (const k in A) g.setAttribute(k, new THREE.InstancedBufferAttribute(A[k], 4));
  g.instanceCount = n; return g;
}

function stemGeo() {     // 5 tendrils a disc, 7 rings of 3
  const P = [], Nn = [], S = [], I = [], NT = 5, NS = 6;
  for (let d = 0; d < ND; d++) { const rnd = mulberry32(0x57e4 + d * 131);
    for (let k = 0; k < NT; k++) {
      const t0 = (k + rnd() * 0.6) / NT * TAU, spin = (k % 2 ? -1 : 1) * (1.6 + 1.6 * rnd()), pts = [], rad = 0.013 + 0.009 * rnd(), r0 = 0.10 + 0.12 * rnd();
      for (let i = 0; i <= NS; i++) { const v = i / NS, t = t0 + spin * (STAND ? v : v * 0.35);
        if (STAND) { const r = lerp(r0, 0.80, Math.pow(smooth(0.25, 1, v), 1.5)), y = lerp(-AH, 0.10, 1 - Math.pow(1 - v, 1.35)); pts.push(V(Math.cos(t) * r, y - Math.sin(t) * r * SLOPE * v, Math.sin(t) * r)); }
        else { const r = lerp(0.35, 0.90, smooth(0, 0.45, v)), y = -0.05 - 0.62 * Math.pow(smooth(0.3, 1, v), 1.2) * (0.6 + 0.4 * rnd()); pts.push(V(Math.cos(t) * r, y, Math.sin(t) * r)); } }
      const T = V(0, 0, 0), X = V(0, 0, 0), Y = V(0, 0, 0), b0 = P.length / 3;
      pts.forEach((p, i) => { T.copy(pts[Math.min(NS, i + 1)]).sub(pts[Math.max(0, i - 1)]).normalize(); X.set(T.z, 0.01, -T.x).cross(T).normalize(); Y.crossVectors(T, X);
        for (let j = 0; j < 3; j++) { const q = j / 3 * TAU; P.push(p.x, p.y, p.z); Nn.push(X.x * Math.cos(q) + Y.x * Math.sin(q), X.y * Math.cos(q) + Y.y * Math.sin(q), X.z * Math.cos(q) + Y.z * Math.sin(q)); S.push(i / NS, rad * lerp(1.15, 0.45, i / NS), d, rnd()); } });
      for (let i = 0; i < NS; i++) for (let j = 0; j < 3; j++) { const a = b0 + i * 3 + j, b = b0 + i * 3 + (j + 1) % 3; I.push(a, b, b + 3, a, b + 3, a + 3); }
    } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aN', new THREE.Float32BufferAttribute(Nn, 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(S, 4)); g.setIndex(I); return g;
}

/* ================================ shaders ================================ */
const LIB = /* glsl */`
uniform vec4 uCov[${ND}], uCovHit[${ND}], uCovDir[${ND}]; uniform float uCovR[${ND}], uCovR0, uCovSway, uCovBig, uCovSeed[${ND}]; uniform vec4 uArrow;
// wind in slow gusts, then the push of an arrow that flies close by. k = how free this part hangs
vec3 covWind(vec3 p, float k, float ph){
  float g = .55 + .45*sin(uTime*.55 + p.x*.35 + p.z*.22), t = uTime;
  vec3 o = vec3(sin(t*1.1 + p.x*1.3 + ph) + .45*sin(t*2.7 + p.z*2.1 + ph*2.), .35*sin(t*1.7 + ph*3.), .7*cos(t*.9 + p.z*1.2 + ph*1.4) + .3*sin(t*3.1 + ph))*(.030*k*g*uCovSway);
  vec2 q = p.xz - uArrow.xz; float l2 = dot(q, q), n = uArrow.w*exp(-l2*.85);
  if (n > .004) { o.xz += q/sqrt(l2 + .05)*n*k*(.13 + .05*sin(t*38. + ph*9.)); o.y += n*k*.035*sin(t*31. + ph*7.); }
  return o;
}
`;
// strong suns are held back a little, or pale leaves burn out to white
const KEY = WORLD.sunCol ? clamp(3.4 / (WORLD.sunCol[0] * 0.21 + WORLD.sunCol[1] * 0.72 + WORLD.sunCol[2] * 0.07), 0.55, 1) : 0.85;
const LEAF_VS = (depth) => /* glsl */`
attribute vec4 aP, aD, aN, aR, aT;
${LIB}
${COVER_FX}
vec3 covRot(vec3 v, vec3 a, float t){ float c = cos(t); return v*c + cross(a, v)*sin(t) + a*dot(a, v)*(1. - c); }
varying vec2 vU; flat varying float vTile; varying vec4 vFx;
${depth ? '' : `uniform vec3 uCA[4], uCB[4], uCT[4], uPet[3]; uniform vec4 uCK[4];
varying vec3 vN, vW, vCol, vTip, vSun, vAmb, vGl, vDome; flat varying vec4 vK, vR; varying vec4 vFog; varying float vAo;`}
void main(){
  int d = int(mod(aT.x + .5, ${ND}.)); float tile = floor(aT.x/${ND}. + .01); vec4 C = uCov[d], H = uCovHit[d];
  float R = uCovR[d], g = smoothstep(aT.w*.78, aT.w*.78 + .22, C.w), k = R/${f3(DISC_R)}, rel = R/uCovR0;   // rel: this disc against the stage's usual one
  if (g <= 0.) { gl_Position = vec4(2., 2., 2., 1.); return; }
  float lift = aP.z*${f3(SLOPE)};   // height above the tilted disc is aP.y + lift: a small glass gets a lower bush
  vec3 rest = C.xyz + vec3(aP.x*k, (aP.y + lift)*min(1., sqrt(rel)) - lift*rel, aP.z*k);
  Leaf L; L.p = mix(C.xyz + vec3(0., ${STAND ? '-.35' : '-.08'}, 0.), rest, 1. - pow(1. - g, 3.));
  L.axis = vec3(0., 1., 0.); L.turn = 0.; L.scale = 1.; L.burn = 0.; L.gone = 0.; L.glow = vec3(0.); L.petal = 0.;
  float loose = 0.;
  if (H.w >= 0.) { loose = smoothstep(0., .35, H.w); coverFx(int(uCovDir[d].w + .5), H.w, fract(aR + uCovSeed[d]*vec4(1., 1.7, 2.3, 3.1)), C.xyz, R, H.xyz, uCovDir[d].xyz, L); }
${depth ? '  if (H.w >= 0.) L.scale *= 1. - smoothstep(.18, .42, H.w);   // leaves in flight throw no shadow litter\n' : ''}  L.p += covWind(rest, 1. - loose, aR.x*6.28);
  float s = aD.w*uCovBig*mix(1., uCovR0/${f3(DISC_R)}, .7)*pow(rel, rel > 1. ? .75 : .5)*g*(1. + .35*sin(g*3.1416)*(1. - g))*L.scale, v = position.y, c = aN.w;
  if (s < .002) { gl_Position = vec4(2., 2., 2., 1.); return; }
  float fl = sin(uTime*(2.1 + 2.*aR.y) + aR.z*40. + rest.x*2.)*.10*uCovSway*(1. - loose);   // each leaf trembles on its own stalk
  vec3 D = aD.xyz, Nn = aN.xyz, S = cross(D, Nn);
  D = normalize(D + S*fl + Nn*fl*.6); S = normalize(cross(D, Nn)); Nn = cross(S, D);
  if (abs(L.turn) > .0001) { vec3 ax = normalize(L.axis + vec3(0., 1e-5, 0.)); D = covRot(D, ax, L.turn); S = covRot(S, ax, L.turn); Nn = covRot(Nn, ax, L.turn); }
  c += L.burn*1.6 + L.gone*1.2 + .001; float a = c*(v - .5*aT.z), sn = sin(a), cs = cos(a);
  float wide = 1. + (sqrt(max(rel, 1.)) - 1.)*(1. - aT.z);   // a big disc: broader leaves, so no holes without giant ones
  vec3 p = L.p + S*(position.x*s*wide) + D*(sn/c*s) - Nn*((1. - cs)/c*s), N = Nn*cs + D*sn;
  vU = vec2(position.x + .5, v); vTile = tile; vFx = vec4(L.burn, L.gone, L.petal, aR.w);
${depth ? '' : /* glsl */`
  int ti = int(tile + .5); vec3 V = normalize(cameraPosition - p);
  // the bush as an egg: how much leaf the sun must cross to get here, and which way is out
  vec3 ab = vec3(R*1.2, .62, R*1.2), q = (p - C.xyz + vec3(0., .08, 0.))/ab, sd = uSunDir/ab; float dd = dot(sd, sd), qd = dot(q, sd), qq = dot(q, q), disc = qd*qd - dd*(qq - 1.);
  float deep = disc > 0. ? max(0., (-qd + sqrt(disc))/dd) : 0., open = mix(exp(-deep*1.55), 1., loose);
  vDome = normalize(mix(normalize(q/ab*vec3(1., .8, 1.) + vec3(0., .12, 0.)), N, loose));
  vN = N; vW = p; vAo = mix(aP.w*mix(.40, 1., smoothstep(-.75, .55, q.y)), 1., loose);
  vSun = uSunCol*sunAt(p)*open*${f3(KEY)}; vAmb = mix(uGndCol, uSkyCol, vDome.y*.5 + .5); vGl = glowAt(p, vDome) + L.glow;
  vCol = mix(uCA[ti], uCB[ti], aT.y); vTip = uCT[ti]; vK = uCK[ti]; vR = aR;
  vec3 pc = uPet[int(min(aR.z*3., 2.))]; vCol = mix(vCol, pc, L.petal); vTip = mix(vTip, pc*1.15, L.petal);
  if (H.w >= 0. && uCovDir[d].w > 2.5 && uCovDir[d].w < 3.5) { float heat = clamp(max(L.glow.r*.7, L.burn*5.), 0., 1.); vec3 ch = vec3(.17, .075, .035);   // scorched before the edge gets here, so pale leaves glow orange and not pink
    vCol = mix(vCol, ch, heat*.88); vTip = mix(vTip, ch*1.5, heat*.88); vK.w *= 1. - heat; vK.x *= 1. - heat; vSun *= 1. - .5*heat; }
  vFog = vec4(atmFogTint(p, cameraPosition), atmFogAmt(p, cameraPosition));`}
  gl_Position = projectionMatrix*viewMatrix*vec4(p, 1.);
}`;
const CUT = /* glsl */`
uniform mediump sampler2DArray uLeaf; uniform float uRes, uSoft;
varying vec2 vU; flat varying float vTile; varying vec4 vFx;
float cH(vec2 p){ return fract(sin(dot(p, vec2(12.99, 78.23)))*43758.55); }
float cN(vec2 p){ vec2 i = floor(p), f = p - i; f = f*f*(3. - 2.*f); return mix(mix(cH(i), cH(i + vec2(1., 0.)), f.x), mix(cH(i + vec2(0., 1.)), cH(i + 1.), f.x), f.y); }
// far mips thin a leaf out: the alpha is lifted with the mip level, then cut to a one pixel edge
float covCut(float a, vec2 u){ vec2 dx = dFdx(u)*uRes, dy = dFdy(u)*uRes; float lod = max(0., .5*log2(max(dot(dx, dx), dot(dy, dy)))); a *= 1. + lod*.22;
  if (vFx.z > .01) { vec2 q = (u - vec2(.5, .48))*vec2(1.25, 1.); a = mix(a, smoothstep(.50, .44, length(q)*(1. + .25*q.y)), smoothstep(.2, .7, vFx.z)); }   // leaf -> petal
  return (a - .45)/max(fwidth(a), .02) + .5; }
`;
const LEAF_FS = /* glsl */`
${CUT}
uniform vec3 uAsh, uEmber, uDust; uniform float uEdge;
varying vec3 vN, vW, vCol, vTip, vSun, vAmb, vGl, vDome; flat varying vec4 vK, vR; varying vec4 vFog; varying float vAo;
void main(){
  vec4 t = texture(uLeaf, vec3(vU, vTile)); float a = covCut(t.a, vU); if (a < (uSoft > .5 ? .06 : .5)) discard;
  float burn = vFx.x, gone = vFx.y, hot = 0., flo = step(2.5, vTile), w = vU.x - .5;
  vec3 V = normalize(cameraPosition - vW), N = normalize(vN);
  // folded along the midrib, then bent toward the round of the bush: soft big shapes, crisp small ones
  vec3 X = cross(N, normalize(dFdx(vW)*dFdy(vU.x) - dFdy(vW)*dFdx(vU.x) + 1e-6)); X = normalize(X + 1e-5);
  N = normalize(N + X*clamp(w*5., -1., 1.)*.38*(1. - flo));
  vec3 al = t.rgb*1.25*mix(vCol, vTip, flo > .5 ? smoothstep(.10, .46, length(vU - .5)) : clamp(smoothstep(.45, 1.05, vU.y)*.55 + smoothstep(.62, .95, t.r)*.22, 0., 1.));
  if (burn > 0. || gone > 0.) {
    float n = cN(vU*7. + vR.xy*31.)*.6 + cN(vU*19. + vR.zw*17.)*.4, e = min(1., 2.2*length(vU - vec2(.5, .35))); n = clamp(mix(n, 1. - e, .35), 0., 1.);
    float b = burn*1.35 - n*.9; if (burn*.95 - n > .52 || (gone - .45)*2. > n) discard;             // eaten from the edge
    al = mix(al, uAsh*(.35 + .9*smoothstep(.2, .5, b)), smoothstep(-.12, .08, b)); hot = smoothstep(-.10, .03, b)*smoothstep(.30, .05, b)*smoothstep(1.02, .75, burn);
    al = mix(al, uDust*(.7 + .4*t.r), smoothstep(.0, .42, gone));
  }
  vec3 G = normalize(mix(N, vDome, .45)); if (dot(N, V) < 0.) N = -N;
  float nl = dot(G, uSunDir), back = max(dot(-V, uSunDir), 0.), nv = max(dot(N, V), 0.), up = smoothstep(.0, .55, vU.y), ao = vAo*mix(.36, 1., max(up, flo)); ao = mix(.13, 1., ao*mix(ao, 1., .45));
  vec3 sun = vSun*mix(.40, 1., max(up, flo))*mix(.55, 1., vAo);
  vec3 c = al*sun*clamp(nl*.75 + .25, 0., 1.)*.62;                                                       // wrap
  c += al*mix(vec3(1.), vCol/max(max(vCol.r, max(vCol.g, vCol.b)), .05), .35)*sun*vK.y*(.12 + .34*max(-dot(N, uSunDir), 0.) + .5*back*back)*mix(.45, 1.15, t.r)*(1. - burn)*.8;   // light through the leaf
  c += al*vAmb*ao*1.25 + al*vGl;
  float rim = pow(1. - max(dot(vDome, V), 0.), 2.5), fr = pow(1. - nv, 4.);
  c += (al*.6 + .10)*(vSun*(.10 + .5*back) + uSkyCol*.5)*rim*ao*mix(.35, 1., up);
  vec3 R = normalize(V + uSunDir); c += (vSun*pow(max(dot(N, R), 0.), mix(12., 60., vK.x))*.55 + skyCol(reflect(-V, N))*(.04 + .5*fr)*ao)*vK.x*(1. - burn);
  c += al*vK.w*(.35 + .65*t.r)*(1. - gone)*(1. - burn);                                                  // glowing flowers
  c += vTip*uEdge*smoothstep(.80, .97, t.r)*(1. - flo)*(1. - burn)*(1. - gone)*mix(.12, .8, vU.y*vU.y)*(.5 + .25*sin(uTime*1.6 + vR.x*6.28));
  c += uEmber*vec3(1., .72, .5)*hot*(3.2 + 1.6*sin(uTime*23. + vR.x*50. + vU.y*9.));
  gl_FragColor = vec4(mix(c, vFog.rgb, vFog.a), uSoft > .5 ? clamp(a, 0., 1.) : 1.);
}`;
const STEM_VS = /* glsl */`attribute vec3 aN; attribute vec4 aS; ${LIB}
varying vec3 vN, vW, vSun; varying float vHot, vS;
void main(){ int d = int(aS.z + .5); vec4 C = uCov[d]; float t = uCovHit[d].w, k = uCovR[d]/${f3(DISC_R)}, s = aS.x, fx = uCovDir[d].w;
  float len = smoothstep(0., .6, C.w)*1.1, die = t >= 0. ? 1.15 - t*1.35 : 2.; vHot = t >= 0. && fx > 2.5 && fx < 3.5 ? smoothstep(.28, .0, abs(die - s - .1)) : 0.; vS = s;
  float r = aS.y*smoothstep(0., .12, min(len, die) - s);
  vec3 c = C.xyz + position*vec3(k, 1., k); ${STAND ? `c.y += position.z*${f3(SLOPE)}*s*(1. - uCovR[d]/uCovR0); c.y = max(c.y, .01);` : ''} c += covWind(c, s*s*.8, aS.w*6.28)*step(t, 0.);
  vN = aN; vW = c + aN*r; vSun = uSunCol*sunAt(vW)*mix(.35, .8, abs(s - .5)); gl_Position = r < .0004 ? vec4(2., 2., 2., 1.) : projectionMatrix*viewMatrix*vec4(vW, 1.); }`;
const STEM_FS = /* glsl */`uniform vec3 uStem, uEmber; varying vec3 vN, vW, vSun; varying float vHot, vS;
void main(){ vec3 N = normalize(vN), V = normalize(cameraPosition - vW); float fr = pow(1. - max(dot(N, V), 0.), 2.5);
  vec3 c = uStem*(vSun*clamp(dot(N, uSunDir)*.8 + .2, 0., 1.)*.7 + mix(uGndCol, uSkyCol, N.y*.5 + .5)*mix(1.1, .45, vS) + glowAt(vW, N)) + (uStem + .05)*(vSun*.25 + uSkyCol*.4)*fr;
  gl_FragColor = vec4(applyFog(c, vW, cameraPosition) + uEmber*vHot*5., 1.); }`;
// Worlds whose ground works out its light by formula read no shadow map: there the bush lays one soft spot down itself, in the glint's draw.
const SPOT = { fields: [0.12, 0.42], lake: [0.02, 0.50], desert: [0.02, 0.50], autumn: [0.03, 0.40] }[LEVEL];
// The glint shows where a ring is: its place on the disc is true, so a patient eye learns where the middle lies.
const GL_VS = /* glsl */`uniform vec4 uCov[${ND}], uCovHit[${ND}]; uniform float uCovR[${ND}], uGk[${ND}], uClock; uniform vec3 uRing[5]; attribute float aI; varying vec2 vU; varying vec3 vC; varying float vSh; uniform vec3 uSunDir;
float gH(float n){ return fract(sin(n*127.1 + 3.7)*43758.55); }
void main(){ int d = int(mod(aI, ${ND}.) + .5); vU = position.xy; vSh = 0.;${SPOT ? `
  if (aI > ${2 * ND - 1}.5) { vec4 C = uCov[d]; float h = uCovHit[d].w; vSh = ${f3(SPOT[1])}*smoothstep(.3, .9, C.w)*(h < 0. ? 1. : 1. - smoothstep(.05, .6, h)); vC = vec3(0.); vec2 s = uSunDir.xz/uSunDir.y, f = normalize(uSunDir.xz);
    vec2 q = C.xz - s*(C.y + .1) + (vec2(f.y, -f.x)*vU.x*1.45 + f*vU.y*(1.35 + .28*length(s)))*uCovR[d]; gl_Position = vSh < .003 ? vec4(2., 2., 2., 1.) : projectionMatrix*viewMatrix*vec4(q.x, ${f3(SPOT[0])}, q.y, 1.); return; }` : ''}
  float lane = floor(aI/${ND}. + .01), t = uClock/2.4 + float(d)*.37 + lane*.5, sl = floor(t), f = fract(t), id = sl*7.13 + aI*31.7 + 5.;
  float r = sqrt(gH(id))*.92, a = gH(id + 1.3)*6.2832, on = smoothstep(.0, .10, f)*smoothstep(.42, .14, f), amt = on*uGk[d];
  float R = uCovR[d]; vec3 p = uCov[d].xyz + vec3(cos(a)*r*R, .06, sin(a)*r*R); p.y -= sin(a)*r*R*${f3(SLOPE)}; vec3 to = cameraPosition - p; float l = length(to); p += to/l*min(.75, l*.4);   // in front of the leaves, on the same line of sight
  vec3 X = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), Y = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]); float w = max(.17, l*.0115)*(.7 + .5*on);
  vC = uRing[int(min((1. - r)*5., 4.))]*amt; gl_Position = amt < .003 ? vec4(2., 2., 2., 1.) : projectionMatrix*viewMatrix*vec4(p + (X*vU.x + Y*vU.y)*w, 1.); }`;
const GL_FS = /* glsl */`varying vec2 vU; varying vec3 vC; varying float vSh;
void main(){ float r = length(vU); if (vSh > 0.) { gl_FragColor = vec4(0., 0., 0., vSh*smoothstep(1., .35, r + .06*sin(atan(vU.y, vU.x)*9.))); return; }
  float e = max(0., 1. - r); vec2 q = abs(vU); float ray = exp(-min(q.x, q.y)*22.)*e*e, core = exp(-r*r*46.); gl_FragColor = vec4(vC*(core*2.6 + ray*1.1 + e*e*e*.35) + core*dot(vC, vec3(.33))*1.2, 0.); }`;

/* ================================ module ================================ */
export function createCover(ctx) {
  const { scene, bus, U } = ctx, A = ctx.api.atmos, lin = (h) => { const c = new THREE.Color(h); return V(c.r, c.g, c.b); };
  const { tex, fill, res } = leafLayers(512), v4 = (y) => Array.from({ length: ND }, () => new THREE.Vector4(0, y, 0, 0));
  const uCov = { value: v4(AH) }, uCovHit = { value: v4(-1) }, uCovDir = { value: v4(0) }, seeds = { value: Array(ND).fill(0) }, gk = { value: Array(ND).fill(0) }, clock = { value: 0 };
  for (const h of uCovHit.value) h.w = -1;
  const own = { uCov, uCovHit, uCovDir, uCovSeed: seeds, uCovR: { value: Array(ND).fill(DISC_R) }, uCovR0: { value: DISC_R }, uCovSway: { value: 1 }, uCovBig: { value: 1 }, uArrow: U.uArrow, uTime: U.uTime };
  const K = [0, 1, 2].map((t) => LOOK.leaves.find((l) => l.tile === t) || LOOK.leaves[0]), F = LOOK.flower;
  const cut = { uLeaf: { value: tex }, uRes: { value: res }, uSoft: { value: 0 } };
  const uni = { ...A.atmosUniforms(ctx), ...own, ...cut, uAsh: { value: lin(LOOK.ash) }, uEmber: { value: lin(LOOK.ember) }, uDust: { value: lin(LOOK.dust) }, uEdge: { value: LOOK.glowEdge || 0 },
    uCA: { value: [...K.map((k) => lin(k.a)), lin(F.col)] }, uCB: { value: [...K.map((k) => lin(k.b)), lin(F.col)] }, uCT: { value: [...K.map((k) => lin(k.tip)), lin(F.col2)] }, uPet: { value: LOOK.petal.map(lin) },
    uCK: { value: [...K.map((k) => new THREE.Vector4(k.gloss, k.thru, k.curl, 0)), new THREE.Vector4(0.15, 0.6, 0, F.glow)] } };
  const mat = (name, vs, fs, u, o = {}) => new THREE.ShaderMaterial({ name, uniforms: u, vertexShader: A.ATMOS_GLSL + vs, fragmentShader: A.ATMOS_GLSL + fs, ...o });
  const G = new THREE.Group(); G.name = 'cover'; scene.add(G);
  const put = (g, m, o) => { const q = new THREE.Mesh(g, m); q.frustumCulled = false; q.matrixAutoUpdate = false; Object.assign(q, o); G.add(q); return q; };

  const leaves = put(leafGeo(fill), mat('cover-leaves', LEAF_VS(false), LEAF_FS, uni, { side: THREE.DoubleSide }), { name: 'cover-leaves', castShadow: true });
  leaves.customDepthMaterial = new THREE.ShaderMaterial({ name: 'cover-depth', uniforms: { ...own, ...cut }, side: THREE.DoubleSide,
    vertexShader: 'uniform float uTime;\n' + LEAF_VS(true), fragmentShader: CUT + 'void main(){ if (covCut(texture(uLeaf, vec3(vU, vTile)).a, vU) < .5 || vFx.x > .8 || vFx.y > .6) discard; gl_FragColor = vec4(1.); }' });
  A.passRanges(leaves, { main: [0, 18], mirror: [18, 6], shadow: [18, 6] });
  { const g = leaves.geometry, before = leaves.onBeforeRender, sBefore = leaves.onBeforeShadow, sAfter = leaves.onAfterShadow; let n = 0, big = 1;
    const few = () => { n = g.instanceCount; big = own.uCovBig.value; g.instanceCount = Math.min(n, NFEW * ND); own.uCovBig.value = big * FEWBIG; }, all = () => { g.instanceCount = n; own.uCovBig.value = big; };
    leaves.onBeforeRender = (r, sc, cam, ...a) => { before(r, sc, cam, ...a); if (cam.layers.mask === 2) few(); };
    leaves.onAfterRender = (r, sc, cam) => { if (cam.layers.mask === 2) all(); };
    leaves.onBeforeShadow = () => { sBefore(); few(); }; leaves.onAfterShadow = () => { sAfter(); all(); }; } leaves.layers.enable(1);
  const stems = put(stemGeo(), mat('cover-stems', STEM_VS, STEM_FS, { ...A.atmosUniforms(ctx), ...own, uStem: { value: lin(LOOK.stem) }, uEmber: uni.uEmber }), { name: 'cover-stems' });

  const gg = new THREE.BufferGeometry(), gp = [], ga = [], gi = []; for (let i = SPOT ? -ND : 0; i < 2 * ND; i++) { for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { gp.push(x, y, 0); ga.push(i < 0 ? 3 * ND + i : i); } const b = gp.length / 3 - 4; gi.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  gg.setAttribute('position', new THREE.Float32BufferAttribute(gp, 3)); gg.setAttribute('aI', new THREE.Float32BufferAttribute(ga, 1)); gg.setIndex(gi);
  const glint = put(gg, new THREE.ShaderMaterial({ name: 'cover-glint', uniforms: { ...own, uSunDir: U.uSunDir, uGk: gk, uClock: clock, uRing: { value: RING_COLORS.map(lin) } }, vertexShader: GL_VS, fragmentShader: GL_FS,
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }), { name: 'cover-glint', renderOrder: 9 });

  /* one record per disc. phase: none | grow | stand | break | leave (old plants pull back before a new yard) */
  const S = Array.from({ length: ND }, () => ({ phase: 'none', t: 0, amt: 0, from: 0 })), P = V(0, 0, 0);
  let fast = 1, dur = 2.2;
  const has = (i) => !!(ctx.stage?.discs?.[i]?.cover && (ctx.stage.cover ?? 1) > 0.01);
  const follow = (i) => { const q = ctx.stage?.discs?.[i]; if (!q) return; const c = uCov.value[i]; ctx.api.glass?.discPos?.(i, P); const y = Math.abs(P.y - AH) < 0.3 ? P.y : AH; c.x = q.x; c.y = y; c.z = q.z; };
  function begin(i) { const s = S[i]; own.uCovR.value[i] = ctx.stage?.discs?.[i]?.r ?? (ctx.stage?.R || DISC_R); uCovHit.value[i].w = -1; uCov.value[i].w = 0; s.t = 0; s.amt = 0; s.phase = has(i) ? 'grow' : 'none'; if (has(i)) follow(i); }
  function density() {
    const c = clamp(ctx.stage?.cover ?? 0, 0, 1.2), n = Math.ceil(NL * clamp(c < 0.5 ? 1.04 * c : 0.52 + 0.625 * (c - 0.5) + 2.4 * Math.max(0, c - 0.82), 0, 1));
    leaves.geometry.instanceCount = n * ND; own.uCovBig.value = 1 + Math.min(0.26, 3.2 * Math.max(0, c - 0.84));
  }
  bus.on('stage', () => { dur = clamp(ctx.tw('regrow') ?? 2.2, 0.3, 6); fast = 1; own.uCovR0.value = ctx.stage?.R || DISC_R;
    S.forEach((s, i) => { if (s.phase === 'stand' || s.phase === 'grow') { s.phase = 'leave'; s.from = uCov.value[i].w; s.t = 0; } else begin(i); }); if (!S.some((s) => s.phase === 'leave')) density(); });
  bus.on('ready', () => { fast = 5; });
  bus.on('cover', (e) => { const i = e.disc, s = S[i]; if (!s || s.phase === 'none' || s.phase === 'break') return;
    if (s.phase === 'leave') begin(i); follow(i); uCov.value[i].w = 1; s.phase = 'break'; s.t = 0; s.from = s.amt || 1;
    const fx = clamp(e.fx | 0, 1, 4); uCovHit.value[i].set(e.pos.x, e.pos.y, e.pos.z, 0); uCovDir.value[i].set(e.dir.x, e.dir.y, e.dir.z, fx); seeds.value[i] = ((e.seed ?? 1) * 0.6180339 + i * 0.37) % 1; });

  function update(dt) {
    let any = false, leaving = false; clock.value += dt; const wind = ctx.tw('wind') ?? 1, gl = (ctx.tw('glint') ?? 1);
    own.uCovSway.value = (0.35 + 0.9 * (LOOK.sway ?? 0.5)) * wind * (ctx.reduced ? 0.3 : 1);
    for (let i = 0; i < ND; i++) { const s = S[i], c = uCov.value[i]; let g = 0;
      if (s.phase === 'stand' && !has(i)) { s.phase = 'leave'; s.from = 1; s.t = 0; }          // taken away without a break
      if (s.phase === 'leave') { s.t += dt; c.w = s.from * (1 - s.t / 0.3); s.amt = Math.min(s.amt, Math.max(0, c.w)); if (s.t >= 0.3) begin(i); else leaving = true; }
      if (s.phase === 'grow') { s.t += dt * fast; c.w = clamp(s.t / dur, 0, 1); s.amt = smooth(0.5, 0.95, c.w); follow(i); if (c.w >= 1) s.phase = 'stand'; }
      if (s.phase === 'stand') { follow(i); s.amt = 1; g = gl * clamp(ctx.api.world?.discLit?.(i) ?? 1, 0, 1); }
      if (s.phase === 'break') { s.t += dt; uCovHit.value[i].w = s.t; s.amt = s.from * (1 - smooth(0, 0.5, s.t)); if (s.t > Math.max(0.9, FX_LEN[uCovDir.value[i].w] || 2)) { s.phase = 'none'; s.amt = 0; c.w = 0; uCovHit.value[i].w = -1; } }
      if (s.phase !== 'none') any = true; gk.value[i] = g * 2.2;
    }
    if (!leaving) density();
    leaves.visible = stems.visible = any; glint.visible = any && (!!SPOT || gk.value.some((k) => k > 0));
  }
  function setTier(t) { leaves.castShadow = t > 0; const soft = t >= 2; cut.uSoft.value = soft ? 1 : 0; leaves.material.alphaToCoverage = soft; }   // tier 2+ draws into an MSAA target
  setTier(ctx.tier ?? 2); update(0);
  return { update, setTier, amount: (i) => S[i]?.amt ?? 0, meshes: { leaves, stems, glint }, poseless: true };
}

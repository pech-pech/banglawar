// Skyward: hooded archer, bending recurve bow, verlet cape + scarf, arrows. Owner: maker A.
// Conventions: yaw / pitch in radians, world yaw (0 faces -Z, PI faces +Z), forward = (-sin yaw cos p, sin p, -cos yaw cos p).
// Shared craft helpers (Geo, loft, sweep, craftMaterial) are exported for targets.js.
import * as THREE from '../vendor/three.module.js';
import { atmos } from './atmos.js';
import { ISLANDS, groundY, clamp, lerp, smooth, mulberry32, TAU } from './layout.js';
import { weaponGeometry, weaponMaterial, makeWeapon, makeCrossbow } from './weapons.js'; // used only inside createArcher (the two files import each other)

/* ------------------------------------------------------------------ geometry kit */
const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const lin = hex => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
export const mixc = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const cr = (a, b, c, d, t) => 0.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);

// aMat = roughness, metalness, glow (0..1 plain glow, 2 = rune strip, 3 = fibre translucency), along coordinate
export class Geo {
  constructor() { this.p = []; this.c = []; this.m = []; this.si = []; this.sw = []; this.i = []; this.mid = []; this.lo = []; } // mid, lo: lighter index lists over the same vertices (low tiers, shadow pass)
  grid(base, rows, seg, rs, ss, flip, out) { // every rs-th ring, every ss-th column; first and last ring always stay
    const R = [], S = []; for (let r = 0; r < rows - 1; r += rs) R.push(r); R.push(rows - 1); for (let s = 0; s < seg; s += ss) S.push(s);
    for (let r = 0; r + 1 < R.length; r++) for (let k = 0; k < S.length; k++) { const n = S[(k + 1) % S.length], a = base + R[r] * seg + S[k], b = base + R[r] * seg + n, c = base + R[r + 1] * seg + S[k], d = base + R[r + 1] * seg + n; if (flip) out.push(a, b, c, b, d, c); else out.push(a, c, b, b, c, d); }
  }
  both(from) { for (let k = from; k < this.i.length; k++) { this.mid.push(this.i[k]); this.lo.push(this.i[k]); } }
  get n() { return this.p.length / 3; }
  v(x, y, z, c, m, w) {
    this.p.push(x, y, z); this.c.push(c[0], c[1], c[2]); this.m.push(m[0], m[1], m[2], m[3] || 0);
    if (w) { this.si.push(w[0], w[2] || 0, 0, 0); this.sw.push(w[1], w[3] || 0, 0, 0); } else { this.si.push(0, 0, 0, 0); this.sw.push(1, 0, 0, 0); }
    return this.n - 1;
  }
  build(skin, facet) {
    let g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute('aMat', new THREE.Float32BufferAttribute(this.m, 4));
    if (skin) { g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(this.sw, 4)); }
    g.setIndex(this.i);
    if (facet) g = g.toNonIndexed();
    g.computeVertexNormals();
    const N = g.attributes.normal; for (let i = 0; i < N.count; i++) if (!(Math.hypot(N.getX(i), N.getY(i), N.getZ(i)) > 0.5)) N.setXYZ(i, 0, 0.6, 0.8); // two-sided strips and poles
    return g;
  }
}
const fn = f => (typeof f === 'function' ? f : () => f);
// Rings in planes across Y. keys: [y, cx, cz, rx, rz]. col/mat/w: value or fn(y, ang, u, x, z). mx = optional matrix after shaping.
const _p = V(0, 0, 0);
export function loft(g, keys, o) {
  const seg = o.seg || 14, sub = o.sub || 3, e = 2 / (o.exp || 2), col = fn(o.col), mat = fn(o.mat), w = o.w === undefined ? null : fn(o.w), rings = (keys.length - 1) * sub + 1, base = g.n;
  for (let r = 0; r < rings; r++) {
    const k = Math.min(keys.length - 2, Math.floor(r / sub)), t = r / sub - k, a = keys[Math.max(0, k - 1)], b = keys[k], c = keys[k + 1], d = keys[Math.min(keys.length - 1, k + 2)];
    const q = o.linear ? j => lerp(b[j], c[j], t) : j => cr(a[j], b[j], c[j], d[j], t);
    const y = q(0), cx = q(1), cz = q(2), rx = Math.max(0, q(3)), rz = Math.max(0, q(4)), u = r / (rings - 1);
    for (let s = 0; s < seg; s++) {
      const an = s / seg * TAU, ca = Math.cos(an), sa = Math.sin(an);
      const m = o.mod ? o.mod(u, an, y) : 1;
      let x = cx + Math.sign(ca) * Math.pow(Math.abs(ca), e) * rx * m, z = cz + Math.sign(sa) * Math.pow(Math.abs(sa), e) * rz * m, yy = y + (o.dy ? o.dy(u, an) : 0);
      const C = col(y, an, u, x, z), M = mat(y, an, u, x, z), W = w && w(y, an, u, x, z);
      if (o.mx) { _p.set(x, yy, z).applyMatrix4(o.mx); x = _p.x; yy = _p.y; z = _p.z; }
      g.v(x, yy, z, C, M, W);
    }
  }
  const flip = (keys[keys.length - 1][0] < keys[0][0]) !== !!o.flip;
  for (let r = 0; r < rings - 1; r++) for (let s = 0; s < seg; s++) {
    const a = base + r * seg + s, b = base + r * seg + (s + 1) % seg, c = a + seg, d = b + seg;
    if (flip) g.i.push(a, b, c, b, d, c); else g.i.push(a, c, b, b, c, d);
  }
  g.grid(base, rings, seg, 1, seg >= 14 && !o.keep ? 2 : 1, flip, g.mid); g.grid(base, rings, seg, rings > 6 ? 2 : 1, seg >= 8 ? 2 : 1, flip, g.lo);
}
// Tube along any point list (Vector3[]), rad fn(u) -> [rx, rz], x axis kept near `side`.
export function sweep(g, pts, rad, o) {
  const seg = o.seg || 8, col = fn(o.col), mat = fn(o.mat), w = o.w === undefined ? null : fn(o.w), e = 2 / (o.exp || 2), base = g.n, T = V(0, 0, 0), X = V(0, 0, 0), Z = V(0, 0, 0), side = o.side || V(1, 0, 0);
  pts.forEach((p, i) => {
    T.copy(pts[Math.min(pts.length - 1, i + 1)]).sub(pts[Math.max(0, i - 1)]).normalize();
    Z.crossVectors(side, T).normalize(); X.crossVectors(T, Z).normalize();
    const u = i / (pts.length - 1), [rx, rz] = rad(u);
    for (let s = 0; s < seg; s++) {
      const an = s / seg * TAU, ca = Math.cos(an), sa = Math.sin(an), m = o.mod ? o.mod(u, an) : 1;
      const a = Math.sign(ca) * Math.pow(Math.abs(ca), e) * rx * m, b = Math.sign(sa) * Math.pow(Math.abs(sa), e) * rz * m;
      g.v(p.x + X.x * a + Z.x * b, p.y + X.y * a + Z.y * b, p.z + X.z * a + Z.z * b, col(u, an, u), mat(u, an, u), w && w(u, an));
    }
  });
  for (let r = 0; r < pts.length - 1; r++) for (let s = 0; s < seg; s++) {
    const a = base + r * seg + s, b = base + r * seg + (s + 1) % seg, c = a + seg, d = b + seg; g.i.push(a, b, c, b, d, c);
  }
  g.grid(base, pts.length, seg, 1, 1, true, g.mid); g.grid(base, pts.length, seg, pts.length > 6 ? 2 : 1, seg >= 6 ? 2 : 1, true, g.lo); const capAt = g.i.length;
  for (const [r, f] of [[0, 1], [pts.length - 1, 0]]) { // flat caps
    const p = pts[r], c = g.v(p.x, p.y, p.z, col(r ? 1 : 0, 0, r ? 1 : 0), mat(r ? 1 : 0, 0, r ? 1 : 0), w && w(r ? 1 : 0, 0));
    for (let s = 0; s < seg; s++) { const a = base + r * seg + s, b = base + r * seg + (s + 1) % seg; if (f) g.i.push(c, b, a); else g.i.push(c, a, b); }
  }
  for (let k = capAt; k < g.i.length; k++) g.mid.push(g.i[k]);
}
export function ball(g, c, r, o) {
  const k = []; const n = o.rings || 7; for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + i / n * Math.PI; k.push([c[1] + Math.sin(a) * r[1], c[0], c[2], Math.cos(a) * r[0], Math.cos(a) * r[2]]); }
  loft(g, k, { sub: 1, linear: true, seg: 10, ...o });
}
// Rune strip: ribbon through pts, half width vector dir. red channel of colour carries the across coordinate.
export function runeStrip(g, pts, half, w, s0 = 0, s1 = 1, both = false) {
  const b = g.n, from = g.i.length;
  pts.forEach((p, i) => { const u = i / (pts.length - 1), s = lerp(s0, s1, u), W = w && w(u);
    g.v(p.x - half.x, p.y - half.y, p.z - half.z, [0, 0, 0], [0.4, 0, 2, s], W); g.v(p.x + half.x, p.y + half.y, p.z + half.z, [1, 0, 0], [0.4, 0, 2, s], W); });
  for (let i = 0; i < pts.length - 1; i++) { const a = b + i * 2; g.i.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); if (both) g.i.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  for (let k = from; k < g.i.length; k++) g.mid.push(g.i[k]);
}

/* ------------------------------------------------------------------ material kit */
const NOISE = /* glsl */`
float skH(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
float skN(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
 return mix(mix(mix(skH(i),skH(i+vec3(1,0,0)),f.x),mix(skH(i+vec3(0,1,0)),skH(i+vec3(1,1,0)),f.x),f.y),
            mix(mix(skH(i+vec3(0,0,1)),skH(i+vec3(1,0,1)),f.x),mix(skH(i+vec3(0,1,1)),skH(i+vec3(1,1,1)),f.x),f.y),f.z); }
float skSeg(vec2 p, vec2 a, vec2 b){ vec2 q=p-a,d=b-a; return length(q-d*clamp(dot(q,d)/max(dot(d,d),1e-4),0.,1.)); }
float skRune(float s, float v){ float id=floor(s); vec2 p=vec2(fract(s),v); float d=9.;
 vec2 last=vec2(.5,.12);
 for(int i=0;i<4;i++){ float h=skH(vec3(id,float(i),7.)); vec2 n=vec2(.2+.3*floor(h*2.99), i==3?.88:.12+.38*floor(fract(h*7.3)*2.99)); d=min(d,skSeg(p,last,n)); last=n; }
 float aa=max(fwidth(v),.015); return 1.-smoothstep(.055,.055+aa*1.5,d); }`;
/* opts: key, uniforms, vPars, vBegin (may change vec3 transformed), fPars, fColor (diffuseColor), fEmit (adds to totalEmissiveRadiance), trans (0..1), rim */
export function craftMaterial(ctx, o = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0, side: o.side ?? THREE.FrontSide });
  const U = ctx.U, own = { uGlow: { value: 0.35 }, uFill: { value: 1 }, uRuneCol: { value: new THREE.Color(0.06, 0.95, 0.72) }, uTrans: { value: o.trans || 0 }, uRim: { value: o.rim ?? 1 }, ...o.uniforms };
  m.userData.u = own;
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, own, { uTime: U.uTime, uWind: U.uWind, uGust: U.uGust, uSunDir: U.uSunDir, uSunCol: U.uSunCol, uSkyTop: U.uSkyTop, uSkyHor: U.uSkyHor, uSkyGlow: U.uSkyGlow, uNight: U.uNight, uDusk: U.uDusk });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 aMat; varying vec4 vMat; varying vec3 vObj; uniform float uTime; uniform vec3 uWind; uniform float uGust;\n${o.vPars || ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvMat=aMat; vObj=position;\n${o.vBegin || ''}`);
    if (o.vNormal) sh.vertexShader = sh.vertexShader.replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\n${o.vNormal}`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec4 vMat; varying vec3 vObj;
uniform float uTime,uGlow,uFill,uTrans,uRim,uNight,uDusk; uniform vec3 uRuneCol,uSunDir,uSunCol,uSkyTop,uSkyHor,uSkyGlow;\n${NOISE}\n${o.fPars || ''}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
 float skRn=step(1.5,vMat.z)*step(vMat.z,2.5); float skG=skRn>.5? skRune(vMat.w,(vColor.r-.5)*1.25+.5) : clamp(vMat.z,0.,1.);
 float skNo=skN(vObj*38.); if(skRn>.5) diffuseColor.rgb=vec3(.03,.045,.06); else diffuseColor.rgb*=.80+.28*skNo+.14*skN(vObj*9.);
 ${o.fColor || ''}`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=clamp(vMat.x+(skNo-.5)*.12,.08,1.);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor=vMat.y;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
 { float lit=smoothstep(uFill+.06,uFill-.06,fract(abs(vMat.w)/64.)*64./${(o.runeN || 9).toFixed(1)}); totalEmissiveRadiance+=uRuneCol*skG*uGlow*(.45+.55*lit+1.6*lit*uGlow*.5); }
 ${o.fEmit || ''}`)
      .replace('#include <opaque_fragment>', `{ vec3 Vv=normalize(vViewPosition); vec3 Lv=normalize((viewMatrix*vec4(uSunDir,0.)).xyz); float nv=clamp(dot(normal,Vv),0.,1.);
 float back=clamp(.5-.5*dot(Vv,Lv),0.,1.); float side=clamp(dot(normal,Lv)*.6+.5,0.,1.);
 float fr=pow(1.-nv,3.2);
 outgoingLight+=uRim*fr*side*(uSunCol*(.10+.34*back*back)+uSkyHor*.16)*(.35+diffuseColor.rgb*1.6);
 vec3 Rw=(vec4(reflect(-Vv,normal),0.)*viewMatrix).xyz; float su=max(dot(Rw,uSunDir),0.);
 vec3 env=mix(uSkyHor*.55,uSkyTop,smoothstep(-.1,.7,Rw.y))*smoothstep(-.7,.15,Rw.y)+uSkyGlow*pow(su,4.)*.7+min(uSunCol,vec3(3.))*pow(su,40.)*.45;
 outgoingLight+=env*mix(vec3(.03)*(1.-roughnessFactor),diffuseColor.rgb,metalnessFactor)*(1.-.5*roughnessFactor);
 outgoingLight+=uTrans*diffuseColor.rgb*uSunCol*(max(dot(-normal,Lv),0.)*.30+.10*pow(back,3.)); }
#include <opaque_fragment>`);
  };
  atmos(m);
  const k = m.customProgramCacheKey; m.customProgramCacheKey = () => 'craft-' + (o.key || 'std') + '|' + (k ? k.call(m) : '');
  return m;
}

/* ------------------------------------------------------------------ palette (linear) */
const C = { cape: lin('#b3202e'), capeD: lin('#6d1230'), tunic: lin('#1f3f5c'), tunicL: lin('#3a6b80'), pants: lin('#2a2c44'), leather: lin('#6b3f25'), leatherD: lin('#3d2419'), gold: lin('#e6b252'), ivory: lin('#efe0bd'), dark: [0.006, 0.006, 0.012], wood: lin('#8a3f1f'), woodL: lin('#d08a45'), steel: lin('#c9d6de'), crystal: [0.1, 0.5, 0.48] };
const M = { cloth: [0.92, 0, 0], leather: [0.55, 0, 0], gold: [0.3, 0.9, 0], wood: [0.38, 0, 0], glow: [0.3, 0, 1, 0] };

/* ------------------------------------------------------------------ arrow: tip at origin, points to -Z */
const ARROW_LEN = 0.82;
let arrowGeo = null;
function arrowGeometry() {
  if (arrowGeo) return arrowGeo;
  const g = new Geo(), L = ARROW_LEN, rx = new THREE.Matrix4().makeRotationX(Math.PI / 2); // y -> z
  loft(g, [[0.07, 0, 0, 0.0052, 0.0052], [L * 0.5, 0, 0, 0.0062, 0.0062], [L - 0.015, 0, 0, 0.0052, 0.0052], [L, 0, 0, 0.007, 0.007], [L + 0.004, 0, 0, 0, 0]], { seg: 7, sub: 1, linear: true, col: y => (y > L * 0.76 ? C.gold : mixc(C.woodL, C.ivory, 0.35)), mat: [0.45, 0, 0], mx: rx });
  loft(g, [[-0.0, 0, 0, 0, 0], [0.028, 0, 0, 0.012, 0.004], [0.066, 0, 0, 0.02, 0.0065], [0.082, 0, 0, 0.008, 0.008], [0.1, 0, 0, 0.007, 0.007]], { seg: 6, sub: 1, linear: true, col: y => (y > 0.075 ? C.gold : C.crystal), mat: y => (y > 0.075 ? M.gold : [0.12, 0, 0.9, 0]), mx: rx });
  for (let k = 0; k < 3; k++) { // vanes, two sided, curved profile
    const a = k / 3 * TAU + Math.PI / 2, n = 6, b = g.n, ca = Math.cos(a), sa = Math.sin(a), col = k ? C.ivory : C.cape;
    for (let i = 0; i <= n; i++) { const u = i / n, z = L * 0.77 + u * 0.15, h = 0.005 + 0.036 * Math.pow(u, 0.6) * (u > 0.99 ? 0.75 : 1), tw = 0.18 * u;
      const c2 = Math.cos(a + tw), s2 = Math.sin(a + tw); g.v(ca * 0.004, sa * 0.004, z, mixc(col, C.leatherD, 0.3), M.cloth); g.v(c2 * h, s2 * h, z + 0.012, col, [0.8, 0, u > 0.1 ? 0.16 : 0, 0]); }
    for (let i = 0; i < n; i++) { const q = b + i * 2; g.i.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
    const b2 = g.n; for (let i = 0; i <= n; i++) for (let j = 0; j < 2; j++) { const s = b + i * 2 + j; g.v(g.p[s * 3], g.p[s * 3 + 1], g.p[s * 3 + 2], [g.c[s * 3], g.c[s * 3 + 1], g.c[s * 3 + 2]], [g.m[s * 4], 0, g.m[s * 4 + 2], 0]); }
    for (let i = 0; i < n; i++) { const q = b2 + i * 2; g.i.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); }
  }
  return (arrowGeo = g.build(false));
}
let arrowMat = null;
export function makeArrow(ctx) { // Mesh, tip at origin, flies towards local -Z
  if (!arrowMat) { arrowMat = craftMaterial(ctx, { key: 'std' }); arrowMat.userData.u.uGlow.value = 1.6; }
  const m = new THREE.Mesh(arrowGeometry(), arrowMat); m.castShadow = true; return m;
}

/* ------------------------------------------------------------------ bow maths (pure) */
const LIMB = 0.86, KJ = 6, FULL = 0.70, N_S = 48;
const thRest = s => -0.04 + 0.60 * smooth(0.12, 0.50, s) - 1.05 * smooth(0.66, 1.0, s);
function limbCurve(b, out) { // z(back), y samples along one limb with extra bend b
  let y = 0, z = 0; for (let i = 0; i <= N_S; i++) { out[i * 2] = z; out[i * 2 + 1] = y; const s = (i + 0.5) / N_S, a = thRest(s) + b * smooth(0.10, 0.85, s); z += Math.sin(a) * LIMB / N_S; y += Math.cos(a) * LIMB / N_S; } return out;
}
const REST = limbCurve(0, new Float32Array((N_S + 1) * 2)), TIP = Math.round(N_S * 0.95);
const STR = REST[TIP * 2 + 1], BRACE = REST[TIP * 2];
const bendTab = new Float32Array(65), BMAX = 1.0; // bend -> nock z
{ const t = new Float32Array((N_S + 1) * 2); for (let i = 0; i <= 64; i++) { limbCurve(i / 64 * BMAX, t); bendTab[i] = t[TIP * 2] + Math.sqrt(Math.max(0, STR * STR - t[TIP * 2 + 1] ** 2)); } }
function bendFor(nz) { if (nz <= bendTab[0]) return (nz - bendTab[0]) * 0.6; for (let i = 1; i <= 64; i++) if (bendTab[i] >= nz) return (i - 1 + (nz - bendTab[i - 1]) / Math.max(1e-5, bendTab[i] - bendTab[i - 1])) / 64 * BMAX; return BMAX; }

/* ------------------------------------------------------------------ rig: bones are flat, rest rotations identity */
const RB = {}; const RESTP = [];
const bone = (n, x, y, z) => { RB[n] = RESTP.length; RESTP.push(V(x, y, z)); };
const SHX = 0.185, SHY = 1.415, UA = 0.30, FA = 0.29, HIPY = 0.93, TH = 0.42, SH = 0.43;
bone('hips', 0, HIPY, 0); bone('chest', 0, 1.12, 0); bone('head', 0, 1.50, 0);
for (const [n, s] of [['L', -1], ['R', 1]]) { bone('ua' + n, s * SHX, SHY, 0); bone('fa' + n, s * SHX, SHY - UA, 0); bone('ha' + n, s * SHX, SHY - UA - FA, 0); bone('th' + n, s * 0.09, HIPY - 0.03, 0); bone('sh' + n, s * 0.09, HIPY - 0.03 - TH, 0); bone('ft' + n, s * 0.09, HIPY - 0.03 - TH - SH + 0.03, 0); }
bone('bow', 0, 0, 0);
for (const sg of ['U', 'D']) for (let k = 1; k <= KJ; k++) { const i = Math.round((0.1 + 0.8 * (k - 1) / (KJ - 1)) * N_S); bone(sg + k, 0, REST[i * 2 + 1] * (sg === 'U' ? 1 : -1), REST[i * 2]); }
bone('gL', -SHX, SHY - UA - FA, 0); bone('gR', SHX, SHY - UA - FA, 0); bone('qv', 0, HIPY, 0); // free left hand, right fist, quiver: gL and gR show only with a thrown weapon
const jointS = k => 0.1 + 0.8 * (k - 1) / (KJ - 1);

const GRIP = V(0, -0.072, -0.050); // middle of the fist, in hand space
function buildBody() {
  const g = new Geo(), B = RB, gold = C.gold;
  const spine = y => { const t = smooth(0.98, 1.2, y); return [B.hips, 1 - t, B.chest, t]; };
  // torso
  loft(g, [[0.86, 0, 0, 0.10, 0.09], [0.93, 0, 0, 0.152, 0.118], [1.02, 0, 0, 0.146, 0.110], [1.10, 0, 0, 0.138, 0.102], [1.21, 0, 0, 0.165, 0.118], [1.32, 0, 0.004, 0.186, 0.126], [1.41, 0, 0.006, 0.168, 0.108], [1.48, 0, 0.004, 0.07, 0.066], [1.54, 0, 0, 0.055, 0.055]],
    { seg: 20, col: (y, a) => mixc(C.tunic, C.tunicL, smooth(1.05, 1.4, y) * 0.5 + (Math.abs(Math.sin(a) + 1) < 0.04 ? 0.6 : 0)), mat: M.cloth, w: spine });
  // tunic skirt: closed shell, scalloped hem, follows the thighs
  const hem = (u, a) => (u > 0.4 && u < 0.62 ? -0.035 * Math.abs(Math.cos(a * 2)) : 0), sk = (y, a, u, x) => { const t = smooth(0.92, 0.66, y) * 0.62, r = x > 0 ? B.thR : B.thL; return [B.hips, 1 - t * smooth(0, 0.06, Math.abs(x)), r, t * smooth(0, 0.06, Math.abs(x))]; };
  loft(g, [[1.05, 0, 0, 0.143, 0.11], [0.96, 0, 0, 0.168, 0.135], [0.80, 0, 0.01, 0.205, 0.178], [0.655, 0, 0.018, 0.238, 0.215], [0.65, 0, 0.018, 0.228, 0.205], [0.82, 0, 0.01, 0.185, 0.16]],
    { seg: 30, keep: 1, mod: (u, a) => 1 + 0.055 * Math.sin(a * 7 + 1) * smooth(0.05, 0.5, u), dy: hem, w: sk, mat: (y, a, u) => (u > 0.5 && u < 0.64 ? [0.45, 0.6, 0] : M.cloth), col: (y, a, u) => (u > 0.5 && u < 0.64 ? gold : u >= 0.64 ? C.dark : mixc(C.tunic, C.tunicL, 0.25 + 0.3 * Math.sin(a * 7 + 1))) });
  // belt, buckle, pouches
  loft(g, [[1.005, 0, 0, 0.150, 0.114], [1.01, 0, 0, 0.166, 0.130], [1.06, 0, 0, 0.163, 0.126], [1.066, 0, 0, 0.142, 0.106]], { seg: 22, sub: 1, linear: true, col: (y, a, u) => (u < 0.1 || u > 0.9 ? gold : C.leather), mat: M.leather, w: spine });
  ball(g, [0, 1.036, -0.13], [0.034, 0.034, 0.014], { col: gold, mat: M.gold, w: spine });
  ball(g, [-0.13, 0.99, 0.075], [0.045, 0.052, 0.034], { col: C.leather, mat: M.leather, w: [B.hips, 1] }); ball(g, [-0.13, 1.02, 0.078], [0.048, 0.03, 0.037], { col: C.leatherD, mat: M.leather, w: [B.hips, 1] });
  // baldric strap
  { const pts = []; for (let i = 0; i <= 26; i++) { const a = i / 26 * TAU, y = 1.22 + 0.19 * Math.sin(a), t = clamp((y - 1.05) / 0.35, 0, 1), rx = lerp(0.152, 0.19, t), rz = lerp(0.112, 0.128, t); pts.push(V(-Math.sin(a) * rx * 1.02, y, Math.cos(a) * rz * 1.06)); }
    sweep(g, pts, () => [0.007, 0.022], { seg: 6, side: V(0.0, 0, 1), exp: 3, col: C.leather, mat: M.leather, w: [B.chest, 1] }); }
  // mantle over the shoulders (hides arm joints)
  loft(g, [[1.395, 0, 0.004, 0.15, 0.11], [1.300, 0, 0.008, 0.248, 0.168], [1.295, 0, 0.008, 0.262, 0.182], [1.315, 0, 0.008, 0.268, 0.184], [1.375, 0, 0.008, 0.258, 0.172], [1.435, 0, 0.008, 0.205, 0.142], [1.49, 0, 0.008, 0.118, 0.108], [1.55, 0, 0.006, 0.085, 0.09]],
    { seg: 30, keep: 1, dy: (u, a) => (u < 0.6 ? (-0.055 * Math.abs(Math.sin(a)) - 0.018 * Math.abs(Math.cos(a * 4))) * (1 - u / 0.6) : 0), mod: (u, a) => 1 + 0.025 * Math.sin(a * 8) * (1 - u),
      col: (y, a, u) => (u < 0.16 ? C.dark : u < 0.36 ? gold : mixc(C.cape, C.capeD, 0.25 + 0.3 * Math.sin(a * 8) + 0.3 * u)), mat: (y, a, u) => (u > 0.15 && u < 0.36 ? [0.4, 0.7, 0] : M.cloth), w: [B.chest, 1] });
  // wrapped scarf collar
  for (const [y, R, r, ph] of [[1.505, 0.098, 0.034, 0], [1.54, 0.09, 0.03, 2]]) { const pts = []; for (let i = 0; i <= 24; i++) { const a = i / 24 * TAU; pts.push(V(Math.cos(a) * R, y + 0.012 * Math.sin(a * 2 + ph), Math.sin(a) * R * 1.02)); }
    sweep(g, pts, u => [r * (1 + 0.12 * Math.sin(u * 40 + ph)), r * 0.9], { seg: 9, side: V(0, 1, 0), col: (u, a) => mixc(C.ivory, C.gold, 0.25 + 0.2 * Math.sin(a * 3 + u * 9)), mat: M.cloth, w: [B.chest, 0.6, B.head, 0.4] }); }
  ball(g, [-0.02, 1.518, 0.128], [0.046, 0.032, 0.030], { seg: 12, mod: (u, a) => 1 + 0.10 * Math.sin(a * 5 + u * 6), col: mixc(C.ivory, C.gold, 0.4), mat: M.cloth, w: [B.chest, 0.6, B.head, 0.4] }); // scarf knot
  // hood: deformed sphere with an opening, inner face in shadow
  { const S = 44, R = 30, b = g.n, d = V(0, 0, 0), tip = V(0, 0.50, 0.86).normalize(), open = V(0, -0.12, -1).normalize();
    for (let r = 0; r <= R; r++) for (let s = 0; s < S; s++) {
      const th = r / R * Math.PI, ph = s / S * TAU; d.set(Math.sin(th) * Math.sin(ph), Math.cos(th), Math.sin(th) * Math.cos(ph));
      const o = d.dot(open), tl = Math.pow(Math.max(0, d.dot(tip)), 7), lip = smooth(0.60, 0.74, o) * (1 - smooth(0.76, 0.82, o)), hole = smooth(0.77, 0.86, o);
      let k = 1 + 0.115 * lip - 0.50 * hole, x = d.x * 0.128 * k, y = d.y * 0.156 * k, z = d.z * 0.146 * k; z += tl * 0.085; y -= tl * 0.012;
      z -= smooth(0.55, 0.8, o) * (1 - hole) * 0.012; y += 0.02 * Math.max(0, d.y) * (1 - Math.min(1, Math.abs(d.x) * 5)); // brow and crown crease
      const fold = 0.004 * Math.sin(d.y * 26 + d.z * 5) * smooth(0.1, 0.8, d.z) * (1 - tl); z += fold; x *= 1 + (d.y < -0.35 ? 0.10 : 0);
      const seam = Math.abs(d.x) < 0.045 && d.z > -0.55 && d.y > -0.6;
      g.v(x, 1.635 + y, 0.004 + z, hole > 0.3 ? C.dark : lip > 0.55 ? gold : seam ? mixc(C.capeD, gold, 0.45) : mixc(C.cape, C.capeD, 0.15 + 0.35 * smooth(0.3, -0.7, d.y)), lip > 0.55 ? [0.4, 0.7, 0] : M.cloth, [B.head, 1]);
    }
    for (let r = 0; r < R; r++) for (let s = 0; s < S; s++) { const a = b + r * S + s, e = b + r * S + (s + 1) % S; g.i.push(a, a + S, e, e, a + S, e + S); }
    g.grid(b, R + 1, S, 1, 1, false, g.mid); g.grid(b, R + 1, S, 3, 4, false, g.lo);
    for (const s of [-1, 1]) ball(g, [s * 0.03, 1.64, -0.088], [0.0125, 0.0065, 0.006], { seg: 8, rings: 5, col: [1, 0.8, 0.4], mat: [0.4, 0, 0.8, 0], w: [B.head, 1] }); }
  // arms
  for (const [n, s] of [['L', -1], ['R', 1]]) {
    const x = s * SHX, el = SHY - UA, wr = el - FA, ua = B['ua' + n], fa = B['fa' + n], ha = B['ha' + n];
    const wA = y => { if (y > SHY - 0.05) { const t = smooth(SHY + 0.05, SHY - 0.05, y); return [B.chest, 1 - t, ua, t]; } if (y > el - 0.07) { const t = smooth(el + 0.06, el - 0.06, y); return [ua, 1 - t, fa, t]; } const t = smooth(wr + 0.03, wr - 0.02, y); return [fa, 1 - t, ha, t]; };
    loft(g, [[SHY + 0.055, x - s * 0.03, 0, 0.0, 0.0], [SHY + 0.045, x - s * 0.02, 0, 0.05, 0.055], [SHY, x, 0, 0.066, 0.07], [SHY - 0.1, x, 0, 0.060, 0.062], [el + 0.05, x, 0, 0.049, 0.050], [el, x, 0.004, 0.044, 0.047], [el - 0.05, x, 0, 0.046, 0.047], [wr + 0.12, x, 0, 0.043, 0.043], [wr, x, 0, 0.030, 0.032], [wr - 0.03, x, 0, 0.024, 0.028]],
      { seg: 16, sub: 5, col: (y, a) => mixc(C.tunic, C.tunicL, 0.55 + 0.45 * Math.sin(y * 105 + Math.sin(a) * 2.4)), mat: M.cloth, w: wA, mod: (u, a, y) => 1 + (y > wr + 0.12 ? 0.055 : 0) * Math.sin(y * 105 + Math.sin(a) * 2.4) });
    loft(g, [[SHY - 0.155, x, 0, 0.05, 0.05], [SHY - 0.157, x, 0, 0.0635, 0.066], [SHY - 0.187, x, 0, 0.062, 0.0645], [SHY - 0.189, x, 0, 0.05, 0.05]], { seg: 16, sub: 1, linear: true, col: gold, mat: M.gold, w: [ua, 1] });
    // bracer
    loft(g, [[el - 0.055, x, 0, 0.050, 0.051], [el - 0.06, x, 0, 0.060, 0.061], [el - 0.085, x, 0, 0.057, 0.058], [wr + 0.10, x, 0, 0.049, 0.049], [wr + 0.02, x, 0, 0.041, 0.042], [wr + 0.005, x, 0, 0.044, 0.045], [wr, x, 0, 0.030, 0.032]],
      { seg: 16, sub: 1, linear: true, col: (y, a, u) => (u < 0.4 && u > 0.1 || u > 0.7 ? gold : mixc(C.leather, C.leatherD, 0.3)), mat: (y, a, u) => (u < 0.4 && u > 0.1 || u > 0.7 ? M.gold : M.leather), w: [fa, 1] });
    { const p = []; for (let i = 0; i <= 4; i++) p.push(V(x, lerp(el - 0.095, wr + 0.03, i / 4), lerp(0.0595, 0.0445, i / 4))); runeStrip(g, p, V(-0.015, 0, 0), () => [fa, 1], 20, 24, true); }
    if (n === 'R') { // drawing hand: palm + three hooked fingers + thumb
      loft(g, [[wr + 0.01, x, 0, 0.026, 0.026], [wr - 0.03, x, 0, 0.036, 0.022], [wr - 0.065, x, 0, 0.038, 0.020], [wr - 0.085, x, 0, 0.0, 0.0]], { seg: 10, sub: 2, col: C.leatherD, mat: M.leather, w: [ha, 1] });
      for (let f = 0; f < 4; f++) { const fx = x + (f - 1.5) * 0.018, L = 0.062 - Math.abs(f - 1.3) * 0.006; sweep(g, [V(fx, wr - 0.06, 0), V(fx, wr - 0.06 - L * 0.55, -0.006), V(fx, wr - 0.062 - L * 0.75, -0.026), V(fx, wr - 0.05 - L * 0.35, -0.04)], u => [0.0095 - 0.002 * u, 0.0095 - 0.002 * u], { seg: 7, col: u => (u > 0.6 ? mixc(C.ivory, C.leather, 0.4) : C.leatherD), mat: M.leather, w: [ha, 1] }); }
      sweep(g, [V(x - 0.03, wr - 0.02, -0.01), V(x - 0.044, wr - 0.045, -0.024), V(x - 0.032, wr - 0.075, -0.034)], () => [0.010, 0.010], { seg: 7, col: C.leatherD, mat: M.leather, w: [ha, 1] });
    }
  }
  // layered pauldron, left (bow) shoulder
  for (let k = 0; k < 3; k++) { const x = -SHX - 0.018, y = SHY + 0.045 - k * 0.048, r = 0.092 - k * 0.006;
    loft(g, [[y + 0.045, x + 0.012, 0, 0.0, 0.0], [y + 0.036, x + 0.004, 0, r * 0.62, r * 0.66], [y + 0.004, x, 0, r, r * 1.02], [y - 0.034, x - 0.004, 0, r * 1.09, r * 1.08], [y - 0.04, x - 0.004, 0, r * 1.02, r * 1.02], [y - 0.01, x, 0, r * 0.9, r * 0.9]], { seg: 18, sub: 2, col: (yy, a, u) => (u > 0.52 && u < 0.85 ? gold : u >= 0.85 ? C.dark : mixc(C.tunic, C.steel, 0.28)), mat: (yy, a, u) => (u > 0.52 && u < 0.85 ? M.gold : [0.32, 0.55, 0]), dy: (u, a) => -0.018 * Math.max(0, -Math.cos(a)) * u, w: [B.uaL, 0.72, B.chest, 0.28] }); }
  // legs and boots
  for (const [n, s] of [['L', -1], ['R', 1]]) {
    const x = s * 0.09, hp = HIPY - 0.03, kn = hp - TH, an = kn - SH + 0.03, th = B['th' + n], sh = B['sh' + n], ft = B['ft' + n];
    const wL = y => (y > kn - 0.08 ? [th, 1 - smooth(kn + 0.07, kn - 0.07, y), sh, smooth(kn + 0.07, kn - 0.07, y)] : [sh, 1 - smooth(an + 0.05, an - 0.02, y), ft, smooth(an + 0.05, an - 0.02, y)]);
    loft(g, [[hp + 0.04, x, 0, 0.07, 0.08], [hp - 0.06, x, 0, 0.088, 0.096], [hp - 0.25, x, 0.004, 0.073, 0.082], [kn, x, -0.004, 0.058, 0.064], [kn - 0.1, x, 0.008, 0.058, 0.062], [an, x, 0, 0.04, 0.045]], { seg: 14, col: y => mixc(C.pants, C.tunic, 0.2 + 0.1 * Math.sin(y * 60)), mat: M.cloth, w: wL });
    loft(g, [[kn - 0.05, x, 0.004, 0.055, 0.058], [kn - 0.035, x, 0.002, 0.082, 0.086], [kn - 0.075, x, 0.004, 0.080, 0.084], [kn - 0.10, x, 0.006, 0.066, 0.071], [kn - 0.2, x, 0.010, 0.063, 0.069], [an + 0.06, x, 0.002, 0.047, 0.053], [an - 0.02, x, 0.0, 0.045, 0.054], [an - 0.045, x, 0, 0.03, 0.04]],
      { seg: 16, sub: 2, col: (y, a, u) => (u > 0.10 && u < 0.24 ? gold : mixc(C.leather, C.leatherD, 0.35 + 0.4 * u + (Math.sin(y * 75) > 0.8 ? 0.4 : 0))), mat: (y, a, u) => (u > 0.10 && u < 0.24 ? [0.4, 0.7, 0] : M.leather), w: wL });
    const mx = new THREE.Matrix4().makeRotationX(-Math.PI / 2).setPosition(x, 0, 0); // y -> -z, z -> y
    loft(g, [[-0.075, 0, 0.035, 0.0, 0.0], [-0.07, 0, 0.04, 0.03, 0.034], [-0.03, 0, 0.05, 0.044, 0.05], [0.04, 0, 0.044, 0.043, 0.044], [0.12, 0, 0.030, 0.049, 0.030], [0.175, 0, 0.028, 0.034, 0.024], [0.2, 0, 0.03, 0.0, 0.0]], { seg: 12, sub: 2, mx, col: (y, a) => (Math.sin(a) < -0.55 ? C.leatherD : mixc(C.leather, C.leatherD, 0.35)), mat: M.leather, w: [ft, 1] });
  }
  // hip quiver, right side, tilted back, with spare arrows
  { const mx = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0.42, 0, -0.16)).setPosition(0.215, 0.70, -0.015), w = [B.qv, 1];
    loft(g, [[0, 0, 0, 0.0, 0.0], [0.005, 0, 0, 0.032, 0.026], [0.03, 0, 0, 0.044, 0.034], [0.2, 0, 0, 0.050, 0.038], [0.40, 0, 0, 0.057, 0.043], [0.425, 0, 0, 0.064, 0.050], [0.44, 0, 0, 0.060, 0.046], [0.40, 0, 0, 0.045, 0.03]], { seg: 16, sub: 2, mx, w, col: (y, a, u) => (u > 0.93 ? C.dark : u > 0.62 || u < 0.25 || Math.abs(y - 0.16) < 0.008 ? gold : mixc(C.leather, C.leatherD, 0.2 + 0.3 * Math.sin(a * 2 + y * 30))), mat: (y, a, u) => (u > 0.62 && u < 0.93 || u < 0.25 ? M.gold : M.leather) });
    const r = mulberry32(5), e = new THREE.Euler();
    for (let k = 0; k < 6; k++) { const a = k * 2.4, q = Math.sqrt(k / 6) * 0.034, L = 0.56 + r() * 0.07; const ax = V(Math.cos(a) * q, 0.3, Math.sin(a) * q * 0.7), top = V(Math.cos(a) * q * 1.7, L, Math.sin(a) * q * 1.3);
      const A = ax.clone().applyMatrix4(mx), T = top.clone().applyMatrix4(mx); sweep(g, [A, T], () => [0.0045, 0.0045], { seg: 5, col: C.woodL, mat: M.wood, w });
      const D = T.clone().sub(A).normalize(), from = g.i.length; for (let f = 0; f < 3; f++) { const fa = f / 3 * TAU + r() * 3, h = V(Math.cos(fa), 0, Math.sin(fa)).cross(D).normalize(), b = g.n, c = f ? C.ivory : C.cape;
        for (const [t, w2] of [[0.12, 0.004], [0.085, 0.020], [0.015, 0.024], [0.0, 0.005]]) { const P = T.clone().addScaledVector(D, -t); g.v(P.x, P.y, P.z, c, M.cloth, w); g.v(P.x + h.x * w2, P.y + h.y * w2, P.z + h.z * w2, c, M.cloth, w); }
        for (let i = 0; i < 3; i++) { const z = b + i * 2; g.i.push(z, z + 1, z + 2, z + 1, z + 3, z + 2, z, z + 2, z + 1, z + 1, z + 2, z + 3); } } g.both(from); } }

  /* ---- bow: arrow line passes the origin, forward -Z, belly +Z */
  const limbW = s => { const f = clamp((s - 0.1) / 0.8 * (KJ - 1) + 1, 0, KJ), k = Math.floor(f), t = smooth(0.15, 0.85, f - k); return [k, 1 - t, Math.min(KJ, k + 1), t]; };
  for (const [nm, sg] of [['U', 1], ['D', -1]]) {
    const id = k => (k === 0 ? B.bow : B[nm + k]), w = s => { const q = limbW(s); return [id(q[0]), q[1], id(q[2]), q[3]]; };
    const at = s => { const f = clamp(s, 0, 1) * N_S, i = Math.min(N_S - 1, Math.floor(f)), t = f - i; return V(0.0, sg * lerp(REST[i * 2 + 1], REST[i * 2 + 3], t), lerp(REST[i * 2], REST[i * 2 + 2], t)); };
    const pts = []; const n = 34, s0 = 0.13; for (let i = 0; i <= n; i++) pts.push(at(lerp(s0, 1, i / n)));
    const S = u => lerp(s0, 1, u), half = s => 0.0245 * (1 - 0.62 * smooth(0.25, 1, s)) * (1 + 0.16 * Math.exp(-(((s - 0.24) / 0.05) ** 2))), thick = s => 0.0125 - 0.0065 * smooth(0.2, 0.95, s);
    sweep(g, pts, u => [half(S(u)), thick(S(u))], { seg: 10, exp: 3, w: u => w(S(u)), col: (u, a) => { const s = S(u); return (s > 0.905 && s < 0.935) || s > 0.985 || Math.abs(s - 0.29) < 0.018 || Math.abs(s - 0.62) < 0.012 ? gold : mixc(C.wood, C.woodL, 0.5 + 0.5 * Math.sin(a * 2 + s * 14)); }, mat: u => { const s = S(u); return (s > 0.905 && s < 0.935) || s > 0.985 || Math.abs(s - 0.29) < 0.018 || Math.abs(s - 0.62) < 0.012 ? M.gold : M.wood; } });
    // rune inlay on belly and back
    for (const f of [1, -1]) { const q = []; for (let i = 0; i <= 26; i++) { const s = lerp(0.32, 0.88, i / 26), p = at(s), p2 = at(s + 0.01); const ty = p2.y - p.y, tz = p2.z - p.z, l = Math.hypot(ty, tz), th = (thick(s) + 0.0012) * f; q.push(V(0, p.y - sg * tz / l * th, p.z + Math.abs(ty) / l * th)); } runeStrip(g, q, V(0.0105 * f * sg, 0, 0), u => w(lerp(0.32, 0.88, u)), 0.6, 8.8); }
    // curled ornament at the limb root
    const c0 = at(0.17); const cu = []; for (let i = 0; i <= 12; i++) { const t = i / 12, a = -0.4 + t * 3.9, R = 0.055 * (1 - 0.62 * t); cu.push(V(0, c0.y + sg * (0.045 + Math.sin(a) * R * 1.2), c0.z - 0.028 - 0.03 * t - Math.cos(a) * R * 0.5 + 0.02)); }
    sweep(g, cu, u => [0.0085 * (1.1 - u), 0.0085 * (1.1 - u)], { seg: 7, col: gold, mat: M.gold, w: [B.bow, 1] });
    // riser half
    const rs = []; for (let i = 0; i <= 10; i++) { const y = sg * (i / 10) * 0.135; const win = sg > 0 ? smooth(0.0, 0.035, y) * (1 - smooth(0.085, 0.125, y)) : 0; rs.push(V(0.010 * (1 - Math.abs(y) / 0.135) + 0.011 * win, y, -0.004 + 0.008 * Math.cos(y * 20))); }
    sweep(g, rs, u => [sg < 0 ? 0.0165 + 0.004 * Math.sin(u * 3.1) : 0.0165 - 0.003 * Math.sin(u * 3.1), 0.021 + 0.006 * Math.cos(u * 5)], { seg: 12, exp: 2.4, w: [B.bow, 1], col: u => (sg < 0 && u > 0.12 && u < 0.85 ? (Math.sin(u * 60) > 0 ? C.leather : C.leatherD) : u > 0.9 ? gold : C.wood), mat: u => (u > 0.9 ? M.gold : sg < 0 ? M.leather : M.wood) });
  }
  ball(g, [0.012, 0.0, -0.034], [0.012, 0.022, 0.012], { col: C.crystal, mat: M.glow, w: [B.bow, 1] });
  // bow hand, wrapped round the grip under the arrow
  const hy = -0.062, bw = [B.bow, 1];
  ball(g, [-0.004, hy, 0.030], [0.030, 0.044, 0.026], { seg: 10, col: C.leatherD, mat: M.leather, w: bw });
  for (let f = 0; f < 4; f++) { const y = hy + 0.032 - f * 0.0215, p = []; for (let i = 0; i <= 7; i++) { const a = lerp(1.9, 6.1, i / 7); p.push(V(0.008 - Math.cos(a - Math.PI / 2) * 0.031 * -1, y - 0.004 * i / 7, Math.sin(a - Math.PI / 2) * -0.036 * -1)); } sweep(g, p, u => [0.0115 - 0.0025 * u, 0.0115 - 0.0025 * u], { seg: 7, side: V(0, 1, 0), col: C.leatherD, mat: M.leather, w: bw }); }
  sweep(g, [V(-0.02, hy + 0.03, 0.03), V(-0.032, hy + 0.045, 0.004), V(-0.024, hy + 0.05, -0.024)], u => [0.0115, 0.011], { seg: 7, col: C.leatherD, mat: M.leather, w: bw });
  loft(g, [[RESTP[B.haL].y + 0.02, -SHX, 0, 0.028, 0.028], [RESTP[B.haL].y - 0.03, -SHX, 0, 0.032, 0.026], [RESTP[B.haL].y - 0.05, -SHX, 0, 0.0, 0.0]], { seg: 10, sub: 2, col: C.leatherD, mat: M.leather, w: [B.haL, 1] });
  // right fist round a shaft along x (thumb at -x), and a loose left hand. Both follow their own bones
  { const x = SHX, wr = RESTP[B.gR].y, w = [B.gR, 1], cy = wr + GRIP.y, cz = GRIP.z, R = 0.044;
    loft(g, [[wr + 0.03, x, 0, 0.0, 0.0], [wr + 0.026, x, 0, 0.030, 0.031], [wr - 0.012, x, 0, 0.033, 0.025], [wr - 0.055, x, 0.002, 0.043, 0.021], [wr - 0.085, x, 0.0, 0.041, 0.020], [wr - 0.098, x, 0, 0.0, 0.0]], { seg: 12, sub: 2, exp: 2.6, col: C.leatherD, mat: M.leather, w });
    for (let f = 0; f < 4; f++) { const fx = x + (f - 1.5) * 0.0205, p = [], rr = R - (f === 3 ? 0.003 : 0); for (let i = 0; i <= 8; i++) { const a = lerp(-1.0, 2.75, i / 8); p.push(V(fx, cy - Math.cos(a) * rr, cz - Math.sin(a) * rr)); } sweep(g, p, u => [0.0112 - 0.0022 * u, 0.0112 - 0.0022 * u], { seg: 7, col: u => (u > 0.72 ? mixc(C.ivory, C.leather, 0.4) : C.leatherD), mat: M.leather, w }); }
    sweep(g, [V(x - 0.03, wr - 0.02, -0.004), V(x - 0.047, wr - 0.042, -0.026), V(x - 0.046, wr - 0.060, -0.072), V(x - 0.028, wr - 0.082, -0.102)], u => [0.0125 - 0.003 * u, 0.0125 - 0.003 * u], { seg: 7, col: C.leatherD, mat: M.leather, w });
    const lx = -SHX, l = [B.gL, 1];
    loft(g, [[wr + 0.03, lx, 0, 0.0, 0.0], [wr + 0.026, lx, 0, 0.029, 0.030], [wr - 0.012, lx, 0, 0.031, 0.024], [wr - 0.055, lx, 0, 0.041, 0.019], [wr - 0.088, lx, 0, 0.039, 0.016], [wr - 0.098, lx, 0, 0.0, 0.0]], { seg: 12, sub: 2, exp: 2.6, col: C.leatherD, mat: M.leather, w: l });
    for (let f = 0; f < 4; f++) { const fx = lx - (f - 1.5) * 0.0205, L = 0.078 - Math.abs(f - 1.3) * 0.008, sp = -(f - 1.5) * 0.05, bend = 0.55 + 0.12 * f; let y = wr - 0.086, z = 0, a = 0.1; const p = [V(fx, y, z)]; for (let i = 0; i < 5; i++) { a += bend / 3; y -= Math.cos(a) * L / 5; z -= Math.sin(a) * L / 5; p.push(V(fx + sp * L * (i + 1) / 5, y, z)); } sweep(g, p, u => [0.0106 - 0.003 * u, 0.0106 - 0.003 * u], { seg: 7, col: u => (u > 0.6 ? mixc(C.ivory, C.leather, 0.4) : C.leatherD), mat: M.leather, w: l }); }
    sweep(g, [V(lx + 0.028, wr - 0.018, -0.004), V(lx + 0.05, wr - 0.045, -0.018), V(lx + 0.057, wr - 0.075, -0.030)], u => [0.0125 - 0.003 * u, 0.0125 - 0.003 * u], { seg: 7, col: C.leatherD, mat: M.leather, w: l }); }
  const out = g.build(true); out.userData = { hi: out.index, mid: new THREE.Uint16BufferAttribute(g.mid, 1), lo: new THREE.Uint16BufferAttribute(g.lo, 1) }; return out;
}

/* ------------------------------------------------------------------ cloth */
class Cloth { // verlet grid, cols x rows, row 0 pinned. pinsRest: model space of `bone`
  constructor(cols, rows, pins, widthEnd, len, stiff) {
    this.c = cols; this.r = rows; this.n = cols * rows; this.pins = pins; this.p = new Float32Array(this.n * 3); this.q = new Float32Array(this.n * 3); this.f = new Float32Array(this.n * 3); this.dir = V(0, 0, 0);
    const a = [], b = [], l = [], k = []; const add = (i, j, d, s) => { a.push(i); b.push(j); l.push(d); k.push(s); };
    let topW = 0; for (let i = 1; i < cols; i++) topW += pins[i].distanceTo(pins[i - 1]);
    const ww = r => lerp(topW, widthEnd, Math.pow(r / (rows - 1), 0.8)) / (cols - 1), hh = c => (typeof len === 'function' ? len(c / (cols - 1)) : len) / (rows - 1);
    this.ww = ww; this.hh = hh;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const i = r * cols + c;
      if (r + 1 < rows) add(i, i + cols, hh(c), 1);
      if (r && c + 1 < cols) add(i, i + 1, ww(r), 1);
      if (r + 1 < rows && c + 1 < cols) { const d = Math.hypot(ww(r + 0.5), hh(c)); add(i, i + cols + 1, d, 0.35); add(i + 1, i + cols, d, 0.35); }
      if (r + 2 < rows) add(i, i + 2 * cols, hh(c) * 2, stiff); if (r && c + 2 < cols) add(i, i + 2, ww(r) * 2, stiff * 4); if (r && c + 4 < cols) add(i, i + 4, ww(r) * 4, stiff * 5); }
    this.a = new Uint16Array(a); this.b = new Uint16Array(b); this.l = new Float32Array(l); this.k = new Float32Array(k); this.w = new Float32Array(this.n).fill(1); for (let i = 0; i < cols; i++) this.w[i] = 0; this.ready = false;
  }
  pin(mw, tmp) { let far = 0; for (let i = 0; i < this.c; i++) { tmp.copy(this.pins[i]).applyMatrix4(mw); far = Math.max(far, Math.abs(tmp.x - this.p[i * 3]) + Math.abs(tmp.z - this.p[i * 3 + 2])); this.p[i * 3] = tmp.x; this.p[i * 3 + 1] = tmp.y; this.p[i * 3 + 2] = tmp.z; } if (far > 1.5 || !this.ready) this.reset(mw, tmp); }
  reset(mw, tmp) { this.ready = true; for (let r = 0; r < this.r; r++) for (let c = 0; c < this.c; c++) { const i = (r * this.c + c) * 3, P = this.pins[c], y = r * this.hh(c); tmp.set(P.x * (1 + 0.5 * r / this.r), P.y - y * 0.93, P.z + y * 0.32).applyMatrix4(mw); this.p[i] = this.q[i] = tmp.x; this.p[i + 1] = this.q[i + 1] = tmp.y; this.p[i + 2] = this.q[i + 2] = tmp.z; } }
  step(h, t, wx, wz, turb, grav, k, caps, nc, floor, iter) {
    const { p, q, c, r, n } = this, damp = Math.pow(0.35, h);
    for (let j = 1; j < r; j++) for (let i = 0; i < c; i++) {
      const id = j * c + i, o = id * 3, L = (i ? id - 1 : id) * 3, R = (i < c - 1 ? id + 1 : id) * 3, Up = (id - c) * 3, D = (j < r - 1 ? id + c : id) * 3;
      const ax = p[R] - p[L], ay = p[R + 1] - p[L + 1], az = p[R + 2] - p[L + 2], bx = p[D] - p[Up], by = p[D + 1] - p[Up + 1], bz = p[D + 2] - p[Up + 2];
      let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const il = 1 / (Math.hypot(nx, ny, nz) + 1e-6); nx *= il; ny *= il; nz *= il;
      const x = p[o], y = p[o + 1], z = p[o + 2], vx = (x - q[o]) / h, vy = (y - q[o + 1]) / h, vz = (z - q[o + 2]) / h;
      const g1 = Math.sin(x * 3.1 + t * 2.3) + Math.sin(y * 4.7 - t * 3.7 + z * 2.0), g2 = Math.sin(z * 3.7 - t * 2.9 + y * 2.2) + Math.sin(x * 5.1 + t * 4.3);
      const rx = wx * (1 + 0.22 * g1) + g2 * turb - vx, ry = turb * 0.8 * g1 - vy, rz = wz * (1 + 0.22 * g2) + g1 * turb - vz, d = (rx * nx + ry * ny + rz * nz) * k, s = k * 0.16;
      const fx = nx * d + rx * s, fy = ny * d + ry * s - grav, fz = nz * d + rz * s;
      q[o] = x; q[o + 1] = y; q[o + 2] = z; p[o] = x + vx * h * damp + fx * h * h; p[o + 1] = y + vy * h * damp + fy * h * h; p[o + 2] = z + vz * h * damp + fz * h * h;
    }
    const { a, b, l, k: K, w } = this;
    for (let it = 0; it < iter; it++) {
      for (let e = 0; e < a.length; e++) { const i = a[e], j = b[e], I = i * 3, J = j * 3, dx = p[J] - p[I], dy = p[J + 1] - p[I + 1], dz = p[J + 2] - p[I + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz) + 1e-7, ws = w[i] + w[j]; if (!ws) continue; const m = (d - l[e]) / d / ws * K[e], wi = w[i] * m, wj = w[j] * m; p[I] += dx * wi; p[I + 1] += dy * wi; p[I + 2] += dz * wi; p[J] -= dx * wj; p[J + 1] -= dy * wj; p[J + 2] -= dz * wj; }
      if (it === iter - 1 || it === 1) for (let i = c; i < n; i++) { const o = i * 3;
        for (let m = 0; m < nc; m++) { const C2 = m * 7, ax = caps[C2], ay = caps[C2 + 1], az = caps[C2 + 2], bx = caps[C2 + 3] - ax, by = caps[C2 + 4] - ay, bz = caps[C2 + 5] - az, R = caps[C2 + 6], qx = p[o] - ax, qy = p[o + 1] - ay, qz = p[o + 2] - az;
          let u = (qx * bx + qy * by + qz * bz) / (bx * bx + by * by + bz * bz + 1e-6); u = u < 0 ? 0 : u > 1 ? 1 : u; const ex = qx - bx * u, ey = qy - by * u, ez = qz - bz * u, d2 = ex * ex + ey * ey + ez * ez; if (d2 < R * R) { const d = Math.sqrt(d2) + 1e-6, s = (R - d) / d; p[o] += ex * s; p[o + 1] += ey * s; p[o + 2] += ez * s; } }
        if (p[o + 1] < floor) { p[o + 1] = floor; q[o] = p[o]; q[o + 2] = p[o + 2]; } }
    }
  }
}
// doubles the grid with cubic interpolation, writes positions + normals into shared buffers
function writeCloth(cl, P, N, off, tmp) {
  const { c, r, p } = cl, C2 = c * 2 - 1, R2 = r * 2 - 1;
  for (let j = 0; j < r; j++) for (let i = 0; i < C2; i++) { const o = (j * 2 * C2 + i) * 3, a = i >> 1, b = j * c;
    for (let k = 0; k < 3; k++) { if (!(i & 1)) tmp[o + k] = p[(b + a) * 3 + k]; else { const A = p[(b + a) * 3 + k], B = p[(b + a + 1) * 3 + k], Z = a ? p[(b + a - 1) * 3 + k] : 2 * A - B, D = a + 2 < c ? p[(b + a + 2) * 3 + k] : 2 * B - A; tmp[o + k] = (9 * (A + B) - Z - D) / 16; } } }
  const st = C2 * 3;
  for (let j = 1; j < R2; j += 2) for (let i = 0; i < C2; i++) { const o = (j * C2 + i) * 3; for (let k = 0; k < 3; k++) { const A = tmp[o - st + k], B = tmp[o + st + k], Z = j > 1 ? tmp[o - 3 * st + k] : 2 * A - B, D = j + 2 < R2 ? tmp[o + 3 * st + k] : 2 * B - A; tmp[o + k] = (9 * (A + B) - Z - D) / 16; } }
  for (let j = 0; j < R2; j++) for (let i = 0; i < C2; i++) { const o = (j * C2 + i) * 3, w = off * 3 + o, L = i ? o - 3 : o, Rr = i < C2 - 1 ? o + 3 : o, U = j ? o - st : o, D = j < R2 - 1 ? o + st : o;
    const ax = tmp[Rr] - tmp[L], ay = tmp[Rr + 1] - tmp[L + 1], az = tmp[Rr + 2] - tmp[L + 2], bx = tmp[D] - tmp[U], by = tmp[D + 1] - tmp[U + 1], bz = tmp[D + 2] - tmp[U + 2];
    const nx = by * az - bz * ay, ny = bz * ax - bx * az, nz = bx * ay - by * ax, l = 1 / (Math.hypot(nx, ny, nz) + 1e-9);
    P[w] = tmp[o]; P[w + 1] = tmp[o + 1]; P[w + 2] = tmp[o + 2]; N[w] = nx * l; N[w + 1] = ny * l; N[w + 2] = nz * l; }
}

const CLOTH_FC = /* glsl */`
{ vec2 q=vCl.xy; vec2 mt=q*vec2(vCl.z,vCl.w); float ex=min(mt.x,vCl.z-mt.x), ey=vCl.w-mt.y; float aa=max(fwidth(mt.x)+fwidth(mt.y),.0015);
 vec3 c;
 if(vKind<.5){ c=mix(vec3(.17,.008,.030),vec3(.36,.018,.030),smoothstep(.0,.75,q.y)); c=mix(c,vec3(.52,.085,.03),smoothstep(.72,1.,q.y)*.55);
   float e=min(ex,ey); float trim=smoothstep(aa,-aa,abs(e-.030)-.0075)+smoothstep(aa,-aa,abs(e-.050)-.0022);
   float dm=abs(fract(mt.x/.09)-.5)*.09+abs(ey-.105); float dia=smoothstep(aa,-aa,abs(dm-.026)-.0032)+smoothstep(aa,-aa,dm-.009); dia*=step(.055,ex);
   gTrim=clamp(trim+dia,0.,1.); c=mix(c,vec3(.80,.47,.13),gTrim);
   vec2 m=vec2((q.x-.5)*vCl.z, mt.y-.53); float rr=length(m); float em=smoothstep(aa,-aa,abs(rr-.135)-.0095)*smoothstep(.026-aa,.026+aa,abs(m.x));
   vec2 am=vec2(abs(m.x),m.y); em+=smoothstep(aa,-aa,skSeg(m,vec2(0.,.205),vec2(0.,-.200))-.0095)+smoothstep(aa,-aa,skSeg(am,vec2(0.,-.205),vec2(.052,-.125))-.0095)+smoothstep(aa,-aa,skSeg(am,vec2(0.,.150),vec2(.046,.205))-.0085); // ring + arrow
   gEmb=clamp(em,0.,1.); c=mix(c,vec3(.25,.55,.5),gEmb*.8);
   if(!gl_FrontFacing){ c=mix(vec3(.055,.03,.12),vec3(.11,.045,.15),q.y); gEmb=0.; gTrim*=.4; }
 } else { c=mix(vec3(.80,.66,.40),vec3(.86,.44,.13),smoothstep(.45,1.,q.y)); float b=smoothstep(aa,-aa,abs(ey-.10)-.012)+smoothstep(aa,-aa,abs(ey-.14)-.005)+smoothstep(aa,-aa,abs(ey-.06)-.005); c=mix(c,vec3(.34,.02,.04),clamp(b,0.,1.)); }
 float wv=sin(mt.x*2200.)*sin(mt.y*2200.); c*=.93+.07*wv*smoothstep(.004,.0005,aa); c*=.86+.26*skN(vec3(mt*26.,vKind));
 diffuseColor.rgb=c; }`;

/* ------------------------------------------------------------------ throwing by hand: key poses
   All in archer space (x right, y up, -z = aim, metres, radians). A pose is one flat row of numbers, so everything blends.
   hip offset | hy cy hips, chest turn (- = wound to the right) | cp cr chest lean, roll | hp hd hr head | wr right wrist, w shaft axis (weapon head), pr elbow side,
   f finger direction (used by weight ff, else the forearm), roll 0 thumb to the head, 1 thumb to the butt | wl left wrist, pl elbow, bl back of the hand, lock = left hand on the weapon |
   fol how much it follows the aim pitch, lift right heel, sl fist moved along the shaft */
const CH = { hip: [0, 3], hy: [3, 1], cy: [4, 1], cp: [5, 1], cr: [6, 1], hp: [7, 1], hd: [8, 1], hr: [9, 1], wr: [10, 3], w: [13, 3], pr: [16, 3], f: [19, 3], ff: [22, 1], roll: [23, 1], wl: [24, 3], pl: [27, 3], bl: [30, 3], lock: [33, 1], fol: [34, 1], lift: [35, 1], sl: [36, 1] }, NC = 37;
const row = (...parts) => { const a = new Float32Array(NC); for (const p of parts) for (const k in p) { const [i, n] = CH[k]; if (n === 1) a[i] = p[k]; else for (let j = 0; j < n; j++) a[i + j] = p[k][j]; } return a; };
const STAND = { hip: [0, 0, 0], hy: -0.22, cy: -0.30, cp: -0.03, hd: -0.05, wr: [0.33, 0.95, -0.1], w: [0, 0.3, -1], pr: [0.8, -0.3, 0.6], f: [0, -1, 0], wl: [-0.30, 0.90, -0.07], pl: [-0.8, -0.2, 0.6], bl: [-1, 0.1, 0.1], fol: 0.15 };
const PROUD = { hip: [0.02, 0.004, 0], hy: 0.10, cy: 0.20, cp: 0.05, cr: 0.02, hp: 0.05, hd: 0.32, wl: [-0.265, 1.02, 0.02], pl: [-1, 0.05, 0.35], bl: [-0.9, 0.3, -0.5], fol: 0, pr: [0.8, -0.8, 0.35] };
const AIML = { wl: [-0.17, 1.50, -0.44], pl: [-0.6, -0.8, 0.1], bl: [-0.25, 1, 0.1] }; // left arm points at the mark
// t: throw keys (seconds, pose). rel: leaves the hand. back: a fresh one is taken. ease: how fast the wind up follows the finger. spring: how fast old motion fades. bob: size of the idle sway
const FAM = {
  long: { ease: 13, rel: 0.10, back: 0.70, spring: 26, bob: 1,
    idle: { ...STAND, wr: [0.33, 1.27, -0.10], w: [0.07, 0.80, -0.60], pr: [0.5, -1, 0.35], roll: 1, f: [0.4, -0.4, -0.8], ff: 0.7 },
    mid: { ...STAND, hy: -0.38, cy: -0.62, wr: [0.36, 1.46, 0.10], w: [0.02, 0.42, -0.9], pr: [0.8, -0.8, 0.3], roll: 1, f: [1, 0.35, 0], ff: 3.5, wl: [-0.30, 1.22, -0.30], pl: [-0.8, -0.6, 0.2], bl: [-0.6, 0.8, 0], fol: 0.6 },
    wind: { ...STAND, ...AIML, hip: [0.02, -0.035, 0.085], hy: -0.60, cy: -1.02, cp: 0.13, cr: -0.05, hr: -0.05, wr: [0.33, 1.60, 0.27], w: [-0.07, 0.0, -1], pr: [0.9, -0.45, 0.35], roll: 1, f: [0, 1, 0.1], ff: 0.8, fol: 0.95 },
    t: [[0.10, { ...STAND, hip: [-0.02, -0.03, -0.11], hy: 0.12, cy: 0.42, cp: -0.16, cr: 0.10, hr: 0.05, wr: [0.17, 1.72, -0.44], w: [-0.02, -0.02, -1], pr: [0.8, 0.0, 0.2], roll: 1, wl: [-0.33, 1.20, -0.16], pl: [-0.9, -0.3, 0.6], bl: [-0.7, 0.7, 0], fol: 0.95, lift: 0.55 }],
      [0.24, { ...STAND, hip: [-0.03, -0.075, -0.17], hy: 0.30, cy: 0.74, cp: -0.40, cr: 0.10, hp: -0.05, wr: [-0.12, 1.16, -0.60], w: [-0.2, -0.6, -0.7], pr: [0.8, 0.4, 0.1], roll: 1, wl: [-0.44, 1.08, 0.18], pl: [-0.6, 0.1, 1], bl: [-0.6, 0.6, 0.4], fol: 0.5, lift: 0.85 }],
      [0.44, { ...STAND, hip: [-0.02, -0.055, -0.13], hy: 0.18, cy: 0.50, cp: -0.28, wr: [-0.10, 1.00, -0.42], w: [-0.2, -0.6, -0.7], pr: [0.8, 0.0, 0.3], roll: 1, wl: [-0.42, 1.0, 0.08], pl: [-0.8, 0, 0.8], bl: [-0.8, 0.6, 0.2], fol: 0.2, lift: 0.5 }],
      [0.58, { ...STAND, hy: -0.10, cy: -0.05, cp: -0.08, wr: [0.40, 1.28, -0.24], w: [0.1, 0.5, -0.8], pr: [0.9, -0.5, 0.1], roll: 1, f: [0, 1, 0.2], ff: 0.5, lift: 0.1 }],
      [0.74, { ...STAND, hy: -0.28, cy: -0.42, cp: 0.02, wr: [0.31, 1.56, 0.12], w: [0.1, 0.9, -0.3], pr: [0.9, -0.5, 0.3], f: [0.9, 0.5, 0.3], ff: 1.8, roll: 1 }]], end: 1.12 },
  heavy: { ease: 9, rel: 0.12, back: 0.84, spring: 19, bob: 0.5,
    idle: { ...STAND, hip: [0.02, -0.01, 0.01], wr: [0.38, 0.93, -0.13], w: [0.52, 0.42, -0.80], cr: -0.03 },
    mid: { ...STAND, hip: [0.03, -0.05, 0.03], hy: -0.45, cy: -0.72, cr: -0.06, wr: [0.46, 1.34, -0.02], w: [0.12, 1.0, -0.1], pr: [0.8, -0.5, 0.4], wl: [-0.30, 1.20, -0.26], pl: [-0.8, -0.6, 0.2], bl: [-0.6, 0.8, 0], fol: 0.5 },
    wind: { ...STAND, ...AIML, wl: [-0.20, 1.44, -0.42], hip: [0.03, -0.055, 0.10], hy: -0.62, cy: -1.0, cp: 0.17, cr: -0.06, hr: -0.05, wr: [0.27, 1.68, 0.17], w: [0.14, 0.12, 1], pr: [0.9, 0.05, -0.1], fol: 0.8 },
    t: [[0.12, { ...STAND, hip: [-0.02, -0.05, -0.12], hy: 0.12, cy: 0.40, cp: -0.22, cr: 0.10, wr: [0.17, 1.66, -0.46], w: [-0.05, 0.9, -0.42], pr: [0.8, 0.0, 0.2], wl: [-0.34, 1.16, -0.12], pl: [-0.9, -0.3, 0.6], bl: [-0.7, 0.7, 0], fol: 0.9, lift: 0.6 }],
      [0.30, { ...STAND, hip: [-0.04, -0.14, -0.19], hy: 0.34, cy: 0.80, cp: -0.62, cr: 0.10, hp: -0.12, wr: [-0.10, 0.90, -0.62], w: [-0.1, -0.5, -0.9], pr: [0.8, 0.4, 0.1], wl: [-0.46, 1.10, 0.22], pl: [-0.6, 0.2, 1], bl: [-0.6, 0.6, 0.4], fol: 0.35, lift: 0.95 }],
      [0.56, { ...STAND, hip: [-0.03, -0.12, -0.15], hy: 0.22, cy: 0.58, cp: -0.48, wr: [-0.12, 0.80, -0.44], w: [-0.1, -0.5, -0.9], pr: [0.8, 0.1, 0.3], wl: [-0.44, 0.98, 0.10], pl: [-0.8, 0, 0.8], bl: [-0.8, 0.6, 0.2], fol: 0.15, lift: 0.6 }],
      [0.86, { ...STAND, hip: [0.01, -0.03, 0.02], hy: -0.32, cy: -0.55, cp: -0.05, wr: [0.33, 0.98, 0.20], w: [0.85, 0.35, 0.25], pr: [0.7, 0.2, 0.9] }]], end: 1.36 },
  flick: { ease: 20, rel: 0.07, back: 0.56, spring: 32, bob: 1,
    idle: { ...STAND, wr: [0.40, 1.15, -0.24], w: [0.05, 0.66, -0.75], pr: [0.9, -0.8, 0.4] },
    mid: null,
    wind: { ...STAND, ...AIML, wl: [-0.22, 1.36, -0.40], hip: [0.01, -0.03, 0.05], hy: -0.42, cy: -0.72, cp: 0.05, hr: -0.04, wr: [0.285, 1.565, 0.06], w: [0.08, 0.35, 0.93], pr: [0.9, -0.75, -0.05], fol: 0.9 },
    t: [[0.07, { ...STAND, hip: [0, -0.03, -0.05], hy: -0.05, cy: 0.12, cp: -0.08, wr: [0.17, 1.52, -0.47], w: [-0.05, 0.9, -0.4], pr: [0.8, -0.6, 0.1], wl: [-0.32, 1.12, -0.16], pl: [-0.9, -0.3, 0.6], bl: [-0.7, 0.7, 0], fol: 1, lift: 0.2 }],
      [0.17, { ...STAND, hip: [-0.01, -0.04, -0.07], hy: 0.05, cy: 0.30, cp: -0.17, wr: [0.05, 1.30, -0.55], w: [-0.2, -0.2, -1], pr: [0.8, -0.4, 0.1], wl: [-0.36, 1.02, 0.0], pl: [-0.8, 0, 0.8], bl: [-0.8, 0.6, 0.2], fol: 0.7, lift: 0.35 }],
      [0.32, { ...STAND, hip: [0, -0.02, -0.04], hy: -0.06, cy: 0.08, cp: -0.08, wr: [0.14, 1.12, -0.42], w: [-0.2, 0, -1], pr: [0.8, -0.6, 0.3], fol: 0.3, lift: 0.1 }],
      [0.56, { ...STAND, hy: -0.28, cy: -0.40, wr: [0.31, 0.97, 0.10], w: [-0.1, 0.5, -0.6], pr: [0.8, 0.1, 0.8] }]], end: 0.86 },
  side: { ease: 14, rel: 0.10, back: 0.66, spring: 26, bob: 1,
    idle: { ...STAND, wr: [0.39, 1.03, -0.17], w: [0.42, 0.25, -0.95], pr: [0.7, -0.3, 0.8], cr: -0.02 },
    mid: { ...STAND, hy: 0.05, cy: 0.22, wr: [0.10, 1.12, -0.44], w: [-0.8, 0.1, 0.1], pr: [0.9, 0.0, 0.1], wl: [-0.40, 1.0, 0.05], fol: 0.4 },
    wind: { ...STAND, hip: [-0.02, -0.055, 0.05], hy: 0.42, cy: 0.88, cp: -0.05, cr: 0.05, hr: 0.04, hd: 0.0, wr: [-0.30, 1.30, -0.22], w: [0.15, 0.05, 1], pr: [0.6, 0.3, -1], f: [-1, 0.05, 0.1], ff: 0.6, wl: [-0.42, 1.10, 0.27], pl: [-0.7, 0.1, 0.9], bl: [-0.6, 0.6, 0.4], fol: 0.6, lift: 0.35 },
    t: [[0.10, { ...STAND, hip: [0.02, -0.05, -0.09], hy: -0.12, cy: -0.12, cp: -0.12, wr: [0.17, 1.40, -0.56], w: [-1, 0.0, 0.12], pr: [0.9, -0.4, 0.1], f: [0, 0, -1], ff: 0.4, wl: [-0.40, 1.16, -0.10], pl: [-0.9, 0, 0.6], bl: [-0.5, 0.9, 0], fol: 0.9 }],
      [0.24, { ...STAND, hip: [0.05, -0.045, -0.09], hy: -0.48, cy: -0.80, cp: -0.08, cr: -0.07, wr: [0.66, 1.46, -0.02], w: [-0.2, 0.0, -1], pr: [0.4, -1, 0.3], f: [1, 0, 0], ff: 0.4, wl: [-0.36, 1.14, -0.24], pl: [-0.9, -0.2, 0.5], bl: [-0.6, 0.8, 0], fol: 0.6 }],
      [0.42, { ...STAND, hip: [0.03, -0.03, -0.04], hy: -0.42, cy: -0.72, cp: -0.05, cr: -0.04, wr: [0.60, 1.26, 0.10], w: [-0.2, 0.0, -1], pr: [0.4, -1, 0.5], fol: 0.3 }],
      [0.68, { ...STAND, hy: -0.30, cy: -0.46, wr: [0.32, 0.98, 0.17], w: [0.1, 0.3, -1], pr: [0.8, 0.2, 0.8] }]], end: 1.02 },
  crossbow: { ease: 13, rel: 0.0, back: 0.70, spring: 24, bob: 0.7, // w = up side of the bow, f = where the bolt goes
    idle: { ...STAND, hy: -0.30, cy: -0.44, wr: [0.23, 1.10, -0.20], w: [0.10, 0.92, -0.36], f: [-0.36, -0.36, -0.86], ff: 9, pr: [0.8, -0.7, 0.6], pl: [-0.7, -0.9, 0.1], bl: [-0.6, -0.8, 0], lock: 1 },
    mid: null,
    wind: { ...STAND, hip: [0, -0.03, 0.02], hy: -0.42, cy: -0.58, cp: -0.05, hr: -0.20, hd: -0.02, wr: [0.135, 1.36, -0.24], w: [0, 1, 0], f: [0, 0, -1], ff: 9, pr: [0.9, -0.55, 0.3], pl: [-0.5, -1, 0.1], bl: [-0.6, -0.8, 0], lock: 1, fol: 1 },
    t: [[0.045, { ...STAND, hip: [0, -0.03, 0.05], hy: -0.48, cy: -0.66, cp: 0.05, hr: -0.16, wr: [0.14, 1.39, -0.185], w: [0, 1, 0.13], f: [0, 0.13, -1], ff: 9, pr: [0.9, -0.55, 0.3], pl: [-0.5, -1, 0.1], bl: [-0.6, -0.8, 0], lock: 1, fol: 1 }],
      [0.20, { ...STAND, hip: [0, -0.03, 0.025], hy: -0.43, cy: -0.59, cp: -0.04, hr: -0.18, wr: [0.135, 1.36, -0.235], w: [0, 1, -0.01], f: [0, -0.01, -1], ff: 9, pr: [0.9, -0.55, 0.3], pl: [-0.5, -1, 0.1], bl: [-0.6, -0.8, 0], lock: 1, fol: 0.95 }],
      [0.46, { ...STAND, hy: -0.32, cy: -0.40, cp: -0.12, hp: -0.25, wr: [0.23, 1.10, -0.24], w: [0.05, 0.8, 0.45], f: [-0.25, 0.42, -0.86], ff: 9, pr: [0.8, -0.7, 0.6], wl: [-0.29, 0.92, 0.05], pl: [-0.8, 0.1, 0.8], lock: 0, fol: 0.3 }],
      [0.76, { ...STAND, hy: -0.30, cy: -0.36, cp: -0.14, hp: -0.32, wr: [0.22, 1.10, -0.22], w: [0.05, 0.85, 0.35], f: [-0.28, 0.32, -0.88], ff: 9, pr: [0.8, -0.7, 0.6], wl: [0.0, 1.25, -0.34], pl: [-0.8, -0.7, 0.2], bl: [-0.6, 0.8, 0], lock: 0, fol: 0.2 }]], end: 1.14 },
};
// fam, hold point in the weapon, turn of the grip in the weapon plane, own changes to the family poses. b = bounding box, k = look
const HOLD = {
  spear: { fam: 'long' }, trident: { fam: 'long' },
  axe: { fam: 'heavy', at: b => [0, lerp(b.min.y, b.max.y, 0.2)] },
  hammer: { fam: 'heavy', ease: 6.5, rel: 0.135, slow: 1.16, spring: 15, at: b => [0, lerp(b.min.y, b.max.y, 0.2)],
    idle: { hip: [0.03, -0.015, 0.02], cr: -0.045, wr: [0.27, 1.23, -0.24], w: [0.07, 0.72, 0.69], pr: [0.6, -1, 0.1] }, mid: { wr: [0.36, 1.42, -0.12], w: [0.1, 0.75, 0.6], pr: [0.9, -0.6, 0.1] } },
  star: { fam: 'flick', turn: Math.PI / 2, at: b => [0, b.min.y * 0.80], idle: { w: [0.35, -0.6, 0.75], f: [0.25, 0.9, -0.5], ff: 1.6 } },
  dagger: { fam: 'flick', at: (b, k) => [0, -0.07 * [1, 1.1, 1.15][k]] },
  ring: { fam: 'side', turn: Math.PI / 2, at: b => [0, b.min.y + 0.03] },
  boomerang: { fam: 'side', turn: -0.84, at: b => [b.min.x * 0.80, b.min.y * 0.62] },
  bolt: { fam: 'crossbow' },
};
const PICKS = { // showing it off: weapon on the camera side, flat face to the camera
  heavy: { ...PROUD, wr: [0.47, 1.17, -0.20], w: [0.10, 1, -0.02], f: [0.9, 0.1, -0.42], ff: 2 },
  flick: { ...PROUD, wr: [0.42, 1.36, -0.28], w: [0.12, 1, 0], f: [0.85, 0.2, -0.45], ff: 2, pr: [0.6, -1, 0.1] },
  flat: { ...PROUD, wr: [0.41, 1.34, -0.30], w: [0.92, 0, -0.38], f: [0.05, 1, 0], ff: 3, pr: [0.6, -1, 0.1] },
  crossbow: { ...PROUD, wr: [0.40, 1.16, -0.26], w: [-0.42, 0.10, -0.9], f: [0.12, 1, 0.05], ff: 9 },
};
function hermite(ts, rows, t, o) { // smooth curve through all throw keys, still at both ends
  const n = ts.length; let i = 0; while (i < n - 2 && t > ts[i + 1]) i++;
  const a = rows[i], b = rows[i + 1], z = rows[Math.max(0, i - 1)], d = rows[Math.min(n - 1, i + 2)], h = ts[i + 1] - ts[i], u = clamp((t - ts[i]) / h, 0, 1), u2 = u * u, u3 = u2 * u;
  const ka = i ? h / (ts[i + 1] - ts[i - 1]) : 0, kb = i < n - 2 ? h / (ts[i + 2] - ts[i]) : 0, h1 = 2 * u3 - 3 * u2 + 1, h2 = u3 - 2 * u2 + u, h3 = 3 * u2 - 2 * u3, h4 = u3 - u2;
  for (let c = 0; c < NC; c++) o[c] = a[c] * h1 + (b[c] - z[c]) * ka * h2 + b[c] * h3 + (d[c] - a[c]) * kb * h4;
}
const rigs = new Map(); // one per weapon and look, made at its first use
function throwRig(def, k) {
  const key = def.id + k; if (rigs.has(key)) return rigs.get(key);
  const geo = weaponGeometry(def.id, k); if (!geo.boundingBox) geo.computeBoundingBox();
  const b = geo.boundingBox, H = HOLD[def.id] || HOLD.spear, F = FAM[H.fam], slow = H.slow || 1, at = H.at ? H.at(b, k) : [0, 0], turn = H.turn || 0, long = H.fam === 'long', xb = H.fam === 'crossbow';
  const idle = row(F.idle, H.idle || {}), wind = row(F.wind, H.wind || {}), mid = F.mid ? row(F.mid, H.mid || {}) : row().map((_, i) => (idle[i] + wind[i]) / 2);
  const len = b.max.y - b.min.y, lean = Math.acos(clamp(2.16 / len, 0.6, 0.985)), s = 1.20 / Math.cos(lean); // long shafts lean so that the head stays in the picture
  const pick = long ? row({ ...PROUD, wr: [0.46, 1.20, -0.24], w: [Math.sin(lean), Math.cos(lean), -0.03], f: [0.75, 0.0, -0.66], ff: 2, sl: b.min.y + s }) : row(PICKS[xb ? 'crossbow' : H.fam === 'heavy' ? 'heavy' : turn ? 'flat' : 'flick']);
  const L = new THREE.Matrix4(); if (xb) L.makeBasis(V(0, 1, 0), V(0, 0, 1), V(1, 0, 0)); else L.makeRotationZ(turn);
  const r = { id: def.id, k, geo, box: b, fam: H.fam, xb, spin: def.spin, rate: def.rate || 0, idle, mid, wind, pick, ts: [0, ...F.t.map(q => q[0] * slow), F.end * slow], rows: [wind, ...F.t.map(q => row(q[1])), idle], rel: H.rel || F.rel, back: F.back * slow, end: F.end * slow, ease: H.ease || F.ease, spring: H.spring || F.spring, bob: F.bob,
    at: xb ? V(0, -0.02, -0.055) : V(at[0], at[1], 0), axis: V(-Math.sin(turn), Math.cos(turn), 0), qInv: new THREE.Quaternion().setFromRotationMatrix(L).invert(),
    mid0: def.spin === 'tumble' ? lerp(b.min.y, b.max.y, 0.72) : 0 };
  rigs.set(key, r); return r;
}

/* ------------------------------------------------------------------ module */
export function createArcher(ctx) {
  const U = ctx.U, root = new THREE.Group(); root.name = 'archer'; ctx.scene.add(root);
  const mat = craftMaterial(ctx, { key: 'std' }), G = mat.userData.u;
  const bones = RESTP.map((p, i) => { const b = new THREE.Bone(); b.position.copy(p); root.add(b); return b; });
  const skel = new THREE.Skeleton(bones, RESTP.map(p => new THREE.Matrix4().makeTranslation(-p.x, -p.y, -p.z)));
  const body = new THREE.SkinnedMesh(buildBody(), mat); body.bind(skel, new THREE.Matrix4()); body.frustumCulled = false; body.castShadow = body.receiveShadow = true; body.renderOrder = -2; root.add(body); // archer first: hides the most per triangle
  { const g = body.geometry, u = g.userData; let was = null; body.onBeforeShadow = () => { was = g.index; g.setIndex(u.lo); }; body.onAfterShadow = () => { g.setIndex(was); }; }
  const B = n => bones[RB[n]], R = n => RESTP[RB[n]];
  const bHips = B('hips'), bChest = B('chest'), bHead = B('head'), bBow = B('bow');
  const arm = { L: [B('uaL'), B('faL'), B('haL')], R: [B('uaR'), B('faR'), B('haR')] }, leg = { L: [B('thL'), B('shL'), B('ftL')], R: [B('thR'), B('shR'), B('ftR')] };
  const limbs = { U: [], D: [] }; for (const s of ['U', 'D']) for (let k = 1; k <= KJ; k++) limbs[s].push(B(s + k));

  // string: camera facing ribbon
  const SN = 25, sPos = new Float32Array(SN * 6), sGeo = new THREE.BufferGeometry(); { const ix = []; for (let i = 0; i < SN - 1; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } sGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3).setUsage(THREE.DynamicDrawUsage)); sGeo.setIndex(ix); }
  const sMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.9, 0.86, 0.7), side: THREE.DoubleSide, fog: false }), string = new THREE.Mesh(sGeo, sMat); string.frustumCulled = false; ctx.scene.add(string);

  const nocked = makeArrow(ctx); nocked.name = 'nocked'; nocked.frustumCulled = false; root.add(nocked);
  const arrow = makeArrow(ctx); arrow.visible = false; arrow.frustumCulled = false; ctx.scene.add(arrow);

  /* cloth: cape + two scarf tails in one mesh */
  const capePins = []; const CC = 13, CR = 15; for (let i = 0; i < CC; i++) { const u = i / (CC - 1), a = lerp(-1.02, 1.36, u), f = 0.006 * Math.cos(u * TAU * 3); capePins.push(V(Math.sin(a) * (0.205 + f), 1.415 - 0.02 * Math.cos(a) - 0.012 * Math.abs(Math.sin(a)), 0.008 + Math.cos(a) * (0.150 + f))); }
  const capeLen = u => 1.13 + 0.10 * Math.cos(u * TAU * 2) - 0.10 * Math.abs(u - 0.5);
  const sc = (x0, w) => [V(x0 - w / 2, 1.522, 0.142), V(x0, 1.518, 0.150), V(x0 + w / 2, 1.522, 0.142)];
  const cloths = [{ c: new Cloth(CC, CR, capePins, 0.96, capeLen, 0.06), kind: 0, w: 1.0, len: 1.13, k: 2.1, g: 6.6 }, { c: new Cloth(3, 13, sc(-0.06, 0.055), 0.095, 0.95, 0.12), kind: 1, w: 0.09, len: 0.95, k: 4.4, g: 3.9 }, { c: new Cloth(3, 11, sc(0.015, 0.05), 0.08, 0.72, 0.12), kind: 1, w: 0.078, len: 0.72, k: 4.8, g: 4.0 }];
  let nv = 0; const idx = []; for (const o of cloths) { o.off = nv; const a = o.c.c * 2 - 1, b = o.c.r * 2 - 1; for (let j = 0; j < b - 1; j++) for (let i = 0; i < a - 1; i++) { const q = nv + j * a + i; idx.push(q, q + a, q + 1, q + 1, q + a, q + a + 1); } nv += a * b; }
  const cP = new Float32Array(nv * 3), cN = new Float32Array(nv * 3), cUv = new Float32Array(nv * 4), cK = new Float32Array(nv), cM = new Float32Array(nv * 4), cC = new Float32Array(nv * 3).fill(1), cT = new Float32Array(3 * 25 * 29);
  for (const o of cloths) { const a = o.c.c * 2 - 1, b = o.c.r * 2 - 1; for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) { const q = o.off + j * a + i; cUv.set([i / (a - 1), j / (b - 1), o.w * (o.kind ? lerp(0.7, 1.05, j / b) : lerp(0.55, 0.96, Math.pow(j / (b - 1), 0.8))), o.kind ? o.len : capeLen(i / (a - 1))], q * 4); cK[q] = o.kind; cM.set([0.9, 0, 0, 0], q * 4); } }
  const cg = new THREE.BufferGeometry(); const aP = new THREE.BufferAttribute(cP, 3).setUsage(THREE.DynamicDrawUsage), aN = new THREE.BufferAttribute(cN, 3).setUsage(THREE.DynamicDrawUsage);
  cg.setAttribute('position', aP); cg.setAttribute('normal', aN); cg.setAttribute('aCl', new THREE.BufferAttribute(cUv, 4)); cg.setAttribute('aKind', new THREE.BufferAttribute(cK, 1)); cg.setAttribute('aMat', new THREE.BufferAttribute(cM, 4)); cg.setAttribute('color', new THREE.BufferAttribute(cC, 3)); cg.setIndex(idx);
  const cMat = craftMaterial(ctx, { key: 'cloth', side: THREE.DoubleSide, trans: 0.26, rim: 0.6, vPars: 'attribute vec4 aCl; attribute float aKind; varying vec4 vCl; varying float vKind;', vBegin: 'vCl=aCl; vKind=aKind;', fPars: 'varying vec4 vCl; varying float vKind; float gTrim=0., gEmb=0.;', fColor: CLOTH_FC, fEmit: 'if(vKind>.5&&vCl.w*(1.-vCl.y)<.055*(1.-abs(vCl.x*2.-1.))) discard; totalEmissiveRadiance+=uRuneCol*gEmb*uGlow*.8; metalnessFactor=gTrim*.55; roughnessFactor=mix(roughnessFactor,.42,gTrim);' });
  const cloth = new THREE.Mesh(cg, cMat); cloth.frustumCulled = false; cloth.castShadow = cloth.receiveShadow = true; cloth.renderOrder = -2; ctx.scene.add(cloth);

  /* stuck arrows */
  const NST = 12, stuck = new THREE.InstancedMesh(arrowGeometry(), arrowMat, NST); stuck.frustumCulled = false; stuck.castShadow = true; stuck.count = 0; ctx.scene.add(stuck);
  const st = []; for (let i = 0; i < NST; i++) st.push({ on: false, t: 9, pos: V(0, 0, 0), q: new THREE.Quaternion(), ax: V(1, 0, 0) }); let stN = 0;
  const m4 = new THREE.Matrix4(), one = V(1, 1, 1), zero = new THREE.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < NST; i++) stuck.setMatrixAt(i, zero);

  /* state */
  let station = 0, yaw = 0, pitch = 0, power = 0, drawV = 0, raise = 0.35, relT = 9, hand = 1, wob = 0, kick = 0, vis = true, tier = 2, simAcc = 0, settle = 60, spin = 0, lastYaw = 0, bend = 0;
  const base = V(0, 0, 0), footBase = base, rB = V(0, 0, 0), feet = { L: { p: V(0, 0, 0), a: V(0, 0, 0), b: V(0, 0, 0), t: 1, y: 0, ya: 0, yb: 0 }, R: { p: V(0, 0, 0), a: V(0, 0, 0), b: V(0, 0, 0), t: 1, y: 0, ya: 0, yb: 0 } };
  const FOOT = { L: [-0.13, -0.21, -0.55], R: [0.13, 0.19, -1.1] }; // local x, z, turn
  /* fly mode: riding a cloud. ride = live { x, y, z, yaw, lean } or null (on foot: nothing below is used). rr 1 = loose surfer stance, 0 = aiming stance */
  let ride = null, rr = 0, dip = 0, rLean = 0, rYaw = 0, rPitch = 0, rT = 0, rvx = 0, rlx = 0;
  const RFOOT = { L: [-0.23, -0.29, -0.45], R: [0.25, 0.27, -1.15] }, rA = V(0, 0, 0), rQ = new THREE.Quaternion(), rE = new THREE.Euler();
  const CHIN = V(0.055, 1.505, -0.035), LOW = V(0.03, 1.17, -0.10), GD = 0.70;
  const v = []; for (let i = 0; i < 24; i++) v.push(V(0, 0, 0)); const [chin, dir, gp, nock, shL, shR, wL, wR, el, pole, a1, a2, a3, a4, a5, bx, by, bz, up, tmp, hp, kn, tm, tq] = v;
  const q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), qBow = new THREE.Quaternion(), qChest = new THREE.Quaternion(), eu = new THREE.Euler(), mb = new THREE.Matrix4(), mw = new THREE.Matrix4(), X = V(1, 0, 0), FWD = V(0, 0, -1), UP = V(0, 1, 0);
  const caps = new Float32Array(7 * 7);

  /* ---- thrown weapons: P = pose on screen, off = old motion that fades out, so no change of plan ever makes a jump */
  let wOn = false, rig = null, picking = false, wind = 0, clipT = 9, spT = 0, spW = 20, was = '', calm = true, swapT = 0, growT = 1, held = null, xbow = null, handS = 1, pile = null, fresh = null, liveS = null, wI = -1, wJ = -1;
  const P = new Float32Array(NC), T0 = new Float32Array(NC), off = new Float32Array(NC), handP = V(0, 0, 0), handQ = new THREE.Quaternion(), relP = V(0, 0, 0), relQ = new THREE.Quaternion(), qGrip = new THREE.Quaternion(), qWas = new THREE.Quaternion();
  const fly = { id: 0, geo: null, box: null, spin: 'none', rate: 0, t: 9, rel: 0, a: 0, mid0: 0, pos: V(0, 0, 0), dir: V(0, 0, -1) };
  const f1 = V(0, 0, 0), f2 = V(0, 0, 0), f3 = V(0, 0, 0), f4 = V(0, 0, 0), qf = new THREE.Quaternion(), qg = new THREE.Quaternion(), mf = new THREE.Matrix4(), ZAX = V(0, 0, 1);
  const bowBones = [bBow, ...limbs.U, ...limbs.D], bodyBones = [bHips, bChest, bHead, ...arm.L, ...arm.R, ...leg.L, ...leg.R, B('qv')], snapP = bodyBones.map(() => V(0, 0, 0)), snapQ = bodyBones.map(() => new THREE.Quaternion());
  const get3 = (a, i, o) => o.set(a[i], a[i + 1], a[i + 2]);
  function take() { // follow the armory
    const A = ctx.api.armory, i = A?.i || 0, j = A?.j || 0; if (i === wI && j === wJ) return; const first = wI < 0, from = wOn; wI = i; wJ = j;
    if (!i) { wOn = false; if (held) held.visible = false; if (xbow) xbow.visible = false; string.visible = vis; if (!from) return;
      for (let k = 0; k < bodyBones.length; k++) { snapP[k].copy(bodyBones[k].position); snapQ[k].copy(bodyBones[k].quaternion); } swapT = 0.32; for (const b of [arm.L[2], arm.R[2], B('qv')]) b.scale.setScalar(1); B('gL').scale.setScalar(0); B('gR').scale.setScalar(0); return; }
    rig = throwRig(A.def, j); wOn = true; growT = first ? 1 : 0;
    if (!held) { held = makeWeapon(A.def.id, j, ctx); held.frustumCulled = false; root.add(held); }
    held.geometry = rig.geo; held.visible = true; if (rig.xb && !xbow) { xbow = makeCrossbow(ctx); xbow.frustumCulled = false; root.add(xbow); } if (xbow) xbow.visible = rig.xb;
    if (!from) { // the bow goes away: hand poses start from where the bow pose left the body
      string.visible = nocked.visible = false; swapT = 0; clipT = 9; wind = 0; for (const b of bowBones) b.scale.setScalar(0); for (const b of [arm.L[2], arm.R[2]]) b.scale.setScalar(0); B('gL').scale.setScalar(1); B('gR').scale.setScalar(1);
      if (first) calm = true; else { P.set(rig.idle); for (const [k, b] of [[CH.wr[0], arm.R[2]], [CH.wl[0], arm.L[2]]]) { P[k] = b.position.x; P[k + 1] = b.position.y; P[k + 2] = b.position.z; } P[CH.hy[0]] = -lerp(0.32, 0.62, raise) * 0.72; P[CH.cy[0]] = -lerp(0.32, 0.62, raise); P[CH.lock[0]] = 0; P[CH.pl[0]] = -0.75; P[CH.pl[0] + 1] = -0.55; P[CH.pl[0] + 2] = 0.25; P[CH.pr[0]] = 0.7; P[CH.pr[0] + 1] = -0.4; P[CH.pr[0] + 2] = 0.55; }
    }
    was = ''; B('qv').scale.setScalar(rig.xb ? 1 : 0); // arrows make no sense next to an axe
    if (!pile) { pile = new THREE.Mesh(new THREE.BufferGeometry(), weaponMaterial(ctx)); fresh = new THREE.Mesh(rig.geo, weaponMaterial(ctx)); for (const m of [pile, fresh]) { m.frustumCulled = false; m.castShadow = true; m.visible = false; ctx.scene.add(m); } pile.onBeforeShadow = () => pile.geometry.setDrawRange(0, pileS); pile.onAfterShadow = () => pile.geometry.setDrawRange(0, pileN); }
  }
  function bowSwap(dt) { // a thrown weapon was put away: the arms move over and the bow grows into the hand
    swapT = Math.max(0, swapT - dt); const k = smooth(0.32, 0, swapT); for (let i = 0; i < bodyBones.length; i++) { const b = bodyBones[i]; b.position.lerpVectors(snapP[i], b.position, k); b.quaternion.slerpQuaternions(snapQ[i], b.quaternion, k); }
    const s = Math.max(0.001, k); a3.copy(bBow.position); for (const b of bowBones) { b.scale.setScalar(swapT ? s : 1); b.position.sub(a3).multiplyScalar(s).add(a3); } if (swapT) nocked.visible = false;
  }
  function throwIt() {
    clipT = 0; const r = rig; fly.id = 1; fly.geo = r.geo; fly.box = r.box; fly.spin = r.spin; fly.rate = r.rate; fly.mid0 = r.mid0; fly.t = 0; fly.a = 0; fly.rel = r.rel;
    if (arrow.geometry !== r.geo) arrow.geometry = r.geo; arrow.material = weaponMaterial(ctx);
  }
  function flyPose() { // true path; the first moments ride in the hand and then glide over to it
    const s = fly.spin; f1.copy(fly.dir); f2.crossVectors(f1, UP); if (f2.lengthSq() < 1e-5) f2.set(1, 0, 0); f2.normalize(); f3.crossVectors(f2, f1); // right, up
    if (s === 'tumble') { f4.copy(f1).multiplyScalar(0.72).addScaledVector(f2, 0.694); f2.multiplyScalar(0.72).addScaledVector(f1, -0.694); mf.makeBasis(f4, f3, f2); /* turned 44 degrees: the camera behind sees the face, not a thin edge */ qf.setFromRotationMatrix(mf); qf.multiply(qg.setFromAxisAngle(ZAX, -fly.a)); f4.set(0, -fly.mid0, 0).applyQuaternion(qf).add(fly.pos).addScaledVector(f1, -0.15); }
    else if (s === 'flat') { f4.copy(f3).multiplyScalar(0.88).addScaledVector(f2, 0.32).addScaledVector(f1, -0.36).normalize(); f3.crossVectors(f4, f2).normalize(); f2.crossVectors(f3, f4); mf.makeBasis(f2, f3, f4); qf.setFromRotationMatrix(mf); qf.multiply(qg.setFromAxisAngle(ZAX, fly.a)); f4.copy(fly.pos).addScaledVector(f1, -0.1); }
    else { mf.makeBasis(f2, f1, f3); qf.setFromRotationMatrix(mf); f4.copy(fly.pos).addScaledVector(f1, -fly.box.max.y); }
    if (vis && wOn && fly.t < 0.2) {
      if (fly.t <= fly.rel) { relP.copy(handP); relQ.copy(handQ); arrow.position.copy(handP); arrow.quaternion.copy(handQ); return; }
      const u = (fly.t - fly.rel) / (0.2 - fly.rel), k = u * u * (2 - u); arrow.position.lerpVectors(relP, f4, k); arrow.quaternion.slerpQuaternions(relQ, qf, smooth(0, 0.8, u)); return;
    }
    arrow.position.copy(f4); arrow.quaternion.copy(qf);
  }

  /* weapons that stay in the ground: the newest shivers alone, the others are baked into one mesh (2 draw calls for all) */
  let pileN = 0, pileS = 0; // vertices in use, and how many of them (the newest 4 weapons) cast a shadow
  function pack() { // write all resting weapons one after the other, newest first
    let n = 0; pileS = 0; for (const s of st) if (s.baked) n += s.g.attributes.position.count; pile.visible = n > 0; pileN = n; if (!n) return;
    if (!pile.geometry.attributes.position || pile.geometry.attributes.position.count < n) { pile.geometry.dispose(); const g = pile.geometry = new THREE.BufferGeometry(), cap = Math.ceil(n * 1.6); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(cap * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(cap * 3), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(cap * 3), 3)); g.setAttribute('aMat', new THREE.BufferAttribute(new Float32Array(cap * 4), 4)); }
    const A = pile.geometry.attributes, p = A.position.array, nn = A.normal.array; let o = 0, k4 = 0;
    for (let k = 1; k <= NST; k++) { const s = st[(stN + NST - k) % NST]; if (!s.baked) continue; const g = s.g.attributes, P0 = g.position.array, N0 = g.normal.array, c = g.position.count, e = m4.compose(s.pos, s.q, one).elements;
      for (let i = 0; i < c * 3; i += 3) { const x = P0[i], y = P0[i + 1], z = P0[i + 2], u = N0[i], v0 = N0[i + 1], w = N0[i + 2], q = o * 3 + i;
        p[q] = e[0] * x + e[4] * y + e[8] * z + e[12]; p[q + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; p[q + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; nn[q] = e[0] * u + e[4] * v0 + e[8] * w; nn[q + 1] = e[1] * u + e[5] * v0 + e[9] * w; nn[q + 2] = e[2] * u + e[6] * v0 + e[10] * w; }
      A.color.array.set(g.color.array, o * 3); A.aMat.array.set(g.aMat.array, o * 4); o += c; if (++k4 <= 4) pileS = o; }
    for (const k in A) { const a = A[k]; a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; } pile.geometry.setDrawRange(0, n);
  }
  function dropSlot(s) { if (s === liveS) { liveS = null; fresh.visible = false; } s.g = null; if (s.baked) { s.baked = false; pack(); } }
  function bake(s) { if (s === liveS) { liveS = null; fresh.visible = false; } s.baked = true; pack(); } // shiver over
  function shiver(s) { if (s !== liveS) { s.t = 9; return; } q1.setFromAxisAngle(s.ax, 0.05 * Math.exp(-6 * s.t) * Math.sin(s.t * 55)); fresh.quaternion.copy(s.q).premultiply(q1); fresh.position.copy(s.pos).sub(s.hit).applyQuaternion(q1).add(s.hit); if (s.t > 1.2) bake(s); }
  function stickIt(s, pos, d) { // d = unit flight direction
    if (liveS) bake(liveS); const b = fly.box, roll = (((stN * 7) % 5) - 2) * 0.09; s.g = fly.geo; s.baked = false; s.t = 0; (s.hit ||= V(0, 0, 0)).copy(pos);
    f2.crossVectors(d, UP); if (f2.lengthSq() < 1e-4) f2.set(1, 0, 0); f2.normalize(); f3.crossVectors(f2, d); s.ax.copy(f2); // right, up
    if (fly.spin === 'tumble') { // head dug in, handle up and back towards the thrower
      f4.copy(d).multiplyScalar(0.62).addScaledVector(f3, -0.70).addScaledVector(f2, roll).normalize(); f1.copy(d).addScaledVector(f4, -d.dot(f4)).normalize(); f2.crossVectors(f1, f4); mf.makeBasis(f1, f4, f2); s.q.setFromRotationMatrix(mf);
      f4.set(b.max.x - 0.10, lerp(b.min.y, b.max.y, 0.84), 0).applyQuaternion(s.q); s.pos.copy(pos).sub(f4);
    } else if (fly.spin === 'flat') { // on edge, one side in the ground
      const wing = b.max.x > b.max.y * 1.5; f4.copy(f3).multiplyScalar(0.45 + roll).addScaledVector(f2, 0.9).normalize(); f1.crossVectors(d, f4).normalize(); mf.makeBasis(f1, d, f4.crossVectors(f1, d)); s.q.setFromRotationMatrix(mf);
      if (wing) s.q.multiply(q1.setFromAxisAngle(ZAX, 2.2)); s.pos.copy(pos).addScaledVector(d, -(wing ? b.max.x * 0.72 : b.max.y * 0.55));
    } else { mf.makeBasis(f2, d, f3); s.q.setFromRotationMatrix(mf); s.q.multiply(q1.setFromAxisAngle(UP, roll * 3)); s.pos.copy(pos).addScaledVector(d, Math.min(0.2, (b.max.y - b.min.y) * 0.2) - b.max.y); }
    liveS = s; fresh.geometry = s.g; fresh.visible = true; fresh.position.copy(s.pos); fresh.quaternion.copy(s.q); return s;
  }

  function poseW(dt) {
    const t = ctx.time || 0, r = rig, pull = power > 0.001, k1 = 1 - Math.exp(-r.ease * dt); root.position.copy(base); root.rotation.y = yaw; if (ride) rideRoot(); root.updateMatrixWorld(true);
    clipT += dt; if (pull && clipT > 0.3) clipT = 9; const mode = picking ? 'pick' : clipT < r.end ? 'throw' : 'aim';
    wind += ((mode === 'aim' ? power : 0) - wind) * k1; if (mode === 'throw') wind = 0;
    if (mode === 'pick') T0.set(r.pick); else if (mode === 'throw') hermite(r.ts, r.rows, clipT, T0); else { const e = wind, a = (1 - e) * (1 - e), b = 2 * e * (1 - e), c = e * e; for (let i = 0; i < NC; i++) T0[i] = r.idle[i] * a + r.mid[i] * b + r.wind[i] * c; }
    if (mode !== was) { if (calm) off.fill(0); else for (let i = 0; i < NC; i++) off[i] = P[i] - T0[i]; qWas.copy(qGrip); spT = 0; spW = mode === 'throw' ? r.spring : was === 'throw' ? 14 : 9; was = mode; calm = false; } else spT += dt;
    const fade = (1 + spW * spT) * Math.exp(-spW * spT); for (let i = 0; i < NC; i++) P[i] = T0[i] + off[i] * fade;
    growT = Math.min(1, growT + dt / 0.28);
    // small life: breath, slow weight shift, strain at full pull
    const br = Math.sin(t * 1.7), idle = mode === 'throw' ? 0 : 1 - wind, sway = Math.sin(t * 0.7) * idle, strain = wind * wind * (r.ease < 11 ? 0.0035 : 0.0012), jit = strain * (Math.sin(t * 47) + Math.sin(t * 61 + 1)) * 0.5;
    const pf = pitch * P[CH.fol[0]], cy = P[CH.cy[0]], hy = P[CH.hy[0]];
    hp.set(P[0] + 0.012 * sway, HIPY - 0.018 + P[1] + br * 0.003, P[2]); bHips.position.copy(hp); eu.set(P[CH.cp[0]] * 0.25, hy, P[CH.cr[0]] * 0.4); bHips.quaternion.setFromEuler(eu); B('qv').position.copy(hp); B('qv').quaternion.copy(bHips.quaternion);
    eu.set(P[CH.cp[0]] + pf * 0.32 + br * 0.008 - 0.16 * rr, 0, P[CH.cr[0]] + 0.012 * sway - 0.35 * rLean * rr); q1.setFromEuler(eu); q2.setFromAxisAngle(UP, cy); qChest.copy(q1).multiply(q2); a3.set(0, 0.19, 0).applyQuaternion(q1); bChest.position.copy(hp).add(a3); bChest.quaternion.copy(qChest);
    a3.set(0, 0.38, 0).applyQuaternion(qChest).add(bChest.position); bHead.position.copy(a3); eu.set(P[CH.hp[0]] + pf * 0.8 + 0.02 * br * idle, P[CH.hd[0]] + 0.09 * Math.sin(t * 0.31) * idle, P[CH.hr[0]]); bHead.quaternion.setFromEuler(eu);
    // targets turn with the aim pitch about the shoulders, and move with the hips
    q2.setFromAxisAngle(X, pf); turn(CH.wr[0], wR); turn(CH.wl[0], wL); if (rr > 0) { if (!r.xb) wL.lerp(rA.set(-0.63 - 0.05 * rLean, 1.14 + 0.28 * rLean + 0.02 * Math.sin(rT * 1.55), -0.16), rr); wR.x += 0.10 * rr * (r.xb ? 0 : 1); } wR.y += (br * 0.005 + sway * 0.004) * r.bob + jit; wR.x += jit; wL.y += br * 0.004 - jit * 0.6;
    sh('R', wR.y, shR); sh('L', wL.y, shL);
    // right arm, fist, weapon
    get3(P, CH.pr[0], pole); reach(shR, wR); ik(shR, wR, UA, FA, pole, el); limb(arm.R, shR, wR); arm.R[2].position.copy(wR);
    get3(T0, CH.w[0], a4).applyQuaternion(q2); a4.x += 0.02 * sway * r.bob; a4.z += 0.015 * br * r.bob * idle; a4.normalize(); // shaft
    get3(T0, CH.f[0], a5).applyQuaternion(q2).multiplyScalar(T0[CH.ff[0]]); a5.add(tmp.copy(wR).sub(el).normalize()); a5.addScaledVector(a4, -a5.dot(a4)); if (a5.lengthSq() < 1e-4) a5.set(-a4.y, a4.x, 0); a5.normalize(); // fingers
    up.crossVectors(a5, a4); mb.makeBasis(a5, a4, up); qGrip.setFromRotationMatrix(mb); if (fade > 0.002) { qGrip.slerp(qWas, fade); a5.set(1, 0, 0).applyQuaternion(qGrip); a4.set(0, 1, 0).applyQuaternion(qGrip); up.set(0, 0, 1).applyQuaternion(qGrip); } // up = flat face of the weapon. Turns the short way after a change of plan
    { const c = Math.cos(Math.PI * P[CH.roll[0]]), s = Math.sin(Math.PI * P[CH.roll[0]]); bx.copy(a4).multiplyScalar(-c).addScaledVector(up, -s); by.copy(a5).negate(); bz.crossVectors(bx, by); mb.makeBasis(bx, by, bz); const g = B('gR'); g.position.copy(wR); g.quaternion.setFromRotationMatrix(mb); tm.copy(GRIP).applyQuaternion(g.quaternion).add(wR); }
    qBow.copy(qGrip).multiply(r.qInv); const g1 = smooth(0, 1, growT); tq.copy(r.at).addScaledVector(r.axis, P[CH.sl[0]] * (r.xb ? 0 : 1)).multiplyScalar(g1).applyQuaternion(qBow); nock.copy(tm).sub(tq); // weapon origin
    let s = g1; if (mode === 'throw') s = clipT < r.back ? 0 : smooth(r.back, r.back + 0.2, clipT);
    if (r.xb) { xbow.position.copy(nock); xbow.quaternion.copy(qBow); xbow.scale.setScalar(Math.max(0.001, g1)); a3.set(0, 0.13, 0.036).multiplyScalar(g1).applyQuaternion(qBow); held.position.copy(nock).add(a3); }
    else { if (s < g1) { tq.multiplyScalar(s); nock.copy(tm).sub(tq); } held.position.copy(nock); }
    held.quaternion.copy(qBow); held.scale.setScalar(Math.max(0.001, s)); held.visible = s > 0.01;
    if (mode !== 'throw' || clipT <= r.rel + 0.04) { const e = root.quaternion; handQ.copy(e).multiply(qBow); if (r.xb) handP.copy(held.position); else { tq.copy(r.at).applyQuaternion(qBow); handP.copy(tm).sub(tq); } handP.applyQuaternion(e).add(root.position); }
    // left arm: free for balance, or on the fore end of the crossbow
    if (r.xb && P[CH.lock[0]] > 0.001) { a3.set(-0.015, 0.20, -0.075).applyQuaternion(qBow).add(nock); a1.set(-0.35, -0.75, 0.1).applyQuaternion(qBow).multiplyScalar(0.035); a3.add(a1); wL.lerp(a3, clamp(P[CH.lock[0]], 0, 1)); }
    get3(P, CH.pl[0], pole); reach(shL, wL); ik(shL, wL, UA, FA, pole, el); limb(arm.L, shL, wL); arm.L[2].position.copy(wL);
    a3.copy(wL).sub(el).normalize(); if (r.xb) a3.addScaledVector(tmp.set(0.4, 0.75, 0).applyQuaternion(q2), clamp(P[CH.lock[0]], 0, 1)); a3.normalize().add(wL); get3(P, CH.bl[0], up); seg(B('gL'), wL, a3, up);
    legs(dt, Math.max(0, P[CH.lift[0]]));
  }
  function turn(i, o) { get3(P, i, o); o.y -= 1.38; o.applyQuaternion(q2); o.y += 1.38 + P[1] * 0.5; o.z += P[2] * 0.3; }
  function sh(k, y, o) { o.copy(R(k === 'L' ? 'uaL' : 'uaR')).sub(R('chest')); o.y += 0.035 * smooth(1.35, 1.7, y); o.applyQuaternion(qChest).add(bChest.position); }
  function limb(b, s, w) { f1.copy(el).sub(w); seg(b[0], s, el, f1); f1.copy(el).sub(s); seg(b[1], el, w, f1); } // sleeve twist follows the bend of the elbow, so it never flips over
  function reach(s, w) { a1.copy(w).sub(s); const d = a1.length(), m = UA + FA - 0.006; if (d > m) w.copy(s).addScaledVector(a1, m / d); }


  const localDir = (p, o) => o.set(0, Math.sin(p), -Math.cos(p));
  function seg(b, from, to, back) { // bone at `from`, local -Y towards `to`, local +Z near `back`
    by.copy(from).sub(to).normalize(); bx.crossVectors(by, back).normalize(); bz.crossVectors(bx, by); mb.makeBasis(bx, by, bz); b.position.copy(from); b.quaternion.setFromRotationMatrix(mb); }
  function ik(s, t, l1, l2, pl, out) { // elbow
    a1.copy(t).sub(s); let d = a1.length(); a1.multiplyScalar(1 / (d + 1e-6)); d = clamp(d, Math.abs(l1 - l2) + 0.02, l1 + l2 - 0.002); const c = (l1 * l1 + d * d - l2 * l2) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - c * c)); a2.copy(pl).addScaledVector(a1, -pl.dot(a1)).normalize(); out.copy(s).addScaledVector(a1, c).addScaledVector(a2, h); return d; }
  function rideGoal(k, o) { const f = RFOOT[k], c = Math.cos(yaw), s = Math.sin(yaw), x = f[0] * c + f[1] * s; return o.set(base.x + x, base.y - 0.02 - x * Math.tan(rLean), base.z - f[0] * s + f[1] * c); } // boots stay on the tilted cloud
  function footGoal(k, o) { if (ride) return rideGoal(k, o); const f = FOOT[k], c = Math.cos(yaw), s = Math.sin(yaw); o.set(base.x + f[0] * c + f[1] * s, 0, base.z - f[0] * s + f[1] * c); const g = groundY(o.x, o.z); o.y = g === null ? base.y : g; return o; }
  function plantRide() { for (const k of ['L', 'R']) { const f = feet[k]; rideGoal(k, f.p); f.t = 1; f.y = yaw + RFOOT[k][2]; } }
  function plant() { for (const k of ['L', 'R']) { const f = feet[k]; footGoal(k, f.p); f.t = 1; f.y = yaw + FOOT[k][2]; } }
  const wrap = a => { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; };

  function pose(dt) {
    const t = ctx.time || 0, br = Math.sin(t * 1.7), pull = drawV;
    root.position.copy(base); root.rotation.y = yaw; if (ride) rideRoot(); root.updateMatrixWorld(true);
    // bow frame: arrow line through the chin when raised
    const pe = lerp(-0.62, pitch, raise), cant = lerp(0.62, 0.13, raise);
    localDir(pe, dir); chin.lerpVectors(LOW, CHIN, raise); chin.y += br * 0.004 * (1 - pull * 0.8); chin.x += Math.sin(t * 0.9) * 0.003 * (1 - pull);
    chin.addScaledVector(UP, 0.0).addScaledVector(dir, 0);
    gp.copy(chin).addScaledVector(dir, lerp(0.50, GD, raise) + kick * 0.05);
    eu.set(pe - kick * 0.16, 0, -cant); qBow.setFromEuler(eu); if (rr > 0) { // riding: the bow hangs out to the left, for balance
      gp.lerp(rA.set(-0.60 - 0.05 * rLean, 1.13 + 0.25 * rLean + 0.02 * Math.sin(rT * 1.55), -0.20), rr); rE.set(-0.34, 0.30, 0.50 + 0.2 * rLean); qBow.slerp(rQ.setFromEuler(rE), rr); dir.set(0, 0, -1).applyQuaternion(qBow); }
    bBow.position.copy(gp); bBow.quaternion.copy(qBow);
    // string / limbs
    const nz = BRACE + (FULL - BRACE) * pull + wob; bend = bendFor(nz);
    let tz = 0, ty = 0;
    for (const s of ['U', 'D']) { const sg = s === 'U' ? 1 : -1; let pz = R(s + 1).z, py = R(s + 1).y * sg, ang = 0;
      for (let k = 1; k <= KJ; k++) { const b = limbs[s][k - 1], r = R(s + k); if (k > 1) { const r0 = R(s + (k - 1)), dz = r.z - r0.z, dy = (r.y - r0.y) * sg, c = Math.cos(ang), sn = Math.sin(ang); pz += dz * c + dy * sn; py += dy * c - dz * sn; }
        const mid = jointS(k) + (k < KJ ? 0.4 / (KJ - 1) : 0.05); ang = bend * smooth(0.10, 0.85, mid);
        a3.set(0, py * sg, pz).applyQuaternion(qBow); b.position.copy(gp).add(a3); q1.setFromAxisAngle(X, ang * sg); b.quaternion.copy(qBow).multiply(q1);
        if (k === KJ) { const r0 = r, dz = REST[TIP * 2] - r0.z, dy = REST[TIP * 2 + 1] - r0.y * sg, c = Math.cos(ang), sn = Math.sin(ang); tz = pz + dz * c + dy * sn; ty = py + dy * c - dz * sn; } } }
    // nock follows real limb tips so the string never stretches
    const nzReal = tz + Math.sqrt(Math.max(0, STR * STR - ty * ty)) * (wob < 0 ? -1 : 1); const nzz = wob !== 0 ? BRACE + wob : nzReal;
    a4.set(0, 0, nzz); nock.copy(a4).applyQuaternion(qBow).add(gp);
    stringTips(ty, tz, nzz);
    // spine
    const tw = lerp(0.32, 0.62, raise) + 0.14 * pull, lean = pe * lerp(0.1, 0.34, raise);
    hp.set(0.0 + 0.012 * Math.sin(t * 0.6) * (1 - pull), HIPY - 0.012 - 0.022 * raise + br * 0.003, 0.02 * pull); bHips.position.copy(hp); eu.set(0, -tw * 0.72, 0); bHips.quaternion.setFromEuler(eu); B('qv').position.copy(hp); B('qv').quaternion.copy(bHips.quaternion);
    eu.set(lean * 0.8 - 0.03 + br * 0.008 - 0.20 * rr, 0, -0.03 * raise - 0.35 * rLean * rr); q1.setFromEuler(eu); q2.setFromAxisAngle(UP, -tw); qChest.copy(q1).multiply(q2);
    a3.set(0, 0.19, 0).applyQuaternion(q1); bChest.position.copy(hp).add(a3); bChest.quaternion.copy(qChest);
    const sh = (k, o) => { o.copy(R('ua' + k)).sub(R('chest')); if (k === 'R') { o.z += 0.05 * pull; o.y += 0.015 * pull; } else o.y += 0.01 * raise; return o.applyQuaternion(qChest).add(bChest.position); }; sh('L', shL); sh('R', shR);
    a3.set(0, 0.38, 0).applyQuaternion(qChest).add(bChest.position); bHead.position.copy(a3); bHead.position.x += 0.008 * raise; eu.set(lerp(pe * 0.35, pe * 0.8, raise) + 0.02 * br, lerp(-0.12 + 0.1 * Math.sin(t * 0.31), -0.05, raise), -0.10 * raise * (0.4 + 0.6 * pull) + 0.45 * rLean * rr); bHead.quaternion.setFromEuler(eu);
    // bow arm
    a3.set(-0.004, -0.062, 0.052).applyQuaternion(qBow).add(gp); wL.copy(a3).addScaledVector(dir, -0.028);
    pole.set(-0.75, -0.55, 0.25); ik(shL, wL, UA, FA, pole, el); seg(arm.L[0], shL, el, pole); seg(arm.L[1], el, wL, pole); a4.set(-0.004, -0.062, 0.02).applyQuaternion(qBow).add(gp); seg(arm.L[2], wL, a4, pole);
    // string hand, with follow through and quiver reach
    tm.set(0.012, 0, 0.095).applyQuaternion(qBow).add(nock); let have = 1;
    if (hand < 1) { const u = relT; tq.set(0.16, 1.50, 0.17); a5.set(0.30, 1.16, 0.20); if (u < 0.55) wR.lerpVectors(tm, tq, smooth(0, 0.14, u)); else wR.lerpVectors(tq, a5, smooth(0.55, 0.85, u)); wR.lerp(tm, hand); have = hand; } else wR.copy(tm);
    if (rr > 0) { wR.lerp(rA.set(0.64 - 0.04 * rLean, 1.12 - 0.28 * rLean + 0.025 * Math.sin(rT * 1.55 + 1.1), 0.20), rr); have *= 1 - rr; }
    pole.set(lerp(0.75, 0.55, pull), lerp(-0.7, 0.10, raise * have), lerp(0.35, 1, raise)); ik(shR, wR, UA, FA, pole, el); seg(arm.R[0], shR, el, pole); seg(arm.R[1], el, wR, pole);
    a3.copy(nock).sub(wR); if (rr > 0) a3.lerp(tmp.set(0.24, 0.02, -0.10), rr); else if (have < 1) a3.lerp(tmp.set(0, -0.3, -0.05), 1 - have); a3.add(wR); up.set(1, 0, 0).applyQuaternion(qBow); seg(arm.R[2], wR, a3, up);
    // arrow on the string
    nocked.visible = hand > 0.45; if (nocked.visible) { a3.copy(nock); if (!(rr > 0)) a3.lerp(wR, 1 - hand); nocked.quaternion.setFromUnitVectors(FWD, dir); q1.setFromAxisAngle(FWD, 0.5); nocked.quaternion.multiply(q1); nocked.position.copy(a3).addScaledVector(dir, ARROW_LEN - 0.008); }
    if (swapT > 0) bowSwap(dt);
    legs(dt, 0);
  }
  function legs(dt, lift) { // lift: right heel up and foot turned in (throws only)
    if (ride) plantRide();
    mw.copy(root.matrixWorld).invert();
    for (const k of ['L', 'R']) { const f = feet[k], s = k === 'L' ? -1 : 1;
      if (dt > 0 && !ride) { footGoal(k, tmp); const err = Math.hypot(tmp.x - f.p.x, tmp.z - f.p.z), other = feet[k === 'L' ? 'R' : 'L']; if (f.t >= 1 && other.t >= 1 && (err > 0.13 || (err > 0.03 && Math.abs(yaw - lastYaw) < 1e-4))) { f.t = 0; f.a.copy(f.p); f.b.copy(tmp); f.ya = f.y; f.yb = f.y + wrap(yaw + FOOT[k][2] - f.y); }
        if (f.t < 1) { f.t = Math.min(1, f.t + dt / 0.24); const e = smooth(0, 1, f.t); f.p.lerpVectors(f.a, f.b, e); f.p.y += Math.sin(f.t * Math.PI) * 0.07; f.y = lerp(f.ya, f.yb, e); } }
      a3.copy(f.p).applyMatrix4(mw); const li = k === 'R' ? lift : 0, fy = f.y - yaw + li * 1.05; a4.set(0, 0.07, 0).add(a3); if (li) { const c = 0.17 * (1 - Math.cos(li)); a4.x -= Math.sin(fy) * c; a4.z -= Math.cos(fy) * c; a4.y += 0.15 * Math.sin(li); } a5.set(s * 0.09, -0.03, 0).applyQuaternion(bHips.quaternion).add(hp);
      pole.set(-Math.sin(fy) * 0.8 + s * 0.10, 0.05, -Math.cos(fy)); ik(a5, a4, TH, SH - 0.03, pole, kn); pole.negate(); seg(leg[k][0], a5, kn, pole); seg(leg[k][1], kn, a4, pole);
      leg[k][2].position.copy(a4); eu.set(f.t < 1 ? -Math.sin(f.t * Math.PI) * 0.35 : -li, fy, 0, 'YXZ'); leg[k][2].quaternion.setFromEuler(eu); eu.order = 'XYZ'; }
    root.updateMatrixWorld(true);
  }
  // points of the string in bow space -> world ribbon
  const sp = new Float32Array(3);
  function stringTips(ty, tz, nz) { sp[0] = ty; sp[1] = tz; sp[2] = nz; }
  const cam = V(0, 0, 0), s0 = V(0, 0, 0), s1 = V(0, 0, 0);
  function writeString() {
    ctx.camera.getWorldPosition(cam); const H = (SN - 1) / 2, vib = wob !== 0 ? wob * 0.25 : 0;
    for (let i = 0; i < SN; i++) { const u = (i - H) / H, a = Math.abs(u), y = u * sp[0], z = lerp(sp[2], sp[1], a) + vib * Math.sin(a * Math.PI * 2); s0.set(0, y, z).applyMatrix4(bBow.matrixWorld); s1.set(0, 1, 0).transformDirection(bBow.matrixWorld);
      a1.copy(cam).sub(s0); const d = a1.length(), w = Math.max(0.0022, d * 0.00075) * (a < 0.12 ? 1.5 : 1); a2.crossVectors(a1, s1).normalize().multiplyScalar(w);
      const o = i * 6; sPos[o] = s0.x - a2.x; sPos[o + 1] = s0.y - a2.y; sPos[o + 2] = s0.z - a2.z; sPos[o + 3] = s0.x + a2.x; sPos[o + 4] = s0.y + a2.y; sPos[o + 5] = s0.z + a2.z; }
    sGeo.attributes.position.needsUpdate = true;
  }
  function cap(i, a, b, r) { caps[i * 7] = a.x; caps[i * 7 + 1] = a.y; caps[i * 7 + 2] = a.z; caps[i * 7 + 3] = b.x; caps[i * 7 + 4] = b.y; caps[i * 7 + 5] = b.z; caps[i * 7 + 6] = r; }
  let wxR = 0, wzR = 0, tbR = 0;
  const wp = (n, x, y, z, o) => o.set(x, y, z).applyMatrix4(B(n).matrixWorld);
  function simCloth(dt) {
    cap(0, wp('hips', 0, 0.05, 0, a1), wp('chest', 0, 0.20, 0, a2), 0.165); cap(1, wp('chest', -0.12, 0.25, 0.01, a1), wp('chest', 0.12, 0.25, 0.01, a2), 0.135);
    cap(2, wp('hips', 0, -0.02, 0, a1), wp('hips', 0, -0.24, 0.015, a2), 0.215); cap(3, wp('shL', 0, 0.05, 0, a1), wp('ftL', 0, 0.02, 0, a2), 0.095); cap(4, wp('shR', 0, 0.05, 0, a1), wp('ftR', 0, 0.02, 0, a2), 0.095);
    cap(5, wp('uaR', 0, 0, 0, a1), wp('faR', 0, 0, 0, a2), 0.085); cap(6, wp('hips', 0.215, -0.20, 0.0, a1), wp('hips', 0.27, 0.20, 0.19, a2), 0.075);
    const W = U.uWind.value, wl = Math.hypot(W.x, W.z), g = 0.75 + 0.75 * U.uGust.value, k = (wl > 0.05 ? (1.3 + wl * 0.85) / wl : 0) * g; // always at least a light breeze
    const hero = 1.5 + 0.5 * Math.sin((ctx.time || 0) * 0.8), wx = (wl > 0.05 ? W.x * k : 0.8 * g) + Math.sin(yaw) * hero, wz = W.z * k + Math.cos(yaw) * hero, // admin default: a little steady air from the front keeps the cape alive
      turb = 0.28 + 0.10 * wl + 0.3 * U.uGust.value;
    if (ride) { const sp = ctx.fly?.speed ?? 18, v = Math.min(10, 1.5 + sp * 0.37) * (0.93 + 0.12 * Math.sin(rT * 2.3) + 0.06 * Math.sin(rT * 5.1)); wxR = wx * 0.25 - clamp(rvx * 0.28, -2.4, 2.4) + 0.5 * Math.sin(rT * 1.1); wzR = v; tbR = 0.55 + 0.06 * sp; }
    const h = 1 / 90; simAcc = Math.min(simAcc + dt, 5 * h); let n = Math.floor(simAcc / h); simAcc -= n * h; if (settle > 0) { n += settle; settle = 0; }
    mw.copy(bChest.matrixWorld).multiply(m4.makeTranslation(-R('chest').x, -R('chest').y, -R('chest').z));
    for (const o of cloths) { o.c.pin(mw, tmp); for (let i = 0; i < n; i++) o.c.step(h, (ctx.time || 0) + i * h, ride ? wxR : wx, ride ? wzR : wz, ride ? tbR : turb, o.g, o.k, caps, o.kind ? 2 : 7, base.y + 0.03, tier < 1 ? 3 : 5); if (!(o.c.p[o.c.n * 3 - 1] === o.c.p[o.c.n * 3 - 1])) o.c.reset(mw, tmp); writeCloth(o.c, cP, cN, o.off, cT); }
    aP.needsUpdate = aN.needsUpdate = true;
  }

  /* ---- riding. The aim (yaw, pitch) stays untouched, so muzzle() is exact at once; only the body turns to it softly */
  function rideBase(o) { return o.set(ride.x, ride.y + (ctx.fly?.bob || 0), ride.z); } // bob = what cloud.js adds to its height
  function rideRoot() { root.position.y -= dip; root.rotation.z = -rLean * 0.8 * rr; /* upright while aiming: the arrow leaves exactly at muzzle() */ }
  function rideStep(rdt) {
    const e = r => 1 - Math.exp(-r * rdt), aim = power > 0.001 || relT < 0.9 || (wOn && clipT < rig.end), ln = clamp(ride.lean || 0, -0.8, 0.8); rT += rdt;
    a1.copy(base); rideBase(base); a1.subVectors(base, a1); if (a1.lengthSq() > 0 && a1.lengthSq() < 4) for (const { c } of cloths) for (let i = 0; i < c.p.length; i += 3) { c.p[i] += a1.x; c.q[i] += a1.x; c.p[i + 1] += a1.y; c.q[i + 1] += a1.y; c.p[i + 2] += a1.z; c.q[i + 2] += a1.z; } // cape and scarf travel along, side wind comes from rvx
    rr += ((aim || picking ? 0 : 1) - rr) * e(aim ? 12 : 4); if (rr < 1e-3) rr = 0;
    rLean += (ln - rLean) * e(12); const vx = rdt > 1e-4 ? clamp((ride.x - rlx) / rdt, -30, 30) : rvx; rlx = ride.x; rvx += (vx - rvx) * e(6);
    dip = rr * (0.155 + 0.05 * Math.min(1, Math.abs(rLean) * 2) + 0.018 * Math.sin(rT * 1.55 + 0.7)); // bent knees that give with the bob
    const ph = ctx.fly?.phase, face = aim || (ph && ph !== 'cruise' && ph !== 'back'), ty = face ? yaw : ride.yaw || 0, k = e(aim ? 14 : 5); rYaw += wrap(ty - rYaw) * k; rPitch += ((face ? pitch : 0) - rPitch) * k;
  }
  function setRide(p) {
    if (!p) { if (!ride) return; ride = null; rr = dip = rLean = 0; root.rotation.set(0, yaw, 0, 'XYZ'); api.setStation(station); return; }
    const was = ride; ride = p; if (was) return;
    root.rotation.order = 'ZYX'; base.set(p.x, p.y, p.z); yaw = lastYaw = rYaw = p.yaw || 0; pitch = rPitch = 0; power = drawV = kick = wob = 0; hand = 1; relT = 9; rr = 1; dip = 0.155; rLean = p.lean || 0; rlx = p.x; rvx = 0; raise = 0.35;
    if (wOn) { clipT = 9; wind = 0; calm = true; } plantRide(); for (const o of cloths) o.c.ready = false; settle = 60;
  }

  function frame(dt, cdt) { // cdt = time for cape and scarf (the same on foot, slowed down in bullet time)
    const glow = 0.55 + 0.35 * U.uNight.value; relT += dt; const ease = r => 1 - Math.exp(-r * dt), pulling = power > 0.001;
    const rt = pulling || relT < 0.9 ? 1 : ctx.state === 'menu' ? 0 : 0.35; raise += (rt - raise) * ease(rt > raise ? 13 : 3.2);
    if (pulling) hand = Math.min(1, hand + dt * 6); else if (relT > 0.85) hand = Math.min(1, hand + dt * 2.6);
    drawV += (power * (hand > 0.98 ? 1 : 0) - drawV) * ease(20);
    kick *= Math.exp(-7 * dt); if (relT < 0.9) { wob = (api._amp || 0.05) * Math.exp(-6.5 * relT) * Math.cos(relT * 95); } else wob = 0;
    G.uGlow.value = glow + 1.05 * drawV * drawV + 1.4 * Math.max(0, kick); G.uFill.value = kick > 0.15 ? 1.2 : drawV * 1.15; cMat.userData.u.uGlow.value = 0.22 + 0.40 * U.uNight.value + 0.7 * drawV; sMat.color.setRGB(0.75 + drawV * 0.9, 0.72 + drawV * 1.6, 0.58 + drawV * 1.5).multiplyScalar(1 - 0.45 * U.uNight.value * (1 - drawV));
    if (wOn) { G.uGlow.value = glow; G.uFill.value = 0; cMat.userData.u.uGlow.value = 0.22 + 0.40 * U.uNight.value; poseW(dt); if (arrow.visible && fly.id) flyPose(); lastYaw = yaw; simCloth(cdt); return; }
    pose(dt); lastYaw = yaw; simCloth(cdt); writeString();
  }
  function updateRide(dt) { // arms and aim run on real time, cloth on world time; the pose sees the soft yaw and pitch
    const rdt = Math.min(0.05, ctx.rdt || dt), y = yaw, p = pitch; rideStep(rdt); yaw = rYaw; pitch = rPitch; frame(rdt, Math.min(0.05, ctx.dt ?? dt)); yaw = lastYaw = y; pitch = p;
  }

  const api = {
    arrow, root, setRide, makeArrow: () => makeArrow(ctx), arrowLength: ARROW_LEN,
    setAim(y, p, pw) { yaw = y; pitch = clamp(p, -0.6, 1.2); power = clamp(pw || 0, 0, 1); if (power > 0.001 && relT < 0.35) relT = 0.35; },
    // tip of the arrow at full draw. Depends only on station + aim, so shots are repeatable.
    muzzle(out) { const base = ride ? rideBase(rB) : footBase, L = GD + ARROW_LEN - FULL, c = Math.cos(yaw), s = Math.sin(yaw), y = CHIN.y + Math.sin(pitch) * L, z = CHIN.z - Math.cos(pitch) * L, x = CHIN.x; return out.set(base.x + x * c + z * s, base.y + y, base.z - x * s + z * c); },
    aimDir(out) { const c = Math.cos(pitch); return out.set(-Math.sin(yaw) * c, Math.sin(pitch), -Math.cos(yaw) * c); },
    shoulder(out) { return out.set(base.x, base.y + 1.42, base.z); },
    release() { if (wOn) throwIt(); else fly.id = 0; kick = 1; wob = 0.0001; api._amp = 0.05 + 0.09 * drawV; relT = 0; hand = 0; drawV = 0; power = 0; },
    setPicking(b) { picking = !!b; },
    setStation(i) { station = clamp(i | 0, 0, ISLANDS.length - 1); const S = ISLANDS[station].station; base.set(S.x, S.y, S.z); yaw = lastYaw = S.yaw; pitch = 0; power = drawV = 0; hand = 1; relT = 9; plant(); for (const o of cloths) o.c.ready = false; settle = 60; if (wOn) { clipT = 9; wind = 0; calm = true; } },
    setVisible(b) { if (b && !vis) { for (const o of cloths) o.c.ready = false; settle = 40; } vis = !!b; root.visible = cloth.visible = vis; string.visible = vis && !wOn; },
    setArrow(pos, vel, visible) { arrow.visible = visible !== false; if (!arrow.visible || !pos) return; if (fly.id) { fly.pos.copy(pos); if (vel && vel.lengthSq() > 1e-6) fly.dir.copy(vel).normalize(); flyPose(); return; } if (arrow.geometry !== arrowGeo) { arrow.geometry = arrowGeo; arrow.material = arrowMat; } arrow.position.copy(pos); if (vel && vel.lengthSq() > 1e-6) { a1.copy(vel).normalize(); arrow.quaternion.setFromUnitVectors(FWD, a1); q1.setFromAxisAngle(FWD, spin); arrow.quaternion.multiply(q1); } },
    stick(pos, d) { const s = st[stN]; stN = (stN + 1) % NST; a1.copy(d).normalize(); if (s.g) dropSlot(s); s.on = true; if (fly.id) return stickIt(s, pos, a1); s.t = 0; s.pos.copy(pos).addScaledVector(a1, 0.10); s.q.setFromUnitVectors(FWD, a1); s.ax.crossVectors(a1, UP); if (s.ax.lengthSq() < 1e-4) s.ax.set(1, 0, 0); s.ax.normalize(); return s; },
    clearStuck(pos, r) { for (const s of st) if (s.on && (!pos || s.pos.distanceTo(pos) < r)) { s.on = false; s.t = 0; if (s.g) dropSlot(s); } },
    setTier(n) { tier = n; body.geometry.setIndex(n < 2 ? body.geometry.userData.mid : body.geometry.userData.hi); body.receiveShadow = cloth.receiveShadow = n >= 2; },
    update(dt) {
      if (ctx.state === 'aim' && ctx.station !== undefined && ctx.station !== station) api.setStation(ctx.station);
      spin += dt * 14;
      // stuck arrows: short shiver, then rest
      let dirty = false; for (let i = 0; i < NST; i++) { const s = st[i]; if (s.t > 1.2) continue; s.t += dt; dirty = true; if (!s.on || s.g) { stuck.setMatrixAt(i, zero); if (s.g) shiver(s); else s.t = 9; continue; } q1.setFromAxisAngle(s.ax, 0.055 * Math.exp(-5 * s.t) * Math.sin(s.t * 62)); q1.multiply(s.q); stuck.setMatrixAt(i, m4.compose(s.pos, q1, one)); } if (dirty) { stuck.instanceMatrix.needsUpdate = true; let n = 0; for (let i = 0; i < NST; i++) if (st[i].on && !st[i].g) n = i + 1; stuck.count = n; }
      arrowMat.userData.u.uGlow.value = 1.1 + 1.0 * drawV;
      if (arrow.visible && fly.id) { const at = ride ? Math.min(0.05, ctx.rdt || dt) * (ctx.tw?.('flyArrowSlow') ?? 1) : dt; fly.t += at; fly.a += at * TAU * fly.rate; if (!vis) flyPose(); }
      if (!vis) return;
      take(); if (ride) { updateRide(dt); return; }
      frame(dt, dt);
    },
    dispose() { for (const o of [root, string, cloth, stuck, arrow, ...(pile ? [pile, fresh] : [])]) ctx.scene.remove(o); body.geometry.dispose(); cg.dispose(); sGeo.dispose(); mat.dispose(); cMat.dispose(); sMat.dispose(); },
  };
  for (const k of ['gL', 'gR']) B(k).scale.setScalar(0);
  api.setStation(ctx.station || 0);
  return api;
}

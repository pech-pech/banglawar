// Shared ground maths and mesh kit of the green fields level (lead's file: read only for field.js and fieldset.js).
import * as THREE from 'three';
import { YARD, WALL_H, BLOCK_H, BIG, ROOM, noise2, mulberry32, clamp } from './layout.js';

export const PI = Math.PI, V = (x, y, z) => new THREE.Vector3(x, y, z), lerp = (a, b, k) => a + (b - a) * k;
export const ss = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const CZ = (YARD.z0 + YARD.z1) / 2, HX = YARD.x1, HZ = YARD.h / 2;
export const FZ = ROOM.z0;                                                     // plane of the window frames, same as atmos ATM_WZ
/* ---------- ground height, same maths in JS and GLSL ---------- */
export function hAt(x, z) {
  const d = Math.hypot(Math.max(Math.abs(x) - HX, 0), Math.max(Math.abs(z - CZ) - HZ, 0)), k = ss(5, 30, d), f = ss(24, 150, d);
  return k * (.62 * Math.sin(x * .09 + 1) * Math.cos(z * .07) + .42 * Math.sin(x * .17 - z * .11) + .2 * Math.sin(z * .23 + x * .05)) - k * .5
    + f * f * (6 + 9 * Math.sin(x * .021 + z * .013 + 2.2) + 4 * Math.sin(x * .043 - z * .02));
}
export const LAND = /* glsl */`
float yardD(vec2 p){ return length(max(abs(p - vec2(0., ${CZ.toFixed(2)})) - vec2(${HX.toFixed(1)}, ${HZ.toFixed(1)}), 0.)); }
float hAt(vec2 p){ float x = p.x, z = p.y, d = yardD(p), k = smoothstep(5., 30., d), f = smoothstep(24., 150., d);
  return k*(.62*sin(x*.09+1.)*cos(z*.07) + .42*sin(x*.17-z*.11) + .2*sin(z*.23+x*.05)) - k*.5 + f*f*(6.+9.*sin(x*.021+z*.013+2.2)+4.*sin(x*.043-z*.02)); }
// gust fronts that roll across the meadow, 0..1
float gustAt(vec2 p, float t){
  float a = dot(p, vec2(.94, .34)), b = dot(p, vec2(-.34, .94));
  a += 1.7*sin(b*.19+.7) + .8*sin(b*.43 + a*.1 + 1.);
  float w = .5+.5*sin(a*.52 - t*2.1), v = .5+.5*sin(a*.23 - t*1.15 + 2. + b*.07);
  return w*w*w*(.35+.65*v) + .35*v*v*(.5+.5*sin(a*1.3 - t*3.4 + b*.3));
}`;
// Small: stone walls 1.3 high at +-5.25 and -6.75. Big: the arena's walls, and five hall walls among the blockers.
export const NSHADE = BIG ? 5 : 3;
const [WX, WZ, WE, WS, HI, LO] = BIG ? ['17.25', '-46.75', '17.55', '-47.', (WALL_H + .12).toFixed(2), (WALL_H - .12).toFixed(2)] : ['5.25', '-6.75', '5.55', '-7.', '1.42', '1.18'];
export const SHADE = /* glsl */`
uniform vec4 uBlk[${NSHADE}];
// walls and blockers, closed form: grass needs no shadow map
float wallShade(vec3 p){
  vec3 L = uSunDir; float s = 1., t, y; vec2 q;
  t = (${WZ} - p.z)/L.z; if (t > 0.) { q = p.xy + L.xy*t; s *= 1. - smoothstep(${HI}, ${LO}, q.y)*step(abs(q.x), ${WE}); }
  for (int i = 0; i < ${NSHADE}; i++) { t = i > 1 ? -1. : ((i == 0 ? -${WX} : ${WX}) - p.x)/L.x; if (t > 0.) { y = p.y + L.y*t; float z = p.z + L.z*t; s *= 1. - smoothstep(${HI}, ${LO}, y)*step(${WS}, z)*step(z, 15.5); }
    vec2 c = uBlk[i].xy + uBlk[i].zw*.5, h = uBlk[i].zw*.5; if (h.x > 0.) { vec2 m = (c - p.xz)/L.xz, e = h/abs(L.xz); float a = max(m.x-e.x, m.y-e.y), b = min(m.x+e.x, m.y+e.y);
      if (b > max(a, 0.)) s *= smoothstep(${(BLOCK_H - .12).toFixed(2)}, ${(BLOCK_H + .1).toFixed(2)}, p.y + L.y*max(a, 0.)); } }
  return s;
}`;

/* ---------- textures ---------- */
export function noiseTex() {      // r: soft fbm, g: billow, b: fine fibre, a: white. Tiles.
  const n = 256, d = new Uint8Array(n * n * 4), wrap = (x, y, p, s) => {
    const a = noise2(x, y, s), b = noise2(x - p, y, s), c = noise2(x, y - p, s), e = noise2(x - p, y - p, s), u = x / p, v = y / p;
    return lerp(lerp(a, b, u), lerp(c, e, u), v);
  };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let f = 0, b = 0, a = .5; for (let o = 0, p = 4; o < 5; o++, p *= 2, a *= .5) { const v = wrap(x / n * p, y / n * p, p, 11 + o); f += v * a; b += Math.abs(v * 2 - 1) * a; }
    const g = wrap(x / n * 64, y / n * 24, 64, 40) * .6 + wrap(x / n * 128, y / n * 128, 128, 41) * .4, i = (y * n + x) * 4;
    d[i] = clamp((f - .5) * 1.7 + .5, 0, 1) * 255; d[i + 1] = clamp(b * 1.5, 0, 1) * 255; d[i + 2] = g * 255; d[i + 3] = 255;
  }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
export const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
// gothic outline, clockwise from the left foot. o: grow
export function arch(P, f, o = 0) {
  const r = f.w / 2 + o, x = f.x, R = f.w * .98 + o, cx = f.w * .98 - f.w / 2, top = f.ys + Math.sqrt(R * R - cx * cx);
  P.moveTo(x - r, f.y0 - o); P.lineTo(x - r, f.ys); const a = Math.asin((top - f.ys) / R);
  for (let i = 1; i <= 10; i++) { const t = a * i / 10; P.lineTo(x + cx - R * Math.cos(t), f.ys + R * Math.sin(t)); }
  for (let i = 9; i >= 0; i--) { const t = a * i / 10; P.lineTo(x - cx + R * Math.cos(t), f.ys + R * Math.sin(t)); }
  P.lineTo(x + r, f.y0 - o); P.closePath(); return top;
}
/* ---------- small mesh kit ---------- */
export class Kit {
  constructor() { this.move = [0, 0]; this.p = []; this.n = []; this.c = []; this.i = []; }
  add(g, m, col, jit = 0, rnd) { const b = this.p.length / 3, P = g.attributes.position, N = g.attributes.normal, v = V(), nm = new THREE.Matrix3().getNormalMatrix(m), c = new THREE.Color(col), k = 1 + (rnd ? (rnd() - .5) * jit : 0);
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m); this.p.push(v.x + this.move[0], v.y, v.z + this.move[1]); v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); this.n.push(v.x, v.y, v.z); this.c.push(c.r * k, c.g * k, c.b * k); }
    if (g.index) for (const q of g.index.array) this.i.push(b + q); else for (let i = 0; i < P.count; i++) this.i.push(b + i); return this; }
  tube(pts, r0, r1, col, seg = 7) { let prev = null; const c = new THREE.Color(col), up = V(0, 1, 0), n = pts.length;
    for (let i = 0; i < n; i++) { const d = pts[Math.min(n - 1, i + 1)].clone().sub(pts[Math.max(0, i - 1)]).normalize(), a = Math.abs(d.y) > .95 ? V(1, 0, 0) : up, x = d.clone().cross(a).normalize(), y = d.clone().cross(x), r = lerp(r0, r1, i / (n - 1)), b = this.p.length / 3;
      for (let j = 0; j < seg; j++) { const t = j / seg * 2 * PI, q = x.clone().multiplyScalar(Math.cos(t)).addScaledVector(y, Math.sin(t)); this.p.push(pts[i].x + q.x * r + this.move[0], pts[i].y + q.y * r, pts[i].z + q.z * r + this.move[1]); this.n.push(q.x, q.y, q.z); this.c.push(c.r, c.g, c.b); }
      if (prev !== null) for (let j = 0; j < seg; j++) { const k = (j + 1) % seg; this.i.push(prev + j, prev + k, b + j, prev + k, b + k, b + j); } prev = b; } return this; }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); return g; }
}
export const M4 = (x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(sx, sy, sz));
export function stoneGeo(seed, n = 2, round = 3, rough = .13) {  // unit stone, soft worn corners. n = cells per edge, round = 7 keeps flat faces flat
  const g = new THREE.BoxGeometry(1, 1, 1, n, n, n), P = g.attributes.position, N = g.attributes.normal, v = V();
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).multiplyScalar(2); const l = Math.pow(Math.abs(v.x) ** 8 + Math.abs(v.y) ** 8 + Math.abs(v.z) ** 8, .125);
    const k = (1 + rough * (noise2(v.x * 1.7 + seed * 9 + 20, v.y * 1.9 + v.z * 1.3 + 20, seed) - .5) * 2) / l * .52; P.setXYZ(i, v.x * k, v.y * k, v.z * k);
    const m = V(Math.sign(v.x) * Math.abs(v.x) ** round, Math.sign(v.y) * Math.abs(v.y) ** round, Math.sign(v.z) * Math.abs(v.z) ** round).normalize(); N.setXYZ(i, m.x, m.y, m.z); }
  return g;
}


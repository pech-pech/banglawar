// Barrier looks (owner K): each level's own stuff for body and trim, a near-black backing, and the type lights.
// makeSkins(ctx) -> { body, trim, dark, light(type), glow, tint(type), ghost(type), U, setTier(t), update(dt) }
//   body / trim / dark: lit like the world, noise in the object's own metres (nothing swims when a mover turns or sinks).
//     Plain or instanced; a geometry 'color' attribute and instanceColor multiply in, both optional (black counts as white).
//   light(type): unlit type colour, HDR already in it. Thin strips only, always on a `dark` backing about 3 cm wider.
//   glow: ONE light material for every type (saves draws): colour comes from a 'color' attribute or instanceColor = tint(type).
//     Scale a tint below 1 to dim a lamp. Use light(type) on geometry without 'color'; glow needs one of the two.
//   ghost(type): faint see-through copy for the movers' outlines, strength U.uGhost.
// boxy(w, h, d, bevel): chamfered box centred on the origin (44 triangles). mergeGeos(list): one indexed geometry.
import * as THREE from 'three';
import { LEVEL, WORLD } from './layout.js';
import { BAR_COLOR } from './barriers.js';

/** Metres the floor marks lie above 0: the cloud sheet in the yard is up to .245 m high. */
export const FLOOR_LIFT = LEVEL === 'clouds' ? .25 : 0;

/* ---------- geometry ---------- */
export function boxy(w, h, d, bevel = .04) {
  const H = [w / 2, h / 2, d / 2], b = Math.max(1e-4, Math.min(bevel, Math.min(w, h, d) * .45));
  const pos = [], nor = [], uv = [], ix = [];
  // corner c (bits x y z) has one vertex on each of its three faces: index c * 3 + axis
  for (let c = 0; c < 8; c++) for (let a = 0; a < 3; a++) {
    const s = [c & 1 ? 1 : -1, c & 2 ? 1 : -1, c & 4 ? 1 : -1], p = s.map((v, k) => v * (H[k] - (k === a ? 0 : b)));
    pos.push(...p); nor.push(...s.map((v, k) => (k === a ? v : 0))); uv.push(p[a === 0 ? 2 : 0], p[a === 1 ? 2 : 1]);
  }
  const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
  const tri = (i, j, k) => {   // wound so it faces away from the middle
    A.fromArray(pos, i * 3); B.fromArray(pos, j * 3).sub(A); C.fromArray(pos, k * 3).sub(A);
    if (B.cross(C).dot(A) < 0) ix.push(i, k, j); else ix.push(i, j, k);
  };
  const quad = (i, j, k, l) => { tri(i, j, k); tri(i, k, l); };
  for (let a = 0; a < 3; a++) {
    const u = 1 << (a + 1) % 3, v = 1 << (a + 2) % 3;
    for (const s of [0, 1 << a]) quad(s * 3 + a, (s | u) * 3 + a, (s | u | v) * 3 + a, (s | v) * 3 + a);
    for (const su of [0, u]) for (const sv of [0, v]) {   // the edge running along axis a
      const c = su | sv, e = c | (1 << a), p = (a + 1) % 3, q = (a + 2) % 3;
      quad(c * 3 + p, e * 3 + p, e * 3 + q, c * 3 + q);
    }
  }
  for (let c = 0; c < 8; c++) tri(c * 3, c * 3 + 1, c * 3 + 2);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
  return g;
}

/** Joins geometries (indexed or not). An attribute some of them lack is filled with 0, 'color' with white. The inputs stay. */
export function mergeGeos(list) {
  const size = new Map();
  for (const g of list) for (const k in g.attributes) size.set(k, g.attributes[k].itemSize);
  const nv = list.reduce((s, g) => s + g.attributes.position.count, 0), out = new THREE.BufferGeometry(), ix = [];
  for (const [k, n] of size) {
    const a = new Float32Array(nv * n); if (k === 'color') a.fill(1);
    let o = 0;
    for (const g of list) {
      const s = g.attributes[k], c = g.attributes.position.count;
      if (s) for (let i = 0; i < c; i++) for (let j = 0; j < n; j++) a[(o + i) * n + j] = s.getComponent(i, j);
      o += c;
    }
    out.setAttribute(k, new THREE.BufferAttribute(a, n));
  }
  let base = 0;
  for (const g of list) {
    const c = g.attributes.position.count;
    if (g.index) for (let i = 0; i < g.index.count; i++) ix.push(base + g.index.getX(i)); else for (let i = 0; i < c; i++) ix.push(base + i);
    base += c;
  }
  out.setIndex(ix);
  return out;
}

/* ---------- the stuff of each level ---------- */
// [pattern, colour a, colour b (sRGB hex), roughness, metalness, pattern scale]
const WOOD = 0, STONE = 1, MARBLE = 2, METAL = 3, ICE = 4, BARK = 5, ROCK = 6, SAND = 7;
const STUFF = {
  hall:   { body: [WOOD, 0x6a3e1e, 0xb07c44, .50, 0, 1],    trim: [METAL, 0xb8893a, 0xe8c270, .32, .85, 1] },
  fields: { body: [STONE, 0x77705f, 0xb3a98f, .92, 0, 1],   trim: [ROCK, 0x9a9684, 0xc9c3ac, .85, 0, 1] },
  lake:   { body: [ICE, 0x4f93bd, 0xbfe6f5, .14, 0, 1],     trim: [METAL, 0x45667f, 0x9cc4da, .42, .6, 1] },
  clouds: { body: [MARBLE, 0xc4bbc2, 0x8a80a0, .30, 0, 1],  trim: [METAL, 0xc9902c, 0xffd46a, .26, .9, 1] },
  desert: { body: [SAND, 0xb9844a, 0xe0b577, .90, 0, 1],    trim: [METAL, 0x6e4a24, 0xb88646, .40, .8, 1] },
  river:  { body: [WOOD, 0x3a0906, 0x8c2414, .16, 0, .7],   trim: [METAL, 0x9a6c24, 0xe0b050, .30, .85, 1] },
  autumn: { body: [BARK, 0x2a160b, 0x7a5234, .95, 0, 1],    trim: [METAL, 0x9a4a28, 0xd98a58, .38, .8, 1] },
  forge:  { body: [ROCK, 0x241f22, 0x655558, .72, 0, 1.3],  trim: [METAL, 0x2c2a2e, 0x716a6c, .46, .75, 1] },
  moon:   { body: [ROCK, 0x60626a, 0xa6a9b4, .93, 0, 1],    trim: [METAL, 0x9aa0ad, 0xe6eaf4, .28, .9, 1] },
  storm:  { body: [WOOD, 0x1d1712, 0x5b4b3a, .22, 0, 1.2],  trim: [METAL, 0x2b2623, 0x7a5c44, .48, .65, 1] },
};

const NOISE = /* glsl */`
uniform float uDetail; uniform vec3 uTintA, uTintB; varying vec3 vKp, vKn; varying vec3 vKc;
float kkH(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float kkN(vec2 p){ vec2 i = floor(p), f = fract(p); f *= f * (3. - 2. * f);
  return mix(mix(kkH(i), kkH(i + vec2(1, 0)), f.x), mix(kkH(i + vec2(0, 1)), kkH(i + 1.), f.x), f.y); }
float kkF(vec2 p){ return kkN(p) * .65 + (uDetail > .5 ? kkN(p * 2.7 + 7.1) * .35 : .175); }
`;
// q = metres on the face (u runs along the wall). Sets k (mix a->b) and m (brightness).
const PAT = [
  /* wood   */ 'float w = kkF(q * vec2(.9, 5.)); k = .5 + .5 * sin(q.y * 46. + w * 14.); k = k * .55 + kkN(q * vec2(2.5, 38.)) * .45; float s = q.y * 4.4 + .5; m = (.82 + .3 * kkH(vec2(floor(s), 3.))) * (1. - .55 * smoothstep(.07, .0, abs(fract(s) - .5) - .43));',
  /* stone  */ 'vec2 s = q * vec2(2.6, 4.6); s.x += .5 * mod(floor(s.y), 2.) + .35 * kkN(s * 1.3); s.y += .3 * kkN(s * 1.7 + 3.); vec2 f = abs(fract(s) - .5); k = kkH(floor(s)) * .7 + kkF(q * 9.) * .3; m = (.45 + .55 * smoothstep(.0, .09, .5 - max(f.x, f.y))) * (.85 + .3 * kkF(q * 17.));',
  /* marble */ 'float w = kkF(q * 2.6) + .35 * kkN(q * 9.), v = abs(sin((q.x + q.y * 1.6) * 4.6 + w * 9.)); k = smoothstep(.6, .0, v) * kkF(q * 3.3 + 2.) * .8 + .25 * kkF(q * 1.4); m = .9 + .2 * kkF(q * 11.);',
  /* metal  */ 'k = kkF(q * vec2(3., 3.)) * .75 + .25 * kkN(q * vec2(4., 70.)); m = .9 + .2 * kkN(q * 23.);',
  /* ice    */ 'float w = kkF(q * 3.), c = abs(kkN(q * 3.4 + w * 1.5) - .5); k = smoothstep(.04, .0, c) * .5 + .45 * smoothstep(.45, .8, w); m = .92 + .16 * kkN(q * 14.);',
  /* bark   */ 'float w = kkF(q * vec2(2., 7.)); k = smoothstep(.2, .8, kkF(vec2(q.x * 4. + w, q.y * 24. + w * 3.))); m = .55 + .75 * k * (.6 + .6 * w);',
  /* rock   */ 'k = kkF(q * 4.5); float s = kkN(q * 21.); m = (.78 + .44 * s) * (1. - .35 * smoothstep(.28, .12, kkF(q * 8. + 4.)));',
  /* sand   */ 'float w = kkF(q * 1.7); k = .5 + .5 * sin(q.y * 21. + w * 6.); m = (.86 + .28 * kkN(q * 26.)) * (1. - .28 * smoothstep(.05, .0, abs(fract(q.y * 2.9 + .5) - .5) - .45));',
];

const VERT_PARS = 'varying vec3 vKp, vKn, vKc;\n#ifndef USE_COLOR\nattribute vec3 color;\n#endif\nvoid main() {';
const VERT = /* glsl */`#include <begin_vertex>
{ mat4 km = modelMatrix;
  #ifdef USE_INSTANCING
    km = km * instanceMatrix;
  #endif
  vKp = position * vec3(length(km[0].xyz), length(km[1].xyz), length(km[2].xyz)); vKn = normal;
  vKc = dot(color.rgb, color.rgb) > 1e-6 ? color.rgb : vec3(1.); }`;

export function makeSkins(ctx) {
  const A = ctx.api?.atmos, lit = (m) => (A?.atmos ? A.atmos(m) : m);
  const U = { uTime: { value: 0 }, uGhost: { value: .16 }, uDetail: { value: 1 } };   // admin default: ghost strength
  const set = STUFF[LEVEL] || STUFF.hall;

  const stuff = ([pat, a, b, rough, metal, scale], name) => {
    const m = new THREE.MeshStandardMaterial({ roughness: rough, metalness: metal });
    const uTintA = { value: new THREE.Color(a) }, uTintB = { value: new THREE.Color(b) };
    m.name = 'bar-' + name;
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { uDetail: U.uDetail, uTintA, uTintB });
      s.vertexShader = s.vertexShader.replace('void main() {', VERT_PARS).replace('#include <begin_vertex>', VERT);
      s.fragmentShader = NOISE + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
{ vec3 n = abs(vKn); vec2 q = (n.y > .6 ? vKp.xz : n.x > n.z ? vKp.zy : vKp.xy) * ${scale.toFixed(2)}; float k = 0., m = 1.;
  { ${PAT[pat]} }
  diffuseColor.rgb *= mix(uTintA, uTintB, clamp(k, 0., 1.)) * m * vKc; }`);
    };
    m.customProgramCacheKey = () => 'barstuff' + pat + scale;
    return lit(m);
  };

  const body = stuff(set.body, 'body'), trim = stuff(set.trim, 'trim');
  const dark = lit(new THREE.MeshStandardMaterial({ color: 0x0d0b10, roughness: .75 }));
  dark.name = 'bar-dark';

  // Type lights. The level's exposure is undone, the hue pushed a little, so it stays a colour on snow and in the dark.
  const gain = Math.min(2.2, Math.max(1.2, 1.45 / (WORLD.grade?.exp ?? 1)));
  const tints = {};
  const tint = (type) => {
    if (!tints[type]) {
      const c = new THREE.Color(BAR_COLOR[type] ?? 0xffffff), top = Math.max(c.r, c.g, c.b);
      tints[type] = c.setRGB((c.r / top) ** 1.35 * gain, (c.g / top) ** 1.35 * gain, (c.b / top) ** 1.35 * gain);
    }
    return tints[type];
  };
  const lights = {}, ghosts = {};
  const light = (type) => {
    if (!lights[type]) { const m = lit(new THREE.MeshBasicMaterial({ color: tint(type) })); m.name = 'bar-light-' + type; lights[type] = m; }
    return lights[type];
  };
  const glow = new THREE.MeshBasicMaterial();
  glow.name = 'bar-glow';
  glow.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec3 vKc;\n#ifndef USE_COLOR\nattribute vec3 color;\n#endif\nvoid main() {')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvKc = dot(color.rgb, color.rgb) > 1e-6 ? color.rgb : vec3(1.);');
    s.fragmentShader = 'varying vec3 vKc;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= vKc;');
  };
  glow.customProgramCacheKey = () => 'barglow';
  lit(glow);
  const ghost = (type) => {
    if (!ghosts[type]) {
      const m = new THREE.MeshBasicMaterial({ color: tint(type), transparent: true, depthWrite: false });
      m.name = 'bar-ghost-' + type;
      m.onBeforeCompile = (s) => {
        s.uniforms.uGhost = U.uGhost;
        s.fragmentShader = 'uniform float uGhost;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a *= uGhost;');
      };
      m.customProgramCacheKey = () => 'barghost';
      ghosts[type] = lit(m);
    }
    return ghosts[type];
  };

  return {
    body, trim, dark, light, glow, tint, ghost, U,
    setTier(t) { U.uDetail.value = t >= 1 ? 1 : 0; },
    update(dt) { U.uTime.value += dt; },
  };
}

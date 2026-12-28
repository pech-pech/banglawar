// Enchanted bow, arrows and aim line. Local bow frame: -Z = shot direction, X = across, Y = up; arrow runs on the Z axis.
// The bow is modelled straight along X, then bent in the vertex shader over a centre line solved on the CPU each frame.
// API: setAim(aim|null) (optional, ctx.aim is read anyway), setSpare(n) (n = arrows left, the nocked one included),
//      arrow {pos (tip), dir, visible}, grip (Vector3), stats.
import * as THREE from 'three';
import { WORLD, NEW_WORLD, LEVEL, BOW, AH, YARD, ARCANE, EMBER, MARKS, mulberry32, clamp, smooth } from './layout.js';

const L = 1.06, PTS = 24, BRACE_Y = -0.055, DRAW = 0.36, SIZE = 1.2, ARROW = 1.04;   // limb length, centre line samples, bow drop, draw length, bow scale, arrow length
const MAX_ARROWS = 18, MAX_DOTS = 96, GLYPHS = 8;
const lerp = (a, b, t) => a + (b - a) * t;
const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));

/* ---------- geometry kit ---------- */
function builder() {
  const P = [], N = [], C = [], M = [], v = new THREE.Vector3(), n = new THREE.Vector3(), nm = new THREE.Matrix3(), c = new THREE.Color(), c2 = new THREE.Color();
  return {
    // kind: 0 plain, 1 wood with runes, 2 leaf or feather, 3 gem, 4 glass shaft with core. aM = metal, rough, glow, kind
    add(g, mat, hex, metal, rough, glow = 0, kind = 0, tint = null) {
      if (!g.attributes.normal) g.computeVertexNormals();
      const m = mat || new THREE.Matrix4(), flip = m.determinant() < 0, idx = g.index, cnt = idx ? idx.count : g.attributes.position.count;
      nm.getNormalMatrix(m); c.set(hex);
      for (let i = 0; i < cnt; i++) {
        const j = flip ? i - (i % 3) + [0, 2, 1][i % 3] : i, k = idx ? idx.getX(j) : j;
        v.fromBufferAttribute(g.attributes.position, k); c2.copy(c); if (tint) tint(c2, v);
        n.fromBufferAttribute(g.attributes.normal, k).applyMatrix3(nm).normalize(); v.applyMatrix4(m);
        P.push(v.x, v.y, v.z); N.push(n.x, n.y, n.z); C.push(c2.r, c2.g, c2.b); M.push(metal, rough, glow, kind);
      }
      g.dispose();
    },
    done() {
      const g = new THREE.BufferGeometry(), f = (a, s) => new THREE.Float32BufferAttribute(a, s);
      g.setAttribute('position', f(P, 3)); g.setAttribute('normal', f(N, 3)); g.setAttribute('color', f(C, 3)); g.setAttribute('aM', f(M, 4));
      return g;
    },
  };
}
function grid(nu, nv, fn) {
  const p = [], ix = [], o = [];
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { fn(i / nu, j / nv, o); p.push(o[0], o[1], o[2]); }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
// A ridged leaf blade along +X, width in Z, ridge up; belly = where it is widest, hook = sideways curl.
const blade = (len, w, ridge, belly = 0.7, hook = 0, nu = 9) => grid(nu, 4, (u, v, o) => {
  const s = v * 2 - 1, half = w * 0.5 * Math.pow(Math.sin(Math.PI * Math.pow(clamp(u, 0.004, 0.996), belly)), 0.8);
  o[0] = u * len; o[1] = ridge * (1 - Math.abs(s)) * (half / (w * 0.5)); o[2] = s * half + hook * u * u;
});
const T = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(sx, sy, sz));
const mirror = (m) => new THREE.Matrix4().makeScale(-1, 1, 1).multiply(m);

// Half width of the limb seen from above, at distance s from the grip.
const limbW = (s) => {
  const t = s / L;
  return 0.040 + 0.040 * smooth(0.05, 0.2, t) - 0.050 * smooth(0.3, 0.95, t) + 0.012 * Math.exp(-(((t - 0.62) / 0.05) ** 2));
};
function bowGeometry() {
  const B = builder(), rnd = mulberry32(4711), WOOD = 0xf6d6a2, BRASS = 0xd9a24a, LEATHER = 0x4a2a5e;
  for (const sd of [1, -1]) {
    const put = (g, m, ...r) => B.add(g, sd > 0 ? m : mirror(m), ...r);
    put(grid(52, 12, (u, v, o) => {                                  // carved limb: soft box section with a twist groove near the riser
      const s = 0.055 + u * (L - 0.055), a = v * Math.PI * 2, w = limbW(s) * Math.sqrt(1 - smooth(0.965, 1, u) * 0.98), h = w * 0.5 + 0.004, ca = Math.cos(a), sa = Math.sin(a);
      const groove = 1 + 0.05 * Math.sin(a * 2 + s * 46) * smooth(0.10, 0.2, s) * (1 - smooth(0.26, 0.4, s));
      o[0] = s; o[1] = Math.sign(sa) * Math.pow(Math.abs(sa), 0.7) * h * groove; o[2] = -Math.sign(ca) * Math.pow(Math.abs(ca), 0.7) * w * groove;
    }), T(0, 0, 0), WOOD, 0, 0.5, 1, 1);
    for (const [s, k] of [[0.085, 1.35], [0.125, 1.2], [0.47, 1.22], [0.70, 1.3], [0.735, 1.18]]) {   // brass collars
      const w = limbW(s) * k;
      put(new THREE.TorusGeometry(1, 0.2, 6, 16), T(s, 0, 0, 0, Math.PI / 2, 0, w, w * 0.72, 0.05), BRASS, 1, 0.28);
    }
    for (let i = 0; i < 5; i++) {                                     // wren wing: brass feathers laid along the front edge
      const f = i / 4, len = lerp(0.40, 0.19, f), x = 0.075 + 0.07 * i;
      put(blade(len, lerp(0.115, 0.075, f), 0.018, 0.6, 0.05), T(x, 0.012 - i * 0.004, -0.045, 0, lerp(0.95, 0.42, f), 0.10), i % 2 ? 0xc98d3a : 0xeab95e, 1, 0.3);
    }
    put(blade(0.2, 0.06, 0.014, 0.6, -0.07), T(0.15, 0, 0.05, 0, -0.45, 0), BRASS, 1, 0.32);   // back spur
    put(blade(0.25, 0.09, 0.034, 0.5, -0.06), T(L - 0.12, -0.004, 0, 0, 0.12, 0), 0xf0c06a, 1, 0.24);   // tip horn that holds the string
    put(new THREE.SphereGeometry(0.026, 12, 8), T(L - 0.03, 0.014, 0.002), ARCANE, 0, 0.1, 1, 3);
    put(new THREE.SphereGeometry(0.021, 10, 8), T(0.718, 0.03, 0), EMBER, 0, 0.1, 0.7, 3);
    for (let i = 0; i < 6; i++) {                                     // living leaves on a sprig
      const s = 0.42 + i * 0.088 + rnd() * 0.02, front = i % 2 ? 1 : -1, len = 0.13 + rnd() * 0.06;
      put(blade(len, len * 0.5, 0.012, 0.75, front * -0.02, 6), T(s, 0.012 + rnd() * 0.02, front * limbW(s) * 0.8, 0, front * -(0.75 + rnd() * 0.5), 0.25 + rnd() * 0.3),
        [0x7fae4a, 0x5d9150, 0xa9bf55][i % 3], 0, 0.55, 0.12, 2);
    }
  }
  B.add(grid(16, 12, (u, v, o) => {                                   // grip, violet leather wrap
    const s = (u * 2 - 1) * 0.085, a = v * Math.PI * 2, w = 0.034 + 0.004 * Math.cos(s * 260) * 0.5; o[0] = s; o[1] = Math.sin(a) * w * 0.95; o[2] = -Math.cos(a) * w * 1.1;
  }), null, LEATHER, 0, 0.7);
  B.add(new THREE.SphereGeometry(1, 16, 10), T(0, -0.002, -0.066, 0, 0, 0, 0.034, 0.026, 0.046), ARCANE, 0, 0.08, 1, 3);   // heart stone
  B.add(new THREE.TorusGeometry(1, 0.17, 8, 24), T(0, -0.002, -0.066, Math.PI / 2, 0, 0, 0.042, 0.056, 0.05), 0xf0c06a, 1, 0.25);
  B.add(blade(0.13, 0.05, 0.02, 0.5), T(0, -0.004, -0.11, 0, Math.PI / 2, 0), 0xf0c06a, 1, 0.25);                       // beak under the arrow
  return B.done();
}
// Arrow: tip at the origin, tail at +Z.
function arrowGeometry() {
  const B = builder();
  B.add(new THREE.CylinderGeometry(0.021, 0.019, 0.8, 8, 8, true), T(0, 0, 0.53, Math.PI / 2, 0, 0), 0xbff8ee, 0, 0.12, 1, 4);
  for (const r of [0, Math.PI / 2]) B.add(blade(0.21, r ? 0.08 : 0.17, 0.018, 0.5), T(0, 0, 0.21, 0, Math.PI / 2, 0).premultiply(new THREE.Matrix4().makeRotationZ(r)), 0xf0b95a, 1, 0.24);   // point at -Z
  for (const s of [1, -1]) B.add(blade(0.13, 0.035, 0.01, 0.6, s * 0.045), T(s * 0.01, 0, 0.15, 0, -Math.PI / 2 + s * 0.45, 0), 0xd9a24a, 1, 0.3);
  for (const z of [0.205, 0.235, 0.70, 0.945]) B.add(new THREE.TorusGeometry(0.0235, 0.007, 4, 9), T(0, 0, z), 0xf0b95a, 1, 0.28);
  for (let i = 0; i < 3; i++) {
    const vane = grid(14, 2, (u, v, o) => {                           // swept feather with a cut trailing edge
      const h = 0.115 * smooth(0, 0.55, u) * (1 - 0.55 * smooth(0.86, 1, u)); o[0] = 0.014 + v * h; o[1] = 0.007 * Math.sin(u * 5) * v; o[2] = 0.70 + u * 0.24 + v * 0.055;
    });
    B.add(vane, new THREE.Matrix4().makeRotationZ(-Math.PI / 6 + i * Math.PI * 2 / 3), 0xfff0dc, 0, 0.6, 0.35, 2,
      (c, v) => { const bar = Math.sin(v.z * 62) > 0.35; if (bar) c.setRGB(0.32, 0.16, 0.62); });
  }
  B.add(new THREE.SphereGeometry(0.024, 10, 8), T(0, 0, 0.985, 0, 0, 0, 1, 1, 1.5), ARCANE, 0, 0.1, 1, 3);
  return B.done();
}
// Own rune alphabet: R = crisp stroke, G = soft halo. One row of 8.
function runeAtlas() {
  const S = 128, cv = document.createElement('canvas'); cv.width = S * GLYPHS; cv.height = S;
  const g = cv.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, cv.width, S);
  g.globalCompositeOperation = 'lighter'; g.lineCap = g.lineJoin = 'round';
  for (let i = 0; i < GLYPHS; i++) {
    const path = new Path2D(MARKS[i * 4]); g.setTransform(0.92, 0, 0, 0.92, i * S + 64, 64);
    for (let w = 40; w > 6; w -= 3) { g.lineWidth = w; g.strokeStyle = 'rgb(0,13,0)'; g.stroke(path); }
    g.lineWidth = 9; g.strokeStyle = 'rgb(255,0,0)'; g.stroke(path);
  }
  const t = new THREE.CanvasTexture(cv); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; return t;
}

/* ---------- shaders ---------- */
const BEND = /* glsl */`
uniform vec4 uBend[${PTS + 1}];
void bend(inout vec3 p, inout vec3 n) {
  float sd = p.x < 0. ? -1. : 1., s = abs(p.x), f = clamp(s / ${L.toFixed(3)}, 0., 1.) * ${PTS}.;
  int i = int(min(floor(f), ${PTS - 1}.)); vec4 c = mix(uBend[i], uBend[i + 1], f - float(i));
  float ca = cos(c.z), sa = sin(c.z), over = max(0., s - ${L.toFixed(3)});
  vec3 Tn = vec3(ca, 0., -sa), Nn = vec3(sa, 0., ca);
  vec3 q = vec3(c.x, p.y, -c.y) + Nn * p.z + Tn * over, m = Tn * (n.x * sd) + Nn * n.z; m.y = n.y;
  q.x *= sd; m.x *= sd; p = q; n = m;
}`;
const g3 = (a, k = 1) => `vec3(${a.map((v) => (v * k).toFixed(4)).join(', ')})`, WET = LEVEL === 'storm', FIRES = !!WORLD.twist?.fires;   // storm: rain runs over bow and arrow. forge: the arrow can burn
// what the brass mirrors: hall dusk, or the sky of the new world
const ENV = NEW_WORLD ? `vec3 c = mix(${g3(WORLD.sky.hor)} + .05, ${g3(WORLD.sky.mid)} + .05, smoothstep(-.05, .65, d.y));
  c = mix(${g3(WORLD.refl)}, c, smoothstep(-.35, .05, d.y));` : `vec3 c = mix(vec3(.95, .42, .20), vec3(.20, .19, .50), smoothstep(-.05, .65, d.y));
  c = mix(vec3(.10, .07, .10), c, smoothstep(-.35, .05, d.y));`;
const FRAG_HEAD = /* glsl */`
varying vec4 vM; varying vec3 vL; varying vec3 vNl; varying vec4 vFx;
uniform sampler2D uRunes; uniform float uPull, uDim, uT, uWake; uniform vec3 uSunDirB;${FIRES ? ' uniform float uBurn;' : ''}
float bGlow; vec3 bEm;
vec3 bEnv(vec3 d) {
  ${ENV}
  float s = max(dot(d, uSunDirB), 0.);
  return c + ${NEW_WORLD ? g3(WORLD.sunCol) : 'vec3(6., 3.3, 1.6)'} * (pow(s, 48.) * 1.6 + pow(s, 7.) * .28);
}
float bHash(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }`;
const FRAG_COLOR = /* glsl */`
#include <color_fragment>
bEm = vec3(0.);
float kind = floor(vM.w + .5), metal = vM.x;
vec3 arc = vec3(.16, .92, .74);
if (vFx.y > .001) {                                    // dissolve from the tail to the head, hot rim
  float d = bHash(floor(vL * 90.)) * .35 + (1. - clamp(vL.z / ${ARROW}, 0., 1.)) * .65 + .02, e = d - vFx.y * 1.05;
  if (e < 0.) discard; bEm += arc * 5. * smoothstep(.12, 0., e);
}
if (kind == 1.) {
  float s = abs(vL.x), grain = sin(vL.z * 420. + sin(vL.x * 21.) * 3. + vL.y * 160.) * .5 + .5;
  diffuseColor.rgb *= mix(.84, 1.05, grain * .55 + .45 * (sin(vL.x * 63. + vL.z * 90.) * .5 + .5));
  float t = s / ${L.toFixed(3)}, w = .040 + .040 * smoothstep(.05, .2, t) - .050 * smoothstep(.3, .95, t), v = vL.z / w;
  bEm += diffuseColor.rgb * vec3(.20, .15, .11);
  float edge = smoothstep(.66, .72, abs(v)) * smoothstep(.98, .9, abs(v)) * smoothstep(.2, .5, vNl.y) * smoothstep(.13, .16, s);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.70, .36, .07), edge); metal = max(metal, edge);
  float u = (s - .165) / .135, cell = floor(u), up = smoothstep(.25, .6, vNl.y);
  if (cell >= 0. && cell < 5.5 && up > 0.) {
    vec2 q = vec2(v * .60 + .5, fract(u)); vec2 uvR = vec2((mod(cell * 3. + (vL.x < 0. ? 4. : 0.), 8.) + clamp(q.x, .02, .98)) / 8., q.y);
    vec4 r = textureGrad(uRunes, uvR, dFdx(vec2(v * .078, u)), dFdy(vec2(v * .078, u)));
    float on = smoothstep(cell * .14, cell * .14 + .2, uPull), beat = .85 + .15 * sin(uT * 2.1 - cell * .8);
    diffuseColor.rgb *= 1. - up * max(.8 * r.r, r.g * (.4 + .5 * on));
    bEm += up * uDim * (arc * vec3(.35, 1., 1.) * r.r * (.75 * beat + 1.0 * on + .8 * uWake) + vec3(.01, .62, .50) * r.g * (.05 + .55 * on + .4 * uWake));
  }
}
if (kind == 2.) bEm += diffuseColor.rgb * vM.z * mix(.5, 1.4, vFx.x);`;
const FRAG_EM = /* glsl */`
#include <emissivemap_fragment>
{
  vec3 Vw = normalize(vViewPosition), nW = inverseTransformDirection(normal, viewMatrix), vW = inverseTransformDirection(Vw, viewMatrix);
  float fr = pow(1. - clamp(dot(normal, Vw), 0., 1.), 4.); vec3 env = bEnv(reflect(-vW, nW));
  totalEmissiveRadiance += env * mix(vec3(.05 + .5 * fr) * (1. - roughnessFactor), diffuseColor.rgb * .85, metalnessFactor);
  if (kind == 2.) totalEmissiveRadiance += diffuseColor.rgb * vec3(1., .6, .3) * .8 * max(dot(-nW, uSunDirB), 0.);
  if (kind == 3.) { float c = pow(clamp(dot(normal, Vw), 0., 1.), 2.2); totalEmissiveRadiance += diffuseColor.rgb * uDim * (.25 + c) * vM.z * (1.1 + 2.2 * uPull + 2. * uWake) * (vFx.w > .5 ? .4 + vFx.x : 1.) + env * .3 * fr; }
  if (kind == 4.) {
    float c = clamp(dot(normal, Vw), 0., 1.), run = .7 + .3 * sin(vL.z * 26. + uT * 9.);
    diffuseColor.rgb *= .25; totalEmissiveRadiance += arc * (pow(c, 3.) * 3. * run * vFx.x + .18) + vec3(.8, 1., .95) * pow(c, 14.) * 1.6 * vFx.x + env * (.12 + .8 * fr);
  }
${WET ? /* glsl */`  { vec3 b = vL * vec3(70., 70., 46.); b.z -= uT * 1.6; vec3 bi = floor(b), bf = fract(b) - .5; float h = bHash(bi + 3.), bead = step(.72, h) * smoothstep(.42, .1, length(bf));   // beads of rain, and a cold glint that runs along
    totalEmissiveRadiance += env * bead * .9 + vec3(.75, .95, 1.1) * (bead * .35 * pow(abs(sin(uT * 2. + h * 40.)), 6.) + .5 * fr * smoothstep(.93, 1., sin(vL.z * 7. + vL.x * 5. - uT * 3.))); }
` : ''}${FIRES ? /* glsl */`  if (vFx.x > 1. && uBurn > 0.) { float h = bHash(floor(vL * 60. + vec3(0., 0., uT * 14.))), c = clamp(dot(normal, Vw), 0., 1.);     // red hot under the flames
    totalEmissiveRadiance = mix(totalEmissiveRadiance, vec3(2.6, .55, .07) * (.35 + .5 * h) + vec3(3., 1.7, .5) * pow(c, 4.) * .5, uBurn * .85); }
` : ''}  totalEmissiveRadiance += bEm;
}`;
function dress(ctx, mat, uni, bent) {
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uni);
    const head = `attribute vec4 aM; varying vec4 vM; varying vec3 vL; varying vec3 vNl; varying vec4 vFx; uniform float uT; ${bent ? BEND : 'attribute vec4 iFx;'}\n`;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + head)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
        vec3 bP = position; vM = aM; vL = position; vNl = normal; vFx = ${bent ? 'vec4(1., 0., 0., 0.)' : 'vec4(iFx.x, iFx.y, iFx.z, 1.)'};
        ${bent ? 'if (aM.w > 1.5 && aM.w < 2.5) bP.y += .010 * sin(uT * 2.3 + position.x * 19.); bend(bP, objectNormal);'
          : `bP.x += iFx.z * sin(position.z * 5.4 + iFx.w) * (.3 + position.z); `}`)
      .replace('#include <begin_vertex>', 'vec3 transformed = bP;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + FRAG_HEAD)
      .replace('#include <color_fragment>', FRAG_COLOR)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor = vM.y${WET ? ' * .4' : ''};`)
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = metal;')
      .replace('#include <emissivemap_fragment>', FRAG_EM);
  };
  mat.customProgramCacheKey = () => '';
  try { ctx.api.atmos?.atmos?.(mat); } catch (e) { console.error('[glass] bow atmos', e); }
  const k = mat.customProgramCacheKey; mat.customProgramCacheKey = function () { return (bent ? 'bow|' : 'arrow|') + k.call(this); };   // atmos may share one key for all
  return mat;
}
const ADD = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, side: THREE.DoubleSide };

/* ---------- module ---------- */
export function createBow(ctx) {
  const root = new THREE.Group(); root.name = 'bow'; ctx.scene.add(root);
  const runes = runeAtlas(), uT = { value: 0 }, uPull = { value: 0 }, uDim = { value: 1 }, uWake = { value: 0 }, uBurn = { value: 0 }, uThird = { value: 0 }, uRunes = { value: runes };
  const uBend = { value: Array.from({ length: PTS + 1 }, () => new THREE.Vector4()) };
  const uni = { ...(FIRES ? { uBurn } : {}), uT, uPull, uDim, uWake, uRunes, uBend, uSunDirB: ctx.U.uSunDir };
  const noCull = (m, layer = true) => { m.frustumCulled = false; if (layer) m.layers.enable(1); return m; };

  // bow
  const bow = noCull(new THREE.Mesh(bowGeometry(), dress(ctx, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide }), uni, true)));
  bow.position.y = BRACE_Y; bow.scale.setScalar(SIZE); bow.castShadow = true; root.add(bow);
  const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  depth.onBeforeCompile = (sh) => {
    sh.uniforms.uBend = uBend;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + BEND)
      .replace('#include <begin_vertex>', 'vec3 transformed = position, bN = vec3(0., 1., 0.); bend(transformed, bN);');
  };
  depth.customProgramCacheKey = () => 'bow-depth'; bow.customDepthMaterial = depth;

  // light string
  const sg = new THREE.BufferGeometry(); {
    const p = [], ix = [], n = 40; for (let i = 0; i <= n; i++) { p.push(i / n, -1, 0, i / n, 1, 0); if (i < n) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } }
    sg.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); sg.setIndex(ix);
  }
  const uTip = { value: new THREE.Vector3() }, uNock = { value: new THREE.Vector4() };
  const string = noCull(new THREE.Mesh(sg, new THREE.ShaderMaterial({ ...ADD, uniforms: { uTip, uNock, uPull, uDim, uT, uWake },
    vertexShader: `uniform vec3 uTip; uniform vec4 uNock; uniform float uT; varying vec2 vU;
      vec3 P(float u) { float k = 1. - abs(u * 2. - 1.); vec3 a = uTip; a.x *= u < .5 ? -1. : 1.; vec3 p = mix(a, uNock.xyz, k); p.z += uNock.w * sin(u * 3.14159) * cos(u * 9.42); return p; }
      void main() { float u = position.x; vU = vec2(u, position.y);
        vec3 a = (modelMatrix * vec4(P(u), 1.)).xyz, b = (modelMatrix * vec4(P(u + (u < .5 ? .01 : -.01)), 1.)).xyz, d = (u < .5 ? 1. : -1.) * (b - a), c = cameraPosition - a;
        vec3 s = normalize(cross(d, c)); a += s * position.y * max(.022, length(c) * .0030);
        gl_Position = projectionMatrix * viewMatrix * vec4(a, 1.); }`,
    fragmentShader: `uniform float uPull, uDim, uT, uWake; varying vec2 vU;
      void main() { float r = abs(vU.y), core = smoothstep(.34, .10, r), h = exp(-r * r * 5.) - .0067, k = 1. - abs(vU.x * 2. - 1.);
        float run = .8 + .2 * sin(k * 22. - uT * 7.), e = (1. + 2.6 * uPull + 3. * uWake) * uDim;
        gl_FragColor = vec4((vec3(.75, 1., .92) * core * 1.5 * run + vec3(.10, .80, .62) * h * (.45 + .5 * k * uPull)) * e, core * .8 + h * .25); }` })));
  string.renderOrder = 11; root.add(string);

  // all arrows in one draw: instance 0 = nocked or flying, 1.. = fan
  const ag = arrowGeometry(), fx = new THREE.InstancedBufferAttribute(new Float32Array(MAX_ARROWS * 4), 4).setUsage(THREE.DynamicDrawUsage);   // glow, dissolve, flex, phase
  ag.setAttribute('iFx', fx);
  const arrows = noCull(new THREE.InstancedMesh(ag, dress(ctx, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide }), uni, false), MAX_ARROWS));
  arrows.instanceMatrix.setUsage(THREE.DynamicDrawUsage); arrows.castShadow = true; ctx.scene.add(arrows);
  /* a full quiver throws one shadow blob anyway: the nocked arrow and three spares are enough */
  let drawn = 0;
  arrows.onBeforeShadow = () => { drawn = arrows.count; arrows.count = Math.min(4, drawn); };
  arrows.onAfterShadow = () => { arrows.count = drawn; };
  const hg = new THREE.BufferGeometry();
  hg.setAttribute('position', new THREE.Float32BufferAttribute([0, -1, 0, 0, 1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 1, -1, 1, 1, 1, -1, 1, 1, 1, 1], 3));
  hg.setIndex([0, 1, 2, 2, 1, 3, 4, 5, 6, 6, 5, 7]); hg.setAttribute('iFx', fx);
  const halo = noCull(new THREE.InstancedMesh(hg, new THREE.ShaderMaterial({ ...ADD, uniforms: { uT, uBurn },
    vertexShader: `attribute vec4 iFx; varying vec3 vU; varying float vG;
      void main() { mat4 M = modelMatrix * instanceMatrix; vec3 A = (M * vec4(0., 0., .16, 1.)).xyz, B = (M * vec4(0., 0., 1.02, 1.)).xyz, p; vU = position;
        float sc = length(M[2].xyz); vG = iFx.x * (1. - iFx.y);
        if (position.z < .5) { p = mix(A, B, position.x); p += normalize(cross(B - A, cameraPosition - p) + 1e-5) * position.y * max(.075, length(cameraPosition - p) * .0042) * sc; }
        else { p = (M * vec4(0., 0., .1, 1.)).xyz; vec3 f = normalize(cameraPosition - p), r = normalize(cross(vec3(0., 1., 0.), f) + 1e-5); p += (r * position.x + cross(f, r) * position.y) * .24 * sc * min(1., iFx.x); }
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
    fragmentShader: `varying vec3 vU; varying float vG; uniform float uT${FIRES ? ', uBurn' : ''};
      void main() { float a; if (vU.z < .5) { a = (exp(-vU.y * vU.y * 5.) - .0067) * smoothstep(0., .12, vU.x) * smoothstep(1., .85, vU.x) * (.55 + .2 * sin(vU.x * 20. + uT * 9.)); }
        else a = pow(max(0., 1. - length(vU.xy)), 2.5) * .5 * max(0., vG - .6);
        gl_FragColor = vec4(${FIRES ? 'mix(vec3(.12, .85, .68), vec3(1., .34, .06), uBurn * step(1., vG))' : 'vec3(.12, .85, .68)'} * a * vG * 1.5, a * .18 * min(1., vG)); }` }), MAX_ARROWS));
  halo.instanceMatrix = arrows.instanceMatrix; halo.renderOrder = 10; ctx.scene.add(halo);

  // fire round the arrow: tongues that are born on head and shaft, lick back and up, and die. One draw, all in the shader
  const FL = 34, uTipF = { value: new THREE.Vector3() }, uTailF = { value: new THREE.Vector3() }, uCalm = { value: 1 }; let flames = null;
  if (FIRES) {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], 3)); g.setIndex([0, 1, 2, 2, 1, 3]);
    g.setAttribute('iR', new THREE.InstancedBufferAttribute(Float32Array.from({ length: FL * 4 }, ((r) => () => r())(mulberry32(90210))), 4)); g.instanceCount = FL;
    flames = noCull(new THREE.Mesh(g, new THREE.ShaderMaterial({ ...ADD, uniforms: { uT, uBurn, uTipF, uTailF, uCalm },
      vertexShader: `attribute vec4 iR; uniform vec3 uTipF, uTailF; uniform float uT, uBurn, uCalm; varying vec2 vP; varying vec3 vK;
        void main() { float n = uT * (2.1 + 1.3 * iR.x) + iR.y, k = fract(n), id = fract(iR.z + floor(n) * .618); vec3 ax = uTailF - uTipF;
          vec3 vel = ax * .5 + vec3(0., .26 * uCalm, 0.), sd = normalize(cross(ax, vec3(0., 1., 0.)) + 1e-5), p = uTipF + ax * (pow(id, 1.35) * .95 - .02) + vel * k * (.45 + .8 * iR.w); float an = iR.w * 6.283 + floor(n) * 2.4;
          p += (sd * cos(an) + vec3(0., sin(an), 0.)) * (.035 + .05 * k);
          vec4 mv = viewMatrix * vec4(p, 1.); float z = -mv.z; vec2 d = (viewMatrix * vec4(vel, 0.)).xy; vec2 a = normalize(d + vec2(0., .001)); float s = mix(.17, .10, id) * (.55 + .8 * k) * mix(.6, 1., uBurn) * mix(.6, 1., uCalm), l = 1. + 1.5 * length(d);
          s = max(s, z * .0045); mv.xy += (a.yx * vec2(1., -1.) * position.x + a * (position.y * l + .3)) * s;
          vP = position.xy; vK = vec3(k, iR.w * 7. + floor(n), smoothstep(0., .1, k) * (1. - k) * uBurn * smoothstep(.45, 1.3, z) * uCalm); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `varying vec2 vP; varying vec3 vK; float h(vec2 p) { p = fract(p * vec2(.1031, .1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.3); }
        float ns(vec2 p) { vec2 i = floor(p), f = fract(p); f *= f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + 1.), f.x), f.y); }
        void main() { float r = dot(vP, vP); if (r > 1.) discard; vec2 q = vec2(vP.x * 2. + vK.y * 3.7, vP.y * 1.6 - vK.x * 3. + vK.y); float n = ns(q) * .65 + ns(q * 2.3) * .35, w = .74 - .44 * smoothstep(-.6, 1., vP.y);
          float e = 1. - length(vec2(vP.x / w, vP.y + .12)) + (n - .5) * 1.2 - vK.x * .4, m = smoothstep(0., .4, e) * (1. - smoothstep(.7, 1., r)) * vK.z; if (m < .003) discard;
          vec3 c = mix(vec3(.9, .1, .015), vec3(1., .42, .07), smoothstep(.05, .5, e)); c = mix(c, vec3(1., .86, .45), smoothstep(.45, 1., e)); gl_FragColor = vec4(c * 2.7, .35) * m; }` })));
    flames.renderOrder = 12; flames.visible = false; ctx.scene.add(flames);
  }

  // aim line
  const dg = new THREE.InstancedBufferGeometry();
  dg.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], 3)); dg.setIndex([0, 1, 2, 2, 1, 3]);
  const iA = new THREE.InstancedBufferAttribute(new Float32Array(MAX_DOTS * 4), 4).setUsage(THREE.DynamicDrawUsage), iB = new THREE.InstancedBufferAttribute(new Float32Array(MAX_DOTS * 2), 2).setUsage(THREE.DynamicDrawUsage);
  dg.setAttribute('iA', iA); dg.setAttribute('iB', iB); dg.instanceCount = 0;
  const line = noCull(new THREE.Mesh(dg, new THREE.ShaderMaterial({ ...ADD, depthTest: false, uniforms: { uT, uRunes, uThird },
    vertexShader: `uniform float uThird; attribute vec4 iA; attribute vec2 iB; varying vec2 vP; varying vec3 vI;
      void main() { vP = position.xy; vI = vec3(iA.w, iB); vec4 v = viewMatrix * vec4(iA.x, ${AH.toFixed(3)}, iA.y, 1.); v.xy += position.xy * iA.z * mix(1., .8 * clamp(-v.z / 5.5, 1., 1.9), uThird); gl_Position = projectionMatrix * v; }`,
    fragmentShader: `uniform float uT; uniform sampler2D uRunes; varying vec2 vP; varying vec3 vI;
      void main() { float r = length(vP), c = 0., d = 0.;                 // c = light, d = dark backing so it reads on a bright floor
        if (vI.x < .5) { c = smoothstep(.52, .30, r) * 1.7 + .5 * exp(-r * r * 5.); d = smoothstep(1., .35, r) * .55; }
        else if (vI.x < 1.5) { vec4 t = texture2D(uRunes, vec2((vI.z + vP.x * .42 + .5) / 8., vP.y * .46 + .5)); c = t.r * 1.7 + t.g * .3; d = clamp(t.g * 1.1, 0., .6); }
        else { float a = atan(vP.y, vP.x) + uT * .9, w = fwidth(r) * 1.2; c = smoothstep(.055 + w, .02, abs(r - .66)) * 2. + smoothstep(.04 + w, .01, abs(r - .88)) * step(.35, fract(a * 1.27324)) * 1.3 + smoothstep(.2, .1, r) * 2.;
          d = smoothstep(1., .75, r) * .4; }
        gl_FragColor = vec4(vec3(.42, 1., .86) * c, clamp(d + c * .4, 0., .85)) * vI.y * step(r, 1.42); }` })), false);
  line.renderOrder = 12; line.visible = false; ctx.scene.add(line);

  /* state */
  const S = { spare: null, auto: true, manual: null, pull: 0, vel: 0, evPull: 0, evAge: 9, aimK: 0, yaw: 0, dim: 1, shake: 9, wake: 0, kick: 0, kickV: 0,
    third: ctx.view === 'third' ? 1 : 0, nock: 0, mode: 'nock', end: 0, flex: 0, tip0: 0.3, lineK: 0, spin: 0, born: 0, lastS: 0, tier: 2 };
  const left = () => S.spare ?? ctx.tw('arrows') ?? 4;
  const out = { pos: new THREE.Vector3(BOW.x, AH, BOW.z), dir: new THREE.Vector3(0, 0, -1), yaw: 0, visible: true }, grip = new THREE.Vector3(BOW.x, AH, BOW.z);
  const fan = Array.from({ length: MAX_ARROWS }, () => ({ k: 0, a: 0 }));
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), eu = new THREE.Euler(0, 0, 0, 'YXZ'), p = new THREE.Vector3(), p2 = new THREE.Vector3(), sc = new THREE.Vector3();
  const p3 = new THREE.Vector3(), q3 = new THREE.Quaternion(), qUp = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2), axZ = new THREE.Vector3(0, 0, 1);
  const last = { path: null, n: 0, x: new Float32Array(MAX_DOTS), z: new Float32Array(MAX_DOTS) }, tp = { x: 0, z: 0, dx: 0, dz: -1, seg: 0 };
  const yawOf = (dx, dz) => Math.atan2(-dx, -dz);
  const wrap = (a) => { a = (a + Math.PI) % (Math.PI * 2); return (a < 0 ? a + Math.PI * 2 : a) - Math.PI; };

  ctx.bus.on('draw', (e) => { S.evPull = e?.pull || 0; S.evAge = 0; });
  ctx.bus.on('release', (e) => {
    S.manual = null; S.evAge = 9; S.vel = -34; S.wake = 1; S.kickV = 2.4; S.flex = 0.05; S.mode = 'fly';
    S.tip0 = clamp(ARROW - nockZ(S.pull), 0.1, 0.6); if (e && e.angle != null) S.yaw = yawOf(Math.cos(e.angle), Math.sin(e.angle));
    if (S.auto) S.spare = Math.max(0, left() - 1);
    ctx.glow?.(grip, ARCANE, 5, 3.5, 0.45);
  });
  ctx.bus.on('cancel', () => { S.manual = null; S.evAge = 9; S.dim = 0.15; S.shake = 0; });
  ctx.bus.on('bounce', () => { S.flex = 0.075; });
  ctx.bus.on('arrowend', () => { if (S.mode === 'fly') { S.mode = 'end'; S.end = 0; } });
  ctx.bus.on('stage', () => { S.manual = null; S.mode = 'nock'; S.nock = 0; if (S.auto) S.spare = null; });
  ctx.bus.on('end', (e) => { if (e?.win) S.wake = 1.2; });

  let burning = false; if (FIRES) ctx.bus.on('fire', () => { burning = true; });
  const HOTLIGHT = 0xff7a24;
  function fire(dt, on) {                                             // p, q = tip and turn of the live arrow right now
    uBurn.value = on ? Math.min(1, uBurn.value + dt * 7) : Math.max(0, uBurn.value - dt * 4.5); flames.visible = uBurn.value > 0.01; if (!flames.visible) return;
    uCalm.value = damp(uCalm.value, ctx.hold ? 0.3 : 1, 8, dt); if (on) { uTipF.value.copy(p); uTailF.value.set(0, 0, 1.0).applyQuaternion(q).add(p); }
  }

  // centre line: x across, y forward, z heading; pull rolls the limbs back
  function solve(pull) {
    let x = 0, f = 0; const h = L / PTS, u = uBend.value;
    for (let i = 0; i <= PTS; i++) {
      const t = i / PTS;
      const a = 0.42 * smooth(0.02, 0.16, t) - 1.18 * smooth(0.16, 0.5, t) + 1.55 * smooth(0.68, 1, t) - pull * (0.40 * smooth(0.10, 0.62, t) + 0.10 * smooth(0.8, 1, t));
      u[i].set(x, f, a, 0); x += Math.cos(a) * h; f += Math.sin(a) * h;
    }
    const e = u[PTS]; uTip.value.set(e.x * SIZE, BRACE_Y + 0.012, (-e.y + 0.012) * SIZE);
  }
  solve(0);
  const nockZ = (pull) => uTip.value.z + 0.01 + DRAW * pull;
  function at(path, s, o) {
    const g = path.segs; let i = 0; while (i < g.length - 1 && g[i + 1].s0 <= s) i++;
    const k = clamp(s - g[i].s0, 0, g[i].len); o.x = g[i].x + g[i].dx * k; o.z = g[i].z + g[i].dz * k; o.dx = g[i].dx; o.dz = g[i].dz; o.seg = i; return o;
  }
  // a full hand keeps the width of seven arrows: more arrows only stand closer
  function fanPose(i, n, t, o, oq) {                                 // hand of arrows beside the bow, right side; in 3rd person they stand ahead, clear of the lens
    const gaps = Math.max(1, n - 1), step = Math.min(0.24, 0.92 / gaps), a = (i - (n - 1) / 2) * step + 0.10, bob = Math.sin(t * 1.3 + i * 1.1) * 0.03 * (ctx.reduced ? 0.3 : 1);
    o.set(BOW.x + 1.95 + Math.sin(a) * 1.15, AH - 0.05 + i * Math.min(0.035, 0.21 / gaps) + bob, BOW.z + 0.95 - Math.cos(a) * 1.15);
    oq.setFromEuler(eu.set(0.10 + bob * 0.6, -a, Math.sin(t * 0.8 + i) * 0.3));
    if (S.third > 0.001) {                                            // tips up, vanes above the bow limb as the low lens sees it, splayed so each one counts
      const thin = 1 - smooth(0.42, 0.7, (ctx.w || 1) / (ctx.h || 1)), j = i - (n - 1) / 2, lean = j * Math.min(0.17, 0.68 / gaps) + 0.06, len = 0.93;
      p3.set(BOW.x + 1.75 - 0.3 * thin + j * Math.min(0.08, 0.31 / gaps) + Math.sin(lean) * len, 0.52 + 0.16 * thin + Math.cos(lean) * len + bob * 0.5, BOW.z - 2.05 - j * 0.02);
      q3.setFromAxisAngle(axZ, -lean).multiply(qUp);
      const k = smooth(0, 1, S.third); o.lerp(p3, k); o.y += Math.sin(k * Math.PI) * 0.25; oq.slerp(q3, k);
    }
  }
  function put(i, pos, quat, s, glow, dis, flex, ph, slim = 1) {
    s = Math.max(s, 1e-4); m4.compose(pos, quat, sc.set(s * slim, s * slim, s)); arrows.setMatrixAt(i, m4); fx.setXYZW(i, glow, dis, flex, ph);
  }

  function aimLine(aim, dt) {
    S.lineK = aim ? Math.min(1, S.lineK + dt * 9) : Math.max(0, S.lineK - dt * 6);
    line.visible = S.lineK > 0.01; if (!line.visible) return;
    let n = 0; const A = iA.array, B = iB.array, t = ctx.rt || ctx.time;
    const dot = (x, z, size, type, al, gl) => { if (n >= MAX_DOTS) return; A[n * 4] = x; A[n * 4 + 1] = z; A[n * 4 + 2] = size; A[n * 4 + 3] = type; B[n * 2] = al; B[n * 2 + 1] = gl; n++; };
    if (aim) {
      const pa = aim.path?.segs?.length ? aim.path : straight(aim.angle), segs = pa.segs, start = 0.95 - 0.35 * aim.pull;
      // with barriers, portals and bumpers add segments: the line runs to the path's end (trace stops it at one real bounce)
      const extra = pa.jumps || pa.bounces?.some((b) => b.kind === 'bar');
      let hit = 1; while (hit < segs.length - 1 && segs[hit].jump) hit++;                      // where the first bounce starts its segment
      const end = Math.min(ctx.tw('aimLen') || 8, extra ? pa.len : segs.length > 1 ? segs[1].s0 + segs[1].len : segs[0].len), gap = Math.max(0.30 * (1 + 0.5 * S.third), (end - start) / (MAX_DOTS - 6));   // spread out for the low eye
      const flow = ctx.reduced ? 0 : (t * 0.55) % (gap * 4);
      for (let k = 0, s = start + flow - gap * 4; s < end; s += gap, k++) {
        if (s < start) continue; at(pa, s, tp);
        const id = k - Math.floor((t * 0.55) / (gap * 4)) * 4, rune = ((id % 4) + 4) % 4 === 0;
        const fade = smooth(start, start + 0.35, s) * (1 - 0.75 * smooth(end * 0.55, end, s)) * (1 - smooth(end - 0.3, end, s));
        dot(tp.x, tp.z, rune ? 0.19 : 0.085, rune ? 1 : 0, fade * 0.95, (((id >> 2) % GLYPHS) + GLYPHS) % GLYPHS);
      }
      if (hit < segs.length && !segs[hit].jump && segs[hit].s0 < end - 0.02) dot(segs[hit].x, segs[hit].z, 0.30 + 0.02 * Math.sin(t * 5), 2, 1, 0);
      last.n = n; last.alpha ||= new Float32Array(MAX_DOTS); for (let i = 0; i < n; i++) last.alpha[i] = B[i * 2];
    } else n = last.n;
    for (let i = 0; i < n; i++) B[i * 2] = last.alpha[i] * S.lineK * (aim ? 1 : S.lineK);
    dg.instanceCount = n; iA.needsUpdate = iB.needsUpdate = true;
  }
  const strait = { segs: [{ x: BOW.x, z: BOW.z, dx: 0, dz: -1, len: 1, s0: 0 }], len: 1 };
  function straight(angle) {                                          // admin default: only if play gives no path
    const g = strait.segs[0]; g.dx = Math.cos(angle); g.dz = Math.sin(angle);
    const tx = g.dx > 1e-6 ? (YARD.x1 - g.x) / g.dx : g.dx < -1e-6 ? (YARD.x0 - g.x) / g.dx : 99, tz = g.dz > 1e-6 ? (YARD.z1 - g.z) / g.dz : g.dz < -1e-6 ? (YARD.z0 - g.z) / g.dz : 99;
    g.len = strait.len = Math.min(tx, tz); return strait;
  }

  /** Path length of the tip in flight f: it leaves the string a little ahead of f.s. */
  const tipS = (f) => Math.min(f.path.len, f.s + S.tip0 * Math.exp(-f.s / 0.9));
  function update(dt) {
    /* a projectile look (looks.js) draws the shot: no arrow, no halo, no spare arrows here */
    const lk = ctx.api.looks, look = !!lk && lk.shot !== 'classic', tint = look ? lk.color : ARCANE;
    const t = ctx.time, aim = ctx.flight ? null : (ctx.aim || S.manual), calm = ctx.reduced ? 0.25 : 1;
    S.third = damp(S.third, ctx.view === 'third' ? 1 : 0, 6, dt); uThird.value = S.third;
    uT.value = t; S.evAge += dt; S.shake += dt;
    // pull: follows the finger closely, snaps back like a spring
    const want = aim ? clamp(aim.pull, 0, 1) : S.evAge < 0.12 ? S.evPull * 0.6 : 0;
    if (want > 0.001) { S.pull = damp(S.pull, want, 28, dt); S.vel = 0; }
    else for (let k = 0; k < 4; k++) { const h = dt / 4; S.vel += (-2600 * S.pull - 17 * S.vel) * h; S.pull = clamp(S.pull + S.vel * h, -0.16, 1); }
    S.aimK = damp(S.aimK, aim ? 1 : 0, aim ? 20 : 4, dt); S.wake = Math.max(0, S.wake - dt * 1.7); S.dim = damp(S.dim, 1, 2.6, dt);
    S.kickV += (-160 * S.kick - 15 * S.kickV) * dt; S.kick += S.kickV * dt; S.flex *= Math.exp(-dt * 5);
    S.yaw = wrap(aim ? S.yaw + wrap(yawOf(Math.cos(aim.angle), Math.sin(aim.angle)) - S.yaw) * (1 - Math.exp(-32 * dt)) : ctx.flight ? S.yaw : S.yaw * Math.exp(-2.2 * dt));
    const idle = (1 - S.aimK) * calm, shake = ctx.reduced ? 0 : Math.exp(-S.shake * 9) * Math.sin(S.shake * 62) * 0.075;
    const strain = S.pull > 0.85 && aim && !ctx.reduced ? 0.0035 * Math.sin(t * 57) : 0;
    root.rotation.order = 'YXZ';
    root.rotation.set(0.06 * idle * Math.sin(t * 0.9), S.yaw + 0.07 * idle * Math.sin(t * 0.55) + strain, 0.20 + 0.06 * idle * Math.sin(t * 0.7 + 1));
    const dx = -Math.sin(S.yaw), dz = -Math.cos(S.yaw);
    root.position.set(BOW.x - dx * S.kick - dz * shake, AH + 0.05 * idle * Math.sin(t * 1.25), BOW.z - dz * S.kick + dx * shake);
    root.updateMatrix(); grip.copy(root.position);
    solve(S.pull); uPull.value = clamp(S.pull, 0, 1); uDim.value = S.dim; uWake.value = S.wake;
    const vib = S.vel ? clamp(S.vel * 0.0016, -0.05, 0.05) * calm : 0; uNock.value.set(0, 0, nockZ(Math.max(S.pull, -0.12)), vib);

    // the live arrow
    const f = ctx.flight, n = clamp(left(), 0, MAX_ARROWS); let live = false, lit = false;
    if (f && f.path) {
      if (S.mode === 'nock') { S.mode = 'fly'; S.tip0 = 0.25; }
      if (S.mode === 'fly') {
        live = true; S.spin += dt * (ctx.hold ? 4.5 : 16);   // slow enough to watch the vanes turn from the tail
        const s = tipS(f); at(f.path, s, tp); p.set(tp.x, AH, tp.z);
        let yaw = yawOf(tp.dx, tp.dz); const g = f.path.segs[tp.seg];
        if (tp.seg > 0 && !g.jump) { const o = f.path.segs[tp.seg - 1], k = smooth(0, 1.05, s - g.s0), y0 = yawOf(o.dx, o.dz); yaw = y0 + wrap(yaw - y0) * k; }   // tail swings round, stays out of the wall (out of a portal it is straight at once)
        q.setFromEuler(eu.set(0, yaw, S.spin)); put(0, p, q, look ? 0 : 1, 1.7, 0, S.flex, f.s * 3.2);
        out.pos.copy(p); out.dir.set(tp.dx, 0, tp.dz); out.yaw = yaw;
        const hot = FIRES && (f.burn || burning); if (FIRES) fire(dt, hot); lit = true; ctx.glowHold?.(0, p, hot ? HOTLIGHT : tint, hot ? 4.2 + 0.6 * Math.sin(t * 31) * calm : 3.2, hot ? 3.8 : 3.2);
      }
    } else if (S.mode === 'fly' && S.evAge > 9.1) { S.mode = 'end'; S.end = 0; }
    if (S.mode === 'end') {
      S.end += dt; const k = S.end / 0.4;
      if (k < 1) { live = true; p.copy(out.pos); q.setFromEuler(eu.set(0, yawOf(out.dir.x, out.dir.z), S.spin)); put(0, p, q, look ? 0 : 1, 1.7 + k, k, S.flex, S.end * 40); ctx.glowHold?.(0, p, FIRES && uBurn.value > 0.3 ? HOTLIGHT : tint, 3.2 * (1 - k), 3.2); }
      else if (!f) { S.mode = 'nock'; S.nock = 0; }
    }
    if (FIRES && !lit) { burning = false; if (S.mode === 'nock') uBurn.value = 0; fire(dt, false); }
    const canNock = S.mode === 'nock' && n > 0 && ctx.state !== 'end';
    const inFan = look ? 0 : clamp(canNock ? n - 1 : n, 0, MAX_ARROWS - 1);
    if (canNock) {
      live = true; S.nock = Math.min(1, S.nock + dt * (aim || S.evAge < 0.2 ? 9 : 2.4));
      const k = smooth(0, 1, S.nock);
      p.set(0, 0, nockZ(S.pull) - ARROW).applyMatrix4(root.matrix); q.setFromEuler(eu.set(0, 0, 0)).premultiply(root.quaternion);
      if (k < 1 && !look) { fanPose(Math.max(0, inFan), inFan + 1, t, p2, q2); p.lerpVectors(p2, p, k); p.y += Math.sin(k * Math.PI) * 0.35; q2.slerp(q, k); q.copy(q2); }
      put(0, p, q, look ? 0 : lerp(0.95, 1, k), (0.55 + 1.15 * uPull.value) * lerp(0.6, 1, k) * (0.4 + 0.6 * S.dim), 0, S.flex * (S.shake < 1 ? 1 : 0), t * 40);
      out.pos.copy(p); out.dir.set(dx, 0, dz); out.yaw = S.yaw; ctx.glowHold?.(0, p, tint, 0.25 + 1.3 * uPull.value, 2.4);
    }
    if (!live) { put(0, out.pos, q, 0, 0, 1, 0, 0); ctx.glowHold?.(0, out.pos, ARCANE, 0, 2); }
    out.visible = live;
    // the fan
    let c = 1;
    for (let i = 0; i < MAX_ARROWS - 1; i++) {
      const o = fan[i]; o.k = damp(o.k, i < inFan ? 1 : 0, i < inFan ? 7 : 40, dt); if (o.k < 0.02) continue;
      fanPose(i, Math.max(inFan, 1), t, p, q); put(c++, p, q, 0.95 * o.k, 0.55 + 0.06 * Math.sin(t * 2 + i), 0, 0, 0, clamp(7 / Math.max(1, inFan), 0.5, 1));
    }
    arrows.count = halo.count = c; arrows.visible = halo.visible = !look || c > 1; arrows.instanceMatrix.needsUpdate = true; fx.needsUpdate = true;
    ctx.glowHold?.(1, grip, ARCANE, (0.35 + 2.2 * uPull.value + 1.5 * S.wake) * S.dim, 2.6);
    aimLine(aim, dt);
  }
  update(1 / 60);
  return {
    update, arrow: out, grip, tipS, get pull() { return clamp(S.pull, 0, 1); },
    setTier(t) { S.tier = t; bow.castShadow = arrows.castShadow = t > 0; },
    setAim(a) { S.manual = a || null; },
    setSpare(n) { S.spare = Math.max(0, Math.min(9, n | 0));     /* 9 drawn at most (triangle budget), the HUD has the number */ S.auto = false; },
    get stats() { return { tris: (bow.geometry.attributes.position.count + ag.attributes.position.count * arrows.count) / 3 | 0 }; },
  };
}

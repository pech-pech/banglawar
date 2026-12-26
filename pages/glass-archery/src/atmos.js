// Shared light model (owner L): sunlight that is coloured by the far-wall windows and by the discs, magic glows, fog, dusk sky.
// Everything is linear HDR. Albedo x light convention: lit = albedo * (uSunCol * NdotL * sunAt + ambient + glowAt).
import * as THREE from 'three';
import { SUN, WIN, ROOM, FRAMES, FIELDS } from './layout.js';

let U = null;
const UNIFORMS = {   // name: GLSL declaration
  uTime: 'float uTime', uSunDir: 'vec3 uSunDir', uSunCol: 'vec3 uSunCol', uSkyCol: 'vec3 uSkyCol', uGndCol: 'vec3 uGndCol',
  uFogCol: 'vec3 uFogCol', uFogDen: 'float uFogDen', uWinTex: 'sampler2D uWinTex', uGlassTex: 'sampler2D uGlassTex',
  uDisc: 'vec4 uDisc[4]', uDiscX: 'vec4 uDiscX[4]', uDiscY: 'vec4 uDiscY[4]', uGlow: 'vec4 uGlow[8]', uGlowCol: 'vec3 uGlowCol[8]',
};
const v4s = (n) => Array.from({ length: n }, () => new THREE.Vector4());
const rgb = (hall, fields) => new THREE.Color().setRGB(...(FIELDS ? fields : hall));
const DEFAULTS = {
  uTime: () => 0, uSunDir: () => new THREE.Vector3(...SUN), uSunCol: () => rgb([6, 3.4, 1.7], [5.6, 4.25, 2.45]),
  uSkyCol: () => rgb([0.26, 0.27, 0.52], [0.40, 0.58, 0.84]), uGndCol: () => rgb([0.20, 0.13, 0.13], [0.17, 0.22, 0.08]),
  uFogCol: () => rgb([0.20, 0.14, 0.26], [0.36, 0.52, 0.60]), uFogDen: () => (FIELDS ? 0.0016 : 0.0045),
  uWinTex: () => null, uGlassTex: () => null, uDisc: () => v4s(4), uDiscX: () => v4s(4), uDiscY: () => v4s(4),
  uGlow: () => v4s(8), uGlowCol: () => Array.from({ length: 8 }, () => new THREE.Vector3()),
};

// Only the level's own half is baked in: the hall shaders carry no field code and the other way round.
const WINDOW = FIELDS ? /* glsl */`// FIELD: gaps in the clouds. q = where the ray meets the ground, so a gap is a straight shaft along the sun.
float fieldGap(vec3 p) {
  vec2 q = p.xz - uSunDir.xz * (p.y / uSunDir.y), a = normalize(uSunDir.xz);
  float u = q.x * a.y - q.y * a.x + uTime * .10, v = dot(q, a);         // u across the beams, v along them
  u += 1.1 * sin(v * .085 + 1.3) + .5 * sin(v * .21);
  float g = .5 + .36 * sin(u * .62 + .9) + .20 * sin(u * 1.27 + 2.1 + v * .03) + .11 * sin(u * 2.9 + 1. - v * .05);
  g += .20 * sin(v * .16 + u * .22 + 2.6);
  return smoothstep(.34, .86, g);
}
// Free-standing window frames on the plane z = ATM_WZ: stone stops the light, stained glass colours it. a = 1 where there is no frame.
vec4 fieldFrame(vec3 p) {
  float t = (ATM_WZ - p.z) / min(uSunDir.z, -0.05);
  if (t <= 0.0) return vec4(1.0);
  vec3 q = p + uSunDir * t;
  if (abs(q.x) > 10.4 || q.y > 12.9) return vec4(1.0);
  float lod = log2(max(1.0, t * 0.006 * float(textureSize(uWinTex, 0).x) / 21.0));
  return textureLod(uWinTex, vec2((q.x + 10.5) / 21.0, q.y / 13.0), lod);
}
vec3 atmWindow(vec3 p) {
  vec4 w = fieldFrame(p); float s = max(w.r, max(w.g, w.b)) - min(w.r, min(w.g, w.b));
  vec3 c = w.rgb * w.a * (1.0 + 1.1 * s);
  return c * mix(.30, 1.0, fieldGap(p)) + vec3(0.03, 0.04, 0.045);
}
` : /* glsl */`// What the building lets through on the way to the sun, for a ray from p.
vec3 atmWindow(vec3 p) {
  float t = (ATM_WZ - p.z) / min(uSunDir.z, -0.05);
  if (t <= 0.0) return vec3(1.0);                        // already outside
  vec3 q = p + uSunDir * t;
  float side = max(abs(q.x) - 10.5, (q.y - 13.0 + 0.381 * abs(q.x)) * 0.93);   // > 0: the ray left through side wall or roof slope
  vec3 c = vec3(0.0);
  if (side < 0.3) {
    vec2 uv = vec2((q.x + 10.5) / 21.0, q.y / 13.0);
    // sun is not a point: edges soften with the distance the light has travelled (needs mips, light.js switches them on)
    float lod = log2(max(1.0, t * 0.0085 * float(textureSize(uWinTex, 0).x) / 21.0));
    vec4 w = textureLod(uWinTex, uv, lod);
    c = w.rgb * w.a * (1.0 - smoothstep(-0.05, 0.05, side));
  }
  if (side > -0.05) {                                    // plain old glass of side wall and roof, iron bars
    float ts = (sign(uSunDir.x) * 10.5 - p.x) / uSunDir.x;
    float z = p.z + uSunDir.z * ts, y = p.y + uSunDir.y * ts;
    float bar = smoothstep(0.05, 0.16, abs(fract(z / 1.5) - 0.5) * 1.5) * smoothstep(0.05, 0.16, abs(fract(y / 2.25 + 0.5) - 0.5) * 2.25);
    c += vec3(0.62, 0.55, 0.50) * bar * smoothstep(2.6, 3.6, y) * smoothstep(-0.05, 0.05, side);
  }
  return c + vec3(0.050, 0.042, 0.040);                  // stray light, so no black holes
}
`;
const SKY = FIELDS ? /* glsl */`// Morning sky without clouds.
vec3 skyGrad(vec3 d) {
  float h = max(d.y, 0.0), s = max(dot(d, uSunDir), 0.0);
  vec3 c = mix(vec3(.42, .58, .68), vec3(.12, .31, .64), smoothstep(0., .34, h));
  c = mix(c, vec3(.05, .16, .46), smoothstep(.25, .95, h));
  c = mix(c, vec3(.98, .78, .48), (.40 * pow(s, 9.) + .05) * smoothstep(.55, .0, h));
  return c + vec3(1.2, .85, .45) * (.10 * pow(s, 16.) + .7 * pow(s, 90.));
}
vec3 skyCol(vec3 d) {
  vec3 g = skyGrad(vec3(d.x, abs(d.y), d.z));
  return mix(g, vec3(.10, .16, .05), smoothstep(.02, -.12, d.y));
}
` : /* glsl */`// Open dusk sky, no clouds, no buildings.
vec3 skyGrad(vec3 d) {
  float h = max(d.y, 0.0);
  float az = dot(normalize(d.xz + vec2(1e-5)), normalize(uSunDir.xz)) * 0.5 + 0.5;
  float a2 = az * az, a4 = a2 * a2 * a2 * a2;   // the glow stays near the sun, dusk is deep to the sides
  vec3 hor = mix(vec3(0.17, 0.12, 0.30), vec3(1.70, 0.70, 0.24), a4);
  vec3 mid = mix(vec3(0.085, 0.075, 0.23), vec3(0.33, 0.13, 0.25), a4);
  vec3 zen = vec3(0.028, 0.036, 0.125);
  vec3 c = mix(hor, mid, smoothstep(0.0, 0.30, h));
  c = mix(c, zen, smoothstep(0.16, 0.80, h));
  float s = max(dot(d, uSunDir), 0.0);
  return c + vec3(1.0, 0.45, 0.16) * (0.38 * pow(s, 14.0) + 0.9 * pow(s, 90.0));
}
// The same sky seen from inside the hall, for reflections: iron, stone and floor take part of it.
vec3 skyCol(vec3 d) {
  vec3 g = skyGrad(vec3(d.x, abs(d.y), d.z));
  vec3 wall = uGndCol * 0.55 + vec3(0.02, 0.012, 0.02);
  float up = smoothstep(0.05, 0.75, d.y);
  float glass = mix(0.42, 0.75, up);
  vec3 c = mix(wall, g, glass);
  return mix(c, uGndCol * 0.6, smoothstep(0.0, -0.35, d.y));
}
`;

const FUNCS = /* glsl */`
#ifndef ATMOS_FUNCS
#define ATMOS_FUNCS
const float ATM_WZ = ${ROOM.z0.toFixed(2)};   // far wall plane
float atmSat(float x) { return clamp(x, 0.0, 1.0); }

${WINDOW}
// Sunlight colour that reaches p: window tint x stained disc tint. 1 = free sun.
vec3 sunAt(vec3 p) {
  vec3 c = atmWindow(p);
  for (int i = 0; i < 4; i++) {
    float lit = uDiscY[i].w;
    if (lit < 0.004) continue;
    vec3 rel = uDisc[i].xyz - p, X = uDiscX[i].xyz, Y = uDiscY[i].xyz, n = cross(Y, X);
    float t = dot(rel, n) / dot(uSunDir, n);
    if (t < 0.07) continue;
    vec3 q = uSunDir * t - rel;
    float R = max(uDisc[i].w, 0.01);
    vec2 l = vec2(dot(q, X), dot(q, Y)) / R;
    float r = length(l), e = 0.02 + 0.16 * t;
    if (r > 1.0 + e) continue;
    float cov = 1.0 - smoothstep(1.0 - e, 1.0 + e, r);
    int k = int(uDiscX[i].w + 0.5);
    vec2 uv = vec2(float(k % 2), float(k / 2)) * 0.5 + 0.25 + clamp(l, -1.0, 1.0) * 0.24;
    float lod = 2.7 + log2(max(1.0, t * 0.016 / R * 0.24 * float(textureSize(uGlassTex, 0).x)));
    vec4 g = textureLod(uGlassTex, uv, lod);
    // slow lens ripple of old hand-made glass
    float rip = 1.0 + 0.22 * sin(l.x * 9.0 + uTime * 0.7 + 2.3 * sin(l.y * 7.0 - uTime * 0.5)) * atmSat(t * 0.6);
    // the glass gathers light: a disc in the shade of the wall still throws its picture
    // deep colours are lifted, pale ones kept, so every design paints a clear picture
    // (blue and green get a push: the low sun is so amber that they would die on the stone)
    vec3 tint = g.rgb * vec3(0.92, 1.25, 2.1) * (2.2 / (0.36 + max(g.r, max(g.g, g.b))));
    vec3 through = max(c, ${FIELDS ? 'vec3(0.62)' : 'vec3(0.80, 0.76, 0.74)'}) * tint * smoothstep(0.0, 0.9, g.a) * rip;
    c = mix(c, through, cov * atmSat(lit));
  }
  return c;
}

float atmGlowFall(vec4 g, vec3 L) {
  float k = dot(L, L) / max(g.w * g.w, 1e-4), s = atmSat(1.0 - k);
  return s * s / (1.0 + 5.0 * k);
}
vec3 glowAt(vec3 p, vec3 n) {
  vec3 c = vec3(0.0);
  for (int i = 0; i < 8; i++) {
    if (uGlow[i].w <= 0.0) continue;
    vec3 L = uGlow[i].xyz - p;
    float f = atmGlowFall(uGlow[i], L);
    if (f <= 0.0) continue;
    c += uGlowCol[i] * f * atmSat(dot(n, L) / max(length(L), 1e-3) * 0.65 + 0.35);
  }
  return c;
}
// highlight of the glows on shiny things (pow = Blinn exponent)
vec3 glowSpec(vec3 p, vec3 n, vec3 v, float pw) {
  vec3 c = vec3(0.0);
  for (int i = 0; i < 8; i++) {
    if (uGlow[i].w <= 0.0) continue;
    vec3 L = uGlow[i].xyz - p;
    float f = atmGlowFall(uGlow[i], L);
    if (f <= 0.0) continue;
    L = normalize(L);
    c += uGlowCol[i] * f * pow(atmSat(dot(n, normalize(L + v))), pw) * atmSat(dot(n, L) * 4.0);
  }
  return c * (pw + 8.0) * 0.06;
}

${SKY}
float atmFogAmt(vec3 p, vec3 camPos) {
  float d = length(p - camPos);
  return 1.0 - exp(-max(d - 2.0, 0.0) * uFogDen * (1.0 + 0.8 * exp(-max(p.y, 0.0) * 0.5)));
}
vec3 atmFogTint(vec3 p, vec3 camPos) {
  float s = max(dot(normalize(p - camPos), uSunDir), 0.0);
  return mix(uFogCol, ${FIELDS ? 'vec3(0.85, 0.70, 0.44), 0.7' : 'vec3(1.15, 0.52, 0.24), 0.75'} * s * s * s);
}
vec3 applyFog(vec3 col, vec3 p, vec3 camPos) { return mix(col, atmFogTint(p, camPos), atmFogAmt(p, camPos)); }
#endif
`;
const decls = (skip = '') => Object.keys(UNIFORMS).filter((k) => !new RegExp(`uniform\\s+(?:\\w+\\s+)+${k}\\b`).test(skip))
  .map((k) => `uniform ${UNIFORMS[k]};`).join('\n');

/** For ShaderMaterials (vertex or fragment stage). Declares its own uniforms. */
export const ATMOS_GLSL = `\n#ifndef ATMOS_DECL\n#define ATMOS_DECL\n${decls()}\n#endif\n${FUNCS}`;

function pixelTex(r, g, b, a) {
  const t = new THREE.DataTexture(new Uint8Array([r, g, b, a]), 1, 1); t.needsUpdate = true; return t;
}
// Stand-in window picture from the layout, until room.js paints the real one.
function standInWindow() {
  if (typeof document === 'undefined') return pixelTex(255, 230, 200, 255);
  const c = document.createElement('canvas'); c.width = 1024; c.height = 634;
  const g = c.getContext('2d'); g.scale(1024 / 21, -634 / 13); g.translate(10.5, -13);
  if (FIELDS) {                                           // white = open air, a frame = stone round tinted glass
    g.fillStyle = '#fff'; g.fillRect(-10.5, 0, 21, 13);
    for (const [col, o] of [['#000', 0.35], ['#e8c070', 0]]) for (const w of FRAMES) {
      const r = w.w / 2 + o; g.fillStyle = col; g.beginPath(); g.moveTo(w.x - r, o ? 0 : w.y0); g.lineTo(w.x - r, w.ys);
      g.quadraticCurveTo(w.x - r * 0.8, w.ys + r * 1.2, w.x, w.ys + r * 1.71); g.quadraticCurveTo(w.x + r * 0.8, w.ys + r * 1.2, w.x + r, w.ys); g.lineTo(w.x + r, o ? 0 : w.y0); g.fill();
    }
    return new THREE.CanvasTexture(c);
  }
  g.fillStyle = '#ffe9cc';
  const arch = (w) => { const r = w.w / 2; g.beginPath(); g.moveTo(w.x - r, w.y0); g.lineTo(w.x - r, w.y1 - r); g.quadraticCurveTo(w.x - r, w.y1 - r * 0.3, w.x, w.y1); g.quadraticCurveTo(w.x + r, w.y1 - r * 0.3, w.x + r, w.y1 - r); g.lineTo(w.x + r, w.y0); g.fill(); };
  WIN.lancets.forEach(arch); WIN.low.forEach(arch);
  const R = WIN.rose; g.beginPath(); g.arc(R.x, R.y, R.r, 0, 7); g.fill();
  g.globalCompositeOperation = 'destination-out'; g.lineWidth = 0.09;
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; g.beginPath(); g.moveTo(R.x, R.y); g.lineTo(R.x + Math.cos(a) * R.r, R.y + Math.sin(a) * R.r); g.stroke(); }
  for (const r of [0.8, 1.9]) { g.beginPath(); g.arc(R.x, R.y, r, 0, 7); g.stroke(); }
  return new THREE.CanvasTexture(c);
}

/** Fills whatever is missing in ctx.U; never replaces uniform objects. */
export function initAtmos(ctx) {
  U = ctx.U = ctx.U || {};
  for (const k in DEFAULTS) {
    if (!U[k]) U[k] = { value: DEFAULTS[k]() };
    else if (U[k].value == null) U[k].value = DEFAULTS[k]();
  }
  for (const k of ['uSunCol', 'uSkyCol', 'uGndCol', 'uFogCol']) U[k].value.copy(DEFAULTS[k]());
  U.uSunDir.value.set(...SUN); U.uFogDen.value = DEFAULTS.uFogDen();
  if (!U.uWinTex.value) U.uWinTex.value = standInWindow();
  if (!U.uGlassTex.value) U.uGlassTex.value = pixelTex(255, 200, 150, 255);
  return U;
}
const shared = () => U || initAtmos({});

/** Spread into ShaderMaterial uniforms: same objects as ctx.U, so they stay live. */
export function atmosUniforms(ctx) {
  const src = ctx?.U?.uGlassTex ? ctx.U : shared(), o = {};
  for (const k in UNIFORMS) o[k] = src[k];
  return o;
}

const DIR_INFO = /getDirectionalLightInfo\(\s*directionalLight,\s*directLight\s*\);/g;
function inject(shader, o) {
  let f = shader.fragmentShader, v = shader.vertexShader;
  if (f.includes('ATMOS_PATCH')) return;
  const src = shared();
  for (const k in UNIFORMS) shader.uniforms[k] = src[k];
  const lit = /lights_fragment_begin|getDirectionalLightInfo/.test(f);
  if (!/varying\s+(?:\w+\s+)?vec3\s+vViewPosition/.test(f) && !/lights_\w+_pars_fragment/.test(f)) {   // unlit built-ins
    v = v.replace('void main() {', 'varying vec3 vViewPosition;\nvoid main() {')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvViewPosition = -mvPosition.xyz;');
    f = 'varying vec3 vViewPosition;\n' + f;
  }
  // World position from the view position: right for instancing, skinning, batching and displaced vertices alike.
  const head = `#define ATMOS_PATCH\n${decls(f)}\n${FUNCS}\n`;
  const pos = 'vec3 atmP = cameraPosition - vViewPosition * mat3(viewMatrix);\n';
  f = f.replace(/void\s+main\s*\(\s*(?:void)?\s*\)\s*\{/, (m) => `${head}${m}\n${pos}`);
  if (lit) {
    f = f.replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin);
    f = f.replace(DIR_INFO, (m) => `${m}\n${o.sun ? 'directLight.color *= atmSun;' : ''}`);
    f = f.replace('vec3 geometryPosition = - vViewPosition;', (m) => `vec3 atmSun = ${o.sun ? 'sunAt(atmP)' : 'vec3(1.0)'};\n${m}`);
    f = f.replace('#include <lights_fragment_end>', /* glsl */`#include <lights_fragment_end>
{
  vec3 atmN = normalize(normal * mat3(viewMatrix)), atmV = normalize(cameraPosition - atmP);
  vec3 atmG = glowAt(atmP, atmN);
  #ifdef STANDARD
    reflectedLight.directDiffuse += atmG * material.diffuseContribution;
    float atmRo = material.roughness;
    vec3 atmF = material.specularColorBlended * material.dfg.x + material.specularF90 * material.dfg.y;
    reflectedLight.directSpecular += atmF * glowSpec(atmP, atmN, atmV, 2.0 / max(atmRo * atmRo * atmRo * atmRo, 0.002));
    #ifndef USE_ENVMAP
      vec3 atmAvg = mix(uGndCol, uSkyCol, atmN.y * 0.5 + 0.5) * 0.75;
      vec3 atmR = reflect(-atmV, atmN);
      reflectedLight.indirectSpecular += atmF * mix(skyCol(atmR), atmAvg, atmRo * atmRo);
      #ifdef USE_CLEARCOAT
        vec3 atmCN = normalize(clearcoatNormal * mat3(viewMatrix));
        clearcoatSpecularIndirect += skyCol(reflect(-atmV, atmCN)) * (0.04 + 0.96 * pow(1.0 - atmSat(dot(atmCN, atmV)), 5.0));
      #endif
    #endif
  #else
    reflectedLight.directDiffuse += atmG * diffuseColor.rgb;
  #endif
}`);
  }
  const fog = o.additive ? 'gl_FragColor.rgb *= 1.0 - atmFogAmt(atmP, cameraPosition);'
    : 'gl_FragColor.rgb = applyFog(gl_FragColor.rgb, atmP, cameraPosition);';
  if (o.fog) f = f.replace('#include <opaque_fragment>', `#include <opaque_fragment>\n${fog}`);
  shader.fragmentShader = f; shader.vertexShader = v;
}

/**
 * One mesh, three index ranges [start, count]: what the eye sees, what the low mirror pass needs, what casts the shadow.
 * Cheap stand-ins sit in the same buffer, so they add no draw call.
 */
export function passRanges(mesh, { main, mirror = main, shadow = main }) {
  const g = mesh.geometry, use = (r) => g.setDrawRange(r[0], r[1]);
  use(main);
  mesh.onBeforeRender = (r, s, cam) => use(cam.layers.mask === 2 ? mirror : main);   // the mirror camera sees layer 1 only
  mesh.onBeforeShadow = () => use(shadow);
  mesh.onAfterShadow = () => use(main);
}

const done = new WeakSet();
/**
 * Patch a built-in material (Standard, Physical, Lambert, Phong, Toon; Basic and Points get fog only). Returns the material.
 * Safe with an onBeforeCompile / customProgramCacheKey set before OR after this call; clones stay patched.
 */
export function atmos(material, opts = {}) {
  if (Array.isArray(material)) { material.forEach((m) => atmos(m, opts)); return material; }
  if (done.has(material)) return material;
  done.add(material);
  material.fog = false;
  if (material.isShaderMaterial) { Object.assign(material.uniforms, atmosUniforms()); return material; }
  const o = { sun: opts.sun !== false, fog: opts.fog !== false, additive: material.blending === THREE.AdditiveBlending };
  const own = (k) => (Object.prototype.hasOwnProperty.call(material, k) ? material[k] : null);
  let depth = 0, sources = '', hook, key, userHook = null;
  const setHook = (fn) => {
    userHook = fn; if (fn) sources += '|' + fn.toString();
    // a later hook may call the earlier one; our part always runs once, last
    hook = function (shader, renderer) {
      depth++; try { fn?.call(material, shader, renderer); } finally { depth--; }
      if (!depth) inject(shader, o);
    };
  };
  const setKey = (fn) => { key = () => `atmos1${+o.sun}${+o.fog}${+o.additive}${fn ? fn.call(material) : ''}${sources}`; };
  setHook(own('onBeforeCompile')); setKey(own('customProgramCacheKey'));
  Object.defineProperty(material, 'onBeforeCompile', { get: () => hook, set: setHook, configurable: true, enumerable: true });
  Object.defineProperty(material, 'customProgramCacheKey', { get: () => key, set: setKey, configurable: true, enumerable: true });
  material.clone = function () {
    const c = new this.constructor().copy(this);
    if (userHook) c.onBeforeCompile = userHook;
    return atmos(c, opts);
  };
  return material;
}

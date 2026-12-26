// Skyward atmosphere: one fog for every material. Owner: S (sky).
//
//   atmos(material)                  any built-in THREE material (skinned, instanced, batched, points).
//                                    Set your own onBeforeCompile BEFORE calling atmos(): it is chained.
//                                    material.clone() loses the patch: call atmos() on the clone too.
//   ATMOS_GLSL + atmosUniforms(ctx)  for ShaderMaterials (vertex or fragment stage).
//     vec3  applyAtmos(vec3 col, vec3 worldPos, vec3 camPos)   opaque / alpha-blended colour
//     float atmosFade(vec3 worldPos, vec3 camPos)              0..1 left of the light: multiply ADDITIVE glow by this
//     vec3  atmosHaze(vec3 dir)                                haze colour far away in that direction
//   ATMOS_GLSL declares only names starting with "at"/"atmos". It does NOT declare uTime, uSunDir and so on:
//   declare the ones you use yourself (`uniform vec3 uSunDir;`). atmosUniforms() already carries all of ctx.U.
//   Do not pass atmosUniforms() through UniformsUtils.merge/clone: that would cut the live link.
import * as THREE from '../vendor/three.module.js';
import { CLOUD_Y } from './layout.js';

const V3 = THREE.Vector3, C = THREE.Color;
const V = (value) => ({ value });
const DEFAULTS = {
  uTime: () => 0, uWind: () => new V3(2, 0, -1), uGust: () => 0.3,
  uSunDir: () => new V3(0.18, 0.28, -0.94).normalize(), uSunCol: () => new C(4.6, 3.3, 2.0),
  uSkyTop: () => new C(0.1, 0.24, 0.55), uSkyHor: () => new C(0.75, 0.6, 0.45), uSkyGlow: () => new C(1.3, 0.8, 0.4),
  uFogCol: () => new C(0.5, 0.5, 0.55), uFogDen: () => 0.0014, uNight: () => 0, uDusk: () => 0.2,
  uHit: () => new THREE.Vector4(0, 0, 0, 99),
};
let U = {};
for (const k in DEFAULTS) U[k] = V(DEFAULTS[k]());

// Internal, driven by sky.js. atGlowDir = where the horizon glows (sun, long after sunset, then moon).
export const atmosInternal = {
  atGlowDir: V(U.uSunDir.value.clone()),
  atCloudCol: V(new C(0.6, 0.55, 0.6)),   // average colour inside the cloud sea: things that sink into it fade to this
};

/** Called by the engine before all other modules. Fills any uniform the engine did not make. */
export function initAtmos(ctx) {
  const u = ctx.U || (ctx.U = {});
  for (const k in U) { if (!u[k]) u[k] = U[k]; else if (u[k].value == null) u[k].value = U[k].value; }
  U = u;
  return u;
}

/** Uniform object to spread into a ShaderMaterial: every ctx.U entry plus what ATMOS_GLSL needs. Live links. */
export function atmosUniforms(ctx) {
  const u = (ctx && ctx.U && ctx.U.uFogCol) ? ctx.U : U;
  return Object.assign({}, u, fogUniforms(u));
}
const fogUniforms = (u) => ({
  atFogCol: u.uFogCol, atFogDen: u.uFogDen, atGlow: u.uSkyGlow,
  atGlowDir: atmosInternal.atGlowDir, atCloudCol: atmosInternal.atCloudCol,
});

export const ATMOS_GLSL = /* glsl */`
#ifndef ATMOS_INCLUDED
#define ATMOS_INCLUDED
uniform vec3 atFogCol;
uniform float atFogDen;
uniform vec3 atGlow;
uniform vec3 atGlowDir;
uniform vec3 atCloudCol;
vec3 atmosHaze(vec3 dir){
  float m = max(dot(dir, atGlowDir), 0.0);
  float m2 = m * m, m4 = m2 * m2;
  return mix(atFogCol, atGlow, clamp(0.16 * m2 + 0.44 * m4 * m4 + 0.40 * pow(m, 48.0), 0.0, 1.0));
}
// exponential height fog, integrated along the ray. returns what is LEFT of the object (1 = clear)
float atmosFade(vec3 wp, vec3 cam){
  vec3 d = wp - cam;
  float L = length(d);
  float k = d.y * 0.0145;
  float h = abs(k) < 0.001 ? 1.0 - 0.5 * k : (1.0 - exp(-clamp(k, -12.0, 12.0))) / k;
  float a = atFogDen * exp(-clamp(cam.y, -70.0, 200.0) * 0.0145) * h * L;
  return exp(-min(a, 30.0));
}
vec3 applyAtmos(vec3 col, vec3 wp, vec3 cam){
  vec3 d = wp - cam;
  float sink = 1.0 - smoothstep(${(CLOUD_Y - 7).toFixed(1)}, ${(CLOUD_Y + 9).toFixed(1)}, wp.y);
  col = mix(col, atCloudCol, sink * smoothstep(1.0, 14.0, length(d)));
  // near things take the plain haze, far things the sun-tinted one: no red film over the meadow
  vec3 hz = mix(atFogCol, atmosHaze(normalize(d + vec3(0.0, 1e-5, 0.0))), smoothstep(10.0, 170.0, length(d)));
  return mix(hz, col, atmosFade(wp, cam));
}
#endif
`;

const done = new WeakSet();
const protoKey = THREE.Material.prototype.customProgramCacheKey;
const lastBrace = (s, add) => { const i = s.lastIndexOf('}'); return s.slice(0, i) + add + s.slice(i); };

/**
 * Patch a built-in material with the shared fog. Returns the material.
 * opts.additive: for AdditiveBlending, fades light out instead of adding haze.
 */
export function atmos(material, opts = {}) {
  if (Array.isArray(material)) { for (const m of material) atmos(m, opts); return material; }
  if (!material || done.has(material)) return material;
  done.add(material);
  if ('fog' in material) material.fog = false;
  if (material.isShaderMaterial) { // no chunks to hook into: write applyAtmos yourself
    console.warn('[atmos] ShaderMaterial: use ATMOS_GLSL and atmosUniforms(ctx)');
    return material;
  }
  const prev = material.onBeforeCompile, prevKey = material.customProgramCacheKey;
  const additive = !!opts.additive || material.blending === THREE.AdditiveBlending;
  const baseKey = prevKey !== protoKey ? prevKey.call(material) : (prev === THREE.Material.prototype.onBeforeCompile ? '' : prev.toString());
  material.onBeforeCompile = function (shader, renderer) {
    prev.call(material, shader, renderer);
    Object.assign(shader.uniforms, fogUniforms(U));
    // World position comes back from view space (view matrix is rigid), so it is right for
    // skinned, instanced, batched, morphed and vertex-animated geometry alike.
    const hasMv = shader.vertexShader.includes('<project_vertex>') || shader.vertexShader.includes('mvPosition');
    shader.vertexShader = 'varying vec3 vAtmosRel;\n' + lastBrace(shader.vertexShader, hasMv
      ? '\n  vAtmosRel = mvPosition.xyz * mat3( viewMatrix );\n'
      : '\n  vAtmosRel = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz - cameraPosition;\n');
    const call = additive
      ? '\n  gl_FragColor.rgb *= atmosFade( cameraPosition + vAtmosRel, cameraPosition );\n'
      : '\n  gl_FragColor.rgb = applyAtmos( gl_FragColor.rgb, cameraPosition + vAtmosRel, cameraPosition );\n';
    let f = shader.fragmentShader;
    if (f.includes('#include <opaque_fragment>')) f = f.replace('#include <opaque_fragment>', '#include <opaque_fragment>' + call);
    else if (f.includes('#include <tonemapping_fragment>')) f = f.replace('#include <tonemapping_fragment>', call + '#include <tonemapping_fragment>');
    else f = lastBrace(f, call);
    shader.fragmentShader = 'varying vec3 vAtmosRel;\n' + ATMOS_GLSL + f;
  };
  material.customProgramCacheKey = () => 'atmos' + (additive ? '+' : '') + '|' + baseKey;
  material.needsUpdate = true;
  return material;
}

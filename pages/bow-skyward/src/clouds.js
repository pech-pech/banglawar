// Skyward cloud sea. Owner: S.
// One raymarched field of billows (a height field with a soft skin) from under the isles to towers on the
// horizon. It is marched into a small target right before the main scene renders, then laid into the scene by a
// full-screen quad that writes true depth, so isles, rocks and dinosaurs cut into it correctly.
// Tiers only change target size and step count, so the cheap version looks the same, just softer.
import * as THREE from '../vendor/three.module.js';
import { CLOUD_Y, LANDS, WORLD, BIG, mulberry32, smooth } from './layout.js';
import { ATMOS_GLSL, atmosUniforms } from './atmos.js';
import { skyNoise, skyState } from './sky.js';

//               0 low  1 mid  2 high 3 max
const DIV    = [5.0,   4.0,   3.0,   2.0];
const STEPS  = [34,    44,    56,    76];
const MAX_PX = [22e3,  45e3,  90e3,  240e3];
const PUFFS  = [6,     10,    16,    22];

// standing cloud banks far out, [x, z, rx, rz, strength]: they frame the view from every archer spot, looking -z and +z
const BANKS = {
  sky: [[-640, -1750, 330, 420, 1], [800, -1700, 300, 400, 0.8], [-700, 1500, 360, 400, 0.9], [620, 1650, 340, 400, 1]],
  redrock: [[-720, -1700, 330, 400, 1], [760, -1850, 260, 420, 0.9], [-560, 1550, 380, 380, 1], [700, 1350, 320, 420, 1]],
  ember: [[-600, -1650, 360, 420, 1], [820, -1550, 320, 380, 1], [-760, 1450, 340, 400, 0.9], [480, 1700, 420, 420, 1]],
  frost: [[-800, -1800, 340, 420, 0.8], [720, -1650, 280, 380, 0.7], [-520, 1650, 340, 400, 0.8], [760, 1500, 300, 400, 0.9]],
}[WORLD.id];
const F = (v) => v.toFixed(1);
const bankGLSL = BANKS.map(([x, z, rx, rz], i) => `k${i} = (p - vec2(${F(x)}, ${F(z)})) / vec2(${F(rx)}, ${F(rz)})`);
const bankSum = BANKS.map((b, i) => `${b[4] === 1 ? '' : b[4] + ' * '}exp(-dot(k${i}, k${i}))`).join(' + ');
const shade = LANDS.map((I) => `isleShade(p, L, vec3(${F(I.c[0])}, ${F(I.c[1] - 8)}, ${F(I.c[2])}), ${F(I.R)})`).join(' * ');
const FLY_Z = -2000; // the rider frame (CONTRACT-FLY.md)
const FS_VERT = /* glsl */`out vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 1.0, 1.0); }`;

const MARCH = /* glsl */`
precision highp float; precision highp sampler2D;
layout(location = 0) out vec4 oCol;
layout(location = 1) out vec4 oDist;
in vec2 vUv;
uniform sampler2D tN;
uniform mat4 uInvProj, uCamWorld;
uniform vec3 uCam, uSunDir, uSunCol, uSkyGlow, cHi, cLo;
uniform vec2 uDrift, uDrift2;
uniform float uPix, uNight, uDusk, uBig;
uniform vec2 uHome; // what the skyline is measured from
uniform float uHunt; // 1: the landing isles' cloud banks and shadows; 0 in fly mode
uniform int uSteps;
${BIG ? 'uniform vec3 uUnder, uCloudSun;' : ''}
${ATMOS_GLSL}
const float TOP = ${(CLOUD_Y + 28).toFixed(1)};
const mat2 ROT = mat2(0.809, 0.588, -0.588, 0.809);

// height of the cloud tops. lod in metres per sample
float H(vec2 p, float foot, bool fine){
  vec2 q = p + uDrift;
  float lb = log2(max(foot, 0.01));
  vec4 a = textureLod(tN, q / 1180.0, max(lb - 2.2, 0.0));
  float b = textureLod(tN, ROT * q / 330.0 + uDrift2, max(lb - 0.37, 0.0)).r;
  float far = length(p - uHome);
  float h = ${CLOUD_Y.toFixed(1)} + (a.r - 0.62) * 40.0 + (b - 0.62) * 24.0;
  if (fine) h += (textureLod(tN, q.yx / 97.0 - uDrift2 * 2.0, max(lb + 1.4, 0.0)).b - 0.6) * 8.0;
  // towers: only far out, where they make the skyline
  float tw = smoothstep(750.0, 2300.0, far);
  if (tw > 0.0) {
    vec4 c = textureLod(tN, ROT * q / 5200.0 + 0.23, max(lb - 4.3, 0.0));
    float m = smoothstep(0.50, 0.80, c.g);
    // four standing cloud banks frame the view from the stations
    vec2 ${bankGLSL[0]}, ${bankGLSL[1]};
    vec2 ${bankGLSL[2]}, ${bankGLSL[3]};
    float bank = ${bankSum};
    bank *= uHunt;
    m = max(m, min(bank * 1.25, 1.0) * (0.55 + 0.45 * a.r));
    h += tw * m * (170.0 + 330.0 * c.r) * (0.62 + 0.38 * a.r) + tw * (a.r - 0.6) * 46.0 * m;
  }
  return h;
}
float isleShade(vec3 p, vec3 L, vec3 c, float R){
  float s = (c.y - p.y) / max(L.y, 0.05);
  float d = length(p.xz + L.xz * s - c.xz);
  return mix(1.0, smoothstep(R * 0.72, R * 1.12, d), step(0.0, s) * exp(-s * 0.0011));
}
vec3 light(vec3 p, vec3 dir, float t, float foot){
  vec3 L = uSunDir; L.y = max(L.y, 0.10); L = normalize(L);
  float e = 2.2 + foot * 1.3;
  float h = H(p.xz, foot, true);
  float hx = H(p.xz + vec2(e, 0.0), foot, true), hz = H(p.xz + vec2(0.0, e), foot, true);
  vec3 n = normalize(vec3(h - hx, e * 1.15, h - hz));
  float wide = H(p.xz, foot + 26.0, false);
  float rise = (h - wide) / (8.0 + foot);                 // over 0 on a puff, under 0 in a crease
  float ao = smoothstep(-1.25, 1.05, rise);
  // walk to the light: soft self shadow
  float sh = 1.0, s = 5.0 + foot;
  for (int i = 0; i < 4; i++){
    vec3 q = p + L * s;
    float over = H(q.xz, foot + s * 0.12, false) - q.y;
    sh = min(sh, 1.0 - clamp((over + 1.0) / (3.0 + s * 0.16), 0.0, 1.0));
    s *= 2.35;
  }
  sh = mix(0.10, 1.0, sh);
  sh *= mix(1.0, ${shade}, uHunt);
  float mu = dot(dir, L);
  float dif = clamp(dot(n, L) * 0.62 + 0.38, 0.0, 1.0);
  // looking into the light, the thin crests glow: silver lining
  float gz = 1.0 - clamp(dot(n, -dir), 0.0, 1.0);
  float hg = 0.36 / pow(1.36 - 1.2 * mu, 1.5);           // g = 0.6
  float lining = (0.10 + 0.90 * gz * gz) * smoothstep(-0.1, 1.5, rise + 0.2) * hg * 0.34;
  vec3 amb = mix(cLo, cHi, clamp(ao * (0.35 + 0.65 * n.y), 0.0, 1.0)) * (0.62 + 0.38 * ao);
  amb += uSkyGlow * 0.10 * max(mu, 0.0) * ao;
  vec3 sun = uSunCol * (0.180 * dif * (0.34 + 0.66 * ao) + lining) * sh;
  ${BIG ? `// the land's own light on the sea close by: strongest down in the folds
  float near = exp(-dot(p.xz, p.xz) / ${F((LANDS[0].R * 2.4) ** 2)});
  amb += uUnder * near * (1.25 - ao);
  sun *= uCloudSun;
  ` : ''}return amb + sun;
}
void main(){
  vec4 v = uInvProj * vec4(vUv * 2.0 - 1.0, 1.0, 1.0);
  vec3 dir = normalize(mat3(uCamWorld) * (v.xyz / v.w));
  oCol = vec4(0.0); oDist = vec4(0.0);
  if (dir.y > 0.30 && uCam.y > TOP) return;
  float t = 0.0;
  if (uCam.y > TOP) t = min(dir.y < -1e-4 ? (TOP - uCam.y) / dir.y : 1e5, 560.0);
  // small ordered jitter of the first step only
  ivec2 ip = ivec2(gl_FragCoord.xy) & 3;
  int bx = ip.x ^ ip.y;
  float jit = (float(((bx & 1) << 3) | ((ip.y & 1) << 2) | (bx & 2) | ((ip.y & 2) >> 1)) + 0.5) / 16.0;
  float T = 1.0, tAcc = 0.0, wAcc = 0.0, st = 1.0;
  vec3 col = vec3(0.0), lit = vec3(0.0);
  bool inside = false, first = true;
  float cPrev = 0.0, tPrev = 0.0;
  float inv = 0.62 / (1.0 + max(-dir.y, 0.0) * 0.4);
  for (int i = 0; i < uSteps; i++){
    vec3 p = uCam + dir * t;
    if (t > 7000.0 || (dir.y > 0.0 && p.y > 520.0)) break;
    float foot = t * uPix;
    float soft = 2.6 + t * 0.0052;
    float c = p.y - H(p.xz, foot, t < 900.0);
    if (c < soft && !inside && cPrev > 0.0) { // came from clear air: slide back onto the skin, so steps leave no bands
      float k = cPrev / max(cPrev + soft - c, 1e-3);
      t = mix(tPrev, t, k); p = uCam + dir * t; foot = t * uPix; soft = 2.6 + t * 0.0052;
      c = min(p.y - H(p.xz, foot, t < 900.0), soft * 0.9);
    }
    if (c < soft) {
      if (!inside) { lit = light(p, dir, t, foot); inside = true; }
      st = soft * 0.55;
      float dens = clamp(1.0 - c / soft, 0.0, 1.6);
      float a = 1.0 - exp(-dens * dens * 1.9);
      float w = a * T;
      col += lit * w; tAcc += t * w; wAcc += w; T *= 1.0 - a;
      cPrev = 0.0; if (T < 0.03) break;
    } else {
      inside = false; cPrev = c - soft; tPrev = t;
      st = max((c - soft * 0.6) * inv, 0.7 + t * 0.021);
    }
    if (first) { t += st * jit * 0.9; first = false; } else t += st;
  }
  float A = 1.0 - T; if (T < 0.03) { A = 1.0; col /= max(1.0 - T, 1e-3); }
  if (A < 0.004) return;
  float d = tAcc / max(wAcc, 1e-4);
  float air = exp(-pow(d / uBig, 1.25));
  vec3 hz = atmosHaze(dir);
  col = mix(hz * A, col, air);
  oCol = vec4(clamp(col, 0.0, 12.0), A);
  oDist = vec4(d * 0.1 * A, A, 0.0, 1.0); // weighted by cover, so it can be filtered
}`;

const COMP = /* glsl */`
precision highp float; precision highp sampler2D;
in vec2 vUv;
layout(location = 0) out vec4 oC;
uniform sampler2D tCol, tDist;
uniform vec2 uTexel;
uniform mat4 uInvProj;
uniform vec4 uZ; // proj[2][2], proj[3][2]
void main(){
  // smooth (B-spline) enlargement in four taps: no pixel lattice, soft like cloud
  vec2 q = vUv / uTexel - 0.5, f = fract(q), b = (floor(q) + 0.5) * uTexel;
  vec2 f2 = f * f, f3 = f2 * f, w0 = (1.0 - f) * (1.0 - f) * (1.0 - f) / 6.0, w1 = (4.0 - 6.0 * f2 + 3.0 * f3) / 6.0, w3 = f3 / 6.0, w2 = 1.0 - w0 - w1 - w3;
  vec2 g0 = w0 + w1, g1 = w2 + w3, p0 = b + (w1 / g0 - 1.0) * uTexel, p1 = b + (w3 / g1 + 1.0) * uTexel;
  vec4 c = g0.y * (g0.x * texture(tCol, p0) + g1.x * texture(tCol, vec2(p1.x, p0.y)))
         + g1.y * (g0.x * texture(tCol, vec2(p0.x, p1.y)) + g1.x * texture(tCol, p1));
  if (c.a < 0.01) discard;
  vec2 d = g0.y * (g0.x * texture(tDist, p0).rg + g1.x * texture(tDist, vec2(p1.x, p0.y)).rg)
         + g1.y * (g0.x * texture(tDist, vec2(p0.x, p1.y)).rg + g1.x * texture(tDist, p1).rg);
  float t = 10.0 * d.x / max(d.y, 1e-3);
  vec4 v = uInvProj * vec4(vUv * 2.0 - 1.0, 1.0, 1.0); v.xyz /= v.w;
  float z = max(t * -v.z / length(v.xyz), 0.16);
  gl_FragDepth = clamp((-uZ.x * z + uZ.y) / z * 0.5 + 0.5, 0.0, 0.999995);
  oC = c;
}`;

const PUFF_V = /* glsl */`
attribute vec4 aP; attribute vec4 aS; // xyz, size | seed, squash, speed, alpha
uniform vec2 uPuff, uScroll, uWrap; uniform float uTime; // uScroll, uWrap: fly mode (all puffs at true speed, window round the rider); zero in hunt
${BIG ? 'uniform float uKeep; // radius of the big land while hunting, 0 in fly mode' : ''}
varying vec2 vQ; varying vec4 vS; varying vec3 vW; varying float vFade; varying vec3 vR; varying vec3 vUp;
void main(){
  vec3 c = aP.xyz;
  vec2 span = vec2(560.0, 620.0);
  c.xz = mod(c.xz + uPuff * aS.z + uScroll + span * 0.5, span) - span * 0.5;
  float edge = (1.0 - smoothstep(0.8, 1.0, abs(c.x) / (span.x * 0.5))) * (1.0 - smoothstep(0.8, 1.0, abs(c.z) / (span.y * 0.5)));
  // keep the shooting lane clear: a low puff that drifts into it sinks, a high one lifts // admin default
  float lane = smoothstep(64.0, 105.0, abs(c.x - 8.0));
  c.z -= 110.0;
  c.y = mix(min(c.y, -19.0) + max(c.y - 40.0, 0.0) * 1.9, c.y, lane) + sin(uTime * 0.11 + aS.x * 40.0) * 1.6;
  c.xz += uWrap;
  vR = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
  vUp = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
  vQ = position.xy * 2.0; vS = aS;
  vW = c + (vR * position.x + vUp * position.y * aS.y) * 2.0 * aP.w;
  float d = distance(c, cameraPosition);
  vFade = edge * aS.w * smoothstep(aP.w * 0.9, aP.w * 2.4, d);
  ${BIG ? '// over a big land no low puff: it would cut through the ground. They gather round the rim instead\n  if (uKeep > 0.0 && c.y < 46.0) vFade *= smoothstep(uKeep + aP.w * 0.4, uKeep + aP.w * 1.6, length(c.xz));' : ''}
  gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0);
  if (vFade < 0.004) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
}`;
const PUFF_F = /* glsl */`
precision highp float;
varying vec2 vQ; varying vec4 vS; varying vec3 vW; varying float vFade; varying vec3 vR; varying vec3 vUp;
uniform sampler2D tN; uniform float uTime; uniform vec3 uSunDir, uSunCol, cHi, cLo, uSkyGlow;
${ATMOS_GLSL}
float bodyH(vec2 q){
  vec2 u = q * 0.115 * vec2(1.0, vS.y) + vS.xx * vec2(7.3, 3.1);
  float n = texture2D(tN, u + uTime * 0.0006).r * 0.62 + texture2D(tN, u * 2.9 - uTime * 0.0011).b * 0.38;
  float r = length(q * vec2(1.0, q.y < 0.0 ? 1.35 : 1.0));
  return n * 1.25 + 0.30 - r * 1.45;
}
void main(){
  float h = bodyH(vQ);
  float a = smoothstep(0.0, 0.85, h) * (1.0 - smoothstep(0.82, 1.0, length(vQ))) * vFade;
  if (a < 0.005) discard;
  float e = 0.12;
  vec2 g = vec2(h - bodyH(vQ + vec2(e, 0.0)), h - bodyH(vQ + vec2(0.0, e))) / e;
  vec3 back = normalize(cameraPosition - vW);
  vec3 n = normalize(vR * g.x * 0.55 + vUp * g.y * 0.55 + back * 0.8);
  float dif = clamp(dot(n, uSunDir) * 0.6 + 0.4, 0.0, 1.0);
  float mu = dot(-back, uSunDir);
  float thin = 1.0 - smoothstep(0.1, 1.1, h);
  float hg = 0.36 / pow(1.36 - 1.2 * mu, 1.5);
  vec3 col = mix(cLo * 1.25, cHi * 1.1, clamp(0.5 + 0.5 * n.y + 0.15 * h, 0.0, 1.0));
  col += uSunCol * (0.15 * dif * (0.55 + 0.45 * smoothstep(0.0, 1.0, h)) + min(hg, 2.0) * 0.12 * (0.35 + 0.65 * thin));
  gl_FragColor = vec4(applyAtmos(col, vW, cameraPosition), a);
}`;

export function createClouds(ctx) {
  const { scene, renderer } = ctx, noise = skyNoise();
  const quad = new THREE.PlaneGeometry(2, 2);
  const texOpt = { count: 2, type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false };
  const rt = new THREE.WebGLRenderTarget(64, 64, texOpt);

  const mU = Object.assign(atmosUniforms(ctx), {
    tN: { value: noise }, uInvProj: { value: new THREE.Matrix4() }, uCamWorld: { value: new THREE.Matrix4() }, uCam: { value: new THREE.Vector3() },
    uDrift: { value: new THREE.Vector2(120, 40) }, uDrift2: { value: new THREE.Vector2() }, uUnder: skyState.under, uCloudSun: skyState.cloudSun, uHome: { value: new THREE.Vector2(5, -110) }, uHunt: { value: 1 }, uPix: { value: 0.005 }, uSteps: { value: 56 }, uBig: { value: 2500 },
    cHi: skyState.hi, cLo: skyState.lo,
  });
  const march = new THREE.ShaderMaterial({ name: 'CloudMarch', glslVersion: THREE.GLSL3, uniforms: mU, vertexShader: FS_VERT, fragmentShader: MARCH, depthTest: false, depthWrite: false, blending: THREE.NoBlending, toneMapped: false });
  const mScene = new THREE.Scene(), mCam = new THREE.Camera(), mMesh = new THREE.Mesh(quad, march);
  mMesh.frustumCulled = false; mScene.add(mMesh); mScene.matrixWorldAutoUpdate = false;

  const cU = { tCol: { value: rt.textures[0] }, tDist: { value: rt.textures[1] }, uTexel: { value: new THREE.Vector2() }, uInvProj: mU.uInvProj, uZ: { value: new THREE.Vector4() } };
  const comp = new THREE.Mesh(quad, new THREE.ShaderMaterial({
    name: 'CloudSea', glslVersion: THREE.GLSL3, uniforms: cU, vertexShader: FS_VERT, fragmentShader: COMP, transparent: true, depthWrite: true, depthTest: true, toneMapped: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
  }));
  comp.frustumCulled = false; comp.renderOrder = 0; comp.name = 'cloudSea'; comp.matrixAutoUpdate = false;
  scene.add(comp);

  // --- loose puffs drifting past the isles
  const N = PUFFS[3], rnd = mulberry32((ctx.seed || 1) * 31 + 977), aP = new Float32Array(N * 4), aS = new Float32Array(N * 4);
  for (let i = 0; i < N; i++) {
    const high = i % 5 === 2, gx = (i * 0.618034 + 0.31) % 1, gz = (i * 0.7548777 + 0.40) % 1;
    aP.set([(gx - 0.5) * 540, high ? 52 + 40 * rnd() : -21 + 32 * rnd() * rnd(), (gz - 0.5) * 600, high ? 20 + 16 * rnd() : 13 + 17 * rnd()], i * 4);
    aS.set([rnd(), 0.42 + 0.22 * rnd(), 0.55 + 0.6 * rnd(), high ? 0.55 : 0.6 + 0.28 * rnd()], i * 4);
  }
  const pg = new THREE.InstancedBufferGeometry(); const pl = new THREE.PlaneGeometry(1, 1);
  pg.index = pl.index; pg.setAttribute('position', pl.attributes.position); pg.setAttribute('uv', pl.attributes.uv);
  pg.setAttribute('aP', new THREE.InstancedBufferAttribute(aP, 4)); pg.setAttribute('aS', new THREE.InstancedBufferAttribute(aS, 4));
  const pU = Object.assign(atmosUniforms(ctx), { tN: { value: noise }, uPuff: { value: new THREE.Vector2() }, uScroll: { value: new THREE.Vector2() }, uWrap: { value: new THREE.Vector2() }, uKeep: { value: 0 }, cHi: skyState.hi, cLo: skyState.lo });
  const puffs = new THREE.Mesh(pg, new THREE.ShaderMaterial({ name: 'CloudPuffs', uniforms: pU, vertexShader: PUFF_V, fragmentShader: PUFF_F, transparent: true, depthWrite: false, toneMapped: false }));
  puffs.frustumCulled = false; puffs.renderOrder = 1; puffs.name = 'cloudPuffs'; scene.add(puffs);

  let tier = 2; const vp = new THREE.Vector2();
  // Marched here, not in update(): this runs before the main pass binds its own target, so a tile GPU never has
  // to save and reload a half drawn frame, and frames that are stepped without rendering cost nothing.
  const chained = scene.onBeforeRender;
  scene.onBeforeRender = function (r, s, cam, target) {
    chained.call(scene, r, s, cam, target);
    comp.visible = cam === ctx.camera; // mirrors and other cameras: sky dome haze stands in for the clouds
    if (!comp.visible) return;
    const outW = target ? target.width : r.getDrawingBufferSize(vp).x, outH = target ? target.height : r.getDrawingBufferSize(vp).y;
    let w = outW / DIV[tier], h = outH / DIV[tier]; const k = Math.min(1, Math.sqrt(MAX_PX[tier] / (w * h)));
    w = Math.max(16, Math.round(w * k)); h = Math.max(16, Math.round(h * k));
    if (rt.width !== w || rt.height !== h) rt.setSize(w, h);
    cU.uTexel.value.set(1 / w, 1 / h);
    const pe = cam.projectionMatrix.elements; cU.uZ.value.set(pe[10], pe[14], 0, 0);
    mU.uInvProj.value.copy(cam.projectionMatrixInverse); mU.uCamWorld.value.copy(cam.matrixWorld);
    mU.uCam.value.setFromMatrixPosition(cam.matrixWorld);
    mU.uPix.value = 2 / (h * pe[5]); mU.uSteps.value = STEPS[tier];
    const ar = r.info.autoReset, sm = r.shadowMap.enabled, ac = r.autoClear;
    r.info.autoReset = false; r.shadowMap.enabled = false; r.autoClear = false;
    const face = r.getActiveCubeFace(), mip = r.getActiveMipmapLevel();
    r.setRenderTarget(rt); r.render(mScene, mCam);
    r.setRenderTarget(target, face, mip);
    r.info.autoReset = ar; r.shadowMap.enabled = sm; r.autoClear = ac;
  };

  let saved = null; // hunt's drift while flying
  function fly(on) {
    if (on === !!saved) return;
    const d = mU.uDrift.value, q = pU.uPuff.value;
    if (on) { saved = { dx: d.x, dy: d.y, px: q.x, py: q.y }; d.set(120, 40); q.set(0, 0); }
    else { d.set(saved.dx, saved.dy); q.set(saved.px, saved.py); pU.uScroll.value.set(0, 0); saved = null; }
    mU.uHunt.value = on ? 0 : 1; mU.uHome.value.set(on ? 0 : 5, on ? FLY_Z : -110); pU.uWrap.value.set(0, on ? FLY_Z - 40 : 0);
  }
  function update(dt) {
    const w = ctx.U.uWind.value, d = mU.uDrift.value, flying = ctx.mode === 'fly' && !!ctx.fly;
    fly(flying);
    if (BIG) pU.uKeep.value = flying ? 0 : LANDS[0].R * 1.08;
    if (flying) { // uDrift is in metres (the shader reads the noise at p + uDrift), so -s moves the sea toward +z exactly as fast as the isles
      const s = ctx.fly.s || 0;
      d.y = 40 - s; pU.uScroll.value.y = s % 620; // 620 = the puffs' wrap length, so this never jumps
    } else {
      d.x -= (w.x * 0.9 + 0.5) * dt; d.y -= w.z * 0.9 * dt;
      pU.uPuff.value.x += (w.x * 0.7 + 0.6) * dt; pU.uPuff.value.y += w.z * 0.7 * dt;
    }
    // the small billows slide over the big ones, so the sea boils slowly instead of scrolling
    mU.uDrift2.value.x += 0.00085 * dt; mU.uDrift2.value.y -= 0.0006 * dt;
    mU.uBig.value = 3500 - 600 * ctx.U.uDusk.value;
  }
  function setTier(t) { tier = Math.max(0, Math.min(3, t | 0)); pg.instanceCount = PUFFS[tier]; }
  setTier(ctx.tier ?? 2); update(0);
  return {
    update, setTier, sea: comp, puffs, target: rt,
    dispose() { scene.onBeforeRender = chained; scene.remove(comp, puffs); rt.dispose(); march.dispose(); comp.material.dispose(); puffs.material.dispose(); quad.dispose(); pg.dispose(); },
  };
}

// Skyward HATCH mode: the birth of a dinosaur, the pay-off of every shot (maker BIRTH).
// createBirth(ctx, { bodies, crowd }) -> { group, land(item), air(item), grow(item, kind), update(dt), reset(), busy }
// Three draw calls of its own: particles (one instanced quad pool, moved on the GPU), a ground seal that lies on the terrain,
// and a pillar of light that keeps a few pixels of width so a birth 200 m away is still seen. Nothing is allocated per frame.
import * as THREE from '../../vendor/three.module.js';
import { TAU, clamp, smooth, mulberry32, groundY, LAKE, CLOUD_Y } from '../layout.js';

// shell base, mark (hex), glow (linear), born call: the kind art table of CONTRACT-HATCH.md
const ART = {
  longneck: ['#5fa8a0', '#1d4f5c', [0.12, 1.05, 0.95], 'song'], runner: ['#e9a25a', '#5a2a1c', [1.3, 0.62, 0.14], 'trill'],
  flyer: ['#b58ae0', '#3a1f5e', [1.0, 0.28, 1.1], 'caw'], horn: ['#b9c25a', '#3c4a1c', [0.85, 1.1, 0.16], 'bellow'],
  plate: ['#d98a4a', '#5a2430', [1.0, 0.52, 0.05], 'rumble'], rex: ['#c9573f', '#3f1418', [1.5, 0.42, 0.08], 'roar'],
  raptor: ['#5ed0b8', '#0c2438', [1.5, 0.5, 0.08], 'screech'], spino: ['#4f7fd0', '#14224f', [0.04, 0.36, 1.35], 'hiss'],
};
const BIG = { longneck: true, rex: true, spino: true };
const COL = {}; for (const k in ART) COL[k] = { base: new THREE.Color(ART[k][0]), mark: new THREE.Color(ART[k][1]), glow: new THREE.Color().setRGB(...ART[k][2]) };
const WHITE = new THREE.Color(1, 0.95, 0.82), DUST = new THREE.Color(0.55, 0.43, 0.28), CLOUD = new THREE.Color(0.95, 0.9, 0.95), FOAM = new THREE.Color(0.7, 0.88, 1);

const POOL = 640, STRIDE = 20;
const MOTE = 0, SPARK = 1, PUFF = 2, STAR = 3, RING = 4, CHIP = 5, ORB = 6, PULSE = 7;

const P_VS = /* glsl */`
in vec4 iPos, iVel, iCol, iPar, iPhy;
uniform float uT, uPx;
out vec2 vUv; out vec4 vCol; flat out float vKind, vSeed; out float vN;
void main(){
  float t = uT - iPos.w, life = iVel.w;
  if (t < 0. || t >= life) { gl_Position = vec4(2.,2.,2.,1.); return; }
  float n = t / life, kind = iPar.z, seed = iPar.w, drag = iPhy.x;
  float e = drag > .01 ? exp(-drag * t) : 1., k = drag > .01 ? (1. - e) / drag : t;
  vec3 p = iPos.xyz + iVel.xyz * k, vel = iVel.xyz * e;
  p.y -= iPhy.y * (drag > .01 ? (t - k) / drag : .5 * t * t);
  vel.y -= iPhy.y * k;
  if (iPhy.z != 0.) { // swirl round the birth axis: iVel is the start offset, pulled inwards
    float q = 1. - n, a = iPhy.z * n * n * 3.;
    float c = cos(a), s = sin(a);
    vec3 o = iVel.xyz * q * q;
    p = iPos.xyz + vec3(o.x * c - o.z * s, o.y, o.x * s + o.z * c);
    vel = -iVel.xyz * 2. * q / life;
  }
  float grow = 1. - (1. - n) * (1. - n) * (1. - n);
  float size = mix(iPar.x, iPar.y, kind == 6. ? n * n : grow);
  vec4 mv = viewMatrix * vec4(p, 1.);
  float dist = -mv.z; if (dist < .3) { gl_Position = vec4(2.,2.,2.,1.); return; }
  size = max(size, iPhy.w * dist / uPx); // smallest size on screen, in pixels
  vec2 c = position.xy; vUv = c; vN = n; vKind = kind; vSeed = seed; vCol = iCol;
  if (kind == 1.) {
    vec2 d = (mat3(viewMatrix) * vel).xy; float l = length(d); d = l > 1e-3 ? d / l : vec2(0., 1.);
    mv.xy += d * c.y * (size + min(l * .07, size * 7.)) + vec2(-d.y, d.x) * c.x * size;
  } else if (kind == 5.) {
    float an = t * (5. + seed * 7.) + seed * 20.; float fl = .25 + .75 * abs(cos(an * .7));
    mv.xy += mat2(cos(an), sin(an), -sin(an), cos(an)) * (c * vec2(1., fl)) * size;
  } else {
    if (kind == 3.) c = mat2(.966, .259, -.259, .966) * c;
    mv.xy += c * size;
    if (kind == 2.) mv.z += min(size * .6, dist * .3);
  }
  gl_Position = projectionMatrix * mv;
}`;
const P_FS = /* glsl */`
in vec2 vUv; in vec4 vCol; flat in float vKind, vSeed; in float vN; out vec4 outC;
float h21(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h21(i), h21(i + vec2(1,0)), f.x), mix(h21(i + vec2(0,1)), h21(i + 1.), f.x), f.y); }
void main(){
  float r2 = dot(vUv, vUv), r = sqrt(r2), a, add = vCol.a; vec3 col = vCol.rgb;
  int k = int(vKind + .5);
  if (k == 0) { if (r > 1.) discard; float g = 1. - r2; a = g * g * .4 + pow(g, 6.); col *= 1. + pow(g, 6.) * 1.4; a *= smoothstep(0., .1, vN) * (1. - vN * vN); }
  else if (k == 1) { float x = 1. - vUv.x * vUv.x, y = vUv.y * .5 + .5; a = x * x * y * (1. - smoothstep(.85, 1., y)) * 1.5 * (1. - vN * vN); col *= 1. + y * x; }
  else if (k == 2) { // painted dust: warm lit top, cool shaded underside
    if (r > 1.) discard; float nz = vn(vUv * 2. + vSeed * 57.) * .65 + vn(vUv * 4.7 + vSeed * 91.) * .35;
    float d = (1. - r2) * (.35 + 1.3 * nz) - .22 - vN * .3; if (d <= 0.) discard;
    a = smoothstep(0., .45, d) * .82 * (1. - vN * vN); col *= mix(vec3(.5, .52, .78), vec3(1.5, 1.2, .9), clamp(vUv.y * .6 + .55 + nz - .5, 0., 1.)); }
  else if (k == 3) { if (r > 1.) discard; vec2 q = abs(vUv); float s = max(0., 1. - q.x * 20. * (.06 + q.y)) * (1. - q.y) + max(0., 1. - q.y * 20. * (.06 + q.x)) * (1. - q.x);
    float g = 1. - r; a = s * g + g * g * g * g * 1.3; col *= 1. + g * g; a *= (1. - vN) * (1. - vN) * smoothstep(0., .05, vN + .03); }
  else if (k == 4) { if (r > 1.) discard; float x = (r - .9) / (.03 + .09 * (1. - vN)); float f = exp(-x * x); float nz = vn(vUv * 5. + vSeed * 31.);
    a = (f + .18 * smoothstep(.3, .9, r) * step(r, .9)) * (.6 + .8 * nz) * (1. - vN) * (1. - vN * .5); col *= 1. + f * .6; }
  else if (k == 5) { // shell chip: a painted shard with a dark mark and a lit edge
    float tri = max(abs(vUv.x) * .9 + vUv.y * .55, -vUv.y); if (tri > .72) discard;
    a = 1. - smoothstep(.75, 1., vN); col *= (.75 + .55 * smoothstep(-.6, .7, vUv.x + vUv.y)) * (vn(vUv * 2.6 + vSeed * 40.) > .62 ? .35 : 1.); col += vec3(.5, .32, .16) * smoothstep(.55, .72, tri); }
  else if (k == 7) { if (r > 1.) discard; float g = 1. - r2; a = sin(3.14159 * vN) * min(1., g * 1.7); col = mix(col, vec3(3.2, 2.9, 2.3), .55 * g * g); add = .15; }
  else { if (r > 1.) discard; float core = smoothstep(.5, .18, r), halo = pow(1. - r, 2.);
    float sw = vn(vec2(atan(vUv.y, vUv.x) * 2.5 - vN * 14., r * 5. - vN * 9.));
    col = mix(col * (.85 + .7 * sw), vec3(3.2, 2.9, 2.3), smoothstep(.34, .0, r)); a = max(core * .95, halo * (.55 + .7 * sw)); add = mix(.85, .25, core); a *= smoothstep(0., .18, vN); }
  float al = clamp(a, 0., 1.);
  outC = vec4(min(col * mix(al, a, add), vec3(20.)), al * (1. - add));
}`;

// the seal on the ground: shock front, a ring of the egg's marks, soft light in the middle
const D_VS = /* glsl */`
in vec2 aUv; out vec2 vUv;
void main(){ vUv = aUv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
const D_FS = /* glsl */`
in vec2 vUv; out vec4 outC;
uniform vec3 uGlow, uMark; uniform float uAge, uLife, uTeeth;
void main(){
  float r = length(vUv), an = atan(vUv.y, vUv.x), t = uAge;
  float fade = smoothstep(0., .12, t) * (1. - smoothstep(uLife - .8, uLife, t));
  float open = 1. - pow(1. - clamp(t / .45, 0., 1.), 3.);
  float spin = an + t * .7;
  float band = smoothstep(.035, .0, abs(r - .62 * open)) + smoothstep(.022, .0, abs(r - .44 * open)) * .7;
  float m = abs(fract(spin / 6.28318 * uTeeth) - .5) * 2.;
  float glyph = smoothstep(.02, .0, abs(r - .53 * open) - .065 * (1. - m)) * step(m, .72);
  float front = .2 + .8 * clamp((t - .28) / .7, 0., 1.);
  float wave = exp(-pow((r - front) / .045, 2.)) * step(.28, t) * (1. - clamp((t - .28) / .8, 0., 1.));
  float soft = pow(max(0., 1. - r / (.75 * open + .001)), 1.6);
  float dark = smoothstep(.08, .0, abs(r - .53 * open) - .1) * (1. - glyph);
  vec3 col = uGlow * (band * 1.6 + glyph * 2.3 + wave * 2.6 + soft * .9) + mix(uGlow, vec3(1.), .6) * wave;
  col += uMark * dark * .6;
  float al = clamp(band * .75 + glyph * .9 + wave * .5 + soft * .3 + dark * .55, 0., 1.);
  outC = vec4(col * fade, al * fade * .8);
}`;

const C_VS = /* glsl */`
uniform float uPx, uH, uW; out vec2 vUv;
void main(){
  vec3 base = modelMatrix[3].xyz; vec3 to = cameraPosition - base; to.y = 0.; vec3 side = normalize(vec3(to.z, 0., -to.x) + 1e-5);
  float dist = length(cameraPosition - base); float w = max(uW, dist * 9. / uPx);
  vUv = vec2(position.x, position.y);
  gl_Position = projectionMatrix * viewMatrix * vec4(base + side * position.x * w + vec3(0., position.y * uH, 0.), 1.);
}`;
const C_FS = /* glsl */`
in vec2 vUv; out vec4 outC; uniform vec3 uGlow; uniform float uK, uAge;
void main(){
  float x = abs(vUv.x), y = vUv.y;
  float core = pow(max(0., 1. - x * 3.2), 2.), halo = pow(1. - x, 2.);
  float streak = .75 + .25 * sin(vUv.x * 17. + sin(y * 9. - uAge * 8.) * 2.) * sin(y * 23. - uAge * 14.);
  float fall = pow(1. - y, 1.3) * smoothstep(0., .04, y);
  float a = (halo * .55 * streak + core) * fall * uK;
  vec3 col = mix(uGlow * 1.9, vec3(2.6, 2.3, 1.8), core * core);
  outC = vec4(col * a, clamp(a * .6, 0., 1.));
}`;

const backOut = (u, s) => { const v = u - 1; return 1 + (s + 1) * v * v * v + s * v * v; };

export function createBirth(ctx, { bodies, crowd }) {
  const group = new THREE.Group(); group.name = 'hatch-birth';
  const rng = mulberry32(((ctx.seed | 0) ^ 0xb127) >>> 0), rs = () => rng() * 2 - 1;
  const uT = { value: 0 }, uPx = { value: 600 };
  const premult = (vertexShader, fragmentShader, uniforms) => new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, vertexShader, fragmentShader, uniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    toneMapped: false, fog: false, forceSinglePass: true, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  });
  const add = (geo, mat, order, name) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.frustumCulled = false; m.renderOrder = order; m.visible = false; group.add(m); return m; };

  // ---- particles
  const data = new Float32Array(POOL * STRIDE); for (let i = 0; i < POOL; i++) data[i * STRIDE + 3] = -1e6;
  const buf = new THREE.InstancedInterleavedBuffer(data, STRIDE, 1).setUsage(THREE.DynamicDrawUsage);
  const pGeo = new THREE.InstancedBufferGeometry(); pGeo.instanceCount = POOL;
  pGeo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); pGeo.setIndex([0, 1, 2, 0, 2, 3]);
  ['iPos', 'iVel', 'iCol', 'iPar', 'iPhy'].forEach((n, i) => pGeo.setAttribute(n, new THREE.InterleavedBufferAttribute(buf, 4, i * 4)));
  const parts = add(pGeo, premult(P_VS, P_FS, { uT, uPx }), 11, 'birth-parts');
  const range = { start: 0, count: POOL * STRIDE };
  let cur = 0, dirty = false, deadAt = 0;
  parts.onBeforeRender = (r, s, cam) => { uPx.value = r.getCurrentViewport(vp).w * 0.5 * cam.projectionMatrix.elements[5]; };
  const vp = new THREE.Vector4();

  /** kind, position, velocity, life, colour, gain, additive 0..1, size from/to, drag, gravity, swirl, min pixels, delay */
  function emit(kind, x, y, z, vx, vy, vz, life, c, gain, ad, s0, s1, drag = 0, grav = 0, swirl = 0, minPx = 0, delay = 0) {
    const o = cur * STRIDE, b = uT.value + delay;
    data[o] = x; data[o + 1] = y; data[o + 2] = z; data[o + 3] = b;
    data[o + 4] = vx; data[o + 5] = vy; data[o + 6] = vz; data[o + 7] = life;
    data[o + 8] = c.r * gain; data[o + 9] = c.g * gain; data[o + 10] = c.b * gain; data[o + 11] = ad;
    data[o + 12] = s0; data[o + 13] = s1; data[o + 14] = kind; data[o + 15] = rng();
    data[o + 16] = drag; data[o + 17] = grav; data[o + 18] = swirl; data[o + 19] = minPx;
    cur = (cur + 1) % POOL; dirty = true;
    if (b + life > deadAt) deadAt = b + life;
  }

  // ---- ground seal: a polar grid whose heights are set once per birth
  const RAD = [0, 0.16, 0.32, 0.46, 0.56, 0.66, 0.78, 0.9, 1], SEG = 40;
  const dPos = new Float32Array(RAD.length * (SEG + 1) * 3), dUv = new Float32Array(RAD.length * (SEG + 1) * 2), dIdx = [];
  for (let i = 0; i < RAD.length; i++) for (let j = 0; j <= SEG; j++) {
    const n = i * (SEG + 1) + j, a = j / SEG * TAU; dUv[n * 2] = Math.cos(a) * RAD[i]; dUv[n * 2 + 1] = Math.sin(a) * RAD[i];
    if (i < RAD.length - 1 && j < SEG) dIdx.push(n, n + 1, n + SEG + 1, n + 1, n + SEG + 2, n + SEG + 1);
  }
  const dGeo = new THREE.BufferGeometry(); dGeo.setIndex(dIdx);
  dGeo.setAttribute('position', new THREE.BufferAttribute(dPos, 3).setUsage(THREE.DynamicDrawUsage)); dGeo.setAttribute('aUv', new THREE.BufferAttribute(dUv, 2));
  const dU = { uGlow: { value: new THREE.Color() }, uMark: { value: new THREE.Color() }, uAge: { value: 0 }, uLife: { value: 2.6 }, uTeeth: { value: 9 } };
  const disc = add(dGeo, premult(D_VS, D_FS, dU), 6, 'birth-seal');
  disc.material.polygonOffset = true; disc.material.polygonOffsetFactor = -3; disc.material.polygonOffsetUnits = -3;

  function lay(x, y, z, R) {
    for (let n = 0; n < dPos.length / 3; n++) {
      const dx = dUv[n * 2] * R, dz = dUv[n * 2 + 1] * R; let g = groundY(x + dx, z + dz);
      if (g !== null && Math.hypot(x + dx - LAKE.x, z + dz - LAKE.z) < LAKE.r && g < LAKE.y) g = LAKE.y;
      if (g === null || Math.abs(g - y) > 3) g = y; // an islet or over the rim: flat
      dPos[n * 3] = dx; dPos[n * 3 + 1] = g - y + 0.14; dPos[n * 3 + 2] = dz;
    }
    dGeo.attributes.position.needsUpdate = true; disc.position.set(x, y, z); dU.uAge.value = 0; disc.visible = true;
  }

  // ---- pillar of light
  const cGeo = new THREE.BufferGeometry(); cGeo.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); cGeo.setIndex([0, 1, 2, 0, 2, 3]);
  const cU = { uPx, uH: { value: 20 }, uW: { value: 1 }, uGlow: { value: dU.uGlow.value }, uK: { value: 0 }, uAge: dU.uAge };
  const pillar = add(cGeo, premult(C_VS, C_FS, cU), 9, 'birth-pillar');

  // ---- state
  const glow = new THREE.Color(), shellA = new THREE.Color(), shellB = new THREE.Color();
  const pos = new THREE.Vector3();
  const born = { kind: '', who: '', pos, r: 1, air: false }, grown = { kind: '', who: '', pos, r: 1, size: 0 }, call = { who: '', kind: '', call: '', pos, big: false, water: false };
  const o = { walk: 0, phase: 0, look: { yaw: 0, pitch: 0 }, roar: 0, flinch: 0, dangle: 0, ground: true };
  const at = new THREE.Vector3();
  const LOW = CLOUD_Y + 22; // below this the cloud billows hide everything
  let it = null, id = null, body = null, t = 0, T = 1.5, H = 3, stage = 0, isAir = false, trail = 0, seal = 9, sealLife = 2.6;

  const tw = (k, d) => { const v = ctx.tw?.(k); return Number.isFinite(v) ? v : d; };
  const calm = () => (ctx.reduced ? 0.45 : 1);
  const count = (n) => Math.round(n * calm() * ((ctx.tier ?? 2) === 0 ? 0.5 : 1));

  function paints(item, kind) {
    const P = COL[kind] || COL[item.paint] || COL[item.kind] || COL.rex;
    glow.copy(P.glow); shellA.copy(P.base); shellB.copy(P.mark);
    dU.uGlow.value.copy(glow); dU.uMark.value.copy(shellB);
  }
  const measure = (item) => clamp(Math.max(item.h || 0, (item.r || 0) * 0.9) || 2.5, 0.8, 14);

  function sparks(x, y, z, n, sp, up, c, size, life, grav) {
    for (let i = count(n); i--;) { const a = rng() * TAU, f = sp * (0.45 + 0.75 * rng());
      emit(SPARK, x, y, z, Math.cos(a) * f, up * (0.2 + rng()), Math.sin(a) * f, life * (0.6 + 0.7 * rng()), c, 2.4, 0.75, size, size * 0.4, 1.6, grav, 0, 1.3); }
  }
  function chips(x, y, z, n, sp, size) {
    for (let i = count(n); i--;) { const a = rng() * TAU, f = sp * (0.4 + 0.8 * rng()), s = size * (0.6 + 0.8 * rng());
      emit(CHIP, x, y, z, Math.cos(a) * f, sp * (0.7 + 0.9 * rng()), Math.sin(a) * f, 0.9 + 0.6 * rng(), i % 3 ? shellA : shellB, 1.15, 0, s, s, 0.7, 11, 0, 1.6); }
  }
  function dustRing(x, y, z, R, c, n) {
    for (let i = 0, m = count(n); i < m; i++) { const a = (i + rng() * 0.7) / m * TAU, f = R * (2.2 + 1.1 * rng());
      emit(PUFF, x + Math.cos(a) * R * 0.25, y + R * 0.09, z + Math.sin(a) * R * 0.25, Math.cos(a) * f, R * 0.12 * rng(), Math.sin(a) * f, 0.9 + 0.6 * rng(), c, 1, 0, R * 0.12, R * (0.24 + 0.14 * rng()), 3, -0.2); }
  }
  function motes(x, y, z, R, H2, n, delay) {
    for (let i = count(n); i--;) { const a = rng() * TAU, d = R * Math.sqrt(rng());
      emit(MOTE, x + Math.cos(a) * d, y + rng() * H2, z + Math.sin(a) * d, rs() * 0.5, 0.5 + 1.8 * rng(), rs() * 0.5, 1.1 + 1.3 * rng(), i % 4 ? glow : WHITE, 2.2, 0.8, 0.04 + 0.014 * H2, 0.02, 0.4, -0.3, 0, 1.5, delay * rng()); }
  }

  // ---- the swap: the light crowd body takes over, the full one goes back to the pool
  function give() {
    if (body) { body.holder.scale.set(1, 1, 1); body.setGlow?.(0); if (!body.lost) bodies.give(body); body = null; }
    it = null; stage = 0;
  }
  // the crowd body comes in whole (no dither): it is never half there beside the full one
  function reveal() { it.solid = false; if (!it.shown) { crowd.show(it); it.fade = 1; it.glowK = 0.6; } }
  // the crowd body has no folded wings: a land-born flyer whose birth is cut short lifts at once instead of standing spread
  function liftNow() { if (it && it.id === id && it.kind === 'flyer' && !it.air && it.m) { it.m.go = true; it.m.wait = it.m.run = 1e3; } }
  function finish() { if (it && it.id === id) { liftNow(); reveal(); } give(); }

  let aloft = 0, pulsed = false;
  function start(item, air) {
    aloft = 0; pulsed = false;
    if (it) finish();
    if (!item) return false;
    paints(item, item.paint);
    it = item; id = item.id; t = 0; stage = 0; isAir = air; trail = 0;
    T = clamp(tw('hatchBirth', 1.5), 0.3, 4); H = measure(item);
    body = bodies.take(item.kind, item.look | 0);
    if (body) { body.paint?.(item.paint && item.paint !== item.kind ? item.paint : null); body.holder.visible = false; }
    born.kind = item.paint || item.kind; born.who = item.who; born.air = air; born.r = Math.max(item.r || 0, H * 0.6);
    pos.set(item.x, item.y, item.z);
    ctx.bus?.emit('hatchborn', born);
    return true;
  }

  function land(item) {
    if (!start(item, false)) return;
    const x = item.x, y = item.y, z = item.z, R = clamp(H * 0.95, 2.2, 10), cy = y + H * 0.45;
    sealLife = T + 1.2; seal = 0; dU.uLife.value = sealLife; dU.uTeeth.value = 7 + (Object.keys(ART).indexOf(born.kind) + 8) % 8;
    lay(x, y, z, R * 1.35);
    cU.uH.value = 16 + H * 2.2; cU.uW.value = 0.35 + H * 0.16; pillar.position.set(x, y, z); pillar.visible = true;
    const gather = T * 0.24, or = clamp(H * 0.5, 0.8, 5);
    emit(ORB, x, cy, z, 0, 0, 0, gather + 0.08, glow, 1.5, 0.6, or * 0.25, or * 1.15, 0, 0, 0, 20);
    for (let i = count(46); i--;) { const a = rng() * TAU, d = R * (0.6 + 0.7 * rng()); // light drawn in, spiralling
      emit(SPARK, x, cy, z, Math.cos(a) * d, rs() * H * 0.6, Math.sin(a) * d, gather * (0.6 + 0.4 * rng()), i % 3 ? glow : WHITE, 2.6, 0.8, 0.03 + H * 0.008, 0.02, 0, 0, i & 1 ? 1.6 : -1.6, 1.4, gather * 0.3 * rng()); }
    chips(x, y + 0.3, z, 18, 2.2 + H * 0.45, 0.12 + H * 0.035);
  }

  function air(item) {
    if (item && item.y < LOW) item.y = LOW; // the arrow vanishes down in the cloud sea: break out of its top, x and z exact
    if (!start(item, true)) return;
    const x = item.x, y = item.y, z = item.z, S = clamp(H * 1.6, 3, 9);
    disc.visible = false; seal = 0; sealLife = T + 0.8; dU.uLife.value = sealLife; // a shaft of light up out of the cloud sea (or from under the newcomer)
    cU.uH.value = 26 + S * 2; cU.uW.value = S * 0.4; pillar.position.set(x, Math.max(CLOUD_Y + 8, y - cU.uH.value * 0.7), z); pillar.visible = true;
    emit(ORB, x, y - S * 0.6, z, 0, 0, 0, T * 0.6, glow, 1.1, 0.7, S, S * 2, 0, 0, 0, 60); // glow welling up
    emit(ORB, x, y, z, 0, 0, 0, T * 0.34, glow, 1.6, 0.6, S * 0.5, S * 0.85, 0, 0, 0, 26);
    emit(STAR, x, y, z, 0, 0, 0, 0.7, WHITE, 2.2 * calm(), 0.8, S * 2.2, S * 1.2, 0, 0, 0, 80, T * 0.16);
    for (let i = 0; i < 3; i++) emit(RING, x, y, z, 0, 0, 0, 1 + 0.2 * i, i === 1 ? WHITE : glow, 1.8 * calm(), 0.55, S * 0.3, S * (1.6 + 0.7 * i), 0, 0, 0, 34 + 22 * i, T * 0.16 + 0.13 * i);
    for (let i = count(70); i--;) { const a = rng() * TAU, v = rs(), q = Math.sqrt(1 - v * v), f = S * (1.2 + 2 * rng());
      emit(SPARK, x, y, z, Math.cos(a) * q * f, v * f, Math.sin(a) * q * f, 0.7 + 0.8 * rng(), i % 3 ? glow : i % 2 ? shellA : WHITE, 2.6, 0.75, 0.09, 0.03, 2.2, 2, 0, 1.5, T * 0.18); }
    for (let i = count(14); i--;) { const a = rng() * TAU, f = S * (0.8 + rng());
      emit(PUFF, x, y, z, Math.cos(a) * f, rs() * S * 0.35, Math.sin(a) * f, 1.4 + 0.8 * rng(), CLOUD, 1, 0, S * 0.2, S * (0.45 + 0.3 * rng()), 2.4, 0, 0, 0, T * 0.16); }
    emit(ORB, x, y, z, 0, 0, 0, T * 0.55, glow, 0.8, 0.25, S * 0.4, S * 1.1, 0, 0, 0, 34, T * 0.2); // colour behind the newcomer, on white cloud too
    chips(x, y, z, 16, S * 0.9, 0.28);
  }

  function pop() { // the orb bursts and the animal is there
    const x = it.x, y = it.y, z = it.z;
    if (isAir) return;
    const cy = y + H * 0.45, R = clamp(H * 0.95, 2.2, 10);
    const wet = Math.hypot(x - LAKE.x, z - LAKE.z) < LAKE.r && (groundY(x, z) ?? 99) < LAKE.y - 0.05, base = wet ? LAKE.y : y;
    emit(STAR, x, cy, z, 0, 0, 0, 0.55, WHITE, 2 * calm(), 0.8, H * 1.5, H * 0.8, 0, 0, 0, 55);
    emit(RING, x, cy, z, 0, 0, 0, 0.6, glow, 1.5 * calm(), 0.55, H * 0.3, H * 1.15, 0, 0, 0, 30);
    dustRing(x, base, z, R * 0.7, wet ? FOAM : DUST, 30);
    sparks(x, cy, z, 44, 3 + H * 1.1, 3 + H * 1.2, glow, 0.035 + H * 0.01, 1, 8);
    sparks(x, y + 0.3, z, 18, 2 + H * 0.8, 4 + H, shellA, 0.05 + H * 0.01, 0.9, 12);
    chips(x, cy, z, 20, 2.5 + H * 0.5, 0.11 + H * 0.03);
    motes(x, y, z, H * 0.75, H * 1.1, 50, T * 0.6);
    if (BIG[it.kind] && !ctx.reduced) for (let i = 0; i < 2; i++) emit(RING, x, cy, z, 0, 0, 0, 0.9, glow, 0.8 * calm(), 0.5, H * 0.4, H * (1.5 + i * 0.45), 0, 0, 0, 50, 0.12 + 0.14 * i);
  }

  function shout() {
    call.who = it.who; call.kind = it.kind; call.call = (ART[it.kind] || ART.rex)[3]; call.big = !!BIG[it.kind] || (it.size | 0) > 1;
    call.water = !isAir && Math.hypot(it.x - LAKE.x, it.z - LAKE.z) < LAKE.r && (groundY(it.x, it.z) ?? 99) < LAKE.y - 0.05;
    pos.set(it.x, it.y, it.z); ctx.bus?.emit('dinocall', call);
  }

  // folded wings open like an umbrella (on top of the pose, which rewrites every bone each frame)
  function fold(f) {
    const B = body.c?.bones; if (!B || f <= 0.001) return;
    for (let s = -1; s <= 1; s += 2) {
      const n = s > 0 ? 'wingL' : 'wingR', a = B[n + '1'], b = B[n + '2'], c = B[n + '3'];
      if (a) { a.rotateY(1.15 * s * f); a.rotateZ(0.7 * s * f); } if (b) b.rotateY(-2.3 * s * f); if (c) c.rotateY(2.2 * s * f);
    }
  }

  function step(dt) {
    if (it.id !== id || it.dying || (crowd.byWho && crowd.byWho(it.who) !== it)) { give(); return; } // dropped or cleared while being born
    // the frame after crowd.show(): crowd.update (which runs before us) has drawn its body now, so ours goes on this very frame
    if (stage === 3) { give(); return; }
    t += dt;
    const u = t / T, x = it.x, y = it.y, z = it.z;
    const takeOff = !isAir && it.kind === 'flyer'; // a land-born flyer changes later, in the air
    if (!pulsed && (takeOff ? aloft >= 0.38 || t >= T + 11.8 : t >= T - 0.2)) { pulsed = true; // the last glow pulse, brightest on the frame of the change
      const cy = isAir ? Math.max(y, LOW) : it.air ? y : y + H * 0.48;
      emit(PULSE, x, cy, z, 0, 0, 0, 0.44, glow, 1.15 * (ctx.reduced ? 0.7 : 1), 0.45, H * 0.55, H * 0.7, 0, 0, 0, 14); }
    if (stage === 0 && u >= (isAir ? 0.16 : 0.24)) { stage = 1; pop(); if (body) body.holder.visible = true; }
    if (stage === 1 && u >= (isAir ? 0.42 : 0.6)) { stage = 2; it.solid = true; shout(); // the full body stands: an arrow can hit it
      if (!isAir) { emit(RING, x, y + H * 0.85, z, 0, 0, 0, 0.55, WHITE, 0.9 * calm(), 0.55, H * 0.2, H * 0.95, 0, 0, 0, 24); } }
    if (stage === 2 && u >= 1 && !isAir && it.kind === 'flyer' && body && !body.lost && aloft < 0.6 && t < T + 12) { it.m.go = true; if (it.air) aloft += dt; } // born on land: the full body runs, opens its wings and is swapped in the air
    else if (stage === 2 && u >= 1) { stage = 3; liftNow(); reveal(); // (lift: the full body may be lost to the mini)
      motes(x, isAir ? Math.max(y, LOW) - H * 0.5 : y, z, H * 0.6, H, 18, 0.3); }

    if (isAir && u > 0.16) { // a wake of light behind the newcomer
      trail -= dt;
      while (trail <= 0) { trail += ctx.reduced ? 0.07 : 0.028; const d = H * 0.7;
        emit(MOTE, x + rs() * d, Math.max(y, LOW) + rs() * d * 0.4, z + rs() * d, rs(), rs() * 0.5 - 0.3, rs(), 0.9 + 0.8 * rng(), rng() < 0.75 ? glow : WHITE, 2.4, 0.75, 0.16, 0.05, 1, 0, 0, 2.2); }
    }
    if (!body || body.lost || stage === 0) return;
    const full = it.sc || 1; // the drawn scale of the model, same as the crowd body
    const a = isAir ? 0.16 : 0.24, g = clamp((u - a) / (isAir ? 0.3 : 0.38), 0, 1);
    let grow = 0.12 + 0.88 * backOut(g, ctx.reduced ? 0 : 1.6);
    // far off in the sky the newcomer is shown larger than life, and settles to its true size before the swap
    if (isAir && ctx.camera) grow *= 1 + clamp(Math.hypot(x - ctx.camera.position.x, z - ctx.camera.position.z) / 70 - 0.3, 0, 1.3) * (1 - smooth(0.55, 1, u));
    const wob = ctx.reduced ? 0 : Math.sin(g * Math.PI * 2.4) * (1 - g) * 0.3; // stretch up, squash, settle
    const lift = isAir ? 0 : -(1 - smooth(0, 0.6, g)) * H * 0.12;
    // where the crowd will draw the model's origin (in the air x,y,z is the chest), shrunk about x,y,z while it grows
    if (crowd.origin) crowd.origin(it, at); else at.set(x, y, z);
    const up = isAir ? Math.max(0, LOW - y) : 0; // never born out of sight
    body.place(x + (at.x - x) * grow, y + (at.y - y) * grow + lift + up, z + (at.z - z) * grow, it.yaw || 0, full * grow);
    body.holder.rotation.set(it.pitch || 0, it.yaw || 0, it.roll || 0);
    body.holder.scale.set(1 - wob * 0.5, 1 + wob, 1 - wob * 0.5);
    body.setGlow?.(Math.max(1 - smooth(a, 0.78, u), takeOff ? 0.3 * smooth(0.25, 0.55, aloft) : 0.3 * smooth(0.84, 1, u)));
    const roar = clamp((u - 0.55) / 0.33, 0, 1);
    // ease into the very pose the crowd body stands in: its two baked idle poses (crowdbody.js), mixed as crowd.js mixes them
    const still = it.air || takeOff ? 0 : smooth(0.6, 0.9, u), m = 0.5 + 0.49 * Math.sin((it.idle || 0) * 0.9 + (it._off || 0));
    o.walk = it.walk || 0; o.phase = it.air || takeOff ? it.phase || 0 : 0.2; o.ground = !it.air; o.roar = isAir ? 0 : Math.sin(Math.PI * roar);
    o.look.yaw = still * (-0.35 + 1.05 * m); o.look.pitch = still * (0.55 * (1 - m) - 0.2 * m);
    body.animate(dt, o);
    if (isAir) fold(1 - smooth(0.2, 0.55, u));
  }

  /** A hit on a standing dinosaur: ring, swell and a wave of the egg's glow. The size itself is eased by crowd. */
  function grow(item, kind) {
    if (!item) return;
    if (it) finish(); // the ring and the clock below are shared with a running birth
    paints(item, kind);
    const x = item.x, y = item.y, z = item.z, h = measure(item), fly = !!item.air, cy = fly ? y : y + h * 0.5, R = clamp(h * 0.9, 2, 10);
    T = 1.5;
    if (!fly) {
      sealLife = 1.9; seal = 0; dU.uLife.value = sealLife; dU.uTeeth.value = 12; lay(x, y, z, R * 1.3);
      cU.uH.value = 12 + h * 2; cU.uW.value = 0.3 + h * 0.18; pillar.position.set(x, y, z); pillar.visible = true; t = 0;
      dustRing(x, y, z, R * 0.6, DUST, 16);
    } else { disc.visible = false; pillar.visible = false; seal = 9; }
    emit(STAR, x, cy, z, 0, 0, 0, 0.5, WHITE, 1.1 * calm(), 0.8, h * 1.0, h * 0.55, 0, 0, 0, 45);
    for (let i = 0; i < 3; i++) emit(RING, x, cy, z, 0, 0, 0, 0.75, i === 1 ? WHITE : glow, 1.15 * calm(), 0.55, h * 0.25, h * (0.85 + 0.3 * i), 0, 0, 0, 22 + 12 * i, 0.16 * i);
    for (let i = count(54); i--;) { const a = rng() * TAU, d = h * (0.35 + 0.35 * rng()); // two arms of light climbing round it
      emit(MOTE, x + Math.cos(a) * d, cy - h * 0.55 + h * 0.5 * rng(), z + Math.sin(a) * d, -Math.sin(a) * 2, 1.5 + h * 0.6 * rng(), Math.cos(a) * 2, 0.8 + rng(), i % 3 ? glow : WHITE, 2.4, 0.8, 0.07 + h * 0.014, 0.03, 0.8, 0, 0, 2, 0.4 * rng()); }
    sparks(x, cy, z, 26, 2 + h, 2 + h, glow, 0.04 + h * 0.008, 0.9, 7);
    grown.kind = kind || item.paint || item.kind; grown.who = item.who; grown.size = item.size | 0; grown.r = Math.max(item.r || 0, h * 0.6);
    pos.set(x, y, z);
    ctx.bus?.emit('hatchgrow', grown);
  }

  function update(dt) {
    uT.value += dt;
    if (it) step(dt);
    if (seal < sealLife) {
      seal += dt; dU.uAge.value = seal;
      cU.uK.value = smooth(0, 0.12, seal) * (1 - smooth(sealLife * 0.35, sealLife * 0.8, seal)) * (ctx.reduced ? 0.5 : 0.9);
      if (seal >= sealLife) { disc.visible = false; pillar.visible = false; }
    }
    parts.visible = uT.value < deadAt;
    if (dirty) { dirty = false; buf.clearUpdateRanges(); buf.updateRanges.push(range); buf.needsUpdate = true; }
  }

  function reset() {
    liftNow(); give();
    for (let i = 0; i < POOL; i++) data[i * STRIDE + 3] = -1e6;
    dirty = true; deadAt = 0; seal = 9; sealLife = 2.6; parts.visible = disc.visible = pillar.visible = false;
  }

  return { group, land, air, grow, update, reset, get busy() { return !!it; } };
}

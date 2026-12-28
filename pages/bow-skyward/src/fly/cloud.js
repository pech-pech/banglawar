// Fly mode: the glowing cloud the archer rides, its light trail and the ghosts that travel along. Owner: RIDE.
// The body is a small distance field (baked once from soft balls into a 3D texture) that is marched inside a box:
// 12 triangles, soft skin, true depth, so the boots sink in. Everything else is two more draw calls.
// Local frame: y = 0 is where the boots stand, -z is the nose, +z the tail.
import * as THREE from '../../vendor/three.module.js';
import { mulberry32, clamp, lerp, smooth, TAU } from '../layout.js';
import { ATMOS_GLSL, atmosUniforms } from '../atmos.js';
import { skyNoise, skyState } from '../sky.js';

const FLY_Z = -2000, CRUISE = 18, SCX = 0.80, SCY = 0.86; // SC = drawn size of the baked body
const MIN = [-2.05, -1.42, -2.35], MAX = [2.05, 0.62, 3.25], RANGE = 0.5; // the box, metres. RANGE = largest stored distance
const NX = 56, NY = 30, NZ = 76;
//             0 low 1 mid 2 high 3 max
const STEPS = [22,   28,   34,    44];
const PUFFS = [6,    10,   14,    18];
const MOTES = [6,    12,   18,    24];
// centre xyz, radius xyz
const BALLS = [
  [0.00, -0.44, -0.10, 1.10, 0.42, 1.40], [0.00, -0.26, -1.36, 0.56, 0.42, 0.50], [0.04, 0.02, -1.80, 0.32, 0.27, 0.28],
  [-0.80, -0.26, -0.82, 0.52, 0.42, 0.52], [0.84, -0.30, -0.72, 0.56, 0.40, 0.56],
  [-1.24, -0.32, 0.06, 0.56, 0.47, 0.60], [1.22, -0.27, 0.20, 0.58, 0.50, 0.56],
  [-0.88, -0.27, 0.92, 0.58, 0.50, 0.54], [0.78, -0.33, 1.06, 0.56, 0.45, 0.54], [-0.06, -0.40, 1.34, 0.54, 0.44, 0.56],
  [-0.35, -0.80, -0.20, 0.80, 0.38, 0.90], [0.42, -0.84, 0.35, 0.70, 0.34, 0.80],
  [0.16, -0.50, 1.98, 0.38, 0.29, 0.52], [-0.52, -0.52, 1.72, 0.30, 0.24, 0.46], [0.04, -0.47, 2.58, 0.20, 0.16, 0.44],
];
let field = null;
function bakeField() { // about 60 ms once
  if (field) return field;
  const out = new Uint8Array(NX * NY * NZ), rnd = mulberry32(4242);
  const G = 12, jit = new Float32Array(G * G * G * 3); for (let i = 0; i < jit.length; i++) jit[i] = 0.12 + 0.76 * rnd();
  const dome = (x, y, z) => { // round knobs: 1 in the middle of a cell, 0 in the creases
    const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z); let m = 1;
    for (let c = -1; c <= 1; c++) for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
      const X = xi + a, Y = yi + b, Z = zi + c, k = ((((Z % G) + G) % G) * G * G + (((Y % G) + G) % G) * G + (((X % G) + G) % G)) * 3, dx = X + jit[k] - x, dy = Y + jit[k + 1] - y, dz = Z + jit[k + 2] - z, d = dx * dx + dy * dy + dz * dz; if (d < m) m = d; }
    return 1 - m; };
  let o = 0;
  for (let k = 0; k < NZ; k++) for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++, o++) {
    const x = lerp(MIN[0], MAX[0], (i + 0.5) / NX), y = lerp(MIN[1], MAX[1], (j + 0.5) / NY), z = lerp(MIN[2], MAX[2], (k + 0.5) / NZ);
    let d = 9;
    for (const b of BALLS) { const ax = (x - b[0]) / b[3], ay = (y - b[1]) / b[4], az = (z - b[2]) / b[5], l = Math.sqrt(ax * ax + ay * ay + az * az), bx = ax / b[3], by = ay / b[4], bz = az / b[5];
      const e = l < 1e-4 ? -b[4] : l * (l - 1) / Math.sqrt(bx * bx + by * by + bz * bz), h = Math.max(0.13 - Math.abs(d - e), 0) / 0.13; d = Math.min(d, e) - h * h * 0.0325; }
    if (d < 0.62) { // cauliflower knobs, flat where the boots stand
      const stand = (1 - smooth(0.35, 0.85, Math.hypot(x / 1.0, z / 1.0))) * smooth(-0.35, -0.1, y), w = 1 - 0.85 * stand;
      d += 0.10 - w * (0.235 * dome(x * 1.75 + 3, y * 1.9 + 5, z * 1.6 + 4) + 0.085 * dome(x * 4.1, y * 4.3, z * 3.9)) - 0.155 * stand; }
    out[o] = Math.round(clamp(d / RANGE * 0.5 + 0.5, 0, 1) * 255);
  }
  const t = new THREE.Data3DTexture(out, NX, NY, NZ); t.format = THREE.RedFormat; t.type = THREE.UnsignedByteType; t.unpackAlignment = 1; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
  return (field = t);
}
const vec = (a) => `vec3(${a.map((v) => v.toFixed(3)).join(',')})`;

const BODY_V = /* glsl */`out vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const BODY_F = /* glsl */`
precision highp float; precision highp sampler3D; precision highp sampler2D;
in vec3 vP; layout(location = 0) out vec4 oC;
uniform sampler3D tF; uniform sampler2D tN;
uniform mat4 uMVP, uModel; uniform vec3 uCamL, uSunL, uSunCol, uSkyGlow, cHi, cLo, uCore; uniform float uFlow, uNight, uDusk, uBody; uniform int uSteps;
${ATMOS_GLSL}
const vec3 A = ${vec(MIN)}, B = ${vec(MAX)};
float base(vec3 p){ vec3 q = (p - A) / (B - A); vec3 o = max(max(-q, q - 1.0), 0.0) * (B - A); return (texture(tF, q).r - 0.5) * ${(2 * RANGE).toFixed(2)} + length(o); }
float F(vec3 p){ // the billows roll slowly from nose to tail
  float d = base(p); if (d > 0.22) return d;
  float n = textureLod(tN, vec2(p.x + p.y * 0.6, p.z - p.y * 0.5 - uFlow) * 0.19, 1.0).b;
  return d - (n - 0.45) * 0.10 * smoothstep(-0.02, -0.30, p.y + max(0.0, 0.7 - length(p.xz)) * 0.4);
}
void main(){
  vec3 rd = normalize(vP - uCamL), iv = 1.0 / rd, a = (A - uCamL) * iv, b = (B - uCamL) * iv, lo = min(a, b), hi = max(a, b);
  float t = max(max(lo.x, max(lo.y, lo.z)), 0.05), t1 = min(hi.x, min(hi.y, hi.z));
  float jit = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  float T = 1.0, tA = 0.0, wA = 0.0, deep = 0.0; const float SOFT = 0.055;
  t += jit * 0.03;
  for (int i = 0; i < uSteps; i++){
    if (t > t1 || T < 0.03) break;
    float d = F(uCamL + rd * t);
    if (d < SOFT) { float x = clamp(1.0 - d / SOFT, 0.0, 2.2), al = 1.0 - exp(-x * x * 0.85), w = al * T; tA += t * w; wA += w; T *= 1.0 - al; t += 0.034; }
    else t += max((d - SOFT) * 0.95, 0.045);
  }
  float al = 1.0 - T; if (al < 0.01) discard; if (T < 0.05) al = 1.0;
  float th = tA / wA; vec3 p = uCamL + rd * th;
  const vec2 e = vec2(1.0, -1.0) * 0.05;
  vec3 n = normalize(e.xyy * F(p + e.xyy) + e.yyx * F(p + e.yyx) + e.yxy * F(p + e.yxy) + e.xxx * F(p + e.xxx) + 1e-5);
  float ao = clamp(base(p + n * 0.16) / 0.19, 0.0, 1.0) * 0.55 + clamp(base(p + n * 0.40 + vec3(0.0, 0.06, 0.0)) / 0.44, 0.0, 1.0) * 0.45;
  vec3 L = uSunL; float sh = 1.0;
  sh = min(sh, 0.5 + base(p + n * 0.05 + L * 0.16) * 4.0); sh = min(sh, 0.5 + base(p + n * 0.05 + L * 0.38) * 2.2); sh = min(sh, 0.5 + base(p + n * 0.05 + L * 0.80) * 1.3); sh = clamp(sh, 0.0, 1.0);
  { // the archer's own soft shadow and the dark right under the boots
    vec3 u = vec3(0.0, 1.0, 0.0); float c = dot(L, u), q = max((dot(L, -p) - c * dot(u, -p)) / max(1.0 - c * c, 0.05), 0.0), y = clamp(p.y + L.y * q, 0.1, 1.55);
    q = max(dot(vec3(0.0, y, 0.0) - p, L), 0.0); float s = length(p + L * q - vec3(0.0, y, 0.0)); sh *= mix(1.0, smoothstep(0.12, 0.46 + q * 0.1, s), 0.75);
    vec2 f0 = p.xz - vec2(-0.27, -0.36), f1 = p.xz - vec2(0.31, 0.34); ao *= 1.0 - (0.30 * exp(-dot(p.xz, p.xz) * 2.6) + 0.45 * (exp(-dot(f0, f0) * 22.0) + exp(-dot(f1, f1) * 22.0))) * smoothstep(-0.35, -0.05, p.y); }
  float mu = dot(rd, L), dif = clamp(dot(n, L) * 0.68 + 0.32, 0.0, 1.0), gz = 1.0 - clamp(-dot(n, rd), 0.0, 1.0), hg = min(0.36 / pow(1.36 - 1.2 * mu, 1.5), 2.2);
  vec3 col = mix(cLo * vec3(0.72, 0.62, 0.86), cHi * vec3(0.92, 0.86, 1.04), clamp(ao * (0.40 + 0.60 * n.y) + 0.06, 0.0, 1.0)) * (0.36 + 0.64 * ao);
  col += uSunCol * (0.135 * dif * dif * (0.25 + 0.75 * ao) + 0.24 * pow(gz, 2.5) * hg * smoothstep(-0.6, 0.5, n.y + 0.3)) * sh;
  // light from inside: it leaks out of the creases and from the belly
  float inner = pow(1.0 - ao, 1.4) * 1.25 + 0.85 * smoothstep(0.15, -0.95, n.y) + 0.17 * exp(-dot(p - vec3(0.0, -0.45, 1.0), p - vec3(0.0, -0.45, 1.0)) * 1.1);
  col += uCore * inner * uBody;
  vec3 wp = (uModel * vec4(p, 1.0)).xyz;
  vec4 cp = uMVP * vec4(p, 1.0); gl_FragDepth = clamp(cp.z / cp.w * 0.5 + 0.5, 0.0, 1.0);
  float tail = 1.0 - 0.75 * smoothstep(1.7, 3.0, p.z);
  oC = vec4(applyAtmos(col, wp, cameraPosition), al * tail);
}`;

// ---- soft round sprites: halo, torn off puffs, motes, ghosts. aB.a = opacity, aC = seed, squash, light (1 = adds light), kind (0 glow, 1 puff)
const SPR_V = /* glsl */`
attribute vec4 aA, aB, aC; varying vec2 vQ; varying vec4 vB, vC; varying vec3 vW; varying float vSun;
uniform vec3 uSunDir;
void main(){
  vec3 R = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), Y = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
  vQ = position.xy * 2.0; vB = aB; vC = aC; vW = aA.xyz + (R * position.x + Y * position.y * aC.y) * 2.0 * aA.w;
  vB.a *= smoothstep(0.7, 2.6 + aA.w, distance(aA.xyz, cameraPosition));
  vSun = dot(R * vQ.x + Y * vQ.y, uSunDir);
  gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0); if (vB.a < 0.003) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
}`;
const SPR_F = /* glsl */`
precision highp float; varying vec2 vQ; varying vec4 vB, vC; varying vec3 vW; varying float vSun;
uniform sampler2D tN; uniform vec3 uSunCol, cHi, cLo;
${ATMOS_GLSL}
void main(){
  float r = length(vQ), a; vec3 c;
  if (vC.w > 0.5) { float n = texture2D(tN, vQ * 0.16 + vC.xx * vec2(5.3, 9.1)).r * 0.65 + texture2D(tN, vQ * 0.42 + vC.xx * vec2(3.3, 1.7)).b * 0.35;
    a = smoothstep(0.0, 0.8, n * 1.3 + 0.28 - r * 1.5) * (1.0 - smoothstep(0.8, 1.0, r));
    c = mix(cLo * 1.3, cHi * 1.7, clamp(0.5 + 0.4 * vQ.y + n * 0.3, 0.0, 1.0)) + uSunCol * 0.13 * clamp(0.45 + 0.7 * vSun, 0.0, 1.0) * n + vB.rgb; }
  else { float g = exp(-r * r * 4.5) * (1.0 - smoothstep(0.75, 1.0, r)); a = g; c = vB.rgb * (1.0 + 3.0 * exp(-r * r * 34.0)); }
  a *= vB.a; if (a < 0.003) discard;
  gl_FragColor = vec4(mix(applyAtmos(c, vW, cameraPosition), c, vC.z) * a, a * (1.0 - vC.z));
}`;

// ---- ribbons of light behind the cloud
const RIB_V = /* glsl */`
attribute vec3 aT; attribute vec4 aR; varying vec4 vR; varying float vN; // tangent | side -1..1, along 0..1, half width, strand
void main(){ vR = aR; vec3 v = position - cameraPosition, s = normalize(cross(aT, v) + vec3(1e-5, 0.0, 0.0));
  vN = smoothstep(0.9, 3.4, length(v)); gl_Position = projectionMatrix * viewMatrix * vec4(position + s * aR.x * aR.z, 1.0); }`;
const RIB_F = /* glsl */`
precision highp float; varying vec4 vR; varying float vN; uniform sampler2D tN; uniform float uFlow, uPow; uniform vec3 uHead, uMid, uEnd;
void main(){
  float a = abs(vR.x), u = vR.y, n = texture2D(tN, vec2(vR.x * 0.10 + vR.w * 0.37, u * 0.55 - uFlow * 0.045)).g, k = texture2D(tN, vec2(vR.x * 0.35 + vR.w * 0.21, u * 0.20 - uFlow * 0.03)).a;
  float body = pow(max(1.0 - a, 0.0), 1.6) * smoothstep(0.18, 0.72, n * 0.75 + 0.3 * k), core = exp(-a * a * 26.0);
  float f = smoothstep(0.0, 0.16, u) * pow(1.0 - u, 1.5) * vN;
  vec3 c = mix(mix(uHead, uMid, smoothstep(0.05, 0.26, u)), uEnd, smoothstep(0.32, 0.9, u));
  float m = (body * 0.75 + core * 0.45) * f; gl_FragColor = vec4(c * m * uPow, m * 0.45); // covers a little, so the colour also reads on white cloud
}`;

const STRANDS = 3, SEG = 40, LEN = 24, HN = 64, HSTEP = 0.5; // ribbon metres, history of the flown path
const GN = 6, GT = 5; // ghosts, sprites per ghost
const SLOT = [[-1.75, 0.75, -0.7], [1.85, 1.25, -1.1], [-2.05, 1.85, -1.6], [2.15, 0.35, -0.3], [-1.25, 2.70, -2.2], [1.45, 2.45, -1.9]];
const GCOL = { rex: [1.5, 0.62, 0.35], spino: [1.35, 0.5, 0.75], raptor: [0.35, 1.35, 1.1], horn: [1.3, 0.95, 0.35], plate: [1.2, 0.75, 0.4], longneck: [0.45, 1.0, 1.5], flyer: [0.75, 0.75, 1.6], runner: [0.55, 1.4, 0.7] };
const GDEF = [0.45, 1.25, 1.35];

export function createCloud(ctx) {
  const U = ctx.U, group = new THREE.Group(), tilt = new THREE.Group(); group.name = 'flyCloud'; ctx.scene.add(group); group.add(tilt);
  const noise = skyNoise(), core = new THREE.Color();
  /* body. Draw order: after the islands' see-through water (flydeco.js, 4 to 5: it writes no depth, so it would paint over the cloud), before ghosts (5.4), halos and particles */
  const bU = Object.assign(atmosUniforms(ctx), { tF: { value: bakeField() }, tN: { value: noise }, uMVP: { value: new THREE.Matrix4() }, uModel: { value: new THREE.Matrix4() }, uCamL: { value: new THREE.Vector3() }, uSunL: { value: new THREE.Vector3(0, 1, 0) }, uCore: { value: core }, uFlow: { value: 0 }, uBody: { value: 1 }, uSteps: { value: 24 }, cHi: skyState.hi, cLo: skyState.lo });
  const box = new THREE.BoxGeometry(MAX[0] - MIN[0], MAX[1] - MIN[1], MAX[2] - MIN[2]); box.translate((MAX[0] + MIN[0]) / 2, (MAX[1] + MIN[1]) / 2, (MAX[2] + MIN[2]) / 2);
  const bMat = new THREE.ShaderMaterial({ name: 'RideCloud', glslVersion: THREE.GLSL3, uniforms: bU, vertexShader: BODY_V, fragmentShader: BODY_F, side: THREE.BackSide, transparent: true, depthWrite: false, toneMapped: false });
  const body = new THREE.Mesh(box, bMat); body.name = 'rideCloud'; body.renderOrder = 5.1; body.frustumCulled = false; tilt.add(body);
  const inv = new THREE.Matrix4(), L = new THREE.Vector3();
  body.onBeforeRender = (r, s, cam) => {
    const m = body.matrixWorld; inv.copy(m).invert(); bU.uModel.value.copy(m); bU.uCamL.value.setFromMatrixPosition(cam.matrixWorld).applyMatrix4(inv);
    bU.uMVP.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).multiply(m);
    L.copy(U.uSunDir.value); L.y = Math.max(L.y, 0.14); bU.uSunL.value.copy(L).transformDirection(inv); bMat.uniformsNeedUpdate = true;
  };
  const blend = { transparent: true, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
  /* sprites */
  const MAXS = 1 + PUFFS[3] + MOTES[3] + GN * GT, dA = new Float32Array(MAXS * 4), dB = new Float32Array(MAXS * 4), dC = new Float32Array(MAXS * 4);
  const sg = new THREE.InstancedBufferGeometry(), pl = new THREE.PlaneGeometry(1, 1); sg.index = pl.index; sg.setAttribute('position', pl.attributes.position);
  const at = [dA, dB, dC].map((d, i) => { const a = new THREE.InstancedBufferAttribute(d, 4).setUsage(THREE.DynamicDrawUsage); sg.setAttribute(['aA', 'aB', 'aC'][i], a); return a; });
  const sU = Object.assign(atmosUniforms(ctx), { tN: { value: noise }, cHi: skyState.hi, cLo: skyState.lo });
  const sprites = new THREE.Mesh(sg, new THREE.ShaderMaterial({ name: 'RideSprites', uniforms: sU, vertexShader: SPR_V, fragmentShader: SPR_F, ...blend })); sprites.frustumCulled = false; sprites.renderOrder = 5.3; sprites.name = 'rideSprites'; ctx.scene.add(sprites);
  /* ribbons */
  const RV = STRANDS * SEG * 2, rP = new Float32Array(RV * 3), rT = new Float32Array(RV * 3), rR = new Float32Array(RV * 4), rg = new THREE.BufferGeometry(), ix = [];
  for (let k = 0; k < STRANDS; k++) for (let i = 0; i < SEG; i++) { const v = (k * SEG + i) * 2; for (let q = 0; q < 2; q++) { rR[(v + q) * 4] = q * 2 - 1; rR[(v + q) * 4 + 3] = k; } if (i < SEG - 1) ix.push(v, v + 1, v + 2, v + 1, v + 3, v + 2); }
  const rAP = new THREE.BufferAttribute(rP, 3).setUsage(THREE.DynamicDrawUsage), rAT = new THREE.BufferAttribute(rT, 3).setUsage(THREE.DynamicDrawUsage), rAR = new THREE.BufferAttribute(rR, 4).setUsage(THREE.DynamicDrawUsage);
  rg.setAttribute('position', rAP); rg.setAttribute('aT', rAT); rg.setAttribute('aR', rAR); rg.setIndex(ix);
  const rU = { tN: { value: noise }, uFlow: { value: 0 }, uPow: { value: 1 }, uHead: { value: new THREE.Color() }, uMid: { value: new THREE.Color() }, uEnd: { value: new THREE.Color() } };
  const ribbon = new THREE.Mesh(rg, new THREE.ShaderMaterial({ name: 'RideRibbon', uniforms: rU, vertexShader: RIB_V, fragmentShader: RIB_F, side: THREE.DoubleSide, ...blend })); ribbon.frustumCulled = false; ribbon.renderOrder = 5.2; ribbon.name = 'rideRibbon'; ctx.scene.add(ribbon);

  /* state */
  const rnd = mulberry32(91), puff = [], mote = [];
  for (let i = 0; i < PUFFS[3]; i++) puff.push([(i * 0.618034) % 1, rnd() * 2 - 1, rnd(), 0.75 + 0.5 * rnd()]); // phase, side, seed, size
  for (let i = 0; i < MOTES[3]; i++) mote.push([(i * 0.7548777) % 1, rnd() * 2 - 1, rnd(), 0.6 + 0.8 * rnd()]);
  const ghosts = []; for (let i = 0; i < GN; i++) ghosts.push({ on: false, t: 0, x: 0, y: 0, z: 0, c: GDEF, seed: i * 1.7 }); let gN = 0;
  const hx = new Float32Array(HN), hy = new Float32Array(HN); let hs = 0, hn = 0, s = 0, fs = -1, t = 0, rt = 0, tier = 2, flow = 0, lean = 0, vx = 0, sq = 0, ry = 0, rvy = 0, lastY = 0, fresh = true, X = 0, Y = 16;
  const q = { x: 0, y: 0 };
  function path(b, o) { // where the cloud was b metres ago
    const f = (hs + b) / HSTEP, i = Math.min(HN - 2, Math.floor(f)), k = Math.min(1, f - i); let ax, ay; // sample 0 = now
    if (i === 0) { ax = X; ay = Y; const w = clamp(b / Math.max(hs + 1e-3, 1e-3), 0, 1), j = (hn + HN - 1) % HN; if (b < hs) { o.x = lerp(ax, hx[j], w); o.y = lerp(ay, hy[j], w); return o; } }
    const g = (b - hs) / HSTEP, i2 = clamp(Math.floor(g), 0, HN - 2), k2 = clamp(g - i2, 0, 1), j0 = (hn + HN - 1 - i2) % HN, j1 = (hn + HN * 2 - 2 - i2) % HN;
    o.x = lerp(hx[j0], hx[j1], k2); o.y = lerp(hy[j0], hy[j1], k2); return o;
  }
  let n = 0;
  function put(x, y, z, size, r, g, b, a, seed, squash, light, kind) { const o = n * 4; n++; dA[o] = x; dA[o + 1] = y; dA[o + 2] = z; dA[o + 3] = size; dB[o] = r; dB[o + 1] = g; dB[o + 2] = b; dB[o + 3] = a; dC[o] = seed; dC[o + 1] = squash; dC[o + 2] = light; dC[o + 3] = kind; }
  const gp = { x: 0, y: 0, z: 0 };
  function ghostAt(g, i, back, o) { // place of ghost g, `back` seconds ago
    const T = g.t - back, S = SLOT[i], w = g.seed, k = smooth(0, 1, clamp(T / 1.7, 0, 1)), dr = clamp((T - 1.7) / 18, 0, 1);
    const x = X + S[0] * (1 + 0.25 * dr) + 0.26 * Math.sin(T * 0.9 + w), y = Y + S[1] + 0.26 * Math.sin(T * 1.3 + w * 2) + 0.5 * dr, z = FLY_Z + S[2] + 0.6 * Math.sin(T * 0.6 + w * 3) + 1.4 * dr;
    const arc = Math.sin(Math.PI * k) * 5; o.x = lerp(g.x, x, k); o.y = lerp(g.y, y, k) + arc * (1 - k); o.z = lerp(g.z, z, k) + back * 4.5 * k; return o;
  }
  const HEAD_D = [2.3, 1.10, 0.30], HEAD_N = [0.55, 1.15, 1.6], MID_D = [0.12, 1.25, 1.20], END_D = [0.50, 0.25, 1.35], CORE_D = [1.30, 0.56, 0.14], CORE_N = [0.10, 0.34, 0.46];

  function update(dt) {
    const f = ctx.fly, rdt = ctx.rdt || dt, calm = ctx.reduced ? 0.35 : 1, sp = f?.speed ?? CRUISE; t += dt; rt += rdt;
    X = f?.x ?? 0; const y0 = f?.y ?? 16; let ds = sp * dt; if (f && Number.isFinite(f.s)) { if (fs >= 0) ds = clamp(f.s - fs, 0, 3); fs = f.s; }
    if (fresh) { lean = f?.lean ?? 0; lastY = y0; vx = 0; ry = rvy = 0; }
    lean += ((f?.lean ?? 0) - lean) * (1 - Math.exp(-14 * rdt)); vx += ((f?.vx ?? 0) - vx) * (1 - Math.exp(-6 * rdt));
    const steer = clamp(Math.abs(vx) / 12 + Math.abs(lean) * 0.8, 0, 1); sq += (steer - sq) * (1 - Math.exp(-7 * rdt));
    const bob = calm * (0.045 * Math.sin(t * 1.55) + 0.022 * Math.sin(t * 2.7 + 1)), climb = clamp((y0 - lastY) / Math.max(dt, 1e-3) * 0.02, -0.16, 0.16); lastY = y0; ry += (climb - ry) * (1 - Math.exp(-4 * rdt));
    Y = y0 + bob; if (f) f.bob = bob; // archer.js adds it to its feet
    group.position.set(X, Y, FLY_Z);
    tilt.rotation.order = 'ZYX'; tilt.rotation.set(ry + calm * 0.02 * Math.sin(t * 1.55 + 1.2), -lean * 0.35, -lean);
    const br = calm * 0.012 * Math.sin(t * 1.55 + 0.6); tilt.scale.set(SCX * (1 + 0.09 * sq + br), SCY * (1 - 0.13 * sq - br), SCX * (1 + 0.05 * sq));
    /* flown path */
    if (fresh) { fresh = false; hx.fill(X); hy.fill(Y); hs = 0; }
    s += ds; hs += ds; while (hs >= HSTEP) { hs -= HSTEP; hx[hn] = X; hy[hn] = Y; hn = (hn + 1) % HN; }
    flow = (flow + (ds * 0.05 + dt * 0.10)) % 5.2631579; bU.uFlow.value = flow; rU.uFlow.value = s % 4000;
    /* light */
    const N = U.uNight.value, D = U.uDusk.value, go = clamp(sp / CRUISE, 0, 1.4), pulse = 1 + 0.10 * calm * Math.sin(t * 1.9);
    core.setRGB(lerp(CORE_D[0], CORE_N[0], N), lerp(CORE_D[1], CORE_N[1], N), lerp(CORE_D[2], CORE_N[2], N)).multiplyScalar(pulse * (1 - 0.35 * D));
    rU.uHead.value.setRGB(lerp(HEAD_D[0], HEAD_N[0], N), lerp(HEAD_D[1], HEAD_N[1], N), lerp(HEAD_D[2], HEAD_N[2], N)); rU.uMid.value.fromArray(MID_D); rU.uEnd.value.fromArray(END_D); rU.uPow.value = (0.95 - 0.35 * N) * (0.35 + 0.65 * go);
    /* ribbons */
    for (let k = 0; k < STRANDS; k++) { const side = k - 1; for (let i = 0; i < SEG; i++) { const u = i / (SEG - 1), b = Math.pow(u, 1.35) * LEN, w = (k * SEG + i) * 2;
      path(Math.max(0, b), q); const tw = (s - b) * 0.42 + k * 2.1, am = smooth(0, 6, b), off = side * lerp(0.66, 1.25, am);
      const c = Math.cos(lean * (1 - am)), sn = Math.sin(lean * (1 - am)), lx = off, ly = -0.44 + (k === 1 ? 0.02 : 0.08) * am;
      const x = q.x + lx * c + ly * sn + 0.20 * am * Math.sin(tw), y = q.y - lx * sn + ly * c + 0.14 * am * Math.cos(tw * 0.8), z = FLY_Z + (k === 1 ? 1.5 : 0.75) + b, hw = (k === 1 ? 0.34 : 0.27) + 0.40 * smooth(0, 0.8, u);
      for (let e = 0; e < 2; e++) { const v = w + e; rP[v * 3] = x; rP[v * 3 + 1] = y; rP[v * 3 + 2] = z; rR[v * 4 + 1] = u; rR[v * 4 + 2] = hw; } }
      for (let i = 0; i < SEG; i++) { const a = (k * SEG + Math.max(0, i - 1)) * 6, b = (k * SEG + Math.min(SEG - 1, i + 1)) * 6, w = (k * SEG + i) * 6; let tx = rP[b] - rP[a], ty = rP[b + 1] - rP[a + 1], tz = rP[b + 2] - rP[a + 2]; const l = 1 / (Math.hypot(tx, ty, tz) + 1e-6); tx *= l; ty *= l; tz *= l; for (let e = 0; e < 6; e += 3) { rT[w + e] = tx; rT[w + e + 1] = ty; rT[w + e + 2] = tz; } } }
    rAP.needsUpdate = rAT.needsUpdate = rAR.needsUpdate = true;
    /* sprites */
    n = 0; const cr = core.r, cg = core.g, cb = core.b;
    put(X, Y - 0.50, FLY_Z - 0.6, 3.0, cr, cg, cb, (0.42 + 0.16 * N) * pulse, 0, 0.60, 0.8, 0);
    const np = PUFFS[tier]; for (let i = 0; i < np; i++) { const p = puff[i], ph = (s / 13 + t * 0.05 + p[0]) % 1, b = 11 * ph * (0.35 + 0.65 * ph); path(b, q);
      put(q.x + p[1] * (0.45 + 0.9 * ph), q.y - 0.62 - 0.25 * p[2] + 0.12 * Math.sin(ph * 5 + p[2] * 6), FLY_Z + 1.2 + b, (0.34 + 0.62 * ph) * p[3], cr * 0.30, cg * 0.30, cb * 0.30, 0.62 * smooth(0, 0.12, ph) * (1 - smooth(0.35, 1, ph)), p[2], 0.72, 0, 1); }
    const nm = MOTES[tier]; for (let i = 0; i < nm; i++) { const p = mote[i], ph = (s / 21 + t * 0.03 + p[0]) % 1, b = 20 * ph; path(b, q); const a = p[2] * TAU + ph * 5, r = 0.75 + 0.9 * ph;
      put(q.x + Math.cos(a) * r * 1.3, q.y - 0.35 + Math.sin(a) * r * 0.55, FLY_Z + 0.2 + b, 0.05 * p[3], 1.9 - 1.2 * ph - 0.9 * N, 1.5, 0.7 + 0.9 * ph + 0.5 * N, 0.95 * smooth(0, 0.08, ph) * (1 - ph) * (0.6 + 0.4 * Math.sin(rt * 9 * p[3] + i)), 0, 1, 1, 0); }
    /* ghosts of this flight */
    const show = ctx.tw?.('flyTrail') ?? 1;
    for (let i = 0; i < GN; i++) { const g = ghosts[i]; if (!g.on) continue; g.t += rdt * (0.35 + 0.65 * (ctx.timeScaleNow ?? 1)); if (g.t > 20.5) { g.on = false; continue; } if (!(show > 0)) continue;
      const a = smooth(0, 0.3, g.t) * (1 - smooth(16.5, 20.5, g.t)) * (0.85 + 0.15 * Math.sin(g.t * 3.1 + g.seed)), c = g.c;
      for (let k = 0; k < GT; k++) { ghostAt(g, i, k * 0.085, gp); const w = 1 - k / GT; put(gp.x, gp.y, gp.z, (k ? 0.30 : 0.34) * (0.35 + 0.65 * w), c[0], c[1], c[2], a * (k ? 0.42 * w : 0.95), 0, 1, 1, 0); } }
    sg.instanceCount = n; for (const a of at) { a.clearUpdateRanges(); a.addUpdateRange(0, n * 4); a.needsUpdate = true; }
  }
  function addGhost(d) { const g = ghosts[gN]; gN = (gN + 1) % GN; g.on = true; g.t = 0; const p = d?.pos; g.x = p ? p.x : X; g.y = p ? p.y : Y + 2; g.z = p ? p.z : FLY_Z - 40; g.c = GCOL[d?.kind] || GDEF; }
  function setTier(k) { tier = clamp(k | 0, 0, 3); bU.uSteps.value = STEPS[tier]; }
  function reset() { fresh = true; fs = -1; gN = 0; for (const g of ghosts) g.on = false; }
  function setVisible(b) { group.visible = sprites.visible = ribbon.visible = !!b; }
  setTier(ctx.tier ?? 2); update(0); fresh = true;
  return { update, setTier, group, addGhost, reset, setVisible,
    dispose() { ctx.scene.remove(group, sprites, ribbon); box.dispose(); sg.dispose(); rg.dispose(); bMat.dispose(); sprites.material.dispose(); ribbon.material.dispose(); if (field) { field.dispose(); field = null; } } };
}

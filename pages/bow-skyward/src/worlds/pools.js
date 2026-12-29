// POOLS (owner: POOLS). River, lava lake and frozen mirror of the three big lands. Same api as water.js.
// One draw call per kind in play: river (sheet + rim falls), lava (crust + wall glow + flares), ice. Tier 3 adds a dino-only mirror under the ice.
import * as THREE from '../../vendor/three.module.js';
import { ATMOS_GLSL, atmosUniforms } from '../atmos.js';
import { POOLS, ARCHES, LANDS, CLOUD_Y, TAU, clamp, lerp, smooth, mulberry32, groundY, edgeT, poolAt, ribbonQ } from '../layout.js';

const REFL_LAYER = 7;      // same private layer as water.js (never both built)
const HITS = 4;            // splashes, flares, star cracks alive at once
const FAR_DOWN = -1000;

// ---------------------------------------------------------------- tiling texture: RG slope, B soft noise, A distance to the nearest cell seam
function makeNoiseTex() {
  const N = 256, rnd = mulberry32(0x900115), H = new Float32Array(N * N), E = new Float32Array(N * N);
  let amp = 0.5;
  for (let f = 4; f <= 64; f *= 2, amp *= 0.56) {
    const g = new Float32Array(f * f); for (let i = 0; i < g.length; i++) g[i] = rnd() * 2 - 1;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const u = x / N * f, v = y / N * f, xi = u | 0, yi = v | 0, a = u - xi, b = v - yi, s = a * a * (3 - 2 * a), t = b * b * (3 - 2 * b), x1 = (xi + 1) % f, y1 = (yi + 1) % f;
      H[y * N + x] += amp * lerp(lerp(g[yi * f + xi], g[yi * f + x1], s), lerp(g[y1 * f + xi], g[y1 * f + x1], s), t);
    }
  }
  const C = 9, px = [], py = []; for (let i = 0; i < C * C; i++) { px.push(rnd()); py.push(rnd()); }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = x / N * C + H[y * N + x] * 0.35, v = y / N * C + H[y * N + ((x + 90) % N)] * 0.35, xi = Math.floor(u), yi = Math.floor(v); let d1 = 9, d2 = 9;
    for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) {
      const k = ((yi + j + C) % C) * C + ((xi + i + C) % C), dx = xi + i + 0.1 + 0.8 * px[k] - u, dy = yi + j + 0.1 + 0.8 * py[k] - v, d = Math.sqrt(dx * dx + dy * dy);
      if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
    }
    E[y * N + x] = d2 - d1;
  }
  let lo = 9, hi = -9; for (const h of H) { if (h < lo) lo = h; if (h > hi) hi = h; }
  const D = new Uint8Array(N * N * 4), b8 = (v) => clamp(Math.round(v * 255), 0, 255);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x, dx = H[y * N + ((x + 1) % N)] - H[y * N + ((x + N - 1) % N)], dy = H[((y + 1) % N) * N + x] - H[((y + N - 1) % N) * N + x];
    D[i * 4] = b8(0.5 + dx * 3.2); D[i * 4 + 1] = b8(0.5 + dy * 3.2); D[i * 4 + 2] = b8((H[i] - lo) / (hi - lo)); D[i * 4 + 3] = b8(E[i]);
  }
  const t = new THREE.DataTexture(D, N, N, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}
// The ridge line round a frozen lake (ground and arches). R = slope seen from the middle, 0..1.5, times the radius skR.
function makeSkylineTex(p, skR) {
  const N = 256, D = new Uint8Array(N * 4);
  for (let i = 0; i < N; i++) {
    const a = i / N * TAU, c = Math.cos(a), s = Math.sin(a); let m = 0;
    for (let r = p.r * 0.95; r < p.r + 150; r += 2) { const g = groundY(p.x + c * r, p.z + s * r); if (g !== null) m = Math.max(m, (g - p.y) / r); }
    for (const A of ARCHES) for (const b of A) { const dx = b[0] - p.x, dz = b[2] - p.z, r = Math.hypot(dx, dz), off = Math.abs(dx * s - dz * c); if (dx * c + dz * s > p.r && off < b[3]) m = Math.max(m, (b[1] + b[3] * 0.7 - p.y) / r); }
    D[i * 4] = clamp(Math.round(m / 1.5 * 255), 0, 255); D[i * 4 + 3] = 255;
  }
  const t = new THREE.DataTexture(D, N, 1, THREE.RGBAFormat); t.wrapS = THREE.RepeatWrapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}

// ---------------------------------------------------------------- shared GLSL
const DECL = [['float', 'uTime'], ['vec3', 'uWind'], ['float', 'uGust'], ['vec3', 'uSunDir'], ['vec3', 'uSunCol'], ['vec3', 'uSkyTop'], ['vec3', 'uSkyHor'], ['vec3', 'uSkyGlow'], ['float', 'uNight'], ['float', 'uDusk']];
const missing = (src) => DECL.filter(([, n]) => !new RegExp('uniform[^;]*\\b' + n + '\\b').test(src)).map(([t, n]) => `uniform ${t} ${n};`).join('\n');
const vHead = `precision highp float;
${missing('')}
attribute vec4 aD; attribute vec4 aF; varying vec4 vD; varying vec4 vF; varying vec3 vP;
uniform vec4 uHit4[${HITS}]; uniform float uHitY[${HITS}];
`;
const fHead = `precision highp float;
${ATMOS_GLSL}
${missing(ATMOS_GLSL)}
uniform sampler2D uNoise; uniform vec4 uHit4[${HITS}]; uniform float uQ;
varying vec4 vD; varying vec4 vF; varying vec3 vP;
vec3 wAmb(){ return mix(uSkyHor, uSkyTop, 0.45); }
vec3 wSky(vec3 r){
  float h = clamp(r.y, 0.0, 1.0), s = max(dot(r, uSunDir), 0.0);
  vec3 c = mix(uSkyHor, uSkyTop, pow(h, 0.6));
  float away = 0.5 - 0.5 * dot(r.xz, uSunDir.xz) / max(length(r.xz) * length(uSunDir.xz), 0.001);
  c = mix(c, uSkyTop * 1.5 + uSkyHor * 0.12, 0.6 * away * away);
  return mix(c, uSkyGlow, clamp(0.55 * pow(s, 5.0) + 0.45 * pow(s, 40.0), 0.0, 1.0) * (1.0 - 0.6 * uNight));
}
vec4 wOut(vec3 premul, float a, vec3 p){ // fog on a premultiplied colour
  a = clamp(a, 0.0, 1.0);
  vec3 c = applyAtmos(premul / max(a, 0.02), p, cameraPosition) * max(a, 0.02) * step(0.0005, a);
  return vec4(min(max(c, 0.0), 24.0), a);
}
vec4 wAdd(vec3 light, vec3 p){ return vec4(max(light, 0.0) * atmosFade(p, cameraPosition), 0.0); } // alpha 0 = pure light
float h21(vec2 p){ vec3 q = fract(p.xyx * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
`;

// ---------------------------------------------------------------- river. surface aD: depth, across (1 = bank), along m, 0 ; aF: flow x z, wall slope left, right
//                                                                  fall aD: across m, fall time s, life, 1 ; mist aD: corner x y, phase, 2
const WAVE = 0.022;
const waveY = (x, z, t) => WAVE * (Math.sin(1.7 * x + 1.1 * z + 3.1 * t) * 0.6 + Math.sin(-1.2 * x + 2.3 * z + 4.3 * t + 1.3) * 0.4);
// a splash column: 4 quads that stand up where something hit (river spray, lava flare)
const HIT_V = `
    int i = int(aF.z + 0.5); vec4 h = uHit4[i]; float age = uTime - h.z;
    float on = step(0.0, age) * step(age, 1.2) * step(0.01, h.w);
    vec3 cr = normalize(vec3(viewMatrix[0][0], 0.0, viewMatrix[2][0]) + 1e-5);
    float grow = smoothstep(0.0, 0.22, age) * (1.0 - 0.6 * smoothstep(0.35, 1.2, age));
    p = vec3(h.x, uHitY[i], h.y) + (cr * aF.x * (0.7 + age * 0.9) + vec3(0.0, aF.y * 2.4 * grow, 0.0)) * h.w * on;
    vD = vec4(aF.x * 2.0, aF.y, age, aD.w);`;
const RIVER_V = vHead + `
void main(){
  vec3 p = position; float t = uTime; vD = aD; vF = aF;
  if (aD.w < 0.5) p.y += ${WAVE.toFixed(3)} * (sin(1.7*p.x+1.1*p.z+3.1*t)*0.6 + sin(-1.2*p.x+2.3*p.z+4.3*t+1.3)*0.4) * clamp(aD.x * 2.0, 0.0, 1.0);
  else if (aD.w < 1.5) { float s = max(aD.y, 0.0); p.xz += uWind.xz * 0.03 * s * s; p.xz += vec2(-aF.y, aF.x) * sin(t * 1.4 - s * 2.6 + aD.x * 1.7 + aF.w) * 0.12 * s; }
  else if (aD.w < 2.5) { // foam cloud where the fall meets the cloud sea
    float ph = fract(t / 7.0 + aD.z), sz = aF.w * (0.5 + 0.8 * ph);
    p += vec3(uWind.x, 0.0, uWind.z) * ph * 2.0 + vec3(0.0, ph * 7.0, 0.0);
    vec4 mv = viewMatrix * vec4(p, 1.0); mv.xy += aD.xy * sz; vP = p; vD = vec4(aD.xy * 2.0, ph, 2.0); gl_Position = projectionMatrix * mv; return;
  } else {${HIT_V}
  }
  vP = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;
const RIVER_F = fHead + `
vec2 sl(vec4 t){ return t.rg * 2.0 - 1.0; }
void main(){
  vec3 toC = cameraPosition - vP; float dist = length(toC); vec3 V = toC / dist, amb = wAmb();
  float up = smoothstep(-0.02, 0.08, uSunDir.y), night = uNight;
  vec3 foamC = vec3(0.90, 0.93, 0.92) * (amb * 0.8 + uSunCol * (0.08 + 0.22 * max(uSunDir.y, 0.0)));
  if (vD.w > 2.5) { // spray of an arrow
    float x = vD.x, y = vD.y, age = vD.z;
    float n = texture2D(uNoise, vec2(x * 0.35, y * 0.3 - age * 0.9)).b;
    float a = smoothstep(1.0, 0.2, abs(x) * (1.6 - y * 0.5) + y * y * 0.7 + (n - 0.5) * 1.6) * (1.0 - smoothstep(0.4, 1.2, age));
    gl_FragColor = wOut(foamC * a, a, vP); return;
  }
  if (vD.w > 1.5) {
    float r = dot(vD.xy, vD.xy); if (r > 1.0) discard;
    float n = texture2D(uNoise, vD.xy * 0.2 + vP.xz * 0.01 - vec2(0.0, uTime * 0.02)).b;
    float a = clamp((1.0 - r) * 1.3 - n, 0.0, 1.0) * sin(3.14159 * vD.z) * 0.75;
    gl_FragColor = wOut(foamC * a, a, vP); return;
  }
  if (vD.w > 0.5) { // the fall
    float X = vD.x, tau = vD.y, life = vD.z, u = vF.z, s = tau - uTime * 0.95;
    float big = texture2D(uNoise, vec2(X * 0.13 + vF.w, s * 0.30)).b, fine = texture2D(uNoise, vec2(X * 0.55 + vF.w * 2.0, s * 0.13)).b;
    float d = clamp(((big * 0.55 + fine * 0.45) - 0.5) * 2.6 + 0.55, 0.0, 1.0);
    float e = abs(u) * 2.0 + (fine - 0.5) * 0.7 + (big - 0.5) * 0.4;
    float a = (1.0 - smoothstep(0.55, 1.05, e)) * smoothstep(mix(-0.2, 0.45, life), mix(0.45, 0.85, life), d) * (1.0 - smoothstep(0.75, 1.0, life));
    a = max(a, (1.0 - smoothstep(0.7, 1.0, abs(u) * 2.0)) * (1.0 - smoothstep(0.0, 0.5, tau)) * 0.85) * smoothstep(-0.5, -0.2, tau);
    float fw = max(dot(-V, uSunDir), 0.0);
    vec3 col = mix(vec3(0.30, 0.62, 0.66), vec3(1.0), smoothstep(0.1, 0.8, d)) * (amb * (0.4 + 0.6 * d) + uSunCol * up * (0.05 + 0.15 * d * d));
    col += uSunCol * up * 0.45 * pow(fw, 8.0) * (1.0 - 0.5 * d);
    gl_FragColor = wOut(col * a, a, vP); return;
  }
  float depth = vD.x, q = vD.y, aq = abs(q), s = vD.z;
  if (depth < -0.25 || aq > 1.34) discard;
  vec2 dir = normalize(vF.xy), nr = vec2(-dir.y, dir.x), p = vP.xz;
  float wide = max(-vD.w, 0.5); vec2 rc = vec2(q * wide, s); // ribbon metres: across, along
  float speed = 2.6 - 1.1 * aq * aq;
  float a0 = fract(uTime * 0.6), a1 = fract(uTime * 0.6 + 0.5), mixP = abs(a0 * 2.0 - 1.0);
  float f0 = speed * (a0 - 0.5) / 0.6, f1 = speed * (a1 - 0.5) / 0.6;
  // long flow lines: noise stretched along the ribbon, two phases so it never smears
  vec4 s0 = texture2D(uNoise, vec2(rc.x * 0.16, (rc.y - f0) * 0.035));
  vec4 s1 = texture2D(uNoise, vec2(rc.x * 0.16, (rc.y - f1) * 0.035) + 0.43);
  vec4 fl = mix(s0, s1, mixP);
  vec4 r0 = texture2D(uNoise, p * 0.16 - dir * (uTime * 0.34)), r1 = texture2D(uNoise, p.yx * 0.11 - dir.yx * (uTime * 0.22) + 0.3);
  vec2 g = (sl(fl) * vec2(1.0, 0.35)).x * nr + (sl(fl) * vec2(1.0, 0.35)).y * dir;
  g = g * 0.10 + (sl(r0) + sl(r1).yx) * (0.055 + 0.03 * uGust);
  // ripple rings of arrows
  float ring = 0.0;
  for (int i = 0; i < ${HITS}; i++) {
    vec4 h = uHit4[i]; float age = uTime - h.z; vec2 d = p - h.xy - dir * age * 0.9; float l = length(d) + 0.001;
    if (h.w < 0.01 || age < 0.0 || age > 4.0 || l > age * 2.0 + 2.0) continue;
    float qq = l - age * 2.0, e = exp(-qq * qq * 1.4) * exp(-age * 0.9) * h.w;
    g += d / l * cos(qq * 6.0) * e * 0.5; ring += e * max(0.0, sin(qq * 6.0 + 0.8));
  }
  // stones: some cells of 4.6 m hold a boulder: a wet dome, a foam collar piled up on its upstream side and a V wake
  float stone = 0.0, wake = 0.0; vec2 sn = vec2(0.0); float sh0 = 0.0;
  for (int j = -1; j <= 0; j++) {
    float c = floor(s / 4.6) + float(j), h = h21(vec2(c, 7.0));
    if (h < 0.5) continue;
    vec2 sc = vec2((h21(vec2(c, 13.0)) - 0.5) * 1.4, (c + 0.3 + 0.4 * h21(vec2(c, 29.0))) * 4.6);
    vec2 d = vec2((q - sc.x) * wide, s - sc.y); float R = 0.25 + 0.45 * fract(h * 7.3), l = length(d * vec2(1.0, 0.8)) + (r0.b - 0.5) * 0.55 * R + (fl.b - 0.5) * 0.3 * R;
    float inS = 1.0 - smoothstep(R * 0.85, R, l);
    if (inS > stone) { stone = inS; sn = d / R; sh0 = sqrt(max(0.0, 1.0 - min(1.0, l * l / (R * R)))); }
    wake = max(wake, (1.0 - smoothstep(R, R * (1.5 + 0.7 * smoothstep(0.4, -0.8, d.y / R)), l)) * (0.55 + 0.45 * smoothstep(0.4, -0.5, d.y / R)));
    float tail = d.y / (R * 9.0);
    if (tail > 0.0 && tail < 1.0) wake = max(wake, (1.0 - smoothstep(R * 0.1, R * (0.55 + tail), abs(abs(d.x) - R * 0.65 * (1.0 + 1.6 * tail)))) * (1.0 - tail) * 0.85);
  }
  vec3 N = normalize(vec3(-g.x, 1.0, -g.y));
  float nv = max(dot(N, V), 0.02), F = 0.025 + 0.975 * pow(1.0 - nv, 5.0);
  F = min(F * 0.7, 0.62);
  // mirrored world: the sky between two red walls
  vec3 R = reflect(-V, N); R.y = abs(R.y) + 0.02; R = normalize(R);
  float across = dot(R.xz, nr), slope = across > 0.0 ? vF.w : vF.z, el = R.y / max(abs(across), 0.16);
  float wall = smoothstep(slope + 0.18, slope - 0.12, el + (r1.b - 0.5) * 0.35 + (fl.b - 0.5) * 0.25) * step(0.12, slope);
  vec3 rock = vec3(0.34, 0.085, 0.03) * (amb * 0.55 + uSunCol * 0.10) * (0.65 + 0.7 * texture2D(uNoise, vec2(s * 0.02, el * 0.35 + g.x)).b);
  vec3 refl = mix(wSky(R), rock, wall);
  // body: turquoise in the middle, rust over the shallows
  float dd = max(depth, 0.0), deep = smoothstep(0.03, 0.75, dd) * (1.0 - smoothstep(0.55, 1.05, aq) * 0.7);
  float lit = 0.35 + 0.65 * max(uSunDir.y, 0.0);
  vec3 light = amb * 1.2 + uSunCol * 0.26 * lit;
  light = mix(light, vec3(dot(light, vec3(0.3, 0.55, 0.15))), 0.7); // clear water keeps its own colour under a warm dawn
  vec3 body = mix(vec3(0.42, 0.10, 0.018), vec3(0.002, 0.34, 0.33), deep);
  body = mix(body, vec3(0.001, 0.13, 0.19), smoothstep(0.55, 0.95, fl.b + (1.0 - aq) * 0.25) * deep * 0.75); // darker tongues of deep water
  body *= light * (0.85 + 0.35 * fl.b);
  float bed = smoothstep(0.3, 0.75, texture2D(uNoise, (p + g * 1.6) * 0.13).b); // stones of the bed seen through
  body *= mix(1.0, 0.65 + 0.5 * bed, 1.0 - deep);
  float a = mix(0.55, 0.95, deep); a = 1.0 - (1.0 - a) * (1.0 - F);
  float body_a = mix(0.55, 0.95, deep);
  vec3 col = body * body_a * (1.0 - F) + refl * F;
  // flow lines of pale light and torn foam riding the current
  float line = smoothstep(0.60, 0.80, fl.b) * smoothstep(0.35, 0.65, r1.b);
  col += (amb * 0.25 + uSunCol * 0.035) * vec3(0.7, 1.0, 0.95) * line * (1.0 - aq * 0.5);
  // sun glitter
  vec3 H = normalize(V + uSunDir); vec2 gs = g + (sl(r0) - sl(r1)) * 0.14;
  float nh = max(dot(normalize(vec3(-gs.x, 1.0, -gs.y)), H), 0.0);
  col += uSunCol * up * (pow(nh, 700.0) * 5.0 + pow(nh, 60.0) * 0.08) * (0.25 + F * 2.0);
  col += uSunCol * up * step(0.985, r0.b * 0.45 + r1.b * 0.45 + fl.b * 0.18) * 0.5;
  // foam: banks, stones, streaks
  float lace = smoothstep(0.0, 0.35, 0.35 - mix(s0.a, s1.a, mixP)) * 0.6 + (r0.b - 0.5) * 0.8;
  float bankF = smoothstep(0.38, 0.0, depth + (fl.b - 0.5) * 0.9 + (r0.b - 0.5) * 0.5) + smoothstep(0.95, 1.12, aq + (r0.b - 0.5) * 0.45);
  float foam = clamp(bankF, 0.0, 1.0) * smoothstep(0.25, 0.75, 0.3 + lace + (fl.b - 0.5) * 1.2);
  foam = max(foam, wake * smoothstep(0.2, 0.65, r0.b + 0.3 * lace));
  foam += smoothstep(0.74, 0.9, fl.b + (r1.b - 0.5) * 0.3) * 0.35;
  foam = clamp(foam + ring * 0.6, 0.0, 1.0);
  col = mix(col, foamC * (0.6 + 0.7 * r1.b), foam * 0.9); a = mix(a, 1.0, foam * 0.9);
  vec3 Ns = normalize(vec3(sn.x * nr.x + sn.y * dir.x, sh0 * 1.1 + 0.15, sn.x * nr.y + sn.y * dir.y));
  vec3 sc = vec3(0.24, 0.095, 0.05) * (0.55 + 0.9 * r0.b) * (amb * 0.9 + uSunCol * 0.34 * max(dot(Ns, uSunDir), 0.0)) * (0.35 + 0.65 * smoothstep(0.0, 0.55, sh0));
  col = mix(col, sc, stone); a = mix(a, 1.0, stone);
  col += vec3(0.02, 0.55, 0.6) * (ring + foam * 0.04) * night * 0.3;
  float sh = smoothstep(-0.14, 0.10, depth) * (1.0 - smoothstep(1.12, 1.32, aq));
  gl_FragColor = wOut(col * sh, a * sh, vP);
}`;

// ---------------------------------------------------------------- lava. aD: depth | light on the ground, radius share, -, kind (0 lake 1 wall glow 2 heat curtain 3 flare)
const LAVA_V = vHead + `
void main(){
  vec3 p = position; vD = aD; vF = aF;
  if (aD.w > 2.5) {${HIT_V}
  } else if (aD.w < 0.5) p.y += 0.05 * sin(p.x * 0.35 + uTime * 0.8) * sin(p.z * 0.4 - uTime * 0.6) * clamp(aD.x * 2.0, 0.0, 1.0);
  vP = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;
const LAVA_F = fHead + `
vec3 heat(float h){ h = clamp(h, 0.0, 1.3); return mix(mix(vec3(0.22, 0.006, 0.001), vec3(1.7, 0.22, 0.008), smoothstep(0.0, 0.55, h)), vec3(4.2, 1.7, 0.22), smoothstep(0.55, 1.15, h)); }
void main(){
  float boost = 1.0 + 0.45 * uNight, T = uTime; vec2 p = vP.xz;
  if (vD.w > 2.5) {
    float x = vD.x, y = vD.y, age = vD.z;
    float n = texture2D(uNoise, vec2(x * 0.3, y * 0.35 - age * 0.8)).b;
    float a = smoothstep(1.1, 0.1, abs(x) * (1.3 + y) + y * y * 0.6 + (n - 0.5) * 2.2) * (1.0 - smoothstep(0.35, 1.2, age));
    gl_FragColor = wAdd(heat(0.4 + a * 0.8) * a * 1.4, vP); return;
  }
  if (vD.w > 1.5) { // heat shimmer standing on the shore
    float n = texture2D(uNoise, vec2(vF.x * 0.035, vD.x * 0.45 - T * 0.05)).b;
    float a = pow(1.0 - vD.x, 2.2) * smoothstep(0.1, 0.85, n + 0.15);
    gl_FragColor = wAdd(vec3(1.0, 0.24, 0.02) * a * (0.16 + 0.28 * uNight), vP); return;
  }
  if (vD.w > 0.5) { // light thrown on the walls
    float n = texture2D(uNoise, p * 0.02 + vec2(T * 0.008, -T * 0.006)).b;
    float flick = 0.8 + 0.3 * n + 0.08 * sin(T * 2.3 + p.x * 0.2) * sin(T * 1.7 + p.y * 0.0 + p.x * 0.11);
    gl_FragColor = wAdd(vec3(1.0, 0.20, 0.018) * vD.x * vD.x * flick * (0.34 + 0.42 * uNight), vP); return;
  }
  float depth = vD.x, rr = vD.y;
  if (depth < -0.3) discard;
  vec3 toC = cameraPosition - vP; float dist = length(toC); vec3 V = toC / dist;
  vec2 warp = (texture2D(uNoise, p * 0.016 + vec2(T * 0.0023, T * 0.0017)).rg - 0.5) * 7.0;
  vec2 drift = vec2(0.30, 0.11) * T;
  vec4 n0 = texture2D(uNoise, p * 0.011 + vec2(-T * 0.003, T * 0.002));
  vec4 c0 = texture2D(uNoise, (p + warp - drift) * 0.021);
  vec4 c1 = texture2D(uNoise, (p.yx + warp * 0.6 + drift.yx * 0.7) * 0.057 + 0.37);
  float e0 = c0.a + (c1.b - 0.5) * 0.14, e1 = c1.a;
  float shore = smoothstep(1.5, 0.05, depth + (c1.b - 0.5) * 1.2);
  float molten = smoothstep(0.68, 0.90, n0.b + 0.22 * shore); // open melt between the rafts
  float pulse = 0.78 + 0.22 * sin(T * 1.25 + n0.b * 17.0 + c0.b * 5.0);
  float w = 0.09 + 0.20 * molten;
  float seam = 1.0 - smoothstep(w * 0.25, w, e0);
  float fine = (1.0 - smoothstep(0.015, 0.075, e1)) * smoothstep(0.35, 0.65, c0.b);
  // crust: dark rock skin with its own little relief, warm near every seam
  vec3 N = normalize(vec3(-(c1.r - 0.5) * 1.6, 1.0, -(c1.g - 0.5) * 1.6));
  vec3 rock = vec3(0.032, 0.017, 0.015) * (0.5 + 1.1 * c1.b) * (wAmb() * 1.3 + uSunCol * 0.45 * max(dot(N, uSunDir), 0.0));
  rock += vec3(0.20, 0.020, 0.003) * (exp(-e0 * 7.0) * 0.9 + 0.06 * smoothstep(0.45, 0.8, c1.b)) * pulse * boost;
  float gl = pow(max(dot(N, normalize(V + uSunDir)), 0.0), 24.0); rock += uSunCol * gl * 0.015;
  vec3 col = mix(rock, heat(0.42 + 0.62 * (1.0 - smoothstep(0.0, w, e0)) + 0.12 * (c1.b - 0.5)) * pulse * boost, seam);
  col = mix(col, heat(0.55) * boost, fine * (1.0 - seam) * 0.75);
  // open melt: slow folds of hotter and cooler stuff
  float fold = texture2D(uNoise, (p + warp * 2.2 + drift * 0.5) * 0.043).b;
  vec3 melt = heat(0.34 + (fold - 0.5) * 1.6 + 0.2 * shore) * boost * pulse;
  melt = mix(melt, rock, smoothstep(0.30, 0.55, c1.b) * smoothstep(0.62, 0.4, fold) * 0.8 * (1.0 - shore)); // small floes
  col = mix(col, melt, molten * smoothstep(0.0, 0.25, 0.3 - e0 * 0.35 + molten * 0.5));
  // hot rim where the melt licks the rock
  col = mix(col, heat(0.66 + 0.5 * (c1.b - 0.5) + 0.12 * sin(T * 1.7 + c0.b * 20.0)) * boost, smoothstep(0.35, 0.95, shore));
  // bubbles: one per 6.5 m cell, swell, burst, leave a ring
  if (uQ > 0.5) {
    vec2 cell = floor(p / 6.5); float h = h21(cell);
    if (h > 0.45) {
      float per = 3.0 + 4.0 * fract(h * 13.7), ph = fract(T / per + h * 31.0);
      vec2 c = (cell + 0.3 + 0.4 * vec2(h21(cell + 3.1), h21(cell + 9.7))) * 6.5;
      float l = length(p - c), R = 0.35 + 0.8 * fract(h * 5.3);
      if (ph < 0.72) { float r = R * sqrt(ph / 0.72), k = l / max(r, 0.01);
        col = mix(col, heat(0.18 + 0.85 * k * k * k) * boost, (1.0 - smoothstep(0.92, 1.05, k)) * smoothstep(0.0, 0.1, ph)); }
      else { float k = (ph - 0.72) / 0.28, qq = l - R * (1.0 + k * 1.2);
        col += heat(0.9) * exp(-qq * qq * 14.0) * (1.0 - k) * boost * 0.8;
        col = mix(col, heat(1.1) * boost, (1.0 - smoothstep(0.3, 1.0, l / R)) * (1.0 - k) * (1.0 - k)); }
    }
  }
  // arrows flare it up
  for (int i = 0; i < ${HITS}; i++) {
    vec4 h = uHit4[i]; float age = T - h.z; if (h.w < 0.01 || age < 0.0 || age > 3.0) continue;
    float l = length(p - h.xy), qq = l - age * 2.2;
    col += heat(1.1) * (exp(-l * l / (0.6 + age * 2.0)) * exp(-age * 1.8) * 1.3 + exp(-qq * qq * 2.5) * exp(-age * 1.2) * 0.6) * h.w;
  }
  col *= 1.0 - 0.12 * smoothstep(40.0, 120.0, dist);
  float a = smoothstep(-0.28, -0.02, depth);
  gl_FragColor = wOut(col * a, a, vP);
}`;

// ---------------------------------------------------------------- ice. aD: ground above the ice (negative = shore), radius share
const ICE_V = vHead + `
uniform mat4 uReflM; varying vec4 vR;
void main(){ vD = aD; vF = aF; vP = position; vR = uReflM * vec4(position, 1.0); gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }`;
const ICE_F = fHead + `
uniform sampler2D uSky, uRefl; uniform float uReflOn; uniform vec4 uLake; varying vec4 vR; // uLake: x, z, ridge radius, radius
vec3 aur(vec3 d){ // the curtains of sky.js, seen in the ice
  vec3 col = vec3(0.0); float n = uQ > 1.5 ? 5.0 : uQ > 0.5 ? 3.0 : 2.0;
  for (float i = 0.0; i < 5.0; i++){
    if (i >= n) break;
    float k = (i + 0.5) / n; vec2 p = d.xz * (1.0 + 0.85 * k) / (d.y + 0.16);
    vec2 w = texture2D(uNoise, p * 0.035 + uTime * vec2(0.0011, 0.0004)).bg - 0.5;
    float a = p.y * 0.42 + p.x * 0.10 + w.x * 2.6 + 1.55;
    float line = exp(-a * a * 12.0) + 0.55 * exp(-(a - 0.75) * (a - 0.75) * 20.0);
    float rays = 0.35 + 0.9 * texture2D(uNoise, vec2(p.x * 0.33 + w.y * 0.25 + uTime * 0.002, 0.37)).b;
    col += line * rays * rays * exp(-k * 2.7) * mix(vec3(0.10, 1.0, 0.52), vec3(0.46, 0.22, 0.95), smoothstep(0.12, 0.85, k));
  }
  return col * (4.0 / n) * smoothstep(0.03, 0.2, d.y);
}
void main(){
  float above = -vD.x, rr = vD.y; vec2 p = vP.xz;
  if (above > 0.45 || rr > 1.09) discard;
  vec3 toC = cameraPosition - vP; float dist = length(toC); vec3 V = toC / dist, amb = wAmb();
  vec4 n0 = texture2D(uNoise, p * 0.09), n1 = texture2D(uNoise, p * 0.021 + 0.3);
  vec2 g = (n0.rg - 0.5) * 0.012 + (n1.rg - 0.5) * 0.018;
  vec3 N = normalize(vec3(-g.x, 1.0, -g.y));
  float nv = max(dot(N, V), 0.02), F = clamp(0.10 + 0.52 * pow(1.0 - nv, 3.0), 0.0, 0.52);
  vec3 R = reflect(-V, N); R.y = abs(R.y) + 0.004; R = normalize(R);
  vec3 sky = wSky(R) * vec3(0.36, 0.64, 1.08);
  float night = smoothstep(0.45, 1.0, uNight);
  if (night > 0.01) {
    if (F > 0.18) sky += smoothstep(0.18, 0.26, F) * aur(R) * 0.95 * night;
    vec2 sq = vec2(atan(R.z, R.x) * 90.0, R.y * 150.0); float h = h21(floor(sq));
    sky += vec3(0.8, 0.88, 1.0) * step(0.982, h) * exp(-dot(fract(sq) - 0.5, fract(sq) - 0.5) * 22.0) * (0.4 + 1.6 * fract(h * 91.0)) * night;
  }
  // the ridge round the lake, upside down
  vec2 o = p - uLake.xy, rd = normalize(R.xz + 1e-5);
  float b = dot(o, rd), c = dot(o, o) - uLake.z * uLake.z, tt = -b + sqrt(max(b * b - c, 0.0)); vec2 hp = o + rd * tt;
  float hy = R.y / max(length(R.xz), 0.05) * tt, az = atan(hp.y, hp.x) / 6.2831853;
  float sk = texture2D(uSky, vec2(az, 0.5)).r * 1.5 * uLake.z + (texture2D(uNoise, vec2(az * 9.0, 0.21)).b - 0.5) * 2.2;
  float hill = smoothstep(sk + 0.5, sk - 0.4, hy);
  float rocky = smoothstep(0.42, 0.62, texture2D(uNoise, vec2(az * 14.0, hy * 0.030)).b);
  vec3 ridge = mix(vec3(0.34, 0.40, 0.52), vec3(0.035, 0.05, 0.075), rocky) * (amb * 0.75 + uSunCol * 0.06);
  ridge = mix(ridge, wSky(vec3(rd.x, 0.03, rd.y)), 0.22) * vec3(0.55, 0.78, 1.10);
  sky = mix(sky, ridge, hill);
  if (uReflOn > 0.5) { vec4 rt = texture2D(uRefl, clamp(vR.xy / max(vR.w, 0.001) + g * 0.4, 0.002, 0.998)); float ra = clamp(rt.a, 0.0, 1.0); sky = sky * (1.0 - ra) + min(rt.rgb, vec3(12.0)); }
  // body: black blue water under clear ice, paler cloudy patches
  vec3 light = amb * 1.2 + uSunCol * (0.05 + 0.12 * max(uSunDir.y, 0.0));
  vec2 par = -V.xz / max(V.y, 0.22);
  float cloudy = texture2D(uNoise, (p + par * 1.4) * 0.035).b;
  vec3 body = mix(vec3(0.004, 0.035, 0.11), vec3(0.02, 0.14, 0.27), smoothstep(0.45, 0.85, cloudy)) * light;
  // cracks that go down into the ice: the same line at four depths makes a standing sheet
  float cr = 0.0, cdeep = 0.0, px = dist * 0.0009;
  float mask = smoothstep(0.40, 0.70, texture2D(uNoise, p * 0.013 + 0.7).b);
  float farK = smoothstep(18.0, 60.0, dist); mask *= 1.0 - 0.6 * farK; // seen from high and far: only a few long cracks, never a net
  vec2 cw = (n1.rg - 0.5) * 1.6 + (texture2D(uNoise, p * 0.006 + 0.13).rg - 0.5) * 8.0; // the big warp stretches some cells and squeezes others
  float layers = uQ > 1.5 ? 3.0 : uQ > 0.5 ? 2.0 : 1.0;
  for (float i = 0.0; i < 3.0; i++) {
    if (i >= layers) break;
    float z = i / max(layers - 1.0, 1.0) * 0.75;
    float e = texture2D(uNoise, (p + cw + par * z) * 0.0072).a;
    float l = 1.0 - smoothstep(0.003 + px * 0.2, 0.011 + px * 0.6, e);
    if (i < 0.5) cr = l; else cdeep = max(cdeep, l * (1.0 - z));
  }
  float hair = 0.0;
  if (uQ > 1.5) hair = (1.0 - smoothstep(0.004, 0.022 + px, texture2D(uNoise, (p.yx + cw) * 0.047 + 0.19).a)) * smoothstep(0.55, 0.75, n1.b) * 0.5 * (1.0 - smoothstep(10.0, 30.0, dist));
  vec3 ice = vec3(0.55, 0.78, 0.92) * light;
  body = mix(body, ice * 0.55, cdeep * mask);
  // trapped bubbles, stacked and seen with depth
  if (uQ > 0.5) for (float i = 0.0; i < 3.0; i++) {
    float z = 0.25 + i * 0.32; vec2 bp = p + par * z, cell = floor(bp / 1.7);
    float clus = smoothstep(0.58, 0.74, texture2D(uNoise, cell * 0.047 + 0.52).b); if (clus < 0.01) continue;
    vec2 c0 = 0.25 + 0.5 * vec2(h21(cell + 1.3), h21(cell + 7.9)); float h = h21(cell + i * 17.0);
    vec2 d = (fract(bp / 1.7) - c0 - (vec2(h, fract(h * 7.0)) - 0.5) * 0.14) * 1.7; float R0 = 0.06 + 0.20 * h * h, l = length(d * vec2(1.0, 1.15)) / R0;
    body += ice * clus * (1.0 - smoothstep(0.85, 1.1, l)) * (0.10 + 0.34 * smoothstep(0.5, 1.0, l)) * (1.0 - i * 0.22);
  }
  vec3 col = body * (1.0 - F) + sky * F;
  col = mix(col, ice * 1.05, clamp(cr * mask * 0.85 + hair, 0.0, 1.0));
  // sun and moon glance
  vec3 H = normalize(V + uSunDir); float nh = max(dot(N, H), 0.0);
  float gl = smoothstep(0.50, 0.68, texture2D(uNoise, p * vec2(0.09, 0.31)).b * 0.6 + texture2D(uNoise, p.yx * vec2(0.83, 0.27) + 0.37).g * 0.4); // broken into flat short sparkles, never a white pillar
  col += min(uSunCol * smoothstep(-0.02, 0.08, uSunDir.y) * (pow(nh, 1400.0) * 0.6 * gl + pow(nh, 120.0) * 0.02), vec3(0.42));
  // arrows: star cracks
  for (int i = 0; i < ${HITS}; i++) {
    vec4 h = uHit4[i]; float age = uTime - h.z; vec2 d = p - h.xy; float l = length(d);
    if (h.w < 0.01 || age < 0.0 || age > 30.0 || l > 3.2) continue;
    float grow = smoothstep(0.0, 0.12, age), ang = atan(d.y, d.x) / 6.2831853 * 9.0 + h.z * 3.7 + (n0.b - 0.5) * 0.9;
    float len = (0.9 + 1.9 * h21(vec2(floor(ang), h.z))) * h.w * grow;
    float line = 1.0 - smoothstep(0.012 + px, 0.04 + px * 2.0, abs(fract(ang) - 0.5) * 0.698 * l);
    float ringL = (1.0 - smoothstep(0.015 + px, 0.05 + px * 2.0, abs(l - (0.45 + 0.16 * abs(fract(ang) - 0.5)) * h.w))) * grow;
    float crush = (1.0 - smoothstep(0.05, 0.3 * h.w, l + (n0.b - 0.5) * 0.3)) * grow;
    float s = clamp(line * step(l, len) * (1.0 - l / max(len, 0.1) * 0.6) + ringL * 0.7 + crush, 0.0, 1.0) * (1.0 - smoothstep(18.0, 30.0, age));
    col = mix(col, ice * 1.3 + vec3(0.02), s);
    col += vec3(0.5, 0.8, 1.0) * light * exp(-age * 5.0) * exp(-l * l) * 0.8;
  }
  // snow: a ragged drift round the shore and thin combed tongues across the ice
  float edge = rr + (n1.b - 0.5) * 0.20 + (n0.b - 0.5) * 0.10;
  float drift = smoothstep(0.87, 0.99, edge);
  drift = max(drift, smoothstep(0.03, 0.22, above + (n0.b - 0.5) * 0.2)); // inside the lake the ground is 4 cm under the ice
  vec2 wd = vec2(0.94, 0.34); vec2 su = vec2(dot(p, wd), dot(p, vec2(-wd.y, wd.x)));
  float streak = texture2D(uNoise, su * vec2(0.012, 0.075)).b;
  streak = streak * 0.65 + 0.35 * (uQ > 1.5 ? texture2D(uNoise, su * vec2(0.05, 0.21) + 0.4).b : n1.b);
  float tongue = smoothstep(0.74, 0.90, streak + smoothstep(0.55, 0.9, edge) * 0.14) * (0.55 + 0.45 * n0.b);
  float snow = clamp(drift + tongue * 0.75, 0.0, 1.0);
  if (snow > 0.001) {
    vec3 sn = normalize(vec3(-(n0.r - 0.5) * 1.4 - (n1.r - 0.5), 1.0, -(n0.g - 0.5) * 1.4 - (n1.g - 0.5)));
    vec3 sc = vec3(0.72, 0.80, 0.90) * (amb * 0.85 + uSunCol * 0.20 * max(dot(sn, uSunDir), 0.0) * 1.6) * (0.85 + 0.3 * n0.b);
    sc += vec3(0.6, 0.8, 1.0) * step(0.975, h21(floor(p * 9.0))) * pow(max(dot(reflect(-V, sn), uSunDir), 0.0), 6.0) * uSunCol * 0.4;
    sc += vec3(0.008, 0.035, 0.04) * night * (0.5 + 0.5 * n1.b);
    col = mix(col, sc, snow);
  }
  float a = (1.0 - smoothstep(1.01, 1.08, rr + (n1.b - 0.5) * 0.08)) * (1.0 - smoothstep(0.15, 0.45, above));
  gl_FragColor = wOut(col * a, a, vP);
}`;

// ---------------------------------------------------------------- geometry
function mesh() {
  const P = [], D = [], F = [], I = [];
  return {
    P, D, F, I,
    get n() { return P.length / 3; },
    v(x, y, z, d0, d1, d2, d3, f0 = 0, f1 = 0, f2 = 0, f3 = 0) { P.push(x, y, z); D.push(d0, d1, d2, d3); F.push(f0, f1, f2, f3); return P.length / 3 - 1; },
    quad(a, b, c, d) { I.push(a, c, b, b, c, d); }, // a b on one row, c d on the next
    geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aD', new THREE.Float32BufferAttribute(D, 4)); g.setAttribute('aF', new THREE.Float32BufferAttribute(F, 4)); g.setIndex(I); g.computeBoundingSphere(); return g; },
  };
}
const flareQuads = (M, y, kind) => { // aF: corner x (-.5..+.5), corner y (0..1), slot
  for (let i = 0; i < HITS; i++) { const q = [[-0.5, 0], [0.5, 0], [-0.5, 1], [0.5, 1]].map(([x, h]) => M.v(0, y, 0, 0, 0, 0, kind, x, h, i)); M.quad(q[0], q[1], q[2], q[3]); }
};
const landOf = (x, z) => LANDS.reduce((a, b) => (Math.hypot(x - b.c[0], z - b.c[2]) < Math.hypot(x - a.c[0], z - a.c[2]) ? b : a));
const rimDrop = (I, x, z) => 2.6 * smooth(0.93, 1.0, edgeT(I, x, z)) ** 2; // the ground rounds off at the rim, the water with it

/** The middle line of a ribbon, smoothed and cut (or carried on) to the rim. -> { line: [{x,z,w}], rim: [atStart, atEnd] } */
function course(p) {
  const pt = (i) => p.pts[clamp(i, 0, p.pts.length - 1)], I = landOf(p.pts[0][0], p.pts[0][1]), dense = [];
  for (let i = 0; i + 1 < p.pts.length; i++) {
    const a = pt(i - 1), b = pt(i), c = pt(i + 1), d = pt(i + 2), n = Math.max(2, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 1.1));
    const cr = (k, t) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t);
    for (let j = i ? 1 : 0; j <= n; j++) { const t = j / n; dense.push({ x: cr(0, t), z: cr(1, t), w: lerp(b[2], c[2], t) }); }
  }
  const rim = [false, false], RIM = 0.99;
  for (const end of [1, 0]) {
    if (end === 0) dense.reverse();
    const cut = dense.findIndex((q, i) => i > dense.length / 2 && edgeT(I, q.x, q.z) > RIM);
    if (cut >= 0) { dense.length = cut + 1; rim[end] = true; }
    else {
      const a = dense[dense.length - 4] || dense[0], b = dense[dense.length - 1];
      if (edgeT(I, b.x, b.z) > 0.84) { const l = Math.hypot(b.x - a.x, b.z - a.z) || 1, dx = (b.x - a.x) / l, dz = (b.z - a.z) / l; let q = b; for (let k = 0; k < 60 && edgeT(I, q.x, q.z) <= RIM; k++) { q = { x: q.x + dx, z: q.z + dz, w: b.w }; dense.push(q); } rim[end] = true; }
    }
    if (end === 0) dense.reverse();
  }
  return { line: dense, rim, I };
}
function buildRiver(rivers) {
  const M = mesh(), lips = [], CROSS = [-1.34, -1.06, -0.78, -0.42, 0, 0.42, 0.78, 1.06, 1.34], rnd = mulberry32(5150);
  let total = 0; const courses = rivers.map((p) => { const c = course(p); c.p = p; let l = 0; for (let i = 1; i < c.line.length; i++) l += Math.hypot(c.line[i].x - c.line[i - 1].x, c.line[i].z - c.line[i - 1].z); c.len = l; total += l; return c; });
  const step = Math.max(1.15, total / 280); // at most about 4.5K triangles of water
  for (const { p, line, rim, I, len } of courses) {
    const n = Math.max(2, Math.ceil(len / step)), rows = [], acc = [0];
    for (let i = 1; i < line.length; i++) acc.push(acc[i - 1] + Math.hypot(line[i].x - line[i - 1].x, line[i].z - line[i - 1].z));
    for (let j = 0, k = 0; j <= n; j++) { const s = acc[acc.length - 1] * j / n; while (k < line.length - 2 && acc[k + 1] < s) k++; const u = clamp((s - acc[k]) / (acc[k + 1] - acc[k] || 1), 0, 1), a = line[k], b = line[k + 1]; rows.push({ x: lerp(a.x, b.x, u), z: lerp(a.z, b.z, u), w: lerp(a.w, b.w, u), s }); }
    for (let j = 0; j <= n; j++) { const a = rows[Math.max(0, j - 2)], b = rows[Math.min(n, j + 2)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1; rows[j].tx = (b.x - a.x) / l; rows[j].tz = (b.z - a.z) / l; }
    // the water runs out to the real bank: where the ground comes up through it (a gorge floor is wider than the ribbon)
    const shore = [-1, 1].map((side) => {
      const raw = rows.map((r) => { for (let o = r.w * 0.5; o <= r.w * 2.4; o += 0.35) { const g = groundY(r.x - r.tz * o * side, r.z + r.tx * o * side); if (g !== null && g > p.y - rimDrop(I, r.x, r.z) + 0.1) return o + 0.25; } return r.w * 1.15; });
      return raw.map((_, j) => { let s = 0; for (let k = -2; k <= 2; k++) s += raw[clamp(j + k, 0, n)]; return Math.max(s / 5, raw[j] * 0.92); });
    });
    const start = [];
    for (let j = 0; j <= n; j++) {
      const r = rows[j], nx = -r.tz, nz = r.tx;
      const a = rows[Math.max(0, j - 1)], b = rows[Math.min(n, j + 1)], turn = Math.atan2(a.tx * b.tz - a.tz * b.tx, a.tx * b.tx + a.tz * b.tz), radius = Math.abs(turn) > 1e-3 ? Math.hypot(b.x - a.x, b.z - a.z) / Math.abs(turn) : 1e6;
      const wall = [-1, 1].map((side) => { let m = 0; for (const d of [2, 5, 10, 18, 30]) { const o = r.w + d, g = groundY(r.x + nx * o * side, r.z + nz * o * side); if (g !== null) m = Math.max(m, (g - p.y) / o); } return Math.min(m, 4); });
      start.push(M.n);
      for (const q of CROSS) {
        const half = shore[q < 0 ? 0 : 1][j];
        let o = q * half; if (o * turn > 0) o = Math.sign(o) * Math.min(Math.abs(o), radius * 0.92); // inside of a bend: never fold over
        const x = r.x + nx * o, z = r.z + nz * o, y = p.y - rimDrop(I, x, z), g = groundY(x, z);
        M.v(x, y, z, g === null ? 0.6 : clamp(y - g, -2, 6), q, r.s, -(shore[0][j] + shore[1][j]) / 2, r.tx, r.tz, wall[0], wall[1]);
      }
      if (j) for (let i = 0; i + 1 < CROSS.length; i++) M.quad(start[j - 1] + i, start[j - 1] + i + 1, start[j] + i, start[j] + i + 1);
    }
    for (const end of [0, 1]) if (rim[end]) {
      const r = rows[end ? n : 0], sg = end ? 1 : -1, dx = r.tx * sg, dz = r.tz * sg, lx = r.x, lz = r.z, ly = p.y - rimDrop(I, lx, lz), W = r.w * 1.5;
      lips.push({ x: lx, y: ly, z: lz, dx, dz });
      const H = ly - (CLOUD_Y - 5), V0 = 2.6, VT = 25, fy = (t) => (VT * VT / 9.8) * Math.log(Math.cosh(9.8 * t / VT)), tEnd = Math.sqrt(2 * H / 9.8) * 1.12;
      for (const [wk, push, seed, cols, nr] of [[1, 0.1, 0.13, 6, 30], [0.62, 0.55, 0.57, 4, 26]]) {
        let prev = -1;
        for (let j = -3; j <= nr; j++) {
          const pre = j < 0, t = pre ? j / 3 * 0.4 : tEnd * Math.pow(j / nr, 1.3), T = Math.max(t, 0), back = pre ? -t * V0 : 0;
          const out = V0 * (1 - Math.exp(-0.35 * T)) / 0.35 + push * Math.min(1, T * 2);
          const y = (pre ? p.y - rimDrop(I, lx - dx * back, lz - dz * back) : ly - fy(T)) + 0.05 + wk * 0.01; // before the lip the sheet lies on the river
          const w = W * wk * (1 + 0.28 * T), row = M.n;
          for (let i = 0; i <= cols; i++) { const u = i / cols - 0.5, bulge = (1 - 4 * u * u) * 0.5 * Math.min(T, 1.5); M.v(lx - dz * u * w + dx * (out + bulge - back), y, lz + dx * u * w + dz * (out + bulge - back), u * W * wk, t, clamp(t / tEnd, 0, 1), 1, dx, dz, u, seed + lips.length * 0.31); }
          if (prev >= 0) for (let i = 0; i < cols; i++) M.quad(prev + i, prev + i + 1, row + i, row + i + 1);
          prev = row;
        }
      }
      const reach = V0 * (1 - Math.exp(-0.35 * tEnd)) / 0.35;
      for (let k = 0; k < 7; k++) { // foam clouds at the bottom
        const px = lx + dx * (reach + rnd() * 6 - 2) + (rnd() - 0.5) * 11, pz = lz + dz * (reach + rnd() * 6 - 2) + (rnd() - 0.5) * 11, py = CLOUD_Y + 3 + rnd() * 6, size = 8 + rnd() * 9;
        const q = [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]].map(([cx, cy]) => M.v(px, py, pz, cx, cy, k / 7, 2, 0, 0, 0, size)); M.quad(q[0], q[1], q[2], q[3]);
      }
    }
  }
  flareQuads(M, 0, 3);
  return { geo: M.geo(), lips };
}
/** rings of a disc as shares of its radius; vertices only where the pool can be seen */
function disc(M, p, rings, N, y, cull, dOf) {
  const id = [], see = [];
  for (let j = 0; j < rings.length; j++) for (let i = 0; i < N; i++) {
    const a = i / N * TAU, q = rings[j], x = p.x + Math.cos(a) * p.r * q, z = p.z + Math.sin(a) * p.r * q, g = groundY(x, z), depth = g === null ? 1 : clamp(p.y - g, -3, 6);
    id.push(M.v(x, y, z, ...dOf(depth, q))); see.push(depth > cull);
  }
  for (let j = 0; j + 1 < rings.length; j++) for (let i = 0; i < N; i++) {
    const a = j * N + i, b = j * N + (i + 1) % N, c = a + N, d = b + N;
    if (see[a] || see[b] || see[c] || see[d]) M.quad(id[a], id[b], id[c], id[d]);
  }
}
const ringsTo = (end, n) => Array.from({ length: n + 1 }, (_, i) => end * (i === 0 ? 0.001 : i / n));
function buildLava(lakes) {
  const M = mesh();
  for (const p of lakes) disc(M, p, [...ringsTo(0.8, 9), 0.86, 0.91, 0.95, 0.98, 1.01, 1.04, 1.08, 1.13], 60, p.y, -0.6, (d, q) => [d, q, 0, 0]);
  flareQuads(M, lakes[0].y + 0.05, 3);
  const base = M.I.length; // below here: glow only, dropped at tier 0
  for (const p of lakes) {
    // light on the walls: a skin over the real ground round the lake, brighter low and near
    const N = 72, OUT = [-3, -1, 0.5, 2, 4, 7, 11, 16], id = [];
    for (let j = 0; j < OUT.length; j++) for (let i = 0; i < N; i++) {
      const a = i / N * TAU, rad = p.r + OUT[j], x = p.x + Math.cos(a) * rad, z = p.z + Math.sin(a) * rad, g = groundY(x, z);
      let li = 0;
      if (g !== null && g > p.y - 0.4) li = Math.exp(-Math.max(0, OUT[j]) / 9) * Math.exp(-Math.max(0, g - p.y) / 9) * smooth(-0.4, 0.3, g - p.y) * (j === OUT.length - 1 ? 0 : 1);
      id.push(M.v(x, g === null ? p.y : g + 0.3, z, li, 0, 0, 1));
    }
    for (let j = 0; j + 1 < OUT.length; j++) for (let i = 0; i < N; i++) { const a = id[j * N + i], b = id[j * N + (i + 1) % N], c = id[(j + 1) * N + i], d = id[(j + 1) * N + (i + 1) % N]; if (M.D[a * 4] + M.D[b * 4] + M.D[c * 4] + M.D[d * 4] > 0.03) M.quad(a, b, c, d); }
    // a low curtain of heat standing on the shore
    const CN = 60, H = [0, 0.3, 1], cid = [];
    for (let j = 0; j < H.length; j++) for (let i = 0; i <= CN; i++) { const a = i / CN * TAU, x = p.x + Math.cos(a) * p.r * (0.97 + 0.03 * H[j]), z = p.z + Math.sin(a) * p.r * (0.97 + 0.03 * H[j]); cid.push(M.v(x, p.y + H[j] * 5.5, z, H[j], 0, 0, 2, a * p.r)); }
    for (let j = 0; j < 2; j++) for (let i = 0; i < CN; i++) { const a = j * (CN + 1) + i; M.quad(cid[a], cid[a + 1], cid[a + CN + 1], cid[a + CN + 2]); }
  }
  const geo = M.geo(); geo.userData.solid = base;
  return geo;
}
function buildIce(lakes) {
  const M = mesh();
  for (const p of lakes) disc(M, p, [...ringsTo(0.75, 8), 0.82, 0.87, 0.91, 0.94, 0.97, 1.0, 1.03, 1.06, 1.09], 64, p.y + 0.04, -0.6, (d, q) => [d, q, 0, 0]); // 4 cm over the flat ground (plus polygon offset): no z-fighting
  return M.geo();
}

// ================================================================ createPools
export function createPools(ctx, pools = POOLS) {
  const { renderer, scene, U } = ctx;
  const group = new THREE.Group(); group.name = 'water'; group.matrixAutoUpdate = false; scene.add(group);
  const noise = makeNoiseTex(); noise.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  const hitV = Array.from({ length: HITS }, () => new THREE.Vector4(0, 0, -99, 0)), hitY = new Array(HITS).fill(0), uQ = { value: 2 };
  const base = () => { const u = { ...atmosUniforms(ctx), uNoise: { value: noise }, uQ, uHit4: { value: hitV }, uHitY: { value: hitY } }; for (const [, n] of DECL) if (U[n]) u[n] = U[n]; return u; };
  const textures = [noise];
  const add = (name, geo, vs, fs, extra = {}, o = {}) => {
    const m = new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, uniforms: { ...base(), ...extra }, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, forceSinglePass: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation, ...o });
    const s = new THREE.Mesh(geo, m); s.name = name; s.renderOrder = 5; s.matrixAutoUpdate = false; group.add(s); return s;
  };
  const of = (k) => pools.filter((p) => p.kind === k);
  const rivers = of('river').filter((p) => p.pts || (p.r > 0)).map((p) => (p.pts ? p : { ...p, pts: [[p.x - p.r, p.z, p.r * 0.6], [p.x, p.z, p.r], [p.x + p.r, p.z, p.r * 0.6]] })), lakes = of('lava'), ices = of('ice');

  let lips = [];
  if (rivers.length) { const R = buildRiver(rivers); lips = R.lips; add('river', R.geo, RIVER_V, RIVER_F).frustumCulled = false; }
  let lava = null;
  if (lakes.length) { lava = add('lava', buildLava(lakes), LAVA_V, LAVA_F); lava.frustumCulled = false; }

  let ice = null, uIce = null, black = null;
  const reflM = new THREE.Matrix4();
  if (ices.length) {
    const p = ices[0], skR = p.r + 14, sky = makeSkylineTex(p, skR);
    black = new THREE.DataTexture(new Uint8Array(4), 1, 1); black.needsUpdate = true; textures.push(sky, black);
    uIce = { uSky: { value: sky }, uRefl: { value: black }, uReflOn: { value: 0 }, uReflM: { value: reflM }, uLake: { value: new THREE.Vector4(p.x, p.z, skR, p.r) } };
    ice = add('ice', buildIce(ices), ICE_V, ICE_F, uIce, { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 });
    ice.renderOrder = 4;
  }

  // --- things that hit: ripple (river), flare (lava), star crack (ice)
  let hitI = 0, lastX = 0, lastZ = 0, lastT = -9;
  const under = (x, z) => { for (const p of pools) if (p.pts ? ribbonQ(p, x, z) < 1.05 : Math.hypot(x - p.x, z - p.z) < p.r) return p; return null; };
  function mark(x, z, amp, y) { // y = height of the water that was hit
    const t = U.uTime.value; if (Math.abs(t - lastT) < 0.15 && Math.abs(x - lastX) + Math.abs(z - lastZ) < 1) return;
    lastX = x; lastZ = z; lastT = t; hitV[hitI].set(x, z, t, amp); hitY[hitI] = y + 0.05; hitI = (hitI + 1) % HITS;
  }
  function ripple(x, z, amp = 0.5) { const p = under(x, z); if (p && p.kind !== 'ice') mark(x, z, amp, p.y); }
  const near = (pos, p) => Math.abs(pos.y - p.y) < 6; // the arrow stops on the bed under the surface
  const offs = [
    ctx.bus?.on('splash', (e) => e?.pos && ripple(e.pos.x, e.pos.z, e.big ? 1.1 : 0.6)),
    ctx.bus?.on('miss', (e) => { if (!e?.pos || e.surface === 'cloud') return; const p = under(e.pos.x, e.pos.z); if (p && near(e.pos, p)) mark(e.pos.x, e.pos.z, 1, p.y); }),
  ];

  // --- tier 3: the animals stand in the ice (dino-only mirror, as water.js does at tier 2)
  const hdr = !!(renderer.extensions?.has?.('EXT_color_buffer_float') || renderer.extensions?.has?.('EXT_color_buffer_half_float'));
  const mCam = new THREE.PerspectiveCamera(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), clear = new THREE.Color(), BLACK = new THREE.Color(0, 0, 0);
  const plane = new THREE.Plane(), clip4 = new THREE.Vector4(), q4 = new THREE.Vector4(), upN = new THREE.Vector3(0, 1, 0), onPlane = new THREE.Vector3();
  const frus = new THREE.Frustum(), pv = new THREE.Matrix4(), ball = new THREE.Sphere();
  if (ices.length) { onPlane.set(ices[0].x, ices[0].y, ices[0].z); ball.set(onPlane, ices[0].r + 3); }
  let rt = null, tier = 2, scan = 0, dinosNear = false;
  const tag = (o) => o.layers.enable(REFL_LAYER);
  const visit = (o) => {
    if (o.isLight) o.layers.enable(REFL_LAYER);
    if (o.isSkinnedMesh) { v1.setFromMatrixPosition(o.matrixWorld); if (Math.hypot(v1.x - ball.center.x, v1.z - ball.center.z) < ball.radius + 6) { dinosNear = true; (o.parent && o.parent !== scene ? o.parent : o).traverse(tag); } }
  };
  function mirror() {
    const cam = ctx.camera;
    if (tier < 3 || !hdr || !ice || cam.position.y < onPlane.y + 0.4 || cam.position.distanceToSquared(ball.center) > (ball.radius + 110) ** 2) { if (uIce) uIce.uReflOn.value = 0; return; }
    cam.updateMatrixWorld(); pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); frus.setFromProjectionMatrix(pv);
    if (!frus.intersectsSphere(ball)) return;
    if (--scan < 0) { scan = 90; dinosNear = false; scene.traverse(visit); }
    if (!dinosNear) { uIce.uReflOn.value = 0; return; }
    const W = 384, H = Math.round(clamp(W / cam.aspect, 192, 800));
    if (!rt) rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 0, depthBuffer: true }); else if (rt.height !== H) rt.setSize(W, H);
    const h = onPlane.y;
    v1.setFromMatrixPosition(cam.matrixWorld); v2.set(0, 0, -1).transformDirection(cam.matrixWorld).add(v1); v3.set(0, 1, 0).transformDirection(cam.matrixWorld);
    mCam.position.set(v1.x, 2 * h - v1.y, v1.z); mCam.up.set(v3.x, -v3.y, v3.z).negate(); mCam.lookAt(v2.x, 2 * h - v2.y, v2.z);
    mCam.near = cam.near; mCam.far = cam.far; mCam.updateMatrixWorld(); mCam.projectionMatrix.copy(cam.projectionMatrix);
    reflM.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(mCam.projectionMatrix).multiply(mCam.matrixWorldInverse);
    plane.setFromNormalAndCoplanarPoint(upN, onPlane).applyMatrix4(mCam.matrixWorldInverse); clip4.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
    const e = mCam.projectionMatrix.elements; q4.set((Math.sign(clip4.x) + e[8]) / e[0], (Math.sign(clip4.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); clip4.multiplyScalar(2 / clip4.dot(q4));
    e[2] = clip4.x; e[6] = clip4.y; e[10] = clip4.z + 1; e[14] = clip4.w; mCam.projectionMatrixInverse.copy(mCam.projectionMatrix).invert();
    group.visible = false; mCam.layers.set(REFL_LAYER);
    const old = renderer.getRenderTarget(), au = renderer.shadowMap.autoUpdate, ac = renderer.autoClear, ca = renderer.getClearAlpha(), bg = scene.background; renderer.getClearColor(clear);
    renderer.shadowMap.autoUpdate = false; renderer.autoClear = true; renderer.setClearColor(BLACK, 0); renderer.setRenderTarget(rt); scene.background = null;
    try { renderer.render(scene, mCam); } finally {
      renderer.setRenderTarget(old); renderer.setClearColor(clear, ca); renderer.shadowMap.autoUpdate = au; renderer.autoClear = ac; scene.background = bg; group.visible = true;
    }
    uIce.uRefl.value = rt.texture; uIce.uReflOn.value = 1;
  }

  const L = lips[0];
  const api = {
    group,
    lip: new THREE.Vector3(L ? L.x : 0, L ? L.y : FAR_DOWN, L ? L.z : 0),
    falls: new THREE.Vector3(L ? L.x + L.dx * 4 : 0, L ? -20 : FAR_DOWN, L ? L.z + L.dz * 4 : 0),
    /** Water surface height at x,z (waves included), or null where there is no water (ice and lava are not water). */
    height(x, z, t = U.uTime.value) {
      for (const p of rivers) if (ribbonQ(p, x, z) < 1) { const g = groundY(x, z); if (g === null) continue; const y = p.y - rimDrop(landOf(x, z), x, z); if (y > g) return y + clamp((y - g) * 2, 0, 1) * waveY(x, z, t); }
      return null;
    },
    ripple,
    update() { if (ice) mirror(); },
    setTier(t) {
      tier = t; uQ.value = t; scan = 0; if (uIce) uIce.uReflOn.value = 0;
      if (lava) lava.geometry.setDrawRange(0, t >= 1 ? Infinity : lava.geometry.userData.solid);
      if (t < 3 && rt) { rt.dispose(); rt = null; uIce.uRefl.value = black; }
    },
    dispose() { for (const f of offs) if (typeof f === 'function') f(); scene.remove(group); group.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); }); for (const t of textures) t.dispose(); rt?.dispose(); },
  };
  api.setTier(ctx.tier ?? 2);
  return api;
}

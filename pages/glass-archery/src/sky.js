// Dusk beyond the glass (owner L): sky, clouds, sun, lake and hills, and the towers of Wrenlight in three hazy layers.
import * as THREE from 'three';
import { BIG, mulberry32, noise2, fbm2 } from './layout.js';
import { ATMOS_GLSL, atmosUniforms } from './atmos.js';

const LAKE_Y = -16;                                     // the school stands on a crag over a lake
const NOISE = /* glsl */`
float h21(vec2 p) { p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
float fb(vec2 p) { float a = 0.5, v = 0.0; for (int i = 0; i < OCT; i++) { v += a * vn(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.1; a *= 0.5; } return v; }
`;

export function createSky(ctx) {
  const group = new THREE.Group(); group.name = 'sky';
  const rnd = mulberry32((0x5e1f ^ 0x9e37) >>> 0);        // the school does not change with the stage seed

  // ---------- dome ----------
  const domeMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: true, fog: false, defines: { OCT: 4 },
    uniforms: { ...atmosUniforms(ctx) },
    vertexShader: /* glsl */`varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * viewMatrix * vec4(position * 200.0 + cameraPosition, 1.0); gl_Position = p; }`,
    fragmentShader: /* glsl */`varying vec3 vD;
${ATMOS_GLSL}
${NOISE}
vec3 clouds(vec3 d, vec3 c) {
  // two thin decks, stretched across the light; the sun lights their lower edge
  vec2 q = d.xz / (d.y + 0.16);
  float s = max(dot(d, uSunDir), 0.0), vis = smoothstep(0.015, 0.14, d.y);
  vec2 w = vec2(uTime * 0.006, uTime * 0.002);
  vec2 a = q * vec2(0.62, 1.75) + w;
  float n = fb(a + 0.6 * fb(a * 1.7 + 4.0)), n2 = fb(a + 0.6 * fb(a * 1.7 + 4.0) + normalize(uSunDir.xz) * vec2(0.10, 0.22));
  float den = smoothstep(0.44, 0.78, n) * vis;
  float edge = clamp((n - n2) * 3.4 + 0.45, 0.0, 1.0);
  vec3 lit = mix(vec3(0.24, 0.12, 0.27), vec3(1.7, 0.70, 0.36), pow(s, 6.0));
  vec3 shade = mix(vec3(0.075, 0.06, 0.17), vec3(0.30, 0.11, 0.20), s * s * s * s);
  c = mix(c, mix(shade, lit, edge), den * 0.82);
  float hi = fb(q * vec2(0.5, 3.6) - w * 1.6 + 9.0);
  c += lit * 0.22 * smoothstep(0.50, 0.85, hi) * vis;
  return c;
}
void main() {
  vec3 d = normalize(vD), col;
  if (d.y > 0.0) {
    col = skyGrad(d);
    // first stars, away from the glow
    vec3 a = abs(d); vec2 g = (a.y > a.x && a.y > a.z ? d.xz / d.y : a.x > a.z ? d.yz / d.x : d.xy / d.z) * 46.0;
    vec2 id = floor(g), f = fract(g) - 0.5; float r = h21(id + 7.0);
    vec2 o = vec2(h21(id + 1.3), h21(id + 5.1)) - 0.5;
    float st = smoothstep(0.075, 0.0, length(f - o * 0.7)) * step(0.90, r);
    col += vec3(0.85, 0.9, 1.0) * st * (0.6 + 0.4 * sin(uTime * (1.0 + r * 3.0) + r * 60.0)) * smoothstep(0.24, 0.6, d.y) * smoothstep(0.75, 0.3, dot(d, uSunDir)) * (0.5 + 10.0 * (r - 0.90));
    col = clouds(d, col);
    float s = dot(d, uSunDir);
    col += vec3(26.0, 13.5, 5.2) * smoothstep(0.99930, 0.99965, s);
    col += vec3(2.4, 1.05, 0.38) * pow(max(s, 0.0), 700.0);
  } else {
    // lake and far shore, a real plane below the crag so it slides with the camera
    float H = max(cameraPosition.y - (${LAKE_Y.toFixed(1)}), 3.0), t = H / max(-d.y, 0.004);
    vec3 p = cameraPosition + d * t; vec2 q = p.xz;
    float far = 1.0 - exp(-t * 0.0045);
    float lod = clamp(t * 0.004, 0.0, 1.0);
    vec2 rp = q * vec2(0.22, 0.55) + vec2(0.0, uTime * 0.35);
    vec2 nn = vec2(vn(rp) - 0.5, vn(rp + 17.0) - 0.5) + 0.6 * vec2(vn(rp * 2.7 + 3.0 - uTime * 0.2) - 0.5, vn(rp * 2.7 + 31.0) - 0.5);
    vec3 n = normalize(vec3(nn.x * 0.16, 1.0, nn.y * 0.30));
    vec3 r = reflect(d, n); r.y = abs(r.y);
    vec3 sk = skyGrad(r);
    float fr = 0.10 + 0.90 * pow(1.0 - max(dot(-d, n), 0.0), 4.0);
    vec3 water = mix(vec3(0.045, 0.050, 0.130), sk * vec3(0.82, 0.86, 1.15), fr);
    vec3 h = normalize(uSunDir - d);
    water += vec3(5.5, 2.5, 0.95) * pow(max(dot(n, h), 0.0), 260.0);
    water += vec3(0.42, 0.17, 0.08) * pow(max(dot(n, h), 0.0), 18.0);
    // shore: wooded land with bays
    float land = fb(q * 0.017 + vec2(3.7, 1.2));
    float isl = smoothstep(0.50, 0.53, land + smoothstep(120.0, 480.0, length(q)) * 0.12 - smoothstep(-20.0, -60.0, q.y) * smoothstep(60.0, 0.0, abs(q.x + 14.0)) * 0.16);
    float tree = vn(q * 0.8) * 0.6 + vn(q * 2.1) * 0.4;
    vec3 wood = mix(vec3(0.018, 0.026, 0.040), vec3(0.085, 0.070, 0.075), tree) + vec3(0.26, 0.11, 0.05) * smoothstep(0.62, 0.9, tree);
    float rim = smoothstep(0.47, 0.50, land) * (1.0 - isl);
    water = mix(water, water * 1.5 + 0.02, rim * 0.5);
    col = mix(water, wood, isl);
    // evening mist lying on the water
    vec3 mist = skyGrad(normalize(vec3(d.x, 0.03, d.z)));
    col = mix(col, mist * 0.60, clamp(far + 0.22 * fb(q * 0.02 + uTime * 0.01), 0.0, 1.0));
    col = mix(col, skyGrad(vec3(d.x, 0.0, d.z)), smoothstep(-0.035, 0.0, d.y));
  }
  gl_FragColor = vec4(max(col, 0.0), 1.0);
}` });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), domeMat);
  dome.frustumCulled = false; dome.renderOrder = -10; dome.layers.enable(1);
  group.add(dome);

  // ---------- silhouettes: one atlas, three strips (far hills, mid school, near towers) ----------
  // R = lit window, G = stone detail, B = distance to an edge (for the sun rim), A = coverage
  const tex = paintTowers(3072, 512, rnd, [0.25, 0.375, 0.5, 1][ctx.tier] ?? 0.5);   // boot cost goes with the square
  const strips = [   // far to near: radius, bottom y, top y, haze
    { r: 172, y0: -17, y1: 62, haze: 0.80 }, { r: 118, y0: -17, y1: 58, haze: 0.50 }, { r: 74, y0: -17, y1: 47, haze: 0.22 }];
  const pos = [], uv = [], lay = [], idx = [], SEG = 40, ARC = 1.95;     // half arc: ends far behind the side glass
  strips.forEach((s, k) => {
    const b = pos.length / 3;
    for (let i = 0; i <= SEG; i++) {
      const u = i / SEG, a = (u * 2 - 1) * ARC;
      for (let j = 0; j < 2; j++) {
        pos.push(Math.sin(a) * s.r, j ? s.y1 : s.y0, -Math.cos(a) * s.r);
        uv.push(u, j); lay.push(k, s.haze);
      }
      if (i < SEG) { const q = b + i * 2; idx.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); }
    }
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('aL', new THREE.Float32BufferAttribute(lay, 2));
  geo.setIndex(idx);
  const cityMat = new THREE.ShaderMaterial({
    side: THREE.DoubleSide, transparent: false, depthWrite: false, fog: false,
    blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    uniforms: { ...atmosUniforms(ctx), tC: { value: tex } },
    vertexShader: /* glsl */`attribute vec2 aL; varying vec2 vU; varying vec2 vL; varying vec3 vP;
void main() { vU = uv; vL = aL; vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */`uniform sampler2D tC; varying vec2 vU; varying vec2 vL; varying vec3 vP;
${ATMOS_GLSL}
${NOISE.replace('OCT', '3')}
void main() {
  float k = floor(vL.x + 0.5);
  vec2 uv = vec2(vU.x, (k + clamp(vU.y, 0.004, 0.996)) / 3.0);
  vec4 t = texture2D(tC, uv);
  if (t.a < 0.01) discard;
  vec3 d = normalize(vP - cameraPosition);
  float toSun = max(dot(normalize(d.xz), normalize(uSunDir.xz)), 0.0), s = max(dot(d, uSunDir), 0.0);
  vec3 stone = mix(vec3(0.034, 0.030, 0.066), vec3(0.105, 0.070, 0.115), t.g) * (0.75 + 0.5 * vU.y);
  // light wraps the edges that stand before the glow
  float az = atan(uSunDir.x, -uSunDir.z), side = (az - atan(d.x, -d.z)) * 5.0;   // which side of a tower looks at the sun
  float e = texture2D(tC, uv + vec2(clamp(side, -1.0, 1.0) * 0.0011, 0.0006)).a;
  float rimL = (1.0 - smoothstep(0.1, 0.9, e)) * smoothstep(0.0, 0.5, t.b + 0.3);
  stone += vec3(1.5, 0.62, 0.24) * rimL * (0.08 + 0.92 * toSun * toSun * toSun);
  vec3 haze = skyGrad(normalize(vec3(d.x, 0.10, d.z))) * mix(vec3(0.42, 0.52, 0.95), vec3(0.50, 0.46, 0.62), toSun);
  float low = exp(-max(vP.y + 12.0, 0.0) * 0.045);
  vec3 c = mix(stone, haze, clamp(vL.y * 0.80 + low * 0.12, 0.0, 0.93));
  c = mix(c, mix(vec3(0.12, 0.10, 0.24), vec3(0.62, 0.30, 0.27), toSun * toSun * toSun), clamp(low * 0.62 * (0.75 + 0.5 * vn(vP.xz * 0.05 + uTime * 0.03)), 0.0, 0.8));   // evening mist in the valley
  // candle-lit windows, a few of them alive
  float id = vn(vec2(vU.x * 260.0, vU.y * 22.0) + k * 17.0);
  float fl = 0.80 + 0.20 * sin(uTime * 1.7 + id * 9.0 + k * 2.0);
  c += vec3(2.6, 1.25, 0.42) * t.r * fl * (1.0 - 0.72 * vL.y);
  c += vec3(0.9, 0.38, 0.13) * pow(s, 60.0) * 0.8;
  float ends = 1.0 - smoothstep(0.40, 0.49, abs(vU.x - 0.5));              // hills sink into the dusk behind the side glass
  gl_FragColor = vec4(c, t.a * ends * smoothstep(0.0, 0.09, vU.y) * (1.0 - smoothstep(8.0, 13.0, cameraPosition.y)));   // from the high aim camera the flat strips would show as smears and cut edges
}` });
  const city = new THREE.Mesh(geo, cityMat);
  city.frustumCulled = false; city.renderOrder = -9; city.layers.enable(1);
  group.add(city);

  // ---------- birds ----------
  const N = 26, bg = new THREE.InstancedBufferGeometry();
  // two bent wings, 4 triangles: x = across, z = along; w of 'aW' = how far out on the wing
  const bp = [0, 0, -0.35, 0, 0, 0.45, 0.62, 0, 0.02, 0.62, 0, 0.22, 1.35, 0, 0.34, -0.62, 0, 0.02, -0.62, 0, 0.22, -1.35, 0, 0.34];
  bg.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3));
  bg.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4, 0, 5, 1, 1, 5, 6, 5, 7, 6]);
  const seeds = new Float32Array(N * 4);
  for (let i = 0; i < N; i++) seeds.set([rnd(), rnd(), rnd(), i < 17 ? 0 : 1], i * 4);
  bg.setAttribute('aS', new THREE.InstancedBufferAttribute(seeds, 4)); bg.instanceCount = N;
  const birdMat = new THREE.ShaderMaterial({
    side: THREE.DoubleSide, uniforms: { ...atmosUniforms(ctx) }, depthWrite: false,
    vertexShader: /* glsl */`attribute vec4 aS; uniform float uTime; varying vec3 vP;
void main() {
  float flock = aS.w, sp = mix(0.055, -0.08, flock);
  float a = uTime * sp + flock * 2.4 + (aS.x - 0.5) * mix(0.55, 0.9, flock);
  float R = mix(52.0, 34.0, flock) + (aS.y - 0.5) * 9.0;
  vec3 c = vec3(-10.0 + 12.0 * flock + cos(a) * R, mix(21.0, 27.0, flock) + aS.z * 6.0 + sin(uTime * 0.4 + aS.x * 20.0) * 1.2, ${BIG ? '-104.0' : '-62.0'} + sin(a) * R * 0.45);
  vec3 f = normalize(vec3(-sin(a), 0.0, cos(a) * 0.45)) * sign(sp), r = normalize(cross(f, vec3(0, 1, 0)));
  float w = abs(position.x), beat = uTime * (5.0 + aS.y * 3.0) + aS.x * 30.0;
  float glide = smoothstep(-0.2, 0.6, sin(uTime * 0.5 + aS.z * 25.0));
  float lift = w * mix(0.25, sin(beat - w * 0.9) * 0.75, glide);
  vP = c + (r * position.x + vec3(0, 1, 0) * lift - f * position.z) * (0.62 + 0.3 * aS.z);
  gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0);
}`,
    fragmentShader: /* glsl */`varying vec3 vP;
${ATMOS_GLSL}
void main() { vec3 d = normalize(vP - cameraPosition); gl_FragColor = vec4(mix(vec3(0.03, 0.022, 0.05), skyGrad(vec3(d.x, 0.1, d.z)), 0.22), 1.0); }` });
  const birds = new THREE.Mesh(bg, birdMat);
  birds.frustumCulled = false; birds.renderOrder = -8;
  group.add(birds);

  ctx.scene.add(group);
  return {
    group, update() {},
    setTier(t) { birds.visible = t > 0; },
  };
}

// Paints the school: three strips stacked in one atlas (strip 0 = far, at v 0..1/3).
// Drawn in W x H units; Q = real pixels per unit.
function paintTowers(W, H, rnd, Q) {
  const PW = Math.round(W * Q), PH = Math.round(H * Q), px = new Uint8Array(PW * PH * 3 * 4);
  const cv = document.createElement('canvas'); cv.width = PW; cv.height = PH;
  const g = cv.getContext('2d', { willReadFrequently: true });
  const wcv = document.createElement('canvas'); wcv.width = PW; wcv.height = PH;
  const wg = wcv.getContext('2d', { willReadFrequently: true });
  g.scale(Q, Q); wg.scale(Q, Q);
  const HALF = 1.95, U = (deg) => (deg * Math.PI / 180 / HALF * 0.5 + 0.5) * W;   // bearing from -z, + = right

  for (let k = 0; k < 3; k++) {
    const R = [172, 118, 74][k], span = [79, 75, 64][k];
    const sx = W / (2 * HALF * R), sy = H / span;            // pixels per metre across and up
    const Y = (m) => H - (m + 17) * sy;                      // metres to canvas y
    g.clearRect(0, 0, W, H); wg.clearRect(0, 0, W, H); g.fillStyle = '#fff'; wg.fillStyle = '#fff';
    const poly = (pts) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.fill(); };
    const ridge = (base, amp, f, s, trees) => {
      g.beginPath(); g.moveTo(0, H);
      for (let x = 0; x <= W; x += 1 / Q) {
        let m = base + amp * (fbm2(x / W * f, s, 5, s) - 0.45) * 2;
        if (trees) m += trees * (0.35 + 0.65 * noise2(x * 0.045, s, 5)) * Math.abs(((x * 0.075 + noise2(x * 0.1, 3, s) * 2) % 1) - 0.5) * 2;
        g.lineTo(x, Y(m));
      }
      g.lineTo(W, H); g.fill();
    };
    const win = (x, y, w, h) => { wg.beginPath(); wg.moveTo(x - w, y); wg.lineTo(x - w, y - h); wg.quadraticCurveTo(x, y - h * 1.75, x + w, y - h); wg.lineTo(x + w, y); wg.fill(); };
    // round tower with a flared gallery, a concave cap, dormers and a vane
    const tower = (deg, wM, topM, roofM, o = {}) => {
      const x = U(deg), w = wM * sx / 2, y0 = Y(-17), y1 = Y(topM), gal = wM * 0.30 * sy;
      poly([[x - w * 1.10, y0], [x - w, Y(topM * 0.35)], [x - w * 0.95, y1], [x + w * 0.95, y1], [x + w, Y(topM * 0.35)], [x + w * 1.10, y0]]);
      const e = o.gallery === false ? 1.12 : 1.34;
      poly([[x - w * 0.95, y1 + gal * 0.9], [x - w * e, y1], [x - w * e, y1 - gal * 0.55], [x + w * e, y1 - gal * 0.55], [x + w * e, y1], [x + w * 0.95, y1 + gal * 0.9]]);
      const yb = y1 - gal * 0.5, yt = Y(topM + roofM), lean = (o.lean || 0) * w;
      if (o.dome) {   // observatory of the class of stars: copper dome with a slit and a small lantern
        g.beginPath(); g.ellipse(x, yb, w * 1.25, roofM * sy * 0.72, 0, Math.PI, 0); g.fill();
        g.fillRect(x - w * 0.16, yb - roofM * sy * 0.95, w * 0.32, roofM * sy * 0.4);
        win(x + w * 0.35, yb - roofM * sy * 0.12, w * 0.10, roofM * sy * 0.30);
      } else {
        g.beginPath(); g.moveTo(x - w * 1.52, yb + 1);
        g.quadraticCurveTo(x - w * 0.62, yb - (yb - yt) * 0.24, x + lean, yt);
        g.quadraticCurveTo(x + w * 0.62, yb - (yb - yt) * 0.24, x + w * 1.52, yb + 1); g.fill();
        if (w > 7) { const dx = w * 0.45, dy = yb - (yb - yt) * 0.16; poly([[x + dx - w * 0.2, dy + 4], [x + dx - w * 0.2, dy - w * 0.25], [x + dx, dy - w * 0.75], [x + dx + w * 0.2, dy - w * 0.25], [x + dx + w * 0.2, dy + 4]]); win(x + dx, dy, w * 0.07, w * 0.16); }
        g.fillRect(x + lean - 0.8, yt - 1.6 * sy, 1.6, 1.8 * sy);
        if (o.vane) { const vy = yt - 1.5 * sy, q = 0.8 * sx; poly([[x + lean - q * 1.7, vy], [x + lean + q * 0.6, vy - q * 0.8], [x + lean + q * 1.6, vy - q * 0.1], [x + lean + q * 0.3, vy + q * 0.5]]); }
      }
      const rows = Math.floor((topM + 4) / 3.4), cols = wM > 5 ? 3 : 2;
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (rnd() < (o.lit ?? 0.42)) {
        win(x + ((c + 0.5) / cols - 0.5) * w * 1.35, Y(topM - 1.8 - r * 3.4 - c * 1.1), 0.24 * sx, 0.95 * sy);
      }
      if (o.gallery !== false) for (let c = -2; c <= 2; c++) if (rnd() < 0.8) wg.fillRect(x + c * w * 0.46 - w * 0.07, y1 - gal * 0.38, w * 0.14, gal * 0.42);
    };
    const hall = (d0, d1, topM, roofM, o = {}) => {
      const a = U(d0), b = U(d1), y1 = Y(topM), yr = Y(topM + roofM), inset = (b - a) * 0.05;
      g.fillRect(a, y1, b - a, H - y1);
      poly([[a - 3, y1], [a + inset, yr], [b - inset, yr], [b + 3, y1]]);
      const n = Math.max(3, Math.round((b - a) / (3.6 * sx)));
      for (let i = 0; i <= n; i++) { const x = a + (b - a) * i / n; poly([[x - 0.35 * sx, H], [x - 0.35 * sx, y1 - 0.9 * sy], [x, y1 - 2.6 * sy], [x + 0.35 * sx, y1 - 0.9 * sy], [x + 0.35 * sx, H]]); if (i < n && rnd() < (o.lit ?? 0.8)) win(x + (b - a) / n / 2, Y(topM - 6), 0.62 * sx, 3.2 * sy); }
      if (o.fleche) { const x = (a + b) / 2; poly([[x - 1.1 * sx, yr + 2], [x - 0.8 * sx, yr - 2.6 * sy], [x, yr - 9 * sy], [x + 0.8 * sx, yr - 2.6 * sy], [x + 1.1 * sx, yr + 2]]); }
    };
    // bridge on tall pointed arches
    const bridge = (d0, d1, yM, n) => {
      const a = U(d0), b = U(d1), y = Y(yM), th = 1.5 * sy;
      g.fillRect(a, y - th * 1.2, b - a, th * 1.7);
      for (let i = 0; i < n; i++) {
        const xa = a + (b - a) * i / n, xb = a + (b - a) * (i + 1) / n, xm = (xa + xb) / 2, p = 0.55 * sx, h = (xb - xa) * 0.62 / sx * sy;
        g.beginPath(); g.moveTo(xa, y); g.lineTo(xa, H); g.lineTo(xa + p, H); g.lineTo(xa + p, y + h);
        g.quadraticCurveTo(xa + p, y + h * 0.35, xm, y + th * 0.3); g.quadraticCurveTo(xb - p, y + h * 0.35, xb - p, y + h);
        g.lineTo(xb - p, H); g.lineTo(xb, H); g.lineTo(xb, y); g.fill();
        if (rnd() < 0.7) { g.fillRect(xa - 0.8, y - th * 2.4, 1.6, th * 1.4); wg.beginPath(); wg.arc(xa, y - th * 2.5, 0.22 * sx, 0, 7); wg.fill(); }
      }
    };

    if (k === 0) {
      ridge(8, 26, 7, 3, 0); ridge(1, 13, 12, 9, 2.2);
      tower(-58, 5, 24, 11); tower(34, 6, 26, 14, { vane: true }); tower(37, 4, 19, 9); hall(28, 33.5, 13, 5);
    } else if (k === 1) {
      ridge(-4, 12, 9, 21, 2.6);
      hall(-13, -2, 13, 7, { fleche: true });
      tower(-15, 6, 25, 14, { vane: true }); tower(-1, 5, 19, 11); tower(2.6, 7.5, 31, 17, { vane: true, lit: 0.55 }); tower(6.2, 4.4, 22, 10);
      bridge(6, 21, 9, 7); tower(21.5, 6, 18, 0.1 + 9, { dome: true }); tower(25, 4, 13, 8);
      tower(-44, 6, 21, 13); hall(-42, -36, 9, 5); tower(-35, 4.5, 16, 9); bridge(-35, -24, 5, 5);
      tower(58, 6, 22, 12, { vane: true }); hall(60, 70, 10, 6); tower(71, 5, 18, 10); tower(-88, 7, 24, 13); hall(-86, -76, 11, 6); tower(96, 6, 20, 12);
    } else {
      ridge(-9, 7, 11, 40, 3.4);
      tower(-31, 5.4, 15, 12, { vane: true, lean: 0.12 }); tower(-27.4, 3.4, 9, 7); hall(-27, -21, 3, 4, { lit: 0.6 });
      tower(13, 4.6, 12, 11, { vane: true, lean: -0.1 }); tower(16.4, 6, 7, 6, { dome: true }); bridge(17, 33, 0, 7); tower(34, 5, 16, 11);
      tower(-66, 6, 17, 12, { vane: true }); bridge(-65, -46, 1, 8); tower(-45, 4, 9, 8); tower(74, 6, 15, 12); hall(76, 90, 5, 5); tower(-104, 6, 15, 11);
    }

    const A = g.getImageData(0, 0, PW, PH).data, L = wg.getImageData(0, 0, PW, PH).data;
    // distance to the nearest sky pixel above/left/right, up to 10 units, gives the rim
    const RM = 10, ST = 1 / Q, dist = new Float32Array(PW * PH).fill(RM);
    for (let i = 0; i < PW * PH; i++) if (A[i * 4 + 3] < 128) dist[i] = 0;
    for (let y = 0; y < PH; y++) for (let x = 1, i = y * PW + 1; x < PW; x++, i++) { const d = dist[i - 1] + ST; if (d < dist[i]) dist[i] = d; }
    for (let y = 0; y < PH; y++) for (let x = PW - 2, i = y * PW + x; x >= 0; x--, i--) { const d = dist[i + 1] + ST; if (d < dist[i]) dist[i] = d; }
    for (let i = PW; i < PW * PH; i++) { const d = dist[i - PW] + ST; if (d < dist[i]) dist[i] = d; }
    for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) {
      const s = y * PW + x, a = A[s * 4 + 3]; if (!a) continue;                 // open sky stays zero
      const o = ((k * PH + (PH - 1 - y)) * PW + x) * 4, X = x * ST, Y = y * ST;
      px[o] = a > 100 ? L[s * 4 + 3] : 0;
      px[o + 1] = 255 * Math.min(1, 0.25 + 0.75 * noise2(X * 0.16, Y * 0.22, 60 + k) * noise2(X * 0.03, Y * 0.03, 70 + k) * 1.6);
      px[o + 2] = dist[s] * 25; px[o + 3] = a;
    }
  }
  const t = new THREE.DataTexture(px, PW, PH * 3);
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

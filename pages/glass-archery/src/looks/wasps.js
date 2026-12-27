// Projectile look "Swarm of wasps" (slice 6, maker W). 2 draws: instanced wasp bodies (opaque, real geometry) and instanced wings (premultiplied).
// 14 wasps in a tight angry ball at the tip + 6 stragglers along the path. Motion is made of continuous sines and eases, smooth at any dt.
import * as THREE from 'three';

const CLUSTER = 14, TRAIL = 6, N = CLUSTER + TRAIL, TAU = Math.PI * 2;
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const sm = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };

// ---------- geometry. Local units: 1 = body length, +z forward, y up ----------
function bodyGeo() {
  const P = [], Nn = [], Part = [], I = [];
  const vert = (x, y, z, nx, ny, nz, part) => { const l = Math.hypot(nx, ny, nz) || 1; P.push(x, y, z); Nn.push(nx / l, ny / l, nz / l); Part.push(part); return Part.length - 1; };
  // a surface of revolution round z: rings [z, rx, ry, y], closed by two tip points
  function loft(rings, sides, part) {
    const idx = rings.map((r, i) => {
      const [z, rx, ry, y] = r, a = rings[Math.max(0, i - 1)], b = rings[Math.min(rings.length - 1, i + 1)];
      const slope = (Math.max(b[1], b[2]) - Math.max(a[1], a[2])) / (b[0] - a[0] || 1);   // dr/dz tilts the normal
      if (rx === 0) { const v = vert(0, y, z, 0, 0, i === 0 ? 1 : -1, part); return new Array(sides).fill(v); }
      return Array.from({ length: sides }, (_, k) => {
        const an = (k / sides) * TAU + Math.PI / 2, c = Math.cos(an), s = Math.sin(an);
        return vert(c * rx, y + s * ry, z, c / rx * Math.max(rx, ry), s / ry * Math.max(rx, ry), -slope, part);
      });
    });
    for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < sides; k++) {
      const a = idx[i][k], b = idx[i][(k + 1) % sides], c = idx[i + 1][k], d = idx[i + 1][(k + 1) % sides];
      // rings run from front (+z) to back
      if (rings[i][1] !== 0) I.push(a, c, b);
      if (rings[i + 1][1] !== 0) I.push(b, c, d);
    }
  }
  loft([[0.03, 0.035, 0.035, 0.015], [-0.07, 0.15, 0.135, 0.012], [-0.18, 0.2, 0.175, -0.005], [-0.31, 0.17, 0.15, -0.035], [-0.43, 0.09, 0.08, -0.075], [-0.56, 0, 0, -0.13]], 7, 0);   // abdomen, curled, pointed
  loft([[0.31, 0, 0, 0.035], [0.25, 0.115, 0.11, 0.04], [0.11, 0.135, 0.13, 0.05], [0.02, 0, 0, 0.025]], 6, 1);                                                             // thorax
  loft([[0.49, 0, 0, 0.012], [0.44, 0.12, 0.095, 0.022], [0.34, 0.155, 0.12, 0.04], [0.285, 0, 0, 0.035]], 6, 2);                                                           // head, wide eyes
  // flat ribbons: legs and antennae (drawn double sided)
  const tri = (a, b, c, part) => { const v = [a, b, c].map((p) => vert(p[0], p[1], p[2], 0, 1, 0, part)); I.push(v[0], v[1], v[2]); };
  for (const s of [-1, 1]) {
    for (const [z0, kz, fz] of [[0.23, 0.33, 0.4], [0.15, 0.1, 0.0], [0.07, -0.12, -0.36]]) {
      const a = [s * 0.07, -0.04, z0 + 0.03], b = [s * 0.07, -0.04, z0 - 0.03], k = [s * 0.27, -0.1, kz], f = [s * 0.3, -0.28, fz];
      tri(a, b, k, 3); tri([k[0], k[1] + 0.02, k[2] + 0.025], [k[0], k[1] - 0.02, k[2] - 0.025], f, 3);
    }
    tri([s * 0.03, 0.09, 0.45], [s * 0.065, 0.09, 0.44], [s * 0.15, 0.2, 0.6], 4);
    tri([s * 0.14, 0.205, 0.595], [s * 0.165, 0.19, 0.59], [s * 0.24, 0.13, 0.73], 4);
  }
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3));
  g.setAttribute('aPart', new THREE.Float32BufferAttribute(Part, 1));
  g.setIndex(I);
  return g;
}
function wingGeo() {                       // per side: the wing and a fainter ghost of it at another beat (motion blur)
  const P = [], S = [], I = [];
  for (const side of [-1, 1]) for (const ghost of [0, 1]) {
    const o = P.length / 3;
    for (const [u, v] of [[0, -1], [1, -1], [1, 1], [0, 1]]) { P.push(u, v, 0); S.push(side, ghost); }
    I.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('aSide', new THREE.Float32BufferAttribute(S, 2));
  g.setIndex(I);
  return g;
}

// ---------- shaders ----------
const COMMON = /* glsl */`
in vec4 aP; in vec4 aQ; in vec2 aF;       // xyz + length in m ; rotation ; wing phase, alpha
vec3 rot(vec3 v){ return v + 2.*cross(aQ.xyz, cross(aQ.xyz, v) + aQ.w*v); }
float lensFade(){ float d = distance(aP.xyz, cameraPosition); return smoothstep(.45, 1.25, d)*(1. + .22*smoothstep(9., 22., d)); }   // far lens: a touch bigger, so they stay wasps and not dust
`;
const BV = /* glsl */`
in float aPart; ${COMMON}
out vec3 vL, vN, vW; flat out float vPart;
void main(){
  vL = position; vPart = aPart; vN = rot(normal);
  vW = aP.xyz + rot(position*aP.w*lensFade());
  gl_Position = projectionMatrix*viewMatrix*vec4(vW, 1.);
}`;
const BF = /* glsl */`
precision highp float;
in vec3 vL, vN, vW; flat in float vPart; out vec4 o;
uniform vec3 uSunDir, uSunCol, uSkyCol, uGndCol;
float band(float x, float a, float b, float w){ return smoothstep(a - w, a + w, x)*(1. - smoothstep(b - w, b + w, x)); }
void main(){
  const vec3 Y = vec3(1.0, .54, .008), YD = vec3(.85, .3, .004), K = vec3(.009, .006, .005);
  float w = fwidth(vL.z)*.8 + .002, gloss = .5; vec3 alb = K;
  vec3 V = normalize(cameraPosition - vW), n = normalize(vN);
  if (dot(n, V) < 0. && vPart > 2.5) n = -n;
  if (vPart < .5) {
    float point = max(0., 1. - abs(vL.x)*11.)*step(-.02, vL.y), side = smoothstep(.1, .15, abs(vL.x));    // black saw teeth on the back, dots on the flanks
    float z = vL.z - .045*point;
    float blk = max(max(band(z, -.02, .2, w), band(z, -.205, -.135, w)), max(band(z, -.355, -.285, w), 1. - smoothstep(-.46 - w, -.46 + w, z)));
    blk = max(blk, side*(1. - smoothstep(.018, .032, length(vec2(vL.z + .245, (vL.y + .02)*1.3)))));
    // small on screen (aim camera): fine stripes would blur to brown, so two broad black ones take over
    blk = mix(blk, max(band(vL.z, -.36, -.19, w*.5), 1. - smoothstep(-.47 - w*.5, -.47 + w*.5, vL.z)), smoothstep(.035, .08, w));
    alb = mix(mix(Y, YD, smoothstep(-.2, -.45, vL.z)), K, blk); gloss = .8;
  } else if (vPart < 1.5) {
    float collar = band(vL.z, .235, .285, w)*step(.02, vL.y), spot = 1. - smoothstep(.028, .045, length(vec2(abs(vL.x) - .05, (vL.z - .09)*.8)));
    alb = mix(K, Y, max(collar, spot*step(.1, vL.y))); gloss = .6;
  } else if (vPart < 2.5) {
    float eye = smoothstep(.07, .09, abs(vL.x))*smoothstep(-.02, .02, vL.y), top = smoothstep(.09, .11, vL.y)*step(abs(vL.x), .09);
    alb = mix(Y, K, max(eye, top)); gloss = .4 + eye*1.4;
  } else if (vPart < 3.5) { alb = vec3(.42, .2, .006); gloss = .2; }
  else { alb = K; gloss = 0.; }
  float ndl = dot(n, uSunDir), up = n.y*.5 + .5;
  vec3 col = alb*(.46 + .42*up + mix(uGndCol, uSkyCol, up)*.35 + uSunCol*max(ndl*.6 + .4, 0.)*.05);
  vec3 R = reflect(-V, n);
  col += (pow(max(dot(R, normalize(vec3(.25, .9, .35))), 0.), 22.)*vec3(.42, .4, .34) + pow(max(dot(R, uSunDir), 0.), 18.)*uSunCol*.09)*gloss;
  float fr = pow(1. - clamp(abs(dot(n, V)), 0., 1.), 3.);
  col += fr*vec3(.34, .2, .045);                    // warm fuzz round the outline, keeps the black readable at dusk
  o = vec4(col, 1.);
}`;
const WV = /* glsl */`
in vec2 aSide; ${COMMON}
out vec2 vUv; out float vA; flat out float vGhost;
void main(){
  float u = position.x, v = position.y, side = aSide.x, ph = aF.x + aSide.y*2.3;
  float th = .48 + .74*sin(ph), twist = .62 + .42*cos(ph);        // wings pitched, so the tail lens sees their face, not a hair line
  vec3 span = vec3(side*cos(th), sin(th), -.42), chord = normalize(vec3(0., sin(twist), cos(twist)));
  vec3 p = vec3(side*.06, .15, .17) + normalize(span)*u*.64 + chord*(v*.15 - u*.02);
  vUv = vec2(u, v); vGhost = aSide.y; vA = aF.y*lensFade();
  gl_Position = projectionMatrix*viewMatrix*vec4(aP.xyz + rot(p*aP.w*lensFade()), 1.);
}`;
const WF = /* glsl */`
precision highp float;
in vec2 vUv; in float vA; flat in float vGhost; out vec4 o;
uniform vec3 uSunCol;
void main(){
  float u = vUv.x, v = vUv.y;
  float half_ = pow(max(sin(3.14159*pow(clamp(u, 0., 1.), .78)), 0.), .6)*.95 + .08*(1. - u);
  float d = abs(v)/max(half_, 1e-3), aa = fwidth(d) + .02;
  float m = 1. - smoothstep(1. - aa, 1., d);
  if (m*vA < .01) discard;
  float edge = smoothstep(.55, .98, d), lead = smoothstep(.3, .1, abs(v - half_*.72));           // dark leading vein
  float vein = smoothstep(.09, .02, abs(v - (u*.55 - .3)*half_)) + smoothstep(.09, .02, abs(v + (.35 - u*.1)*half_));
  vec3 c = mix(vec3(.5, .6, .85), vec3(.85, .52, .2), 1. - smoothstep(0., .55, u));    // smoky: shows on snow and on dusk
  float a = .26 + .26*edge;
  c = mix(c, vec3(.2, .13, .07), clamp(lead*.8 + vein*.45, 0., 1.)); a += lead*.35 + vein*.15;
  c += uSunCol*.035*(1. - u*.5);
  a *= m*vA*(vGhost > .5 ? .4 : 1.);
  o = vec4(c*a, a);
}`;

export function createLook(ctx, kit) {
  const U = ctx.U, root = new THREE.Group(); root.name = 'look-wasps';
  const CAP = N * 2;                                   // live swarm + the one still leaving
  const aP = new THREE.InstancedBufferAttribute(new Float32Array(CAP * 4), 4).setUsage(THREE.DynamicDrawUsage);
  const aQ = new THREE.InstancedBufferAttribute(new Float32Array(CAP * 4), 4).setUsage(THREE.DynamicDrawUsage);
  const aF = new THREE.InstancedBufferAttribute(new Float32Array(CAP * 2), 2).setUsage(THREE.DynamicDrawUsage);
  const bg = bodyGeo(), wg = wingGeo();
  for (const g of [bg, wg]) { g.setAttribute('aP', aP); g.setAttribute('aQ', aQ); g.setAttribute('aF', aF); g.instanceCount = 0; }
  const uni = { uSunDir: U.uSunDir, uSunCol: U.uSunCol, uSkyCol: U.uSkyCol, uGndCol: U.uGndCol };
  const bm = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: BV, fragmentShader: BF, uniforms: uni, side: THREE.DoubleSide });
  const wm = new THREE.ShaderMaterial({ ...kit.blend, glslVersion: THREE.GLSL3, vertexShader: WV, fragmentShader: WF, uniforms: uni, side: THREE.DoubleSide, forceSinglePass: true });
  const bodies = kit.mesh(bg, bm, 0), wings = kit.mesh(wg, wm, 10);
  root.add(bodies, wings);

  // ---------- the wasps ----------
  const rnd = kit.rng(0x3a5b);
  const W = Array.from({ length: N }, (_, i) => {
    const trail = i >= CLUSTER, j = i - CLUSTER;
    // cluster: points spread evenly through a flat ball (golden angle), the leader at the very tip
    const y01 = trail ? 0 : 1 - 2 * ((i + 0.5) / CLUSTER), an = i * 2.39996, rr = trail ? 0 : i === 0 ? 0 : 0.19 + 0.17 * Math.sqrt(rnd());
    const h = Math.sqrt(Math.max(0, 1 - y01 * y01));
    return {
      trail, rad: trail ? 0.07 + 0.2 * rnd() : rr * h, y: trail ? (rnd() - 0.5) * 0.24 : y01 * 0.17, an: trail ? rnd() * TAU : an,
      orbit: (i % 2 ? 1 : -1) * (1.6 + 2.4 * rnd()),
      lag: trail ? 0.72 + j * 0.25 + 0.14 * rnd() : i === 0 ? 0 : 0.03 + 0.4 * rnd(),
      nockLag: i === 0 ? 0.32 : 0.45 + 0.65 * rnd(),
      size: i === 0 ? 0.235 : trail ? 0.172 + 0.02 * rnd() : 0.18 + 0.03 * rnd(),
      p: Array.from({ length: 8 }, () => rnd() * TAU), f: 0.82 + 0.36 * rnd(), born: rnd(),
      x: 0, y_: 0, z: 0, vx: 0, vy: 0, vz: 0, hx: 0, hy: 0, hz: -1, wp: rnd() * TAU, lagNow: 0, sc: 0, seen: false,
    };
  });
  // aim camera (top view) while on the string: ten wasps, twice the size, in two loose wings ahead of the bow. The aim line runs free between them.
  const BIG = 10, SLOT = [[-0.48, 0.45], [0.5, 0.62], [-0.98, 0.2], [1.02, 0.28], [-0.55, 1.05], [0.6, 1.25], [-1.12, 0.85], [1.15, 0.92], [-1.6, 0.42], [1.62, 0.5]];   // [across, ahead] m
  const L = Array.from({ length: N }, () => ({ x: 0, y: 0, z: 0, dx: 0, dz: -1, hx: 0, hy: 0, hz: -1, lag: 0, size: 0, wp: 0, ux: 0, uy: 0, uz: 0, p: 0, q: 0 }));
  const leave = { on: false, t0: 0, hit: false, speed: 24, n: 0 };
  const flew = { dx: 0, dz: -1, speed: 24 };      // the last frame of flight: S may already be the next shot when we take off
  const bounces = [-9, -9, -9, -9]; let bi = 0;
  let clock = 0, last = null, prevMode = 'idle', wasHit = false, scatterHit = -9, tier = 2, sinceMote = 0;
  const at = { x: 0, y: 0, z: 0, dx: 0, dz: -1 };
  const eu = new THREE.Euler(0, 0, 0, 'YXZ'), q = new THREE.Quaternion();
  const AMBER = [1.0, 0.56, 0.05], mote = { drag: 2.5, grav: -0.15, floor: false, delay: 0, spin: 0 }, burst = { drag: 2.2, grav: 1.2, floor: true, delay: 0, spin: 0 };

  const nUsed = () => (tier === 0 ? 10 : CLUSTER) + (tier === 0 ? 4 : TRAIL);
  const used = (i) => (tier === 0 ? i < 10 || (i >= CLUSTER && i < CLUSTER + 4) : true);

  function put(n, x, y, z, size, hx, hy, hz, roll, wp, alpha) {
    const yaw = Math.atan2(hx, hz), pitch = -Math.atan2(hy, Math.hypot(hx, hz));
    q.setFromEuler(eu.set(pitch, yaw, roll));
    const p = aP.array, r = aQ.array, f = aF.array;
    p[n * 4] = x; p[n * 4 + 1] = y; p[n * 4 + 2] = z; p[n * 4 + 3] = size;
    r[n * 4] = q.x; r[n * 4 + 1] = q.y; r[n * 4 + 2] = q.z; r[n * 4 + 3] = q.w;
    f[n * 2] = wp; f[n * 2 + 1] = alpha;
  }

  function puff(x, y, z, count, speed) {
    const n = kit.count(count);
    for (let i = 0; i < n; i++) {
      const b = kit.ball(), v = speed * (0.5 + 0.7 * rnd());
      kit.emit(i % 2 ? kit.K.SPARK : kit.K.DOT, x, y, z, b[0] * v, Math.abs(b[1]) * v * 0.6 + 0.6, b[2] * v, 0.3 + 0.3 * rnd(), AMBER, i % 2 ? 0.012 : 0.022, burst);
    }
  }

  function takeOff(S) {                                // the live swarm becomes the leaving one
    leave.on = true; leave.t0 = ctx.time; leave.hit = wasHit; leave.speed = flew.speed;
    let n = 0;
    for (let i = 0; i < N; i++) {
      const w = W[i]; if (!used(i) || !w.seen) continue;
      const l = L[n++];
      l.x = w.x; l.y = w.y_; l.z = w.z; l.hx = w.hx; l.hy = w.hy; l.hz = w.hz; l.lag = w.lagNow; l.size = w.sc; l.wp = w.wp;
      l.dx = flew.dx; l.dz = flew.dz; l.p = w.p[0]; l.q = w.p[1];
      // burst directions: spread all round, a golden-angle fan so no hole and no clump
      const a = i * 2.39996 + w.p[2] * 0.3, yy = leave.hit ? 0.9 - 1.5 * ((i * 0.618) % 1) : 0.4 + 0.6 * ((i * 0.618) % 1), hh = Math.sqrt(Math.max(0, 1 - yy * yy));
      const sp = leave.hit ? 3.2 + 2.6 * w.born : 0.7 + 0.8 * w.born;
      l.ux = Math.cos(a) * hh * sp; l.uz = Math.sin(a) * hh * sp;
      l.uy = leave.hit ? yy * sp * 0.65 + 0.7 : 0.55 + yy * 0.9;
      w.seen = false;
    }
    leave.n = n;
    if (leave.hit && n) puff(L[0].x, L[0].y, L[0].z, 14, 3.5);
  }

  function update(dt, S) {
    const now = ctx.time, d = last === null ? 0 : Math.min(0.1, Math.max(0, now - last)); last = now;
    const mode = S.mode, calm = S.calm ? 0.55 : 1, pull = clamp01(S.pull || 0);
    if (prevMode === 'fly' && mode !== 'fly') takeOff(S);
    if (mode === 'fly' && prevMode !== 'fly') wasHit = false;
    if (mode === 'nock' && prevMode !== 'nock' && prevMode !== 'fly') for (const w of W) w.seen = false;
    prevMode = mode;
    if (mode === 'fly') { flew.dx = S.dir.x; flew.dz = S.dir.z; flew.speed = Math.max(8, S.speed || 24); }
    clock += d * (mode === 'nock' ? 0.8 + 0.55 * pull : 1.15);                    // pulling the string makes them angrier
    const live = mode === 'nock' || mode === 'fly';
    const go = mode === 'fly' ? sm(0, 0.3, S.t) : 0;
    const big = (mode === 'nock' ? 1 : 1 - sm(0, 0.25, S.t)) * (1 - clamp01(S.third || 0)) * (1 - clamp01(S.hold || 0));
    let n = 0;
    if (live) for (let i = 0; i < N; i++) {
      if (!used(i)) continue;
      const w = W[i];
      const lag = w.nockLag + (w.lag - w.nockLag) * go; w.lagNow = lag;
      S.at(lag, at);
      // arrive: each wasp flies in from around the bow, one after the other
      const come = mode === 'nock' ? sm(w.born * 0.45, w.born * 0.45 + 0.55, S.k) : 1;
      const tight = 0.88 - 0.16 * pull + (0.12 + 0.16 * pull) * go;
      const ang = w.an + clock * w.orbit * (w.trail ? 0.8 : 1);
      const far = 1 + 2.4 * (1 - come) * (1 - come);
      const rad = w.rad * (w.trail ? 0.55 + 0.45 * go : tight) * far;
      const t = clock * w.f, p = w.p;
      // wander: two slow loops and a fast angry shake
      const wob = (w.trail ? 0.07 : 0.042) * calm, fast = 0.011 * calm * (1 + 0.7 * pull * (1 - go));
      let ox = Math.cos(ang) * rad + wob * (Math.sin(t * 11.3 + p[0]) + 0.6 * Math.sin(t * 19.1 + p[1])) + fast * Math.sin(t * 46 + p[2]);
      let oy = w.y * far * (w.trail ? 1 : tight) + wob * 0.75 * (Math.sin(t * 13.7 + p[3]) + 0.5 * Math.sin(t * 23.3 + p[4])) + fast * Math.sin(t * 53 + p[5]);
      let oz = Math.sin(ang) * rad + wob * (Math.sin(t * 9.7 + p[6]) + 0.6 * Math.sin(t * 17.9 + p[7])) + fast * Math.sin(t * 41 + p[3]);
      // bounce: the swarm flies apart and pulls together again in .35 s, each wasp as it reaches the wall
      let sc = 0;
      for (let b = 0; b < 4; b++) { const x = (now - bounces[b] - lag / Math.max(8, S.speed || 24)) / 0.35; if (x > 0 && x < 1) sc += Math.sin(Math.PI * x) * (1 - x) * 1.7; }
      const hx_ = (now - scatterHit) / 0.32; if (hx_ > 0 && hx_ < 1) sc += Math.sin(Math.PI * hx_) * (1 - hx_) * 1.5;
      if (sc > 0) { ox += Math.cos(w.an + p[0] * 0.3) * sc * 0.36 * calm; oz += Math.sin(w.an + p[0] * 0.3) * sc * 0.36 * calm; oy += (w.born - 0.35) * sc * 0.28 * calm; }
      let x = at.x + ox, y = at.y + Math.max(-0.3, Math.min(0.36, oy)), z = at.z + oz;
      let grow = 1;
      if (big > 0) {
        if (i < BIG) {
          const sl = SLOT[i], dl = Math.hypot(S.dir.x, S.dir.z) || 1, fx = S.dir.x / dl, fz = S.dir.z / dl, spread = 1 + 0.8 * (1 - come) * (1 - come);
          const across = sl[0] * spread + wob * 1.3 * (Math.sin(t * 7.1 + p[0]) + 0.5 * Math.sin(t * 13.3 + p[1])), ahead = sl[1] + wob * 1.8 * Math.sin(t * 8.3 + p[6]);
          x += (S.pos.x - fz * across + fx * ahead - x) * big; z += (S.pos.z + fx * across + fz * ahead - z) * big;
          y += (S.pos.y + 0.08 + wob * Math.sin(t * 13.7 + p[3]) - y) * big;
          grow = 1 + big * (0.42 / w.size - 1);
        } else grow = 1 - big;              // the rest join as the swarm takes off
      }
      // heading: down the path in flight; hovering, they keep turning toward the yard, restless
      const look = Math.sin(t * 5.1 + p[1]) * (0.75 - 0.3 * go) + Math.sin(t * 8.9 + p[4]) * 0.3 * (1 - go * 0.5);
      let dx = mode === 'fly' ? at.dx : S.dir.x, dz = mode === 'fly' ? at.dz : S.dir.z;
      const ll = Math.hypot(dx, dz) || 1; dx /= ll; dz /= ll;
      const c = Math.cos(look * (w.trail ? 0.6 : 0.8)), s = Math.sin(look * (w.trail ? 0.6 : 0.8));
      const tx = dx * c - dz * s, tz = dx * s + dz * c, ty = 0.22 * Math.cos(t * 13.7 + p[3]) - 0.1 * (1 - go);
      if (!w.seen) { w.hx = tx; w.hy = ty; w.hz = tz; w.seen = true; }
      const e = 1 - Math.exp(-d * 20);
      w.hx += (tx - w.hx) * e; w.hy += (ty - w.hy) * e; w.hz += (tz - w.hz) * e;
      w.x = x; w.y_ = y; w.z = z;
      w.wp = (w.wp + d * TAU * (21 + 5 * w.born + 5 * pull)) % TAU;
      w.sc = w.size * grow * sm(0, 0.35, come);
      const roll = 0.42 * Math.sin(t * 9.3 + p[6]) * calm;
      put(n++, x, y, z, w.sc, w.hx, w.hy, w.hz, roll, w.wp, 1);
    }
    // the leaving swarm: finish the last stretch, then burst (hit) or climb away (miss)
    if (leave.on) {
      const dur = leave.hit ? 0.85 : 1.3; let any = false;
      for (let i = 0; i < leave.n; i++) {
        const l = L[i], T = now - leave.t0, dl = l.lag / leave.speed, tau = T - dl;
        l.wp = (l.wp + d * TAU * 24) % TAU;
        let x, y, z, hx = l.hx, hy = l.hy, hz = l.hz, size = l.size;
        if (tau <= 0) { const m = T * leave.speed; x = l.x + l.dx * m; y = l.y; z = l.z + l.dz * m; any = true; }
        else {
          if (tau >= dur) continue;
          any = true;
          const D = leave.hit ? 3.4 : 1.1, ex = Math.exp(-D * tau), g = (1 - ex) / D, fwd = leave.hit ? 1.6 : 2.0;
          const buzz = Math.min(1, tau * 3) * (leave.hit ? 0.06 : 0.14) * calm;
          const climb = leave.hit ? 0.25 : 1.0;
          x = l.x + l.dx * (l.lag + fwd * g) + l.ux * g + buzz * (Math.sin(tau * 11 + l.p) - Math.sin(l.p));
          y = l.y + l.uy * g + climb * tau * tau + buzz * 0.6 * (Math.sin(tau * 15 + l.q) - Math.sin(l.q));
          z = l.z + l.dz * (l.lag + fwd * g) + l.uz * g + buzz * (Math.cos(tau * 9 + l.q) - Math.cos(l.q));
          const turn = sm(0, 0.16, tau), vx = l.ux * ex + l.dx * fwd * ex + buzz * 11 * Math.cos(tau * 11 + l.p), vy = l.uy * ex + 2 * climb * tau, vz = l.uz * ex + l.dz * fwd * ex - buzz * 9 * Math.sin(tau * 9 + l.q);
          const vl = Math.hypot(vx, vy, vz) || 1;
          hx += (vx / vl - hx) * turn; hy += (vy / vl - hy) * turn; hz += (vz / vl - hz) * turn;
          size *= 1 - sm(dur * 0.55, dur, tau);
        }
        put(n++, x, y, z, size, hx, hy, hz, 0.4 * Math.sin(T * 14 + l.p), l.wp, 1 - sm(dur * 0.5, dur, tau));
      }
      leave.on = any;
    }
    bg.instanceCount = wg.instanceCount = n;
    aP.needsUpdate = aQ.needsUpdate = aF.needsUpdate = true;
    bodies.visible = wings.visible = n > 0;
    // a thin wake of pollen-gold specks behind the stragglers
    if (mode === 'fly' && d > 0) {
      sinceMote += d * (S.calm ? 12 : 30);
      while (sinceMote >= 1) {
        sinceMote -= 1; const b = kit.ball();
        S.at(0.35 + rnd() * 1.7, at);
        kit.emit(kit.K.DOT, at.x + b[0] * 0.16, at.y + b[1] * 0.1, at.z + b[2] * 0.16, b[0] * 0.25, b[1] * 0.2, b[2] * 0.25, 0.32 + 0.25 * rnd(), AMBER, 0.016, mote);
      }
    }
  }

  const eventAt = (e, S) => (e && e.pos) || S.pos;
  return {
    root, update,
    start(S) { wasHit = false; bounces.fill(-9); scatterHit = -9; sinceMote = 0; },
    bounce(e, S) { bounces[bi] = ctx.time; bi = (bi + 1) % bounces.length; const p = eventAt(e, S); puff(p.x, p.y, p.z, 7, 1.8); },
    hit(e, S) { wasHit = true; scatterHit = ctx.time; const p = eventAt(e, S); puff(p.x, p.y, p.z, 16, 3.2); },
    cover(e, S) { scatterHit = ctx.time; const p = eventAt(e, S); puff(p.x, p.y, p.z, 8, 2); },
    end() {},
    setTier(t) { tier = t; },
  };
}

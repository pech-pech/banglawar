// Projectile look "String of butterflies" (slice 6, maker B). Nine butterflies follow the flight path like beads on a
// thread. One instanced draw (hinged fore and hind wings, body, antennae; wing edge, veins and spots cut in the shader)
// plus glitter from the kit's shared pool. Looks only: nothing here touches rules.
import * as THREE from 'three';

const N = 9, CAP = N * 2;                    // the string, plus the ones still fluttering away from the last shot
const GAP = 0.37, GAP_NOCK = 0.21;           // metres between neighbours
const SPAN0 = 0.54, SPAN1 = 0.39;            // wingspan from the aim camera, leader .. last; closer lenses get 22% less  // admin default: over the contract's .4 so 22 px/m still reads
const TAU = Math.PI * 2, FREE_LIFE = 1.6;
const PAL = [[0xff6a00, 0xffbe2a], [0x0a58ff, 0x30d4ff], [0xffc400, 0xfff06a], [0xff1f86, 0xff8fd0], [0x7a22ff, 0xc08cff], [0x00b874, 0x8dff9c], [0xf4231c, 0xff8438]]
  .map((p) => p.map((h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; }));

// wing outlines, (out from the body, forward), in half spans. Listed from the root along the front, round the tip, back to the root.
const FORE = { root: [0.03, 0.05], pts: [[0.07, 0.17], [0.28, 0.43], [0.55, 0.62], [0.82, 0.72], [0.96, 0.70], [1.02, 0.59], [0.95, 0.42], [0.88, 0.25], [0.80, 0.08], [0.62, -0.01], [0.38, -0.04], [0.06, -0.01]] };
const HIND = { root: [0.03, -0.01], pts: [[0.08, 0.05], [0.36, 0.05], [0.60, -0.03], [0.75, -0.18], [0.76, -0.37], [0.65, -0.54], [0.49, -0.66], [0.33, -0.63], [0.20, -0.50], [0.09, -0.32], [0.04, -0.09]] };

function makeGeometry() {
  const pos = [], w = [], idx = [];         // w = side, part (0 fore, 1 hind, 2 body, 3 antenna), radius 0..1 from wing root, place along the outline 0..1
  const v = (x, y, z, side, part, r, a) => { pos.push(x, y, z); w.push(side, part, r, a); return pos.length / 3 - 1; };
  for (const side of [-1, 1]) for (const [part, shape] of [[1, HIND], [0, FORE]]) {
    const n = shape.pts.length, [rx, rv] = shape.root, c = v(rx, 0, rv, side, part, 0, 0.5);
    let mid = [], out = [];
    for (let i = 0; i < n; i++) {
      const [x, z] = shape.pts[i], a = i / (n - 1);
      mid.push(v(rx + (x - rx) * 0.55, 0, rv + (z - rv) * 0.55, side, part, 0.55, a));
      out.push(v(rx + (x - rx) * 1.08, 0, rv + (z - rv) * 1.08, side, part, 1.08, a));
    }
    // the fan's centre needs the same "a" as its two rim points, or the veins bend: one centre vertex per slice
    for (let i = 0; i < n - 1; i++) {
      const cc = i ? v(rx, 0, rv, side, part, 0, (i + 0.5) / (n - 1)) : c;
      idx.push(cc, mid[i], mid[i + 1], mid[i], out[i], out[i + 1], mid[i], out[i + 1], mid[i + 1]);
    }
  }
  // body: a slim spindle, head at +z
  const Z = [-0.54, -0.40, -0.18, -0.03, 0.10, 0.21, 0.29, 0.36], R = [0.004, 0.05, 0.062, 0.036, 0.074, 0.046, 0.062, 0.012], SIDES = 6;
  const base = pos.length / 3;
  for (let j = 0; j < Z.length; j++) for (let k = 0; k < SIDES; k++) {
    const a = (k / SIDES) * TAU; v(Math.cos(a) * R[j], Math.sin(a) * R[j], Z[j], Math.sin(a), 2, Math.cos(a), j / (Z.length - 1));
  }
  for (let j = 0; j < Z.length - 1; j++) for (let k = 0; k < SIDES; k++) {
    const a = base + j * SIDES + k, b = base + j * SIDES + ((k + 1) % SIDES);
    idx.push(a, b, b + SIDES, a, b + SIDES, a + SIDES);
  }
  for (const s of [-1, 1]) {               // antennae with a club end
    const a = v(s * 0.02, 0.03, 0.33, s, 3, 0, 0), b = v(s * 0.045, 0.03, 0.32, s, 3, 0, 0), c = v(s * 0.20, 0.13, 0.68, s, 3, 0, 0), d = v(s * 0.22, 0.13, 0.67, s, 3, 0, 0);
    idx.push(a, b, d, a, d, c);
    const e = v(s * 0.182, 0.13, 0.69, s, 3, 1, 0), f = v(s * 0.215, 0.14, 0.75, s, 3, 1, 0), g = v(s * 0.243, 0.13, 0.69, s, 3, 1, 0), h = v(s * 0.21, 0.12, 0.65, s, 3, 1, 0);
    idx.push(e, f, g, e, g, h);
  }
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aW', new THREE.Float32BufferAttribute(w, 4));
  g.setIndex(idx);
  return g;
}

const VS = /* glsl */`
in vec4 aW, aPos, aRot; in vec3 aFlap, aC1, aC2;      // aPos: xyz, half span. aRot: yaw, pitch, roll, alpha. aFlap: fore angle, hind angle, tip lag
uniform float uHold;
out vec2 vP; out vec4 vW; out vec3 vC1, vC2, vN, vView; out float vA;
void main(){
  float side = aW.x, part = aW.y; vec3 q = position, n = vec3(0., 1., 0.);
  vP = vec2(position.x, position.z); vW = aW;
  if (part < 1.5) {                                   // hinged on the body axis; the tip lags behind the stroke, so the wing bends
    float th = (part < .5 ? aFlap.x : aFlap.y) - aFlap.z*q.x*q.x;
    q = vec3(side*(.025 + q.x*cos(th)), q.x*sin(th) + (part < .5 ? .012 : 0.), q.z);
    n = vec3(-side*sin(th), cos(th), 0.);
  } else if (part < 2.5) n = normalize(vec3(position.xy, 0.) + vec3(0., 1e-4, 0.));
  float cy = cos(aRot.x), sy = sin(aRot.x), cp = cos(aRot.y), sp = sin(aRot.y), cr = cos(aRot.z), sr = sin(aRot.z);
  vec3 f = vec3(sy*cp, sp, cy*cp), r0 = vec3(cy, 0., -sy), u0 = cross(f, r0), r = r0*cr + u0*sr, u = u0*cr - r0*sr;
  mat3 M = mat3(r, u, f);
  vec3 p = aPos.xyz + M*q*aPos.w; vN = M*n; vView = cameraPosition - p; vC1 = aC1; vC2 = aC2;
  vec4 mv = viewMatrix*vec4(p, 1.);
  vA = aRot.w*mix(1., smoothstep(.55, 1.35, -(viewMatrix*vec4(aPos.xyz, 1.)).z), uHold);   // never a wing across the tail lens
  gl_Position = projectionMatrix*mv;
}`;

const FS = /* glsl */`
precision highp float;
uniform vec3 uSun, uSunD, uSky;
in vec2 vP; in vec4 vW; in vec3 vC1, vC2, vN, vView; in float vA; out vec4 o;
float spot(vec2 c, float rad, float e){ return 1. - smoothstep(rad - e, rad + e, length(vP - c)); }
void main(){
  float part = vW.y; vec3 V = normalize(vView), N = normalize(vN); if (dot(N, V) < 0.) N = -N;
  float thru = pow(max(dot(-V, uSunD), 0.), 3.);      // sun behind: the thin wing glows
  float lit = max(dot(N, uSunD), 0.);
  vec3 col; float al = 1.;
  if (part < 1.5) {
    float r = vW.z, a = vW.w, px = max(length(fwidth(vP)), .004), fw = max(fwidth(r), .004);
    float edge = 1. - (part > .5 ? .05 : .025)*(1. - abs(sin(a*25.1327)));       // scalloped rim
    al = 1. - smoothstep(edge - fw, edge + fw, r); if (al < .02) discard;
    vec3 dark = vC1*.035 + vec3(.012, .006, .022);
    col = mix(vC1*.82, vC2, smoothstep(.18, .68, r));
    col = mix(col, vC2*.7 + .34, (1. - smoothstep(.0, .2, abs(r - .5)))*.35);        // pale band across the middle
    col = mix(vC1*.16 + dark, col, smoothstep(.06, .34, r));                        // dusky root
    float near = clamp(1.6 - px*14., 0., 1.);                                         // fine lines go when they would only shimmer
    float cell = abs(fract(a*6.) - .5), vein = 1. - smoothstep(0., fwidth(a*6.) + .035, (.5 - cell)*(.35 + r) - .022*(1.2 - r));
    col = mix(col, dark, vein*.8*smoothstep(.12, .35, r)*(.35 + .65*near));
    float band = edge - .19 - (part < .5 ? .1*smoothstep(.55, .2, abs(a - .38)) : 0.) + .03*abs(cos(a*18.85));
    float bd = smoothstep(band - fw, band + fw, r); col = mix(col, dark, bd);
    float d = length(vec2((fract(a*14.) - .5)*.55, (r - (edge - .085))*4.6));
    col = mix(col, vec3(1.15, 1.08, .95), (1. - smoothstep(.13, .25, d))*bd*near);    // pearl dots in the dark border
    col = mix(col, vC2*.45 + .2, smoothstep(edge - .04, edge - .018, r)*.42);        // hair-thin pale rim: reads on black
    if (part < .5) {                                                                   // fore wing: two pale windows near the tip, a dark eye
      col = mix(col, vec3(1.1, 1., .82), max(spot(vec2(.77, .52), .062, px), spot(vec2(.83, .40), .04, px)));
      col = mix(col, dark, spot(vec2(.50, .30), .065, px));
    } else {                                                                           // hind wing: an eye spot
      vec2 e = vec2(.46, -.36);
      col = mix(col, dark, spot(e, .14, px)); col = mix(col, vC2*.5 + vec3(.55, .42, .1), spot(e, .10, px));
      col = mix(col, dark, spot(e, .062, px)); col = mix(col, vec3(1.2), spot(e + vec2(.028, .028), .024, px));
    }
    float under = gl_FrontFacing == (vW.x > 0.) ? 1. : 0.;
    col *= mix(.9, 1., under)*(.74 + .2*lit + uSky*.2) + uSun*.035*lit;
    col += vC2*thru*.55*(1. - bd);
    col += vC2*pow(max(dot(reflect(-V, N), uSunD), 0.), 14.)*.5*(1. - bd);
  } else {
    float ring = part < 2.5 ? .5 + .5*cos(vW.w*44.) : 0.;
    col = vec3(.028, .016, .03) + vec3(.09, .06, .045)*ring*step(vW.w, .45) + (uSky*.2 + uSun*.045)*pow(1. - abs(dot(N, V)), 2.);
    if (part < 2.5) col += vec3(.16, .11, .07)*max(vW.z, 0.)*lit;
    else col += vec3(.34, .2, .08)*vW.z;                                                // golden antenna clubs
  }
  al *= vA; if (al < .02) discard;
  o = vec4(col*al, al);
}`;

const fr = (x) => x - Math.floor(x);
const sm = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const turn = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;

export function createLook(ctx, kit) {
  const U = ctx.U, K = kit.K;
  const geo = makeGeometry();
  const attr = (name, size) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(CAP * size), size); a.setUsage(THREE.DynamicDrawUsage); geo.setAttribute(name, a); return a; };
  const aPos = attr('aPos', 4), aRot = attr('aRot', 4), aFlap = attr('aFlap', 3), aC1 = attr('aC1', 3), aC2 = attr('aC2', 3);
  const attrs = [aPos, aRot, aFlap, aC1, aC2];
  geo.instanceCount = 0;
  const uHold = { value: 0 };
  const mat = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VS, fragmentShader: FS, side: THREE.DoubleSide, fog: false,
    uniforms: { uSun: U.uSunCol, uSunD: U.uSunDir, uSky: U.uSkyCol, uHold },
    transparent: true, depthWrite: true,      // depth on: nine solid little bodies must hide each other in the right order
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });
  const root = new THREE.Mesh(geo, mat); root.name = 'look-butterflies'; root.frustumCulled = false; root.renderOrder = 10; root.matrixAutoUpdate = false; root.layers.enable(1);

  // one record per butterfly: the live string, and the freed ones
  const rec = () => ({ x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, span: 0.4, alpha: 0, ph: 0, th: 0, th2: 0, lag: 0, c1: PAL[0][0], c2: PAL[0][1], r1: 0, r2: 0, r3: 0, r4: 0, emit: 0, ds: -1, g: 0,
    vx: 0, vy: 0, vz: 0, yaw1: 0, age: 0, x0: 0, y0: 0, z0: 0, yaw0: 0, a0: 0, on: false });
  const live = Array.from({ length: N }, rec), free = Array.from({ length: N }, rec);
  const P = {}, A = {}, B = {}, col = [1, 1, 1];
  const bumps = [-9, -9, -9]; let bumpI = 0, mode = 'idle', gone = false, seeded = false;

  function reseed(seed) {
    const r = kit.rng((seed ^ 0xb077e5) >>> 0), off = Math.floor(r() * PAL.length), step = 1 + Math.floor(r() * (PAL.length - 1));
    for (let i = 0; i < N; i++) {
      const b = live[i], p = PAL[(off + i * step) % PAL.length];
      b.c1 = p[0]; b.c2 = p[1]; b.r1 = r(); b.r2 = r(); b.r3 = r(); b.r4 = r(); b.ph = i * 0.95 + r() * 0.7; b.emit = r(); b.ds = -1; b.g = 0;
    }
    seeded = true;
  }

  function glitter(b, n, spread, up, life) {
    for (let k = 0; k < n; k++) {
      const d = kit.ball();
      const m = fr(b.r1 * 7.13 + b.emit * 3.7 + k * 0.381), gold = m > 0.62;
      col[0] = gold ? 1.5 : b.c2[0] * 1.4 + 0.08; col[1] = gold ? 0.85 : b.c2[1] * 1.4 + 0.06; col[2] = gold ? 0.16 : b.c2[2] * 1.4 + 0.08;
      kit.emit(K.DOT, b.x + d[0] * 0.07, b.y + d[1] * 0.05 - 0.02, b.z + d[2] * 0.07,
        d[0] * spread, d[1] * spread * 0.6 + up, d[2] * spread, life * (0.6 + 0.7 * fr(m * 5.3)), col, 0.013 + 0.018 * fr(m * 9.1), { drag: 2.2, grav: 0.45, spin: 3, floor: true });
    }
  }

  /** Everybody still with the string lets go: flutter apart and up, fading. */
  function release() {
    if (gone) return;
    gone = true;
    for (let i = 0; i < N; i++) {
      const b = live[i]; if (b.alpha < 0.02) { free[i].on = false; continue; }
      const f = Object.assign(free[i], b), side = (i % 2 ? 1 : -1), rx = Math.cos(b.yaw), rz = -Math.sin(b.yaw), out = side * (0.5 + 1.1 * b.r2), along = (b.r3 - 0.35) * 1.5;
      f.x0 = b.x; f.y0 = b.y; f.z0 = b.z; f.a0 = b.alpha; f.yaw0 = b.yaw;
      f.vx = rx * out + Math.sin(b.yaw) * along; f.vz = rz * out + Math.cos(b.yaw) * along; f.vy = 0.55 + 0.9 * b.r4;
      f.yaw1 = Math.atan2(f.vx, f.vz); f.age = 0; f.on = true;
      glitter(b, kit.count(3), 0.7, 0.3, 0.8);
    }
  }

  function put(j, b) {
    const i4 = j * 4, i3 = j * 3;
    aPos.array[i4] = b.x; aPos.array[i4 + 1] = b.y; aPos.array[i4 + 2] = b.z; aPos.array[i4 + 3] = b.span * 0.5;
    aRot.array[i4] = b.yaw; aRot.array[i4 + 1] = b.pitch; aRot.array[i4 + 2] = b.roll; aRot.array[i4 + 3] = b.alpha;
    aFlap.array[i3] = b.th; aFlap.array[i3 + 1] = b.th2; aFlap.array[i3 + 2] = b.lag;
    for (let k = 0; k < 3; k++) { aC1.array[i3 + k] = b.c1[k]; aC2.array[i3 + k] = b.c2[k]; }
  }

  // phase -> wing angle: a quick clap up, a slower open downstroke, so the wings are seen spread more than closed
  function flap(b, mid, amp) {
    const s = Math.sin(b.ph + 0.45 * Math.sin(b.ph));
    b.th = mid + amp * s;
    const s2 = Math.sin(b.ph - 0.5 + 0.45 * Math.sin(b.ph - 0.5));
    b.th2 = mid * 0.8 + amp * 0.82 * s2;
    b.lag = 0.3 * amp * Math.cos(b.ph + 0.45 * Math.sin(b.ph));
  }

  // the point d metres behind the tip; d < 0 is ahead of it, read off the flight's own segments so it turns at the walls too
  function along(S, d, o) {
    const segs = S.path?.segs;
    if (d >= 0) return S.at(d, o);
    if (S.mode !== 'fly' || !segs) { S.at(0, o); o.x -= o.dx * d; o.z -= o.dz * d; return o; }   // on the string: straight on
    const s = Math.min(S.s - d, S.path.len); let k = segs.length - 1;
    while (k > 0 && segs[k].s0 > s) k--;
    const g = segs[k]; o.x = g.x + g.dx * (s - g.s0); o.z = g.z + g.dz * (s - g.s0); o.dx = g.dx; o.dz = g.dz; o.y = S.pos.y;
    return o;
  }

  function string(dt, S) {
    const fly = S.mode === 'fly', t = ctx.time, go = fly ? sm(0, 0.4, S.t) : 0, calm = S.calm ? 0.45 : 1, hold = S.hold || 0, third = S.third || 0;
    const gap = (GAP_NOCK + (GAP - GAP_NOCK) * go) * (1 - 0.4 * hold);
    // on the string under the aim camera (far up, looking down) the butterflies are drawn about twice the size, open, and in
    // two files either side of the aim line; after release they gather into the string within a quarter second
    const big = (fly ? 1 - sm(0, 0.25, S.t) : 1) * (1 - third) * (1 - hold);
    for (let i = 0; i < N; i++) {
      const b = live[i], u = i / (N - 1), side = i % 2 ? 1 : -1;
      const d = (0.1 + i * gap - 0.85 * hold) * (1 - big) + (-1.05 + i * 0.27 + (b.r3 - 0.5) * 0.16) * big;   // the tail lens sits close: the leaders run on ahead so the string is in frame
      // position rounded over a short stretch, heading from the two ends of it: corners are flown as a curve
      along(S, d, P); along(S, d - 0.16, A); along(S, d + 0.16, B);
      let x = P.x * 0.4 + (A.x + B.x) * 0.3, z = P.z * 0.4 + (A.z + B.z) * 0.3;
      let hx = A.x - B.x, hz = A.z - B.z; const hl = Math.hypot(hx, hz);
      if (hl > 1e-4) { hx /= hl; hz /= hl; } else { hx = P.dx; hz = P.dz; }
      const rx = hz, rz = -hx;                                      // to the butterfly's side
      const w1 = t * (3.1 + 1.6 * b.r1) - i * 0.7, w2 = t * (4.3 + 1.2 * b.r2) - i * 1.1, sw = Math.sin(w1), cw = Math.cos(w1);
      const zig = (i % 2 ? 1 : -1) * (0.015 + 0.13 * Math.max(hold, third)) * Math.min(1, i / 2);
      const snake = Math.sin(d * 2.7 - t * 4.2) * 0.1 * sm(0, 0.35, u) * go;     // the thread itself ripples, head steady
      const lat = (sw * (0.035 + 0.045 * u) * (0.35 + 0.65 * go) + zig + snake) * calm * (1 - big) + (side * (0.63 - 0.13 * u + 0.16 * b.r1) + sw * 0.03 * calm) * big;
      let bx = 0, by = 0, bz = 0;
      for (let k = 0; k < 3; k++) {                                 // a knock (target, hedge) opens the string, and it closes again
        const q = (t - bumps[k]) / 0.24; if (q <= 0 || q > 5) continue;
        const env = q * q * Math.exp(2 - 2 * q), an = b.r3 * TAU + k * 2.1 + i * 2.4;
        bx += Math.cos(an) * 0.3 * env; by += (0.12 + 0.24 * b.r4) * env; bz += Math.sin(an) * 0.3 * env;
      }
      const flapHz = (1.1 + (6.2 + 1.6 * b.r2 - 1.1) * go + (S.pull || 0) * (1 - go) * 1.2) * (S.calm ? 0.65 : 1);
      b.ph += dt * flapHz * TAU;
      flap(b, (0.95 - 0.62 * go) * (1 - big) + 0.28 * big, (0.3 + 0.6 * go) * (1 - big) + 0.42 * big);   // spread while big: folded wings are specks from above
      b.x = x + rx * lat + bx;
      b.z = z + rz * lat + bz;
      b.y = P.y + 0.12 * hold + 0.3 * big + (Math.sin(w2) * 0.05 * (0.4 + 0.6 * go) - Math.cos(b.ph) * 0.018 * go) * calm + by - third * u * 0.36 + third * Math.sin(i * 2.4) * 0.06;   // behind the bow the string is seen end on: let it hang in a slope
      b.yaw = Math.atan2(hx, hz) + cw * 0.3 * calm * (0.4 + 0.6 * go) + (1 - go) * side * (0.55 - 0.3 * big) + (b.r2 - 0.5) * 0.7 * big;
      b.pitch = 0.42 + 0.1 * Math.sin(w2 + 1.3) + 0.08 * Math.sin(b.ph) * go;
      b.roll = -cw * 0.3 * calm + (i % 2 ? 0.14 : -0.14);
      // grow-in one after another; a quick release finishes it in flight instead of popping
      b.g = S.mode === 'nock' ? Math.max(0, Math.min(1, S.k * 2.2 - i * 0.13)) : Math.min(1, b.g + dt * 4);
      const grow = b.g * (1 + 0.5 * (1 - b.g) * b.g), alpha = sm(0, 0.5, b.g);
      b.span = (SPAN0 + (SPAN1 - SPAN0) * u) * grow * (1 - 0.22 * Math.max(hold, third)) * (1 + 0.95 * big); b.alpha = alpha;
      if (fly) {
        b.emit += dt * 9 * kit.count(10) / 10;
        if (b.emit >= 1) { const n = Math.floor(b.emit); b.emit -= n; glitter(b, Math.min(n, 2), 0.18, 0.05, 0.75); }
        const ds = S.s - d;                                         // passing a corner: a little burst, one after the other
        if (b.ds >= 0 && S.path) { const segs = S.path.segs; for (let k = 1; k < segs.length; k++) if (b.ds < segs[k].s0 && ds >= segs[k].s0) { glitter(b, kit.count(5), 0.9, 0.35, 0.6); break; } }
        b.ds = ds;
      }
    }
  }

  function update(dt, S) {
    uHold.value = S.hold || 0;
    if (S.mode === 'nock' && mode === 'fly') release();           // next shot nocked at once: the old string still gets to leave
    if (S.mode === 'nock' || S.mode === 'fly') {
      if (!seeded || (mode !== S.mode && mode !== 'nock' && mode !== 'fly')) { reseed(S.seed); gone = false; }
      if (S.mode === 'nock') gone = false;
      if (!gone) string(dt, S);
    } else if (mode === 'fly') release();
    mode = S.mode;

    let n = 0;
    if ((mode === 'nock' || mode === 'fly') && !gone) for (let i = N - 1; i >= 0; i--) if (live[i].alpha > 0.01) put(n++, live[i]);
    for (let i = 0; i < N; i++) {
      const f = free[i]; if (!f.on) continue;
      f.age += dt; const a = f.age; if (a >= FREE_LIFE) { f.on = false; continue; }
      const q = (1 - Math.exp(-2.2 * a)) / 2.2, wob = Math.min(1, a * 3), w = a * (6 + 3 * f.r1) + f.r2 * TAU;
      f.x = f.x0 + f.vx * q + (Math.sin(w) - Math.sin(f.r2 * TAU)) * 0.08 * wob;
      f.z = f.z0 + f.vz * q + (Math.cos(w * 0.8) - Math.cos(f.r2 * TAU * 0.8)) * 0.08 * wob;
      f.y = f.y0 + f.vy * (a * a) / (a + 0.3) + Math.sin(w * 1.7) * 0.05 * wob;
      f.ph += dt * (8 + 2 * f.r3) * TAU * (ctx.reduced ? 0.65 : 1);
      const k = sm(0, 0.25, a), th = f.th, th2 = f.th2;
      flap(f, 0.35, 0.9); f.th = th * (1 - k) + f.th * k; f.th2 = th2 * (1 - k) + f.th2 * k;   // picks up from the pose it left in
      f.yaw = turn(f.yaw0, f.yaw1 + Math.sin(w) * 0.4, sm(0, 0.55, a));
      f.alpha = f.a0 * (1 - sm(0.6, FREE_LIFE, a));
      const th0 = f.th, th20 = f.th2; put(n++, f); f.th = th0; f.th2 = th20;
    }
    geo.instanceCount = n;
    if (n) for (let k = 0; k < attrs.length; k++) attrs[k].needsUpdate = true;
  }

  const knock = () => { bumps[bumpI] = ctx.time; bumpI = (bumpI + 1) % 3; };
  const burst = (n, spread, up) => { if (!gone) for (let i = 0; i < N; i++) if (live[i].alpha > 0.1) glitter(live[i], kit.count(n), spread, up, 0.9); };

  return {
    root,
    update,
    start(S) {
      if (!seeded || (mode !== 'nock')) reseed(S.seed);
      gone = false; mode = 'fly'; bumps.fill(-9);
      for (let i = 0; i < N; i++) live[i].ds = -1;
      burst(3, 0.6, 0.25);
    },
    bounce(e) {
      const n = kit.count(10);                                     // a puff of dust off the wall; each butterfly adds its own as it turns
      for (let i = 0; i < n; i++) {
        const d = kit.ball(), c = live[i % N].c2;
        col[0] = c[0] * 1.3 + 0.15; col[1] = c[1] * 1.3 + 0.1; col[2] = c[2] * 1.3 + 0.08;
        kit.emit(K.DOT, e.pos.x, e.pos.y, e.pos.z, e.n.x * 0.8 + d[0], d[1] * 0.8 + 0.4, e.n.z * 0.8 + d[2], 0.5 + 0.4 * fr(i * 0.618), col, i % 4 ? 0.02 : 0.034, { drag: 3, grav: 0.8, spin: 4 });
      }
    },
    hit(e, S) {
      knock(); burst(4, 1.3, 0.6);
      if (e.last) release();          // the yard is clear: off they go
    },
    cover() { knock(); burst(2, 0.9, 0.4); },
    end() { release(); },
    setTier() {},
  };
}

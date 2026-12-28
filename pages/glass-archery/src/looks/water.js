// Glass Archery look "Water" (slice 6, owner H): one continuous jet of water. 2 draws of its own + the kit pool.
// The jet is a tube of N rings; the CPU places the rings on the flown path (S.at, rounded at the bounces), the GPU
// expands them and shades the water (fake refraction and fresnel, no frame buffer read). Behind the bow the stream is
// slimmer; under the tail lens it is half as thick, weaves, and is drawn TAIL_LEAD ahead of the true tip. The splash crowns are 3
// instanced collars, a closed form of the time they were born, so they live on after the shot.
import * as THREE from 'three';

const N = 48, M = 20;                 // rings along the jet, sides round it
const HEAD = 0.33, BODY = 0.18;       // radius of the head bulge and of the stream behind it
const LEN = 3.7;                      // full length of the jet, m
const TAIL_LEAD = 1.35;               // m the drawn tip runs ahead of the true one under the tail camera (as fire.js)
const CROWNS = 3, CSEG = 40, CROW = 4, CLIFE = 0.62;
const DROP_C = [0.07, 0.42, 0.9], PALE = [0.5, 0.8, 1], FOAM = [0.8, 0.93, 1], MIST_C = [0.75, 1.1, 1.6];
const UP = new THREE.Vector3(0, 1, 0);

const NOISE = /* glsl */`
float h31(vec3 p){ p = fract(p*.3183099 + vec3(.1, .2, .3)); p *= 17.; return fract(p.x*p.y*p.z*(p.x + p.y + p.z)); }
float vn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3. - 2.*f);
  return mix(mix(mix(h31(i), h31(i + vec3(1,0,0)), f.x), mix(h31(i + vec3(0,1,0)), h31(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(h31(i + vec3(0,0,1)), h31(i + vec3(1,0,1)), f.x), mix(h31(i + vec3(0,1,1)), h31(i + vec3(1,1,1)), f.x), f.y), f.z); }
`;

const JV = /* glsl */`
precision highp float;
uniform vec4 uA[${N}], uB[${N}]; uniform float uT, uLen, uImp;
out vec3 vW, vN; out vec4 vD; out float vZ;          // vD: metres behind the tip, round-the-jet x, y, radius
void main(){
  int i = int(position.x + .5); float th = position.y;
  vec4 a = uA[i], b = uB[i];
  float d = uLen*pow(position.x/${(N - 1).toFixed(1)}, 1.45);
  vec3 F = vec3(b.x, 0., b.y), side0 = vec3(-b.y, 0., b.x), side = side0*b.z;
  vec3 rad = side*cos(th) + vec3(0., sin(th), 0.);
  float cx = dot(rad, side0), cy = rad.y;
  // the skin is never still: two travelling swells round the section, and a jelly ring after a bounce
  float live = smoothstep(.03, .25, d);
  float sw = .11*sin(2.*atan(cy, cx) + d*5.2 - uT*13.) + .07*sin(3.*atan(cy, cx) - d*8. + uT*17.) + uImp*.3*sin(d*11. - uT*30.)*exp(-d*.8);
  float r = a.w*(1. + sw*live);
  vec3 p = a.xyz + rad*r;
  vN = normalize(rad + F*b.w);
  vW = p; vD = vec4(d, cx, cy, a.w);
  vec4 mv = viewMatrix*vec4(p, 1.); vZ = -mv.z;
  gl_Position = projectionMatrix*mv;
}`;

const JF = /* glsl */`
precision highp float;
uniform float uT, uHold, uLen, uFlow, uFade, uAlong; uniform vec3 uSunDir, uSkyCol;
in vec3 vW, vN; in vec4 vD; in float vZ; out vec4 o;
${NOISE}
void main(){
  float near = smoothstep(mix(.45, .8, uHold), mix(1.2, 1.75, uHold), vZ)*uFade; if (near < .02) discard;
  float d = vD.x; vec2 ring = normalize(vD.yz + vec2(1e-5, 0.));
  vec3 V = normalize(cameraPosition - vW), N = normalize(vN); if (dot(N, V) < 0.) N = reflect(N, V);
  float flow = d - uFlow;                              // texture runs backwards along the jet
  vec2 sk = ring*(.25 + max(vD.w, .24*uHold)*4.);                     // noise laid on the skin itself: no pinwheel at the tip
  float n1 = vn(vec3(sk*1.4, flow*2.6)), n2 = vn(vec3(sk*2.6 + 7., flow*5.4 + n1*1.5));
  // ripples bend the normal, so every highlight swims
  vec3 bump = vec3(vn(vec3(sk*2., flow*4.3 + 11.)), vn(vec3(sk*2. + 5., flow*4.3)), vn(vec3(sk*2. + 9., flow*4.3 + 3.))) - .5;
  vec3 Nb = normalize(N + bump*.55);
  float nv = clamp(dot(N, V), 0., 1.), nvb = clamp(dot(Nb, V), 0., 1.);

  // body: deep where the eye looks along the skin, bright aqua where it looks through the middle
  vec3 c = mix(vec3(.004, .06, .3), vec3(.006, .2, .62), smoothstep(.25, .95, nvb));
  // fake refraction: light bent through the jet gathers on the far, lower side
  float ang0 = atan(ring.y, ring.x);
  vec3 T = refract(-V, Nb, .75);
  float through = pow(clamp(dot(T, normalize(vec3(.25, -.75, -.35)))*.5 + .5, 0., 1.), 4.);
  c += vec3(.015, .42, .58)*through*.8;
  c += vec3(.05, .42, .7)*smoothstep(.56, .8, n1)*smoothstep(.2, .8, nv)*.7;        // moving caustic veils
  c *= 1. - .35*smoothstep(.52, .2, n1)*nv;
  // fresnel: the skin mirrors the sky
  vec3 Rf = reflect(-V, Nb);
  vec3 sky = mix(vec3(.05, .2, .42), vec3(.45, .66, .92) + uSkyCol*.08, smoothstep(-.15, .65, Rf.y));
  float fr = pow(1. - nvb, 2.2);
  c = mix(c, sky, clamp(fr*.9, 0., .75)*smoothstep(-.3, .5, Rf.y));
  // the dark blue edge
  float aa = fwidth(nv);
  float edge = 1. - smoothstep(.24 + aa*.5, .48 + aa*1.6, nv);
  c = mix(c, vec3(.003, .018, .12), edge*.94*(1. - .5*uAlong*smoothstep(.2, .6, d)));    // seen end on, no stacked dark rings
  // a bright thread just inside the edge, on the lower side (light leaving the water)
  float thread = smoothstep(.4, .52, nv)*(1. - smoothstep(.55, .72, nv))*smoothstep(.25, -.6, N.y);
  c = mix(c, vec3(.24, .8, 1.05), thread*.8);
  // from behind the eye runs along the skin and would see only deep blue: lift it to the look of the side-on stream
  float B = max(uAlong, uHold);
  c = mix(c, vec3(.025, .42, .86) + vec3(.1, .3, .25)*smoothstep(.45, .75, n1), B*.3*(1. - edge*.7));
  c = mix(c, vec3(.004, .07, .34), uHold*smoothstep(.5, .25, n1)*(1. - edge));                      // dark troughs between the bright veils
  c = mix(c, vec3(.8, .95, 1.05), uHold*smoothstep(.6, .75, vn(vec3(sk*2.2 + 3., flow*9.)))*(1. - edge));   // froth, so it is not a smooth hose
  c = mix(c, vec3(.55, .82, 1.), B*smoothstep(.62, .9, sin(ang0*3. + flow*9. + n1*5.))*smoothstep(.35, .7, n2)*(1. - edge));
  float a = mix(.84, .97, edge);

  // highlights: one from over the viewer's shoulder, one from the low sun
  vec3 L = normalize((vec4(-.5, .65, .55, 0.)*viewMatrix).xyz);
  float h1 = max(dot(Nb, normalize(L + V)), 0.), h2 = max(dot(Nb, normalize(uSunDir + V)), 0.);
  float spec = smoothstep(.945, .985, h1) + .7*smoothstep(.96, .995, h2);
  float glide = pow(h1, 7.)*smoothstep(.55, .68, n2);                                 // long broken glints sliding back
  // foam: thin lines wound round the stream, froth on the brow of the head and where the tail breaks up
  float ang = ang0;
  float line = smoothstep(.83, .97, sin(ang*2. + flow*6.5 + n1*4.))*smoothstep(.42, .68, n2)*smoothstep(.3, .8, d);
  float brow = smoothstep(.2, .02, d + (n2 - .5)*.22)*smoothstep(.35, .62, n2);
  float froth = smoothstep(.56, .72, n2)*smoothstep(uLen*.45, uLen*.95, d);
  float foam = clamp(max(max(line, brow*.9), froth*.9), 0., 1.)*(1. - edge*.8);
  c = mix(c, vec3(.62, .8, .93), foam);
  a = max(a, foam*.96);

  vec3 hi = vec3(.8, .92, 1.0)*spec*(1. - edge*.6) + vec3(.25, .48, .66)*glide*(1. - edge);
  o = vec4(c*a + hi, a)*near;
}`;

const CV = /* glsl */`
precision highp float;
in vec4 aP, aN;                                        // position: angle 0..1, height 0..1 | centre t0 | axis scale
uniform float uT, uHold; out vec2 vUv; out vec4 vX; out vec3 vW;
void main(){
  float k = (uT - aP.w)/${CLIFE.toFixed(2)}; gl_Position = vec4(3., 3., 3., 1.); vUv = position.xy; vX = vec4(0.); vW = vec3(0.);
  if (k < 0. || k >= 1.) return;
  vec3 n = normalize(aN.xyz), b = normalize(abs(n.y) > .9 ? cross(n, vec3(0., 0., 1.)) : cross(vec3(0., 1., 0.), n)), g = cross(n, b);
  float a = position.x*6.28318 + fract(aP.w*7.31)*6.28, v = position.y, s = aN.w;
  float open = 1. - (1. - k)*(1. - k);
  float rad = s*(.1 + .4*open + v*v*(.1 + .28*k));
  float up = s*.5*v*sin(3.14159*min(1., .2 + k*.85))*(.85 + .15*sin(a*3. + aP.w*13.));
  vec3 p = aP.xyz + (b*cos(a) + g*sin(a))*rad + n*up;
  p.y = max(p.y - .5*s*k*k, .02);
  vW = p; vec4 mv = viewMatrix*vec4(p, 1.);
  vX = vec4(k, smoothstep(mix(.4, 1.3, uHold), mix(1.3, 2.4, uHold), -mv.z), fract(aP.w*3.77), 0.);
  gl_Position = projectionMatrix*mv;
}`;

const CF = /* glsl */`
precision highp float;
in vec2 vUv; in vec4 vX; in vec3 vW; out vec4 o;
${NOISE}
void main(){
  float k = vX.x, u = vUv.x, v = vUv.y;
  float q = u*9. + vX.z, id = floor(mod(q, 9.)), f = fract(q) - .5;
  float tip = pow(max(0., 1. - abs(f)*2.), 2.2), hh = h31(vec3(id, vX.z*31., 1.));
  float top = .42 + tip*(.26 + .2*hh);                 // the jagged lip of the crown
  float e = top - v, aa = max(fwidth(e), .012);
  float m = smoothstep(0., aa, e);
  vec2 bead = vec2(f*.62, v - (top + .07 + .1*hh*k));   // a bead thrown off each tip
  float bd = length(bead) - (.075 - .035*k), bm = smoothstep(aa, -aa, bd);
  if (m + bm < .01) discard;
  float n = vn(vec3(u*38., v*4. - k*7., vX.z*9.));
  vec3 c = mix(vec3(.006, .09, .4), vec3(.02, .36, .76), smoothstep(.1, .8, v + (n - .5)*.5));
  float lip = 1. - smoothstep(.035, .09, e);
  c = mix(c, vec3(.55, .82, 1.), max(lip, smoothstep(.7, .84, n)*.7));
  c = mix(c, vec3(.004, .03, .17), (1. - smoothstep(.012, .04 + aa, e))*.85);
  float a = m*mix(.42, .93, max(lip, smoothstep(.0, .6, v)))*smoothstep(0., .14, v + .05);
  vec3 bc = mix(vec3(.8, .94, 1.1), vec3(.008, .06, .25), smoothstep(-.03, -.004, bd));
  c = mix(c, bc, bm*(1. - m)); a = max(a, bm*.95);
  a *= min(1., (1. - k)*2.1)*vX.y;
  o = vec4(c*a, a);
}`;

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export function createLook(ctx, kit) {
  const root = new THREE.Group(); root.name = 'look-water';
  const rnd = kit.rng(0x3a7e12);

  // ---------- the jet ----------
  const jg = new THREE.BufferGeometry(), jp = new Float32Array(N * (M + 1) * 3), idx = [];
  for (let i = 0; i < N; i++) for (let j = 0; j <= M; j++) { const o = (i * (M + 1) + j) * 3; jp[o] = i; jp[o + 1] = (j / M) * Math.PI * 2; }
  for (let i = 0; i < N - 1; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + M + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  jg.setAttribute('position', new THREE.BufferAttribute(jp, 3)); jg.setIndex(idx);
  const vec4s = () => Array.from({ length: N }, () => new THREE.Vector4());
  const uA = vec4s(), uB = vec4s();
  const JU = { ...kit.U, uA: { value: uA }, uB: { value: uB }, uLen: { value: 1 }, uImp: { value: 0 }, uFlow: { value: 0 }, uFade: { value: 1 }, uAlong: { value: 0 } };
  const jet = kit.mesh(jg, new THREE.ShaderMaterial({ ...kit.blend, depthWrite: true, uniforms: JU, vertexShader: JV, fragmentShader: JF }), 10);
  jet.name = 'water-jet'; jet.visible = false; root.add(jet);

  // ---------- the splash crowns ----------
  const cg = new THREE.InstancedBufferGeometry(), cp = new Float32Array((CSEG + 1) * (CROW + 1) * 3), ci = [];
  for (let j = 0; j <= CROW; j++) for (let i = 0; i <= CSEG; i++) { const o = (j * (CSEG + 1) + i) * 3; cp[o] = i / CSEG; cp[o + 1] = j / CROW; }
  for (let j = 0; j < CROW; j++) for (let i = 0; i < CSEG; i++) { const a = j * (CSEG + 1) + i, b = a + CSEG + 1; ci.push(a, a + 1, b, a + 1, b + 1, b); }
  cg.setAttribute('position', new THREE.BufferAttribute(cp, 3)); cg.setIndex(ci);
  const inst = () => { const a = new THREE.InstancedBufferAttribute(new Float32Array(CROWNS * 4).fill(-999), 4); a.setUsage(THREE.DynamicDrawUsage); return a; };
  const cP = inst(), cN = inst(); cg.setAttribute('aP', cP); cg.setAttribute('aN', cN); cg.instanceCount = CROWNS;
  const crown = kit.mesh(cg, new THREE.ShaderMaterial({ ...kit.blend, uniforms: { ...kit.U }, vertexShader: CV, fragmentShader: CF }), 11);
  crown.name = 'water-crown'; crown.visible = false; root.add(crown);
  let ci0 = 0, crownEnd = -1;
  function splashCrown(x, y, z, nx, ny, nz, scale) {
    cP.setXYZW(ci0, x, y, z, ctx.time); cN.setXYZW(ci0, nx, ny, nz, scale); cP.needsUpdate = cN.needsUpdate = true;
    ci0 = (ci0 + 1) % CROWNS; crownEnd = ctx.time + CLIFE; crown.visible = true;
  }

  // ---------- drops ----------
  const drop = (x, y, z, vx, vy, vz, life, size, col = DROP_C, grav = 7) => kit.emit(kit.K.DROP, x, y, z, vx, vy, vz, life, col, size, { grav, drag: 1.1 });
  /** n drops flung round the axis (nx,ny,nz) */
  function burst(x, y, z, nx, ny, nz, n, speed, size) {
    for (let i = kit.count(n); i > 0; i--) {
      const b = kit.ball(), s = speed * (0.35 + 0.75 * rnd()), dot = b[0] * nx + b[1] * ny + b[2] * nz, f = dot < 0 ? -2 * dot : 0;
      const vx = b[0] + nx * (f + 0.55), vy = b[1] + ny * (f + 0.55), vz = b[2] + nz * (f + 0.55);
      drop(x + b[0] * 0.14, y + b[1] * 0.1, z + b[2] * 0.14, vx * s, vy * s + 0.9, vz * s, 0.45 + 0.55 * rnd(), size * (0.55 + 0.8 * rnd()), rnd() < 0.25 ? PALE : DROP_C);
    }
  }
  function mist(x, y, z, n, size) {
    for (let i = kit.count(n); i > 0; i--) { const b = kit.ball(); kit.emit(kit.K.MIST, x + b[0] * 0.2, y + b[1] * 0.12, z + b[2] * 0.2, b[0] * 0.7, b[1] * 0.4 + 0.25, b[2] * 0.7, 0.4 + 0.3 * rnd(), MIST_C, size, { drag: 2.5 }); }
  }

  // ---------- ring placement ----------
  const o = { x: 0, y: 0, z: 0, dx: 0, dz: 0 }, px = new Float32Array(N), pz = new Float32Array(N), ds = new Float32Array(N), rs = new Float32Array(N);
  const jc = new Uint8Array(N), jx = new Float32Array(N), jz = new Float32Array(N);       // portals behind each ring, and its heading
  let len = 1, imp = 0, shed = 0, drip = 0, lastLen = LEN, flow = 0, owed = false, tailLead = 0;
  const last = new THREE.Vector3();
  function finale() {                                   // the tail has run into the point: it all goes up
    owed = false; const p = last;
    splashCrown(p.x, p.y - 0.12, p.z, 0, 1, 0, 0.9); burst(p.x, p.y, p.z, 0, 1, 0, 18, 2.2, 0.05); mist(p.x, p.y, p.z, 3, 0.13);
    kit.ring(p.x, p.y - 0.1, p.z, 0, 1, 0, 0.55, DROP_C, 0.12, 0.95, 'splash');
  }

  const TAPS = [-1, -0.5, 0, 0.5, 1], WT = [1, 2, 2, 2, 1];
  function place(S, L, jetW, headK, ballStretch, lead) {
    const hold = S.hold || 0, third = (S.third || 0) * (1 - hold);
    const head = HEAD * (1 - 0.3 * third) * (1 - hold) + BODY * 1.15 * hold;      // tail: hardly thicker than the stream
    const girth = 1 - 0.5 * hold, slim = 1 - 0.65 * third;                        // behind the bow the string holds a spout, no dome
    const t = ctx.time, y = S.pos.y, calm = S.calm ? 0.5 : 1;
    // seen along its own length (behind the bow) the swells pile into rings: calm them and the dark edge there
    const c = ctx.camera.position, vx = S.pos.x - c.x, vy = y - c.y, vz = S.pos.z - c.z;
    const along = smooth(0.7, 0.95, Math.abs(vx * S.dir.x + vz * S.dir.z) / (Math.hypot(vx, vy, vz) || 1)); JU.uAlong.value = along;
    for (let i = 0; i < N; i++) {
      const d = ds[i] = L * Math.pow(i / (N - 1), 1.45), w = Math.min(0.34, d);      // rounding grows away from the tip
      let x = 0, z = 0;
      const side = S.at(d - lead, o).jump || 0; jc[i] = side; jx[i] = o.dx; jz[i] = o.dz;
      for (let k = 0; k < 5; k++) { S.at(d + TAPS[k] * w - lead, o, side); x += o.x * WT[k]; z += o.z * WT[k]; }
      px[i] = x / 8; pz[i] = z / 8;
      // radius: ball on the string <-> jet in the air
      const u = d / L;
      const ball = HEAD * 1.04 * slim * Math.sqrt(Math.max(0, 1 - (2 * u - 1) * (2 * u - 1))) * (1 - ballStretch * 0.55 * smooth(0.3, 1, u)) * (1 + 0.07 * Math.sin(d * 12 - t * 11) * calm);
      let r = d < head ? Math.sqrt(Math.max(0, d * (2 * head - d))) : head + (BODY - head) * smooth(head, head * 2.5, d);
      const behind = smooth(head * 1.2, head * 2.6, d);
      // swells running back down the stream, deeper toward the tail until it all but beads off
      r *= 1 + behind * calm * (1 - 0.6 * along * (1 - hold)) * (1 + 0.55 * hold) * (0.18 + 0.2 * u) * (Math.sin(d * 7.2 - t * 19) + 0.45 * Math.sin(d * 13.7 - t * 29 + 1.3));
      r *= 1 - 0.78 * Math.pow(smooth(0.3, 1, u), 1.2);
      r *= 1 - smooth(0.93, 1, u);
      r *= 1 + 0.07 * Math.sin(t * 21) * (1 - behind) * calm;
      rs[i] = Math.max(0, ball + (r * girth - ball) * jetW) * headK;
    }
    for (let i = 1; i < N; i++) if (jc[i] !== jc[i - 1]) rs[i] = rs[i - 1] = 0;           // the jet ends in one mouth and starts at the other
    let fx = S.dir.x, fz = S.dir.z, sx = -fz, sz = fx, flip = 1;
    const fl = Math.hypot(fx, fz) || 1; fx /= fl; fz /= fl;
    for (let i = 0; i < N; i++) {
      let a = Math.max(0, i - 1), b = Math.min(N - 1, i + 1);
      if (i && jc[i] !== jc[i - 1]) { fx = jx[i]; fz = jz[i]; sx = -fz; sz = fx; flip = 1; }
      if (jc[a] !== jc[i]) a = i; if (jc[b] !== jc[i]) b = i;
      const tx = px[a] - px[b], tz = pz[a] - pz[b], l = Math.hypot(tx, tz);
      if (l > 0.004) { fx = tx / l; fz = tz / l; }
      if ((-fz * sx + fx * sz) * flip < 0) flip = -flip;                              // the skin never twists through a corner
      sx = -fz * flip; sz = fx * flip;
      const d = ds[i], sway = smooth(0.25, 1.6 - 0.9 * hold, d) * jetW * calm * (1 + 0.45 * hold);
      // the slim spout on the string winds round the arrow line
      const coil = 0.05 * third * (1 - jetW) * smooth(0, 0.5, d) * calm;
      const side = sway * (0.085 * Math.sin(d * 4.1 - t * 12.5) + 0.03 * Math.sin(d * 9.3 - t * 21));
      const lift = sway * 0.06 * Math.sin(d * 5.2 - t * 15 + 2) - 0.11 * jetW * smooth(1.2, LEN, d);   // the tail sags
      const drdd = i === 0 ? 8 : i === N - 1 ? -1 : (rs[i + 1] - rs[i - 1]) / Math.max(1e-4, ds[i + 1] - ds[i - 1]);
      const cs = coil * Math.cos(d * 6.5 - t * 9), cu = coil * Math.sin(d * 6.5 - t * 9);
      uA[i].set(px[i] - fz * (side + cs), y + lift + cu, pz[i] + fx * (side + cs), rs[i]);
      uB[i].set(fx, fz, flip, Math.max(-2, Math.min(8, drdd)));
    }
  }

  function update(dt, S) {
    imp *= Math.exp(-dt * 6); if (imp < 0.01) imp = 0;
    if (crown.visible && ctx.time > crownEnd) crown.visible = false;
    let L = 1, jetW = 1, headK = 1, stretch = 0;
    if (owed && S.mode !== 'end') finale();
    if (S.mode === 'nock') {
      const g = smooth(0, 1, S.k), pop = 1 + 0.18 * Math.sin(S.k * Math.PI);
      L = (0.62 + 0.62 * S.pull) * g * pop; jetW = 0; headK = g * pop; stretch = S.pull;
      drip += dt * (S.calm ? 1.5 : 4);
      if (drip > 1 && S.k > 0.5) { drip = 0; S.at(L * (0.2 + 0.5 * rnd()), o); drop(o.x + (rnd() - 0.5) * 0.25, S.pos.y - 0.2, o.z + (rnd() - 0.5) * 0.25, 0, -0.2, 0, 0.6, 0.04); }
    } else if (S.mode === 'fly') {
      jetW = smooth(0, 1.6, S.s); L = Math.min(LEN, 1.24 + S.s * 0.9); stretch = 1;
      lastLen = L;
      tailLead = S.path ? Math.max(0, Math.min(TAIL_LEAD * S.hold * smooth(0, 1.2, S.s), S.path.len - S.s)) : 0;
      // drops torn off the whole length of the stream
      shed += dt * (S.calm ? 18 : 44) * (1 + 0.8 * S.hold);
      while (shed >= 1) {
        shed -= 1;
        const d = 0.15 + rnd() * rnd() * L * 0.95 + (rnd() < 0.3 ? L * 0.35 : 0); S.at(d - tailLead * (rnd() < 0.85 ? 1 : 0), o);
        const side = rnd() < 0.5 ? -1 : 1, v = 0.35 + 0.9 * rnd(), sp = S.speed * (0.16 + 0.5 * S.hold);   // under the tail lens they keep up
        drop(o.x - o.dz * side * 0.16, S.pos.y + (rnd() - 0.35) * 0.2, o.z + o.dx * side * 0.16,
          o.dx * sp - o.dz * side * v, 0.2 + rnd() * 1.3, o.dz * sp + o.dx * side * v, 0.4 + 0.45 * rnd(), 0.028 + 0.034 * rnd(), rnd() < 0.22 + 0.5 * S.hold ? FOAM : DROP_C);
      }
    } else if (S.mode === 'end') {
      const k = S.k, run = smooth(0, 0.82, k);
      jetW = 1 - smooth(0.55, 0.85, k); L = Math.max(0.5, lastLen * (1 - run)); headK = (1 + 0.28 * Math.sin(Math.min(1, k / 0.75) * Math.PI)) * (1 - smooth(0.68, 0.95, k)); stretch = 0.3;
      if (owed && k > 0.68) finale();
    } else { jet.visible = false; return; }
    jet.visible = headK > 0.02 && L > 0.05;
    if (!jet.visible) return;
    if (S.mode === 'nock') { tailLead = 0; L *= 1 + 0.45 * (S.third || 0) * (1 - (S.hold || 0)); }
    let lead = S.mode === 'end' ? tailLead * (1 - smooth(0, 0.6, S.k)) : tailLead;
    // behind the bow the spout runs on past it along the arrow line, or the bow would hide it
    const behindBow = (S.third || 0) * (1 - (S.hold || 0));
    if (S.mode === 'nock') lead = 0.95 * behindBow * smooth(0, 1, S.k);
    else if (S.mode === 'fly') lead += 0.95 * behindBow * (1 - smooth(0, 1.6, S.s));
    len = L + (S.mode === 'nock' ? 0 : lead * 0.6); flow = (flow + dt * 3.4) % 512;
    place(S, len, jetW, headK, stretch, lead);
    JU.uLen.value = len; JU.uImp.value = imp; JU.uFlow.value = flow;
  }

  return {
    root, update,
    start(S) {
      shed = 0; tailLead = 0; lastLen = 1.24; imp = 0.7;
      const p = S.pos, d = S.dir;
      for (let i = kit.count(22); i > 0; i--) {
        const b = kit.ball(), back = 0.4 + rnd() * 0.8;
        drop(p.x - d.x * back, p.y, p.z - d.z * back, b[0] * 1.7 - d.x * 0.8, b[1] * 1.3 + 0.7, b[2] * 1.7 - d.z * 0.8, 0.35 + 0.35 * rnd(), 0.03 + 0.04 * rnd(), rnd() < 0.3 ? FOAM : DROP_C);
      }
      kit.ring(p.x - d.x * 0.8, p.y, p.z - d.z * 0.8, d.x, 0, d.z, 0.3, DROP_C, 0.08, 0.4, 'splash');
    },
    bounce(e) {
      const p = e.pos, n = e.n; imp = 1;
      const nx = n.x, ny = 0.75, nz = n.z, l = Math.hypot(nx, ny, nz);
      splashCrown(p.x + nx * 0.06, p.y - 0.05, p.z + nz * 0.06, nx / l, ny / l, nz / l, 1.05);
      kit.ring(p.x + nx * 0.08, p.y, p.z + nz * 0.08, nx, n.y || 0, nz, 0.5, DROP_C, 0.15, 0.9, 'splash');
      burst(p.x, p.y, p.z, nx / l, ny / l, nz / l, 26, 2.6, 0.052);
      mist(p.x + nx * 0.2, p.y, p.z + nz * 0.2, 2, 0.12);
    },
    hit(e) {
      const p = e.pos; imp = 1;
      splashCrown(p.x, p.y + 0.02, p.z, UP.x, UP.y, UP.z, 1.45);
      kit.ring(p.x, p.y + 0.04, p.z, 0, 1, 0, 0.65, DROP_C, 0.2, 1.35, 'splash');
      burst(p.x, p.y + 0.1, p.z, 0, 1, 0, 36, 3.1, 0.058);
      mist(p.x, p.y + 0.1, p.z, 4, 0.15);
    },
    cover(e) {
      const p = e.pos; imp = 1;
      splashCrown(p.x, p.y - 0.05, p.z, 0, 1, 0, 1);
      burst(p.x, p.y, p.z, 0, 1, 0, 24, 2.2, 0.05);
      mist(p.x, p.y, p.z, 3, 0.14);
    },
    end(e) { last.copy(e.pos); owed = true; },            // the splash comes when the tail arrives (update)
    setTier() {},
  };
}

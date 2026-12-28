// Projectile look "Snowflake" (owner S): ONE big six-arm dendrite crystal, 0.7 m across.
// The flake is a distance-field card (crisp at any size, arms never thinner than the pixels allow) with a fake
// bevel, a little real thickness (parallax side wall), a deep blue rim for snow-white worlds and a soft halo.
// It always leans its face to the lens, so it never vanishes edge-on. 2 draws: flake card + frost ribbon; the rest
// goes through the kit's shared pool.
import * as THREE from 'three';

const R = 0.37;                       // arm tip radius, m
const PAD = 1.34;                     // card half size in R (room for rim, halo, glints)
const SEG = 44, TRAIL = 2.3;          // ribbon samples, metres
const BACK = 0.11;                    // the flake's centre sits this far behind the tip

const ICE = [1.1, 1.7, 2.2], WHITE = [1.9, 2.1, 2.3], BLUE = [0.16, 0.55, 1.35], PALE = [0.55, 1.0, 1.5], DEEP = [0.07, 0.28, 0.85];

const BV = /* glsl */`
uniform vec3 uC; uniform float uSize, uAng, uWob, uLean;
out vec2 vQ; out vec3 vW; out vec3 vN; out vec3 vT; out vec3 vB; out vec3 vKey; out vec2 vPar;
void main(){
  vec3 toC = normalize(cameraPosition - uC);
  vec3 camR = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
  vec3 camU = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
  // face the lens, lean a little to the sky, and precess so it reads as a solid thing turning in space
  vec3 N = normalize(toC + vec3(0., uLean, 0.) + camR*(.34*sin(uWob)) + camU*(.27*cos(uWob*.83 + .6)));
  vec3 T0 = normalize(cross(camU, N)), B0 = cross(N, T0);
  float c = cos(uAng), s = sin(uAng);
  vec3 T = T0*c + B0*s, B = B0*c - T0*s;
  vec2 q = position.xy*${PAD.toFixed(2)};
  vec3 w = uC + (T*q.x + B*q.y)*uSize;
  // drawn a little nearer the lens (same place and size on screen), so a wall it bounces off never cuts it in half
  vec3 eye = w - cameraPosition; vec3 wd = cameraPosition + eye*(1. - min(.45/max(length(eye), .5), .5));
  vQ = q; vW = w; vN = N; vT = T; vB = B;
  vKey = normalize(toC*.55 + camU*.7 - camR*.55);                 // a lens-side key light: facets flash as it spins
  vec3 V = normalize(cameraPosition - uC); float nv = max(dot(V, N), .35);
  vPar = vec2(dot(V, T), dot(V, B))/nv*.075 - vec2(dot(camU, T), dot(camU, B))*.03;   // the back face, seen a bit lower
  gl_Position = projectionMatrix*viewMatrix*vec4(wd, 1.);
}`;

const BF = /* glsl */`
precision highp float;
in vec2 vQ; in vec3 vW; in vec3 vN; in vec3 vT; in vec3 vB; in vec3 vKey; in vec2 vPar;
uniform vec4 uArm[3];                 // side branch: x along the arm, length, half width, twig length
uniform vec4 uShape;                  // plate radius, tip length, tip half width, arm half width
uniform float uGrow, uMelt, uFt, uFlash, uAng;
uniform vec3 uSunDir, uSunCol;
out vec4 o;
float gPx;
float seg(vec2 p, vec2 a, vec2 b, float w0, float w1){
  vec2 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba)/dot(ba, ba), 0., 1.);
  return length(pa - ba*h) - max(mix(w0, w1, h), gPx*.8);
}
float rhomb(vec2 p, vec2 b){ p = abs(p); vec2 n = vec2(b.y, b.x); return (dot(p, n) - b.x*b.y)/length(n); }
vec2 fold(vec2 q){
  float a = atan(q.y, q.x); a = mod(a + .5235988, 1.0471976) - .5235988;
  return length(q)*vec2(cos(a), abs(sin(a)));
}
float flake(vec2 q){
  vec2 p = fold(q);
  float d = seg(p, vec2(0.), vec2(.95, 0.), uShape.w*1.15, uShape.w*.62);
  d = min(d, rhomb(p - vec2(.93 - uShape.y*.35, 0.), vec2(uShape.y, max(uShape.z, gPx*1.2))));   // spear tip
  const vec2 U = vec2(.5, .8660254);                                                              // 60 degrees
  for (int i = 0; i < 3; i++) {
    vec4 a = uArm[i]; vec2 b = vec2(a.x, 0.), e = b + U*a.y;
    d = min(d, seg(p, b, e, a.z, a.z*.55));
    d = min(d, rhomb(mat2(.5, -.8660254, .8660254, .5)*(p - e), vec2(a.z*1.9, max(a.z*.95, gPx))));   // leaf end
    if (a.w > 0.) { vec2 m = b + U*a.y*.52; d = min(d, seg(p, m, m + vec2(a.w, 0.), a.z*.6, a.z*.35)); }
  }
  // hexagon plate, corners on the arms
  float h = dot(p, vec2(.8660254, .5)) - uShape.x*.8660254;
  d = min(d, h);
  return d;
}
float hash(float n){ return fract(sin(n*127.1)*43758.5453); }
void main(){
  vec2 q = vQ;
  gPx = max(length(dFdx(q)), length(dFdy(q)));
  float r = length(q);
  float front = uGrow*1.16;
  float d0 = flake(q), d = max(d0, r - front);
  float aa = gPx*.75;
  float rimW = max(.034, gPx*1.35);
  vec3 col = vec3(0.); float al = 0.;

  // halo (adds light on dark worlds, lays a cool breath of blue on bright ones)
  float hd = max(d, 0.);
  float edgeFade = 1. - smoothstep(.95, ${PAD.toFixed(2)}, max(abs(q.x), abs(q.y)));
  float halo = (exp(-hd*10.)*.55 + exp(-r*r*2.6)*.18*uGrow)*edgeFade*(1. - uMelt);
  col = vec3(.07, .24, .62)*halo*(.55 + uFlash*1.6); al = halo*.16;

  // thickness: the far face peeping out as a side wall
  float db = max(flake(q + vPar), length(q + vPar) - front);
  float side = 1. - smoothstep(-aa, aa, db);
  // deep blue rim round the whole crystal
  float rim = 1. - smoothstep(rimW - aa, rimW + aa, min(d, db));
  col = mix(col, vec3(.008, .05, .24), rim*.93); al = mix(al, 1., rim*.93);
  vec3 wall = mix(vec3(.03, .17, .55), vec3(.18, .55, 1.0), clamp(.5 - 1.6*(q.x*.3 + q.y), 0., 1.));
  col = mix(col, wall, side); al = mix(al, 1., side);

  float inside = 1. - smoothstep(-aa, aa, d);
  if (inside > 0.) {
    float e = max(.0035, gPx*.5);
    vec2 g = vec2(flake(q + vec2(e, 0.)) - d0, flake(q + vec2(0., e)) - d0);
    g /= max(length(g), 1e-5);
    float depth = max(-d, 0.), bw = max(.062, gPx*1.6);
    float slope = 1. - smoothstep(bw*.45, bw, depth);
    vec3 nl = normalize(vec3(g*slope*1.15, 1.));
    vec3 n = normalize(vT*nl.x + vB*nl.y + vN*nl.z);
    vec3 V = normalize(cameraPosition - vW);
    float k = dot(n, vKey);
    vec3 ice = mix(vec3(.035, .19, .66), vec3(.2, .58, 1.02), smoothstep(.05, .66, k));
    ice = mix(ice, vec3(.72, .98, 1.18), smoothstep(.62, .97, k));
    // the flat glassy top: a soft gradient, clearer towards the heart
    float flatT = 1. - slope;
    vec3 topC = mix(vec3(.42, .76, 1.08), vec3(.16, .46, .95), smoothstep(.1, .75, r));
    topC += .2*smoothstep(.2, -.7, dot(q, vec2(cos(uAng*1.7), sin(uAng*1.7))));
    ice = mix(ice, topC, flatT*.7);
    // etched lines: the ridge down every arm, a growth hexagon or two in the plate
    vec2 p = fold(q);
    float ridge = (1. - smoothstep(.006, .006 + gPx*1.2, p.y))*step(p.x, .9)*smoothstep(.04, .09, r);
    float hx = dot(p, vec2(.8660254, .5));
    float hex = 1. - smoothstep(.006, .006 + gPx*1.2, abs(hx - uShape.x*.56));
    hex = max(hex, .7*(1. - smoothstep(.004, .004 + gPx, abs(hx - uShape.x*.27))));
    ice = mix(ice, vec3(.92, 1.14, 1.3), max(ridge*.85, hex*.75));
    // bright lip just inside the edge
    float lip = 1. - smoothstep(.006, .006 + gPx*1.3, depth);
    ice = mix(ice, vec3(.7, 1.0, 1.25), lip*.6*(.45 + .55*smoothstep(-.2, .7, k)));
    // glints: the sun and the key light skating over the bevels
    vec3 H = normalize(vKey + V), Hs = normalize(uSunDir + V);
    float sp = pow(max(dot(n, H), 0.), 60.)*1.6 + pow(max(dot(n, Hs), 0.), 24.)*.35;
    ice += vec3(1.1, 1.25, 1.4)*sp*(.35 + .65*slope);
    ice += normalize(uSunCol + 1e-3)*pow(max(dot(-V, uSunDir), 0.), 4.)*.12*slope;
    // frost grain
    vec2 gc = floor(q*26.); float hh = hash(gc.x*17. + gc.y*131.);
    ice += step(.93, hh)*pow(max(0., sin(uFt*5. + hh*90. + uAng*3.)), 8.)*.9*smoothstep(.07, .02, length(fract(q*26.) - .5)*.1);
    ice += vec3(.5, .8, 1.)*uFlash*.6;
    col = mix(col, ice, inside); al = mix(al, 1., inside*.97);
  }
  // the crystallising front while it grows on the string
  if (uGrow < .995) { float f = exp(-abs(r - front)*30.)*(1. - smoothstep(.0, .05, d0)); col += vec3(.9, 1.4, 1.8)*f*.8; }
  // star glints at the arm tips, taking turns
  float sec = floor(mod(atan(q.y, q.x) + .5235988, 6.2831853)/1.0471976);
  float ta = sec*1.0471976; vec2 tq = q - .94*vec2(cos(ta), sin(ta));
  float tw = pow(max(0., sin(uFt*3.1 + hash(sec + 3.)*6.28 + uAng*.9)), 10.)*step(.99, uGrow);
  if (tw > .01) {
    float c = cos(-uAng + .2), s = sin(-uAng + .2); vec2 u = mat2(c, s, -s, c)*tq;
    float star = exp(-abs(u.x)*55. - abs(u.y)*9.) + exp(-abs(u.y)*55. - abs(u.x)*9.) + exp(-dot(u, u)*260.);
    col += vec3(1.3, 1.6, 1.9)*star*tw*edgeFade;
  }
  // melt into sparkles
  if (uMelt > 0.) {
    vec2 c = floor(q*13.); float h = hash(c.x*7. + c.y*57.);
    float left = smoothstep(uMelt*1.25 - .25, uMelt*1.25, h*.6 + (1. - r*.8)*.4);
    float spark = exp(-abs(h*.6 + (1. - r*.8)*.4 - uMelt*1.2)*22.)*inside;
    col = col*left + vec3(1.0, 1.6, 2.1)*spark*(1. - uMelt); al *= left;
  }
  if (al < .003 && dot(col, col) < 1e-5) discard;
  o = vec4(col, al);
}`;

const TV = /* glsl */`
in vec3 aDir; in vec2 aU;            // metres behind the tip, side
uniform float uHold, uHead;
out vec3 vU; out float vNear;
void main(){
  vec3 p = position;
  vec3 e = p - cameraPosition; vec3 sd = cross(aDir, e); float l = length(sd); sd /= max(l, 1e-4);
  float k = aU.x/${TRAIL.toFixed(1)};
  float w = mix(.22, .07, k)*smoothstep(0., .12, k + .03);
  vec4 mv = viewMatrix*vec4(p + sd*aU.y*w, 1.);
  float z = -mv.z;
  vNear = mix(smoothstep(.3, .9, z), smoothstep(1.2, 2.3, z), uHold)*smoothstep(.004, .06, l/max(length(e), 1e-3));
  vU = vec3(uHead - aU.x, aU.y, k);
  gl_Position = projectionMatrix*mv;
}`;

const TF = /* glsl */`
precision highp float;
in vec3 vU; in float vNear;
uniform float uFt, uFade;
out vec4 o;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7)))*43758.5453); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3. - 2.*f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
void main(){
  float s = vU.x, x = vU.y, k = vU.z;
  float n = noise(vec2(s*5.5, x*2.2 + uFt*.6))*.65 + noise(vec2(s*13. - uFt, x*5.))*.35;
  float body = pow(max(0., 1. - x*x), 1.6)*pow(1. - k, 1.3)*smoothstep(.0, .08, k);
  float mist = body*smoothstep(.25, .85, n);
  // two thin frost threads twisting round each other: white heart, blue shoulders (reads on snow and on black)
  float x1 = x - .42*sin(s*6.5), x2 = x + .42*sin(s*6.5 + .7);
  float th = exp(-abs(x1)*16.) + exp(-abs(x2)*16.);
  float sh = max(exp(-abs(x1)*6.), exp(-abs(x2)*6.));
  float tf = pow(1. - k, 1.3)*smoothstep(.0, .1, k);
  th *= tf; sh *= tf;
  // four-point sparkles fixed in the air along the path
  vec2 c = vec2(s*9., x*2.4); vec2 i = floor(c), f = fract(c) - .5;
  float h = hash(i); vec2 u = f - (vec2(hash(i + 3.1), hash(i + 7.7)) - .5)*.5;
  float tw = pow(max(0., sin(uFt*(5. + 5.*h) + h*40.)), 5.);
  float live = step(.55, h)*tw*(1. - k)*(1. - abs(x)*.6);
  float star = (exp(-abs(u.x)*30. - abs(u.y)*6.) + exp(-abs(u.y)*30. - abs(u.x)*6.))*live;
  float back = exp(-dot(u, u)*22.)*live;
  vec3 col = vec3(.03, .2, .7)*mist*.55 + vec3(.04, .27, .85)*sh*.7 + vec3(.7, .95, 1.25)*th*.75 + vec3(1.6, 1.9, 2.2)*star;
  float al = clamp(mist*.5 + sh*.7 + th*.35 + back*.5 + star*.3, 0., .9);
  o = vec4(col, al)*uFade*vNear;
}`;

export function createLook(ctx, kit) {
  const root = new THREE.Group(); root.name = 'look-snowflake';
  const U = ctx.U;
  const blend = kit.blend;

  // ---- the flake ----
  const bu = {
    uC: { value: new THREE.Vector3() }, uSize: { value: R }, uAng: { value: 0 }, uWob: { value: 0 }, uLean: { value: 0.3 },
    uArm: { value: [new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4()] }, uShape: { value: new THREE.Vector4() },
    uGrow: { value: 0 }, uMelt: { value: 0 }, uFt: { value: 0 }, uFlash: { value: 0 }, uSunDir: U.uSunDir, uSunCol: U.uSunCol,
  };
  const bodyMat = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: BV, fragmentShader: BF, uniforms: bu, ...blend });
  bodyMat.side = THREE.DoubleSide;
  const body = kit.mesh(new THREE.PlaneGeometry(2, 2), bodyMat, 11);
  body.visible = false; root.add(body);

  // ---- frost ribbon ----
  const nv = (SEG + 1) * 2;
  const tPos = new Float32Array(nv * 3), tDir = new Float32Array(nv * 3), tU = new Float32Array(nv * 2), tIdx = [];
  for (let i = 0; i <= SEG; i++) {
    const a = i * 2;
    tU[a * 2] = tU[a * 2 + 2] = (i / SEG) * TRAIL; tU[a * 2 + 1] = -1; tU[a * 2 + 3] = 1;
    if (i < SEG) tIdx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
  }
  const tGeo = new THREE.BufferGeometry();
  const posA = new THREE.BufferAttribute(tPos, 3).setUsage(THREE.DynamicDrawUsage), dirA = new THREE.BufferAttribute(tDir, 3).setUsage(THREE.DynamicDrawUsage);
  tGeo.setAttribute('position', posA); tGeo.setAttribute('aDir', dirA); tGeo.setAttribute('aU', new THREE.BufferAttribute(tU, 2)); tGeo.setIndex(tIdx);
  const tu = { uHold: kit.U.uHold, uHead: { value: 0 }, uFt: bu.uFt, uFade: { value: 0 } };
  const trailMat = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: TV, fragmentShader: TF, uniforms: tu, ...blend });
  trailMat.side = THREE.DoubleSide;
  const trail = kit.mesh(tGeo, trailMat, 10);
  trail.visible = false; root.add(trail);

  // ---- state ----
  const o = { x: 0, y: 0, z: 0, dx: 0, dz: -1 };
  const at = new THREE.Vector3(), tmp = [0, 0, 0];
  let seed = -1, rnd = kit.rng(7), prev = 'idle';
  let ang = 0, omega = 1.1, wob = 0, punch = 0, punchV = 0, flash = 0, melt = 0, growS = 0;
  let nextS = 0, idleAcc = 0, meltAcc = 0, fade = 0;

  function shape(s) {
    seed = s >>> 0; rnd = kit.rng(seed ^ 0x5f1a4e);
    const j = (a, b) => a + (b - a) * rnd();
    const x1 = j(0.29, 0.34), x2 = j(0.5, 0.56), x3 = j(0.72, 0.76);
    const big = rnd() < 0.7;          // which branch pair is the long one: the middle, or the inner
    bu.uArm.value[0].set(x1, x1 * (big ? j(0.48, 0.62) : j(0.74, 0.82)), j(0.035, 0.045), 0);
    bu.uArm.value[1].set(x2, x2 * (big ? j(0.64, 0.74) : j(0.45, 0.55)), j(0.041, 0.05), big && rnd() < 0.8 ? j(0.08, 0.12) : 0);
    bu.uArm.value[2].set(x3, j(0.13, 0.19), j(0.03, 0.038), 0);
    bu.uShape.value.set(j(0.21, 0.27), j(0.11, 0.16), j(0.062, 0.085), j(0.054, 0.064));
  }
  shape(1);

  const pick = () => { const r = rnd(); return r < 0.25 ? WHITE : r < 0.5 ? ICE : r < 0.75 ? PALE : BLUE; };

  // a burst of frost: crystals, ice splinters, glints. (bx,by,bz) biases the throw.
  function burst(x, y, z, bx, by, bz, nShard, nCryst, nDot, speed) {
    for (let i = kit.count(nShard); i > 0; i--) {
      const u = kit.ball(); const v = speed * (0.45 + rnd() * 0.85);
      kit.emit(kit.K.SHARD, x + u[0] * 0.14, y + u[1] * 0.14, z + u[2] * 0.14,
        u[0] * v + bx, Math.abs(u[1]) * v * 0.8 + by + 0.6, u[2] * v + bz, 0.6 + rnd() * 0.7, rnd() < 0.6 ? ICE : BLUE, 0.05 + rnd() * 0.06, { drag: 1.6, grav: 6, spin: 6 });
    }
    for (let i = kit.count(nCryst); i > 0; i--) {
      const u = kit.ball(); const v = speed * (0.25 + rnd() * 0.6);
      kit.emit(kit.K.CRYSTAL, x + u[0] * 0.1, y + u[1] * 0.1, z + u[2] * 0.1,
        u[0] * v + bx * 0.6, u[1] * v * 0.6 + by * 0.5 + 0.35, u[2] * v + bz * 0.6, 0.8 + rnd() * 0.8, rnd() < 0.3 ? BLUE : pick(), 0.028 + rnd() * 0.036, { drag: 2.6, grav: 0.9, spin: 3 });
    }
    for (let i = kit.count(nDot); i > 0; i--) {
      const u = kit.ball(); const v = speed * (0.2 + rnd() * 0.9);
      kit.emit(kit.K.SPARK, x, y, z, u[0] * v + bx, u[1] * v * 0.7 + by, u[2] * v + bz, 0.25 + rnd() * 0.3, WHITE, 0.012 + rnd() * 0.01, { drag: 3.5, grav: 1 });
    }
  }
  function mist(x, y, z, n, size) {
    for (let i = kit.count(n); i > 0; i--) {
      const u = kit.ball();
      kit.emit(kit.K.MIST, x + u[0] * 0.12, y + u[1] * 0.08, z + u[2] * 0.12, u[0] * 0.7, u[1] * 0.25 + 0.1, u[2] * 0.7,
        0.5 + rnd() * 0.5, DEEP, size * (0.7 + rnd() * 0.6), { drag: 2.5, floor: false });
    }
  }
  // one twinkle shed at (x,y,z)
  function shed(x, y, z, dx, dz) {
    const u = kit.ball(); const px = x + u[0] * 0.2, py = y + u[1] * 0.16, pz = z + u[2] * 0.2;
    const r = rnd();
    const vx = u[0] * 0.22 - dx * 0.15, vy = u[1] * 0.16 + 0.03, vz = u[2] * 0.22 - dz * 0.15;
    if (r < 0.5) kit.emit(kit.K.CRYSTAL, px, py, pz, vx, vy, vz, 0.7 + rnd() * 0.7, rnd() < 0.35 ? BLUE : pick(), 0.022 + rnd() * 0.028, { drag: 1.5, grav: 0.35, spin: 2.5 });
    else if (r < 0.88) kit.emit(kit.K.DOT, px, py, pz, vx, vy, vz, 0.3 + rnd() * 0.45, pick(), 0.01 + rnd() * 0.014, { drag: 1.5, grav: 0.2 });
    else kit.emit(kit.K.SHARD, px, py, pz, vx * 2, vy, vz * 2, 0.45 + rnd() * 0.35, ICE, 0.025 + rnd() * 0.025, { drag: 1.5, grav: 2.5, spin: 5 });
  }

  function layTrail(S) {
    let was = 0;
    for (let i = 0; i <= SEG; i++) {
      S.at(BACK + (i / SEG) * TRAIL, o);
      const jump = o.jump || 0;
      if (i && jump !== was) { tDir[i * 6 - 6] = tDir[i * 6 - 4] = tDir[i * 6 - 3] = tDir[i * 6 - 1] = 0; }   // no heading = no width: the ribbon breaks
      for (let k = 0; k < 2; k++) {
        const a = (i * 2 + k) * 3;
        tPos[a] = o.x; tPos[a + 1] = o.y; tPos[a + 2] = o.z;
        const cut = i && jump !== was;
        tDir[a] = cut ? 0 : o.dx; tDir[a + 1] = 0; tDir[a + 2] = cut ? 0 : o.dz;
      }
      was = jump;
    }
    posA.needsUpdate = true; dirA.needsUpdate = true;
  }

  function start(S) {
    if ((S.seed >>> 0) !== seed) shape(S.seed);
    nextS = 0.35; melt = 0; omega = 14; punchV += 3.2; flash = 0.9; fade = 0;
    const p = S.pos, d = S.dir;
    kit.ring(p.x - d.x * BACK, p.y, p.z - d.z * BACK, d.x, d.y, d.z, 0.3, BLUE, 0.08, 0.36, 'frost');
    burst(p.x, p.y, p.z, d.x * 1.4, 0, d.z * 1.4, 3, 3, 8, 1.1);   // thrown forward, away from the lens behind the bow
    kit.glow(p, 0xbfeaff, 1.6, 2.2, 0.3);
  }
  function bounce(e, S) {
    const p = e?.pos ?? S.pos, n = e?.n;
    const nx = n?.x ?? -S.dir.x, ny = n?.y ?? 0, nz = n?.z ?? -S.dir.z;
    const x = p.x + nx * 0.06, y = p.y, z = p.z + nz * 0.06;
    kit.ring(x, y, z, nx, ny, nz, 0.45, PALE, 0.08, 0.5, 'frost');
    burst(x, y, z, nx * 1.4, 0.3, nz * 1.4, 14, 10, 12, 2.0);
    mist(x, y, z, 4, 0.2);
    punchV -= 4.2; flash = 1; omega = 15;
    kit.glow(p, 0xbfeaff, 1.8, 2.0, 0.3);
  }
  function hit(e, S) {
    const p = e?.pos ?? S.pos, d = e?.dir ?? S.dir;
    burst(p.x, p.y, p.z, d.x * 1.2, 0.4, d.z * 1.2, 30, 14, 18, 2.9);
    kit.ring(p.x, p.y + 0.04, p.z, 0, 1, 0, 0.4, BLUE, 0.12, 0.55, 'frost');
    mist(p.x, p.y, p.z, 6, 0.3);
    punchV += 4; flash = 1; omega = 15;
    kit.glow(p, 0xcff2ff, 2.6, 2.8, 0.45);
  }
  function cover(e, S) {
    const p = e?.pos ?? S.pos;
    burst(p.x, p.y, p.z, -S.dir.x * 0.5, 0.5, -S.dir.z * 0.5, 8, 14, 6, 1.5);
    kit.ring(p.x, p.y, p.z, -S.dir.x, 0, -S.dir.z, 0.55, PALE, 0.08, 0.55, 'frost');
    mist(p.x, p.y, p.z, 6, 0.24);
    punchV -= 2.5; flash = 0.7;
  }
  function end(e, S) {
    const p = S.pos, x = p.x - S.dir.x * BACK, z = p.z - S.dir.z * BACK;
    meltAcc = 0;
    burst(x, p.y, z, S.dir.x * 0.5, 0.25, S.dir.z * 0.5, 6, 10, 12, 1.3);
    mist(x, p.y, z, 4, 0.22);
    flash = Math.max(flash, 0.5);
  }

  function update(dt, S) {
    const t = ctx.time, mode = S.mode;
    if (mode !== 'idle' && (S.seed >>> 0) !== seed && mode !== 'end') shape(S.seed);
    if (mode === 'nock' && prev !== 'nock') { melt = 0; punch = punchV = flash = 0; omega = 1.1; growS = 0; }
    bu.uFt.value = t % 1000;

    const flying = mode === 'fly';
    const want = flying ? 7.5 : mode === 'end' ? 3 : 0.9 + 1.6 * (S.pull || 0);
    omega += (want - omega) * (1 - Math.exp(-dt * (flying ? 2.6 : 4)));
    if (S.calm) omega = Math.min(omega, 3);
    ang = (ang + omega * dt) % (Math.PI * 2);
    wob += dt * (flying ? 3.4 : 1.3);
    punchV += (-punch * 190 - punchV * 13) * dt; punch += punchV * dt;
    flash *= Math.exp(-dt * 6);

    body.visible = mode !== 'idle';
    if (body.visible) {
      const d = S.dir, p = S.pos;
      let size = R, grow = 1;
      if (mode === 'nock') {
        const k = Math.min(1, Math.max(0, S.k)), ease = k * k * (3 - 2 * k);
        growS += ((0.66 + 0.34 * Math.min(1, (S.pull || 0) * 1.15)) - growS) * (1 - Math.exp(-dt * 12));
        grow = ease * growS;
        size = R * (0.9 + 0.1 * (S.pull || 0));
      } else if (flying) {
        growS += (1 - growS) * (1 - Math.exp(-dt * 12)); grow = growS;
      }
      if (mode === 'end') { const k = Math.min(1, Math.max(0, S.k)); melt = k; size = R * (1 - 0.35 * k * k); } else melt = 0;
      // tail camera: the flake rides a little ahead and smaller, so it sits whole in the frame
      const hold = S.hold || 0, back = BACK - 0.42 * hold;
      size *= 1 + punch - 0.16 * hold;
      at.set(p.x - d.x * back, p.y + (mode === 'nock' ? 0.012 * Math.sin(t * 2.4) : 0), p.z - d.z * back);
      bu.uC.value.copy(at); bu.uSize.value = size; bu.uAng.value = ang; bu.uWob.value = S.calm ? 1 : wob;
      bu.uGrow.value = grow; bu.uMelt.value = melt; bu.uFlash.value = flash;
    }

    // ribbon: follows while flying, then stays where it was and fades
    if (flying) {
      layTrail(S); tu.uHead.value = (S.s || 0) - BACK;
      fade = Math.min(1, fade + dt * 6) * Math.min(1, (S.s || 0) * 1.5 + 0.25);
    } else if (mode === 'end') { layTrail(S); fade = Math.max(0, fade - dt * 2.2); }
    else fade = Math.max(0, fade - dt * 4);
    tu.uFade.value = fade;
    trail.visible = fade > 0.004;

    // falling sparkle, laid down by distance so it is even at any frame rate
    if (flying) {
      const s = S.s || 0, step = (S.calm ? 0.2 : 0.085) * 12 / Math.max(3, kit.count(12));
      if (nextS > s + 1) nextS = s;
      let guard = 24;
      while (nextS <= s && guard-- > 0) {
        S.at(s - nextS + BACK + 0.14, o);
        shed(o.x, o.y, o.z, o.dx, o.dz);
        nextS += step;
      }
      if (guard <= 0) nextS = s;
    } else if (mode === 'nock') {
      idleAcc += dt * (2 + 9 * (S.pull || 0)) * (S.k || 0);
      while (idleAcc >= 1) {
        idleAcc -= 1;
        // motes drawn in to the growing crystal
        const u = kit.ball(), rr = 0.5 + rnd() * 0.15;
        kit.emit(kit.K.DOT, at.x + u[0] * rr, at.y + u[1] * rr * 0.6, at.z + u[2] * rr,
          -u[0] * rr * 1.7, -u[1] * rr, -u[2] * rr * 1.7, 0.45, pick(), 0.011 + rnd() * 0.012, { drag: 1, floor: false });
      }
    } else if (mode === 'end') {
      meltAcc += dt * 46 * (1 - Math.min(1, S.k));
      while (meltAcc >= 1) {
        meltAcc -= 1;
        const u = kit.ball();
        kit.emit(rnd() < 0.5 ? kit.K.CRYSTAL : kit.K.DOT, at.x + u[0] * 0.3, at.y + u[1] * 0.12, at.z + u[2] * 0.3,
          u[0] * 0.35, 0.3 + rnd() * 0.5, u[2] * 0.35, 0.5 + rnd() * 0.6, pick(), 0.018 + rnd() * 0.026, { drag: 1.8, grav: 0.4, spin: 3, floor: false });
      }
    }
    prev = mode;
  }

  function setTier() {}

  return { root, update, start, bounce, hit, cover, end, setTier };
}

// Projectile look "Fire arrow" (owner F): a real arrow (wood shaft, pitch-soaked wrap, iron broadhead, three dark feathers)
// whose head and front third burn. 2 draws of its own: all the flames (long tongues bent along the path flown, short licks,
// one soft halo) and the arrow, drawn over them so shaft and feathers always read. Embers, smoke, sparks and bursts go
// through the kit's shared pool.
import * as THREE from 'three';

const N = 25, STEP = 0.1;                    // path samples behind the tip: 2.4 m
const TONGUES = 11, SEG = 22, LICKS = 24;
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/* ---------- arrow: tip at the origin, tail at +Z ---------- */
function arrowGeometry() {
  const P = [], No = [], C = [], K = [], c = new THREE.Color(), v = new THREE.Vector3(), n = new THREE.Vector3(), nm = new THREE.Matrix3();
  const add = (g, hex, kind, m, tint) => {
    if (m) { nm.getNormalMatrix(m); }
    const idx = g.index, cnt = idx ? idx.count : g.attributes.position.count;
    c.set(hex);
    for (let i = 0; i < cnt; i++) {
      const k = idx ? idx.getX(i) : i;
      v.fromBufferAttribute(g.attributes.position, k); n.fromBufferAttribute(g.attributes.normal, k);
      if (m) { v.applyMatrix4(m); n.applyMatrix3(nm).normalize(); }
      const col = tint ? tint(v, c) : c;
      P.push(v.x, v.y, v.z); No.push(n.x, n.y, n.z); C.push(col.r, col.g, col.b); K.push(kind);
    }
    g.dispose();
  };
  const tube = (r0, r1, z0, z1, rad, hs = 1) => new THREE.CylinderGeometry(r1, r0, z1 - z0, rad, hs, true).rotateX(Math.PI / 2).translate(0, 0, (z0 + z1) / 2);
  add(tube(0.026, 0.024, 0.1, 1.0, 8), 0x8a5528, 0);
  const wrap = tube(0.047, 0.04, 0.15, 0.36, 9, 6), wp = wrap.attributes.position;          // lumpy pitch-soaked cloth
  for (let i = 0; i < wp.count; i++) {
    const x = wp.getX(i), y = wp.getY(i), z = wp.getZ(i), a = Math.atan2(y, x), s = 1 + 0.16 * Math.sin(z * 190 + a * 2) - (z < 0.16 || z > 0.35 ? 0.25 : 0);
    wp.setXY(i, x * s, y * s);
  }
  wrap.computeVertexNormals(); add(wrap, 0x3a2414, 3);
  // iron broadhead: two barbed wings and a raised spine above and below, faceted
  const tip = [0, 0, -0.012], L = [-0.105, 0, 0.175], R = [0.105, 0, 0.175], T = [0, 0.058, 0.11], B = [0, -0.058, 0.11], neck = [0, 0, 0.12];
  const tris = [tip, L, T, tip, T, R, tip, B, L, tip, R, B, T, L, neck, R, T, neck, L, B, neck, B, R, neck];
  const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.Float32BufferAttribute(tris.flat(), 3)); hg.computeVertexNormals(); add(hg, 0x26252e, 1);
  add(tube(0.036, 0.03, 0.1, 0.17, 8), 0x2e2c33, 1);
  for (const z of [0.365, 0.69, 0.975]) add(new THREE.TorusGeometry(0.029, 0.009, 4, 9).translate(0, 0, z), z > 0.9 ? 0xc8923f : 0x6b1d10, 0);
  add(tube(0.03, 0.022, 0.98, 1.04, 7), 0x1c120c, 0);
  // three feathers: dark, a rust band, a pale cut edge
  const dk = new THREE.Color(0x2a1811), band = new THREE.Color(0x9a2a10), edge = new THREE.Color(0x9c6a44);
  for (let i = 0; i < 3; i++) {
    const nu = 14, nv = 3, pts = [], ix = [], h01 = [];
    for (let a = 0; a <= nu; a++) for (let b = 0; b <= nv; b++) {
      const u = a / nu, w = b / nv, h = 0.14 * smooth(0, 0.5, u) * (1 - 0.6 * smooth(0.84, 1, u)) * (a === 8 ? 0.82 : 1);
      pts.push(0.018 + w * h, 0.006 * Math.sin(u * 5) * w, 0.66 + u * 0.27 + w * 0.075); h01.push(u, w);
    }
    for (let a = 0; a < nu; a++) for (let b = 0; b < nv; b++) { const p = a * (nv + 1) + b, q = p + nv + 1; ix.push(p, p + 1, q, q, p + 1, q + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); g.setIndex(ix); g.computeVertexNormals();
    let k = 0; const order = ix;
    add(g, 0x2a1811, 2, new THREE.Matrix4().makeRotationZ(-Math.PI / 6 + i * Math.PI * 2 / 3), (p, col) => {
      const j = order[k++], u = h01[j * 2], w = h01[j * 2 + 1];
      return w > 0.93 ? col.copy(edge) : (u > 0.38 && u < 0.62) ? col.copy(band) : col.copy(dk);
    });
  }
  const g = new THREE.BufferGeometry(), f = (a, s) => new THREE.Float32BufferAttribute(a, s);
  g.setAttribute('position', f(P, 3)); g.setAttribute('normal', f(No, 3)); g.setAttribute('aCol', f(C, 3)); g.setAttribute('aK', f(K, 1));
  return g;
}

const NOISE = /* glsl */`
float fh(vec2 p){ p = fract(p*vec2(.1031,.1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y)*p.x*7.3); }
float fn(vec2 p){ vec2 i = floor(p), f = fract(p); f *= f*(3. - 2.*f); return mix(mix(fh(i), fh(i + vec2(1.,0.)), f.x), mix(fh(i + vec2(0.,1.)), fh(i + 1.), f.x), f.y); }`;

const AV = /* glsl */`
in vec3 aCol; in float aK;
uniform float uFlex, uT, uGrow;
out vec3 vC, vN, vW, vL; out float vK;
void main(){
  vec3 p = position; p.x += uFlex*sin(p.z*5.4 + uT*55.)*(.25 + p.z); p *= uGrow;
  vec4 w = modelMatrix*vec4(p, 1.);
  vC = aCol; vK = aK; vL = position; vW = w.xyz; vN = mat3(modelMatrix)*normal;
  gl_Position = projectionMatrix*viewMatrix*w;
}`;
const AF = /* glsl */`
out vec4 o;
uniform vec3 uSunDir, uSunCol, uSkyCol, uGndCol; uniform float uT, uHeat, uGone, uHold;
in vec3 vC, vN, vW, vL; in float vK;
${NOISE}
void main(){
  float z = vL.z, burnt = 0.;
  if (uGone > 0.) { float d = fn(vL.xz*40. + vL.y*31.)*.25 + (1. - z/1.04)*.75; float e = d - uGone*1.04; if (e < 0.) discard; burnt = smoothstep(.1, 0., e); }
  vec3 V = normalize(cameraPosition - vW), n = normalize(vN); if (dot(n, V) < 0.) n = -n;
  float sun = max(dot(n, uSunDir), 0.), up = n.y*.5 + .5, fr = pow(1. - max(dot(n, V), 0.), 3.);
  vec3 base = vC;
  if (vK < .5) base *= .75 + .5*fn(vec2(z*38., atan(vL.y, vL.x)*2.5));
  if (vK > 1.5 && vK < 2.5) base *= .85 + .3*step(.5, fract((z - length(vL.xy)*.6)*46.));      // barbs of the feather
  vec3 col = base*(mix(uGndCol, uSkyCol, up)*1.5 + uSunCol*(.06 + .12*sun) + .12);
  // light from its own fire, strongest at the front
  float near = exp(-max(z - .25, 0.)*2.6);
  col += base*vec3(1.1, .4, .1)*near*uHeat + vec3(.5, .18, .03)*fr*near*uHeat + (uSkyCol*.5 + .06)*fr*.7;
  float spec = pow(max(dot(reflect(-V, n), uSunDir), 0.), 18.);
  if (vK > .5 && vK < 1.5) {                                   // iron: cold glint, red hot toward the point
    col = col*.55 + (uSkyCol*.2 + vec3(.24, .2, .17))*spec + vec3(.16, .17, .22)*fr;
    float hot = max(smoothstep(.055, .0, z), smoothstep(.062, .1, abs(vL.x))*.8 + smoothstep(.11, .17, z)*.5)*uHeat;
    col = col*.6 + vec3(2.2, .34, .02)*hot*(.6 + .4*fn(vec2(z*24. - uT*5., vL.x*24.)));
  }
  float front = smoothstep(.46, .3, z)*uHeat;                  // charred wood and cloth with glowing seams
  if (front > 0. && abs(vK - 1.) > .5) {
    float s = fn(vec2(z*46. + uT*2.2, atan(vL.y, vL.x)*3.6 - uT*1.3));
    float ember = smoothstep(.13, .01, abs(s - .5));
    col = mix(col, vec3(.028, .012, .008) + ember*vec3(2.6, .52, .03) + smoothstep(.62, .95, s)*vec3(1.1, .16, .01), front*.92);
  }
  col += burnt*vec3(4., 1.3, .15);
  float a = mix(.72, .97, smoothstep(.2, .55, z));             // the burning end lets its flames through
  if (vK > .5 && vK < 1.5 && z < .2) a = .96;
  a = mix(a, .97, uHold);                                       // tail lens: a solid shaft in the middle of the fire
  o = vec4(col*a, a);
}`;

/* ---------- flames: aT = kind (0 tongue, 1 lick, 2 halo), u along, v across, id ---------- */
const FV = /* glsl */`
in vec4 aT;
uniform vec4 uP[${N}]; uniform vec3 uDir;                    // w = portals behind that sample
uniform float uT, uFly, uLevel, uLen, uCalm, uPx, uHold, uSc;
out vec4 vA; out float vFade, vKind, vSide;
float h1(float n){ return fract(sin(n*78.233 + 12.9898)*43758.5453); }
vec3 path(float d){ float f = clamp(d/${STEP.toFixed(3)}, 0., ${N - 1}. - .001); int i = int(f); vec4 a = uP[i], b = uP[i + 1]; float t = f - float(i); if (a.w != b.w) t = step(.5, t); return mix(a.xyz, b.xyz, t) - uDir*max(d - ${((N - 1) * STEP).toFixed(3)}, 0.)*uSc; }   // d in arrow units: the samples are uSc apart
float sideAt(float d){ float f = clamp(d/${STEP.toFixed(3)}, 0., ${N - 1}. - .001); int i = int(f); return f - float(i) < .5 ? uP[i].w : uP[i + 1].w; }
// heading of the path at d, taken on d's own side of a portal
vec3 head(float d, float back, float fore){ float s = sideAt(d), a = d - back, b = d + fore; if (sideAt(a) != s) a = d; if (sideAt(b) != s) b = d; return path(max(a, 0.)) - path(b); }
// the lens fade; from the tail camera only the fire round the head stays solid
float lens(float z){ return mix(smoothstep(.45, 1.25, z), smoothstep(.9, 2.1, z), uHold); }
vec3 flow(float u, float d0, float len, float id, float thin){       // centre line of one tongue
  float d = d0 + u*len*mix(.12, 1., uFly);
  vec3 c = path(d), fw = head(d, .12, .12);
  vec3 sd = normalize(vec3(-fw.z, 0., fw.x) + vec3(1e-5, 0., 0.));
  float ph = h1(id + 3.)*6.283 + uT*(1.3 + h1(id + 5.))*(mod(id, 2.)*2. - 1.);
  float rad = (.04 + .18*u*thin)*uLevel*uSc;
  float w1 = sin(u*8.5*len - uT*(17. + 5.*h1(id)) + id*4.7), w2 = sin(u*13.*len - uT*(23. + 4.*h1(id + 1.)) + id*2.3);
  c += sd*(cos(ph)*rad + (w1*.06 + w2*.03)*u*uCalm*uSc);
  c.y += sin(ph)*rad*.6 + uSc*((w2*.045 + w1*.025)*u*uCalm
       + u*(1. - uFly)*len*.36*uLevel                                  // standing still the flame climbs
       + u*u*.17*uFly*uLevel);                                         // in flight its tail lifts a little
  c.x += sin(u*7. - uT*9. + id)*.035*u*(1. - uFly)*uSc;
  return c;
}
void main(){
  float kind = aT.x, id = aT.w; vKind = kind; vSide = 0.; vec3 p; vec4 mv;
  if (kind < .5) {
    float r = h1(id*1.7), d0 = .1 + .3*fract(id*.618), inner = step(${(TONGUES - 4).toFixed(1)}, id);
    float len = mix(.85 + 1.35*r, .5 + .5*r, inner)*uLen*(.86 + .14*sin(uT*(7. + 6.*r) + id*5.));
    len *= mix(.55, 1., uFly) * (.45 + .55*uLevel);
    float u = aT.y;
    p = flow(u, d0, len, id, 1. - inner*.7);
    float stretch = len*mix(.12, 1., uFly), u1 = min(u + .05, 1.05), u0 = max(u - .05, 0.);
    vSide = sideAt(d0 + u*stretch);                                     // a strip that would reach through a portal is cut away
    if (sideAt(d0 + u1*stretch) != vSide) u1 = u; if (sideAt(d0 + u0*stretch) != vSide) u0 = u;
    vec3 tg = flow(u1, d0, len, id, 1. - inner*.7) - flow(u0, d0, len, id, 1. - inner*.7);
    vec3 sd = cross(tg, cameraPosition - p);
    float across = length(sd)/(length(tg)*length(cameraPosition - p) + 1e-6); sd /= length(sd) + 1e-6;
    float z = -(viewMatrix*vec4(p, 1.)).z;
    float w = mix(.175, .09, inner)*(.75 + .45*h1(id + 9.))*smoothstep(0., .16, u + .04)*pow(max(1. - u, 0.), .55)*(.6 + .4*uLevel)*uSc;
    w *= 1. + .35*smoothstep(7., 18., z);                             // from the high camera: a broader flame
    w = max(w, z*uPx*1.6*(1. - u));
    p += sd*aT.z*w;
    mv = viewMatrix*vec4(p, 1.);
    vA = vec4(u, aT.z, len, id); vFade = lens(-mv.z)*mix(.15, 1., smoothstep(.15, .8, across));
  } else if (kind < 1.5) {                                        // short licks: born on the head and wrap, blown back, gone
    float r = h1(id*3.1), n = uT*(2.4 + 2.2*r) + h1(id + 2.), k = fract(n), s = id + floor(n)*7.13;
    float d0 = .1 + .32*h1(s), an = h1(s + 1.)*6.283;
    float travel = k*(.3 + .55*h1(s + 2.))*uLen;
    vec3 c = path(d0 + travel*uFly), fw = head(d0, .1, .12);
    vec3 sd = normalize(vec3(-fw.z, 0., fw.x) + vec3(1e-5, 0., 0.)), fdir = normalize(fw + vec3(0., 0., 1e-5));
    c += (sd*cos(an) + vec3(0., sin(an)*.7, 0.))*(.025 + .085*k)*uLevel*uSc;
    c.y += k*((1. - uFly)*.36 + uFly*.13)*uLevel*uSc;
    vec3 flame = normalize(mix(vec3(0., 1., 0.), -fdir + vec3(0., .25, 0.), uFly));      // the way the lick points
    mv = viewMatrix*vec4(c, 1.);
    vec2 a = (viewMatrix*vec4(flame, 0.)).xy; float l = length(a); a = l > .001 ? a/l : vec2(0., 1.);
    float sz = (.092 + .06*h1(s + 3.))*(1. - .55*k)*(.4 + .6*uLevel)*uSc;
    sz = max(sz*(1. + .3*smoothstep(7., 18., -mv.z)), -mv.z*uPx*2.);
    mv.xy += (vec2(a.y, -a.x)*aT.z + a*(aT.y*(1. + 1.4*l) + .35))*sz;
    vA = vec4(aT.y, aT.z, k, s); vFade = smoothstep(0., .12, k)*(1. - k*k)*min(1., uLevel*1.6)*lens(-mv.z);
  } else {                                                        // soft warm halo round the burning end
    mv = viewMatrix*vec4(path(.24), 1.);
    mv.xy += vec2(aT.y, aT.z)*(.36 + .03*sin(uT*31.) + .02*sin(uT*17.3))*(.35 + .65*uLevel)*uSc;
    mv.z += .06;
    vA = vec4(aT.y, aT.z, 0., 0.); vFade = min(1., uLevel*1.3)*smoothstep(.5, 1.6, -mv.z);
  }
  gl_Position = projectionMatrix*mv;
}`;
const FF = /* glsl */`
out vec4 o;
uniform float uT, uLevel;
in vec4 vA; in float vFade, vKind, vSide;
${NOISE}
vec3 ramp(float h){                                                   // smoky red, red, orange, yellow, near white
  vec3 c = mix(vec3(.3, .012, .004), vec3(1.05, .07, .004), smoothstep(.02, .26, h));
  c = mix(c, vec3(1.9, .42, .012), smoothstep(.24, .5, h));
  c = mix(c, vec3(2.3, 1.05, .08), smoothstep(.5, .74, h));
  return mix(c, vec3(2.6, 1.9, .65), smoothstep(.76, 1., h));
}
void main(){
  if (abs(vSide - floor(vSide + .5)) > .002) discard;
  float m, h;
  if (vKind < .5) {
    float u = vA.x, v = vA.y, s = u*vA.z;
    float n = fn(vec2(s*6.5 - uT*10. + vA.w*7.3, v*1.5 + vA.w*3.1))*.65 + fn(vec2(s*15. - uT*19. + vA.w, v*3. - uT*2.))*.35;
    float e = (1. - abs(v + (n - .5)*.85*u)) + (n - .54)*(1. + 2.1*u) - u*.42;
    m = smoothstep(.03, .26, e - (1. - vFade)*.55)*(1. - smoothstep(.72, 1., u))*(1. - smoothstep(.6, 1., abs(v)))*min(1., uLevel*1.8)*smoothstep(0., .05, u);
    h = e*(1.02 - u*.85) + (1. - u)*.14 - abs(v)*.1;
  } else if (vKind < 1.5) {
    float y = vA.x, x = vA.y, k = vA.z;
    float n = fn(vec2(x*2.2 + vA.w, y*1.7 - k*3.5))*.65 + fn(vec2(x*5. - vA.w, y*4. - uT*5.))*.35;
    float w = .72 - .42*smoothstep(-.5, 1., y);
    float e = 1. - length(vec2(x/w, (y + .15)*1.02)) + (n - .5)*1.35 - k*.3;
    m = smoothstep(.02, .3, e - (1. - vFade)*.55)*(1. - smoothstep(.75, 1., max(abs(x), abs(y))));
    h = e*.95 + .12 - k*.34;
  } else {
    float r = length(vA.xy); float g = pow(max(1. - r, 0.), 2.4)*vFade;
    o = vec4(vec3(.55, .14, .016)*g, g*.14); return;       // mostly added light; a touch of cover for snow
  }
  m *= smoothstep(0., .6, vFade); if (m < .004) discard;            // a fading flame breaks up; it does not turn pale
  float a = m*mix(.97, .86, smoothstep(.55, .9, h));
  o = vec4(ramp(h)*m, a);
}`;

export function createLook(ctx, kit) {
  const root = new THREE.Group(); root.name = 'look-fire';
  const K = kit.K;

  // arrow
  const au = { uT: kit.U.uT, uHold: kit.U.uHold, uSunDir: ctx.U.uSunDir, uSunCol: ctx.U.uSunCol, uSkyCol: ctx.U.uSkyCol, uGndCol: ctx.U.uGndCol,
    uFlex: { value: 0 }, uGrow: { value: 0 }, uHeat: { value: 0 }, uGone: { value: 0 } };
  const arrow = kit.mesh(arrowGeometry(), new THREE.ShaderMaterial({ ...kit.blend, depthWrite: true, side: THREE.DoubleSide, forceSinglePass: true,
    uniforms: au, vertexShader: AV, fragmentShader: AF }), 11);
  root.add(arrow);

  // flames: halo first, then tongues, then licks
  const aT = [], idx = [];
  const quad = (kind, id) => { const b = aT.length / 4; for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) aT.push(kind, y, x, id); idx.push(b, b + 1, b + 2, b + 2, b + 1, b + 3); };
  const q0 = aT.length / 4; for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) aT.push(2, x, y, 0); idx.push(q0, q0 + 1, q0 + 2, q0 + 2, q0 + 1, q0 + 3);
  for (let t = 0; t < TONGUES; t++) {
    const b = aT.length / 4;
    for (let i = 0; i <= SEG; i++) aT.push(0, i / SEG, -1, t, 0, i / SEG, 1, t);
    for (let i = 0; i < SEG; i++) { const a = b + i * 2; idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
  }
  for (let l = 0; l < LICKS; l++) quad(1, l);
  const fg = new THREE.BufferGeometry();
  fg.setAttribute('aT', new THREE.Float32BufferAttribute(aT, 4));
  fg.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(aT.length / 4 * 3), 3));
  fg.setIndex(idx);
  const uP = Array.from({ length: N }, () => new THREE.Vector4(0, -99, 0, 0));
  const fu = { uT: kit.U.uT, uHold: kit.U.uHold, uPx: kit.U.uPx, uP: { value: uP }, uDir: { value: new THREE.Vector3(0, 0, -1) },
    uSc: { value: 1 }, uFly: { value: 0 }, uLevel: { value: 0 }, uLen: { value: 1 }, uCalm: { value: 1 } };
  const flames = kit.mesh(fg, new THREE.ShaderMaterial({ ...kit.blend, side: THREE.DoubleSide, forceSinglePass: true, uniforms: fu, vertexShader: FV, fragmentShader: FF }), 10);
  root.add(flames);

  /* ---------- state ---------- */
  let rand = kit.rng(1), flare = 0, flex = 0, fly = 0, roll = 0, nextS = 0, nextSmoke = 0, acc = 0, smokeAcc = 0, mode = '';
  const o = { x: 0, y: 0, z: 0, dx: 0, dz: -1 }, fwd = new THREE.Vector3(0, 0, -1), neg = new THREE.Vector3(0, 0, -1), Z = new THREE.Vector3(0, 0, 1);
  const q = new THREE.Quaternion(), tip = new THREE.Vector3();
  let lead = 0, size = 1, fat = 1, tailLead = 0;   // drawn tip ahead of the true one (m), drawn size, extra girth
  const YELLOW = [2.2, 0.95, 0.05], ORANGE = [1.8, 0.36, 0.008], RED = [0.75, 0.035, 0.003], WHITE = [2.8, 1.7, 0.45], SMOKE = [0.085, 0.062, 0.058];
  const FL = [1.0, 0.78, 0.6], FLHOT = [1.15, 1.1, 1.0], FLRED = [0.78, 0.4, 0.3];            // tints over the kit's own flame ramp
  const R = () => rand() * 2 - 1;
  const emit = (kind, x, y, z, vx, vy, vz, life, col, size, opt) => kit.emit(kind, x, y, z, vx, vy, vz, life, col, size, opt);
  // options are reused objects
  const oTrail = { drag: 2, grav: -0.35, delay: 0 }, oCool = { drag: 2, grav: 0.5, delay: 0 }, oSmoke = { drag: 1.2, grav: -0.3, delay: 0, spin: 1 },
    oSpark = { drag: 1.8, grav: 6, delay: 0 }, oFlame = { drag: 3.5, grav: -1.6, delay: 0, spin: 2 }, oFloat = { drag: 2.4, grav: 0.9, delay: 0 };

  function trailEmber(x, y, z, bx, bz, lag) {                    // a spark that is born yellow and dies dark red where it hangs
    const jx = R() * 0.13, jy = R() * 0.09, jz = R() * 0.13, vx = R() * 0.55 + bx * 0.5, vy = R() * 0.22 + 0.12, vz = R() * 0.55 + bz * 0.5;
    const w = rand(), s = 0.013 + w * w * 0.032;
    oTrail.delay = lag; emit(K.EMBER, x + jx, y + jy, z + jz, vx, vy, vz, 0.2 + rand() * 0.18, rand() < 0.4 ? YELLOW : ORANGE, s * 1.25, oTrail);
    oCool.delay = lag + 0.17 + rand() * 0.1;
    emit(K.EMBER, x + jx + vx * 0.11, y + jy + vy * 0.11, z + jz + vz * 0.11, vx * 0.35, vy * 0.5, vz * 0.35, 0.35 + rand() * 0.55, RED, s, oCool);
  }
  function smoke(x, y, z, size, life, delay, vy) {
    oSmoke.delay = delay;
    emit(K.MIST, x + R() * 0.05, y + 0.06, z + R() * 0.05, R() * 0.16, vy + rand() * 0.14, R() * 0.16, life, SMOKE, size, oSmoke);
  }
  function sparks(x, y, z, n, nx, nz, spread, v0, v1) {
    for (let i = 0, m = kit.count(n); i < m; i++) {
      const b = kit.ball(), v = v0 + rand() * (v1 - v0);
      oSpark.delay = 0;
      emit(K.SPARK, x, y, z, (nx + b[0] * spread) * v, (b[1] * spread + 0.45) * v, (nz + b[2] * spread) * v, 0.25 + rand() * 0.45, i % 4 ? YELLOW : WHITE, 0.014 + rand() * 0.014, oSpark);
    }
  }
  function burst(x, y, z, dx, dz, s) {
    for (let i = 0, m = kit.count(34 * s); i < m; i++) {          // a ball of flame that rolls up and out
      const b = kit.ball(), v = 0.7 + rand() * 2.1;
      oFlame.delay = rand() * 0.05;
      emit(K.FLAME, x + b[0] * 0.06, y + b[1] * 0.06, z + b[2] * 0.06, b[0] * v + dx * 0.9, b[1] * v * 0.7 + 0.5, b[2] * v + dz * 0.9,
        0.28 + rand() * 0.34, i % 3 ? FL : i % 2 ? FLRED : FLHOT, (0.1 + rand() * 0.13) * Math.sqrt(s), oFlame);
    }
    sparks(x, y, z, 40 * s, dx * 0.5, dz * 0.5, 1, 1.6, 5);
    for (let i = 0, m = kit.count(20 * s); i < m; i++) {
      const b = kit.ball(), v = 0.5 + rand() * 1.6;
      oFloat.delay = rand() * 0.2;
      emit(K.EMBER, x, y, z, b[0] * v, b[1] * v * 0.6 + 0.8, b[2] * v, 0.6 + rand() * 0.8, i % 2 ? ORANGE : RED, 0.022 + rand() * 0.022, oFloat);
    }
    for (let i = 0, m = kit.count(6 * s); i < m; i++) smoke(x + R() * 0.45, y + R() * 0.2, z + R() * 0.45, 0.11 + rand() * 0.1, 0.8 + rand() * 0.5, 0.15 + rand() * 0.25, 0.5);
    kit.ring(x, y, z, 0, 1, 0, 0.32, ORANGE, 0.1, 0.95 * s, 'shock');
    kit.glow([x, y, z], 0xff7a24, 7 * s, 3.2, 0.5);
  }

  /** S.at for the drawn arrow, d behind its tip (lead m ahead of the true one); past the path's end it carries straight on. */
  function at(S, d, out) {
    const e = d - lead; S.at(e, out);
    const over = S.path ? S.s - e - S.path.len : 0;
    if (e < 0 && over > 0) { out.x += out.dx * over; out.z += out.dz * over; }
    return out;
  }
  function orient(S) {
    at(S, 0, o); tip.set(o.x, S.pos.y, o.z);
    if (lead > 0.001) fwd.set(o.dx, 0, o.dz); else fwd.copy(S.dir); if (fwd.lengthSq() < 1e-6) fwd.set(0, 0, -1); fwd.normalize();
    neg.copy(fwd).negate(); arrow.quaternion.setFromUnitVectors(Z, neg);
    q.setFromAxisAngle(Z, roll); arrow.quaternion.multiply(q);
    arrow.position.copy(tip); arrow.scale.set(size * fat, size * fat, size);
    fu.uDir.value.copy(fwd); fu.uSc.value = size;
    for (let i = 0; i < N; i++) { at(S, i * STEP * size, o); uP[i].set(o.x, o.y, o.z, o.jump || 0); }
  }

  return {
    root,
    setTier() {},                                        // particle counts follow the tier through kit.count
    start(S) {
      rand = kit.rng(S.seed || 1);
      flare = 0.8; flex = 0.035; fly = 0; tailLead = 0; nextS = 0; nextSmoke = 0.3;
      const d = S.dir, p = S.pos;
      sparks(p.x, p.y, p.z, 14, -d.x * 0.8, -d.z * 0.8, 0.7, 0.8, 2.6);
      for (let i = 0; i < 4; i++) smoke(p.x - d.x * 0.3, p.y, p.z - d.z * 0.3, 0.12, 0.8, i * 0.02, 0.3);
      kit.glow([p.x, p.y, p.z], 0xff7a24, 5, 3, 0.35);
    },
    bounce(e) {
      flare = 1; flex = 0.05;
      const p = e.pos, n = e.n, nx = n ? n.x : 0, nz = n ? n.z : 0;
      sparks(p.x + nx * 0.04, p.y, p.z + nz * 0.04, 34, nx, nz, 0.9, 1.2, 4.2);
      for (let i = 0, m = kit.count(9); i < m; i++) {
        const b = kit.ball(); oFlame.delay = 0;
        emit(K.FLAME, p.x + nx * 0.06, p.y, p.z + nz * 0.06, (nx + b[0]) * 1.3, Math.abs(b[1]) + 0.3, (nz + b[2]) * 1.3, 0.2 + rand() * 0.2, i % 2 ? FL : FLHOT, 0.08 + rand() * 0.07, oFlame);
      }
      kit.ring(p.x + nx * 0.03, p.y, p.z + nz * 0.03, nx, 0, nz, 0.22, ORANGE, 0.05, 0.5, 'shock');
    },
    hit(e) {
      flare = 1.2;
      const p = e.pos, d = e.dir;
      burst(p.x, p.y + 0.04, p.z, d ? d.x : 0, d ? d.z : 0, e.last ? 1.25 : 1);
    },
    cover(e, S) {
      flare = 0.8;
      const p = e?.pos || S.pos;
      burst(p.x, p.y, p.z, 0, 0, 0.5);
    },
    end(e, S) {
      const p = e?.pos || S.pos;
      for (let i = 0, m = kit.count(16); i < m; i++) {
        const b = kit.ball(); oFloat.delay = rand() * 0.25;
        emit(K.EMBER, p.x, p.y, p.z, b[0] * 0.8, b[1] * 0.5 + 0.5, b[2] * 0.8, 0.5 + rand() * 0.7, i % 2 ? ORANGE : RED, 0.02 + rand() * 0.02, oFloat);
      }
      for (let i = 0; i < 5; i++) smoke(p.x - fwd.x * i * 0.2, p.y, p.z - fwd.z * i * 0.2, 0.1, 1.0, 0.08 + i * 0.05, 0.35);
    },

    update(dt, S) {
      const idle = S.mode === 'idle';
      arrow.visible = flames.visible = !idle;
      if (idle) { mode = S.mode; return; }
      if (S.mode === 'nock' && mode !== 'nock') { tailLead = 0; fly = 0; flare = 0; flex = 0; roll = 0; acc = 0; smokeAcc = 0; }
      mode = S.mode;
      const calm = S.calm ? 0.45 : 1, k = Math.min(1, Math.max(0, S.k));
      flare *= Math.exp(-dt * 6); flex *= Math.exp(-dt * 8);
      let level, grow = 1, gone = 0, heat = 1, len = 1;
      if (mode === 'nock') {
        const x = k - 1; grow = 1 + 2.7 * x * x * x + 1.7 * x * x;      // grow-in with a small overshoot
        level = (0.42 + 0.5 * S.pull) * smooth(0.15, 1, k); heat = (0.6 + 0.4 * S.pull) * k; fly = 0;
      } else if (mode === 'fly') {
        fly += (1 - fly) * (1 - Math.exp(-dt * 18)); roll += dt * S.speed * 1.4;
        level = 1 + 0.35 * flare; len = 1 + 0.15 * flare;
      } else {                                                         // the fire dies, the arrow burns away from the tail
        fly += (0.25 - fly) * (1 - Math.exp(-dt * 4));
        level = (1 - smooth(0.05, 0.85, k)) * (1 + 0.3 * flare); heat = 1 - 0.5 * k; gone = smooth(0.25, 1, k);
      }
      // Two cheats for the lens. Top view, on the string: twice the size, tail on the string, head well ahead of the bow;
      // it settles to flight size in .25 s (slowly enough that the tip never moves back). Tail camera: the whole arrow rides ahead, a little smaller.
      const hold = S.hold || 0, big = (1 - (S.third || 0)) * (mode === 'nock' ? 1 : mode === 'fly' ? 1 - smooth(0, 0.25, S.t) : 0);
      if (mode === 'nock') { fly = 0.42 * big; level += (0.3 + 0.15 * S.pull) * big * smooth(0.15, 1, k); heat = Math.max(heat, big * k); }
      if (mode === 'fly') tailLead = 1.35 * hold; else if (mode === 'nock') tailLead = 0;      // kept through 'end': no sliding back
      size = (1 + big) * (1 - 0.16 * hold); fat = 1 + 0.25 * big;
      lead = 1.04 * big + tailLead;
      au.uGrow.value = Math.max(0.001, grow); au.uGone.value = gone; au.uHeat.value = heat * (0.92 + 0.08 * Math.sin(ctx.time * 23) * calm);
      au.uFlex.value = flex;
      fu.uLevel.value = level; fu.uFly.value = fly; fu.uLen.value = len; fu.uCalm.value = calm;
      orient(S);
      const p = tip, d = fwd;
      if (mode === 'fly') {
        const rate = Math.max(0.3, kit.count(10) / 10), step = 0.085 / rate;
        if (S.s - nextS > 2) nextS = S.s - 2;                          // never more than 2 m of catch-up
        while (nextS <= S.s) {
          const lag = S.s - nextS; at(S, 0.45 + lag + rand() * 0.2, o);
          trailEmber(o.x, o.y, o.z, -o.dx, -o.dz, 0);
          nextS += step;
        }
        if (S.s - nextSmoke > 2) nextSmoke = S.s - 2;
        while (nextSmoke <= S.s) {
          at(S, 1.25 + S.s - nextSmoke, o);
          smoke(o.x, o.y, o.z, 0.08 + rand() * 0.1, 0.9 + rand() * 0.7, 0.05, 0.25);
          nextSmoke += (0.11 + rand() * 0.2) / rate;
        }
      } else if (mode === 'nock' && k > 0.4) {                        // standing: a few sparks climb, a wisp of smoke
        acc += dt * (5 + 11 * S.pull) * calm; smokeAcc += dt * (2.5 + 2 * S.pull);
        while (acc >= 1) {
          acc--; const b = (0.04 + rand() * 0.3) * size; oFloat.delay = 0; oTrail.delay = 0;
          emit(K.EMBER, p.x - d.x * b + R() * 0.05, p.y + 0.05, p.z - d.z * b + R() * 0.05, R() * 0.18, 0.35 + rand() * 0.45, R() * 0.18, 0.35 + rand() * 0.5, rand() < 0.4 ? YELLOW : ORANGE, 0.012 + rand() * 0.014, oTrail);
        }
        while (smokeAcc >= 1) { smokeAcc--; smoke(p.x - d.x * 0.18 * size, p.y + 0.22 * size, p.z - d.z * 0.18 * size, 0.06, 0.9, 0, 0.3); }
      }
    },
  };
}

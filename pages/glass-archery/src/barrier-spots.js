// The still barriers (maker P, slice 7): bumper, portal mouths, bonus ring. 3 draws: the level's body and trim
// (both cast) and one glow mesh of our own. Every unit is stamped from a template into buffers made once.
import * as THREE from 'three';
import { AH, clamp } from './layout.js';
import { BAR_COLOR, BAR_H } from './barriers.js';
import { FLOOR_LIFT } from './barrier-skins.js';

const PI = Math.PI, TAU = PI * 2, NU = 32;                          // 16 barriers, a portal takes two units
const R_BUMP = .42, R_PORT = .78, R_RING = .62;
const P_OFF = .45, LEAN = 42 * PI / 180;                            // mouth: metres inside the wall, lean back
const RING_LEAN = 30 * PI / 180;                                    // hoop leans away from the bow, so the top lens sees a hoop
const V2 = (x, y) => new THREE.Vector2(x, y);
const M = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(sx, sy, sz));

/* ================================ templates ================================
 * a template = list of parts {g: BufferGeometry, m: Matrix4, c: [r,g,b] linear, f: glow mode} merged once.
 * glow modes: 0 lit line, 1 swirl, 2 burst ring, 3 dark backing                                            */
function bake(parts) {
  const p = [], n = [], c = [], f = [], l = [], ix = [], v = new THREE.Vector3(), nm = new THREE.Matrix3();
  for (const { g, m = M(), c: col = [1, 1, 1], f: mode = 0 } of parts) {
    const P = g.attributes.position, N = g.attributes.normal, base = p.length / 3; nm.getNormalMatrix(m);
    const R = g.parameters?.radius || g.parameters?.outerRadius || 1;
    for (let i = 0; i < P.count; i++) {
      l.push(mode === 1 ? P.getX(i) / R : 0, mode === 1 ? P.getY(i) / R : 0);
      v.fromBufferAttribute(P, i).applyMatrix4(m); p.push(v.x, v.y, v.z);
      v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); n.push(v.x, v.y, v.z); c.push(...col); f.push(mode);
    }
    if (g.index) for (const i of g.index.array) ix.push(base + i); else for (let i = 0; i < P.count; i++) ix.push(base + i);
  }
  return { p: new Float32Array(p), n: new Float32Array(n), c: new Float32Array(c), f: new Float32Array(f), l: new Float32Array(l), i: ix, nv: p.length / 3 };
}
/** Flat ribbon along points [[x,y]..], facing +z. */
function ribbon(pts, w, closed = false) {
  const P = [], N = [], I = [], n = pts.length;
  for (let i = 0; i < n; i++) {
    const a = pts[closed ? (i + n - 1) % n : Math.max(0, i - 1)], b = pts[closed ? (i + 1) % n : Math.min(n - 1, i + 1)];
    let tx = b[0] - a[0], ty = b[1] - a[1]; const d = Math.hypot(tx, ty) || 1; tx /= d; ty /= d;
    P.push(pts[i][0] - ty * w / 2, pts[i][1] + tx * w / 2, 0, pts[i][0] + ty * w / 2, pts[i][1] - tx * w / 2, 0); N.push(0, 0, 1, 0, 0, 1);
  }
  for (let i = 0; i < (closed ? n : n - 1); i++) { const a = i * 2, b = ((i + 1) % n) * 2; I.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g;
}
// drawn numerals in a box 1 tall, .6 wide
const DIGIT = ['M-.3,.25 -.15,.5 .15,.5 .3,.25 .3,-.25 .15,-.5 -.15,-.5 -.3,-.25 -.3,.25', 'M-.2,.28 .05,.5 .05,-.5', 'M-.28,.28 -.14,.5 .16,.5 .3,.3 .24,.08 -.3,-.5 .3,-.5',
  'M-.28,.5 .26,.5 -.02,.08 .2,.02 .3,-.2 .18,-.46 -.1,-.5 -.3,-.36', 'M.14,-.5 .14,.5 -.3,-.18 .32,-.18', 'M.26,.5 -.24,.5 -.28,.04 .1,.1 .3,-.14 .2,-.42 -.06,-.5 -.3,-.4',
  'M.22,.48 -.08,.34 -.28,-.06 -.24,-.38 0,-.5 .24,-.4 .3,-.14 .12,.04 -.24,-.08', 'M-.3,.5 .3,.5 -.08,-.5', 'M0,.04 -.24,.2 -.18,.44 0,.5 .18,.44 .24,.2 0,.04 -.3,-.18 -.22,-.42 0,-.5 .22,-.42 .3,-.18 0,.04',
  'M.24,.08 -.12,-.04 -.3,.14 -.24,.4 0,.5 .24,.38 .28,.06 .08,-.34 -.22,-.48'].map((s) => s.slice(1).split(' ').map((q) => q.split(',').map(Number)));
const disc = (r, n = 32) => new THREE.CircleGeometry(r, n);
const ring = (a, b, n = 40, t0 = 0, len = TAU) => new THREE.RingGeometry(a, b, n, 1, t0, len);
const cyl = (a, b, h, n = 12, open = false) => new THREE.CylinderGeometry(a, b, h, n, 1, open);
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const torus = (r, t, n = 28, rs = 5) => new THREE.TorusGeometry(r, t, rs, n);
const lathe = (pts, n = 18) => new THREE.LatheGeometry(pts.map((q) => V2(q[0], q[1])), n);
const flat = (m) => M(0, 0, 0, -PI / 2).premultiply(m);              // XY picture laid on the floor, top toward -z

/* colours of the glow mesh: line (HDR, thin), area (held under 1 so it never blows), pale, dark backing */
function inks(hex) {
  const k = new THREE.Color(hex), max = Math.max(k.r, k.g, k.b), at = (s, w = 0) => [(k.r / max) * s + w, (k.g / max) * s + w, (k.b / max) * s + w];
  return { line: at(1.6), area: at(.8), pale: at(1.3, .5), dark: at(.025, .006) };
}
const digitParts = (d, m, size, ink) => [{ g: ribbon(DIGIT[d], .3), m: M(0, 0, -.004).premultiply(M(0, 0, 0, 0, 0, 0, size, size, 1)).premultiply(m), c: ink.dark, f: 3 },
  { g: ribbon(DIGIT[d], .15), m: M(0, 0, 0, 0, 0, 0, size, size, 1).premultiply(m), c: ink.pale }];

function bumperT() {
  const K = inks(BAR_COLOR.bumper), H = BAR_H, up = (y) => M(0, y, 0), lay = (y) => M(0, y, 0, -PI / 2);
  const dome = [[.42, H - .27], [.405, H - .17], [.34, H - .08], [.22, H - .025], [.001, H]];
  const skin = (a, b, lift) => { const pts = []; for (let i = 0; i <= 4; i++) { const r = a + (b - a) * i / 4; let j = 0; while (j < dome.length - 2 && dome[j + 1][0] > r) j++; const [r0, y0] = dome[j], [r1, y1] = dome[j + 1]; pts.push([r + lift * .5, y0 + (y1 - y0) * clamp((r0 - r) / (r0 - r1), 0, 1) + lift]); } return lathe(pts, 24); };
  return {
    body: bake([{ g: lathe([[.001, .02], [.33, .02], [.27, .22], [.23, .6], [.27, H - .3], [.33, H - .25]], 16) }]),
    trim: bake([{ g: cyl(.4, .43, .09, 24), m: up(.045) }, { g: lathe([[.3, H - .3], [.43, H - .28], ...dome], 24) }]),
    glow: bake([
      { g: cyl(.375, .375, .2, 24, true), m: up(AH - .1), c: K.line },                       // the band at arrow height
      { g: cyl(.39, .39, .045, 24, true), m: up(AH + .025), c: K.dark, f: 3 }, { g: cyl(.39, .39, .045, 24, true), m: up(AH - .225), c: K.dark, f: 3 },
      { g: ring(.26, .375, 24), m: lay(AH), c: K.area }, { g: ring(.26, .375, 24), m: lay(AH - .2), c: K.dark, f: 3 },
      { g: skin(.385, .2, .012), c: K.area }, { g: skin(.2, .15, .014), c: K.dark, f: 3 }, { g: skin(.1, .002, .016), c: K.line }, { g: skin(.32, .285, .018), c: K.pale },
      { g: torus(.432, .018, 24, 4), m: lay(H - .275), c: K.line },
      { g: ring(.47, .62, 32), m: lay(.018), c: K.dark, f: 3 }, { g: ring(.5, .58, 32), m: lay(.022), c: K.area },
      { g: ring(.5, .6, 32), m: lay(AH), c: K.pale, f: 2 },
    ]),
  };
}

/* mouth: local +z out of the mouth, centre at the origin (stamped leaned). floor: wall point at the origin, +z into the yard */
function portalT() {
  const K = inks(BAR_COLOR.portal), R = R_PORT, z = (d) => M(0, 0, d);
  const arc = []; for (let i = 0; i <= 24; i++) { const a = PI + i / 24 * PI; arc.push([Math.cos(a) * 1.02, Math.sin(a) * 1.02]); }   // half circle toward +z once laid down
  return {
    trim: bake([{ g: torus(R + .06, .09, 26), m: z(0) }, ...[0, 1, 2, 3].map((i) => { const a = PI / 4 + i * PI / 2; return { g: box(.15, .15, .24), m: M(Math.cos(a) * (R + .09), Math.sin(a) * (R + .09), 0, 0, 0, a) }; })]),
    body: bake([{ g: box(.2, .5, .26), m: M(-.56, .25, P_OFF + .34) }, { g: box(.2, .5, .26), m: M(.56, .25, P_OFF + .34) }]),
    glow: bake([
      { g: disc(R, 28), m: z(.01), c: K.line, f: 1 },
      { g: disc(R, 24), m: M(0, 0, -.05, 0, PI), c: K.dark, f: 3 },
      { g: ring(R - .1, R, 28), m: z(.035), c: K.line },
      { g: ring(R + .03, R + .1, 28), m: z(.1), c: K.line },
      { g: ring(R + .02, R + .22, 28), m: z(-.04), c: K.dark, f: 3 },
      { g: ring(R - .04, R + .12, 24), m: z(.12), c: K.pale, f: 2 },
    ]),
    floor: bake([{ g: ribbon(arc, .2), m: flat(M(0, .016, 0)), c: K.dark, f: 3 }, { g: ribbon(arc, .09), m: flat(M(0, .022, 0)), c: K.line }]),
    plate: bake([{ g: disc(.29, 24), m: z(0), c: K.dark, f: 3 }, { g: ring(.29, .35, 24), m: z(.002), c: K.line }]),
    digit: DIGIT.map((_, d) => ({ plate: bake(digitParts(d, M(0, 0, .012), .4, K)), floor: bake(digitParts(d, flat(M(0, .024, .55)), .62, K)) })),
  };
}

/* hoop: centre at the origin, long side x, front +z */
function ringT() {
  const K = inks(BAR_COLOR.ring), R = R_RING, z = (d) => M(0, 0, d);
  const feather = new THREE.ExtrudeGeometry(new THREE.Shape([V2(0, -.05), V2(.2, -.03), V2(.44, .09), V2(.22, .07), V2(0, .05)]), { depth: .05, bevelEnabled: false }); feather.translate(0, 0, -.025);
  const wings = [], edge = [];
  for (const s of [-1, 1]) [[.2, .5, 1], [.04, .12, .85], [-.12, -.22, .65]].forEach(([y, a, k]) => {
    const m = M(s * (R + .05), y, 0, 0, s < 0 ? PI : 0, a, k); wings.push({ g: feather, m });
    edge.push({ g: ribbon([[.04, 0], [.22, .02], [.43, .088]], .055), m: M(0, 0, .03).premultiply(m), c: K.line });
  });
  // the x2 plate, leaned back to the top lens
  const py = R + .46, pm = M(0, py, 0, RING_LEAN - PI / 4), at = (d) => M(0, 0, d).premultiply(pm), w = .52, h = .31;
  const round = (a, b) => { const q = []; for (const [cx, cy, t] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let i = 0; i <= 3; i++) { const g = (t + i / 3) * PI / 2; q.push([cx * (a - .12) + Math.cos(g) * .12, cy * (b - .12) + Math.sin(g) * .12]); } return q; };
  const face = new THREE.ShapeGeometry(new THREE.Shape(round(w, h).map((q) => V2(q[0], q[1]))));
  const X = [[[-.33, .13], [-.08, -.13]], [[-.08, .13], [-.33, -.13]]], two = DIGIT[2].map((q) => [q[0] * .42 + .2, q[1] * .42]);
  return {
    trim: bake([{ g: torus(R + .055, .06, 32), m: z(0) }, ...wings, { g: cyl(.025, .025, .22, 6), m: M(0, R + .14, -.02) }]),
    stand: bake([{ g: cyl(.035, .05, AH - R * Math.cos(RING_LEAN) - .06, 8), m: M(0, -(AH + R * Math.cos(RING_LEAN) + .06) / 2, 0) }, { g: cyl(.16, .2, .07, 14), m: M(0, -AH + .035, 0) }]),
    glow: bake([
      { g: ring(R - .005, R + .045, 32), m: z(.065), c: K.line }, { g: ring(R + .045, R + .105, 32), m: z(.063), c: K.area }, { g: ring(R - .05, R - .005, 32), m: z(.062), c: K.dark, f: 3 },
      { g: ring(R - .005, R + .1, 32), m: M(0, 0, -.075, 0, PI), c: K.line },
      { g: ring(R + .105, R + .21, 32), m: z(.064), c: K.dark, f: 3 }, { g: ring(R - .12, R - .048, 32), m: z(.062), c: K.dark, f: 3 },   // dark rim: gold holds on grass and grey sky
      { g: ring(R - .12, R + .21, 32), m: M(0, 0, -.07, 0, PI), c: K.dark, f: 3 },
      ...edge,
      { g: face, m: at(0), c: K.dark, f: 3 }, { g: face, m: M(0, 0, -.02, 0, PI).premultiply(pm), c: K.dark, f: 3 }, { g: ribbon(round(w, h), .05, true), m: at(.004), c: K.line },
      ...X.map((s) => ({ g: ribbon(s, .085), m: at(.008), c: K.pale })), { g: ribbon(two, .085), m: at(.008), c: K.pale },
      { g: ring(R - .06, R + .08, 32), m: z(.09), c: K.pale, f: 2 },
    ]),
    floor: bake([                                                   // ground line: where the hoop's width is
      { g: ribbon([[-R, 0], [R, 0]], .2), m: flat(M(0, -AH + .014, 0)), c: K.dark, f: 3 }, { g: ribbon([[-R, 0], [R, 0]], .075), m: flat(M(0, -AH + .02, 0)), c: K.line },
      ...[-R, R].map((x) => ({ g: disc(.11, 12), m: flat(M(x, -AH + .024, 0)), c: K.line })),
    ]),
  };
}

/* ================================ module ================================ */
export function createSpots(ctx, skins) {
  const A = ctx.api.atmos, root = new THREE.Group(); root.name = 'barrier-spots'; ctx.scene?.add(root);
  const T = { bumper: bumperT(), portal: portalT(), ring: ringT() };
  const uS = { value: Array.from({ length: NU }, () => new THREE.Vector4()) }, uC = { value: Array.from({ length: NU }, () => new THREE.Vector4()) }, uSpin = { value: 0 };

  // room for the worst case of each layer: every unit the biggest kind
  const most = (key, k) => Math.max(...Object.values(T).map((t) => (key === 'glow' ? [t.glow, t.floor, t.plate, t.digit?.[8].plate, t.digit?.[8].floor] : [t[key], key === 'trim' ? t.stand : null]).reduce((s, q) => s + size(q, k), 0)));
  const size = (t, k) => (!t ? 0 : k ? t.i.length : t.nv);
  function layer(key, attrs) {
    const nv = most(key) * NU, g = new THREE.BufferGeometry();
    for (const [name, s] of attrs) g.setAttribute(name, new THREE.BufferAttribute(new Float32Array(nv * s), s).setUsage(THREE.DynamicDrawUsage));
    g.setIndex(new THREE.BufferAttribute(new Uint32Array(most(key, 1) * NU), 1)); g.setDrawRange(0, 0);
    return { g, nv: 0, ni: 0 };
  }
  const lit = [['position', 3], ['normal', 3], ['color', 3]];                  // colour stays white: the skin may ask for it
  const L = { body: layer('body', lit), trim: layer('trim', lit), glow: layer('glow', [['position', 3], ['color', 3], ['aU', 1], ['aF', 1], ['aL', 2]]) };

  const glowMat = new THREE.ShaderMaterial({ name: 'barrier-spots-glow', uniforms: { ...(A?.atmosUniforms(ctx) || { uTime: ctx.U.uTime }), uS, uC, uSpin }, side: THREE.DoubleSide,
    vertexShader: /* glsl */`attribute vec3 color; attribute float aU, aF; attribute vec2 aL; uniform vec4 uS[${NU}], uC[${NU}];
varying vec3 vC, vW; varying vec2 vL; flat varying float vF; varying vec3 vS;
void main(){ int u = int(aU + .5); vec4 s = uS[u]; vec3 c = uC[u].xyz, p = position;
  vC = color; vL = aL; vF = aF; vS = s.xyz;
  if (aF > 1.5 && aF < 2.5) { if (s.z <= 0. || s.z >= 1.) { vW = p; gl_Position = vec4(2., 2., 2., 1.); return; } p = c + (p - c)*(1. + .9*s.z); }
  if (s.w != 0.) { p.y *= 1. - s.w; p.xz = c.xz + (p.xz - c.xz)*(1. + .6*s.w); }
  vW = p; gl_Position = projectionMatrix*viewMatrix*vec4(p, 1.); }`,
    fragmentShader: (A?.ATMOS_GLSL || 'uniform float uTime;') + /* glsl */`
uniform float uSpin; varying vec3 vC, vW; varying vec2 vL; flat varying float vF; varying vec3 vS;
void main(){ vec3 c = vC; float flash = vS.x, dim = vS.y;
  if (vF > .5 && vF < 1.5) {   // swirl: arms running inward to a dark eye
    float r = length(vL), a = atan(vL.y, vL.x), arm = sin(a*3. + r*11. + uSpin*3.2), fine = sin(a*5. - r*7. + uSpin*5.);
    float k = smoothstep(.25, .95, arm)*smoothstep(.08, .55, r) + .25*smoothstep(.7, 1., fine)*smoothstep(.3, .9, r);
    c = vC*(.045 + .1*r*r + .62*k*(.35 + .65*r)) + vec3(1.2, 1., 1.6)*exp(-r*r*60.)*.5;
    c += (vC*.34 + .05)*flash*(1. - .6*r);
  } else if (vF > 1.5 && vF < 2.5) {   // burst ring: stays bright and breaks up in grain (opaque: darkening it left a muddy band)
    if (fract(52.98*fract(dot(gl_FragCoord.xy, vec2(.0671, .00584)))) < vS.z*1.3 - .1) discard;
    c *= 1.25;
  } else if (vF < 2.5) { c = c*(1. + .6*flash) + flash*.22; c *= 1. - .82*dim; }
  else c *= 1. - .4*dim;
  ${A ? 'c = mix(c, applyFog(c, vW, cameraPosition), .3);' : ''}
  gl_FragColor = vec4(c, 1.); }` });

  const meshes = [['body', skins.body], ['trim', skins.trim], ['glow', glowMat]].map(([k, m]) => {
    const q = new THREE.Mesh(L[k].g, m); q.name = 'spots-' + k; q.frustumCulled = false; q.matrixAutoUpdate = false; q.visible = false; q.layers.enable(1); q.receiveShadow = k !== 'glow'; root.add(q); return q;
  });

  const rest = { body: new Float32Array(L.body.g.attributes.position.array.length), trim: new Float32Array(L.trim.g.attributes.position.array.length) };
  const units = Array.from({ length: NU }, () => ({ type: '', bar: -1, x: 0, z: 0, k: 1, squash: 0, sv: 0, range: { body: [0, 0], trim: [0, 0] } }));
  let n = 0;
  const v = new THREE.Vector3(), nm = new THREE.Matrix3();
  function stamp(key, t, m, u) {
    if (!t) return; const o = L[key], A_ = o.g.attributes, P = A_.position.array, I = o.g.index.array, base = o.nv;
    nm.getNormalMatrix(m);
    for (let i = 0; i < t.nv; i++) {
      const j = (base + i) * 3; v.fromArray(t.p, i * 3).applyMatrix4(m); if (key === 'glow' && v.y < .05) v.y += FLOOR_LIFT; v.toArray(P, j);
      if (key === 'glow') { A_.color.array.set([t.c[i * 3], t.c[i * 3 + 1], t.c[i * 3 + 2]], j); A_.aU.array[base + i] = u; A_.aF.array[base + i] = t.f[i]; A_.aL.array[(base + i) * 2] = t.l[i * 2]; A_.aL.array[(base + i) * 2 + 1] = t.l[i * 2 + 1]; }
      else { v.fromArray(t.n, i * 3).applyMatrix3(nm).normalize().toArray(A_.normal.array, j); A_.color.array.fill(1, j, j + 3); }
    }
    for (let i = 0; i < t.i.length; i++) I[o.ni + i] = base + t.i[i];
    o.nv += t.nv; o.ni += t.i.length;
  }
  function unit(type, bar, x, y, z, k) {
    const u = units[n]; u.type = type; u.bar = bar; u.x = x; u.z = z; u.k = k; u.squash = u.sv = 0;
    uS.value[n].set(0, 0, 0, 0); uC.value[n].set(x, y, z, 0); u.range.body[0] = L.body.nv; u.range.trim[0] = L.trim.nv;
    return u;
  }
  function close(u) { u.range.body[1] = L.body.nv; u.range.trim[1] = L.trim.nv; n++; }

  function mouth(bar, q, pair, k) {
    const yaw = Math.atan2(q.nx, q.nz), at = M(q.x, 0, q.z, 0, yaw, 0);                // wall point, +z into the yard
    const lean = M(q.x + q.nx * P_OFF, AH, q.z + q.nz * P_OFF, -LEAN, yaw, 0, k);
    const c = [q.x + q.nx * P_OFF, AH, q.z + q.nz * P_OFF], u = unit('portal', bar, c[0], c[1], c[2], k), d = clamp(pair | 0, 0, 9), t = T.portal;
    stamp('body', t.body, at, n); stamp('trim', t.trim, lean, n); stamp('glow', t.glow, lean, n); stamp('glow', t.floor, at, n);
    stamp('glow', t.digit[d].floor, M(q.x + q.nx * .55, 0, q.z + q.nz * .55 - .55), n);                    // upright for the archer on every wall
    const plate = M(q.x + q.nx * (P_OFF - .2), AH + .95 * k, q.z + q.nz * (P_OFF - .2), -PI / 4).multiply(M(0, .1, .14));
    stamp('glow', t.plate, plate, n); stamp('glow', t.digit[d].plate, plate, n);
    close(u);
  }

  function build(list = ctx.stage?.barriers) {
    n = 0; for (const k in L) L[k].nv = L[k].ni = 0;
    (list || []).forEach((b, i) => {
      if (n > NU - 2) return;
      if (b.type === 'bumper') {
        const k = clamp((b.r || R_BUMP) / R_BUMP, .5, 1), u = unit('bumper', i, b.x, AH, b.z, k), m = M(b.x, 0, b.z, 0, 0, 0, k, 1, k);
        for (const key of ['body', 'trim', 'glow']) stamp(key, T.bumper[key], m, n);
        close(u);
      } else if (b.type === 'ring') {
        const k = clamp((b.w || 2 * R_RING) / (2 * R_RING), .5, 1), a = b.ang || 0, ang = Math.cos(a) < 0 ? a + PI : a;   // front toward the bow
        const u = unit('ring', i, b.x, AH, b.z, k), m = M(b.x, AH, b.z, 0, -ang, 0, k, 1, 1);
        const up = M(b.x, AH, b.z, -RING_LEAN, -ang, 0, k, 1, 1);
        stamp('trim', T.ring.trim, up, n); stamp('trim', T.ring.stand, m, n); stamp('glow', T.ring.glow, up, n); stamp('glow', T.ring.floor, m, n);
        close(u);
      } else if (b.type === 'portal' && b.a && b.b) {
        const k = clamp((b.w || 2 * R_PORT) / (2 * R_PORT), .5, 1);
        mouth(i, b.a, b.pair ?? 1, k); mouth(i, b.b, b.pair ?? 1, k);
      }
    });
    Object.keys(L).forEach((key, j) => {
      const o = L[key]; o.g.setDrawRange(0, o.ni); meshes[j].visible = o.ni > 0; if (!o.ni) return;
      for (const name in o.g.attributes) o.g.attributes[name].needsUpdate = true; o.g.index.needsUpdate = true;
      if (rest[key]) rest[key].set(o.g.attributes.position.array);
    });
  }

  // the mushroom's solid parts squash on the CPU, only while it rings
  function squashSolid(u, s) {
    for (const key of ['body', 'trim']) {
      const at = L[key].g.attributes.position, P = at.array, R = rest[key], [a, b] = u.range[key], w = 1 + .6 * s;
      for (let i = a * 3; i < b * 3; i += 3) { P[i] = u.x + (R[i] - u.x) * w; P[i + 1] = R[i + 1] * (1 - s); P[i + 2] = u.z + (R[i + 2] - u.z) * w; }
      at.needsUpdate = true;
    }
  }
  const hit = (i, type, fn) => { for (let j = 0; j < n; j++) if (units[j].bar === i && units[j].type === type) fn(units[j], uS.value[j]); };
  const bounce = (e) => { if (e?.barType === 'bumper') hit(e.bar, 'bumper', (u, s) => { s.x = 1; s.z = .001; u.sv = ctx.reduced ? .8 : 2.6; }); };
  const portal = (e) => hit(e?.bar, 'portal', (u, s) => { s.x = 1; s.z = .001; });
  const ringHit = (e) => hit(e?.bar, 'ring', (u, s) => { s.x = 1; s.y = 1; s.z = .001; });
  const restore = () => { for (let j = 0; j < n; j++) uS.value[j].y = 0; };          // taken rings come back at the next shot
  ctx.bus?.on('release', restore);

  function update(dt = 0) {
    uSpin.value += dt * (ctx.reduced ? .25 : 1);
    const aiming = ctx.state === 'aim' || ctx.state === 'draw';
    for (let j = 0; j < n; j++) {
      const u = units[j], s = uS.value[j];
      if (aiming) s.y = 0;
      if (s.x > 0) s.x = Math.max(0, s.x - dt * 3);
      if (s.z > 0) { s.z += dt / .45; if (s.z >= 1) s.z = 0; }
      if (u.sv || u.squash) {                                       // damped spring
        const h = Math.min(dt, 1 / 30); u.sv += (-420 * u.squash - 15 * u.sv) * h; u.squash = clamp(u.squash + u.sv * h, -.15, .25);
        if (Math.abs(u.squash) < .002 && Math.abs(u.sv) < .03) u.squash = u.sv = 0;
        s.w = u.squash; squashSolid(u, u.squash);
      }
    }
  }
  function setTier(t) { meshes[0].castShadow = meshes[1].castShadow = t > 0; }
  setTier(ctx.tier ?? 2);
  return { root, build, update, bounce, portal, ringHit, setTier };
}

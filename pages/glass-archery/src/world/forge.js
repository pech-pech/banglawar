// Volcano forge (owner FORGE): basalt yard with lava-lit seams, iron walls with molten gutters, anvil blockers, fire vents,
// lava river and falls, forge hall with trip hammer and chimneys, volcano, smoke. Embers, rune plates: world-kit.js.
import * as THREE from 'three';
import { BIG, WORLD, YARD, BLOCK_H, AH, SUN, mulberry32, noise2, clamp } from '../layout.js';
import { V, M4, PI, ss, lerp, CZ, HX, HZ, Kit, noiseTex } from '../field-land.js';
import { runePlates, nearRail, weather } from '../world-kit.js';
import { shift } from '../spread.js';

const LAVA_Y = -.55, NF = 4, NB = 4, SINK = 2.2, BEAT = 3.6;
const RX = BIG ? HX + 3.6 : 8.6, RZ = BIG ? 4.1 - YARD.z0 : 10.6, RR = 3, DX = BIG ? 12 : 0, DZ = BIG ? -40 : 0;   // the river runs round the yard; DX, DZ: how far the far side moved
const FALLS = [{ x: -12.6 - DX, w: 3.4, h: 8.2 }, { x: 14.2 + DX, w: 2.6, h: 6.2 }];
// place in the small yard that this place of the arena came from (spread() backwards): the old hills keep their distance
const home = BIG ? (x, z) => [Math.abs(x) < HX ? x * 5 / HX : x - Math.sign(x) * DX, z > 15.5 ? z : z < YARD.z0 ? z - DZ : 15.5 - (15.5 - z) * 22 / 62] : (x, z) => [x, z];
const IRON = 0x1d2028, IRON2 = 0x32353f, ROCK = 0x20232b, f1 = (v) => (v < 0 ? `(${v.toFixed(3)})` : v.toFixed(3)), v3 = (a) => `vec3(${a.map(f1).join(',')})`;

/* ---------- river: a U round the yard, open to the lake behind the player. Same maths in JS and GLSL ---------- */
const segD = (x, z, a, b, c, d) => { const u = c - a, v = d - b, t = clamp(((x - a) * u + (z - b) * v) / (u * u + v * v), 0, 1); return Math.hypot(x - a - u * t, z - b - v * t); };
function riverD(x, z) {
  const a = Math.abs(x) - RX + RR, b = -z - RZ + RR;
  let d = Math.abs(Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - RR);
  for (const f of FALLS) d = Math.min(d, segD(x, z, f.x, -14.4 + DZ, Math.sign(f.x) * (7.7 + DX), -9.7 + DZ) + .1);
  return d;
}
const RIVER = /* glsl */`
float segD(vec2 p, vec2 a, vec2 b){ vec2 d = b-a; return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.)); }
float riverD(vec2 p){ vec2 a = vec2(abs(p.x),-p.y) - vec2(${f1(RX - RR)},${f1(RZ - RR)}); float d = abs(length(max(a,0.)) + min(max(a.x,a.y),0.) - ${f1(RR)});
  ${FALLS.map((f) => `d = min(d, segD(p, vec2(${f1(f.x)},${BIG ? f1(-14.4 + DZ) : '-14.4'}), vec2(${f1(Math.sign(f.x) * (7.7 + DX))},${BIG ? f1(-9.7 + DZ) : '-9.7'})) + .1);`).join(' ')} return d; }
// way along the river: from the forge mouth to both sides, then toward the player
float riverS(vec2 p){ vec2 a = vec2(abs(p.x),-p.y) - vec2(${f1(RX - RR)},${f1(RZ - RR)}); if (a.x <= 0.) return abs(p.x); if (a.y <= 0.) return ${f1(RX - RR + RR * PI / 2)} - a.y; return ${f1(RX - RR)} + ${f1(RR)}*atan(a.x, a.y); }
// light that the river throws on rock and iron from below; the walls keep it out of the yard
vec3 lavaLight(vec3 p, vec3 n){ float d = riverD(p.xz), h = max(p.y + .5, 0.); vec2 g = vec2(riverD(p.xz+vec2(.1,0.)), riverD(p.xz+vec2(0.,.1))) - d;
  vec3 to = normalize(vec3(-g.x*10.*d, -h, -g.y*10.*d) + 1e-3); float out_ = smoothstep(.15, .9, max(abs(p.x)-${f1(HX)}, abs(p.z-${f1(CZ)})-${f1(HZ)}));
  float w = .5 + .5*dot(n, to), f = exp(-d*.42 - h*.36)*(.92 + .08*sin(uTime*1.7 + p.x*.4 + p.z*.3));
  return vec3(1.7,.34,.05)*w*f*out_; }`;
const HEAT = /* glsl */`
// 0 cold crust .. 1 white-hot, kept below glaring: the discs stay the brightest things
vec3 heat(float t){ return mix(mix(vec3(.030,.010,.012), vec3(.46,.030,.005), smoothstep(.08,.46,t)), vec3(1.30,.33,.045), smoothstep(.38,.98,t)); }`;

const box = (w, h, d, b = .04) => {   // box with rounded-looking bevels: 44 triangles, each corner has one vertex per face
  const g = new THREE.BufferGeometry(), P = [], N = [], I = [], H = [w / 2, h / 2, d / 2], S = [-1, 1], id = {}; b = Math.min(b, w * .4, h * .4, d * .4);
  for (const x of S) for (const y of S) for (const z of S) for (let a = 0; a < 3; a++) { const s = [x, y, z]; id[[x, y, z, a]] = P.length / 3; for (let k = 0; k < 3; k++) { P.push(s[k] * (H[k] - (k === a ? 0 : b))); N.push(k === a ? s[k] : 0); } }
  const at = (i) => V(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]), tri = (i, j, k) => { const A = at(i), B = at(j), C = at(k), n = B.clone().sub(A).cross(C.clone().sub(A)); n.dot(A.add(B).add(C)) < 0 ? I.push(i, k, j) : I.push(i, j, k); }, quad = (i, j, k, l) => { tri(i, j, k); tri(i, k, l); };
  const pt = (a, sa, u, su, v, sv, face) => { const s = []; s[a] = sa; s[u] = su; s[v] = sv; return id[[s[0], s[1], s[2], face]]; };
  for (let a = 0; a < 3; a++) { const u = (a + 1) % 3, v = (a + 2) % 3;
    for (const s of S) quad(pt(a, s, u, -1, v, -1, a), pt(a, s, u, 1, v, -1, a), pt(a, s, u, 1, v, 1, a), pt(a, s, u, -1, v, 1, a));
    for (const p of S) for (const q of S) quad(pt(a, -1, u, p, v, q, u), pt(a, 1, u, p, v, q, u), pt(a, 1, u, p, v, q, v), pt(a, -1, u, p, v, q, v)); }
  for (const x of S) for (const y of S) for (const z of S) tri(id[[x, y, z, 0]], id[[x, y, z, 1]], id[[x, y, z, 2]]);
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g;
};

// basalt and iron stay blue-black under the orange sun: only lava, fire and embers are orange
const COOL = (k) => `
 reflectedLight.directDiffuse = mix(reflectedLight.directDiffuse, dot(reflectedLight.directDiffuse, vec3(.30,.55,.15))*vec3(.62,.95,1.55), ${k});
 reflectedLight.indirectDiffuse = mix(reflectedLight.indirectDiffuse, dot(reflectedLight.indirectDiffuse, vec3(.30,.55,.15))*vec3(.62,.95,1.55), ${k});
 reflectedLight.indirectSpecular = dot(reflectedLight.indirectSpecular, vec3(.30,.55,.15))*vec3(.62,.95,1.55);`;

export function createWorld(ctx) {
  const { scene, bus, U } = ctx, A = ctx.api.atmos, rnd = mulberry32(6107), G = new THREE.Group(); G.name = 'forge'; scene.add(G);
  const uNo = { value: noiseTex() }, uSlam = { value: 99 }, uHit = { value: new THREE.Vector4(0, 0, 0, 99) };
  const uFp = { value: Array.from({ length: NF }, () => new THREE.Vector4(0, 0, 1, 0)) }, uFr = { value: new Float32Array(NF) };   // vents: x, z, r, on 0..1; roar 0..1
  const LIB = A.ATMOS_GLSL + '\nuniform sampler2D uNo;\n' + RIVER + HEAT;
  const shader = (vs, fs, o = {}) => new THREE.ShaderMaterial({ uniforms: { ...A.atmosUniforms(ctx), uNo, uSlam, uHot: uHit, uFp, uFr }, vertexShader: LIB + vs, fragmentShader: LIB + fs, ...o });
  const put = (g, m, o = {}) => { const q = g.isObject3D ? g : new THREE.Mesh(g, m); q.frustumCulled = false; q.matrixAutoUpdate = false; Object.assign(q, o); G.add(q); return q; };

  /* ---------- lit matter: iron and basalt share one shader body ---------- */
  const matter = (vertexColors, o = {}) => { const m = new THREE.MeshStandardMaterial({ roughness: .62, metalness: .0, vertexColors });
    m.onBeforeCompile = (s) => { s.uniforms.uNo = uNo; if (o.sway) s.vertexShader = `attribute float aS; uniform float uTime;\n${s.vertexShader}`.replace('#include <project_vertex>', /* glsl */`
  vec4 mvPosition = vec4(transformed, 1.);
  #ifdef USE_INSTANCING
  mvPosition = instanceMatrix*mvPosition;
  #endif
  mvPosition.xz += aS*vec2(.16*sin(uTime*1.1 + mvPosition.z*.35 + mvPosition.x), .07*sin(uTime*.8 + mvPosition.x*.5)); mvPosition = modelViewMatrix*mvPosition; gl_Position = projectionMatrix*mvPosition;`);
      if (o.sway) s.uniforms.uTime = U.uTime;
      s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', /* glsl */`#include <color_fragment>
  { vec3 fn = normalize(cross(dFdx(atmP),dFdy(atmP))); vec2 q = abs(fn.y)>.6 ? atmP.xz : (abs(fn.x)>abs(fn.z) ? atmP.zy : atmP.xy);
    float n = texture2D(uNo,q*.43).r, f = texture2D(uNo,q*1.7).g, h = texture2D(uNo,q*vec2(3.1,1.3)).b; diffuseColor.rgb *= .45+.55*f+.45*n+.25*h;
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.022,.014,.014), .35*smoothstep(.56,.80,n)*(.5+.5*h));                         // rust and scorch
    diffuseColor.rgb *= mix(.55,1.,smoothstep(-.2,.6,atmP.y)); }`)
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb*lavaLight(atmP, normalize(cross(dFdx(atmP),dFdy(atmP))));')
        .replace('#include <aomap_fragment>', `#include <aomap_fragment>\n reflectedLight.directSpecular *= .20;${COOL('.88')}`)
        // atmos adds its own functions right before main: ours go after them
        .replace(/void\s+main\s*\(\s*\)\s*\{/, (k) => `uniform sampler2D uNo; vec3 lavaLight(vec3 p, vec3 n);\n${k}`) + `\n${RIVER}`; };
    return A.atmos(m); };
  const solid = matter(true);

  const coarse = [];   // f(true) at tier 0 and 1: same picture, fewer triangles
  /* ---------- ground: flat hexagon yard, crags outside, trench for the river ---------- */
  const ridge = (x, z, s) => 1 - Math.abs(noise2(x + 300, z + 300, s) * 2 - 1);
  function gY(x, z) {
    const d = Math.hypot(Math.max(Math.abs(x) - HX - .6, 0), Math.max(Math.abs(z - CZ) - HZ - .6, 0)); if (d === 0) return 0;
    const [u, v] = home(x, z), ax = Math.abs(u); let h = ss(.5, 5, d) * .5 * (noise2(x * .6 + 90, z * .6 + 90, 3) - .4);
    h += ss(13, 34, ax) * (3.5 + 9 * ridge(u * .06, v * .06, 5) + 3 * ridge(u * .19, v * .19, 6)) + ss(26, 60, -v) * (3 + 5 * ridge(u * .05, v * .05, 7)) + ss(50, 100, ax) * 14;
    const lake = ss(27, 36, z) * ss(46, 30, ax); h = lerp(h, -1.7 + 3.2 * ss(.62, .82, noise2(x * .13 + 50, z * .13 + 50, 9)), lake);
    return lerp(h, -1.6, ss(2.15, 1.0, riverD(x, z)));
  }
  { const n = 124, g = new THREE.PlaneGeometry(1, 1, n, n), P = g.attributes.position, N = g.attributes.normal, w = (u) => { const a = Math.abs(u), k = BIG ? 70 : 40; return Math.sign(u) * (a * k + a ** 4 * (160 - k)); };   // Big: fine cells out to the river
    for (let i = 0; i < P.count; i++) { const x = w(P.getX(i) * 2), z = CZ - w(P.getY(i) * 2), e = .3, q = V(gY(x - e, z) - gY(x + e, z), 2 * e, gY(x, z - e) - gY(x, z + e)).normalize(); P.setXYZ(i, x, gY(x, z), z); N.setXYZ(i, q.x, q.y, q.z); }
    const m = new THREE.MeshStandardMaterial({ roughness: .60, metalness: 0 });
    m.onBeforeCompile = (s) => { Object.assign(s.uniforms, { uNo, uFp, uFr });
      s.fragmentShader = s.fragmentShader.replace(/void\s+main\s*\(\s*\)\s*\{/, (k) => /* glsl */`uniform sampler2D uNo; uniform vec4 uFp[${NF}]; uniform float uFr[${NF}]; vec3 lavaLight(vec3 p, vec3 n);
// xy: from the slab centre, z: distance to the seam, w: slab dice
vec4 hexAt(vec2 p){ const vec2 r = vec2(1., 1.7320508); vec2 a = mod(p, r)-r*.5, b = mod(p-r*.5, r)-r*.5, g = dot(a,a) < dot(b,b) ? a : b, i = p-g, q = abs(g);
  return vec4(g, .5-max(dot(q, vec2(.5,.8660254)), q.x), fract(sin(dot(floor(i*4.+.5), vec2(12.9898,78.233)))*43758.5453)); }\n${k}`)
        .replace('#include <color_fragment>', /* glsl */`#include <color_fragment>
  vec2 fp = atmP.xz; float yOut = max(abs(fp.x)-${f1(HX)}, abs(fp.y-${f1(CZ)})-${f1(HZ)}), yIn = 1.-smoothstep(.1,.5,yOut), n1 = texture2D(uNo,fp*.11).r, n2 = texture2D(uNo,fp*.9).g, n3 = texture2D(uNo,fp*2.3).r;
  vec4 hx = hexAt(fp/.98 + .035*(vec2(texture2D(uNo,fp*.23).r, texture2D(uNo,fp*.23+.5).r)-.5)); float px = fwidth(hx.z)+.004, seam = 1.-smoothstep(.012, .030+px, hx.z), rim = smoothstep(.10,.02,hx.z);
  vec3 slab = mix(vec3(.0075,.0110,.0170), vec3(.0170,.0235,.0340), hx.w*.8+n1*.3)*(.55+.55*n2+.35*n3);
  vec3 crag = mix(vec3(.010,.012,.016), vec3(.026,.026,.031), n1)*(.4+.9*n2);
  diffuseColor.rgb = mix(crag, mix(slab*(1.+.10*rim), vec3(.003), seam), yIn);`)
        .replace('#include <normal_fragment_maps>', /* glsl */`#include <normal_fragment_maps>
  { vec2 tl = (vec2(fract(hx.w*7.3),fract(hx.w*13.7))-.5)*.10 + normalize(hx.xy+1e-4)*rim*.42 + (vec2(n3,texture2D(uNo,fp*2.3+.4).r)-.5)*.22; normal = normalize(normal + mat3(viewMatrix)*vec3(tl.x,0.,tl.y)*yIn); }`)
        .replace('#include <emissivemap_fragment>', /* glsl */`#include <emissivemap_fragment>
  { float pl = .5+.5*sin(uTime*.8 - length(fp-vec2(0.,-9.))*.55 + 3.*n1), veins = smoothstep(.38,.72,texture2D(uNo,fp*.06+.2).r);
    float e = seam*(.10+.90*pl*pl)*(.35+.65*veins)*mix(.36, 1., smoothstep(-.9,-.05,yOut));                                       // low and dim, warmer at the wall foot
    vec3 em = vec3(1.,.20,.028)*(e*.72 + .022*rim*pl*veins)*yIn;
    float cr = smoothstep(.030,.008,abs(texture2D(uNo,fp*.21).r-.5))*smoothstep(3.6,.8,riverD(fp))*(1.-yIn); em += vec3(.7,.11,.015)*cr*(.5+.5*pl);
    vec3 fl = vec3(0.); for (int i = 0; i < ${NF}; i++) { vec4 v = uFp[i]; if (v.w < .01) continue; float d = length(fp-v.xy)/v.z; fl += vec3(1.7,.62,.14)*v.w*exp(-max(d-.9,0.)*1.5)*(.85+.15*sin(uTime*11.+float(i)*2.+sin(uTime*7.3)))*(1.+2.2*uFr[i]); }
    totalEmissiveRadiance += em + diffuseColor.rgb*(fl*1.6 + lavaLight(atmP, normalize(cross(dFdx(atmP),dFdy(atmP))))*1.15); }`).replace('#include <aomap_fragment>', `#include <aomap_fragment>\n reflectedLight.directSpecular *= .05; reflectedLight.indirectSpecular *= .35;${COOL('.80')}`)
        .replace('uniform sampler2D uNo; uniform vec4 uFp', 'uniform sampler2D uNo; float riverD(vec2 p); uniform vec4 uFp') + `\n${RIVER}`; };
    put(g, A.atmos(m), { receiveShadow: true }).name = 'ground';
    const low = [], w1 = n + 1; for (let j = 0; j < n; j += 2) for (let i = 0; i < n; i += 2) { const a = j * w1 + i, b = a + 2 * w1; low.push(a, b, a + 2, b, b + 2, a + 2); } const hi = g.index, lo = new THREE.Uint32BufferAttribute(low, 1); coarse.push((c) => g.setIndex(c ? lo : hi)); }

  /* ---------- lava: river + lake, one plane that the ground hides ---------- */
  put(new THREE.PlaneGeometry(130, BIG ? 190 : 150).rotateX(-PI / 2).translate(0, LAVA_Y, BIG ? 37 : 57), shader('varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix*viewMatrix*vec4(position,1.); }', /* glsl */`varying vec3 vP;
void main(){ vec2 p = vP.xz; float d = riverD(p), s = riverS(p), sd = p.x*sign(p.x); vec2 q = vec2(sd < ${BIG ? f1(RX - RR) : '5.6'} ? p.y : sd, s - uTime*.42);
  float w = texture2D(uNo, q*.11 + .3).r, a = texture2D(uNo, q*vec2(.19,.10) + w*.16).g, b = texture2D(uNo, q*.47 - vec2(0.,uTime*.05) + a*.10).g, c = texture2D(uNo, q*1.3).r;
  float crack = 1.-smoothstep(.10,.44,a*.72+b*.42), t = crack*.90 + .20*(w-.4) + .08*sin(uTime*.9+s*.6);
  t *= mix(.62,1.,smoothstep(1.9,.9,d)); t = p.y > 27. ? t*.85 : t;
  gl_FragColor = vec4(applyFog(heat(clamp(t,0.,1.))*(.72+.4*c) + skyCol(vec3(0.,1.,0.))*.02, vP, cameraPosition), 1.); }`)).name = 'lava';

  /* ---------- everything molten that is not flat: gutters, falls, furnace, windows. uv = across, metres along; aH = heat, speed ---------- */
  const hot = { p: [], uv: [], h: [], i: [] };
  let mv = [0, 0];   // Big: the move of the whole object being built (K.move for the iron)
  const strip = (pts, side, w, heat_, speed, off = 0) => { let L = off; pts.forEach((p, k) => { if (k) L += p.distanceTo(pts[k - 1]); const b = hot.p.length / 3, sd = side.isVector3 ? side : side[k], ww = Array.isArray(w) ? w[k] : w;
    for (const s of [-.5, .5]) { hot.p.push(p.x + sd.x * ww * s + mv[0], p.y + sd.y * ww * s, p.z + sd.z * ww * s + mv[1]); hot.uv.push(s * ww, L); hot.h.push(heat_, speed); } if (k) hot.i.push(b - 2, b - 1, b, b - 1, b + 1, b); }); };
  const X = V(1, 0, 0), Z = V(0, 0, 1), Y = V(0, 1, 0);
  if (!BIG) { for (const x of [-5.42, 5.42]) strip(Array.from({ length: 24 }, (_, i) => V(x, 1.085, -6.9 + i * .98)), X, .15, .74, .5);
  strip(Array.from({ length: 13 }, (_, i) => V(-5.42 + i * .903, 1.085, -6.92)), Z, .15, .74, .5); }
  for (const f of FALLS) { const q = [[-19, f.h + .55], [-16.4, f.h + .2], [-15.3, f.h - .1], [-14.85, f.h - .8]]; for (let i = 1; i <= 8; i++) q.push([-14.75 + i * .06, lerp(f.h - .8, LAVA_Y - .1, i / 8)]); strip(q.map(([z, y]) => V(f.x, y, z + DZ)), X, q.map((_, i) => f.w * (.8 + .035 * i)), .80, 2.1); }

  /* ---------- static iron and stone: walls, forge hall, hammer frame, pylons ---------- */
  const K = new Kit(), wallK = new Kit(), Q = (k, x, y, z, w, h, d, col, ry = 0, rz = 0, b = .05, rx = 0) => k.add(box(w, h, d, b), M4(x, y, z, 1, 1, 1, rx, ry, rz), col, .8, rnd);
  const cyl = (k, x, y, z, r0, r1, h, col, n = 10) => k.add(new THREE.CylinderGeometry(r1, r0, h, n, 1), M4(x, y + h / 2, z), col, .2, rnd);
  if (!BIG) { // yard walls (Big: arena.js): basalt blocks, iron plinth and two iron lips with the molten gutter between them
    const wall = (len, put_) => { for (let s = 0; s < len - .05;) { let l = .55 + rnd() * .55; if (len - s - l < .4) l = len - s; put_(s + l / 2, .56, .27, l - .025, 1.0, .44 + rnd() * .04, ROCK, .05); s += l; }
      put_(len / 2, .09, .24, len, .2, .54, IRON, .05); put_(len / 2, 1.07, .10, len, .17, .13, IRON2, .035); put_(len / 2, 1.07, .56, len, .20, .13, IRON, .035); put_(len / 2, .98, .33, len, .10, .36, 0x0c0a0c, .01);
      for (let s = 1; s < len; s += 2) { put_(s, .58, .30, .17, 1.2, .72, IRON2, .04); put_(s, .16, .30, .30, .34, .84, IRON, .05); } };
    for (const sd of [-1, 1]) wall(YARD.h + .7, (s, y, o, l, h, d, c, b) => Q(wallK, sd * (HX + .06 + o), y, YARD.z0 - .7 + s, d, h, l, c, 0, 0, b));
    wall(YARD.w + .1, (s, y, o, l, h, d, c, b) => Q(wallK, -5.05 + s, y, YARD.z0 - .09 - o, l, h, d, c, 0, 0, b));
    for (const x of [-5.42, 5.42]) for (const z of [YARD.z0 - .42, YARD.z1 + .1]) { Q(wallK, x, .62, z, .72, 1.28, .72, IRON, 0, 0, .09); Q(wallK, x, 1.33, z, .84, .16, .84, IRON2, 0, 0, .05); } }

  const smokeAt = [], bowls = [], HM = shift(4, -14.2), AM = shift(-4.6, -14), at = (x, y, z, m) => V(x + m[0], y, z + m[1]);   // forge hall and trip hammer move whole
  K.move = mv = HM;
  { // forge hall, gable to the player
    const cx = 4, z0 = -14.2, W = 10, D = 11, H = 6.2, T = 11.2, zc = z0 - D / 2;
    for (const s of [-1, 1]) { Q(K, cx + s * (W / 2 - .3), H / 2 - .4, zc, .9, H + .8, D, ROCK, 0, 0, .12); for (let i = 0; i < 4; i++) { Q(K, cx + s * (W / 2 + .45), H * .42 - .4, z0 - .8 - i * 3, 1.3, H * .85 + .8, .9, IRON, 0, s * .12, .12); } }
    Q(K, cx, H / 2, z0 - D + .4, W, H + 1, .8, ROCK, 0, 0, .1);
    // front: courses of blocks round the furnace arch, then the stepped gable
    for (let y = -.4, r = 0; y < T - .6; r++) { const h = .78, half = y < H ? W / 2 : (W / 2) * (1 - (y - H) / (T - H)) + .25; for (let x = -half + (r % 2) * -.45; x < half;) { const l = Math.min(.95 + rnd() * .7, half - x + .02), a = Math.max(x, -half), m = (a + x + l) / 2, w = x + l - a; x += l; if (w < .15) continue;
        const open = Math.hypot(m, Math.max(y + .4 - 2.1, 0)) < 1.75 || (Math.abs(Math.abs(m) - 3.3) < .55 && y > 1.6 && y < 4.4) || Math.hypot(m, y + .4 - 6.7) < 1.05; if (!open) Q(K, cx + m, y + h / 2, z0 + (rnd() - .5) * .12, w - .03, h - .03, .8, ROCK, 0, 0, .08); } y += h; }
    for (let i = 0; i <= 10; i++) { const a = PI * i / 10; Q(K, cx + Math.cos(a) * 2.05, 2.1 + Math.sin(a) * 2.05, z0 + .28, .72, .62, .75, IRON2, 0, a + PI / 2, .09); } for (const s of [-1, 1]) Q(K, cx + s * 2.05, .9, z0 + .28, .72, 2.5, .75, IRON2, 0, 0, .09);
    for (const s of [-1, 1]) { Q(K, cx + s * 3.3, 4.75, z0 + .3, 1.6, .3, .5, IRON2); Q(K, cx + s * 3.3, 3.1, z0 + .42, .09, 3, .09, IRON); Q(K, cx + s * 3.3, 3.0, z0 + .42, 1.2, .09, .09, IRON); }
    K.add(new THREE.TorusGeometry(1.12, .17, 6, 20), M4(cx, 6.7, z0 + .42), IRON2); for (let i = 0; i < 3; i++) Q(K, cx, 6.7, z0 + .42, 2.2, .11, .11, IRON, 0, i * PI / 3);
    // roof: overlapping iron sheets
    const sl = Math.atan2(T - H, W / 2 + .7), len = Math.hypot(T - H, W / 2 + .7); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) { const u = (i + .5) / 5; Q(K, cx + s * (W / 2 + .7) * (1 - u), H - .1 + (T - H) * u + .12 + (4 - i) * .035, z0 + .5 - (j + .5) * (D + 1) / 4, len / 5 + .3, .13, (D + 1) / 4 - .05, i % 2 ? IRON : IRON2, 0, -s * sl, .03); }
    Q(K, cx, T + .22, zc, .5, .36, D + 1.6, IRON2);
    for (const [x, z, r, h] of [[7.4, -17.6, 1.05, 17.5], [1.2, -20.5, .9, 15], [6.2, -23.4, .8, 13]]) { cyl(K, x, 2, z, r * 1.3, r * .82, h - 2, 0x23232a, 12); for (let i = 0; i < 4; i++) { const y = lerp(7, h - .5, i / 3), rr = lerp(r * 1.3, r * .82, (y - 2) / (h - 2)) + .09; cyl(K, x, y, z, rr, rr, .3, IRON2, 12); } cyl(K, x, h - .1, z, r * .95, r * 1.12, .5, IRON, 12); smokeAt.push([x + HM[0], h + .3, z + HM[1], r]);
      strip([V(x - r * .7, h + .42, z), V(x + r * .7, h + .42, z)], Z, r * 1.4, .8, .2); }
    Q(K, 11.4, 1.6, -18.5, 4, 4.4, 7, ROCK, 0, 0, .15); Q(K, 11.4, 3.95, -18.4, 4.6, .3, 7.6, IRON2);                      // side shop
    strip([V(11.4, 1.0, -14.96), V(11.4, 2.6, -14.96)], X, 1.6, .62, .15);
    // glow behind the openings; the pour from the furnace into the river
    strip([V(cx, -.4, z0 - .25), V(cx, 4.3, z0 - .25)], X, 4, .74, -1.1); strip([V(cx, 5.5, z0 - .1), V(cx, 7.9, z0 - .1)], X, 2.4, .72, .2); for (const s of [-1, 1]) strip([V(cx + s * 3.3, 1.4, z0 - .1), V(cx + s * 3.3, 4.7, z0 - .1)], X, 1.4, .66, .2);
    strip([V(cx, .42, z0 + .1), V(cx, .36, -13.0), V(cx, .22, -12.3), V(cx, -.1, -12.0), V(cx, LAVA_Y - .1, -11.9)], X, 1.15, .95, 1.6); for (const s of [-1, 1]) Q(K, cx + s * .74, .32, -13.2, .32, .6, 2.1, IRON2, 0, 0, .06); Q(K, cx, -.1, -13.1, 1.7, .6, 1.9, IRON); }
  K.move = mv = AM;
  { // trip hammer: two posts, a cross beam, anvil below
    const x = -4.6, z = -14; for (const s of [-1, 1]) { Q(K, x + s * 1.7, 3, z, .6, 7, .9, IRON, 0, 0, .1); Q(K, x + s * 1.7, .1, z, 1.2, 1, 1.7, ROCK, 0, 0, .1); for (let i = 0; i < 3; i++) Q(K, x + s * 1.7, 1.6 + i * 2, z, .76, .24, 1.06, IRON2); } Q(K, x, 6.5, z, 4.6, .8, 1.1, IRON2, 0, 0, .1);
    Q(K, x, -.05, z, 2.3, .9, 2, ROCK, 0, 0, .1); Q(K, x, .62, z, 1.2, .5, 1.1, IRON); Q(K, x, 1.02, z, 2.1, .36, 1.4, IRON2, 0, 0, .07); strip([V(x - .5, 1.225, z + .1), V(x + .5, 1.225, z + .1)], Z, .42, .95, .05); }
  // pylons with fire bowls on the outer banks, chains between them
  K.move = mv = [0, 0];
  const PZ = [-7, 1, 9, 17, 25], links = [], chain = (a, b, sag, big = 1) => { const n = Math.round(a.distanceTo(b) * 1.08 / (.21 * big)), P = (t) => a.clone().lerp(b, t).add(V(0, -sag * 4 * t * (1 - t), 0)); for (let i = 0; i < n; i++) { const t = (i + .5) / n, d = P(Math.min(1, t + .02)).sub(P(Math.max(0, t - .02))).normalize(), q = new THREE.Quaternion().setFromUnitVectors(X, d).multiply(new THREE.Quaternion().setFromAxisAngle(X, i % 2 ? PI / 2 : 0)); links.push([new THREE.Matrix4().compose(P(t), q, V(big, big, big)), 4 * t * (1 - t) * Math.min(1, sag)]); } };
  for (const s of [-1, 1]) { PZ.forEach((z0_, i) => { const [mx, mz] = shift(s * 11.5, z0_), x = s * 11.5 + mx, z = z0_ + mz, y = -.4; Q(K, x, y + .5, z, 1.3, 1.4, 1.3, ROCK, .2, 0, .12); Q(K, x, y + 2.7, z, .55, 3.6, .55, IRON, 0, 0, .1); for (const h of [1.5, 3.2]) Q(K, x, y + h, z, .74, .2, .74, IRON2); for (const e of [-1, 1]) { Q(K, x, y + 4.1, z + e * .5, .22, .9, .22, IRON2, 0, 0, .04, e * .7); }
      cyl(K, x, y + 4.35, z, .3, .72, .5, IRON2, 9); bowls.push([x, y + 4.75, z, .5]); if (i) chain(V(x, 3.5, PZ[i - 1] + shift(x - mx, PZ[i - 1])[1] + .4), V(x, 3.5, z - .4), BIG ? 2 : 1.15, BIG ? 2 : 1); }); }
  for (const s of [-1, 1]) { chain(at(4 + s * 4.7, 6.0, -13.5, HM), at(4 + s * 2.2, 4.4, -13.5, HM), .5); chain(at(-4.6 + s * 1.3, 6.2, -13.3, AM), at(-4.6 + s * 1.3, 3.4, -13.3, AM), .02); } if (!BIG) chain(V(-2.7, 6.4, -13.8), V(-.4, 5.6, -13.8), .7);
  if (!BIG) put(wallK.geo(), solid, { castShadow: true, receiveShadow: true }).name = 'walls'; put(K.geo(), solid).name = 'forge-hall';
  { const m = new THREE.InstancedMesh(new THREE.TorusGeometry(.115, .034, 4, 8).scale(1.35, .85, 1), matter(false, { sway: true }), links.length); m.geometry.setAttribute('aS', new THREE.InstancedBufferAttribute(new Float32Array(links.map((l) => l[1])), 1)); m.material.color.set(0x3a3c46); links.forEach((l, i) => m.setMatrixAt(i, l[0])); put(m).name = 'chains'; const hi = m.geometry, lo = new THREE.TorusGeometry(.115, .034, 3, 5).scale(1.35, .85, 1); lo.setAttribute('aS', hi.attributes.aS); coarse.push((c) => { m.geometry = c ? lo : hi; }); }

  /* ---------- basalt columns: river banks, cliffs of the falls, side ridges ---------- */
  { const g = new Kit(), top = new THREE.CylinderGeometry(.86, 1, .12, 6, 1); g.add(new THREE.CylinderGeometry(1, 1, .88, 6, 1, true), M4(0, .44, 0), 0xffffff); g.add(top, M4(0, .94, 0), 0xffffff); g.i.length -= 18; const geo = g.geo(); geo.deleteAttribute('color');
    const L = [], col = (x, z, r, y1, y0 = -1.8) => L.push([x, z, r, y1, y0]), lane = (x, z) => FALLS.find((f) => Math.abs(x - f.x) < f.w / 2 + .5);
    for (let i = 0; i < (BIG ? 3500 : 1500) && L.length < 520; i++) { const x = (rnd() - .5) * (34 + 2 * DX), z = -14 + DZ + rnd() * (48 - DZ), d = riverD(x, z), ax = Math.abs(x), inner = ax < RX && z > -RZ; if (d < 1.25 || d > 3 || (inner && d > 1.75) || (z < -9 + DZ && x > -8 - DX && x < 11.5 + DX && !inner)) continue;
      const r = .22 + rnd() * .30; if (ax < HX + 1.1 + r && z > YARD.z0 - 1.1 - r) continue; col(x, z, r, inner ? -.15 + rnd() * .55 : gY(x, z) + .1 + rnd() * rnd() * 1.7 * ss(1.2, 2.6, d)); }
    for (const [a, b, h, s] of [[-25 - DX, -8.4 - DX, 7.6, 1], [12.2 + DX, 27 + DX, 5.8, 2]]) for (let j = 0; j < 6; j++) for (let x = a + (j % 2) * .68; x < b; x += 1.36) { const z = -15.6 + DZ - j * 1.18, f = lane(x, z); const e = Math.min(x - a, b - x); if (s === 2 && x < 14 + DX && !f && j > 0) continue; col(x + (rnd() - .5) * .1, f ? z - .3 : z, .80, f ? f.h - 1.2 + j * .06 : h * (.62 + .5 * noise2(x * .45 + 9, j * .7 + s * 9, 4)) * ss(-.6, 3, e) + j * .55 + rnd() * .7); }
    for (const s of [-1, 1]) for (let c = 0; c < 11; c++) { let cz = -10 + c * 7.4 + rnd() * 3, cx = s * (15.5 + rnd() * 5); const [mx, mz] = shift(cx, cz); cx += mx; cz += mz; const n = 9 + rnd() * 8 | 0, H = 2 + rnd() * 5.5; for (let i = 0; i < n; i++) { const a = i * 2.4, q = Math.sqrt(i) * .74; col(cx + Math.cos(a) * q, cz + Math.sin(a) * q, .62, Math.max(.3, H * (1 - q * .22) + rnd() * .8) + gY(cx, cz) * .6); } }
    const m = new THREE.InstancedMesh(geo, matter(false), L.length), c = new THREE.Color(); L.forEach(([x, z, r, y1, y0], i) => { m.setMatrixAt(i, M4(x, y0, z, r, y1 - y0, r, (rnd() - .5) * .05, rnd() * .25, (rnd() - .5) * .05)); m.setColorAt(i, c.set(ROCK).multiplyScalar(.6 + rnd() * .8)); }); put(m).name = 'columns'; }

  { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(hot.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(hot.uv, 2)); g.setAttribute('aH', new THREE.Float32BufferAttribute(hot.h, 2)); g.setIndex(hot.i);
    put(g, shader('attribute vec2 aH; varying vec2 vU,vH; varying vec3 vP; void main(){ vU=uv; vH=aH; vP=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }', /* glsl */`varying vec2 vU,vH; varying vec3 vP; uniform vec4 uHot;
void main(){ vec2 q = vec2(vU.x, vU.y - uTime*vH.y); float a = texture2D(uNo,q*vec2(.55,.16)+vP.x*.07).r, b = texture2D(uNo,q*vec2(1.1,.42)).g;
  float t = vH.x*(.62 + .62*a) - .30*b*(1.-vH.x*.6), d = length(vP-uHot.xyz); t += 1.1*exp(-d*d*.55/(1.+uHot.w*5.))*exp(-uHot.w*1.8);        // a bounce makes the gutter boil
  gl_FragColor = vec4(applyFog(heat(clamp(t,0.,1.))*(1.+.8*exp(-d*.9)*exp(-uHot.w*2.5)), vP, cameraPosition), 1.); }`, { side: THREE.DoubleSide })).name = 'molten'; }

  /* ---------- hammer head and its sparks ---------- */
  const hk = new Kit(); Q(hk, 0, .75, 0, 1.7, 1.5, 1.3, IRON2, 0, 0, .12); Q(hk, 0, .3, 0, 1.86, .24, 1.46, IRON); Q(hk, 0, 1.3, 0, 1.86, .24, 1.46, IRON); Q(hk, 0, 3.4, 0, .5, 4, .5, IRON, 0, 0, .06);
  const hammer = put(hk.geo(), solid); hammer.position.set(-4.6 + AM[0], 3, -14 + AM[1]); hammer.name = 'hammer';
  { const n = 90, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const a = rnd() * 6.283, u = 1.6 + rnd() * 4.2; p.set([Math.cos(a) * u, 1.2 + rnd() * 4.2, Math.sin(a) * u], i * 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    put(new THREE.Points(g, shader(`uniform float uSlam; varying float vL; void main(){ float t=uSlam; vec3 p=vec3(${BIG ? `${f1(-4.6 + AM[0])},1.25,${f1(-14 + AM[1])}` : '-4.6,1.25,-14.'})+position*t*(1.-.18*t)-vec3(0.,4.9*t*t,0.); vL=max(1.-t/(.5+.5*fract(position.x*7.)),0.); p.y=max(p.y,.02); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); gl_PointSize=vL>0.?clamp(90./gl_Position.w,1.5,7.):0.; if(vL<=0.) gl_Position=vec4(2.,2.,2.,1.); }`, 'varying float vL; void main(){ float d=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(vec3(3.2,1.3,.32)*vL*max(1.-d,0.),1.); }', { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })), null, { renderOrder: 10 }).name = 'hammer-sparks'; }

  /* ---------- fire: floor vents (index 0..NF-1, live) and pylon bowls share one flame draw ---------- */
  { const g = new THREE.InstancedBufferGeometry(), P = [], uv = [], I = [], n = 28, m = 7; for (const s of [1, .66]) { const b0 = P.length / 3; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const a = i / n * 2 * PI; P.push(Math.cos(a), j / m, Math.sin(a)); uv.push(i / n, s); if (i < n && j < m) { const b = b0 + j * (n + 1) + i; I.push(b, b + 1, b + n + 1, b + 1, b + n + 2, b + n + 1); } } }
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(I);
    const a = [], b = []; for (let i = 0; i < NF; i++) { a.push(0, .03, 0, 1); b.push(i, AH + .25); } for (const q of bowls) { a.push(...q); b.push(-1, 1.5); } g.setAttribute('aF', new THREE.InstancedBufferAttribute(new Float32Array(a), 4)); g.setAttribute('aG', new THREE.InstancedBufferAttribute(new Float32Array(b), 2)); g.instanceCount = NF + bowls.length;
    put(g, shader(/* glsl */`attribute vec4 aF; attribute vec2 aG; uniform vec4 uFp[${NF}]; uniform float uFr[${NF}]; varying vec4 vF; varying vec3 vP; varying float vN;
void main(){ int k = int(aG.x+.5); bool live = aG.x > -.5; vec4 v = live ? uFp[k] : vec4(aF.x,aF.z,aF.w,1.); float roar = live ? uFr[k] : 0., y = position.y, h = aG.y*(1.+1.5*roar)*v.w;
  float sd = live ? aG.x*.37 : aF.x*.13+aF.z*.07, s = uv.y; vF = vec4(uv.x+sd, y, s, live ? 1.+1.2*roar : .85);
  float r = v.z*s*(live ? (.98 + .16*roar*y - .16*y*y) : (1.05-.85*y)*(1.+.5*sin(y*3.1))) ; vec2 c = v.xy + vec2(sin(uTime*3.1+y*4.+sd*9.),cos(uTime*2.6+y*3.5+sd*7.))*.09*y*y*v.z;
  vP = vec3(c.x+position.x*r, (live?${BIG ? '.05' : '.03'}:aF.y)+y*h, c.y+position.z*r); vN = dot(normalize(vec3(position.x,.0,position.z)), normalize(cameraPosition-vP)); gl_Position = v.w < .01 ? vec4(2.,2.,2.,1.) : projectionMatrix*viewMatrix*vec4(vP,1.); }`, /* glsl */`varying vec4 vF; varying vec3 vP; varying float vN;
void main(){ float y = vF.y, a = texture2D(uNo, vec2(vF.x*2., y*.34 - uTime*(.62+.2*vF.w))).r, b = texture2D(uNo, vec2(vF.x*4.+.3, y*.7 - uTime*1.15)).r, n = a*.62+b*.45;
  float f = smoothstep(.0,.30, n*1.55 - y*.92 - .16), core = smoothstep(.12,.62, n*1.2 - y*1.05); f *= smoothstep(1.,.72,y);
  float th = smoothstep(.0,.42,abs(vN))*(1.15-.35*abs(vN)); vec3 c = mix(vec3(.80,.085,.010), vec3(1.10,.40,.075), core);
  gl_FragColor = vec4(c*f*th*vF.w*(vF.z>.9?.80:.42)*(1.-atmFogAmt(vP,cameraPosition)*.7), 1.); }`, { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }), { renderOrder: 7 }).name = 'flames';
    // vent in the floor: iron ring with bolts, grate, coals under it, soft light round it
    const vg = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(4, 4).rotateX(-PI / 2); vg.setAttribute('position', q.attributes.position); vg.setIndex(q.index); vg.setAttribute('aI', new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length: NF }, (_, i) => i)), 1)); vg.instanceCount = NF;
    put(vg, shader(`attribute float aI; uniform vec4 uFp[${NF}]; uniform float uFr[${NF}]; varying vec2 vQ,vS; varying vec3 vP; void main(){ int k=int(aI+.5); vec4 v=uFp[k]; vQ=position.xz; vS=vec2(v.w,uFr[k]); vP=vec3(v.x+position.x*v.z,${BIG ? '.036' : '.022'},v.y+position.z*v.z); gl_Position=v.w<.01?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(vP,1.); }`, /* glsl */`varying vec2 vQ,vS; varying vec3 vP;
void main(){ float r=length(vQ), an=atan(vQ.y,vQ.x), px=fwidth(r)+.002; float ring=smoothstep(.86-px,.86,r)*smoothstep(1.16+px,1.16,r), in_=1.-smoothstep(.87-px,.87,r);
  float bar=smoothstep(.10,.05,abs(fract(vQ.x*3.2)-.5))+smoothstep(.07,.03,abs(r-.45)), n=texture2D(uNo,vP.xz*.5+vec2(uTime*.05,0.)).r, bolt=smoothstep(.055,.03,length(vec2((fract(an*12./6.28318)-.5)*r*.52,r-1.03)));
  vec3 iron=vec3(.10,.085,.09)*(.6+.8*texture2D(uNo,vP.xz*1.7).g)*(1.+1.6*bolt)*(uGndCol+uSkyCol+vec3(.9,.35,.10)*vS.x), coal=heat(.42+.5*n)*(.55+.9*vS.y);
  vec3 c=iron*ring + in_*mix(coal,vec3(.02,.012,.012),clamp(bar,0.,1.)*.9); float tongue=texture2D(uNo,vec2(an/6.28318*4.,r*.5-uTime*.7)).r;
  c+=vec3(1.0,.30,.05)*vS.x*(1.+1.4*vS.y)*exp(-pow((r-1.0)/(.10+.16*tongue),2.))*(.35+.75*tongue); c+=vec3(.85,.22,.03)*vS.x*smoothstep(1.95,1.0,r)*step(1.,r)*(.10+.5*vS.y);
  gl_FragColor=vec4(c,max(ring,in_)*smoothstep(0.,.3,vS.x)); }`, { transparent: true, premultipliedAlpha: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }), { renderOrder: 2 }).name = 'vents'; }

  /* ---------- blockers: giant anvils. The face on top is exactly the box the arrow hits ---------- */
  const blk = new THREE.Group(); G.add(blk); const anvil = new THREE.Mesh(new THREE.BufferGeometry(), solid), rimMat = new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(1.25, .30, .045) }), rims = new THREE.Mesh(new THREE.BufferGeometry(), A.atmos(rimMat)); for (const m of [anvil, rims]) { m.frustumCulled = false; blk.add(m); } anvil.castShadow = anvil.receiveShadow = true; anvil.layers.enable(1);
  function buildBlocks() { if (BIG) return;   // hall walls: arena.js
    const k = new Kit(), e = new Kit(), rr = mulberry32(77), B = BLOCK_H;
    for (const b of (ctx.stage?.blocks || []).slice(0, NB)) { const lx = b.w >= b.h, L = lx ? b.w : b.h, T = lx ? b.h : b.w, cx = b.x + b.w / 2, cz = b.z + b.h / 2, M = new THREE.Matrix4().makeRotationY(lx ? 0 : PI / 2).setPosition(cx, 0, cz);
      const p = (K_, x, y, z, w, h, d, c, bv = .05) => K_.add(box(w, h, d, bv), M.clone().multiply(M4(x, y, z)), c, .2, rr);
      p(k, 0, .14, 0, L, .30, T, IRON); p(k, 0, .38, 0, L * .84, .22, T * .86, IRON2, .07); p(k, 0, .68, 0, L * .62, .5, T * .70, IRON); p(k, 0, .98, 0, L * .80, .18, T * .84, IRON2, .06); p(k, 0, B - .36, 0, L, .70, T, 0x0b0c10, .04); p(k, 0, B - .02, 0, L - .12, .05, T - .12, 0x5a606c, .015); p(k, 0, .014, 0, L + .44, .012, T + .44, 0x010102, .004);
      for (const s of [-1, 1]) { p(k, s * L * .36, B - .35, 0, .13, .74, T + .035, IRON, .02); for (const y of [B - .55, B - .16]) for (const z of [-1, 1]) p(k, s * L * .36, y, z * (T / 2 + .02), .07, .07, .05, 0x8a7d7c, .02); }
      p(k, L * .22, B + .008, 0, .15, .02, .15, 0x050405, .004);
      for (const s of [-1, 1]) { p(e, 0, B + .008, s * (T / 2 - .085), L - .17, .012, .028, 0xffffff, .004); p(e, s * (L / 2 - .085), B + .008, 0, .028, .012, T - .17, 0xffffff, .004); } }              // hot line inside the edge
    anvil.geometry.dispose(); rims.geometry.dispose(); anvil.geometry = k.geo(); rims.geometry = e.geo(); }

  /* ---------- volcano, sky, smoke ---------- */
  const VO = V(-37 - DX, -3, -108 + DZ), VH = 46;
  { const pts = [], n = 30; for (let i = 0; i <= n; i++) { const t = i / n; pts.push(new THREE.Vector2(lerp(86, 7.5, Math.pow(t, .52)), t * VH)); } pts.push(new THREE.Vector2(4, VH - 4)); const g = new THREE.LatheGeometry(pts, 80), P = g.attributes.position;
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), a = Math.atan2(z, x), t = y / VH, r = Math.hypot(x, z), gul = Math.pow(.5 + .5 * Math.sin(a * 17 + 3 * noise2(Math.cos(a) * 3 + 9, Math.sin(a) * 3 + t * 5, 3)), 2), k = 1 - (.03 + .10 * (1 - t)) * gul + .10 * (noise2(Math.cos(a) * 4 + 20, Math.sin(a) * 4 + t * 7, 8) - .5); P.setXYZ(i, x * k, y + (t > .8 ? 5 * (noise2(Math.cos(a) * 2.2 + 5, Math.sin(a) * 2.2 + 5, 2) - .55) * ss(.8, 1, t) : 0) - (r < 5 ? 2 : 0), z * k); }
    g.computeVertexNormals(); g.translate(VO.x, VO.y, VO.z);
    put(g, shader('varying vec3 vP,vN; varying vec2 vU; void main(){ vP=position; vN=normal; vU=uv; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }', /* glsl */`varying vec3 vP,vN; varying vec2 vU;
void main(){ vec3 n=normalize(vN); vec2 c=vP.xz-vec2(${f1(VO.x)},${f1(VO.z)}); float t=(vP.y-${f1(VO.y)})/${f1(VH)}, a=atan(c.y,c.x), n1=texture2D(uNo,vec2(vU.x*8.,t*1.2)).r, n2=texture2D(uNo,vec2(vU.x*21.,t*3.)).g;
  vec3 col=mix(vec3(.030,.020,.026),vec3(.075,.040,.042),n1)*(.5+.8*n2)*(uSkyCol*1.2+vec3(.9,.2,.05)*max(n.y,0.)*.5+vec3(1.5,.32,.06)*exp(-(1.-t)*7.)*2.2);
  float w=.020+.05*t*t, l=1.; for(int i=0;i<4;i++){ float fi=float(i), a0=1.08+fi*.46+(texture2D(uNo,vec2(fi*.27,t*1.3)).r-.5)*.62*(1.25-t); l=min(l,abs(a-a0)/w+smoothstep(.12+.13*fi,.02+.10*fi,t)*4.); }
  float run=exp(-l*l*2.2), fl=texture2D(uNo,vec2(a*3.,t*4.+uTime*.05)).r; col+=heat(.55+.5*fl)*run*.95+vec3(.75,.10,.015)*exp(-l*.9)*.22;
  col+=heat(1.)*smoothstep(.965,1.02,t+.02*n1)*.8; gl_FragColor=vec4(mix(col,vec3(.20,.055,.035),(1.-t)*.50*smoothstep(60.,150.,length(vP-cameraPosition))),1.); }`, { side: THREE.DoubleSide })).name = 'volcano'; }
  const vaz = Math.atan2(VO.x, -(VO.z - 10)), S = WORLD.sky;
  put(new THREE.SphereGeometry(200, 40, 24), shader('varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.); gl_Position=p.xyww; }', /* glsl */`varying vec3 vD;
float fb(vec2 p){ return texture2D(uNo,p).r*.6+texture2D(uNo,p*2.7+.3).r*.4; }
void main(){ vec3 d=normalize(vD); float h=d.y, az=atan(d.x,-d.z), da=az-${f1(vaz)}, near=exp(-da*da*1.6);
  vec3 c=mix(${v3(S.hor)}*(.30+.70*near), ${v3(S.mid)}, smoothstep(-.02,.30,h)); c=mix(c,${v3(S.zen)},smoothstep(.22,.85,h));
  vec2 q=d.xz/(max(h,0.)+.22); float cl=fb(q*.055+vec2(uTime*.0016,0.)), c2=fb(q*.12+vec2(uTime*.003,.4)); float bank=smoothstep(.42,.72,cl*.7+c2*.4)*smoothstep(.02,.2,h);
  c=mix(c, ${v3(S.zen)}*1.1+vec3(.16,.035,.018)*(near*1.3+.25)*smoothstep(.72,.35,cl)*(1.-h*.6), bank*.85);                       // ash clouds, red from below
  // plume: leans with the wind, billows, lit by the crater
  float up=max(h-.300,0.), lean=up*.50+up*up*.5, wid=.050+up*.40; vec2 pq=vec2((da-lean)/wid, up*7.); float b1=fb(vec2(pq.x*.13+.2,pq.y*.10-uTime*.012)), b2=fb(vec2(pq.x*.33,pq.y*.27-uTime*.022)+b1*.3);
  float pl=smoothstep(1.15,.35,abs(pq.x)+(b1-.5)*2.3+(b2-.5)*.9)*smoothstep(.285,.31,h), lit=exp(-up*6.5);
  c=mix(c, vec3(.040,.026,.034)*(.6+1.2*b2)+vec3(1.25,.30,.055)*lit*(.18+1.35*smoothstep(.40,.72,b2))+vec3(.12,.03,.02)*smoothstep(.45,.7,b2), pl*.95);
  c+=vec3(1.5,.42,.09)*exp(-(da*da*42.+pow((h-.315)*8.5,2.)))*.85; gl_FragColor=vec4(c,1.); }`, { side: THREE.BackSide, depthWrite: false }), { renderOrder: -10 }).name = 'sky';
  { const per = 11, n = smokeAt.length * per, g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(2, 2), a = new Float32Array(n * 4), b = new Float32Array(n * 2); smokeAt.forEach((s, i) => { for (let k = 0; k < per; k++) { a.set(s, (i * per + k) * 4); b.set([(k + rnd() * .4) / per, rnd()], (i * per + k) * 2); } });
    g.setIndex(q.index); g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv); g.setAttribute('aP', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('aQ', new THREE.InstancedBufferAttribute(b, 2)); g.instanceCount = n;
    put(g, shader('attribute vec4 aP; attribute vec2 aQ; varying vec2 vU; varying vec3 vC; varying float vT,vR; void main(){ float t=fract(aQ.x+uTime*.045), s=aP.w*(.9+4.6*t); vT=t; vR=aQ.y; vU=uv; vec3 c=aP.xyz+vec3(t*t*7.+.5*sin(t*9.+aQ.y*6.),t*11.,-t*2.); vC=c; vec4 v=viewMatrix*vec4(c,1.); v.xy+=position.xy*s; gl_Position=projectionMatrix*v; }', /* glsl */`varying vec2 vU; varying vec3 vC; varying float vT,vR;
void main(){ vec2 p=vU*2.-1.; float r=length(p), n=texture2D(uNo,vU*.42+vR+vec2(0.,-uTime*.02)).r, n2=texture2D(uNo,vU*1.1+vR*3.).r; float a=smoothstep(1.,.25,r+(n-.5)*1.1+(n2-.5)*.4)*smoothstep(0.,.08,vT)*smoothstep(1.,.35,vT)*.62; if(a<.004) discard;
  vec3 c=vec3(.052,.038,.046)*(.6+1.1*n)+vec3(1.15,.27,.05)*exp(-vT*8.)*(.4+n)+vec3(.20,.045,.02)*smoothstep(.2,-.9,p.y)*(1.-vT); gl_FragColor=vec4(applyFog(c,vC,cameraPosition),a); }`, { transparent: true, depthWrite: false }), { renderOrder: 6 }).name = 'chimney-smoke'; }

  /* ---------- shared parts ---------- */
  const runes = BIG ? null : runePlates(ctx, { color: [1, .42, .10], glow: .8, slate: 0x6b6066, y: 1.19 });
  const embers = weather(ctx, { kind: 'ember', count: 420, box: [46, 13, 56], size: .03, speed: .8 });
  const rk = new Kit(); if (!BIG) { const pts = []; for (let i = 0; i <= 10; i++) pts.push(V(-5.2 + i * 1.04, AH - .05, 15.6)); rk.tube(pts, .055, .055, IRON2, 8); for (const x of [-3.5, 0, 3.5]) { Q(rk, x, .52, 15.62, .14, 1.08, .14, IRON, 0, 0, .03); Q(rk, x, .06, 15.62, .36, .12, .36, IRON2, 0, 0, .03); Q(rk, x, AH - .05, 15.6, .2, .17, .17, IRON, 0, 0, .03); } }
  if (!BIG) { const rail = put(rk.geo(), solid); rail.name = 'near-rail'; nearRail(ctx, rail); }

  /* ---------- live ---------- */
  const F = uFp.value, roar = uFr.value; let rise = 1, dir = 1, pend = false, beatN = -1;
  const place = () => { buildBlocks(); const l = ctx.stage?.fires || []; for (let i = 0; i < NF; i++) { const f = l[i]; if (f) F[i].set(f.x, f.z, f.r, F[i].w); else F[i].set(0, 0, 0, 0); roar[i] = 0; } pend = false; };
  place();
  bus.on('stage', () => { pend = true; dir = -1; if (!(anvil.geometry.index?.count)) { place(); rise = 0; dir = 1; } });
  bus.on('fire', (e) => { if (e.i >= 0 && e.i < NF) roar[e.i] = 1; });
  bus.on('bounce', (e) => { uHit.value.set(e.pos.x, e.pos.y, e.pos.z, 0); });

  function update(dt) {
    uHit.value.w += dt; for (let i = 0; i < NF; i++) roar[i] *= Math.exp(-dt * 1.9);
    if (dir < 0) { rise = Math.max(0, rise - dt / .3); if (rise === 0) { if (pend) place(); dir = 1; } } else if (rise < 1) rise = Math.min(1, rise + dt / .85);
    const up = rise < 1 && dir > 0 ? 1 - Math.pow(1 - rise, 3) * Math.cos(rise * 7) : rise; blk.position.y = Math.min(.03, (up - 1) * SINK); blk.visible = !BIG && rise > .002;
    for (let i = 0; i < NF; i++) F[i].w = F[i].z > 0 ? clamp(rise, 0, 1) : 0;
    // hammer: slow lift, short hold, hard fall, small rebound
    const b = ctx.time / BEAT, n = Math.floor(b), t = b - n; if (n !== beatN) { beatN = n; uSlam.value = 0; } else uSlam.value += dt;
    hammer.position.y = 1.22 + (t < .07 ? .16 * Math.sin(t / .07 * PI) : t < .84 ? 2.3 * ss(.12, .74, t) : 2.3 * (1 - Math.pow((t - .84) / .16, 2))); hammer.updateMatrix();
    runes?.update?.(dt); embers.update?.(dt);
  }
  function setTier(t) { for (const f of coarse) f(t < 2); embers.setCount([.35, .5, 1, 1][t] ?? 1); }
  setTier(ctx.tier ?? 2);
  return { group: G, update, setTier, ...(runes && { runePos: (w, i, o) => runes.runePos(w, i, o) }) };
}

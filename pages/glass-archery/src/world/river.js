// Lantern river, all that is seen outside bow, glass and fx: night sky and moon, flowing water, wood quays with lamps and
// rune plates, mooring piers (blockers), lotus boats under the glass, bonus lanterns, boat-roofed houses, arched bridges, willows,
// hundreds of small lanterns on the water and in the air. Own invented style: no real place, no real script.
import * as THREE from 'three';
import { YARD, AH, ARCANE, SUN, BIG, DISC_COUNT, mulberry32, noise2, clamp } from '../layout.js';
import { spread, shift, spreadGeo } from '../spread.js';
import { PI, V, lerp, noiseTex, Kit, M4 } from '../field-land.js';
import { runePlates, nearRail } from '../world-kit.js';

const FX = BIG ? 11.2 : 3.3;                               // the three far quay lamps stand FX apart
const WATER = -0.045, NRIP = 10, NLAN = 8, NBOAT = DISC_COUNT, NBLK = 4, SINK = 2.1;
const LAMPS = 6, LS = YARD.h / LAMPS;                    // quay lamps: one every LS metres
const rgb = (r, g, b) => new THREE.Color().setRGB(r, g, b);
const WOOD = [rgb(.20, .105, .058), rgb(.155, .078, .046), rgb(.25, .135, .072)], DARK = rgb(.055, .032, .028), PLUM = rgb(.105, .050, .062), ROOF = rgb(.040, .105, .135), PAPER = rgb(1, .47, .15);

class GlowKit extends Kit {      // Kit + own light per vertex: set .E before adding
  constructor() { super(); this.e = []; this.E = 0; }
  fill() { while (this.e.length < this.p.length / 3) this.e.push(this.E); return this; }
  add(...a) { super.add(...a); return this.fill(); }
  tube(...a) { super.tube(...a); return this.fill(); }
  lit(E, f) { const o = this.E; this.E = E; f(); this.E = o; return this; }
  geo() { const g = super.geo(); g.setAttribute('aE', new THREE.Float32BufferAttribute(this.e, 1)); return g; }
}
// paper lantern body: rows of [radius, y], unit size. aS: x round, y up 0..1, z 1 = paper, 0 = wood cap
function lathe(rows, seg, flat = false) {
  const p = [], s = [], ix = [], lo = rows[0][1], hi = rows[rows.length - 1][1];
  rows.forEach(([r, y, paper], j) => { for (let i = 0; i <= seg; i++) { const a = i / seg * 2 * PI; p.push(Math.cos(a) * r, y, Math.sin(a) * r); s.push(i / seg, (y - lo) / (hi - lo), paper); if (j && i < seg) { const b = j * (seg + 1) + i, q = b - seg - 1; ix.push(q, b, q + 1, q + 1, b, b + 1); } } });
  const g = flat ? new THREE.InstancedBufferGeometry() : new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(s, 3)); g.setIndex(ix); return g;
}

// where a small lantern is now. P: home + size. T: seed, kind (0 hangs, 1 floats down the river, 2 climbs, 3 window), lane length, colour
const LIGHTS = /* glsl */`
uniform vec4 uHit;
vec3 lampAt(vec4 P, vec4 T, out float k){ vec3 p = P.xyz; k = 1.;
  if (T.y > 1.5 && T.y < 2.5) { float h = mod(P.y + uTime*(.28+.30*T.x), 52.); k = smoothstep(0.,3.,h)*smoothstep(52.,40.,h); p.y = h + .2; p.x += h*.10 + 1.1*sin(uTime*.17+T.x*40.); p.z += .8*sin(uTime*.13+T.x*71.); }
  else if (T.y > .5 && T.y < 1.5) { float q = mod(P.z + uTime*(.34+.16*T.x), T.z); k = smoothstep(0.,4.,q)*smoothstep(T.z,T.z-2.5,q); p.z = P.y + q; p.x += .16*sin(uTime*.31+T.x*50.); p.y = .10 + .025*sin(uTime*1.3+T.x*60.); }
  return p; }
vec3 lampCol(vec4 T){ return T.w < .5 ? vec3(1.,.40,.105) : T.w < 1.5 ? vec3(1.,.27,.085) : T.w < 2.5 ? vec3(1.,.55,.20) : vec3(.95,.20,.17); }
float flick(float s){ return .86+.09*sin(uTime*7.3+s*91.)+.08*sin(uTime*3.1+s*57.); }`;

export function createWorld(ctx) {
  const { scene, U, bus, camera } = ctx, A = ctx.api.atmos, rnd = mulberry32(9091), G = new THREE.Group(); G.name = 'river'; scene.add(G);
  camera.far = 700; camera.updateProjectionMatrix();
  const v4 = (n, w = 0) => Array.from({ length: n }, () => new THREE.Vector4(0, 0, 0, w));
  const uNo = { value: noiseTex() }, uRip = { value: v4(NRIP, 0) }, uRipA = { value: new Float32Array(NRIP).fill(99) }, uBoat = { value: v4(NBOAT) }, uBoatOn = { value: 0 };
  const uLan = { value: v4(NLAN) }, uFl = { value: v4(NLAN, 99) }, uPx = { value: 800 };
  const HEAD = A.ATMOS_GLSL + '\nuniform sampler2D uNo;\n';
  const shader = (vs, fs, o = {}, u = {}) => new THREE.ShaderMaterial({ uniforms: { ...A.atmosUniforms(ctx), uNo, uHit: U.uHit, ...u }, vertexShader: HEAD + vs, fragmentShader: HEAD + fs, ...o });
  const put = (g, m, o = {}, parent = G) => { const q = new THREE.Mesh(g, m); q.frustumCulled = false; q.matrixAutoUpdate = false; Object.assign(q, o); parent.add(q); return q; };
  const inst = (src, n, at) => { const g = new THREE.InstancedBufferGeometry(); g.index = src.index; for (const k in src.attributes) g.setAttribute(k, src.attributes[k]); for (const k in at) g.setAttribute(k, new THREE.InstancedBufferAttribute(at[k], 4)); g.instanceCount = n; return g; };
  const glowing = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };

  /* ---------- sky: moon, thin cloud, stars, low hills with a few house lights ---------- */
  put(new THREE.SphereGeometry(600, 24, 16), shader('varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position = p.xyww; gl_Position.z *= .99999; }', /* glsl */`
varying vec3 vD; float N(vec2 p){ return textureLod(uNo,p,0.).r; }
float h2(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
void main(){ vec3 d = normalize(vD), M = normalize(vec3(${SUN[0].toFixed(3)}, ${(SUN[1] * .74).toFixed(3)}, ${SUN[2].toFixed(3)})); float up = max(d.y,0.), s = max(dot(d,M),0.);
  vec3 c = mix(vec3(.30,.135,.20), vec3(.075,.062,.185), smoothstep(0.,.24,up)); c = mix(c, vec3(.012,.017,.075), smoothstep(.18,.85,up)); c += vec3(.16,.19,.32)*(.30*pow(s,7.)+.55*pow(s,60.));
  vec2 q = d.xz/(up+.32)*34., g = floor(q); float r = h2(g); vec2 f = fract(q)-.5-(vec2(h2(g+3.),h2(g+7.))-.5)*.7; float st = step(.90,r)*smoothstep(.13,.0,length(f))*(.6+.4*sin(uTime*(1.+3.*r)+r*90.));
  float a = acos(clamp(dot(d,M),-1.,1.)); vec3 X = normalize(cross(M,vec3(0.,1.,0.))), Y = cross(X,M); vec2 m = vec2(dot(d,X),dot(d,Y))/.049; float md = smoothstep(1.02,.97,length(m))*step(0.,dot(d,M));
  vec2 w = d.xz/(up+.20)*.32 + uTime*.0016; float cl = smoothstep(.50,.86,N(w*vec2(.5,1.15))*.7+N(w*2.1+.4)*.36)*smoothstep(.03,.22,up);
  c += st*vec3(.95,.95,1.15)*(1.-md)*(1.-cl)*smoothstep(.05,.3,up)*(1.-.8*pow(s,8.));
  c = mix(c, vec3(1.55,1.48,1.25)*(.74+.40*smoothstep(.35,.7,N(m*.13+.2)))*(1.-.18*dot(m,m)), md);
  c = mix(c, vec3(.13,.105,.21)+vec3(.55,.55,.68)*pow(s,14.), cl*.62*(1.-md*.55));
  vec2 dn = normalize(d.xz+1e-5); float h1 = .045+.115*N(dn*.31+.1)+.016*N(dn*1.7), h0 = .012+.075*N(dn*.52+.6)+.012*N(dn*2.6);
  c = mix(c, mix(vec3(.105,.070,.150),c,.30), smoothstep(.0025,-.0025,d.y-h1));
  float lo = smoothstep(.002,-.002,d.y-h0); vec2 hq = vec2(atan(d.x,-d.z)*150., d.y*190.), hg = floor(hq); float hr = h2(hg);
  c = mix(c, vec3(.028,.026,.062)+vec3(.10,.045,.05)*smoothstep(.04,.0,d.y), lo); c += lo*step(.955,hr)*step(d.y,h0-.012)*smoothstep(.45,.05,length(fract(hq)-.5))*vec3(1.6,.68,.2);
  gl_FragColor = vec4(c,1.); }`, { side: THREE.BackSide, depthWrite: false }), { renderOrder: -10 });

  /* ---------- the river ---------- */
  { const g = new THREE.PlaneGeometry(1200, 1200).rotateX(-PI / 2).translate(0, WATER, -100);
    put(g, shader('varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix*viewMatrix*vec4(position,1.); }', /* glsl */`
varying vec3 vP; uniform vec4 uRip[${NRIP}], uBoat[${NBOAT}], uLan[${NLAN}], uFl[${NLAN}], uArrow; uniform float uRipA[${NRIP}], uBoatOn;
void main(){ vec2 p = vP.xz; vec3 cv = cameraPosition-vP; float dist = length(cv), T = uTime, far = smoothstep(10.,120.,dist), hi = smoothstep(4.,16.,cameraPosition.y); vec3 v = cv/dist;
  bool yard = ${BIG ? 'false' : 'abs(p.x) < 5.1 && p.y > -6.7 && p.y < 17.'};            // Big: the arena floor lies over the yard
  vec2 a = texture2D(uNo, p*vec2(.105,.052)-vec2(.013*T,.030*T)).rg, b = texture2D(uNo, p*vec2(.31,.17)+vec2(.02*T,-.125*T)).rg, e = texture2D(uNo, p*vec2(.93,.50)-vec2(-.03*T,.40*T)).rg;
  vec2 k = (a-.5)*.16 + (b-.5)*.22 + (e-.5)*.16; k *= mix(1.,.22,far);
  float foam = 0.; vec3 warm = vec3(0.); float shade = 1.;
  if (yard) {
    for (int i=0;i<${NRIP};i++){ float t = uRipA[i]; if (t > 3.) continue; vec2 q = p-uRip[i].xy; float l = length(q), x = l-t*(1.15-.12*t); float w = exp(-x*x*22.)*exp(-t*1.25)*uRip[i].z*smoothstep(0.,.08,t); k += q/max(l,.05)*w*cos(x*17.)*.9; foam += w*max(0.,cos(x*17.))*.55; }
    for (int i=0;i<${NBOAT};i++){ vec2 q = p-uBoat[i].xy, w = vec2(0.,.62)-uBoat[i].zw; float l = length(q); w = normalize(w+vec2(0.,1e-3)); float al = dot(q,w), ac = abs(dot(q,vec2(w.y,-w.x)));
      float vk = exp(-pow((ac-.30*al-.78+.06*sin(al*5.-T*4.))*4.2,2.))*exp(-max(al,0.)*.42)*smoothstep(-.3,.7,al); foam += vk*.42*(.45+e.g)*uBoatOn; k += vec2(w.y,-w.x)*sign(dot(q,vec2(w.y,-w.x)))*vk*.35*uBoatOn;
      foam += exp(-pow((l-1.30-.05*sin(T*2.+float(i)))*8.,2.))*.24*uBoatOn; warm += vec3(1.,.40,.11)*exp(-max(l-.9,0.)*1.75)*(.30+.55*b.g)*.62*uBoatOn; shade *= mix(1.,.45+.55*smoothstep(.7,1.35,l),uBoatOn); }
    for (int i=0;i<${NLAN};i++){ if (uLan[i].z <= 0.) continue; vec2 q = p-uLan[i].xy+k*.8; float l = length(q), li = uLan[i].w, R = .62+.05*sin(T*2.2+float(i)*1.7); vec3 lc = mix(vec3(.26,.62,.42),vec3(1.2,.86,.26),li);
      warm += lc*(exp(-l*l*2.2)*.55+exp(-pow((l-R)*9.,2.))*(.75+.6*li))*(.6+.6*e.g); float ft = uFl[i].w; if (ft < 2.) warm += vec3(1.4,1.,.35)*exp(-pow((l-ft*3.2)*2.6,2.))*exp(-ft*2.2)*1.6; }
    // quay lamps, drawn out over the water: across from the sides, toward the lens from the far quay
    float d = 5.-abs(p.x), dz = (fract((p.y+6.5)/${LS.toFixed(4)})-.5)*${LS.toFixed(4)} + k.y*5.; float br = smoothstep(.34,.70,texture2D(uNo,p*vec2(.20,1.05)-vec2(0.,.34*T)).g);
    warm += vec3(1.,.40,.115)*exp(-dz*dz*(2.6+.9*d))*exp(-d*.80)*(.22+1.25*br)*1.45;
    float u = p.x/3.3, dx = (u-clamp(floor(u+.5),-1.,1.))*3.3 + k.x*4.; warm += vec3(1.,.40,.115)*exp(-dx*dx*3.2)*exp(-(p.y+6.5)*.24)*(.12+1.3*br)*1.5;
  }
  vec3 n = normalize(vec3(-k.x,1.,-k.y)); float nv = max(dot(n,v),0.), fr = .025+.975*pow(1.-nv,5.); vec3 r = reflect(-v,n); r.y = abs(r.y);
  float up = r.y; vec3 sky = mix(vec3(.30,.135,.20), vec3(.075,.062,.185), smoothstep(0.,.24,up)); sky = mix(sky, vec3(.012,.017,.075), smoothstep(.18,.85,up));
  float dep = a.g*.55+b.g*.45; vec3 body = mix(vec3(.003,.031,.036), vec3(.010,.104,.098), smoothstep(.25,.80,dep))*(.75+.55*e.r); body = mix(body, body*.55+vec3(.004,.010,.020), far); body *= shade;
  vec3 c = body + sky*mix(vec3(.30,.72,.80),vec3(.80,.85,.95),far)*min(fr,.6)*mix(1.,.72,far);
  // moon path and small crests
  vec3 hf = normalize(uSunDir+v); vec3 n2 = normalize(vec3(-k.x*1.8,1.,-k.y*1.8)); c += uSunCol*(pow(max(dot(n2,hf),0.),260.)*1.3*smoothstep(.46,.70,texture2D(uNo,p*vec2(.55,1.9)-vec2(0.,.55*T)).g)*mix(.45,1.,far) + pow(max(dot(n2,hf),0.),40.)*.012);
  c += vec3(.05,.17,.18)*smoothstep(.58,.80,e.r*.55+b.r*.5)*mix(.34,.10,far);
  c += vec3(.22,.52,.52)*foam*.48 + warm*(.55+.5*b.g);
  if (yard) { vec3 s = sunAt(vP), g0 = vec3(min(s.r,min(s.g,s.b))); c += (s-g0)*uSunCol*.028*(.6+.8*e.g); }            // the glass still paints the water
  c += glowAt(vP,n)*vec3(.10,.15,.16)*(.5+b.g) + glowSpec(vP,n,v,42.)*.05;
  gl_FragColor = vec4(applyFog(c,vP,cameraPosition),1.); }`, {}, { uRip, uRipA, uBoat, uBoatOn, uLan, uFl, uArrow: U.uArrow })).name = 'water'; }

  /* ---------- one wood material for all that is built ---------- */
  const woodMat = (near) => { const m = new THREE.MeshStandardMaterial({ roughness: .82, vertexColors: true, side: near ? THREE.FrontSide : THREE.DoubleSide });
    m.onBeforeCompile = (s) => { s.uniforms.uNo = uNo; s.vertexShader = 'attribute float aE; varying float vE;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vE = aE;');
      s.fragmentShader = 'uniform sampler2D uNo; varying float vE;\n' + s.fragmentShader.replace('#include <color_fragment>', /* glsl */`#include <color_fragment>
  vec3 baseC = diffuseColor.rgb; { vec3 fn = abs(normalize(cross(dFdx(atmP),dFdy(atmP)))); vec2 q = fn.y>.6 ? atmP.xz : (fn.x>fn.z ? atmP.zy : atmP.xy);
    float g = texture2D(uNo,q*vec2(.22,1.9)).g, f = texture2D(uNo,q*vec2(.7,5.)+.3).b, n = texture2D(uNo,q*.21).r; diffuseColor.rgb *= .42+.65*g+.38*f*n; diffuseColor.rgb *= mix(vec3(.45,.75,.62),vec3(1.),smoothstep(-.02,.34+.2*n,atmP.y)); }`)
        .replace('#include <emissivemap_fragment>', /* glsl */`#include <emissivemap_fragment>
  { totalEmissiveRadiance += baseC*vE; vec3 w = vec3(0.);
    ${near ? `float dz = (fract((atmP.z+${-YARD.z0})/${LS.toFixed(4)})-.5)*${LS.toFixed(4)}, dx = abs(atmP.x)-${BIG ? 18.7 : 5.8}, dy = atmP.y-${BIG ? '.9' : '1.5'}; if (atmP.z > ${YARD.z0}) w += vec3(1.,.40,.12)*5.2*exp(-(dz*dz*1.2+dx*dx*.9+dy*dy*.7));
    float u = atmP.x/${FX}; dx = (u-clamp(floor(u+.5),-1.,1.))*${FX}; dz = atmP.z+${BIG ? 48.3 : 7.1}; w += vec3(1.,.40,.12)*4.6*exp(-(dx*dx*1.2+dz*dz*.9+dy*dy*.7));`
    : `w += vec3(1.,.36,.13)*(.75*exp(-max(atmP.y,0.)*.42)+.20)*smoothstep(${BIG ? '130.,60.' : '90.,20.'},-atmP.z);`}
    totalEmissiveRadiance += diffuseColor.rgb*w*(1.-min(vE,1.)); }`); }; return A.atmos(m); };
  const matNear = woodMat(true), matFar = woodMat(false);
  const box = new THREE.BoxGeometry(1, 1, 1), cyl = new THREE.CylinderGeometry(1, 1, 1, 8), pick = () => WOOD[rnd() * 3 | 0];
  let mv = [0, 0];                                                 // Big: moves a whole house, post or stack of cargo
  const aP = [], aT = [], lamp = (x, y, z, s, col = rnd() * 3 | 0) => { aP.push(x + mv[0], y, z + mv[1], s); aT.push(rnd(), 0, 0, col); };          // hanging lanterns: x,y,z = hook

  /* ---------- quays, lamp brackets, near rail ---------- */
  const quay = new GlowKit(), rail = new GlowKit();
  { const wall = (L, at, seed) => {  // at(s, y, out) -> [x, y, z, yaw]; s along the wall, out = away from the yard
      const r = mulberry32(seed), B = (s, y, o, l, h, t, col, j = 0) => { const [x, yy, z, yaw] = at(s, y, o); quay.add(box, M4(x, yy, z, l, h, t, 0, yaw + (r() - .5) * j, (r() - .5) * j * .6), col, .3, r); };
      B(L / 2, .42, .24, L, 1.7, .22, DARK);
      for (let row = 0; row < 4; row++) for (let s = -r(); s < L;) { const l = 1.5 + r() * 1.3, a = Math.max(0, s), b = Math.min(L, s + l); s += l; if (b - a > .15) B((a + b) / 2, .14 + row * .27, .09 + r() * .025, b - a - .02, .25, .10, pick(), .008); }
      for (let s = 0; s <= L + .01; s += L / Math.round(L / 1.833)) { const [x, , z] = at(s, 0, .06); quay.add(cyl, M4(x, .30, z, .105, 2.0, .105), WOOD[1], .3, r); quay.add(cyl, M4(x, 1.31, z, .125, .07, .125), WOOD[2]); }
      for (let s = 0; s < L;) { const l = Math.min(L - s, 1.9 + r() * .8); B(s + l / 2, 1.235, .30, l - .02, .10, .50, WOOD[2], .006); s += l; }
      for (let s = .1; s < L; s += .30) B(s, 1.02, 1.42, .275, .07, 1.72 + r() * .10, pick(), .02);                                    // walkway boards
      for (let s = .6; s < L; s += 2.4) { const [x, , z] = at(s, 0, 2.16); quay.add(cyl, M4(x, .28, z, .11, 2.1, .11), WOOD[1], .3, r); } };
    if (!BIG) { wall(23, (s, y, o) => [-5 - o, y, YARD.z0 - .5 + s, -PI / 2], 11); wall(23, (s, y, o) => [5 + o, y, YARD.z0 - .5 + s, PI / 2], 12); wall(10, (s, y, o) => [-5 + s, y, YARD.z0 - o, 0], 13); }
    else { const r = mulberry32(11), plank = (x, z, ry) => quay.add(box, M4(x, .11 + r() * .03, z, 1.7 + r() * .12, .07, .42, 0, ry, 0), WOOD[r() * 3 | 0], .3, r);   // Big: a low landing on the water outside the arena walls
      for (let z = -47; z < 15.5; z += .46) for (const s of [-1, 1]) plank(s * 18.55, z, 0); for (let x = -17.5; x <= 17.6; x += .46) plank(x, -48.1, PI / 2);
      for (let z = -46; z < 16; z += 2.4) for (const s of [-1, 1]) quay.add(cyl, M4(s * 19.45, -.35, z, .11, 1.3, .11), WOOD[1], .3, r); }
    const post = (x, z, dx, dz) => { quay.add(cyl, M4(x + dx * .62, 1.15, z + dz * .62, .055, 1.75, .055), WOOD[1]); quay.tube([V(x + dx * .62, 1.98, z + dz * .62), V(x + dx * .50, 2.09, z + dz * .50), V(x + dx * .18, 2.08, z + dz * .18), V(x, 1.98, z)], .035, .022, WOOD[1], 5); lamp(x, 1.97, z, .23, 0); };
    for (let i = 0; i < LAMPS; i++) for (const s of [-1, 1]) post(s * (BIG ? 18.7 : 5.72), YARD.z0 + (i + .5) * LS, s, 0);
    for (const x of [-FX, 0, FX]) post(x, BIG ? -48.25 : -7.15, 0, -1);
    // cargo of the quay: tubs, bales, coils
    for (let i = 0; i < 16; i++) { const s = i & 1 ? 1 : -1, z = -5.6 + i * 1.32 + rnd() * .5, h = .28 + rnd() * .22; if (BIG) { const [dx, dz] = shift(s * 6.6, z); quay.move = [dx - s * .1, dz]; } const y0 = BIG ? .15 : 1.05; if (i % 3) quay.add(cyl, M4(s * (6.55 + rnd() * .3), y0 + h / 2, z, .2 + rnd() * .1, h, .2 + rnd() * .1), pick(), .4, rnd); else quay.add(box, M4(s * 6.6, y0 + h / 2, z, .5, h, .62, 0, rnd()), pick(), .4, rnd); }
    quay.move = [0, 0];
    if (!BIG) { const pts = []; for (let i = 0; i <= 12; i++) pts.push(V(-5.1 + i * .85, AH - .05 - .05 * Math.sin(i / 12 * PI * 3) ** 2, 15.62)); rail.tube(pts, .045, .045, WOOD[2], 6); for (const x of [-5.1, -1.7, 1.7, 5.1]) rail.add(cyl, M4(x, .5, 15.64, .08, 1.3, .08), WOOD[1]); } }
  put(quay.geo(), matNear, { castShadow: true, receiveShadow: true }).name = 'quay';
  let railM; if (!BIG) { railM = put(rail.geo(), matNear); railM.name = 'near-rail'; }

  /* ---------- houses with boat-shaped roofs, bridges, banks ---------- */
  const K = new GlowKit(), fine = new GlowKit(), win = [];      // fine: lattice and railings, left out on slow phones
  const roof = (cx, y, cz, w, l, h, turn) => { const nu = 10, nv = 10, p = [], ix = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const u = i / nu * 2 - 1, v = j / nv * 2 - 1, av = Math.abs(v), au = Math.abs(u);
      p.push(v * w / 2 * (1 - .16 * au ** 4), h * (1 - av ** 1.7) + .55 * h * au ** 3.2 + .22 * h * Math.max(0, av - .72) / .28, u * l / 2 * (1 + .10 * (1 - av))); if (i < nu && j < nv) { const b = i * (nv + 1) + j; ix.push(b, b + nv + 1, b + 1, b + 1, b + nv + 1, b + nv + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); const m = M4(cx, y, cz, 1, 1, 1, 0, turn ? PI / 2 : 0); K.add(g, m, ROOF, .5, rnd);
    for (let i = -4; i <= 4; i++) K.add(box, m.clone().multiply(M4(0, h * 1.03 + .55 * h * Math.abs(i / 4.4) ** 3.2, i / 4.4 * l / 2 * 1.08, .16, .13, l / 8.6)), WOOD[0]); };    // keel beam
  const panes = (x, y, z, w, h, face, n) => { for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * w * 1.12, on = rnd(), e = on < .14 ? .05 : .9 + rnd() * 1.1, px = face === 'z' ? x + o : x, pz = face === 'z' ? z : z + o, sx = face === 'z' ? w : .06, sz = face === 'z' ? .06 : w; const col = PAPER.clone().lerp(rgb(1, .62, .30), rnd() * .7);
      K.add(box, M4(px, y, pz, sx + .12, h + .14, sz + .12 * (face === 'z' ? 0 : 1)), DARK); const d = .05, qx = face === 'x' ? px - Math.sign(x) * d : px, qz = face === 'z' ? pz + d : pz; K.lit(e, () => K.add(box, M4(qx, y, qz, sx, h, sz), col));
      for (let b = 1; b < 3; b++) { const t = (b / 3 - .5) * w; fine.add(box, M4(face === 'x' ? qx - Math.sign(x) * .03 : qx + t, y, face === 'z' ? qz + .03 : qz + t, face === 'x' ? .05 : .035, h, face === 'x' ? .035 : .05), DARK); } fine.add(box, M4(face === 'x' ? qx - Math.sign(x) * .03 : qx, y + h * .12, face === 'z' ? qz + .03 : qz, face === 'x' ? .05 : w, .035, face === 'x' ? w : .05), DARK);
      if (e > .5) win.push([qx, y, qz, w * 1.3]); } };
  const move = (x, z) => { mv = K.move = fine.move = shift(x, z); };
  const house = (s, z, w, l, h1, h2, gap = 0) => { const x = s * (10.1 + gap + w / 2), y0 = 1.15, w0 = win.length; move(x, z); for (const a of [-1, 0, 1]) for (const b of [-1, 1]) K.add(cyl, M4(x + b * (w / 2 + .3), .2, z + a * l * .47, .13, 2.2, .13), WOOD[1]);
    K.add(box, M4(x, y0 - .08, z, w + 1.4, .16, l + 1.3), WOOD[0], .3, rnd); K.add(box, M4(x, y0 + h1 / 2, z, w, h1, l), PLUM, .4, rnd);
    for (const a of [-1, 1]) for (const b of [-1, 1]) K.add(box, M4(x + a * w / 2, y0 + h1 / 2, z + b * l / 2, .2, h1, .2), WOOD[1]);
    const f = x - s * (w / 2 + .02), nx = Math.max(2, l / 1.5 | 0); panes(f, y0 + h1 * .54, z, .92, h1 * .56, 'x', nx); panes(x, y0 + h1 * .54, z + l / 2 + .02, .8, h1 * .56, 'z', Math.max(2, w / 1.25 | 0));
    roof(x, y0 + h1 - .05, z, w + 1.9, l + 1.5, h2 ? .85 : 1.7);
    if (h2) { const y1 = y0 + h1 + .55, w2 = w * .72, l2 = l * .70; K.add(box, M4(x, y1 + h2 / 2, z, w2, h2, l2), PLUM, .4, rnd); panes(x - s * (w2 / 2 + .02), y1 + h2 * .58, z, .8, h2 * .48, 'x', Math.max(2, l2 / 1.4 | 0)); panes(x, y1 + h2 * .58, z + l2 / 2 + .02, .72, h2 * .48, 'z', 2); roof(x, y1 + h2 - .05, z, w2 + 1.7, l2 + 1.6, 1.5); }
    for (let i = 0; i < 9; i++) fine.add(box, M4(x - s * (w / 2 + .62), y0 + .32, z + (i / 8 - .5) * (l + 1.1), .06, .64, .06), WOOD[1]); K.add(box, M4(x - s * (w / 2 + .62), y0 + .64, z, .08, .07, l + 1.2), WOOD[2]);
    lamp(x - s * (w / 2 + .6), y0 + h1 - .22, z + l * .5 + .3, .30); lamp(x - s * (w / 2 + .6), y0 + h1 - .22, z - l * .5 - .3, .30); for (const q of win.slice(w0)) { q[0] += mv[0]; q[2] += mv[1]; } move(0, 0); };
  [[-1, 9.5, 3.4, 5.2, 2.2, 0], [-1, 1.2, 4, 6, 2.2, 1.9], [-1, -7.4, 3.6, 5.4, 2.1, 0, .8], [-1, -24, 4.4, 6.4, 2.4, 2.0], [-1, -33, 4, 6, 2.2, 0], [-1, -43, 4.6, 7, 2.5, 2.2, .6], [-1, -56, 4, 7, 2.3, 1.9],
    [1, 6.6, 4, 6.2, 2.3, 1.8, .2], [1, -2.4, 3.4, 5, 2.1, 0], [1, -10.6, 4.2, 5.8, 2.4, 2.1, .4], [1, -20.5, 3.8, 5.6, 2.2, 0, .9], [1, -30, 4.4, 6.6, 2.4, 2.1], [1, -41, 4, 6, 2.2, 1.8], [1, -53, 4.6, 7, 2.4, 0],
    [-1, 25, 4, 6, 2.2, 0, 3], [1, 23, 4, 6.4, 2.2, 0, 3.4], [-1, 37, 4.4, 6.4, 2.3, 1.9, 1], [1, 36, 4, 6, 2.3, 1.9, 1]].forEach((a) => house(...a));
  const bridge = (z, hs, y0, rise, wd, lamps, cx = 0) => { move(cx, z); if (BIG) hs += 12; const n = 22, Y = (t) => y0 + rise * (1 - t * t); for (let i = 0; i < n; i++) { const t = ((i + .5) / n) * 2 - 1, sl = Math.atan(-2 * rise * t / hs), L = 2 * hs / n / Math.cos(sl) * 1.03, x = cx + t * hs;
        K.add(box, M4(x, Y(t), z, L, .16, wd, 0, 0, sl), pick(), .4, rnd); for (const s of [-1, 1]) { K.add(box, M4(x, Y(t) - .28, z + s * wd * .46, L, .42, .18, 0, 0, sl), WOOD[1]); K.add(box, M4(x, Y(t) + .95, z + s * wd * .5, L, .10, .14, 0, 0, sl), WOOD[2]); fine.add(box, M4(x, Y(t) + .50, z + s * wd * .5, L, .05, .06, 0, 0, sl), WOOD[0]); fine.add(box, M4(x, Y(t) + .5, z + s * wd * .5, .12, 1.05, .12), WOOD[1]); } }
      for (const q of [-.62, -.26, .26, .62]) for (const s of [-1, 1]) { const h = Y(q) + .8; K.add(cyl, M4(cx + q * hs, h / 2 - .8, z + s * wd * .36, .22, h, .22), WOOD[1]); K.tube([V(cx + q * hs, h * .45, z + s * wd * .36), V(cx + (q + .06 * Math.sign(q)) * hs, h * .72, z + s * wd * .4), V(cx + (q + .16 * Math.sign(q)) * hs, Y(q + .16 * Math.sign(q)) - .3, z + s * wd * .44)], .13, .10, WOOD[0], 5); }
      for (let i = 0; i < lamps; i++) { const t = (i + .5) / lamps * 2 - 1; lamp(cx + t * hs, Y(t) - .40, z + wd * .5 + .12, .36, i & 1 ? 1 : 0); } move(0, 0); };
  bridge(-20.5, 11.5, 2.6, 3.0, 2.6, 9); bridge(-66, 19, 3.6, 6.2, 4, 11); bridge(-124, 34, 4, 11, 6, 11); bridge(47, 15, 3, 4, 3, 7);
  { const p = [], ix = [], c = rgb(.020, .042, .040); for (const s of [-1, 1]) { const b0 = p.length / 3, nz = 60, xs = [13.6, 15.2, 19, 28, 60, 150]; for (let i = 0; i <= nz; i++) xs.forEach((x, j) => { const z = 70 - i * 5; p.push(s * (x + (j < 5 ? 2.6 * (noise2(z * .13 + 40, s + 5, 3) - .3) + Math.max(0, -z - 60) * .10 : 0)), j ? [0, .7, 1.4, 2.2, 3.5, 6][j] + noise2(z * .2 + 50, j * 3 + s, 4) * j * .5 : -.5, z); if (i < nz && j < 5) { const b = b0 + i * 6 + j; s > 0 ? ix.push(b, b + 1, b + 6, b + 1, b + 7, b + 6) : ix.push(b, b + 6, b + 1, b + 1, b + 6, b + 7); } }); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); spreadGeo(g).computeVertexNormals(); K.add(g, new THREE.Matrix4(), c); }
  // strings of lanterns: over the river past the far quay, and along both rows of houses
  const string = (a, b, sag, n, s) => { if (BIG) for (const v of [a, b]) [v.x, v.z] = spread(v.x, v.z); const pts = [], at = (t) => V(lerp(a.x, b.x, t), lerp(a.y, b.y, t) - sag * 4 * t * (1 - t), lerp(a.z, b.z, t)); for (let i = 0; i <= 14; i++) pts.push(at(i / 14)); K.tube(pts, .018, .018, DARK, 3); for (let i = 0; i < n; i++) { const q = at((i + .5) / n); lamp(q.x, q.y, q.z, s * (.85 + rnd() * .35), rnd() * 4 | 0); } };
  const pole = (x, z, h) => K.add(cyl, M4(spread(x, z)[0], h / 2 - .4, spread(x, z)[1], .11, h + .8, .11), WOOD[1]);
  pole(-8.4, -12.2, 7); pole(8.7, -13.4, 7.2); pole(-8.6, -27, 7.4); pole(8.6, -26, 7.2);
  string(V(-8.4, 7, -12.2), V(8.7, 7.2, -13.4), 1.5, 9, .36); string(V(-8.4, 7, -12.2), V(8.6, 7.2, -26), 1.8, 10, .34); string(V(-8.6, 7.4, -27), V(8.7, 7.2, -13.4), 1.7, 9, .34); string(V(-10, 7.6, -38), V(10, 7.4, -37), 1.8, 9, .40); string(V(-10.4, 8, -50), V(10.4, 8, -49), 2, 9, .44);
  for (const s of [-1, 1]) { pole(s * 8.3, 12.6, 3.9); pole(s * 8.3, 2.6, 4.1); pole(s * 8.3, -6.6, 4.2); string(V(s * 8.3, 3.8, 12.6), V(s * 8.3, 4, 2.6), .7, 6, .25); string(V(s * 8.3, 4, 2.6), V(s * 8.3, 4.1, -6.6), .7, 6, .25); }
  put(K.geo(), matFar).name = 'town'; const fineM = put(fine.geo(), matFar); fineM.name = 'town-fine';

  /* ---------- hanging lanterns (near mesh), river and sky lanterns (simple mesh), then halos and drawn-out reflections of them all ---------- */
  const nHang = aP.length / 4, NF = 330, NS = 210; { const p = [], t = [];
    for (let i = 0; i < NF; i++) { const far = i % 3 === 0, lane = !far && i % 4 === 1, s = rnd() < .5 ? -1 : 1, x = far ? (rnd() - .5) * 30 : lane ? s * (7.75 + rnd() * 1.3) : (rnd() - .5) * 18, za = far ? -230 : -100, L = far ? 150 : lane ? 124 : 88.5; const L2 = BIG && lane ? L + 40 : L;          // Big: they float beside and beyond the arena, never through it
      p.push(spread(x, 0)[0], BIG ? za - 40 : za, rnd() * L2, .15 + rnd() * .09); t.push(rnd(), 1, L2, rnd() * 4 | 0); }
    for (let i = 0; i < NS; i++) { const a = (i * .618034 % 1 - .5) * 2.4, near = i % 5 === 0, back = i % 9 === 4, R = near ? 22 + rnd() * 26 : 50 + rnd() * 130; let x = Math.sin(a) * R, z = (back ? 1 : -1) * Math.cos(a) * R + (back ? 26 : 0); [x, z] = spread(x, z); p.push(x, rnd() * 52, z, near ? .42 : .55 + rnd() * .3); t.push(rnd(), 2, 0, rnd() * 3 | 0); }
    // shuffle river and sky together, so a lower tier thins both
    for (let i = NF + NS - 1; i > 0; i--) { const j = rnd() * (i + 1) | 0; for (let k = 0; k < 4; k++) { [p[i * 4 + k], p[j * 4 + k]] = [p[j * 4 + k], p[i * 4 + k]]; [t[i * 4 + k], t[j * 4 + k]] = [t[j * 4 + k], t[i * 4 + k]]; } }
    for (const w of win) { aP.push(w[0], w[1], w[2], w[3] * .5); aT.push(rnd(), 3, 0, 2); }
    aP.push(...p); aT.push(...t); }
  const nWin = win.length, P32 = new Float32Array(aP), T32 = new Float32Array(aT), nAll = P32.length / 4, cut = (a, f, n) => a.slice(f * 4, (f + n) * 4);
  const lampVS = (hang) => LIGHTS + /* glsl */`
attribute vec3 aS; attribute vec4 aP, aT; varying vec3 vS, vC, vP; varying float vL;
void main(){ float k; vec3 c = lampAt(aP,aT,k); float d = length(cameraPosition-c), s = max(aP.w, d*.0034)*k; vec3 q = position*s; float b = 0.;
  ${hang ? `q.y -= s*1.55; vec2 h = c.xz-uHit.xz; float hit = exp(-dot(h,h)*.22)*exp(-uHit.w*1.3); float a = .055*sin(uTime*1.1+aT.x*40.+c.x*.4)+.42*hit*sin(uHit.w*8.5), a2 = .05*sin(uTime*.9+aT.x*70.); q.x -= q.y*a; q.z -= q.y*a2; b = hit*1.6;`
    : 'if (aT.y > 1.5) q *= vec3(1.,1.45,1.); else q.y += s*.35; float a = aT.x*6.3+uTime*.1; q.xz = mat2(cos(a),sin(a),-sin(a),cos(a))*q.xz;'}
  vS = aS; vC = lampCol(aT)*(flick(aT.x)+b); vP = c+q; vec3 n = vec3(position.x,0.,position.z); vL = .72+.28*max(dot(normalize(n+1e-4),normalize(cameraPosition-c)),0.); gl_Position = projectionMatrix*viewMatrix*vec4(vP,1.); }`;
  const lampFS = (rib) => /* glsl */`varying vec3 vS, vC, vP; varying float vL;
void main(){ float u = vS.y; vec3 c = vC*(1.15+1.55*exp(-pow((u-.34)*2.7,2.)))*vL + vec3(.55,.30,.08)*exp(-pow((u-.30)*4.,2.))*vL; ${rib ? 'c *= .74+.26*smoothstep(.0,.30,abs(fract(u*7.)-.5)); c *= .88+.12*smoothstep(.0,.12,abs(fract(vS.x*8.)-.5));' : ''} c = mix(vec3(.030,.017,.013)+vC*.03, c, smoothstep(.4,.6,vS.z)); gl_FragColor = vec4(applyFog(c,vP,cameraPosition),1.); }`;
  const hangG = inst(lathe([[.03, 1.55, 0], [.05, 1.12, 0], [.46, 1.0, 0], [.48, .90, 0], [.50, .88, 1], [.86, .55, 1], [1, .08, 1], [.92, -.38, 1], [.56, -.80, 1], [.50, -.82, 0], [.46, -.94, 0], [.10, -.98, 0], [.05, -1.5, 0]], 10), nHang, { aP: cut(P32, 0, nHang), aT: cut(T32, 0, nHang) });
  put(hangG, shader(lampVS(true), lampFS(true), { side: THREE.DoubleSide })).name = 'lamps';
  // slow phones: every second side of the lantern bodies
  const ixFull = hangG.index, ixLow = (() => { const a = [], w = 11, rows = hangG.attributes.position.count / w; for (let j = 1; j < rows; j++) for (let i = 0; i < 10; i += 2) { const b = j * w + i, q = b - w; a.push(q, b, q + 2, q + 2, b, b + 2); } return new THREE.BufferAttribute(new Uint16Array(a), 1); })();
  const driftG = inst(lathe([[1.15, -.42, 0], [1.15, -.28, 0], [.70, -.26, 1], [.78, .3, 1], [.92, 1.0, 1], [.02, 1.05, 1]], 6), NF + NS, { aP: cut(P32, nHang + nWin, NF + NS), aT: cut(T32, nHang + nWin, NF + NS) });
  put(driftG, shader(lampVS(false), lampFS(false), { side: THREE.DoubleSide })).name = 'drift-lanterns';
  const quads = new THREE.BufferGeometry(); quads.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0, -1, -1, 1, 1, -1, 1, 1, 1, 1, -1, 1, 1], 3)); quads.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]);
  const glowG = inst(quads, nAll, { aP: P32, aT: T32 });
  put(glowG, shader(LIGHTS + /* glsl */`attribute vec4 aP, aT; varying vec2 vU, vW; varying vec3 vC; varying float vK;
void main(){ float k; vec3 c = lampAt(aP,aT,k); if (aT.y < .5) c.y -= aP.w*1.5; float s = aP.w, D = length(cameraPosition-c); vU = position.xy; vK = position.z; vC = lampCol(aT)*flick(aT.x)*k; vec3 q;
  if (position.z < .5) { s = max(s,D*.0034)*(aT.y > 2.5 ? 1.9 : 3.3); vec3 x = vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]), y = vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]); q = c+(x*position.x+y*position.y)*s + normalize(cameraPosition-c)*s*.35; vC *= (aT.y > 2.5 ? .16 : aT.y < .5 ? .30 : .24)*(1.-.75*smoothstep(8.,20.,cameraPosition.y)*step(aT.y,.5)*step(abs(c.x),6.5)); }
  else { vec2 to = cameraPosition.xz-c.xz; float d = length(to), H = max(cameraPosition.y,.3); to /= max(d,.01); float h = max(c.y,.15), at = d*h/(H+h), len = clamp(d*.035+h*.30, s*1.6, 5.) + s; vec2 m = c.xz + to*at + to*position.y*len + vec2(-to.y,to.x)*position.x*s*(1.5+h*.05); q = vec3(m.x, ${(WATER + .012).toFixed(3)}, m.y); vC *= (aT.y > 1.5 && aT.y < 2.5 ? .10 : aT.y > 2.5 ? .30 : .62)*mix(1.,.55,smoothstep(3.,9.,h)); if (aT.y < .5 && abs(c.x) < 6.) vC *= 0.; }
  vW = q.xz; vC *= 1.-atmFogAmt(q,cameraPosition); gl_Position = projectionMatrix*viewMatrix*vec4(q,1.); }`, /* glsl */`varying vec2 vU, vW; varying vec3 vC; varying float vK;
void main(){ float a; if (vK < .5) { float r = length(vU); a = max(1.-r,0.); a = a*a*a*1.1; } else { vec2 n = texture2D(uNo, vW*vec2(.24,1.45)-vec2(0.,.42*uTime)).rg; float x = vU.x+(n.r-.5)*1.3; a = exp(-x*x*5.)*(1.-vU.y*vU.y); a *= .05+1.25*smoothstep(.42,.70,n.g); }
  gl_FragColor = vec4(vC*a,1.); }`, glowing), { renderOrder: 2 }).name = 'glows';

  /* ---------- willows: trunks in one mesh, hanging strands in one ---------- */
  let wilG, wilMax; { const T = new GlowKit(), a = [], b = [], bark = rgb(.075, .050, .045);
    [[-10.4, -15.4, 6.6, 3.0], [11.2, -5.8 - 9.2, 6.9, 2.7], [-9.9, 5.6, 4.6, 1.5], [10.4, 11.8, 4.7, 1.7], [-15, -19, 8.6, 4.2], [16, -26, 8.8, 4.3], [-11.5, -50, 8, 4], [13, -47, 8, 4], [-13, 16, 5.4, 2.4], [14.5, 17, 5.6, 2.4], [15, 1, 7.6, 3.4], [-15.5, -4, 8, 3.4]].forEach(([x, z, h, r]) => { [x, z] = spread(x, z);
      const lean = (rnd() - .5) * 1.2; T.tube([V(x, -.3, z), V(x + lean * .3, h * .3, z + .1), V(x + lean, h * .62, z), V(x + lean * .8, h * .86, z)], .32 * h / 7, .13, bark, 7);
      for (let i = 0; i < 6; i++) { const an = i / 6 * 2 * PI + rnd(); T.tube([V(x + lean, h * .6, z), V(x + lean + Math.cos(an) * r * .4, h * .92, z + Math.sin(an) * r * .4), V(x + lean + Math.cos(an) * r * .85, h * .9, z + Math.sin(an) * r * .85)], .09, .03, bark, 4); }
      for (let i = 0; i < 250; i++) { const an = rnd() * 2 * PI, q = Math.sqrt(rnd()), R = r * q, y = h * (1.02 - .22 * q * q) + (rnd() - .5) * .5; a.push(x + lean + Math.cos(an) * R, y, z + Math.sin(an) * R, y * (.35 + .42 * rnd()) * (.45 + .55 * q)); b.push(Math.cos(an), Math.sin(an), rnd(), q); } });
    put(T.geo(), matFar).name = 'trunks'; const n = a.length / 4; for (let i = n - 1; i > 0; i--) { const j = rnd() * (i + 1) | 0; for (const L of [a, b]) for (let k = 0; k < 4; k++) [L[i * 4 + k], L[j * 4 + k]] = [L[j * 4 + k], L[i * 4 + k]]; }
    wilG = inst(new THREE.PlaneGeometry(2, 1, 1, 5).translate(0, .5, 0), wilMax = n, { aP: new Float32Array(a), aN: new Float32Array(b) });
    put(wilG, shader(/* glsl */`attribute vec4 aP, aN; varying vec2 vU; varying vec3 vC; varying float vL;
void main(){ float t = 1.-position.y, L = aP.w; vec3 c = aP.xyz; vec2 o = aN.xy*(.55*sin(t*1.57)*(.5+aN.w)*.9); float sw = sin(uTime*.9+c.x*.5+c.z*.35+t*1.6)*.17+sin(uTime*1.7+aN.z*30.+t*2.5)*.05; vec3 q = c+vec3(o.x+sw*t*t*1.6, -t*L, o.y+sw*t*t*.7);
  vec2 v = normalize(cameraPosition.xz-q.xz); float w = max(.085, length(cameraPosition-q)*.0016); q.xz += vec2(-v.y,v.x)*position.x*w; vU = vec2(position.x,t*L); vL = L;
  vec3 sun = uSunCol*(.10+.16*max(dot(normalize(vec3(aN.x*aN.w,.8,aN.y*aN.w)),uSunDir),0.)); float under = exp(-max(q.y-.6,0.)*.40); vC = mix(vec3(.050,.135,.085),vec3(.10,.19,.075),aN.z)*(sun*(1.2-.4*t)+uSkyCol*.55+vec3(1.,.40,.13)*1.5*under)*(.45+.55*aN.w); vC = applyFog(vC,q,cameraPosition); gl_Position = projectionMatrix*viewMatrix*vec4(q,1.); }`, /* glsl */`varying vec2 vU; varying vec3 vC; varying float vL;
void main(){ float y = vU.y*5.5, i = floor(y), f = fract(y), sd = mod(i,2.)*2.-1.; float x = vU.x*sd; float leaf = 1.-abs(x-.10-f*.55)*3.2-abs(f-.5)*.7; if (max(leaf, .10-abs(vU.x)) < 0.) discard; if (vU.y > vL-.05) discard; gl_FragColor = vec4(vC*(.7+.6*f),1.); }`, { side: THREE.DoubleSide })).name = 'willows'; }

  /* ---------- lotus boats with a candle, one under every disc; they stay when the glass is gone ---------- */
  const boats = (() => { const b = new GlowKit(), petal = (R, w, up, n, off, c0, c1, y) => { for (let k = 0; k < n; k++) { const nu = 5, p = [], c = [], ix = [], an = (k + off) / n * 2 * PI; for (let i = 0; i <= nu; i++) for (let j = -1; j <= 1; j++) { const u = i / nu, ww = w * Math.sin(Math.min(1, u * 1.08 + .10) * PI) ** .75, r = .22 + (R - .22) * u, yy = y + up * u ** 2.1 + Math.abs(j) * .07 * Math.sin(u * PI); const x = Math.cos(an) * r - Math.sin(an) * j * ww, z = Math.sin(an) * r + Math.cos(an) * j * ww; p.push(x, yy, z); const m = c0.clone().lerp(c1, u ** 1.4); c.push(m.r, m.g, m.b); if (i < nu && j < 1) { const q = i * 3 + j + 1; ix.push(q, q + 1, q + 3, q + 1, q + 4, q + 3); } }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); const q0 = b.c.length; b.E = .30; b.add(g, new THREE.Matrix4(), 0xffffff); for (let i = 0; i < c.length; i++) b.c[q0 + i] = c[i]; for (let i = 0; i < c.length / 3; i++) b.e[q0 / 3 + i] = .75 * (1 - (i / 3 | 0) / nu) ** 1.5 + .05; } };
    petal(1.36, .27, .17, 11, 0, rgb(.42, .13, .10), rgb(.17, .05, .16), .03); petal(1.06, .24, .34, 9, .5, rgb(.75, .30, .14), rgb(.30, .075, .19), .07); b.E = 0;
    b.add(new THREE.CylinderGeometry(.44, .52, .12, 14), M4(0, .06, 0), WOOD[0]); for (let i = 0; i < 3; i++) { const an = i / 3 * 2 * PI + .5, x = Math.cos(an), z = Math.sin(an); b.tube([V(x * .36, .08, z * .36), V(x * .60, .42, z * .60), V(x * .66, .74, z * .66), V(x * .60, AH - .09 - z * .06, z * .60)], .034, .020, rgb(.24, .17, .08), 5); }
    b.lit(.55, () => b.add(cyl, M4(0, .24, 0, .10, .26, .10), rgb(1, .62, .34))); b.lit(7, () => { b.add(new THREE.SphereGeometry(1, 7, 6), M4(0, .47, 0, .042, .085, .042), rgb(1, .55, .16)); }); return b.geo(); })();
  matFar.shadowSide = THREE.DoubleSide; const raft = new THREE.InstancedMesh(boats, matFar, NBOAT); raft.frustumCulled = false; raft.castShadow = true; raft.count = 0; raft.name = 'lotus'; raft.instanceMatrix.setUsage(THREE.DynamicDrawUsage); G.add(raft);

  /* ---------- blockers: mooring piers with a small arched deck ---------- */
  const pier = new THREE.Mesh(new THREE.BufferGeometry(), matNear); pier.name = 'piers'; pier.frustumCulled = false; pier.castShadow = pier.receiveShadow = true; if (!BIG) G.add(pier);
  function buildPiers() { if (BIG) return;           // the hall walls are the arena's
    const k = new GlowKit(), list = ctx.stage?.blocks || [], n = Math.min(list.length, NBLK);
    for (let i = 0; i < n; i++) { const b = list[i], lx = b.w >= b.h, L = lx ? b.w : b.h, T = lx ? b.h : b.w, r = mulberry32(70 + i), m = new THREE.Matrix4().makeRotationY(lx ? 0 : PI / 2).setPosition(b.x + b.w / 2, 0, b.z + b.h / 2), at = (...a) => m.clone().multiply(M4(...a)), Y = (t) => 1.40 + .20 * (1 - t * t);
      k.add(box, at(0, .55, 0, L - .12, 1.5, T - .14), DARK);
      k.E = .10; for (const s of [-1, 1]) { for (let row = 0; row < 5; row++) k.add(box, at((r() - .5) * .02, .02 + row * .275, s * (T / 2 - .045), L - .06, .255, .075), WOOD[r() * 3 | 0], .4, r);
        for (const e of [-1, 1]) k.add(cyl, at(e * (L / 2 - .06), .55, s * (T / 2 - .06), .085, 1.95, .085), WOOD[1], .3, r); for (let row = 0; row < 5; row++) k.add(box, at(s * (L / 2 - .045), .02 + row * .275, 0, .075, .255, T - .12), WOOD[r() * 3 | 0], .4, r); }
      const c = Math.max(5, Math.round(L / .2)); for (let j = 0; j < c; j++) { const t = (j + .5) / c * 2 - 1; k.E = .22; k.add(box, at(t * (L / 2 + .04), Y(t), 0, (L + .08) / c - .018, .075, T + .16 + r() * .05, 0, 0, -.40 * t / L), WOOD[2], .5, r); }
      for (const s of [-1, 1]) for (let j = 0; j < 6; j++) { const t = (j + .5) / 6 * 2 - 1; k.add(box, at(t * L / 2, Y(t) - .10, s * (T / 2 + .03), L / 6 * 1.03, .15, .06, 0, 0, -.40 * t / L), WOOD[1]); }
      k.E = 0; k.lit(2.2, () => k.add(box, at(0, .62, 0, L * .34, .035, T + .02), rgb(1, .42, .12))); k.lit(2.2, () => k.add(box, at(0, .62, 0, L + .015, .035, T * .30), rgb(1, .42, .12))); }                                                                  // candle slit in the pier ends
    pier.geometry.dispose(); pier.geometry = k.geo(); }

  // Big: the arena has the rune plates and the near rail
  const runes = BIG ? { runePos: (w, i, out) => ctx.api.arena?.runePos(w, i, out), update() {} } : runePlates(ctx, { color: ARCANE, glow: .6, slate: 0x4a5a66, w: .82, h: .68, inset: .08 });

  /* ---------- bonus lanterns: pale jade paper buds at arrow height (no colour of the glass) with a ring of jade sparks; gold and bright once hit ---------- */
  const budG = inst(lathe([[.02, 1.18, 0], [.05, 1.02, 0], [.30, .94, 0], [.33, .88, 1], [.62, .70, 1], [.88, .42, 1], [1, .08, 1], [.97, -.22, 1], [.80, -.52, 1], [.52, -.76, 1], [.27, -.88, 1], [.24, -.92, 0], [.06, -.96, 0], [.05, -1.25, 0], [.11, -1.30, 0], [.02, -1.75, 0]], 24), NLAN, { aL: new Float32Array(NLAN * 4).map((_, i) => (i % 4 ? 0 : i / 4)) });
  const LU = { uLan, uFl, uPx };
  put(budG, shader(/* glsl */`uniform vec4 uLan[${NLAN}], uFl[${NLAN}]; attribute vec3 aS; attribute vec4 aL; varying vec3 vS, vP; varying vec2 vI; varying float vL;
void main(){ int i = int(aL.x+.5); vec4 l = uLan[i]; float f = uFl[i].w, puff = exp(-f*3.)*sin(min(f*9.,3.14*3.)), R = l.z*(1.+.35*puff); float an = aS.x*6.2832, pt = 1.-.13*aS.z*pow(abs(sin(an*4.)),3.)*smoothstep(-1.,.2,position.y); vec3 q = position*vec3(R*.94*pt,R,R*.94*pt);
  float t = uTime*.5+aL.x*2.+exp(-f*1.2)*6.*step(f,9.); q.xz = mat2(cos(t),sin(t),-sin(t),cos(t))*q.xz; q.x += q.y*.07*sin(uTime*1.3+aL.x*2.); vec3 c = vec3(l.x,${AH.toFixed(2)}+.04*sin(uTime*1.6+aL.x*1.9),l.y); if (l.z <= 0.) q = vec3(0.,-9.,0.);
  vP = c+q; vS = vec3(an,aS.yz); vI = vec2(l.w,exp(-f*2.4)); vL = max(dot(normalize(vec3(cos(an+t),.25,sin(an+t))),normalize(cameraPosition-c)),0.); gl_Position = projectionMatrix*viewMatrix*vec4(vP,1.); }`, /* glsl */`varying vec3 vS, vP; varying vec2 vI; varying float vL;
void main(){ float u = vS.y, rib = pow(abs(sin(vS.x*4.)),10.); vec3 a = mix(vec3(.30,.62,.42),vec3(.74,1.12,.86),smoothstep(.25,.62,u)*smoothstep(1.,.6,u)), b = mix(vec3(1.7,.72,.12),vec3(2.6,1.75,.62),smoothstep(.25,.62,u)*smoothstep(1.,.6,u)); vec3 c = mix(a,b,vI.x)*(.62+.42*vL); c *= 1.-.45*rib; float star = smoothstep(.10,.03,abs(length(vec2((fract(vS.x*8./6.2832)-.5)*1.5,(u-.60)*3.0))-.20)); c += mix(vec3(.75,1.0,.70),vec3(1.6,1.3,.7),vI.x)*star*.6;   // pale ring on every petal
  c += vec3(3.,2.2,1.)*vI.y; c = mix(vec3(.75,.40,.10)*(.5+.5*vI.x), c, smoothstep(.4,.6,vS.z)); gl_FragColor = vec4(c,1.); }`, { side: THREE.DoubleSide }, LU), { renderOrder: 1 }).name = 'bonus-lanterns';
  const NO = 12, NM = 46; { const n = NLAN * (NO + NM), a = new Float32Array(n * 4), b = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const o = i % (NO + NM); a.set([i / (NO + NM) | 0, o < NO ? 0 : 1, rnd(), o < NO ? o / NO : rnd()], i * 4); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(b, 3)); g.setAttribute('aM', new THREE.BufferAttribute(a, 4));
    const pt = new THREE.Points(g, shader(/* glsl */`uniform vec4 uLan[${NLAN}], uFl[${NLAN}]; uniform float uPx; attribute vec4 aM; varying vec3 vC;
void main(){ int i = int(aM.x+.5); vec4 l = uLan[i], f = uFl[i]; vec3 p; float s, a; if (aM.y < .5) { float an = aM.w*6.2832+uTime*.8, R = l.z*1.62; p = vec3(l.x+cos(an)*R, ${AH.toFixed(2)}+.10*sin(an*2.+uTime), l.y+sin(an)*R); s = .050+.03*sin(uTime*4.+aM.w*44.); a = step(.01,l.z); vC = mix(vec3(.55,1.15,.75),vec3(2.2,1.7,.7),l.w); }
  else { float t = f.w/(1.3+1.5*aM.z), an = aM.w*6.2832*3.+t*2.5; float R = .3+(1.1+1.1*aM.z)*(1.-exp(-t*3.)); p = f.xyz+vec3(cos(an)*R, t*(.5+2.2*fract(aM.w*7.3))+.25*sin(an*2.), sin(an)*R); s = .11*(1.-t); a = step(t,1.)*(1.-t); vC = mix(vec3(3.2,1.9,.55),vec3(1.2,2.6,1.6),step(.7,fract(aM.w*13.))); }
  vC *= a; gl_Position = projectionMatrix*viewMatrix*vec4(p,1.); gl_PointSize = a > 0. ? clamp(s*projectionMatrix[1][1]*uPx*.5/gl_Position.w*2.2, 2., 40.) : 0.; if (a <= 0.) gl_Position = vec4(2.,2.,2.,1.); }`, 'varying vec3 vC; void main(){ float r = length(gl_PointCoord-.5)*2.; float a = max(1.-r,0.); gl_FragColor = vec4(vC*(a*a+smoothstep(.35,.1,r)),1.); }', glowing, LU)); pt.frustumCulled = false; pt.renderOrder = 10; pt.name = 'motes'; G.add(pt); }

  /* ---------- live ---------- */
  let rN = 0, rise = 1, riseV = 1, pend = false, boatUp = 1; const drops = Array.from({ length: 12 }, () => ({ t: -1, x: 0, z: 0, a: 0 })), last = { x: 1e9, z: 0 }; let dN = 0;
  const ripple = (x, z, a) => { uRip.value[rN].set(x, z, a, 0); uRipA.value[rN] = 0; rN = (rN + 1) % NRIP; }, drop = (t, x, z, a) => { const d = drops[dN++ % drops.length]; d.t = t; d.x = clamp(x, -4.9, 4.9); d.z = clamp(z, -6.4, 16); d.a = a; };
  bus.on('arrowmove', (e) => { const p = e.pos; if (Math.hypot(p.x - last.x, p.z - last.z) > 1.7) { last.x = p.x; last.z = p.z; ripple(p.x, p.z, .55); } });
  bus.on('bounce', (e) => ripple(e.pos.x, e.pos.z, 1.3));
  bus.on('break', (e) => { const p = e.pos, d = e.dir || { x: 0, z: -1 }, r = mulberry32((e.disc + 3) * 91); for (let i = 0; i < 6; i++) drop(.22 + r() * .75, p.x + d.x * r() * 2.4 + (r() - .5) * 2.2, p.z + d.z * r() * 2.4 + (r() - .5) * 2.2, .8 + r() * .8); });   // glass falls in
  bus.on('lantern', (e) => { const i = clamp(e.i | 0, 0, NLAN - 1), l = ctx.stage.lanterns?.[i], x = e.pos?.x ?? l?.x ?? 0, z = e.pos?.z ?? l?.z ?? 0; uFl.value[i].set(l ? l.x : x, AH, l ? l.z : z, 0); ripple(x, z, 1.4); ctx.glow?.(uFl.value[i], 0xffc85a, 7, 5, 1.1); });
  bus.on('release', () => { last.x = 1e9; });
  bus.on('stage', () => { pend = true; riseV = -1; boatUp = 0; for (let i = 0; i < NLAN; i++) { uFl.value[i].w = 99; uLan.value[i].w = 0; } });
  if (!BIG) nearRail(ctx, railM);
  const mtx = new THREE.Matrix4(), qt = new THREE.Quaternion(), eu = new THREE.Euler(), pos = V(), one = V(1, 1, 1), size = new THREE.Vector2(), seen = Array.from({ length: NBOAT }, () => ({ x: 1e9, z: 0 }));
  buildPiers();

  function setTier(t) { const k = [.3, .3, 1, 1][t] ?? 1; driftG.instanceCount = (NF + NS) * k | 0; glowG.instanceCount = nHang + nWin + ((NF + NS) * k | 0); wilG.instanceCount = wilMax * ([.2, .2, 1, 1][t] ?? 1) | 0; fineM.visible = t > 1; hangG.index = t > 1 ? ixFull : ixLow; }
  setTier(ctx.tier ?? 2);
  return {
    group: G, setTier,
    runePos: runes.runePos,
    update(dt) {
      const T = ctx.time, S = ctx.stage || {}; runes.update(dt);
      for (let i = 0; i < NRIP; i++) uRipA.value[i] += dt;
      for (const d of drops) if (d.t >= 0) { d.t -= dt; if (d.t < 0) ripple(d.x, d.z, d.a); }
      // boats ride with the live glass
      const discs = S.discs || [], n = Math.min(discs.length, NBOAT); boatUp = Math.min(1, boatUp + dt / .9); const sink = (1 - boatUp) ** 3; uBoatOn.value = n ? boatUp : 0; raft.count = n;
      for (let i = 0; i < NBOAT; i++) { const b = uBoat.value[i]; if (i >= n) { b.set(0, -999, 0, 0); continue; } const d = discs[i], l = seen[i], jump = Math.abs(d.x - l.x) + Math.abs(d.z - l.z) > .8, f = Math.min(1, dt * 4);
        const vx = jump || dt <= 0 ? 0 : (d.x - l.x) / dt, vz = jump || dt <= 0 ? 0 : (d.z - l.z) / dt; b.z += (clamp(vx, -3, 3) - b.z) * f; b.w += (clamp(vz, -3, 3) - b.w) * f; b.x = l.x = d.x; b.y = l.z = d.z;
        eu.set(.020 * Math.sin(T * 1.1 + i * 2), .14 * Math.sin(T * .23 + i * 1.7) + i, .022 * Math.sin(T * 1.3 + i)); mtx.compose(pos.set(d.x, (BIG ? .03 : WATER) + .012 * Math.sin(T * 1.4 + i * 1.9) - sink * 1.4, d.z), qt.setFromEuler(eu), one); raft.setMatrixAt(i, mtx); }
      raft.instanceMatrix.needsUpdate = true;
      const lan = S.lanterns || []; for (let i = 0; i < NLAN; i++) { const u = uLan.value[i], l = lan[i]; uFl.value[i].w = Math.min(99, uFl.value[i].w + dt); if (!l) { u.z = 0; continue; } u.x = l.x; u.y = l.z; u.z = l.r * (1 - sink); u.w += ((l.lit ? 1 : 0) - u.w) * Math.min(1, dt * 7); }
      if (riseV < 0) { rise = Math.max(0, rise - dt / .3); if (rise === 0) { if (pend) buildPiers(); pend = false; riseV = 1; } } else if (rise < 1) rise = Math.min(1, rise + dt / .85);
      const up = rise < 1 && riseV > 0 ? 1 - Math.pow(1 - rise, 3) * Math.cos(rise * 7) : rise; pier.position.y = Math.min(.03, (up - 1) * SINK); pier.visible = rise > .002;
      uPx.value = ctx.renderer.getDrawingBufferSize(size).y;
    },
  };
}

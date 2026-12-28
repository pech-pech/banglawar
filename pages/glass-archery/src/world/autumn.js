// Autumn forest (level id autumn): earth and moss yard under a loose leaf layer, mossy stone walls with fallen logs,
// cut trunks as blockers, red-gold wood all round, brook and footbridge, low fog, light shafts, three deer.
import * as THREE from 'three';
import { YARD, AH, WALL_H, SUN, ARCANE, BIG, mulberry32, noise2, clamp } from '../layout.js';
import { spread, shift, HOME_GLSL } from '../spread.js';
import { PI, V, lerp, CZ, hAt, LAND, canvas, Kit, M4, stoneGeo } from '../field-land.js';
import { skyDome, runePlates, nearRail, noise } from '../world-kit.js';

const NTRK = 5, NRING = 4, NBURST = 3, NBAR = 8, SINK = WALL_H + .25;
const TEAL = new THREE.Color(ARCANE).toArray().map((v) => v.toFixed(3)).join(',');
const LEAFN = [3400, 4400, 10500, 12500], FALLN = [170, 220, 420, 520], CROWN = [.36, .46, 1, 1], BEAMS = [6, 7, 11, 12];
const brookZ = (x) => -12.4 + 1.1 * Math.sin(x * .21 + .6) + .5 * Math.sin(x * .53);

const LIB = /* glsl */`
uniform sampler2D uNo; uniform float uWind; uniform vec4 uTrk[${NTRK}], uBar[${NBAR}];
// 0 crimson, .35 scarlet, .6 orange, .85 gold, 1 brown
vec3 leafHue(float h){ vec3 c = mix(vec3(.30,.018,.012), vec3(.56,.055,.012), smoothstep(0.,.35,h)); c = mix(c, vec3(.68,.17,.012), smoothstep(.3,.62,h)); c = mix(c, vec3(.76,.43,.045), smoothstep(.6,.86,h)); return mix(c, vec3(.17,.075,.028), smoothstep(.93,1.,h)); }
// the aim lens hangs 30 m up: full fog would lay a pale veil over the yard
vec3 wFog(vec3 c, vec3 p, vec3 cam){ return mix(c, applyFog(c,p,cam), mix(.80,.28,smoothstep(5.,16.,cam.y))); }
// where leaves lie in the yard: loose drifts and the wall foot, 0..1
${HOME_GLSL}
float drift(vec2 p){ float n = textureLod(uNo,p*.055+.21,0.).r*.7+textureLod(uNo,p*.16+.6,0.).r*.3; return max(smoothstep(.50,.66,n), smoothstep(1.1,.1,min(${BIG ? '17.-abs(p.x),p.y+46.5' : '5.-abs(p.x),p.y+6.5'})+(n-.5)*1.2)); }
float brook(vec2 p){ return abs(p.y + 12.4 - 1.1*sin(p.x*.21+.6) - .5*sin(p.x*.53)) - .95 - .25*sin(p.x*.9); }
// side walls, far wall and cut trunks, closed form
float shade(vec3 p){ vec3 L = uSunDir; float s = 1., t = (${BIG ? '-46.75' : '-6.75'}-p.z)/L.z; vec2 q;
  if (t > 0.) { q = p.xy + L.xy*t; s *= 1. - smoothstep(1.40,1.14,q.y)*step(abs(q.x),${BIG ? '17.55' : '5.55'}); }
  t = (${BIG ? '-17.27' : '-5.27'}-p.x)/L.x; if (t > 0.) { float z = p.z+L.z*t; s *= 1. - smoothstep(1.40,1.14,p.y+L.y*t)*step(${BIG ? '-47.' : '-7.'},z)*step(z,15.5); }
  t = (${BIG ? '17.27' : '5.27'}-p.x)/L.x; if (t > 0.) { float z = p.z+L.z*t; s *= 1. - smoothstep(1.40,1.14,p.y+L.y*t)*step(${BIG ? '-47.' : '-7.'},z)*step(z,15.5); }
  vec2 d = normalize(L.xz); float k = L.y/length(L.xz);
  for (int i=0;i<${NTRK};i++) { vec4 c = uTrk[i]; if (c.z <= 0.) continue; q = c.xy-p.xz; float a = dot(q,d); if (a < 0.) continue; float o = abs(q.x*d.y-q.y*d.x); s *= 1. - smoothstep(c.z+.02+a*.02, c.z-.02-a*.02, o)*smoothstep(${(WALL_H + .08).toFixed(2)},${(WALL_H - .1).toFixed(2)},p.y+k*(a-c.z)); }
  for (int i=0;i<${NBAR};i++) { vec4 c = uBar[i]; if (c.z <= 0.) continue; q = c.xy-p.xz; float a = dot(q,d), o = abs(q.x*d.y-q.y*d.x), w = .03+a*.012; if (a > 0.) s *= 1.-.62*smoothstep(c.z+w,c.z-w,o); }
  return s; }
// light that falls through the crowns
float dapple(vec3 p){ vec2 q = p.xz - uSunDir.xz*(p.y/uSunDir.y); return mix(.42,1.,smoothstep(.36,.60,textureLod(uNo,q*.047+vec2(.13,.4)+uTime*.0009,0.).r*.7+textureLod(uNo,q*.21+uTime*.002,0.).r*.3)); }
`;

// four leaf shapes in a row. r: tone and veins, g: coverage
function leafShapes() {
  const [c, g] = canvas(512, 128); g.fillStyle = 'rgb(150,0,0)'; g.fillRect(0, 0, 512, 128); g.lineCap = 'round';
  const paths = [
    'M0 58L-3 34L-22 42L-20 32L-46 22L-38 14L-52-8L-34-8L-30-20L-15-6L-20-38L-10-34L0-56L10-34L20-38L15-6L30-20L34-8L52-8L38 14L46 22L20 32L22 42L3 34Z',   // maple
    'M0 58Q-2 44-6 38C-46 26-38-22 0-54C38-22 46 26 6 38Q2 44 0 58Z',                                                                                    // aspen
    'M0 58L-4 40C-22 42-22 26-14 24C-36 20-34 2-18 2C-36-6-30-24-14-20C-22-36-12-54 0-54C12-54 22-36 14-20C30-24 36-6 18 2C34 2 36 20 14 24C22 26 22 42 4 40Z', // oak
    'M0 58L-3 44C-26 26-24-24 0-56C24-24 26 26 3 44Z'];                                                                                                   // beech
  paths.forEach((d, i) => { g.save(); g.translate(i * 128 + 64, 64); const p = new Path2D(d), l = g.createLinearGradient(-40, -50, 40, 50); l.addColorStop(0, 'rgb(255,255,0)'); l.addColorStop(1, 'rgb(150,255,0)'); g.fillStyle = l; g.fill(p); g.clip(p);
    g.strokeStyle = 'rgb(105,255,0)'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 56); g.lineTo(0, -50); for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { g.moveTo(0, 34 - k * 20); g.lineTo(s * 40, 12 - k * 22); } g.stroke(); g.restore(); });
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return [t, paths];
}
// tiling carpet of fallen leaves, 4 m. rgb: linear hue ingredients (h, tone), a: rank, so a threshold thins the layer leaf by leaf
function carpetTex(paths, rnd) {
  const S = 1024, [c, g] = canvas(S, S), P = paths.map((d) => new Path2D(d)); g.fillStyle = 'rgb(240,60,0)'; g.fillRect(0, 0, S, S);
  const n = 2300; for (let i = 0; i < n; i++) { const k = i / n, h = Math.min(255, Math.pow(rnd(), .85) * 262) | 0, l = (90 + 60 * k + rnd() * 100) | 0, x = rnd() * S, y = rnd() * S, s = .20 + rnd() * .16, a = rnd() * 6.283, sq = .55 + .45 * rnd(), p = P[rnd() * 4 | 0];
    for (const ox of x < 40 ? [0, S] : x > S - 40 ? [0, -S] : [0]) for (const oy of y < 40 ? [0, S] : y > S - 40 ? [0, -S] : [0]) { g.setTransform(1, 0, 0, 1, x + ox, y + oy); g.rotate(a); g.scale(s * sq, s);
      g.fillStyle = `rgba(${h},20,${k * 255 | 0},.45)`; g.translate(7, 8); g.fill(p); g.translate(-7, -8); g.fillStyle = `rgb(${h},${l},${k * 255 | 0})`; g.fill(p); g.strokeStyle = `rgb(${h},${l * .6 | 0},${k * 255 | 0})`; g.lineWidth = 4; g.beginPath(); g.moveTo(0, 50); g.lineTo(0, -44); g.stroke(); } }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
// ragged spray of pointed leaves on bent twigs. r: tone, g: coverage
function sprayTex(paths, rnd) {
  const [c, g] = canvas(256, 256), P = paths.map((d) => new Path2D(d)); g.fillStyle = 'rgb(150,0,0)'; g.fillRect(0, 0, 256, 256);
  for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283 + rnd() * .7, R = 60 + rnd() * 54, bend = (rnd() - .5) * 1.3, n = 10 + R / 11 | 0;
    for (let i = 0; i < n; i++) { const t = (i + rnd()) / n, b = a + bend * t, w = (rnd() - .5) * 46 * (1.15 - t), l = 105 + rnd() * 150 | 0, s = .17 + rnd() * .12;
      g.save(); g.translate(clamp(128 + Math.cos(b) * R * t - Math.sin(b) * w, 18, 238), clamp(128 + Math.sin(b) * R * t + Math.cos(b) * w, 18, 238)); g.rotate(b + 1.57 + (rnd() - .5) * 2); g.scale(s, s); g.fillStyle = `rgb(${l},255,0)`; g.fill(P[rnd() < .6 ? 0 : 1]); g.restore(); } }
  return new THREE.CanvasTexture(c);
}

export function createWorld(ctx) {
  const { scene, U, bus } = ctx, A = ctx.api.atmos, rnd = mulberry32(9107), G = new THREE.Group(); G.name = 'autumn'; scene.add(G);
  ctx.camera.far = 700; ctx.camera.updateProjectionMatrix();
  const [shapes, PATHS] = leafShapes(), uNo = { value: noise() }, uSh = { value: shapes }, v4 = (n, f) => ({ value: Array.from({ length: n }, f) });
  const uTrk = v4(NTRK, () => new THREE.Vector4()), uRing = v4(NRING, () => new THREE.Vector4(0, -50, 0, 999)), uBurst = v4(NBURST, () => new THREE.Vector4(0, 0, 99, 0)), uLag = { value: new THREE.Vector4() }, uHeal = { value: 1 }, uBar = v4(NBAR, () => new THREE.Vector4()), uWind = { value: 1 }, uBeam = { value: 1 };
  const HEAD = A.ATMOS_GLSL + (/float fieldGap/.test(A.ATMOS_GLSL) ? '' : '\nfloat fieldGap(vec3 p){ return .8; }\n') + LIB;   // admin default if the light owner renames it
  const shader = (vs, fs, o = {}, u = {}) => new THREE.ShaderMaterial({ uniforms: { ...A.atmosUniforms(ctx), uNo, uTrk, uBar, uWind, ...u }, vertexShader: HEAD + LAND + vs, fragmentShader: HEAD + fs, ...o });
  const put = (g, m, o = {}, parent = G) => { const q = new THREE.Mesh(g, m); q.frustumCulled = false; q.matrixAutoUpdate = false; Object.assign(q, o); parent.add(q); return q; };
  const inst = (n, attrs, geo) => { const g = new THREE.InstancedBufferGeometry(); g.index = geo.index; for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); for (const k in attrs) g.setAttribute(k, new THREE.InstancedBufferAttribute(attrs[k], attrs[k].length / n)); g.instanceCount = n; return g; };
  const quad = new THREE.PlaneGeometry(2, 2); quad.deleteAttribute('normal');

  /* ---------- where the trees stand ---------- */
  const trees = [[-8.9, -9.2, 14, 1], [-9.6, -1.5, 12.5, 1], [-9.0, 6.4, 13.5, 1], [-12.8, 3, 15, 1], [-11.6, -17.5, 16, 1], [8.8, -8.6, 13, 1], [9.5, .2, 14.5, 1], [9.1, 8.6, 12.5, 1], [12.6, 4.6, 15.5, 1], [12.4, -17, 15, 1], [-8.4, -27, 15, 1], [9.2, -28, 16, 1]];
  for (let k = 0; k < 900 && trees.length < 92; k++) { const x = (rnd() - .5) * 96, z = lerp(-64, 62, rnd()), ax = Math.abs(x);
    if (ax < 8.4 || (z > 12 && z < 32 && ax < 15.5) || Math.abs(z - brookZ(x)) < 2.2 || (ax < 11 && z > -26 && z < -13)) continue;
    if (trees.some((t) => Math.hypot(t[0] - x, t[1] - z) < 3.4)) continue; trees.push([x, z, 12 + rnd() * 7, 0]); }
  if (BIG) { for (const t of trees) [t[0], t[1]] = spread(t[0], t[1]);      // the wood stands round the arena, with more trunks along its long sides
    for (let i = 0; i < 16; i++) trees.push([(i & 1 ? 1 : -1) * (20.5 + rnd() * 5), -45 + (i >> 1) * 7.5 + rnd() * 4, 12 + rnd() * 6, 0]);
    for (const x of [-17, -8, 9, 18]) trees.push([x, -56 - rnd() * 6, 12 + rnd() * 5, 0]); }

  // trunks beyond the far wall throw long bars across the yard: x at the line z -6.5, half width
  { let k = 0; for (const [x, z, h] of trees) { const t = (YARD.z0 - z) / -SUN[2], px = x - SUN[0] * t; if (z < YARD.z0 - 1.5 && z > YARD.z0 - 27.5 && px > YARD.x0 && px < YARD.x1 + 9 && k < NBAR) uBar.value[k++].set(x, z, .17 * h / 14 + .06, 0); } }

  /* ---------- sky: broken warm clouds ---------- */
  { const m = skyDome(ctx, /* glsl */`
  { float s_ = max(dot(d,uSunDir),0.); vec2 h_ = d.xz/(max(d.y,0.)+.20)*.55; float n_ = sin(h_.x*2.1+sin(h_.y*1.7+uTime*.01)*1.4)*.5+sin(h_.y*3.7+h_.x*1.3+uTime*.014)*.3+sin(h_.x*7.1-h_.y*5.3)*.16+sin(h_.x*13.+h_.y*11.)*.07;
    float m_ = smoothstep(-.05,.65,n_)*smoothstep(.02,.25,d.y); c = mix(c, mix(vec3(.40,.32,.34), vec3(1.25,.80,.42), clamp(.35+.5*pow(s_,2.)-.3*n_,0.,1.)), m_*.62);
    c += vec3(7.,4.6,2.2)*smoothstep(.9990,.9997,s_) + vec3(1.3,.7,.28)*pow(s_,60.)*.7; }`); if (m && !m.parent) G.add(m); }

  /* ---------- the wood beyond the wood: three rings of trunks and crowns, one draw ---------- */
  { const p = [], a = [], ix = []; [[128, 38, 2], [92, 31, 1], [64, 25, 0]].forEach(([R, h, k]) => { const b = p.length / 3, n = 96; for (let i = 0; i <= n; i++) { const t = i / n * 2 * PI - PI, x = Math.sin(t) * R, z = -Math.cos(t) * R; const zo = BIG ? z - 20 : z; p.push(x, -4, zo, x, h, zo); a.push(t, 0, k, t, 1, k); if (i < n) { const q = b + i * 2; ix.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); } } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(a, 3)); g.setIndex(ix);
    put(g, shader('attribute vec3 aK; varying vec3 vK, vP; void main(){ vK = aK; vP = position; gl_Position = projectionMatrix*viewMatrix*vec4(position,1.); }', /* glsl */`
varying vec3 vK, vP; float h1(float x){ return fract(sin(x*91.7+vK.z*17.)*4375.5); }
void main(){ float k = vK.z, R = 64.+k*32., u = vK.x*R, y = vP.y; vec3 d = normalize(vP-cameraPosition); float s = max(dot(d,uSunDir),0.), saz = atan(uSunDir.x,-uSunDir.z), da = vK.x-saz;
  vec2 q = vec2(vK.x*3.8197*(1.+k), y*.060/(1.+.3*k)); float n = texture2D(uNo,vec2(q.x,.3)).r*.6+texture2D(uNo,q).r*.4, f = texture2D(uNo,q*4.+.3).g*.6+texture2D(uNo,q*11.).g*.4, n2 = texture2D(uNo,q*2.+.6).r;
  float top = (15.+k*7.)*(.72+.75*n)*(1.-.42*exp(-da*da*14.)) - f*5., crown = smoothstep(5.+4.*n2, 9.+5.*n2, y + (f-.4)*6.);
  float c0 = floor(u/2.3), o = 9.; for (int i=-1;i<=1;i++) { float c = c0+float(i), w = .16+.30*h1(c+7.); o = min(o, abs(u - (c+.2+.6*h1(c))*2.3 - (h1(c+3.)-.5)*.05*y) - w); }
  float hole = step(.60,f*.6+n2*.55)*step(8.,y)*(1.-.3*k); bool trunk = o < 0.; if (y > top || (!trunk && (crown < .5 || hole > .5))) discard;
  vec3 c = trunk && crown < .5 ? vec3(.055,.032,.024)*(.6+f) : leafHue(clamp(.05+.85*texture2D(uNo,q*.5+.17*k).r+.35*(f-.5),0.,.9))*(.10+.55*smoothstep(.75,.15,f))*(.5+.6*n2)*(uSunCol*.17+uSkyCol*.5);
  c += leafHue(.75)*crown*pow(s,5.)*1.1*(1.-f);                                                               // crowns glow against the sun
  vec3 hz = mix(uFogCol*.85, vec3(1.35,.74,.30), pow(s,4.)); c = mix(c, hz, clamp(.30+.17*k+.35*exp(-max(y,0.)*.16),0.,.92)); gl_FragColor = vec4(c,1.); }`, { side: THREE.DoubleSide }), { renderOrder: -5 }); }

  /* ---------- ground: earth and moss, painted leaves, the brook ---------- */
  { const n = 76, g = new THREE.PlaneGeometry(1, 1, n, n), P = g.attributes.position, N = g.attributes.normal, w = (u) => { const a = Math.abs(u); return Math.sign(u) * (a * 42 + a ** 4 * 110); };
    for (let i = 0; i < P.count; i++) { const x = w(P.getX(i) * 2), z = CZ - w(P.getY(i) * 2), e = .4, nv = V(hAt(x - e, z) - hAt(x + e, z), 2 * e, hAt(x, z - e) - hAt(x, z + e)).normalize(); P.setXYZ(i, x, hAt(x, z) - (BIG && x > YARD.x0 - .6 && x < YARD.x1 + .6 && z > YARD.z0 - .6 && z < YARD.z1 + .6 ? .1 : 0), z); N.setXYZ(i, nv.x, nv.y, nv.z); }
    put(g, shader('varying vec3 vP, vN; void main(){ vP = position; vN = normal; gl_Position = projectionMatrix*viewMatrix*vec4(position,1.); }', LAND + /* glsl */`
uniform sampler2D uCar; varying vec3 vP, vN;
void main(){ vec2 p = vP.xz; float yd = yardD(p), in_ = 1.-smoothstep(-.02,.25,yd), dist = length(cameraPosition-vP), bd = brook(${BIG ? 'homeOf(p)' : 'p'}); vec3 n = normalize(vN), v = normalize(cameraPosition-vP);
  float n1 = texture2D(uNo,p*.043).r, n2 = texture2D(uNo,p*.17+.3).r, f = texture2D(uNo,p*.9).g, f2 = texture2D(uNo,p*2.7).b;
  float path = smoothstep(1.7,.5,abs(p.x-.7*sin(p.y*.31))+(n2-.5)*1.6);                                      // trodden earth, moss to both sides
  vec3 earth = mix(vec3(.070,.036,.020), vec3(.150,.082,.045), n2*.6+f*.4)*(.7+.5*f2), moss = mix(vec3(.030,.052,.009), vec3(.098,.125,.020), f*.6+f2*.4);
  vec3 al = mix(earth, moss, smoothstep(.42,.60,n1*.55+n2*.45+.16*(1.-path)-.12*path)*mix(.75,.95,in_));
  // leaves: thin on the path, deep at the wall foot, a full carpet in the wood
  float rim = smoothstep(1.5,0.,min(${BIG ? '17.-abs(p.x),p.y+46.5' : '5.-abs(p.x),p.y+6.5'})), cov = mix(.90, .34+.36*smoothstep(.40,.66,n1*.5+n2*.5)+.36*rim-.16*path, in_); cov *= smoothstep(-.1,.7,bd);
  cov = mix(cov, .05+.50*drift(p), in_); vec4 l1 = texture2D(uCar,p*mix(.25,.125,step(.5,in_))), l2 = texture2D(uCar,mat2(.6,-.8,.8,.6)*p*.21+.37); float k1 = smoothstep(-.02,.03,l1.b-(1.-cov)), k2 = smoothstep(-.02,.03,l2.b-(1.-cov*.8));
  float far = smoothstep(16.,60.,dist); vec3 c1 = leafHue(mix(l1.r,.12+.75*n1,.35+.3*far))*(.18+1.05*l1.g), c2 = leafHue(mix(l2.r,.1+.8*n2,.4))*(.18+1.05*l2.g);
  al = mix(al, al*.62+vec3(.010,.006,.003), in_); al = mix(al, c2, k2*(1.-in_)); al = mix(al, c1, k1); al = pow(al, vec3(1.12))*mix(.78,.74,in_);
  al *= mix(1.,.5,smoothstep(.8,.45,yd)*step(.02,yd)); for (int i=0;i<${NTRK};i++) if (uTrk[i].z > 0.) al *= mix(.10,1.,smoothstep(uTrk[i].z*.95,uTrk[i].z+.55,length(p-uTrk[i].xy)));
  float dp = mix(dapple(vP), 1., .55*in_); vec3 sun = sunAt(vP), L = sun*shade(vP)*dp*uSunCol*max(dot(n,uSunDir),0.) + glowAt(vP,n), sc = uSunCol/uSunCol.g; float lo = min(L.r/sc.r,min(L.g/sc.g,L.b/sc.b));
  vec3 c = al*(L + mix(uGndCol,uSkyCol,n.y*.5+.5)*mix(.62,.85,in_)) + max(L-lo*sc,0.)*.10*in_;                // glass pictures stay colourful on brown
  if (bd < .25) { vec2 fl = p*vec2(.35,.9)+vec2(uTime*.10,.04*uTime); float a = texture2D(uNo,fl).r, b = texture2D(uNo,fl*2.3+.4).r; vec3 wn = normalize(vec3((a-.5)*.28,1.,(b-.5)*.34)), r = reflect(-v,wn); float fr = .06+.94*pow(1.-max(dot(wn,v),0.),4.);
    vec3 w = vec3(.030,.030,.018)*(uSkyCol+uSunCol*.12*dp) + mix(vec3(.42,.20,.07),skyCol(r),.45)*fr*1.1 + uSunCol*pow(max(dot(r,uSunDir),0.),60.)*.55*dp;
    vec4 lf = texture2D(uCar,p*.27+vec2(uTime*.022,0.)); float fk = smoothstep(.83,.86,lf.b); w = mix(w, leafHue(lf.r)*(.2+lf.g)*(uSkyCol+uSunCol*.3*dp), fk); w += vec3(.30,.27,.22)*smoothstep(.62,.78,a*.5+b*.5+.25*smoothstep(-.35,.1,bd))*.25;
    c = mix(w, c*.45, smoothstep(-.10,.12,bd)); }
  gl_FragColor = vec4(wFog(c, vP, cameraPosition), 1.); }`, {}, { uCar: { value: carpetTex(PATHS, rnd) } }), { renderOrder: 1 }).name = 'ground'; }

  /* ---------- loose leaves: each has a home spot; the arrow's wake and every break throw it up and it sails back ---------- */
  let leafG, fallG;
  { const n = 12500, a = new Float32Array(n * 4); let i = 0; while (i < n) { const yard = i % 21 < (BIG ? 15 : 11), x = yard ? (rnd() - .5) * 9.9 : (rnd() - .5) * 34, z = yard ? lerp(-6.4, 15.4, rnd()) : lerp(-22, 21, rnd());
      if (!yard && Math.abs(x) < 5.7 && z > -7.1 && z < 15.7) continue; if (Math.abs(z - brookZ(x)) < 1.3) continue; if (yard && rnd() > .30 + .5 * noise2(x * .8 + 30, z * .8 + 30, 5) + .5 * Math.max(0, 1 - Math.min(5 - Math.abs(x), z + 6.5) / 1.3)) continue; a.set([...spread(x, z), rnd(), rnd()], i++ * 4); }
    leafG = inst(n, { aR: a }, quad);
    put(leafG, shader(/* glsl */`attribute vec4 aR; uniform vec4 uArrow, uLag, uBurst[${NBURST}]; varying vec2 vU; varying vec3 vC; varying vec3 vT;
void main(){ vec2 p = aR.xy; float r = aR.z, r2 = aR.w, in_ = step(yardD(p),.001), y0 = hAt(p)+.012+.03*r2${BIG ? '+.02*in_' : ''}, lift = 0., spin = 0.; vec2 off = vec2(0.);
  vec2 ab = uLag.xy-uArrow.xz; float s = clamp(dot(p-uArrow.xz,ab)/max(dot(ab,ab),1e-4),0.,1.); vec2 d = p-uArrow.xz-ab*s; float l = length(d), k = exp(-l*l*1.5)*uArrow.w*smoothstep(0.,.12,s+.05)*(1.-s*s);
  lift += k*(.18+.85*r); off += (d/max(l,.15)*.55 + normalize(ab+1e-4)*.7)*k*(.4+r2); spin += k*(5.+7.*r2);
  for (int i=0;i<${NBURST};i++) { vec4 b = uBurst[i]; if (b.z > 4.) continue; vec2 h = p-b.xy; float q = length(h), t = (b.z-q/7.)/(1.1+.9*r); if (t <= 0. || t >= 1.) continue; float m = b.w*exp(-q*.42), up = 4.*t*(1.-t)*(1.-.35*t); lift += m*up*(.35+1.0*r2); off += (h/max(q,.2)*.8+vec2(-h.y,h.x)/max(q,.2)*.9*(r-.4))*m*up; spin += m*(1.-t)*t*(14.+16.*r); }
  lift = min(lift,1.35); float g = gustAt(p,uTime)*uWind, sl = smoothstep(.55,1.1,g)*step(.55,r); off += vec2(.10,.04)*sl; lift += .05*sl*r2; spin += sl*.8;
  float a = r*40.+spin*.4, tl = .10+.35*r2+spin, S = mix(.075+.0625*r2, .115+.075*r2, in_); if (in_ > .5 && fract(r*5.7+r2*9.1) > ${BIG ? '.10+.80' : '.04+.50'}*drift(p)) S = 0.;${BIG ? ' S *= 1.+.3*in_;' : ''} vec3 nn = normalize(vec3(sin(tl)*cos(r*17.),max(.05,cos(tl))+.02,sin(tl)*sin(r*17.))), x = normalize(cross(nn,vec3(cos(a),.01,sin(a)))), y = cross(nn,x);
  vec3 c = vec3(p.x+off.x,y0+lift,p.y+off.y); if (in_ > .5) c.x = clamp(c.x,${BIG ? '-16.95,16.95' : '-4.95,4.95'}); for (int i=0;i<${NTRK};i++) if (uTrk[i].z > 0. && length(p-uTrk[i].xy) < uTrk[i].z+.02) S = 0.;
  vec3 q = c + (x*position.x + y*position.y)*S + vec3(0.,1.,0.)*position.x*position.x*S*.30; vU = vec2((position.x*.5+.5+floor(r2*3.99))*.25, position.y*.5+.5);
  vec3 al = leafHue(fract(r*7.3+r2*3.1)*.93)*mix(1.,.80,in_), sun = sunAt(c)*shade(c)*mix(dapple(c),1.,.55*in_)*uSunCol; float nl = max(dot(nn,uSunDir),0.); vec3 vv = normalize(q-cameraPosition);
  vC = al*(sun*(.10+.62*nl) + mix(uGndCol,uSkyCol,.8) + glowAt(c,vec3(0.,1.,0.))); vT = al*sun*(.10+.8*pow(max(dot(vv,uSunDir),0.),2.))*min(1.,.25+lift*3.); vC = wFog(vC,q,cameraPosition); gl_Position = projectionMatrix*viewMatrix*vec4(q,1.); }`,
      'uniform sampler2D uSh; varying vec2 vU; varying vec3 vC, vT; void main(){ vec2 t = texture2D(uSh,vU).rg; if (t.g < .45) discard; gl_FragColor = vec4((vC+vT)*(.25+.95*t.r),1.); }', { side: THREE.DoubleSide }, { uSh, uArrow: U.uArrow, uLag, uBurst })).name = 'leaves'; }

  /* ---------- falling leaves ---------- */
  { const n = 520, a = new Float32Array(n * 4); for (let i = 0; i < a.length; i++) a[i] = rnd(); fallG = inst(n, { aR: a }, quad);
    put(fallG, shader(/* glsl */`attribute vec4 aR; varying vec2 vU; varying vec3 vC;
void main(){ float r = aR.w, H = 12., T = uTime*(.55+.5*r), y = H - mod(aR.y*H+T,H), t = uTime*(.8+.7*r)+aR.x*50.; vec3 c = vec3((aR.x-.5)*${BIG ? '62.' : '38.'}+1.1*sin(t)+.12*(H-y)*uWind, y+.18*sin(t*2.), lerpz(aR.z)+.8*cos(t*.8));
  float yin = smoothstep(${BIG ? '18.6,17.6' : '6.6,5.6'},abs(c.x))*smoothstep(${BIG ? '-48.,-46.8' : '-8.,-6.8'},c.z), S = (.075+.05*fract(r*7.))*smoothstep(0.,.4,y)*mix(1.,smoothstep(1.85,1.35,y),yin); S *= smoothstep(1.2,3.,length(cameraPosition-c)); S = max(S, S*length(cameraPosition-c)*.055);   // lens and arrow air stays clear over the yard
  float a = t*1.3, b = sin(t)*1.1; vec3 x = vec3(cos(a),sin(b)*.5,sin(a)), y_ = normalize(cross(x,vec3(sin(b),1.,cos(b)))); vec3 q = c+(x*position.x+y_*position.y)*S; vU = vec2((position.x*.5+.5+floor(aR.y*3.99))*.25,position.y*.5+.5);
  vec3 vv = normalize(c-cameraPosition), al = leafHue(.12+.78*fract(r*13.)); vC = wFog(al*(uSunCol*fieldGap(c)*(.24+.9*pow(max(dot(vv,uSunDir),0.),3.))+uSkyCol*.8),c,cameraPosition); gl_Position = projectionMatrix*viewMatrix*vec4(q,1.); }`.replace('void main', `float lerpz(float k){ return ${BIG ? '-56.+k*76.' : '-26.+k*46.'}; }\nvoid main`),
      'uniform sampler2D uSh; varying vec2 vU; varying vec3 vC; void main(){ vec2 t = texture2D(uSh,vU).rg; if (t.g < .4) discard; gl_FragColor = vec4(vC*(.3+.9*t.r),1.); }', { side: THREE.DoubleSide }, { uSh })).name = 'falling'; }

  /* ---------- lit materials: mossy stone, bark ---------- */
  const lit = (kind, inst_) => { const m = new THREE.MeshStandardMaterial({ roughness: .94, vertexColors: !inst_ || kind === 'stump' });
    m.onBeforeCompile = (s) => { Object.assign(s.uniforms, { uNo, uRing, uHeal }); if (kind === 'stump') s.vertexShader = 'varying vec3 vL;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvL = position;');
      s.fragmentShader = `uniform sampler2D uNo; uniform vec4 uRing[${NRING}]; uniform float uHeal;\n${kind === 'stump' ? 'varying vec3 vL;\n' : ''}` + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n{' + (kind === 'stone' ? /* glsl */`
    vec3 fn = normalize(cross(dFdx(atmP),dFdy(atmP))); vec2 q = abs(fn.y)>.6 ? atmP.xz : (abs(fn.x)>abs(fn.z) ? atmP.zy : atmP.xy); float n = texture2D(uNo,q*.55).r, f = texture2D(uNo,q*2.1).g, h = texture2D(uNo,q*.13+.2).r; diffuseColor.rgb *= .06+.50*f+.26*n;
    float ms = smoothstep(.36,.56, fn.y*.30+n*.55+h*.34+.2*smoothstep(.5,.0,atmP.y)); diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.040,.066,.010),vec3(.140,.165,.026),f), ms*.93); diffuseColor.rgb *= mix(.4,1.,smoothstep(-.05,.35,atmP.y));` : kind === 'bark' ? /* glsl */`
    float f = texture2D(uNo,vec2((atmP.x+atmP.z)*1.1,atmP.y*.28)).g, n = texture2D(uNo,atmP.xy*.31+atmP.z*.2).r; bool pale = vColor.r > .34; diffuseColor.rgb *= pale ? 1.-.85*smoothstep(.60,.70,texture2D(uNo,vec2((atmP.x+atmP.z)*.35,atmP.y*1.1)).r) : .16+1.0*f;
    diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.035,.060,.008),vec3(.12,.15,.022),f), .85*smoothstep(.50,.72,n+.30*exp(-max(atmP.y,0.)*.7)-.06)*(pale?.4:1.));` : /* glsl */`
    float r = length(vL.xz), an = atan(vL.z,vL.x), up = step(${(WALL_H - .012).toFixed(3)},vL.y)*step(r,.985), wood = step(vColor.b,.5)*step(.35,vColor.r);
    float w = texture2D(uNo,vL.xz*.13+.5).r, rr = r*(1.+.16*(w-.5)) + .05*sin(an*3.+1.); float ring = .5+.5*sin(rr*27.+1.5*sin(rr*7.));
    ring = smoothstep(.12,.62,ring); vec3 top = mix(vec3(.34,.17,.07),vec3(1.,.76,.46),ring)*(.85+.25*texture2D(uNo,vL.xz*.5).g); top *= 1.-.75*smoothstep(.02,.0,abs(sin(an*2.5+.6))*r*.5-.004)*smoothstep(.15,.5,r); top = mix(top,vec3(.035,.016,.008),smoothstep(.87,.92,r));
    float ba = an*3.8197, b = texture2D(uNo,vec2(ba*.25,vL.y*.22)).g, b2 = texture2D(uNo,vec2(ba*.5,vL.y*.7)).r; vec3 bark = diffuseColor.rgb*(.04+1.15*b)*(.4+.7*b2); bark = mix(bark, mix(vec3(.035,.062,.008),vec3(.135,.17,.024),b), .9*smoothstep(.50,.66,b2*.6+.34*exp(-vL.y*1.6)+.18*sin(an+1.)));
    diffuseColor.rgb = wood > .5 ? diffuseColor.rgb : mix(bark, top, up); diffuseColor.rgb *= mix(.45,1.,smoothstep(0.,.3,vL.y));`) + '}').replace('#include <emissivemap_fragment>', /* glsl */`#include <emissivemap_fragment>
  totalEmissiveRadiance += diffuseColor.rgb*vec3(.62,.25,.08)*(.35+.65*fieldGap(atmP));${kind === 'stump' ? ` totalEmissiveRadiance += diffuseColor.rgb*vec3(.42,.32,.20)*step(${(WALL_H - .012).toFixed(3)},vL.y);   // the cut always reads, also in shade` : ''}                          // red light off the leaves
  { float e = 0.; for (int i = 0; i < ${NRING}; i++) { vec4 r = uRing[i]; if (r.w > 900.) continue; float d = length(atmP-r.xyz), w = r.w, v = texture2D(uNo,(atmP.xz+atmP.y)*.9).g;
      e += 1.7*exp(-pow((d-w*3.2)*7.,2.))*exp(-w*2.6) + smoothstep(.20,.06,v)*exp(-d*3.2)*(.4+3.2*exp(-w*2.))*uHeal;
      ${kind === 'stump' ? `float band = exp(-pow((atmP.y-${AH.toFixed(2)})*13.,2.)) + smoothstep(.80,.97,length(vL.xz))*smoothstep(1.06,1.0,length(vL.xz))*step(${(WALL_H - .03).toFixed(2)},vL.y); e += band*exp(-d*2.1)*(.5+4.5*exp(-w*1.7))*uHeal;` : ''} }
    totalEmissiveRadiance += vec3(${TEAL})*e; }`).replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularColorBlended *= .2; material.specularF90 = .15;').replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.rgb = mix(gl_FragColor.rgb, applyFog(gl_FragColor.rgb, atmP, cameraPosition), mix(.80,.28,smoothstep(5.,16.,cameraPosition.y)));'); };
    m.customProgramCacheKey = () => 'autumn-' + kind; return A.atmos(m, { fog: false }); };
  const stoneMat = lit('stone', true), barkMat = lit('bark'), unit = new THREE.BoxGeometry(1, 1, 1), BARK = 0x55351f, BIRCH = 0xd8cdbb, CUT = 0x9a6a3c;

  /* ---------- walls: two or three rows of mossy stone, fallen logs on top ---------- */
  const stones = [], core = new Kit(), logs = new Kit();
  const run = (len, at, H, seed) => { const rr = mulberry32(seed); for (let y = 0; y < H;) { const ch = .20 + rr() * .13; for (let s = -rr() * .3; s < len;) { const l = .36 + rr() * .55, a = Math.max(0, s), b = Math.min(len, s + l); s += l; if (b - a < .12) continue; const [x, z, yaw] = at((a + b) / 2); stones.push([x, y + ch / 2 + (rr() - .5) * .03, z, b - a - .02, ch * 1.05, .50 + rr() * .10, (rr() - .5) * .12, yaw + (rr() - .5) * .10, (rr() - .5) * .16, rr()]); } y += ch; } };
  const log = (K, a, b, r0, r1, col = BARK, seg = 10) => { const pts = Array.from({ length: 6 }, (_, i) => a.clone().lerp(b, i / 5).add(V(0, (i % 5 ? 1 : 0) * .035 * Math.sin(i * 2.4 + a.z), 0))); K.tube(pts, r0, r1, col, seg);
    const d = b.clone().sub(a).normalize(); for (const [p, r, s] of [[a, r0, -1], [b, r1, 1]]) K.add(new THREE.CircleGeometry(r * .985, seg), new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), d.clone().multiplyScalar(s)), V(1, 1, 1)), CUT); };
  if (!BIG) {   // Big: arena.js builds walls and rail
  run(22.5, (s) => [-5.29, YARD.z0 - .5 + s, PI / 2], .88, 1); run(22.5, (s) => [5.29, YARD.z0 - .5 + s, PI / 2], .88, 2); run(10, (s) => [-5 + s, -6.79, 0], .88, 3);
  for (const x of [-5.3, 5.3]) core.add(unit, M4(x, .5, 4.3, .34, 1.0, 22.3), 0); core.add(unit, M4(0, .5, -6.8, 10.6, 1.0, .34), 0);
  for (const sx of [-1, 1]) { let z = 15.45; const rr = mulberry32(sx + 40); while (z > -6.6) { const l = Math.min(z + 6.9, 3.6 + rr() * 2.4), r = .17 + rr() * .04; log(logs, V(sx * (5.34 + rr() * .05), 1.03 + rr() * .03, z), V(sx * (5.34 + rr() * .05), 1.03, z - l + .10), r, r * .84); if (rr() < .8) { const q = z - l * (.3 + .4 * rr()); logs.tube([V(sx * 5.4, 1.1, q), V(sx * 5.62, 1.28, q + .1), V(sx * 5.8, 1.33, q + .28)], .06, .035, BARK, 6); } z -= l; } }
  log(logs, V(-5.1, 1.03, -6.84), V(-.6, 1.04, -6.84), .19, .16); log(logs, V(-.45, 1.03, -6.84), V(5.1, 1.05, -6.84), .17, .20);
  }
  const to = (K, x, z) => { K.move = shift(x, z); };   // Big: each whole thing moves out by its own anchor
  // one great fallen trunk in the wood, cut rounds by the wall
  to(logs, -8.9, 10.7); log(logs, V(-7.2, .32, 12.6), V(-10.6, .5, 8.8), .36, .27, BARK, 12); to(logs, 7.6, -1.6); log(logs, V(6.9, .28, -4.4), V(8.4, .34, 1.1), .32, .24, BARK, 12); to(logs, 9.7, -12.6); log(logs, V(13, .4, -11), V(6.5, .55, -14.2), .42, .3, BARK, 12);
  for (const [x, z, r, h] of [[-6.6, 1.6, .30, .5], [6.8, 5.2, .34, .42], [6.5, 11.4, .26, .55], [-6.7, -3.9, .36, .46], [-7.3, -8.2, .4, .5]]) { to(logs, x, z); log(logs, V(x, -.1, z), V(x + .02, h, z), r * 1.12, r, BARK, 12); }
  // footbridge over the brook
  { const zc = brookZ(0), w = 1.0; to(logs, 0, zc); for (let i = 0; i < 13; i++) { const t = i / 12, z = zc + (t - .5) * 4.4, y = .16 + .34 * Math.sin(t * PI); logs.add(unit, M4((rnd() - .5) * .06, y, z, w * 1.75, .07, .31, 0, (rnd() - .5) * .05, 0), 0xb58a58, .35, rnd); }
    for (const s of [-1, 1]) { const arc = (o, k = 1) => Array.from({ length: 9 }, (_, i) => V(s * w * .92, .10 + o + .34 * Math.sin(i / 8 * PI), zc + (i / 8 - .5) * 4.5 * k)); logs.tube(arc(-.02), .08, .08, BARK, 6); logs.tube(arc(.78), .045, .045, 0x8a623e, 6); for (const t of [.06, .35, .65, .94]) { const y = .34 * Math.sin(t * PI); logs.tube([V(s * w * .92, y - .15, zc + (t - .5) * 4.5), V(s * w * .92, y + .98, zc + (t - .5) * 4.5)], .055, .05, 0x7a5434, 6); } } }
  for (let i = 0; i < 90; i++) { const x = (rnd() - .5) * 44, s = rnd() < .5 ? -1 : 1, k = .25 + rnd() * .55; if (Math.abs(x) < 1.4) continue; const [wx, wz] = spread(x, brookZ(x) + s * (1.05 + rnd() * .5)); stones.push([wx, hAt(wx, wz) + .04, wz, k, k * .6, k * .8, rnd() * .3, rnd() * 3, rnd() * .3, rnd()]); }
  for (let i = 0; i < 36; i++) { const s = rnd() < .5 ? -1 : 1, x = s * (6.1 + rnd() * 5), z = lerp(-9, 13, rnd()), k = .22 + rnd() * .5, [wx, wz] = spread(x, z); stones.push([wx, .06, wz, k, k * .65, k * .8, 0, rnd() * 3, 0, rnd()]); }
  const cols = [0x857866, 0x6d655b, 0x948268, 0x625d54, 0x7e6a54].map((c) => new THREE.Color(c)), tint = new THREE.Color();
  const stoneM = [];
  for (let k = 0; k < 2; k++) { const g = stoneGeo(k + 1), ix = [...g.index.array]; ix.splice(72, 24); g.setIndex(ix); g.clearGroups(); const part = stones.filter((_, i) => (i & 1) === k), m = new THREE.InstancedMesh(g, stoneMat, part.length); m.frustumCulled = false; m.receiveShadow = true; m.matrixAutoUpdate = false; G.add(m); stoneM.push(m); m.userData.all = part.length;
    part.forEach((s, j) => { m.setMatrixAt(j, M4(...s.slice(0, 9))); m.setColorAt(j, tint.copy(cols[s[9] * 5 | 0]).multiplyScalar(.6 + .4 * ((s[9] * 37) % 1))); }); }
  if (!BIG) put(core.geo(), new THREE.MeshBasicMaterial({ color: 0x0b0906 }), { castShadow: true });

  /* ---------- mushrooms ---------- */
  const cap = new THREE.SphereGeometry(1, 9, 4, 0, 2 * PI, 0, PI / 2), stem = new THREE.CylinderGeometry(.7, 1, 1, 6, 1, true);
  const shroom = (K, x, y, z, r, col, yk = 1, xk = 1) => { K.add(stem, M4(x, y + r * .8 * yk, z, r * .32 * xk, r * 1.6 * yk, r * .32 * xk), 0xe8d8c4); K.add(cap, M4(x, y + r * 1.45 * yk, z, r * xk, r * .75 * yk, r * xk, .1, 0, .12), col); };
  for (let i = 0; i < 46; i++) { const s = rnd() < .5 ? -1 : 1, x = s * (5.75 + rnd() * 1.6), z = lerp(-8, 14.5, rnd()); to(logs, x, z); for (let j = 0; j < 2; j++) shroom(logs, x + (rnd() - .5) * .3, 0, z + (rnd() - .5) * .3, .05 + rnd() * .07, rnd() < .6 ? 0xd23a1c : 0xe0a868); }
  put(logs.geo(), barkMat, { castShadow: true, receiveShadow: true }).name = 'logs';

  /* ---------- blockers: cut trunks, unit radius, real height ---------- */
  const blk = new THREE.Group(); G.add(blk); let trunks;
  { const K = new Kit(), seg = 30, rows = [0, .10, .24, .45, .75, 1.05, WALL_H - .05, WALL_H], g = new THREE.CylinderGeometry(1, 1, 1, seg, rows.length - 1, true), P = g.attributes.position;
    const rad = (a, y) => 1 + .035 * Math.sin(a * 9 + 1) + .02 * Math.sin(a * 14 + y * 2) + Math.exp(-y * 6) * (.24 + .22 * Math.cos(a * 5 + .4));
    for (let j = 0; j < rows.length; j++) for (let i = 0; i <= seg; i++) { const a = i / seg * 2 * PI, y = rows[rows.length - 1 - j], r = rad(a, y) * (j === 0 ? .97 : 1); P.setXYZ(j * (seg + 1) + i, Math.cos(a) * r, y, -Math.sin(a) * r); }
    g.computeVertexNormals(); if (g.attributes.normal.getX(3 * (seg + 1)) < 0) { const q = [...g.index.array]; for (let i = 0; i < q.length; i += 3) [q[i], q[i + 1]] = [q[i + 1], q[i]]; g.setIndex(q); g.computeVertexNormals(); }
    K.add(g, M4(0, 0, 0), BARK); K.add(new THREE.CircleGeometry(.975, seg), M4(0, WALL_H, 0, 1, 1, 1, -PI / 2, 0, 0), BARK);
    for (let i = 0; i < 5; i++) { const a = -(i / 5 * 2 * PI - .08), c = Math.cos(a), s = Math.sin(a); K.tube([V(c * 1.05, .13, s * 1.05), V(c * 1.4, .06, s * 1.4), V(c * 1.75 + .1, -.03, s * 1.75)], .18, .07, BARK, 6); }
    const u = 1 / .38; for (const [a, y, r, c] of [[.9, .50, .085, 0xe08a3a], [1.25, .62, .07, 0xe8a552], [.65, .70, .06, 0xe08a3a], [3.7, .34, .09, 0xd8482a], [4.0, .46, .07, 0xd8482a]]) K.add(cap, M4(Math.cos(a) * 1.02, y, Math.sin(a) * 1.02, r * u, r * .55, r * u), c);
    for (const [a, r] of [[2.2, .07], [2.45, .05], [5.4, .08]]) { const x = Math.cos(a) * 1.55, z = Math.sin(a) * 1.55; shroom(K, x, 0, z, r, 0xd23a1c, 1, u); }
    trunks = new THREE.InstancedMesh(K.geo(), lit('stump', true), NTRK); trunks.frustumCulled = false; trunks.castShadow = trunks.receiveShadow = true; trunks.count = 0; blk.add(trunks); trunks.layers.enable(1); }
  function buildBlocks() { if (BIG) return;   // no trunks on Big: the hall walls are arena.js's
    const l = (ctx.stage?.blocks || []).slice(0, NTRK); trunks.count = l.length;
    l.forEach((b, i) => { const rd = b.kind === 'round', cx = rd ? b.cx : b.x + b.w / 2, cz = rd ? b.cz : b.z + b.h / 2, rx = rd ? b.r : b.w / 2, rz = rd ? b.r : b.h / 2; trunks.setMatrixAt(i, M4(cx, 0, cz, rx, 1, rz, 0, rd ? i * 2.1 + cx : 0, 0)); uTrk.value[i].set(cx, cz, Math.max(rx, rz), 0); });
    for (let i = l.length; i < NTRK; i++) uTrk.value[i].z = 0; trunks.instanceMatrix.needsUpdate = true; }
  buildBlocks();

  /* ---------- trees ---------- */
  const sets = [0, 1].map(() => ({ wood: new Kit(), leaves: [] }));
  const keep = (x, y, z) => Math.abs(x) > (BIG ? 18 : 6.5) && !(z > 12 && z < 32 && Math.abs(x) < 13 && y > 5);           // yard air and lens ray
  const card = (o, x, y, z, s, n, h) => { if (keep(x, y, z)) o.leaves.push([x, y, z, s, n.x, n.y, n.z, rnd(), clamp(h + (rnd() - .5) * .22, 0, .92)]); };
  const lobe = (o, c, r, m, size, C, R, h) => { const n = V(), q = V(); for (let i = 0; i < m; i++) { const u = rnd() * 1.7 - .7, a = rnd() * 6.283, e = Math.sqrt(Math.max(0, 1 - u * u)); n.set(e * Math.cos(a), u, e * Math.sin(a)); const k = r * (.62 + .6 * noise2(a * 1.6 + c.x + 90, u * 2.3 + c.z + 90, 8) + (i % 6 ? 0 : .25 * rnd())), x = c.x + n.x * k * 1.15, y = c.y + n.y * k * .68 - e * e * .15 * r, z = c.z + n.z * k * 1.15;
      q.set(x, y, z).sub(C); const deep = clamp(q.length() / R, 0, 1); q.normalize(); n.multiplyScalar(.75).addScaledVector(q, .55); n.y += .15; n.normalize().multiplyScalar(clamp(.30 + .30 * (u + .7) + .42 * deep * deep, .28, 1)); card(o, x, y, z, size * (.6 + .75 * rnd()), n, h); } };
  trees.forEach(([x, z, H, near], i) => { const o = sets[z > 13 ? 1 : 0], y = hAt(x, z), birch = i % 5 === 2, col = birch ? BIRCH : BARK, s = H / 14, sx = Math.sign(x), lean = sx * rnd() * .8 * s, d = Math.hypot(x, z - 15), r0 = (birch ? .24 : .38) * s * (near ? 1.05 : 1), top = V(x + lean, y + H * .93, z + (rnd() - .5) * .8), hue = birch ? .80 : [.10, .34, .58, .24, .72, .46][i % 6];
    const at = (k) => V(x, y, z).lerp(top, k); o.wood.tube([V(x, y - .4, z), V(x, y + .5, z), at(.3).add(V(.1 * sx, 0, .08)), at(.6), top], r0 * 1.15, r0 * .16, col, near ? 10 : 5);
    if (near) for (let k = 0; k < 5; k++) { const a = k / 5 * 6.28 + i; o.wood.tube([V(x + Math.cos(a) * 1.05, y - .14, z + Math.sin(a) * 1.05), V(x + Math.cos(a) * .5, y + .14, z + Math.sin(a) * .5), V(x, y + .85, z)], .08, r0 * .55, col, 6); }
    const C = at(.72), nl = near ? 9 : 5, Rc = 3.3 * s; for (let k = 0; k < nl; k++) { const f = k / (nl - 1), a = k * 2.4 + i, rr = (birch ? .75 : 1) * Rc * Math.sin(lerp(.55, 2.75, f)) * (.45 + .35 * rnd()), b = at(lerp(.46, .97, f)), c = V(b.x + Math.cos(a) * rr + sx * .3, b.y + (rnd() - .5) * .8, b.z + Math.sin(a) * rr), r = (1.35 + rnd() * .7) * s * (near ? 1 : 1.3) * (birch ? .85 : 1);
      if (keep(c.x, c.y, c.z)) { o.wood.tube(near ? [at(lerp(.32, .85, f)), at(lerp(.40, .92, f)).lerp(c, .55), c] : [at(lerp(.34, .85, f)), c], .10 * s, .025, col, near ? 5 : 3); lobe(o, c, r, near ? 70 : d < 45 ? 30 : 20, (near ? .46 : d < 45 ? .80 : 1.05) * s, C, Rc * 1.35, hue); } } });
  // ferns and low scrub outside the walls
  for (let i = 0; i < 46; i++) { const s = rnd() < .5 ? -1 : 1, x = s * (7 + rnd() * 4.5), z = lerp(-10, 14, rnd()), r = .35 + rnd() * .5, [wx, wz] = spread(x, z), c = V(wx, .15 + r * .4, wz); lobe(sets[0], c, r, 22, .24 + .1 * rnd(), c, r * 1.2, rnd() < .5 ? .84 : .5); }
  { const mat = shader(/* glsl */`attribute vec4 aP, aN; attribute float aH; varying vec2 vU; varying vec3 vC, vT; varying float vA;
void main(){ vU = uv; vec3 c = aP.xyz, v = normalize(cameraPosition-c), n = normalize(aN.xyz), f = normalize(v+n*.55), x = normalize(cross(vec3(0.,1.,.02),f)), y = cross(f,x); float ao = length(aN.xyz), a = aN.w*6.28, g = gustAt(c.xz,uTime)*uWind, up = smoothstep(1.,11.,c.y);
  a += (.05+.16*g)*sin(uTime*(2.1+1.6*aN.w)+aN.w*30.); float bob = sin(uTime*1.1+c.x*.7+c.z*.5)+.5*sin(uTime*1.9+c.y*1.3+c.x); vec3 q = c+vec3(.94,-.1,.34)*up*(.26*g+.045*bob)+x*.03*sin(uTime*3.1+aN.w*40.)*(.4+g);
  vec2 r = mat2(cos(a),sin(a),-sin(a),cos(a))*position.xy*aP.w; q += x*r.x+y*r.y; float nl = dot(n,uSunDir), fw = pow(max(dot(-v,uSunDir),0.),3.); vec3 sun = uSunCol*(.35+.65*fieldGap(c)), al = leafHue(aH)*.62;
  vC = al*(sun*max(nl*.75+.25,0.)*.75*ao+mix(uGndCol*.7,uSkyCol,n.y*.5+.5)*ao*.95+glowAt(c,n)); vT = al*vec3(1.5,1.35,1.)*sun*(.16+.85*fw)*smoothstep(-.7,.6,nl+n.y*.4)*ao*ao; float D = length(cameraPosition-c); vC = wFog(vC,c,cameraPosition); vA = mix(.5,.24,smoothstep(15.,70.,D)); gl_Position = projectionMatrix*viewMatrix*vec4(q,1.); }`,
      'uniform sampler2D uLf; varying vec2 vU; varying vec3 vC, vT; varying float vA; void main(){ vec2 t = texture2D(uLf,vU).rg; if (t.g < vA) discard; gl_FragColor = vec4((vC+vT*t.r)*(.40+.80*t.r),1.); }', { side: THREE.DoubleSide }, { uLf: { value: sprayTex(PATHS, rnd) } });
    for (const o of sets) { const l = o.leaves, n = l.length; for (let i = n - 1; i > 0; i--) { const j = rnd() * (i + 1) | 0; [l[i], l[j]] = [l[j], l[i]]; }
      const a = new Float32Array(n * 4), b = new Float32Array(n * 4), h = new Float32Array(n); l.forEach((e, i) => { a.set(e.slice(0, 4), i * 4); b.set(e.slice(4, 8), i * 4); h[i] = e[8]; });
      const wg = o.wood.geo(), g = inst(n, { aP: a, aN: b, aH: h }, quad); wg.computeBoundingSphere(); g.boundingSphere = wg.boundingSphere.clone(); g.boundingSphere.radius += 5; o.geo = g; o.max = n; put(wg, barkMat, { frustumCulled: true }); put(g, mat, { frustumCulled: true }); o.wood = o.leaves = null; } }

  /* ---------- stag and two does: neck turns round the chest, one draw ---------- */
  { const K = new Kit(), W = [], pv = [], sph = new THREE.SphereGeometry(1, 10, 7), FUR = 0x8a4f2a, PALE = 0xd9bd98, DARK = 0x3a2114;
    const deer = (x, z, yaw, s, stag, ph) => { const m = M4(x, hAt(x, z), z, s, s, s, 0, yaw, 0), b0 = K.p.length / 3, el = (px, py, pz, a, b, c, rz, col) => K.add(sph, m.clone().multiply(M4(px, py, pz, a, b, c, 0, 0, rz)), col), T = (pts, r0, r1, col, seg = 6) => K.tube(pts.map((p) => V(...p).applyMatrix4(m)), r0 * s, r1 * s, col, seg);
      el(0, 1.02, 0, .60, .27, .22, .03, FUR); el(.36, 1.04, 0, .28, .30, .21, 0, FUR); el(-.42, 1.05, 0, .28, .29, .22, 0, FUR); el(-.66, 1.1, 0, .06, .13, .07, .3, PALE); el(0, .86, 0, .45, .14, .16, 0, PALE);
      for (const [px, pz, k] of [[.40, .12, .05], [.34, -.12, -.06], [-.48, .13, -.07], [-.40, -.13, .06]]) { T([[px, .95, pz], [px + (px < 0 ? -.07 : .01), .52, pz], [px + k, .03, pz]], .085, .028, FUR); T([[px + k, .08, pz], [px + k + .03, 0, pz]], .035, .04, DARK, 5); }
      const b1 = K.p.length / 3; T([[.42, 1.10, 0], [.60, 1.32, 0], [.74, 1.60, 0]], .17, .085, FUR, 8); el(.84, 1.66, 0, .17, .095, .085, -.35, FUR); el(1.0, 1.59, 0, .085, .055, .05, -.35, DARK); for (const q of [-1, 1]) el(.70, 1.76, q * .13, .035, .10, .03, .3 * q, FUR);
      if (stag) for (const q of [-1, 1]) { T([[.74, 1.74, q * .05], [.62, 1.98, q * .24], [.66, 2.26, q * .36], [.80, 2.46, q * .30]], .030, .012, PALE, 5); T([[.65, 1.92, q * .20], [.86, 2.08, q * .24]], .022, .009, PALE, 4); T([[.63, 2.12, q * .31], [.88, 2.28, q * .36]], .020, .008, PALE, 4); T([[.65, 2.25, q * .36], [.50, 2.44, q * .44]], .018, .008, PALE, 4); }
      const e = K.p.length / 3, P = V(.42, 1.10, 0).applyMatrix4(m); for (let i = b0; i < e; i++) { const l = Math.hypot(K.p[i * 3] - P.x, K.p[i * 3 + 1] - P.y, K.p[i * 3 + 2] - P.z) / s; W.push(i < b1 ? 0 : clamp((l - .1) / .22, 0, 1), ph, yaw, s); pv.push(P.x, P.y, P.z); } };
    deer(...spread(3.6, -18.6), 2.85, 1.3, true, 0); deer(...spread(6.4, -17.4), .25, 1.08, false, 2.3); deer(...spread(-4.4, -20.5), -.3, 1.05, false, 4.1);
    const g = K.geo(); g.setAttribute('aW', new THREE.Float32BufferAttribute(W, 4)); g.setAttribute('aV', new THREE.Float32BufferAttribute(pv, 3));
    put(g, shader(/* glsl */`attribute vec3 color, aV; attribute vec4 aW; varying vec3 vC;
vec3 rot(vec3 v, vec3 k, float a){ return v*cos(a)+cross(k,v)*sin(a)+k*dot(k,v)*(1.-cos(a)); }
void main(){ vec3 sd = vec3(sin(aW.z),0.,cos(aW.z)); float t = uTime*.33+aW.y, dn = smoothstep(-.25,.25,sin(t)+.35*sin(t*2.3+1.)), a = -(1.95*dn+.05*sin(uTime*5.+aW.y)*dn)*aW.x, yw = (1.-dn)*.6*sin(uTime*.6+aW.y*3.)*aW.x;   // graze, then lift the head and look round
  vec3 p = aV+rot(rot(position-aV,sd,a),vec3(0.,1.,0.),yw), n = rot(rot(normal,sd,a),vec3(0.,1.,0.),yw); vec3 v = normalize(cameraPosition-p); float rim = pow(1.-max(dot(n,v),0.),2.)*max(dot(-v,uSunDir),0.);
  vC = color*(uSunCol*(.55*max(dot(n,uSunDir),0.)+.10)+mix(uGndCol,uSkyCol,n.y*.5+.5)*.9)+uSunCol*vec3(.5,.36,.22)*rim*.55; vC = wFog(vC,p,cameraPosition); gl_Position = projectionMatrix*viewMatrix*vec4(p,1.); }`, 'varying vec3 vC; void main(){ gl_FragColor = vec4(vC,1.); }')).name = 'deer'; }

  /* ---------- light shafts between the trunks ---------- */
  let beamG, beamM;
  { const at = [[-6.9, -9, 1.0], [7.2, -12, 1.3], [-7.6, 1.5, .9], [3.2, -17, 1.5], [7.6, -3, .8], [-3.4, -15, 1.0], [-12, -13, 1.6], [13, -9, 1.5], [-8.2, 9, .9], [.4, -26, 2.2], [15, -24, 2.4], [-16, -28, 2.6]];
    beamG = inst(at.length, { aB: new Float32Array(at.flatMap(([x, z, w]) => [...spread(x, z), w])) }, (() => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0], 3)); g.setIndex([0, 1, 2, 2, 1, 3]); return g; })());
    beamM = put(beamG, shader(/* glsl */`attribute vec3 aB; uniform float uBeam; varying vec2 vU; varying float vA, vS; varying vec3 vP;
void main(){ float hi = smoothstep(4.,16.,cameraPosition.y), ph = aB.x*1.7+aB.y; vec2 at = aB.xy+vec2(.8,.2)*sin(uTime*.08+ph); vec3 p = vec3(at.x,hAt(at)-.2,at.y)+uSunDir*position.y*30., x = normalize(cross(uSunDir,cameraPosition-p)); p += x*position.x*aB.z*(1.+.2*position.y); vU = position.xy; vP = p; vS = aB.x*.37;
  vA = uBeam*(.75+.25*sin(uTime*.35+ph))*mix(.105,.060,hi); gl_Position = projectionMatrix*viewMatrix*vec4(p,1.); }`, /* glsl */`varying vec2 vU; varying float vA, vS; varying vec3 vP;
void main(){ float e = 1.-vU.x*vU.x; e *= e; float st = texture2D(uNo,vec2(vU.x*.30+vS,vU.y*.04+uTime*.003)).r, d = texture2D(uNo,vP.xy*.08+uTime*.012).r, l = length(vP-cameraPosition); vec3 rd = (vP-cameraPosition)/l;
  float a = e*(.25+1.5*smoothstep(.38,.70,st))*(.5+.9*d)*smoothstep(-.1,1.6,vP.y)*smoothstep(1.,.25,vU.y)*vA*smoothstep(1.5,7.,l); for (int i=0;i<4;i++) a *= 1.-.85*uDiscY[i].w*(1.-smoothstep(.9,2.,length(cross(uDisc[i].xyz-cameraPosition,rd))/max(uDisc[i].w,.01)));
  gl_FragColor = vec4(uSunCol*vec3(1.,.95,.85)*a,1.); }`, { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }, { uBeam }), { renderOrder: 8 }); beamM.name = 'beams'; }

  /* ---------- low fog: thin drifting sheets, almost none over the yard ---------- */
  let fogG;
  { const p = [], ix = []; [.28, .62, 1.05].forEach((y, k) => { const b = k * 4; const X = BIG ? 58 : 46, Z = BIG ? -102 : -62; p.push(-X, y, 24, X, y, 24, -X, y, Z, X, y, Z); ix.push(b, b + 1, b + 2, b + 2, b + 1, b + 3); }); fogG = new THREE.BufferGeometry(); fogG.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); fogG.setIndex(ix);
    put(fogG, shader('varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix*viewMatrix*vec4(position,1.); }', LAND + /* glsl */`varying vec3 vP;
void main(){ vec2 p = vP.xz; float y = vP.y, yd = yardD(p), n = texture2D(uNo,p*.021+vec2(uTime*.0045,y*.7)).r, m = texture2D(uNo,p*.062+vec2(uTime*.009,-uTime*.003)+y).r, l = length(vP-cameraPosition); float a = smoothstep(.40,.78,n*.6+m*.4)*(.42-.12*y)*mix(.20,1.,smoothstep(0.,3.5,yd))*smoothstep(.6,5.,l)*smoothstep(${BIG ? '58.,42.' : '46.,30.'},abs(p.x))*smoothstep(${BIG ? '-102.,-80.' : '-62.,-40.'},p.y)*mix(1.,.38,smoothstep(5.,16.,cameraPosition.y));
  vec3 d = (vP-cameraPosition)/l; float s = max(dot(d,uSunDir),0.); a *= smoothstep(.02,.16,abs(d.y)+.05); gl_FragColor = vec4(mix(uFogCol*1.05,vec3(1.25,.75,.36),.25+.6*s*s*s)*(.7+.3*dapple(vP)),a); }`, { transparent: true, depthWrite: false, side: THREE.DoubleSide }), { renderOrder: 4 }).name = 'fog'; }

  /* ---------- rune plates, near rail (kit) ---------- */
  const runes = BIG ? {} : runePlates(ctx, { color: ARCANE, slate: 0x38322a, y: 1.12, inset: .06, tilt: .8, w: .84, h: .70 }); if (runes.mesh && !runes.mesh.parent) G.add(runes.mesh);
  if (!BIG) { const K = new Kit(), pts = []; for (let i = 0; i <= 10; i++) pts.push(V(-5.2 + i * 1.04, AH - .08 + .025 * Math.sin(i * 1.7), 15.62)); K.tube(pts, .062, .052, BARK, 8); for (const x of [-5.2, -1.75, 1.75, 5.2]) K.tube([V(x, -.1, 15.66), V(x + .03, 1.14, 15.66)], .09, .07, BARK, 8); const r = put(K.geo(), barkMat); r.name = 'near-rail'; nearRail(ctx, r); }

  /* ---------- live ---------- */
  const rings = uRing.value, bursts = uBurst.value; let rN = 0, bN = 0, healing = false, rise = 1, riseV = 1, pend = false;
  const burst = (p, a) => bursts[bN++ % NBURST].set(p.x, p.z, 0, a);
  bus.on('bounce', (e) => { if (e.kind !== 'near') rings[rN++ % NRING].set(e.pos.x, e.pos.y, e.pos.z, 0); burst(e.pos, .38); });
  bus.on('break', (e) => burst(e.pos, 1)); bus.on('shatter', (e) => { if (e?.pos) burst(e.pos, 1); });
  bus.on('stage', () => { healing = true; pend = true; riseV = -1; if (!trunks.count) { buildBlocks(); pend = false; rise = 0; riseV = 1; } });
  let tier = ctx.tier ?? 2;
  function setTier(t) { tier = t; leafG.instanceCount = LEAFN[t] ?? 10500; fallG.instanceCount = FALLN[t] ?? 420; beamG.instanceCount = BEAMS[t] ?? 11; for (const m of stoneM) m.count = m.userData.all - (t < 2 && !BIG ? 55 : 0);   // the last ones are loose rocks
    fogG.setDrawRange(0, t < 2 ? 12 : 18); for (const o of sets) o.geo.instanceCount = o.max * (CROWN[t] ?? 1) | 0; }
  setTier(tier);
  function update(dt = 0) {
    runes.update?.(dt); uWind.value = ctx.tw('wind') ?? 1; uBeam.value = ctx.tw('beams') ?? 1; beamM.visible = uBeam.value > 0;
    for (const r of rings) if (r.w < 900) r.w += dt; for (const b of bursts) if (b.z < 90) b.z += dt;
    if (healing) { uHeal.value = Math.max(0, uHeal.value - dt / (Math.max(.3, ctx.tw('regrow') ?? 2.2) * .7)); if (!uHeal.value) { for (const r of rings) r.w = 999; uHeal.value = 1; healing = false; } }
    if (riseV < 0) { rise = Math.max(0, rise - dt / .3); if (!rise) { if (pend) buildBlocks(); pend = false; riseV = 1; } } else if (rise < 1) rise = Math.min(1, rise + dt / .85);
    const up = rise < 1 && riseV > 0 ? 1 - (1 - rise) ** 3 * Math.cos(rise * 7) : rise; blk.position.y = Math.min(.03, (up - 1) * SINK); blk.visible = rise > .002;
    const a = U.uArrow.value, l = uLag.value, far = Math.hypot(a.x - l.x, a.z - l.y), k = a.w < .02 || far > 9 ? 1 : 1 - Math.exp(-dt * 2.4); l.x += (a.x - l.x) * k; l.y += (a.z - l.y) * k;   // the wake closes behind the arrow
  }
  update();
  return { group: G, update, setTier, follow() {}, runePos: runes.runePos };
}

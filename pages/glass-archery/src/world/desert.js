// Mirror desert: noon ruins in the dunes. Tiled yard half under sand, sandstone walls, turning bronze mirrors.
// Ground light is closed form (walls, turning mirrors, their thrown light): no shadow map read, so a turning mirror costs nothing.
import * as THREE from 'three';
import { BIG, YARD, AH, WALL_H, BLOCK_H, mulberry32, clamp } from '../layout.js';
import { shift } from '../spread.js';
import { PI, V, lerp, ss, CZ, HX, HZ, canvas, Kit, M4, stoneGeo } from '../field-land.js';
import { skyDome, runePlates, nearRail, weather, noise } from '../world-kit.js';

const NB = BIG ? 8 : 4, WT = .5;                                     // blocker slots, wall thickness
const STONE = 0xb98a58, STONE2 = 0xa37549, BRONZE = 0x7a4c1e, OUT = YARD.z0 - WT;

/* ---------- dunes: long gentle windward side, crisp crest, steep lee side. Same maths in JS and GLSL ---------- */
const fr = (v) => v - Math.floor(v);
const saw = (f) => { const t = f < .74 ? f / .74 : (1 - f) / .26; return t * t * (1.6 - .6 * t); };
const yd = (x, z) => Math.hypot(Math.max(Math.abs(x) - HX, 0), Math.max(Math.abs(z - CZ) - HZ, 0));
const du = (x, z) => z * .045 + x * .012 + .55 * Math.sin(x * .061 + 1) + .22 * Math.sin(x * .113 + z * .015);
function dh(x, z) {
  const d = yd(x, z), k = ss(7, 34, d), k2 = ss(30, 120, d);
  return .28 * ss(.5, 2, d) * (.5 + .5 * Math.sin(x * .9 + z * .53)) * (1 - ss(6, 12, d))
    + k * 3.7 * saw(fr(du(x, z))) * (.45 + .55 * Math.sin(x * .07 + z * .031 + .6) ** 2)
    + k2 * 11 * saw(fr(z * .0125 - x * .004 + .35 * Math.sin(x * .019 + 2) + .1)) * (.5 + .5 * Math.sin(x * .023 + 1.2) ** 2);
}
const DUNE = /* glsl */`
float yardD(vec2 p){ return length(max(abs(p - vec2(0., ${CZ.toFixed(2)})) - vec2(${HX.toFixed(1)}, ${HZ.toFixed(1)}), 0.)); }
float saw(float f){ float t = f < .74 ? f/.74 : (1.-f)/.26; return t*t*(1.6-.6*t); }
float dh(vec2 p){ float x = p.x, z = p.y, d = yardD(p), k = smoothstep(7.,34.,d), k2 = smoothstep(30.,120.,d), a = sin(x*.07+z*.031+.6), b = sin(x*.023+1.2);
  return .28*smoothstep(.5,2.,d)*(.5+.5*sin(x*.9+z*.53))*(1.-smoothstep(6.,12.,d))
    + k*3.7*saw(fract(z*.045+x*.012+.55*sin(x*.061+1.)+.22*sin(x*.113+z*.015)))*(.45+.55*a*a)
    + k2*11.*saw(fract(z*.0125-x*.004+.35*sin(x*.019+2.)+.1))*(.5+.5*b*b); }
// hot air: far things swim, more near the ground
vec3 heat(vec3 q, vec3 cam){ float d = length(q.xz-cam.xz), k = smoothstep(30.,90.,d)*d*.0011; q.x += k*sin(q.y*2.3-uTime*3.1+q.x*.4); q.y += k*.45*sin(q.x*.9+uTime*2.3); return q; }`;
// walls and blockers as turned boxes: shade, and the light a mirror throws back
const BOXES = /* glsl */`
uniform vec4 uB[${NB}], uBr[${NB}];                      // centre xz, half long, half thick | cos, sin, top, mirror (sign = way it turns)
float boxShade(vec3 p, vec2 c, vec2 h, vec2 r, float top){
  vec2 q = p.xz-c, l = uSunDir.xz; q = vec2(dot(q,r), dot(q,vec2(-r.y,r.x))); l = vec2(dot(l,r), dot(l,vec2(-r.y,r.x)));
  l += vec2(lessThan(abs(l),vec2(1e-4)))*1e-3; vec2 m = -q/l, e = h/abs(l); float a = max(max(m.x-e.x,m.y-e.y),0.), b = min(m.x+e.x,m.y+e.y);
  return b <= a ? 1. : 1.-smoothstep(top+.03,top-.06,p.y+uSunDir.y*a)*smoothstep(0.,.09,b-a); }
float yardShade(vec3 p){ float s = 1.; vec2 r = vec2(1.,0.);
  s *= boxShade(p, vec2(${(-HX - WT / 2).toFixed(2)},${CZ.toFixed(2)}), vec2(${(WT / 2).toFixed(2)},${HZ.toFixed(2)}), r, ${WALL_H.toFixed(2)});
  s *= boxShade(p, vec2(${(HX + WT / 2).toFixed(2)},${CZ.toFixed(2)}), vec2(${(WT / 2).toFixed(2)},${HZ.toFixed(2)}), r, ${WALL_H.toFixed(2)});
  s *= boxShade(p, vec2(0.,${(YARD.z0 - WT / 2).toFixed(2)}), vec2(${(HX + WT).toFixed(2)},${(WT / 2).toFixed(2)}), r, ${WALL_H.toFixed(2)});
  for (int i=0;i<${NB};i++) if (uB[i].z > 0.) s *= boxShade(p, uB[i].xy, uB[i].zw, uBr[i].xy, uBr[i].z);
  return s; }
float thrown(vec3 p){ float s = 0.;
  for (int i=0;i<${NB};i++) { if (uB[i].z <= 0. || uBr[i].w == 0.) continue; vec2 r = uBr[i].xy, n = vec2(-r.y,r.x), q = p.xz-uB[i].xy, l = vec2(dot(uSunDir.xz,r), dot(uSunDir.xz,n)); float v = dot(q,n), sg = sign(v), g = abs(v)-uB[i].w;
    if (g < 0. || l.y*sg < .02) continue; float t = g/abs(l.y), x = dot(q,r)+l.x*t, y = p.y+uSunDir.y*t, w = uB[i].z-.13, e = .03+.05*t;
    float a = smoothstep(w+e,w-e,abs(x))*smoothstep(.16-e,.16+e,y)*smoothstep(uBr[i].z-.13+e,uBr[i].z-.13-e,y);
    s += a*(.8+.28*sin(x*6.+2.*sin(y*5.+uTime*.5))*sin(y*7.-uTime*.4))*smoothstep(.02,.3,l.y*sg); }
  return s; }`;

function camelTex() {      // two steps of the walk side by side, looking right. r: tone, g: cloth
  const [c, g] = canvas(512, 256); g.lineCap = g.lineJoin = 'round';
  for (let f = 0; f < 2; f++) { g.save(); g.translate(f * 256, 0); const s = f ? 1 : -1; g.strokeStyle = g.fillStyle = '#600';
    const leg = (x, k, w) => { g.lineWidth = w; g.beginPath(); g.moveTo(x, 140); g.lineTo(x + k * 7 + 3, 188); g.lineTo(x + k * 17, 238); g.stroke(); g.beginPath(); g.ellipse(x + k * 17 + 4, 240, 8, 4, 0, 0, 7); g.fill(); };
    leg(70, s, 11); leg(142, -s, 11); g.strokeStyle = g.fillStyle = '#900'; leg(80, -s, 12); leg(152, s, 12);
    g.beginPath(); g.moveTo(56, 128); g.bezierCurveTo(58, 96, 84, 96, 92, 76); g.bezierCurveTo(104, 52, 122, 56, 130, 82); g.bezierCurveTo(140, 100, 168, 98, 172, 124); g.bezierCurveTo(168, 160, 74, 166, 56, 128); g.fill();
    g.lineWidth = 17; g.beginPath(); g.moveTo(162, 126); g.bezierCurveTo(196, 146, 196, 100, 204, 72); g.stroke(); g.lineWidth = 15; g.beginPath(); g.moveTo(204, 70); g.lineTo(224, 74); g.stroke(); g.lineWidth = 5; g.beginPath(); g.moveTo(202, 64); g.lineTo(198, 54); g.moveTo(58, 120); g.quadraticCurveTo(46, 134, 50, 156); g.stroke();
    g.fillStyle = '#9f0'; g.beginPath(); g.moveTo(92, 92); g.lineTo(130, 92); g.lineTo(136, 128); g.lineTo(86, 128); g.fill(); g.fillStyle = '#cf0'; g.beginPath(); g.ellipse(111, 62, 10, 21, 0, 0, 7); g.fill(); g.fillStyle = '#f40'; g.beginPath(); g.arc(113, 36, 8, 0, 7); g.fill(); g.restore(); }
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
}
const flute = (r0, r1, h, n = 11) => { const g = new THREE.CylinderGeometry(r1, r0, h, n * 2, 1), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i), l = Math.hypot(x, z); if (l < .01) continue; const k = Math.round(Math.atan2(z, x) / PI * n) & 1 ? .88 : 1; P.setX(i, x * k); P.setZ(i, z * k); } g.computeVertexNormals(); return g; };

export function createWorld(ctx) {
  const { scene, bus } = ctx, A = ctx.api.atmos, rnd = mulberry32(3107), G = new THREE.Group(); G.name = 'desert'; scene.add(G);
  ctx.camera.far = 700; ctx.camera.updateProjectionMatrix();
  const uNo = { value: noise() }, uB = { value: Array.from({ length: NB }, () => new THREE.Vector4()) }, uBr = { value: Array.from({ length: NB }, () => new THREE.Vector4(1, 0, 0, 0)) };
  const HEAD = A.ATMOS_GLSL + '\nuniform sampler2D uNo;\n';
  const shader = (vs, fs, o = {}, u = {}) => new THREE.ShaderMaterial({ uniforms: { ...A.atmosUniforms(ctx), uNo, uB, uBr, ...u }, vertexShader: HEAD + DUNE + vs, fragmentShader: HEAD + fs, ...o });
  const put = (g, m, o = {}, to = G) => { const q = new THREE.Mesh(g, m); q.frustumCulled = false; Object.assign(q, o); to.add(q); return q; };

  /* ---------- sky ---------- */
  skyDome(ctx, /* glsl */`
  c = skyCol(d); float h = d.y, az = atan(d.x,-d.z), sd = max(dot(d,uSunDir),0.);
  vec2 q = d.xz/max(h+.12,.05); float w = .5+.5*sin(q.x*1.3+1.7*sin(q.y*.9+uTime*.01)+q.y*2.1), w2 = .5+.5*sin(q.x*5.1-q.y*3.3+2.*sin(q.y*2.7));
  c = mix(c, vec3(1.15,1.02,.86), .22*w*w*(.5+.5*w2)*smoothstep(.04,.25,h)*smoothstep(.9,.4,h));                    // thin high cloud
  c += vec3(1.5,1.15,.7)*(.5*pow(sd,420.) + .16*pow(sd,40.));
  float sh = .0018*sin(az*90.+uTime*2.1)+.0012*sin(az*210.-uTime*3.3);                                               // far dunes swim in the hot air
  float r1 = .050+.018*sin(az*3.1+.6)+.010*abs(sin(az*7.3+1.)), r2 = .026+.012*sin(az*4.3+2.)+.010*abs(sin(az*10.1));
  c = mix(c, mix(vec3(.80,.56,.38),vec3(.62,.44,.36),smoothstep(-.03,.03,sin(az*14.6+2.+(r1-h)*55.+.5*sin(h*160.)))), .62*smoothstep(.0025,-.0025,h-r1-sh));
  c = mix(c, mix(vec3(.86,.55,.29),vec3(.52,.33,.25),smoothstep(-.03,.03,sin(az*20.2+(r2-h)*80.+.5*sin(h*210.)))), .85*smoothstep(.0025,-.0025,h-r2-sh));`);

  /* ---------- ground ---------- */
  const GROUND = /* glsl */`
varying vec3 vP;
float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
void main(){ vec2 p = vP.xz; float d = yardD(p), dist = length(cameraPosition-vP), in_ = step(d,.001), e = .10+dist*.0045;
  float h0 = dh(p); vec3 n = normalize(vec3(h0-dh(p+vec2(e,0.)), e, h0-dh(p+vec2(0.,e))));
  float n1 = texture2D(uNo,p*.021).r, n2 = texture2D(uNo,p*.083+.3).r, n3 = texture2D(uNo,p*.31+.1).r, fine = texture2D(uNo,p*1.3).b;
  // how much sand lies here: drifts at the walls, tongues across the tiles
  float ed = min(min(${BIG ? `${HX.toFixed(1)}-abs(p.x), p.y+${(-YARD.z0).toFixed(1)}` : '5.-abs(p.x), p.y+6.5'}), 40.), cov = in_ > .5 ? smoothstep(.50,.66, n1*.55+n2*.42+n3*.14 + .34*smoothstep(1.3,.0,ed+n2*.8-.3) - .03) : 1.;
  // wind ripples
  vec2 rp = mat2(.94,.34,-.34,.94)*p; float ph = rp.y*11. + 5.*n2 + 2.2*n3 + sin(rp.x*.8)*1.1, rk = smoothstep(46.,9.,dist)*mix(.6,1.,1.-in_), rip = sin(ph+.55*sin(ph));
  vec3 sand = mix(vec3(.205,.112,.042), vec3(.265,.152,.060), n1*.6+n2*.4); sand *= mix(.88,.60,in_)*(.90+.2*fine); sand *= 1.+.17*rip*rk;
  vec3 al = sand;
  if (in_ > .5) {                                                                                                  // old tiles, calm and rather dark so the glass wins
    vec2 g = vec2(p.x, p.y+.25)/1.25, id = floor(g), f = abs(fract(g)-.5); float r = h2(id), aa = fwidth(g.x)+fwidth(g.y), jo = max(f.x,f.y) + (n3-.5)*.030, line = smoothstep(.474-aa*.5,.482+aa*.5,jo);
    vec3 tile = mix(vec3(.050,.049,.050), vec3(.078,.072,.068), r); tile *= .80+.42*n3; tile = mix(tile, vec3(.042,.058,.060), .6*step(.86,r));
    vec2 c = fract(g)-.5; float rr = length(c), ro = abs(rr-.30), pet = abs(rr-.17-.05*cos(atan(c.y,c.x)*8.)); float cut = smoothstep(.016+aa*.6,.006,min(ro,pet))*step(.68,h2(id+7.))*smoothstep(.75,.35,n3);   // worn sun marks
    tile *= 1.-.32*cut; tile *= 1.-.10*smoothstep(.40,.47,jo); tile = mix(tile, vec3(.020,.017,.015), line*.85);
    tile = mix(tile, sand, .06+.20*smoothstep(.4,.7,n2)); al = mix(tile, sand, cov); al *= 1.-.22*smoothstep(.0,.25,cov)*smoothstep(.45,.2,cov);
    for (int i=0;i<${NB};i++) { if (uB[i].z <= 0.) continue; vec2 q = p-uB[i].xy; float l = length(q), R = uB[i].z+.17;
      if (uBr[i].w == 0.) { al *= .72+.28*smoothstep(0.,.35,length(max(abs(vec2(dot(q,uBr[i].xy),dot(q,vec2(-uBr[i].y,uBr[i].x))))-uB[i].zw,0.))); continue; }
      if (l > R+.4) continue;                                                                                     // the carved turning circle
      float w = fwidth(l), an = atan(q.y,q.x), rel = an-atan(uBr[i].y,uBr[i].x), half_ = mod(rel*sign(uBr[i].w),${PI.toFixed(6)})/${PI.toFixed(6)};
      float ring = smoothstep(.035+w,.030,abs(l-R)), tick = smoothstep(.10,.04,abs(fract(an/6.283185*24.)-.5)*.5*R)*smoothstep(R+.02,R+.05,l)*smoothstep(R+.20,R+.17,l);
      al *= mix(1.,.80,smoothstep(R+.02,R-.05,l)); al *= 1.-.62*max(ring,tick);
      float lead = pow(1.-half_, 5.); al = mix(al, vec3(.62,.36,.11), .85*lead*smoothstep(.075+w,.055,abs(l-R-.115))); }     // bronze inlay: where the edge goes next
  }
  // sand on the move: long thin streaks that run with the wind
  vec2 wp = mat2(.94,-.34,.34,.94)*p; float st = texture2D(uNo, vec2(wp.x*.030-uTime*.085, wp.y*.36+.10*sin(wp.x*.5))).b*texture2D(uNo, vec2(wp.x*.055-uTime*.15, wp.y*.17+.5)).r;
  st = smoothstep(.30,.52,st)*smoothstep(70.,14.,dist)*smoothstep(1.,9.,dist); al = mix(al, vec3(.31,.195,.095)*mix(1.,.72,in_), st*mix(.45,.34,in_));
  if (d > .001) al *= mix(.62,1.,smoothstep(.45,1.3,d));
  vec2 rn = vec2(.34,.94)*cos(ph)*.16*rk*mix(.25,1.,cov); vec3 nn = normalize(n+vec3(rn.x,0.,-rn.y));
#ifdef SHADED
  float lit = 0.;
#else
  float lit = yardShade(vP);
#endif
  float nl = max(dot(nn,uSunDir),0.); nl *= smoothstep(.10,.30,dot(n,uSunDir));                                    // crisp line between sun side and lee side
  vec3 L = sunAt(vP)*uSunCol*nl*lit + glowAt(vP,nn);
#ifndef SHADED
  if (in_ > .5) L += uSunCol*vec3(1.,.98,.9)*thrown(vP)*.95*(.4+.6*lit);
#endif
  vec3 c = al*(L + mix(uGndCol,uSkyCol,nn.y*.5+.5)*(1.9+.5*uGndCol/uGndCol.r)); vec3 vd = normalize(vP-cameraPosition);
  c += al*uSunCol*pow(max(dot(reflect(vd,nn),uSunDir),0.),10.)*.16*lit*(1.-in_);
  float mir = smoothstep(.055,.012,-vd.y)*smoothstep(35.,80.,dist)*smoothstep(.45,.6,.5+.5*sin(vd.y*620.+uTime*1.4+sin(p.x*.11)*2.)*.6+n1*.3)*smoothstep(3.,1.,vP.y); c = mix(c, skyCol(vec3(vd.x,.06,vd.z)), .55*mir);   // mirage
  gl_FragColor = vec4(applyFog(c, vP, cameraPosition),1.); }`;
  const GV = 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix*viewMatrix*vec4(heat(position,cameraPosition),1.); }';
  let coarse; { const n = 150, g = new THREE.PlaneGeometry(1, 1, n, n), P = g.attributes.position, w = (u) => { const a = Math.abs(u); return Math.sign(u) * (a * 52 + a ** 4 * 190); };
    for (let i = 0; i < P.count; i++) { const x = w(P.getX(i) * 2), z = CZ - w(P.getY(i) * 2); P.setXYZ(i, x, dh(x, z), z); }
    g.deleteAttribute('normal'); g.deleteAttribute('uv');
    const half = []; for (let j = 0; j < n; j += 2) for (let i = 0; i < n; i += 2) { const a = j * (n + 1) + i, b = a + 2 * (n + 1); half.push(a, b, a + 2, b, b + 2, a + 2); }
    const full = g.index, low = new THREE.BufferAttribute(new Uint16Array(half), 1); coarse = (on) => g.setIndex(on ? low : full);      // low tiers: every second row
    put(g, shader(GV, DUNE + BOXES + GROUND), { name: 'ground' }); }

  /* ---------- stone ---------- */
  const stoneMat = (carve) => { const m = new THREE.MeshStandardMaterial({ roughness: .92, vertexColors: true }); m.onBeforeCompile = (s) => { s.uniforms.uNo = uNo;
    s.fragmentShader = 'uniform sampler2D uNo;\n' + s.fragmentShader.replace('#include <color_fragment>', /* glsl */`#include <color_fragment>
  { vec3 sN = normalize(cross(dFdx(atmP),dFdy(atmP))); float side = step(abs(sN.y),.6), along = abs(sN.x)>abs(sN.z) ? atmP.z : atmP.x; vec2 q = vec2(along,atmP.y); float a = texture2D(uNo,q*vec2(.35,1.1)+atmP.xz*.05).r, b = texture2D(uNo,q*vec2(.9,3.7)+.2*atmP.zx).b;
    diffuseColor.rgb *= (.66+.44*a+.22*b)*vec3(.66,.60,.52);                                                                           // layers of the sandstone
    ${carve ? `float y = atmP.y, aa = fwidth(along)*1.5+.004, u = fract(along*2.)-.5, k = 0.;
    k = max(k, smoothstep(.012+aa,.006,min(abs(y-.27),abs(y-.47))));                                              // band low: running waves
    k = max(k, smoothstep(.016+aa,.008,abs(y-.37-.055*sin(along*12.566)))*.8);
    k = max(k, smoothstep(.02+aa,.008,abs(abs(u)*.42+y-1.13))*step(1.0,y)*step(y,1.16)*.8);                        // band high: small peaks
    diffuseColor.rgb *= 1.-.55*k*side*smoothstep(.8,.45,a);` : ''}
    float gy = ${carve ? 'atmP.y' : 'atmP.y-.2'}; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.40,.255,.12), .75*smoothstep(.34,.02,gy-.35*a)); }                      // sand blown up the foot`); }; return A.atmos(m); };
  const wallM = stoneMat(true), ruinM = stoneMat(false);
  if (!BIG) { const k = new Kit(), box = new THREE.BoxGeometry(1, 1, 1), stone = stoneGeo(3), T = 1.18;   // Big: walls and rail are arena.js's
    const run = (len, at) => { for (let s = 0; s < len - .01;) { const w = Math.min(len - s, 1.1 + rnd() * .5), l = len - s - w < .5 ? len - s : w, o = (rnd() - .5) * .03;
      k.add(box, at(s + l / 2, .47, l - .012, .94, .32, -.10), rnd() < .5 ? STONE : STONE2, .22, rnd); k.add(box, at(s + l / 2, T / 2, l - .012, T, .22, .13 + o), rnd() < .5 ? STONE : STONE2, .22, rnd);
      if (rnd() > .10) k.add(stone, at(s + l / 2, T + .075, l + .01, .19, .34, .14, (rnd() - .5) * .03), 0xc99c68, .22, rnd); s += l; } };
    for (const sx of [-1, 1]) run(YARD.h + WT, (s, y, l, h, t, o, tilt = 0) => M4(sx * (HX + WT / 2 + o), y, OUT + s, t, h, l, tilt, 0, 0));
    run(YARD.w, (s, y, l, h, t, o, tilt = 0) => M4(-HX + s, y, YARD.z0 - WT / 2 - o, l, h, t, 0, 0, tilt));
    for (const sx of [-1, 1]) for (const z of [-6.75, .6, 8, 15.5]) { const x = sx * (HX + .32); k.add(box, M4(x, .68, z, .62, 1.36, .66), 0xc39560, .1, rnd); k.add(stone, M4(x, 1.42, z, .76, .2, .8), 0xd2a874, .1, rnd); k.add(new THREE.SphereGeometry(.2, 10, 6), M4(x, 1.6, z), 0xd2a874); }
    put(k.geo(), wallM, { name: 'walls', castShadow: true, receiveShadow: true }); }
  if (!BIG) { const k = new Kit(), stone = stoneGeo(5); for (let x = -4.6; x < 4.8; x += 1.02) if (rnd() > .12) k.add(stone, M4(x, .16, 15.82, .98, .36, .42, 0, (rnd() - .5) * .08), STONE, .25, rnd);
    for (const x of [-3.4, 3.4]) k.add(flute(.2, .18, .8), M4(x, .4, 15.82), 0xc39560); nearRail(ctx, put(k.geo(), ruinM, { name: 'near-rail' })); }

  /* ---------- ruins: arches, columns, half-buried mirrors. One stone mesh + its cast shadow, drawn as shaded sand ---------- */
  const ruin = new Kit(), brass = new Kit(), faces = [];
  { const st = [stoneGeo(1), stoneGeo(2)], one = (m, c = STONE) => ruin.add(st[rnd() * 2 | 0], m, c, .3, rnd);
    // arch: at x,z, turned ry, clear width w, pillar height h, keep = how much of the ring still stands from each foot
    const archAt = (x, z, ry, w, h, kl, kr, s = 1) => { const [mx, mz] = shift(x, z); x += mx; z += mz; const c = Math.cos(ry), sn = Math.sin(ry), y0 = dh(x, z) - .5, R = w / 2 + .45 * s, put1 = (a, y, sx, sy, sz, rz) => one(new THREE.Matrix4().makeTranslation(x + a * c, y0 + y, z - a * sn).multiply(new THREE.Matrix4().makeRotationY(ry)).multiply(M4(0, 0, 0, sx, sy, sz, 0, 0, rz)));
      for (const sd of [-1, 1]) { const keep = sd < 0 ? kl : kr, H = keep > 0 ? h : h * (.35 + .3 * rnd()), n = Math.ceil(H / (.8 * s)); for (let i = 0; i < n; i++) put1(sd * R, (i + .5) * H / n, 1 * s * (1 - i * .01), H / n * 1.01, 1.1 * s, 0); if (keep > 0) put1(sd * R, H + .1 * s, 1.25 * s, .24 * s, 1.35 * s, 0);
        const m = Math.round(PI * R / 2 / (.62 * s)); for (let i = 0; i < m * Math.min(keep, 1); i++) { const a = (i + .5) / m * PI / 2; put1(sd * Math.cos(a) * R, h + .22 * s + Math.sin(a) * R, .95 * s, PI * R / 2 / m * 1.06, 1.05 * s, sd * a); } }
      for (let i = 0; i < 4; i++) { const a = (rnd() - .5) * w * 1.5, b = 1 + rnd() * 2, X = x + a, Z = z + b; one(M4(X, dh(X, Z) + .15, Z, .8 * s, .6 * s, .7 * s, rnd(), rnd() * 3, rnd())); } };
    archAt(-1.6, -13.5, .08, 4.2, 3.6, 1, .55); archAt(5.9, -15, -.18, 3.2, 2.9, .4, 0); archAt(-9.5, -21, .35, 4.4, 4.6, 1, 1, 1.15); archAt(10.5, -31, -.3, 6, 6, 1, .7, 1.5); archAt(-22, -44, .5, 7, 8, .8, 1, 1.9); archAt(26, -58, -.4, 8, 9, 1, 1, 2.2);
    archAt(-12, 3, 1.3, 3, 2.8, .6, 0); archAt(15, 9, -1.2, 3.6, 3.4, 1, 1); archAt(-9, 40, .4, 5, 4, 1, .8, 1.2); archAt(14, 52, -.3, 6, 6, 1, 1, 1.6);
    const col = (x, z, h, r = .42) => { const [mx, mz] = shift(x, z); x += mx; z += mz; const y = dh(x, z); ruin.add(flute(r, r * .9, h), M4(x, y + h / 2 - .3, z, 1, 1, 1, (rnd() - .5) * .08, rnd(), (rnd() - .5) * .08), 0xc79a64, .2, rnd); one(M4(x, y + .02, z, r * 3, .4, r * 3)); };
    [[-7.4, -8.5, 3.2], [7.6, -8.8, 2.1], [-7.6, -3, 1.5], [7.5, -2.5, 2.7], [-7.5, 6.5, 2.6], [7.7, 8.8, 1.3], [-7.6, 13, 1.1], [7.5, 14.2, 2.2], [-4.5, 27, 2.4], [5.5, 30, 3.4], [-13, 26, 4]].forEach((q) => col(...q));
    for (const [x, z, a] of [[8.8, 1.8, .5], [-9.4, -9.8, 1.9], [2.7, -10.2, 1.2], [-9.6, 10, 2.6]]) for (let i = 0; i < 3; i++) { const [mx, mz] = shift(x, z), X = x + mx + Math.cos(a) * i * 1.12, Z = z + mz + Math.sin(a) * i * 1.12; ruin.add(flute(.44, .43, 1), M4(X, dh(X, Z) + .26, Z, 1, 1, 1, PI / 2, 0, 0).premultiply(new THREE.Matrix4().makeTranslation(-X, 0, -Z)).premultiply(new THREE.Matrix4().makeRotationY(PI / 2 - a + (rnd() - .5) * .3)).premultiply(new THREE.Matrix4().makeTranslation(X, 0, Z)), 0xc79a64, .2, rnd); }
    // x, z, radius, turn, lean back, share under the sand
    for (const [x, z, R, ry, back, dip] of [[-12.6, -13, 3.1, .45, .75, .35], [12.8, -18.5, 4.3, -.5, .6, .3], [-24, -31, 6, .5, .45, .3], [10.2, 4.6, 1.7, -.7, .8, .35], [-10.2, 7.4, 1.5, .8, .85, .3], [4, -46, 6.5, -.1, .4, .35], [38, -52, 10, -.5, .35, .4], [11, 38, 4, PI - .5, .5, .35], [-20, 58, 8, PI + .4, .4, .4]]) {
      const [mx, mz] = shift(x, z), m = M4(x + mx, dh(x + mx, z + mz) + R * Math.cos(back) * (1 - dip * 2), z + mz, 1, 1, 1).multiply(new THREE.Matrix4().makeRotationY(ry)).multiply(new THREE.Matrix4().makeRotationX(-back));
      brass.add(new THREE.TorusGeometry(R, R * .055, 6, 44), m, BRONZE); brass.add(new THREE.TorusGeometry(R * .9, R * .018, 5, 44), m, 0xc08a44); brass.add(new THREE.CircleGeometry(R, 32), m.clone().multiply(M4(0, 0, -R * .05, 1, 1, 1, 0, PI)), 0x5a4024);
      for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * PI; brass.add(new THREE.SphereGeometry(R * .05, 6, 4), m.clone().multiply(M4(Math.cos(a) * R * .97, Math.sin(a) * R * .97, R * .04)), 0xd09a50); }
      faces.push(new THREE.CircleGeometry(R * .97, 40).applyMatrix4(m)); }
  }
  const ruinG = ruin.geo(); put(ruinG, ruinM, { name: 'ruins' });
  { const L = ctx.U.uSunDir.value, src = [ruinG, brass.geo()], pos = [], idx = []; for (const g of src) { const b = pos.length / 3, P = g.attributes.position; for (let i = 0; i < P.count; i++) { let x = P.getX(i), y = P.getY(i), z = P.getZ(i), X = x, Z = z; for (let j = 0; j < 4; j++) { const t = Math.max(0, (y - dh(X, Z)) / L.y); X = x - L.x * t; Z = z - L.z * t; } pos.push(X, dh(X, Z) + .03, Z); } for (const q of g.index.array) idx.push(b + q); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    const m = shader(GV, DUNE + BOXES + GROUND.replace('void main(){', 'void main(){ if (yardD(vP.xz) < .5) discard;'), { side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }); m.defines = { SHADED: 1 }; put(g, m, { name: 'ruin-shade', renderOrder: 1 }); }
  const bronzeM = A.atmos(new THREE.MeshStandardMaterial({ vertexColors: true, metalness: .6, roughness: .5 })); put(brass.geo(), bronzeM, { name: 'big-frames' });

  /* ---------- polished faces: a made-up moving picture of sky, sun and dunes, plus the real discs ---------- */
  const FACE_V = 'varying vec3 vP,vN; varying vec2 vU; void main(){ vec4 w = modelMatrix*vec4(position,1.); vP = w.xyz; vN = normalize(mat3(modelMatrix)*normal); vU = uv; gl_Position = projectionMatrix*viewMatrix*w; }';
  const faceM = (big) => shader(FACE_V, /* glsl */`varying vec3 vP,vN; varying vec2 vU;
void main(){ vec3 v = normalize(vP-cameraPosition), n = normalize(vN); float w0 = texture2D(uNo,vP.xy*.4+vP.z*.3).r-.5; n = normalize(n+vec3(.05,.03,.05)*w0*${big ? '2.2' : '1.'});
  vec3 r = reflect(v,n), s = normalize(vec3(r.x, ${big ? 'r.y*.55+.06+.10*smoothstep(.05,-.55,r.y)' : '(vU.y-.17)*.62+.12*(r.y+.4)'}, r.z)); float az = atan(s.x,s.z), hz = .10+.06*sin(az*4.+.5)+.045*abs(sin(az*9.+1.));
  vec3 c = skyCol(normalize(vec3(s.x,max(s.y${big ? '' : '*2.2'},.02),s.z)))*${big ? '.85' : '.95'}; float lee = step(0.,sin(az*9.+1.)*cos(az*9.+1.)); vec3 du = mix(vec3(1.05,.66,.31),vec3(.46,.28,.18),lee)*(.75+.5*smoothstep(-.4,.1,s.y));
  c = mix(c, du, smoothstep(.012,-.012,s.y-hz));
  float g = max(dot(s,normalize(vec3(uSunDir.x,uSunDir.y*.8,uSunDir.z))),0.), g2 = max(dot(r,uSunDir),0.); c += vec3(1.5,1.2,.75)*(.35*pow(g,14.)+1.6*pow(g,160.)+5.*pow(g2,500.));${big ? '' : `
  { float a = sin(az*1.5+.5+uTime*.05), b = s.y-.27; c += vec3(1.5,1.15,.65)*(.42*exp(-(a*a*9.+b*b*40.))+2.4*exp(-(a*a*160.+b*b*900.))); }      // the sun picture crosses the face as it turns`}
  float sw = dot(vU-.5,vec2(.8,.6))+az*.7${big ? '+uTime*.06' : ''}; c += vec3(1.,.93,.8)*(.30*smoothstep(.10,.0,abs(fract(sw)-.5))+.16*smoothstep(.03,.0,abs(fract(sw+.17)-.5)));      // light band that slides as it turns
${big ? `  float fl = pow(.5+.5*sin(uTime*.55+floor(vP.x*.02+9.)*2.1+vN.x*9.),24.); c += vec3(2.6,2.1,1.4)*fl*exp(-22.*dot(vU-vec2(.42,.66),vU-vec2(.42,.66)));
  float cr = abs(texture2D(uNo,vU*.7+vN.xz).r-.5); c *= 1.-.55*smoothstep(.012,.004,cr); c = mix(c, vec3(.66,.42,.2), .55*smoothstep(.45,.75,texture2D(uNo,vU*1.7).r)*smoothstep(.75,.2,vU.y));` : `
  for (int i=0;i<4;i++){ float lit = uDiscY[i].w; if (lit < .02) continue; vec3 o = uDisc[i].xyz-vP, X = uDiscX[i].xyz, Y = uDiscY[i].xyz, N = cross(Y,X); float dn = dot(r,N), t = dot(o,N)/(abs(dn)<1e-3?1e-3:dn); if (t < 0.) continue; vec3 q = r*t-o; vec2 l = vec2(dot(q,X),dot(q,Y))/uDisc[i].w; if (dot(l,l) > 1.) continue; int k = int(uDiscX[i].w+.5); c = mix(c, textureLod(uGlassTex, vec2(float(k%2),float(k/2))*.5+.25+l*.24, 1.).rgb*1.5, .85*lit); }
  vec2 e = min(vU,1.-vU); c *= .55+.45*smoothstep(0.,.10,min(e.x*2.,e.y));`}
  c += glowAt(vP,n)*.35; gl_FragColor = vec4(applyFog(c,vP,cameraPosition),1.); }`);
  { const p = [], n = [], u = [], ix = []; for (const g of faces) { const b = p.length / 3; p.push(...g.attributes.position.array); n.push(...g.attributes.normal.array); u.push(...g.attributes.uv.array); for (const q of g.index.array) ix.push(b + q); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); put(g, faceM(true), { name: 'big-mirrors' }); }

  /* ---------- far caravan ---------- */
  const CAM = 9, caravan = new Float32Array(CAM * 4); let caravanA;
  { const q = new THREE.PlaneGeometry(1, 1).translate(0, .5, 0), g = new THREE.InstancedBufferGeometry(); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv); g.setAttribute('aC', caravanA = new THREE.InstancedBufferAttribute(caravan, 4)); g.instanceCount = CAM;
    put(g, shader('attribute vec4 aC; varying vec2 vU; varying vec3 vP; varying float vK; void main(){ float f = step(.5,fract(uTime*.8+aC.w*.37)); vU = vec2((uv.x+f)*.5,uv.y); vK = aC.w; vec3 q = aC.xyz+vec3(position.x*5.2, position.y*5.2-.35+.07*abs(sin(uTime*5.+aC.w)), 0.); vP = q; gl_Position = projectionMatrix*viewMatrix*vec4(heat(q,cameraPosition),1.); }',
      'uniform sampler2D uCa; varying vec2 vU; varying vec3 vP; varying float vK; void main(){ vec4 t = texture2D(uCa,vU); if (t.a < .4) discard; vec3 k = mod(vK,3.)<.5?vec3(.55,.07,.05):mod(vK,3.)<1.5?vec3(.05,.30,.34):vec3(.62,.36,.06); vec3 c = mix(vec3(.085,.042,.022),k*.45,step(.25,t.g))*t.r*(uSkyCol*.8+uSunCol*(.10+.25*smoothstep(.45,.95,vU.y))); gl_FragColor = vec4(applyFog(c,vP,cameraPosition),1.); }', { side: THREE.DoubleSide }, { uCa: { value: camelTex() } }), { name: 'caravan' }); }

  /* ---------- sand blowing off the crests ---------- */
  let drift; { const at = []; for (let i = 0; i < 60 && at.length < 18 * 3; i++) { const x = (rnd() - .5) * 110; let z = (BIG ? -54 : -14) - rnd() * 55; for (let j = 0; j < 120; j++, z -= .2) { const f = fr(du(x, z)); if (f > .72 && f < .75) break; } if (yd(x, z) > 14 && dh(x, z) > 1.1) at.push(x, dh(x, z), z); }
    const g = drift = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv); g.setAttribute('aD', new THREE.InstancedBufferAttribute(new Float32Array(at), 3)); g.instanceCount = at.length / 3; drift.full = g.instanceCount;
    put(g, shader('attribute vec3 aD; varying vec2 vU; varying vec3 vP; varying float vS; void main(){ vU = uv; vS = aD.x; vec3 q = aD+vec3((uv.x-.2)*11., (uv.y-.12)*2.6+uv.x*.5, -uv.x*1.5); vP = q; gl_Position = projectionMatrix*viewMatrix*vec4(q,1.); }',
      'varying vec2 vU; varying vec3 vP; varying float vS; void main(){ float a = texture2D(uNo,vec2(vU.x*.55-uTime*.16+vS,vU.y*.42-vU.x*.12+vS*.3)).r, b = texture2D(uNo,vec2(vU.x*1.3-uTime*.33,vU.y*.9+vS)).r; float e = smoothstep(0.,.18,vU.x)*smoothstep(1.,.35,vU.x)*smoothstep(0.,.14,vU.y)*smoothstep(.25+.75*vU.x,.05,vU.y-.1), g = .5+.5*sin(uTime*.5+vS); vec3 c = vec3(.50,.34,.19)*(uSunCol*.30+uSkyCol*.5); gl_FragColor = vec4(applyFog(c,vP,cameraPosition), e*smoothstep(.42,.8,a*.6+b*.5)*(.25+.55*g)); }', { transparent: true, depthWrite: false, side: THREE.DoubleSide }), { name: 'spindrift', renderOrder: 7 }); }

  /* ---------- blockers: turning mirrors, or stubs of columns ---------- */
  const glassM = faceM(false), slots = Array.from({ length: BIG ? 0 : NB }, () => { const g = new THREE.Group(); g.visible = false; G.add(g); return { g, body: put(new THREE.BufferGeometry(), bronzeM, { castShadow: true }, g), face: put(new THREE.BufferGeometry(), glassM, {}, g), ang: null, dir: 1, up: 1, half: [0, 0] }; });
  const H = WALL_H + .05;
  function mirrorGeo(w, t) {     // long side on x, middle at 0
    const k = new Kit(), box = new THREE.BoxGeometry(1, 1, 1), hw = w / 2, ht = t / 2, R = Math.min(.62, hw * .8), b = .11;
    k.add(new THREE.CylinderGeometry(R, R + .06, .07, 32), M4(0, .035, 0), 0x6e4a24); k.add(new THREE.CylinderGeometry(R * .74, R * .78, .07, 32), M4(0, .10, 0), 0xb07c3a);
    k.add(box, M4(0, .17, 0, w, .09, t), BRONZE); k.add(box, M4(0, H - .06, 0, w, .12, t), 0x84541f);
    for (const s of [-1, 1]) { k.add(box, M4(s * (hw - b / 2), H / 2 + .06, 0, b, H - .12, t), BRONZE); k.add(new THREE.SphereGeometry(.095, 10, 7), M4(s * (hw - .06), H + .04, 0), 0xe0ac5c); }
    k.add(box, M4(0, H / 2, 0, w - .1, H - .2, t - .10), 0x3a2814);
    k.add(box, M4(0, H + .012, 0, w - .2, .03, .06), 0xffd890);     // top line: the angle reads from the air
    { const c = Math.min(.62, hw * .66), sh = new THREE.CylinderGeometry(c, c, t * .55, 28, 1, false, -PI / 2, PI); k.add(sh, new THREE.Matrix4().makeTranslation(0, H - .02, 0).multiply(new THREE.Matrix4().makeScale(1, .52, 1)).multiply(new THREE.Matrix4().makeRotationX(-PI / 2)), BRONZE);   // low sun crest
      for (const s of [-1, 1]) { k.add(new THREE.TorusGeometry(c * .92, .032, 6, 24, PI), M4(0, H, s * t * .28, 1, .52, 1), 0xd9a450); k.add(new THREE.SphereGeometry(.10, 12, 8), M4(0, H + .12, s * t * .28, 1, 1, .5), 0xf0c878);
        for (let i = 1; i < 6; i++) { const a = i / 6 * PI; k.add(box, M4(Math.cos(a) * c * .55, H + .10 + Math.sin(a) * c * .52 * .42, s * t * .285, .16, .022, .02, 0, 0, Math.atan2(Math.sin(a) * .5, Math.cos(a))), 0xd9a450); }
        for (const e of [-1, 1]) { k.add(box, M4(e * (hw - b - .012), H / 2 + .05, s * (ht - .02), .024, H - .34, .03), 0xe0ac5c); for (let i = 0; i < 4; i++) k.add(new THREE.SphereGeometry(.026, 6, 4), M4(e * (hw - b / 2), .34 + i * .28, s * ht), 0xe8b864); }
        for (const y of [.225, H - .13]) k.add(box, M4(0, y, s * (ht - .02), w - b * 2, .024, .03), 0xe0ac5c); } }
    const f = new THREE.BufferGeometry(), W = hw - b, y0 = .215, y1 = H - .12, z = ht - .035, p = [], n = [], u = [];
    for (const s of [1, -1]) { p.push(-W * s, y0, z * s, W * s, y0, z * s, W * s, y1, z * s, -W * s, y1, z * s); for (let i = 0; i < 4; i++) n.push(0, 0, s); u.push(0, 0, 1, 0, 1, 1, 0, 1); }
    f.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); f.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); f.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); f.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]);
    return [k.geo(), f];
  }
  function drumGeo(w, t, round) {      // fluted drums side by side, broken at different heights
    const k = new Kit(), n = round ? 1 : Math.max(1, Math.round(w / t)), r = Math.min(t, w / n) / 2, r4 = mulberry32(w * 100 + t * 10 | 0);
    if (!round) k.add(new THREE.BoxGeometry(1, 1, 1), M4(0, .08, 0, w, .16, t), STONE2);
    for (let i = 0; i < n; i++) { const x = -w / 2 + (i + .5) * w / n, m = 3, h = .43; for (let j = 0; j < m; j++) k.add(flute(r * .99, r * .97, h - .025, round ? 12 : 8), M4(x + (r4() - .5) * .03, .14 + (j + .5) * h, (r4() - .5) * .03, 1, 1, 1, j === m - 1 ? (r4() - .5) * .10 : 0, r4() * 3, 0), 0xc79a64, .3, r4); }
    return k.geo();
  }
  const empty = new THREE.BufferGeometry();
  function build() {
    const bs = ctx.stage?.blocks || [];
    slots.forEach((s, i) => { const b = bs[i]; if (s.body.geometry !== empty) s.body.geometry.dispose(); if (s.face.geometry !== empty) s.face.geometry.dispose(); s.body.geometry = s.face.geometry = empty; s.g.visible = !!b; s.ang = null; s.up = 0; s.flip = 0; if (!b) return;
      s.flip = b.h > b.w ? PI / 2 : 0; const w = Math.max(b.w, b.h), t = Math.min(b.w, b.h); s.half = [w / 2, t / 2]; s.mirror = b.kind === 'mirror'; s.face.visible = s.mirror;
      if (s.mirror) { [s.body.geometry, s.face.geometry] = mirrorGeo(w, t); s.body.material = bronzeM; } else { s.body.geometry = drumGeo(w, t, b.kind === 'round'); s.body.material = ruinM; } });
    live(0);
  }
  function live(dt) {
    const bs = ctx.stage?.blocks || [];
    if (BIG) { for (let i = 0; i < NB; i++) { const b = bs[i]; if (!b) { uB.value[i].set(0, 0, 0, 0); continue; }     // hall walls stand in arena.js: here only their shade on the sand
      uB.value[i].set(b.x + b.w / 2, b.z + b.h / 2, b.w / 2, b.h / 2); uBr.value[i].set(1, 0, BLOCK_H, 0); } return; }
    for (let i = 0; i < NB; i++) { const s = slots[i], b = bs[i], q = uB.value[i], r = uBr.value[i]; if (!b || !s.g.visible) { q.set(0, 0, 0, 0); continue; }
      const a0 = b.ang || 0, a = a0 + s.flip, x = b.cx ?? b.x + b.w / 2, z = b.cz ?? b.z + b.h / 2; if (s.ang !== null && Math.abs(a0 - s.ang) > 1e-6) s.dir = Math.sign(a0 - s.ang); s.ang = a0;
      s.up = Math.min(1, s.up + dt * 1.8); const e = 1 - (1 - s.up) ** 3; s.g.position.set(x, (e - 1) * 1.7, z); s.g.rotation.y = -a;
      q.set(x, z, s.half[0], s.half[1]); r.set(Math.cos(a), Math.sin(a), H * e, s.mirror ? s.dir : 0); }
  }
  build(); slots.forEach((s) => { s.up = 1; }); live(0); bus.on('stage', build);

  const runes = BIG ? null : runePlates(ctx, { slate: 0x5d564c }), dust = weather(ctx, { kind: 'dust', count: 420, box: [44, 7, 50], color: 0xffdca6, size: .03, speed: 1.3 });
  function walk() { for (let i = 0; i < CAM; i++) { const x = ((ctx.time * .55 + 62 - i * 5.4 + (i % 3) * .7) % 150 + 150) % 150 - 75, z = (BIG ? -90 : -50) + 4 * Math.sin(x * .05); caravan[i * 4] = x; caravan[i * 4 + 1] = dh(x, z); caravan[i * 4 + 2] = z; caravan[i * 4 + 3] = i; } caravanA.needsUpdate = true; }
  function setTier(t) { coarse(t < 2); dust.setCount?.([.25, .4, .75, 1][t] ?? .75); drift.instanceCount = t < 2 ? drift.full >> 1 : drift.full; }
  setTier(ctx.tier ?? 2); walk();
  return { update(dt = 0) { live(dt); walk(); runes?.update?.(dt); dust.update?.(dt); }, setTier, ...(runes && { runePos: (wall, idx, out) => runes.runePos(wall, idx, out) }) };
}

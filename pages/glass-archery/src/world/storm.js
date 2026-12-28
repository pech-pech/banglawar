// Storm lighthouse (owner STORM): a night storm round a stone pier. The turning light shows the glass, then the dark takes it back.
// One clock: ctx.stage.t. The beam on screen, on every stone and in discLit() is the same closed formula, so sight and rules never differ.
import * as THREE from 'three';
import { YARD, AH, BLOCK_H, ARCANE, MARKS, RUNES_SIDE, RUNES_FAR, WORLDS, BIG, mulberry32, noise2, clamp } from '../layout.js';
import { spread, shift } from '../spread.js';
import { PI, V, lerp, CZ, noiseTex, canvas, Kit, M4, stoneGeo } from '../field-land.js';

const B = WORLDS.storm.twist.beam, W = 2 * PI / B.period, H = B.half, TRAIL = .6;           // rad/s, half width, afterglow s
const [LAX, LAZ] = spread(-10.5, -12.5);                                                     // Big: the tower moves out past the far left corner
export const LAMP = { x: LAX, y: 13.2, z: LAZ };                                             // on the tower, left behind the far wall
const A0 = 1.95;                                                                             // at t 0 the light stands just outside the far right corner, then comes toward the bow
const wrap = (a) => a - 2 * PI * Math.floor((a + PI) / (2 * PI)), sst = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
let turn = W;                                        // rad/s now: the stage's own period (tweak 'beamPeriod'); the afterglow keeps its width
export const beamAngle = (t) => wrap(A0 - turn * t);
/** 0..1, how bright a thing at x, z stands in the light at clock t. Pure: same t, same answer. */
export function beamLit(x, z, t) {
  const d = wrap(Math.atan2(x - LAMP.x, z - LAMP.z) - beamAngle(t));                         // > 0: the light has passed
  const core = 1 - sst(H * .72, H * 1.12, Math.abs(d)), after = d > 0 ? .75 * (1 - sst(H * .7, H + W * TRAIL, d)) : 0;
  return Math.max(B.floor, core, after);
}

const f3 = (n) => n.toFixed(3), NRUNE = RUNES_SIDE * 2 + RUNES_FAR, NBLK = 3, SINK = BLOCK_H + .2, SEA = -2.3;
const TEAL = new THREE.Color(ARCANE).toArray().map(f3).join(',');
const PIER = { x: YARD.x1 + 1.15, z0: YARD.z0 - 1.15, z1: 24 };                            // the pier carries the whole yard
const BEAM = /* glsl */`
uniform float uBeamA, uFlash; uniform vec3 uBeamCol; uniform sampler2D uNo;
const vec3 LAMP = vec3(${f3(LAMP.x)}, ${f3(LAMP.y)}, ${f3(LAMP.z)});
float beamAt(vec2 p){ float d = atan(p.x-LAMP.x, p.y-LAMP.z) - uBeamA; d -= 6.2831853*floor((d+3.14159265)/6.2831853);
  float c = 1.-smoothstep(${f3(H * .72)}, ${f3(H * 1.12)}, abs(d)), a = step(0., d)*(1.-smoothstep(${f3(H * .7)}, ${f3(H + W * TRAIL)}, d)); return c + (1.-c)*a*.16; }
float h21(vec2 p){ vec3 q = fract(p.xyx*.1031); q += dot(q, q.yzx+33.33); return fract((q.x+q.y)*q.z); }
`;
const WAVES = /* glsl */`
float pierD(vec2 p){ return length(max(abs(p - vec2(0., ${f3((PIER.z0 + PIER.z1) / 2)})) - vec2(${f3(PIER.x)}, ${f3((PIER.z1 - PIER.z0) / 2)}), 0.)); }
float surge(vec2 p, float t){ return pow(.5+.5*sin(t*1.25 + p.y*.21 + sign(p.x)*1.4), 3.); }      // the sea climbs the stones, falls back
float crest(vec2 p, vec2 d, float k, float t, float w){ float a = dot(p, d)*k - t*w; a += .8*sin(dot(p, vec2(-d.y, d.x))*k*.53 + w*2.); float s = .5+.5*sin(a + .45*sin(a)); return s*s; }
float seaH(vec2 p, float t){ float d = pierD(p), k = smoothstep(0., 60., d);
  float h = (1.1+3.2*k)*crest(p, vec2(.35,.937), .115, t, .85) + (.7+1.2*k)*crest(p, vec2(.80,.60), .23, t, 1.25) + .42*crest(p, vec2(-.30,.954), .55, t, 1.9) + .2*crest(p, vec2(.95,-.31), 1.1, t, 2.7) - .9;
  h = min(h, 1.45 + 9.*k) + .7*exp(-d*.7)*surge(p, t); return d <= 0. ? -1.5 : h; }
`;

function markAtlas() {     // 8 x 4 glyphs, r: line, g: halo
  const [c, g] = canvas(1024, 512); g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 512); g.lineCap = g.lineJoin = 'round';
  MARKS.forEach((m, i) => { g.save(); g.translate((i % 8) * 128 + 64, (i >> 3) * 128 + 64); g.scale(1.12, 1.12); const p = new Path2D(m); g.globalCompositeOperation = 'lighter';
    g.strokeStyle = g.shadowColor = '#0f0'; g.shadowBlur = 14; g.lineWidth = 5; g.globalAlpha = .55; g.stroke(p); g.shadowBlur = 0; g.globalAlpha = 1; g.strokeStyle = '#f00'; g.lineWidth = 5.5; g.stroke(p); g.restore(); });
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
}
function rockGeo(seed) {   // sharp sea rock, unit size, flat faces
  let g = new THREE.IcosahedronGeometry(1, 5); const P = g.attributes.position, v = V();
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); const k = .62 + .62 * noise2(v.x * 1.7 + seed * 5 + 20, v.z * 1.7 + v.y * .8 + 20, seed) + .26 * noise2(v.x * 4 + 40, v.y * 4 + v.z * 3 + 40, seed) + .16 * Math.abs(noise2(v.x * 9 + 60, v.y * 7 + v.z * 8 + 60, seed) - .5); P.setXYZ(i, v.x * k, v.y * k, v.z * k); }
  g.computeVertexNormals(); return g;
}

export function createWorld(ctx) {
  const { scene, U, bus } = ctx, A = ctx.api.atmos, rnd = mulberry32(8080), G = new THREE.Group(); G.name = 'storm'; scene.add(G);
  ctx.camera.far = 700; ctx.camera.updateProjectionMatrix();
  const uNo = { value: noiseTex() }, BU = { uNo, uBeamA: { value: A0 }, uFlash: { value: 0 }, uBeamCol: { value: new THREE.Vector3(2.5, 2.2, 1.55) } };
  const own = { uRune: { value: new Float32Array(NRUNE) }, uPull: { value: 0 }, uLit: { value: new THREE.Vector4(1, 1, 1, 1) }, uBlk: { value: Array.from({ length: NBLK }, () => new THREE.Vector4()) } };
  const HEAD = A.ATMOS_GLSL + BEAM;
  const shader = (vs, fs, o = {}, u = {}) => new THREE.ShaderMaterial({ uniforms: { ...A.atmosUniforms(ctx), ...BU, ...u }, vertexShader: HEAD + vs, fragmentShader: HEAD + fs, ...o });
  const put = (g, m, o = {}, parent = G) => { const q = new THREE.Mesh(g, m); q.frustumCulled = false; q.matrixAutoUpdate = false; Object.assign(q, o); parent.add(q); return q; };
  const geo = (p, extra, ix) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); for (const [k, a, n] of extra) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); g.setIndex(ix); return g; };
  const PLAIN = 'varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }';

  /* ---------- lit stuff: standard materials that also stand in the beam ---------- */
  const wet = (key, o) => { const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: o.rough ?? .5, vertexColors: !o.inst, side: o.side ?? THREE.FrontSide });
    m.customProgramCacheKey = () => 'storm-' + key;
    m.onBeforeCompile = (s) => { Object.assign(s.uniforms, BU, o.u);
      s.fragmentShader = BEAM + (o.pars || '') + '\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + (o.color || ''))
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + (o.ro || '')).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + (o.normal || ''))
        .replace('#include <lights_fragment_end>', /* glsl */`
  { ${o.sun || ''}
    vec3 bN = normalize(normal*mat3(viewMatrix)), bV = normalize(cameraPosition-atmP), bL = normalize(LAMP-atmP); float b = beamAt(atmP.xz), sh = 1.; ${o.shade || ''}
    reflectedLight.directDiffuse += diffuseColor.rgb*(uBeamCol*b*sh*(.16+.84*max(dot(bN,bL),0.)) + vec3(.55,.70,.95)*uFlash*(.5+.5*bN.y));
    float pw = min(2./max(pow(roughnessFactor,4.),.004), 420.); reflectedLight.directSpecular += uBeamCol*(b*sh+.05)*pow(max(dot(bN,normalize(bL+bV)),0.),pw)*(.10+.0035*pw)*${(o.gloss ?? 1).toFixed(2)}; }
  #include <lights_fragment_end>`); };
    return A.atmos(m, { sun: !o.sun }); };

  /* ---------- sky: low clouds that race, a slow far glow ---------- */
  put(new THREE.SphereGeometry(600, 24, 16), shader('varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position = p.xyww; gl_Position.z *= .99999; }', /* glsl */`
varying vec3 vD; uniform vec2 uBolt;
void main(){ vec3 d = normalize(vD), c = skyCol(vec3(d.x, abs(d.y)+.001, d.z)); float up = max(d.y, 0.);
  vec2 q = d.xz/(up+.16), w = vec2(.055,.022)*uTime; float a = textureLod(uNo, q*.075+w*.42, 0.).r, b = textureLod(uNo, q*.17+w*.8+a*.11, 0.).g, e = textureLod(uNo, q*.43+w*1.5+b*.08, 0.).g;
  float m = a*.95 + (1.-b)*.34 + (1.-e)*.13, lo = smoothstep(.62,1.02,m), rim = smoothstep(.60,.72,m)*smoothstep(.90,.72,m);
  c = mix(c*.85, vec3(.012,.018,.026), lo*.88); c += vec3(.10,.14,.17)*rim*(.35+.65*max(dot(d,uSunDir),0.));                    // torn lit edges
  c = mix(c, vec3(.075,.108,.132), .72*exp(-up*11.));                                                                            // rain haze on the horizon
  float az = atan(d.x,-d.z)-uBolt.x; az -= 6.28318*floor((az+3.14159)/6.28318); c += vec3(.42,.52,.78)*uFlash*exp(-az*az*2.6-up*up*9.)*(.25+1.1*rim+.5*(1.-lo));
  float bl = atan(d.x-.0,d.z)-uBeamA; bl -= 6.28318*floor((bl+3.14159)/6.28318); c += uBeamCol*.035*exp(-bl*bl*9.)*exp(-up*5.)*(.4+lo);   // clouds catch the turning light
  gl_FragColor = vec4(c, 1.); }`, { side: THREE.BackSide, depthWrite: false }, { uBolt: own.uBolt = { value: new THREE.Vector2(.5, 0) } }), { renderOrder: -10 });

  /* ---------- sea ---------- */
  const seaGeo = (n) => { const p = [], ix = [], at = (i) => { const u = i / n * 2 - 1; return Math.sign(u) * (Math.abs(u) * (BIG ? 64 : 34) + 330 * Math.abs(u) ** 5); };
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) p.push(at(i), 0, at(j) + CZ); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); } return geo(p, [], ix); };
  const seaG = [seaGeo(76), seaGeo(150)];
  const sea = put(seaG[1], shader(WAVES + 'varying vec3 vP; void main(){ vP = position; vP.y = seaH(vP.xz, uTime) + (' + f3(SEA) + '); gl_Position = projectionMatrix*viewMatrix*vec4(vP,1.); }', WAVES + /* glsl */`
varying vec3 vP;
void main(){ vec2 p = vP.xz; float t = uTime, d = pierD(p), dist = length(cameraPosition-vP), e = .10+dist*.012;
  float h = seaH(p,t), hx = seaH(p+vec2(e,0.),t), hz = seaH(p+vec2(0.,e),t); if (d < e*1.5) hx = hz = h;
  vec2 n1 = texture2D(uNo, p*.16+vec2(.03,-.05)*t).rg, n2 = texture2D(uNo, p*.47+vec2(-.05,-.09)*t).rg, n3 = texture2D(uNo, p*.052+vec2(.01,-.02)*t).rg; float fine = exp(-dist*.02);
  vec3 N = normalize(vec3((h-hx)/e + (n1.x-n2.y+.05)*.55*fine, 1., (h-hz)/e + (n2.x-n1.y+.05)*.55*fine)), V = normalize(cameraPosition-vP);
  float hn = clamp(h*.42+.15, 0., 1.), F = .03+.75*pow(1.-max(dot(N,V),0.), 5.);
  vec3 c = mix(vec3(.004,.016,.024), vec3(.026,.115,.118), hn*hn) * (1.+n1.x*.6);
  c += skyCol(reflect(-V,N))*F + vec3(.35,.45,.62)*uFlash*F;
  float lace = smoothstep(.34,.10,n2.y)+.7*smoothstep(.30,.08,n1.y), top = smoothstep(.50,.98,hn+(n3.x-.5)*.55);                        // foam: torn lace, thick on the crests
  float su = surge(p,t), rim = exp(-d*(1.5-.95*su))*(.55+.6*su), foam = clamp(top*(.22+lace) + rim*(.45+lace) + .22*lace*smoothstep(.25,.7,n3.x), 0., 1.);
  float b = beamAt(p); vec3 L = normalize(LAMP-vP);
  c = mix(c, vec3(.21,.27,.30)*(.7+.5*n2.x), foam*.85); c += uBeamCol*b*(foam*.13 + .022*hn + .40*pow(max(dot(N,normalize(L+V)),0.),90.));
  c = applyFog(c, vP, cameraPosition); gl_FragColor = vec4(c, 1.); }`), { renderOrder: -3 });

  /* ---------- pier: deck and sea wall ---------- */
  const deck = new THREE.PlaneGeometry(PIER.x * 2, PIER.z1 - PIER.z0).rotateX(-PI / 2).translate(0, 0, (PIER.z0 + PIER.z1) / 2); deck.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(12).fill(1), 3));
  if (!BIG) put(deck, wet('deck', { u: { uLit: own.uLit, uBlk: own.uBlk }, gloss: .45,
    pars: /* glsl */`uniform vec4 uLit, uBlk[${NBLK}]; float wPud, wGr; vec3 wRn;
vec3 rings(vec2 p, float t, float s){ vec2 i = floor(p); float h = h21(i+s), a = t*(.75+.5*h)+h*9., k = fract(a); i += floor(a)*vec2(7.,13.); vec2 c = fract(p)-.5-(vec2(h21(i+1.7),h21(i+4.3))-.5)*.5; float d = length(c), w = d-k*.27;
  float r = exp(-w*w*1500.)*(1.-k)*(1.-k)*smoothstep(.0,.12,k)*step(h21(i+8.1),.45); return vec3(c/max(d,.02)*r*sign(w), r); }`,
    color: /* glsl */`{ vec2 q = atmP.xz; float row = floor(q.y/1.12), l = 1.5+.5*h21(vec2(row,3.)), x = q.x/l+h21(vec2(row,9.)), id = h21(vec2(floor(x),row)); vec2 f = vec2(fract(x)*l, fract(q.y/1.12)*1.12), g = min(f, vec2(l,1.12)-f);
    float n = texture2D(uNo,q*.21).r, m = texture2D(uNo,q*.43+id).g, big = texture2D(uNo,q*.062+.31).r; wGr = 1.-smoothstep(.012,.045,min(g.x,g.y)+(m-.4)*.03);
    wPud = smoothstep(.50,.60, big*.75+n*.35-id*.05+wGr*.05); wRn = rings(q*2.3,uTime,0.)+rings(q.yx*3.1+5.,uTime,3.);
    diffuseColor.rgb = mix(vec3(.050,.064,.075), vec3(.090,.102,.106), id)*(.55+.55*n+.45*m); diffuseColor.rgb *= 1.-.72*wGr; diffuseColor.rgb *= mix(1.,.42,wPud);
    vec2 a = abs(q-vec2(0.,${f3(CZ)}))-vec2(5.,11.); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.035,.060,.030)*(.6+m), .7*smoothstep(-.55,.0,max(a.x,a.y)+(n-.5)*.5)*(1.-wPud)); }`,   // weed creeps in along the walls
    ro: 'roughnessFactor = mix(.40, .13, wPud) + .25*wGr*(1.-wPud);',
    normal: /* glsl */`{ vec2 g = wRn.xy*mix(.22,.6,wPud) + (texture2D(uNo,atmP.xz*.8+uTime*vec2(.05,.03)).rg-.5)*.05 + (1.-wPud)*(texture2D(uNo,atmP.xz*.37).rg-.5)*.12; normal = normalize(normal + (viewMatrix*vec4(g.x,0.,g.y,0.)).xyz); }`,
    // a disc in the dark must not give itself away: its coloured light and its mirror image fade with it
    sun: /* glsl */`vec3 sW = atmWindow(atmP), sD = sunAt(atmP); float best = 1e3, li = 1.; for (int i = 0; i < 4; i++) { float q = length(uDisc[i].xz-atmP.xz); if (q < best) { best = q; li = uLit[i]; } } vec3 sC = mix(sW, sD, li); reflectedLight.directDiffuse *= sC; reflectedLight.directSpecular *= sC;`,
    shade: /* glsl */`for (int i = 0; i < ${NBLK}; i++) { vec4 k = uBlk[i]; if (k.z <= 0.) continue; vec3 l = LAMP-atmP; vec2 m = (k.xy-atmP.xz)/l.xz, e = k.zw/abs(l.xz); float n = max(m.x-e.x,m.y-e.y), x = min(m.x+e.x,m.y+e.y); if (x > max(n,0.)) sh *= smoothstep(${f3(BLOCK_H - .25)},${f3(BLOCK_H + .12)},l.y*max(n,0.)); }
    { vec3 R = reflect(-bV,bN); vec3 rc = vec3(0.); for (int i = 0; i < 4; i++) { if (uDiscY[i].w < .01) continue; vec3 X = uDiscX[i].xyz, Y = uDiscY[i].xyz, n = cross(Y,X), rel = uDisc[i].xyz-atmP; float t = dot(rel,n)/dot(R,n); if (t < 0.) continue; vec3 q = R*t-rel; vec2 l = vec2(dot(q,X),dot(q,Y))/max(uDisc[i].w,.01); float r = length(l); if (r > 1.) continue;
      int k = int(uDiscX[i].w+.5); vec4 g = textureLod(uGlassTex, vec2(float(k%2),float(k/2))*.5+.25+l*.24, 2.5); rc += g.rgb*g.a*uLit[i]*uDiscY[i].w*(1.-smoothstep(.85,1.,r)); }
      reflectedLight.directSpecular += rc*mix(.10,.42,wPud) + uBeamCol*(b*sh*.10+.006)*wRn.z*mix(.4,1.,wPud); }` }), { receiveShadow: true, name: 'deck' });
  const STONE = /* glsl */`{ vec3 fn = normalize(cross(dFdx(atmP),dFdy(atmP))); vec2 q = abs(fn.y)>.6 ? atmP.xz : (abs(fn.x)>abs(fn.z) ? atmP.zy : atmP.xy); float n = texture2D(uNo,q*.45).r, f = texture2D(uNo,q*1.9).g, h = texture2D(uNo,q*.12+.2).r;
    diffuseColor.rgb *= .42+.5*f+.55*n; BRICK diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.020,.045,.018)*(.6+f), .85*smoothstep(.55,.85,n*.5+h*.3+.42*smoothstep(LOW1,LOW0,atmP.y))); diffuseColor.rgb *= mix(.45,1.,smoothstep(DARK0,DARK1,atmP.y)); }`;
  const stone = (k) => STONE.replace('BRICK', k ? '{ float r = floor(q.y/.62); vec2 g = vec2(fract(q.x/1.5+h21(vec2(r,2.)))*1.5, fract(q.y/.62)*.62); g = min(g, vec2(1.5,.62)-g); diffuseColor.rgb *= mix(.3,1.,smoothstep(.01,.06,min(g.x,g.y))); }' : '')
    .replace('LOW1', k ? '-.4' : '.6').replace('LOW0', k ? '-1.6' : '.0').replace('DARK0', k ? '-2.4' : '-.05').replace('DARK1', k ? '-.4' : '.3');
  const unit = new THREE.BoxGeometry(1, 1, 1), body = new Kit(), pz = (PIER.z0 + PIER.z1) / 2, pl = PIER.z1 - PIER.z0;
  body.add(unit, M4(0, -3.03, pz, PIER.x * 2, 6, pl), 0x59646a); for (const s of [-1, 1]) body.add(unit, M4(s * (PIER.x + .1), -.17, pz, .34, .3, pl + .5), 0x77848a); body.add(unit, M4(0, -.17, PIER.z0 - .1, PIER.x * 2 + .5, .3, .34), 0x77848a);
  for (const s of [-1, 1]) for (let i = 0; i < (BIG ? 13 : 6); i++) body.add(unit, M4(s * (PIER.x + .15), -3.2, (BIG ? -45 : -5) + i * 5.4, .8, 5.7, 1.1, 0, 0, s * .06), 0x4c575c);
  body.add(unit, M4(.1 - PIER.x, .45, 20, .5, .95, 8), 0x59646a); body.add(unit, M4(PIER.x - .1, .45, 20, .5, .95, 8), 0x59646a); body.add(unit, M4(0, .55, 23.9, PIER.x * 2 + .3, 1.1, .5), 0x59646a);   // parapet behind the player

  /* ---------- harbor walls: big worn blocks, 1 instanced draw ---------- */
  const cols = [0x64727a, 0x57646b, 0x707c80, 0x4d5a62, 0x626b69].map((c) => new THREE.Color(c)), tint = new THREE.Color(), list = [];
  const run = (len, at, seed) => { const r = mulberry32(seed); let y = 0; for (const ch of [.44, .37, .30]) { for (let s = -r() * .5; s < len;) { const l = .85 + r() * .75, a = Math.max(0, s), b = Math.min(len, s + l); s += l; if (b - a < .15) continue; const [x, z, yaw] = at((a + b) / 2); list.push([x, y + ch / 2, z, b - a - .02, ch * 1.02, .60 + r() * .07, 0, yaw + (r() - .5) * .02, (r() - .5) * .015, r()]); } y += ch - .01; }
    for (let s = 0; s < len;) { const l = Math.min(len - s, 1.1 + r() * .7), [x, z, yaw] = at(s + l / 2); list.push([x, y + .06, z, l - .015, .16, .72, (r() - .5) * .02, yaw, (r() - .5) * .015, r()]); s += l; } };
  if (!BIG) { run(22.6, (s) => [-5.34, YARD.z0 - .6 + s, PI / 2], 1); run(22.6, (s) => [5.34, YARD.z0 - .6 + s, PI / 2], 2); run(10.1, (s) => [-5.05 + s, YARD.z0 - .34, 0], 3); }
  const wallMat = wet('wall', { inst: true, rough: .5, color: stone(0) }), walls = new THREE.InstancedMesh(stoneGeo(1), wallMat, list.length); walls.frustumCulled = false; walls.matrixAutoUpdate = false; walls.receiveShadow = walls.castShadow = true; if (!BIG) G.add(walls);
  list.forEach((s, i) => { walls.setMatrixAt(i, M4(...s.slice(0, 9))); walls.setColorAt(i, tint.copy(cols[s[9] * 5 | 0]).multiplyScalar(.75 + .4 * ((s[9] * 37) % 1))); });
  put(body.geo(), wet('pier', { rough: .45, color: stone(1) }), { receiveShadow: true });

  /* ---------- iron rings, chains, seaweed, bollards, buoys on the wall ---------- */
  const trim = new Kit(), IRON = 0x3a2f2b, side = (s, z, y) => V(s * 5.02, y, z), tor = new THREE.TorusGeometry(.17, .032, 6, 14);
  if (!BIG) for (const s of [-1, 1]) for (let i = 0; i < 7; i++) { const z = -5 + i * 3.1; trim.add(tor, M4(s * 5.0, .56, z, 1, 1, 1, 0, PI / 2 + .1, 0), IRON); trim.add(unit, M4(s * 5.03, .74, z, .08, .13, .15), IRON); if (i % 2) { const p = []; for (let k = 0; k <= 10; k++) p.push(V(s * (4.99 - .03 * Math.sin(k)), .42 - Math.sin(k / 10 * PI) * .24, z + k * .31)); trim.tube(p, .028, .028, IRON, 5); } }
  if (!BIG) for (const x of [-3.4, 0, 3.4]) { trim.add(tor, M4(x, .56, -6.50), IRON); trim.add(unit, M4(x, .74, -6.53, .15, .13, .08), IRON); }
  const weed = (o, dir, len) => { const w = .035 + rnd() * .05, t = V(-dir.z, 0, dir.x), c = new THREE.Color().setHSL(.20 + rnd() * .12, .55, .055 + rnd() * .07), b = trim.p.length / 3, n = 4; for (let i = 0; i <= n; i++) { const k = i / n, a = Math.sin(k * 5 + o.z * 3) * .05, ww = w * (1 - k * .8) * (1 + .5 * (i & 1)); for (const s of [-1, 1]) { trim.p.push(o.x + dir.x * (.03 + .04 * Math.sin(k * 3)) + t.x * (a + s * ww), o.y - k * len, o.z + dir.z * (.03 + .04 * Math.sin(k * 3)) + t.z * (a + s * ww)); trim.n.push(dir.x, .35, dir.z); trim.c.push(c.r, c.g, c.b); } if (i < n) { const q = b + i * 2; trim.i.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } } };
  for (let c = 0; c < (BIG ? 0 : 26); c++) { const s = c & 1 ? 1 : -1, z = lerp(-6, 15, rnd()), f = c % 7 === 6; for (let i = 0; i < 9; i++) f ? weed(V(lerp(-4.5, 4.5, (c * .37) % 1) + rnd() * .6, .95 + rnd() * .12, -6.52), V(0, 0, 1), .3 + rnd() * .6) : weed(side(s, z + (rnd() - .5) * .8, .95 + rnd() * .12), V(-s, 0, 0), .3 + rnd() * .6); }
  for (let c = 0; c < (BIG ? 70 : 34); c++) { const s = c & 1 ? 1 : -1, z = lerp(YARD.z0 - .5, 23, rnd()); for (let i = 0; i < 7; i++) weed(V(s * (PIER.x + .3), -.05 - rnd() * .3, z + (rnd() - .5) * 1.2), V(s, 0, 0), .8 + rnd() * 1.3); }
  const cyl = new THREE.CylinderGeometry(1, 1, 1, 12), bollard = (K, x, y, z, k) => { K.add(cyl, M4(x, y + .2 * k, z, .15 * k, .4 * k, .15 * k), 0x2c2a2c); K.add(cyl, M4(x, y + .43 * k, z, .22 * k, .10 * k, .22 * k), 0x3b3636); K.add(new THREE.SphereGeometry(1, 10, 5, 0, 7, 0, PI / 2), M4(x, y + .47 * k, z, .2 * k, .09 * k, .2 * k), 0x3b3636); };
  for (const [x, z] of [[-5.75, 17.5], [5.75, 18.6], [-5.75, 21.5], [5.75, 22.2]]) { trim.move = shift(x, z); bollard(trim, x, .9, z, .9); }
  trim.move = [0, 0];
  const coil = (K, x, y, z, r) => { const p = []; for (let i = 0; i <= 60; i++) { const a = i * .42; p.push(V(x + Math.cos(a) * (r - i * .0016), y + .035 + Math.floor(a / 6.283) * .055, z + Math.sin(a) * (r - i * .0016))); } K.tube(p, .034, .034, 0x8d7450, 5); };
  const crate = (K, x, y, z, w, h, d, ry, r) => { const m = M4(x, y, z, 1, 1, 1, 0, ry, 0), a = (px, py, pz2, sx, sy, sz, c) => K.add(unit, m.clone().multiply(M4(px, py, pz2, sx, sy, sz)), c, .35, r), c0 = 0x34281f, c1 = 0x5b4632; a(0, h / 2, 0, w - .05, h - .04, d - .05, c0);
    for (const s of [-1, 1]) { for (const t of [-1, 1]) { a(s * (w / 2 - .045), h / 2, t * (d / 2 - .02), .09, h, .045, c1); a(s * (w / 2 - .02), h / 2, t * (d / 2 - .045), .045, h, .09, c1); a(0, h / 2 + t * (h / 2 - .045), s * (d / 2 - .02), w - .1, .09, .05, c1); a(s * (w / 2 - .02), h / 2 + t * (h / 2 - .045), 0, .05, .09, d - .1, c1); }
      a(0, h / 2, s * (d / 2 - .015), w - .16, .075, .045, c1); a(0, h - .01, s * (d / 2 - .05), w, .035, .1, c1); a(s * (w / 2 - .05), h - .01, 0, .1, .035, d, c1); a(s * w * .16, h - .012, 0, w * .26, .02, d - .1, 0x46372a); } };
  const back = new Kit(); back.move = shift(-4.6, 21.6); crate(back, -4.6, 0, 21.6, 1.2, .95, 1.1, .2, rnd); crate(back, -4.5, .95, 21.7, .8, .7, .8, .5, rnd); back.move = shift(4.4, 22.3); crate(back, 4.4, 0, 22.3, 1.1, .85, 1, -.3, rnd); back.move = shift(5.1, 21.6); coil(back, 2.7, 0, 21.6, .42);
  put(trim.geo(), wet('trim', { rough: .42, side: THREE.DoubleSide, color: 'diffuseColor.rgb *= .65+.7*texture2D(uNo,vec2(atmP.x+atmP.z,atmP.y)*1.7).g;' }));
  const TAR = '{ vec3 q = atmP; float g = texture2D(uNo,vec2((q.x+q.z)*2.6,q.y*.55)).g, n = texture2D(uNo,(q.xz+q.y)*.4).r; diffuseColor.rgb *= 1.0+1.3*g; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.034,.040,.048), .55*smoothstep(.45,.65,n+.12*sin(q.y*9.))); diffuseColor.rgb *= mix(.5,1.,smoothstep(-.05,.3,q.y)); }';
  const tarMat = wet('tar', { rough: .34, color: TAR }); put(back.geo(), tarMat, { receiveShadow: true });

  /* near side: iron posts and a slack rope, out of the way in 3rd person */
  const rk = new Kit(); { const X = [-5.2, -1.75, 1.75, 5.2]; for (const x of X) { rk.add(cyl, M4(x, .52, 15.62, .06, 1.1, .06), 0x3a3332); rk.add(new THREE.SphereGeometry(.1, 10, 6), M4(x, 1.1, 15.62), 0x4b4240); } for (let k = 0; k < 3; k++) { const p = []; for (let i = 0; i <= 12; i++) { const t = i / 12; p.push(V(lerp(X[k], X[k + 1], t), 1.0 - Math.sin(t * PI) * .11, 15.62)); } rk.tube(p, .035, .035, 0x9a8058, 6); } }
  const rail = BIG ? null : put(rk.geo(), tarMat, { name: 'near-rail' }), railSeen = () => { if (rail) rail.visible = !(ctx.view === 'third' && (ctx.state === 'aim' || ctx.state === 'draw')); };

  /* ---------- blockers: tarred crates, or a stone block with iron bollards ---------- */
  const blk = new THREE.Group(); G.add(blk); const blkMesh = put(new THREE.BufferGeometry(), tarMat, { castShadow: true, receiveShadow: true }, blk); let nBlk = 0;
  function buildBlocks() { if (BIG) return;                  // arena.js draws the hall walls
    const K = new Kit(), bs = (ctx.stage?.blocks || []).slice(0, NBLK); nBlk = bs.length; own.uBlk.value.forEach((v) => v.set(0, 0, 0, 0));
    bs.forEach((b, i) => { const lx = b.w >= b.h, L = lx ? b.w : b.h, T = lx ? b.h : b.w, cx = b.x + b.w / 2, cz = b.z + b.h / 2, r = mulberry32(60 + i), ry = lx ? 0 : PI / 2, at = (s) => [lx ? cx + s : cx, lx ? cz : cz + s]; own.uBlk.value[i].set(cx, cz, b.w / 2, b.h / 2);
      if (i % 2 === 0) { for (let row = 0; row < 2; row++) { const n = Math.max(1, Math.round(L / (row ? 1.0 : .8))), w = L / n; for (let k = 0; k < n; k++) { const [x, z] = at(-L / 2 + w * (k + .5)); crate(K, x, row * .875, z, w - .015, .87, T, ry, r); } } const [x, z] = at(L * .2); coil(K, x, BLOCK_H, z, Math.min(.2, T * .42)); }
      else { const n = Math.max(1, Math.round(L / 1.1)), w = L / n; for (let k = 0; k < n; k++) for (let row = 0; row < 2; row++) { const [x, z] = at(-L / 2 + w * (k + .5)); K.add(stoneGeo(3 + row), M4(x, .32 + row * .63, z, w - .01, .65, T * 1.01, 0, ry, 0), 0x6b777c, .3, r); } K.add(unit, M4(cx, 1.31, cz, L, .12, T, 0, ry, 0), 0x4a4543); for (let k = 0; k < Math.max(1, Math.round(L / .75)); k++) { const m = Math.max(1, Math.round(L / .75)), [x, z] = at(-L / 2 + L / m * (k + .5)); bollard(K, x, 1.36, z, .74); } } });
    blkMesh.geometry.dispose(); blkMesh.geometry = nBlk ? K.geo() : new THREE.BufferGeometry(); blkMesh.visible = nBlk > 0; }
  buildBlocks();

  /* ---------- lighthouse on its cliff, sea rocks ---------- */
  const lh = new Kit(), rocks = new Kit(), rg = [1, 2, 3, 4].map(rockGeo), LX = LAMP.x, LZ = LAMP.z;
  const rock = (x, y, z, sx, sy, sz, k) => rocks.add(rg[k & 3], M4(x, y, z, sx, sy, sz, 0, k * 1.7, 0), [0x262d32, 0x2d353a, 0x21282d][k % 3], .3, rnd);
  rock(LX, -1.6, LZ, 4.6, 5.2, 4.4, 0); rock(LX - 4, -2, LZ - 2.5, 4.6, 4.6, 5, 1); rock(LX + 2.6, -2.4, LZ - 3.2, 3.6, 4, 4, 2); rock(LX - 1.5, -2.6, LZ + 4, 3, 3.3, 3, 3); rock(LX - 6, -3, LZ + 3, 3.4, 3.2, 3, 4); rock(LX + 1, -2.4, LZ - 7, 5, 4, 4, 5);
  [[11, -14, 2.4, 3], [14.5, -19, 3.4, 5.6], [9.5, -23, 1.8, 2.6], [22, -34, 4, 8], [-27, -30, 5, 7], [12.5, 2, 1.5, 1.7], [15, 6, 2.1, 2.6], [-12, 6, 1.8, 2.2], [-15, 11, 2.6, 3.4], [-19, -6, 3, 4], [30, -8, 4, 5], [-10.5, 26, 2, 2.4], [13, 30, 3, 3.6]].forEach(([x, z, r, h], i) => { const [a, b] = spread(x, z); rock(a, SEA - .4, b, r, h, r * .9, i + 6); });
  { const ty = 1.6, th = 10.4, R = (k) => lerp(1.75, 1.12, k) + .22 * (1 - k) ** 4, n = 7; for (let i = 0; i < n; i++) lh.add(new THREE.CylinderGeometry(R((i + 1) / n), R(i / n), th / n, 20, 1, true), M4(LX, ty + th * (i + .5) / n, LZ), i & 1 ? 0x7d2f28 : 0xbfc4be);
    lh.add(cyl, M4(LX, ty + .1, LZ, 2.3, .9, 2.3), 0x7b868a); lh.add(cyl, M4(LX, ty + th + .05, LZ, 1.62, .2, 1.62), 0x59636a); for (let i = 0; i < 16; i++) { const a = i / 16 * 2 * PI; lh.add(unit, M4(LX + Math.cos(a) * 1.54, ty + th + .5, LZ + Math.sin(a) * 1.54, .045, .8, .045), 0x23272b); } const t2 = new THREE.TorusGeometry(1.54, .035, 5, 28).rotateX(PI / 2); lh.add(t2, M4(LX, ty + th + .9, LZ), 0x23272b); lh.add(t2, M4(LX, ty + th + .55, LZ), 0x23272b);
    for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * 2 * PI; lh.add(unit, M4(LX + Math.cos(a) * .93, LAMP.y + .02, LZ + Math.sin(a) * .93, .07, 1.9, .07, 0, -a, 0), 0x23272b); } lh.add(new THREE.ConeGeometry(1.25, .95, 16), M4(LX, LAMP.y + 1.45, LZ), 0x7d2f28); lh.add(new THREE.SphereGeometry(.17, 10, 6), M4(LX, LAMP.y + 2.02, LZ), 0x33383c); lh.add(cyl, M4(LX, LAMP.y + 2.5, LZ, .025, .9, .025), 0x23272b);
    // keeper's house
    lh.add(unit, M4(LX - 3.6, 2.8, LZ - 1.2, 2.7, 2, 2.4, 0, .35, 0), 0x8d9490); lh.add(new THREE.CylinderGeometry(.01, 1, 1, 4), M4(LX - 3.6, 4.4, LZ - 1.2, 2.25, 1.3, 2.1, 0, .35 + PI / 4, 0), 0x3b3f46); }
  // far headland with a sleeping harbor town
  for (const [x, z, sx, sy] of [[70, -150, 60, 15], [120, -120, 50, 20], [-110, -170, 80, 13], [-160, -60, 60, 12], [40, 190, 90, 14]]) rocks.add(rg[1], M4(x, -5, z, sx, sy, 24), 0x20282e);
  put(rocks.geo(), wet('rock', { rough: .72, gloss: .12, normal: '{ vec3 q = atmP*.33; vec3 g = vec3(texture2D(uNo,q.zy).r+texture2D(uNo,q.xz*2.3).g*.6, texture2D(uNo,q.xz+.3).r+texture2D(uNo,q.xy*2.1).g*.6, texture2D(uNo,q.xy+.6).r+texture2D(uNo,q.zy*2.2).g*.6)-.72; normal = normalize(normal + (viewMatrix*vec4(g*.9*exp(-length(cameraPosition-atmP)*.012),0.)).xyz); }', color: '{ float n = texture2D(uNo,(atmP.xz+atmP.y*.7)*.23).r, f = texture2D(uNo,(atmP.zy+atmP.x)*.6).g; diffuseColor.rgb *= .35+.7*n+.5*f; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.02,.04,.018), .7*smoothstep(.5,-1.6,atmP.y+n)); }' }));
  put(lh.geo(), wet('tower', { rough: .5, color: '{ float n = texture2D(uNo,vec2(atan(atmP.x-LAMP.x,atmP.z-LAMP.z)*.5,atmP.y*.09)).r, f = texture2D(uNo,vec2(atan(atmP.x-LAMP.x,atmP.z-LAMP.z)*1.6,atmP.y*.5)).g; diffuseColor.rgb *= .45+.6*n+.35*f; }' }));

  /* small lights: lamp, tower windows, harbor town. One draw of billboards: xyz size, kind */
  { const p = [], c = [], d = [], ix = [], add = (x, y, z, s, k, r) => { const b = p.length / 3; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { p.push(x, y, z); c.push(u, v); d.push(s, k, r); } ix.push(b, b + 1, b + 2, b, b + 2, b + 3); };
    add(LX, LAMP.y, LZ, 5.2, 1, 0); for (const [y, a] of [[4.2, .5], [7.0, .75], [9.7, .35]]) { const r = lerp(1.8, 1.2, (y - 1.6) / 10.4) + .1; add(LX + Math.sin(a) * r, y, LZ + Math.cos(a) * r, .55, 0, y); } add(LX - 2.75, 2.9, LZ + .35, .7, 0, 2);
    for (let i = 0; i < 26; i++) { const x = 38 + rnd() * 66; add(x, 1 + rnd() * 6, -124 + rnd() * 6, 1.1 + rnd() * .9, 0, rnd() * 9); }
    put(geo(p, [['aC', c, 2], ['aD', d, 3]], ix), shader(`attribute vec2 aC; attribute vec3 aD; varying vec2 vC; varying vec3 vK; void main(){ vC = aC; vec3 v = cameraPosition-position; float tow = atan(v.x,v.z)-uBeamA; tow -= 6.28318*floor((tow+3.14159)/6.28318); float g = exp(-tow*tow*7.);
      vK = aD.y > .5 ? vec3(1.,.90,.62)*(1.1+1.5*g) : vec3(1.,.62,.24)*(1.+.12*sin(uTime*3.+aD.z*5.)); float s = aD.x*(aD.y > .5 ? 1.+.45*g : 1.); vec4 q = viewMatrix*vec4(position,1.); q.xy += aC*s; q.z += .6; gl_Position = projectionMatrix*q; }`,
    'varying vec2 vC; varying vec3 vK; void main(){ float r = dot(vC,vC), f = max(1.-r,0.); gl_FragColor = vec4(vK*(f*f*f*.32 + exp(-r*46.)*2.4), 1.); }', { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), { renderOrder: 5 }); }

  /* ---------- the beam: soft sheets fanned out of the lamp ---------- */
  { const p = [], a = [], ix = [], NS = 18, NR = 16; for (const [e, w] of [[.03, 1.5], [.14, 1.0], [.27, .9], [.42, .9], [.60, .8], [.80, .7]]) { const b = p.length / 3; for (let j = 0; j <= NR; j++) for (let i = 0; i <= NS; i++) { p.push(i / NS * 2 - 1, j / NR, e); a.push(w); if (i < NS && j < NR) { const q = b + j * (NS + 1) + i; ix.push(q, q + NS + 1, q + 1, q + 1, q + NS + 1, q + NS + 2); } } }
    put(geo(p, [['aW', a, 1]], ix), shader(/* glsl */`attribute float aW; varying vec3 vP; varying vec4 vK;
void main(){ float az = uBeamA+position.x*${f3(H * 1.18)}, T = tan(position.z), R = .9+pow(position.y,1.4)*min(150., (LAMP.y+1.5)/T); vec3 d = vec3(sin(az),-T,cos(az)), n = normalize(vec3(sin(az)*T,1.,cos(az)*T)); vP = LAMP+d*R; vec3 v = cameraPosition-vP; float l = length(v);
  vK = vec4(position.x, aW*smoothstep(.02,.45,abs(dot(v/l,n)))*smoothstep(1.5,9.,l)/(1.+R*.045), position.z, R); gl_Position = projectionMatrix*viewMatrix*vec4(vP,1.); }`, /* glsl */`varying vec3 vP; varying vec4 vK;
void main(){ float e = max(1.-vK.x*vK.x,0.), n = texture2D(uNo,vec2(vK.x*.35+vK.z,vK.w*.012-uTime*.05)).r, m = texture2D(uNo,vP.xz*.07+vec2(uTime*.06,vP.y*.1)).r;
  float k = e*sqrt(e)*(.35+.65*n+.5*m)*vK.y*smoothstep(-.1,2.6,vP.y)*exp(-vK.w*.012); vec2 y = smoothstep(${BIG ? `vec2(${f3(YARD.x1 + 1.5)},${f3(YARD.h / 2 + 1.5)}),vec2(${f3(YARD.x1 - .5)},${f3(YARD.h / 2 - .5)})` : 'vec2(6.5,12.5),vec2(4.5,10.5)'},abs(vP.xz-vec2(0.,${f3(CZ)}))); k *= mix(1.,${BIG ? '.3' : '.45'},y.x*y.y);      // thin over the yard: the glass stays clear
  gl_FragColor = vec4(uBeamCol*k*.052, 1.); }`, { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }), { renderOrder: 7, name: 'beam' }); }

  /* ---------- rain and spray: GPU only ---------- */
  const quads = (n) => { const q = new THREE.PlaneGeometry(2, 2), g = new THREE.InstancedBufferGeometry(), a = new Float32Array(n * 4); for (let i = 0; i < a.length; i++) a[i] = rnd(); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('aR', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = n; return g; };
  const soft = { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending };
  const rain = put(quads(1500), shader(/* glsl */`attribute vec4 aR; varying vec2 vU; varying vec3 vC;
void main(){ vec3 box = vec3(30.,24.,34.), vel = vec3(4.2+aR.w,-17.-4.*aR.w,1.6), fw = -vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]), o = cameraPosition+fw*15.; vec3 p = o+mod(aR.xyz*box+vel*uTime-o,box)-box*.5, v = cameraPosition-p; float l = length(v); vec3 d = normalize(vel), x = normalize(cross(d,v)); float w = max(.007,l*.0009);
  vec2 k = abs(p.xz-vec2(0.,${f3(pz)}))-vec2(${f3(PIER.x)},${f3(pl / 2)}); float ok = smoothstep(5.,9.,l)*smoothstep(19.,12.,abs(dot(v,fw)-(-15.)))*step(max(k.x,k.y) < 0. ? .3 : -1.4, p.y);
  vU = position.xy; vC = (vec3(.10,.135,.165)+uSkyCol*.12+uBeamCol*.13*beamAt(p.xz)+vec3(.1,.12,.16)*uFlash)*ok*(.35+.65*aR.w); p += x*position.x*w+d*position.y*(.22+.2*aR.w); gl_Position = projectionMatrix*viewMatrix*vec4(p,1.); }`,
  'varying vec2 vU; varying vec3 vC; void main(){ gl_FragColor = vec4(vC*(1.-abs(vU.x))*(1.-vU.y*vU.y)*.75, 1.); }', soft), { renderOrder: 9 });
  const spray = put(quads(420), shader(/* glsl */`attribute vec4 aR; varying vec2 vU; varying vec4 vC;
void main(){ float b = floor(aR.x*13.), T = 3.1+fract(b*.618)*2.4, a = uTime/T+fract(b*.377), c = floor(a), h = h21(vec2(b,c)), t = (a-c)*T-aR.y*.35, life = 1.1+aR.z*.9, k = clamp(t/life,0.,1.), sd = b < 5. ? -1. : 1.;       // 13 bursts, each at a new place every time
  vec3 o = b < 10. ? vec3(sd*${BIG ? f3(PIER.x + .35) : '6.5'},-1.2,mix(${BIG ? f3(YARD.z0) : '-6.'},21.,h)) : vec3(mix(${BIG ? '-16.,17.' : '-3.5,6.'},h),-1.2,${BIG ? f3(PIER.z0 - .45) : '-8.1'}), n = b < 10. ? vec3(sd,0.,0.) : vec3(0.,0.,-1.), s = n.zyx; float g = (aR.w-.5)*2., up = (3.2+4.3*aR.z)*(1.-.45*abs(g));
  vec3 p = o+n*(.15+aR.y*1.5*t+.3*t)+s*g*(1.1+1.5*t)+vec3(0.,up*t-4.6*t*t,0.); float sz = (.16+.5*aR.y*aR.y)*(.6+1.5*k); if (t <= 0. || k >= 1.) sz = 0.;
  vec4 q = viewMatrix*vec4(p,1.); q.xy += position.xy*sz; vU = position.xy; vC = vec4((vec3(.13,.175,.20)+uBeamCol*.10*beamAt(p.xz)+vec3(.12,.15,.2)*uFlash)*pow(1.-k,1.3)*smoothstep(1.5,5.,-q.z), aR.w); gl_Position = projectionMatrix*q; }`,
  'varying vec2 vU; varying vec4 vC; void main(){ float r = dot(vU,vU), n = texture2D(uNo,vU*.16+vC.a*7.).g, f = max(1.-r,0.); gl_FragColor = vec4(vC.rgb*f*(.25+1.6*smoothstep(.45,.08,n)), 1.); }', soft), { renderOrder: 8 });

  /* ---------- rune plates: dim iron-blue until the light or a bounce wakes them ---------- */
  const runeXYZ = new Float32Array(NRUNE * 3);
  if (!BIG) { const K = new Kit(), p = [], uv = [], idd = [], ix = []; let id = 0;
    const plate = (x, z, ry) => { const m = new THREE.Matrix4().makeRotationY(ry).setPosition(x, 1.14, z).multiply(M4(0, 0, 0, 1, 1, 1, -.80, 0, 0)); K.add(unit, m.clone().multiply(M4(0, 0, 0, .84, .72, .08)), 0x49565c, .25, rnd); const b = p.length / 3, k = (id * 7 + 3) % 32, u = (k % 8) / 8, v = 1 - (k >> 3) / 4;
      for (const [a, c] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const q = V(a * .33, c * .33, .05).applyMatrix4(m); p.push(q.x, q.y, q.z); uv.push(u + (a + 1) / 16, v - .25 + (c + 1) / 8); idd.push(id); } ix.push(b, b + 1, b + 2, b, b + 2, b + 3); const q = V(0, 0, .055).applyMatrix4(m); runeXYZ.set([q.x, q.y, q.z], id * 3); id++; };
    for (const s of [-1, 1]) for (let i = 0; i < RUNES_SIDE; i++) plate(s * 5.08, YARD.z0 + .5 + i, -s * PI / 2); for (let i = 0; i < RUNES_FAR; i++) plate(-4.5 + i, -6.58, 0);      // ids L, R, F
    put(K.geo(), wet('slate', { rough: .3, color: 'diffuseColor.rgb *= .6+.7*texture2D(uNo,(atmP.xz+atmP.y)*1.3).g;' }));
    put(geo(p, [['uv', uv, 2], ['aI', idd, 1]], ix), shader(`attribute float aI; varying vec2 vU; varying float vG; uniform float uRune[${NRUNE}],uPull; void main(){ vU=uv; vG=.13+.03*sin(uTime*1.3+aI*1.7)+1.15*beamAt(position.xz)+uPull*(.18+.12*sin(uTime*5.-aI*.8))+1.7*uRune[int(aI+.5)]; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`,
      `uniform sampler2D uAt; varying vec2 vU; varying float vG; void main(){ vec2 m=texture2D(uAt,vU).rg; vec3 c=mix(vec3(${TEAL}),vec3(.85,1.,.8),clamp(vG*.09-.12,0.,.7)); gl_FragColor=vec4((c*m.r*3.+c*m.g*.8)*vG,1.); }`, { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2 }, { uAt: { value: markAtlas() }, uRune: own.uRune, uPull: own.uPull }), { renderOrder: 6 }); }

  /* Big: arena.js draws the floor and the turning light on it (beamOn: the same formula, uniforms and lamp place) */

  /* ---------- live ---------- */
  const target = new Float32Array(NRUNE), delay = new Float32Array(NRUNE).fill(-1), amp = new Float32Array(NRUNE), rv = own.uRune.value, base0 = { L: 0, R: RUNES_SIDE, F: RUNES_SIDE * 2 };
  const calm = !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  let pull = 0, rise = 1, riseV = 1, pend = false, off = 0, last = A0, open = 0, bolt = -3, boltN = 0;
  const slot = (w, i) => (w in base0 ? base0[w] + clamp(i | 0, 0, (w === 'F' ? RUNES_FAR : RUNES_SIDE) - 1) : -1), queue = (id, t, a) => { if (delay[id] < 0 || a > amp[id]) { delay[id] = t; amp[id] = a; } };
  bus.on('bounce', (e) => { if (BIG || e.kind !== 'wall') return; const w = e.wall, p = e.pos, n = w === 'F' ? RUNES_FAR : RUNES_SIDE, i = clamp(Math.floor(w === 'F' ? p.x - YARD.x0 : p.z - YARD.z0), 0, n - 1), id = slot(w, i); if (id < 0) return;
    target[id] = 1.05; queue(id, 0, 4.2); for (let k = 1; k < 6; k++) for (const s of [-1, 1]) if (i + s * k >= 0 && i + s * k < n) queue(id + s * k, k * .06, 1.5 * Math.pow(.62, k - 1)); });
  bus.on('end', (e) => { if (e?.win) for (let i = 0; i < NRUNE; i++) queue(i, i * .035, 1.6); });
  bus.on('draw', (e) => { pull = e?.pull || 0; }); bus.on('cancel', () => { pull = 0; }); bus.on('release', () => { pull = 0; });
  const clock = () => ctx.stage?.t ?? ctx.time;                                              // admin default: page time until the rules give a clock
  const pace = () => { turn = 2 * PI / (ctx.stage?.twist?.beam?.period || B.period); }; pace();
  bus.on('stage', () => { pace(); target.fill(0); pend = true; riseV = -1; off = wrap(last - beamAngle(clock())); if (!nBlk) { buildBlocks(); pend = false; rise = 0; riseV = 1; } });   // new clock: the light glides to its new place
  bus.on('view', railSeen); bus.on('state', railSeen); railSeen();
  const shown = () => ctx.state === 'flight' || ctx.state === 'regrow';
  function discLit(i) { const d = ctx.stage?.discs?.[i]; return !d || shown() ? 1 : Math.max(open, beamLit(d.x, d.z, clock())); }

  function setTier(t) { rain.geometry.instanceCount = [450, 750, 1500, 1500][t] ?? 1500; spray.geometry.instanceCount = [160, 220, 420, 420][t] ?? 420; sea.geometry = seaG[t > 1 ? 1 : 0]; }
  setTier(ctx.tier ?? 2);
  return {
    group: G, setTier, discLit,
    runePos(wall, idx, out = new THREE.Vector3()) { const id = BIG ? -1 : slot(wall, idx); return id < 0 ? out.set(YARD.x0 + .5 + idx, AH, YARD.z1) : out.set(runeXYZ[id * 3], runeXYZ[id * 3 + 1], runeXYZ[id * 3 + 2]); },
    update(dt) {
      off *= Math.exp(-dt * 3.5); last = BU.uBeamA.value = wrap(beamAngle(clock()) + off);
      open = shown() ? 1 : Math.max(0, open - dt / .5); const L = own.uLit.value; L.set(discLit(0), discLit(1), discLit(2), discLit(3));
      // far lightning: one slow swell of light, 8 s apart or more
      if (ctx.reduced || calm) BU.uFlash.value = 0; else { bolt += dt; if (bolt > 8.5) { bolt = 0; boltN++; own.uBolt.value.x = [.6, -1.1, .15, 1.5][boltN & 3]; } BU.uFlash.value = bolt > 0 && bolt < 2.4 ? .42 * Math.sin(bolt / 2.4 * PI) ** 2 : 0; }
      const k = 1 - Math.exp(-dt * 3.2); for (let i = 0; i < NRUNE; i++) { if (delay[i] >= 0) { delay[i] -= dt; if (delay[i] < 0) { rv[i] = Math.max(rv[i], amp[i]); amp[i] = 0; } } rv[i] += (target[i] - rv[i]) * k; }
      if (riseV < 0) { rise = Math.max(0, rise - dt / .3); if (rise === 0) { if (pend) buildBlocks(); pend = false; riseV = 1; } } else if (rise < 1) rise = Math.min(1, rise + dt / .85);
      const up = rise < 1 && riseV > 0 ? 1 - Math.pow(1 - rise, 3) * Math.cos(rise * 7) : rise; blkMesh.position.y = Math.min(.02, (up - 1) * SINK); blkMesh.updateMatrix(); blk.visible = rise > .002;
      own.uPull.value += ((pull || ctx.aim?.pull || 0) - own.uPull.value) * Math.min(1, dt * 10); railSeen();
    },
  };
}
export default createWorld;

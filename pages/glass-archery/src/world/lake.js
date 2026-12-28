// Frozen lake (level id lake), night. Clear black ice with cracks, bubbles and light below, aurora in the sky and in the ice,
// walls of cut ice with light inside, frosted pines, white mountains, two warm cabins, slow snow.
// Self contained: the rune light also lives in the wall blocks and in the ice mirror, so the plates are built here, not in world-kit.
import * as THREE from 'three';
import { WORLD, YARD, AH, BLOCK_H, MARKS, RUNES_SIDE, RUNES_FAR, BIG, mulberry32, noise2, clamp } from '../layout.js';
import { spread, shift, spreadGeo } from '../spread.js';
import { PI, V, lerp, ss, noiseTex, canvas, Kit, M4, stoneGeo, SHADE, NSHADE } from '../field-land.js';

const NRUNE = RUNES_SIDE * 2 + RUNES_FAR, NBLK = 3, CEN = 4, SINK = BLOCK_H + .2, TILE = 7;
const g3 = (a) => `vec3(${a.map((v) => v.toFixed(4)).join(',')})`;

/* ---------- shape of the lake ---------- */
// shore radius round (0, CEN) by bearing in degrees: 0 = straight ahead, + = right. Open water ahead left, near shore ahead right.
const SHORE = [[-180, 24], [-135, 21], [-90, 15], [-66, 19], [-46, 40], [-22, 100], [5, 88], [21, 25], [38, 21], [62, 18], [90, 14.5], [135, 20], [180, 24]];
function shoreR(a) {
  const d = a * 180 / PI; let i = 0; while (i < SHORE.length - 2 && d > SHORE[i + 1][0]) i++;
  const [a0, r0] = SHORE[i], [a1, r1] = SHORE[i + 1], seam = ss(PI, PI - .5, Math.abs(a));
  return lerp(r0, r1, ss(a0, a1, d)) * (1 + .12 * (noise2(a * 5 + 40, 3, 7) - .5) * seam + .05 * (noise2(a * 17 + 90, 5, 7) - .5) * seam);
}
const bearing = (x, z) => Math.atan2(x, CEN - z);
function landH(x, z, d) {     // d = metres behind the shore line
  if (d < 0) return Math.max(-1.2, d * .3);
  return .55 * ss(0, 1.4, d) + .8 * ss(1, 8, d) + .7 * (noise2(x * .16 + 50, z * .16 + 50, 4) - .4) * ss(1, 7, d) + ss(16, 110, d) * (3 + 10 * noise2(x * .03 + 20, z * .03 + 20, 6));
}
const landAt = (x, z) => landH(x, z, Math.hypot(x, z - CEN) - shoreR(bearing(x, z)));

/* ---------- pictures ---------- */
// r: crack line, g: soft white of the crack sheet, b: trapped bubbles. Tiles.
function crackTex(rnd) {
  const S = 1024, [c, g] = canvas(S, S); g.fillStyle = '#000'; g.fillRect(0, 0, S, S); g.globalCompositeOperation = 'lighter'; g.lineCap = g.lineJoin = 'round';
  const wrap = (x0, y0, x1, y1, f) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { if (x1 + i * S < 0 || x0 + i * S > S || y1 + j * S < 0 || y0 + j * S > S) continue; g.save(); g.translate(i * S, j * S); f(); g.restore(); } };
  const crack = (x, y, a, len, w, lvl) => {
    const p = [[x, y]]; let b = a; for (let s = 0; s < len;) { const l = 14 + rnd() * 46; b += (rnd() - .5) * .75; b = lerp(b, a, .35); x += Math.cos(b) * l; y += Math.sin(b) * l; p.push([x, y]); s += l;
      if (lvl < 2 && rnd() < .24) crack(x, y, b + (rnd() < .5 ? -1 : 1) * (.5 + rnd() * .8), len * (.18 + rnd() * .3), w * .6, lvl + 1); }
    const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]);
    wrap(Math.min(...xs) - 30, Math.min(...ys) - 30, Math.max(...xs) + 30, Math.max(...ys) + 30, () => { for (let i = 1; i < p.length; i++) { const k = 1 - .8 * i / p.length;
      for (const [col, ww] of [[`rgba(0,${46 * k | 0},0,1)`, w * 8], [`rgba(0,${150 * k | 0},0,1)`, w * 2.6], [`rgba(${90 + 165 * k | 0},0,0,1)`, w * (.9 + .8 * k)]]) { g.strokeStyle = col; g.lineWidth = ww; g.beginPath(); g.moveTo(...p[i - 1]); g.lineTo(...p[i]); g.stroke(); } } });
  };
  for (let i = 0; i < 6; i++) crack(rnd() * S, rnd() * S, rnd() * 6.28, 620 + rnd() * 700, 2.6 + rnd() * 2.4, 0);
  for (let i = 0; i < 9; i++) crack(rnd() * S, rnd() * S, rnd() * 6.28, 120 + rnd() * 220, 1.4 + rnd(), 1);
  for (let k = 0; k < 15; k++) { const cx = rnd() * S, cy = rnd() * S, R = 30 + rnd() * 90, n = 8 + rnd() * 26 | 0;       // bubbles stand in flocks
    for (let i = 0; i < n; i++) { const a = rnd() * 6.28, d = Math.sqrt(rnd()) * R, x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d, r = 1.6 + rnd() ** 3 * 13; wrap(x - r, y - r, x + r, y + r, () => { g.fillStyle = 'rgb(0,0,70)'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.strokeStyle = 'rgb(0,0,170)'; g.lineWidth = 1.3; g.stroke(); }); } }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
function markAtlas() {        // 8 x 4 glyphs. r: line, g: halo
  const [c, g] = canvas(1024, 512); g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 512); g.lineCap = g.lineJoin = 'round';
  MARKS.forEach((m, i) => { g.save(); g.translate((i % 8) * 128 + 64, (i >> 3) * 128 + 64); g.scale(1.12, 1.12); const p = new Path2D(m);
    g.globalCompositeOperation = 'lighter'; g.strokeStyle = '#0f0'; g.shadowColor = '#0f0'; g.shadowBlur = 14; g.lineWidth = 5; g.globalAlpha = .55; g.stroke(p); g.shadowBlur = 0; g.globalAlpha = 1; g.strokeStyle = '#f00'; g.lineWidth = 5.5; g.stroke(p); g.restore(); });
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
}

/* ---------- shared shader parts ---------- */
const K = WORLD.sky, CYAN = 'vec3(.16,.92,1.)';
const CABINS = [[10.6, -19.6, -.42, 1], [-25, -20, .75, 1.25]];     // x, z, turn, size
// Big: the lake's picture is the small one spread round the arena. Heights are read at the small anchor, things are moved whole.
const LAMPS = CABINS.map(([x, z, ry, s]) => { const f = 3.1 * s, [dx, dz] = shift(x, z); return [x + Math.sin(ry) * f + dx, landAt(x, z) + 1.35 * s, z + Math.cos(ry) * f + dz]; });
const LIB = /* glsl */`
uniform sampler2D uNo;
float N(vec2 p){ return texture2D(uNo,p).r; }
float N0(vec2 p, float l){ return textureLod(uNo,p,l).r; }
// curtains of light: a wavy ribbon seen through a slab of air, green foot, violet head
vec3 aurora(vec3 d, float n){
  if (d.y < .015) return vec3(0.);
  vec3 c = vec3(0.); float t = uTime;
  for (float i = 0.; i < n; i++) { float k = (i+.5)/n, h = (.70+k*.62)/(d.y*1.5+.14); vec2 q = d.xz*h;
    float w = .045+.55/n, s1 = sin(q.x*1.5+t*.050+.4), a = q.y+1.42-.34*s1-.17*sin(q.x*3.4-t*.083)-.05*sin(q.x*8.+t*.21),      // the great one, ahead
      b = q.x*.55+q.y+.42-.16*sin(q.x*3.1-q.y+t*.071)-.05*sin(q.x*7.+t*.15), e = q.y-1.55-.4*sin(q.x*1.2-t*.045), g = q.y+2.75-.5*sin(q.x*.9-t*.04+2.);   // overhead, behind, far
    float ry = .16+1.6*(.45*N0(vec2(q.x*.33+t*.0035,.2+t*.002),1.)+.75*smoothstep(.25,.8,N0(vec2(q.x*1.1-t*.006,.55),1.)))*N0(vec2(q.x*.083-t*.002,.7),1.)*2.;                                             // rays, bright and dim stretches
    float r = (exp(-a*a/(w*w))*1.25+exp(-b*b/(w*w)*1.4)*.8+exp(-e*e/(w*w)*.6)+exp(-g*g/(w*w)*.35)*.5)*ry;
    vec3 col = mix(vec3(.08,1.,.42), vec3(.06,.72,.70), smoothstep(.18,.60,k)); col = mix(col, vec3(.52,.20,.95), smoothstep(.42,1.,k));
    c += col*r*smoothstep(0.,.10,k)*(1.-k*k*.75); }
  return c/n*smoothstep(.015,.16,d.y)*(1.15-.35*smoothstep(.3,.9,d.y)); }
vec3 nightSky(vec3 d){ float h = max(d.y,0.), s = max(dot(d,uSunDir),0.);
  vec3 c = mix(${g3(K.hor)}*.46, ${g3(K.mid)}*.62, smoothstep(0.,.22,h)); c = mix(c, ${g3(K.zen)}, smoothstep(.16,.85,h)); return c + vec3(.42,.70,.80)*(.10*pow(s,10.)+.35*pow(s,120.)); }
vec3 warm(vec3 p){ vec3 c = vec3(0.); ${LAMPS.map((l) => `{ vec3 q = p-${g3(l)}; c += 1./(1.+dot(q,q)*.22)*smoothstep(16.,4.,length(q)); }`).join(' ')} return c*vec3(2.6,1.15,.34); }
vec3 haze(vec3 c, vec3 p){ float l = length(p-cameraPosition); return mix(c, ${g3(K.hor)}*.44, 1.-exp(-max(l-14.,0.)*.0052)); }
vec3 snowLit(vec3 p, vec3 n, float sh){ return uSunCol*(max(dot(n,uSunDir),0.)*.8+.10)*sh + mix(uGndCol,uSkyCol,n.y*.5+.5) + vec3(.02,.13,.09)*n.y + warm(p) + glowAt(p,n); }
float spark(vec2 p, vec3 v){ vec2 c = floor(p*34.); float h = fract(sin(dot(c,vec2(12.9,78.2)))*43758.5); return step(.985,h)*pow(.5+.5*sin(h*900.+dot(v,vec3(60.,90.,70.))+uTime*.8),18.); }
`;

export function createWorld(ctx) {
  const { scene, U, bus } = ctx, A = ctx.api.atmos, rnd = mulberry32(7171), G = new THREE.Group(); G.name = 'lake'; scene.add(G);
  ctx.camera.far = 700; ctx.camera.updateProjectionMatrix();
  const uNo = { value: noiseTex() }, uRune = { value: new Float32Array(NRUNE) }, uPull = { value: 0 }, uBlk = { value: Array.from({ length: NSHADE }, () => new THREE.Vector4()) }, uFlare = { value: new THREE.Vector3() };
  const HEAD = A.ATMOS_GLSL + LIB;
  const shader = (vs, fs, o = {}, u = {}) => new THREE.ShaderMaterial({ uniforms: { ...A.atmosUniforms(ctx), uNo, uRune, uPull, uBlk, uFlare, ...u }, vertexShader: HEAD + vs, fragmentShader: HEAD + fs, ...o });
  const put = (g, m, o = {}, parent = G) => { const q = new THREE.Mesh(g, m); q.frustumCulled = false; q.matrixAutoUpdate = false; Object.assign(q, o); parent.add(q); return q; };
  const buf = (o, ix) => { const g = new THREE.BufferGeometry(); for (const k in o) g.setAttribute(k, new THREE.Float32BufferAttribute(o[k][0], o[k][1])); g.setIndex(ix); return g; };
  const PV = 'projectionMatrix*viewMatrix';

  /* ---------- sky ---------- */
  put(new THREE.SphereGeometry(600, 24, 16), shader('varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position = p.xyww; gl_Position.z *= .99999; }', /* glsl */`
varying vec3 vD;
void main(){ vec3 d = normalize(vD); vec3 c = nightSky(d), au = aurora(d, 18.);
  vec2 q = d.xz/(1.+abs(d.y))*95., id = floor(q), f = fract(q)-.5; float h = fract(sin(dot(id,vec2(127.1,311.7)))*43758.5), h2 = fract(h*57.3); vec2 o = vec2(h2,fract(h*91.7))*.6-.3;
  c += mix(vec3(.7,.85,1.),vec3(1.,.85,.7),h2)*smoothstep(.13,.0,length(f-o))*step(.80,h)*(.25+2.2*pow(h2,6.))*(.75+.25*sin(uTime*1.7+h*80.))*smoothstep(.0,.3,d.y);
  c += au*3.4; c += vec3(.02,.12,.09)*.5*exp(-max(d.y,0.)*9.);
  float s = dot(d,uSunDir), m = smoothstep(.99905,.99935,s); c = mix(c, vec3(2.1,2.5,2.6)*(.72+.5*N(d.xy*9.)), m);            // small moon, the key light
  gl_FragColor = vec4(c,1.); }`, { side: THREE.BackSide, depthWrite: false }), { renderOrder: -10, name: 'sky' });

  /* ---------- white mountains ---------- */
  { const n = 260, R = [118, 135, 155, 178, 203, 230, 260, 292, 326, 362, 400], m = R.length, p = [], nn = [], ix = [];
    const rid = (x, y, s) => { const v = 1 - Math.abs(noise2(x, y, s) * 2 - 1); return v * v; };
    const H = (x, z) => { const r = Math.hypot(x, z), k = ss(125, 330, r); const q = .60 * rid(x * .0105 + 31, z * .0105 + 31, 21) + .27 * rid(x * .025 + 31, z * .025 + 31, 22) + .13 * rid(x * .061 + 31, z * .061 + 31, 23); return -6 + k * (10 + 150 * Math.pow(q, 1.5)) * (.72 + .5 * noise2(x * .006 + 9, z * .006 + 9, 24)); };
    for (let i = 0; i <= n; i++) for (let j = 0; j < m; j++) { const a = i / n * 2 * PI, x = Math.sin(a) * R[j], z = -Math.cos(a) * R[j], e = 2.5, v = V(H(x - e, z) - H(x + e, z), 2 * e, H(x, z - e) - H(x, z + e)).normalize(); p.push(x, H(x, z), z); nn.push(v.x, v.y, v.z); if (i < n && j < m - 1) { const b = i * m + j; ix.push(b, b + 1, b + m, b + m, b + 1, b + m + 1); } }
    put(buf({ position: [p, 3], normal: [nn, 3] }, ix), shader(`varying vec3 vP,vN; void main(){ vP=position; vN=normal; gl_Position=${PV}*vec4(position,1.); }`, /* glsl */`
varying vec3 vP,vN; void main(){ vec3 n = normalize(vN); float a = N(vP.xz*.013+vP.y*.021), b = texture2D(uNo,vec2(vP.x-vP.z,vP.y*1.6)*.017).g, l = max(dot(n,normalize(vec3(-.80,.42,.38))),0.);
  float rock = smoothstep(.50,.80,(1.-n.y)*1.15+(b-.5)*.65+(a-.5)*.3);
  vec3 c = mix(vec3(.62,.74,.86), vec3(.045,.065,.10), rock)*(l*vec3(.66,.88,1.)+vec3(.060,.090,.150)+vec3(.0,.055,.04)*n.y);
  gl_FragColor = vec4(mix(c, ${g3(K.hor)}*.46, .20+.55*exp(-max(vP.y,0.)*.05)),1.); }`, { side: THREE.DoubleSide }), { renderOrder: -5, name: 'mountains' }); }

  /* ---------- snowy shore and the ice sheet, both follow the shore line ---------- */
  { const n = 168, off = [-2.5, -.9, -.25, .15, .5, 1, 1.7, 2.7, 4.2, 6.2, 9, 13, 19, 28, 42, 62, 90, 125], m = off.length, p = [], nn = [], ix = [], ip = [], is = [], ii = [], ks = [0, .25, .5, .75, .9, 1, 1.02], q = ks.length;
    for (let i = 0; i <= n; i++) { const a = -PI + i / n * 2 * PI, R = shoreR(a), sx = Math.sin(a), cz = -Math.cos(a);
      off.forEach((o, j) => { const r = R + o, x = sx * r, z = CEN + cz * r, e = .5, v = V(landAt(x - e, z) - landAt(x + e, z), 2 * e, landAt(x, z - e) - landAt(x, z + e)).normalize(); p.push(x, landH(x, z, o), z); nn.push(v.x, v.y, v.z); if (i < n && j < m - 1) { const b = i * m + j, w = (i + 1) % n * m + j; ix.push(b, w, b + 1, w, w + 1, b + 1); } });
      ks.forEach((k, j) => { const r = R * k; ip.push(sx * r, 0, CEN + cz * r); is.push(R - r); if (i < n && j < q - 1) { const b = i * q + j, w = (i + 1) % n * q + j; ii.push(b, w, b + 1, w, w + 1, b + 1); } }); }
    put(spreadGeo(buf({ position: [p, 3], normal: [nn, 3] }, ix)), shader(`varying vec3 vP,vN; void main(){ vP=position; vN=normal; gl_Position=${PV}*vec4(position,1.); }`, /* glsl */`
varying vec3 vP,vN; void main(){ vec2 p = vP.xz; vec3 v = normalize(vP-cameraPosition); float e=.02, a = N(p*.09), ax = N(p*.09+vec2(e,0.)), ay = N(p*.09+vec2(0.,e)), f = texture2D(uNo,p*.6).g;
  vec3 n = normalize(normalize(vN)+vec3(a-ax,0.,a-ay)*1.6); float sh = .55+.45*smoothstep(.35,.62,N(p*.028+.2));
  vec3 c = vec3(.155,.20,.25)*(.80+.25*f)*snowLit(vP,n,sh); c += uSunCol*spark(p,v)*.5*smoothstep(40.,8.,length(vP-cameraPosition));
  gl_FragColor = vec4(haze(c,vP),1.); }`, { side: THREE.DoubleSide }), { name: 'shore' });

    put(spreadGeo(buf({ position: [ip, 3], aS: [is, 1] }, ii)), shader(`attribute float aS; varying vec3 vP; varying float vS; void main(){ vP=position; vS=aS; gl_Position=${PV}*vec4(position,1.); }`, (BIG ? '' : SHADE) + /* glsl */`
uniform sampler2D uCr; ${BIG ? '' : `uniform float uRune[${NRUNE}]; `}varying vec3 vP; varying float vS;
const mat2 R1 = mat2(.80,.60,-.60,.80), R2 = mat2(-.36,.93,-.93,-.36);
void main(){ vec2 p = vP.xz; vec3 to = vP-cameraPosition; float dist = length(to); vec3 v = to/dist;
  ${BIG ? 'float yard = 0., out_ = max(abs(p.x)-17.3, max(-46.8-p.y, p.y-15.6));' : 'float yard = step(abs(p.x),5.3)*step(-6.8,p.y)*step(p.y,15.5), out_ = max(abs(p.x)-5.3, max(-6.8-p.y, p.y-15.6));'}
  float w1 = N(p*.045), w2 = N(p*.045+.5); vec3 n = normalize(vec3((w1-.5)*.050,1.,(w2-.5)*.050));
  vec3 rf = refract(v,vec3(0.,1.,0.),.763); vec2 s = rf.xz/max(-rf.y,.35);                                   // metres sideways per metre down
  // cracks are standing sheets: the same line again and again, deeper and fainter
  vec4 c0 = texture2D(uCr,p/${TILE.toFixed(1)}); float sheet = 0.;
  for (int i = 1; i < 7; i++) { float d = float(i)*.085; sheet += texture2D(uCr,(p+s*d+vec2(.42,.25)*d)/${TILE.toFixed(1)}).g*exp(-d*3.2); }
  vec2 pd = p+s*.95; float deep = texture2D(uCr,R1*pd/11.+.31).g, deep2 = texture2D(uCr,R2*(p+s*1.9)/15.+.7).g;
  float bub = texture2D(uCr,R1*(p+s*.16)/5.+.2).b*.9 + texture2D(uCr,R2*(p+s*.42)/5.5+.6).b*.6 + texture2D(uCr,(p+s*.85)/6.+.45).b*.4;
  // light far below, two slow wanderers in it
  vec2 pl = p+s*3.2; float gl = smoothstep(.40,.86,N(pl*.031+uTime*.0012)*.7+.4*N(pl*.012-uTime*.0007));
  vec2 f1 = vec2(3.1*sin(uTime*.11),4.+8.5*sin(uTime*.067+1.)), f2 = vec2(-2.6*cos(uTime*.083),3.+9.*cos(uTime*.053)); float fish = exp(-dot(pl-f1,pl-f1)*.55)+.8*exp(-dot(pl-f2,pl-f2)*.75);
  vec3 below = vec3(.0018,.0065,.017)+vec3(.002,.022,.036)*gl+vec3(.02,.20,.20)*fish*.55; below *= 1.-.35*smoothstep(.3,.8,w1);
  float sh = ${BIG ? '1.' : 'mix(.40,1.,wallShade(vP))'}; vec3 up = vec3(0.,1.,0.), L = sunAt(vP)*uSunCol*uSunDir.y*sh + uSkyCol + glowAt(vP,up) + warm(vP);
  vec3 ice = below + vec3(.30,.75,1.)*(sheet*.036+deep*.020+deep2*.010)*(uSkyCol*.5+.26*L) + vec3(.55,.85,1.)*bub*.040*(uSkyCol+.4*L);
  float haze_ = smoothstep(.42,.80,N(p*.13+.3)); ice += (vec3(.004,.008,.012)+vec3(.012,.018,.022)*haze_)*L + vec3(.55,.72,.80)*c0.r*.13*L;
  // mirror: sky, the glowing walls, the glass discs, the moon, the cabin windows
  vec3 r = reflect(v,n); r.y = max(r.y,.004); float fr = .035+.965*pow(1.-max(-v.y,0.),5.); fr = mix(fr,1.,.085);
  vec3 au = aurora(r,8.), m = nightSky(r)+au*3.0;
  ${BIG ? '' : `if (yard > .5) {
    float tx = ((r.x>0.?5.02:-5.02)-p.x)/(abs(r.x)<1e-4?(r.x>0.?1e-4:-1e-4):r.x), tz = (-6.52-p.y)/min(r.z,-1e-4); float t = min(tx,tz), y = r.y*t; vec3 q = vP+r*t;
    if (y < 1.35) { float u = tx<tz ? q.z+6.5 : q.x+5.; int id = tx<tz ? (r.x>0.?${RUNES_SIDE}:0)+int(clamp(u,0.,21.)) : ${RUNES_SIDE * 2}+int(clamp(u,0.,9.)); float a = fract(u)-.5, g = uRune[id];
      vec3 wc = vec3(.03,.13,.19)*(.5+.9*N(vec2(u*.31,y*.5))) + ${CYAN}*(.10+.55*g)*exp(-a*a*6.)*(.4+y); wc += ${CYAN}*(1.1+2.*g)*exp(-a*a*26.-(y-1.1)*(y-1.1)*30.); m = mix(m, wc*1.2, smoothstep(1.35,1.18,y)); }
  }`}
  for (int i = 0; i < 4; i++) { float lit = uDiscY[i].w; if (lit < .01) continue; vec2 q = p+r.xz/r.y*uDisc[i].y-uDisc[i].xz; float R = max(uDisc[i].w,.01), l = length(q)/R; if (l > 1.) continue; int k = int(uDiscX[i].w+.5);
    vec4 g = texture2D(uGlassTex, vec2(float(k%2),float(k/2))*.5+.25+vec2(q.x,-q.y)/R*.24, 1.); m = mix(m, g.rgb*g.a*1.5+.03, lit*.85*smoothstep(1.,.94,l)); }
  ${LAMPS.map((l) => `{ vec3 q = normalize(${g3(l)}-vP); float a = dot(normalize(q.xz),normalize(r.xz)), b = q.y-r.y; m += vec3(3.2,1.5,.45)*exp(-(1.-a)*900.-b*b*60.)*smoothstep(70.,20.,dist); }`).join('\n  ')}
  float rough = .75+.25*w2; vec3 c = mix(ice, m, clamp(fr*rough + .055*(1.-haze_),0.,1.));
  c += au*(.17+.22*c0.g)*(1.-fr);
  c += uSunCol*(pow(max(dot(r,uSunDir),0.),900.)*.30+pow(max(dot(r,uSunDir),0.),60.)*.05)*sh + glowSpec(vP,n,-v,220.)*.10;
  c *= 1.-.30*c0.g*(1.-c0.r);
  ${BIG ? '' : `if (yard > .5) { float dx = 5.02-abs(p.x), dz = p.y+6.52; bool sd = dx < dz; float u = clamp((sd?p.y+6.5:p.x+5.)-.5, 0., sd?20.99:8.99); int id = (sd?(p.x>0.?22:0):44)+int(u);      // a struck wall lights the ice at its foot
    float g = mix(uRune[id],uRune[id+1],smoothstep(0.,1.,fract(u))); c += vec3(.10,.55,.62)*g*exp(-max(min(dx,dz),0.)*1.15)*(.42+.6*c0.g+.7*c0.r); }`}
  // snow: blown against the walls and the shore, thin tongues on the open ice
  float ns = N(p*.075+vec2(.1,.6)), nf = texture2D(uNo,p*vec2(.31,.23)).r; float foot = yard > .5 ? min(5.02-abs(p.x), min(p.y+6.52,9.)) : 9.;
  float sn = smoothstep(.40,.0,foot-.55*nf-.10*sin(p.y*2.1+p.x*3.)+.12); if (yard < .5) sn = max(smoothstep(.52,.70,ns*.75+nf*.32+.55*smoothstep(2.4,.2,out_)), smoothstep(3.6,.4,vS-3.*nf+.8));
  if (sn > .004) { float e = .02; vec3 nn = normalize(vec3(nf-texture2D(uNo,(p+vec2(e*4.,0.))*vec2(.31,.23)).r,.10+.10*sn,nf-texture2D(uNo,(p+vec2(0.,e*4.))*vec2(.31,.23)).r));
    vec3 sc = vec3(.155,.20,.25)*(.80+.28*texture2D(uNo,p*1.1).g)*snowLit(vP,nn,sh); if (yard > .5) sc = sc*.80 + .35*vec3(.24,.30,.36)*(sunAt(vP)-1.)*uSunCol*sh*uSunDir.y; c = mix(c, max(sc,0.)+uSunCol*spark(p,v)*.35, sn*.94); }
  gl_FragColor = vec4(haze(c,vP),1.); }`, { side: THREE.DoubleSide }, { uCr: { value: crackTex(mulberry32(5150)) } }), { renderOrder: 1, name: 'ice' }); }

  /* ---------- cut ice: chamfered blocks, light in the middle. kind 0 wall, 1 blocker, 2 broken slab on the lake ---------- */
  const cbox = () => {        // position = corner sign, aF = 1 on the axis that is not pulled in by the chamfer
    const p = [], f = [], nn = [], ix = [], ax = [0, 1, 2], vert = (s, a, n) => { p.push(...s); f.push(...ax.map((k) => (k === a ? 1 : 0))); nn.push(...n); return p.length / 3 - 1; };
    const face = (vs, n) => { const at = (i) => { const s = p.slice(i * 3, i * 3 + 3), q = f.slice(i * 3, i * 3 + 3); return V(...s.map((v, k) => v * (q[k] ? 1 : .8))); }; for (let i = 1; i < vs.length - 1; i++) { const a = at(vs[0]), t = at(vs[i]).sub(a).cross(at(vs[i + 1]).sub(a)); t.dot(V(...n)) > 0 ? ix.push(vs[0], vs[i], vs[i + 1]) : ix.push(vs[0], vs[i + 1], vs[i]); } };
    const S = [-1, 1];
    for (const a of ax) for (const s of S) { const b = (a + 1) % 3, c = (a + 2) % 3, n = [0, 0, 0]; n[a] = s; face([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => { const q = [0, 0, 0]; q[a] = s; q[b] = u; q[c] = v; return vert(q, a, n); }), n);
      for (const t of S) { const m = [0, 0, 0]; m[a] = s * .7071; m[b] = t * .7071; const mk = (u, k) => { const q = [0, 0, 0]; q[a] = s; q[b] = t; q[c] = u; return vert(q, k, m); }; face([mk(-1, a), mk(1, a), mk(1, b), mk(-1, b)], m); } }
    for (const x of S) for (const y of S) for (const z of S) { const n = [x * .577, y * .577, z * .577]; face(ax.map((a) => vert([x, y, z], a, n)), n); }
    return buf({ position: [p, 3], aF: [f, 3], normal: [nn, 3] }, ix);
  };
  const iceMat = shader(/* glsl */`
attribute vec3 aF; attribute vec3 aK; uniform float ${BIG ? '' : `uRune[${NRUNE}], `}uPull; uniform vec3 uFlare; varying vec3 vL, vH, vC, vN, vW, vWN; varying vec3 vK; varying mat3 vM;
void main(){ mat4 M = modelMatrix*instanceMatrix; vec3 S = vec3(length(M[0].xyz),length(M[1].xyz),length(M[2].xyz)); mat3 R = mat3(M[0].xyz/S.x,M[1].xyz/S.y,M[2].xyz/S.z); vH = S*.5;
  vec3 b = vec3(aK.y>1.5?.03:.035), q = position*(vH-b*(1.-aF)); if (aK.y > 1.5 && position.y > 0.) q.xz *= vec2(.55+.4*fract(aK.z*7.),.35);
  vL = q; vN = normal; vW = R*q+M[3].xyz; vWN = R*normal; vC = (cameraPosition-M[3].xyz)*R; vM = R; vK = aK; int id = int(aK.x+.5);
  vK.x = aK.y < .5 ? ${BIG ? '0.' : 'uRune[id]'}+uPull*(.12+.08*sin(uTime*5.-aK.x*.8)) : aK.y < 1.5 ? uFlare[id] : 0.;
  gl_Position = ${PV}*vec4(vW,1.); }`, /* glsl */`
varying vec3 vL, vH, vC, vN, vW, vWN, vK; varying mat3 vM;
void main(){ vec3 n = normalize(vN), wn = normalize(vWN), v = normalize(vL-vC), wv = normalize(vW-cameraPosition); float sd = vK.z*17., wall = step(vK.y,.5), blk = step(.5,vK.y)*step(vK.y,1.5);
  vec2 uv = abs(n.y)>.6 ? vL.xz : abs(n.x)>.6 ? vL.zy : vL.xy; uv += sd; float f = texture2D(uNo,uv*1.4).g, fr0 = N(uv*.55), cut = texture2D(uNo,uv*vec2(.35,3.)).b;
  vec3 nb = normalize(n+(vec3(f,cut,fr0)-.5)*.10), r = refract(v,nb,.80), ir = 1./(abs(r)+1e-3)*sign(r); vec3 tt = (vH*sign(r)-vL)/(r+sign(r)*1e-3); float T = max(min(tt.x,min(tt.y,tt.z)),.02);
  float core = 0., milk = 0., crk = 0.;                                                                       // five steps through the block
  for (int i = 0; i < 5; i++) { vec3 q = vL+r*T*(float(i)+.5)*.2, h = q/vH; float a = N0(q.xz*.8+q.y*.55+sd,1.), b = textureLod(uNo,q.zy*1.1+q.x*.8+sd,0.).g; float k = blk>.5 ? 3.4 : 2.6;
    core += exp(-dot(h,h)*k)*(.55+.9*a); milk += smoothstep(.45,.9,a); crk += smoothstep(.10,.03,abs(b-.5+.25*(a-.5))); }
  core *= .2; milk *= .2; crk *= .2; float thick = 1.-exp(-T*1.6);
  vec3 L = uSunCol*(max(dot(wn,uSunDir),0.)*.75+.12)*atmWindow(vW) + mix(uGndCol,uSkyCol,wn.y*.5+.5) + glowAt(vW,wn);
  vec3 bg = mix(nightSky(normalize(vM*r)*vec3(1.,.6,1.)), vec3(.006,.028,.050), .72), c = mix(bg*vec3(.75,1.,1.05), vec3(.012,.060,.095), thick);
  vec3 cc = blk>.5 ? vec3(.20,.42,1.) : ${CYAN}; float pul = .88+.12*sin(uTime*1.1+sd);
  float glow = wall*.62 + blk*1.7 + (1.-wall)*(1.-blk)*.34; c += cc*core*(glow*pul+vK.x*1.5) + vec3(.55,.9,1.)*pow(core,3.)*(blk*1.3+vK.x*1.2);
  c += vec3(.50,.78,.92)*(milk*.11+crk*.16)*(L*.45+cc*(glow*.35+vK.x*.5));
  if (blk > .5) { vec3 h = vL/vH, e = 1.-abs(h); }
  float edge = 1.-max(abs(n.x),max(abs(n.y),abs(n.z))); edge = smoothstep(.02,.25,edge);                      // the chamfers catch the light
  float frost = .035+.11*smoothstep(.45,.85,fr0)+.05*cut+edge*.36; c = mix(c, vec3(.52,.68,.78)*L, clamp(frost,0.,.8)); c += cc*edge*(.10+.75*vK.x+.12*blk);
  vec3 wr = reflect(wv,normalize(wn+(vec3(f,cut,fr0)-.5)*.08)); float F = .04+.96*pow(1.-max(dot(-wv,wn),0.),5.); c = mix(c, nightSky(wr)+aurora(wr,5.)*2.4, F*.8); c += uSunCol*pow(max(dot(wr,uSunDir),0.),90.)*.7 + glowSpec(vW,wn,-wv,60.)*.25;
  float top = smoothstep(.55,.9,wn.y), rim = min(min(vH.x-abs(vL.x),vH.z-abs(vL.z))*3.,1.), sn = top*smoothstep(.60,.74,N(vW.xz*.33+sd)*.62+texture2D(uNo,vW.xz*1.3).r*.3+.24*(1.-rim)+(1.-wall)*(1.-blk)*.2);
  c = mix(c, vec3(.17,.215,.265)*snowLit(vW,wn,1.), sn*.8); c = mix(c, vec3(.16,.205,.255)*snowLit(vW,vec3(0.,1.,0.),.7), smoothstep(.20,.02,vW.y-.12*N(vW.xz*.9))*.75*(1.-wn.y));
  gl_FragColor = vec4(haze(c,vW),1.); }`);
  const iceMesh = (max, parent) => { const g = cbox(), k = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3); g.setAttribute('aK', k); const m = new THREE.InstancedMesh(g, iceMat, max); m.frustumCulled = false; m.matrixAutoUpdate = false; m.count = 0; m.layers.enable(1); parent.add(m); m.lay = (mat, id, kind) => { const j = m.count++; m.setMatrixAt(j, mat); k.setXYZ(j, id, kind, rnd()); k.needsUpdate = m.instanceMatrix.needsUpdate = true; }; return m; };
  const slabs = [];
  for (let i = 0; i < 74; i++) { const sd = i % 2 ? 1 : -1, near = i < 44; let x, z; if (near) { x = sd * (6.5 + rnd() * 1.6 + 1.1 * noise2(i, 1)); z = 15 - Math.floor(rnd() * 5) * 5.1 - rnd() * 2.2; } else { x = -22 + rnd() * 27; z = -11 - rnd() * 17; } slabs.push([x, z, near ? .35 + rnd() * .85 : .5 + rnd() * 1.5]); }
  const wall = iceMesh(130 + slabs.length, G); wall.name = 'ice-walls';
  if (BIG) for (const s of slabs) [s[0], s[1]] = spread(s[0], s[1]);
  { const J = () => (rnd() - .5) * .025, one = (x, y, z, l, h, t, ry, id) => wall.lay(M4(x + J(), y, z + J(), l - .02, h, t + J() * 2, 0, ry + J() * .8, 0), id, 0);
    if (!BIG) for (const s of [-1, 1]) { const o = s < 0 ? 0 : RUNES_SIDE; for (let i = 0; i < 22; i++) one(s * 5.29, .29, -6 + i, 1, .60, .52, PI / 2, o + i); one(s * 5.29, .85, -6.5 + .02, .5, .52, .48, PI / 2, o); for (let i = 0; i < 21; i++) one(s * 5.29, .85 + J(), -5.75 + i + .02, 1, .52, .48, PI / 2, o + i); one(s * 5.29, .85, 15.14, .78, .52, .48, PI / 2, o + 21); one(s * 5.31, .68, 15.86, .66, 1.36, .66, 0, o + 21); one(s * 5.31, .68, -6.88, .72, 1.36, .82, 0, o); }
    if (!BIG) { for (let i = 0; i < 10; i++) one(-4.5 + i, .29, -6.79, 1, .60, .52, 0, 44 + i); for (let i = 0; i < 9; i++) one(-4 + i, .85 + J(), -6.79, 1, .52, .48, 0, 44 + i); one(-4.75, .85, -6.79, .5, .52, .48, 0, 44); one(4.75, .85, -6.79, .5, .52, .48, 0, 53); }
    for (const [x, z, h] of slabs) wall.lay(M4(x, h * .34, z, .5 + rnd() * .9, h, .16 + rnd() * .3, (rnd() - .5) * .9, rnd() * 6.28, (rnd() - .5) * .8), 0, 2); }
  const cast = new Kit(), unit = new THREE.BoxGeometry(1, 1, 1); for (const s of [-1, 1]) cast.add(unit, M4(s * 5.29, .55, 4.25, .36, 1.05, 22), 0x06202c); cast.add(unit, M4(0, .55, -6.79, 10.4, 1.05, .36), 0x06202c);
  if (!BIG) put(cast.geo(), new THREE.MeshBasicMaterial({ color: 0x04121a }), { castShadow: true });
  const blkG = new THREE.Group(); G.add(blkG); const bIce = iceMesh(NBLK * 5, blkG), bCast = new THREE.InstancedMesh(unit, new THREE.MeshBasicMaterial({ color: 0x04121a }), NBLK); bCast.frustumCulled = false; bCast.castShadow = true; blkG.add(bCast);
  function buildBlocks() {
    if (BIG) { bCast.count = 0; return; }           // the hall walls are the arena's
    bIce.count = 0; const list = (ctx.stage?.blocks || []).slice(0, NBLK); bCast.count = list.length;
    list.forEach((b, i) => { const lx = b.w > b.h, len = lx ? b.w : b.h, t = lx ? b.h : b.w, cx = b.x + b.w / 2, cz = b.z + b.h / 2, n = clamp(Math.round(len / 1.0), 1, 4);
      for (let k = 0; k < n; k++) { const s = (k + .5) / n * len - len / 2, h = BLOCK_H - .02 - (k % 2) * .09; bIce.lay(M4(lx ? cx + s : cx, h / 2, lx ? cz : cz + s, len / n - .02, h, t, 0, lx ? 0 : PI / 2, 0), i, 1); }
      bCast.setMatrixAt(i, M4(cx, .7, cz, b.w * .3, 1.4, b.h * .3)); });
    bCast.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < 3; i++) { const q = list[i]; if (q) uBlk.value[i].set(q.x, q.z, q.w, q.h); else uBlk.value[i].set(0, 0, 0, 0); }
  }
  buildBlocks();

  /* ---------- rune plates: thin ice tablets on the wall top, one per metre ---------- */
  const runeXYZ = new Float32Array(NRUNE * 3);
  if (!BIG) { const p = [], uv = [], idd = [], ix = []; let id = 0;
    const plate = (x, z, ry) => { const m = new THREE.Matrix4().makeRotationY(ry).setPosition(x, 1.17, z).multiply(M4(0, 0, 0, 1, 1, 1, -.80, 0, 0)), b = p.length / 3, k = (id * 7 + 3) % 32, u = (k % 8) / 8, v = 1 - (k >> 3) / 4;
      for (const [a, c] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const q = V(a * .40, c * .34, .04).applyMatrix4(m); p.push(q.x, q.y, q.z); uv.push(u + (a * 1.0 + 1) / 16, v - .25 + (c + 1) / 8); idd.push(id, a, c); } ix.push(b, b + 1, b + 2, b, b + 2, b + 3); const q = V(0, 0, .05).applyMatrix4(m); runeXYZ.set([q.x, q.y, q.z], id * 3); id++; };
    for (let i = 0; i < RUNES_SIDE; i++) plate(-5.10, YARD.z0 + .5 + i, PI / 2); for (let i = 0; i < RUNES_SIDE; i++) plate(5.10, YARD.z0 + .5 + i, -PI / 2); for (let i = 0; i < RUNES_FAR; i++) plate(-4.5 + i, -6.60, 0);
    const m = put(buf({ position: [p, 3], uv: [uv, 2], aI: [idd, 3] }, ix), shader(`attribute vec3 aI; varying vec2 vU,vQ; varying float vG; varying vec3 vP; uniform float uRune[${NRUNE}],uPull; void main(){ vU=uv; vQ=aI.yz; vP=position; vG=.80+.18*sin(uTime*1.2+aI.x*1.7)+uPull*(.35+.25*sin(uTime*5.-aI.x*.8))+1.7*uRune[int(aI.x+.5)]; gl_Position=${PV}*vec4(position,1.); }`, /* glsl */`
uniform sampler2D uAt; varying vec2 vU,vQ; varying float vG; varying vec3 vP; void main(){ vec2 m = texture2D(uAt,vU).rg, e = 1.-abs(vQ); float r = min(e.x*.40,e.y*.34), f = texture2D(uNo,vP.xz*1.7+vP.y).g; if (min(e.x*.40+e.y*.34,1.) < .07) discard;
  vec3 c = vec3(.010,.050,.075)*(.7+.8*f)+vec3(.10,.22,.28)*smoothstep(.035,.0,r); c += vec3(.04,.05,.055)*uSkyCol*3.; vec3 k = mix(${CYAN},vec3(.80,1.,1.),clamp(vG*.10-.10,0.,.75)); c += (k*m.r*2.5+k*m.g*.75+k*.05)*vG; gl_FragColor = vec4(haze(c,vP),1.); }`, { side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 }, { uAt: { value: markAtlas() } }), { renderOrder: 2, name: 'runes' }); m.layers.enable(1); }

  /* ---------- lit solids (vertex colour, > 1 = own light): cabins, jetty, boat, drifts, rail ---------- */
  const solid = shader(`attribute vec3 color; varying vec3 vP,vN,vC; void main(){ vP=position; vN=normal; vC=color; gl_Position=${PV}*vec4(position,1.); }`, /* glsl */`
varying vec3 vP,vN,vC; void main(){ vec3 n = normalize(vN), c; float f = texture2D(uNo,vec2((vP.x+vP.z)*.5,vP.y*2.3)).b, a = N(vP.xz*.4+vP.y*.3); if (vC.g > .5) n = normalize(n+vec3(a-N(vP.xz*.4+vP.y*.3+vec2(.02,0.)),0.,a-N(vP.xz*.4+vP.y*.3+vec2(0.,.02)))*3.); float hot = step(1.01,vC.r), sno = step(.5,vC.g)*(1.-hot);
  float cover = max(sno, (1.-hot)*smoothstep(.55,.80,n.y+.3*(a-.5))); vec3 al = mix(vC*(.55+.9*f), vec3(.155,.20,.25)*(.85+.25*a), cover); c = al*snowLit(vP,n,.85); if (hot > .5) c = vC*(.75+.5*a)*(.94+.06*sin(uTime*7.+vP.x*3.)*sin(uTime*3.1));
  gl_FragColor = vec4(haze(c,vP),1.); }`);
  { const S = new Kit(), log = new THREE.CylinderGeometry(1, 1, 1, 7), snow = stoneGeo(3), wood = 0x5a3a24, dark = 0x33221a, SN = new THREE.Color(.8, .8, .8), HOT = new THREE.Color(3.6, 1.75, .52);
    for (const [cx, cz, ry, s] of CABINS) { S.move = shift(cx, cz); const T = M4(cx, landAt(cx, cz) - .1, cz, s, s, s, 0, ry, 0), put3 = (g, m, c, j = 0) => S.add(g, T.clone().multiply(m), c, j, rnd), W = 4.6, D = 3.7, H = 2.15;
      put3(unit, M4(0, H / 2, 0, W - .1, H, D - .1), dark);
      for (let i = 0; i < 8; i++) { const y = .14 + i * .27; for (const z of [-1, 1]) put3(log, M4(0, y, z * D / 2, .145, W + .5, .145, 0, 0, PI / 2), wood, .35); for (const x of [-1, 1]) put3(log, M4(x * W / 2, y + .13, 0, .145, D + .5, .145, PI / 2, 0, 0), wood, .35); }
      for (let i = 0; i < 6; i++) for (const z of [-1, 1]) put3(log, M4(0, H + .13 + i * .25, z * D / 2, .135, W * (1 - i / 6.3) - .1, .135, 0, 0, PI / 2), wood, .35);
      for (const q of [-1, 1]) { put3(unit, M4(q * 1.42, H + .72, 0, 3.35, .12, D + 1.0, 0, 0, -q * .60), dark); put3(snow, M4(q * 1.40, H + .92, 0, 3.55, .44, D + 1.25, 0, 0, -q * .60), SN); } put3(snow, M4(0, H + 1.78, 0, .9, .42, D + 1.2), SN);
      put3(unit, M4(1.35, H + 1.6, -.7, .55, 1.6, .55), 0x5b5a60, .2); put3(snow, M4(1.35, H + 2.45, -.7, .74, .26, .74), SN);
      const zf = D / 2 + .13; put3(unit, M4(.1, .95, zf, .86, 1.8, .1), 0x3c2416); put3(unit, M4(.1, 1.45, zf + .06, .34, .34, .04), HOT);
      for (const x of [-1.42, 1.5]) { put3(unit, M4(x, 1.25, zf, .92, .92, .12), dark); for (const a of [-1, 1]) for (const b of [-1, 1]) put3(unit, M4(x + a * .205, 1.25 + b * .205, zf + .07, .35, .35, .04), HOT); put3(snow, M4(x, .76, zf + .12, 1.05, .14, .3), SN); }
      for (const x of [-1, 1]) { put3(unit, M4(x * (W / 2 + .15), 1.25, .1, .1, .8, .8), dark); put3(unit, M4(x * (W / 2 + .2), 1.25, .1, .06, .62, .62), HOT); }
      put3(unit, M4(0, H + .75, zf + .02, .42, .42, .06), HOT); put3(snow, M4(0, .08, zf + .7, 3.4, .28, 1.3), SN); }
    // jetty with a lantern, a rowing boat frozen in
    const jr = shoreR(.64) - 2.2, jx = Math.sin(.64) * jr, jz = CEN - Math.cos(.64) * jr; S.move = shift(jx, jz); const J = M4(jx, 0, jz, 1, 1, 1, 0, -.64 + PI, 0); const jp = (m, c, g = unit) => S.add(g, J.clone().multiply(m), c, .3, rnd);
    for (let i = 0; i < 11; i++) jp(M4(0, .52, 1.6 - i * .42, 1.35, .08, .37, 0, (rnd() - .5) * .06, 0), 0x6b4a30); for (let i = 0; i < 3; i++) for (const x of [-.62, .62]) jp(M4(x, .4, 1.5 - i * 1.9, .09, 1.2, .09), 0x4a3222, log); jp(M4(.62, 1.25, 1.62, .05, 1.5, .05), 0x4a3222, log); jp(M4(.62, 2.0, 1.62, .24, .30, .24), HOT); jp(M4(.62, 2.22, 1.62, .36, .12, .36), SN, snow);
    S.move = shift(-8.6, -11.2);
    { const B = M4(-8.6, .10, -11.2, 1, 1, 1, .04, 1.0, .16), hull = []; for (let k = 0; k < 3; k++) hull.push([.62 - k * .15, .42 - k * .17]); for (const sd of [-1, 1]) hull.forEach(([w, y]) => { const pts = []; for (let i = 0; i <= 8; i++) { const t = i / 4 - 1; pts.push(V(sd * w * (1 - t * t * .92), y + t * t * .14, t * 1.75).applyMatrix4(B)); } S.tube(pts, .085, .085, 0x7a3a26, 5); }); S.add(unit, B.clone().multiply(M4(0, .05, 0, .8, .05, 2.4)), 0x4a2a1c); S.add(unit, B.clone().multiply(M4(0, .34, .3, 1.05, .05, .24)), 0x7a5a3c); S.add(snow, B.clone().multiply(M4(0, .13, -.6, .85, .3, 1.3)), SN); }
    // drifts outside the walls, a thin lip inside
    const drift = (len, at, seed) => { const n = Math.round(len * 2), b0 = S.p.length / 3, prof = [[-.02, .16, .5], [.16, .30, .9], [.42, .24, .8], [.85, .10, .9], [1.5, -.03, 1]]; for (let i = 0; i <= n; i++) { const s = i / n * len, k = .55 + 1.5 * noise2(s * .42 + seed, seed, 9), w = .7 + .8 * noise2(s * .3 + seed, seed + 3, 9); prof.forEach(([o, y, ny], j) => { const [x, z, nx, nz] = at(s, o * w); S.p.push(x, y < 0 ? y : y * k, z); const l = Math.hypot(1 - ny, ny) || 1; S.n.push(nx * (1 - ny) / l, ny / l, nz * (1 - ny) / l); S.c.push(.8, .8, .8); if (i < n && j < 4) { const b = b0 + i * 5 + j; S.i.push(b, b + 1, b + 5, b + 5, b + 1, b + 6, b, b + 5, b + 1, b + 5, b + 6, b + 1); } }); } };
    S.move = [0, 0];
    if (BIG) { drift(62.5, (s, o) => [-17.54 - o, -47 + s, -1, 0], 31); drift(62.5, (s, o) => [17.54 + o, -47 + s, 1, 0], 47); drift(35.2, (s, o) => [-17.6 + s, -47.04 - o, 0, -1], 63); }
    else { drift(23, (s, o) => [-5.54 - o, -7 + s, -1, 0], 31); drift(23, (s, o) => [5.54 + o, -7 + s, 1, 0], 47); drift(11.2, (s, o) => [-5.6 + s, -7.04 - o, 0, -1], 63); }
    put(S.geo(), solid, { name: 'cabins' });
    if (!BIG) { const R = new Kit(), pts = []; for (let i = 0; i <= 12; i++) pts.push(V(-5.0 + i * .833, AH - .05 - .05 * Math.sin(i / 12 * PI * 3) ** 2, 15.62)); R.tube(pts, .035, .035, 0x8a7a68, 6); for (const x of [-1.67, 1.67]) { R.add(log, M4(x, .55, 15.64, .06, 1.15, .06), 0x5a3a24); R.add(snow, M4(x, 1.15, 15.64, .17, .1, .17), SN); }
    G.rail = put(R.geo(), solid, { name: 'near-rail' }); } }

  /* ---------- frosted pines: tiers of drooping, toothed skirts with snow on them ---------- */
  const pineGeo = (tiers, teeth) => { const p = [], nn = [], c = [], ix = [], r2 = mulberry32(99); const tri = teeth * 2;
    const trunk = new THREE.CylinderGeometry(.03, .06, .4, 5); for (let i = 0; i < trunk.attributes.position.count; i++) { p.push(trunk.attributes.position.getX(i), trunk.attributes.position.getY(i) + .1, trunk.attributes.position.getZ(i)); nn.push(trunk.attributes.normal.getX(i), 0, trunk.attributes.normal.getZ(i)); c.push(-1); } ix.push(...trunk.index.array);
    for (let t = 0; t < tiers; t++) { const k = t / tiers, y0 = .13 + .80 * Math.pow(k, .92), R = .30 * Math.pow(1 - k, .82) + .030, h = .27 * (1 - k * .55), a0 = r2() * 6, b = p.length / 3; p.push(0, y0 + h, 0); nn.push(0, 1, 0); c.push(.95);
      for (let j = 0; j < tri; j++) { const a = a0 + j / tri * 2 * PI, tip = j % 2 === 0, m = tip ? 1 + (r2() - .5) * .35 : .66, x = Math.sin(a), z = Math.cos(a); for (const [q, y, sn] of [[.52 * (tip ? 1 : .9), .42, tip ? 1 : .55], [m, tip ? -.10 : .10, tip ? .62 : 0]]) { p.push(x * R * q, y0 + h * y, z * R * q); const l = V(x * .75, tip ? .9 : .35, z * .75).normalize(); nn.push(l.x, l.y, l.z); c.push(sn); }
        const u = b + 1 + j * 2, w = b + 1 + ((j + 1) % tri) * 2; ix.push(b, u, w, u, u + 1, w, w, u + 1, w + 1); } }
    return buf({ position: [p, 3], normal: [nn, 3], aC: [c, 1] }, ix); };
  const pineMat = shader(/* glsl */`attribute float aC; varying vec3 vP,vN; varying float vC,vT; void main(){ vec4 w = instanceMatrix*vec4(position,1.); float s = length(instanceMatrix[1].xyz), h = position.y; w.xz += vec2(.94,.34)*h*h*s*.012*(sin(uTime*.9+instanceMatrix[3].x)+.5*sin(uTime*2.1+instanceMatrix[3].z)); vP = w.xyz; vN = mat3(instanceMatrix)*normal/s; vC = aC; vT = h; gl_Position = ${PV}*w; }`, /* glsl */`
varying vec3 vP,vN; varying float vC,vT; void main(){ vec3 n = normalize(vN); float a = texture2D(uNo,vP.xz*.55+vP.y*.31).r, f = texture2D(uNo,vec2((vP.x+vP.z)*1.4,vP.y*.8)).b, sn = vC < 0. ? 0. : smoothstep(.42,.66,vC*.72+(a-.5)*.75+(f-.5)*.35);
  vec3 al = mix(vC < 0. ? vec3(.05,.035,.03) : vec3(.014,.040,.040)*(.5+1.1*f), vec3(.42,.49,.55), sn); vec3 c = al*(uSunCol*(max(dot(n,normalize(uSunDir+vec3(-.5,.2,.9))),0.)*.62+.06)+mix(uGndCol,uSkyCol,n.y*.5+.5)*(.35+.65*vT)+vec3(.0,.07,.05)+warm(vP)*.9);
  float rim = pow(1.-abs(dot(n,normalize(cameraPosition-vP))),3.); c += vec3(.03,.16,.15)*rim*(.3+vT)*.7; gl_FragColor = vec4(haze(c,vP),1.); }`, { side: THREE.DoubleSide });
  const spots = [[], []], okSpot = (x, z, r) => { if (Math.hypot(x, z - CEN) - shoreR(bearing(x, z)) < 1.5) return false; for (const [cx, cz, ry, s] of CABINS) { const dx = x - cx, dz = z - cz, f = dx * Math.sin(ry) + dz * Math.cos(ry), q = dx * Math.cos(ry) - dz * Math.sin(ry); if (Math.hypot(dx, dz) < 4.4 * s || (f > 0 && f < 14 && Math.abs(q) < 3 * s)) return false; } return !(z > 12 && z < 34 && Math.abs(x) < 13.5) && spots[0].every((o) => Math.hypot(x - o[0], z - o[1]) > r); };
  for (const [x, z, h] of [[15.6, -21.5, 8.5], [6.2, -23.5, 7.2], [17.5, -15.5, 6.6], [13.6, -25.6, 10], [19.8, -19, 9], [16.8, -9, 5.4], [18.6, -3.5, 7.4], [16.9, 3, 6.2], [20.5, 6, 8.6], [-17.6, 2.5, 7], [-19.2, -3.5, 8.8], [-18, 8, 6], [-22, -9, 7.5], [-21.5, 5.5, 9.5], [-30, -15, 9], [-29, -24, 10.5]]) if (okSpot(x, z, 1.5)) spots[0].push([x, z, h]);
  for (let i = 0, n = 0; i < 1500 && n < 190; i++) { const a = rnd() * 2 * PI - PI, r = shoreR(a) + 2.5 + rnd() ** 1.7 * 60, x = Math.sin(a) * r, z = CEN - Math.cos(a) * r; if (noise2(x * .09 + 60, z * .09 + 60, 12) < .40 || !okSpot(x, z, 2.2)) continue; spots[r < 27 && spots[0].length < 34 ? 0 : 1].push([x, z, 4.2 + rnd() * 6.5]); n++; }
  const pines = spots.map((l, i) => { const m = new THREE.InstancedMesh(pineGeo(i ? 6 : 11, i ? 6 : 11), pineMat, l.length); l.forEach(([x, z, h], j) => { const [X, Z] = spread(x, z); m.setMatrixAt(j, M4(X, landAt(x, z) - .15, Z, h * (.85 + rnd() * .3), h, h * (.85 + rnd() * .3), 0, rnd() * 6.28, 0)); }); m.frustumCulled = false; m.matrixAutoUpdate = false; m.max = l.length; m.name = 'pines' + i; G.add(m); return m; });

  /* ---------- snow in the air, smoke from the chimneys ---------- */
  const cards = (n, fill, vs, fs, o) => { const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(2, 2), a = new Float32Array(n * 4); g.index = q.index; g.setAttribute('position', q.attributes.position); fill(a); g.setAttribute('aR', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = n; put(g, shader('attribute vec4 aR; varying vec2 vU; varying float vA; varying vec3 vC; vec3 side(){ return vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]); } vec3 upw(){ return vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]); }\n' + vs, fs, { transparent: true, depthWrite: false, ...o }), { renderOrder: 10 }); return g; };
  const flakes = cards(1100, (a) => { for (let i = 0; i < a.length; i++) a[i] = rnd(); }, /* glsl */`void main(){ vec3 B = vec3(44.,13.,${BIG ? '80.' : '48.'}), p = aR.xyz*B; p.y -= uTime*(.42+.45*aR.w); p.x += uTime*.16; p.xz += .45*vec2(sin(uTime*.6+aR.w*40.),cos(uTime*.47+aR.x*40.)); p = mod(p,B)-vec3(22.,0.,${BIG ? '52.' : '20.'});
  float d = length(cameraPosition-p), hi = smoothstep(8.,18.,cameraPosition.y), s = max(.016+.020*aR.w*aR.w, d*.0011); vA = smoothstep(.5,2.5,d)*smoothstep(0.,.5,p.y)*smoothstep(13.,10.,p.y)*mix(.85,.42,hi); vU = position.xy; vC = uSkyCol*.9+uSunCol*.20+warm(p)*.6+glowAt(p,vec3(0.,1.,0.)); gl_Position = ${PV}*vec4(p+(side()*position.x+upw()*position.y)*s,1.); }`,
  'varying vec2 vU; varying float vA; varying vec3 vC; void main(){ float r = length(vU); gl_FragColor = vec4(vC, smoothstep(1.,.15,r)*vA); }');
  const chim = CABINS.map(([x, z, ry, s]) => { const [dx, dz] = shift(x, z); return V(1.35, 4.75, -.7).applyMatrix4(M4(x, landAt(x, z) - .1, z, s, s, s, 0, ry, 0)).add(V(dx, 0, dz)); });
  cards(18, (a) => { for (let i = 0; i < 18; i++) { const c = chim[i % 2]; a.set([c.x, c.y, c.z, (i >> 1) / 9], i * 4); } }, `void main(){ float t = fract(aR.w+uTime*.045), s = .22+1.5*t; vec3 p = aR.xyz+vec3(.94,0.,.34)*(t*t*3.4+.25*sin(uTime*.5+t*7.)*t)+vec3(0.,t*5.2,0.); vU = position.xy; vC = vec3(.13,.18,.23)+warm(aR.xyz)*.2*(1.-t); vA = .34*smoothstep(0.,.08,t)*(1.-t)*(1.-t); gl_Position = ${PV}*vec4(p+(side()*position.x+upw()*position.y)*s,1.); }`,
    'varying vec2 vU; varying float vA; varying vec3 vC; void main(){ float r = length(vU), n = texture2D(uNo,vU*.22+vC.xy+uTime*.01).r; gl_FragColor = vec4(vC, smoothstep(1.,.1,r+(n-.5)*.7)*vA); }');

  /* ---------- live ---------- */
  const target = new Float32Array(NRUNE), delay = new Float32Array(NRUNE).fill(-1), amp = new Float32Array(NRUNE), rv = uRune.value, base0 = { L: 0, R: RUNES_SIDE, F: RUNES_SIDE * 2 };
  let pull = 0, rise = 1, riseV = 1, pend = false;
  const slot = (w, i) => (w in base0 ? base0[w] + clamp(i | 0, 0, (w === 'F' ? RUNES_FAR : RUNES_SIDE) - 1) : -1);
  const queue = (id, t, a) => { if (delay[id] < 0 || a > amp[id]) { delay[id] = t; amp[id] = a; } };
  bus.on('bounce', (e) => {
    if (e.kind === 'block') { if (e.block < 3) uFlare.value.setComponent(e.block | 0, 2.6); return; }
    if (e.kind !== 'wall') return; const p = e.pos, w = e.wall, n = w === 'F' ? RUNES_FAR : RUNES_SIDE, i = clamp(Math.floor(w === 'F' ? p.x - YARD.x0 : p.z - YARD.z0), 0, n - 1), id = slot(w, i); if (id < 0) return;
    target[id] = .9; queue(id, 0, 5.2); for (let k = 1; k < 9; k++) for (const s of [-1, 1]) if (i + s * k >= 0 && i + s * k < n) queue(id + s * k, k * .045, 2.6 * Math.pow(.72, k - 1));     // the ice gives speed: a wider flare than stone
  });
  bus.on('end', (e) => { if (e.win) for (let i = 0; i < NRUNE; i++) queue(i, i * .035, 1.6); });
  bus.on('draw', (e) => { pull = e.pull; }); bus.on('cancel', () => { pull = 0; }); bus.on('release', () => { pull = 0; });
  bus.on('stage', () => { target.fill(0); pend = true; riseV = -1; if (!bIce.count) { buildBlocks(); pend = false; rise = 0; riseV = 1; } });
  const railSeen = () => { if (G.rail) G.rail.visible = !(ctx.view === 'third' && (ctx.state === 'aim' || ctx.state === 'draw')); };
  bus.on('view', railSeen); bus.on('state', railSeen); railSeen();
  function setTier(t) { flakes.instanceCount = [380, 550, 1100, 1100][t] ?? 1100; pines[1].count = Math.round(pines[1].max * ([.5, .6, 1, 1][t] ?? 1)); }
  setTier(ctx.tier ?? 2);
  return {
    group: G, setTier,
    runePos(w, idx, out = new THREE.Vector3()) { if (BIG && ctx.api.arena) return ctx.api.arena.runePos(w, idx, out); const id = slot(w, idx); if (id < 0) return out.set(YARD.x0 + .5 + idx, AH, YARD.z1); return out.set(runeXYZ[id * 3], runeXYZ[id * 3 + 1], runeXYZ[id * 3 + 2]); },
    update(dt) {
      const k = 1 - Math.exp(-dt * 2.8), f = uFlare.value;
      for (let i = 0; i < NRUNE; i++) { if (delay[i] >= 0) { delay[i] -= dt; if (delay[i] < 0) { rv[i] = Math.max(rv[i], amp[i]); amp[i] = 0; } } rv[i] += (target[i] - rv[i]) * k; }
      f.multiplyScalar(1 - k);
      if (riseV < 0) { rise = Math.max(0, rise - dt / .3); if (rise === 0) { if (pend) buildBlocks(); pend = false; riseV = 1; } } else if (rise < 1) rise = Math.min(1, rise + dt / .85);
      const up = rise < 1 && riseV > 0 ? 1 - Math.pow(1 - rise, 3) * Math.cos(rise * 7) : rise; blkG.position.y = Math.min(0, (up - 1) * SINK); blkG.visible = rise > .002;
      uPull.value += ((pull || ctx.aim?.pull || 0) - uPull.value) * Math.min(1, dt * 10); railSeen();
    },
  };
}

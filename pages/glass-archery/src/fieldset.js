// Green fields, the built and the grown: sky, hills, school towers, drystone yard with rune plates, stone blockers,
// free-standing stained windows (paints ctx.U.uWinTex), ruins, trees. Ground, grass, flowers and beams: field.js.
import * as THREE from 'three';
import { YARD, AH, BLOCK_H, FRAMES, ARCANE, MARKS, RUNES_SIDE, RUNES_FAR, BIG, ROOM, mulberry32, noise2, clamp } from './layout.js';
import { spread } from './spread.js';
import { PI, V, lerp, ss, CZ, FZ, hAt, LAND, noiseTex, canvas, arch, Kit, M4, stoneGeo } from './field-land.js';

const NRUNE = RUNES_SIDE * 2 + RUNES_FAR, NRING = 4, NBLK = 3, SINK = BLOCK_H + .2;
// Big: the far windows stand on ROOM.z0, everything on their wall K times the size. F0: the frames at Small size (paint and build, then scale)
const K = BIG ? ROOM.x1 / 10.5 : 1, F0 = BIG ? FRAMES.map((f) => ({ ...f, x: f.x / K, w: f.w / K, y0: f.y0 / K, ys: f.ys / K })) : FRAMES;
const TEAL = new THREE.Color(ARCANE).toArray().map((v) => v.toFixed(3)).join(',');

function markAtlas() {     // 8 x 4 glyphs
  const [c, g] = canvas(1024, 512); g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 512); g.lineCap = g.lineJoin = 'round';
  MARKS.forEach((m, i) => { g.save(); g.translate((i % 8) * 128 + 64, (i >> 3) * 128 + 64); g.scale(1.12, 1.12); const p = new Path2D(m);
    g.strokeStyle = '#0f0'; g.globalCompositeOperation = 'lighter'; g.shadowColor = '#0f0'; g.shadowBlur = 14; g.lineWidth = 5; g.globalAlpha = .55; g.stroke(p); g.shadowBlur = 0; g.globalAlpha = 1; g.strokeStyle = '#f00'; g.lineWidth = 5.5; g.stroke(p); g.restore(); });
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
}
// ragged spray of leaves on bent twigs. r: leaf tone, g: coverage (opaque ground tone, so far mips keep a clean rim)
function leafTex(rnd) {
  const [c, g] = canvas(256, 256); g.fillStyle = 'rgb(165,0,0)'; g.fillRect(0, 0, 256, 256);
  for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283 + rnd() * .7, R = 62 + rnd() * 58, bend = (rnd() - .5) * 1.3, n = 13 + R / 9 | 0;
    for (let i = 0; i < n; i++) { const t = (i + rnd()) / n, b = a + bend * t, w = (rnd() - .5) * 40 * (1.15 - t), x = 128 + Math.cos(b) * R * t - Math.sin(b) * w, y = 128 + Math.sin(b) * R * t + Math.cos(b) * w, l = 118 + rnd() * 137 | 0, s = .85 + rnd() * .55;
      g.save(); g.translate(clamp(x, 16, 240), clamp(y, 16, 240)); g.rotate(b + (rnd() - .5) * 2); g.scale(s, s); g.fillStyle = `rgb(${l},255,0)`; g.beginPath(); g.moveTo(-12, 0); g.quadraticCurveTo(-1, -9, 13, 0); g.quadraticCurveTo(-1, 9, -12, 0); g.fill(); g.restore(); } }
  return new THREE.CanvasTexture(c);
}
// same mapping as the hall. White + opaque = open air, clear = stone
function paintWindows() {
  const W = 1536, H = 951, [c, g] = canvas(W, H), rnd = mulberry32(77);
  g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.setTransform(W / 21, 0, 0, -H / 13, W / 2, H);
  const pal = { sky: ['#4fb4d8', '#2f86c4', '#7fd0dd', '#3a6fc0'], leaf: ['#4fae5c', '#8cc84e', '#2f9a78', '#c9dd62'], warm: ['#ffc23e', '#ff9a34', '#f4693c', '#ffe07a'], rose: ['#e8517a', '#c03f9a', '#ff7f6a', '#8a4fd0'] };
  const pick = (k) => pal[k][rnd() * 4 | 0], lead = (w) => { g.lineWidth = w; g.strokeStyle = '#000'; };
  for (const f of F0) {
    g.save(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); arch(g, f, .55); g.fill(); g.restore();
    g.save(); g.beginPath(); const top = arch(g, f); g.clip();
    // field of quarries: blue above, green below, sun-warm middle
    const s = .36; for (let j = -1; j < 32; j++) for (let i = -9; i < 9; i++) { const x = f.x + (i + (j & 1) * .5) * s, y = f.y0 + j * s * .62; const h = (y - f.y0) / (top - f.y0) + (rnd() - .5) * .22;
      g.fillStyle = pick(h < .3 ? 'leaf' : h < .52 ? 'warm' : h < .72 ? 'rose' : 'sky'); g.beginPath(); g.moveTo(x, y - s * .62); g.lineTo(x + s / 2, y); g.lineTo(x, y + s * .62); g.lineTo(x - s / 2, y); g.closePath(); g.fill(); lead(.035); g.stroke(); }
    const petals = (x, y, r, n, k1, k2) => { g.fillStyle = '#1d3f86'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); lead(.06); g.stroke();
      for (let i = 0; i < n; i++) { g.save(); g.translate(x, y); g.rotate(i / n * 2 * PI); g.fillStyle = pick(i & 1 ? k1 : k2); g.beginPath(); g.moveTo(r * .24, 0); g.quadraticCurveTo(r * .62, r * .42, r * .95, 0); g.quadraticCurveTo(r * .62, -r * .42, r * .24, 0); g.fill(); lead(.04); g.stroke(); g.restore(); }
      g.fillStyle = '#ffd65a'; g.beginPath(); g.arc(x, y, r * .27, 0, 7); g.fill(); lead(.05); g.stroke(); };
    if (f.two) { petals(f.x, f.ys + 1.65, 1.02, 12, 'warm', 'rose'); for (const s2 of [-1, 1]) petals(f.x + s2 * f.w * .25, f.ys - 1.15, .74, 8, s2 < 0 ? 'sky' : 'warm', 'leaf'); }
    else petals(f.x, f.ys - .1, .68, 10, 'warm', 'sky');
    g.restore();
  }
  const t = new THREE.CanvasTexture(c); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; return t;
}

export function createFieldset(ctx) {
  const { scene, U, bus } = ctx, A = ctx.api.atmos, rnd = mulberry32(4242), G = new THREE.Group(); G.name = 'fieldset'; scene.add(G);
  ctx.camera.far = 700; ctx.camera.updateProjectionMatrix();
  U.uWinTex.value = paintWindows();
  const uNo = { value: noiseTex() }, HEAD = A.ATMOS_GLSL + (/float fieldGap/.test(A.ATMOS_GLSL) ? '' : '\nfloat fieldGap(vec3 p){ return .7; }\n') + 'uniform sampler2D uNo;\n';   // admin default: light owner's cloud gaps may be absent
  const own = { uRune: { value: new Float32Array(NRUNE) }, uPull: { value: 0 }, uRing: { value: Array.from({ length: NRING }, () => new THREE.Vector4(0, -50, 0, 999)) }, uHeal: { value: 1 } };
  const shader = (vs, fs, o = {}, u = {}) => new THREE.ShaderMaterial({ uniforms: { ...A.atmosUniforms(ctx), uNo, ...u }, vertexShader: HEAD + LAND + vs, fragmentShader: HEAD + fs, ...o });
  const put = (g, m, o = {}, parent = G) => { const q = new THREE.Mesh(g, m); q.frustumCulled = false; q.matrixAutoUpdate = false; Object.assign(q, o); parent.add(q); return q; };

  /* ---------- sky ---------- */
  put(new THREE.SphereGeometry(600, 24, 16), shader('varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position = p.xyww; gl_Position.z *= .99999; }', /* glsl */`
varying vec3 vD;
float N(vec2 p){ return texture2D(uNo, p).r; }
float N0(vec2 p){ return textureLod(uNo, p, 0.).r; }
float cum(vec2 q){ float a = N0(q*.21), b = textureLod(uNo, q*.55+.3, 0.).g, c = textureLod(uNo, q*1.45+.7, 0.).g; return a*.72 + (1.-b)*.36 + (1.-c)*.13; }
vec4 bank(vec3 d, float az, float saz, float s){      // cumulus standing on the horizon: rgb, cover
  vec2 q = vec2(az*1.15 + uTime*.0016, d.y*2.3 + .13);
  float prof = .20 + .34*N(vec2(az*.11+.17, .37)) - .55*abs(d.y - .16) , w = cum(q) - (1.02 - prof);
  vec2 ls = normalize(vec2(saz-az, uSunDir.y - d.y)+1e-4)*.055; float w2 = cum(q + ls*vec2(1.15,2.3)) - (1.02 - prof);
  float a = smoothstep(.0, .13, w)*smoothstep(.0, .06, d.y+.02), lit = clamp(.62 - (w2 - w)*3.2 - w*.75, 0., 1.);
  vec3 cc = mix(mix(vec3(.27,.39,.58),vec3(.30,.36,.46),pow(s,3.)), vec3(1.0,.93,.80), lit*(1.-.55*pow(s,5.))); cc += vec3(.8,.56,.30)*pow(s,9.)*exp(-w*9.);
  cc = mix(cc, vec3(.72,.76,.74), .35*exp(-d.y*9.));
  return vec4(cc, a*.93); }
void main(){ vec3 d = normalize(vD); float s = max(dot(d,uSunDir),0.); vec3 c = skyGrad(d);
  float az = atan(d.x, -d.z), saz = atan(uSunDir.x, -uSunDir.z);
  // 1. cumulus banks. The two ends of the circle melt into each other behind the player
  vec4 bk = bank(d, az, saz, s); float seam = 3.14159 - abs(az); if (seam < .5) bk = mix(bk, bank(d, az - sign(az)*6.28319, saz, s), .5*smoothstep(.5,0.,seam));
  c = mix(c, bk.rgb, bk.a);
  // 2. soft high sheets with gaps, drifting overhead
  if (d.y > .02) { vec2 h = d.xz/(d.y+.22)*.5 + uTime*.0022; float k = N(h*.36)*.75 + (1.-texture2D(uNo,h*.9+.4).g)*.35, k2 = N((h+normalize(uSunDir.xz)*.11)*.36)*.75 + (1.-texture2D(uNo,(h+normalize(uSunDir.xz)*.11)*.9+.4).g)*.35;
    float m = smoothstep(.68-.16*pow(s,4.),.92-.10*pow(s,4.),k)*smoothstep(.06,.34,d.y); vec3 hc = mix(vec3(.36,.50,.72), vec3(1.12,1.03,.88), clamp(.55+(k-k2)*3.,0.,1.)*(1.-.6*pow(s,5.))); hc += vec3(.55,.40,.22)*pow(s,14.)*(1.-m*.6); c = mix(c, hc, m*.72); }
  c *= 1.-.42*pow(s,5.); c += vec3(6.,4.8,3.)*smoothstep(.99935,.9998,s) + vec3(1.2,.85,.42)*pow(s,200.);
  gl_FragColor = vec4(c, 1.); }`, { side: THREE.BackSide, depthWrite: false }), { renderOrder: -10 });

  /* ---------- far hills: three layers, one draw ---------- */
  { const p = [], a = [], ix = []; [[150, 9, 17, .0, 3], [235, 17, 34, .45, 5], [370, 30, 62, 1., 8]].forEach(([R, lo, hi, k, sd]) => { const b0 = p.length / 3, n = 240, H = (t) => { let h = lo + (hi - lo) * noise2(t * 2.3 + sd * 7 + 9, sd, 5) + (hi - lo) * .22 * noise2(t * 9 + 30, sd, 6);
        return h + (1 - k) * 1.8 * Math.max(0, noise2(t * 46 + 200, 1, 9) - .45) * 3 + (1 - k * .6) * 1.1 * noise2(t * 120 + 900, 1, 10); };
      for (let i = 0; i <= n; i++) { const t = -PI + 2 * PI * i / n, x = Math.sin(t) * R, z = -Math.cos(t) * R, h = lerp(H(t), H(Math.abs(t)), ss(2.3, PI, Math.abs(t)));   // full circle, ends meet
        p.push(x, -14, z, x, h, z); a.push(k, t, k, t); if (i < n) { const q = b0 + i * 2; ix.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); } } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(a, 2)); g.setIndex(ix);
    put(g, shader('attribute vec2 aK; varying vec2 vK; varying vec3 vP; void main(){ vK=aK; vP=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }', /* glsl */`
varying vec2 vK; varying vec3 vP; void main(){ vec3 d = normalize(vP-cameraPosition); float s = max(dot(d,uSunDir),0.), n = texture2D(uNo, vec2(vK.y*2.387, vP.y*.012+vK.y*1.114)).r, f = texture2D(uNo, vec2(vK.y*14.006, vP.y*.16)).g;
  vec3 c = mix(vec3(.13,.27,.12), vec3(.33,.50,.62), vK.x); c *= .72+.55*n*(1.-vK.x*.6); c *= mix(.7+.5*f, 1., .3+.7*vK.x); c += vec3(.25,.30,.08)*(1.-vK.x)*smoothstep(.45,.7,fieldGap(vP*.35))*.7;
  vec3 hz = mix(vec3(.60,.76,.84), vec3(1.25,1.05,.72), pow(s,4.)); c = mix(c, hz, (.22+.42*vK.x)*mix(1.25,.75,smoothstep(0.,30.,vP.y))); gl_FragColor = vec4(c,1.); }`, { side: THREE.DoubleSide }), { renderOrder: -5 }); }

  /* ---------- school towers on their hill ---------- */
  { const K = new Kit(), cyl = new THREE.CylinderGeometry(1, 1.06, 1, 9), cone = new THREE.ConeGeometry(1, 1, 9), box = new THREE.BoxGeometry(1, 1, 1), ox = 34, oz = -205, oy = 17, S = 0x8d8a86, Rf = 0x3f5f7c;
    const tw = (x, z, r, h, rh) => { K.add(cyl, M4(ox + x, oy + h / 2 - 6, oz + z, r, h + 12, r), S); K.add(cyl, M4(ox + x, oy + h, oz + z, r * 1.2, r * .5, r * 1.2), S); K.add(cone, M4(ox + x, oy + h + rh / 2 + r * .2, oz + z, r * 1.35, rh, r * 1.35), Rf); };
    tw(0, 0, 3.4, 30, 15); tw(-9, 3, 2.3, 21, 11); tw(9, 2, 2.6, 24, 12); tw(18, 4, 2, 15, 9); tw(-17, 5, 1.8, 13, 8); tw(4.6, -3, 1.3, 37, 9); tw(26, 6, 1.5, 10, 6);
    K.add(box, M4(1, oy + 3, oz + 4, 30, 18, 7), S); K.add(box, M4(ox + 1, oy + 5, oz + 4, 28, 20, 7), S); K.add(new THREE.CylinderGeometry(.01, 5, 1, 4), M4(ox + 1, oy + 18, oz + 4, 4.2, 6, 1, 0, 0, 0), Rf);
    for (const p of [K.p]) for (let i = 0; i < p.length; i += 3) if (p[i] < ox - 40) p[i] = ox;     // nothing floats
    put(K.geo(), shader('attribute vec3 color; varying vec3 vC,vP,vN; void main(){ vC=color; vP=position; vN=normal; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }', /* glsl */`
varying vec3 vC,vP,vN; void main(){ vec3 d = normalize(vP-cameraPosition); float s = max(dot(d,uSunDir),0.); vec3 n = normalize(vN); vec3 c = vC*(uSunCol*.30*max(dot(n,normalize(uSunDir+vec3(-.8,.0,.7))),0.)+uSkyCol*.55);
  vec2 w = vec2(atan(n.x,n.z)*2.2+vP.x*.4, vP.y*.36); vec2 f = abs(fract(w)-.5); float h = fract(sin(dot(floor(w),vec2(12.9,78.2)))*43758.5); if (abs(n.y)<.3 && vC.r>.2) c = mix(c, vec3(2.4,1.7,.7), step(f.x,.13)*step(f.y,.27)*step(.62,h));
  c = mix(c, mix(vec3(.56,.72,.82), vec3(1.2,1.,.7), pow(s,4.)), .46); gl_FragColor = vec4(c,1.); }`), { renderOrder: -4 }); }

  /* ---------- drystone walls, blockers, frame stubs: walls in 2 instanced draws, blockers in 1 ---------- */
  const stones = [], core = new Kit(), unit = new THREE.BoxGeometry(1, 1, 1);
  const run = (len, at, H, seed, top = true) => {  // at(s, y, off) -> [x, y, z, yaw]; H(s) height
    const rr = mulberry32(seed); let y = 0, row = 0; const hm = 1.35;
    while (y < hm * 9) { const ch = .19 + rr() * .07; let s = -rr() * .25, any = false; while (s < len) { const l = .28 + rr() * .42, s0 = Math.max(0, s), s1 = Math.min(len, s + l); s += l; if (s1 - s0 < .1) continue; const m = (s0 + s1) / 2, h = H(m); if (y + ch * .5 > h) continue; any = true;
        const [x, yy, z, yaw] = at(m, y + ch / 2 + (rr() - .5) * .02); stones.push([x, yy, z, s1 - s0 - .015, ch * 1.02, .50 + rr() * .05, (rr() - .5) * .05, yaw + (rr() - .5) * .05, (rr() - .5) * .06, rr()]); } y += ch; row++; if (!any) break; }
    if (top) for (let s = .08; s < len;) { const l = .34 + rr() * .42, h = H(s); const [x, yy, z, yaw] = at(s + l / 2, h + .05, .09); if (h > .3) stones.push([x, yy, z, l, .15 + rr() * .07, .50 + rr() * .1, (rr() - .5) * .08, yaw + (rr() - .5) * .08, (rr() - .5) * .07, rr()]); s += l + .015; } };
  const wy = 1.12;
  if (!BIG) {
  run(22.5, (s, y, o = 0) => [-5.27 - o, y, YARD.z0 - .5 + s, PI / 2], () => wy, 1); run(22.5, (s, y, o = 0) => [5.27 + o, y, YARD.z0 - .5 + s, PI / 2], () => wy, 2); run(10, (s, y, o = 0) => [-5 + s, y, -6.77 - o, 0], () => wy, 3);
  for (const x of [-5.27, 5.27]) core.add(unit, M4(x, .55, 4.3, .36, 1.1, 22.3), 0x1c2016); core.add(unit, M4(0, .55, -6.77, 10.6, 1.1, .36), 0x1c2016);
  }
  // ruin stubs beside the frames
  const stub = (x0, x1, h0, h1, sd) => { run((x1 - x0) * K, (s, y) => [x0 * K + s, y, FZ, 0], (s) => lerp(h0, h1, s / ((x1 - x0) * K)) * K + .35 * (noise2(s * 2.2 + sd, sd, 2) - .5), sd, false); };
  stub(-9.2, -6.15, .5, 4.4, 21); stub(-.9, 3.0, 2.7, 1.0, 22); stub(5.95, 8.1, 2.6, .4, 23);
  // near side: slim mossy timber rail at arrow height
  const wood = new Kit(); if (!BIG) { const pts = []; for (let i = 0; i <= 10; i++) pts.push(V(-5.2 + i * 1.04, AH - .06 + .02 * Math.sin(i * 1.7), 15.6)); wood.tube(pts, .055, .055, 0xa07c50, 7); for (const x of [-5.2, -1.75, 1.75, 5.2]) wood.tube([V(x, -.1, 15.62), V(x, 1.16, 15.62)], .085, .07, 0x8f6c44, 7); }

  /* window frames: extruded stone + tracery */
  const stoneK = new Kit(), glassP = [], glassU = [], glassI = [];
  for (const f of F0) { const sh = new THREE.Shape(); const o = { ...f, y0: f.y0 }; arch(sh, o, .52); const hole = new THREE.Path(); arch(hole, f); sh.holes.push(hole);
    const ex = new THREE.ExtrudeGeometry(sh, { depth: .5, bevelEnabled: true, bevelSize: .07, bevelThickness: .09, bevelSegments: 1, curveSegments: 6 }); stoneK.add(ex, M4(0, 0, FZ - .25), 0xc4b99c);
    stoneK.add(unit, M4(f.x, .36, FZ, f.w + 1.5, .8, 1.0), 0x8b8676); stoneK.add(unit, M4(f.x, .8, FZ, f.w + 1.15, .22, .82), 0x9a9484);
    for (const s of [-1, 1]) { const x = f.x + s * (f.w / 2 + .52); stoneK.add(unit, M4(x, f.ys * .36, FZ + .1, .42, f.ys * .72, 1.0), 0x8d8878); stoneK.add(unit, M4(x, f.ys * .74, FZ + .06, .34, .3, .8, .5), 0x99937f); }
    const T = (pts, r = .085) => stoneK.tube(pts, r, r, 0xc9bfa4, 6), arc = (x, y, r, a0, a1, n = 14) => Array.from({ length: n + 1 }, (_, i) => V(x + r * Math.cos(lerp(a0, a1, i / n)), y + r * Math.sin(lerp(a0, a1, i / n)), FZ));
    if (f.two) { T([V(f.x, f.y0, FZ), V(f.x, f.ys + .25, FZ)], .11); T(arc(f.x, f.ys + 1.65, 1.08, 0, 2 * PI, 26), .09); for (const s of [-1, 1]) { const c = f.x + s * f.w * .25, w = f.w * .5; T(arc(c + w * .5, f.ys - .35, w, PI, PI * .68, 7)); T(arc(c - w * .5, f.ys - .35, w, 0, PI * .32, 7)); } }
    const g = new THREE.ShapeGeometry((() => { const q = new THREE.Shape(); arch(q, f); return q; })()), b = glassP.length / 3; for (let i = 0; i < g.attributes.position.count; i++) { const x = g.attributes.position.getX(i), y = g.attributes.position.getY(i); glassP.push(x * K, y * K, FZ); glassU.push((x + 10.5) / 21, y / 13); } for (const i of g.index.array) glassI.push(b + i); }
  if (BIG) for (let i = 0; i < stoneK.p.length; i += 3) { stoneK.p[i] *= K; stoneK.p[i + 1] *= K; }
  // two far ruined arches of Wrenlight, no glass
  const ruin = (cx, cz, k, ry, brk) => { [cx, cz] = spread(cx, cz); const y = hAt(cx, cz), f = { x: 0, w: 4.6, y0: -1.2, ys: 4.4 }, m = M4(cx, y, cz, k, k, k, 0, ry, 0); const r = 2.3 + .4, R = f.w * .98 + .4, c0 = f.w * .98 - f.w / 2, a = Math.acos(c0 / R);
    for (const s of [-1, 1]) { stoneK.add(unit, m.clone().multiply(M4(s * r, 1.6, 0, .95, 6.4, 1.15)), 0x8d8878); stoneK.add(unit, m.clone().multiply(M4(s * r, 4.6, 0, 1.2, .35, 1.4)), 0x99937f); const n = 9; for (let i = 0; i < n; i++) { if (s > 0 && i > brk) break; const t = a * (i + .5) / n; stoneK.add(unit, m.clone().multiply(M4(s * (R * Math.cos(t) - c0), 4.8 + R * Math.sin(t), 0, .86, R * a / n * 1.04, 1.0, 0, 0, s * t)), 0x928c7b); } } };
  ruin(15.5, -27, 1.25, -.35, 5); ruin(-19, -40, 1.5, .4, 9);

  const stoneMat = (inst, ring) => { const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .93, vertexColors: !inst });
    m.onBeforeCompile = (s) => { s.uniforms.uNo = uNo; if (ring) { s.uniforms.uRing = own.uRing; s.uniforms.uHeal = own.uHeal; } s.fragmentShader = `uniform sampler2D uNo;\n${ring ? `#define RING\nuniform vec4 uRing[${NRING}]; uniform float uHeal;\n` : ''}` + s.fragmentShader.replace('#include <color_fragment>', /* glsl */`#include <color_fragment>
  { vec3 fn = normalize(cross(dFdx(atmP),dFdy(atmP))); vec2 q = abs(fn.y)>.6 ? atmP.xz : (abs(fn.x)>abs(fn.z) ? atmP.zy : atmP.xy);
    float n = texture2D(uNo,q*.55).r, f = texture2D(uNo,q*2.1).g, h = texture2D(uNo,q*.13+.2).r; diffuseColor.rgb *= .38+.62*f+.50*n;
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.62,.60,.50)*.8, .55*smoothstep(.72,.8,texture2D(uNo,q*1.1+.5).r));      // lichen
    float moss = smoothstep(.50,.78, fn.y*.34 + n*.50 + h*.32 + .22*smoothstep(.5,.0,atmP.y)); diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.055,.12,.016),vec3(.15,.21,.03),f), moss*.92);
    diffuseColor.rgb *= mix(.45,1.,smoothstep(-.05,.35,atmP.y));
    float nr = smoothstep(6.,1.2,length(cameraPosition-atmP)); if (nr > 0.) diffuseColor.rgb *= mix(1., .40+.85*texture2D(uNo,q*3.7).g+.55*texture2D(uNo,q*9.+.4).r, nr*.85); }`).replace('#include <emissivemap_fragment>', /* glsl */`#include <emissivemap_fragment>
  #ifdef RING
  { float e = 0.; for (int i = 0; i < ${NRING}; i++) { vec4 r = uRing[i]; if (r.w > 900.) continue; float d = length(atmP-r.xyz), w = r.w, v = texture2D(uNo,(atmP.xz+atmP.y)*.9).g;
      e += 1.9*exp(-pow((d-w*3.2)*7.,2.))*exp(-w*2.6) + .7*exp(-pow((d-max(w-.12,0.)*3.2)*9.,2.))*exp(-w*2.8);      // two rings run over the stones
      e += smoothstep(.20,.06,v)*exp(-d*3.2)*(.5+3.5*exp(-w*2.))*uHeal; }                                              // light left in the cracks till the next stage
    totalEmissiveRadiance += vec3(TEAL)*e; }
  #endif`.replace('TEAL', TEAL)); }; return A.atmos(m); };
  const wallMat = stoneMat(true, true), cols = [0xb8ab92, 0x9c9484, 0xc6b594, 0x8a877c, 0xb09c7e].map((c) => new THREE.Color(c)), tint = new THREE.Color();
  const cut = (g) => { const i = [...g.index.array], f = i.length / 6; i.splice(f * 3, f); g.setIndex(i); g.clearGroups(); return g; };       // nobody sees the underside
  const stoneMesh = (g, max, parent) => { const m = new THREE.InstancedMesh(g, wallMat, max); m.frustumCulled = false; m.receiveShadow = true; m.matrixAutoUpdate = false; m.count = 0; parent.add(m); return m; };
  let bStones = null;                                                        // blockers a shade darker: their sunlit ends went pale beside the lens
  const lay = (m, s) => { const j = m.count++; m.setMatrixAt(j, M4(s[0], s[1], s[2], s[3], s[4], s[5], s[6], s[7], s[8])); m.setColorAt(j, tint.copy(cols[(s[9] * 5) | 0]).multiplyScalar((.62 + .4 * ((s[9] * 37) % 1)) * (m === bStones ? .7 : 1))); };
  const walls = [cut(stoneGeo(1)), cut(stoneGeo(2))].map((g) => stoneMesh(g, Math.ceil(stones.length / 2), G)); stones.forEach((s, i) => lay(walls[i & 1], s));
  if (!BIG) put(core.geo(), new THREE.MeshBasicMaterial({ color: 0x0c100a }), { castShadow: true });
  put(stoneK.geo(), stoneMat(false));

  /* blockers: rise out of the turf, sink back into it */
  const blk = new THREE.Group(); G.add(blk); const NS = NBLK * 110; bStones = stoneMesh(cut(stoneGeo(1, 5, 7, .02)), NS, blk);     // the tail camera passes these at arm's length: finer and flatter than the walls
  const bCore = new THREE.InstancedMesh(unit, new THREE.MeshBasicMaterial({ color: 0x10140c }), NBLK); bCore.frustumCulled = false; bCore.castShadow = true; bCore.count = 0; blk.add(bCore);
  function buildBlocks() {
    if (BIG) return;      // hall walls are the arena's
    bStones.count = 0; const list = (ctx.stage?.blocks || []).slice(0, NBLK); bCore.count = list.length;
    list.forEach((b, i) => { const lx = b.w > b.h, L = lx ? b.w : b.h, T = lx ? b.h : b.w, cx = b.x + b.w / 2, cz = b.z + b.h / 2, rr = mulberry32(90 + i);
      for (let y = 0; y < BLOCK_H - .1;) { const top = y > 1.45, ch = top ? .2 : Math.min(1.56 - y, .2 + rr() * .17);
        for (let s = 0; s < L - .02;) { let l = .3 + rr() * .62; if (L - s - l < .3) l = L - s; const m = s + l / 2 - L / 2, ov = top ? 1.14 : .96 + rr() * .1;
          if (bStones.count < NS) lay(bStones, [lx ? cx + m : cx, y + ch / 2, lx ? cz : cz + m, l - .012, ch * 1.02, T * ov, 0, (lx ? 0 : PI / 2) + (rr() - .5) * .09, (rr() - .5) * .03, rr()]); s += l; } y += ch; }
      bCore.setMatrixAt(i, M4(cx, .8, cz, b.w - .12, 1.6, b.h - .12)); });
    bStones.instanceMatrix.needsUpdate = bCore.instanceMatrix.needsUpdate = true; if (bStones.instanceColor) bStones.instanceColor.needsUpdate = true;
  }
  buildBlocks();

  /* stained glass of the frames */
  { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(glassP, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(glassU, 2)); g.setIndex(glassI);
    put(g, shader('varying vec2 vU; varying vec3 vP; void main(){ vU=uv; vP=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }', /* glsl */`varying vec2 vU; varying vec3 vP; void main(){ vec3 t = texture2D(uWinTex,vU).rgb; t = t*t*1.25+t*.06; vec3 d = normalize(vP-cameraPosition); float s = max(dot(d,uSunDir),0.), b = texture2D(uNo,vP.xy*.4).r, r = texture2D(uNo,vP.xy*1.7).g;
  vec3 c = t*((.62+.55*b+.3*r)*vec3(1.1,1.1,1.1) + uSunCol*(.10+.32*pow(s,14.))) ; gl_FragColor = vec4(applyFog(c,vP,cameraPosition),1.); }`, { side: THREE.DoubleSide })); }


  /* rune plates: slate tablets leaning on the inner top edge, one per metre */
  const runeXYZ = new Float32Array(NRUNE * 3);
  if (!BIG) { const K = new Kit(), p = [], uv = [], idd = [], ix = [], tab = unit; let id = 0; const slate = 0x7f8d92;
    const plate = (x, z, ry) => { const m = new THREE.Matrix4().makeRotationY(ry).setPosition(x, 1.19, z).multiply(M4(0, 0, 0, 1, 1, 1, -.80, 0, 0)); K.add(tab, m.clone().multiply(M4(0, 0, 0, .84, .72, .07)), slate); const b = p.length / 3, k = (id * 7 + 3) % 32, u = (k % 8) / 8, v = 1 - (k >> 3) / 4;
      for (const [a, c] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const q = V(a * .33, c * .33, .045).applyMatrix4(m); p.push(q.x, q.y, q.z); uv.push(u + (a + 1) / 16, v - .25 + (c + 1) / 8); idd.push(id); } ix.push(b, b + 1, b + 2, b, b + 2, b + 3); const q = V(0, 0, .05).applyMatrix4(m); runeXYZ.set([q.x, q.y, q.z], id * 3); id++; };
    for (let i = 0; i < RUNES_SIDE; i++) plate(-5.06, YARD.z0 + .5 + i, PI / 2); for (let i = 0; i < RUNES_SIDE; i++) plate(5.06, YARD.z0 + .5 + i, -PI / 2); for (let i = 0; i < RUNES_FAR; i++) plate(-4.5 + i, -6.56, 0);   // ids L, R, F
    put(K.geo(), stoneMat(false), { receiveShadow: false });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aI', new THREE.Float32BufferAttribute(idd, 1)); g.setIndex(ix);
    put(g, shader(`attribute float aI; varying vec2 vU; varying float vG; uniform float uRune[${NRUNE}],uPull; void main(){ vU=uv; vG=.85+.25*sin(uTime*1.3+aI*1.7)+uPull*(.35+.25*sin(uTime*5.-aI*.8))+1.7*uRune[int(aI+.5)]; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`, `uniform sampler2D uAt; varying vec2 vU; varying float vG; void main(){ vec2 m=texture2D(uAt,vU).rg; vec3 c=mix(vec3(${TEAL}),vec3(.85,1.,.8),clamp(vG*.09-.12,0.,.7)); gl_FragColor=vec4((c*m.r*3.2+c*m.g*.8)*vG,1.); }`, { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2 }, { uAt: { value: markAtlas() }, uRune: own.uRune, uPull: own.uPull }), { renderOrder: 6 }); }


  /* ---------- trees: crowns built in uneven tiers of flat leaf shelves on real branches ---------- */
  const sets = [];
  const grove = () => { const o = { wood: new Kit(), leaves: [] }; sets.push(o); return o; };
  const KIND = { oak: { y: [3.2, 4.1, 5.1, 6.0, 6.8], r: [2.7, 3.35, 2.9, 1.9, .7], n: [5, 7, 6, 4, 2], cy: 4.6, R: 3.9 }, elm: { y: [2.9, 4.2, 5.6, 6.9, 8.1], r: [1.5, 2.2, 2.1, 1.5, .5], n: [4, 5, 5, 4, 2], cy: 5.2, R: 3.6 }, thorn: { y: [1.9, 2.6, 3.3, 3.8], r: [1.9, 2.6, 2.1, .9], n: [4, 5, 4, 2], cy: 2.6, R: 2.9 } };
  function tree(o, kind, x, z, s, cards, near) {
    [x, z] = spread(x, z);
    const K = KIND[kind], y = hAt(x, z), bark = 0x5a4a38, lean = (rnd() - .5) * .8, a0 = rnd() * 6.28, lobes = [], Y0 = K.y[0], top = V(x + lean * s, y + (Y0 - .1) * s, z + (rnd() - .5) * .5 * s), up = V(x + lean * 1.5 * s, y + K.y[K.y.length - 2] * s, z), seg = near ? 10 : 5;
    o.wood.tube([V(x, y - .4, z), V(x + .05 * s, y + .45 * s, z), V(x + lean * .3 * s, y + Y0 * .55 * s, z + .1 * s), top], .50 * s, .28 * s, bark, seg); o.wood.tube([top, top.clone().lerp(up, .5).add(V(-.15 * s, 0, .1 * s)), up], .27 * s, .06 * s, bark, near ? 7 : 4);
    if (near) for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28 + .4; o.wood.tube([V(x + Math.cos(a) * 1.05 * s, y - .12, z + Math.sin(a) * 1.05 * s), V(x + Math.cos(a) * .5 * s, y + .16 * s, z + Math.sin(a) * .5 * s), V(x, y + .9 * s, z)], .1 * s, .24 * s, bark, 6); }
    let W = 0; K.y.forEach((ty, j) => { const n = near ? K.n[j] : Math.max(1, Math.ceil(K.n[j] * .7)); for (let i = 0; i < n; i++) {
      if (j && rnd() < .13) continue;                                                              // a gap where the sky looks through
      const a = i / n * 6.28 + j * 1.9 + a0 + (rnd() - .5) * .8, d = K.r[j] * (.52 + .55 * rnd()) * (1 + .27 * Math.cos(a - a0)) * s, r = (.62 + rnd() * .75) * (near ? 1 : 1.22) * s * (kind === 'elm' ? .92 : 1);
      const c = V(lerp(top.x, up.x, j / 4) + Math.cos(a) * d, y + (ty + (rnd() - .5) * .75) * s - d * .10, z + Math.sin(a) * d); lobes.push([c, r, a]); W += r * r;
      if (near || rnd() < .4) { const f = top.clone().lerp(up, clamp(j / K.y.length - .12, 0, 1)); o.wood.tube([f, f.clone().lerp(c, .55).add(V(0, .18 * s, 0)), c], .13 * s, .03 * s, bark, near ? 5 : 3); } } });
    const C = V(x + lean * s, y + K.cy * s, z), n = V(), q = V();
    for (const [c, r, la] of lobes) { const m = Math.max(8, Math.round(cards * r * r / W)); for (let i = 0; i < m; i++) {
      const u = rnd() * 1.72 - .72, a = rnd() * 6.283, h = Math.sqrt(Math.max(0, 1 - u * u)), stray = i % 7 === 0 ? .16 + .34 * rnd() : 0; n.set(h * Math.cos(a), u, h * Math.sin(a));
      const R = r * (.60 + .62 * noise2(a * 1.6 + la * 9 + 40, u * 2.3 + 40, 8) + stray), px = c.x + n.x * R * 1.18, py = c.y + n.y * R * .60 - h * h * .16 * r, pz = c.z + n.z * R * 1.18;
      q.set(px, py, pz).sub(C); const deep = clamp(q.length() / (K.R * s), 0, 1); q.normalize(); n.multiplyScalar(.75).addScaledVector(q, .55); n.y += .15; n.normalize().multiplyScalar(clamp(.34 + .30 * (u + .7) + .42 * deep * deep, .3, 1));   // length = how open to the sky
      o.leaves.push([px, py, pz, (near ? .47 : .86) * s * (.6 + .75 * rnd()) * (stray ? .72 : 1), n.x, n.y, n.z, rnd()]); } }
  }
  const front = grove(), back = grove();
  tree(front, 'oak', 10.4, -9.5, 1.3, 1900, true); tree(front, 'oak', -13.6, -15, 1.55, 1900, true);
  [['oak', 24, -34, 1.5], ['elm', 30, -40, 1.8], ['oak', -30, -52, 1.9], ['elm', -38, -46, 1.6], ['oak', 7, -62, 1.6], ['elm', 13, -66, 1.8], ['oak', -9, -78, 1.7], ['oak', 44, -70, 2.2], ['elm', -52, -80, 2.4], ['thorn', 19, -20, 1.2], ['thorn', -22, -26, 1.5], ['thorn', 27, -13, 1.3], ['oak', -40, -14, 1.5], ['elm', 46, -22, 1.7]].forEach(([k, x, z, s]) => tree(front, k, x, z, s, 210, false));
  tree(front, 'oak', 16.5, 5, 1.15, 420, false); tree(front, 'elm', -17, 3, 1.1, 420, false); tree(front, 'oak', 38, 8, 1.6, 230, false); tree(front, 'thorn', -30, 9, 1.4, 200, false);
  // behind the player: a loose wood on the rise, a lone oak by the path
  tree(back, 'oak', -11.5, 37, 1.35, 620, false); tree(back, 'elm', 14, 43, 1.4, 420, false);
  [['thorn', 6, 40, 1.3], ['oak', 25, 34, 1.4], ['elm', -26, 45, 1.7], ['oak', -33, 32, 1.5], ['oak', 3, 66, 1.9], ['elm', -8, 70, 2.0], ['oak', 20, 72, 2.1], ['oak', -22, 78, 2.2], ['elm', 36, 60, 2.0], ['thorn', -17, 54, 1.6], ['oak', 50, 40, 1.9], ['elm', -52, 58, 2.3], ['oak', 9, 96, 2.5], ['elm', -40, 98, 2.6], ['oak', 44, 96, 2.6]].forEach(([k, x, z, s]) => tree(back, k, x, z, s, 210, false));
  const barkMat = (() => { const m = new THREE.MeshStandardMaterial({ roughness: .95, vertexColors: true }); m.onBeforeCompile = (s) => { s.uniforms.uNo = uNo; s.fragmentShader = 'uniform sampler2D uNo;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb *= .55+.9*texture2D(uNo,vec2((atmP.x+atmP.z)*1.3,atmP.y*.35)).g; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.08,.15,.02), .6*smoothstep(.5,.75,texture2D(uNo,atmP.xy*.5+atmP.z*.3).r));'); }; return A.atmos(m); })();
  const rail = BIG ? null : put(wood.geo(), barkMat); if (rail) rail.name = 'near-rail';
  const leafMat = shader(/* glsl */`attribute vec4 aP,aN; varying vec2 vU; varying vec3 vC,vT; varying float vA;
void main(){ vU=uv; vec3 c=aP.xyz, v=normalize(cameraPosition-c), n=normalize(aN.xyz), f=normalize(v+n*.55), x=normalize(cross(vec3(0.,1.,.02),f)), y=cross(f,x); float ao=length(aN.xyz), a=aN.w*6.28, g=gustAt(c.xz,uTime), up=smoothstep(1.,9.,c.y);
  a+=(.05+.16*g)*sin(uTime*(2.1+1.6*aN.w)+aN.w*30.);                                                     // each spray flutters
  float bob=sin(uTime*1.15+c.x*.7+c.z*.5)+.5*sin(uTime*1.9+c.y*1.3+c.x); vec3 q=c+vec3(.94,-.12,.34)*up*(.30*g+.045*bob)+vec3(0.,.05,0.)*bob*(.4+g)+x*.03*sin(uTime*3.1+aN.w*40.)*(.4+g);   // shelves ride the gust
  vec2 r=mat2(cos(a),sin(a),-sin(a),cos(a))*position.xy*aP.w; q+=x*r.x+y*r.y;
  float nl=dot(n,uSunDir), fw=pow(max(dot(-v,uSunDir),0.),3.); vec3 sun=uSunCol*(.35+.65*fieldGap(c)); vec3 al=mix(vec3(.050,.118,.020),vec3(.135,.205,.030),aN.w);
  vC=al*(sun*max(nl*.75+.25,0.)*.85*ao+mix(uGndCol*.7,uSkyCol,n.y*.5+.5)*ao*1.1); vT=al*vec3(1.6,1.5,.5)*sun*(.12+.70*fw)*smoothstep(-.7,.6,nl+n.y*.4)*ao*ao; vC=applyFog(vC,c,cameraPosition); vA=mix(.5,.24,smoothstep(15.,70.,length(cameraPosition-c)));
  gl_Position=projectionMatrix*viewMatrix*vec4(q,1.); }`, /* glsl */`uniform sampler2D uLf; varying vec2 vU; varying vec3 vC,vT; varying float vA; void main(){ vec2 t=texture2D(uLf,vU).rg; if(t.g<vA) discard; gl_FragColor=vec4((vC+vT*t.r)*(.45+.75*t.r),1.); }`, { side: THREE.DoubleSide }, { uLf: { value: leafTex(rnd) } });
  for (const o of sets) { const l = o.leaves, n = l.length, g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(2, 2), a = new Float32Array(n * 4), b = new Float32Array(n * 4);
    for (let i = n - 1; i > 0; i--) { const j = rnd() * (i + 1) | 0, t = l[i]; l[i] = l[j]; l[j] = t; }                  // shuffled, so a lower tier thins every tree alike
    l.forEach((e, i) => { for (let k = 0; k < 4; k++) { a[i * 4 + k] = e[k]; b[i * 4 + k] = e[k + 4]; } });
    g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv); g.setAttribute('aP', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('aN', new THREE.InstancedBufferAttribute(b, 4)); g.instanceCount = o.max = n;
    const wg = o.wood.geo(); wg.computeBoundingSphere(); g.boundingSphere = wg.boundingSphere.clone(); g.boundingSphere.radius += 5;
    o.mesh = put(g, leafMat, { frustumCulled: true }); put(wg, barkMat, { frustumCulled: true }); o.leaves = o.wood = null; }

  /* ---------- live: same answers to a bounce as room.js ---------- */
  const target = new Float32Array(NRUNE), delay = new Float32Array(NRUNE).fill(-1), amp = new Float32Array(NRUNE), rv = own.uRune.value, rings = own.uRing.value, base0 = { L: 0, R: RUNES_SIDE, F: RUNES_SIDE * 2 };
  let rN = 0, healing = false, pull = 0, rise = 1, riseV = 1, pend = false;
  const slot = (w, i) => (w in base0 ? base0[w] + clamp(i | 0, 0, (w === 'F' ? RUNES_FAR : RUNES_SIDE) - 1) : -1);
  const queue = (id, t, a) => { if (delay[id] < 0 || a > amp[id]) { delay[id] = t; amp[id] = a; } };
  if (!BIG) bus.on('bounce', (e) => {
    const p = e.pos, w = e.wall; if (e.kind !== 'wall' || w in base0) rings[rN++ % NRING].set(p.x, p.y, p.z, 0);
    if (e.kind !== 'wall') return; const n = w === 'F' ? RUNES_FAR : RUNES_SIDE, i = clamp(Math.floor(w === 'F' ? p.x - YARD.x0 : p.z - YARD.z0), 0, n - 1), id = slot(w, i); if (id < 0) return;
    target[id] = 1.05; queue(id, 0, 4.2); for (let k = 1; k < 6; k++) for (const s of [-1, 1]) if (i + s * k >= 0 && i + s * k < n) queue(id + s * k, k * .06, 1.5 * Math.pow(.62, k - 1));
  });
  bus.on('end', (e) => { if (e.win) for (let i = 0; i < NRUNE; i++) queue(i, i * .035, 1.6); });
  bus.on('draw', (e) => { pull = e.pull; }); bus.on('cancel', () => { pull = 0; }); bus.on('release', () => { pull = 0; });
  bus.on('stage', () => { healing = true; target.fill(0); pend = true; riseV = -1; if (!bCore.count) { buildBlocks(); pend = false; rise = 0; riseV = 1; } });
  // 3rd person: the lens stands behind the rail, so it steps out of the way while aiming
  const railSeen = () => { if (rail) rail.visible = !(ctx.view === 'third' && (ctx.state === 'aim' || ctx.state === 'draw')); };
  bus.on('view', railSeen); bus.on('state', railSeen); railSeen();

  function setTier(t) { const k = [.55, .75, 1, 1][t] ?? 1; for (const o of sets) o.mesh.geometry.instanceCount = o.max * k | 0; }
  setTier(ctx.tier ?? 2);
  return {
    group: G, setTier,
    runePos(wall, idx, out = new THREE.Vector3()) { if (BIG) return ctx.api.arena?.runePos(wall, idx, out) ?? out.set(0, AH, YARD.z0); const id = slot(wall, idx); if (id < 0) return out.set(YARD.x0 + .5 + idx, AH, YARD.z1); return out.set(runeXYZ[id * 3], runeXYZ[id * 3 + 1], runeXYZ[id * 3 + 2]); },
    update(dt) {
      const k = 1 - Math.exp(-dt * 3.2);
      for (let i = 0; i < NRUNE; i++) { if (delay[i] >= 0) { delay[i] -= dt; if (delay[i] < 0) { rv[i] = Math.max(rv[i], amp[i]); amp[i] = 0; } } rv[i] += (target[i] - rv[i]) * k; }
      for (let i = 0; i < NRING; i++) if (rings[i].w < 900) rings[i].w += dt;
      if (healing) { own.uHeal.value = Math.max(0, own.uHeal.value - dt / (Math.max(.3, ctx.tw('regrow')) * .7)); if (own.uHeal.value === 0) { for (let i = 0; i < NRING; i++) rings[i].w = 999; own.uHeal.value = 1; healing = false; } }
      if (riseV < 0) { rise = Math.max(0, rise - dt / .3); if (rise === 0) { if (pend) buildBlocks(); pend = false; riseV = 1; } } else if (rise < 1) rise = Math.min(1, rise + dt / .85);
      const up = rise < 1 && riseV > 0 ? 1 - Math.pow(1 - rise, 3) * Math.cos(rise * 7) : rise; blk.position.y = Math.min(.04, (up - 1) * SINK); blk.visible = rise > .002;
      own.uPull.value += ((pull || ctx.aim?.pull || 0) - own.uPull.value) * Math.min(1, dt * 10); railSeen();
    },
  };
}

// Shared parts of the slice 3 worlds (owner KIT): sky dome, rune plates, near rail, weather.
// Colours everywhere: 0xhex | '#hex' (sRGB), [r,g,b] (linear, HDR allowed) or THREE.Color.
// Shader strings you pass in may use all of ATMOS_GLSL (uTime, uSunDir, skyCol, fieldGap ...) and the helpers
//   uNo (tiling noise: r soft fbm, g billow, b fibre), kN(p), kFbm(p) 0..1, kHash(p2|p3), kStars(d, amount 0..1).
import * as THREE from 'three';
import { YARD, AH, ARCANE, WORLD, MARKS, RUNES_SIDE, RUNES_FAR, mulberry32, clamp } from './layout.js';
import { PI, V, CZ, LAND, M4, noiseTex, canvas } from './field-land.js';

const NRUNE = RUNES_SIDE * 2 + RUNES_FAR;
let tNoise = null, tMarks = null;

/** The one noise texture, made once: noise() -> THREE.Texture. Use it for your own materials too, noiseTex() is slow. */
export const noise = () => (tNoise ||= noiseTex());

/** Any colour form -> THREE.Color (linear): col(0x88ccff), col([2, 1.4, .6]). */
export function col(c, def = 0xffffff) {
  c ??= def; if (c.isColor) return c.clone();
  return Array.isArray(c) ? new THREE.Color().setRGB(c[0], c[1], c[2]) : new THREE.Color(c);
}

const HELP = /* glsl */`
#ifndef KIT_HELP
#define KIT_HELP
uniform sampler2D uNo;
float kHash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
float kHash(vec3 p){ p = fract(p*vec3(.1031,.1030,.0973)); p += dot(p, p.yxz+33.33); return fract((p.x+p.y)*p.z); }
float kN(vec2 p){ return texture2D(uNo, p).r; }
float kFbm(vec2 p){ return texture2D(uNo, p).r*.62 + texture2D(uNo, p*2.7+.37).r*.26 + (1.-texture2D(uNo, p*6.1+.71).g)*.12; }
float kStars(vec3 d, float amount){ float o = 0.;
  for (int i = 0; i < 2; i++) { float s = i == 0 ? 74. : 128.; vec3 q = d*s, c = floor(q), f = q-c-.5; float h = kHash(c+float(i)*17.); if (h > amount*.16) continue;
    vec3 off = (vec3(kHash(c+3.1), kHash(c+7.7), kHash(c+11.3))-.5)*.5; float r = length(f-off), b = kHash(c+5.5); b *= b;
    o += (.25+2.2*b)*smoothstep(.20+.12*b, .0, r)*(.8+.2*sin(uTime*(1.+3.*b)+h*900.)); }
  return o*smoothstep(-.02,.12,d.y); }
#endif
`;
function mat(ctx, vs, fs, u = {}, o = {}) {
  const A = ctx.api.atmos, G = A.ATMOS_GLSL, head = G + (/float fieldGap/.test(G) ? '' : '\nfloat fieldGap(vec3 p){ return .7; }\n') + HELP;
  return new THREE.ShaderMaterial({ uniforms: { ...A.atmosUniforms(ctx), uNo: { value: noise() }, ...u }, vertexShader: head + LAND + vs, fragmentShader: head + fs  , ...o });
}
function put(ctx, g, m, name, o = {}) { const q = new THREE.Mesh(g, m); q.name = name; q.frustumCulled = false; Object.assign(q, o); ctx.scene.add(q); return q; }
const skyMain = (body) => (/\bvec3\s+c\s*[=;]/.test(body) ? '' : 'vec3 c = skyCol(d);\n') + body;

/* ================================ sky ================================
 * const mesh = skyDome(ctx, `float a = kFbm(d.xz/(d.y+.3)*.2 + uTime*.003); c = mix(c, vec3(1.), a*smoothstep(0.,.3,d.y)); c += kStars(d, .5);`)
 * Body: vec3 d is the direction, vec3 c is already skyCol(d); change c. Writing `vec3 c = ...` yourself also works. Do not return.
 * opts (3rd, optional): { defs: 'your own GLSL functions', uniforms: {uX:{value}} }. Fog does not touch the dome.
 * Hand the same body to liquid({sky: body, skyDefs: defs}) and the water mirrors your sky.
 */
export function skyDome(ctx, glslBody = '', { defs = '', uniforms = {} } = {}) {
  if (ctx.camera.far < 700) { ctx.camera.far = 700; ctx.camera.updateProjectionMatrix(); }
  const m = mat(ctx, 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position = p.xyww; gl_Position.z *= .99999; }',
    `varying vec3 vD;\n${defs}\nvoid main(){ vec3 d = normalize(vD);\n${skyMain(glslBody)}\ngl_FragColor = vec4(max(c, 0.), 1.); }`, uniforms, { side: THREE.BackSide, depthWrite: false });
  return put(ctx, new THREE.SphereGeometry(600, 24, 16), m, 'sky', { renderOrder: -10 });
}

/* ================================ rune plates ================================
 * const runes = runePlates(ctx, { color: 0x6ff2e0, slate: 0x7f8d92 });  then runes.update(dt) each frame; runePos: runes.runePos in your world's return.
 * color glyph light | glow strength (1) | y height of the plate middle (1.12) | inset metres outside the yard edge (.06) | tilt lean back, rad (.80)
 * w, h plate size (.84, .72) | slate plate colour | plate false: only the glyphs, additive, for plates you model yourself.
 * Your wall's inner top edge should stay at or under y about 1.0 at |x| 5.0..5.35, z -6.5..-6.85.
 */
function markAtlas() {     // 8 x 4 glyphs. r: line, g: halo
  if (tMarks) return tMarks;
  const [c, g] = canvas(1024, 512); g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 512); g.lineCap = g.lineJoin = 'round';
  MARKS.forEach((m, i) => { g.save(); g.translate((i % 8) * 128 + 64, (i >> 3) * 128 + 64); g.scale(1.12, 1.12); const p = new Path2D(m);
    g.strokeStyle = '#0f0'; g.globalCompositeOperation = 'lighter'; g.shadowColor = '#0f0'; g.shadowBlur = 14; g.lineWidth = 5; g.globalAlpha = .55; g.stroke(p); g.shadowBlur = 0; g.globalAlpha = 1; g.strokeStyle = '#f00'; g.lineWidth = 5.5; g.stroke(p); g.restore(); });
  tMarks = new THREE.CanvasTexture(c); tMarks.anisotropy = 4; return tMarks;
}
export function runePlates(ctx, { color = ARCANE, glow = 1, y = 1.12, inset = .06, tilt = .80, w = .84, h = .72, slate = 0x7f8d92, plate = true } = {}) {
  const { bus } = ctx, xyz = new Float32Array(NRUNE * 3), uRune = { value: new Float32Array(NRUNE) }, uPull = { value: 0 };
  const box = plate ? new THREE.BoxGeometry(w, h, .07) : new THREE.PlaneGeometry(w, h).translate(0, 0, .045), P = box.attributes.position, N = box.attributes.normal, nv = P.count;
  const p = [], n = [], l = [], a = [], ix = [], q = V(0, 0, 0); let id = 0;
  const add = (x, z, ry) => { const m = new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z).multiply(M4(0, 0, 0, 1, 1, 1, -tilt, 0, 0)), b = p.length / 3;
    for (let i = 0; i < nv; i++) { q.fromBufferAttribute(P, i).applyMatrix4(m); p.push(q.x, q.y, q.z); q.fromBufferAttribute(N, i).transformDirection(m); n.push(q.x, q.y, q.z); l.push(P.getX(i), P.getY(i), N.getZ(i) > .5 ? 1 : 0); a.push(id); }
    for (const i of box.index.array) ix.push(b + i); q.set(0, 0, .05).applyMatrix4(m); xyz.set([q.x, q.y, q.z], id * 3); id++; };
  for (let i = 0; i < RUNES_SIDE; i++) add(YARD.x0 - inset, YARD.z0 + .5 + i, PI / 2);          // ids L, R, F like fieldset.js
  for (let i = 0; i < RUNES_SIDE; i++) add(YARD.x1 + inset, YARD.z0 + .5 + i, -PI / 2);
  for (let i = 0; i < RUNES_FAR; i++) add(YARD.x0 + .5 + i, YARD.z0 - inset, 0);
  const g = new THREE.BufferGeometry(), F = (k, v, s) => g.setAttribute(k, new THREE.Float32BufferAttribute(v, s)); F('position', p, 3); F('normal', n, 3); F('aL', l, 3); F('aI', a, 1); g.setIndex(ix);
  const gs = (Math.min(w, h) * .4583).toFixed(4);                                                 // glyph half size, .33 at the default size
  const mesh = put(ctx, g, mat(ctx, /* glsl */`attribute vec3 aL; attribute float aI; uniform float uRune[${NRUNE}], uPull; varying vec3 vL, vN, vP; varying float vG, vI;
void main(){ vL = aL; vN = normal; vP = position; vI = aI; vG = .85+.25*sin(uTime*1.3+aI*1.7)+uPull*(.35+.25*sin(uTime*5.-aI*.8))+1.7*uRune[int(aI+.5)]; gl_Position = projectionMatrix*viewMatrix*vec4(position,1.); }`, /* glsl */`
uniform sampler2D uAt; uniform vec3 uInk, uSlate; uniform float uGlowK; varying vec3 vL, vN, vP; varying float vG, vI;
void main(){ float k = mod(floor(vI+.5)*7.+3., 32.); vec2 u = vL.xy/${gs}, uv = (vec2(mod(k,8.), 3.-floor(k/8.)) + .5 + .5*clamp(u,-1.,1.))/vec2(8.,4.);
  vec2 m = textureGrad(uAt, uv, dFdx(vL.xy)/${gs}*vec2(.0625,.125), dFdy(vL.xy)/${gs}*vec2(.0625,.125)).rg * step(max(abs(u.x),abs(u.y)),1.)*vL.z;
  vec3 hot = mix(uInk, vec3(1.), clamp(vG*.09-.12,0.,.6)), e = (hot*m.r*3.2 + hot*m.g*.8)*vG*uGlowK;
  ${plate ? /* glsl */`vec2 b = vec2(${(w / 2).toFixed(3)},${(h / 2).toFixed(3)})-abs(vL.xy); float rim = min(b.x,b.y), n = texture2D(uNo, vP.xz*.9+vP.y).r, f = texture2D(uNo, vL.xy*1.3+vI*.17).g;
  vec3 N = normalize(vN), al = uSlate*(.45+.5*n+.45*f)*mix(1.35, 1., smoothstep(.0,.05,rim))*mix(1., .8, vL.z*smoothstep(.09,.05,rim)*smoothstep(.03,.05,rim));
  vec3 c = al*(uSunCol*(max(dot(N,uSunDir),0.)*.9+.06)*mix(.35,1.,fieldGap(vP)) + mix(uGndCol,uSkyCol,N.y*.5+.5)*1.35 + glowAt(vP,N)); c += uInk*vL.z*.05*vG*uGlowK*(1.-smoothstep(.2,.45,length(vL.xy)));
  gl_FragColor = vec4(applyFog(c, vP, cameraPosition) + e, 1.); }` : 'gl_FragColor = vec4(e, 1.); }'}`,
    { uAt: { value: markAtlas() }, uInk: { value: col(color) }, uSlate: { value: col(slate) }, uGlowK: { value: glow }, uRune, uPull },
    plate ? {} : { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2 }), 'runes', plate ? {} : { renderOrder: 6 });

  const target = new Float32Array(NRUNE), delay = new Float32Array(NRUNE).fill(-1), amp = new Float32Array(NRUNE), rv = uRune.value, base0 = { L: 0, R: RUNES_SIDE, F: RUNES_SIDE * 2 };
  const slot = (wl, i) => (wl in base0 ? base0[wl] + clamp(i | 0, 0, (wl === 'F' ? RUNES_FAR : RUNES_SIDE) - 1) : -1);
  const queue = (i, t, s) => { if (delay[i] < 0 || s > amp[i]) { delay[i] = t; amp[i] = s; } }; let pull = 0;
  bus.on('bounce', (e) => { if (e.kind !== 'wall') return; const wl = e.wall, m = wl === 'F' ? RUNES_FAR : RUNES_SIDE, i = clamp(Math.floor(wl === 'F' ? e.pos.x - YARD.x0 : e.pos.z - YARD.z0), 0, m - 1), s = slot(wl, i); if (s < 0) return;
    target[s] = 1.05; queue(s, 0, 4.2); for (let k = 1; k < 6; k++) for (const d of [-1, 1]) if (i + d * k >= 0 && i + d * k < m) queue(s + d * k, k * .06, 1.5 * Math.pow(.62, k - 1)); });
  bus.on('end', (e) => { if (e?.win) for (let i = 0; i < NRUNE; i++) queue(i, i * .035, 1.6); });
  bus.on('draw', (e) => { pull = e.pull; }); bus.on('cancel', () => { pull = 0; }); bus.on('release', () => { pull = 0; }); bus.on('stage', () => target.fill(0));
  return { mesh,
    runePos(wall, idx, out = new THREE.Vector3()) { const i = slot(wall, idx); return i < 0 ? out.set(YARD.x0 + .5 + idx, AH, YARD.z1) : out.set(xyz[i * 3], xyz[i * 3 + 1], xyz[i * 3 + 2]); },
    update(dt) { const k = 1 - Math.exp(-dt * 3.2);
      for (let i = 0; i < NRUNE; i++) { if (delay[i] >= 0) { delay[i] -= dt; if (delay[i] < 0) { rv[i] = Math.max(rv[i], amp[i]); amp[i] = 0; } } rv[i] += (target[i] - rv[i]) * k; }
      uPull.value += ((pull || ctx.aim?.pull || 0) - uPull.value) * Math.min(1, dt * 10); },
  };
}

/* ================================ near rail ================================
 * nearRail(ctx, mesh)   mesh (or group) at z about 15.6: gone while the 3rd person lens aims through it. No update needed.
 */
export function nearRail(ctx, mesh) {
  const see = () => { mesh.visible = !(ctx.view === 'third' && (ctx.state === 'aim' || ctx.state === 'draw')); };
  for (const e of ['view', 'state', 'stage']) ctx.bus.on(e, see); see(); return { mesh, update: see };
}

/* ================================ weather ================================
 * const snow = weather(ctx, { kind: 'snow', count: 900, box: [40, 14, 44], color: 0xeaf6ff });   snow.setCount(.5) = half of them (use it in setTier).
 * kind snow | leaf | ember (rises) | rain (streaks) | dust | star (twinkling motes that float up) | petal. No update needed, clock = uTime.
 * color one colour or a list of up to 4: [0xc8401c, 0xe39a4a] | size half width in m | speed multiplier | box metres, stands on at [x, y, z] ([0, 0, 4.5])
 * dir [x, z] wind in m/s | alpha strength. In front of the aim lens and inside the yard they thin out by themselves.
 */
const KINDS = {   // fall m/s, sway m, size m, spin, wind, additive, default colours
  snow: [.75, .35, .030, 0, [.35, .15], 0, [0xf2f9ff]], leaf: [.85, .8, .11, 2.2, [.7, .25], 0, [0xb5301a, 0xd9762a, 0xe0a83c, 0x8a2416]], petal: [.45, .7, .055, 1.7, [.5, .2], 0, [0xf7c8dc, 0xffe6ee]],
  ember: [-1.3, .5, .022, 0, [.35, .1], 1, [[6, 1.9, .35], [5, .9, .12]]], rain: [15, 0, .011, 0, [2.2, .8], 1, [[.42, .52, .60]]], dust: [-.03, .5, .022, 0, [.3, .1], 1, [[.9, .75, .5]]], star: [-.12, .4, .030, 0, [.06, .03], 1, [[1.6, 1.8, 2.4]]],
};
export function weather(ctx, { kind = 'snow', count = 600, box = [40, 14, 44], color, size, speed = 1, at = [0, 0, CZ], dir, alpha = 1 } = {}) {
  const K = KINDS[kind] || KINDS.snow, card = kind === 'leaf' || kind === 'petal', add = !!K[5], rnd = mulberry32(9100 + kind.length * 77 + kind.charCodeAt(0)), wind = dir || K[4], fall = K[0] * speed;
  const list = color == null ? K[6] : Array.isArray(color) && (typeof color[0] !== 'number' || color.some((c) => c > 64)) ? color : [color], pal = Array.from({ length: 4 }, (_, i) => col(list[i % list.length]));
  const q = new THREE.PlaneGeometry(2, 2), g = new THREE.InstancedBufferGeometry(), a = new Float32Array(count * 4); for (let i = 0; i < a.length; i++) a[i] = rnd();
  g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('aR', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = count;
  const f2 = (v) => (+v).toFixed(4), S = size ?? K[2];
  const m = mat(ctx, /* glsl */`attribute vec4 aR; uniform vec3 uPal[4]; uniform float uWind; varying vec2 vU; varying vec3 vC; varying float vA, vR;
void main(){ vec3 B = vec3(${box.map(f2).join(',')}); float r = aR.w, tt = uTime*(.75+.5*r); vec3 p = aR.xyz*B;
  p.y -= tt*${f2(fall)}; p.xz += vec2(${f2(wind[0])},${f2(wind[1])})*uWind*tt; p = mod(p, B); float yk = p.y/B.y;
  p += vec3(${f2(at[0])}-B.x*.5, ${f2(at[1])}, ${f2(at[2])}-B.z*.5);
  float ph = aR.x*40.+r*17.; p.xz += ${f2(K[1])}*vec2(sin(tt*(.9+r)+ph), cos(tt*(.7+r*.8)+ph*1.3))${kind === 'ember' ? '*(.3+yk*1.6)' : ''};
  float d = length(cameraPosition-p), hi = smoothstep(9.,17.,cameraPosition.y), yin = smoothstep(7.,5.,abs(p.x))*smoothstep(-9.,-7.,p.z)*smoothstep(18.,16.,p.z);
  float s = max(${f2(S)}*(.65+.7*r), d*${card ? '.0011' : '.0009'}); vU = position.xy; vR = r; vA = ${f2(alpha)}*smoothstep(.5,2.2,d)*smoothstep(0.,.06,yk)*smoothstep(1.,.88,yk)*mix(1., mix(1.,.40,yin), hi)*mix(1.,.55,yin);
  if (hi > .5 && yin > .5 && fract(r*7.77+aR.y*3.3) < .5) vA = 0.;                      // half of them step out of the aim picture
  vec3 rt = vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]), up = vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]), n = vec3(0.,1.,0.), k = uPal[int(min(fract(r*13.7+aR.z*5.1)*4.,3.))]; vec3 q;
  ${card ? /* glsl */`float an = ph+tt*${f2(K[3])}, b = ph*2.1+tt*1.3; vec3 x = vec3(cos(an),.45*sin(b),sin(an)), y0 = normalize(vec3(-sin(an)*.6,cos(b),cos(an)*.6)); x = normalize(x); n = normalize(cross(x,y0)); vec3 y = cross(n,x);
  q = p + (x*position.x + y*position.y*${kind === 'leaf' ? '.8' : '.7'} + n*position.x*position.x*.35)*s; vec3 vv = normalize(p-cameraPosition); float nl = abs(dot(n,uSunDir)), back = pow(max(dot(vv,uSunDir),0.),3.);
  vC = k*(uSunCol*mix(.4,1.,fieldGap(p))*(.12+.38*nl+.7*back) + uSkyCol*.6 + glowAt(p,n)); vC = applyFog(vC,p,cameraPosition);` : kind === 'rain' ? /* glsl */`
  vec3 dn = normalize(vec3(${f2(wind[0])}*uWind,${f2(-Math.max(fall, 1))},${f2(wind[1])}*uWind)), sd = normalize(cross(dn,cameraPosition-p)+1e-5); q = p + sd*position.x*max(${f2(S)},d*.0007) + dn*position.y*(.30+.35*r); vC = k*(.55+.45*uSkyCol/max(uSkyCol.b,.05)) + glowAt(p,vec3(0.,1.,0.))*.35; vA *= .55*smoothstep(1.,4.,d)*exp(-d*.018);` : /* glsl */`
  q = p + (rt*position.x+up*position.y)*s*${kind === 'star' ? '(2.2+1.8*step(.8,r))' : kind === 'ember' ? '1.9' : '1.5'}; vA *= mix(1., ${f2(S)}*(.65+.7*r)/s, .5);
  ${kind === 'snow' ? 'vC = applyFog(k*(uSunCol*mix(.4,1.,fieldGap(p))*(.22+.5*pow(max(dot(normalize(p-cameraPosition),uSunDir),0.),4.)) + uSkyCol*.9 + glowAt(p,n)), p, cameraPosition);' : kind === 'ember' ? 'vC = k*(.55+.45*sin(uTime*(7.+9.*r)+ph))*mix(1.3,.25,yk);' : kind === 'star' ? 'vC = k*pow(.5+.5*sin(uTime*(1.2+2.*r)+ph),2.);' : 'vC = k*(uSunCol*fieldGap(p)*(.05+.4*pow(max(dot(normalize(p-cameraPosition),uSunDir),0.),4.))+uSkyCol*.2);'}`}
  gl_Position = vA < .004 ? vec4(2.,2.,2.,1.) : projectionMatrix*viewMatrix*vec4(q,1.); }`, /* glsl */`varying vec2 vU; varying vec3 vC; varying float vA, vR;
void main(){ vec3 c = vC; float a; ${kind === 'leaf' ? /* glsl */`float x = vU.x*.5+.5, e = sin(x*3.1416)*(.62+.38*abs(sin(x*14.)))*(1.-.35*x); if (abs(vU.y) > e || vA < .08) discard; c *= mix(1.,.55,smoothstep(.10,.03,abs(vU.y)))*(.8+.3*x); a = 1.;`
    : kind === 'petal' ? 'float x = vU.x*.5+.5, e = sqrt(max(x*(1.-x*x*.96),0.))*1.35; if (abs(vU.y) > e || vA < .08) discard; c *= .75+.35*x; a = 1.;'
    : kind === 'rain' ? 'a = (1.-abs(vU.x))*smoothstep(1.,.2,abs(vU.y))*vA;' : kind === 'star' ? 'float r = length(vU); a = (smoothstep(.30,.0,r)*1.4 + .5*exp(-r*5.) + step(.8,vR)*max(0.,1.-r)*exp(-min(abs(vU.x),abs(vU.y))*26.)*.8)*vA*step(r,1.);'
    : kind === 'ember' ? 'float r = length(vU); a = (smoothstep(.5,.1,r)+.25*smoothstep(1.,.2,r))*vA;' : 'a = smoothstep(1.,.25,length(vU))*vA;'}
  gl_FragColor = vec4(c${add ? '*a, 1.' : ', a'}); }`, { uPal: { value: pal }, uWind: { value: 1 } }, card ? { side: THREE.DoubleSide } : { transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, side: THREE.DoubleSide });
  const mesh = put(ctx, g, m, 'weather-' + kind, card ? {} : { renderOrder: 10 });
  mesh.onBeforeRender = () => { m.uniforms.uWind.value = ctx.tw('wind') ?? 1; };
  return { mesh, setCount(k) { g.instanceCount = Math.round(count * clamp(k, 0, 1)); } };
}

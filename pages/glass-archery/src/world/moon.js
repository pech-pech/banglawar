// Moon garden (owner WORLD moon): raked regolith yard, pale stone walls with gold inlay, planters, silver flowers that
// open for the arrow, slow dust, floating moon gate and rocks, glass garden domes, crater hills, stars and the Earth.
import * as THREE from 'three';
import { YARD, BLOCK_H, WALL_H, SUN, BIG, mulberry32, noise2, clamp } from '../layout.js';
import { spread } from '../spread.js';
import { PI, V, lerp, ss, CZ, HX, HZ, Kit, M4, noiseTex, canvas } from '../field-land.js';
import { runePlates, nearRail } from '../world-kit.js';

const STONE = 0x999ca8, STONE2 = 0x858998, GOLD = 0xd9a441, PEARL = 0xf2f6ff, NBLK = 3, SINK = BLOCK_H + .25;
const NDUST = 720, NTRAIL = 10, BAKE = BIG ? 128 : 88, BZ = BIG ? -16 : 0;                       // BAKE: metres covered by the baked light picture, centred on x 0, z BZ
const dY = (x, z) => Math.hypot(Math.max(Math.abs(x) - HX, 0), Math.max(Math.abs(z - CZ) - HZ, 0));
// x, z, radius, depth, rim height
const CRATERS = [[10.8, -8.5, 2.5, .55, .28], [-10, 3.4, 2.1, .45, .24], [-13.5, -19, 4.6, 1.2, .6], [10.4, 9.6, 2.5, .5, .26], [24, -33, 8, 1.9, 1.1], [-8.9, 20, 1.8, .4, .2], [4.5, -17, 2.2, .5, .28], [15, 27, 4, 1, .5], [-23, 5, 5, 1.2, .6], [-30, -44, 11, 2.6, 1.8], [3, -52, 8, 2, 1.2], [24, 6, 5, 1.2, .7], [-14, 42, 6, 1.4, .8],
  [-92, -118, 46, 6, 15], [70, -132, 40, 6, 12], [128, -40, 44, 6, 14], [-132, -10, 42, 6, 13], [-4, -156, 34, 4, 8], [86, 78, 42, 6, 13], [-84, 92, 46, 6, 14], [6, 142, 40, 5, 12]].map(([x, z, ...r]) => [...spread(x, z), ...r]);   // Big: all moved out round the arena
function moonH(x, z) {
  const d = dY(x, z), k = ss(1.2, 9, d); if (k <= 0) return 0;
  let h = .30 * Math.sin(x * .13 + 1) * Math.cos(z * .11) + .16 * Math.sin(x * .29 - z * .21) + (noise2(x * .05 + 40, z * .05 + 40, 5) - .5) * 5 * ss(20, 110, d);
  for (const [cx, cz, r, dep, rim] of CRATERS) { const t = Math.hypot(x - cx, z - cz) / r; if (t > 2.6) continue; h += t < 1 ? lerp(-dep, rim, t * t * t) : rim * Math.exp(-(t - 1) * 3.6) * (1 - ss(1.8, 2.6, t)); }
  return h * k;
}
/* tile of small craters and dust: rg = slope, b = height, a = tone */
function regolithTex() {
  const n = 512, H = new Float32Array(n * n), rnd = mulberry32(31), nd = noiseTex().image.data, N = (x, y) => nd[(((y & 255) << 8) | (x & 255)) * 4] / 255;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) H[y * n + x] = N(x >> 1, y >> 1) * 5 + N(x * 2, y * 2) * 1.6 + N(x * 5, y * 5) * .7;
  for (let i = 0; i < 300; i++) { const r = Math.min(46, 3.2 / Math.pow(rnd() + .004, .62)), cx = rnd() * n, cy = rnd() * n, R = Math.ceil(r * 1.9), dp = r * .30, fresh = .4 + .6 * rnd();
    for (let j = -R; j <= R; j++) for (let k = -R; k <= R; k++) { const t = Math.hypot(k, j) / r; if (t > 1.9) continue; const o = (((cy + j) & (n - 1)) * n) + ((cx + k) & (n - 1)); H[o] += (t < 1 ? lerp(-dp, dp * .42, t * t * t) : dp * .42 * Math.exp(-(t - 1) * 4.5) * (1 - ss(1.4, 1.9, t))) * fresh; } }
  const d = new Uint8Array(n * n * 4), at = (x, y) => H[((y & (n - 1)) * n) + (x & (n - 1))];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const o = (y * n + x) * 4, sx = (at(x + 1, y) - at(x - 1, y)) * .5, sy = (at(x, y + 1) - at(x, y - 1)) * .5, lap = at(x + 2, y) + at(x - 2, y) + at(x, y + 2) + at(x, y - 2) - 4 * at(x, y);
    d[o] = clamp(128 + sx * 90, 0, 255); d[o + 1] = clamp(128 + sy * 90, 0, 255); d[o + 2] = clamp(128 + at(x, y) * 6, 0, 255); d[o + 3] = clamp(150 - lap * 9 + (N(x * 3, y * 3) - .5) * 60, 1, 255); }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
function rockGeo(seed, flat = 1, sw = 16, sh = 11) {     // unit moon rock: a few broad faces, worn edges, little pits
  const g = new THREE.SphereGeometry(1, sw, sh), P = g.attributes.position, v = V(), r = mulberry32(seed), cuts = Array.from({ length: 9 }, () => V(r() - .5, (r() - .5) * .9, r() - .5).normalize());
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); let k = 1; for (const c of cuts) k = Math.min(k, .80 / Math.max(.2, v.dot(c)));
    k *= 1 + .10 * (noise2(v.x * 2.6 + v.y * 1.7 + 30, v.z * 2.6 - v.y + 30, seed) - .5) * 2; const w = v.y < 0 ? lerp(1, flat, -v.y) : 1; P.setXYZ(i, v.x * k, v.y * k * w, v.z * k); }
  g.computeVertexNormals(); const N = g.attributes.normal; for (let y = 0; y <= sh; y++) { const a = y * (sw + 1), b = a + sw, n = V(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize(); N.setXYZ(a, n.x, n.y, n.z); N.setXYZ(b, n.x, n.y, n.z); }
  return g;
}
function faceOut(g) {        // triangles turned to agree with their normals
  const I = g.index.array, P = g.attributes.position, N = g.attributes.normal, a = V(), b = V(), c = V(), n = V();
  for (let i = 0; i < I.length; i += 3) { a.fromBufferAttribute(P, I[i]); b.fromBufferAttribute(P, I[i + 1]).sub(a); c.fromBufferAttribute(P, I[i + 2]).sub(a); n.set(0, 0, 0); for (let k = 0; k < 3; k++) { n.x += N.getX(I[i + k]); n.y += N.getY(I[i + k]); n.z += N.getZ(I[i + k]); } if (b.cross(c).dot(n) < 0) { const t = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = t; } }
  return g;
}
function roundBox(w, h, d, r) {      // box with soft round edges
  const n = 8, g = new THREE.BoxGeometry(2, 2, 2, n, n, n), P = g.attributes.position, N = g.attributes.normal, half = [w / 2, h / 2, d / 2], e = V(), k = .5;
  for (let i = 0; i < P.count; i++) { const p = [P.getX(i), P.getY(i), P.getZ(i)], c = p.map((u, j) => { const a = Math.abs(u), q = half[j] - r; return Math.sign(u) * Math.min(a / k, 1) * q; });
    e.set(...p.map((u) => Math.sign(u) * Math.max(0, Math.abs(u) - k) / (1 - k))).normalize(); P.setXYZ(i, c[0] + e.x * r, c[1] + e.y * r, c[2] + e.z * r); N.setXYZ(i, e.x, e.y, e.z); }
  return g;
}

export function createWorld(ctx) {
  const { scene, U, bus } = ctx, A = ctx.api.atmos, rnd = mulberry32(6060), G = new THREE.Group(); G.name = 'moon'; scene.add(G);
  ctx.camera.far = 700; ctx.camera.updateProjectionMatrix();
  { const t = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); t.needsUpdate = true; U.uWinTex.value = t; }     // no window frames here: the sun is free
  const uNo = { value: noiseTex() }, uReg = { value: regolithTex() }, uBake = { value: null }, uTrail = { value: Array.from({ length: NTRAIL }, () => new THREE.Vector4(0, -99, 0, 0)) };
  const own = { uC: { value: Array.from({ length: 12 }, () => new THREE.Vector4(0, 0, 0, 0)) }, uB: { value: Array.from({ length: NBLK }, () => new THREE.Vector4(0, 0, 0, 0)) }, uRake: { value: 1 }, uFlare: { value: 0 } };
  const BAKED = `vec2 bakeUv(vec2 p){ return vec2(p.x, p.y - ${BZ.toFixed(1)})/${BAKE.toFixed(1)} + .5; }`;
  const HEAD = A.ATMOS_GLSL + `\nuniform sampler2D uNo, uBake;\n${BAKED}\n`;
  const shader = (vs, fs, o = {}, u = {}) => new THREE.ShaderMaterial({ uniforms: { ...A.atmosUniforms(ctx), uNo, uBake, uTrail, uArrow: U.uArrow, ...u }, vertexShader: HEAD + vs, fragmentShader: HEAD + fs, ...o });
  const put = (g, m, o = {}, parent = G) => { const q = new THREE.Mesh(g, m); q.frustumCulled = false; Object.assign(q, o); parent.add(q); return q; };

  /* ---------- sky: near black, a faint milky band, hard small sun ---------- */
  const SKYV = 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix*vec4(mat3(viewMatrix)*position, 1.); gl_Position = p.xyww; }';
  const band = V(.55, .62, .56).normalize();
  put(new THREE.SphereGeometry(300, 32, 20), shader(SKYV, /* glsl */`varying vec3 vD;
void main(){ vec3 d = normalize(vD), N = vec3(${band.toArray().map((v) => v.toFixed(4)).join(',')}); float s = max(dot(d,uSunDir),0.), b = dot(d,N);
  vec3 c = mix(vec3(.0030,.0042,.0110), vec3(.0010,.0013,.0045), smoothstep(0.,.7,d.y));
  vec3 u = normalize(cross(N,vec3(0.,1.,0.))), w = cross(N,u); float a = atan(dot(d,w),dot(d,u))*.159155*3.;
  float n1 = texture2D(uNo,vec2(a,b*1.1)).r, n2 = texture2D(uNo,vec2(a*3.,b*3.2+.4)).r, n3 = texture2D(uNo,vec2(a*9.,b*9.)).g;
  float m = exp(-b*b*11.)*(.35+1.1*n1*n2*1.6), dust = smoothstep(.42,.72,n1*.6+n2*.5)*exp(-b*b*46.);
  c += .95*mix(vec3(.030,.040,.080), vec3(.085,.070,.080), exp(-b*b*40.))*m*(1.-.75*dust)*(.75+.5*n3);
  c += vec3(9.,9.2,10.)*smoothstep(.99972,.99985,s) + vec3(.55,.65,.95)*(.55*pow(s,900.) + .10*pow(s,60.));
  gl_FragColor = vec4(c,1.); }`, { side: THREE.BackSide, depthWrite: false }), { renderOrder: -10, name: 'sky' });
  { const n = 3600, p = new Float32Array(n * 3), a = new Float32Array(n * 4), v = V(), cols = [[.75, .86, 1.2], [1, 1, 1.05], [1.15, .98, .78], [1.2, .80, .58], [.62, .78, 1.25]];
    for (let i = 0; i < n; i++) { const inBand = i % 3 === 0; do v.set(rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1); while (v.lengthSq() > 1 || v.lengthSq() < .01); v.normalize(); if (inBand) v.addScaledVector(band, -v.dot(band) * (.75 + .25 * rnd())).normalize(); v.y = Math.abs(v.y); p.set([v.x * 300, v.y * 300, v.z * 300], i * 3);
      const m = Math.pow(rnd(), 9), c = cols[rnd() * 5 | 0], k = (inBand ? .30 : .42) + 3.4 * m; a.set([c[0] * k, c[1] * k, c[2] * k, 1.35 + 2.5 * m], i * 4); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aS', new THREE.BufferAttribute(a, 4));
    const pts = new THREE.Points(g, shader(`attribute vec4 aS; varying vec3 vC; uniform float uPx; void main(){ vC = aS.rgb; vec4 p = projectionMatrix*vec4(mat3(viewMatrix)*position, 1.); gl_Position = p.xyww; gl_PointSize = aS.w*uPx; }`,
      `varying vec3 vC; void main(){ vec2 q = gl_PointCoord*2.-1.; float r = dot(q,q); if (r > 1.) discard; gl_FragColor = vec4(vC*(1.-r*r),1.); }`, { depthWrite: false, transparent: true, blending: THREE.AdditiveBlending }, { uPx: own.uPx = { value: 1 } }));
    pts.frustumCulled = false; pts.renderOrder = -9; pts.name = 'stars'; G.add(pts); }

  /* ---------- the Earth: one card, a ray-traced ball ---------- */
  { const az = 2.2 * PI / 180, el = 12.6 * PI / 180, R = Math.tan(7.4 * PI / 180) * 300, d = V(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)), x = V(0, 1, 0).cross(d).negate().normalize(), y = d.clone().cross(x).negate(); if (y.y < 0) y.negate();
    const g = new THREE.BufferGeometry(), P = []; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const q = d.clone().multiplyScalar(300).addScaledVector(x, u * R * 1.5).addScaledVector(y, v * R * 1.5); P.push(q.x, q.y, q.z); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([-1.5, -1.5, 1.5, -1.5, 1.5, 1.5, -1.5, 1.5], 2)); g.setIndex([0, 1, 2, 0, 2, 3]);
    put(g, shader('varying vec2 vU; void main(){ vU = uv; vec4 p = projectionMatrix*vec4(mat3(viewMatrix)*position, 1.); gl_Position = p.xyww; }', /* glsl */`varying vec2 vU;
float h3(vec3 p){ p = fract(p*vec3(.1031,.1030,.0973)); p += dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.-2.*f); vec2 e = vec2(0.,1.);
  return mix(mix(mix(h3(i),h3(i+e.yxx),f.x),mix(h3(i+e.xyx),h3(i+e.yyx),f.x),f.y), mix(mix(h3(i+e.xxy),h3(i+e.yxy),f.x),mix(h3(i+e.xyy),h3(i+1.),f.x),f.y),f.z); }
float fb(vec3 p, int o){ float v = 0., a = .5; for (int i=0;i<5;i++){ if (i >= o) break; v += a*n3(p); p = p.zxy*2.03+7.1; a *= .5; } return v; }
vec3 turn(vec3 n, float a){ float c = cos(a), s = sin(a), q = .92, w = .39; n = vec3(n.x*q+n.y*w, n.y*q-n.x*w, n.z); return vec3(n.x*c+n.z*s, n.y, n.z*c-n.x*s); }
void main(){ float r = length(vU); vec3 L = normalize(vec3(-.74,.42,.46)); vec3 c = vec3(0.); float al = 0., px = fwidth(r)*1.2;
  if (r < 1.) { vec3 n = vec3(vU, sqrt(1.-r*r)), g = turn(n, uTime*.010+1.9), k = turn(n, uTime*.0135+.6); float nl = dot(n,L), day = smoothstep(-.10,.32,nl);
    float land = fb(g*1.75+vec3(3.1,1.2,8.4),5), lat = abs(g.y), l = smoothstep(.505,.525,land), relief = fb(g*8.+3.,3);
    vec3 sea = mix(vec3(.006,.030,.115), vec3(.020,.150,.250), smoothstep(.40,.51,land)); vec3 soil = mix(vec3(.045,.115,.030), vec3(.30,.21,.095), smoothstep(.38,.62,relief+.35*(1.-smoothstep(.0,.35,abs(lat-.36)))-.12)); soil = mix(soil, vec3(.16,.17,.10), smoothstep(.55,.75,lat));
    vec3 al3 = mix(sea, soil*(.6+.8*relief), l); al3 = mix(al3, vec3(.80,.86,.92), smoothstep(.80,.86,lat+.10*(relief-.5)));
    float w = fb(k*2.1+5.,3), cl = fb(k*vec3(2.6,4.6,2.6)+vec3(w*2.2,w*1.1,0.),5), cs = smoothstep(.47,.68,cl+.10*smoothstep(.45,.0,lat)*w), sh = smoothstep(.47,.68,fb((k+vec3(-.03,.02,.02))*vec3(2.6,4.6,2.6)+vec3(w*2.2,w*1.1,0.),3));
    c = al3*(1.-.45*sh)*2.1; c = mix(c, vec3(1.02,1.05,1.10)*(.72+.45*cl), cs*.93); c *= day*max(nl*.85+.18,0.);
    vec3 hv = normalize(L+vec3(0.,0.,1.)); c += vec3(1.,.90,.72)*pow(max(dot(n,hv),0.),70.)*(1.-l)*(1.-cs)*.85;
    c += vec3(1.,.62,.25)*l*(1.-cs)*(1.-smoothstep(-.18,.04,nl))*smoothstep(.70,.86,n3(g*34.))*smoothstep(.45,.62,n3(g*7.))*.55;            // towns on the night side
    c += vec3(.95,.42,.18)*exp(-pow((nl-.05)*9.,2.))*.10*(1.-l*.4);
    float f = pow(1.-n.z,2.6); c = mix(c, vec3(.30,.58,1.10)*max(nl*1.1+.22,0.), clamp(f*1.05,0.,.92)*smoothstep(-.3,.2,nl)); c += vec3(.004,.007,.018); al = smoothstep(1.,1.-px,r); c *= al; }
  float o = max(r-1.,0.), lit = smoothstep(-.35,.75,dot(normalize(vec3(vU,.12)),L)); c += (vec3(.30,.60,1.25)*exp(-o*26.)*.85 + vec3(.08,.18,.48)*exp(-o*7.)*.30)*lit*(1.-al)*smoothstep(1.5,1.2,r);
  gl_FragColor = vec4(c*1.06, al); }`, { depthWrite: false, transparent: true, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }), { renderOrder: -8, name: 'earth' }); }

  /* ---------- far crater rims: two layers ---------- */
  { const p = [], a = [], ix = []; [[205, 7, 20, 0, 3], [330, 14, 40, 1, 6]].forEach(([R, lo, hi, k, sd]) => { const n = 260, b0 = p.length / 3, f = (t) => { const q = noise2(t * 2.1 + sd * 7 + 9, sd, 5), e = noise2(t * 7 + 40, sd, 6); return lo + (hi - lo) * (q * .8 + .25 * Math.abs(e * 2 - 1)) + .9 * noise2(t * 60 + 300, 1, 9); };
      for (let i = 0; i <= n; i++) { const t = -PI + 2 * PI * i / n, h = lerp(f(t), f(Math.abs(t)), ss(2.3, PI, Math.abs(t))); p.push(Math.sin(t) * R, -14, -Math.cos(t) * R, Math.sin(t) * R, h, -Math.cos(t) * R); a.push(k, t, h, k, t, h); if (i < n) { const q = b0 + i * 2; ix.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); } } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(a, 3)); g.setIndex(ix);
    put(g, shader('attribute vec3 aK; varying vec3 vK, vP; void main(){ vK = aK; vP = position; gl_Position = projectionMatrix*viewMatrix*vec4(position,1.); }', /* glsl */`uniform sampler2D uReg; varying vec3 vK, vP;
void main(){ vec2 q = vec2(vK.y*9.549, vP.y*.022); vec4 r = texture2D(uReg,q), r2 = texture2D(uReg,q*vec2(3.,2.6)+.3); vec2 s = (r.xy-.5)*2.2+(r2.xy-.5)*1.3; vec3 o = normalize(vec3(-vP.x,0.,-vP.z)), t = vec3(-o.z,0.,o.x);
  vec3 n = normalize(o*.75+vec3(0.,.65,0.)+t*s.x*1.5-vec3(0.,1.,0.)*s.y*1.2); float top = smoothstep(9.,0.,vK.z-vP.y);
  float l = max(dot(n,uSunDir),0.)+.10*top; gl_FragColor = vec4(mix(vec3(.17,.175,.19),vec3(.11,.12,.15),vK.x)*(uSunCol*l*.62+uSkyCol*.7)*(.7+.6*r.a), 1.); }`, { side: THREE.DoubleSide }, { uReg }), { renderOrder: -5, name: 'ridge' }); }

  /* ---------- where things stand ---------- */
  const DOMES = [[-11.8, -13.5, 3.3], [15.5, -22, 5.4], [-23, -36, 7.5], [36, -50, 10], [-17.5, 11, 3.6], [19, 10, 4.2], [-17, 36, 5], [20, 44, 6.5]].map(([x, z, R]) => [...spread(x, z), R]);
  const solid = new Kit(), glassK = new Kit(), shadows = [], glows = [], SX = -SUN[0] / SUN[1], SZ = -SUN[2] / SUN[1];
  const shade = (x, z, y, r) => shadows.push([x + SX * y, z + SZ * y, r]);            // round thing of radius r with its middle y above the ground
  const ball = new THREE.SphereGeometry(1, 10, 7), cyl = new THREE.CylinderGeometry(1, 1, 1, 20), leaf = new THREE.IcosahedronGeometry(1, 1);
  const ringPts = (x, y, z, r, n = 24) => Array.from({ length: n + 1 }, (_, i) => V(x + r * Math.cos(i / n * 2 * PI), y, z + r * Math.sin(i / n * 2 * PI)));
  const GREENS = [0x2f9a58, 0x55c46a, 0x1f7a5a, 0x8bdc6a];
  for (const [x, z, R] of DOMES) { const y = moonH(x, z), far = R > 6, H = R * .92, w = .035 * R ** .7;
    solid.add(cyl, M4(x, y + .1, z, R * 1.05, 1.0, R * 1.05), STONE); solid.add(cyl, M4(x, y + .62, z, R * 1.09, .12, R * 1.09), STONE2); solid.tube(ringPts(x, y + .74, z, R * 1.0), w * 1.5, w * 1.5, GOLD, 5);
    solid.add(cyl, M4(x, y + .66, z, R * .96, .06, R * .96), 0x1d5a38); const Y = y + .7;
    const nm = far ? 8 : 10; for (let i = 0; i < nm; i++) { const a = i / nm * 2 * PI; solid.tube(Array.from({ length: 8 }, (_, j) => { const t = j / 7 * PI / 2 * .97; return V(x + Math.cos(a) * R * Math.cos(t), Y + H * Math.sin(t), z + Math.sin(a) * R * Math.cos(t)); }), w, w * .7, STONE, 4); }
    for (const t of [.42, .86]) solid.tube(ringPts(x, Y + H * Math.sin(t), z, R * Math.cos(t), 20), w * .8, w * .8, GOLD, 4);
    solid.add(ball, M4(x, Y + H + w * 3, z, w * 5, w * 6, w * 5), PEARL);
    for (let i = 0, n = far ? 7 : 9; i < n; i++) { const a = i * 2.4 + x, q = R * .74 * Math.sqrt((i + .3) / n), px = x + Math.cos(a) * q, pz = z + Math.sin(a) * q, top = Math.min(H * .72, Math.sqrt(Math.max(.05, 1 - (q / R) ** 2)) * H * .74) * (.6 + .4 * rnd()), c = GREENS[i & 3], s = R * (.13 + .08 * rnd());
      solid.tube([V(px, Y - .1, pz), V(px + .1 * s, Y + top * .5, pz), V(px, Y + top, pz)], s * .16, s * .09, 0x3c5a46, 4); solid.add(leaf, M4(px, Y + top, pz, s * 1.25, s * .85, s * 1.25, a), c, .4, rnd); solid.add(leaf, M4(px + s * .7, Y + top * .72, pz + s * .3, s * .8, s * .55, s * .8, a), GREENS[(i + 1) & 3], .4, rnd); }
    const dm = new THREE.SphereGeometry(1, 26, 9, 0, 2 * PI, 0, PI / 2); glassK.add(dm, M4(x, Y, z, R * .985, H * .985, R * .985), 0xffffff);
    shade(x, z, .6, R * 1.05); shade(x, z, H * .5, R * .9); glows.push([x, z, R * 2.1, .85]); }
  // boulders
  const rocks = [rockGeo(3), rockGeo(8), rockGeo(15)], lows = [rockGeo(3, 1, 9, 6), rockGeo(8, 1, 9, 6)];
  for (let i = 0, n = 0; n < 46 && i < 400; i++) { const near = n < 16, [x, z] = spread((rnd() - .5) * (near ? 34 : 120), near ? 26 - rnd() * 48 : 60 - rnd() * 130), d = dY(x, z), s = (near ? .22 + .75 * rnd() ** 2 : .5 + 2.2 * rnd() ** 2);
    if (d < 1.6 + s || DOMES.some((q) => Math.hypot(x - q[0], z - q[1]) < q[2] * 1.2 + s)) continue; n++; const y = moonH(x, z); solid.add((near ? rocks : lows)[n % (near ? 3 : 2)], M4(x, y + s * .28, z, s * (1 + .4 * rnd()), s * .8, s, rnd() * .5, rnd() * 6, 0), 0x8f929c, .3, rnd); shade(x, z, s * .4, s * .95); }
  // dais under the gate
  const GX = 0, GZ = spread(0, -11.4)[1], GY = 7.9, GR = 4.5;
  solid.add(cyl, M4(GX, .02, GZ, 4.0, .4, 1.9), STONE2); solid.add(cyl, M4(GX, .3, GZ, 3.4, .3, 1.5), STONE); solid.tube(ringPts(0, 0, 0, 1).map((p) => V(GX + p.x * 3.4, .46, GZ + p.z * 1.5)), .035, .035, GOLD, 5);
  for (const s of [-1, 1]) { solid.add(cyl, M4(s * 5.9, 1.4, GZ, .34, 3, .34), STONE); solid.add(cyl, M4(s * 5.9, 2.95, GZ, .5, .16, .5), STONE2); solid.add(cyl, M4(s * 5.9, 2.4, GZ, .37, .05, .37), GOLD); solid.add(ball, M4(s * 5.9, 3.42, GZ, .38, .38, .38), PEARL); shade(s * 5.9, GZ, 1.4, .4); shade(s * 5.9, GZ, 2.6, .45); }
  glows.push([-5.9, GZ, 3, .8], [5.9, GZ, 3, .8]);

  /* ---------- stone with gold: one material for all that is built ---------- */
  const stoneMat = (o = {}) => { const m = new THREE.MeshStandardMaterial({ roughness: .62, vertexColors: true, ...o }); m.customProgramCacheKey = () => 'moonstone';
    m.onBeforeCompile = (s) => { s.uniforms.uNo = uNo; s.uniforms.uFlare = own.uFlare; s.vertexShader = 'attribute vec3 aW; varying vec3 vW;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = aW;');
      s.fragmentShader = 'uniform sampler2D uNo; uniform float uFlare; varying vec3 vW; float gGold = 0.;\nfloat ln(float d, float w){ float f = fwidth(d); return (1.-smoothstep(w-f*.5, w+f, abs(d)))*min(1., w*2.2/max(f,1e-4)); }\n' + s.fragmentShader.replace('#include <color_fragment>', /* glsl */`#include <color_fragment>
  { vec3 fn = abs(normalize(cross(dFdx(atmP),dFdy(atmP)))); vec2 q = fn.y>.6 ? atmP.xz : (fn.x>fn.z ? atmP.zy : atmP.xy); vec3 k = diffuseColor.rgb;
    bool isGold = k.r > k.b*3.; gGold = isGold ? 1. : 0.; float green = step(k.r*1.35, k.g);
    float n = texture2D(uNo,q*.33).r, f = texture2D(uNo,q*2.3).g, v = texture2D(uNo,q*.21+.37).g; diffuseColor.rgb *= mix(.80+.22*n+.14*f, 1., green);
    diffuseColor.rgb *= 1.-.16*smoothstep(.10,.02,v)*(1.-green)*(1.-gGold);                                      // pale veins
    if (vW.z > .5) { float s1 = vW.x, y = vW.y, g = 0.;                                                      // walls and planters: thin gold lines
      if (vW.z < 1.5) { float m = abs(fract(s1)-.5); g = max(ln(y-.24,.012), ln(y-.70,.010)*step(.09,m)); vec2 c = vec2((fract(s1)-.5), y-.70); g = max(g, ln(length(c)-.075,.010)); g = max(g, 1.-smoothstep(.026,.034,length(c)));
        vec2 e = vec2(m-.5, y-.47); g = max(g, ln(length(e)-.13,.009)*step(e.x,.0)); diffuseColor.rgb *= 1.-.35*ln(m-.5,.006)*step(.24,y); }
      else if (vW.z < 2.5) { float u = abs(fract(s1*.5)-.5)*2.; g = max(ln(y-.17,.013), ln(y+.17,.013)); g = max(g, ln(length(vec2((fract(s1)-.5), y))-.085,.012)); g = max(g, 1.-smoothstep(.030,.040,length(vec2((fract(s1)-.5), y)))); }
      else { float pit = smoothstep(.20,.04,texture2D(uNo,q*.9+.2).g); diffuseColor.rgb *= 1.-.30*pit; g = max(ln(y-1.30,.014), ln(y-.20,.012)); g = max(g, ln(y-1.18-.05*sin(s1*12.566),.008)); }
      gGold = max(gGold, g); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.70,.40,.10), g); }
    diffuseColor.rgb *= mix(.62,1.,smoothstep(-.02,.22,atmP.y)); }`).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .30, gGold);').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = mix(metalnessFactor, .55, gGold);')
        .replace('#include <emissivemap_fragment>', /* glsl */`#include <emissivemap_fragment>
  { vec3 k = vColor.rgb; float gr = step(k.r*1.35,k.g)*step(k.b,k.g), pearl = step(.86,k.r); vec3 wn = normalize(cross(dFdx(atmP),dFdy(atmP))); diffuseColor.rgb *= 1.-.55*gr; totalEmissiveRadiance += k*gr*(.16+.30*smoothstep(-.5,1.,wn.y)+.04*sin(uTime*.7+atmP.x)) + vec3(.55,.75,1.05)*pearl*(1.05+.15*sin(uTime*.9+atmP.x*.7)+2.*uFlare) + vec3(1.,.55,.14)*gGold*(.16+.9*uFlare)
    + diffuseColor.rgb*vec3(.20,.21,.25)*(1.-gr)*(1.-pearl)*(1.-.5*clamp(atmP.y*.06,0.,1.)); }`); };
    return A.atmos(m); };
  const mat = stoneMat(), geoOf = (k) => { const g = k.geo(); g.setAttribute('aW', new THREE.BufferAttribute(new Float32Array(k.p.length), 3)); return g; };
  put(geoOf(solid), mat, { name: 'solid' }).receiveShadow = false;

  /* yard edge: one smooth profile swept round three sides, mitred corners */
  if (!BIG) { const prof = [[0, 0], [0, .13], [.045, .18], [.045, .84], [0, .88], [0, .93], [.27, 1.30], [.31, WALL_H - .01], [.38, WALL_H], [.44, WALL_H - .02], [.49, 1.29], [.5, 1.22], [.5, 1.14], [.455, 1.10], [.455, .18], [.5, .13], [.5, 0]];
    const col = new THREE.Color(STONE), P = [], N = [], C = [], AW = [], I = [];
    const pt = (leg, k, u) => leg === 0 ? [-5 - u, lerp(YARD.z1 + .1, YARD.z0 - u, k)] : leg === 1 ? [lerp(-5 - u, 5 + u, k), YARD.z0 - u] : [5 + u, lerp(YARD.z0 - u, YARD.z1 + .1, k)], out = [[-1, 0], [0, -1], [1, 0]];
    for (let leg = 0; leg < 3; leg++) for (let j = 0; j < prof.length - 1; j++) { const [u0, v0] = prof[j], [u1, v1] = prof[j + 1], round = j > 4 && j < 12, b = P.length / 3, du = u1 - u0, dv = v1 - v0, l = Math.hypot(du, dv);
      for (const [u, v] of [[u0, v0], [u1, v1]]) { const nu = -dv / l, nv = du / l;
        for (const k of [0, 1]) { const [x, z] = pt(leg, k, u); P.push(x, v, z); N.push(out[leg][0] * nu, nv, out[leg][1] * nu); C.push(col.r, col.g, col.b); AW.push(leg === 1 ? x + 20 : z + 20.5, round ? 9 : v, 1); } }
      I.push(b, b + 1, b + 2, b + 2, b + 1, b + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('aW', new THREE.Float32BufferAttribute(AW, 3)); g.setIndex(I);
    // corner and end posts with a pearl
    const K = new Kit(); for (const [x, z] of [[-5.25, YARD.z0 - .25], [5.25, YARD.z0 - .25], [-5.25, YARD.z1 + .2], [5.25, YARD.z1 + .2]]) { K.add(cyl, M4(x, .68, z, .36, 1.36, .36), STONE); K.add(cyl, M4(x, 1.36, z, .42, .10, .42), STONE2); K.add(cyl, M4(x, 1.22, z, .375, .035, .375), GOLD); K.add(ball, M4(x, 1.58, z, .19, .19, .19), PEARL); glows.push([x, z, 1.9, .7]); }
    put(faceOut(g), mat, { castShadow: true, receiveShadow: true, name: 'walls' }); put(geoOf(K), mat, { castShadow: true, name: 'posts' }); }
  if (!BIG) { const K = new Kit(), pts = []; for (let i = 0; i <= 12; i++) pts.push(V(-5.1 + i * .85, .98, 15.72)); K.tube(pts, .045, .045, STONE, 8); K.tube(pts.map((p) => V(p.x, .72, p.z)), .018, .018, GOLD, 5); for (const x of [-3.4, -1.13, 1.13, 3.4]) { K.tube([V(x, -.1, 15.72), V(x, 1.0, 15.72)], .05, .04, STONE, 7); K.add(ball, M4(x, 1.06, 15.72, .075, .075, .075), PEARL); }
    nearRail(ctx, put(geoOf(K), mat, { name: 'near-rail' })); }
  const runes = BIG ? null : runePlates(ctx, { color: 0x9fd0ff, slate: 0x3a4362, y: 1.135, inset: .10, tilt: .61, w: .62, h: .42 });

  /* the floating moon gate: a crescent ring, Earth inside it from the bow */
  const gate = new THREE.Group(); G.add(gate);
  { const K = new Kit(), g = new THREE.BufferGeometry(), P = [], N = [], C = [], AW = [], I = [], n = 88, col = new THREE.Color(STONE), wide = (a) => .34 + .85 * Math.pow(.5 + .5 * Math.cos(a + 2.35), 1.4), sec = [[0, -1], [.12, -1.25], [.88, -1.25], [1, -1], [1, 1], [.88, 1.25], [.12, 1.25], [0, 1]];
    for (let j = 0; j < sec.length; j++) { const s0 = sec[j], s1 = sec[(j + 1) % sec.length], b = P.length / 3; for (let i = 0; i <= n; i++) { const a = i / n * 2 * PI, w = wide(a), c = Math.cos(a), s = Math.sin(a); const r0 = GR + s0[0] * w, r1 = GR + s1[0] * w, z0 = s0[1] * .22, z1 = s1[1] * .22, m = Math.hypot(r1 - r0, z1 - z0) || 1, nr = -(z1 - z0) / m * -1, nz = -(r1 - r0) / m;
        for (const [r, z, e] of [[r0, z0, s0[0]], [r1, z1, s1[0]]]) { P.push(c * r, s * r, z); N.push(c * nr, s * nr, nz); C.push(col.r, col.g, col.b); AW.push(a * 7.0028, Math.abs(z) > .23 ? (e - .5) * w * .86 : 9, 2); } if (i < n) { const q = b + i * 2; I.push(q, q + 1, q + 2, q + 2, q + 1, q + 3); } } }
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('aW', new THREE.Float32BufferAttribute(AW, 3)); g.setIndex(I);
    put(faceOut(g), mat, { name: 'gate' }, gate); gate.position.set(GX, GY, GZ); }
  for (let i = 0; i < 26; i++) { const a = i / 26 * 2 * PI; shade(GX + Math.cos(a) * (GR + .4), GZ, GY + Math.sin(a) * (GR + .4), .42); }

  /* ---------- dome glass ---------- */
  put(glassK.geo(), shader('varying vec3 vP, vN; void main(){ vP = position; vN = normal; gl_Position = projectionMatrix*viewMatrix*vec4(position,1.); }', /* glsl */`varying vec3 vP, vN;
void main(){ vec3 n = normalize(vN), v = normalize(cameraPosition-vP); float f = pow(1.-abs(dot(n,v)),3.), br = .82+.18*sin(uTime*.5+vP.x*.2); vec3 h = normalize(uSunDir+v);
  vec3 c = vec3(.10,.80,.36)*(.022+.075*smoothstep(4.,0.,vP.y)*(1.-f))*br + vec3(.22,.80,.60)*f*.26 + uSunCol*(pow(max(dot(n,h),0.),180.)*.8 + .012*max(dot(n,uSunDir),0.));
  c += vec3(.25,.45,.85)*f*smoothstep(.2,1.,n.y)*.5; gl_FragColor = vec4(c,1.); }`, { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }), { renderOrder: 6, name: 'dome-glass' });

  /* ---------- floating rocks ---------- */
  const FL = [[-8.6, 3.4, -12.5, .85], [8.9, 3.6, -14.5, .8], [-15.5, 9.5, -25, 1.8], [11.5, 9.5, -27, 1.6], [-9.5, 12.5, -31, 1.3], [24, 11, -40, 3.2], [-27, 14, -48, 3.8], [-11, 3.6, 7, .8], [11.6, 3.9, 3.5, .9], [6.9, 6.4, -17, .55], [-6.6, 2.0, -9.6, .38], [40, 18, -70, 5], [-18, 6, 27, 1.7], [21, 7, 30, 2.1]].map(([x, y, z, s]) => { const [wx, wz] = spread(x, z); return [wx, y, wz, s]; });
  const fl = new THREE.InstancedMesh((() => { const g = rockGeo(21, 1.7, 14, 10), c = new Float32Array(g.attributes.position.count * 3); const k = new THREE.Color(0x9b9eaa); for (let i = 0; i < c.length; i += 3) c.set([k.r, k.g, k.b], i); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('aW', new THREE.BufferAttribute(new Float32Array(c.length), 3)); return g; })(), mat, FL.length);
  fl.frustumCulled = false; fl.name = 'floaters'; G.add(fl); FL.forEach(([x, y, z, s]) => shade(x, z, y, s * .9));
  const fm = new THREE.Matrix4(), fq = new THREE.Quaternion(), fe = new THREE.Euler(), fp = V(), fs = V();
  function float(t) { for (let i = 0; i < FL.length; i++) { const f = FL[i], s = f[3], w = .42 / (1 + s * .18); fe.set(.18 * Math.sin(t * w * .6 + i), i * 1.7 + t * .035 * (i & 1 ? 1 : -1), .15 * Math.sin(t * w * .5 + i * 2.1)); fm.compose(fp.set(f[0], f[1] + (.16 + .10 * s) * Math.sin(t * w + i * 1.9), f[2]), fq.setFromEuler(fe), fs.set(s * 1.15, s * .8, s)); fl.setMatrixAt(i, fm); } fl.instanceMatrix.needsUpdate = true; }

  /* ---------- silver flowers ---------- */
  const flowerGeo = () => { const P = [], I = [], q = (a) => { const b = P.length / 4; a.forEach((v) => P.push(...v)); return b; };   // x: part, y: along, z: side, w: angle
    let b = q([[0, 0, -1, 0], [0, 0, 1, 0], [0, .5, -1, 0], [0, .5, 1, 0], [0, 1, -1, 0], [0, 1, 1, 0]]); I.push(b, b + 1, b + 2, b + 2, b + 1, b + 3, b + 2, b + 3, b + 4, b + 4, b + 3, b + 5);
    for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI; b = q([[1, 0, 0, a], [1, .55, -1, a], [1, .55, 1, a], [1, 1, 0, a]]); I.push(b, b + 1, b + 2, b + 2, b + 1, b + 3); }
    for (const a of [.4, 3.3]) { b = q([[3, 0, -1, a], [3, 0, 1, a], [3, 1, 0, a]]); I.push(b, b + 1, b + 2); }
    b = q([[2, -1, -1, 0], [2, -1, 1, 0], [2, 1, -1, 0], [2, 1, 1, 0]]); I.push(b, b + 1, b + 2, b + 2, b + 1, b + 3);
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(P.length / 4 * 3), 3)); g.setAttribute('aV', new THREE.Float32BufferAttribute(P, 4)); g.setIndex(I); return g; };
  const flowerMat = shader(/* glsl */`uniform vec4 uTrail[${NTRAIL}], uArrow; attribute vec4 aV, aP, aQ; varying vec3 vC; varying vec4 vV;
void main(){ vec3 root = (modelMatrix*vec4(aP.xyz,1.)).xyz; float H = aP.w, S = aQ.x, r = aQ.z, op = 0.; vec2 away = vec2(0.);
  for (int i=0;i<${NTRAIL};i++){ vec4 t = uTrail[i]; if (t.w <= 0.) continue; vec2 e = root.xz-t.xz; float k = exp(-dot(e,e)*.30)*t.w; op = max(op,k); away += e*k*.10; }
  float al = uArrow.w*exp(-dot(root.xz-uArrow.xz,root.xz-uArrow.xz)*.9); away += (root.xz-uArrow.xz)*al*.25;
  float open = mix(.30+.10*sin(uTime*.55+r*20.), 1.12, clamp(op*1.25,0.,1.)); float an = r*6.283;
  vec2 lean = vec2(cos(an),sin(an))*(.16+.12*aQ.w) + .055*vec2(sin(uTime*.8+an*3.+root.x*.6),cos(uTime*.63+an*2.+root.z*.6)) + away;
  vec3 tip = root + vec3(lean.x*H, H*(1.-.25*dot(lean,lean)), lean.y*H), ax = normalize(vec3(lean.x*1.7, 1., lean.y*1.7)), vw = normalize(cameraPosition-tip); float dist = length(cameraPosition-tip); S = max(S*1.35, dist*.0050);
  vec3 X = normalize(cross(ax,vec3(.13,.02,1.))), Y = cross(ax,X), q; vC = vec3(0.); vV = aV;
  float sh = 1.-textureLod(uBake,bakeUv(root.xz),1.).r; vec3 sun = uSunCol*sh, pet = mix(vec3(.62,.68,.80), vec3(.34,.52,.86), smoothstep(.45,.65,aQ.y)), sky = uSkyCol*1.2+uGndCol*.4;
  if (aV.x < .5) { float t = aV.y; q = root + vec3(lean.x*H*t*t, H*t*(1.-.25*dot(lean,lean)*t), lean.y*H*t*t); q += normalize(cross(vw,ax))*aV.z*max(.007, dist*.00032); vC = vec3(.20,.27,.29)*(sun*.32+sky)*(.4+.8*t); }
  else if (aV.x < 1.5) { float a = aV.w+an, th = mix(.22,1.42,open)*(1.+.18*aV.y); vec3 e = X*cos(a)+Y*sin(a), d = ax*cos(th)+e*sin(th), t = normalize(cross(ax,e)); q = tip + (d*aV.y + t*aV.z*.30)*S; vec3 n = normalize(cross(t,d)); float nl = dot(n,uSunDir);
    vC = pet*(sun*(.10+.30*abs(nl)+.10*step(nl,0.)) + sky + glowAt(q,n)) + mix(vec3(.30,.48,.90),vec3(.55,.80,1.10),aV.y)*(.12+.95*op)*(1.15-.65*aV.y); }
  else if (aV.x < 2.5) { vec3 cx = vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]), cy = vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]); q = tip + ax*S*.16 + (cx*aV.z+cy*aV.y)*S*(.12+.10*op) + vw*S*.07; vC = mix(vec3(1.10,.92,.58), vec3(1.5,1.35,.95), op)*(.65+1.2*op); }
  else { float a = aV.w+an; vec3 e = vec3(cos(a),0.,sin(a)); q = root + e*H*.42*aV.y + vec3(0.,H*(.55*aV.y),0.) + vec3(-e.z,0.,e.x)*aV.z*H*.055*(1.-aV.y); vC = vec3(.24,.32,.35)*(sun*.34+sky)*(.5+.7*aV.y); }
  gl_Position = projectionMatrix*viewMatrix*vec4(q,1.); }`, /* glsl */`varying vec3 vC; varying vec4 vV; void main(){ if (vV.x > 1.5 && vV.x < 2.5 && dot(vV.yz,vV.yz) > 1.) discard; float k = 1.; if (vV.x > .5 && vV.x < 1.5) k = .80+.35*smoothstep(.0,.35,abs(vV.z)); gl_FragColor = vec4(vC*k,1.); }`, { side: THREE.DoubleSide });
  const plant = (list, cap = list.length, parent = G) => { const g = flowerGeo(), a = new Float32Array(cap * 4), b = new Float32Array(cap * 4); g.setAttribute('aP', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('aQ', new THREE.InstancedBufferAttribute(b, 4));
    const fill = (l) => { l.length = Math.min(l.length, cap); l.forEach((f, i) => { a.set([f[0], f[1], f[2], f[3]], i * 4); b.set([f[4], f[5], f[6], f[7]], i * 4); }); g.instanceCount = l.length; g.attributes.aP.needsUpdate = g.attributes.aQ.needsUpdate = true; }; fill(list); return { g, fill, max: list.length, mesh: put(g, flowerMat, { name: 'flowers' }, parent) }; };
  const F = [], out = (x, z, ...r) => grow(...spread(x, z), ...r), grow = (x, z, h, s, hue) => F.push([x, moonH(x, z) - .02, z, h * (.75 + .5 * rnd()), s * (.75 + .5 * rnd()), hue ?? rnd(), rnd(), rnd()]);
  for (const s of [-1, 1]) { for (let i = 0; i < 330; i++) { const z = 16.5 - rnd() * 24.5, o = .14 + 2.6 * rnd() ** 2.1; if (noise2(z * .55 + 20 * s + 60, 3, 4) < .30 + .2 * rnd()) continue; out(s * (5.5 + o), z, .34 + .22 * rnd(), .13, noise2(z * .4 + 9 * s + 50, 7, 2)); }
    for (let i = 0; i < (BIG ? 0 : 120); i++) { const z = 14.6 - rnd() * 20.6; if (noise2(z * .5 + 31 * s + 80, 9, 4) < .44) continue; grow(s * (4.93 - .20 * rnd()), z, .20, .075, noise2(z * .4 + 5 * s + 90, 7, 2)); }
    glows.push(...[-5, -1, 3, 7, 11, 15].map((z) => [...spread(s * 6.3, z), BIG ? 4.5 : 2.6, .42])); }
  for (let i = 0; i < 230; i++) { const x = (rnd() - .5) * 13, z = -7.15 - 2.4 * rnd() ** 1.5; if (noise2(x * .6 + 70, 5, 4) < .34) continue; out(x, z, .38 + .2 * rnd(), .14, noise2(x * .5 + 30, 8, 2)); }
  glows.push(...[-3.5, 0, 3.5].map((x) => [...spread(x, -7.8), BIG ? 6 : 2.6, .42]));
  for (const [x, z, r, n] of [[-8.6, -9.5, 1.6, 60], [8.0, -11.5, 1.5, 60], [-9.2, -2.2, 1.3, 45], [9.2, -.8, 1.3, 45], [-8.8, 9, 1.5, 45], [9, 5, 1.2, 40], [9, 15, 1.6, 50], [-9.4, 15.5, 1.7, 50], [-4.8, -15.5, 1.9, 60], [7.5, -20, 2.4, 60], [-14, -27, 3, 60], [20, -13, 2.2, 45], [0, -26, 3, 60], [-20, -16, 2.6, 45], [3.4, 21.5, 1.6, 50], [-3.8, 23, 1.9, 55], [0, 34, 3.4, 60], [14, 20, 2, 40]]) { const hue = rnd(), [cx, cz] = spread(x, z); for (let i = 0; i < n; i++) { const a = rnd() * 6.283, q = r * Math.sqrt(rnd()) * (.8 + .4 * noise2(a * 2 + 9, x + 50, 3)); grow(cx + Math.cos(a) * q, cz + Math.sin(a) * q, .42 + .3 * rnd(), .15, clamp(hue + (rnd() - .5) * .4, 0, 1)); } glows.push([cx, cz, r * 1.9, .6]); }
  for (let i = 0; i < 90; i++) { const a = rnd() * 6.283, q = 1.05 + .22 * rnd(); F.push([GX + Math.cos(a) * 3.4 * q, 0, GZ + Math.sin(a) * 1.55 * q * 1.1, .3 + .2 * rnd(), .12, .3 * rnd(), rnd(), rnd()]); }
  for (let i = F.length - 1; i > 0; i--) { const j = rnd() * (i + 1) | 0; [F[i], F[j]] = [F[j], F[i]]; }          // shuffled: a lower tier thins every bed alike
  const flowers = plant(F);

  /* ---------- baked light picture: r = shadow of the far things, g = glow of beds, pearls and domes ---------- */
  { const n = 1024, [c, g] = canvas(n, n), k = n / BAKE, el = Math.hypot(SX, SZ), a = Math.atan2(SZ, SX), long = Math.sqrt(1 + el * el); g.fillStyle = '#000'; g.fillRect(0, 0, n, n); g.globalCompositeOperation = 'lighter';
    for (const [x, z, r, s] of glows) { const X = (x + BAKE / 2) * k, Y = (z - BZ + BAKE / 2) * k, R = r * k, q = g.createRadialGradient(X, Y, 0, X, Y, R); for (const t of [0, .25, .5, .75, 1]) q.addColorStop(t, `rgb(0,${s * 170 * (1 - t) ** 2 | 0},0)`); g.fillStyle = q; g.fillRect(X - R, Y - R, 2 * R, 2 * R); }
    g.fillStyle = '#f00'; for (const [x, z, r] of shadows) { g.beginPath(); g.ellipse((x + BAKE / 2) * k, (z - BZ + BAKE / 2) * k, r * long * k, r * k, a, 0, 7); g.fill(); }
    const t = new THREE.CanvasTexture(c); t.flipY = false; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; uBake.value = t; }

  /* ---------- ground ---------- */
  let groundM, gFull, gHalf;      // low tiers use every second point
  { const n = 120, g = new THREE.PlaneGeometry(1, 1, n, n), P = g.attributes.position, N = g.attributes.normal, w = (u) => { const a = Math.abs(u); return Math.sign(u) * (a * 38 + a ** 4 * 170); };
    for (let i = 0; i < P.count; i++) { const x = w(P.getX(i) * 2), z = CZ - w(P.getY(i) * 2), e = .3, v = V(moonH(x - e, z) - moonH(x + e, z), 2 * e, moonH(x, z - e) - moonH(x, z + e)).normalize(); P.setXYZ(i, x, moonH(x, z) - (BIG && dY(x, z) < .6 ? .1 : 0), z); N.setXYZ(i, v.x, v.y, v.z); }
    const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 }); m.onBeforeCompile = (s) => { Object.assign(s.uniforms, { uReg, uBake, uC: own.uC, uB: own.uB, uRake: own.uRake });
      s.fragmentShader = `uniform sampler2D uReg, uBake; uniform vec4 uC[12], uB[${NBLK}]; uniform float uRake; ${BAKED}\nvec3 gN; float gGlow = 0., gBake = 1.;\n` + /* glsl */`
// raked sand: rings round every stone, stand and crater, straight lines between. xy: slope, z: 1 on a crest
vec3 rake(vec2 p, float grow){ float best = 2.4, d; vec2 g = vec2(0.); const float W = .235;
  for (int i=0;i<${NBLK};i++){ if (uB[i].z <= 0.) continue; vec2 q = p-uB[i].xy, a = abs(q)-uB[i].zw, o = max(a,0.); d = length(o)+min(max(a.x,a.y),0.); if (d < best) { best = d; g = d > 0. ? o/max(d,1e-4)*sign(q) : vec2(0.); } }
  for (int i=0;i<12;i++){ if (uC[i].z <= 0.) continue; vec2 q = p-uC[i].xy; float l = length(q); d = l-uC[i].z; if (d*uC[i].w < best) { best = d*uC[i].w; g = d > -.02 ? q/max(l,1e-4) : vec2(0.); } }
  float ph = best, k = 1.; if (best > 1.44*grow) { vec2 w = vec2(.42,.907); float v = dot(p,vec2(-w.y,w.x)); ph = dot(p,w) + .30*sin(v*.55); g = (w + .165*cos(v*.55)*vec2(-w.y,w.x))*.21; }
  k = smoothstep(.0,.05,abs(best-1.44*grow))*smoothstep(-.01,.06,best); float a = ph/W*6.28318, f = 1.-smoothstep(.22,.55,fwidth(ph)/W*step(abs(best-1.44*grow),9.)); if (length(g) < .01) k = 0.;
  return vec3(g*cos(a)*k*f, sin(a)*k*f); }
` + s.fragmentShader.replace('#include <color_fragment>', /* glsl */`#include <color_fragment>
  { vec2 p = atmP.xz; float yd = length(max(abs(p-vec2(0.,${CZ.toFixed(2)}))-vec2(${HX.toFixed(1)},${HZ.toFixed(1)}),0.)), in_ = ${BIG ? 'smoothstep(13.,9.,yd)*step(.01,yd)' : '1.-smoothstep(0.,.06,yd)'}, dist = length(cameraPosition-atmP);
    vec4 r1 = texture2D(uReg,p/21.), r2 = texture2D(uReg,mat2(.8,.6,-.6,.8)*p/6.3+.3), r3 = texture2D(uReg,p/1.9), r0 = texture2D(uReg,p/88.+.1); float far = smoothstep(30.,90.,dist);
    vec2 s1 = (r1.xy-.502)*1.5*(1.-.3*far)+(r2.xy-.502)*.85*(1.-far)+(r0.xy-.502)*1.4*smoothstep(15.,60.,dist), s2 = (r2.xy-.502)*.16+(r3.xy-.502)*.22; float tone = mix(r1.a*.5+r2.a*.5, .62+.10*(r2.a-.5)+.16*(r3.a-.5), in_);
    vec2 sl = mix(s1, s2, in_); float cres = 0.;
    if (in_ > 0.) { vec3 k = rake(p, uRake); sl -= k.xy*.36*in_; cres = k.z*in_; for (int i=6;i<12;i++) { vec2 q = p-uC[i].xy; float t = length(q)/max(uC[i].z,.01); if (t < 1.25 && uC[i].z > 0.) sl += q/max(length(q),.01)*(t < 1. ? .85*t*smoothstep(1.,.82,t) : -.40*smoothstep(1.25,1.05,t)); } }
    gN = normalize(vec3(-sl.x,1.,-sl.y)); vec4 bk = yd > 60. ? vec4(0.) : texture2D(uBake,bakeUv(p)); vec2 e = abs(bakeUv(p)-.5); bk *= step(max(e.x,e.y),.495);
    float fog = smoothstep(.9,.0,yd)*step(.03,yd); vec3 al = mix(vec3(.150,.152,.163), vec3(.215,.215,.225), clamp(tone*1.15,0.,1.)); al = mix(al*.86, vec3(.205,.208,.222)*(.80+.34*tone)*(1.+.07*cres), in_); al *= 1.-.35*fog;
    diffuseColor.rgb = al*mix(.60,.52,in_); gGlow = bk.g; gN = normalize(gN); gN.y *= 1.; diffuseColor.a = 1.; gBake = 1.-bk.r${BIG ? '' : '*(1.-in_)'}; }`)
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{ vec3 wn = normalize(normal*mat3(viewMatrix)); wn = normalize(vec3(wn.x/wn.y+gN.x/gN.y, 1., wn.z/wn.y+gN.z/gN.y)); normal = normalize(mat3(viewMatrix)*wn); }')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb*vec3(.55,.95,1.25)*gGlow*(1.5+.25*sin(uTime*.6+atmP.z*.3));')
        .replace('#include <lights_fragment_end>', 'reflectedLight.directDiffuse *= gBake;\n#include <lights_fragment_end>'); };
    A.atmos(m); groundM = put(g, m, { receiveShadow: true, name: 'ground' }); gFull = g.index;
    const h = [], id = (x, y) => y * (n + 1) + x; for (let y = 0; y < n; y += 2) for (let x = 0; x < n; x += 2) h.push(id(x, y), id(x, y + 2), id(x + 2, y), id(x, y + 2), id(x + 2, y + 2), id(x + 2, y)); gHalf = new THREE.BufferAttribute(new Uint16Array(h), 1); }

  /* ---------- planters: rise out of the sand, sink back ---------- */
  const blk = new THREE.Group(); G.add(blk); const body = put(new THREE.BufferGeometry(), mat, { castShadow: true, receiveShadow: true, name: 'blockers' }, blk), bed = plant([], 150, blk);
  const YC = [[-4.1, 13.2, .42], [4.0, 11.9, .55], [-4.2, -5.6, .40], [4.2, -5.4, .50], [-4.0, 8.0, .50], [4.2, 3.2, .42], [.6, 9.6, .36], [-4.2, .8, .45], [1.5, -5.7, .34], [-.4, 5.6, .40]];
  function buildBlocks() {
    if (BIG) { DOMES.slice(0, 5).forEach(([x, z, R], i) => own.uC.value[i].set(x, z, R * 1.15, 1)); own.uC.value[5].set(GX, GZ, 4.4, 1); return; }   // rings round the domes outside; hall walls are arena.js's
    const st = ctx.stage || {}, list = (st.blocks || []).slice(0, NBLK), K = new Kit(), aw = [], fl2 = [], rr = mulberry32(91);
    for (let i = 0; i < NBLK; i++) { const b = list[i]; if (!b) { own.uB.value[i].set(0, 0, 0, 0); continue; }
      const cx = b.cx ?? b.x + b.w / 2, cz = b.cz ?? b.z + b.h / 2, round = b.kind === 'round', ang = b.kind === 'mirror' ? b.ang || 0 : 0, h = 1.56, g = roundBox(b.w, h + .3, b.h, round ? b.w * .49 : Math.min(b.w, b.h) * .30), n0 = K.p.length / 3, m = M4(cx, h / 2 - .15, cz, 1, 1, 1, 0, -ang, 0);
      K.add(g, m, STONE); const P = g.attributes.position; for (let j = 0; j < P.count; j++) { const v = P.getY(j) + h / 2 - .15; aw.push(P.getX(j) + P.getZ(j) + 20, v > h - .05 ? 9 : v, 3); }
      if (!round) K.add(roundBox(b.w * .72, .1, b.h * (b.w > b.h ? .70 : .93), .04), M4(cx, h + .005, cz, 1, 1, 1, 0, -ang, 0), 0x2a2f3c); while (aw.length < K.p.length) aw.push(0, 9, 0);
      const n = Math.min(60, 14 + b.w * b.h * 32 | 0), ca = Math.cos(ang), sa = Math.sin(ang); for (let j = 0; j < n; j++) { const u = (rr() - .5) * (b.w - .16), w = (rr() - .5) * (b.h - .16); fl2.push([cx + u * ca - w * sa, h, cz + u * sa + w * ca, .11 + .09 * rr(), .072 + .02 * rr(), rr() * .75, rr(), rr()]); }
      own.uB.value[i].set(cx, cz, b.w / 2, b.h / 2); }
    body.geometry.dispose(); const g = K.geo(); g.setAttribute('aW', new THREE.Float32BufferAttribute(aw, 3)); body.geometry = g; bed.fill(fl2);
    const C = own.uC.value; C.forEach((c) => c.set(0, 0, 0, 0)); (st.discs || []).slice(0, 6).forEach((d, i) => C[i].set(d.x0 ?? d.x, d.z0 ?? d.z, .30, 1));
    let k = 6; for (const c of YC) { if (k > 11) break; if ((st.discs || []).some((d) => Math.hypot(d.x - c[0], d.z - c[1]) < 1.5) || list.some((b) => Math.hypot(Math.max(b.x - c[0], c[0] - b.x - b.w, 0), Math.max(b.z - c[1], c[1] - b.z - b.h, 0)) < 1.0)) continue; C[k++].set(c[0], c[1], c[2], 1.9); }
  }

  /* ---------- slow dust: thrown once, then falls by itself in the shader (moon pull) ---------- */
  const dP = new Float32Array(NDUST * 4), dV = new Float32Array(NDUST * 4), dS = new Float32Array(NDUST * 2).fill(0), dust = new THREE.BufferGeometry(); for (let i = 0; i < NDUST; i++) { dP[i * 4 + 1] = -99; dP[i * 4 + 3] = -999; dV[i * 4 + 3] = 1; }
  dust.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NDUST * 3), 3)); const aDP = new THREE.BufferAttribute(dP, 4), aDV = new THREE.BufferAttribute(dV, 4), aDS = new THREE.BufferAttribute(dS, 2); [aDP, aDV, aDS].forEach((a) => a.setUsage(THREE.DynamicDrawUsage)); dust.setAttribute('aDP', aDP); dust.setAttribute('aDV', aDV); dust.setAttribute('aDS', aDS);
  const dustPts = new THREE.Points(dust, shader(/* glsl */`attribute vec4 aDP, aDV; attribute vec2 aDS; uniform float uHpx; uniform vec4 uB[${NBLK}]; varying vec4 vC; varying vec2 vR;
float inSun(vec3 p){ vec3 L = uSunDir; float s = 1., t = (${BIG ? '-17.25' : '-5.25'}-p.x)/L.x; if (t > 0.) s *= smoothstep(1.15,1.45,p.y+L.y*t); t = (${BIG ? '-46.75' : '-6.75'}-p.z)/L.z; if (t > 0.) s *= smoothstep(1.15,1.45,p.y+L.y*t);     // walls and planters, closed form
  for (int i=0;i<${NBLK};i++) { if (uB[i].z <= 0.) continue; vec2 m = (uB[i].xy-p.xz)/L.xz, e = uB[i].zw/abs(L.xz); float a = max(m.x-e.x,m.y-e.y), b = min(m.x+e.x,m.y+e.y); if (b > max(a,0.)) s *= smoothstep(1.4,1.7,p.y+L.y*max(a,0.)); } return s; }
void main(){ float t = uTime-aDP.w, L = aDV.w, k = t/L; vC = vec4(0.); if (t < 0. || k > 1.) { gl_Position = vec4(2.,2.,2.,1.); gl_PointSize = 0.; return; }
  bool mote = aDS.y > .5; float g = mote ? -.04 : .82; vec3 p = aDP.xyz + aDV.xyz*t; p.y -= .5*g*t*t; if (mote) p.xz += .12*vec2(sin(t*1.3+aDP.x*9.),cos(t*1.1+aDP.z*9.)); float rest = step(p.y,.02); p.y = max(p.y,.02); if (!mote) p.y += aDS.x*(.35+.5*k); vR = aDP.xz*3.7+aDV.xy;
  vec4 q = viewMatrix*vec4(p,1.); gl_Position = projectionMatrix*q; float s = aDS.x*(mote?1.:1.+1.7*k); gl_PointSize = clamp(s*projectionMatrix[1][1]*uHpx/max(-q.z,.3), 1., 90.);
  vec3 v = normalize(p-cameraPosition); float a = smoothstep(0.,.06,k)*(1.-k)*(1.-.7*rest)*smoothstep(.4,1.6,-q.z); vC = mote ? vec4(vec3(.55,.85,1.2)*1.5*a, 0.) : vec4(vec3(.50,.51,.56)*(uSunCol*inSun(p)*(.24+.45*pow(max(dot(v,uSunDir),0.),4.))+uSkyCol)*a*.60, a*.42); }`,
    'varying vec4 vC; varying vec2 vR; void main(){ vec2 q = gl_PointCoord*2.-1.; float r = dot(q,q); if (r > 1.) discard; float m = (1.-r)*(1.-r)*mix(1., smoothstep(.28,.72,texture2D(uNo,q*.11+vR).r)*1.5, step(.001,vC.a)); gl_FragColor = vC*m; }', { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }, { uB: own.uB, uHpx: own.uHpx = { value: 400 } }));
  dustPts.frustumCulled = false; dustPts.renderOrder = 9; dustPts.name = 'dust'; G.add(dustPts);
  let dn = 0, dirty = false; const dr = mulberry32(5);
  const kick = (x, y, z, vx, vy, vz, life, size, mote = 0, wait = 0) => { const i = dn++ % NDUST, a = i * 4; dP[a] = x; dP[a + 1] = y; dP[a + 2] = z; dP[a + 3] = ctx.time + wait; dV[a] = vx; dV[a + 1] = vy; dV[a + 2] = vz; dV[a + 3] = life; dS[i * 2] = size; dS[i * 2 + 1] = mote; dirty = true; };
  const puff = (x, z, n, sp, up, wait = 0, r0 = .05) => { n = Math.ceil(n * (tier < 2 ? .5 : 1) * (ctx.tw('dust') ?? 1)); for (let i = 0; i < n; i++) { const a = dr() * 6.283, s = sp * (.3 + .7 * dr()); kick(x + Math.cos(a) * r0, .03, z + Math.sin(a) * r0, Math.cos(a) * s, up * (.35 + .65 * dr()), Math.sin(a) * s, 1.5 + 1.6 * dr(), .10 + .16 * dr(), 0, wait + .1 * dr()); } };

  /* ---------- live ---------- */
  let tier = ctx.tier ?? 2, rise = 1, riseV = 1, pend = false, rake = 1, tN = 0, lx = 0, lz = 0, flying = false;
  buildBlocks();
  bus.on('stage', () => { pend = true; riseV = -1; });
  bus.on('bounce', (e) => { const p = e.pos, n = e.n; puff(p.x + n.x * .15, p.z + n.z * .15, 26, .75, 1.0); for (let i = 0; i < 8; i++) kick(p.x, p.y, p.z, n.x * .5 + (dr() - .5) * .5, .1 + .3 * dr(), n.z * .5 + (dr() - .5) * .5, 1.6 + dr(), .05, 0); });
  bus.on('break', (e) => { const p = e.pos, d = e.dir || p; puff(p.x, p.z, 30, 1.1, .8, .05, .3); for (let i = 0; i < 12; i++) puff(p.x + (d.x || 0) * (.4 + 2 * dr()) + (dr() - .5) * 1.6, p.z + (d.z || 0) * (.4 + 2 * dr()) + (dr() - .5) * 1.6, 3, .3, .45, .7 + 2.2 * dr()); });
  bus.on('end', (e) => { if (e.win) own.uFlare.value = 1; });
  function size() { const h = ctx.renderer.domElement.height || 800; own.uHpx.value = h * .5; own.uPx.value = clamp(h / 900, 1, 3); }
  function trail() {
    const a = U.uArrow.value, T = uTrail.value; if (a.w < .02) { flying = false; return; }
    const d = Math.hypot(a.x - lx, a.z - lz); if (flying && d < 1.15) return; const jump = !flying || d > 6; flying = true;
    T[tN++ % NTRAIL].set(a.x, 0, a.z, 1); if (!jump) { const nx = (a.x - lx) / d, nz = (a.z - lz) / d; for (let i = 0; i < (tier < 2 ? 2 : 4); i++) { const k = dr(), s = (dr() - .5); kick(lerp(lx, a.x, k), .03, lerp(lz, a.z, k), nx * .35 - nz * s * .7, .22 + .34 * dr(), nz * .35 + nx * s * .7, 1.7 + 1.4 * dr(), .08 + .08 * dr(), 0, .05); } }
    if (Math.abs(a.x) > (BIG ? 14.6 : 2.6)) for (let i = 0; i < 3; i++) kick(Math.sign(a.x) * ((BIG ? 17.7 : 5.7) + dr()), .35 + .3 * dr(), a.z + (dr() - .5) * 2, 0, .16 + .2 * dr(), 0, 3 + 2 * dr(), .05, 1, .2 * dr());
    lx = a.x; lz = a.z;
  }
  function setTier(t) { tier = t; flowers.g.instanceCount = flowers.max * ([.3, .4, 1, 1][t] ?? 1) | 0; groundM.geometry.setIndex(t < 2 ? gHalf : gFull); }
  function update(dt = 0) {
    float(ctx.time); gate.position.y = GY + .16 * Math.sin(ctx.time * .36); gate.rotation.z = .035 * Math.sin(ctx.time * .21); gate.rotation.y = .05 * Math.sin(ctx.time * .27);
    for (const t of uTrail.value) if (t.w > 0) t.w = Math.max(0, t.w - dt * .22);
    trail(); runes?.update?.(dt); own.uFlare.value = Math.max(0, own.uFlare.value - dt * .4);
    if (riseV < 0) { rise = Math.max(0, rise - dt / .3); rake = Math.max(0, rake - dt / .3); if (rise === 0) { if (pend) buildBlocks(); pend = false; riseV = 1; for (const b of own.uB.value) if (b.z > 0) puff(b.x, b.y, 18, .9, .6, .1, Math.max(b.z, b.w)); } }
    else { if (rise < 1) rise = Math.min(1, rise + dt / 1.1); if (rake < 1) rake = Math.min(1, rake + dt / 1.3); }
    const up = riseV > 0 ? 1 - Math.pow(1 - rise, 3) : rise; blk.position.y = (up - 1) * SINK; blk.visible = rise > .002 && !BIG; own.uRake.value = ss(0, 1, rake);
    if (dirty) { aDP.needsUpdate = aDV.needsUpdate = aDS.needsUpdate = true; dirty = false; }
    size();
  }
  setTier(tier); update();
  return { group: G, update, setTier, follow() {}, runePos: runes ? (w, i, out) => runes.runePos(w, i, out) : undefined };
}

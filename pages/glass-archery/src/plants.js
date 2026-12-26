// plants.js (owner V): the living greenhouse. Beds of foliage, 18 "moonbell" watchers that follow the arrow,
// ivy, glowing tendrils that regrow the glass, moths, dandelion seeds. All raw shaders, output linear HDR.
import * as THREE from 'three';
import { AH, BOW, YARD, DISC_TILT, ROOM, ARCANE, mulberry32, noise2, clamp, smooth } from './layout.js';

const TAU = Math.PI * 2;

// Used only when atmos.js is absent or broken, so the plants still render.
const FALLBACK_GLSL = `
uniform vec3 uSunDir; uniform sampler2D uWinTex; uniform vec4 uGlow[8]; uniform vec3 uGlowCol[8]; uniform vec3 uFogCol; uniform float uFogDen;
vec3 sunAt(vec3 p){ float t=(-10.5-p.z)/uSunDir.z; vec3 q=p+uSunDir*t; vec4 w=texture(uWinTex,vec2((q.x+10.5)/21.,q.y/13.)); return t<0.?vec3(1.):w.rgb*w.a; }
vec3 glowAt(vec3 p,vec3 n){ vec3 s=vec3(0.); for(int i=0;i<8;i++){ vec3 d=uGlow[i].xyz-p; float l=length(d); float k=max(0.,1.-l/max(uGlow[i].w,.01)); s+=uGlowCol[i]*k*k*(.5+.5*dot(n,d/max(l,.001))); } return s; }
vec3 applyFog(vec3 c,vec3 p,vec3 e){ return mix(uFogCol,c,exp(-uFogDen*distance(p,e))); }
`;
const VERT_LIB = `
uniform float vgTime; uniform vec4 vgFocus; uniform vec4 vgHit; uniform float vgWatch;
vec3 vgBend(vec3 w, float k, float ph){
  float t=vgTime; vec3 o=vec3(0.);
  o.x=sin(t*.9+w.x*.7+ph)*.6+sin(t*2.3+w.z*1.7+ph*2.)*.25;
  o.z=cos(t*.75+w.z*.6+ph*1.3)*.5+sin(t*2.9+w.x*2.1+ph)*.2;
  o*=.085*k;
  vec2 d=vgFocus.xz-w.xz; float l=length(d)+.001, near=vgFocus.w*vgWatch*exp(-l*l/14.);
  o.xz+=d/l*near*k*(.34+.07*sin(t*31.+ph*9.));
  vec2 h=w.xz-vgHit.xz; float hl=length(h)+.001, r=vgHit.w*10., ring=exp(-pow((hl-r)/1.6,2.))*exp(-vgHit.w*1.5);
  o.xz+=h/hl*ring*k*.55;
  o.y-=dot(o.xz,o.xz)*.5;
  return o;
}`;
const SHADE_LIB = `
uniform float vgTime; uniform vec3 vgSun; uniform vec3 vgSunCol; uniform vec3 vgSky; uniform vec3 vgGnd;
vec3 vgShade(vec3 alb, vec3 N, vec3 p, float thin, float ao, float gloss){
  vec3 V=normalize(cameraPosition-p); if(dot(N,V)<0.)N=-N;
  float nl=dot(N,vgSun), nv=max(dot(N,V),0.), back=max(dot(-V,vgSun),0.);
  vec3 sun=vgSunCol*sunAt(p)*.36;
  vec3 c=alb*sun*max(nl,0.);
  c+=alb*vec3(1.25,1.2,.55)*sun*thin*(max(-nl,0.)*.9+.12+back*back*.5);
  vec3 amb=mix(vgGnd*1.3,vgSky,N.y*.5+.5)*.95;
  c+=alb*amb*ao*1.25;
  float fr=pow(1.-nv,3.);
  c+=(vgSky*.17+vec3(.60,.28,.12)*back*.4)*fr*ao;
  vec3 H=normalize(V+vgSun); c+=sun*gloss*pow(max(dot(N,H),0.),38.)*.8;
  c+=alb*glowAt(p,N);
  return c;
}`;

export async function createPlants(ctx) {
  let A = ctx.api.atmos;
  if (!A || !A.ATMOS_GLSL) A = await import('./atmos.js').catch(() => null);
  const U = ctx.U, rnd = mulberry32(0x9e11a5), col = new THREE.Color();
  const lin = (hex) => { col.set(hex); return [col.r, col.g, col.b]; };
  const own = {
    vgTime: U.uTime, vgHit: U.uHit, vgSun: U.uSunDir, vgSunCol: U.uSunCol, vgSky: U.uSkyCol, vgGnd: U.uGndCol,
    vgFocus: { value: new THREE.Vector4(0, AH, BOW.z, 0) }, vgWatch: { value: 1 },
  };
  const atmosU = A?.atmosUniforms ? A.atmosUniforms(ctx)
    : { uSunDir: U.uSunDir, uWinTex: U.uWinTex, uGlow: U.uGlow, uGlowCol: U.uGlowCol, uFogCol: U.uFogCol, uFogDen: U.uFogDen };
  const ATM = A?.ATMOS_GLSL || FALLBACK_GLSL;
  const mat = (name, vs, fs, extra = {}, uni = {}) => new THREE.ShaderMaterial({
    name, uniforms: { ...atmosU, ...own, ...uni }, vertexShader: VERT_LIB + vs, fragmentShader: ATM + SHADE_LIB + fs,
    side: THREE.DoubleSide, ...extra,
  });
  const root = new THREE.Group(); root.name = 'plants'; ctx.scene.add(root);
  const add = (m, mirror) => { m.frustumCulled = false; m.matrixAutoUpdate = false; if (mirror) m.layers.enable(1); root.add(m); return m; };

  // ---------------------------------------------------------------- geometry builder
  const builder = () => ({ p: [], c: [], w: [], i: [] });
  // fn(u, v, out) fills out: 0-2 position, 3-5 colour, 6 thinness, 7 sway weight
  const out = new Float32Array(8);
  function sheet(b, nu, nv, fn) {
    const o = b.p.length / 3;
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
      const u = i / nu, v = nv ? j / nv * 2 - 1 : 0; fn(u, v, out);
      b.p.push(out[0], out[1], out[2]); b.c.push(out[3], out[4], out[5], out[6]); b.w.push(u, v, out[7]);
    }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      const a = o + i * (nv + 1) + j; b.i.push(a, a + nv + 1, a + 1, a + 1, a + nv + 1, a + nv + 2);
    }
  }
  function build(b) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3));
    g.setAttribute('aC', new THREE.Float32BufferAttribute(b.c, 4));
    g.setAttribute('aW', new THREE.Float32BufferAttribute(b.w, 3));
    g.setIndex(b.i); g.computeVertexNormals(); return g;
  }
  const mix = (a, b, t) => a + (b - a) * t;
  const setCol = (o, a, b, t, thin, w) => { o[3] = mix(a[0], b[0], t); o[4] = mix(a[1], b[1], t); o[5] = mix(a[2], b[2], t); o[6] = thin; o[7] = w; };

  const DEEP = lin(0x1f4a40), MID = lin(0x3c7d55), LIME = lin(0x93b85e), TEAL = lin(0x34807a), PLUM = lin(0x6d3a74), BARK = lin(0x3a2f2a);

  // ---------------------------------------------------------------- foliage shader
  const leafMat = mat('plants-leaf', `
    attribute vec4 aC; attribute vec3 aW; attribute vec4 iT;
    varying vec4 vC; varying vec3 vN,vP,vW; varying float vAo;
    void main(){
      vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);
      vN=normalize(mat3(instanceMatrix)*normal);
      w.xyz+=vgBend(w.xyz,aW.z,iT.w);
      if(iT.w>50.){ // bed plants press against the balustrade, never through it into the yard
        float ix=5.27-abs(w.x), iz=w.z+6.88; if(ix>0.&&iz>0.){ if(ix<iz) w.x+=sign(w.x)*ix*1.06; else w.z-=iz*1.06; w.y+=min(ix,iz)*.35; }
      }
      vC=vec4(aC.rgb*iT.rgb,aC.a); vP=w.xyz; vW=aW; vAo=smoothstep(-.1,1.15,w.y)*.8+.2;
      gl_Position=projectionMatrix*viewMatrix*w;
    }`, `
    varying vec4 vC; varying vec3 vN,vP,vW; varying float vAo;
    void main(){
      float v=abs(vW.y), rib=1.-smoothstep(.03,.12,v), side=smoothstep(.75,1.,sin((vW.x*9.-v*2.6)*6.283)*.5+.5)*(1.-v)*step(.01,vC.a);
      vec3 a=vC.rgb*(1.+rib*.45+side*.3)*(.86+.14*v);
      vec3 c=vgShade(a,normalize(vN),vP,vC.a,vAo,.5*vC.a);
      gl_FragColor=vec4(applyFog(c,vP,cameraPosition),1.);
    }`);
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P3 = new THREE.Vector3(), S3 = new THREE.Vector3();
  function instanced(geo, list, mirror) {
    const m = new THREE.InstancedMesh(geo, leafMat, list.length), t = new Float32Array(list.length * 4);
    list.forEach((e, i) => {
      if (e.q) Q.copy(e.q); else Q.setFromEuler(E.set(e.rx || 0, e.ry || 0, e.rz || 0, 'YXZ'));
      m.setMatrixAt(i, M4.compose(P3.set(e.x, e.y, e.z), Q, S3.setScalar(e.s)));
      t.set([e.t[0], e.t[1], e.t[2], rnd() * TAU + (e.bed ? TAU * 16 : 0)], i * 4);
    });
    geo.setAttribute('iT', new THREE.InstancedBufferAttribute(t, 4));
    m.userData.full = list.length; return add(m, mirror);
  }
  const tint = (warm = 0) => { const l = .75 + rnd() * .55, k = rnd() * .35 + warm; return [l * (1 + k * .7), l * (1 + k * .15), l * (1 - k * .25)]; };

  // fern: arching fronds made of folded leaflets (segment counts are lean: the whole frame has a triangle budget)
  const fern = builder();
  for (let f = 0; f < 8; f++) {
    const an = f / 8 * TAU + rnd() * .4, len = .85 + rnd() * .35, lift = .75 + rnd() * .5, ca = Math.cos(an), sa = Math.sin(an);
    const at = (u) => [len * (u * .95), lift * (u * 1.25 - u * u * 1.15) + .08, 0];
    const rot = (o, x, y, z) => { o[0] = x * ca - z * sa; o[1] = y; o[2] = x * sa + z * ca; };
    sheet(fern, 4, 1, (u, v, o) => { const q = at(u); rot(o, q[0], q[1], v * .016 * (1.2 - u)); setCol(o, BARK, MID, u, .1, u * u); });
    for (let k = 1; k <= 9; k++) for (const s of [-1, 1]) {
      const u0 = k / 9.6, q = at(u0), w = .29 * Math.sin(Math.PI * Math.pow(u0, .62)) + .03;
      sheet(fern, 1, 1, (u, v, o) => {
        const wd = (u === 0 ? 1 : .1) * .063;
        rot(o, q[0] + v * wd + u * w * .42, q[1] - u * u * w * .4 + u * .02, s * u * w); setCol(o, MID, LIME, u0 * .6 + u * .3, .9, u0 * u0 + u * .06);
      });
    }
  }
  // broad leaves (hosta / calathea like) on stalks
  const broad = builder();
  for (let f = 0; f < 8; f++) {
    const an = f / 8 * TAU + rnd() * .5, h = .45 + rnd() * .6, reach = .22 + rnd() * .3, L = .55 + rnd() * .22, ca = Math.cos(an), sa = Math.sin(an), plum = f % 3 === 0;
    const rot = (o, x, y, z) => { o[0] = x * ca - z * sa; o[1] = y; o[2] = x * sa + z * ca; };
    sheet(broad, 2, 1, (u, v, o) => { rot(o, reach * u * u, h * u, v * .02); setCol(o, BARK, plum ? PLUM : MID, u, 0, u * u * .7); });
    sheet(broad, 5, 2, (u, v, o) => {
      const w = Math.pow(Math.sin(Math.PI * Math.pow(u, .62)), .8) * .235 * (1 - u * .15) + .002;
      const x = reach + L * (u * .92 - .06 * (1 - u) * Math.abs(v)), y = h + L * (.38 * u - .62 * u * u) + v * v * .07 + Math.sin(u * 15 + v * 2) * .008;
      rot(o, x, y, v * w); setCol(o, plum ? PLUM : TEAL, plum ? MID : LIME, .15 + .5 * v * v + u * .2, .8, .7 + u * .4);
    });
  }
  // iris blades with small dim lantern buds
  const blade = builder();
  for (let f = 0; f < 14; f++) {
    const an = rnd() * TAU, h = .8 + rnd() * .75, r = .1 + rnd() * .4, ca = Math.cos(an), sa = Math.sin(an);
    sheet(blade, 4, 1, (u, v, o) => {
      const x = .05 + r * u * u * 1.1, y = h * (u - .22 * u * u * r * 2), w = .037 * (1 - Math.pow(u, 2.2)) + .001;
      o[0] = x * ca - v * w * sa; o[1] = y; o[2] = x * sa + v * w * ca; setCol(o, DEEP, LIME, u * .8, .85, u * u);
    });
  }
  // ivy leaf, five lobes, lies in xz, grows along +z
  const ivy = builder();
  { const lob = [[.36, -.06], [.5, .46], [0, 1]], along = [0, .42, 1];
    sheet(ivy, 2, 2, (u, v, o) => { const n = Math.round(u * 2), k = lob[n]; u = along[n]; o[0] = v * k[0]; o[1] = Math.abs(v) * .1 - u * u * .18; o[2] = v ? k[1] : u; setCol(o, DEEP, MID, .35 + .4 * u, .85, .25); }); }

  // ---------------------------------------------------------------- planting plan (beds: |x| 5.5..7.5 along the whole yard, far z -7..-8.6)
  const BED_Z1 = YARD.z1 - .3, SIDE = BED_Z1 + 7; // side plants from z -7 to here
  const spots = (n, front, back, fn) => { // stratified round the U of beds; d 0 = by the balustrade, 1 = at the back
    const Ls = SIDE, Lf = 15, tot = Ls * 2 + Lf, r = [];
    for (let i = 0; i < n; i++) {
      const s = (i + .15 + rnd() * .7) / n * tot, d = mix(front, back, rnd()); let x, z;
      if (s < Ls) { x = -5.62 - d * 1.75; z = BED_Z1 - s; } else if (s < Ls + Lf) { x = -7.5 + (s - Ls); z = -7.15 - d * 1.35; } else { x = 5.62 + d * 1.75; z = -7 + (s - Ls - Lf); }
      r.push(fn(x, z, d));
    }
    for (let i = n - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)), t = r[i]; r[i] = r[j]; r[j] = t; } // shuffled so a tier can cut evenly
    return r;
  };
  const ground = (x, z) => .16 + .2 * noise2(x * 1.3, z * 1.3, 5);
  const plant = (s0, s1, lean) => (x, z, d) => ({ bed: true, x, y: ground(x, z), z, s: mix(s0, s1, rnd()) * (1 + d * .25), ry: rnd() * TAU, rx: (rnd() - .5) * lean, t: tint() });
  const ferns = instanced(build(fern), spots(50, 0, .9, plant(1, 1.5, .2)));
  const broads = instanced(build(broad), spots(50, 0, 1, plant(1.3, 1.85, .15)));
  const blades = instanced(build(blade), spots(60, .2, 1, plant(1, 1.5, .15)));

  // moss mounds and soil
  const moss = builder();
  const strip = (nu, x0, x1, z0, z1) => sheet(moss, nu, 4, (u, v, o) => {
    const x = nu > 0 && x1 - x0 > z1 - z0 ? mix(x0, x1, u) : mix(x0, x1, v * .5 + .5), z = x1 - x0 > z1 - z0 ? mix(z0, z1, v * .5 + .5) : mix(z0, z1, u);
    const n = noise2(x * 2.6, z * 2.6, 9); o[0] = x; o[2] = z; o[1] = (1 - Math.pow(Math.abs(v), 6)) * (ground(x, z) + n * .1) + .01;
    setCol(o, BARK, MID, smooth(.3, .75, n) * .8, 0, 0);
  });
  strip(64, -7.55, -5.45, -8.6, YARD.z1 - .1); strip(64, 5.45, 7.55, -8.6, YARD.z1 - .1); strip(36, -5.5, 5.5, -8.65, -6.95);
  instanced(build(moss), [{ x: 0, y: 0, z: 0, s: 1, t: [1, 1, 1] }]);

  // ---------------------------------------------------------------- ivy: stems (merged) + leaves (instanced)
  const stems = builder(), ivyList = [], ivyTop = [], tan = new THREE.Vector3(), up = new THREE.Vector3(), side = new THREE.Vector3(), BM = new THREE.Matrix4();
  let stemSplit = 0;
  function strand(n, pt, leafGap, size, list, face, sway) { // pt(u)->[x,y,z]; face = direction the leaves turn to
    const r = .012 + size * .045;
    sheet(stems, Math.ceil(n * .75), 3, (u, v, o) => { const q = pt(u), a = v * Math.PI; o[0] = q[0] + Math.cos(a) * r * (1.1 - u); o[1] = q[1] + (Math.abs(face[1]) > .5 ? Math.sin(a) * r : 0); o[2] = q[2] + Math.sin(a) * r * (1.1 - u); setCol(o, BARK, DEEP, u, 0, sway * u); });
    let len = 0, a = pt(0); for (let i = 1; i <= 20; i++) { const b = pt(i / 20); len += Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); a = b; }
    const c = Math.max(2, Math.floor(len / leafGap));
    for (let i = 0; i < c; i++) {
      const u = (i + rnd()) / c, q = pt(u), sg = i % 2 ? 1 : -1;
      up.set(face[0] + (rnd() - .5) * .9, face[1] + .35 + (rnd() - .5) * .6, face[2] + (rnd() - .5) * .9).normalize();
      tan.set((rnd() - .5) + sg * (Math.abs(face[2]) + Math.abs(face[1])) * .8, -.75, (rnd() - .5) + sg * Math.abs(face[0]) * .8).normalize();
      side.crossVectors(up, tan).normalize(); tan.crossVectors(side, up);
      const e = { x: q[0] + up.x * .03, y: q[1] + up.y * .03, z: q[2] + up.z * .03, s: size * (.7 + rnd() * .7) * (1.15 - u * .5), t: tint(.1), q: new THREE.Quaternion().setFromRotationMatrix(BM.makeBasis(side, up, tan)) };
      list.push(e);
    }
  }
  // climbers on the far wall piers
  for (const [x, h] of [[-3.75, 8.4], [3.75, 7.2], [-6.3, 6.4], [6.3, 8], [-9.1, 7.5], [9.1, 6]]) for (let k = 0; k < 2; k++) {
    const ph = rnd() * 9, hh = h * (k ? .62 : 1);
    strand(16, (u) => [x + Math.sin(u * 7 + ph) * .2 + (k ? .22 : -.12), hh * u + .2, -10.12 + Math.sin(u * 11 + ph) * .04], .15, .34, ivyList, [0, 0, 1], .05);
  }
  // corners of the balustrade: a coil round the post, then garlands on the rail
  for (const sx of [-1, 1]) {
    for (let k = 0; k < 2; k++) strand(18, (u) => { const a = u * 9 + k * Math.PI; return [sx * 5.13 + Math.cos(a) * .17, u * 1.72, -6.63 + Math.sin(a) * .17]; }, .11, .17, ivyList, [0, .6, .5], 0);
    strand(14, (u) => [sx * (5.12 - u * 2.1), 1.74 - Math.sin(u * 9) * .05 - u * .05, -6.68 - Math.sin(u * 14) * .06], .09, .19, ivyList, [0, .9, -.1], 0);
    for (const [z, l] of [[-6.6, 2.4], [-1.9, 1.7], [3.1, 2.2], [7.9, 1.8], [12.3, 2.5]]) strand(12, (u) => [sx * (5.18 + Math.sin(u * 13) * .05), 1.74 - Math.abs(Math.sin(u * 8)) * .09, z + u * l], .1, .18, ivyList, [sx * .15, .9, 0], 0);
  }
  strand(12, (u) => [-1.1 + u * 2, 1.74 - Math.abs(Math.sin(u * 7)) * .08, -6.7], .1, .17, ivyList, [0, .9, -.1], 0);
  // curtains against the side glass
  for (const sx of [-1, 1]) for (let i = 0; i < 13; i++) {
    const z = -9 + i * 1.95 + rnd() * .8, x = sx * (9.5 + rnd() * .6), top = 8.7, l = 1.4 + rnd() * 3.4, ph = rnd() * 6;
    strand(8, (u) => [x + Math.sin(u * 4 + ph) * .1, top - l * u, z + Math.sin(u * 5 + ph) * .14], .17, .27, ivyList, [-sx, 0, .1], .9);
  }
  stemSplit = stems.i.length;
  // from the roof ribs, only seen from low cameras (hidden when the camera is above the eaves)
  for (const sx of [-1, 1]) for (let i = 0; i < 13; i++) {
    const x = sx * (5.3 + rnd() * 2.8), z = -8.8 + i * 1.8 + rnd(), top = ROOM.eaves + (ROOM.ridge - ROOM.eaves) * (1 - Math.abs(x) / 10.5) - .15, l = 1.5 + rnd() * 2.6, ph = rnd() * 6;
    strand(8, (u) => [x + Math.sin(u * 4 + ph) * .13, top - l * u, z + Math.cos(u * 5 + ph) * .13], .19, .28, ivyTop, [0, 0, 1], 1.1);
  }
  const stemMesh = instanced(build(stems), [{ x: 0, y: 0, z: 0, s: 1, t: [1, 1, 1] }]);
  const nWall = ivyList.length, ivyMesh = instanced(build(ivy), ivyList.concat(ivyTop));

  // ---------------------------------------------------------------- watchers: 18 moonbells, one draw
  const N = 18, wat = [];
  const kinds = { stem: 0, leaf: 1, rigid: 2, petal: 3, eye: 4, pistil: 5 };
  const wg = { p: [], k: [], i: [] };
  const grid = (kind, nu, nv, fn) => {
    const o = wg.p.length / 3;
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const q = fn(i / nu, j / nv); wg.p.push(q[0], q[1], q[2]); wg.k.push(kinds[kind], q[3] || 0); }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = o + i * (nv + 1) + j; wg.i.push(a, a + nv + 1, a + 1, a + 1, a + nv + 1, a + nv + 2); }
  };
  grid('stem', 8, 4, (u, v) => [u, v * TAU, 0]);
  for (let k = 0; k < 4; k++) grid('leaf', 4, 2, (u, v) => [u, v * 2 - 1, 0, k]);
  grid('rigid', 3, 8, (u, v) => { const r = .29 * Math.sin(Math.PI * (.04 + u * .6)), a = v * TAU; return [Math.cos(a) * r, Math.sin(a) * r, -.5 + u * .55, 0]; });
  for (let k = 0; k < 6; k++) { const a = (k + .5) / 6 * TAU, ca = Math.cos(a), sa = Math.sin(a);
    grid('rigid', 2, 2, (u, v) => { const r = .24 + u * .3, w = (v * 2 - 1) * .13 * (1 - u * u) * 1.1, z = -.12 - .16 * u + .25 * u * u; return [ca * r - sa * w, sa * r + ca * w, z, 1]; }); }
  for (let k = 0; k < 7; k++) grid('petal', 6, 4, (u, v) => [u, v * 2 - 1, 0, k / 7 * TAU]);
  grid('eye', 2, 12, (u, v) => { const a = v * TAU, r = u * .3; return [Math.cos(a) * r, Math.sin(a) * r, .1 + .07 * (1 - u * u), 0]; });
  for (let k = 0; k < 4; k++) grid('pistil', 5, 3, (u, v) => [u, v * TAU, 0, k]);
  const wgeo = new THREE.InstancedBufferGeometry(); wgeo.instanceCount = N;
  wgeo.setAttribute('position', new THREE.Float32BufferAttribute(wg.p, 3)); wgeo.setAttribute('aK', new THREE.Float32BufferAttribute(wg.k, 2)); wgeo.setIndex(wg.i);
  const dyn = (n, c) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * c), c); a.setUsage(THREE.DynamicDrawUsage); return a; };
  const iBase = dyn(N, 4), iTip = dyn(N, 4), iDir = dyn(N, 4);
  wgeo.setAttribute('iBase', iBase); wgeo.setAttribute('iTip', iTip); wgeo.setAttribute('iDir', iDir); // w: size, open, glow
  const wmat = mat('plants-watchers', `
    attribute vec2 aK; attribute vec4 iBase,iTip,iDir;
    varying vec3 vN,vP; varying vec4 vI; varying float vKind,vGlow,vHue,vAo;
    vec3 petal(float u,float v,float a,float o){
      float rc=.27*sin(3.1416*(.32+.66*u))+.03, zc=.05+1.02*u;
      float ro=.2+.78*u-.05*u*u, zo=.05+.62*sin(u*1.75)-.42*u*u*u*o;
      float r=mix(rc,ro,o), z=mix(zc,zo,o);
      float w=(.5*sin(3.1416*pow(clamp(u*.93+.05,0.,1.),.72))+.05)*mix(.42,.86,min(o,1.));
      float an=a+v*w*mix(1.5,.62,o)*mix(1.,.8,u); r-=v*v*.05*o*u; z+=v*v*.10*u*o;
      return vec3(cos(an)*r,sin(an)*r,z);
    }
    vec3 bez(vec3 a,vec3 b,vec3 c,vec3 d,float t){ float s=1.-t; return a*s*s*s+b*3.*s*s*t+c*3.*s*t*t+d*t*t*t; }
    void main(){
      float S=iBase.w, o=iTip.w, k=aK.x; vec3 F=iDir.xyz, R=normalize(cross(vec3(0.,1.,0.),F)), Up=cross(F,R);
      vec3 B=iBase.xyz, T=iTip.xyz, w, n, lp=vec3(0.); float seed=fract(B.x*7.31+B.z*3.17);
      if(k<.5){
        float H=T.y-B.y; vec3 b1=B+vec3(0.,H*.62,0.), b2=T-F*.55*S-vec3(0.,.05,0.), e=T-F*.42*S; float t=position.x;
        vec3 c=bez(B,b1,b2,e,t), g=normalize(bez(B,b1,b2,e,t+.02)-c), x=normalize(cross(g,vec3(.3,.1,1.))), y=cross(g,x);
        n=x*cos(position.y)+y*sin(position.y); w=c+n*mix(.05,.03,t)*S*1.3; lp.x=t;
      } else if(k<1.5){
        float a=aK.y*1.57+seed*6., u=position.x, v=position.y; vec3 d=vec3(cos(a),0.,sin(a)), sd=vec3(-d.z,0.,d.x);
        float wd=.17*sin(3.1416*pow(u,.7))+.004;
        w=B+d*(u*.85)+vec3(0.,.25+u*1.05-u*u*.85+v*v*.06,0.)+sd*v*wd; n=normalize(vec3(0.,1.,0.)-d*(.5-u)+sd*v*.4);
        w+=vgBend(w,u*u,seed*6.); lp=vec3(u,v,0.);
      } else {
        vec3 q=position, m;
        if(k<2.5){ m=normalize(vec3(q.xy,-.1)); lp=vec3(aK.y,q.z,0.); }
        else if(k<3.5){ float u=q.x,v=q.y; q=petal(u,v,aK.y,o); m=normalize(cross(petal(u+.02,v,aK.y,o)-q,petal(u,v+.02,aK.y,o)-q)); lp=vec3(u,v,0.); }
        else if(k<4.5){ m=normalize(vec3(q.xy*.8,1.)); lp=vec3(q.xy/.3,0.); }
        else { float u=q.x,a=q.y,j=aK.y; float len=j<.5?.98:.6; float ex=mix(.75,1.,o);
          vec2 off=j<.5?vec2(0.,.06)*u*u:vec2(cos(j*2.1),sin(j*2.1))*(.08+.26*u*u*o); m=vec3(cos(a),sin(a),0.);
          float r=(j<.5?.024:.014)+(j<.5?.062:.034)*smoothstep(.72,.86,u)*sqrt(max(0.,1.-pow(max(0.,(u-.86)/.14),2.))); if(u>.99)r=0.;
          q=vec3(off+m.xy*r,.12+len*u*ex); lp=vec3(u,j,0.); }
        q*=S; w=T+R*q.x+Up*q.y+F*q.z; n=R*m.x+Up*m.y+F*m.z;
      }
      vN=n; vP=w; vI=vec4(lp,o); vKind=k; vGlow=iDir.w; vHue=seed; vAo=smoothstep(0.,1.6,w.y)*.75+.25;
      gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
    }`, `
    varying vec3 vN,vP; varying vec4 vI; varying float vKind,vGlow,vHue,vAo;
    void main(){
      vec3 teal=vec3(.16,.88,.74), gold=vec3(1.,.46,.10), N=normalize(vN), a=vec3(.05,.13,.07), e=vec3(0.); float thin=.3, gl=.2;
      if(vKind<.5){ a=mix(vec3(.03,.075,.05),vec3(.14,.10,.13),vI.x); e=teal*.05*vGlow*smoothstep(.75,1.,sin(vI.x*26.-vgTime*5.)); }
      else if(vKind<1.5){ a=mix(vec3(.025,.10,.08),vec3(.09,.20,.09),vI.y*vI.y); a*=1.+.6*(1.-smoothstep(.02,.1,abs(vI.y))); thin=.8; }
      else if(vKind<2.5){ a=mix(vec3(.12,.07,.14),vec3(.06,.17,.09),vI.x); }
      else if(vKind<3.5){
        float u=vI.x,v=abs(vI.y), vein=pow(.5+.5*cos(vI.y*16.+sin(u*9.)*.35),5.)*(1.-u*.8), mid=1.-smoothstep(.02,.10,v), fre=smoothstep(.55,1.,sin(vI.y*37.)*sin(u*31.+vHue*9.))*(1.-smoothstep(.2,.62,u));
        a=mix(vec3(.24,.06,.34),mix(vec3(.62,.50,.86),vec3(.88,.56,.66),vHue),smoothstep(.05,.62,u)); a*=1.-vein*.42; a=mix(a,vec3(.30,.05,.30),fre*.7); a*=1.-mid*.35; a*=.72+.28*v+.12*u; a=mix(a,vec3(.95,.72,.42),smoothstep(.86,1.,max(v,u))*.45);
        e=(teal*(exp(-u*4.2)*.8+vein*.12)+vec3(.16,.10,.25)*smoothstep(.1,.8,u)*(1.-v*.5)*(1.-vein*.6)*.6)*vGlow; thin=.7; gl=.12;
      } else if(vKind<4.5){
        float r=length(vI.xy), an=atan(vI.y,vI.x); float iris=smoothstep(.34,.42,r)*(1.-smoothstep(.86,1.,r));
        a=vec3(.02,.03,.04); float ray=.65+.35*sin(an*21.+sin(r*9.)*1.5);
        e=(mix(gold,teal,smoothstep(.42,.68,r))*iris*ray*1.25+gold*.35*exp(-r*r*30.))*vGlow; gl=1.2;
      } else { a=vec3(.5,.42,.3); e=mix(teal*.12,gold*(vI.y<.5?1.7:.9),smoothstep(.68,.8,vI.x))*vGlow; }
      vec3 c=vgShade(a,N,vP,thin,vAo,gl)+e;
      gl_FragColor=vec4(applyFog(c,vP,cameraPosition),1.);
    }`);
  const watchers = add(new THREE.Mesh(wgeo, wmat));
  const place = [];
  for (const x of [-5, -3, -1.05, 1.05, 3, 5]) place.push([x, -7.45, 0, 1]);
  for (let z = -4.9; z < 13; z += 3.5) for (const s of [-1, 1]) place.push([s * 6.2, z, -s, 0]);
  place.forEach(([x, z, nx, nz], i) => {
    const h = 2.15 + rnd() * .5 + (Math.abs(nz) ? (i % 2) * .35 : 0), S = .84 + rnd() * .12;
    x += (rnd() - .5) * .3; z += (rnd() - .5) * .25;
    wat.push({ x, z, y: .2, h, S, nx, nz, k: 75 + rnd() * 55, ph: rnd() * TAU, lag: rnd() * .07,
      dx: nx, dy: -.2, dz: nz, vx: 0, vy: 0, vz: 0, tx: 0, ty: 0, tz: 0, ux: 0, uy: 0, uz: 0, open: .35, vo: 0, glow: .5, shy: 0 });
    iBase.setXYZW(i, x, .2, z, S);
  });

  // ---------------------------------------------------------------- tendrils: curves live in a float texture, one row each
  const PTS = 48, PER = 3 + 9, STAND = 2, ROWS = 4 * (STAND + PER); // rows 0..7 stand vines, then the regrow vines
  const cdata = new Float32Array(PTS * ROWS * 4), ctex = new THREE.DataTexture(cdata, PTS, ROWS, THREE.RGBAFormat, THREE.FloatType);
  ctex.needsUpdate = true;
  const tU = { vgCurve: { value: ctex }, vgG: { value: 0 }, vgStand: { value: 1 }, vgLife: { value: 0 } };
  const CURVE = `uniform sampler2D vgCurve; uniform float vgG,vgStand,vgLife;
    vec3 cv(float t,float row){ float x=clamp(t,0.,1.)*${(PTS - 1).toFixed(1)}; int i=int(min(floor(x),${(PTS - 2).toFixed(1)})); return mix(texelFetch(vgCurve,ivec2(i,int(row)),0).xyz,texelFetch(vgCurve,ivec2(i+1,int(row)),0).xyz,x-float(i)); }
    float grown(vec4 q){ return q.z<.5?vgStand:clamp((vgG-q.y)/q.w,0.,1.); }`;
  const rowAttr = new Float32Array(ROWS * 4); // row, delay, kind (0 stand, 1 runner, 2 rosette), duration
  for (let r = 0; r < ROWS; r++) {
    const k = r < 8 ? 0 : (r - 8) % PER < 3 ? 1 : 2, j = r < 8 ? 0 : (r - 8) % PER;
    rowAttr.set([r, k === 0 ? 0 : k === 1 ? j * .05 : .36 + (j - 3) * .022, k, k === 1 ? .42 : .42], r * 4);
  }
  const TS = 34, tgeo = new THREE.InstancedBufferGeometry();
  { const p = [], ix = [], R = 3; for (let i = 0; i <= TS; i++) for (let j = 0; j < R; j++) p.push(i / TS, j / R * TAU, 0);
    for (let i = 0; i < TS; i++) for (let j = 0; j < R; j++) { const a = i * R + j, b = i * R + (j + 1) % R; ix.push(a, a + R, b, b, a + R, b + R); }
    tgeo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); tgeo.setIndex(ix); tgeo.setAttribute('iR', new THREE.InstancedBufferAttribute(rowAttr, 4)); }
  const tfs = `uniform float vgLife;
    varying vec3 vN,vP; varying vec4 vI; // t along, front 0..1, kind, leaf
    void main(){
      vec3 teal=vec3(.10,.95,.72), gold=vec3(1.,.55,.16);
      vec3 a=vI.w>.5?vec3(.10,.27,.10):vec3(.13,.21,.08); if(vI.z>.5) a*=1.5;
      vec3 c=vgShade(a,normalize(vN),vP,.7,.8,.3);
      if(vI.z>.5){ float run=pow(.5+.5*sin(vI.x*26.-vgTime*11.),4.), tip=smoothstep(.80,1.,vI.y);
        c+=(teal*(.12+run*.95)*(vI.w>.5?.22:1.)+gold*tip*2.6)*vgLife; }
      gl_FragColor=vec4(applyFog(c,vP,cameraPosition),1.);
    }`;
  const tubeMat = mat('plants-tendril', `${CURVE}
    attribute vec4 iR; varying vec3 vN,vP; varying vec4 vI;
    void main(){
      float g=grown(iR), t=position.x*g; vec3 c=cv(t,iR.x), d=cv(t+.015,iR.x)-cv(t-.015,iR.x); d=length(d)<1e-5?vec3(0.,1.,0.):normalize(d);
      vec3 x=normalize(cross(d,abs(d.y)>.9?vec3(1.,0.,0.):vec3(0.,1.,0.))), y=cross(d,x);
      float r=(iR.z<.5?.02:iR.z<1.5?.038:.028)*(1.-.75*position.x*position.x)*step(.002,g);
      if(iR.z>.5) r*=.35+.65*vgLife; if(position.x>.999) r=0.;
      vN=x*cos(position.y)+y*sin(position.y); vP=c+vN*r; vI=vec4(t,position.x,iR.z,0.);
      gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);
    }`, tfs, {}, tU);
  const leafMatT = mat('plants-tendril-leaf', `${CURVE}
    attribute vec4 iR; attribute vec4 iL; varying vec3 vN,vP; varying vec4 vI; // iL: t, side angle, size, phase
    void main(){
      float g=grown(iR), s=smoothstep(iL.x,iL.x+.14,g+.001)*iL.z; if(g<=iL.x) s=0.;
      vec3 c=cv(iL.x,iR.x), d=normalize(cv(iL.x+.02,iR.x)-cv(iL.x-.02,iR.x)+vec3(1e-5)); vec3 h=normalize(cross(d,vec3(.02,1.,.01)));
      if(iR.z<.5||abs(d.y)>.8) h=vec3(cos(iL.w),0.,sin(iL.w));
      vec3 o=normalize(h*sign(iL.y)+d*.55+vec3(0.,.22+.12*sin(vgTime*3.+iL.w),0.)), sd=normalize(cross(vec3(0.,1.,0.),o)), n=cross(o,sd);
      vP=c+(sd*position.x+n*position.y+o*position.z)*s; vN=n; vI=vec4(iL.x,0.,iR.z,1.);
      gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);
    }`, tfs, {}, tU);
  const tubes = add(new THREE.Mesh(tgeo, tubeMat));
  const LS = 6, LV = 9, lgeo = new THREE.InstancedBufferGeometry(), nl = 8 * LS + (ROWS - 8) * LV;
  { const sprig = builder(); sheet(sprig, 4, 2, (u, v, o) => { o[0] = v * .33 * Math.sin(Math.PI * Math.pow(u, .7)); o[1] = Math.abs(v) * .07 - u * u * .22; o[2] = u; setCol(o, DEEP, MID, .35 + .4 * u, .85, .25); });   // slim pointed leaf
    const src = build(sprig); lgeo.setAttribute('position', src.getAttribute('position')); lgeo.setIndex(src.getIndex());
    const a = new Float32Array(nl * 4), b = new Float32Array(nl * 4); let q = 0;
    for (let r = 0; r < ROWS; r++) for (let i = 0, n = r < 8 ? LS : LV; i < n; i++, q++) {
      a.set(rowAttr.subarray(r * 4, r * 4 + 4), q * 4);
      b.set([(i + .5 + rnd() * .4) / n * .93, i % 2 ? 1 : -1, r < 8 ? .11 + rnd() * .05 : (rowAttr[r * 4 + 2] === 1 ? .25 : .19) * (.8 + rnd() * .5), rnd() * TAU], q * 4);
    }
    lgeo.setAttribute('iR', new THREE.InstancedBufferAttribute(a, 4)); lgeo.setAttribute('iL', new THREE.InstancedBufferAttribute(b, 4)); }
  const tleaves = add(new THREE.Mesh(lgeo, leafMatT));

  function layCurves() {
    const st = ctx.stage; if (!st) return; const r2 = mulberry32((st.seed | 0) ^ 0x7e2d), R = st.R || .93, ct = Math.cos(DISC_TILT), sT = Math.sin(DISC_TILT);
    const put = (row, i, x, y, z) => { const o = (row * PTS + i) * 4; cdata[o] = x; cdata[o + 1] = y; cdata[o + 2] = z; };
    // a sliding disc would leave its stand vine behind in the air: that one is laid under the floor
    for (let d = 0; d < 4; d++) {
      const D = st.discs[d] || st.discs[0]; if (!D) continue;
      const dr = D.r ?? R, sunk = D.moving ? -20 : 0;
      for (let k = 0; k < STAND; k++) { const a0 = r2() * TAU, tr = 2.3 + r2(); // vine that stays, coiled round the stand
        for (let i = 0; i < PTS; i++) { const u = i / (PTS - 1), a = a0 + k * Math.PI + u * tr * TAU, r = .085 + .035 * Math.sin(u * 5 + a0) + .05 * (1 - u) * (1 - u); put(d * 2 + k, i, D.x + Math.cos(a) * r, sunk + .03 + u * (AH - .22), D.z + Math.sin(a) * r); } }
      const base = 8 + d * PER, sx = D.x < 0 ? -1 : 1;
      for (let k = 0; k < 3; k++) { // runners race over the floor from the beds, then climb the stand
        let x0, z0; if (k === 0) { x0 = sx * (YARD.x1 - .05); z0 = D.z + (r2() - .5) * 3; } else if (k === 1) { x0 = D.x + (r2() - .5) * 3.4; z0 = YARD.z0 + .1; } else { x0 = sx * (YARD.x1 - .05); z0 = D.z + (r2() < .5 ? -1 : 1) * (2 + r2() * 1.5); }
        x0 = clamp(x0, YARD.x0 + .05, YARD.x1 - .05); z0 = clamp(z0, YARD.z0 + .1, YARD.z1 - .3);
        const dx = D.x - x0, dz = D.z - z0, l = Math.hypot(dx, dz) || 1, px = -dz / l, pz = dx / l, am = Math.min(.55, l * .13), ph = r2() * TAU, a1 = Math.atan2(-dz, -dx), sg = k % 2 ? 1 : -1;
        for (let i = 0; i < PTS; i++) { const u = i / (PTS - 1);
          if (u < .66) { const s = u / .66, e = 1 - .12 / l * s, w = Math.sin(s * 8.5 + ph) * am * Math.sin(Math.PI * Math.pow(s, .8)); put(base + k, i, x0 + dx * s * e + px * w, .06 + .03 * Math.sin(s * 20 + ph), z0 + dz * s * e + pz * w); }
          else { const s = (u - .66) / .34, a = a1 + sg * s * 2.1 * TAU, r = .12 + .1 * s * s; put(base + k, i, D.x + Math.cos(a) * r, .06 + s * (AH - .2), D.z + Math.sin(a) * r); } }
      }
      const spin = r2() < .5 ? -1 : 1, a0 = r2() * TAU; // rosette: under the disc to the rim, over it, curling to the heart
      for (let k = 0; k < 9; k++) { const a1 = a0 + k / 9 * TAU, inner = k % 3 === 0 ? .16 : k % 3 === 1 ? .36 : .52;
        for (let i = 0; i < PTS; i++) { const u = i / (PTS - 1); let r, a, h;
          if (u < .3) { const s = u / .3; r = mix(.06, 1.06, Math.pow(s, .8)); a = a1 + spin * s * .25; h = -.2 + .12 * s; }
          else if (u < .42) { const s = (u - .3) / .12; r = 1.06 + Math.sin(s * Math.PI) * .07; a = a1 + spin * (.25 + s * .12); h = -.08 + .17 * s; }
          else { const s = (u - .42) / .58; r = mix(1.06, inner, s * (1.25 - .25 * s)); a = a1 + spin * (.37 + s * s * 1.7); h = .09 + .05 * Math.sin(s * Math.PI); }
          const X = Math.cos(a) * r * dr, Y = Math.sin(a) * r * dr; put(base + 3 + k, i, D.x + X, AH + Y * sT + h * ct, D.z - Y * ct + h * sT); }
      }
    }
    ctex.needsUpdate = true;
  }

  // ---------------------------------------------------------------- moths: one draw, wings + soft halo
  const NM = 24, mgeo = new THREE.InstancedBufferGeometry(), iM = dyn(NM, 4), iMd = dyn(NM, 4), moths = [];
  { const p = [], k = [], ix = []; const quad = (kind, x0, x1, y0, y1) => { const o = p.length / 3; p.push(x0, y0, 0, x1, y0, 0, x1, y1, 0, x0, y1, 0); for (let i = 0; i < 4; i++) k.push(kind); ix.push(o, o + 1, o + 2, o, o + 2, o + 3); };
    quad(2, -1, 1, -1, 1); quad(0, 0, 1, -1, 1); quad(1, 0, 1, -1, 1);
    mgeo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); mgeo.setAttribute('aK', new THREE.Float32BufferAttribute(k, 1)); mgeo.setIndex(ix); mgeo.setAttribute('iM', iM); mgeo.setAttribute('iD', iMd); mgeo.instanceCount = NM; }
  const mothMat = mat('plants-moths', `
    attribute float aK; attribute vec4 iM,iD; varying vec2 vQ; varying float vK,vH; varying vec3 vP;
    void main(){ // iM pos,size  iD heading xyz, seed
      vec3 f=normalize(iD.xyz+vec3(1e-4)), r=normalize(cross(vec3(0.,1.,0.),f)), u=cross(f,r); vec3 p; vQ=position.xy; vK=aK; vH=iD.w;
      if(aK>1.5){ vec3 X=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]), Y=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]); p=iM.xyz+(X*position.x+Y*position.y)*iM.w*1.9; }
      else { float s=aK<.5?1.:-1., a=.25+1.0*sin(vgTime*(17.+iD.w*7.)+iD.w*40.); p=iM.xyz+((r*s*cos(a)+u*sin(a))*position.x+(f+u*.3)*position.y*.85)*iM.w; }
      vP=p; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }`, `
    varying vec2 vQ; varying float vK,vH; varying vec3 vP;
    void main(){
      vec3 warm=mix(vec3(1.,.62,.26),vec3(.45,1.,.82),step(.68,vH));
      if(vK>1.5){ float d=max(0.,1.-length(vQ)); gl_FragColor=vec4(warm*d*d*d*.4,0.); return; }
      vec2 q=vQ; float fore=1.-smoothstep(.86,1.,length((q-vec2(.46,.34))*mat2(.86,.5,-.5,.86)/vec2(.56,.36)));
      float hind=1.-smoothstep(.84,1.,length((q-vec2(.33,-.36))/vec2(.36,.44))); float a=max(fore,hind); if(a<.03) discard;
      float eye=1.-smoothstep(.05,.1,abs(length(q-vec2(.55,.36))-.14)), edge=smoothstep(.45,1.,q.x);
      vec3 c=mix(vec3(.85,.72,.5),vec3(.5,.26,.2),max(edge*.6,eye*.7))*warm*1.0+warm*exp(-q.x*5.)*.5;
      gl_FragColor=vec4(applyFog(c,vP,cameraPosition)*a,a);
    }`, { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation });
  const mothMesh = add(new THREE.Mesh(mgeo, mothMat)); mothMesh.renderOrder = 6;
  for (let i = 0; i < NM; i++) { // homes: loose groups above the beds and aisles, three belong to the bow
    const s = i % 2 ? 1 : -1, far = i % 4 === 0, m = { bow: i < 3, hx: far ? (rnd() * 2 - 1) * 7 : s * (5.9 + rnd() * 2.6), hy: 2.1 + rnd() * 1.9, hz: far ? -8.2 + rnd() * .7 : -6 + rnd() * (YARD.z1 + 5), r: .5 + rnd() * .8, sp: .5 + rnd() * .7, ph: rnd() * TAU, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, sz: .13 + rnd() * .06, sd: rnd(), fr: 0 };
    if (m.bow) { m.hx = BOW.x; m.hy = AH + .45; m.hz = BOW.z; m.r = .85; m.sp = 1.1; m.ph = i / 3 * TAU; m.sz = .11; }
    m.x = m.hx; m.y = m.hy; m.z = m.hz; moths.push(m);
  }

  // ---------------------------------------------------------------- dandelion seeds, all on the GPU
  const NS = 70, sgeo = new THREE.InstancedBufferGeometry(); sgeo.instanceCount = NS;
  sgeo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); sgeo.setIndex([0, 1, 2, 0, 2, 3]);
  { const a = new Float32Array(NS * 4); for (let i = 0; i < NS * 4; i++) a[i] = rnd(); sgeo.setAttribute('iS', new THREE.InstancedBufferAttribute(a, 4)); }
  const seedMat = mat('plants-seeds', `
    attribute vec4 iS; varying vec2 vQ; varying vec3 vP; varying float vA;
    void main(){
      float t=vgTime*(.02+.02*iS.w)+iS.y; float y=fract(t); vec3 p=vec3(mix(-9.,9.,iS.x),.6+y*4.6,mix(-9.,${(YARD.z1 - 3).toFixed(1)},iS.z));
      p.x+=sin(vgTime*.35+iS.w*20.)*.9; p.z+=cos(vgTime*.28+iS.x*20.)*.7+y*1.5;
      vec3 h=p-vgHit.xyz; float l=length(h)+.01; p+=h/l*2.4*exp(-l*.45)*smoothstep(0.,.35,vgHit.w)*exp(-vgHit.w*.7);
      vA=smoothstep(0.,.12,y)*smoothstep(1.,.85,y); float a=sin(vgTime*.8+iS.w*30.)*.5, c=cos(a), s=sin(a); vQ=position.xy; vec2 q=mat2(c,s,-s,c)*position.xy*.075;
      p+=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0])*q.x+vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1])*q.y;
      vP=p; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }`, `
    varying vec2 vQ; varying vec3 vP; varying float vA;
    void main(){
      vec2 q=vQ-vec2(0.,.25); float r=length(q), an=atan(q.x,q.y);
      float hair=pow(.5+.5*cos(an*13.),5.)*smoothstep(.72,.5,r)*smoothstep(-.35,.05,q.y+.12)+smoothstep(.07,.0,abs(r-.62))*.35*step(0.,q.y);
      float stalk=smoothstep(.06,.02,abs(vQ.x))*step(-.85,vQ.y)*step(vQ.y,.25), nut=smoothstep(.13,.07,length(vQ-vec2(0.,-.82)));
      float a=clamp(hair*.7+stalk*.6+nut,0.,1.)*vA*.7; if(a<.02) discard;
      vec3 V=normalize(vP-cameraPosition); vec3 c=vec3(.16,.14,.22)+vgSunCol*sunAt(vP)*(.05+.16*pow(max(dot(V,vgSun),0.),3.));
      gl_FragColor=vec4(c*a,a);
    }`, { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation });
  const seeds = add(new THREE.Mesh(sgeo, seedMat)); seeds.renderOrder = 6;

  // ---------------------------------------------------------------- behaviour
  let reg = -1, regT = 2.2, back = false, standT = 1, win = 0, fly = 0, glowDone = true, tierK = 1;
  const F = own.vgFocus.value, gp = new THREE.Vector3();
  function regrowOver() { if (reg >= 0 && !back) { back = true; reg = Math.max(reg, regT * .86); } }
  ctx.bus.on('stage', () => { layCurves(); reg = 0; back = false; glowDone = false; regT = Math.max(.4, ctx.tw('regrow') || 2.2); standT = 0; win = 0; });
  ctx.bus.on('ready', regrowOver);
  ctx.bus.on('end', (e) => { win = e && e.win ? 1 : .35; });
  ctx.bus.on('break', (e) => {
    const p = e?.pos; if (!p) return; const pw = e.last ? 1.5 : 1;
    for (const w of wat) { const dx = w.x - p.x, dz = w.z - p.z, l = Math.hypot(dx, dz) + .01, k = pw * 5.2 / (1 + l * .13); w.ux += dx / l * k; w.uz += dz / l * k; w.uy += k * .25; w.shy = .32; }
    for (const m of moths) { const dx = m.x - p.x, dy = m.y - p.y + .6, dz = m.z - p.z, l = Math.hypot(dx, dy, dz) + .1, k = pw * 9 / (1 + l * .22); m.vx += dx / l * k; m.vy += dy / l * k * .7 + 1.2; m.vz += dz / l * k; m.fr = 1.4; }
  });
  layCurves();

  function setTier(t) {
    tierK = t <= 0 ? .5 : t === 1 ? .75 : 1;
    ferns.count = Math.ceil(ferns.userData.full * tierK); broads.count = Math.ceil(broads.userData.full * tierK); blades.count = Math.ceil(blades.userData.full * tierK);
    mgeo.instanceCount = t <= 0 ? 12 : NM; sgeo.instanceCount = t <= 0 ? 24 : NS;
  }

  function update(dt) {
    dt = Math.min(dt, .05); const T = ctx.time, watch = ctx.tw('watch') ?? 1, st = ctx.state, UA = U.uArrow.value;
    const flying = !!ctx.flight || UA.w > .5, high = ctx.camera.position.y > 8.2;
    ivyMesh.count = high ? nWall : ivyMesh.userData.full; stemMesh.geometry.setDrawRange(0, high ? stemSplit : Infinity);
    own.vgWatch.value = watch;
    // what everybody looks at
    fly += ((flying ? 1 : 0) - fly) * Math.min(1, dt * (flying ? 14 : 2.2));
    if (flying) { F.x = UA.x; F.y = UA.y; F.z = UA.z; } F.w = fly;
    let gx = BOW.x, gy = AH, gz = BOW.z, open = .56, glow = .55, lean = .16;
    const aim = ctx.aim;
    if (flying) { gx = UA.x; gy = UA.y; gz = UA.z; open = .92; glow = 1.2; lean = .75; }
    else if (aim) { // while the player aims they look down the line, to where the arrow will first strike
      const s = aim.path?.segs?.[0], p = aim.pull || 0; if (s) { gx = s.x + s.dx * s.len * .8; gz = s.z + s.dz * s.len * .8; } open = .45 + .35 * p; glow = .6 + .4 * p; lean = .18 + .16 * p;
    }
    const regrowing = reg >= 0; if (regrowing) { open = .75; glow = 1; lean = .3; }
    const camP = ctx.camera.position, ended = st === 'end' || (win > 0 && !flying && !regrowing), menu = st === 'menu';
    if (ended) { open = win >= 1 ? 1.08 : .55; glow = win >= 1 ? 1.35 + .2 * Math.sin(T * 3) : .7; lean = .1; }
    for (let i = 0; i < N; i++) {
      const w = wat[i]; let ax = gx, ay = gy, az = gz;
      if (regrowing && ctx.stage) { const d = ctx.stage.discs[i % 4]; if (d) { ax = d.x; ay = AH; az = d.z; } }
      else if (ended) { ax = camP.x * .5; ay = camP.y * .5 + 3; az = camP.z; }
      else if (menu) { ax = w.nx * 6 + w.x + Math.sin(T * .31 + w.ph) * 5; ay = 1.6 + Math.sin(T * .23 + w.ph * 2); az = w.z + 5 + Math.cos(T * .27 + w.ph) * 4; }
      const hx = iTip.array[i * 4] || w.x, hy = iTip.array[i * 4 + 1] || w.h, hz = iTip.array[i * 4 + 2] || w.z;
      let tx = ax - hx, ty = ay - hy, tz = az - hz, l = Math.hypot(tx, ty, tz) || 1; tx /= l; ty /= l; tz /= l;
      if (w.nz) tx *= 1.35; else tz *= 1.35; // turn overplayed so it reads from the high camera
      const ww = Math.min(1, watch); tx = mix(w.nx, tx, ww) + Math.sin(T * .8 + w.ph) * .05; ty = mix(-.15, ty, ww) + Math.sin(T * 1.1 + w.ph * 3) * .04; tz = mix(w.nz, tz, ww) + Math.cos(T * .7 + w.ph) * .05;
      ty = Math.max(ty, flying ? -.05 : menu || ended ? -.3 : .66); if (!flying && !menu && !ended) tz += .3; // faces stay lifted enough to be seen from above
      // semi-implicit spring, stable at dt .05
      const k = flying ? w.k : w.k * .35, c = 2 * .62 * Math.sqrt(k), dn = 1 / (1 + dt * c + dt * dt * k);
      w.vx = (w.vx + dt * k * (tx - w.dx)) * dn; w.vy = (w.vy + dt * k * (ty - w.dy)) * dn; w.vz = (w.vz + dt * k * (tz - w.dz)) * dn;
      w.dx += w.vx * dt; w.dy += w.vy * dt; w.dz += w.vz * dt; l = Math.hypot(w.dx, w.dy, w.dz); if (l < .15) { w.dx += w.nx * .3; w.dz += w.nz * .3 + .01; l = Math.hypot(w.dx, w.dy, w.dz) || 1; } w.dx /= l; w.dy /= l; w.dz /= l;
      // neck: leans to the target, thrown back by a break
      const kt = 46, ct = 6.4, dm = 1 / (1 + dt * ct + dt * dt * kt), le = lean * watch;
      const bx = tx * le + Math.sin(T * .6 + w.ph) * .07, by = Math.sin(T * .9 + w.ph) * .035 - le * .12 + (ended && win >= 1 ? .25 : 0), bz = tz * le + Math.cos(T * .5 + w.ph) * .06;
      w.ux = (w.ux + dt * kt * (bx - w.tx)) * dm; w.uy = (w.uy + dt * kt * (by - w.ty)) * dm; w.uz = (w.uz + dt * kt * (bz - w.tz)) * dm;
      w.tx += w.ux * dt; w.ty += w.uy * dt; w.tz += w.uz * dt;
      let px = w.x + w.tx, pz = w.z + w.tz; if (w.nx) px = w.nx < 0 ? Math.max(px, 5.98) : Math.min(px, -5.98); else pz = Math.min(pz, -7.15); // never over the yard
      w.shy = Math.max(0, w.shy - dt); const wantO = w.shy > 0 ? .02 : open + .05 * Math.sin(T * .7 + w.ph), ko = 60, od = 1 / (1 + dt * 10 + dt * dt * ko);
      w.vo = (w.vo + dt * ko * (wantO - w.open)) * od; w.open = clamp(w.open + w.vo * dt, 0, 1.2); w.glow += (glow - w.glow) * Math.min(1, dt * 7);
      iTip.setXYZW(i, px, w.y + w.h + w.ty, pz, w.open); iDir.setXYZW(i, w.dx, w.dy, w.dz, w.glow);
    }
    iTip.needsUpdate = iDir.needsUpdate = true;

    // tendrils
    if (standT < 1) standT = Math.min(1, standT + dt / (regT * .9)); tU.vgStand.value = standT * standT * (3 - 2 * standT);
    if (reg >= 0) {
      reg += dt; const u = reg / regT;
      if (!glowDone && u > .32) { glowDone = true; if (ctx.stage) for (const d of ctx.stage.discs) ctx.glow?.(gp.set(d.x, AH + .5, d.z), ARCANE, 1.6, 2.6, regT * .8); }
      if (u < .86) { tU.vgG.value = Math.min(1, u / .56) * 1.02; tU.vgLife.value = 1; }
      else { back = true; const s = clamp((u - .86) / .34, 0, 1); tU.vgG.value = 1.02 * (1 - s * s * .96); tU.vgLife.value = 1 - s; if (s >= 1) { reg = -1; back = false; tU.vgLife.value = 0; tU.vgG.value = 0; } }
    }
    tgeo.instanceCount = reg >= 0 ? ROWS : 8; lgeo.instanceCount = reg >= 0 ? nl : 8 * LS;

    // moths
    for (let i = 0; i < NM; i++) {
      const m = moths[i], a = T * m.sp + m.ph; m.fr = Math.max(0, m.fr - dt);
      const r = m.r, wx = m.hx + Math.cos(a) * r + Math.sin(a * 2.7) * .2, wy = m.hy + Math.sin(a * 1.7) * .28 + Math.sin(a * 6.1) * .07, wz = m.hz + Math.sin(a) * r + Math.cos(a * 3.1) * .2;
      const k = m.fr > 0 ? 1.2 : 9, c = m.fr > 0 ? 1.7 : 4.6, dn = 1 / (1 + dt * c + dt * dt * k);
      m.vx = (m.vx + dt * k * (wx - m.x)) * dn; m.vy = (m.vy + dt * k * (wy - m.y)) * dn; m.vz = (m.vz + dt * k * (wz - m.z)) * dn;
      m.x = clamp(m.x + m.vx * dt, -10, 10); m.y = clamp(m.y + m.vy * dt, .3, 8); m.z = clamp(m.z + m.vz * dt, -10, YARD.z1 + .8);
      iM.setXYZW(i, m.x, m.y, m.z, m.bow && (ctx.view === 'third' || ctx.hold) ? 0 : m.sz); iMd.setXYZW(i, m.vx, m.vy * .4, m.vz, m.sd);
    }
    iM.needsUpdate = iMd.needsUpdate = true;
  }
  update(1 / 60);
  return { update, setTier, root, watchers: wat };
}

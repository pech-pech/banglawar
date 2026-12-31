// Three hooded faceless wraiths. 2 draw calls each (cloth, smoke+halo), one shared geometry.
// Shapes come from the locked mockup's cloak() tubes; all cloth motion is in the vertex shader.
import * as THREE from '../vendor/three.module.js';

const D = 16;                    // back plane (stage.D_BACK)
const UNIT = 3.35;               // model units in one Dementor height
const MID = 0.1;                 // model y of the body centre
const CHEST = -0.17;             // aim point on the chest, in heights from the centre
const NECK = 0.22;               // the board loop hangs from here, in heights above the centre
const T_RISE = 0.85, T_DIS = 0.95, T_FLEE = 0.6, T_LUNGE = 1.1;

// The body's outline, used by hitTest. x, y = offset from the body centre in Dementor heights;
// vx = sideways speed (hem trail).
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export function demShape(x, y, lean, vx) {
  const c = Math.cos(lean), s = Math.sin(lean), py = y * c - x * s, w = sstep(0.02, -0.5, py), px = x * c + y * s + vx * w * w * 0.19;
  const hood = 1 - Math.sqrt(px * px / 0.021025 + (py - 0.355) * (py - 0.355) / 0.024025);
  const half = 0.30 * Math.sqrt(Math.min(1, Math.max(0, (0.27 - py) / 0.17))) + 0.015 * w;
  return Math.max(hood * 0.14, Math.min(half - Math.abs(px), py + 0.47));   // > 0 inside
}

/* ---------- shared geometry ---------- */
function buildBody() {
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const pos = [], nor = [], uv = [], info = [], piv = [], idx = [];
  function add(g, part, side, px, py, tOf, angOf) {
    const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, base = pos.length / 3;
    for (let i = 0; i < p.count; i++) {
      pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(n.getX(i), n.getY(i), n.getZ(i)); uv.push(u.getX(i), u.getY(i));
      info.push(part, tOf(i), side, angOf(i)); piv.push(px, py);
    }
    for (const k of g.index.array) idx.push(base + k);
  }
  function tube(profile, cols, rows, ragged, zf, off, o) {
    const P = [], U = [], I = [], T = [], A = [];
    const rad = t => {
      for (let i = 1; i < profile.length; i++) {
        const a = profile[i - 1], b = profile[i];
        if (t <= b[0]) { const k = (t - a[0]) / (b[0] - a[0]); return [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; }
      }
      const l = profile[profile.length - 1]; return [l[1], l[2]];
    };
    const hem = [];
    for (let i = 0; i <= cols; i++) hem.push(i % 2 ? rnd() * ragged * 0.3 : ragged * (0.45 + rnd() * 0.75));
    hem[cols] = hem[0];
    const c = Math.cos(o.rot || 0), sn = Math.sin(o.rot || 0);
    for (let j = 0; j <= rows; j++) {
      const t = j / rows, [r, y] = rad(t);
      for (let i = 0; i <= cols; i++) {
        const a = i / cols * Math.PI * 2 + off;
        const fold = 1 + Math.sin(a * 9 + t * 3) * 0.11 * t + Math.sin(a * 4 - t * 5) * 0.08 * t;
        const low = Math.max(0, (t - 0.72) / 0.28);
        const x = Math.sin(a) * r * fold, yy = y - hem[i] * low * low;
        P.push(x * c - yy * sn + (o.x || 0), x * sn + yy * c + (o.y || 0), Math.cos(a) * r * fold * zf + (o.z || 0));
        U.push(i / cols, 1 - t); T.push(t); A.push(a);
      }
    }
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const a = j * (cols + 1) + i, b = a + cols + 1; I.push(a, b, a + 1, b, b + 1, a + 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    g.setIndex(I); g.computeVertexNormals();
    add(g, o.part, o.side || 0, o.x || 0, o.y || 0, i => T[i], i => A[i]);
  }
  const outer = [[0, .02, 1.78], [.07, .32, 1.66], [.16, .45, 1.38], [.23, .37, .98], [.3, .78, .7], [.4, .93, .34], [.65, .8, -.7], [1, .98, -1.5]];
  tube(outer, 40, 22, .55, .5, 0, { part: 0 });
  // loose over-veil, a little wider and longer
  tube(outer.map(p => [p[0], p[1] * (p[0] > .25 ? 1.13 : 1.03), p[2] - (p[0] > .6 ? .2 : 0)]), 36, 20, .72, .52, 1.9, { part: 1 });
  for (const side of [-1, 1]) {
    tube([[0, .08, 0], [.3, .23, -.25], [.7, .25, -.7], [1, .34, -1.2]], 16, 12, .6, .55, side, { part: 2, side, x: side * .72, y: .58, z: .14, rot: side * .56 });
    tube([[0, .05, 0], [.45, .17, -.55], [1, .13, -1.38]], 10, 9, .5, .4, side * 2, { part: 3, side, x: side * .48, y: -.92, z: .12, rot: side * .2 });
  }
  // dark face hollow with the warm lip of the hood
  const d = new THREE.CircleGeometry(1, 28);
  d.scale(.29, .39, 1);
  const dp = d.attributes.position;
  for (let i = 0; i < dp.count; i++) { const y = dp.getY(i); if (y < 0) dp.setX(i, dp.getX(i) * (1 + y * 1.1)); }   // narrow chin
  d.translate(0, 1.2, .46);
  add(d, 4, 0, 0, 1.2, () => 0, () => 0);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('aInfo', new THREE.Float32BufferAttribute(info, 4));
  g.setAttribute('aPivot', new THREE.Float32BufferAttribute(piv, 2));
  g.setIndex(idx);
  return g;
}

// quads: aSeed = (kind 0 halo | 1 wisp, phase, x, size)
function buildSmoke() {
  let s = 91; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const N = 15, pos = [], seed = [], idx = [];
  for (let q = 0; q < N; q++) {
    const v = q === 0 ? [0, 0, 0, 1] : [1, (q * 0.618) % 1, (rnd() - 0.5) * 1.5, 0.75 + rnd() * 0.5];
    for (const c of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { pos.push(c[0], c[1], 0); seed.push(...v); }
    const a = q * 4; idx.push(a, a + 1, a + 2, a, a + 2, a + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aSeed', new THREE.Float32BufferAttribute(seed, 4));
  g.setIndex(idx);
  return g;
}

const NOISE = `
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}`;

const BODY_VS = `
attribute vec4 aInfo; attribute vec2 aPivot;
uniform float uT,uSeed,uReach,uStretch,uAmp; uniform vec2 uVel;
varying vec2 vU; varying vec3 vN,vV,vP; varying vec2 vI;
vec2 turn(vec2 v,float a){float c=cos(a),s=sin(a);return vec2(v.x*c-v.y*s,v.x*s+v.y*c);}
void main(){
 vec3 p=position; float part=aInfo.x,t=aInfo.y,side=aInfo.z,a=aInfo.w; vec3 n=normal;
 float T=uT+uSeed*7.;
 float w=0.;
 if(part<1.5){ w=smoothstep(.42,1.,t); p.xz*=1.+.035*sin(T*1.7-t*3.)*smoothstep(.2,.5,t); }
 else if(part<3.5){
  w=t*(part>2.5?1.5:.8);
  float ang=side*(sin(T*1.25+side*1.7)*.15+.03+uReach*(part<2.5?.55:.25))*(part>2.5?1.:.4+t*.6)+sin(T*2.1-t*2.6+side)*.09*t;
  p.xy=aPivot+turn(p.xy-aPivot,ang); n.xy=turn(n.xy,ang);
  if(part<2.5) p.z+=uReach*t*.6;
 }
 float veil=part>.5&&part<1.5?1.4:1.;
 float k=w*uAmp*veil;
 p.x+=(sin(T*2.2+p.y*2.6+a*1.)*.11+sin(T*4.3+a*5.+t*7.)*.05)*k;
 p.z+=cos(T*2.7+a*3.+t*4.)*.12*k;
 p.y+=(sin(T*3.1+a*7.)*.07+sin(T*5.3+a*11.)*.035)*k*w;
 p.x-=uVel.x*w*w*.62*veil; p.y-=uVel.y*w*w*.3+uStretch*w*w*1.3;
 vU=uv; vI=vec2(part,t); vP=position;
 vec4 mv=modelViewMatrix*vec4(p,1.); vN=normalize(normalMatrix*n); vV=-mv.xyz;
 gl_Position=projectionMatrix*mv;
}`;

const BODY_FS = `
uniform float uT,uSeed,uDis,uOp,uReveal,uFlare,uFront,uBack; uniform vec3 uEdge,uTint;
uniform vec3 cRim,cCore,cVeil,cCold,cWarm,cHaze,cVoid,cLip,cHem;
varying vec2 vU; varying vec3 vN,vV,vP; varying vec2 vI;
${NOISE}
void main(){
 float part=vI.x,t=vI.y; vec3 c; float al=1.;
 float burn=0.;
 if(uDis>0.){
  float n=vn(vP.xy*3.2+uSeed*9.)*.6+vn(vP.xy*9.+uSeed)*.25+clamp((vP.y+1.8)/3.6,0.,1.)*.3;
  burn=n/1.15;
  if(burn<uDis) discard;
 }
 if(part>3.5){
  vec2 q=(vU-.5)*2.; float r=length(q);
  float lip=smoothstep(.66,.88,r)*(1.-smoothstep(.9,1.,r))*smoothstep(-.05,.85,q.y);
  c=mix(cVoid,cLip*(.8+.25*sin(uT*2.3+uSeed*5.)),lip*(.85+uFlare*.5));
  c+=uTint*uReveal*smoothstep(.45,1.,r);
  al=1.-smoothstep(.9,1.,r);
 } else {
  float x=vU.x*6.2832;
  float fold=.5+.3*sin(x*11.+sin(t*5.+x*2.)*1.5)+.2*sin(x*23.-t*3.);
  vec3 N=normalize(vN); if(!gl_FrontFacing) N=-N;
  float f=pow(1.-abs(dot(N,normalize(vV))),2.1);
  float warm=smoothstep(.45,-.55,N.y-N.x*.45);
  vec3 rim=mix(cCold,cWarm,warm);
  c=(part>.5&&part<1.5?cVeil:cCore)*(.45+fold*1.15);
  c+=rim*f*(.35+.65*fold)*(1.+uFlare*.6);
  c+=uTint*uReveal*(f*2.2+.06);
  float e2=1.-abs(dot(N,normalize(vV)));
  // while two overlap: the front one gets a crisp pale edge, the rear one sinks into the haze
  c+=cRim*uFront*(smoothstep(.62,.95,e2)*.75+f*.35)*(part<1.5?1.:.55);
  // lower cloak: a paler, moonlit hem and edge so it stands off the dark water
  float hem=part>2.5?smoothstep(.1,.8,t):part>1.5?smoothstep(.4,1.,t):smoothstep(.42,.92,t);
  c=mix(c,cHem*(.6+fold*.7),hem*.5);
  c+=cHem*pow(e2,1.5)*smoothstep(.2,.7,t)*(.75+.35*fold);
  c=mix(c,cHaze*1.15,uBack*.55);
  // ragged, drifting tatters
  float low=smoothstep(part>2.5?.3:.66,1.,t);
  float tear=vn(vec2(vU.x*(part<1.5?30.:11.)+uSeed*3.,t*5.-uT*.55));
  al=smoothstep(low*.9-.18,low*.9+.04,tear);
  if(part>.5&&part<1.5) al*=mix(.3,.85,f)*(1.-smoothstep(.0,.3,.3-t)*.6)*(1.-uFlare*.8*(1.-step(.001,uDis)));
  else if(part>2.5) al*=.72;
 }
 al*=uOp;
 if(al<.04) discard;
 if(uDis>0.){
  float e=1.-smoothstep(uDis,uDis+.11,burn);
  c=mix(c,uEdge*1.25+vec3(.55)*e*e,e); al=max(al,e*uOp);
 }
 gl_FragColor=vec4(c,al);
 #include <colorspace_fragment>
}`;

const SMOKE_VS = `
attribute vec4 aSeed;
uniform float uT,uSeed,uOp,uPuff,uStretch,uReveal,uFront; uniform vec2 uVel; uniform vec3 uTint;
varying vec2 vQ; varying vec3 vC; varying vec2 vA; varying float vS;
uniform vec3 cHalo,cWisp,cWispLit;
void main(){
 vec2 q=position.xy; vQ=q; vec3 p; vec2 sz; vS=aSeed.y*17.+uSeed*5.;
 if(aSeed.x<.5){
  p=vec3(0.,.05,-.75); sz=vec2(1.75,2.25);
  vC=mix(mix(cHalo,uTint,min(1.,uReveal)),vec3(.62,.55,.95),uFront*.5); vA=vec2((.36+uReveal*.6+uFront*.2)*uOp,0.);
 } else {
  float c=fract(uT*(.2+.11*fract(aSeed.y*7.))+aSeed.y+uSeed);
  float x=aSeed.z*(.6+c*.7)+sin(uT*1.3+aSeed.y*9.+c*4.)*.22-uVel.x*c*1.1;
  float y=-.95-c*(.85+.5*fract(aSeed.y*3.))-uStretch*c*2.-uVel.y*c*.5+uPuff*.45*fract(aSeed.y*5.);
  p=vec3(x*(1.+uPuff*.7),y,.35-fract(aSeed.y*11.)*.9);
  sz=vec2(.2+c*.34,.3+c*.42)*aSeed.w*(1.+uPuff*1.6);
  float a=sin(c*3.14159)*uOp;
  bool lit=fract(aSeed.y*13.)>.62;
  vC=lit?cWispLit:cWisp; vA=lit?vec2(a*(.26+uPuff*.3),0.):vec2(a*.85,1.);
 }
 vec4 mv=modelViewMatrix*vec4(p,1.);
 mv.xy+=q*sz*length(modelMatrix[0].xyz);
 gl_Position=projectionMatrix*mv;
}`;

const SMOKE_FS = `
varying vec2 vQ; varying vec3 vC; varying vec2 vA; varying float vS; uniform float uT;
${NOISE}
void main(){
 float r=length(vQ); if(r>=1.) discard;
 float f=(1.-r)*(1.-r);
 if(vA.y>.5) f=smoothstep(1.,.15,r)*smoothstep(.2,.75,vn(vQ*2.6+vec2(vS,vS-uT*.7)));
 float a=f*vA.x;
 gl_FragColor=vec4(vC,1.);
 #include <colorspace_fragment>
 gl_FragColor=vec4(gl_FragColor.rgb*a,a*vA.y);
}`;

const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
const smooth = v => { v = clamp01(v); return v * v * (3 - 2 * v); };

export function createDementors(ctx, scene) {
  const bodyGeo = buildBody(), smokeGeo = buildSmoke();
  const col = h => ({ value: new THREE.Color(h) });
  const px = { x: 0, y: 0 }, wp = { x: 0, y: 0, z: 0 };
  let time = 0;

  const list = [0, 1, 2].map(i => {
    const u = {
      uT: { value: 0 }, uSeed: { value: i * 0.271 + 0.13 }, uVel: { value: new THREE.Vector2() },
      uReach: { value: 0 }, uStretch: { value: 0 }, uAmp: { value: 1 }, uDis: { value: 0 }, uOp: { value: 1 },
      uReveal: { value: 0 }, uFlare: { value: 0 }, uPuff: { value: 0 }, uEdge: col('#4fb3ff'),
      uFront: { value: 0 }, uBack: { value: 0 }, uTint: col('#ff9440')
    };
    const body = new THREE.Mesh(bodyGeo, new THREE.ShaderMaterial({
      uniforms: Object.assign({
        cCore: col('#0a0814'), cVeil: col('#19112b'), cCold: col('#948ce8'), cWarm: col('#ff9440'),
        cHaze: col('#261844'), cHem: col('#5e508e'), cRim: col('#d9ccff'), cVoid: col('#010002'), cLip: col('#c98458')
      }, u),
      vertexShader: BODY_VS, fragmentShader: BODY_FS, transparent: true, side: THREE.DoubleSide,
      depthWrite: true, fog: false, toneMapped: false
    }));
    const smoke = new THREE.Mesh(smokeGeo, new THREE.ShaderMaterial({
      uniforms: Object.assign({ cHalo: col('#7a58b8'), cWisp: col('#0c0716'), cWispLit: col('#8a6cc4') }, u),
      vertexShader: SMOKE_VS, fragmentShader: SMOKE_FS, transparent: true, depthWrite: false, fog: false, toneMapped: false,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor
    }));
    body.frustumCulled = smoke.frustumCulled = false;
    const group = new THREE.Group(), pose = new THREE.Group();   // group: place + size; pose: lean
    body.scale.set(0.97 / UNIT, 1 / UNIT, 0.97 / UNIT); body.position.y = -MID / UNIT;
    smoke.scale.setScalar(1 / UNIT); smoke.position.y = -MID / UNIT;
    pose.add(body, smoke); group.add(pose); group.visible = false; scene.add(group);
    return {
      i, group, pose, body, smoke, u, rank: i, front: 0, back: 0,
      st: 'hidden', t: 0, rev: -1, uu: 0, vv: 0, scale: 1, placed: false,
      x: 0, y: 2.2, h: 3, lastX: 0, lastY: 0, moved: false, vx: 0, vy: 0, lean: 0, tip: 0,
      fx: 0, fy: 0, fz: 0          // start point of a lunge or flight
    };
  });

  // logical centre and height on the back plane
  function locate(d) {
    const s = ctx.stage;
    s.demPx(d.uu, d.vv, px); s.at(px.x, px.y, D, wp);
    d.x = wp.x; d.y = wp.y; d.h = s.demH * d.scale / s.ppu(D);
  }
  // drawn just behind the back plane (same screen place and size): bursts at D stay in front,
  // and each wraith has its own depth (by rank, 0 = nearest) so crossings never z-fight
  const depthK = i => (D + 0.7 + list[i].rank * 0.9) / D;

  // Who is in front: the one passing low. Neighbours in the order only trade while their bodies are apart,
  // so nobody ever pops through another in the middle of a crossing.
  const row = list.slice();      // front to back
  const apart = (a, b) => Math.abs(a.x - b.x) > 0.45 * Math.max(a.h, b.h);
  function sortRow() {
    for (let n = 0; n < 2; n++) for (let j = 0; j < 2; j++) {
      const a = row[j], b = row[j + 1];
      if (b.vv - a.vv > 0.004 && apart(a, b)) { row[j] = b; row[j + 1] = a; }
    }
    for (let j = 0; j < 3; j++) row[j].rank = j;
  }
  const live = d => d.st === 'idle' || d.st === 'rise';
  // how much each one covers, or is covered by, another (0..1)
  function overlaps(dt) {
    const k = 1 - Math.exp(-dt * 16);
    for (const d of list) {
      let f = 0, b = 0;
      if (live(d)) for (const o of list) if (o !== d && live(o)) {
        const h = Math.max(d.h, o.h), c = smooth((0.5 - Math.abs(d.x - o.x) / h) / 0.16) * smooth((1.05 - Math.abs(d.y - o.y) / h) / 0.15);
        if (d.rank < o.rank) f = Math.max(f, c); else b = Math.max(b, c);
      }
      d.front += (f - d.front) * k; d.back += (b - d.back) * k;
      d.u.uFront.value = d.front; d.u.uBack.value = d.back;
    }
  }

  function apply(d) {
    const g = d.group, k = depthK(d.i), H = d.h;
    let x = d.x * k, y = 2.2 + (d.y - 2.2) * k, z = -D * k, h = H * k, sy = 1, rx = 0;
    const u = d.u;
    let op = 1, dis = 0, reach = 0, stretch = 0, puff = 0, flare = 0, order = 5 + (2 - d.rank) * 1.5;
    if (d.st === 'rise') {
      const p = clamp01(d.t / T_RISE), e = 1 - Math.pow(1 - p, 3);
      y -= (1 - e) * h * 0.6; dis = (1 - smooth(p * 1.15)) * 0.9; puff = 1 - smooth(p); op = smooth(p * 2.5);
      u.uEdge.value.set('#8d6fd8');
    } else if (d.st === 'dissolve') {
      const p = clamp01(d.t / T_DIS);
      dis = 0.02 + p * 1.02; puff = p * 0.8; y += p * p * h * 0.1; reach = smooth(p * 3) * 0.6; flare = 1 - p;
      op = 1 - smooth((p - 0.8) / 0.2);
    } else if (d.st === 'flee') {
      const p = clamp01(d.t / T_FLEE), e = p * p;
      const dip = Math.sin(clamp01(p * 3) * Math.PI) * h * 0.05;
      // back into the dark and a little apart, gone before they reach the question panel
      x = d.fx * (1 + e * 0.5); y = d.fy - dip + e * h * 0.35; z = d.fz - e * 14;
      stretch = 0.3 * smooth(p * 1.6); sy = 1 + 0.2 * stretch; op = 1 - smooth((p - 0.12) / 0.6); reach = -0.5 * stretch;
    } else if (d.st === 'lunge') {
      const p = clamp01(d.t / T_LUNGE);
      const back = Math.sin(clamp01(p / 0.22) * Math.PI) * 1.2;   // short wind-up, then the rush
      const e = Math.pow(clamp01((p - 0.16) / 0.62), 2.0), eq = smooth((p - 0.16) / 0.56);
      // stop where the body is about 1.25 screens tall (1.33 = 1.25 * 2 tan 28), 0.9 with reduced motion  // admin default
      const nearZ = -Math.max(ctx.reduced ? 6 : 3.4, H / (ctx.reduced ? 0.96 : 1.33));
      x = d.fx * (1 - eq); y = d.fy + (2.2 - H * 0.27 - d.fy) * eq + (ctx.reduced ? 0 : Math.sin(d.t * 23) * 0.02 * e);
      z = d.fz + (nearZ - d.fz) * e - back; h = h + (H - h) * eq; rx = -0.16 * e;
      reach = smooth((p - 0.1) / 0.5); flare = e; op = 1 - smooth((p - 0.8) / 0.2); order = 120;
    }
    if (d.st === 'idle') y += Math.sin(time * 1.6 + d.i * 1.7) * 0.022 * h;   // idle bob, visual only
    g.position.set(x, y, z); g.scale.set(h, h * sy, h);
    d.pose.rotation.set(rx, 0, d.lean);
    d.body.renderOrder = order; d.smoke.renderOrder = order + 0.7;
    u.uDis.value = dis; u.uOp.value = op; u.uReach.value = reach; u.uStretch.value = stretch;
    u.uPuff.value = puff; u.uFlare.value = flare;
  }

  function start(i, st) {
    const d = list[i]; if (!d || d.st === 'hidden' || d.st === 'gone') return null;
    if (d.st === 'dissolve' || d.st === 'flee' || d.st === 'lunge') return null;
    d.st = 'idle'; d.t = 0; apply(d);
    d.st = st; d.fx = d.group.position.x; d.fy = d.group.position.y; d.fz = d.group.position.z;
    return d;
  }

  const api = {
    place(i, uu, vv, scale = 1) {
      const d = list[i]; d.uu = uu; d.vv = vv; d.scale = scale; d.placed = true;
      if (d.st === 'flee' || d.st === 'lunge' || d.st === 'dissolve') return;
      locate(d); if (i === 2) sortRow(); apply(d);
    },
    rise(i, delay = 0) {
      const d = list[i];
      d.st = 'wait'; d.t = -delay; d.front = d.back = 0; d.rev = -1; d.u.uReveal.value = 0;
      d.moved = false; d.vx = d.vy = d.lean = 0; d.group.visible = false;
      if (d.placed) locate(d);
    },
    dissolve(i) {
      const d = start(i, 'dissolve'); if (!d) return;
      const sp = ctx.spells && ctx.save && ctx.spells.find(s => s.id === ctx.save.spell);
      d.u.uEdge.value.set((sp && sp.color) || '#4fb3ff');
      apply(d);
    },
    flee(i) { start(i, 'flee'); },
    lunge(i) { const d = start(i, 'lunge'); if (d) d.rev = -1; },
    // color is optional: without it the glow keeps the last setTint colour (warm by default)
    reveal(i, color) { if (color) list[i].u.uTint.value.set(color); list[i].rev = 0; },
    setTint(i, color) { list[i].u.uTint.value.set(color); },
    reset() {
      for (const d of list) {
        d.st = 'hidden'; d.t = 0; d.rev = -1; d.u.uReveal.value = 0; d.group.visible = false;
        d.moved = false; d.vx = d.vy = d.lean = 0;
      }
    },
    chest(i, out) {
      const d = list[i], g = d.group, ly = CHEST * g.scale.y, a = d.lean;
      const k = depthK(i);   // same screen spot, given on the back plane so a cast aimed here hits
      out.x = (g.position.x - Math.sin(a) * ly) / k;
      out.y = 2.2 + (g.position.y + Math.cos(a) * ly - 2.2) / k;
      out.z = g.position.z / k;
      return out;
    },
    // screen px of the neck on the body as drawn (bob, flee, lunge included). h = drawn body height in px,
    // lean = radians, three.js sense (positive = head tips to screen left; canvas rotate(-lean)), a = 0..1 visibility
    neck(i, out) {
      const d = list[i], g = d.group, ly = NECK * g.scale.y, a = d.pose.rotation.z, rx = d.pose.rotation.x;
      const z = g.position.z + ly * Math.cos(a) * Math.sin(rx) || -D;
      ctx.stage.toPx(g.position.x - Math.sin(a) * ly, g.position.y + Math.cos(a) * ly * Math.cos(rx), z, px);
      out.x = px.x; out.y = px.y;
      out.h = g.scale.y * ctx.stage.ppu(-z);
      out.lean = a;
      out.a = g.visible ? clamp01(d.u.uOp.value * (1 - d.u.uDis.value)) : 0;
      return out;
    },
    // x, y, rExtra in world units on the back plane
    hitTest(x, y, rExtra = 0) {
      const hits = d => d.st === 'idle' || (d.st === 'rise' && d.t > T_RISE * 0.55);
      // Inside one body: that one. Inside two that stand side by side: the nearer centre line, so the
      // overlap is split down the middle. Inside two that are crossing: the one in front (what you see).
      let hit = null;
      for (const d of row) {     // front to back
        if (!hits(d) || demShape((x - d.x) / d.h, (y - d.y) / d.h, d.lean, d.vx) <= 0) continue;
        if (!hit || (Math.abs(d.x - hit.x) > 0.4 * d.h && Math.abs(x - d.x) < Math.abs(x - hit.x))) hit = d;
      }
      if (hit) return hit.i;
      let best = -1, bd = 1;
      for (const d of list) {
        if (!hits(d)) continue;
        const nx = (x - d.x) / (0.30 * d.h + rExtra), ny = (y - d.y) / (0.46 * d.h + rExtra);
        const q = nx * nx + ny * ny;
        if (q <= bd) { bd = q; best = d.i; }
      }
      return best;
    },
    // px box of the body: x,y = centre
    boxPx(i, out) {
      const d = list[i], s = ctx.stage, h = s.demH * d.scale;
      s.demPx(d.uu, d.vv, px);
      out.x = px.x; out.y = px.y; out.w = 0.60 * h; out.h = 0.92 * h;
      return out;
    },
    resize() { for (const d of list) if (d.placed) { locate(d); d.moved = false; apply(d); } },
    update(dt, t) {
      time = t === undefined ? time + dt : t;
      sortRow(); overlaps(dt);
      for (const d of list) {
        if (d.st === 'hidden' || d.st === 'gone') continue;
        d.t += dt;
        if (d.st === 'wait') { if (d.t < 0) continue; d.st = 'rise'; }
        if (d.st === 'rise' && d.t >= T_RISE) d.st = 'idle';
        if ((d.st === 'dissolve' && d.t >= T_DIS) || (d.st === 'flee' && d.t >= T_FLEE) || (d.st === 'lunge' && d.t >= T_LUNGE)) {
          d.st = 'gone'; d.group.visible = false; continue;
        }
        // lean and hem trail follow the swap speed (in heights per second)
        if (dt > 0) {
          let vx = 0, vy = 0;
          if (d.moved && (d.st === 'idle' || d.st === 'rise')) { vx = (d.x - d.lastX) / dt / d.h; vy = (d.y - d.lastY) / dt / d.h; }
          const k = 1 - Math.exp(-dt * 7);
          d.vx += (Math.max(-1.4, Math.min(1.4, vx)) - d.vx) * k;
          d.vy += (Math.max(-1.4, Math.min(1.4, vy)) - d.vy) * k;
          d.lastX = d.x; d.lastY = d.y; d.moved = true;
          d.lean = -d.vx * 0.26 + Math.sin(time * 0.9 + d.i * 2.1) * 0.035;
        }
        const u = d.u;
        u.uT.value = time; u.uVel.value.set(d.vx, d.vy); u.uAmp.value = ctx.reduced ? 0.5 : 1;
        if (d.rev >= 0) {
          d.rev += dt;
          u.uReveal.value = smooth(d.rev / 0.18) * (ctx.reduced ? 0.55 : 0.62 + 0.38 * Math.cos(d.rev * 6.5));
        }
        d.smoke.geometry.setDrawRange(0, ctx.reduced ? 48 : Infinity);
        d.group.visible = true;
        apply(d);
      }
    }
  };
  return api;
}

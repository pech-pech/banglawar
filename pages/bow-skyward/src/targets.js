// Skyward: still ring targets that shatter into light and rebuild, beacons, aim arc dots. Owner: maker A.
import * as THREE from 'three';
import { ATMOS_GLSL, atmosUniforms } from './atmos.js';
import { ISLANDS, ISLETS, TARGET_SPOTS, groundY, clamp, lerp, smooth, mulberry32, noise2, TAU } from './layout.js';
import { Geo, loft, sweep, ball, runeStrip, craftMaterial, lin, mixc } from './archer.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const FRAME = 1.10; // wooden frame outside the scoring radius (disc radius = 1 unit)

/* disc cut into jagged pieces. attributes: position, aMat, color, aPc (piece centre), aPr (random) */
function discGeometry(low) { // low = the same pieces with few triangles, for discs across the gap
  const rnd = mulberry32(77), P = [], N = [], C = [], Mt = [], PC = [], PR = [], I = [];
  const rb = [0, 0.30, 0.64, FRAME], secs = [3, 6, 9];
  const rBound = (k, a) => (k === 0 ? 0 : k === 3 ? FRAME : rb[k] + 0.055 * noise2(Math.cos(a) * 3.3 + k * 9, Math.sin(a) * 3.3 + 4));
  const zFront = r => (r > 1.005 ? 0.105 : 0.050 + 0.012 * Math.floor(clamp(5 - r * 5, 0, 4)));
  let v = 0;
  const vert = (x, y, z, n, c, pr) => { P.push(x, y, z); N.push(...n); C.push(1, 1, 1); Mt.push(0.62, 0, 0, 0); PC.push(...c); PR.push(...pr); return v++; };
  for (let k = 0; k < 3; k++) for (let s = 0; s < secs[k]; s++) {
    const off = k * 0.7, wob = (j, r) => (j / secs[k]) * TAU + off + 0.5 / (0.4 + r * 3) * noise2(((j % secs[k]) + 1) * 3.7 + k * 13, r * 7), pr = [rnd() * 2 - 1, rnd() * 2 - 1, rnd()];
    const nu = low ? [2, 1, 2][k] : [4, 3, 4][k], vs = k < 2 ? (low ? [0, 1] : [0, 0.5, 1]) : null, RG = low ? [0.64, 0.998, 1.012, FRAME] : [0.64, 0.8, 0.998, 1.012, 1.085, FRAME], ZF = low ? [0.066, 0.05, 0.105, 0.09] : [0.066, 0.056, 0.05, 0.105, 0.105, 0.075], nv = vs ? vs.length : RG.length;
    const pt = (u, j) => { let rg, r; if (vs) { rg = lerp(rb[k], rb[k + 1], vs[j]); } else rg = RG[j];
      let a0 = wob(s, rg), a1 = wob(s + 1, rg); if (s + 1 === secs[k]) a1 = wob(0, rg) + TAU; a0 -= 0.007; a1 += 0.007; const a = lerp(a0, a1, u); r = vs ? lerp(rBound(k, a), rBound(k + 1, a) + 0.012, vs[j]) : j === 0 ? rBound(2, a) : rg; return [Math.cos(a) * r, Math.sin(a) * r, r]; };
    let cx = 0, cy = 0; const g = []; for (let j = 0; j < nv; j++) { g.push([]); for (let i = 0; i <= nu; i++) { const q = pt(i / nu, j); g[j].push(q); cx += q[0]; cy += q[1]; } } const c = [cx / (nv * (nu + 1)), cy / (nv * (nu + 1)), 0];
    const zf = (j, r) => (vs ? 0.05 + 0.05 * (1 - r) : ZF[j]);
    for (const f of [1, -1]) { const b = v; for (let j = 0; j < nv; j++) for (let i = 0; i <= nu; i++) { const q = g[j][i]; const bev = f > 0 && !vs && RG[j] > 1.02 ? 0.5 : 0; const n = [q[0] / (q[2] + 1e-4) * (0.05 + bev), q[1] / (q[2] + 1e-4) * (0.05 + bev), f]; vert(q[0], q[1], f > 0 ? zf(j, q[2]) : -0.045, n, c, pr); }
      const js = f > 0 ? 1 : nv - 1; for (let j = 0; j < nv - 1; j += js) for (let i = 0; i < nu; i++) { const a = b + j * (nu + 1) + i, d = a + (nu + 1) * js; if (f > 0) I.push(a, d, a + 1, a + 1, d, d + 1); else I.push(a, a + 1, d, a + 1, d + 1, d); } }
    // side walls round the piece
    const loop = []; for (let i = 0; i <= nu; i++) loop.push([0, i]); for (let j = 1; j < nv; j++) loop.push([j, nu]); for (let i = nu - 1; i >= 0; i--) loop.push([nv - 1, i]); for (let j = nv - 2; j > 0; j--) loop.push([j, 0]);
    for (let e = 0; e < loop.length; e++) { const [j0, i0] = loop[e], [j1, i1] = loop[(e + 1) % loop.length], A = g[j0][i0], B = g[j1][i1], n = [-(B[1] - A[1]), B[0] - A[0], 0], l = -1 / (Math.hypot(n[0], n[1]) + 1e-6); let nn = [n[0] * l, n[1] * l, 0]; if (nn[0] * (A[0] - c[0]) + nn[1] * (A[1] - c[1]) < 0) nn = [-nn[0], -nn[1], 0];
      const a = vert(A[0], A[1], zf(j0, A[2]), nn, c, pr), b = vert(B[0], B[1], zf(j1, B[2]), nn, c, pr), d = vert(A[0], A[1], -0.045, nn, c, pr), h = vert(B[0], B[1], -0.045, nn, c, pr); I.push(a, d, b, b, d, h); }
  }
  const g = new THREE.BufferGeometry(); const at = (n, a, s) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, s)); at('position', P, 3); at('normal', N, 3); at('color', C, 3); at('aMat', Mt, 4); at('aPc', PC, 3); at('aPr', PR, 3); g.setIndex(I); return g;
}
const DISC_VP = /* glsl */`
attribute vec3 aPc, aPr; attribute vec4 iSt; attribute vec2 iHit; varying vec4 vSt; varying float vFace;
mat3 skRot(vec3 a,float t){ float c=cos(t),s=sin(t); a=normalize(a); return mat3(c+a.x*a.x*(1.-c),a.y*a.x*(1.-c)+a.z*s,a.z*a.x*(1.-c)-a.y*s,a.x*a.y*(1.-c)-a.z*s,c+a.y*a.y*(1.-c),a.z*a.y*(1.-c)+a.x*s,a.x*a.z*(1.-c)+a.y*s,a.y*a.z*(1.-c)-a.x*s,c+a.z*a.z*(1.-c)); }
vec3 skBreak(vec3 p){ float t=iSt.x; if(t<=0.) return p; vec2 d=aPc.xy-iHit; float l=length(d); d/=(l+.08);
 float e=1.-exp(-2.6*t); vec3 v=vec3(d*(1.25+1.2*aPr.z)/(.55+l), -1.1-1.6*aPr.z+1.5*aPr.x*aPr.x);
 vec3 q=skRot(vec3(aPr.xy,.4),e*(2.5+4.5*aPr.z))*(p-aPc)*(1.-smoothstep(.55,1.55,t+aPr.z*.25)); vec3 o=aPc+v*e*.9; o.y-=1.15*t*t*(.6+.5*aPr.z); o.xy+=vec2(-o.y,o.x)*.12*e*aPr.x; return q+o; }`;
const DISC_FC = /* glsl */`
{ float r=length(vObj.xy), aa=max(fwidth(r),.0015), front=step(.04,vObj.z)*step(.5,vFace); float a=atan(vObj.y,vObj.x);
 vec3 wood=mix(vec3(.24,.105,.042),vec3(.44,.21,.085),skN(vec3(vObj.x*3.+vObj.y*.6,vObj.y*26.,2.))); vec3 c=wood;
 if(front>.5 && r<1.006){ float b=r*5.; vec3 cw=vec3(.82,.77,.66),ck=vec3(.035,.038,.05),cb=vec3(.03,.21,.50),cr=vec3(.62,.045,.045),cg=vec3(.95,.60,.10); float w=aa*5.;
   c=cg; c=mix(c,cr,smoothstep(1.-w,1.+w,b)); c=mix(c,cb,smoothstep(2.-w,2.+w,b)); c=mix(c,ck,smoothstep(3.-w,3.+w,b)); c=mix(c,cw,smoothstep(4.-w,4.+w,b));
   float worn=smoothstep(.60,.80,skN(vec3(vObj.xy*vec2(5.,17.),3.))*.6+skN(vObj*31.)*.45); c=mix(c,wood*1.3,worn*.75*smoothstep(.02,.004,aa));
   float f1=abs(fract(b+.5)-.5)/5.; c*=mix(.42,1.,smoothstep(.004,.011+aa,f1)); float f2=abs(fract(b)-.5)/5.; vec3 ln=b>3.&&b<4.?vec3(.55):vec3(.0); c=mix(c,ln,.55*smoothstep(.0035+aa,.0015,f2));
   float pl=abs(fract(vObj.x*2.6+.5)-.5)/2.6; c*=mix(.62,1.,smoothstep(.002,.007+aa,pl)); c=mix(c,vec3(1.,.72,.2),smoothstep(.045+aa,.045,r)); }
 else if(r>1.0){ c=mix(wood*.75,vec3(.80,.47,.15),smoothstep(.03,.0,abs(fract(a*1.2732)-.5)-.055)*.8); }
 c*=mix(.40,1.,vSt.y*.8+.2); gGl=0.; if(r>1.006&&r<1.055&&vObj.z>.07) { gGl=vSt.y; c=mix(c*.4,c,0.); }
 diffuseColor.rgb=c; gPaint=c; gBr=smoothstep(0.,.22,vSt.x); }`;
const DISC_FE = /* glsl */`
{ float r=length(vObj.xy); float pu=.82+.18*sin(uTime*2.4+vSt.z*6.28); vec3 cy=vec3(.06,1.,.76);
 totalEmissiveRadiance+=cy*gGl*pu*(1.5+.7*uNight); totalEmissiveRadiance+=gPaint*vSt.y*(.24+.34*uNight+.12*uDusk);
 vec3 lt=mix(cy*1.6,vec3(1.8,1.05,.35),step(.5,fract(vSt.z*3.+floor(r*5.)*.5))); totalEmissiveRadiance+=(lt*.35+gPaint*1.1)*gBr*(.7+1.5*exp(-vSt.x*3.5))*(1.-.45*uNight);
 float ring=exp(-abs(r-vSt.w*3.2)*14.)*step(.0001,vSt.w)*smoothstep(.45,.0,vSt.w); totalEmissiveRadiance+=vec3(2.6,2.1,1.2)*ring; }`;

/* carved post, authored for disc centre at y = 2.2, r = 1.1 */
function postGeometry(low) {
  const g = new Geo(), W = lin('#7a4a2a'), D = lin('#3c2418'), gold = lin('#d9a04a'), st = lin('#8d8a86'), rn = mulberry32(3);
  const carve = (u, a) => 1 + 0.07 * Math.sin(a * 4 + u * 26);
  loft(g, [[-0.5, 0, -0.20, 0.125, 0.125], [0.25, 0, -0.20, 0.118, 0.118], [0.9, 0, -0.19, 0.092, 0.092], [1.7, 0, -0.175, 0.085, 0.085], [2.7, 0, -0.17, 0.076, 0.076], [3.75, 0, -0.17, 0.060, 0.060], [3.90, 0, -0.17, 0.08, 0.08], [4.02, 0, -0.17, 0.04, 0.04], [4.2, 0, -0.17, 0, 0]], { seg: low ? 5 : 8, sub: low ? 1 : 2, mod: carve, mat: (y) => (y > 3.78 ? [0.35, 0.8, 0] : [0.75, 0, 0]), col: (y, a, u) => (y > 3.78 ? gold : mixc(W, D, 0.5 + 0.5 * Math.sin(a * 4 + u * 26))) });
  if (!low) for (const y of [0.42, 0.95]) loft(g, [[y - 0.05, 0, -0.19, 0.10, 0.10], [y - 0.045, 0, -0.19, 0.137, 0.137], [y + 0.045, 0, -0.19, 0.133, 0.133], [y + 0.05, 0, -0.19, 0.09, 0.09]], { seg: 12, sub: 1, linear: true, col: gold, mat: [0.35, 0.8, 0] });
  for (const s of [-1, 1]) { const p = []; for (let i = 0, m = low ? 2 : 6; i <= m; i++) { const t = i / m; p.push(V(s * (0.05 + 0.93 * Math.sin(t * 1.45)), 1.02 + 1.15 * t * t * 0.9 + 0.12 * t, -0.18 + 0.05 * t)); } sweep(g, p, u => [0.05 - 0.018 * u, 0.055 - 0.02 * u], { seg: low ? 3 : 5, side: V(0, 0, 1), col: u => (u > 0.93 ? gold : mixc(W, D, 0.35)), mat: u => (u > 0.93 ? [0.35, 0.8, 0] : [0.75, 0, 0]) }); }
  sweep(g, [V(0, 2.2, -0.2), V(0, 2.2, -0.04)], () => [0.16, 0.16], { seg: 10, col: D, mat: [0.7, 0, 0] });
  if (low) return g.build(false);
  { const p = []; for (let i = 0; i <= 4; i++) p.push(V(0, lerp(0.5, 0.88, i / 4), -0.185 + 0.112)); runeStrip(g, p, V(0.035, 0, 0), null, 40, 44); }
  for (let k = 0; k < 7; k++) { const a = k / 7 * TAU + rn(), R = 0.24 + rn() * 0.14, s = 0.11 + rn() * 0.11; ball(g, [Math.cos(a) * R, s * 0.25, -0.2 + Math.sin(a) * R], [s, s * 0.72, s * 0.85], { seg: 6, rings: 3, mod: (u, an) => 1 + 0.16 * Math.sin(an * 3 + k * 2 + u * 5), col: mixc(st, lin('#5c6b4a'), rn() * 0.5), mat: [0.95, 0, 0] }); }
  return g.build(false);
}
function pennantGeometry() { // unit ribbon, u along 0..1, v across
  const g = new THREE.BufferGeometry(), n = 12, p = [], ix = [], c = [], m = [], no = []; for (let i = 0; i <= n; i++) for (let j = 0; j <= 2; j++) { p.push(i / n, (j - 1) / 2, 0); c.push(1, 1, 1); m.push(0.9, 0, 0, 0); no.push(0, 0, 1); }
  for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { const a = i * 3 + j; ix.push(a, a + 3, a + 1, a + 1, a + 3, a + 4); } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(no, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('aMat', new THREE.Float32BufferAttribute(m, 4)); g.setIndex(ix); return g;
}
/* beacon stones. origin = ground at beacon, ring centre at y = 6, plane faces +Z / -Z */
function beaconGeometry() {
  const g = new Geo(), a = lin('#9a93a0'), b = lin('#4e4a62'), moss = lin('#66793f'), gold = lin('#d9a04a'), rn = mulberry32(19), stone = (u, an) => mixc(mixc(a, b, clamp(0.35 + 0.5 * noise2(an * 2, u * 14), 0, 1)), moss, clamp(0.8 - u * 6 + 0.4 * noise2(u * 9, an), 0, 0.7)), SM = [0.9, 0, 0];
  for (const s of [-1, 1]) { const p = [], n = 22; for (let i = 0; i <= n; i++) { const t = i / n, an = lerp(-1.18, 1.22, t); p.push(V(s * (4.35 * Math.cos(an) + 0.05), 6 + (an < 0 ? 6.9 : 5.6) * Math.sin(an) - (t < 0.05 ? 0.8 : 0), 0)); }
    const R = u => 0.98 * (1 - 0.72 * Math.pow(u, 1.25)) + (u < 0.07 ? 0.2 : 0);
    sweep(g, p, u => [R(u) * 0.78, R(u)], { seg: 9, side: V(0, 0, 1), exp: 3.2, mod: (u, an) => 1 + 0.10 * noise2(an * 1.6 + s * 5, u * 17) - (Math.abs((u * 6) % 1 - 0.5) < 0.05 ? 0.09 : 0), col: (u, an) => (u > 0.965 ? gold : stone(u, an)), mat: u => (u > 0.965 ? [0.35, 0.8, 0] : SM) });
    for (const f of [1, -1]) { const q = []; for (let i = 0; i <= 26; i++) { const t = lerp(0.10, 0.90, i / 26), k = t * n, i0 = Math.floor(k), fr = k - i0; const A = p[i0], B = p[Math.min(n, i0 + 1)]; q.push(V(lerp(A.x, B.x, fr), lerp(A.y, B.y, fr), f * (R(t) * 0.80 + 0.06))); }
      const b0 = g.n; q.forEach((c, i) => { const A = q[Math.max(0, i - 1)], B = q[Math.min(26, i + 1)], tx = B.x - A.x, ty = B.y - A.y, l = Math.hypot(tx, ty), h = 0.30 * (1 - 0.55 * i / 26); g.v(c.x - ty / l * h, c.y + tx / l * h, c.z, [0, 0, 0], [0.4, 0, 2, 1 + i * 0.5]); g.v(c.x + ty / l * h, c.y - tx / l * h, c.z, [1, 0, 0], [0.4, 0, 2, 1 + i * 0.5]); });
      for (let i = 0; i < 26; i++) { const o = b0 + i * 2; g.i.push(o, o + 1, o + 2, o + 1, o + 3, o + 2, o, o + 2, o + 1, o + 1, o + 2, o + 3); } } }
  // floating keystones between the horn tips (aMat.w > 900 -> bob in shader)
  for (let k = 0; k < 5; k++) { const x = (k - 2) * 0.62, y = 12.0 + 0.55 * Math.cos((k - 2) * 0.7), r = k === 2 ? 0.44 : 0.27 + rn() * 0.06; loft(g, [[y - r * 1.6, x, 0, 0, 0], [y - r * 0.4, x, 0, r * 0.75, r * 0.6], [y + r * 0.5, x, 0, r * 0.7, r * 0.6], [y + r * 1.3, x, 0, 0, 0]], { seg: 5, sub: 1, linear: true, col: k === 2 ? [0.1, 0.5, 0.48] : stone(0.6, k), mat: k === 2 ? [0.2, 0, 0.9, 900 + k] : [0.9, 0, 0, 900 + k] }); }
  // stepped dais and small standing stones
  for (const [r, y0, y1] of [[4.3, -1.2, 0.18], [3.2, 0, 0.42]]) loft(g, [[y0, 0, 0, r, r * 0.62], [y1 - 0.06, 0, 0, r, r * 0.62], [y1, 0, 0, r - 0.07, r * 0.62 - 0.07], [y1 + 0.001, 0, 0, 0, 0]], { seg: 16, sub: 1, linear: true, mod: (u, an) => 1 + 0.03 * noise2(an * 4, r), col: (y, an) => stone(0.12 + 0.05 * Math.sin(an * 5), an), mat: SM });
  for (let k = 0; k < 6; k++) { const an = k / 6 * TAU + 0.5 + rn() * 0.3, R = 6.4 + rn() * 0.8, h = 0.7 + rn() * 1.1, x = Math.cos(an) * R, z = Math.sin(an) * R * 0.75; loft(g, [[-1, x, z, 0.42, 0.34], [h * 0.4, x + 0.04, z, 0.38, 0.3], [h, x + 0.1, z, 0.27, 0.2], [h + 0.12, x + 0.12, z, 0, 0]], { seg: 6, sub: 1, linear: true, mod: (u, a2) => 1 + 0.12 * noise2(a2 * 2 + k, u * 4), col: (y, a2, u) => stone(u * 0.4, a2), mat: SM }); }
  return g.build(false, true);
}

const PORTAL_FS = /* glsl */`
precision highp float; ${ATMOS_GLSL} varying vec2 vP; varying vec3 vW; varying float vOn; uniform float uTime,uNight;
float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
float fb(vec2 p){ return n(p)*.55+n(p*2.1+3.)*.3+n(p*4.3+7.)*.15; }
void main(){ float r=length(vP); if(r>1.45) discard; float a=atan(vP.y,vP.x), t=uTime;
 float sw=a+2.6*(1.-r)+t*.35; vec2 dd=vec2(cos(sw),sin(sw))*(1.2+r*2.2); float f=fb(dd*1.5+t*.12), f2=fb(vec2(cos(sw*1.+f*2.),sin(sw+f*2.))*(2.+r*3.)-t*.2);
 float wob=1.+.030*sin(a*5.+t*1.9)+.045*(f-.5); float d=abs(r-wob);
 float core=exp(-d*d*2600.)*1.9, halo=exp(-d*8.5)*.55; float str=pow(clamp(f2,0.,1.),2.2)*smoothstep(1.02,.55,r)*(.35+.9*smoothstep(.1,1.,r));
 float arcs=smoothstep(.62,.9,fb(vec2(a*2.5+t*.9,r*7.-t*1.6)))*smoothstep(.45,.95,r)*smoothstep(1.2,.98,r);
 vec3 cy=vec3(.15,1.,.88), go=vec3(1.,.68,.25), vi=vec3(.45,.35,1.); vec3 c=mix(cy,go,smoothstep(.45,.8,f))*core*1.5+cy*halo*.8+mix(vi,cy,f)*str*1.1+go*arcs*1.5+cy*.05*smoothstep(1.,.2,r);
 c*=mix(.22,1.15+.25*sin(t*1.3),vOn)*mix(1.,.9,uNight)*mix(1.,atmosFade(vW,cameraPosition),.6); gl_FragColor=vec4(max(c,0.),1.); }`;
const COL_FS = /* glsl */`
precision highp float; varying vec2 vP; varying float vOn; uniform float uTime,uNight,uDusk; varying float vD;
float h(float x){ return fract(sin(x*91.7)*437.5); } float n(float x){ float i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(h(i),h(i+1.),f); }
void main(){ float x=vP.x, y=vP.y; float e=exp(-x*x*7.)-.0009; float st=.55+.45*n(x*7.+uTime*.25)*1.3; float up=smoothstep(0.,.03,y)*pow(1.-y,1.7);
 float tr=smoothstep(.93,1.,n(y*46.-uTime*1.3+floor(x*5.)*13.)); vec3 c=mix(vec3(.13,.95,.85),vec3(1.,.72,.35),smoothstep(.5,0.,y)*.35)*(e*st*.30+exp(-x*x*90.)*.45+tr*e*.25)*up; c*=vOn*(.55+.55*uDusk+.45*uNight)*smoothstep(12.,60.,vD); gl_FragColor=vec4(max(c,0.),1.); }`;

export function createTargets(ctx) {
  const U = ctx.U, scene = ctx.scene, NT = TARGET_SPOTS[0].length + TARGET_SPOTS[1].length, grp = new THREE.Group(); grp.name = 'targets'; scene.add(grp);
  let seed0 = ctx.seed | 0, rnd = mulberry32(seed0 ^ 0x5a17); const tw = k => { const x = ctx.tw ? ctx.tw(k) : undefined; return x === undefined || x === null ? { targetR: 1, targetsUp: 5 }[k] : x; };
  /* discs */
  const dMat = craftMaterial(ctx, { key: 'disc', side: THREE.DoubleSide, vPars: DISC_VP, vNormal: 'vFace=normal.z; if(iSt.x>0.) objectNormal=skRot(vec3(aPr.xy,.4),(1.-exp(-2.6*iSt.x))*(2.5+4.5*aPr.z))*objectNormal;', vBegin: 'vSt=iSt; transformed=skBreak(transformed);', fPars: 'varying vec4 vSt; varying float vFace; vec3 gPaint=vec3(0.); float gGl=0.,gBr=0.;', fColor: DISC_FC, fEmit: DISC_FE });
  const dep = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); dep.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + DISC_VP).replace('#include <begin_vertex>', '#include <begin_vertex>\nvSt=iSt; vFace=0.; transformed=skBreak(transformed);'); }; dep.customProgramCacheKey = () => 'craft-disc-depth'; 
  // LOD[0] = full detail near the lens, LOD[1] = light twin for the rest. A spot moves between them only when its distance changes class.
  const mkDisc = low => { const g = discGeometry(low), m = new THREE.InstancedMesh(g, dMat, NT); const iSt = new THREE.InstancedBufferAttribute(new Float32Array(NT * 4), 4).setUsage(THREE.DynamicDrawUsage), iHit = new THREE.InstancedBufferAttribute(new Float32Array(NT * 2), 2); g.setAttribute('iSt', iSt); g.setAttribute('iHit', iHit); m.frustumCulled = false; m.castShadow = !low; m.receiveShadow = true; m.customDepthMaterial = dep; m.count = 0; grp.add(m); return { m, iSt, iHit }; };
  const LOD = [mkDisc(false), mkDisc(true)];
  /* posts + wind pennants */
  const pMat = craftMaterial(ctx, { key: 'std' }); LOD.forEach((L, i) => { const p = L.post = new THREE.InstancedMesh(postGeometry(i > 0), pMat, NT); p.frustumCulled = false; p.castShadow = !i; p.receiveShadow = true; p.count = 0; grp.add(p); });
  const fMat = craftMaterial(ctx, { key: 'flag', side: THREE.DoubleSide, trans: 1, vPars: 'attribute vec4 iFl; varying vec2 vF;', vBegin: /* glsl */`
{ vF=position.xy; float wl=length(uWind.xz); vec2 wd=wl>.05?uWind.xz/wl:vec2(1.,0.); float lift=smoothstep(0.,6.5,wl*(.8+.5*uGust)); float u=position.x, ph=u*7.5-uTime*(3.5+wl*.9)+iFl.w; float amp=.16*u*(.35+.65*lift);
 float side=sin(ph)*amp+sin(ph*.53+1.7)*amp*.6; float L=.95*iFl.x; float ang=mix(1.38,.12,lift)+.10*sin(uTime*1.7+iFl.w); vec3 dr=vec3(wd.x*cos(ang),-sin(ang),wd.y*cos(ang));
 transformed=(dr*u*L+vec3(-wd.y,0.,wd.x)*side*iFl.x+vec3(wd.x*sin(ang),cos(ang),wd.y*sin(ang))*position.y*.22*iFl.x*(1.-.55*u)); }`, fPars: 'varying vec2 vF;', fColor: 'diffuseColor.rgb=mix(vec3(.62,.035,.05),vec3(.95,.55,.14),smoothstep(.50,.72,vF.x+abs(vF.y)*.5)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.9,.75,.45),step(.36,abs(vF.y))); if(vF.x>1.-.22*(1.-abs(vF.y*2.))) discard;' });
  const fg = pennantGeometry(), iFl = new THREE.InstancedBufferAttribute(new Float32Array(NT * 4), 4); fg.setAttribute('iFl', iFl); const flag = new THREE.InstancedMesh(fg, fMat, NT); flag.frustumCulled = false; grp.add(flag);
  /* soft halo round live targets, so far ones read even without bloom */
  const add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide };
  const hg = new THREE.PlaneGeometry(2, 2), iA = new THREE.InstancedBufferAttribute(new Float32Array(NT), 1).setUsage(THREE.DynamicDrawUsage); hg.setAttribute('iA', iA);
  const hMat = new THREE.ShaderMaterial({ ...add, uniforms: { uTime: U.uTime, uNight: U.uNight, uDusk: U.uDusk }, vertexShader: 'attribute float iA; varying float vA; varying vec2 vP; varying float vD; void main(){ vA=iA; vP=position.xy; vec4 w=modelMatrix*instanceMatrix*vec4(position*1.9,1.); vec4 m=viewMatrix*w; vD=-m.z; gl_Position=projectionMatrix*m; }',
    fragmentShader: 'precision highp float; varying float vA,vD; varying vec2 vP; uniform float uTime,uNight,uDusk; void main(){ float r=length(vP)*1.9; float g=exp(-abs(r-1.03)*7.5)*smoothstep(1.88,1.3,r)*smoothstep(.72,1.02,r); float far=smoothstep(15.,110.,vD); gl_FragColor=vec4(vec3(.13,1.,.86)*g*vA*(.20+.55*far+.25*uNight+.1*uDusk)*(.85+.15*sin(uTime*2.4)),1.); }' });
  const halo = new THREE.InstancedMesh(hg, hMat, NT); halo.frustumCulled = false; halo.renderOrder = 6; grp.add(halo);

  /* spots */
  const spots = [], up = V(0, 1, 0), m4 = new THREE.Matrix4(), mb = new THREE.Matrix4(), q = new THREE.Quaternion(), a = V(0, 0, 0), b = V(0, 0, 0), c = V(0, 0, 0), sc = V(1, 1, 1), hid = new THREE.Matrix4().makeScale(0, 0, 0);
  TARGET_SPOTS.forEach((list, s) => { const S = ISLANDS[s].station; list.forEach((p, i) => { const pos = V(p.x, p.cy, p.z), n = V(S.x - p.x, S.y + 1.5 - p.cy, S.z - p.z); const flat = V(n.x, 0, n.z).normalize(); n.normalize(); spots.push({ id: s * 100 + i, idx: spots.length, station: s, i, spec: p, pos, normal: n, flat, r: p.r, active: false, act: 0, brk: 0, mode: 0, wave: 0, shown: true, twin: -1, lod: -1, slot: -1, hx: 0, hy: 0, mD: new THREE.Matrix4(), mP: new THREE.Matrix4() }); }); });
  for (const x of spots) for (const y of spots) if (x !== y && Math.hypot(x.pos.x - y.pos.x, x.pos.z - y.pos.z) < 3) x.twin = y.idx; // same rock used by both stations
  let station = 0, visits = 0, tR = 0, tUp = 0, last = -1, pend = [];
  function layout() {
    tR = tw('targetR'); for (const s of spots) { s.r = s.spec.r * tR; s.shown = s.twin < 0 || s.station === station; const i = s.idx, k = s.r / 1.1;
      if (!s.shown) { for (const m of [flag, halo]) m.setMatrixAt(i, hid); continue; }
      c.copy(s.normal); a.crossVectors(up, c).normalize(); b.crossVectors(c, a); mb.makeBasis(a, b, c); q.setFromRotationMatrix(mb); m4.compose(s.pos, q, sc.set(s.r, s.r, s.r)); s.mD.copy(m4); halo.setMatrixAt(i, m4);
      a.crossVectors(up, s.flat).normalize(); mb.makeBasis(a, up, s.flat); q.setFromRotationMatrix(mb); b.set(s.pos.x, s.spec.y, s.pos.z); m4.compose(b, q, sc.set(k, (s.spec.up) / 2.2, k)); s.mP.copy(m4);
      const top = s.spec.y + 3.95 * s.spec.up / 2.2; m4.makeTranslation(s.pos.x - s.flat.x * 0.17 * k, top, s.pos.z - s.flat.z * 0.17 * k); flag.setMatrixAt(i, m4); iFl.setXYZW(i, Math.max(0.8, k * 0.95), 0, 0, i * 2.1); }
    for (const m of [flag, halo]) m.instanceMatrix.needsUpdate = true; iFl.needsUpdate = true; slots(true);
  }
  let lodTier = 2;
  function slots(force) { // near discs full, far discs light; hidden ones cost nothing
    const p = ctx.camera.position, near = [24, 34, 42, 90][lodTier]; let ch = force;
    for (const s of spots) { const want = !s.shown ? -1 : p.distanceTo(s.pos) < near + (s.lod === 0 ? 5 : 0) ? 0 : 1; if (want !== s.lod) { s.lod = want; ch = true; } }
    if (!ch) return; const n = [0, 0];
    for (const s of spots) { s.slot = -1; if (s.lod < 0) continue; const L = LOD[s.lod], k = s.slot = n[s.lod]++; L.m.setMatrixAt(k, s.mD); L.post.setMatrixAt(k, s.mP); L.iHit.setXY(k, s.hx, s.hy); }
    LOD.forEach((L, i) => { L.m.count = L.post.count = n[i]; L.m.visible = L.post.visible = n[i] > 0; L.m.instanceMatrix.needsUpdate = L.post.instanceMatrix.needsUpdate = L.iHit.needsUpdate = true; });
  }
  const byId = id => spots.find(s => s.id === id), upCount = () => { let n = 0; for (const s of spots) if (s.active) n++; return n; };
  const light = s => { s.active = true; if (s.brk > 0) { s.mode = 2; s.brk = Math.min(s.brk, 1.5); } };

  /* beacons */
  const BR = 3.2, bMat = craftMaterial(ctx, { key: 'beacon', runeN: 1, vPars: 'attribute float iOn; varying float vOn;', vBegin: 'vOn=iOn; if(aMat.w>899.){ float k=aMat.w-900.; transformed.y+=.16*sin(uTime*1.1+k*1.3); transformed.x+=.05*sin(uTime*.7+k*2.); }', fPars: 'varying float vOn;', fEmit: 'totalEmissiveRadiance*=mix(.10,1.0+.3*sin(uTime*1.5-vObj.y*.7),vOn);' });
  bMat.userData.u.uGlow.value = 1; bMat.userData.u.uFill.value = 99; const bg = beaconGeometry(), iOn = new THREE.InstancedBufferAttribute(new Float32Array(2), 1); bg.setAttribute('iOn', iOn);
  const stones = new THREE.InstancedMesh(bg, bMat, 2); stones.frustumCulled = false; stones.castShadow = stones.receiveShadow = true; grp.add(stones);
  const pg = new THREE.PlaneGeometry(2, 2); pg.setAttribute('iOn', iOn);
  const poMat = new THREE.ShaderMaterial({ ...add, uniforms: { ...atmosUniforms(ctx), uTime: U.uTime, uNight: U.uNight }, vertexShader: 'attribute float iOn; varying float vOn; varying vec2 vP; varying vec3 vW; void main(){ vOn=iOn; vP=position.xy*1.45; vec4 w=modelMatrix*instanceMatrix*vec4(vP,0.,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }', fragmentShader: PORTAL_FS });
  const portal = new THREE.InstancedMesh(pg, poMat, 2); portal.frustumCulled = false; portal.renderOrder = 6; grp.add(portal);
  const cg = new THREE.PlaneGeometry(2, 1); cg.translate(0, 0.5, 0); cg.setAttribute('iOn', iOn);
  const coMat = new THREE.ShaderMaterial({ ...add, uniforms: { uTime: U.uTime, uNight: U.uNight, uDusk: U.uDusk }, vertexShader: 'attribute float iOn; varying float vOn,vD; varying vec2 vP; void main(){ vOn=iOn; vP=position.xy; vec3 o=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz; vec3 d=cameraPosition-o; d.y=0.; vD=length(d); vec3 s=normalize(vec3(d.z,0.,-d.x)+1e-5); vec4 w=vec4(o+s*position.x*3.6+vec3(0.,position.y*95.,0.),1.); gl_Position=projectionMatrix*viewMatrix*w; }', fragmentShader: COL_FS });
  const column = new THREE.InstancedMesh(cg, coMat, 2); column.frustumCulled = false; column.renderOrder = 6; grp.add(column);
  const beacons = ISLANDS.map((I, i) => { const o = ISLANDS[1 - i].station, B = I.beacon, pos = V(B.x, B.cy, B.z), n = V(o.x - B.x, 0, o.z - B.z).normalize(); a.crossVectors(up, n); mb.makeBasis(a, up, n); q.setFromRotationMatrix(mb);
    m4.compose(b.set(B.x, B.y, B.z), q, sc.set(1, 1, 1)); stones.setMatrixAt(i, m4); m4.compose(pos, q, sc.set(BR, BR, BR)); portal.setMatrixAt(i, m4); m4.makeTranslation(B.x, B.y + 0.3, B.z); column.setMatrixAt(i, m4); return { pos, r: BR, normal: n, island: i, active: false, on: 0 }; });

  /* aim arc */
  const ND = 48, ag = new THREE.PlaneGeometry(2, 2), aP = new THREE.InstancedBufferAttribute(new Float32Array(ND * 4), 4).setUsage(THREE.DynamicDrawUsage); ag.setAttribute('iP', aP);
  const aMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, uniforms: { uPower: { value: 0 }, uA: { value: 0 } }, vertexShader: 'attribute vec4 iP; varying vec2 vP; varying float vT; uniform float uPower; void main(){ vP=position.xy; vT=iP.w; vec4 m=viewMatrix*vec4(iP.xyz,1.); float s=clamp(-m.z*.0062,.020,.40)*(1.15-.55*vT); m.xy+=position.xy*s; gl_Position=projectionMatrix*m; }',
    fragmentShader: 'precision highp float; varying vec2 vP; varying float vT; uniform float uPower,uA; void main(){ float r=length(vP); if(r>1.) discard; float c=smoothstep(.62,.38,r), g=exp(-r*r*4.)*.5*(1.-r); vec3 k=mix(vec3(1.,.95,.82),vec3(1.9,1.35,.5),uPower*uPower); float f=smoothstep(0.,.06,vT)*smoothstep(1.,.45,vT)*uA; gl_FragColor=vec4(k*1.15,(c*.92+g)*f); }' });
  const arc = new THREE.InstancedMesh(ag, aMat, ND); arc.frustumCulled = false; arc.renderOrder = 9; arc.count = 0; { const I = new THREE.Matrix4(); for (let i = 0; i < ND; i++) arc.setMatrixAt(i, I); } grp.add(arc);
  let arcWant = 0;

  const listCache = [[], []]; for (const s of spots) listCache[s.station].push(s);
  const goalOut = { kind: 'target', id: null, pos: null, r: 1, left: 0 };
  const api = {
    group: grp,
    activate(st) { if ((st ? 1 : 0) !== station) visits++; station = st ? 1 : 0; rnd = mulberry32((seed0 ^ 0x5a17) + visits * 7919); pend.length = 0; last = -1; for (const s of spots) { s.active = s.done = false; if (s.mode !== 1) s.mode = s.brk > 0 ? 2 : 0; } tUp = tw('targetsUp'); layout(); // the nearest ones first; seeded picks once every target here was hit
      const n = Math.min(Math.round(tUp), listCache[station].length); if (n > 0) light(listCache[station][0]); if (n > 1) light(listCache[station][1]); let guard = 0; while (upCount() < n && guard++ < 20) api.pickNext(true);
      beacons.forEach((B, i) => { B.active = i !== station; }); },
    reseed(n) { seed0 = n | 0; visits = 0; for (const s of spots) { s.brk = s.wave = s.mode = s.hx = s.hy = 0; } api.activate(station); for (const s of spots) s.act = s.active ? 1 : 0; },
    list: () => listCache[station], get: byId, get station() { return station; },
    // What to shoot next: the closest target not hit yet on this visit, then the beacon. {kind, id, pos, r, left}
    goal() { let g = null, left = 0; for (const s of listCache[station]) if (!s.done) { left++; if (s.active && !g) g = s; } // lists run near to far
      goalOut.left = left; if (left) { if (!g) return null; goalOut.kind = 'target'; goalOut.id = g.id; goalOut.pos = g.pos; goalOut.r = g.r; } else { const B = beacons[1 - station]; goalOut.kind = 'beacon'; goalOut.id = 'beacon'; goalOut.pos = B.pos; goalOut.r = B.r || BR; } return goalOut; },
    pickNext(force) { // lights one free spot; returns its id or null (safe to call twice)
      if (upCount() >= Math.round(tw('targetsUp'))) return null; let n = 0; const L = listCache[station]; let open = false; for (const s of L) if (!s.done) { open = true; if (!s.active && s.mode !== 1) { light(s); return s.id; } } if (open) return null; // hit ones stay dark until the island is cleared
      for (const s of L) if (!s.active && s.id !== last && s.mode !== 1) n++; if (!n) return null; let k = Math.floor(rnd() * n); for (const s of L) if (!s.active && s.id !== last && s.mode !== 1 && k-- === 0) { light(s); return s.id; } return null; },
    hit(id, pos, score) { const s = byId(id); if (!s || !s.active) return false; s.active = false; s.done = true; s.mode = 1; s.brk = 0; s.wave = 0.0001; s.delay = 0.10; s.score = score || 1; last = id;
      a.crossVectors(up, s.normal).normalize(); b.crossVectors(s.normal, a); if (pos) c.copy(pos).sub(s.pos); else c.set(0, 0, 0); s.hx = c.dot(a) / s.r; s.hy = c.dot(b) / s.r; slots(true); pend.push(3); return true; },
    beacon: i => beacons[i],
    showArc(pts, power = 0) { if (!pts || pts.length < 2) { arcWant = 0; return; } arcWant = 1; const n = Math.min(ND, 30), M = pts.length - 1, ph = ((ctx.rt ?? ctx.time ?? 0) * 0.9) % 1, A = aP.array; // dots drift along the path
      for (let i = 0; i < n; i++) { const t = (i + ph) / n, f = t * M, k = Math.min(M - 1, Math.floor(f)), e = f - k, p = pts[k], r = pts[k + 1]; A[i * 4] = p.x + (r.x - p.x) * e; A[i * 4 + 1] = p.y + (r.y - p.y) * e; A[i * 4 + 2] = p.z + (r.z - p.z) * e; A[i * 4 + 3] = t; } arc.count = n; aP.needsUpdate = true; aMat.uniforms.uPower.value = power; },
    setTier(t) { for (const L of LOD) L.m.receiveShadow = L.post.receiveShadow = t >= 2; stones.receiveShadow = t >= 2; LOD[0].post.castShadow = t >= 1; lodTier = t; slots(); },
    update(dt) {
      if (tw('targetR') !== tR) layout(); if (tw('targetsUp') !== tUp) { tUp = tw('targetsUp'); while (upCount() > Math.round(tUp)) { const s = spots.filter(x => x.active).pop(); s.active = false; } while (upCount() < Math.round(tUp) && api.pickNext()); }
      for (let i = pend.length - 1; i >= 0; i--) if ((pend[i] -= dt) <= 0) { pend.splice(i, 1); api.pickNext(); }
      if (!pend.length && upCount() < Math.round(tUp)) api.pickNext(); // a disc that was still broken when its turn came
      slots();
      for (const s of spots) { const k = s.idx;
        if (s.wave > 0) { s.wave += dt; if (s.wave > 0.5) s.wave = 0; }
        if (s.mode === 1) { if (s.delay > 0) { s.delay -= dt; if (s.delay <= 0) { s.brk = 0.001; ctx.api?.archer?.clearStuck?.(s.pos, s.r * 1.25); } } else { s.brk += dt; if (s.brk > 1.7) { s.brk = 1.7; s.mode = 3; s.rest = 5; } } }
        else if (s.mode === 2) { s.brk -= dt * (0.35 + 1.1 * Math.min(1, s.brk)); if (s.brk <= 0.004) { s.brk = 0; s.mode = 0; s.wave = 0.0001; } }
        else if (s.mode === 3) { s.rest -= dt; if (s.rest <= 0) { s.mode = 2; s.brk = 1.5; } } // dark disc grows back after a while
        const want = s.active || (s.mode === 1 && s.brk === 0) ? 1 : 0; s.act += (want - s.act) * Math.min(1, dt * (want ? 4 : 7));
        if (s.slot >= 0) { const A = LOD[s.lod].iSt.array, j = s.slot * 4; A[j] = s.brk; A[j + 1] = s.act; A[j + 2] = (k * 0.37) % 1; A[j + 3] = s.wave; } iA.array[k] = s.shown ? s.act * (s.brk > 0 ? 0 : 1) : 0; }
      LOD[0].iSt.needsUpdate = LOD[1].iSt.needsUpdate = iA.needsUpdate = true;
      for (const B of beacons) { B.on += ((B.active ? 1 : 0) - B.on) * Math.min(1, dt * 2); iOn.array[B.island] = B.on; } iOn.needsUpdate = true;
      const u = aMat.uniforms.uA; u.value += (arcWant - u.value) * Math.min(1, dt * 12); arc.visible = u.value > 0.01;
    },
    dispose() { scene.remove(grp); grp.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); },
  };
  api.activate(ctx.station || 0); for (const s of spots) s.act = s.active ? 1 : 0; for (const B of beacons) B.on = B.active ? 1 : 0; api.update(0);
  return api;
}

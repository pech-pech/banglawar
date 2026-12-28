// Green fields, the living part (owner FIELD): meadow ground, grass, wildflowers, seeds, butterflies, light beams.
// Everything shades itself from the atmos uniforms: no shadow map, no mirror. Walls, frames, trees and sky are fieldset.js.
import * as THREE from 'three';
import { mulberry32, noise2, clamp, BIG, YARD } from './layout.js';
import { spread } from './spread.js';
import { V, lerp, CZ, HX, HZ, hAt, LAND, SHADE, NSHADE, noiseTex } from './field-land.js';

const FULL = [17000, 17000, 11000], ROOM_FOR = 1.6;           // blades per patch at tier 2, tweak 1. Far patch: 1 triangle a blade, others 3
const MOCK = [28000, 28000, 16000];                           // the look was tuned with this many: fewer blades grow wider
const TIER = [.44, .44, 1, 1.25], BEAMS = [6, 7, 10, 12];
// ground home and air home of the three patches: tile size, blade half width
const NEAR = [8.5, 23, 80], HIGH = [28, 56, 118], WN = [.0058, .0135, .042], WH = [.0100, .0230, .070];

const AIR = /* glsl */`
uniform vec4 uArrow, uHit, uLag; uniform float uWind;
float wind(vec2 p){ return gustAt(p, uTime)*uWind; }
float ringAt(vec2 p){ float x = (length(p-uHit.xz) - .2 - uHit.w*6.5)/(.55+uHit.w*.5); return exp(-x*x - uHit.w*1.7); }
// xy: away from the arrow, its wake and the ring of the last break. z: ring, 0..1
vec3 push(vec2 p){
  vec2 a = uArrow.xz, ab = uLag.xy-a; float s = clamp(dot(p-a,ab)/max(dot(ab,ab),1e-4),0.,1.); vec2 d = p-a-ab*s; float l = length(d);
  vec2 o = d/max(l,.12)*exp(-l*l*1.3)*(1.-.8*s)*uArrow.w*1.7;
  float q = ringAt(p); vec2 h = p-uHit.xz; return vec3(o + h/max(length(h),.1)*q*1.5, q); }
vec2 soft(vec2 l){ return l/sqrt(1.+.36*dot(l,l)); }        // a blade never folds under the ground
`;
// admin default until atmos.js has its own fields light
const GAP = /* glsl */`
float fieldGap(vec3 p){ vec2 q = p.xz - uSunDir.xz*(p.y/uSunDir.y), a = normalize(uSunDir.xz); float u = q.x*a.y - q.y*a.x + uTime*.10, v = dot(q,a); u += 1.1*sin(v*.085+1.3) + .5*sin(v*.21);
  float g = .5+.36*sin(u*.62+.9)+.20*sin(u*1.27+2.1+v*.03)+.11*sin(u*2.9+1.-v*.05)+.20*sin(v*.16+u*.22+2.6); return smoothstep(.34,.86,g); }`;

export function createField(ctx) {
  const { scene, U } = ctx, A = ctx.api.atmos, rnd = mulberry32(4242), G = new THREE.Group(); G.name = 'field'; scene.add(G);
  const uNo = { value: noiseTex() }, uBlk = { value: Array.from({ length: NSHADE }, () => new THREE.Vector4()) }, uLag = { value: new THREE.Vector4() }, uWind = { value: 1 }, uBeam = { value: 1 };
  const LIB = A.ATMOS_GLSL + (A.ATMOS_GLSL.includes('float fieldGap') ? '' : GAP) + '\nuniform sampler2D uNo;\n';
  const shader = (vs, fs, o = {}, u = {}) => new THREE.ShaderMaterial({ uniforms: { ...A.atmosUniforms(ctx), uNo, uBlk, uLag, uWind, uArrow: U.uArrow, uHit: U.uHit, ...u }, vertexShader: LIB + LAND + SHADE + AIR + vs, fragmentShader: LIB + fs, ...o });
  const put = (g, m, o = {}) => { const q = new THREE.Mesh(g, m); q.frustumCulled = false; q.matrixAutoUpdate = false; Object.assign(q, o); G.add(q); return q; };
  let flowerG, seedG, beamG, beamM;

  /* ---------- ground ---------- */
  { const n = 76, g = new THREE.PlaneGeometry(1, 1, n, n), P = g.attributes.position, N = g.attributes.normal, w = (u) => { const a = Math.abs(u); return Math.sign(u) * (a * 42 + a ** 4 * 125); };
    for (let i = 0; i < P.count; i++) { const x = w(P.getX(i) * 2), z = CZ - w(P.getY(i) * 2), e = .4, nv = V(hAt(x - e, z) - hAt(x + e, z), 2 * e, hAt(x, z - e) - hAt(x, z + e)).normalize(); P.setXYZ(i, x, hAt(x, z), z); N.setXYZ(i, nv.x, nv.y, nv.z); }
    put(g, shader('varying vec3 vP, vN; void main(){ vP = position; vN = normal; gl_Position = projectionMatrix*viewMatrix*vec4(position,1.); }', LAND + SHADE + AIR + /* glsl */`
varying vec3 vP, vN;
void main(){ vec2 p = vP.xz; float yd = yardD(p), in_ = 1.-smoothstep(-.02,.25,yd), dist = length(cameraPosition-vP), g = mix(wind(p), .35, smoothstep(26.,85.,dist)), ring = ringAt(p); vec3 n = normalize(vN);
  float n1 = texture2D(uNo,p*.021).r, n2 = texture2D(uNo,p*.093+.3).r, f1 = texture2D(uNo,mat2(.8,.6,-.6,.8)*p*.47).b, f2 = texture2D(uNo,mat2(.6,-.8,.8,.6)*p*vec2(1.7,.9)).b;
  vec3 lawn = mix(vec3(.052,.128,.020), vec3(.105,.205,.030), n2*.65+n1*.35); lawn *= (.50+1.0*mix(.5,mix(f1,f2,.5),.8+smoothstep(60.,8.,dist)*.35))*(.84+.40*g);
  float str = smoothstep(-.35,.35,sin(p.x*1.885+.25*sin(p.y*.4))); lawn *= .90+.20*str;                       // mown lanes, faint
  lawn = mix(lawn, vec3(.10,.17,.04), .5*smoothstep(.62,.82,texture2D(uNo,p*.16+.6).r));                     // clover
  vec3 mead = mix(vec3(.050,.120,.018), vec3(.135,.215,.034), n1); mead = mix(mead, vec3(.20,.225,.055), .55*smoothstep(.5,.8,n2)); mead *= .66+.5*f1; mead *= (.76+.70*g)*mix(.42,1.,smoothstep(3.,22.,dist));
  vec3 al = mix(mead, lawn, in_)*mix(1., .62, smoothstep(.75,.45,yd)*step(.02,yd))*(1.+.8*ring);
  vec3 L = sunAt(vP)*wallShade(vP)*uSunCol*max(dot(n,uSunDir),0.) + glowAt(vP,n), sc = uSunCol/uSunCol.g;
  float lo = min(L.r/sc.r, min(L.g/sc.g, L.b/sc.b));
  vec3 c = al*(L + mix(uGndCol,uSkyCol,n.y*.5+.5)) + max(L - lo*sc, 0.)*.157;                                // the glass pictures stay colourful on green
  gl_FragColor = vec4(applyFog(c, vP, cameraPosition), 1.); }`)).name = 'ground'; }

  /* ---------- grass: three nested patches. Every blade has two homes, near the lens and seen from the air ----------
     Homes are fixed spots in the world; when the lens dives, a blade shrinks at one home and grows at the other, each at
     its own moment. So nothing slides and nothing pops. */
  const patches = FULL.map((full, i) => {
    const cap = Math.ceil(full * ROOM_FOR), g = new THREE.InstancedBufferGeometry(), far = i === 2;
    g.setAttribute('position', new THREE.Float32BufferAttribute(far ? [-1, 0, 0, 1, 0, 0, 0, 1, 0] : [-1, 0, 0, 1, 0, 0, -.72, .5, 0, .72, .5, 0, 0, 1, 0], 3)); g.setIndex(far ? [0, 1, 2] : [0, 1, 2, 2, 1, 3, 2, 3, 4]);
    // R2 sequence: any first n blades cover the tile evenly, so the amount can change freely
    const a = new Float32Array(cap * 4), j = .9 / Math.sqrt(full); for (let k = 0; k < cap; k++) { a[k * 4] = (.5 + k * .7548776662466927 + rnd() * j) % 1; a[k * 4 + 1] = (.5 + k * .5698402909980532 + rnd() * j) % 1; a[k * 4 + 2] = rnd(); a[k * 4 + 3] = rnd(); }
    g.setAttribute('aR', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = full;
    // uN, uA: centre x, centre z, tile, inner patch tile. uN0, uA0: centre of the inner patch
    const u = { uN: { value: new THREE.Vector4(0, 0, 1, 0) }, uA: { value: new THREE.Vector4(0, 0, 1, 0) }, uN0: { value: new THREE.Vector2() }, uA0: { value: new THREE.Vector2() }, uW: { value: new THREE.Vector3() } };
    const m = shader(/* glsl */`
attribute vec4 aR; uniform vec4 uN, uA; uniform vec2 uN0, uA0; uniform vec3 uW; varying vec3 vC; varying float vX;
void main(){ float r = aR.z, r2 = aR.w, hk = clamp(uW.z*1.9 - fract(r*7.31+r2*3.7)*.9, 0., 1.); bool air = hk > .5;
  gl_Position = vec4(2.,2.,2.,1.); vC = vec3(0.); vX = 0.;
  vec4 T = air ? uA : uN; vec2 C0 = air ? uA0 : uN0; float S = T.z, In = T.w;
  vec2 p = aR.xy*S; p += S*floor((T.xy-p)/S + .5);
  float yd = yardD(p), dC = max(abs(p.x-T.x), abs(p.y-T.y)), in_ = step(yd,.001);
  float fade = smoothstep(0.,1.,abs(hk*2.-1.))*(1.-smoothstep(.40*S,.5*S,dC + r*.06*S));
  if (In > 0.) fade *= smoothstep(In*.40,In*.5,max(abs(p.x-C0.x),abs(p.y-C0.y)) + r*.06*In);
  if (yd > .001 && yd < .56 + .1*r && p.y < 15.45) return;                                                    // under the walls
  if (in_ > .5) fade *= smoothstep(15.,9.,cameraPosition.y);
  if (fade < .02) return;
  float y0 = hAt(p); vec3 root = vec3(p.x,y0,p.y); vec4 cl = projectionMatrix*viewMatrix*vec4(root,1.);
  if (cl.w < -1. || abs(cl.x) > cl.w+2.5 || cl.y > cl.w+2. || cl.y < -cl.w-3.5) return;                       // out of the picture: no light maths
  float n1 = textureLod(uNo,p*.021,0.).r, n2 = textureLod(uNo,p*.093+.3,0.).r;
  float H = mix((.38+.62*n2+.34*r)*smoothstep(.52,1.5,yd+.35*r), (.055+.07*r)*(In>0.?1.45:1.), in_);
  H *= mix(1., .6, smoothstep(6.,1.,yd)*(1.-in_));                                                            // lower by the wall, so the yard stays readable
  for (int i=0;i<${NSHADE};i++){ if (uBlk[i].z <= 0.) continue; vec2 q = abs(p-uBlk[i].xy-uBlk[i].zw*.5)-uBlk[i].zw*.5; float m = max(q.x,q.y); if (m < 0.) return; if (m < .12) H *= 2.2; }
  if (in_ > .5) { float e = min(${YARD.x1}.-abs(p.x), p.y+${-YARD.z0}); H *= 1. + 2.6*smoothstep(.40,.0,e+.25*r)*step(.35,r2); }   // unmown fringe at the wall foot
  vec3 ps = push(p); H *= fade*(1. + ps.z*mix(.45,1.3,in_)); if (H < .004) return;
  vec2 tc = normalize(cameraPosition.xz-p+1e-4); float an = r2*6.283;
  vec2 sd = normalize(vec2(-tc.y,tc.x)*1.15 + vec2(cos(an),sin(an))*.8);
  float g = wind(p), t = position.y, dist = length(cameraPosition-root);
  vec2 lean = vec2(cos(an*3.),sin(an*3.))*(.22+.2*r) + vec2(.94,.34)*(.10 + 1.35*g + .11*uWind*sin(uTime*(4.+3.*r)+an*3.)*(.4+g)); lean *= mix(1.,.55,in_); lean = soft(lean + ps.xy);
  float w = max((air?uW.y:uW.x)*(.7+.6*r)*mix(1.,.72,in_), dist*.00085)*smoothstep(0.,.35,fade);
  vec3 q = root; q.xz += sd*position.x*w + lean*H*t*t; q.y += H*t*(1.-.30*dot(lean,lean)*t);
  vec3 Vv = normalize(q-cameraPosition), sun = atmWindow(q)*wallShade(q)*uSunCol; float fw = pow(max(dot(Vv,uSunDir),0.),3.), gl = min(g,1.3);
  vec3 lo = mix(vec3(.030,.085,.012), vec3(.065,.13,.020), n1), tip = mix(vec3(.075,.205,.030), vec3(.21,.31,.055), clamp(n1*.75+n2*.35+r*.5-.38,0.,1.)); tip = mix(tip, vec3(.36,.33,.12), .5*step(.86,r2)*(1.-in_));
  if (in_ > .5) { lo = mix(vec3(.05,.12,.02), vec3(.09,.18,.03), n2); tip = lo*2.1; lo *= mix(1.25,1.7,smoothstep(3.,9.,dist)); }
  vec3 alb = mix(lo, tip, t*t*.6+t*.4); float ao = mix(mix(mix(.16,1.,t), .85+.35*t, in_), .56+.48*t, hk*(1.-in_)), nl = .42 + .30*dot(normalize(vec3(sd.y,.9,-sd.x)),uSunDir);
  vC = alb*ao*(sun*(nl*(.66+.75*gl) + gl*.14*t) + mix(uGndCol,uSkyCol,.35+.5*t)) + vec3(.62,.80,.10)*tip*.85*sun*fw*t*(.50+1.05*gl)*(.6+.8*r)*(1.-.55*in_) + sun*vec3(.10,.10,.06)*gl*t*t*(1.-in_)*1.35;
  vC += alb*(glowAt(q,vec3(0.,1.,0.)) + sun*ps.z*.6*t); vC = applyFog(vC,q,cameraPosition); vX = position.x;
  gl_Position = projectionMatrix*viewMatrix*vec4(q,1.); }`, 'varying vec3 vC; varying float vX; void main(){ gl_FragColor = vec4(vC*(.90+.16*smoothstep(.0,.6,abs(vX))),1.); }', { side: THREE.DoubleSide }, u);
    put(g, m).name = 'grass' + i; return { u, g, cap, wide: 1 };
  });

  /* ---------- wildflowers ---------- */
  { const n = 2400, g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(2, 2); g.index = q.index; g.setAttribute('position', q.attributes.position); const a = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) { let x, z, d; for (let t = 0; ; t++) { x = (rnd() - .5) * (BIG ? 90 : 64); z = BIG ? 30 - rnd() * 112 : 24 - rnd() * 74; d = Math.hypot(Math.max(Math.abs(x) - HX, 0), Math.max(Math.abs(z - CZ) - HZ, 0)); if (d >= .9 && (t > 9 || noise2(x * .22 + 50, z * .22 + 50, 3) >= .5)) break; } a.set([x, z, rnd(), rnd()], i * 4); }
    g.setAttribute('aR', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = n;
    flowerG = g; put(g, shader(/* glsl */`attribute vec4 aR; varying vec2 vU; varying vec3 vC,vL; varying float vN;
void main(){ vec2 p = aR.xy; float r = aR.z, g = wind(p), H = .42+.34*r; vec3 ps = push(p); H *= mix(.62,1.,smoothstep(1.,6.,yardD(p))); vec2 lean = soft(vec2(.94,.34)*(.1+.8*g)+vec2(cos(r*40.),sin(r*40.))*.2+ps.xy); H *= 1.+.4*ps.z;
  vec3 c = vec3(p.x+lean.x*H, hAt(p)+H*(1.-.25*dot(lean,lean)), p.y+lean.y*H); float d = length(cameraPosition-c), s = max(.045+.03*aR.w, d*.0021);
  vec3 f = normalize(mix(normalize(cameraPosition-c), vec3(.1,1.,.1), .45)), x = normalize(cross(vec3(0.,1.,.01),f)), y = cross(f,x); vec3 q = c+(x*position.x+y*position.y)*s; vU = position.xy; vN = 5.+floor(aR.w*3.99);
  vC = r<.36?vec3(.86,.86,.78):r<.62?vec3(.92,.66,.12):r<.80?vec3(.32,.42,.88):r<.92?vec3(.80,.40,.52):vec3(.85,.24,.10); vL = atmWindow(c)*wallShade(c)*uSunCol*(.34+.5*pow(max(dot(normalize(c-cameraPosition),uSunDir),0.),3.))+uSkyCol*.6; if (yardD(p)<.8) q = vec3(0.,-9.,0.);
  gl_Position = projectionMatrix*viewMatrix*vec4(q,1.); }`, /* glsl */`varying vec2 vU; varying vec3 vC,vL; varying float vN;
void main(){ float r = length(vU), a = atan(vU.y,vU.x), e = .62+.36*abs(cos(a*vN*.5)); if (r>e) discard; vec3 c = mix(vC, vC*.6, smoothstep(.6,.1,r)); if (r<.24) c = vec3(.75,.45,.06); gl_FragColor = vec4(c*vL*(.8+.2*cos(a*vN)),1.); }`, { side: THREE.DoubleSide })); }

  /* ---------- drifting seeds, butterflies ---------- */
  { const n = 240, g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(2, 2); g.index = q.index; g.setAttribute('position', q.attributes.position); const a = new Float32Array(n * 4); for (let i = 0; i < a.length; i++) a[i] = rnd(); g.setAttribute('aR', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = n;
    seedG = g; put(g, shader(/* glsl */`attribute vec4 aR; varying vec2 vU; varying vec3 vC; varying float vA; void main(){ vec3 p = vec3(mod(aR.x*${BIG ? '44.+uTime*(.5+.5*aR.w),44.)-22.' : '34.+uTime*(.5+.5*aR.w),34.)-17.'}, .5+aR.y*5.5+.4*sin(uTime*.5+aR.w*20.), mod(aR.z*${BIG ? '68.+uTime*.22,68.)-50.' : '36.+uTime*.22,36.)-18.'}); { float yin = smoothstep(${BIG ? '19.4,17.3' : '7.4,5.3'},abs(p.x))*smoothstep(${BIG ? '-49.5,-47.' : '-9.5,-7.'},p.z); p.y = mix(p.y, .35+p.y*.21, yin); }   /* lens and arrow air stays clear */
  float d = length(cameraPosition-p), s = max(.028+.022*aR.w, d*.0014); vec3 r = vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]), u = vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]); vU = position.xy; float hi = smoothstep(14.,6.,cameraPosition.y); vA = smoothstep(.6,2.,d)*mix(.35,1.,hi); vC = uSunCol*fieldGap(p)*(.10+.5*pow(max(dot(normalize(p-cameraPosition),uSunDir),0.),4.))+uSkyCol*.15; gl_Position = projectionMatrix*viewMatrix*vec4(p+(r*position.x+u*position.y)*s,1.); }`,
      'varying vec2 vU; varying vec3 vC; varying float vA; void main(){ float r=length(vU), a=atan(vU.y,vU.x), m=smoothstep(1.,.1,r)*(.35+.65*pow(abs(cos(a*4.)),3.)); m=max(m,smoothstep(.28,.1,r)); gl_FragColor=vec4(vC*m*vA,1.); }', { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), { renderOrder: 10 }); }
  { const n = 14, g = new THREE.InstancedBufferGeometry(), a = new Float32Array(n * 4); g.setAttribute('position', new THREE.Float32BufferAttribute([0, -1, 0, 1.25, -1, 0, 1.25, 1, 0, 0, 1, 0, 0, -1, 0, -1.25, -1, 0, -1.25, 1, 0, 0, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3, 4, 6, 5, 4, 7, 6]); for (let i = 0; i < a.length; i++) a[i] = rnd(); g.setAttribute('aR', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = n;
    put(g, shader(/* glsl */`attribute vec4 aR; varying vec2 vU; varying vec3 vC; void main(){ float t=uTime*(.35+.2*aR.w)+aR.x*20.; float sd = aR.x<.5?-1.:1.; vec3 c = vec3(sd*(6.6+2.4*aR.y)+1.1*sin(t), 1.15+.5*aR.w+.3*sin(t*2.3), 14.-19.*aR.z+1.3*cos(t*.8)); if (aR.z > .72) c = vec3(sd*(1.5+1.2*aR.y)+.4*sin(t), .75+.45*aR.w+.15*sin(t*2.3), 16.1+.3*cos(t*.8));${BIG ? ' else { c.x += sd*12.; c.z = 15.5-(15.5-c.z)*2.818; }' : ''} float f = sin(uTime*(11.+5.*aR.w)+aR.y*9.)*.9+.35; float yaw=t*1.2; vec3 q = vec3(position.x*cos(f), abs(position.x)*sin(f), position.y*.9)*.085; q.xz = mat2(cos(yaw),sin(yaw),-sin(yaw),cos(yaw))*q.xz; vU = position.xy; vec3 k = aR.w<.4?vec3(.95,.92,.80):aR.w<.7?vec3(.30,.50,.92):vec3(.98,.68,.16); vC = k*(uSunCol*.10+uSkyCol*.35); gl_Position = projectionMatrix*viewMatrix*vec4(c+q,1.); }`,
      'varying vec2 vU; varying vec3 vC; void main(){ vec2 u=vec2(abs(vU.x),vU.y); float a=length((u-vec2(.60,.36))*mat2(.86,.5,-.5,.86)/vec2(.66,.44)), b=length((u-vec2(.40,-.42))/vec2(.38,.44)), e=min(a,b), bd=max(u.x*14.,abs(u.y)*1.7); if (min(e,bd)>1.) discard; vec3 c=vC*mix(1.,.10,smoothstep(.70,.88,e))*mix(1.,.55,smoothstep(.4,.0,e)); if (bd<1.) c=vec3(.02); gl_FragColor=vec4(c,1.); }', { side: THREE.DoubleSide })); }

  /* ---------- light beams: soft ribbons along the sun, one draw. First ones matter most, low tiers draw fewer ---------- */
  { const at = [[-6.5, -8.5, 1.5], [3.4, -15, 1.8], [8.6, -11, 1.2], [-11.5, -3, 1.9], [-4.6, 6, 1.1], [4.2, 3.5, 1.0], [-1.6, -2.8, 1.0], [-17, -22, 2.8], [12.5, -26, 3], [18, -14, 2.4], [-3, -32, 3.2], [22, -40, 4]].map(([x, z, w]) => [...spread(x, z), w]);
    const g = beamG = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0], 3)); g.setIndex([0, 1, 2, 2, 1, 3]); g.setAttribute('aB', new THREE.InstancedBufferAttribute(new Float32Array(at.flat()), 3)); g.instanceCount = at.length;
    beamM = put(g, shader(/* glsl */`attribute vec3 aB; uniform float uBeam; varying vec2 vU; varying float vA, vS; varying vec3 vP;
void main(){ float hi = smoothstep(4.,16.,cameraPosition.y), ph = aB.x*1.7+aB.y; vec2 at = aB.xy + vec2(1.,.25)*1.3*sin(uTime*.09+ph);
  vec3 p = vec3(at.x, hAt(at)-.2, at.y) + uSunDir*position.y*34., x = normalize(cross(uSunDir, cameraPosition-p)); p += x*position.x*aB.z*(1.+.25*position.y); vU = position.xy; vP = p; vS = aB.x*.37;
  vA = uBeam*(.78+.22*sin(uTime*.35+ph))*mix(.150,.092,hi)*mix(1.,.62,step(1.9,aB.z)); gl_Position = projectionMatrix*viewMatrix*vec4(p,1.); }`, /* glsl */`
varying vec2 vU; varying float vA, vS; varying vec3 vP;
void main(){ float e = 1.-vU.x*vU.x; e *= e; float st = texture2D(uNo, vec2(vU.x*.23+vS, vU.y*.05+uTime*.004)).r, d = texture2D(uNo, vP.xy*.07+uTime*.01).r, l = length(vP-cameraPosition); vec3 rd = (vP-cameraPosition)/l;
  float a = e*(.38+1.2*smoothstep(.38,.72,st))*(.6+.8*d)*smoothstep(-.1,2.2,vP.y)*smoothstep(.9,.2,vU.y)*vA*smoothstep(1.5,7.,l);
  for (int i=0;i<4;i++) a *= 1.-.8*uDiscY[i].w*(1.-smoothstep(.9,2.,length(cross(uDisc[i].xyz-cameraPosition,rd))/max(uDisc[i].w,.01)));     // light parts round a disc
  gl_FragColor = vec4(uSunCol*vec3(1.,1.02,.95)*a, 1.); }`, { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }, { uBeam }), { renderOrder: 8 }); beamM.name = 'beams'; }

  /* ---------- live ---------- */
  function shade() { const b = ctx.stage?.blocks || []; for (let i = 0; i < NSHADE; i++) { const q = b[i]; if (q) uBlk.value[i].set(q.x, q.z, q.w, q.h); else uBlk.value[i].set(0, 0, 0, 0); } }
  shade(); ctx.bus.on('stage', shade);

  let tier = ctx.tier ?? 2, amount = -1;
  function amountOf() {
    amount = ctx.tw('grass') ?? 1; const k = (TIER[tier] ?? 1) * amount;
    patches.forEach((p, i) => { const n = p.g.instanceCount = Math.min(p.cap, FULL[i] * k | 0); p.wide = Math.min(2.2, Math.sqrt(MOCK[i] / n)); });
    flowerG.instanceCount = tier < 2 ? 1300 : 2400; seedG.instanceCount = tier < 2 ? 130 : 240; beamG.instanceCount = BEAMS[tier] ?? 10;
  }
  const f = V();
  function follow() {
    const c = ctx.camera, y = Math.max(c.position.y, 1); c.getWorldDirection(f);
    const h = Math.hypot(f.x, f.z) || 1, dx = f.x / h, dz = f.z / h, k = clamp((y - 3) / 14, 0, 1), ahead = f.y < -.2 ? Math.min(y / -f.y * h, 26) : 8;
    for (let i = 0; i < 3; i++) { const p = patches[i], q = patches[i - 1], u = p.u, a = NEAR[i] * .4, b = Math.min(ahead + i * 9, HIGH[i]);
      u.uN.value.set(c.position.x + dx * a, c.position.z + dz * a, NEAR[i], i ? NEAR[i - 1] : 0); u.uA.value.set(c.position.x + dx * b, c.position.z + dz * b, HIGH[i], i ? HIGH[i - 1] : 0);
      if (q) { u.uN0.value.set(q.u.uN.value.x, q.u.uN.value.y); u.uA0.value.set(q.u.uA.value.x, q.u.uA.value.y); }
      u.uW.value.set(WN[i] * p.wide, WH[i] * p.wide, k); }
  }
  let cut = false; ctx.bus.on('portal', () => { cut = true; });      // no wake across a portal jump
  function update(dt = 0) {
    if (ctx.tw('grass') !== amount) amountOf();
    uWind.value = ctx.tw('wind') ?? 1; uBeam.value = ctx.tw('beams') ?? 1; beamM.visible = uBeam.value > 0;
    const a = U.uArrow.value, l = uLag.value, far = Math.hypot(a.x - l.x, a.z - l.y), e = cut || a.w < .02 || far > 9 ? 1 : 1 - Math.exp(-dt * 3.2);   // the wake closes behind the arrow
    l.x += (a.x - l.x) * e; l.y += (a.z - l.y) * e; cut = false;
    follow();
  }
  amountOf(); update();
  return { update, setTier(t) { tier = t; amountOf(); }, follow };
}

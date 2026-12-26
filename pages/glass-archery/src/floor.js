// Wet flagstone floor of the Wrenlight glasshouse (maker M). One plane, one planar mirror pass.
// Bake once at load (GPU): slabs, moss, brass inlay, water level -> 2 mipmapped textures. All else is the shader.
import * as THREE from 'three';
import { AH, YARD, mulberry32 } from './layout.js';

// Baked area: x -7..7, z -8..24 (the 22 m yard, its walls and the lens ground); mirrored repeat beyond (planted aisles, far apron).
const BX = 7, BZ0 = -8, BZ1 = 24, BW = 2 * BX, BL = BZ1 - BZ0;   // square texels at res W x H (93 per metre)
const UVW = `p.xz-vec2(${(-BX).toFixed(1)},${BZ0.toFixed(1)}))/vec2(${BW.toFixed(1)},${BL.toFixed(1)})`;
const MID = (YARD.z0 + YARD.z1) / 2, HZ = YARD.h / 2;
const INLAY = 7.2;          // metres across the inlay canvas
const SLOTS = 8, PEND = 24;

/* ---------- shared GLSL ---------- */
const NOISE = /* glsl */`
float flH(ivec2 p, int s){ uint h = uint(p.x)*374761393u + uint(p.y)*668265263u + uint(s)*1274126177u; h = (h^(h>>13))*1274126177u; h ^= h>>16; h *= 2246822519u; return float((h^(h>>13)) & 0xffffffu)/16777215.0; }
float flN(vec2 p, int s){ vec2 i=floor(p), f=p-i; f=f*f*f*(f*(f*6.-15.)+10.); ivec2 k=ivec2(i);
  return mix(mix(flH(k,s),flH(k+ivec2(1,0),s),f.x), mix(flH(k+ivec2(0,1),s),flH(k+ivec2(1,1),s),f.x), f.y); }
float flF(vec2 p, int o, int s){ float v=0.,a=.5,t=0.; for(int i=0;i<o;i++){ v+=a*flN(p,s+i); t+=a; p=mat2(1.6,1.2,-1.2,1.6)*p+3.7; a*=.5; } return v/t; }
`;
// Slab layout. Returns (distance to joint in m, id a, id b, tone)
const SLABS = /* glsl */`
float flB(int i, int s, float h, float j){ return (float(i) + (flH(ivec2(i,s),91)-.5)*j)*h; }
vec4 flSlab(vec2 p){
  vec2 w = p + (vec2(flN(p*1.7,11),flN(p*1.7,12))-.5)*.07 + (vec2(flN(p*7.,13),flN(p*7.,14))-.5)*.022;
  float r = length(w);
  if (r < 2.97) {                                           // the compass court: stones cut as a wheel
    float R0, R1; int n, ring;
    if (r < .74) return vec4(.74-r, .37, .61, flH(ivec2(3,9),5));
    if (r < 1.62) { R0=.74; R1=1.62; n=8; ring=1; } else if (r < 2.6) { R0=1.62; R1=2.6; n=16; ring=2; } else { R0=2.6; R1=2.97; n=24; ring=3; }
    float a = atan(w.y, w.x)/6.2831853*float(n) + float(ring)*.5; float k = floor(a), f = a-k;
    int id = int(mod(k, float(n)));
    float d = min(min(r-R0, R1-r), min(f,1.-f)*6.2831853*r/float(n));
    return vec4(d, flH(ivec2(id,ring),21), flH(ivec2(id,ring),22), flH(ivec2(id,ring),23));
  }
  const float RH=.86, CW=1.12;
  int i = int(floor(w.y/RH)); if (w.y < flB(i,1,RH,.42)) i--; else if (w.y >= flB(i+1,1,RH,.42)) i++;
  float z0=flB(i,1,RH,.42), z1=flB(i+1,1,RH,.42);
  float x = w.x + flH(ivec2(i,7),31)*CW; int s = 40+i;
  int j = int(floor(x/CW)); if (x < flB(j,s,CW,.62)) j--; else if (x >= flB(j+1,s,CW,.62)) j++;
  float x0=flB(j,s,CW,.62), x1=flB(j+1,s,CW,.62);
  ivec2 id = ivec2(j,i); int sub = 0; float cut = flH(id,51);
  if (cut < .2) { float m = mix(z0,z1,.4+cut); if (w.y<m) z1=m; else { z0=m; sub=1; } }          // two short stones
  else if (cut > .86 && x1-x0 > .9) { float m = mix(x0,x1,.36+.2*(cut-.8)/.2); if (x<m) x1=m; else { x0=m; sub=2; } }
  vec2 hs = .5*vec2(x1-x0,z1-z0), q = abs(vec2(x,w.y)-.5*vec2(x0+x1,z0+z1)) - hs; float c = .035+.07*flH(id,52+sub);
  q += c; float d = -(min(max(q.x,q.y),0.) + length(max(q,0.)) - c);
  d = min(d, r-2.97);
  return vec4(d, flH(id,61+sub), flH(id,64+sub), flH(id,67+sub));
}
`;
const QUAD = 'varying vec2 vUv; void main(){ vUv = position.xy*.5+.5; gl_Position = vec4(position.xy,0.,1.); }';

const BAKE_H = /* glsl */`
varying vec2 vUv; uniform sampler2D tInlay; ${NOISE}${SLABS}
void main(){
  vec2 p = vec2(${(-BX).toFixed(1)},${BZ0.toFixed(1)}) + vUv*vec2(${BW.toFixed(1)},${BL.toFixed(1)});
  vec4 s = flSlab(p);
  float joint = smoothstep(.006,.034 + .03*flN(p*9.,71),s.x);           // worn, uneven arris
  float edge = smoothstep(0.,.16,s.x);
  float h = (s.y-.5)*.007;                                              // stones sit a little proud or sunk
  h += dot(p-floor(p), vec2(s.z-.5,s.w-.5))*.005;                       // and lean
  h += (flF(p*2.1,4,81)-.5)*.018;                                       // foot-worn dish
  h += (flF(p*13.,3,86)-.5)*.0045;
  h -= pow(flN(p*31.,89),7.)*.005;                                      // pits
  h -= (1.-edge)*.0035;
  float cr = abs(flF(p*1.35+s.yz*9.,4,92)-.5); float crack = (s.w>.72?1.:0.)*(1.-smoothstep(.0,.009,cr))*edge;   // some stones cracked
  h -= crack*.006;
  float wd = min(p.y>${(YARD.z0 - .3).toFixed(1)}&&p.y<${(YARD.z1 + .3).toFixed(1)} ? abs(abs(p.x)-${YARD.x1.toFixed(1)}) : 9., abs(p.x)<${(YARD.x1 + .3).toFixed(1)} ? abs(p.y-(${YARD.z0.toFixed(1)})) : 9.);   // metres to the balustrade foot
  float foot = 1.-smoothstep(.05,.8,wd);
  float moss = smoothstep(.40,.60,flF(p*.9+4.,4,101)+.09*foot)*(1.-smoothstep(.0,.075,s.x+.05*(flN(p*22.,103)-.5)));
  h = mix(-.0125, h, joint) + moss*(.006+.005*flN(p*46.,104));
  vec2 iu = p/${INLAY.toFixed(1)}+.5; float brass = (all(greaterThan(iu,vec2(0.)))&&all(lessThan(iu,vec2(1.)))) ? texture2D(tInlay, vec2(iu.x,1.-iu.y)).r : 0.;
  vec2 b = abs(p-vec2(0.,${MID.toFixed(2)})); float bd = max(b.x-4.62,b.y-${(HZ - .38).toFixed(2)}); brass = max(brass, (1.-smoothstep(.012,.022,abs(bd)))+(1.-smoothstep(.005,.013,abs(bd+.085))));   // border fillets
  brass *= smoothstep(.14,.29,flF(p*3.3,3,111)); brass = clamp(brass,0.,1.);                // worn away in places
  h = mix(h, h*.5+.0012, brass*.8);
  gl_FragColor = vec4(h, moss, brass, joint*(1.-crack*.7));
}`;

const BAKE_A = /* glsl */`
varying vec2 vUv; uniform sampler2D tH; uniform vec2 uPx; uniform int uOut; ${NOISE}${SLABS}
void main(){
  vec2 p = vec2(${(-BX).toFixed(1)},${BZ0.toFixed(1)}) + vUv*vec2(${BW.toFixed(1)},${BL.toFixed(1)}); vec4 g = texture2D(tH,vUv); vec4 s = flSlab(p);
  float brass = g.b, moss = g.g, joint = g.a;
  if (uOut == 1) {
    vec2 e = uPx; float m = ${BW.toFixed(1)}*uPx.x;
    float dx = texture2D(tH,vUv+vec2(e.x,0.)).r-texture2D(tH,vUv-vec2(e.x,0.)).r, dz = texture2D(tH,vUv+vec2(0.,e.y)).r-texture2D(tH,vUv-vec2(0.,e.y)).r;
    vec2 n = -vec2(dx,dz)/(2.*m); n /= sqrt(1.+dot(n,n));
    float ro = .5 + .2*(flF(p*4.,3,121)-.5) + .16*(s.z-.5); ro = mix(.9,ro,joint); ro = mix(ro,.95,moss); ro = mix(ro,.34+.2*flN(p*8.,124),brass);
    gl_FragColor = vec4(n*.5+.5, ro, brass); return;
  }
  float t = s.w, u = s.y;
  vec3 c = mix(vec3(.105,.100,.125), vec3(.165,.135,.108), smoothstep(.25,.9,t));             // slate violet .. warm sandstone
  c = mix(c, vec3(.085,.105,.098), smoothstep(.72,.95,u)*.8);                                   // a few green slates
  c *= .58+.84*s.z;
  float f = flF(p*3.1+s.yz*7.,5,131); c *= .62+.8*f;
  c *= .86+.28*flN(p*38.,137);
  c = mix(c, c*vec3(1.35,1.12,.82), smoothstep(.55,.8,flF(p*1.3,3,141))*.6);                    // iron stain
  float li = smoothstep(.63,.7,flF(p*5.5,4,145))*smoothstep(.45,.7,flF(p*.7,2,149)); c = mix(c, vec3(.2,.21,.16), li*.45);
  c = mix(vec3(.022,.019,.018), c, .12+.88*joint);
  c = mix(c, mix(vec3(.020,.042,.010),vec3(.070,.105,.022),flN(p*27.,151)), moss*.92);
  c *= mix(.72,1.,smoothstep(0.,.13,s.x));
  float pat = flF(p*6.,4,155);
  c = mix(c, mix(vec3(.36,.215,.075), vec3(.09,.15,.12), smoothstep(.52,.74,pat)), brass);
  // water: level field minus height, so puddles lie in the low stones and follow the joints
  float lvl = (flF(p*.42+vec2(2.3,7.1),3,161)-.565)*.066 + (flF(p*1.6,3,165)-.5)*.014;
  float sm = g.r*.3; for (int i=0;i<10;i++) { float a=float(i)*2.4; sm += .07*texture2D(tH, vUv+vec2(cos(a),sin(a))*sqrt(float(i)+.6)*.022/vec2(${BW.toFixed(1)},${BL.toFixed(1)})).r; }     // calm the shoreline
  lvl -= .016*(1.-smoothstep(2.7,3.5,length(p)));                                                // the compass court lies nearly dry, so the inlay reads
  float w = clamp(.5+(lvl-sm)*18.,0.,1.);
  float wd = min(p.y>${(YARD.z0 - .3).toFixed(1)}&&p.y<${(YARD.z1 + .3).toFixed(1)} ? abs(abs(p.x)-${YARD.x1.toFixed(1)}) : 9., abs(p.x)<${(YARD.x1 + .3).toFixed(1)} ? abs(p.y-(${YARD.z0.toFixed(1)})) : 9.);
  c *= mix(.55,1.,smoothstep(.04,.75,wd));                                                      // balustrade contact shade
  gl_FragColor = vec4(sqrt(clamp(c,0.,1.)), w);
}`;

/* ---------- used only when atmos.js is missing ---------- */
const FALLBACK = /* glsl */`
uniform vec3 uSunDir,uSunCol,uSkyCol,uGndCol,uFogCol; uniform float uFogDen,uTime; uniform sampler2D uWinTex,uGlassTex;
uniform vec4 uDisc[4],uDiscX[4],uDiscY[4],uGlow[8]; uniform vec3 uGlowCol[8];
vec3 sunAt(vec3 p){ float t=(-10.5-p.z)/uSunDir.z; vec3 q=p+uSunDir*t; vec4 w=textureLod(uWinTex,vec2((q.x+10.5)/21.,q.y/13.),0.); vec3 c=w.rgb*w.a;
  for(int i=0;i<4;i++){ vec3 n=cross(uDiscY[i].xyz,uDiscX[i].xyz); float k=dot(uDisc[i].xyz-p,n)/dot(uSunDir,n); if(k<0.) continue; vec3 d=p+uSunDir*k-uDisc[i].xyz; vec2 l=vec2(dot(d,uDiscX[i].xyz),dot(d,uDiscY[i].xyz))/uDisc[i].w;
    if(dot(l,l)<1.){ float ti=uDiscX[i].w; vec4 g=textureLod(uGlassTex,(vec2(mod(ti,2.),floor(ti*.5))+l*.49+.5)*.5,0.); c*=mix(vec3(1.),g.rgb*g.a*1.4,step(.01,uDiscY[i].w)); } } return c; }
vec3 glowAt(vec3 p, vec3 n){ vec3 c=vec3(0.); for(int i=0;i<8;i++){ vec3 d=uGlow[i].xyz-p; float r=length(d), a=max(0.,1.-r/uGlow[i].w); c+=uGlowCol[i]*a*a*(.35+.65*max(0.,dot(n,d)/max(r,.01))); } return c; }
vec3 applyFog(vec3 c, vec3 p, vec3 cp){ return mix(uFogCol,c,exp(-uFogDen*distance(p,cp))); }
vec3 skyCol(vec3 d){ return mix(vec3(.75,.33,.2),vec3(.13,.11,.27),smoothstep(-.05,.6,d.y))*(.75+.35*max(0.,-d.z)); }
`;

const VERT = /* glsl */`
#include <common>
#include <shadowmap_pars_vertex>
varying vec3 vW;
void main(){
  vec3 transformedNormal = normalize(normalMatrix*vec3(0.,1.,0.));
  vec4 worldPosition = modelMatrix*vec4(position,1.); vW = worldPosition.xyz; vec4 mvPosition = viewMatrix*worldPosition;
  #include <shadowmap_vertex>
  gl_Position = projectionMatrix*mvPosition;
}`;

const frag = (atmos) => /* glsl */`
#include <common>
#include <packing>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
varying vec3 vW;
${atmos}
uniform sampler2D uFA, uFN, uFTile, uFMirror; uniform mat4 uFMat; uniform vec4 uFRip[${SLOTS}];
uniform float uFClock, uFWet, uFMirrorOn, uFMaxLod, uFCalm, uFDim; uniform int uFTaps;
float flHs(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec2 flRing(vec2 d, float age, float amp){       // slope of one spreading ring train
  float r=length(d)+1e-4, x=r-age*.62, e=x/(.05+.07*age);
  return d/r*cos(x*(62.-18.*min(age,1.5)))*exp(-e*e)*amp*exp(-age*1.7);
}
// What a puddle sees when it looks up past everything solid: dusk clouds through the old roof glazing.
vec3 flRoof(vec3 p, vec3 r, float sharp){
  vec3 c = skyCol(r); if (r.y < .12) return c;
  vec3 q = p + r*((11.2-p.y)/r.y); vec2 u = q.xz;
  float cl = texture2D(uFTile,u*.037+uFClock*.0006).b*.6 + texture2D(uFTile,u.yx*.083-uFClock*.0009).a*.4; cl = smoothstep(.47,.64,cl);
  vec3 lit = mix(vec3(.012,.020,.075), mix(vec3(.95,.40,.22),vec3(.42,.25,.46),smoothstep(-14.,6.,u.y)), cl);
  float inR = (1.-smoothstep(10.2,10.8,abs(u.x)))*smoothstep(-10.8,-10.2,u.y); c = mix(c, max(c,lit), smoothstep(.12,.4,r.y));
  float hi = smoothstep(7.,9.,cameraPosition.y);                                             // the real ribs are hidden from the high camera, so paint them here only then
  vec2 a = abs(vec2(fract(u.x/1.5)-.5, fract(u.y/2.1)-.5))*vec2(1.5,2.1); float bar = max(1.-smoothstep(.03,.06,a.x), 1.-smoothstep(.07,.11,a.y));
  return c*(1.-.6*bar*inR*hi*sharp);
}
float flDisc(vec3 p, vec3 r){                                          // soft mask: this reflected ray meets a standing disc
  float m = 0.;
  for (int i=0;i<4;i++) { if (uDiscY[i].w<.02) continue; vec3 n=cross(uDiscY[i].xyz,uDiscX[i].xyz); float k=dot(uDisc[i].xyz-p,n)/dot(r,n); if (k<0.) continue;
    m = max(m, smoothstep(1.5,1.02,length(p+r*k-uDisc[i].xyz)/uDisc[i].w)*uDiscY[i].w); }
  return m;
}
vec3 flFake(vec3 p, vec3 r, vec3 rs, float sharp){                     // tier 0: far window and discs reflected by maths, no mirror pass
  vec3 c = flRoof(p,rs,sharp);
  vec3 r0 = r; r = rs;
  if (r.z < -.02) { vec3 q = p + r*((-10.5-p.z)/r.z); float lod = mix(5.,3.6,sharp), over = smoothstep(.7,2.8,p.y + r.y*max(0.,(-6.5-p.z)/r.z));
    float ins = smoothstep(10.5,8.6,abs(q.x))*smoothstep(13.,10.2,q.y)*smoothstep(.02,.22,-r.z); vec4 w = textureLod(uWinTex,clamp(vec2((q.x+10.5)/21.,q.y/13.),0.,1.),lod);
    c = mix(c, mix(c*.45+vec3(.030,.026,.050), w.rgb*vec3(1.5,.75,.48), w.a*over), ins); }
  r = normalize(mix(rs,r0,.35*sharp));
  for (int i=0;i<4;i++) { vec3 n=cross(uDiscY[i].xyz,uDiscX[i].xyz); float k=dot(uDisc[i].xyz-p,n)/dot(r,n); if (k<0.||uDiscY[i].w<.02) continue;
    vec3 d=p+r*k-uDisc[i].xyz; vec2 l=vec2(dot(d,uDiscX[i].xyz),dot(d,uDiscY[i].xyz))/uDisc[i].w; if (dot(l,l)>1.) continue;
    float t=uDiscX[i].w; vec4 g=textureLod(uGlassTex,(vec2(mod(t,2.),floor(t*.5))+l*.49+.5)*.5,mix(1.,5.,uFCalm)); c=mix(c,g.rgb*g.a*mix(1.8,.7,uFCalm),uDiscY[i].w*mix(1.,smoothstep(1.,.35,length(l)),uFCalm)); }
  return c;
}
void main(){
  vec3 p = vW, V = normalize(cameraPosition-p); float dist = distance(cameraPosition,p);
  vec2 uv = (${UVW};
  vec4 A = texture2D(uFA,uv), B = texture2D(uFN,uv);
  vec2 sn = (B.rg*2.-1.); if (p.z > ${BZ1}. || p.z < ${BZ0}.) sn.y = -sn.y; if (abs(p.x) > ${BX}.) sn.x = -sn.x;
  float brass = B.a, near = 1.-smoothstep(3.,13.,dist);
  vec4 T = texture2D(uFTile,p.xz*1.9); sn += (T.rg*2.-1.)*(.10+.12*near);
  vec3 alb = A.rgb*A.rgb;

  // water
  float w = A.a + (uFWet-1.)*.32 ; w = mix(w, min(w,.50), smoothstep(6.,10.,p.z));                             // by the bow: damp stones, no big pool (it mirrored the dark gable as one flat shape)
  float pud = smoothstep(.49,.565,w), damp = clamp(uFWet,0.,1.)*smoothstep(.10,.5,w);
  float film = clamp(uFWet,0.,1.5)*mix(.45,1.,damp);
  vec2 wn = (texture2D(uFTile,p.xz*.31+uFClock*vec2(.011,.017)).ba + texture2D(uFTile,p.zx*.53-uFClock*vec2(.019,.008)).ba - 1.)*.045;
  vec2 rg = vec2(0.);
  for (int i=0;i<${SLOTS};i++) { float age=uFClock-uFRip[i].z; if (uFRip[i].w<=0.||age<0.||age>3.) continue; vec2 d=p.xz-uFRip[i].xy; if (dot(d,d)<6.) rg += flRing(d,age,uFRip[i].w); }
  { vec2 c=floor(p.xz/2.6), h=vec2(flHs(c+7.),flHs(c+31.)); float per=4.5+5.*h.x, t=uFClock/per+h.y, n=floor(t);               // slow drips from the roof
    vec2 o=vec2(flHs(c+n*1.7),flHs(c-n*2.3)); rg += flRing(p.xz-(c+.3+.4*o)*2.6,(t-n)*per,.10)*smoothstep(1.02,.7,length(p.xz/2.6-c-.3-.4*o)); }
  wn += rg*mix(.35,1.,pud);
  vec2 nn = mix(sn*mix(1.,.62,film*.6), wn, pud);
  vec3 N = normalize(vec3(nn.x,1.,nn.y));
  float ro = mix(mix(B.b, B.b*.52, clamp(film,0.,1.)), .035, pud);
  alb *= mix(1., mix(.50,.20,pud), damp*(1.-brass*.6));                                        // wet stone is darker and richer
  alb = mix(alb, alb*alb*5.5, .18*damp*(1.-brass));

  // light that lands here
  float sh = getShadowMask(); float lowV = smoothstep(9.,3.5,cameraPosition.y)*uFDim; vec3 tint = sunAt(p), sun = uSunCol*tint*sh*mix(vec3(1.),vec3(.50,.47,.52),lowV); float nl = max(dot(N,uSunDir),0.);
  float nearHalf = smoothstep(${(MID - 5).toFixed(1)},${(MID + 6).toFixed(1)},p.z);             // the half by the bow is furthest from the window: lift it so the stones read
  vec3 dif = sun*nl + mix(uGndCol,uSkyCol,.5+.5*N.y)*.95*(1.+mix(.75,.3,lowV)*nearHalf) + glowAt(p,N)*mix(1.1,.55,lowV);
  vec3 col = alb*(1.-brass*.55)*dif;

  // Fresnel: water film on stone, lifted for the look (a real 2% at 50 degrees would hide the mirror) // admin default
  float nv = clamp(dot(N,V),0.,1.), f5 = pow(1.-nv,4.);
  float F = mix(mix(.04,.115,clamp(film,0.,1.)), .38, pud); F += (1.-F)*f5*mix(.55,1.,pud)*mix(.5,1.,clamp(film,0.,1.));
  vec3 Fc = mix(vec3(F), vec3(.62,.40,.17)*(.5+.5*F), brass*(1.-pud*.6));

  // reflection
  vec3 R = reflect(-V,N); R.y = abs(R.y); vec3 rc;
  vec3 Rs = reflect(-V,normalize(vec3(nn.x*.07,1.,nn.y*.07)));                                 // the roof is 11 m up: calm the wobble or its bars break into worms
  if (uFMirrorOn > .5) {
    vec2 vd = normalize(V.xz+1e-5); float soft = 1.-pud;
    vec3 q = p + vec3(N.x,0.,N.z)*mix(.55,1.15,pud);                                           // a slope n moves the image of height h by 2hn
    float len = soft*ro*1.5; vec4 a4 = uFMat*vec4(q,1.), b4 = uFMat*vec4(q+vec3(vd.x,0.,vd.y)*len,1.);
    vec2 a = a4.xy/a4.w, b = b4.xy/b4.w-a; float lod = min(soft*ro*9.*(1.-.5*smoothstep(8.,30.,dist)), uFMaxLod);
    float dm = uFCalm > .01 ? uFCalm*flDisc(p,Rs) : 0.; lod = mix(lod, max(lod, uFMaxLod*.62), dm);   // while the player plans, a mirrored disc must not pass for a target
    float jit = (interleavedGn(gl_FragCoord.xy)-.5)*soft; vec4 m = vec4(0.); float ws = 0.;
    for (int i=0;i<5;i++) { if (i>=uFTaps) break; float k = uFTaps>1 ? (float(i)+.5+jit)/float(uFTaps)*2.-1. : 0.; float g = exp(-k*k*1.4);
      m += textureLod(uFMirror, clamp(a+b*k,.002,.998), lod)*g; ws += g; if (pud>.98) break; }
    m /= ws; rc = min(m.rgb,vec3(12.))*(1.-.62*dm); if (m.a < .98) rc += flRoof(p,Rs,pud)*(1.-clamp(m.a,0.,1.));
  } else rc = flFake(p,R,Rs,pud);
  col = col*(1.-Fc) + rc*Fc*mix(1.,.72,ro);
  col += brass*(1.-pud*.7)*vec3(.085,.056,.024);                                              // the compass keeps a faint gleam, so it reads from the far lens

  // sun on water: tight lobe in puddles, broad sheen on damp stone, sparks on the grit
  vec3 H = normalize(V+uSunDir); float nh = max(dot(N,H),0.), a2 = pow(max(ro,.11),4.), dd = nh*nh*(a2-1.)+1.;
  float spec = min(a2/(3.14159*dd*dd),60.)*(F+.04)*.25;
  col += sun*nl*spec*mix(.5,1.,film)*mix(1.,.5,lowV);
  float sp = pow(flHs(floor(p.xz*150.)),160.)*pow(nh,40.)*near*(1.-pud); col += sun*sp*1.6*film;
  #ifdef ATMOS_FUNCS
  col += glowSpec(p,N,V,mix(24.,260.,pud))*(F+.05)*.8;
  #endif

  col = applyFog(max(col,0.),p,cameraPosition);
  gl_FragColor = vec4(col,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

/* ---------- painted once ---------- */
function inlayCanvas(S) {
  const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, S, S); g.translate(S / 2, S / 2); const m = S / INLAY; g.scale(m, m);
  g.strokeStyle = g.fillStyle = '#fff'; g.lineCap = 'round'; g.lineJoin = 'round';
  const ring = (r, w) => { g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); };
  ring(2.95, .034); ring(2.6, .026); ring(2.52, .012); ring(.80, .03); ring(.735, .012);
  const kite = (a, r1, wd, r0) => {                                  // compass point: one half solid, one half line
    g.save(); g.rotate(a); g.lineWidth = .014;
    g.beginPath(); g.moveTo(0, -r1); g.lineTo(wd, -r0 - (r1 - r0) * .2); g.lineTo(0, -r0); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(0, -r1); g.lineTo(-wd, -r0 - (r1 - r0) * .2); g.lineTo(0, -r0); g.stroke(); g.restore();
  };
  for (let i = 0; i < 8; i++) kite((i + .5) * Math.PI / 4, 1.72, .085, .84);
  for (let i = 0; i < 4; i++) kite((i + .5) * Math.PI / 2, 2.12, .13, .84);
  for (let i = 0; i < 4; i++) kite(i * Math.PI / 2, 2.5, .19, .84);
  for (let i = 0; i < 72; i++) { g.save(); g.rotate(i * Math.PI / 36); g.lineWidth = i % 6 ? .008 : .018; g.beginPath(); g.moveTo(0, -2.52); g.lineTo(0, i % 6 ? -2.47 : -2.42); g.stroke(); g.restore(); }
  // motto round the band, reads from the bow
  g.textAlign = 'center'; g.textBaseline = 'middle';
  const words = (s, mid, step, flip) => { [...s].forEach((ch, i) => { const a = mid + (i - (s.length - 1) / 2) * step * (flip ? -1 : 1); g.save(); g.rotate(a); g.translate(0, flip ? 2.775 : -2.775); g.scale(.01, .01); g.font = '600 23px Georgia, "Palatino Linotype", "Times New Roman", serif'; g.fillText(ch, 0, 0); g.restore(); }); };
  words('MEND WHAT YOU BREAK', 0, .084, false); words('WRENLIGHT', 0, .1, true);
  for (const a of [-1.45, 1.45, -2.0, 2.0]) { g.save(); g.rotate(a); g.translate(0, -2.775); g.beginPath(); g.arc(0, 0, .085, .5, 5.2); g.arc(.045, -.01, .07, 5, .75, true); g.fill(); g.restore(); }
  // crest: rose window petals, an arrow across, a small wren
  g.lineWidth = .011; for (let i = 0; i < 12; i++) { g.save(); g.rotate(i * Math.PI / 6); g.beginPath(); g.moveTo(0, -.47); g.bezierCurveTo(.13, -.54, .11, -.7, 0, -.72); g.bezierCurveTo(-.11, -.7, -.13, -.54, 0, -.47); g.stroke(); g.restore(); }
  ring(.45, .014);
  g.save(); g.rotate(-.62); g.lineWidth = .02; g.beginPath(); g.moveTo(-.56, .12); g.lineTo(.56, .12); g.stroke();
  g.beginPath(); g.moveTo(.68, .12); g.lineTo(.52, .055); g.lineTo(.555, .12); g.lineTo(.52, .185); g.fill();
  g.lineWidth = .016; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(-.44 - i * .045, .12); g.lineTo(-.5 - i * .045, .06); g.moveTo(-.44 - i * .045, .12); g.lineTo(-.5 - i * .045, .18); g.stroke(); } g.restore();
  const bird = () => { g.beginPath(); g.moveTo(-.33, -.09); g.lineTo(-.235, -.135); g.bezierCurveTo(-.21, -.24, -.06, -.25, -.01, -.13);
    g.bezierCurveTo(.06, -.09, .12, -.09, .17, -.13); g.lineTo(.23, -.36); g.lineTo(.31, -.33); g.lineTo(.255, -.05);
    g.bezierCurveTo(.24, .12, .06, .21, -.08, .165); g.bezierCurveTo(-.2, .12, -.25, .02, -.235, -.075); g.closePath(); };
  g.globalCompositeOperation = 'destination-out'; g.lineWidth = .05; bird(); g.stroke(); g.globalCompositeOperation = 'source-over'; bird(); g.fill();
  g.fillStyle = g.strokeStyle = '#000'; g.beginPath(); g.arc(-.15, -.135, .017, 0, 7); g.fill();
  g.lineWidth = .013; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(-.06 + i * .03, -.03 + i * .045); g.quadraticCurveTo(.08, .06 + i * .03, .2 - i * .03, -.05 + i * .05); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; return t;
}
function tileTexture() {                                              // rg = stone grit slope, ba = water slope; repeats
  const S = 256, r = mulberry32(90210), d = new Uint8Array(S * S * 4), g = new Float32Array(S * S);
  for (const [n, a] of [[16, .4], [32, .5], [64, .6], [128, .55]]) { const l = Float32Array.from({ length: n * n }, () => r()); const k = n / S;
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const X = x * k, Y = y * k, i = X | 0, j = Y | 0; let u = X - i, v = Y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const i1 = (i + 1) % n, j1 = (j + 1) % n;
      g[y * S + x] += a / (n / 16) * ((l[j * n + i] * (1 - u) + l[j * n + i1] * u) * (1 - v) + (l[j1 * n + i] * (1 - u) + l[j1 * n + i1] * u) * v); } }
  const W = Array.from({ length: 22 }, () => { const a = r() * 6.283, f = 2 + r() * r() * 13; const kx = Math.round(Math.cos(a) * f), ky = Math.round(Math.sin(a) * f); const ph = r() * 6.283, l = Math.hypot(kx, ky), am = 1 / Math.max(1, l) ** .75; return { kx, ky, c: Math.cos(ph) * am, s: Math.sin(ph) * am, ux: kx / (l || 1), uy: ky / (l || 1) }; });
  const cs = new Float32Array(S), sn = new Float32Array(S); for (let i = 0; i < S; i++) { cs[i] = Math.cos(i / S * 2 * Math.PI); sn[i] = Math.sin(i / S * 2 * Math.PI); }   // whole waves per tile: a table is enough
  const q = (v) => Math.max(0, Math.min(255, Math.round((v * .5 + .5) * 255)));
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { let a = 0, b = 0; for (const w of W) { const xi = (w.kx * x % S + S) % S, yi = (w.ky * y % S + S) % S, c = w.c * (cs[xi] * cs[yi] - sn[xi] * sn[yi]) - w.s * (sn[xi] * cs[yi] + cs[xi] * sn[yi]); a += c * w.ux; b += c * w.uy; }
    const at = (X, Y) => g[((Y + S) % S) * S + (X + S) % S];
    d.set([q((at(x - 1, y) - at(x + 1, y)) * 4), q((at(x, y - 1) - at(x, y + 1)) * 4), q(a * .45), q(b * .45)], 4 * (y * S + x)); }
  const t = new THREE.DataTexture(d, S, S); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}

export function createFloor(ctx) {
  const { renderer, scene, U } = ctx;
  const k = ctx.tier <= 1 ? .5 : 1, resW = 1344 * k, resH = 3072 * k;

  /* bake */
  const quad = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)));
  quad.frustumCulled = false; const qs = new THREE.Scene(), qc = new THREE.Camera(); qs.add(quad);
  const run = (mat, rt) => { const o = renderer.getRenderTarget(); quad.material = mat; renderer.setRenderTarget(rt); renderer.render(qs, qc); renderer.setRenderTarget(o); };
  const bakeRT = () => new THREE.WebGLRenderTarget(resW, resH, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter,
    wrapS: THREE.MirroredRepeatWrapping, wrapT: THREE.MirroredRepeatWrapping, anisotropy: Math.min(8, renderer.capabilities.getMaxAnisotropy()) });
  const hRT = new THREE.WebGLRenderTarget(resW, resH, { depthBuffer: false, type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  const aRT = bakeRT(), nRT = bakeRT(), inlay = inlayCanvas(1536 * k);
  const bm = (fragmentShader, uniforms) => new THREE.ShaderMaterial({ vertexShader: QUAD, fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: false });
  const mh = bm(BAKE_H, { tInlay: { value: inlay } }), ma = bm(BAKE_A, { tH: { value: hRT.texture }, uPx: { value: new THREE.Vector2(1 / resW, 1 / resH) }, uOut: { value: 0 } });
  const sa = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false;
  run(mh, hRT); run(ma, aRT); ma.uniforms.uOut.value = 1; run(ma, nRT);
  renderer.shadowMap.autoUpdate = sa; hRT.dispose(); inlay.dispose(); mh.dispose(); ma.dispose(); quad.geometry.dispose();

  /* mirror */
  const mRT = new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter });
  const mCam = new THREE.PerspectiveCamera(); mCam.matrixAutoUpdate = false; mCam.matrixWorldAutoUpdate = false; mCam.layers.set(1);
  const FLIPY = new THREE.Matrix4().makeScale(1, -1, 1), FLIPX = new THREE.Matrix4().makeScale(-1, 1, 1);
  const BIAS = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1);
  const plane = new THREE.Plane(), clip = new THREE.Vector4(), qv = new THREE.Vector4(), size = new THREE.Vector2(), up = new THREE.Vector3(0, 1, 0), clr = new THREE.Color();
  const mat4 = new THREE.Matrix4(), mat4b = new THREE.Matrix4(), rip = Array.from({ length: SLOTS }, () => new THREE.Vector4(0, 0, -99, 0));

  const at = ctx.api.atmos;
  const base = THREE.UniformsUtils.clone(THREE.UniformsLib.lights);
  const shared = {}; for (const k in U) shared[k] = U[k];
  if (at?.ATMOS_GLSL && at.atmosUniforms) Object.assign(shared, at.atmosUniforms(ctx));
  const mine = { uFA: { value: aRT.texture }, uFN: { value: nRT.texture }, uFTile: { value: tileTexture() }, uFMirror: { value: mRT.texture }, uFMat: { value: mat4 }, uFRip: { value: rip },
    uFClock: { value: 0 }, uFWet: { value: 1 }, uFMirrorOn: { value: 0 }, uFMaxLod: { value: 5 }, uFCalm: { value: 1 }, uFDim: { value: 1 }, uFTaps: { value: 5 } };
  const mat = new THREE.ShaderMaterial({ lights: true, uniforms: Object.assign(base, shared, mine), vertexShader: VERT,
    fragmentShader: frag(at?.ATMOS_GLSL || FALLBACK).replace('void main(){', 'float interleavedGn(vec2 q){ return fract(52.9829189*fract(dot(q,vec2(.06711056,.00583715)))); }\nvoid main(){') });
  mat.name = 'wetFloor';
  const geo = new THREE.PlaneGeometry(44, 42.6, 1, 1).rotateX(-Math.PI / 2); geo.translate(0, 0, 10.7);   // z -10.6..32
  const mesh = new THREE.Mesh(geo, mat); mesh.name = 'floor'; mesh.receiveShadow = true; mesh.renderOrder = 1; mesh.matrixAutoUpdate = false; scene.add(mesh);

  let tier = ctx.tier, scale = .5, first = true, lightsSeen = -1, clock = 0;
  function setTier(t) { tier = t; scale = t >= 2 ? .5 : 1 / 3; mine.uFTaps.value = t >= 2 ? 5 : 3; if (t === 0) mine.uFMirrorOn.value = 0; }
  setTier(tier);

  // The last image stays valid with its own uFMat, so while the lens rests (planning, menu, end) every second frame reuses it.
  const last = new THREE.Matrix4(), lastP = new THREE.Matrix4(), frustum = new THREE.Frustum(), box = new THREE.Box3(new THREE.Vector3(-11, -.01, -10.6), new THREE.Vector3(11, .01, 32));
  let reused = false;
  const same = (a, b) => { for (let i = 0; i < 16; i++) if (Math.abs(a.elements[i] - b.elements[i]) > .004) return false; return true; };
  function renderMirror() {
    const cam = ctx.camera; cam.updateMatrixWorld();
    const e = cam.matrixWorld.elements;
    if (tier === 0 || e[13] < .02) { mine.uFMirrorOn.value = 0; return; }
    if (!frustum.setFromProjectionMatrix(mat4b.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)).intersectsBox(box)) return;   // no floor in shot
    renderer.getDrawingBufferSize(size); const w = Math.max(16, Math.round(size.x * scale)), h = Math.max(16, Math.round(size.y * scale));
    const s = ctx.state, rest = (s === 'aim' || s === 'menu' || s === 'end') && same(last, cam.matrixWorld) && same(lastP, cam.projectionMatrix);
    if (mRT.width !== w || mRT.height !== h) mRT.setSize(w, h);
    else if (rest && !reused && mine.uFMirrorOn.value) { reused = true; return; }
    reused = false; last.copy(cam.matrixWorld); lastP.copy(cam.projectionMatrix);
    if (lightsSeen !== scene.children.length) { lightsSeen = scene.children.length; scene.traverse((o) => { if (o.isLight) o.layers.enable(1); }); }   // layers also filter lights
    // Reflect the camera in y = 0. The x flip keeps it a right-handed camera; uFMat holds the same flip, so the image lines up.
    mCam.matrixWorld.multiplyMatrices(FLIPY, cam.matrixWorld).multiply(FLIPX); mCam.matrix.copy(mCam.matrixWorld); mCam.matrixWorldInverse.copy(mCam.matrixWorld).invert();
    mCam.near = cam.near; mCam.far = cam.far; mCam.projectionMatrix.copy(cam.projectionMatrix);
    mat4.copy(BIAS).multiply(mCam.projectionMatrix).multiply(mCam.matrixWorldInverse);
    // oblique near plane on the water, a hair below it so feet of stands do not get a gap (Lengyel)
    plane.set(up, .004).applyMatrix4(mCam.matrixWorldInverse); clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
    const P = mCam.projectionMatrix.elements;
    qv.set((Math.sign(clip.x) + P[8]) / P[0], (Math.sign(clip.y) + P[9]) / P[5], -1, (1 + P[10]) / P[14]);
    clip.multiplyScalar(2 / clip.dot(qv)); P[2] = clip.x; P[6] = clip.y; P[10] = clip.z + 1; P[14] = clip.w;
    mCam.projectionMatrixInverse.copy(mCam.projectionMatrix).invert();

    const sm = renderer.shadowMap, au = sm.autoUpdate, nu = sm.needsUpdate, bg = scene.background, rt = renderer.getRenderTarget(), ac = renderer.autoClear, al = renderer.getClearAlpha();
    renderer.getClearColor(clr);
    if (!first) { sm.autoUpdate = false; sm.needsUpdate = false; }                             // last frame's shadow map is good enough in a puddle
    scene.background = null; mesh.visible = false; renderer.autoClear = true; renderer.setClearColor(0x000000, 0);
    try { renderer.setRenderTarget(mRT); renderer.render(scene, mCam); first = false; mine.uFMirrorOn.value = 1; }
    finally { renderer.setRenderTarget(rt); renderer.setClearColor(clr, al); renderer.autoClear = ac; scene.background = bg; mesh.visible = true; sm.autoUpdate = au; sm.needsUpdate = nu; }
    mine.uFMaxLod.value = Math.max(1, Math.log2(Math.min(w, h)) - 3);
  }

  /* rings */
  let slot = 0; const pend = Array.from({ length: PEND }, () => ({ t: -1, x: 0, z: 0, a: 0 })); let pi = 0;
  function ripple(x, z, a = .3) { const r = rip[slot]; slot = (slot + 1) % SLOTS; r.set(x, z, clock, Math.min(.6, a)); }
  const later = (t, x, z, a) => { const q = pend[pi]; pi = (pi + 1) % PEND; q.t = clock + t; q.x = x; q.z = z; q.a = a; };
  const rnd = mulberry32((ctx.seed ^ 0x5f100d) >>> 0);
  ctx.bus.on('break', (e) => {
    const fall = Math.sqrt(2 * AH / (ctx.tw('gravity') || 9.8)), p = e?.pos; if (!p) return;
    for (let i = 0; i < 7; i++) { const k = i / 6, a = rnd() * 6.283, r = .2 + rnd() * 1.1; later(fall + k * .55, p.x + Math.cos(a) * r + (e.dir?.x || 0) * k * 1.4, p.z + Math.sin(a) * r + (e.dir?.z || 0) * k * 1.4, .34 - .2 * k); }
  });

  function update(dt) {
    clock += dt; mine.uFClock.value = clock; mine.uFWet.value = ctx.tw('wet') ?? 1;
    { const c = mine.uFCalm, g = ctx.state === 'aim' || ctx.state === 'regrow' ? 1 : 0; c.value += (g - c.value) * (1 - Math.exp(-dt * 5));
      const d = mine.uFDim, h = ctx.state === 'end' || ctx.state === 'menu' ? .3 : 1; d.value += (h - d.value) * (1 - Math.exp(-dt * 2)); }
    for (const q of pend) if (q.t >= 0 && clock >= q.t) { q.t = -1; ripple(q.x, q.z, q.a); }
  }
  return { update, setTier, renderMirror, ripple, mesh, target: mRT };
}

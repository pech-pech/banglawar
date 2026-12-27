// Glass Archery look kit (owner K): what all projectile looks share. One particle pool (1 draw), one ring pool (1 draw).
// All motion is a closed form of ctx.time, so slow motion is exact and nothing is computed per particle per frame.
// makeKit(ctx) -> { U, K, blend, mesh, quads, rng, emit, ring, count, ball, glow, clear, update }
//   emit(kind, x,y,z, vx,vy,vz, life, color, size, opt)   color = [r,g,b] linear (or THREE.Color), size = half-extent in metres
//                                                          opt { drag 1.5, grav 0 (m/s2, positive falls), delay 0, spin 0 (rad/s), floor true }
//   ring(x,y,z, nx,ny,nz, life, color, r0, r1, style)      (nx,ny,nz) = unit normal of the ring's plane, style 'splash' | 'frost' | 'shock'
//   glow(pos Vector3 or [x,y,z], hex, intensity, radius, seconds)
// kit.blend carries glslVersion GLSL3: your shader declares its own `out vec4` (no gl_FragColor), and `in`, not `varying`.
// Its output is premultiplied: rgb already times alpha; rgb above alpha adds light.
import * as THREE from 'three';
import { mulberry32 } from './layout.js';

const POOL = 1400, RINGS = 24, TIER_N = [500, 900, 1400, 1400], TIER_AMT = [0.35, 0.65, 1, 1.15], FLOOR = 0.012, STRIDE = 20;
const K = Object.freeze({ DOT: 0, SPARK: 1, DROP: 2, SHARD: 3, EMBER: 4, FLAME: 5, MIST: 6, WING: 7, CRYSTAL: 8 });
const STYLES = { splash: 0, frost: 1, shock: 2 };

const NOISE = /* glsl */`
float h21(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3. - 2.*f); return mix(mix(h21(i), h21(i + vec2(1., 0.)), f.x), mix(h21(i + vec2(0., 1.)), h21(i + vec2(1., 1.)), f.x), f.y); }
`;

const PV = /* glsl */`
precision highp float;
in vec4 aP, aV, aC, aS, aO;                     // pos t0 | vel life | colour kind | size drag grav landTime | spin seed floor
uniform float uT, uPx, uHold; uniform vec3 uSkyCol, uSunCol;
out vec2 vUv; out vec4 vCol; flat out int vKind; out vec4 vX; out vec2 vAx;
void main(){
  int kind = int(aC.w + .5); float t = uT - aP.w, k = t/aV.w;
  gl_Position = vec4(3., 3., 3., 1.); vUv = position.xy; vKind = kind; vCol = vec4(0.); vX = vec4(0.); vAx = vec2(0., 1.);
  if (t < 0. || k >= 1.) return;
  float D = max(aS.y, .05), g = aS.z, seed = aO.y, spin = aO.x; vec3 G = vec3(0., g/D, 0.);
  float tt = min(t, aS.w), e = exp(-D*tt);
  vec3 p = aP.xyz + (aV.xyz + G)*(1. - e)/D - G*tt, v = (aV.xyz + G)*e - G;
  if (t > aS.w) {                              // one floor bounce, then it lies
    float t2 = t - aS.w, e2 = exp(-D*t2); vec3 v2 = v*vec3(.55, -.34, .55);
    p += (v2 + G)*(1. - e2)/D - G*t2; v = (v2 + G)*e2 - G;
    if (p.y < ${FLOOR}) v = vec3(0.);
  }
  if (aO.z > .5 && aP.y >= ${FLOOR}) p.y = max(p.y, ${FLOOR});
  vec4 mv = viewMatrix*vec4(p, 1.); float z = -mv.z; if (z < .12) return;
  float px = z*uPx, s = aS.x, near = mix(smoothstep(.2, .9, z), smoothstep(.6, 1.5, z), uHold);
  float fin = smoothstep(0., .03, t), out1 = min(1., (1. - k)*3.);
  vec3 col = aC.rgb; vec2 ax = vec2(0., 1.), hs;
  vec3 vv = (viewMatrix*vec4(v, 0.)).xyz; vec2 sd = vv.xy + mv.xy*vv.z/max(z, .1); float sp = length(sd);   // heading and speed on screen
  if (kind == ${K.DOT}) {
    hs = vec2(max(s, px*1.6)*(1. - .35*k)); vCol = vec4(col, 1.)*fin*out1;
  } else if (kind == ${K.SPARK}) {
    ax = sp > .01 ? sd/sp : ax; float w = max(s*(1. - .5*k), px*1.2); hs = vec2(w*1.4, w*1.4 + min(sp*.022, .35));
    vCol = vec4(col, 1.)*min(1., (1. - k)*3.5); vX.x = pow(1. - k, 1.6);
  } else if (kind == ${K.DROP}) {
    ax = sp > .05 ? sd/sp : ax; float w = max(s*(1. - .25*k), px*2.), st = clamp(sp*.22, 0., 1.6); hs = vec2(w, w*(1. + st));
    vCol = vec4(col, 1.)*fin*min(1., (1. - k)*4.); vX.x = st;
  } else if (kind == ${K.SHARD}) {
    float an = seed*6.283 + spin*t, tum = cos(t*(4. + 5.*seed) + seed*40.), len = max(s, px*3.5); ax = vec2(sin(an), cos(an));
    hs = vec2(max(len*(.16 + .24*abs(tum)), px*1.4), len); vCol = vec4(col, 1.)*fin*out1; vX.x = pow(abs(tum), 24.); vX.y = tum;
  } else if (kind == ${K.EMBER}) {
    float fl = .7 + .3*sin(uT*(17. + 23.*seed) + seed*60.)*sin(uT*7.3 + seed*11.);
    hs = vec2(max(s, px*1.4)*2.2*(1. - .45*k)); vCol = vec4(col, 1.)*fin*out1; vX.x = fl; vX.y = k; vX.z = seed;
  } else if (kind == ${K.FLAME}) {
    vec2 d = (viewMatrix*vec4(v*.3 + vec3(0., 1., 0.), 0.)).xy; ax = normalize(d + vec2(0., 1e-3));
    hs = vec2(.66, 1.)*max(s*(.65 + .9*k)*(1. - .45*k*k), px*3.);
    vCol = vec4(col, 1.)*smoothstep(0., .06, t)*pow(1. - k, .8); vX.x = k; vX.y = seed; vX.z = uT;
    near *= mix(1., .6, uHold);
  } else if (kind == ${K.MIST}) {
    hs = vec2(max(s*(.55 + 1.1*(1. - exp(-t*2.6)) + .2*t), px*2.)); float an = seed*6.283 + (seed - .5)*t; ax = vec2(sin(an), cos(an));
    vec3 light = uSkyCol*.55 + uSunCol*.1 + .12;
    float al = .55*smoothstep(0., .1, t)*pow(1. - k, 1.4)*smoothstep(.4, 2.2, z);
    vCol = vec4(min(col*light, vec3(1.5)), 1.)*al; vX.x = seed; vX.y = k;
  } else if (kind == ${K.WING}) {
    float an = sp > .05 ? atan(sd.x, sd.y) : (seed - .5)*1.6; an += .28*sin(t*(5. + 3.*seed) + seed*20.) + spin*t; ax = vec2(sin(an), cos(an));
    hs = vec2(max(s, px*3.5)); vCol = vec4(col, 1.)*smoothstep(0., .1, t)*min(1., (1. - k)*3.);
    vX.x = .24 + .76*abs(cos(t*(19. + 9.*seed) + seed*30.));
  } else {                                     // crystal
    float an = seed*6.283 + spin*t; ax = vec2(sin(an), cos(an)); float f = cos(t*(1.4 + 2.*seed) + seed*17.);
    hs = vec2(max(s, px*3.5)); vCol = vec4(col, 1.)*smoothstep(0., .06, t)*out1; vX.x = .62 + .38*abs(f); vX.y = pow(abs(f), 30.); vX.z = max(1.3*px/hs.x, .02);
  }
  float cap = z*.22/max(max(hs.x, hs.y), 1e-4); if (cap < 1.) hs *= cap;   // never fills the lens
  vCol *= near; vAx = ax;
  vec2 c = position.xy*hs; mv.xy += vec2(ax.y, -ax.x)*c.x + ax*c.y;
  gl_Position = projectionMatrix*mv;
}`;

const PF = /* glsl */`
precision highp float;
in vec2 vUv; in vec4 vCol; flat in int vKind; in vec4 vX; in vec2 vAx; out vec4 o;
${NOISE}
float seg(vec2 p, vec2 a, vec2 b){ vec2 pa = p - a, ba = b - a; return length(pa - ba*clamp(dot(pa, ba)/dot(ba, ba), 0., 1.)); }
void main(){
  vec2 u = vUv; int k = vKind; float al = vCol.a; if (al < .003) discard;
  vec3 col = vCol.rgb/al;                      // vCol is premultiplied by the fade; work with the plain colour
  vec3 c = vec3(0.); float a = 0., d = dot(u, u);
  if (k == ${K.DOT}) {
    float r = sqrt(d); if (r > 1.) discard; float core = smoothstep(.55, .05, r), halo = (1. - r)*(1. - r);
    a = core*.9 + halo*.45; c = col*(core*1.05 + halo*.45) + core*core*core*.25;
  } else if (k == ${K.SPARK}) {
    float t = u.y*.5 + .5, w = .25 + .75*t*t, x = u.x/w, m = exp(-x*x*5.)*smoothstep(0., .5, t)*(1. - smoothstep(.82, 1., t));
    float heat = vX.x*smoothstep(.45, .9, t);
    vec3 sc = mix(col*(1. + 1.4*vX.x), vec3(3., 2.7, 2.2)*(col*.4 + .6), heat*exp(-x*x*14.));
    sc = mix(col*vec3(.75, .42, .35), sc, exp(-x*x*3.));       // deeper edge, so it holds on white
    a = min(1., m*1.15); c = sc*a + col*exp(-x*x*1.6)*smoothstep(.2, .8, t)*(1. - t)*.6*(1. - abs(u.x));
  } else if (k == ${K.DROP}) {
    float st = vX.x, y = u.y*(1. + st) - st, x = u.x;
    if (y < 0.) { y /= 1. + 2.*st; x /= max(.18, 1. - y*y*min(st, 1.)*.85); }
    float r = length(vec2(x, y)), aa = max(fwidth(r), .02), m = smoothstep(1., 1. - aa*1.5, r); if (m < .004) discard;
    float nz = sqrt(max(0., 1. - r*r)); vec2 nxy = vec2(vAx.y, -vAx.x)*x + vAx*y; vec3 n = vec3(nxy, nz);
    float spec = pow(max(0., dot(n, normalize(vec3(-.45, .65, .62)))), 28.), low = smoothstep(.15, .85, dot(n.xy, vec2(.42, -.7)))*smoothstep(1., .7, r);
    float rim = smoothstep(.45, .95, r);
    vec3 body = mix(col*(.62 + .3*nz), col*vec3(.1, .16, .3), rim) + mix(col, vec3(1.), .55)*low*1.1;
    a = m*mix(.74, .95, rim); c = body*a + vec3(2.4, 2.6, 2.8)*spec*m + col*smoothstep(.8, .97, r)*max(0., n.y)*.35*m;
  } else if (k == ${K.SHARD}) {
    float w = u.y > .3 ? (1. - u.y)/.7 : (u.y + 1.)/1.3, x = u.x + .12*u.y*u.y, h = w - abs(x), aa = max(fwidth(u.x), .03);
    float m = smoothstep(-aa*.6, aa*.8, h); if (m < .004 && vX.x < .05) discard;
    float ridge = x - .15 + .3*u.y, lit = (ridge < 0.) == (vX.y > 0.) ? 1. : 0.;
    vec3 face = mix(col*.6, mix(col, vec3(1.), .62)*1.25, lit) + .3*max(0., u.y);
    float edge = 1. - smoothstep(0., .14 + aa*1.6, h);
    face = mix(face, col*vec3(.16, .3, .52), edge*.9);
    float line = (1. - smoothstep(0., aa*1.4, abs(ridge)))*smoothstep(.1, .35, h);
    a = m*mix(.82, .96, edge); c = face*a + vec3(1.4, 1.6, 1.8)*line*m;
    vec2 q = abs(u - vec2(0., .25)); float star = exp(-q.x*14. - q.y*14.) + exp(-q.x*3.5 - q.y*40.) + exp(-q.y*3.5 - q.x*30.);
    c += vec3(2.2, 2.6, 3.)*star*vX.x*al*(1. - smoothstep(.7, 1., max(abs(u.x), abs(u.y))));
  } else if (k == ${K.EMBER}) {
    float an = atan(u.y, u.x), r = sqrt(d)*(1. + .16*sin(an*3. + vX.z*40.) + .08*sin(an*5. - vX.z*17.)); if (d > 1.) discard;
    float core = smoothstep(.46, .2, r), halo = pow(max(0., 1. - sqrt(d)), 2.2), heat = (1. - vX.y)*vX.x;
    vec3 cc = col*mix(vec3(.75, .22, .1), vec3(1.15), heat);
    a = core*.95 + halo*.4;
    c = cc*mix(vec3(1.), vec3(.8, .45, .35), smoothstep(.16, .4, r))*core*(1.05 + 1.6*heat) + vec3(1.6, 1.15, .45)*smoothstep(.24, 0., r)*heat + cc*halo*(.55 + .6*heat);
  } else if (k == ${K.FLAME}) {
    float t = vX.z, n = vn(vec2(u.x*2.4 + vX.y*17., u.y*1.7 - t*5.5)), n2 = vn(vec2(u.x*5. - vX.y*9., u.y*3.6 - t*9.));
    float yy = u.y*.5 + .5, x = u.x + (n - .5)*.75*yy + (n2 - .5)*.2;
    float w = .92*sqrt(clamp(yy*3.4, 0., 1.))*pow(max(0., 1. - yy), .75) + .02;
    float h = 1. - abs(x)/w - (n2*.55 + n*.3 - .3)*yy*1.6 - vX.x*.35;
    float m = smoothstep(0., .22, h)*smoothstep(0., .12, yy)*(1. - smoothstep(.88, 1., max(abs(u.x), abs(u.y))));
    if (m < .004) discard;
    float heat = clamp(h*1.35 - yy*.75 + .1 - vX.x*.4, 0., 1.);
    vec3 f = mix(vec3(.5, .035, .008), vec3(1.5, .34, .02), smoothstep(.0, .35, heat)); f = mix(f, vec3(2.3, 1.45, .3), smoothstep(.35, .75, heat)); f = mix(f, vec3(2.8, 2.4, 1.4), smoothstep(.75, 1., heat));
    a = m*.86; c = f*col*a;
  } else if (k == ${K.MIST}) {
    if (d > 1.) discard; float n = vn(u*2.1 + vX.x*31.), n2 = vn(u*4.7 - vX.x*13. + vX.y*1.5);
    float e = 1. - d, m = e*smoothstep(.12, .8, n*.65 + n2*.35 + e*.45 - vX.y*.18);
    a = m*.95; c = col*(.86 + .22*u.y + .16*(n2 - .5))*m;
  } else if (k == ${K.WING}) {
    float open = vX.x, aa = max(fwidth(u.x), .025); vec2 q = vec2(abs(u.x)/open, u.y);
    // fore wing: a long rounded leaf swept forward; hind wing: a smaller one swept back
    vec2 f = q - vec2(.5, .26); f = mat2(.87, -.5, .5, .87)*f; float wf = length(f/vec2(.54, .33)) - 1.;
    vec2 h = q - vec2(.34, -.34); h = mat2(.82, .57, -.57, .82)*h; float wh = length(h/vec2(.42, .27)) - 1.;
    float wd = min(wf, wh), m = smoothstep(aa*3./open, 0., wd);
    vec2 r = q - vec2(.02, .02); float an = atan(r.y, r.x), vein = exp(-abs(sin(an*6.5))*length(r)*28.);
    float edge = smoothstep(-.34, -.04, wd);
    vec3 wc = mix(col*(.85 + .5*smoothstep(.15, .95, q.x)), col*.16, edge*.88); wc *= 1. - .4*vein*(1. - edge);
    wc += mix(col, vec3(1.), .6)*.6*(1. - open)*(1. - edge);
    float wa = m*mix(.7, .94, edge);
    float body = length(vec2(u.x/.105, (u.y + .08)/.5)) - 1., head = length(u - vec2(0., .5)) - .13;
    float bd = min(body*.105, head), bm = smoothstep(aa, -aa*.3, bd);
    float ant = smoothstep(aa*1.1, 0., seg(vec2(abs(u.x), u.y), vec2(.04, .58), vec2(.26, .88)) - .012);
    vec3 bc = vec3(.035, .022, .02) + col*.22*smoothstep(-.05, 0., bd) + col*.12*step(.6, fract(u.y*5.))*step(u.y, .1);
    float dk = max(bm, ant*.85);
    c = wc*wa*(1. - dk) + bc*dk; a = wa*(1. - dk) + dk;
    if (a < .004) discard;
  } else {                                     // crystal
    vec2 p = vec2(u.x/vX.x, u.y); float r = length(p), an = mod(atan(p.y, p.x), 1.0471976) - .5235988; vec2 q = r*vec2(cos(an), abs(sin(an)));
    float aw = vX.z, dist = seg(q, vec2(0.), vec2(.86, 0.)) - .045*(1. - .5*r);
    dist = min(dist, seg(q, vec2(.34, 0.), vec2(.5, .27)) - .03); dist = min(dist, seg(q, vec2(.58, 0.), vec2(.73, .25)) - .028);
    float hex = q.x*.866 + q.y*.5 - .2; dist = min(dist, abs(hex) - .03);
    float core = smoothstep(aw, -aw*.4, dist), rim = smoothstep(aw*2. + .085, .02, dist)*(1. - core);
    float glint = exp(-r*r*40.);
    vec3 ice = mix(col, vec3(1.), .55)*(1. + .25*sin(an*6. + r*9.)) + .4*smoothstep(.2, 0., r);
    a = core*.96 + rim*.72 + (hex < 0. ? .3*(1. - core - rim) : 0.);
    c = ice*core*1.15 + col*vec3(.1, .2, .42)*rim*.72 + (hex < 0. ? col*.3*(1. - core - rim) : vec3(0.));
    c += vec3(2., 2.4, 3.)*(glint*.5 + vX.y*exp(-r*r*9.));
    c *= 1. - smoothstep(.95, 1., r); a *= 1. - smoothstep(.95, 1., r);
  }
  o = vec4(c, clamp(a, 0., 1.))*al;
  if (o.a < .003 && dot(o.rgb, o.rgb) < 1e-5) discard;
}`;

const RV = /* glsl */`
precision highp float;
in vec4 aP, aN, aC, aR;                         // centre t0 | normal life | colour style | r0 r1 seed
uniform float uT, uPx, uHold; out vec2 vUv; out vec4 vCol; flat out int vKind; out vec3 vX;
void main(){
  float t = uT - aP.w, k = t/aN.w; gl_Position = vec4(3., 3., 3., 1.); vUv = position.xy; vKind = int(aC.w + .5); vCol = vec4(0.); vX = vec3(0.);
  if (t < 0. || k >= 1.) return;
  vec3 n = aN.xyz, b = normalize(abs(n.y) > .9 ? cross(n, vec3(0., 0., 1.)) : cross(vec3(0., 1., 0.), n)), g = cross(n, b);
  float e = 1. - pow(1. - k, 3.), r = max(mix(aR.x, aR.y, e), 1e-3);
  float z = -(viewMatrix*vec4(aP.xyz, 1.)).z;
  float near = mix(smoothstep(.4, 1.6, z), smoothstep(.8, 2.4, z), uHold)*mix(1., .35, smoothstep(.25, .65, r/max(z, .1)));
  vCol = vec4(aC.rgb, 1.)*near*min(1., (1. - k)*1.7)*smoothstep(0., .02, t + .01);
  vX = vec3(k, aR.z, max(z, .1)*uPx/r);       // one pixel in ring radii
  gl_Position = projectionMatrix*viewMatrix*vec4(aP.xyz + (b*position.x + g*position.y)*r*1.08, 1.);
}`;

const RF = /* glsl */`
precision highp float;
in vec2 vUv; in vec4 vCol; flat in int vKind; in vec3 vX; out vec4 o;
${NOISE}
float ln(float d, float w){ return 1. - smoothstep(w*.4, w*1.3, abs(d)); }
void main(){
  float al = vCol.a; if (al < .003) discard; vec3 col = vCol.rgb/al;
  vec2 u = vUv*1.08; float r = length(u), k = vX.x, px = vX.z; if (r > 1.08) discard;
  float an = atan(u.y, u.x), a = 0., fw = max(fwidth(r), px);
  vec3 c = vec3(0.), dark = col*vec3(.1, .18, .34), lite = mix(col, vec3(1.), .6);
  if (vKind == 0) {                            // splash: a scalloped crown, a ripple inside, beads thrown off the tips
    float N = 13., q = an/6.28318*N + vX.y*N, id = mod(floor(q), N), f = fract(q) - .5, hh = h21(vec2(id, vX.y*31.));
    float tip = pow(max(0., 1. - abs(f)*2.), 3.), rim = .74 + tip*(.08 + .14*hh)*(1. - .5*k);
    float w = max(.05*(1. - k) + .012, px*1.2), body = ln(r - rim, w*(1. + 1.5*tip)), back = ln(r - rim - w*1.5, w*1.1);
    vec2 bead = vec2(f/N*6.28318*r, r - (rim + .08 + .08*hh*k));
    float bd = length(bead) - max((.022 + .026*hh)*(1. - .7*k), px*1.3), bm = smoothstep(fw, -fw, bd);
    float in2 = ln(r - .48 - .05*sin(an*5. + vX.y*9.), max(.014, px*.9))*(1. - k)*.7;
    float wash = smoothstep(.2, rim, r)*step(r, rim)*.28*(1. - k);
    a = max(max(body*.92, back*.75), max(bm*.92, in2*.7)) + wash*.6;
    c = dark*back*.75*(1. - body) + mix(col*1.1, lite*1.7, smoothstep(w, -w, r - rim))*body*.92 + col*wash + lite*in2;
    c = mix(c, lite*1.5*.92, bm*(1. - body));
  } else if (vKind == 1) {                     // frost: six long ice needles and six short, a thin hex lace, dark blue backing
    float s6 = 1.0471976, a1 = mod(an + vX.y*6.28, s6) - s6*.5, a2 = mod(an + vX.y*6.28 + s6*.5, s6) - s6*.5;
    vec2 q = r*vec2(cos(a1), abs(sin(a1))), q2 = r*vec2(cos(a2), abs(sin(a2)));
    float th = max(.022*(1. - k*.6), px*.8);
    float d = q.y - th*1.6*clamp((1.02 - q.x)*3., 0., 1.); d = max(d, max(.4 - q.x, q.x - 1.01));
    vec2 br = q - vec2(.74, 0.); float along = dot(br, vec2(.5, .866)), off = abs(dot(br, vec2(.866, -.5)));
    d = min(d, max(off - th, max(-along, along - .2)));
    d = min(d, max(q2.y - th*clamp((.86 - q2.x)*4., 0., 1.), max(.52 - q2.x, q2.x - .85)));
    float hex = r*cos(a2) - .6; d = min(d, abs(hex) - th*.6);
    float core = smoothstep(fw, -fw*.5, d), rim = smoothstep(max(.07, px*3.), 0., d)*(1. - core);
    float mist = smoothstep(.15, .6, r)*smoothstep(.95, .6, r)*(.25 + .75*vn(u*7. + vX.y*40.))*(1. - k)*.34;
    a = core*.95 + rim*.85 + mist*.7;
    c = lite*core*1.35 + dark*rim*.85 + col*mist*(1. - core - rim);
    c += vec3(1.6, 1.9, 2.2)*core*pow(h21(floor(u*11.) + vX.y), 14.);
  } else {                                     // shock: a hard bright edge with a dark line outside and a fading wake inside
    float w = max(.04*(1. - k) + .008, px*1.1), n = vn(vec2(an*5. + vX.y*40., k*3.));
    float edge = ln(r - .91, w*(.7 + .6*n)), back = ln(r - .91 - w*1.7, w);
    float wake = smoothstep(.5, .91, r)*step(r, .91); wake = wake*wake*(.45 + .55*n)*(1. - k);
    a = edge*.93 + back*.6*(1. - edge) + wake*.45;
    c = mix(col*1.6, vec3(1.) + col, edge*.6*(1. - k))*edge*1.2 + col*vec3(.2, .16, .2)*back*.6*(1. - edge) + col*wake*.75;
  }
  if (a < .003) discard; o = vec4(c, clamp(a, 0., 1.))*al;
}`;

export function makeKit(ctx) {
  const CU = ctx.U, rnd = mulberry32(((ctx.seed ?? 1) ^ 0x100c4b17) >>> 0), size = new THREE.Vector2(), gv = new THREE.Vector3(), dirV = [0, 0, 0];
  const U = { uT: { value: ctx.time || 0 }, uPx: { value: 0.002 }, uHold: { value: 0 }, uSunDir: CU.uSunDir, uSunCol: CU.uSunCol, uSkyCol: CU.uSkyCol, uGndCol: CU.uGndCol };
  const blend = Object.freeze({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    blendEquation: THREE.AddEquation, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, glslVersion: THREE.GLSL3, fog: false });
  let calm = false, tier = -1;

  const mesh = (geo, mat, order = 10, mirror = true) => { const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.renderOrder = order; if (mirror) m.layers.enable(1); return m; };
  const corners = (g) => { g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; };
  const quads = (n, attrs = {}) => {
    const g = corners(new THREE.InstancedBufferGeometry());
    for (const name in attrs) { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * attrs[name]), attrs[name]); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(name, a); }
    g.instanceCount = n; return g;
  };

  // one interleaved ring buffer; only the slots written since the last upload are sent
  function pool(n, stride, names) {
    const A = new Float32Array(n * stride), buf = new THREE.InstancedInterleavedBuffer(A, stride, 1); buf.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < n; i++) A[i * stride + 3] = -999, A[i * stride + 7] = 0.001;
    const g = corners(new THREE.InstancedBufferGeometry()); names.forEach((k, i) => g.setAttribute(k, new THREE.InterleavedBufferAttribute(buf, 4, i * 4))); g.instanceCount = n;
    const range = { start: 0, count: 0 }; let lo = 0, hi = 0;
    const p = { A, buf, geo: g, mesh: null, cur: 0, n, end: -1,
      next(until) {
        const i = p.cur; p.cur = i + 1 >= p.n ? 0 : i + 1;
        const ur = buf.updateRanges;              // three empties this after each upload
        if (!ur.length) { lo = hi = i; ur.push(range); } else { if (i < lo) lo = i; if (i > hi) hi = i; }
        range.start = lo * stride; range.count = (hi - lo + 1) * stride; buf.needsUpdate = true;
        if (until > p.end) p.end = until; if (p.mesh) p.mesh.visible = true; return i * stride;
      },
      clear() { for (let i = 0; i < n; i++) A[i * stride + 3] = -999; buf.updateRanges.length = 0; buf.needsUpdate = true; p.cur = 0; p.end = -1; if (p.mesh) p.mesh.visible = false; },
    };
    return p;
  }

  const P = pool(POOL, STRIDE, ['aP', 'aV', 'aC', 'aS', 'aO']), R = pool(RINGS, 16, ['aP', 'aN', 'aC', 'aR']);
  const mat = (vs, fs) => new THREE.ShaderMaterial({ ...blend, uniforms: { ...U }, vertexShader: vs, fragmentShader: fs });
  P.mesh = mesh(P.geo, mat(PV, PF), 10); R.mesh = mesh(R.geo, mat(RV, RF), 10);
  P.mesh.name = 'look-particles'; R.mesh.name = 'look-rings';
  for (const p of [R, P]) { p.mesh.matrixAutoUpdate = false; p.mesh.visible = false; ctx.scene.add(p.mesh); }

  const setTier = (t) => { tier = t; const n = TIER_N[t] ?? POOL; P.n = n; P.geo.instanceCount = n; if (P.cur >= n) P.cur = 0; };
  setTier(ctx.tier ?? 2);

  function emit(kind, x, y, z, vx, vy, vz, life, color, sz, opt) {
    const drag = opt?.drag ?? 1.5, grav = opt?.grav ?? 0, delay = opt?.delay ?? 0, spin = opt?.spin ?? 0, floor = opt?.floor ?? true;
    let th = 1e9;
    if (floor && grav > 0 && y >= FLOOR) {      // when does it land (Newton on the drag path)
      const D = Math.max(drag, 0.05), y0 = y - FLOOR; th = (vy + Math.sqrt(Math.max(0, vy * vy + 2 * grav * y0))) / grav;
      for (let i = 0; i < 6; i++) { const e = Math.exp(-D * th), f = y0 + (vy + grav / D) * (1 - e) / D - grav * th / D, df = (vy + grav / D) * e - grav / D; if (df < -1e-3) th -= f / df; }
      if (!(th > 0)) th = 1e-3;
    }
    const A = P.A, t0 = ctx.time + delay, l = Math.max(life, 0.001), o = P.next(t0 + l);
    A[o] = x; A[o + 1] = y; A[o + 2] = z; A[o + 3] = t0; A[o + 4] = vx; A[o + 5] = vy; A[o + 6] = vz; A[o + 7] = l;
    if (color.isColor) { A[o + 8] = color.r; A[o + 9] = color.g; A[o + 10] = color.b; } else { A[o + 8] = color[0]; A[o + 9] = color[1]; A[o + 10] = color[2]; }
    A[o + 11] = kind; A[o + 12] = sz; A[o + 13] = drag; A[o + 14] = grav; A[o + 15] = th;
    A[o + 16] = spin; A[o + 17] = rnd(); A[o + 18] = floor ? 1 : 0;
  }

  function ring(x, y, z, nx, ny, nz, life, color, r0, r1, style = 'shock') {
    const A = R.A, l = Math.max(life, 0.001), o = R.next(ctx.time + l), len = Math.hypot(nx, ny, nz) || 1;
    A[o] = x; A[o + 1] = y; A[o + 2] = z; A[o + 3] = ctx.time; A[o + 4] = nx / len; A[o + 5] = ny / len; A[o + 6] = nz / len; A[o + 7] = l;
    if (color.isColor) { A[o + 8] = color.r; A[o + 9] = color.g; A[o + 10] = color.b; } else { A[o + 8] = color[0]; A[o + 9] = color[1]; A[o + 10] = color[2]; }
    A[o + 11] = STYLES[style] ?? 2; A[o + 12] = r0; A[o + 13] = r1; A[o + 14] = rnd();
  }

  const count = (n) => Math.max(1, Math.round(n * (TIER_AMT[tier] ?? 1) * (ctx.tw?.('dust') ?? 1) * (calm || ctx.reduced ? 0.55 : 1)));
  const ball = () => { const y = rnd() * 2 - 1, a = rnd() * 6.2832, r = Math.sqrt(1 - y * y); dirV[0] = Math.cos(a) * r; dirV[1] = y; dirV[2] = Math.sin(a) * r; return dirV; };
  const glow = (pos, hex, i, r, s) => ctx.glow?.(Array.isArray(pos) ? gv.set(pos[0], pos[1], pos[2]) : pos, hex, i, r, s);
  const clear = () => { P.clear(); R.clear(); };

  function update(dt, S) {
    U.uT.value = ctx.time; U.uHold.value = S?.hold ?? 0; calm = !!S?.calm;
    ctx.renderer.getDrawingBufferSize(size); const cam = ctx.camera;
    U.uPx.value = 2 * Math.tan((cam.fov ?? 50) * Math.PI / 360) / (cam.zoom || 1) / Math.max(1, size.y);
    if (ctx.tier !== undefined && ctx.tier !== tier) setTier(ctx.tier);
    P.mesh.visible = ctx.time < P.end; R.mesh.visible = ctx.time < R.end;
  }

  return { U, K, blend, mesh, quads, rng: mulberry32, emit, ring, count, ball, glow, clear, update };
}

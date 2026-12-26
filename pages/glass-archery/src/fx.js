// Glass Archery fx (owner F): sparks, coloured glass dust, rune light trail, rings, motes, petals.
// 3 draws: one stateless GPU particle pool (all motion is a closed form of ctx.time, so slow-mo is exact), one trail ribbon, one ring pool.
import * as THREE from 'three';
import { FIELDS, YARD, BOW, AH, ARCANE, EMBER, RING_COLORS, DISC_TILT, MARKS, mulberry32, noise2 } from './layout.js';

const POOL = 3000, MOTES = 300, RINGS = 28, TIER_N = [800, 1700, 3000, 3000], TIER_AMT = [0.34, 0.62, 1, 1.15];
const NS = 320, SLOTS = 2, FADE = 3.2;                       // trail samples per shot, shots kept, seconds
const SPARK = 0, PUFF = 1, GRAIN = 2, NEEDLE = 3, MOTH = 4, PETAL = 5, SPIRAL = 6, MOTE = 7, RUNE = 8, OWN = 16; // OWN: colour comes from the disc's glass
const R_SHOCK = 0, R_RUNES = 1, R_STAR = 2, R_BOW = 3;
const lin = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
const TEAL = lin(ARCANE), GOLD = lin(EMBER), HOT = [1, 0.62, 0.24], STONE = [1, 0.84, 0.72], BRASS = [0.95, 0.6, 0.24], ROSE = lin(0xff7f9c), LEAFG = [0.62, 0.86, 0.45], CHIP = [0.72, 0.68, 0.6], GRASS = [0.42, 0.72, 0.2], POLLEN = [1, 0.82, 0.28];

// ---------- atlas: R = 16 glyphs of our own alphabet (halo + core), G = tiling smoke ----------
function makeAtlas() {
  const S = 512, C = S / 4, cv = document.createElement('canvas'); cv.width = cv.height = S;
  const g = cv.getContext('2d', { willReadFrequently: true }), MARK_N = 16;
  g.fillStyle = '#000'; g.fillRect(0, 0, S, S); g.lineCap = g.lineJoin = 'round'; g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < MARK_N; i++) {
    const p = new Path2D(MARKS[i * 2 + 1]); g.setTransform(0.86, 0, 0, 0.86, (i % 4) * C + C / 2, (i >> 2) * C + C / 2);
    for (let w = 30; w > 9; w -= 3) { g.strokeStyle = 'rgba(255,255,255,.03)'; g.lineWidth = w; g.stroke(p); }
    g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 5; g.stroke(p); g.strokeStyle = '#fff'; g.lineWidth = 2.6; g.stroke(p);
  }
  g.setTransform(1, 0, 0, 1, 0, 0);
  const src = g.getImageData(0, 0, S, S).data, out = new Uint8Array(S * S * 4), per = (x, y, n, s) => { // tiling value noise
    const fx = x * n, fy = y * n, a = 1 - x, b = 1 - y; return (noise2(fx, fy, s) * a + noise2(fx - n, fy, s) * x) * b + (noise2(fx, fy - n, s) * a + noise2(fx - n, fy - n, s) * x) * y;
  };
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = (y * S + x) * 4, k = ((S - 1 - y) * S + x) * 4, u = x / S, v = y / S;
    out[i] = src[k]; let n = 0; if (!((x | y) & 1)) n = per(u, v, 6, 1) * 0.5 + per(u, v, 13, 2) * 0.28 + per(u, v, 29, 3) * 0.15 + per(u, v, 61, 4) * 0.07; else n = -1;
    out[i + 1] = n < 0 ? out[(((y & ~1) * S) + (x & ~1)) * 4 + 1] : Math.min(255, Math.max(0, (n - 0.5) * 1.9 + 0.5) * 255); out[i + 3] = 255;
  }
  const t = new THREE.DataTexture(out, S, S); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}

const FALLBACK = 'vec3 sunAt(vec3 p){return vec3(1.);} vec3 glowAt(vec3 p, vec3 n){return vec3(0.);}\n';
const PV = /* glsl */`
in vec4 aP, aV, aC, aS;
uniform float uFxT, uFxPx, uFxMote; uniform vec3 uFxSun, uFxSunDir, uFxSky; uniform sampler2D uFxGlass; uniform vec3 uFxRing[5];
out vec2 vUv; out vec4 vCol; flat out ivec2 vKind; out vec3 vX; out float vY;
vec4 fxHash(uint i){ uvec4 v = uvec4(i, i*3u+7u, i*5u+13u, i*7u+29u)*1664525u + 1013904223u; v ^= v >> 16u; v *= 2246822519u; v ^= v >> 13u; v *= 3266489917u; v ^= v >> 16u; return vec4(v >> 8u)/16777216.; }
void fxSim(float t, out vec3 p, out vec3 v){           // drag + gravity + one floor bounce, exact at any time step
  float D = max(aS.y, .05), G = aS.z, th = aS.w, tt = min(t, th), e = exp(-D*tt), q = (1.-e)/D;
  p = aP.xyz + aV.xyz*q; v = aV.xyz*e;
  p.y = aP.y + (aV.y + G/D)*q - G*tt/D; v.y = (aV.y + G/D)*e - G/D;
  if (t > th) { float vy = abs(v.y)*.36, u = min(t - th, 2.*vy/max(G,.1)), e2 = exp(-D*u); vec2 h = v.xz*.55;
    p.xz += h*(1.-e2)/D; p.y = .014 + vy*u - .5*G*u*u; v = u < t - th ? vec3(0.) : vec3(h.x*e2, vy - G*u, h.y*e2); }
}
void main(){
  int raw = int(aC.w + .5), kind = raw & 15; float t = uFxT - aP.w, life = aV.w, k = t/life; vec4 r = fxHash(uint(gl_InstanceID) + 77u);
  gl_Position = vec4(3., 3., 3., 1.); vUv = position.xy; vCol = vec4(0.); vKind = ivec2(kind, int(r.z*16.)); vX = vec3(k, r.xy); vY = 1.;
  if (kind != ${MOTE} && (t < 0. || k >= 1.)) return;
  vec3 p, v; vec3 col = aC.rgb;
  if ((raw & ${OWN}) != 0) {                            // aC = (tile local x, y, tile): the glass right where this grain was
    vec2 l = aC.xy; float tile = aC.z; vec4 g = vec4(0.);
    for (int i = 0; i < 3; i++) { vec2 q = l*(1. - .07*float(i)) + vec2(.02, -.015)*float(i); vec4 s = textureLod(uFxGlass, (vec2(mod(tile, 2.), floor(tile*.5)) + .5 + .48*q)*.5, 0.); if (s.a > g.a + .2) g = s; }
    vec3 rc = uFxRing[int(clamp((1. - length(l))*5., 0., 4.))]; col = g.a > .5 ? mix(rc, g.rgb, .75) : rc;
    float m = max(col.r, max(col.g, col.b)); col = pow(col/max(m, .02), vec3(1.25))*max(m, .6);
  }
  float s = aS.x, a = 1., len = 0.; vec2 ax = vec2(1., 0.);
  if (kind == ${MOTE}) {
    vec3 b = vec3(15., 6.4, 27.), q = aP.xyz*b + vec3(.05, -.018 - .02*r.x, .03)*uFxT + .35*vec3(sin(uFxT*.21 + r.x*40.), sin(uFxT*.17 + r.y*40.), cos(uFxT*.19 + r.z*40.));
    p = mod(q, b) - vec3(7.5, 0., 8.5); v = vec3(0.); a = uFxMote*smoothstep(0., .4, p.y)*smoothstep(6.4, 5., p.y)*step(r.w, uFxMote);
  } else if (kind == ${SPIRAL}) {                        // aV = radius, angle, rise ; aS.y = turns
    float e = 1. - k, an = aV.y + aS.y*(k*k*.6 + k*.4)*6.2832; p = aP.xyz + vec3(cos(an)*aV.x*(e*.92 + .08), aV.z*e*sin(an*1.5 + r.x*6.), sin(an)*aV.x*(e*.92 + .08)); v = vec3(0.);
  } else {
    fxSim(t, p, v);
    if (kind == ${PUFF} || kind == ${MOTH} || kind == ${GRAIN}) {
      float w = kind == ${MOTH} ? .55 : kind == ${PUFF} ? .34 : .16; w *= smoothstep(0., 1.6, t);
      if (t < aS.w) p += w*vec3(sin(t*1.3 + r.x*30.) + sin(p.y*2.1 + r.y*9.), .7*sin(t*1.1 + r.y*30.), cos(t*1.2 + r.z*30.));
    }
    if (kind == ${PETAL} && p.y > .03) p.xz += .28*vec2(sin(t*1.7 + r.x*30.), cos(t*1.3 + r.y*30.))*min(1., p.y);
    if (kind != ${SPARK}) p.y = max(p.y, .02);
  }
  vec4 mv = viewMatrix*vec4(p, 1.); float z = -mv.z; if (z < .12) return;
  float px = z*uFxPx, near = smoothstep(.25, 1.1, z);   // world size of one pixel here
  vec3 toP = normalize(p - cameraPosition); float mu = dot(toP, uFxSunDir), ph = .55 + 2.2*pow(max(mu, 0.), 6.) + .5*max(mu, 0.);
  vec3 lit = vec3(1.); if (kind != ${SPARK} && kind != ${RUNE} && kind != ${SPIRAL}) lit = uFxSun*sunAt(p); vec2 hs = vec2(s);
  if (kind == ${SPARK}) {
    vec3 vv = (viewMatrix*vec4(v, 0.)).xyz; vec2 d = vv.xy + mv.xy*vv.z/z; float sp = length(d); ax = sp > .01 ? d/sp : ax;
    float w = max(s*(1. - .6*k), px*1.05); len = min(sp*.026, .5) ; hs = vec2(w, w + len);
    float heat = pow(1. - k, 1.4); vec3 c = mix(col*vec3(1., .28, .1), mix(col, vec3(1.), .1), heat*heat);
    float f = (.7 + .3*sin(uFxT*60.*r.x + r.y*50.))*min(1., (1. - k)*4.); vCol = vec4(c*(1.1 + 4.6*heat)*f, .75*f);
  } else if (kind == ${PUFF}) {
    hs = vec2(s*(.35 + 1.15*(1. - exp(-t*2.6)) + .22*t)); float al = aV.w > 0. ? smoothstep(0., .05, t)*pow(1. - k, 1.5) : 0.;
    al *= (raw >= ${OWN} ? .42 : .6)/(1. + .8*t); al *= smoothstep(.5, 2.4, z); hs = min(hs, vec2(z*.2));   // never a wall of smoke on the tail lens
    float an = r.x*6.28 + (r.y - .5)*t*.5; ax = vec2(cos(an), sin(an));
    vec3 pc = mix(vec3(dot(col, vec3(.3, .5, .2))), col, .82); vCol = vec4(pc*min(lit*ph*.19 + uFxSky*.5 + glowAt(p, vec3(0., 1., 0.))*.3, vec3(1.7))*al, al*.6);
  } else if (kind == ${GRAIN}) {
    float tw = pow(abs(sin(t*(2.5 + 6.*r.x) + r.y*30.)), 22.), w = max(s, px*.75); hs = vec2(w*(1.5 + 4.5*tw));
    float fade = smoothstep(0., .03, t)*pow(1. - k, .8); vec3 c = col*(dot(lit, vec3(.333))*(.2 + .4*ph) + .55);
    vCol = vec4((c + mix(col, vec3(1.), .22)*(lit*.7 + .7)*tw*2.)*fade, .6*fade); vX.x = tw;
  } else if (kind == ${NEEDLE}) {
    bool rest = t > aS.w && dot(v, v) < 1e-5; float sp = rest ? r.x*30. : t*(7. + 16.*r.x) + r.y*9., an = r.z*6.28 + (rest ? 0. : t*(r.w - .5)*14.);
    float f = abs(cos(sp)); ax = vec2(cos(an), sin(an)); hs = vec2(max(s*.3*(.25 + .75*f), px*.6), max(s, px*1.6));
    float gl = pow(f, 18.); float fade = min(1., (1. - k)*3.); vCol = vec4((col*(lit*.4*ph + uFxSky*.35) + (col*.4 + .6)*lit*gl*1.7)*fade, .55*fade);
  } else if (kind == ${MOTH}) {
    float fl = abs(sin(t*(13. + 8.*r.x) + r.y*6.)); hs = vec2(max(s*(.3 + .7*fl), px*1.6), max(s*.8, px*1.7)); float an = .7*sin(t*1.9 + r.z*20.); ax = vec2(sin(an), cos(an));
    float fade = smoothstep(0., .15, t)*min(1., (1. - k)*2.2); vCol = vec4(col*(1.5 + .9*fl)*fade, .45*fade);
  } else if (kind == ${PETAL}) {
    float sp = p.y > .03 ? t*(1.2 + 1.6*r.x) + r.y*9. : r.y*9., an = r.z*6.28 + sin(t*.9 + r.w*9.)*(p.y > .03 ? .9 : 0.); ax = vec2(cos(an), sin(an));
    hs = vec2(max(s*(.25 + .4*abs(cos(sp))), px), max(s, px*1.8)); float fade = smoothstep(0., .5, t)*min(1., (1. - k)*3.);
    vCol = vec4(col*(1.5 + lit*.22*ph + 1.3*pow(abs(cos(sp)), 8.))*fade, .25*fade);
  } else if (kind == ${SPIRAL}) {
    float w = max(s*(1. - .5*k), px*.9); hs = vec2(w*2.2); vCol = vec4(col*sin(k*3.1416)*3.4, 0.); vX.x = .15;
  } else if (kind == ${RUNE}) {
    float pop = 1. - exp(-t*16.)*cos(t*26.); near = smoothstep(.9, 3., z); hs = vec2(max(min(s, px*42.), px*9.)*pop*(1. + .18*k)); float an = .22*sin(t*1.4 + r.y*9.) + 1.5708; ax = vec2(cos(an), sin(an));
    float flash = exp(-t*5.); vCol = vec4(mix(col, vec3(1.), .45*flash)*(1.25 + 3.2*flash)*pow(1. - k, 1.1)*(.82 + .18*sin(t*9. + r.x*40.)), .5*(1. - k));
  } else {
    float w = max(s, px*.7); hs = vec2(w*1.6); float tw = .45 + .55*sin(uFxT*(.5 + r.x) + r.y*30.); a *= min(1., s*2.2/w);
    vCol = vec4(col*(lit*ph*.5*tw + uFxSky*.12 + glowAt(p, vec3(0., 1., 0.))*.7)*a, 0.); vX.x = 0.;
  }
  if (kind != ${PUFF}) vCol *= near;
  vec2 c = position.xy*hs; mv.xy += ax.yx*vec2(1., -1.)*c.x + ax*c.y;
  vec3 up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]); if (kind == ${PUFF}) { float wy = p.y + dot(up.yy, vec2(0.)) + (ax.y*c.y - ax.x*c.x)*up.y; vY = wy/(hs.x*.6); }
  gl_Position = projectionMatrix*mv;
}`;
const PF = /* glsl */`
precision highp float; in vec2 vUv; in vec4 vCol; flat in ivec2 vKind; in vec3 vX; in float vY; out vec4 o; uniform sampler2D uFxAtlas;
void main(){
  vec2 u = vUv; float d = dot(u, u), m = 0.; int k = vKind.x; vec2 gu = vec2(vKind.y & 3, vKind.y >> 2);
  if (k == ${SPARK}) { float al = u.y*.5 + .5; m = exp(-u.x*u.x*5.)*al*al*(1. - smoothstep(.86, 1., al)); }
  else if (k == ${PUFF}) { if (d > 1.) discard; float n = texture(uFxAtlas, u*.2 + vX.yz*3.).g, n2 = texture(uFxAtlas, u*.47 - vX.zy*2. + vX.x*.1).g; float e = (1. - d); m = e*sqrt(e)*smoothstep(.34 + .22*vX.x, .92, n*.62 + n2*.5 + e*.16)*2.*smoothstep(0., 1., vY); }
  else if (k == ${GRAIN} || k == ${SPIRAL} || k == ${MOTE}) { float w = 1. + 3.5*vX.x; vec2 q = abs(u); m = exp(-d*5.*w*w) + vX.x*(exp(-q.x*26. - q.y*3.6) + exp(-q.y*26. - q.x*3.6)); m *= 1. - smoothstep(.7, 1., d); }
  else if (k == ${NEEDLE}) { float w = (1. - u.y)*.5; m = smoothstep(w, w - .3, abs(u.x + .25*u.y)); }
  else if (k == ${MOTH}) { vec2 q = vec2(abs(u.x), u.y); float w1 = length((q - vec2(.48, .3))*vec2(1.15, 1.5)), w2 = length((q - vec2(.34, -.42))*vec2(1.6, 1.7)); m = smoothstep(.62, .45, w1)*(.35 + 1.1*w1) + smoothstep(.6, .42, w2)*(.2 + .8*w2) + exp(-q.x*q.x*90. - u.y*u.y*5.)*1.6; }
  else if (k == ${PETAL}) { float w = sqrt(max(0., 1. - u.y*u.y))*(.62 + .34*u.y); m = smoothstep(w, w - .22, abs(u.x))*(.65 + .35*u.y + .3*exp(-u.x*u.x*60.)); }
  else { vec2 q = u*.5 + .5; float g = texture(uFxAtlas, (gu + q)*.25, -.6).r, n = texture(uFxAtlas, q*.4 + vX.yz).g; m = g*g*1.1*smoothstep(vX.x*1.15 - .28, vX.x*1.15, n + .06); m += g*smoothstep(.12, 0., abs(n + .06 - vX.x*1.1))*.8*step(.05, vX.x); }
  if (m < .003) discard; o = vCol*m;
}`;

// ---------- trail ----------
const TV = /* glsl */`
in vec4 aT; in vec4 aD;                                  // xz, s, side ; dir xz, slot, bounce count
uniform vec4 uHead[${SLOTS}]; uniform float uFxPx; out vec4 vT; out vec2 vS; out float vN;
void main(){
  vec4 h = uHead[int(aD.z + .5)]; float s = min(aT.z, h.x), age = (h.x - aT.z)/h.y; gl_Position = vec4(3., 3., 3., 1.);
  vec3 dir = vec3(aD.x, 0., aD.y), p = vec3(aT.x, ${AH.toFixed(3)}, aT.y) - dir*(aT.z - s);    // samples ahead of the arrow collapse on its head
  age = max(age, 0.); float k = age/${FADE.toFixed(2)};
  p.y += .05*sin(s*2.3 + age*1.7)*smoothstep(0., .8, age) + .1*k*k;
  vec3 e = p - cameraPosition, sd = cross(dir, e); float z = length(e), l = length(sd)/z; sd = normalize(sd + vec3(0., 1e-5, 0.)); float w = max(.15 + .13*k, z*uFxPx*6.5);
  vT = vec4(s, aT.w, age, aD.w); vS = vec2(h.z*step(k, 1.), h.x - s); vN = smoothstep(.35, 1.6, z)*smoothstep(.02, .16, l);
  if (h.z <= 0.) return; gl_Position = projectionMatrix*viewMatrix*vec4(p + sd*aT.w*w, 1.);
}`;
const TF = /* glsl */`
precision highp float; in vec4 vT; in vec2 vS; in float vN; out vec4 o; uniform float uFxT; uniform sampler2D uFxAtlas; uniform vec3 uCa, uCb;
float ln(float d, float w){ return w*w/(d*d + w*w); }
void main(){
  float s = vT.x, x = vT.y, age = vT.z, k = clamp(age/${FADE.toFixed(2)}, 0., 1.), sp = .1 + .5*(1. - exp(-age*3.));
  float n = texture(uFxAtlas, vec2(s*.09 - uFxT*.02, x*.06 + s*.013)).g, n2 = texture(uFxAtlas, vec2(s*.23 + uFxT*.05, .3)).g;
  vec3 c = mix(uCa, uCb, clamp(vT.w*.38, 0., .85));
  float w = .032 + .02*k, strands = 0.;
  for (int i = 0; i < 3; i++) { float f = float(i)*2.094, off = sp*sin(s*(3.1 + .5*float(i)) + f + uFxT*(.9 - .5*float(i)) + n*3.)*(.65 + .3*n2); strands += ln(x - off, w)*(.55 + .45*sin(s*9. + f*3. - uFxT*5.)); }
  float env = 1. - x*x; env *= env; float dissolve = smoothstep(k*1.25 - .35, k*1.25, n + .1), f = pow(1. - k, 1.35);
  float head = exp(-vS.y*1.5), core = ln(x, .045)*exp(-age*5.);
  vec3 col = c*(strands*1.5*f*dissolve + exp(-x*x*7.)*.2*f) + mix(c, vec3(1.), .4)*core*2.6 + mix(c, vec3(1.), .35)*exp(-x*x*16.)*head*2.2;
  float al = clamp(exp(-x*x*5.)*.38*f + strands*.25*f*dissolve, 0., .7);
  o = vec4(col, al)*env*vS.x*vN*smoothstep(0., .12, vS.y);
}`;

// ---------- rings ----------
const RV = /* glsl */`
in vec4 aP, aV, aC, aS; uniform float uFxT, uFxPx; uniform vec2 uPull; out vec2 vUv; out vec4 vCol; flat out int vKind; out vec3 vX;
void main(){
  int kind = int(aC.w + .5); float t = uFxT - aP.w, k = t/aV.w; gl_Position = vec4(3., 3., 3., 1.); vUv = position.xy; vKind = kind; vCol = vec4(0.);
  if (kind == ${R_BOW}) { if (uPull.x < .01) return; k = 0.; t = uPull.y; } else if (t < 0. || k >= 1.) return;
  float e = 1. - pow(1. - k, 3.), r = mix(aS.x, aS.y, e); vec3 n = aV.xyz, c = aP.xyz + n*aS.w*(1. - exp(-t*3.))/3.; vX = vec3(k, aS.z, r);
  vec4 mv = viewMatrix*vec4(c, 1.); float z = -mv.z; vX.z = z*uFxPx/r; float near = smoothstep(.5, 2.8, z);
  if (kind == ${R_STAR}) { r = max(min(aS.y*(1.15 - .5*k), z*.13), z*uFxPx*5.); mv.xy += position.xy*r; float a = (1. - k); vCol = vec4(aC.rgb*a*a, 0.); }
  else { vec3 b = normalize(abs(n.y) > .9 ? cross(n, vec3(0., 0., 1.)) : cross(vec3(0., 1., 0.), n)), g = cross(n, b); if (kind == ${R_BOW}) r = mix(1.35, .98, uPull.x);
    mv = viewMatrix*vec4(c + (b*position.x + g*position.y)*r, 1.); vX.z = z*uFxPx/r; vCol = vec4(aC.rgb*(kind == ${R_BOW} ? uPull.x : pow(1. - k, 1.4)), 0.); }
  if (kind != ${R_BOW} && kind != ${R_STAR}) near *= mix(1., .3, smoothstep(.22, .55, r/max(z, .1)));
  vCol *= near; gl_Position = projectionMatrix*mv; if (kind == ${R_BOW}) vX = vec3(0., uPull.y, vX.z);
}`;
const RF = /* glsl */`
precision highp float; in vec2 vUv; in vec4 vCol; flat in int vKind; in vec3 vX; out vec4 o; uniform sampler2D uFxAtlas;
float ln(float d, float w){ return w*w/(d*d + w*w); }
void main(){
  float r = length(vUv), k = vX.x, px = vX.z, m = 0.; if (r > 1.) discard; float a = atan(vUv.y, vUv.x)/6.28318 + .5;
  if (vKind == ${R_STAR}) { vec2 q = abs(vUv); m = exp(-r*r*22.)*1.6 + exp(-r*5.)*.35 + exp(-q.x*30. - q.y*3.2)*.8 + exp(-q.y*42. - q.x*3.2)*.8; vec2 d = abs(vec2(vUv.x + vUv.y, vUv.x - vUv.y))*.707; m += (exp(-d.x*40. - d.y*7.) + exp(-d.y*40. - d.x*7.))*.4; m *= 1. - smoothstep(.25, 1., r); }
  else if (vKind == ${R_SHOCK}) { float n = texture(uFxAtlas, vec2(a*2. + vX.y, k*.2)).g, w = max(.006*(1. - k) + .0015, px*.7); m = ln(r - .955, w)*(.35 + 1.1*n); m += smoothstep(.55, .95, r)*smoothstep(.97, .94, r)*.12*n; m *= 1. - smoothstep(.985, 1., r); }
  else { float spin = vX.y + (vKind == ${R_BOW} ? 0. : k*.12), w = max(.006, px*.6), N = 22., q = (fract(a + spin))*N; vec2 c = vec2(fract(q), (r - .73)/.2);
    float id = mod(floor(q)*7. + 3., 16.), rv = vKind == ${R_BOW} ? 1. : smoothstep(0., .08, .02 + k*1.3 - fract(a*2.)*.12);
    if (c.y > 0. && c.y < 1.) { float g = textureLod(uFxAtlas, (vec2(mod(id, 4.), floor(id*.25)) + vec2(1. - c.x, c.y))*.25, clamp(log2(px*.2*640.), 0., 4.)).r; m += g*g*1.2; }
    m += ln(r - .965, w)*.9 + ln(r - .70, w)*.7; float pe = .42 + .2*abs(cos((a - spin*.6)*25.1327)); m += (ln(r - pe, w) + .6*ln(r - pe*.52, w))*.4*step(r, .69);   // 8-petal rosette
     m *= rv*(1. - smoothstep(.985, 1., r));
    float n = texture(uFxAtlas, vUv*.35 + vX.y).g; m *= vKind == ${R_BOW} ? 1. : smoothstep(k*1.2 - .3, k*1.2, n + .12); }
  if (m < .004) discard; o = vCol*m;
}`;

export function createFx(ctx) {
  const U = ctx.U, rnd = mulberry32((ctx.seed ^ 0x5fa7c3) >>> 0), atm = ctx.api.atmos, atlas = makeAtlas(), size = new THREE.Vector2();
  const rs = () => rnd() * 2 - 1, dirV = [0, 0, 0], group = new THREE.Group(); group.name = 'fx'; ctx.scene.add(group);
  const uT = { value: ctx.time }, uPx = { value: 0.002 }, uA = { value: atlas }, uMote = { value: 1 }, uPull = { value: new THREE.Vector2() };
  let amt = 1, poolN = POOL;
  const blend = { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, glslVersion: THREE.GLSL3, fog: false };
  const add = (geo, mat, order) => { const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.renderOrder = order; m.layers.enable(1); m.matrixAutoUpdate = false; group.add(m); return m; };
  const quad = (buf, n) => {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    ['aP', 'aV', 'aC', 'aS'].forEach((k, i) => g.setAttribute(k, new THREE.InterleavedBufferAttribute(buf, 4, i * 4))); g.instanceCount = n; return g;
  };

  // particles
  const A = new Float32Array(POOL * 16), pb = new THREE.InstancedInterleavedBuffer(A, 16, 1); pb.setUsage(THREE.DynamicDrawUsage);
  for (let i = 0; i < POOL; i++) A[i * 16 + 3] = -999, A[i * 16 + 7] = 0.001;
  for (let i = 0; i < MOTES; i++) { const o = i * 16, w = rnd(); A.set([rnd(), rnd(), rnd(), 0, 0, 0, 0, 1, 1, 0.86 + 0.1 * w, 0.7 + 0.25 * w, MOTE, 0.004 + 0.007 * rnd() * rnd(), 0, 0, 1e9], o); }
  const pGeo = quad(pb, POOL);
  const pMat = new THREE.ShaderMaterial({ ...blend, vertexShader: (atm?.ATMOS_GLSL ?? FALLBACK) + PV, fragmentShader: PF,
    uniforms: { ...(atm?.atmosUniforms?.(ctx) ?? {}), uFxT: uT, uFxPx: uPx, uFxMote: uMote, uFxSun: U.uSunCol, uFxSunDir: U.uSunDir, uFxSky: U.uSkyCol, uFxGlass: U.uGlassTex, uFxAtlas: uA, uFxRing: { value: RING_COLORS.map((c) => new THREE.Vector3(...lin(c))) } } });
  add(pGeo, pMat, 10);
  let cur = MOTES, d0 = 1e9, d1 = -1;
  const dirty = (i) => { if (i < d0) d0 = i; if (i > d1) d1 = i; };
  function emit(kind, x, y, z, vx, vy, vz, life, c0, c1, c2, sz, drag, grav, bounce, delay = 0) {
    const o = cur * 16; let th = 1e9;
    if (bounce && grav > 0) {                              // when does it land (Newton on the drag path)
      const D = Math.max(drag, 0.05), y0 = y - 0.014; th = (vy + Math.sqrt(Math.max(0, vy * vy + 2 * grav * Math.max(y0, 0)))) / grav;
      for (let i = 0; i < 6; i++) { const e = Math.exp(-D * th), f = y0 + (vy + grav / D) * (1 - e) / D - grav * th / D, df = (vy + grav / D) * e - grav / D; if (df < -1e-3) th -= f / df; }
      if (!(th > 0)) th = 1e-3;
    }
    A[o] = x; A[o + 1] = y; A[o + 2] = z; A[o + 3] = ctx.time + delay; A[o + 4] = vx; A[o + 5] = vy; A[o + 6] = vz; A[o + 7] = life;
    A[o + 8] = c0; A[o + 9] = c1; A[o + 10] = c2; A[o + 11] = kind; A[o + 12] = sz; A[o + 13] = drag; A[o + 14] = grav; A[o + 15] = th;
    dirty(cur); if (++cur >= poolN) cur = MOTES;
  }
  const count = (n) => Math.max(1, Math.round(n * amt * ctx.tw('dust') * (ctx.reduced ? 0.6 : 1)));
  const ball = () => { const y = rs(), a = rnd() * 6.2832, r = Math.sqrt(1 - y * y); dirV[0] = Math.cos(a) * r; dirV[1] = y; dirV[2] = Math.sin(a) * r; return dirV; };

  // rings (slot 0 = the circle that wakes round the bow)
  const B = new Float32Array(RINGS * 16), rb = new THREE.InstancedInterleavedBuffer(B, 16, 1); rb.setUsage(THREE.DynamicDrawUsage);
  for (let i = 0; i < RINGS; i++) B[i * 16 + 3] = -999, B[i * 16 + 7] = 0.001;
  B.set([BOW.x, AH - 0.12, BOW.z, 0, 0, 1, 0, 1, TEAL[0] * 0.75, TEAL[1] * 0.75, TEAL[2] * 0.75, R_BOW, 1, 1, 0, 0], 0);
  add(quad(rb, RINGS), new THREE.ShaderMaterial({ ...blend, vertexShader: RV, fragmentShader: RF, uniforms: { uFxT: uT, uFxPx: uPx, uFxAtlas: uA, uPull } }), 10);
  let rc = 1;
  function ring(kind, x, y, z, nx, ny, nz, life, c, gain, r0, r1, push = 0, delay = 0) {
    const o = rc * 16; B[o] = x; B[o + 1] = y; B[o + 2] = z; B[o + 3] = ctx.time + delay; B[o + 4] = nx; B[o + 5] = ny; B[o + 6] = nz; B[o + 7] = life;
    B[o + 8] = c[0] * gain; B[o + 9] = c[1] * gain; B[o + 10] = c[2] * gain; B[o + 11] = kind; B[o + 12] = r0; B[o + 13] = r1; B[o + 14] = rnd(); B[o + 15] = push; rb.needsUpdate = true; if (++rc >= RINGS) rc = 1;
  }

  // trail: written once when a shot starts, then only its head moves
  const TA = new Float32Array(NS * 2 * SLOTS * 4), TD = new Float32Array(NS * 2 * SLOTS * 4), idx = new Uint16Array((NS - 1) * 6 * SLOTS), tg = new THREE.BufferGeometry();
  const ta = new THREE.BufferAttribute(TA, 4), td = new THREE.BufferAttribute(TD, 4), ti = new THREE.BufferAttribute(idx, 1);
  tg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NS * 2 * SLOTS * 3), 3)); tg.setAttribute('aT', ta); tg.setAttribute('aD', td); tg.setIndex(ti);
  const heads = Array.from({ length: SLOTS }, () => new THREE.Vector4(0, 24, 0, 0));
  const trail = add(tg, new THREE.ShaderMaterial({ ...blend, vertexShader: TV, fragmentShader: TF, uniforms: { uHead: { value: heads }, uFxT: uT, uFxPx: uPx, uFxAtlas: uA, uCa: { value: new THREE.Vector3(...TEAL) }, uCb: { value: new THREE.Vector3(...GOLD) } } }), 10);
  trail.visible = false;
  let dimK = 1, lastRt = 0, slot = 0, fl = null, fresh = false, live = false, sRune = 0, sEmber = 0, lastS = 0;
  function startTrail(f) {
    slot = (slot + 1) % SLOTS; const segs = f.path.segs, base = slot * NS * 2, ib = slot * (NS - 1) * 6, step = Math.max(0.2, f.path.len / (NS - 3 * segs.length - 2)); let n = 0, q = ib;
    for (let j = 0; j < segs.length; j++) {
      const g = segs[j], m = Math.max(1, Math.ceil(g.len / step));
      for (let i = 0; i <= m && n < NS; i++, n++) {
        const d = g.len * i / m;
        for (let e = 0; e < 2; e++) { const o = (base + n * 2 + e) * 4; TA[o] = g.x + g.dx * d; TA[o + 1] = g.z + g.dz * d; TA[o + 2] = g.s0 + d; TA[o + 3] = e * 2 - 1; TD[o] = g.dx; TD[o + 1] = g.dz; TD[o + 2] = slot; TD[o + 3] = j; }
        if (i) { const v = base + n * 2; idx[q++] = v - 2; idx[q++] = v - 1; idx[q++] = v; idx[q++] = v; idx[q++] = v - 1; idx[q++] = v + 1; }
      }
    }
    idx.fill(0, q, ib + (NS - 1) * 6); ta.needsUpdate = td.needsUpdate = ti.needsUpdate = true;
    heads[slot].set(0, f.speed || ctx.tw('speed'), 1, f.path.len); sRune = 0.9; sEmber = 0.3; lastS = 0; live = true;
  }
  function along(f, s) { const g = f.path.segs; let j = 0; while (j < g.length - 1 && s > g[j + 1].s0) j++; return g[j]; }
  function shed(f, s) {                                    // runes and embers left behind, placed exactly on the path whatever the frame time
    const sp = heads[slot].y;
    for (let n = 0; sRune <= s && n < 80; sRune += 0.62, n++) {
      const g = along(f, sRune), d = sRune - g.s0, j = f.path.segs.indexOf(g), h = Math.min(0.85, j * 0.38), side = (n + Math.round(sRune / 0.62)) & 1 ? 0.13 : -0.13;
      emit(RUNE, g.x + g.dx * d - g.dz * side, AH + 0.2 + rnd() * 0.05, g.z + g.dz * d + g.dx * side, g.dx * 0.25, 0.1 + rnd() * 0.08, g.dz * 0.25, FADE * (0.85 + 0.3 * rnd()), TEAL[0] + (GOLD[0] - TEAL[0]) * h, TEAL[1] + (GOLD[1] - TEAL[1]) * h, TEAL[2] + (GOLD[2] - TEAL[2]) * h, 0.17 + 0.04 * rnd(), 0.8, 0, 0, -(s - sRune) / sp);
    }
    const stp = 0.13 / Math.max(0.2, amt * Math.max(0.1, ctx.tw('dust')));
    for (let n = 0; sEmber <= s && n < 200; sEmber += stp, n++) {
      const g = along(f, sEmber), d = sEmber - g.s0, c = rnd() < 0.3 ? GOLD : TEAL; ball();
      emit(GRAIN, g.x + g.dx * d, AH, g.z + g.dz * d, g.dx * 1.2 + dirV[0] * 0.5, dirV[1] * 0.45, g.dz * 1.2 + dirV[2] * 0.5, 0.7 + rnd() * 1.3, c[0], c[1], c[2], 0.007 + 0.006 * rnd(), 2.2, 0.35, 0, -(s - sEmber) / sp);
    }
  }

  // ---------- events ----------
  const on = (n, f) => ctx.bus.on(n, f);
  let pull = 0, pullTo = 0, spin = 0, acc = 0;
  on('draw', (e) => { pullTo = e?.pull ?? 0; });
  on('cancel', () => { pullTo = 0; });
  on('release', (e) => {
    const a = e?.angle ?? -Math.PI / 2, dx = Math.cos(a), dz = Math.sin(a), pw = 0.6 + 0.4 * (e?.pull ?? 1); pullTo = 0; pull *= 0.5; fresh = true;
    ring(R_RUNES, BOW.x + dx * 0.4, AH, BOW.z + dz * 0.4, dx, 0, dz, 0.75, TEAL, 2.4 * pw, 0.18, 0.72, 3.2); ring(R_SHOCK, BOW.x + dx * 0.5, AH, BOW.z + dz * 0.5, dx, 0, dz, 0.45, TEAL, 3.4 * pw, 0.1, 1.05, 5.5);
    ring(R_SHOCK, BOW.x, AH - 0.1, BOW.z, 0, 1, 0, 0.45, TEAL, 0.8 * pw, 0.3, 1.25);
    for (let i = count(46); i--;) { const s = 1.5 + rnd() * 5, u = ball(), c = rnd() < 0.35 ? GOLD : TEAL; emit(GRAIN, BOW.x + dx * 0.3, AH, BOW.z + dz * 0.3, dx * s + u[0] * 1.1, u[1] * 0.9 + 0.3, dz * s + u[2] * 1.1, 0.5 + rnd() * 1.1, c[0], c[1], c[2], 0.008, 2.6, 0.6, 1); }
    tmp.set(BOW.x, AH, BOW.z); ctx.glow?.(tmp, ARCANE, 2.2 * pw, 3, 0.45);
  });
  const tmp = new THREE.Vector3();

  on('bounce', (e) => {
    const p = e.pos, n = e.n, mult = Math.max(1, e.mult || 1), pw = Math.min(1.7, 0.85 + 0.17 * mult), G = ctx.tw('gravity'), block = e.kind === 'block', near = e.kind === 'near'; let rx = n.x, rz = n.z;
    const segs = ctx.flight?.path?.segs; if (segs) for (let j = 1; j < segs.length; j++) if (Math.hypot(segs[j].x - p.x, segs[j].z - p.z) < 0.12) { rx = segs[j].dx; rz = segs[j].dz; }
    const x = p.x + n.x * 0.05, y = p.y, z = p.z + n.z * 0.05, tx = -n.z, tz = n.x;
    for (let i = count((FIELDS ? 16 : 78) * pw); i--;) {                  // hot sparks: a fan along the reflection, skewed up
      const s = (2 + 8.5 * rnd() * rnd() + 1.2) * pw, u = ball(), k = 0.38 + 0.4 * rnd();
      emit(SPARK, x, y, z, (rx * 0.8 + n.x * 0.35 + u[0] * k) * s, (0.28 + u[1] * 0.55) * s * 0.85, (rz * 0.8 + n.z * 0.35 + u[2] * k) * s, 0.35 + rnd() * 0.85, HOT[0], HOT[1], HOT[2], 0.004 + 0.005 * rnd(), 1.1, G, 1, rnd() * 0.02);
    }
    for (let i = count(FIELDS ? 5 : 20); i--;) { const a = rnd() * 6.28, s = 1 + rnd() * 3.4, c = Math.cos(a) * s, h = Math.sin(a) * s; emit(SPARK, x, y, z, tx * c + n.x * 0.5, h, tz * c + n.z * 0.5, 0.25 + rnd() * 0.4, HOT[0], HOT[1], HOT[2], 0.0045, 2, G, 1); } // splash along the plate
    const dc = FIELDS ? (block ? LEAFG : CHIP) : block ? LEAFG : near ? BRASS : STONE;
    for (let i = count(FIELDS ? 10 : 22); i--;) { const s = 0.5 + rnd() * 2.2, u = ball(); emit(PUFF, x, y - 0.05, z, (n.x * 0.75 + rx * 0.4 + u[0] * 0.6) * s, u[1] * 0.5 * s, (n.z * 0.75 + rz * 0.4 + u[2] * 0.6) * s, 1.3 + rnd() * 1.9, dc[0], dc[1], dc[2], 0.24 + 0.2 * rnd(), 2.3, 0.06, 0); }
    for (let i = count(26); i--;) { const s = 0.6 + rnd() * 2.6, u = ball(), c = FIELDS ? (rnd() < 0.55 ? GRASS : CHIP) : rnd() < 0.5 ? BRASS : dc; emit(NEEDLE, x, y, z, (n.x + u[0] * 0.8) * s, (u[1] * 0.7 + 0.5) * s, (n.z + u[2] * 0.8) * s, 1 + rnd() * 1.6, c[0], c[1], c[2], 0.012 + 0.014 * rnd(), 0.6, G, 1); }
    if (FIELDS) for (let i = count(34); i--;) { const s = 0.4 + rnd() * 1.6, u = ball(); emit(GRAIN, x, y, z, (n.x * 0.6 + u[0]) * s, (u[1] * 0.6 + 0.6) * s, (n.z * 0.6 + u[2]) * s, 1.4 + rnd() * 2, POLLEN[0], POLLEN[1], POLLEN[2], 0.008 + 0.008 * rnd(), 2.2, 0.25, 0); }
    for (let i = 7; i--;) { const a = rnd() * 6.28, s = 0.9 + rnd() * 1.5, c = Math.cos(a) * s, w = rnd() * 0.6; emit(RUNE, x + n.x * 0.1, y, z + n.z * 0.1, tx * c + n.x * 0.9, Math.sin(a) * s * 0.7 + 0.35, tz * c + n.z * 0.9, 1.1 + rnd() * 0.9, TEAL[0] + (GOLD[0] - TEAL[0]) * w, TEAL[1] + (GOLD[1] - TEAL[1]) * w, TEAL[2] + (GOLD[2] - TEAL[2]) * w, 0.1 + 0.05 * rnd(), 2.4, -0.1, 0); }
    ring(R_RUNES, x, y, z, n.x, 0, n.z, 1.15, TEAL, 2.6 * pw, 0.12, 0.62 + 0.08 * mult, 0.12); ring(R_SHOCK, x, y, z, n.x, 0, n.z, 0.38, GOLD, 4.5 * pw, 0.05, 0.95, 0.3); ring(R_STAR, x, y, z, 0, 1, 0, 0.16, HOT, ctx.reduced ? 2.5 : 8, 0.1, 0.55 * pw);
    ctx.glow?.(tmp.copy(p).addScaledVector(n, 0.25), EMBER, 2.4 * pw, 3, 0.4);
  });

  on('break', (e) => {
    const i = e.disc | 0, dd = ctx.stage?.discs?.[i], R = ctx.stage?.R || 0.93, p = e.pos, d = e.dir, last = !!e.last, cx = dd ? dd.x : p.x, cz = dd ? dd.z : p.z, tile = U.uDiscX.value[i]?.w ?? i, G = ctx.tw('gravity');
    const cs = Math.cos(DISC_TILT), sn = Math.sin(DISC_TILT), big = last ? 1.35 : 1, late = 0.07 / 2; // Y axis = (0, sn, -cs), like uDiscY
    const at = (r0) => { const r = Math.sqrt(r0 + (1 - r0) * rnd()) * 0.97, a = rnd() * 6.2832; lx = Math.cos(a) * r; ly = Math.sin(a) * r; wx = cx + lx * R; wy = AH + ly * R * sn; wz = cz - ly * R * cs; const hx = wx - p.x, hz = wz - p.z, l = Math.hypot(hx, hz) + 0.05; hd = l; ox = hx / l; oz = hz / l; };
    let lx = 0, ly = 0, wx = 0, wy = 0, wz = 0, ox = 0, oz = 0, hd = 0;
    for (let k = count(30 * big); k--;) { at(0); const s = 0.4 + rnd() * 1.7, f = 0.5 + rnd() * 1.9; emit(PUFF + OWN, wx, wy, wz, ox * s + d.x * f, 0.25 + rs() * 0.9, oz * s + d.z * f, 2.6 + rnd() * 2.6, lx, ly, tile, 0.26 + 0.24 * rnd(), 1.9, 0.045, 0, hd * late); }
    for (let k = count(270 * big); k--;) { at(0); const s = 0.4 + 4.6 * rnd() * rnd(), f = rnd() * 3.6, u = ball(); emit(GRAIN + OWN, wx, wy, wz, ox * s + d.x * f + u[0] * 0.7, 0.6 + u[1] * 1.7 + rnd() * 1.1, oz * s + d.z * f + u[2] * 0.7, 1.3 + rnd() * 2.9, lx, ly, tile, 0.007 + 0.009 * rnd() * rnd(), 2.1, 0.55, 1, hd * late); }
    for (let k = count(80 * big); k--;) { at(0); const s = 1 + rnd() * 4.2, f = 0.6 + rnd() * 4; emit(NEEDLE + OWN, wx, wy, wz, ox * s + d.x * f, 0.8 + rnd() * 3.4, oz * s + d.z * f, 1.6 + rnd() * 2.4, lx, ly, tile, 0.022 + 0.04 * rnd() * rnd(), 0.35, G, 1, hd * late); }
    const g = lin(RING_COLORS[Math.min(4, Math.max(0, Math.ceil((e.ring || 1) / 2) - 1))]), w = [g[0] * 0.6 + 0.4, g[1] * 0.6 + 0.35, g[2] * 0.6 + 0.35];
    ring(R_SHOCK, p.x, p.y, p.z, 0, cs, sn, 0.5 * big, w, 2.6, 0.1, 2.1 * big); ring(R_STAR, p.x, p.y, p.z, 0, 1, 0, 0.13, w, ctx.reduced ? 2 : last ? 1 : 4, 0.1, last ? 0.42 : 0.6);
    ctx.glow?.(tmp.set(p.x, p.y + 0.2, p.z), RING_COLORS[Math.min(4, Math.max(0, Math.ceil((e.ring || 1) / 2) - 1))], last ? 1.7 : 2, last ? 3.8 : 3.4, last ? 0.32 : 0.4);
    if (last) {                                             // the last one: gold in everything
      for (let k = count(110); k--;) { const u = ball(), s = 1.2 + 5 * rnd() * rnd(); emit(GRAIN, p.x, p.y, p.z, u[0] * s + d.x * 1.8, u[1] * s * 0.7 + 1.5, u[2] * s + d.z * 1.8, 1.8 + rnd() * 3, 1, 0.58, 0.16, 0.005 + 0.007 * rnd(), 1.8, 0.7, 1); }
      for (let k = count(50); k--;) { const u = ball(), s = 2 + 6 * rnd(); emit(SPARK, p.x, p.y, p.z, u[0] * s + d.x * 2.5, Math.abs(u[1]) * s * 0.6 + 1, u[2] * s + d.z * 2.5, 0.5 + rnd() * 0.9, 1, 0.68, 0.28, 0.006, 1.3, G * 0.7, 1); }
      ring(R_RUNES, cx, AH + 0.06, cz, 0, cs, sn, 1.5, GOLD, 1.9, 0.4, 1.9, 0.25, 0.05); ring(R_SHOCK, cx, AH, cz, 0, 1, 0, 0.9, GOLD, 1.5, 0.2, 3.2, 0, 0.09);
    }
  });

  on('arrowend', (e) => {
    const p = e.pos, d = e.dir || { x: 0, z: 0 };
    for (let k = Math.max(9, count(24)); k--;) { const u = ball(), c = rnd() < 0.4 ? GOLD : TEAL, b = -rnd() * 0.8; emit(MOTH, p.x + d.x * b, p.y + rs() * 0.05, p.z + d.z * b, u[0] * 0.9 + d.x * 0.9, 0.5 + rnd() * 0.8, u[2] * 0.9 + d.z * 0.9, 1.8 + rnd() * 2, c[0], c[1], c[2], 0.045 + 0.035 * rnd(), 1.1, -0.28, 0, rnd() * 0.25); }
    for (let k = count(46); k--;) { const u = ball(), b = -rnd() * 0.9; emit(GRAIN, p.x + d.x * b, p.y, p.z + d.z * b, u[0] * 0.7 + d.x, u[1] * 0.6 + 0.2, u[2] * 0.7 + d.z, 0.8 + rnd() * 1.6, TEAL[0], TEAL[1], TEAL[2], 0.009, 1.8, 0.1, 0); }
    ring(R_RUNES, p.x, p.y, p.z, 0, 1, 0, 0.9, TEAL, 1.5, 0.1, 0.55, 0.3); ctx.glow?.(tmp.copy(p), ARCANE, 2, 2.6, 0.6);
  });
  on('end', (e) => {
    if (!e?.win) return;
    for (let k = count(230); k--;) { const c = [GOLD, ROSE, GOLD, TEAL, ROSE][(rnd() * 5) | 0]; emit(PETAL, rs() * 6.6, 4.2 + rnd() * 3.6, YARD.z0 - 0.5 + rnd() * 18, 0.15, -0.5, 0.12, 7.5 + rnd() * 3.5, c[0], c[1], c[2], 0.045 + 0.035 * rnd(), 1.1, 0.95, 1, rnd() * 6); }
  });
  on('stage', () => {                                       // dust gathers where the new glass will knit
    const T = ctx.tw('regrow'); (ctx.stage?.discs || []).forEach((d, i) => { for (let k = count(46); k--;) { const a = rnd() * 6.28, r = Math.sqrt(rnd()) * 0.95; emit(SPIRAL + OWN, d.x, AH, d.z, 0.5 + rnd() * 1.5, rnd() * 6.28, 0.7 * rs(), T * 0.55, Math.cos(a) * r, Math.sin(a) * r, i, 0.009 + 0.006 * rnd(), 0.8 + rnd(), 0, 0, rnd() * T * 0.45); } });
  });

  function update(dt) {
    uT.value = ctx.time; ctx.renderer.getDrawingBufferSize(size); uPx.value = 2 * Math.tan(ctx.camera.fov * Math.PI / 360) / Math.max(1, size.y); uMote.value = Math.min(1.5, ctx.tw('dust')) * (amt < 0.5 ? 0.5 : 1);
    pull += (pullTo - pull) * Math.min(1, dt * 9); spin += dt * (0.03 + pull * 0.16); uPull.value.set(pull < 0.012 ? 0 : pull, spin % 1);
    if (pullTo > 0.05) {
      acc = Math.min(4, acc + dt * (14 + 50 * pull) * amt * ctx.tw('dust'));
      while (acc >= 1) { acc--; const c = rnd() < 0.3 ? GOLD : TEAL; emit(SPIRAL, BOW.x, AH, BOW.z, 0.8 + rnd() * 0.7, rnd() * 6.2832, 0.5 * rs(), 1.1 - 0.4 * pull, c[0], c[1], c[2], 0.009, 0.7 + pull, 0, 0); }
    }
    const rdt = Math.min(0.1, Math.max(0, (ctx.rt ?? 0) - lastRt)) || dt; lastRt = ctx.rt ?? 0;   // real time: the hold also slows the game clock
    dimK += ((ctx.hold ? ctx.tw('trailDim') ?? 0.13 : 1) - dimK) * Math.min(1, rdt * 14);
    trail.material.uniforms.uCa.value.fromArray(TEAL).multiplyScalar(dimK); trail.material.uniforms.uCb.value.fromArray(GOLD).multiplyScalar(dimK);
    const f = ctx.flight;
    if (f && f.path && (f !== fl || fresh || f.s < lastS - 0.5)) { fl = f; fresh = false; startTrail(f); }
    if (live) {
      if (f && f === fl) { const h = heads[slot], s = Math.min(f.s, f.path.len); shed(f, s); h.x = f.s; if (f.speed) h.y = f.speed; lastS = f.s; }
      else { live = false; heads[slot].x = Math.max(heads[slot].x, fl.path.len); }
    }
    let vis = false;
    for (let i = 0; i < SLOTS; i++) { const h = heads[i]; if (!(live && i === slot)) h.x += h.y * dt; if (h.z > 0) { vis = true; if (h.x > h.w + h.y * FADE * 1.05) h.z = 0; } }
    if (!f) fl = null;
    trail.visible = vis;
    if (d1 >= 0) { pb.addUpdateRange(d0 * 16, (d1 - d0 + 1) * 16); pb.needsUpdate = true; d0 = 1e9; d1 = -1; }
  }
  function setTier(t) { amt = TIER_AMT[t] ?? 1; poolN = TIER_N[t] ?? POOL; pGeo.instanceCount = poolN; if (cur >= poolN) cur = MOTES; }
  return { update, setTier, burst: (kind, data) => ctx.bus.emit(kind, data), stats: () => ({ pool: poolN, tris: poolN * 2 + RINGS * 2 + (NS - 1) * 2 * SLOTS }) };
}

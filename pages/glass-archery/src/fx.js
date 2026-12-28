// Glass Archery fx (owner F): sparks, coloured glass dust, rune light trail, rings, motes, petals.
// New worlds add leaves, flames, drops, snow flakes and hot chips to the same pool, so they cost no extra draw.
// 3 draws: one stateless GPU particle pool (all motion is a closed form of ctx.time, so slow-mo is exact), one trail ribbon, one ring pool.
import * as THREE from 'three';
import { BIG, NLIT, OUTDOOR, NEW_WORLD, WORLD, LEVEL, YARD, BOW, AH, ARCANE, EMBER, RING_COLORS, DISC_TILT, MARKS, mulberry32, noise2 } from './layout.js';
import { LOOK } from './cover-looks.js';
import { BAR_COLOR } from './barriers.js';

const POOL = NEW_WORLD ? 4200 : 3000, MOTES = 300, RINGS = NEW_WORLD ? 44 : 28, TIER_N = NEW_WORLD ? [1200, 2400, 4200, 4200] : [800, 1700, 3000, 3000], TIER_AMT = [0.34, 0.62, 1, 1.15];
const NS = 320, SLOTS = 2, FADE = 3.2;                       // trail samples per shot, shots kept, seconds
const SPARK = 0, PUFF = 1, GRAIN = 2, NEEDLE = 3, MOTH = 4, PETAL = 5, SPIRAL = 6, MOTE = 7, RUNE = 8, OWN = 16; // OWN: colour comes from the disc's glass
const LEAF = 9, FLAME = 10, DROP = 11, FLAKE = 12, HOTCHIP = 13, LIFT = 32;             // new worlds only. LIFT: the leaf starts on the ground
const R_SHOCK = 0, R_RUNES = 1, R_STAR = 2, R_BOW = 3;
const lin = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
const TEAL = lin(ARCANE), GOLD = lin(EMBER), HOT = [1, 0.62, 0.24], STONE = [1, 0.84, 0.72], BRASS = [0.95, 0.6, 0.24], ROSE = lin(0xff7f9c), LEAFG = [0.62, 0.86, 0.45], CHIP = [0.72, 0.68, 0.6], GRASS = [0.42, 0.72, 0.2], POLLEN = [1, 0.82, 0.28];
const W_CHIP = lin(WORLD.chip ?? 0xffffff), W_DUST = LEVEL === 'desert' ? [0.66, 0.56, 0.44] : LEVEL === 'clouds' ? [0.56, 0.58, 0.64] : LEVEL === 'moon' ? [0.42, 0.44, 0.5] : LEVEL === 'lake' ? [0.7, 0.86, 0.95] : lin(WORLD.dust ?? 0xffffff), W_G = NEW_WORLD ? WORLD.shard?.g ?? 1 : 1;
const ICE = [0.62, 0.9, 1], FOAM = [0.8, 0.92, 1], FIRE = [1, 0.36, 0.07], LAMP = [1, 0.62, 0.22], ASH = [0.1, 0.075, 0.07], SILVER = [0.82, 0.87, 1];
const LEAVES = [0xc4261a, 0xe0461c, 0xa81d22, 0xd96a1e, 0xd2331f, 0xf0922a, 0xc92a1c].map(lin);
const TR_A = LEVEL === 'autumn' ? [0.95, 0.5, 0.16] : LEVEL === 'lake' ? [0.34, 0.86, 1] : TEAL, TR_B = LEVEL === 'autumn' ? [0.9, 0.2, 0.08] : LEVEL === 'lake' ? [0.75, 0.95, 1] : GOLD;
const LONG = LEVEL === 'lake' ? 0.4 : 0;                       // ice: every bounce leaves a longer, brighter trail
const WET = LEVEL === 'storm' || LEVEL === 'river';
const CV = { leaf: LOOK.leaves.flatMap((l) => [lin(l.a), lin(l.b)]), petal: LOOK.petal.map(lin), dust: lin(LOOK.dust), ember: lin(LOOK.ember) };      // the plants over the glass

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
uniform float uFxT, uFxPx, uFxMote; uniform vec3 uFxSun, uFxSunDir, uFxSky; uniform sampler2D uFxGlass; uniform vec3 uFxRing[5];${NEW_WORLD ? ` uniform vec2 uFxDisc[${NLIT}]; uniform float uFxTail;` : ''}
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
    vec2 l = aC.xy; float tile = ${BIG ? 'mod(aC.z + .5, 4.) - .5' : 'aC.z'}; vec4 g = vec4(0.);
    for (int i = 0; i < 3; i++) { vec2 q = l*(1. - .07*float(i)) + vec2(.02, -.015)*float(i); vec4 s = textureLod(uFxGlass, (vec2(mod(tile, 2.), floor(tile*.5)) + .5 + .48*q)*.5, 0.); if (s.a > g.a + .2) g = s; }
    vec3 rc = uFxRing[int(clamp((1. - length(l))*5., 0., 4.))]; col = g.a > .5 ? mix(rc, g.rgb, .75) : rc;
    float m = max(col.r, max(col.g, col.b)); col = pow(col/max(m, .02), vec3(1.25))*max(m, .6);
  }
  float s = aS.x, a = 1., len = 0.${NEW_WORLD ? ', air = 1.' : ''}; vec2 ax = vec2(1., 0.);
  if (kind == ${MOTE}) {
    vec3 b = vec3(15., 6.4, 27.), q = aP.xyz*b + vec3(.05, -.018 - .02*r.x, .03)*uFxT + .35*vec3(sin(uFxT*.21 + r.x*40.), sin(uFxT*.17 + r.y*40.), cos(uFxT*.19 + r.z*40.));
    p = mod(q, b) - vec3(7.5, 0., 8.5); v = vec3(0.); a = uFxMote*smoothstep(0., .4, p.y)*smoothstep(6.4, 5., p.y)*step(r.w, uFxMote);
  } else if (kind == ${SPIRAL}) {                        // aV = radius, angle, rise ; aS.y = turns
    float e = 1. - k, an = aV.y + aS.y*(k*k*.6 + k*.4)*6.2832; vec3 o = aP.xyz;${NEW_WORLD ? ` ${BIG ? `int own = int(aC.z + .5)/4 - 1; if ((raw & ${OWN}) != 0 && own >= 0)` : `if ((raw & ${OWN}) != 0)`} o.xz = uFxDisc[${BIG ? 'own' : 'int(aC.z + .5)'}];` : ''} p = o + vec3(cos(an)*aV.x*(e*.92 + .08), aV.z*e*sin(an*1.5 + r.x*6.), sin(an)*aV.x*(e*.92 + .08)); v = vec3(0.);
  }${NEW_WORLD ? /* glsl */` else if (kind == ${LEAF}) {     // pulled along by the arrow, flung out on a screw line, then rocking down to the ground
    vec3 dr = normalize(vec3(aV.x, 0., aV.z) + vec3(1e-5, 0., 0.)), sd = vec3(-dr.z, 0., dr.x); float open = .3 + .7*(1. - exp(-12.*t)), an = aS.w + aS.y*(1. - exp(-.6*t))/.6;
    p = aP.xyz + vec3(aV.x, 0., aV.z)*(1. - exp(-2.4*t)) + (sd*cos(an) + vec3(0., sin(an)*exp(-.4*t), 0.))*aV.y*open*(1. + .5*t/(1. + t));
    if ((raw & ${LIFT}) != 0) p.y += .95*(1. - exp(-4.5*t));
    p.y -= aS.z*(t - (1. - exp(-1.3*t))/1.3); air = smoothstep(.04, .5, p.y);
    p.xz += .26*vec2(sin(t*2.3 + r.x*30.), cos(t*1.9 + r.y*30.))*min(1., t)*air; p.y = max(p.y, .035 + .02*r.x); v = vec3(0.);
  }` : ''} else {
    fxSim(t, p, v);
${NEW_WORLD ? `    if (kind == ${FLAKE}) p += .2*smoothstep(0., 1.2, t)*vec3(sin(t*1.5 + r.x*30.), 0., cos(t*1.2 + r.z*30.));
` : ''}    if (kind == ${PUFF} || kind == ${MOTH} || kind == ${GRAIN}) {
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
  }${NEW_WORLD ? /* glsl */` else if (kind == ${LEAF}) {     // a real card in space, so it turns its face to the sun and to the lens
    float yw = r.z*6.283 + t*(r.y - .5)*3.4*air, ro = t*(2.6 + 3.4*r.x) + r.y*9., tw = r.w*6.283;
    vec3 N = normalize(mix(vec3(0., 1., 0.), vec3(sin(ro)*cos(yw), abs(cos(ro)) + .02, sin(ro)*sin(yw)), air)), T = normalize(cross(N, vec3(-sin(yw), 0., cos(yw)))), B = cross(N, T);
    float sz = max(s, px*3.)*(.4 + .6*min(1., t*14.))*mix(1., smoothstep(.7, 1.9, z), uFxTail), nl = dot(N, uFxSunDir), through = step(0., nl*dot(N, toP));      // through: the sun shines through it from behind
    vec2 c = mat2(cos(tw), sin(tw), -sin(tw), cos(tw))*position.xy*sz; vec3 q = p + T*c.x + B*c.y;
    float fade = min(1., (1. - k)*5.)*smoothstep(.45, 1.1, z);
    vCol = vec4(col*(lit*(.16 + mix(.34, .62, through)*abs(nl)) + uFxSky*1.1 + glowAt(p, N)*.6) + col*col*lit*.22*through*abs(nl), .97)*fade; vX.x = through;
    gl_Position = projectionMatrix*(viewMatrix*vec4(q, 1.)); return;
  } else if (kind == ${FLAME}) {
    vec2 d = (viewMatrix*vec4(v*.25 + vec3(0., 1., 0.), 0.)).xy; ax = normalize(d + vec2(0., 1e-3)); hs = vec2(.62, 1.)*max(s*(.55 + .9*k)*(1. - .35*k), px*2.);
    near = smoothstep(.7, 2.2, z)*mix(1., .5, uFxTail); vCol = vec4(vec3(2.6), .3)*smoothstep(0., .04, t)*(1. - k);
  } else if (kind == ${DROP}) {                          // water drop or grain of sand: a short streak, lit
    vec3 vv = (viewMatrix*vec4(v, 0.)).xyz; vec2 d = vv.xy + mv.xy*vv.z/z; float sp = length(d); ax = sp > .01 ? d/sp : ax; float w = max(s*.62, px*.7); hs = vec2(w, w + min(sp*.016, .13));
    float fade = t > aS.w ? max(0., 1. - (t - aS.w)*${WET ? '9.' : '1.2'}) : min(1., (1. - k)*4.); ${WET ? `float gl = pow(abs(sin(t*9. + r.x*30.)), 10.);
    vCol = vec4(col*(lit*ph*.22 + uFxSky*1.3 + glowAt(p, vec3(0., 1., 0.))*.8) + (lit*.8 + .25)*gl, .4)*fade;` : 'vCol = vec4(col*(lit*(.16 + .1*ph) + uFxSky*.5), .85)*fade;'}
  } else if (kind == ${FLAKE}) {
    float w = max(s, px*1.1), an = r.z*6.283 + t*(r.w - .5)*2.5, f = pow(abs(sin(t*(1.5 + 3.*r.x) + r.y*30.)), 14.); ax = vec2(cos(an), sin(an)); hs = vec2(w*(.55 + .45*abs(cos(t*(1. + 2.*r.y)))), w)*(1. + .7*f); hs = min(hs, vec2(z*.035)); near *= mix(1., smoothstep(.9, 2., z), uFxTail);
    vCol = vec4(col*(lit*.18*ph + uFxSky*.8 + .3) + (col*.5 + .5)*f*1.8, .4)*smoothstep(0., .05, t)*min(1., (1. - k)*2.5); vX.x = f;
  } else if (kind == ${HOTCHIP}) {                       // black glassy rock, the broken edge still glows
    bool rest = t > aS.w && dot(v, v) < 1e-5; float sp = rest ? r.x*30. : t*(6. + 12.*r.x) + r.y*9., an = r.z*6.28 + (rest ? 0. : t*(r.w - .5)*12.), f = abs(cos(sp));
    ax = vec2(cos(an), sin(an)); hs = vec2(max(s*(.3 + .6*f), px), max(s, px*1.8)); vX = vec3(k, exp(-t*(.7 + r.x)), r.y);
    vCol = vec4(col*(lit*.25*ph + uFxSky*.5) + lit*.35*pow(f, 22.), .95)*min(1., (1. - k)*4.);
  }` : ''} else {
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
${NEW_WORLD ? /* glsl */`  else if (k == ${LEAF}) {                               // maple hand, or a plain beech leaf; veins, stalk
    float vein, sh; vec2 q = u + vec2(0., .22); float a = atan(q.x, q.y), rr = length(q), e = max(fwidth(u.x), .02);
    if (vKind.y % 3 != 0) { float R = (.34 + .74*pow(abs(cos(a*2.5)), .75))*(1. - .13*abs(a)) + .035*cos(a*25.); sh = smoothstep(R, R - e*2.2 - .02, rr); vein = exp(-abs(sin(a*2.5))*rr*26.); }
    else { float w = .5*sqrt(max(0., 1. - u.y*u.y))*(1. - .25*u.y) + .02*cos(u.y*40.); sh = smoothstep(w, w - e*2. - .02, abs(u.x)); vein = max(exp(-abs(u.x)*34.), .6*exp(-abs(sin((u.y - abs(u.x)*.8)*13.))*7.)); }
    float stem = smoothstep(.035 + e, .02, abs(u.x + .1*(u.y + .3)*(u.y + .3)))*step(-.99, u.y)*step(u.y, -.2); m = max(sh, stem); if (m < .02) discard;
    vec3 c = vCol.rgb*(.74 + .4*rr + .3*vX.z*sin(u.y*5. + vX.y*9.))*(1. + mix(.3, -.35, vX.x)*vein); o = vec4(c*mix(.55, 1., sh), vCol.a)*m; return; }
  else if (k == ${FLAME}) { float n = texture(uFxAtlas, vec2(u.x*.17 + vX.y*3., u.y*.13 - vX.x*.55 + vX.z*3.)).g, w = .72 - .42*smoothstep(-.6, 1., u.y), h = 1. - length(vec2(u.x/w, u.y + .12)) + (n - .5)*1.3 - vX.x*.45;
    m = smoothstep(0., .4, h)*(1. - smoothstep(.7, 1., d)); if (m < .004) discard; vec3 c = mix(vec3(.9, .1, .015), vec3(1., .42, .07), smoothstep(.05, .5, h)); c = mix(c, vec3(1., .86, .45), smoothstep(.45, 1., h)); o = vec4(c*vCol.rgb, vCol.a)*m; return; }
  else if (k == ${DROP}) { m = 1. - smoothstep(.25, 1., d); }
  else if (k == ${FLAKE}) { float rr = sqrt(d), a = mod(atan(u.y, u.x), 1.0472) - .5236; vec2 q = rr*vec2(cos(a), abs(sin(a))); m = exp(-q.y*24.) + exp(-abs(q.y - (q.x - .3)*.8)*26.)*step(.3, q.x)*step(q.x, .62); m = m*(1. - smoothstep(.8, 1., rr)) + exp(-d*(9. - 4.*vX.x))*(.5 + vX.x); }
  else if (k == ${HOTCHIP}) { float h = min(min(.8 - u.x*.8 - u.y*.35, .75 + u.x*.9 - u.y*(.1 + .4*vX.z)), min(.85 + u.y*.9 - u.x*.3*vX.z, .8 - u.y*.8 + u.x*.4)); m = smoothstep(0., .08, h); if (m < .02) discard;
    o = vec4(vCol.rgb + vec3(3.4, .8, .12)*vX.y*vCol.a*(exp(-h*7.) + .12*vX.y), vCol.a)*m; return; }
` : ''}  else { vec2 q = u*.5 + .5; float g = texture(uFxAtlas, (gu + q)*.25, -.6).r, n = texture(uFxAtlas, q*.4 + vX.yz).g; m = g*g*1.1*smoothstep(vX.x*1.15 - .28, vX.x*1.15, n + .06); m += g*smoothstep(.12, 0., abs(n + .06 - vX.x*1.1))*.8*step(.05, vX.x); }
  if (m < .003) discard; o = vCol*m;
}`;

// ---------- trail ----------
const TV = /* glsl */`
in vec4 aT; in vec4 aD;                                  // xz, s, side ; dir xz, slot, bounce count
uniform vec4 uHead[${SLOTS}]; uniform float uFxPx; out vec4 vT; out vec2 vS; out float vN;${NEW_WORLD ? ` uniform vec2 uHot; out float vF;` : ''}
void main(){
  vec4 h = uHead[int(aD.z + .5)]; float s = min(aT.z, h.x), age = (h.x - aT.z)/h.y; gl_Position = vec4(3., 3., 3., 1.);
  vec3 dir = vec3(aD.x, 0., aD.y), p = vec3(aT.x, ${AH.toFixed(3)}, aT.y) - dir*(aT.z - s);    // samples ahead of the arrow collapse on its head
  age = max(age, 0.)${LONG ? `/(1. + ${LONG.toFixed(2)}*min(aD.w, 4.))` : ''}; float k = age/${FADE.toFixed(2)};
  p.y += .05*sin(s*2.3 + age*1.7)*smoothstep(0., .8, age) + .1*k*k;
  vec3 e = p - cameraPosition, sd = cross(dir, e); float z = length(e), l = length(sd)/z; sd = normalize(sd + vec3(0., 1e-5, 0.)); float w = max(.15 + .13*k, z*uFxPx*6.5);
  vT = vec4(s, aT.w, age, aD.w); vS = vec2(h.z*step(k, 1.), h.x - s); vN = smoothstep(.35, 1.6, z)*smoothstep(.02, .16, l);
${NEW_WORLD ? '  vF = smoothstep(0., .8, s - (aD.z < .5 ? uHot.x : uHot.y));\n' : ''}  if (h.z <= 0.) return; gl_Position = projectionMatrix*viewMatrix*vec4(p + sd*aT.w*w, 1.);
}`;
const TF = /* glsl */`
precision highp float; in vec4 vT; in vec2 vS; in float vN; out vec4 o; uniform float uFxT; uniform sampler2D uFxAtlas; uniform vec3 uCa, uCb;${NEW_WORLD ? ' in float vF; uniform float uDimW;' : ''}
float ln(float d, float w){ return w*w/(d*d + w*w); }
void main(){
  float s = vT.x, x = vT.y, age = vT.z, k = clamp(age/${FADE.toFixed(2)}, 0., 1.), sp = .1 + .5*(1. - exp(-age*3.));
  float n = texture(uFxAtlas, vec2(s*.09 - uFxT*.02, x*.06 + s*.013)).g, n2 = texture(uFxAtlas, vec2(s*.23 + uFxT*.05, .3)).g;
  vec3 c = mix(uCa, uCb, clamp(vT.w*.38, 0., .85));${NEW_WORLD ? ' c = mix(c, vec3(1., .3, .05)*uDimW, vF);' : ''}
  float w = .032 + .02*k, strands = 0.;
  for (int i = 0; i < 3; i++) { float f = float(i)*2.094, off = sp*sin(s*(3.1 + .5*float(i)) + f + uFxT*(.9 - .5*float(i)) + n*3.)*(.65 + .3*n2); strands += ln(x - off, w)*(.55 + .45*sin(s*9. + f*3. - uFxT*5.)); }
  float env = 1. - x*x; env *= env; float dissolve = smoothstep(k*1.25 - .35, k*1.25, n + .1), f = pow(1. - k, 1.35);
  float head = exp(-vS.y*1.5), core = ln(x, .045)*exp(-age*5.);
  vec3 col = c*(strands*1.5*f*dissolve + exp(-x*x*7.)*.2*f) + mix(c, vec3(1.), .4)*core*2.6 + mix(c, vec3(1.), .35)*exp(-x*x*16.)*head*2.2;
${NEW_WORLD ? `  col *= ${LONG ? '(1. + .45*min(vT.w, 4.))*' : ''}mix(.45, 1., uDimW)${LEVEL === 'autumn' ? '*.6' : ''};\n` : ''}  float al = ${NEW_WORLD ? 'mix(.35, 1., uDimW)*' : ''}clamp(exp(-x*x*5.)*.38*f + strands*.25*f*dissolve, 0., .7);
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
  const own = Array.from({ length: NLIT }, (_, k) => ctx.lit?.[k] ?? k), uDiscs = { value: Array.from({ length: NLIT }, () => new THREE.Vector2()) }, uTail = { value: 0 }, uHot = { value: new THREE.Vector2(1e6, 1e6) }, uDimW = { value: 1 };
  let amt = 1, poolN = POOL;
  const looks = () => (ctx.api.looks && ctx.api.looks.shot !== 'classic' ? ctx.api.looks : null);   // a projectile look brings its own trail, launch, bounce and end
  const blend = { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, glslVersion: THREE.GLSL3, fog: false };
  const add = (geo, mat, order) => { const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.renderOrder = order; m.layers.enable(1); m.matrixAutoUpdate = false; group.add(m); return m; };
  const quad = (buf, n) => {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    ['aP', 'aV', 'aC', 'aS'].forEach((k, i) => g.setAttribute(k, new THREE.InterleavedBufferAttribute(buf, 4, i * 4))); g.instanceCount = n; return g;
  };

  // particles
  const A = new Float32Array(POOL * 16), pb = new THREE.InstancedInterleavedBuffer(A, 16, 1); pb.setUsage(THREE.DynamicDrawUsage);
  for (let i = 0; i < POOL; i++) A[i * 16 + 3] = -999, A[i * 16 + 7] = 0.001;
  for (let i = 0; i < MOTES; i++) { const o = i * 16, w = rnd(); A.set([rnd(), rnd(), rnd(), 0, 0, 0, 0, 1, ...(NEW_WORLD ? [0.4 + 0.6 * W_DUST[0], 0.4 + 0.6 * W_DUST[1], 0.4 + 0.6 * W_DUST[2]] : [1, 0.86 + 0.1 * w, 0.7 + 0.25 * w]), MOTE, 0.004 + 0.007 * rnd() * rnd(), 0, 0, 1e9], o); }
  const pGeo = quad(pb, POOL);
  const pMat = new THREE.ShaderMaterial({ ...blend, vertexShader: (atm?.ATMOS_GLSL ?? FALLBACK) + PV, fragmentShader: PF,
    uniforms: { ...(atm?.atmosUniforms?.(ctx) ?? {}), uFxT: uT, uFxPx: uPx, uFxMote: uMote, uFxSun: U.uSunCol, uFxSunDir: U.uSunDir, uFxSky: U.uSkyCol, uFxGlass: U.uGlassTex, uFxAtlas: uA, ...(NEW_WORLD ? { uFxDisc: uDiscs, uFxTail: uTail } : {}), uFxRing: { value: RING_COLORS.map((c) => new THREE.Vector3(...lin(c))) } } });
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
  const count = (n) => Math.max(1, Math.round(n * amt * ctx.tw('dust') * (ctx.reduced ? (NEW_WORLD ? 0.5 : 0.6) : 1)));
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
  const trail = add(tg, new THREE.ShaderMaterial({ ...blend, vertexShader: TV, fragmentShader: TF, uniforms: { uHead: { value: heads }, uFxT: uT, uFxPx: uPx, uFxAtlas: uA, uCa: { value: new THREE.Vector3(...TR_A) }, uCb: { value: new THREE.Vector3(...TR_B) }, ...(NEW_WORLD ? { uHot, uDimW } : {}) } }), 10);
  trail.visible = false;
  let dimK = 1, lastRt = 0, slot = 0, fl = null, fresh = false, live = false, sRune = 0, sEmber = 0, sWorld = 0, nWorld = 0, fireAt = -1, lastS = 0;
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
    heads[slot].set(0, f.speed || ctx.tw('speed'), 1, f.path.len); sRune = 0.9; sEmber = 0.3; lastS = 0; sWorld = 0.5; nWorld = 0; hot(1e6); live = true;
  }
  const hot = (s) => { if (slot) uHot.value.y = s; else uHot.value.x = s; };
  function along(f, s) { const g = f.path.segs; let j = 0; while (j < g.length - 1 && s > g[j + 1].s0) j++; return g[j]; }
  const RUNE_GAP = LEVEL === 'autumn' ? 1.24 : 0.62;
  function shed(f, s) {                                    // runes and embers left behind, placed exactly on the path whatever the frame time
    const sp = heads[slot].y, thin = NEW_WORLD && ctx.reduced ? 2 : 1;
    if (looks()) sRune = sEmber = s + 1e-3;                  // only the world's own wake
    for (let n = 0; sRune <= s && n < 80; sRune += RUNE_GAP * thin, n++) {
      const g = along(f, sRune), d = sRune - g.s0, j = f.path.segs.indexOf(g), h = Math.min(0.85, j * 0.38), ca = NEW_WORLD && f.burn ? FIRE : TEAL, side = (n + Math.round(sRune / RUNE_GAP)) & 1 ? 0.13 : -0.13;
      emit(RUNE, g.x + g.dx * d - g.dz * side, AH + 0.2 + rnd() * 0.05, g.z + g.dz * d + g.dx * side, g.dx * 0.25, 0.1 + rnd() * 0.08, g.dz * 0.25, FADE * (0.85 + 0.3 * rnd()), ca[0] + (GOLD[0] - ca[0]) * h, ca[1] + (GOLD[1] - ca[1]) * h, ca[2] + (GOLD[2] - ca[2]) * h, 0.17 + 0.04 * rnd(), 0.8, 0, 0, -(s - sRune) / sp);
    }
    const stp = (LEVEL === 'autumn' ? 0.3 : 0.13) * thin / Math.max(0.2, amt * Math.max(0.1, ctx.tw('dust')));
    for (let n = 0; sEmber <= s && n < 200; sEmber += stp, n++) {
      const g = along(f, sEmber), d = sEmber - g.s0, c = NEW_WORLD && f.burn ? FIRE : LEVEL === 'autumn' ? LAMP : rnd() < 0.3 ? GOLD : TEAL; ball();
      emit(GRAIN, g.x + g.dx * d, AH, g.z + g.dz * d, g.dx * 1.2 + dirV[0] * 0.5, dirV[1] * 0.45, g.dz * 1.2 + dirV[2] * 0.5, 0.7 + rnd() * 1.3, c[0], c[1], c[2], 0.007 + 0.006 * rnd(), 2.2, 0.35, 0, -(s - sEmber) / sp);
    }
    if (WAKE) {
      const gap = WAKE.gap * thin / Math.max(0.35, Math.min(1.2, amt * Math.max(0.3, ctx.tw('dust'))));
      for (let n = 0; sWorld <= s && n < 220; sWorld += gap, n++) { const g = along(f, sWorld), d = sWorld - g.s0; WAKE.fn(g.x + g.dx * d, g.z + g.dz * d, g.dx, g.dz, -(s - sWorld) / sp, nWorld++, f, sWorld); }
    }
  }

  // ---------- new worlds: what the arrow stirs up on its way. (x, z) on the path, (dx, dz) heading, dl = delay, n = running number ----------
  const pick = (a) => a[(rnd() * a.length) | 0];
  const leaf = (x, y, z, vx, vz, r, phase, turn, fall, dl, lift = 0) => { const c = pick(LEAVES), b = 0.8 + 0.35 * rnd(), o = cur * 16; emit(LEAF + lift, x, y, z, vx, r, vz, 5.5 + rnd() * 3.5, c[0] * b, c[1] * b, c[2] * b, 0.085 + 0.065 * rnd(), turn, fall, 0, dl); A[o + 15] = phase; };
  const drop = (c, x, y, z, vx, vy, vz, sz, dl = 0) => emit(DROP, x, y, z, vx, vy, vz, 2.2, c[0], c[1], c[2], sz, 0.5, ctx.tw('gravity') * W_G, 1, dl);
  const puff = (c, x, y, z, vx, vy, vz, life, sz, dl = 0) => emit(PUFF, x, y, z, vx, vy, vz, life, c[0], c[1], c[2], sz, 2.1, 0.03, 0, dl);
  const flame = (x, y, z, vx, vy, vz, life, sz, dl = 0) => emit(FLAME, x, y, z, vx, vy, vz, life, 1, 1, 1, sz, 2.4, -1.6, 0, dl);
  const flake = (x, y, z, vx, vy, vz, life, sz, dl = 0) => emit(FLAKE, x, y, z, vx, vy, vz, life, ICE[0] + 0.3 * rnd(), ICE[1], 1, sz, 1.9, 0.42, 1, dl);
  const WAKE = {
    lake: { gap: 0.26, fn(x, z, dx, dz, dl, n, f, s) { const j = f.path.segs.indexOf(along(f, s)); for (let i = 1 + j; i--;) { ball(); flake(x + dirV[0] * 0.1, AH + dirV[1] * 0.1, z + dirV[2] * 0.1, dx * 1.5 + dirV[0] * 0.8, dirV[1] * 0.6 + 0.1, dz * 1.5 + dirV[2] * 0.8, 1.1 + rnd() * 1.3 + 0.3 * j, 0.022 + 0.022 * rnd(), dl); } } },
    clouds: { gap: 0.34, fn(x, z, dx, dz, dl, n) {                // two curtains that open to the sides, and a furrow in the cloud floor
      for (const k of [1, -1]) { const v = 0.9 + rnd() * 0.8, low = (n & 1) === 0; puff(W_DUST, x - dz * 0.26 * k, low ? 0.28 : AH - 0.15 + rs() * 0.25, z + dx * 0.26 * k, -dz * v * k + dx * 0.7, low ? 0.5 : 0.12, dx * v * k + dz * 0.7, 1.5 + rnd() * 1.1, low ? 0.4 : 0.27, dl); } } },
    desert: { gap: 0.3, fn(x, z, dx, dz, dl, n) {                 // the air behind the arrow lifts a line of sand
      const k = n & 1 ? 1 : -1; if (n % 2 === 0) puff(W_DUST, x - dz * 0.12 * k, 0.12, z + dx * 0.12 * k, -dz * 0.6 * k + dx * 1.2, 0.3, dx * 0.6 * k + dz * 1.2, 1.3 + rnd(), 0.26, dl);
      for (let i = 2; i--;) drop(W_DUST, x + rs() * 0.15, 0.04, z + rs() * 0.15, dx * 2 + rs() * 0.7, 0.8 + rnd() * 1.4, dz * 2 + rs() * 0.7, 0.008 + 0.006 * rnd(), dl); } },
    river: { gap: 0.3, fn(x, z, dx, dz, dl, n) {                  // it draws the water up: drops, and rings that run out
      for (let i = 2; i--;) { const k = rs(); drop(FOAM, x - dz * 0.2 * k, 0.05, z + dx * 0.2 * k, dx * 2.2 - dz * k * 0.8, 1.4 + rnd() * 1.7, dz * 2.2 + dx * k * 0.8, 0.009 + 0.009 * rnd(), dl); }
      if (n % 4 === 0) ring(R_SHOCK, x, 0.07, z, 0, 1, 0, 1.3, FOAM, 0.55, 0.08, 0.85, 0, dl); } },
    autumn: { gap: 0.075, fn(x, z, dx, dz, dl, n, f, s) {         // two arms of one screw line, and leaves drawn up from the ground
      if (n % 5 === 4) { leaf(x + rs() * 0.5, 0.05, z + rs() * 0.5, dx * (1.6 + rnd()), dz * (1.6 + rnd()), 0.3 + 0.4 * rnd(), rnd() * 6.28, rs() * 5, 0.5 + 0.3 * rnd(), dl, LIFT); return; }
      const pull = 1.7 + 2.0 * rnd(); leaf(x, AH, z, dx * pull, dz * pull, 0.36 + 0.42 * rnd() * rnd(), s * 2.1 + (n & 1) * 3.1416 + rs() * 0.45, 5.5 + rs(), 0.42 + 0.4 * rnd(), dl); } },
    forge: { gap: 0.1, fn(x, z, dx, dz, dl, n, f) {
      if (!f.burn) { if (n % 6 === 0) emit(GRAIN, x, AH, z, dx, 0.2, dz, 1.5 + rnd(), FIRE[0], FIRE[1], FIRE[2], 0.008, 1.5, -0.2, 0, dl); return; }
      ball(); flame(x + dirV[0] * 0.05, AH + dirV[1] * 0.05, z + dirV[2] * 0.05, dx * 1.6 + dirV[0] * 0.35, 0.25 + rnd() * 0.5, dz * 1.6 + dirV[2] * 0.35, 0.35 + rnd() * 0.4, 0.17 + 0.1 * rnd(), dl);
      if (n % 2) emit(SPARK, x, AH, z, dx * 2 + dirV[0] * 1.3, 0.6 + dirV[1] * 1.4, dz * 2 + dirV[2] * 1.3, 0.6 + rnd() * 0.9, HOT[0], HOT[1], HOT[2], 0.005 + 0.004 * rnd(), 1.4, 1.2, 1, dl);
      if (n % 7 === 0) puff(ASH, x, AH + 0.1, z, dx * 0.5, 0.7, dz * 0.5, 1.6 + rnd(), 0.2, dl + 0.12); } },
    moon: { gap: 0.13, fn(x, z, dx, dz, dl, n) {                  // no air: what is stirred up hangs there and drifts
      ball(); const low = n % 3 === 0; emit(GRAIN, x + dirV[0] * 0.15, low ? 0.08 : AH + dirV[1] * 0.15, z + dirV[2] * 0.15, dx * 0.5 + dirV[0] * 0.3, low ? 0.35 + 0.5 * rnd() : dirV[1] * 0.2, dz * 0.5 + dirV[2] * 0.3, 5 + rnd() * 5, SILVER[0], SILVER[1], SILVER[2], 0.007 + 0.008 * rnd(), 0.9, 0.012, 0, dl);
      if (n % 6 === 0) puff(W_DUST, x, 0.12, z, dx * 0.4 + rs() * 0.3, 0.3, dz * 0.4 + rs() * 0.3, 4 + rnd() * 2, 0.22, dl); } },
    storm: { gap: 0.16, fn(x, z, dx, dz, dl, n) {                 // rain torn off the shaft
      ball(); drop(FOAM, x + dirV[0] * 0.05, AH, z + dirV[2] * 0.05, dx * 3 + dirV[0] * 1.3, 0.5 + dirV[1], dz * 3 + dirV[2] * 1.3, 0.008 + 0.007 * rnd(), dl);
      if (n % 5 === 0) puff(W_DUST, x, AH, z, dx * 0.8 + rs() * 0.4, 0, dz * 0.8 + rs() * 0.4, 0.9 + rnd() * 0.6, 0.16, dl); } },
  }[LEVEL];
  // (rx, rz) = the way the arrow leaves, n = wall normal
  const HIT = {
    lake(x, y, z, n, rx, rz, pw) { for (let i = count(20 * pw); i--;) { const s = 0.6 + rnd() * 2.4, u = ball(); puff(W_DUST, x, y, z, (n.x + u[0] * 0.8) * s, u[1] * 0.7 * s + 0.2, (n.z + u[2] * 0.8) * s, 1.4 + rnd() * 1.6, 0.26 + 0.18 * rnd()); }
      for (let i = count(80 * pw); i--;) { const s = 0.8 + rnd() * 4, u = ball(); flake(x, y, z, (n.x * 0.7 + rx * 0.5 + u[0] * 0.8) * s, (u[1] * 0.8 + 0.4) * s, (n.z * 0.7 + rz * 0.5 + u[2] * 0.8) * s, 1.6 + rnd() * 2.2, 0.022 + 0.034 * rnd() * rnd()); } },
    clouds(x, y, z, n) { for (let i = count(10); i--;) { const s = 0.7 + rnd() * 1.8, u = ball(); puff(W_DUST, x, y - 0.2, z, (n.x * 0.7 + u[0]) * s, u[1] * 0.5 * s, (n.z * 0.7 + u[2]) * s, 1.8 + rnd() * 1.6, 0.36); } },
    desert(x, y, z, n, rx, rz, pw) { for (let i = count(150 * pw); i--;) { const s = 1.4 + 4.2 * rnd(), u = ball(); drop(rnd() < 0.7 ? W_DUST : W_CHIP, x, y, z, (n.x * 0.6 + rx * 0.7 + u[0] * 0.5) * s, (0.5 + u[1] * 0.6) * s, (n.z * 0.6 + rz * 0.7 + u[2] * 0.5) * s, 0.007 + 0.009 * rnd()); }
      for (let i = count(12); i--;) { const s = 1 + rnd() * 2, u = ball(); puff(W_DUST, x, y, z, (n.x * 0.6 + rx * 0.6 + u[0] * 0.4) * s, 0.3 * s, (n.z * 0.6 + rz * 0.6 + u[2] * 0.4) * s, 1.5 + rnd() * 1.6, 0.34); } },
    river(x, y, z, n, rx, rz) { splash(x + n.x * 0.35, z + n.z * 0.35, 26, 0.7); },
    autumn(x, y, z, n, rx, rz) { for (let i = count(26); i--;) { const s = 0.5 + 1.5 * rnd(); leaf(x, y + rs() * 0.3, z, (n.x + rx * 0.6 + rs() * 0.7) * s, (n.z + rz * 0.6 + rs() * 0.7) * s, 0.2 + 0.5 * rnd(), rnd() * 6.28, rs() * 6, 0.45 + 0.4 * rnd(), 0); } },
    forge(x, y, z, n, rx, rz, pw) { chips(x, y, z, n.x + rx * 0.4, n.z + rz * 0.4, 24, 0.035); embers(x, y, z, 40 * pw); if (ctx.flight?.burn) for (let i = count(14); i--;) { const u = ball(); flame(x, y, z, n.x + u[0] * 1.4, u[1] + 0.6, n.z + u[2] * 1.4, 0.4 + rnd() * 0.4, 0.2 + 0.14 * rnd()); } },
    moon(x, y, z, n) { for (let i = count(80); i--;) { const s = 0.2 + rnd() * 1.1, u = ball(); emit(GRAIN, x, y, z, (n.x * 0.8 + u[0]) * s, (u[1] + 0.2) * s, (n.z * 0.8 + u[2]) * s, 6 + rnd() * 6, SILVER[0], SILVER[1], SILVER[2], 0.007 + 0.01 * rnd() * rnd(), 0.8, 0.01, 0); }
      for (let i = count(5); i--;) { const u = ball(); puff(W_DUST, x, y, z, n.x * 0.9 + u[0] * 0.7, u[1] * 0.5, n.z * 0.9 + u[2] * 0.7, 5 + rnd() * 3, 0.26); } },
    storm(x, y, z, n, rx, rz, pw) { for (let i = count(120 * pw); i--;) { const s = 1.2 + 4 * rnd(), u = ball(); drop(FOAM, x, y, z, (n.x * 0.8 + rx * 0.35 + u[0] * 0.8) * s, (0.55 + u[1] * 0.7) * s, (n.z * 0.8 + rz * 0.35 + u[2] * 0.8) * s, 0.008 + 0.013 * rnd() * rnd()); }
      for (let i = count(10); i--;) { const u = ball(), s = 1 + rnd() * 1.6; puff(W_DUST, x, y, z, (n.x + u[0] * 0.7) * s, u[1] * s * 0.6 + 0.3, (n.z + u[2] * 0.7) * s, 0.9 + rnd() * 0.8, 0.28); }
      splash(x + n.x * 0.5, z + n.z * 0.5, 14, 0.9); },
  }[LEVEL];
  // the glass breaks: e.dir = d, (cx, cz) = its middle
  const SMASH = {
    lake(cx, cz, d) { for (let i = count(130); i--;) { const u = ball(), s = 0.4 + 3 * rnd() * rnd(); flake(cx + u[0] * 0.7, AH + u[1] * 0.6, cz + u[2] * 0.3, u[0] * s + d.x * 1.6 * rnd(), u[1] * s * 0.7 + 1, u[2] * s + d.z * 1.6 * rnd(), 2.6 + rnd() * 3, 0.026 + 0.045 * rnd() * rnd()); } for (let i = count(14); i--;) { const u = ball(); puff(W_DUST, cx + u[0] * 0.5, AH + u[1] * 0.5, cz, u[0] + d.x, u[1] * 0.4 + 0.3, u[2] + d.z, 2 + rnd() * 1.6, 0.36); } },
    clouds(cx, cz, d) { for (let i = count(18); i--;) { const u = ball(); puff(W_DUST, cx + u[0] * 0.6, 0.35, cz + u[2] * 0.6, u[0] * 1.6 + d.x * 0.6, 0.4 + rnd() * 0.5, u[2] * 1.6 + d.z * 0.6, 2 + rnd() * 1.4, 0.44); } },
    desert(cx, cz) { for (let i = count(50); i--;) { const u = ball(); drop(W_DUST, cx + u[0] * 0.6, 0.05, cz + u[2] * 0.6, u[0] * 1.4, 1 + rnd() * 2, u[2] * 1.4, 0.008 + 0.007 * rnd(), rnd() * 0.35); } },
    river(cx, cz) { splash(cx, cz, 60, 1.6, 0.22); },
    autumn(cx, cz, d) { for (let i = count(30); i--;) { const a = rnd() * 6.28, s = 0.4 + 1.4 * rnd(); leaf(cx, AH + rs() * 0.6, cz, Math.cos(a) * s + d.x * 1.2, Math.sin(a) * s + d.z * 1.2, 0.3 + 0.6 * rnd(), a, 4 + rs() * 2, 0.4 + 0.4 * rnd(), 0); } },
    forge(cx, cz, d) { embers(cx, AH, cz, 60); if (ctx.flight?.burn) for (let i = count(22); i--;) { const u = ball(); flame(cx + u[0] * 0.5, AH + u[1] * 0.5, cz + u[2] * 0.3, u[0] * 1.3 + d.x * 1.6, 0.6 + rnd(), u[2] * 1.3 + d.z * 1.6, 0.45 + rnd() * 0.5, 0.24 + 0.18 * rnd()); } },
    moon(cx, cz) { for (let i = count(70); i--;) { const u = ball(); emit(GRAIN, cx + u[0] * 0.8, 0.1, cz + u[2] * 0.8, u[0] * 0.6, 0.3 + rnd() * 0.7, u[2] * 0.6, 7 + rnd() * 6, SILVER[0], SILVER[1], SILVER[2], 0.007 + 0.009 * rnd(), 0.8, 0.008, 0); } },
    storm(cx, cz) { splash(cx, cz, 50, 1.4, 0.16); },
  }[LEVEL];
  function splash(x, z, n, r, dl = 0) { for (let i = count(n); i--;) { const a = rnd() * 6.28, s = 0.3 + rnd() * 1.4; drop(FOAM, x + Math.cos(a) * 0.15, 0.05, z + Math.sin(a) * 0.15, Math.cos(a) * s, 1.6 + rnd() * 2.6, Math.sin(a) * s, 0.009 + 0.012 * rnd() * rnd(), dl + rnd() * 0.06); } ring(R_SHOCK, x, 0.07, z, 0, 1, 0, 1.4, FOAM, 0.8, 0.1, r, 0, dl); ring(R_SHOCK, x, 0.07, z, 0, 1, 0, 1.5, FOAM, 0.5, 0.05, r * 0.62, 0, dl + 0.16); }
  function chips(x, y, z, dx, dz, n, sz) { for (let i = count(n); i--;) { const u = ball(), s = 1 + rnd() * 2.8; emit(HOTCHIP, x + u[0] * 0.1, y, z + u[2] * 0.1, (dx + u[0] * 0.8) * s, (0.7 + u[1] * 0.7) * s, (dz + u[2] * 0.8) * s, 2 + rnd() * 2, W_CHIP[0], W_CHIP[1], W_CHIP[2], sz * (0.6 + 1.2 * rnd()), 0.3, ctx.tw('gravity') * W_G, 1); } }
  function embers(x, y, z, n) { for (let i = count(n); i--;) { const u = ball(), s = 0.4 + rnd() * 2; emit(GRAIN, x, y, z, u[0] * s, u[1] * s * 0.6 + 0.6, u[2] * s, 1.4 + rnd() * 2.4, FIRE[0], FIRE[1] * (0.7 + 0.8 * rnd()), FIRE[2], 0.008 + 0.008 * rnd(), 1.6, -0.35, 0); } }

  // ---------- events ----------
  const on = (n, f) => ctx.bus.on(n, f);
  let pull = 0, pullTo = 0, spin = 0, acc = 0;
  on('draw', (e) => { pullTo = e?.pull ?? 0; });
  on('cancel', () => { pullTo = 0; });
  on('release', (e) => {
    const a = e?.angle ?? -Math.PI / 2, dx = Math.cos(a), dz = Math.sin(a), pw = 0.6 + 0.4 * (e?.pull ?? 1); pullTo = 0; pull *= 0.5; fresh = true;
    const lk = looks(); if (lk) { ctx.glow?.(tmp.set(BOW.x, AH, BOW.z), lk.color, 2.2 * pw, 3, 0.45); return; }
    ring(R_RUNES, BOW.x + dx * 0.4, AH, BOW.z + dz * 0.4, dx, 0, dz, 0.75, TEAL, 2.4 * pw, 0.18, 0.72, 3.2); ring(R_SHOCK, BOW.x + dx * 0.5, AH, BOW.z + dz * 0.5, dx, 0, dz, 0.45, TEAL, 3.4 * pw, 0.1, 1.05, 5.5);
    ring(R_SHOCK, BOW.x, AH - 0.1, BOW.z, 0, 1, 0, 0.45, TEAL, 0.8 * pw, 0.3, 1.25);
    for (let i = count(46); i--;) { const s = 1.5 + rnd() * 5, u = ball(), c = rnd() < 0.35 ? GOLD : TEAL; emit(GRAIN, BOW.x + dx * 0.3, AH, BOW.z + dz * 0.3, dx * s + u[0] * 1.1, u[1] * 0.9 + 0.3, dz * s + u[2] * 1.1, 0.5 + rnd() * 1.1, c[0], c[1], c[2], 0.008, 2.6, 0.6, 1); }
    tmp.set(BOW.x, AH, BOW.z); ctx.glow?.(tmp, ARCANE, 2.2 * pw, 3, 0.45);
  });
  const tmp = new THREE.Vector3();

  on('bounce', (e) => {
    const p = e.pos, n = e.n, mult = Math.max(1, e.mult || 1), pw = Math.min(1.7, 0.85 + 0.17 * mult), G = ctx.tw('gravity') * W_G, block = e.kind === 'block', near = e.kind === 'near'; let rx = n.x, rz = n.z;
    const segs = ctx.flight?.path?.segs; if (segs) for (let j = 1; j < segs.length; j++) if (Math.hypot(segs[j].x - p.x, segs[j].z - p.z) < 0.12) { rx = segs[j].dx; rz = segs[j].dz; }
    const x = p.x + n.x * 0.05, y = p.y, z = p.z + n.z * 0.05, tx = -n.z, tz = n.x, lk = looks();
    if (e.kind === 'bar') { barSpark(x, y, z, n, rx, rz, pw, BAR_COLOR[e.barType] ?? 0xffffff, lk); return; }
    if (!lk) for (let i = count((OUTDOOR ? 16 : 78) * pw); i--;) {                  // hot sparks: a fan along the reflection, skewed up
      const s = (2 + 8.5 * rnd() * rnd() + 1.2) * pw, u = ball(), k = 0.38 + 0.4 * rnd();
      emit(SPARK, x, y, z, (rx * 0.8 + n.x * 0.35 + u[0] * k) * s, (0.28 + u[1] * 0.55) * s * 0.85, (rz * 0.8 + n.z * 0.35 + u[2] * k) * s, 0.35 + rnd() * 0.85, HOT[0], HOT[1], HOT[2], 0.004 + 0.005 * rnd(), 1.1, G, 1, rnd() * 0.02);
    }
    if (!lk) for (let i = count(OUTDOOR ? 5 : 20); i--;) { const a = rnd() * 6.28, s = 1 + rnd() * 3.4, c = Math.cos(a) * s, h = Math.sin(a) * s; emit(SPARK, x, y, z, tx * c + n.x * 0.5, h, tz * c + n.z * 0.5, 0.25 + rnd() * 0.4, HOT[0], HOT[1], HOT[2], 0.0045, 2, G, 1); } // splash along the plate
    const dc = NEW_WORLD ? W_DUST : OUTDOOR ? (block ? LEAFG : CHIP) : block ? LEAFG : near ? BRASS : STONE;
    for (let i = count(NEW_WORLD ? 6 : OUTDOOR ? 10 : 22); i--;) { const s = 0.5 + rnd() * 2.2, u = ball(); emit(PUFF, x, y - 0.05, z, (n.x * 0.75 + rx * 0.4 + u[0] * 0.6) * s, u[1] * 0.5 * s, (n.z * 0.75 + rz * 0.4 + u[2] * 0.6) * s, 1.3 + rnd() * 1.9, dc[0], dc[1], dc[2], 0.24 + 0.2 * rnd(), 2.3, 0.06, 0); }
    for (let i = count(26); i--;) { const s = 0.6 + rnd() * 2.6, u = ball(), c = NEW_WORLD ? (rnd() < 0.65 ? W_CHIP : W_DUST) : OUTDOOR ? (rnd() < 0.55 ? GRASS : CHIP) : rnd() < 0.5 ? BRASS : dc; emit(NEEDLE, x, y, z, (n.x + u[0] * 0.8) * s, (u[1] * 0.7 + 0.5) * s, (n.z + u[2] * 0.8) * s, 1 + rnd() * 1.6, c[0], c[1], c[2], 0.012 + 0.014 * rnd(), 0.6, G, 1); }
    if (NEW_WORLD) HIT?.(x, y, z, n, rx, rz, pw);
    else if (OUTDOOR) for (let i = count(34); i--;) { const s = 0.4 + rnd() * 1.6, u = ball(); emit(GRAIN, x, y, z, (n.x * 0.6 + u[0]) * s, (u[1] * 0.6 + 0.6) * s, (n.z * 0.6 + u[2]) * s, 1.4 + rnd() * 2, POLLEN[0], POLLEN[1], POLLEN[2], 0.008 + 0.008 * rnd(), 2.2, 0.25, 0); }
    if (lk) { ctx.glow?.(tmp.copy(p).addScaledVector(n, 0.25), lk.color, 2.4 * pw, 3, 0.4); return; }
    for (let i = 7; i--;) { const a = rnd() * 6.28, s = 0.9 + rnd() * 1.5, c = Math.cos(a) * s, w = rnd() * 0.6; emit(RUNE, x + n.x * 0.1, y, z + n.z * 0.1, tx * c + n.x * 0.9, Math.sin(a) * s * 0.7 + 0.35, tz * c + n.z * 0.9, 1.1 + rnd() * 0.9, TEAL[0] + (GOLD[0] - TEAL[0]) * w, TEAL[1] + (GOLD[1] - TEAL[1]) * w, TEAL[2] + (GOLD[2] - TEAL[2]) * w, 0.1 + 0.05 * rnd(), 2.4, -0.1, 0); }
    ring(R_RUNES, x, y, z, n.x, 0, n.z, 1.15, TEAL, 2.6 * pw, 0.12, 0.62 + 0.08 * mult, 0.12); ring(R_SHOCK, x, y, z, n.x, 0, n.z, 0.38, GOLD, 4.5 * pw, 0.05, 0.95, 0.3); ring(R_STAR, x, y, z, 0, 1, 0, 0.16, HOT, ctx.reduced ? 2.5 : 8, 0.1, 0.55 * pw);
    ctx.glow?.(tmp.copy(p).addScaledVector(n, 0.25), EMBER, 2.4 * pw, 3, 0.4);
  });

  // off a barrier: a spark in the colour of its type, under any look; no wall dust, the plate is not stone
  function barSpark(x, y, z, n, rx, rz, pw, hex, lk) {
    const c = lin(hex), G = ctx.tw('gravity') * W_G;
    for (let i = count((lk ? 20 : 46) * pw); i--;) { const s = (1.6 + 6 * rnd() * rnd()) * pw, u = ball(); emit(SPARK, x, y, z, (rx * 0.6 + n.x * 0.5 + u[0] * 0.6) * s, (0.3 + u[1] * 0.55) * s * 0.8, (rz * 0.6 + n.z * 0.5 + u[2] * 0.6) * s, 0.3 + rnd() * 0.5, c[0], c[1], c[2], 0.006 + 0.006 * rnd(), 1.4, G, 1); }
    for (let i = count(lk ? 10 : 24); i--;) { const s = 0.5 + rnd() * 1.8, u = ball(); emit(GRAIN, x, y, z, (n.x * 0.7 + u[0]) * s, (u[1] * 0.6 + 0.4) * s, (n.z * 0.7 + u[2]) * s, 0.5 + rnd() * 0.8, c[0], c[1], c[2], 0.01 + 0.008 * rnd(), 2.4, 0.4, 0); }
    ring(R_SHOCK, x, y, z, n.x, 0, n.z, 0.42, c, 3.6 * pw, 0.05, 0.8, 0.3); ring(R_STAR, x, y, z, 0, 1, 0, 0.16, c, ctx.reduced ? 2 : 5, 0.1, 0.5 * pw);
    ctx.glow?.(tmp.set(x + n.x * 0.2, y, z + n.z * 0.2), hex, 2.4 * pw, 3, 0.4);
  }

  on('break', (e) => {
    const i = e.disc | 0, dd = ctx.stage?.discs?.[i], R = dd?.r ?? (ctx.stage?.R || 0.93), q = R / (ctx.stage?.R || R), p = e.pos, d = e.dir, last = !!e.last, cx = dd ? dd.x : p.x, cz = dd ? dd.z : p.z, tile = BIG ? i % 4 : U.uDiscX.value[i]?.w ?? i, G = ctx.tw('gravity') * W_G;
    const cs = Math.cos(DISC_TILT), sn = Math.sin(DISC_TILT), big = last ? 1.35 : 1, late = 0.07 / 2; // Y axis = (0, sn, -cs), like uDiscY
    const at = (r0) => { const r = Math.sqrt(r0 + (1 - r0) * rnd()) * 0.97, a = rnd() * 6.2832; lx = Math.cos(a) * r; ly = Math.sin(a) * r; wx = cx + lx * R; wy = AH + ly * R * sn; wz = cz - ly * R * cs; const hx = wx - p.x, hz = wz - p.z, l = Math.hypot(hx, hz) + 0.05; hd = l; ox = hx / l; oz = hz / l; };
    let lx = 0, ly = 0, wx = 0, wy = 0, wz = 0, ox = 0, oz = 0, hd = 0;
    for (let k = count(30 * big); k--;) { at(0); const s = 0.4 + rnd() * 1.7, f = 0.5 + rnd() * 1.9; emit(PUFF + OWN, wx, wy, wz, ox * s + d.x * f, 0.25 + rs() * 0.9, oz * s + d.z * f, 2.6 + rnd() * 2.6, lx, ly, tile, 0.26 + 0.24 * rnd(), 1.9, 0.045, 0, hd * late); }
    for (let k = count(270 * big); k--;) { at(0); const s = 0.4 + 4.6 * rnd() * rnd(), f = rnd() * 3.6, u = ball(); emit(GRAIN + OWN, wx, wy, wz, ox * s + d.x * f + u[0] * 0.7, 0.6 + u[1] * 1.7 + rnd() * 1.1, oz * s + d.z * f + u[2] * 0.7, 1.3 + rnd() * 2.9, lx, ly, tile, 0.007 + 0.009 * rnd() * rnd(), 2.1, 0.55 * W_G, 1, hd * late); }
    for (let k = count(80 * big); k--;) { at(0); const s = 1 + rnd() * 4.2, f = 0.6 + rnd() * 4; emit(NEEDLE + OWN, wx, wy, wz, ox * s + d.x * f, 0.8 + rnd() * 3.4, oz * s + d.z * f, 1.6 + rnd() * 2.4, lx, ly, tile, 0.022 + 0.04 * rnd() * rnd(), 0.35, G, 1, hd * late); }
    SMASH?.(cx, cz, d);
    const g = lin(RING_COLORS[Math.min(4, Math.max(0, Math.ceil((e.ring || 1) / 2) - 1))]), w = [g[0] * 0.6 + 0.4, g[1] * 0.6 + 0.35, g[2] * 0.6 + 0.35];
    ring(R_SHOCK, p.x, p.y, p.z, 0, cs, sn, 0.5 * big, w, 2.6, 0.1, 2.1 * big * q); ring(R_STAR, p.x, p.y, p.z, 0, 1, 0, 0.13, w, ctx.reduced ? 2 : last ? 1 : 4, 0.1, last ? 0.42 : 0.6);
    ctx.glow?.(tmp.set(p.x, p.y + 0.2, p.z), RING_COLORS[Math.min(4, Math.max(0, Math.ceil((e.ring || 1) / 2) - 1))], last ? 1.7 : 2, last ? 3.8 : 3.4, last ? 0.32 : 0.4);
    if (e.bull) {                                           // bullseye: a small golden crown from the hit
      for (let k = count(45); k--;) { const u = ball(), s = 0.8 + 2.4 * rnd(); emit(GRAIN, p.x, p.y, p.z, u[0] * s + d.x * 0.8, u[1] * s * 0.6 + 1.6, u[2] * s + d.z * 0.8, 1 + rnd() * 1.4, 1, 0.66, 0.2, 0.008 + 0.008 * rnd(), 2, 0.5, 1); }
      for (let k = count(22); k--;) { const a = rnd() * 6.2832, s = 2.5 + 2 * rnd(); emit(SPARK, p.x, p.y, p.z, Math.cos(a) * s, 1.2 + rnd() * 2.2, Math.sin(a) * s, 0.4 + rnd() * 0.5, 1, 0.7, 0.28, 0.006, 1.4, G * 0.7, 1); }
      ring(R_RUNES, p.x, p.y + 0.05, p.z, 0, cs, sn, 0.8, GOLD, 2.4, 0.12, 0.85 * q, 0.1, 0.04);
    }
    if (last) {                                             // the last one: gold in everything
      for (let k = count(110); k--;) { const u = ball(), s = 1.2 + 5 * rnd() * rnd(); emit(GRAIN, p.x, p.y, p.z, u[0] * s + d.x * 1.8, u[1] * s * 0.7 + 1.5, u[2] * s + d.z * 1.8, 1.8 + rnd() * 3, 1, 0.58, 0.16, 0.005 + 0.007 * rnd(), 1.8, 0.7, 1); }
      for (let k = count(50); k--;) { const u = ball(), s = 2 + 6 * rnd(); emit(SPARK, p.x, p.y, p.z, u[0] * s + d.x * 2.5, Math.abs(u[1]) * s * 0.6 + 1, u[2] * s + d.z * 2.5, 0.5 + rnd() * 0.9, 1, 0.68, 0.28, 0.006, 1.3, G * 0.7, 1); }
      ring(R_RUNES, cx, AH + 0.06, cz, 0, cs, sn, 1.5, GOLD, 1.9, 0.4 * q, 1.9 * q, 0.25, 0.05); ring(R_SHOCK, cx, AH, cz, 0, 1, 0, 0.9, GOLD, 1.5, 0.2, 3.2 * q, 0, 0.09);
    }
  });

  if (NEW_WORLD) {
    on('fire', (e) => {                                     // the arrow goes through the fire and takes it along
      const p = e?.pos; if (!p) return; fireAt = ctx.flight?.s ?? 0; const dx = along(ctx.flight ?? { path: { segs: [{ s0: 0, dx: 0, dz: -1 }] } }, fireAt), vx = dx.dx, vz = dx.dz;
      for (let i = count(34); i--;) { const u = ball(); flame(p.x + u[0] * 0.2, AH + u[1] * 0.2, p.z + u[2] * 0.2, vx * 3.5 * rnd() + u[0] * 1.5, 0.5 + rnd() * 1.2, vz * 3.5 * rnd() + u[2] * 1.5, 0.4 + rnd() * 0.5, 0.2 + 0.18 * rnd()); }
      embers(p.x, AH, p.z, 70); ring(R_SHOCK, p.x, AH, p.z, vx, 0, vz, 0.5, FIRE, 4, 0.1, 1.2, 1.5); ctx.glow?.(tmp.set(p.x, AH, p.z), 0xff7a20, 3.4, 4, 0.55);
    });
    on('lid', (e) => {                                      // a black lid goes to pieces, its edges still hot
      const p = e?.pos, d = e?.dir || { x: 0, z: -1 }; if (!p) return; const D = ctx.stage?.discs?.[e.disc | 0], x = D?.x ?? p.x, z = D?.z ?? p.z, R = (D?.r ?? (ctx.stage?.R || 0.93)) * 0.9;
      for (let i = count(95); i--;) { const a = rnd() * 6.28, q = Math.sqrt(rnd()) * R, lx = Math.cos(a) * q, ly = Math.sin(a) * q, s = 0.5 + rnd() * 2.2; emit(HOTCHIP, x + lx, AH + 0.08 + ly * Math.sin(DISC_TILT), z - ly * Math.cos(DISC_TILT), lx * s + d.x * (0.8 + rnd() * 2.4), 1 + rnd() * 2.6, -ly * s + d.z * (0.8 + rnd() * 2.4), 2.4 + rnd() * 2.4, W_CHIP[0], W_CHIP[1], W_CHIP[2], 0.03 + 0.075 * rnd() * rnd(), 0.3, ctx.tw('gravity') * W_G, 1); }
      for (let i = count(40); i--;) { const u = ball(), s = 1 + rnd() * 4; emit(SPARK, p.x, AH, p.z, u[0] * s + d.x * 1.5, Math.abs(u[1]) * s * 0.7 + 0.8, u[2] * s + d.z * 1.5, 0.4 + rnd() * 0.8, HOT[0], HOT[1], HOT[2], 0.006, 1.2, ctx.tw('gravity') * W_G, 1); }
      for (let i = count(12); i--;) { const u = ball(); puff(ASH, x + u[0] * 0.5, AH, z + u[2] * 0.5, u[0] * 0.9 + d.x, 0.5 + rnd() * 0.5, u[2] * 0.9 + d.z, 1.8 + rnd() * 1.4, 0.34); }
      embers(x, AH, z, 36); ring(R_SHOCK, p.x, AH, p.z, 0, Math.cos(DISC_TILT), Math.sin(DISC_TILT), 0.45, FIRE, 3, 0.1, 1.7 * (D?.r ? D.r / ctx.stage.R : 1)); ctx.glow?.(tmp.set(p.x, AH + 0.2, p.z), 0xff6a1a, 2.2, 3, 0.4);
    });
    on('lantern', (e) => {                                  // paper lantern: warm motes climb out of it
      const p = e?.pos; if (!p) return; const y = p.y || AH;
      for (let i = count(70); i--;) { const u = ball(), s = 0.3 + rnd() * 1.5, h = 0.7 + 0.5 * rnd(); emit(GRAIN, p.x + u[0] * 0.2, y + u[1] * 0.2, p.z + u[2] * 0.2, u[0] * s, u[1] * s * 0.5 + 0.5 + rnd() * 0.6, u[2] * s, 2.4 + rnd() * 3, LAMP[0], LAMP[1] * h, LAMP[2] * h, 0.01 + 0.011 * rnd(), 1.4, -0.32, 0, rnd() * 0.2); }
      for (let i = count(12); i--;) { const u = ball(), s = 0.6 + rnd(); emit(PETAL, p.x, y, p.z, u[0] * s, 0.6 + rnd() * 0.8, u[2] * s, 2.6 + rnd() * 1.6, LAMP[0], LAMP[1], LAMP[2], 0.05 + 0.03 * rnd(), 1.3, 0.7, 1); }
      ring(R_SHOCK, p.x, y, p.z, 0, 1, 0, 0.7, LAMP, 2.2, 0.1, 1.3); ring(R_STAR, p.x, y, p.z, 0, 1, 0, 0.2, LAMP, ctx.reduced ? 1.5 : 3.5, 0.1, 0.5); splash(p.x, p.z, 16, 1.1, 0.1); ctx.glow?.(tmp.set(p.x, y, p.z), 0xffa040, 3, 3.6, 0.9);
    });
  }

  // the plants over a target go: loose bits on top of the leaves, which cover.js moves itself (cover-fx.js)
  const wx = 0.92, wz = 0.39;                              // the wind blows this way in every world
  const COVER = [null,
    (x, z, R, p, d) => {                                   // 1 leaf burst: torn bits, a puff of green dust
      for (let i = count(90); i--;) { const u = ball(), s = 2.6 + rnd() * 4.5, c = pick(CV.leaf), b = 0.45 + 0.35 * rnd(), k = (i & 1 ? 1 : -1) * (0.55 + 0.5 * rnd()), f = 0.1 + 0.35 * rnd(); emit(NEEDLE, p.x + u[0] * 0.35, p.y + 0.1 + u[1] * 0.2, p.z + u[2] * 0.35, (d.x * f - d.z * k) * s, 0.8 + rnd() * 2.2, (d.z * f + d.x * k) * s, 0.55 + rnd() * 0.45, c[0] * b, c[1] * b, c[2] * b, 0.02 + 0.03 * rnd() * rnd(), 1.5, 3.2 * W_G, 1, rnd() * 0.14); }
      for (let i = count(12); i--;) { const u = ball(), c = pick(CV.leaf); emit(PUFF, x + u[0] * R * 0.7, AH + 0.2, z + u[2] * R * 0.7, d.x * 0.4 + u[0] * 2, 0.5 + rnd() * 0.5, d.z * 0.4 + u[2] * 2, 0.6 + rnd() * 0.4, 0.35 + c[0] * 0.5, 0.4 + c[1] * 0.5, 0.3 + c[2] * 0.5, 0.26 + 0.14 * rnd(), 2.4, 0.04, 0, rnd() * 0.12); }
      ring(R_SHOCK, p.x, p.y + 0.1, p.z, 0, 1, 0, 0.5, [0.75, 0.95, 0.55], 0.9, 0.1, R * 1.9);
    },
    (x, z, R) => {                                         // 2 petal swirl: three ribbons of glittering pollen climb round the disc
      for (let n = count(210), i = n; i--;) { const u = 0.1 + 0.72 * i / n, a = (i % 3) * 2.094 + u * 6 + rs() * 0.16, r = R * (1.34 + rs() * 0.1), c = rnd() < 0.55 ? POLLEN : pick(CV.petal), y = 0.55 + u * 1.55 + rs() * 0.12, ca = Math.cos(a), sa = Math.sin(a); emit(GRAIN, x + ca * r, y, z + sa * r, -sa * 1.5 + ca * 0.25, 0.5, ca * 1.5 + sa * 0.25, 0.22 + rnd() * 0.16, c[0], c[1], c[2], 0.008 + 0.009 * rnd(), 1.4, -0.06, 0, u); }
      ring(R_SHOCK, x, AH + 0.05, z, 0, 1, 0, 0.8, ROSE, 1.7, R * 0.4, R * 1.7);
      ctx.glow?.(tmp.set(x, AH + 0.6, z), 0xffb0c8, 1.5, 3, 1.1);
    },
    (x, z, R, p) => {                                      // 3 burn: embers and smoke rise where the fire front is just passing
      const at = (k) => { const a = rnd() * 6.2832, r = R * 1.05 * Math.sqrt(rnd()); bx = x + Math.cos(a) * r; bz = z + Math.sin(a) * r; bl = 0.05 + 0.25 * Math.hypot(bx - p.x, bz - p.z) / R + k * rnd(); };
      let bx = 0, bz = 0, bl = 0;
      for (let i = count(120); i--;) { at(0.2); emit(GRAIN, bx, AH - 0.1 + rnd() * 0.5, bz, (bx - x) * 1.3 + rs() * 0.4, 0.8 + rnd() * 1.5, (bz - z) * 1.3 + rs() * 0.4, 0.9 + rnd() * 1.6, CV.ember[0] * 1.5, CV.ember[1] * (0.9 + 0.7 * rnd()), CV.ember[2], 0.008 + 0.009 * rnd(), 1.1, -0.45, 0, bl); }
      for (let i = count(46); i--;) { at(0.1); emit(SPARK, bx, AH + 0.2 + rnd() * 0.3, bz, rs() * 1.3, 1.3 + rnd() * 2.2, rs() * 1.3, 0.4 + rnd() * 0.7, HOT[0], HOT[1], HOT[2], 0.0045, 1.6, 0.6, 1, bl); }
      if (NEW_WORLD) for (let i = count(34); i--;) { at(0.06); flame(bx, AH + rnd() * 0.35, bz, (bx - x) * 0.4, 0.5 + rnd() * 0.6, (bz - z) * 0.4, 0.28 + rnd() * 0.25, 0.15 + 0.12 * rnd(), bl); }
      for (let i = count(11); i--;) { at(0.2); emit(PUFF, bx, AH + 0.5, bz, (bx - x) * 0.6 + wx * 0.5, 0.9 + rnd() * 0.6, (bz - z) * 0.6 + wz * 0.5 - 0.3, 1 + rnd() * 0.7, 0.16, 0.14, 0.13, 0.2 + 0.12 * rnd(), 1.2, -0.12, 0, bl + 0.15); }
      ctx.glow?.(tmp.set(x, AH + 0.45, z), 0xff7a20, 2.8, 3.6, 0.95);
    },
    (x, z, R, p) => {                                      // 4 wither: pale dust trickles down, the wind takes it
      for (let i = count(170); i--;) { const a = rnd() * 6.2832, r = R * 1.12 * Math.sqrt(0.25 + 0.75 * rnd()), qx = x + Math.cos(a) * r, qz = z + Math.sin(a) * r, dl = 0.22 + 0.2 * Math.hypot(qx - p.x, qz - p.z) / R + 0.3 * rnd(), s = 0.5 + 1.5 * rnd(), b = 0.8 + 0.4 * rnd(); emit(GRAIN, qx, AH - 0.3 + rnd() * 0.75, qz, wx * s + rs() * 0.25, 0.15 * rnd(), wz * s + rs() * 0.25, 0.9 + rnd() * 1.3, CV.dust[0] * b, CV.dust[1] * b, CV.dust[2] * b, 0.006 + 0.007 * rnd(), 0.7, 0.55, 1, dl); }
      for (let i = count(12); i--;) { const a = rnd() * 6.2832, r = R * (0.6 + 0.5 * rnd()); emit(PUFF, x + Math.cos(a) * r, AH - 0.15 + rnd() * 0.4, z + Math.sin(a) * r, wx * (1.4 + rnd()), 0.1, wz * (1.4 + rnd()), 0.9 + rnd() * 0.8, CV.dust[0], CV.dust[1], CV.dust[2], 0.24 + 0.14 * rnd(), 0.9, 0.12, 0, 0.35 + 0.35 * rnd()); }
    }];
  on('cover', (e) => {
    const D = ctx.stage?.discs?.[e?.disc | 0], p = e?.pos; if (!p) return;
    COVER[e.fx | 0]?.(D?.x ?? p.x, D?.z ?? p.z, D?.r ?? (ctx.stage?.R || 0.93), p, e.dir || { x: 0, z: -1 });
  });

  on('arrowend', (e) => {
    const p = e.pos, d = e.dir || { x: 0, z: 0 }, lk = looks();
    if (lk) { ctx.glow?.(tmp.copy(p), lk.color, 2, 2.6, 0.6); return; }
    for (let k = Math.max(9, count(24)); k--;) { const u = ball(), c = rnd() < 0.4 ? GOLD : TEAL, b = -rnd() * 0.8; emit(MOTH, p.x + d.x * b, p.y + rs() * 0.05, p.z + d.z * b, u[0] * 0.9 + d.x * 0.9, 0.5 + rnd() * 0.8, u[2] * 0.9 + d.z * 0.9, 1.8 + rnd() * 2, c[0], c[1], c[2], 0.045 + 0.035 * rnd(), 1.1, -0.28, 0, rnd() * 0.25); }
    for (let k = count(46); k--;) { const u = ball(), b = -rnd() * 0.9; emit(GRAIN, p.x + d.x * b, p.y, p.z + d.z * b, u[0] * 0.7 + d.x, u[1] * 0.6 + 0.2, u[2] * 0.7 + d.z, 0.8 + rnd() * 1.6, TEAL[0], TEAL[1], TEAL[2], 0.009, 1.8, 0.1, 0); }
    ring(R_RUNES, p.x, p.y, p.z, 0, 1, 0, 0.9, TEAL, 1.5, 0.1, 0.55, 0.3); ctx.glow?.(tmp.copy(p), ARCANE, 2, 2.6, 0.6);
  });
  on('end', (e) => {
    if (!e?.win) return;
    const ex = BIG ? ctx.focus.x : 0, ez = BIG ? ctx.focus.z - 9 : YARD.z0 - 0.5;   // Big: over the place the lens looks at
    if (LEVEL === 'autumn') { for (let k = count(240); k--;) leaf(ex + rs() * 6.2, 4 + rnd() * 4.5, ez + rnd() * 18, rs() * 0.8, rs() * 0.8, 0.3 + 0.5 * rnd(), rnd() * 6.28, rs() * 3, 0.75 + 0.5 * rnd(), rnd() * 4.5); return; }
    if (LEVEL === 'lake') for (let k = count(150); k--;) emit(FLAKE, ex + rs() * 6.2, 4 + rnd() * 4, ez + rnd() * 18, 0.1, -0.4, 0.1, 7 + rnd() * 4, 0.8, 0.95, 1, 0.04 + 0.04 * rnd(), 1.4, 0.9, 1, rnd() * 5);
    for (let k = count(230); k--;) { const c = [GOLD, ROSE, GOLD, TEAL, ROSE][(rnd() * 5) | 0]; emit(PETAL, ex + rs() * 6.6, 4.2 + rnd() * 3.6, ez + rnd() * 18, 0.15, -0.5, 0.12, 7.5 + rnd() * 3.5, c[0], c[1], c[2], 0.045 + 0.035 * rnd(), 1.1, 0.95, 1, rnd() * 6); }
  });
  on('stage', () => {                                       // dust gathers where the new glass will knit
    if (BIG) for (let k = 0; k < NLIT; k++) own[k] = ctx.lit?.[k] ?? k;   // dust round the lit discs rides along; the set stays the same until the next stage
    const T = ctx.tw('regrow'); (ctx.stage?.discs || []).forEach((d, i) => { const q = d.r ? d.r / ctx.stage.R : 1; for (let k = count(46); k--;) { const a = rnd() * 6.28, r = Math.sqrt(rnd()) * 0.95; emit(SPIRAL + OWN, d.x, AH, d.z, (0.5 + rnd() * 1.5) * q, rnd() * 6.28, 0.7 * rs(), T * 0.55, Math.cos(a) * r, Math.sin(a) * r, BIG ? i % 4 + 4 * (own.indexOf(i) + 1) : i, 0.009 + 0.006 * rnd(), 0.8 + rnd(), 0, 0, rnd() * T * 0.45); } });
  });

  function update(dt) {
    uT.value = ctx.time; ctx.renderer.getDrawingBufferSize(size); uPx.value = 2 * Math.tan(ctx.camera.fov * Math.PI / 360) / Math.max(1, size.y); uMote.value = Math.min(1.5, ctx.tw('dust')) * (amt < 0.5 ? 0.5 : 1);
    pull += (pullTo - pull) * Math.min(1, dt * 9); spin += dt * (0.03 + pull * 0.16); uPull.value.set(pull < 0.012 ? 0 : pull, spin % 1);
    if (pullTo > 0.05) {
      acc = Math.min(4, acc + dt * (14 + 50 * pull) * amt * ctx.tw('dust'));
      while (acc >= 1) { acc--; const c = rnd() < 0.3 ? GOLD : TEAL; emit(SPIRAL, BOW.x, AH, BOW.z, 0.8 + rnd() * 0.7, rnd() * 6.2832, 0.5 * rs(), 1.1 - 0.4 * pull, c[0], c[1], c[2], 0.009, 0.7 + pull, 0, 0); }
    }
    if (NEW_WORLD) { const D = ctx.stage?.discs; if (D) for (let i = 0; i < NLIT; i++) { const d = D[own[i]]; if (d) uDiscs.value[i].set(d.x, d.z); } }
    const rdt = Math.min(0.1, Math.max(0, (ctx.rt ?? 0) - lastRt)) || dt; lastRt = ctx.rt ?? 0;   // real time: the hold also slows the game clock
    dimK += ((ctx.hold ? ctx.tw('trailDim') ?? 0.13 : 1) - dimK) * Math.min(1, rdt * 14);
    trail.material.uniforms.uCa.value.fromArray(TR_A).multiplyScalar(dimK); trail.material.uniforms.uCb.value.fromArray(TR_B).multiplyScalar(dimK); uDimW.value = dimK; uTail.value += ((ctx.hold ? 1 : 0) - uTail.value) * Math.min(1, rdt * 8);
    const f = ctx.flight;
    if (f && f.path && (f !== fl || fresh || f.s < lastS - 0.5)) { fl = f; fresh = false; startTrail(f); if (looks()) heads[slot].z = 0; }
    if (NEW_WORLD && live && f && f.burn && (slot ? uHot.value.y : uHot.value.x) > 1e5) hot(fireAt >= 0 ? fireAt : f.s);
    if (!f || !f.burn) fireAt = -1;
    if (live) {
      if (f && f === fl) { const h = heads[slot], s = Math.min(f.s, f.path.len); shed(f, s); h.x = f.s; if (f.speed) h.y = f.speed; lastS = f.s; }
      else { live = false; heads[slot].x = Math.max(heads[slot].x, fl.path.len); }
    }
    let vis = false;
    for (let i = 0; i < SLOTS; i++) { const h = heads[i]; if (!(live && i === slot)) h.x += h.y * dt; if (h.z > 0) { vis = true; if (h.x > h.w + h.y * FADE * 1.05 * (1 + LONG * 4)) h.z = 0; } }
    if (!f) fl = null;
    trail.visible = vis;
    if (d1 >= 0) { pb.addUpdateRange(d0 * 16, (d1 - d0 + 1) * 16); pb.needsUpdate = true; d0 = 1e9; d1 = -1; }
  }
  function setTier(t) { amt = TIER_AMT[t] ?? 1; poolN = TIER_N[t] ?? POOL; pGeo.instanceCount = poolN; if (cur >= poolN) cur = MOTES; }
  for (let i = 0; i < NLIT; i++) { const d = ctx.stage?.discs?.[own[i]]; uDiscs.value[i].set(d?.x ?? 0, d?.z ?? 0); }
  return { update, setTier, burst: (kind, data) => ctx.bus.emit(kind, data), stats: () => ({ pool: poolN, tris: poolN * 2 + RINGS * 2 + (NS - 1) * 2 * SLOTS }) };
}

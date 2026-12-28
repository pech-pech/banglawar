// The Grand Arena (owner A, slice 8): everything built in the Big stage, for all ten worlds. Loaded only when BIG.
// Draws: floor 1, solids 1 (walls, caps, piers, door posts, lamps, tubs; + 1 in the shadow map), near rail 1, runes 1.
// All light and stone detail is worked out in world metres, so one shader does the whole place and nothing stretches.
import * as THREE from 'three';
import { YARD, WALL_H, BLOCK_H, HALL_WALLS, HALLS, LEVEL, WORLD, AH, ARCANE, MARKS, RUNES_SIDE, RUNES_FAR, OUTDOOR, mulberry32, clamp } from './layout.js';
import { spread } from './spread.js';
import { boxy } from './barrier-skins.js';
import { nearRail, noise } from './world-kit.js';

/* ---------- the stuff of each world (sRGB hex) ---------- */
// floor [a, b, joint, slab w, slab h, rough] | wall [a, b, block w, course h, rough] | cap [a, b] | trim [a, b, rough, metal]
// foot [colour, how much] what gathers low on walls and in floor corners, top [colour, how much] what lies on caps, wet 0..1, plant [style, dark, light], rune
const LOOK = {
  hall:   { floor: [0x40394e, 0x6c6276, 0x17131c, 1.85, 1.30, .72], wall: [0x51465a, 0x7c6f80, 1.05, .40, .82], cap: [0x7d7082, 0xa3959f], trim: [0x9a6f2a, 0xe2b862, .34, .8], foot: [0x3a4524, .55], top: [0x55603a, .25], wet: .55, plant: ['bush', 0x18321c, 0x5d8a3e], rune: ARCANE, slate: 0x4d4a5e },
  fields: { floor: [0, 0, 0, 1, 1, 1], wall: [0x6a6452, 0x9a917a, .72, .30, .95], cap: [0x8d8672, 0xb8af98], trim: [0x77705c, 0xa39b86, .85, 0], foot: [0x38502a, .8], top: [0x587a35, .55], wet: 0, plant: ['bush', 0x27481c, 0x86ad48], rune: ARCANE, slate: 0x7f8d92 },
  lake:   { floor: [0x061828, 0x1c4a68, 0x4f8cab, 3.0, 2.2, .34], wall: [0x265a7c, 0x74aeca, .95, .44, .26], cap: [0x6fa9c8, 0xb9e0ee], trim: [0x45667f, 0x9cc4da, .42, .5], foot: [0xd7ebf5, .9], top: [0xe4f2fa, .85], wet: .1, plant: ['crystal', 0x3f8fc0, 0xc9f0ff], rune: ARCANE, slate: 0x4f7488 },
  clouds: { floor: [0x685d76, 0x928596, 0x96682a, 2.4, 1.75, .66], wall: [0x8d8199, 0xb6a9b4, 1.6, .5, .4], cap: [0xb3a5ae, 0xd2c4c6], trim: [0xb87f28, 0xffd46a, .28, .8], foot: [0xd9c6cc, .35], top: [0xe8d6d4, .2], wet: 0, plant: ['bush', 0x8a5a76, 0xf3bccb], rune: ARCANE, slate: 0x6a6f92 },
  desert: { floor: [0, 0, 0, 1, 1, 1], wall: [0x8a5f34, 0xbd8f58, 1.15, .42, .93], cap: [0xa87a48, 0xcfa56e], trim: [0x6e4a24, 0xb88646, .42, .7], foot: [0xcfa368, .9], top: [0xd8b079, .5], wet: 0, plant: ['blade', 0x3d5a40, 0x9aae74], rune: ARCANE, slate: 0x5d564c },
  river:  { floor: [0x101a26, 0x2b3b49, 0x060a10, 2.1, 1.45, .16], wall: [0x4a100a, 0x8a2616, 2.2, .24, .34], cap: [0x1d1a22, 0x3a3540], trim: [0x9a6c24, 0xe0b050, .30, .8], foot: [0x1c2a20, .6], top: [0x2c3a30, .15], wet: 1, plant: ['blade', 0x1b3a24, 0x5f9048], rune: ARCANE, slate: 0x4a5a66 },
  autumn: { floor: [0x41382c, 0x75664f, 0x2c3318, 1.7, 1.2, .9], wall: [0x4b4638, 0x7d765f, .78, .32, .95], cap: [0x6b6551, 0x938b72], trim: [0x8a4022, 0xd98a58, .42, .7], foot: [0x46521f, .9], top: [0x64752a, .65], wet: .15, plant: ['bush', 0x6e2410, 0xe08a2c], rune: ARCANE, slate: 0x38322a },
  forge:  { floor: [0x0a0b11, 0x1d2029, 0x050406, 2.2, 1.6, .82], wall: [0x262125, 0x54484b, 1.2, .46, .7], cap: [0x3a3438, 0x625659], trim: [0x3a3334, 0x8a7a72, .44, .75], foot: [0x100c0e, .7], top: [0x5a5254, .35], wet: 0, plant: ['coal', 0x1c1618, 0x4a3c3a], rune: [1, .42, .10], slate: 0x4d4448 },
  moon:   { floor: [0x3d404c, 0x676b78, 0x2a2c37, 2.4, 2.1, .85], wall: [0x666a79, 0x9296a5, 1.5, .5, .72], cap: [0x8b8f9f, 0xb0b4c2], trim: [0xa07a34, 0xe8c878, .3, .8], foot: [0x6c6f7b, .6], top: [0xa9adba, .35], wet: 0, plant: ['blade', 0x4a5f86, 0xd8e6ff], rune: 0x9fd0ff, slate: 0x3a4362 },
  storm:  { floor: [0x232c32, 0x49565d, 0x10161a, 2.0, 1.45, .55], wall: [0x3b454b, 0x6f7d84, 1.3, .46, .55], cap: [0x5b676d, 0x87949a], trim: [0x4a3326, 0x9a6a48, .5, .6], foot: [0x24361f, .75], top: [0x3a4a34, .3], wet: .7, plant: ['blade', 0x1a2e26, 0x4c6b52], rune: ARCANE, slate: 0x46555c },
};
const S = LOOK[LEVEL], FLOOR = LEVEL !== 'fields' && LEVEL !== 'desert';     // those two keep their own ground
const SHEEN = { hall: .32, lake: .22, river: .28, storm: .45 }[LEVEL] ?? .08;    // the low sun stands ahead: full gloss would wash the floor out at a flat angle
const FY = .005;                                 // under glass.js caustics (.014) and the barriers' floor marks (.01 up)
const [X0, X1, Z0, Z1] = [YARD.x0, YARD.x1, YARD.z0, YARD.z1], CZ = (Z0 + Z1) / 2, H = WALL_H, PI = Math.PI;
const f = (v) => { const s = (+v).toFixed(4); return s; };
const v3 = (c) => { const k = Array.isArray(c) ? { r: c[0], g: c[1], b: c[2] } : new THREE.Color(c); return `vec3(${f(k.r)},${f(k.g)},${f(k.b)})`; };
// door posts: the free ends of the hall walls. Amber at the two slides, pink at the gate.
const POSTS = []; for (const b of HALL_WALLS) for (const e of [0, 1]) { const x = b.x + e * b.w; if (Math.abs(x) < X1 - 1) POSTS.push({ x: x + (e ? -.5 : .5), z: b.z + b.h / 2, pink: b.z < -20 }); }
const EXP = WORLD.grade?.exp ?? 1, AMBER = [1, .56, .20], PINK = [1, .34, .58];
const LAMP_Y = 1.62, LAMP_K = (LEVEL === 'hall' || Math.max(...(WORLD.sunCol || [6])) > 4 ? 4.2 : 3.0) / EXP;   // admin default: strength of the light pools

/* ---------- shared GLSL ---------- */
const COMMON = /* glsl */`
uniform sampler2D uNo; uniform float uDet, uLampK;
float aH1(vec2 p){ vec3 q = fract(vec3(p.xyx)*.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y)*q.z); }
// Running bond of stones: (metres to the joint, three random numbers of this stone)
vec4 slab(vec2 p, vec2 sz){
  float r = p.y/sz.y, i = floor(r), u = p.x/sz.x + aH1(vec2(i, 3.7)), j = floor(u), a = (aH1(vec2(j, i)) - .5)*.46;
  if (u < j + a) j -= 1.; else if (u >= j + 1. + (aH1(vec2(j + 1., i)) - .5)*.46) j += 1.; float x0 = j + (aH1(vec2(j, i)) - .5)*.46, x1 = j + 1. + (aH1(vec2(j + 1., i)) - .5)*.46;
  vec2 hs = .5*vec2((x1 - x0)*sz.x, sz.y), q = abs(vec2((u - .5*(x0 + x1))*sz.x, (r - i - .5)*sz.y)) - hs + .05;
  return vec4(-(min(max(q.x, q.y), 0.) + length(max(q, 0.)) - .05), aH1(vec2(j + 11., i)), aH1(vec2(j, i + 17.)), aH1(vec2(j + 5., i + 41.)));
}
// the lamps on the door posts throw a small warm pool
const vec4 LP[6] = vec4[6](${POSTS.map((p) => `vec4(${f(p.x)},${f(LAMP_Y)},${f(p.z)},${p.pink ? '1.' : '0.'})`).join(',')});
vec3 lampAt(vec3 p, vec3 n){ vec3 c = vec3(0.);
  for (int i = 0; i < 6; i++) { vec3 L = LP[i].xyz - p; float d2 = dot(L, L); if (d2 > 25.) continue; float w = 1. - d2/25.;
    c += (LP[i].w > .5 ? ${v3(PINK)} : ${v3(AMBER)})*w*w/(.55 + d2)*clamp(dot(n, L)/sqrt(d2)*.75 + .25, 0., 1.); }
  return c*uLampK; }
vec3 bumpN(vec3 pos, vec3 n, float h){ vec3 dx = dFdx(pos), dy = dFdy(pos), a = cross(dy, n), b = cross(n, dx); float k = dot(dx, a);
  vec3 g = sign(k)*(dFdx(h)*a + dFdy(h)*b); return normalize(abs(k)*n - g); }
`;
// storm: the lighthouse beam sweeps over the arena too (same closed formula as world/storm.js, whose live uniforms are shared)
const SB = LEVEL === 'storm' && WORLD.twist.beam, [LAX, LAZ] = spread(-10.5, -12.5);
const BEAM = SB ? /* glsl */`uniform float uBeamA, uFlash; uniform vec3 uBeamCol;
vec3 beamOn(vec3 p, vec3 n){ vec3 L = vec3(${f(LAX)}, 13.2, ${f(LAZ)}) - p; float d = atan(-L.x, -L.z) - uBeamA; d -= 6.2831853*floor((d + 3.14159265)/6.2831853);
  float c = 1. - smoothstep(${f(SB.half * .72)}, ${f(SB.half * 1.12)}, abs(d)), a = step(0., d)*(1. - smoothstep(${f(SB.half * .7)}, ${f(SB.half + 2 * PI / SB.period * .6)}, d));
  return uBeamCol*(c + (1. - c)*a*.16)*(.16 + .84*max(dot(n, normalize(L)), 0.)) + vec3(.55, .70, .95)*uFlash*(.5 + .5*n.y); }
` : '';
/** Standard material lit like the world; body sets c (colour), ro, me, hh (height in m), em (own light). */
function stuff(ctx, name, varyings, vert, glsl, body, U, o = {}, gloss = 1, cap = 1.4) {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, ...o }); m.name = name;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = varyings + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + vert);
    s.fragmentShader = varyings.replace(/attribute[^;]*;/g, '') + COMMON + BEAM + glsl + '\n' + s.fragmentShader
      .replace('#include <color_fragment>', `vec3 c = vec3(.5), em = vec3(0.); float ro = .8, me = 0., hh = 0.;\n${body}\ndiffuseColor.rgb = max(c, 0.);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(ro, .05, 1.);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = me;')
      .replace('#include <normal_fragment_maps>', 'normal = bumpN(-vViewPosition, normal, hh);')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += em;')
      .replace('#include <aomap_fragment>', `{ vec3 hl = reflectedLight.directSpecular*${f(gloss)}; reflectedLight.directSpecular = hl/(1. + max(hl.r, max(hl.g, hl.b))*${f(EXP / cap)}); }   // soft top: a highlight never burns out
reflectedLight.indirectSpecular *= ${f(Math.min(1, gloss * 1.6))};`);
  };
  m.customProgramCacheKey = () => 'arena-' + name;
  const A = ctx.api?.atmos; return A?.atmos ? A.atmos(m) : m;
}

/* ---------- floor ---------- */
const [fa, fb, fj, fw, fh, fr] = S.floor;
const RINGS = HALLS.map((h) => (h.z0 + h.z1) / 2);
// what only this world's floor has: runs after the stones, before the inlay
const EXTRA = {
  river: /* glsl */`{ vec2 a = NO(p*vec2(.105, .052) - vec2(.013, .030)*uFT).rg, b = NO(p*vec2(.31, .17) + vec2(.02, -.125)*uFT).rg, e = NO(p*vec2(.93, .50) - vec2(-.03, .40)*uFT).rg;   // the river of world/river.js, a hand deep over the slabs
    vec2 k = (a - .5)*.16 + (b - .5)*.22 + (e - .5)*.16; float dep = a.g*.55 + b.g*.45, br = smoothstep(.34, .70, NO(p*vec2(.20, 1.05) - vec2(0., .34*uFT)).g);
    c *= mix(vec3(.10, .20, .20), vec3(.20, .42, .38), joint*s.z); em += mix(vec3(.003, .022, .027), vec3(.008, .070, .070), smoothstep(.25, .80, dep))*(.55 + .55*e.r)*mix(.45, 1., joint);
    em += vec3(.035, .11, .12)*smoothstep(.56, .78, e.r*.55 + b.r*.5)*.5;
    float dz = (fract((p.y - (${f(Z0)}))/${f(YARD.h / 6)}) - .5)*${f(YARD.h / 6)} + k.y*5.; vec3 warm = vec3(1., .40, .115)*exp(-dz*dz*(1.3 + .2*eo))*exp(-(${f(X1)} - abs(p.x))*.22)*(.18 + 1.25*br)*1.1;   // quay lamps, from the sides
    for (int i = 0; i < 2; i++) { vec2 q = p/vec2(3.3, 5.4) + float(i)*vec2(.47, .53), id = floor(q); float h = aH1(id + float(i)*31.); if (h > .74) continue;                  // hanging lanterns, drawn out toward the lens
      vec2 d = (q - id - .5 - .3*(vec2(aH1(id + 3.1), aH1(id + 7.7)) - .5))*vec2(3.3, 5.4); d.x += k.x*4.; warm += mix(vec3(1., .36, .09), vec3(1., .56, .20), h*1.3)*exp(-d.x*d.x*5.5)*exp(-d.y*d.y*.55)*(.10 + 1.1*br)*(.45 + .6*h); }
    em += warm*1.35; hh = hh*.4 + (k.x + k.y)*.02; }`,
  lake: /* glsl */`{ float n = NO(p*.09).r + .35*NO(p*.31 + .4).r, k = abs(fract(n*2.6) - .5), k2 = abs(NO(p*.23 + .7).r + .3*NO(p*.9).r - .66);
    float cr = smoothstep(.05 + px*.9, .0, k)*smoothstep(.35, .6, NO(p*.05 + .2).g) + .6*smoothstep(.02 + px*.4, .0, k2);
    c = mix(c, vec3(.42,.68,.80), clamp(cr, 0., 1.)*.34); c += vec3(.01,.045,.06)*NO(p*.16 + .5).g; em += vec3(.004,.030,.040)*(.4 + NO(p*.11).r); ro = mix(ro, .5, cr*.5);
    float sn = smoothstep(.66, .86, NO(p*.06 + vec2(.1,.6)).r + .16*NO(p*.55).r); c = mix(c, vec3(.40,.56,.68), sn*.32); ro = mix(ro, .85, sn); }`,
  clouds: /* glsl */`{ vec2 q = p + s.yz*7.; float v = abs(sin((q.x + q.y*1.5)*1.1 + NO(q*.13).r*13.)); c = mix(c, vec3(.27,.21,.34), smoothstep(.16, .0, v)*NO(q*.21).r*.55); }`,
  forge: /* glsl */`{ float hot = smoothstep(.62, .84, NO(p*.045 + .3).r + .10*sin(uTime*.5 + p.x*.4)); float lv = hot*(1. - smoothstep(.008, .035 + px*.6, s.x)); em += vec3(1.0,.15,.015)*lv*(.75 + .25*sin(uTime*1.7 + p.y)); em += vec3(.09,.012,.001)*hot*smoothstep(.26, .0, s.x); }`,
  moon: /* glsl */`{ float w = NO(p*.05).r; float rk = sin((p.y + w*1.3)*21.); c *= 1. + .07*rk*smoothstep(.16, .05, px)*step(1.3, zb)*step(.9, eo); hh += .004*rk*step(1.3, zb)*step(.9, eo); }`,
  autumn: /* glsl */`{ float g = smoothstep(.50, .66, NO(p*.10 + .8).r + .22*(NO(p*.7).g - .4)); c = mix(c, mix(vec3(.030,.045,.010), vec3(.085,.105,.022), NO(p*1.3).r), g*.75); hh += g*.01*NO(p*2.).r; }`,
  storm: /* glsl */`c = mix(c, c*vec3(.75,.95,.80), smoothstep(.5, .7, NO(p*.07 + .2).r)*.6);`,
}[LEVEL] || '';
const FLOOR_FS = /* glsl */`
${S.wet > .3 ? 'uniform vec4 uRip[6]; uniform float uFT;' : ''}
#define NO(q) texture2D(uNo, q)
float band(float d, float w, float px){ return 1. - smoothstep(w - px*.5, w + px*.7, abs(d)); }`;
const FLOOR_MAIN = /* glsl */`
vec2 p = vA.xz; float px = max(length(dFdx(p)), length(dFdy(p)));
float eo = min(${f(X1)} - abs(p.x), p.y - (${f(Z0)})), z1 = p.y + 10., z2 = p.y + 29., zb = min(abs(z1), abs(z2));
float g1 = 4. - abs(abs(p.x) - 7.), g2 = 5. - abs(p.x);                         // metres into the doorway, below 0 = beside it
float ew = min(length(max(vec2(abs(z1) - .5, g1), 0.)), length(max(vec2(abs(z2) - .5, g2), 0.))), door = step(zb, 1.3)*step(0., abs(z1) < abs(z2) ? g1 : g2);
vec4 s; float fine = NO(p*1.9).r, mid = NO(p*.37 + .3).r, big = NO(p*.071 + .1).r;
vec2 wob = (NO(p*.6).rg - .5)*.05;                                              // no joint is quite straight
if (zb < 1.3) s = slab(vec2(p.x + (abs(z1) < abs(z2) ? 0. : 9.), (abs(z1) < abs(z2) ? z1 : z2) + 1.3) + wob, vec2(1.55, .8667));
else if (eo < .9) s = slab((${f(X1)} - abs(p.x) < p.y - (${f(Z0)}) ? vec2(p.y, eo) : vec2(p.x + 40., eo)) + wob*.6 + vec2(0., .9), vec2(1.7, .9));
else s = slab(p + wob, vec2(${f(fw)}, ${f(fh)}));
float bd = min(abs(zb - 1.3), zb < 1.3 ? 9. : abs(eo - .9)); s.x = min(s.x, bd);
float jw = .012 + .016*mid, joint = smoothstep(jw - px*.35, jw + .02 + px*.8, s.x), edge = smoothstep(.0, .09, s.x);
c = mix(${v3(fa)}, ${v3(fb)}, clamp(s.y*.62 + (fine - .5)*.75 + (mid - .5)*.7 + .2, 0., 1.))*(.80 + .36*s.z);
c *= .78 + .44*big; c *= 1. + .32*(1. - smoothstep(.02, .11, s.x))*smoothstep(.40, .62, mid)*joint;                  // rubbed, paler arris
c *= 1. - .22*smoothstep(.62, .8, NO(p*.9 + s.yw*5.).g)*uDet;                                                   // pits
ro = ${f(fr)} + (fine - .5)*.25; hh = (.011*edge + (s.w - .5)*.006 + (fine - .5)*.006*uDet)*joint;
c = mix(${v3(fj)}*(.6 + .8*fine), c, joint);
${EXTRA}
{ float gath = smoothstep(.9, .0, min(eo, ew))*.8 + (1. - joint)*.5*smoothstep(.45, .6, big); c = mix(c, ${v3(S.foot[0])}*(.55 + .8*fine), clamp(gath*(.35 + 1.2*(mid - .2)), 0., 1.)*${f(S.foot[1])}); }
// doorways: darker threshold stones between two metal strips
c *= 1. - .34*door; { float st = max(band(zb - 1.22, .035, px), .8*band(zb - .62, .014, px))*door; c = mix(c, ${v3(S.trim[1])}*.62, st); ro = mix(ro, .38, st); }
// inlay: the lane line from the bow to the far wall, one drawn ring in the middle of each hall
{ float rz = p.y > -10. ? ${f(RINGS[0])} : p.y > -29. ? ${f(RINGS[1])} : ${f(RINGS[2])}, r = length(p - vec2(0., rz)), an = atan(p.x, p.y - rz)/6.28318*48.;
  float pale = max(band(p.x, .075, px)*step(1.35, zb), band(r - 3.2, .05, px)), gold = max(band(abs(p.x) - .15, .016, px)*step(1.35, zb), band(r - 2.98, .018, px));
  gold = max(gold, band(r - 3.09, .07, px)*band((abs(fract(an) - .5) - .5)*.40, .014, px)); float wear = (.35 + .65*smoothstep(.30, .55, mid))*(.45 + .55*joint);
  c = mix(c, mix(${v3(fb)}, vec3(.62), .30)*(.75 + .5*fine), pale*wear*.62); c = mix(c, ${v3(S.trim[1])}*.8, gold*wear*.8); ro = mix(ro, .4, max(gold, pale)*wear*.7); }
${S.wet > 0 ? /* glsl */`{ float w = clamp(smoothstep(${f(.72 - .42 * S.wet)}, ${f(.80 - .42 * S.wet)}, NO(p*.052 + .45).r*.8 + .22*mid - (s.w - .5)*.05) + (1. - joint)*.6*step(.3, ${f(S.wet)}), 0., 1.);
  c *= mix(1., .58, w); ro = mix(ro, .17, w); hh *= 1. - .8*w;
  ${S.wet > .3 ? /* glsl */`hh += w*.0016*(NO(p*.35 + uFT*.013).r + NO(p*.51 - uFT*.017).r)${LEVEL === 'river' ? '*3.' : ''};
  for (int i = 0; i < 6; i++) { vec4 q = uRip[i]; if (q.w < .01) continue; float d = length(p - q.xy) - q.z*.9; hh += w*q.w*.012*sin(d*26.)*exp(-d*d*9.)*exp(-q.z*1.6); }` : ''} }` : ''}
{ float ao = mix(.36, 1., smoothstep(-.05, .85, eo))*mix(.40, 1., smoothstep(-.05, .8, ew)); c *= ao; em += c*lampAt(vA, vec3(0.,1.,0.)); ${SB ? 'em += c*beamOn(vA, vec3(0.,1.,0.));' : ''} hh /= 1. + px*28.; }`;

/* ---------- solids ---------- */
const K_WALL = 0, K_CAP = 1, K_TRIM = 2, K_PLAIN = 3, K_GLOW = 4;
const WOODEN = LEVEL === 'river';
const SOLID_MAIN = /* glsl */`
vec3 n0 = normalize(vB), an = abs(n0); float up = n0.y, rim = 1. - max(an.x, max(an.y, an.z)); int kk = int(vK + .5);
vec2 q = an.y > .65 ? vA.xz : an.x > an.z ? vA.zy : vA.xy; float fine = texture2D(uNo, q*1.7 + .2).r, mid = texture2D(uNo, q*.43).r, fib = texture2D(uNo, q*vec2(.5, 2.6)).b, foot = smoothstep(.75, .0, vA.y + (mid - .5)*.7);
if (kk == ${K_GLOW}) { c = vec3(.02); em = vColor.rgb*(.93 + .07*sin(uTime*7. + vA.x*3.)*sin(uTime*4.3 + vA.z))*mix(1., .72, step(.5, an.y)); ro = .6; }
else if (kk == ${K_PLAIN}) { c = vColor.rgb*(.7 + .6*fine); ro = ${LEVEL === 'lake' ? '.15' : '.75'}; ${LEVEL === 'lake' ? 'em += vColor.rgb*.10;' : LEVEL === 'moon' ? 'em += vColor.rgb*vColor.rgb*.25;' : ''} hh = fine*.01; }
else if (kk == ${K_TRIM}) { c = mix(${v3(S.trim[0])}, ${v3(S.trim[1])}, clamp(mid*.9 + (fine - .5)*.6 + rim*1.4, 0., 1.))*vColor.rgb; ro = ${f(S.trim[2])} + (fine - .5)*.25; me = ${f(S.trim[3])}; }
else if (kk == ${K_CAP}) { c = mix(${v3(S.cap[0])}, ${v3(S.cap[1])}, clamp((mid - .5)*1.1 + (fine - .5)*.8 + .45, 0., 1.))*vColor.rgb; c *= 1. + rim*.55; c *= 1. - .25*smoothstep(.62, .8, texture2D(uNo, q*.9).g)*uDet; ro = ${f(S.wall[4])}; hh = (fine - .5)*.008; }
else { vec4 s = slab(q + (texture2D(uNo, q*.6).rg - .5)*${WOODEN ? '.01' : '.05'} + vec2(an.x > an.z ? 31. : 0., 0.), vec2(${f(S.wall[2])}, ${f(S.wall[3])})); float px = length(fwidth(q));
  float jo = smoothstep(.004 - px*.3, .026 + px*.7, s.x), vert = step(an.y, .5); jo = mix(1., jo, vert);
  c = mix(${v3(S.wall[0])}, ${v3(S.wall[1])}, clamp(s.y*.55 + (${WOODEN ? 'fib' : 'fine'} - .5)*.9 + (mid - .5)*.6 + .22, 0., 1.))*(.82 + .34*s.z)*vColor.rgb;
  c *= mix(.30, 1., jo); c *= 1. + rim*.45 + .22*(1. - smoothstep(.03, .10, s.x))*jo*vert; ro = ${f(S.wall[4])} + (fine - .5)*.2; hh = (.02*smoothstep(0., .07, s.x)*vert + (fine - .5)*.008 + (s.w - .5)*.008*vert)*jo;
  ${LEVEL === 'lake' ? 'em += vec3(.012,.085,.115)*(.35 + mid)*(.4 + .8*s.y)*smoothstep(.0, .22, s.x + .04)*vert;' : LEVEL === 'forge' ? 'em += vec3(1.5,.24,.025)*(1. - jo)*smoothstep(.75, .1, vA.y)*smoothstep(.42, .62, mid);' : ''}
}
if (kk < ${K_TRIM}) {
  c = mix(c, ${v3(S.foot[0])}*(.5 + .8*fine), foot*${f(S.foot[1] * .75)}*smoothstep(.25, .6, mid + .15));
  c = mix(c, ${v3(S.top[0])}*(.7 + .6*fine), smoothstep(.55, .9, up)*smoothstep(${f(.80 - .5 * S.top[1])}, ${f(.92 - .5 * S.top[1])}, texture2D(uNo, vA.xz*.21 + .3).r*.8 + fine*.3)*${f(Math.min(1, S.top[1] + .2))});
}
if (kk != ${K_GLOW}) { float ao = mix(.38, 1., smoothstep(-.02, .5, vA.y)); ao = mix(ao, 1., step(.7, up)*step(.3, vA.y)); c *= ao; em += c*lampAt(vA, n0)*(1. - me*.5); ${SB ? 'em += c*beamOn(vA, n0);' : ''} }`;

class Build {
  constructor() { this.p = []; this.n = []; this.c = []; this.k = []; this.i = []; this.m = new THREE.Matrix4(); this.at = this.m.clone(); this.v = new THREE.Vector3(); this.cache = new Map(); }
  frame(ry = 0, x = 0, z = 0) { this.at.makeRotationY(ry).setPosition(x, 0, z); return this; }
  geo(g, kind, tint = 1, m = null) {     // tint: number or [r, g, b]
    const b = this.p.length / 3, P = g.attributes.position, N = g.attributes.normal, C = g.attributes.color, v = this.v, M = m ? this.m.multiplyMatrices(this.at, m) : this.at, t = Array.isArray(tint) ? tint : [tint, tint, tint];
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(M); this.p.push(v.x, v.y, v.z); v.fromBufferAttribute(N, i).transformDirection(M); this.n.push(v.x, v.y, v.z); this.c.push(t[0] * (C ? C.getX(i) : 1), t[1] * (C ? C.getY(i) : 1), t[2] * (C ? C.getZ(i) : 1)); this.k.push(kind); }
    if (g.index) for (const q of g.index.array) this.i.push(b + q); else for (let i = 0; i < P.count; i++) this.i.push(b + i);
  }
  box(w, h, d, x, y, z, kind, tint = 1, bev = .03, ry = 0) {      // y = foot of the box; bev 0 = plain, 12 triangles
    const key = w.toFixed(3) + h.toFixed(3) + d.toFixed(3) + bev; let g = this.cache.get(key);
    if (!g) this.cache.set(key, g = bev ? boxy(w, h, d, bev) : new THREE.BoxGeometry(w, h, d));
    this.geo(g, kind, tint, new THREE.Matrix4().makeRotationY(ry).setPosition(x, y + h / 2, z));
  }
  /** Straight run along local x. prof: [z, y, kind of the face that starts here], outline goes up the front, over and down the back. */
  run(x0, x1, prof) {
    for (let i = 0; i < prof.length - 1; i++) { const [za, ya, kind] = prof[i], [zb, yb] = prof[i + 1], g = new THREE.BufferGeometry(), nz = yb - ya, ny = -(zb - za), l = Math.hypot(nz, ny) || 1;
      g.setAttribute('position', new THREE.Float32BufferAttribute([x0, ya, za, x1, ya, za, x1, yb, zb, x0, yb, zb], 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 2, 3].flatMap(() => [0, ny / l, nz / l]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); this.geo(g, kind); }
  }
  done() { const g = new THREE.BufferGeometry(), F = (k, v, s) => g.setAttribute(k, new THREE.Float32BufferAttribute(v, s)); F('position', this.p, 3); F('normal', this.n, 3); F('color', this.c, 3); F('aK', this.k, 1); g.setIndex(this.i); return g; }
}
const lin = (hex, k = 1) => { const c = new THREE.Color(hex); return [c.r * k, c.g * k, c.b * k]; };

/** What stands in a tub, about 1 m high. */
function plant(B, x, y, z, rnd) {
  const [style, d, l] = S.plant, D = lin(d), L = lin(l), mix3 = (k) => D.map((v, i) => v + (L[i] - v) * k), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), po = new THREE.Vector3();
  if (style === 'bush') for (let i = 0; i < 4; i++) {
    const a = i * 2.1 + rnd(), r = i ? .30 + rnd() * .1 : .42, g = new THREE.IcosahedronGeometry(1, 1), P = g.attributes.position, col = [];
    for (let j = 0; j < P.count; j++) { const px = P.getX(j), py = P.getY(j), pz = P.getZ(j), w = 1 + .16 * Math.sin(px * 7 + i) * Math.sin(py * 6 + pz * 5), t = mix3(clamp(.45 + py * .5 + .3 * Math.sin(px * 9 + pz * 7), 0, 1)); g.attributes.normal.setXYZ(j, px, py, pz); P.setXYZ(j, px * w, py * w, pz * w); col.push(...t); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); B.geo(g, K_PLAIN, 1, M.compose(po.set(x + (i ? Math.cos(a) * .24 : 0), y + (i ? .18 : .48), z + (i ? Math.sin(a) * .24 : 0)), q.identity(), sc.set(r, r, r)));
  } else if (style === 'blade' || style === 'crystal') {
    const cry = style === 'crystal', n = cry ? 8 : 18;
    for (let i = 0; i < n; i++) { const a = i * 2.4 + rnd() * .5, k = i / n, h = (cry ? .95 : 1.05) * (1 - .55 * k) * (.8 + .4 * rnd()), g = new THREE.ConeGeometry(cry ? .13 : .045, h, cry ? 5 : 3, 1, true).translate(0, h / 2, 0), P = g.attributes.position, col = [];
      for (let j = 0; j < P.count; j++) col.push(...mix3(clamp(P.getY(j) / h + rnd() * .15, 0, 1))); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      e.set(Math.sin(a) * (.12 + k * .75), 0, -Math.cos(a) * (.12 + k * .75)); B.geo(g, K_PLAIN, 1, M.compose(po.set(x + Math.cos(a) * .2 * k, y - .04, z + Math.sin(a) * .2 * k), q.setFromEuler(e), sc.set(1, 1, 1))); }
  } else for (let i = 0; i < 9; i++) { const a = i * 2.4, r = .1 + .035 * i, hot = i % 3 === 0; B.geo(new THREE.IcosahedronGeometry(.15 + rnd() * .07, 0), hot ? K_GLOW : K_PLAIN, hot ? [3.2, .8, .1] : D, M.compose(po.set(x + Math.cos(a) * r, y + .06 + rnd() * .05, z + Math.sin(a) * r), q.setFromEuler(e.set(a, a, 0)), sc.set(1, .8, 1))); }
}

function solids() {
  const B = new Build(), rnd = mulberry32(8080), r = (a, b) => a + rnd() * (b - a), glowA = [2.6, 1.15, .26].map((v) => v / EXP), glowP = [2.4, .5, 1.1].map((v) => v / EXP);
  /* outer walls: local +z looks into the yard, face exactly on z = 0. A sloped desk carries the runes, coping stones behind it. */
  const face = [[0, 0, K_WALL], [0, .22, K_CAP], [-.05, .29, K_WALL], [-.05, H - .47, K_CAP], [0, H - .42, K_TRIM], [0, H - .35, K_CAP], [-.44, H - .05, K_WALL], [-.72, H - .05, K_WALL], [-.72, 0, K_WALL]];
  const wall = (ry, x, z, len, ext) => {
    B.frame(ry, x, z); B.run(-len / 2 - ext, len / 2 + ext, face);
    const n = Math.round(len + ext), w = (len + 2 * ext) / n;
    for (let i = 0; i < n; i++) B.box(w - r(.012, .03), .15 + r(-.012, .02), .40, -len / 2 - ext + (i + .5) * w, H - .12, -.59 + r(-.012, .012), K_CAP, r(.80, 1.08), .035, r(-.008, .008));
    for (let i = 0; i <= len / 4; i++) { const u = -len / 2 + 1 + i * (len - 2) / Math.floor(len / 4);       // piers behind the wall
      B.box(.62, H + .02, .50, u, 0, -.86, K_WALL, .92, .04); B.box(.76, .13, .62, u, H + .02, -.86, K_CAP, r(.9, 1.1), .04); }
  };
  wall(PI / 2, X0, CZ, YARD.h, .72); wall(-PI / 2, X1, CZ, YARD.h, .72); wall(0, 0, Z0, YARD.w, 0);
  B.frame(); for (const s of [-1, 1]) { B.box(1.0, H + .22, 1.0, s * (X1 + .56), 0, Z0 - .56, K_WALL, 1, .05); B.box(1.16, .16, 1.16, s * (X1 + .56), H + .22, Z0 - .56, K_CAP, 1.05, .05); }
  /* hall walls: plinth, recessed courses between pilasters, metal string, coping stones with a metal spine */
  for (const b of HALL_WALLS) {
    const cz = b.z + b.h / 2, T = BLOCK_H, x0 = b.x + (b.x > X0 ? 1 : 0), x1 = b.x + b.w - (b.x + b.w < X1 ? 1 : 0), len = x1 - x0, cx = (x0 + x1) / 2, n = Math.round(len);   // the posts take the last metre
    B.box(len, .24, 1, cx, 0, cz, K_CAP, .78, .035); B.box(len, T - .4, .90, cx, .22, cz, K_WALL, 1, 0); B.box(len, .05, .97, cx, T - .25, cz, K_TRIM, 1, 0);
    for (let i = 0, k = Math.max(1, Math.round(len / 2.4)); i <= k; i++) { const x = x0 + .22 + (len - .44) * i / k; B.box(.4, T - .44, .98, x, .22, cz, K_WALL, 1.12, 0); }
    for (let i = 0; i < n; i++) B.box(1 - r(.012, .03), .2 + r(-.012, .008), 1.06 + r(-.02, .02), x0 + .5 + i, T - .20, cz + r(-.01, .01), K_CAP, r(.80, 1.06), .045, r(-.008, .008));
    B.box(len, .02, .10, cx, T + .002, cz, K_TRIM, 1, 0);
  }
  /* door posts, a lantern sunk in the head of each: glass on top, so the high lens sees it burn */
  for (const p of POSTS) {
    const g = p.pink ? glowP : glowA; B.box(1.0, .34, 1.14, p.x, 0, p.z, K_CAP, .9, .05); B.box(.97, 1.16, 1.06, p.x, .30, p.z, K_WALL, 1.1, .05); B.box(1.02, .10, 1.16, p.x, 1.42, p.z, K_TRIM, 1, .03);
    B.box(.42, .22, .42, p.x, 1.52, p.z, K_GLOW, g, 0);
    for (const a of [-1, 1]) { B.box(.62, .055, .09, p.x, 1.735, p.z + a * .27, K_TRIM, .8, 0); B.box(.09, .055, .62, p.x + a * .27, 1.735, p.z, K_TRIM, .8, 0); for (const c of [-1, 1]) B.box(.07, .24, .07, p.x + a * .27, 1.51, p.z + c * .27, K_TRIM, .7, 0); }
    B.box(.05, .02, .5, p.x, 1.745, p.z, K_TRIM, .7, 0); B.box(.5, .02, .05, p.x, 1.745, p.z, K_TRIM, .7, 0);
  }
  /* threshold stones where the world keeps its own ground */
  if (!FLOOR) for (const [x0, w, z] of [[-11, 8, -10], [3, 8, -10], [-5, 10, -29]]) for (let k = 0; k < 2; k++) { const n = Math.round(w / 1.33); for (let i = 0; i < n; i++) B.box(w / n - .025, .2, .56, x0 + (i + .5) * w / n, -.188 - rnd() * .004, z + (k - .5) * .6, K_CAP, r(.55, .75), .03); }
  /* outside, every 8 m: a planted tub, a lamp, a tub ... */
  for (const s of [-1, 1]) for (let i = 0; i < 7; i++) { const x = s * (X1 + 2.0), z = Z0 + 5 + i * 8.4;
    if (i % 2) { B.box(.62, .26, .62, x, 0, z, K_CAP, .9, .05); B.box(.17, 1.75, .17, x, .24, z, K_TRIM, .8, .02); B.box(.46, .06, .46, x, 1.98, z, K_TRIM, .9, 0); B.box(.30, .38, .30, x, 2.04, z, K_GLOW, glowA, 0); B.box(.52, .07, .52, x, 2.42, z, K_TRIM, .9, .03); B.box(.24, .10, .24, x, 2.49, z, K_TRIM, .9, 0); }
    else { B.box(1.06, .14, 1.06, x, 0, z, K_CAP, .85, .04); B.box(.92, .56, .92, x, .14, z, K_WALL, 1, .05); B.box(1.06, .12, 1.06, x, .70, z, K_CAP, 1.05, .04); plant(B, x, .82, z, rnd); } }
  /* what the shadow map sees: plain boxes, 7 cm inside the real faces (it draws back faces, so equal faces would speckle) */
  const main = B.i.length, bx = (w, h, d, x, z) => B.box(w, h, d, x, 0, z, K_WALL, 1, 0); B.frame();
  for (const s of [-1, 1]) { bx(.56, H, YARD.h + 1, s * (X1 + .40), CZ); for (let i = 0; i < 7; i++) if (i % 2 === 0) bx(.9, 1.5, .9, s * (X1 + 2), Z0 + 5 + i * 8.4); else bx(.3, 2.4, .3, s * (X1 + 2), Z0 + 5 + i * 8.4); }
  bx(YARD.w + 1, H, .56, 0, Z0 - .40); for (const b of HALL_WALLS) bx(b.w, BLOCK_H - .02, b.h - .14, b.x + b.w / 2, b.z + b.h / 2);
  return { geo: B.done(), main, all: B.i.length };
}
function rail() {
  const B = new Build(), rnd = mulberry32(77), n = 16, w = YARD.w / n, z = 15.66;
  for (let i = 0; i < n; i++) B.box(w - .02 - rnd() * .02, .14, .34, X0 + (i + .5) * w, 0, z + .04, K_CAP, .8 + rnd() * .25, .035);
  for (let i = 0; i <= n; i++) { const x = clamp(X0 + i * w, X0 + .1, X1 - .1); B.box(.16, AH + .02, .16, x, .1, z, K_TRIM, .8, .025); }
  B.box(YARD.w, .09, .15, 0, AH + .04, z, K_TRIM, 1, .025); B.box(YARD.w, .05, .06, 0, AH * .55, z, K_TRIM, .8, 0);
  return B.done();
}

/* ---------- runes: one plate per metre on the desk of the outer walls ---------- */
const TH = Math.atan2(.30, .44), TILT = PI / 2 - TH, PW = .84, PH = .52, RY = H - .195, RT = .21;      // desk angle, plate size, middle of the plate
function atlas() {        // 8 x 4 glyphs. r: line, g: halo (same picture as world-kit.js)
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 512); g.lineCap = g.lineJoin = 'round';
  MARKS.forEach((m, i) => { g.save(); g.translate((i % 8) * 128 + 64, (i >> 3) * 128 + 64); g.scale(1.12, 1.12); const p = new Path2D(m);
    g.strokeStyle = '#0f0'; g.globalCompositeOperation = 'lighter'; g.shadowColor = '#0f0'; g.shadowBlur = 14; g.lineWidth = 5; g.globalAlpha = .55; g.stroke(p); g.shadowBlur = 0; g.globalAlpha = 1; g.strokeStyle = '#f00'; g.lineWidth = 6.5; g.stroke(p); g.restore(); });
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
}
const BASE = { L: 0, R: RUNES_SIDE, F: RUNES_SIDE * 2 }, NR = RUNES_SIDE * 2 + RUNES_FAR, NHIT = 8;
/** Place of plate id: [x, z, turn]. */
const plateAt = (id) => (id < RUNES_SIDE ? [X0 - RT, Z0 + .5 + id, PI / 2] : id < RUNES_SIDE * 2 ? [X1 + RT, Z0 + .5 + id - RUNES_SIDE, -PI / 2] : [X0 + .5 + id - RUNES_SIDE * 2, Z0 - RT, 0]);
function makeRunes(ctx, uHit, uPull, uWave) {
  const A = ctx.api.atmos, b = new THREE.BoxGeometry(PW, PH, .05), g = new THREE.InstancedBufferGeometry(), a = new Float32Array(NR * 4);
  g.index = b.index; g.setAttribute('position', b.attributes.position); g.setAttribute('normal', b.attributes.normal); for (let i = 0; i < NR; i++) a.set([...plateAt(i), i], i * 4);
  g.setAttribute('aP', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = NR; const G = PH * .4583, F = (v) => v.toFixed(4);
  return new THREE.Mesh(g, new THREE.ShaderMaterial({ name: 'arena-runes', uniforms: { ...A.atmosUniforms(ctx), uNo: { value: noise() }, uAt: { value: atlas() }, uHit, uPull, uWave }, vertexShader: /* glsl */`${A.ATMOS_GLSL}
attribute vec4 aP; uniform vec4 uHit[${NHIT}]; uniform float uPull, uWave; varying vec3 vL, vN, vP; varying float vG, vI;
vec3 lean(vec3 v){ float c = ${F(Math.cos(TILT))}, s = ${F(-Math.sin(TILT))}; v = vec3(v.x, v.y*c - v.z*s, v.y*s + v.z*c); float a = cos(aP.z), b = sin(aP.z); return vec3(v.x*a + v.z*b, v.y, v.z*a - v.x*b); }
void main(){ vL = vec3(position.xy, step(.5, normal.z)); vN = lean(normal); vP = lean(position) + vec3(aP.x, ${F(RY)}, aP.y); vI = aP.w;
  float id = aP.w, side = id < ${RUNES_SIDE}. ? 0. : id < ${RUNES_SIDE * 2}. ? 1. : 2., e = 0.;
  for (int i = 0; i < ${NHIT}; i++) { vec4 h = uHit[i]; if (h.y > 900. || h.z != side) continue; float k = abs(h.x - id); if (k > 5.5) continue;   // a bounce runs on to the five plates each side
    float t = h.y - k*.06; if (t > 0.) e = max(e, (k < .5 ? 4.2 : 1.5*pow(.62, k - 1.))*exp(-t*3.2)); if (k < .5) e = max(e, 1.05*(1. - exp(-h.y*3.2))); }
  if (uWave > 0.) { float t = uWave - id*.02; if (t > 0.) e = max(e, 1.6*exp(-t*2.2)); }
  vG = .85 + .25*sin(uTime*1.3 + id*1.7) + uPull*(.35 + .25*sin(uTime*5. - id*.8)) + 1.7*e; gl_Position = projectionMatrix*viewMatrix*vec4(vP, 1.); }`, fragmentShader: /* glsl */`${A.ATMOS_GLSL}
uniform sampler2D uAt, uNo; varying vec3 vL, vN, vP; varying float vG, vI;
void main(){ float k = mod(floor(vI + .5)*7. + 3., 32.); vec2 u = vL.xy/${F(G)}, uv = (vec2(mod(k, 8.), 3. - floor(k/8.)) + .5 + .5*clamp(u, -1., 1.))/vec2(8., 4.);
  vec2 m = textureGrad(uAt, uv, dFdx(vL.xy)/${F(G)}*vec2(.0625, .125), dFdy(vL.xy)/${F(G)}*vec2(.0625, .125)).rg*step(max(abs(u.x), abs(u.y)), 1.)*vL.z;
  vec3 ink = ${v3(S.rune)}, hot = mix(ink, vec3(1.), clamp(vG*.09 - .12, 0., .6)), e = (hot*m.r*3.2 + hot*m.g*.8)*vG*.8;
  vec2 b = vec2(${F(PW / 2)}, ${F(PH / 2)}) - abs(vL.xy); float rim = min(b.x, b.y), n = texture2D(uNo, vP.xz*.9 + vP.y).r, t = texture2D(uNo, vL.xy*1.3 + vI*.17).g;
  vec3 N = normalize(vN), al = ${v3(S.slate)}*(.45 + .5*n + .45*t)*mix(1.35, 1., smoothstep(0., .05, rim))*mix(1., .8, vL.z*smoothstep(.09, .05, rim)*smoothstep(.03, .05, rim));
  vec3 c = al*(uSunCol*(max(dot(N, uSunDir), 0.)*.9 + .06)*${OUTDOOR ? 'mix(.35, 1., fieldGap(vP))' : '.45'} + mix(uGndCol, uSkyCol, N.y*.5 + .5)*1.35 + glowAt(vP, N)); c += ink*vL.z*.05*vG*(1. - smoothstep(.2, .45, length(vL.xy)));
  gl_FragColor = vec4(applyFog(c, vP, cameraPosition) + e, 1.); }` }));
}

export function createArena(ctx) {
  const { bus, scene } = ctx, G = new THREE.Group(); G.name = 'arena'; scene.add(G);
  const U = { uFT: { value: 0 }, uNo: { value: noise() }, uDet: { value: 1 }, uLampK: { value: LAMP_K }, uRip: { value: Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, 9, 0)) } };
  if (SB) { Object.assign(U, { uBeamA: { value: -9 }, uFlash: { value: 0 }, uBeamCol: { value: new THREE.Vector3(2.5, 2.2, 1.55) } });
    scene.traverse((o) => { const u = o.material?.uniforms; if (u?.uBeamA) { U.uBeamA = u.uBeamA; if (u.uFlash) U.uFlash = u.uFlash; if (u.uBeamCol) U.uBeamCol = u.uBeamCol; } }); }
  const put = (g, m, name) => { const q = new THREE.Mesh(g, m); q.name = name; q.frustumCulled = false; q.matrixAutoUpdate = false; G.add(q); return q; };
  const VAR = 'attribute float aK; varying vec3 vA, vB; flat varying float vK;\n', solid = stuff(ctx, 'solid', VAR, 'vA = position; vB = normal; vK = aK;', '', SOLID_MAIN, U, { vertexColors: true });

  const W = solids(), walls = put(W.geo, solid, 'arena-walls'); walls.receiveShadow = walls.castShadow = true;
  const PR = ctx.api.atmos?.passRanges; if (PR) PR(walls, { main: [0, W.main], shadow: [W.main, W.all - W.main] });
  if (FLOOR) { const g = new THREE.PlaneGeometry(YARD.w + .1, YARD.h + .4).rotateX(-PI / 2).translate(0, FY, CZ + .15); put(g, stuff(ctx, 'floor', 'varying vec3 vA;\n', 'vA = position;', FLOOR_FS, FLOOR_MAIN, U, {}, SHEEN, LEVEL === 'river' ? .16 : .30), 'arena-floor').receiveShadow = true; }
  const nr = put(rail(), solid, 'near-rail'); nr.receiveShadow = true; nearRail(ctx, nr);

  /* runes: the last eight struck plates */
  const uHit = { value: Array.from({ length: NHIT }, () => new THREE.Vector4(-99, 999, -1, 0)) }, uPull = { value: 0 }, uWave = { value: 0 }; let hn = 0, pull = 0, rn = 0;
  G.add(Object.assign(makeRunes(ctx, uHit, uPull, uWave), { name: 'arena-runes', frustumCulled: false }));
  const idOf = (w, i) => (w in BASE ? BASE[w] + clamp(i | 0, 0, (w === 'F' ? RUNES_FAR : RUNES_SIDE) - 1) : -1);
  bus.on('bounce', (e) => { if (e.kind !== 'wall' || !(e.wall in BASE)) return; const id = idOf(e.wall, Math.floor(e.wall === 'F' ? e.pos.x - X0 : e.pos.z - Z0)); uHit.value[hn].set(id, 0, 'LRF'.indexOf(e.wall), 0); hn = (hn + 1) % NHIT; });
  bus.on('stage', () => { for (const h of uHit.value) h.set(-99, 999, -1, 0); uWave.value = 0; });
  bus.on('end', (e) => { if (e?.win) uWave.value = .001; });
  bus.on('draw', (e) => { pull = e.pull; }); for (const k of ['cancel', 'release']) bus.on(k, () => { pull = 0; });

  return {
    stats: { tris: (W.main + nr.geometry.index.count) / 3 + NR * 12 },
    update(dt) {
      if (!ctx.reduced) U.uFT.value += dt;                       // the water's clock: it stands in reduced motion
      for (const h of uHit.value) if (h.y < 900) h.y += dt;
      for (const q of U.uRip.value) if (q.w > 0) { q.z += dt; if (q.z > 3) q.w = 0; }
      if (uWave.value > 0) uWave.value += dt;
      uPull.value += ((pull || ctx.aim?.pull || 0) - uPull.value) * Math.min(1, dt * 10);
    },
    setTier(t) { U.uDet.value = t > 0 ? 1 : 0; },
    /** Middle of rune plate idx (one per metre) of wall 'L' | 'R' | 'F'; the open near side gives a point at arrow height. */
    runePos(wall, idx, out = new THREE.Vector3()) { const id = idOf(wall, idx); if (id < 0) return out.set(X0 + .5 + idx, AH, Z1); const p = plateAt(id); return out.set(p[0], RY + .04, p[1]); },
    ripple(x, z, a = .3) { if (ctx.reduced) return; U.uRip.value[rn].set(x, z, 0, Math.min(.9, a)); rn = (rn + 1) % 6; },
  };
}
export default createArena;

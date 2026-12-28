// Maker F: every particle and ribbon in Skyward.
// All motion is solved in the vertex shader from birth time, so the CPU only writes a particle once, when it is born.
// Draw calls: burst pool 1, arrow trail 1, ambient (pollen, leaves, fireflies) 1. No allocation per frame.
import * as THREE from '../vendor/three.module.js';
import { TAU, clamp, mulberry32, groundY, islandAt, ISLANDS, HERD_HOME, LAKE, CLOUD_Y, BIG, LANDS, HOMES, POOLS, waterAt, poolAt } from './layout.js';

const GLOW = 0, SPARK = 1, PETAL = 2, PUFF = 3, RING = 4, STAR = 5, BLOOM = 6, SWIRL = 7, SWIRLP = 9; // SWIRL, SWIRLP = glow and petal that climb a spiral: vel = (radius, start angle, climb speed), phy = (radius growth, spin, wind, extra)
const STRIDE = 21; // last float: fly mode odometer at birth, -1 = stays put
const POOL = 4500;
const TIERS = [ // cap = live burst particles, k = spawn count scale
  { cap: 700, k: 0.4, amb: 130 },
  { cap: 1600, k: 0.7, amb: 300 },
  { cap: 3000, k: 1.0, amb: 560 },
  { cap: 4500, k: 1.4, amb: 900 },
];
const AMB_MAX = 900;
const TRAIL_N = 100, TRAIL_LIFE = 1.25;
const DRIFT_WRAP = 308; // shared multiple of the 28 m and 44 m ambient boxes

// Ring band colours (linear): white, black (shown as violet), blue, red, gold.
const BANDS = [[1.0, 0.94, 0.84], [0.5, 0.3, 1.0], [0.14, 0.52, 1.0], [1.0, 0.16, 0.13], [1.0, 0.6, 0.13]];

const COMMON = /* glsl */`
uniform float uT, uPx, uFogDen, uNight, uDusk;
uniform vec3 uWind, uSunDir, uSunCol, uSkyTop, uSkyHor;
float h11(float p){ p = fract(p * .1031); p *= p + 33.33; p *= p + p; return fract(p); }
vec3 h31(float p){ vec3 q = fract(vec3(p) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xxy + q.yzz) * q.zyx); }
float fogKeep(float d){ return clamp(exp(-d * uFogDen), .3, 1.); }
vec3 anyPerp(vec3 n){ return normalize(abs(n.y) < .95 ? cross(vec3(0,1,0), n) : cross(vec3(1,0,0), n)); }
vec3 ahead(){ return -vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]); } // view direction: boxes sit in front of the lens, not around it
const vec4 GONE = vec4(2., 2., 2., 1.);
`;

const BURST_VS = /* glsl */`
in vec4 iPos, iVel, iCol, iPar, iPhy; in float iFly;
uniform float uFly; // metres flown: the world slides by +Z under the rider
out vec2 vUv; out vec4 vCol; out float vAlpha; out vec3 vLit;
flat out float vKind; flat out float vSeed; flat out float vExtra; out float vN;
${COMMON}
void main(){
  float t = uT - iPos.w, life = iVel.w;
  if (t < 0. || t >= life) { gl_Position = GONE; return; }
  float n = t / life, kind = iPar.z, seed = iPar.w, drag = iPhy.x;
  float e = drag > .01 ? exp(-drag * t) : 1., k = drag > .01 ? (1. - e) / drag : t;
  bool ring = kind > 3.5 && kind < 4.5, swirl = kind > 6.5;
  if (swirl) kind -= 7.;
  vec3 vel = iVel.xyz * e, p = iPos.xyz;
  if (swirl) {
    float up = (1. - exp(-.55 * t)) / .55, an = iVel.y + iPhy.y * (1. - exp(-.8 * t)) / .8, r = iVel.x + iPhy.x * (1. - exp(-1.4 * t));
    p += vec3(cos(an) * r, iVel.z * up, sin(an) * r) + uWind * iPhy.z * t * .3;
  } else if (!ring && kind < 5.5) {
    float fall = drag > .01 ? (t - k) / drag : .5 * t * t;
    vel.y -= iPhy.y * (drag > .01 ? k : t);
    p += iVel.xyz * k; p.y -= iPhy.y * fall;
    p += uWind * iPhy.z * (t - (1. - exp(-1.1 * t)) / 1.1);
    if (kind < 3.5 && kind != 1.) { // small curl so nothing travels on a straight wire
      float a = seed * 40. + t * 2.6; p += vec3(sin(a), sin(a * .73 + 2.), cos(a * .9)) * .16 * min(t, 1.6) * iPhy.z;
    }
  }
  float grow = 1. - pow(1. - n, kind == 3. || ring ? 3. : 2.);
  float size = mix(iPar.x, iPar.y, grow);
  float a = 1.;
  float slid = iFly >= 0. ? max(0., uFly - iFly) : 0.;
  p.z += slid;
  vec4 mv = viewMatrix * vec4(p, 1.);
  float dist = -mv.z;
  if (dist < .2) { gl_Position = GONE; return; }
  vec2 c = position.xy;
  vUv = c; vN = n; vKind = kind; vSeed = seed; vExtra = iPhy.w; vLit = vec3(1.);
  if (kind == 0. || kind == 5.) {
    float minS = 1.3 * dist / uPx, s = max(size, minS);
    a *= min(1., size * size / (s * s) * 1.6);
    if (kind == 0.) a *= smoothstep(0., .08, n) * (1. - n) * (.75 + .25 * sin(uT * 14. + seed * 60.));
    else a *= (1. - n) * (1. - n);
    if (kind == 5.) { float r = seed * 1.5 + .3 * n; c = mat2(cos(r), sin(r), -sin(r), cos(r)) * c; }
    mv.xy += c * s;
  } else if (kind == 1.) {
    vec3 vv = mat3(viewMatrix) * vel; vec2 d = vv.xy; float l = length(d);
    d = l > 1e-3 ? d / l : vec2(0., 1.);
    float s = max(size, .8 * dist / uPx);
    a *= min(1., size / s * 1.4) * (1. - n * n) * smoothstep(0., .04, n);
    mv.xyz += vec3(d * c.y + vec2(-d.y, d.x) * c.x, 0.) * s + vv * iPhy.w * (c.y * .5 - .5);
  } else if (kind == 2.) {
    float an = t * (2.2 + seed * 3.) + seed * 30.;
    vec3 ax = normalize(h31(seed * 91.) - .5);
    vec3 u = anyPerp(ax), w = cross(ax, u);
    vec3 r1 = u * cos(an) + w * sin(an), r2 = normalize(cross(r1, ax) + ax * .7);
    p += (r1 * c.x * .62 + r2 * c.y) * size; mv = viewMatrix * vec4(p, 1.);
    vec3 nn = normalize(cross(r1, r2)), V = normalize(cameraPosition - p);
    float dl = dot(nn, uSunDir), back = step(dot(nn, V) * dl, 0.);
    vLit = mix(uSkyHor, uSkyTop, .4) * .5 + uSunCol * abs(dl) * mix(.3, .42, back);
    a *= smoothstep(0., .1, n) * (1. - smoothstep(.65, 1., n));
  } else if (kind == 6.) { // big petal hinged at the heart: iVel = outward, iPhy.xyz = flower normal, extra = how far it opens
    vec3 nn = normalize(iPhy.xyz), ou = normalize(iVel.xyz), sd = cross(nn, ou);
    float open = 1. - exp(-t * 5.5); open += .07 * sin(t * 9.) * exp(-t * 2.4);
    float y = c.y * .5 + .5, th = iPhy.w * open * (.55 + .6 * y) + .05 * sin(t * 2. + seed * 6.);
    vec3 ax = ou * sin(th) + nn * cos(th);
    size = iPar.x * open + (iPar.y - iPar.x) * n; p = iPos.xyz + uWind * .16 * n * n * life + vec3(0., .5 * n * n, 0.);
    p.z += slid;
    p += ax * (y * 2. * size + .06) + sd * c.x * size * .62 + (nn * .3 * size) * (c.x * c.x) * y;
    mv = viewMatrix * vec4(p, 1.);
    vLit = vec3(y); a *= smoothstep(0., .06, n) * (1. - smoothstep(.45, 1., n));
  } else if (kind == 3.) {
    float r = seed * TAU_ + t * (seed - .5) * .8; vec2 q = mat2(cos(r), sin(r), -sin(r), cos(r)) * c;
    mv.xy += q * size;
    vec3 L = mat3(viewMatrix) * uSunDir; L.xy = L.xy * mat2(cos(r), sin(r), -sin(r), cos(r)); // light in the turned sprite frame
    vLit = L;
    a *= smoothstep(0., .07, n) * pow(1. - n, 1.4) * smoothstep(.4, 2.5, dist);
  } else {
    vec3 nn = normalize(iVel.xyz), u = anyPerp(nn), w = cross(nn, u);
    p += (u * c.x + w * c.y) * size; mv = viewMatrix * vec4(p, 1.);
    a *= pow(1. - n, 1.6);
  }
  float fk = fogKeep(dist);
  vCol = iCol; vAlpha = a * mix(1., fk, .8);
  if (kind != 3.) vAlpha *= smoothstep(.25, 1.1, dist);
  gl_Position = projectionMatrix * mv;
}`;

const BURST_FS = /* glsl */`
in vec2 vUv; in vec4 vCol; in float vAlpha; in vec3 vLit; in float vN;
flat in float vKind; flat in float vSeed; flat in float vExtra;
out vec4 outC;
uniform vec3 uSunCol, uSkyTop, uSkyHor, uSunDir;
float h21(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h21(i), h21(i + vec2(1,0)), f.x), mix(h21(i + vec2(0,1)), h21(i + vec2(1,1)), f.x), f.y); }
void main(){
  float r2 = dot(vUv, vUv), a; vec3 col = vCol.rgb;
  if (vKind == 0.) {
    if (r2 > 1.) discard;
    float g = 1. - r2; g *= g; float core = g * g * g; a = g * .35 + core; col = mix(col, vec3(dot(col, vec3(.4))), core * .35) * (1. + core * 1.5);
  } else if (vKind == 1.) {
    float x = 1. - vUv.x * vUv.x, y = vUv.y * .5 + .5; a = x * x * y * y * (1. - smoothstep(.9, 1., y)); col *= 1. + 1.6 * y * x;
  } else if (vKind == 2.) { // petal: notched teardrop with a soft vein
    float y = vUv.y * .5 + .5, w = .86 * pow(max(y, 0.), .55) * sqrt(max(1. - y * y * y * y, 0.));
    float ed = w - abs(vUv.x) - .16 * smoothstep(.22, 0., abs(vUv.x)) * smoothstep(.8, 1., y);
    if (ed <= 0.) discard;
    a = smoothstep(0., .1, ed);
    col *= vLit * (.72 + .5 * y) * (1. - .22 * smoothstep(.08, 0., abs(vUv.x)));
    col += vCol.rgb * vExtra; // extra = own glow
  } else if (vKind == 6.) {
    float y = vUv.y * .5 + .5, w = .95 * pow(max(y, 0.), .7) * sqrt(max(1. - pow(y, 5.), 0.)), e = w - abs(vUv.x); if (e <= 0.) discard;
    float edge = smoothstep(.2, 0., e), vein = pow(abs(sin(vUv.x / max(w, .05) * 7.)), 6.) * (1. - y);
    a = smoothstep(0., .05, e) * (.42 + .5 * edge + .25 * vein) * smoothstep(0., .22, y); 
    col = mix(col * vec3(1., .55, .4), col, y) * (.6 + 1.2 * edge + .55 * vein);
  } else if (vKind == 3.) {
    if (r2 > 1.) discard;
    float nz = vn(vUv * 1.9 + vSeed * 57.) * .62 + vn(vUv * 4.6 + vSeed * 91. + vN * 1.5) * .38;
    float d = (1. - r2) * (.35 + 1.3 * nz) - .28 - vN * .22; if (d <= 0.) discard;
    a = smoothstep(0., .55, d) * (vExtra > 0. ? vExtra : .8);
    vec3 nn = normalize(vec3(vUv + (nz - .5) * .9, .55 + .4 * sqrt(1. - r2)));
    float w = dot(nn, vLit) * .5 + .5, rim = pow(max(-vLit.z, 0.), 3.) * (1. - a);
    col *= mix(uSkyTop, uSkyHor, .65) * 1.05 + uSunCol * (.1 + .26 * w * w + .4 * rim + .16 * max(-vLit.z, 0.) * (1. - .6 * a));
  } else if (vKind == 4.) { // shock ring: bright thin front, soft wake inside, broken a little by noise
    float r = sqrt(r2); if (r > 1.) discard;
    float th = vExtra, x = (r - .93) / th; float front = exp(-x * x * (x > 0. ? 14. : 5.));
    float wake = smoothstep(.15, .93, r) * step(r, .93) * .2;
    float ang = atan(vUv.y, vUv.x), nz = vn(vec2(cos(ang), sin(ang)) * 4. + vSeed * 31. + vN * 2.);
    a = (front * .8 + wake * .6 * nz) * (.3 + .95 * nz) * smoothstep(1., .985, r); col *= 1. + front * front * .5;
  } else { // star flash
    float r = sqrt(r2); if (r > 1.) discard;
    vec2 q = abs(vUv); float s = max(0., 1. - q.x * 26. * (.05 + q.y)) * (1. - q.y) + max(0., 1. - q.y * 26. * (.05 + q.x)) * (1. - q.x);
    float g = 1. - r; a = s * s * g * .7 + g * g * g * g * g * 1.6; col *= 1. + a;
  }
  a *= vAlpha; float al = clamp(a, 0., 1.);
  // premultiplied: add = 1 gives pure light, add = 0 gives a normal see-through sprite
  outC = vec4(min(max(col, 0.) * mix(al, a, vCol.a), vec3(40.)), al * (1. - vCol.a));
}`;

const TRAIL_VS = /* glsl */`
in vec4 iA, iB, iC, iD; // four neighbours, xyz + birth
out vec2 vUv; out float vAge, vAlong, vWide; flat out float vStrand;
uniform float uLife, uPower, uWeapon, uWidth, uLines, uGap, uSmoke; uniform vec3 uHead, uAxis;
${COMMON}
vec3 curl(vec4 p, vec3 dir, float strand){
  float a = clamp(uT - p.w, 0., 9.), g = a * a;
  vec3 q = p.xyz + uWind * .55 * g;
  float ph = dot(p.xyz, vec3(.31, .23, .37));
  if (uWeapon > .5) return p.xyz + uWind * mix(.2, .55, uSmoke) * g + vec3(sin(ph * 1.3 + a * 2.), sin(ph + a * 1.4) * .5 + uSmoke * 1.6, cos(ph * 1.1 - a * 1.8)) * mix(.1, .3, uSmoke) * g;
  q += vec3(sin(ph * 1.3 + a * 2.), sin(ph + a * 1.4 + 1.7) * .8, cos(ph * 1.1 - a * 1.8)) * .34 * g;
  if (strand > .5) {
    vec3 u = anyPerp(dir), w = cross(dir, u);
    float th = dot(p.xyz, dir) * .5 + strand * 3.14159 - uT * 1.5, r = .05 + .34 * a;
    q += (u * cos(th) + w * sin(th)) * r * smoothstep(0., .12, a);
  }
  return q;
}
void main(){
  float strand = position.z; vec3 dB = normalize(iA.xyz - iC.xyz + 1e-5), dC = normalize(iB.xyz - iD.xyz + 1e-5);
  bool far_ = position.x > .5; vec4 P = far_ ? iC : iB;
  float age = clamp((uT - P.w) / uLife, 0., 1.);
  if (uT - iC.w > uLife + .3 || (uWeapon > .5 && strand > uLines - .5)) { gl_Position = GONE; return; }
  vec3 b = curl(iB, dB, strand), c = curl(iC, dC, strand);
  vec3 a = curl(iA, dB, strand), d = curl(iD, dC, strand);
  vec3 p = far_ ? c : b, tn = normalize((far_ ? b - d : a - c) + 1e-5);
  vec3 V = cameraPosition - p; float dist = length(V);
  vec3 side = cross(tn, V / dist); float sl = length(side); side = sl > .02 ? side / sl : anyPerp(tn);
  vUv = vec2(position.y, age); vStrand = strand; vWide = smoothstep(.1, .2, uWidth) * (1. - uSmoke); vAlong = dot(P.xyz, uAxis); // metres along the throw: dashes and smoke stay put in the world
  if (uWeapon > .5) { // thrown weapons: 1 to 3 flat lines side by side, width and gap from the look
    float hw = max(uWidth * .5 * mix(mix(.85, 1.25, age), mix(.6, 2.4, age), uSmoke), .9 * dist / uPx);
    p += side * ((strand - (uLines - 1.) * .5) * max(uGap, 3. * dist / uPx) + position.y * hw);
    vAge = pow(1. - age, .7) * smoothstep(.8, mix(3., 6., vWide), dist) * mix(1., fogKeep(dist), .6) * smoothstep(0., .5, distance(p, uHead));
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); return;
  }
  float w = strand < .5 ? mix(.05, .13, age) : .016 + .012 * age;
  w = max(w, 1.0 * dist / uPx);
  p += side * position.y * w;
  vAge = pow(1. - age, strand < .5 ? 2.2 : 1.3) * smoothstep(1.2, 5., dist) * mix(1., fogKeep(dist), .6) * smoothstep(.0, .8, distance(p, uHead)) * (strand < .5 ? .9 : .6);
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
}`;
const TRAIL_FS = /* glsl */`
in vec2 vUv; in float vAge, vAlong, vWide; flat in float vStrand; out vec4 outC; uniform float uPower; uniform float uNight;
uniform float uWeapon, uDash, uSmoke; uniform vec3 uCol;
void main(){
  float x = 1. - vUv.x * vUv.x, core = x * x * x * x;
  if (uWeapon > .5) { // see-through paint, not light: reads on bright sky (darker rim) and on grass, dark colours stay dark
    if (uDash > 0. && fract(vAlong / 1.3) < uDash) discard;
    float k = smoothstep(0., .55, x) * vAge * mix(.75, 1., uPower);
    k *= mix(1., mix(.3, .8, smoothstep(.45, .85, abs(vUv.x))), vWide); // broad trails: two clear edges, thin middle, so the weapon stays the star
    if (uSmoke > .5) k *= clamp(1.15 + .45 * sin(vAlong * 2.3 + vUv.x * 4.) * sin(vAlong * .9 - vUv.x * 2.3 + vStrand), 0., 1.);
    vec3 col = uCol * mix(.5, 1.12, smoothstep(.25, .85, x)) * mix(1., .6, uNight * (1. - uSmoke)) + uSmoke * vec3(.09, .06, .17) * (1. - x * x);
    outC = vec4(col * k, k); return;
  }
  vec3 hot = vec3(1., .56, .17), cool = mix(vec3(1., .42, .2), vec3(.25, .6, 1.), uNight * .8);
  vec3 c = vStrand < .5 ? mix(mix(vec3(.62, .13, .03), vec3(.1, .16, .5), uNight * .8), mix(hot * 1.6, cool, smoothstep(0., .4, vUv.y)), core) : mix(mix(vec3(1., .40, .07), vec3(.3, .75, 1.), uNight), cool, vUv.y * .7) * mix(1.1, 1.6, uNight);
  float a = (x * .35 + core) * vAge;
  a = vStrand < .5 ? min(1., (x * .8 + core * .4)) * vAge : a;
  outC = vec4(c * a * mix(.6, 1.15, uPower), a * (vStrand < .5 ? .95 : mix(.9, .55, uNight)));
}`;

const AMB_VS = /* glsl */`
in vec4 iPos, iRnd; // pollen, leaf: xyz 0..1. firefly: world xyz. w = kind
out vec2 vUv; out vec4 vCol; flat out float vKind;
uniform vec3 uDrift; uniform float uGust, uFlying, uStreak;
${COMMON}
void main(){
  float kind = iPos.w; vec2 c = position.xy; vec3 p; float a = 1.; vec4 mv; vUv = c; vKind = kind; vec3 col;
  if (uFlying > .5 && kind > .5) { gl_Position = GONE; return; } // no leaves or island fireflies in the open sky
  if (kind < 1.5) {
    float box = kind < .5 ? 28. : 44., h = box * .5;
    vec3 wob = vec3(sin(uT * (.5 + iRnd.x) + iRnd.y * 40.), sin(uT * (.4 + iRnd.z * .8) + iRnd.w * 40.), cos(uT * (.6 + iRnd.y * .5) + iRnd.x * 40.));
    vec3 w = iPos.xyz * box + uDrift + wob * (kind < .5 ? .35 : .9);
    w.y -= kind < .5 ? 0. : uT * .55;
    vec3 cen = cameraPosition + ahead() * h * .7, rel = mod(w - cen + h, box) - h; p = cen + rel;
    vec3 q = abs(rel) / h; a = 1. - smoothstep(.72, 1., max(q.x, max(q.y, q.z)));
  } else {
    float s = uT * (.25 + iRnd.x * .3); p = iPos.xyz + vec3(sin(s + iRnd.y * 40.) * 1.6 + sin(s * 2.7 + iRnd.z * 9.) * .5, sin(s * 1.6 + iRnd.w * 40.) * .55, cos(s * .9 + iRnd.z * 40.) * 1.6) + uWind * .06 * sin(s * .7);
  }
  mv = viewMatrix * vec4(p, 1.); float dist = -mv.z; if (dist < .3 || a <= 0.) { gl_Position = GONE; return; }
  vec3 V = (cameraPosition - p) / dist; float toSun = max(dot(-V, uSunDir), 0.), fwd = pow(toSun, 6.);
  a *= smoothstep(.4, 2.2, dist);
  if (kind < .5 && uFlying > .5) { // speed motes, drawn out along the way we fly
    float s = max(.022, 1.2 * dist / uPx);
    vec3 m1 = mv.xyz + mat3(viewMatrix) * vec3(0., 0., uStreak);
    vec2 d = m1.xy / max(.3, -m1.z) - mv.xy / dist; float l = length(d); d = l > 1e-5 ? d / l : vec2(0., 1.);
    mv.xy += d * c.y * (s + min(l * dist, 1.5)) + vec2(-d.y, d.x) * c.x * s;
    a *= (1. - .4 * uNight) * (.22 + .38 * iRnd.x);
    col = uSunCol * (.12 + .5 * fwd) + uSkyHor * .5; vCol = vec4(col * a, a * .25);
  } else if (kind < .5) {
    float s0 = .016 + .026 * iRnd.x * iRnd.x, s = max(s0, 1.15 * dist / uPx); a *= min(1., 2.2 * s0 * s0 / (s * s));
    float day = 1. - .85 * uNight; a *= day * (.25 + .75 * smoothstep(-.2, .7, sin(uT * (1. + iRnd.z * 2.) + iRnd.w * 50.)));
    col = uSunCol * (.12 + 1.1 * fwd) + uSkyHor * .3; mv.xy += c * s; vCol = vec4(col * a, a * .15);
  } else if (kind < 1.5) {
    a *= step(iRnd.w, .45 + .55 * uGust) * (1. - .6 * uNight);
    float an = uT * (1.6 + iRnd.x * 2.4) + iRnd.y * 40.; vec3 ax = normalize(iRnd.xzw - .45);
    vec3 u = anyPerp(ax), w = cross(ax, u), r1 = u * cos(an) + w * sin(an), r2 = normalize(cross(r1, ax) + ax * .8);
    float s = .08 + .07 * iRnd.z; p += (r1 * c.x * .55 + r2 * c.y) * s; mv = viewMatrix * vec4(p, 1.);
    vec3 nn = normalize(cross(r1, r2)); float dl = dot(nn, uSunDir);
    vec3 tint = iRnd.y < .4 ? vec3(.42, .5, .1) : iRnd.y < .72 ? vec3(.85, .42, .08) : vec3(.95, .42, .5);
    col = tint * (mix(uSkyTop, uSkyHor, .5) * .6 + uSunCol * abs(dl) * (.3 + .5 * step(dot(nn, V) * dl, 0.)));
    vCol = vec4(col * a, a);
  } else {
    float on = smoothstep(.15, .85, max(uNight, uDusk * .75)); if (on <= 0.) { gl_Position = GONE; return; }
    float b = pow(max(0., sin(uT * (.7 + iRnd.x * .9) + iRnd.y * 60.)), 3.) * .95 + .05;
    float s0 = .085, s = max(s0, 1.7 * dist / uPx); a *= on * b * min(1., 3. * s0 * s0 / (s * s)) * mix(1., fogKeep(dist), .7);
    mv.xy += c * s; col = mix(vec3(.75, 1., .22), vec3(1., .72, .2), iRnd.z) * 3.4; vCol = vec4(col * a, 0.);
  }
  gl_Position = projectionMatrix * mv;
}`;
const AMB_FS = /* glsl */`
in vec2 vUv; in vec4 vCol; flat in float vKind; out vec4 outC;
void main(){
  float a;
  if (vKind > .5 && vKind < 1.5) { float y = vUv.y * .5 + .5, w = 1.5 * y * (1. - y) * 2.; float e = w - abs(vUv.x); if (e <= 0.) discard; a = smoothstep(0., .12, e) ; outC = vCol * a * vec4(vec3(1. - .3 * smoothstep(.09, 0., abs(vUv.x))), 1.); return; }
  float g = max(0., 1. - dot(vUv, vUv)); g *= g; a = vKind > 1.5 ? g * .22 + pow(g, 6.) * 1.3 : g;
  outC = vCol * a;
}`;

export function createFx(ctx) {
  const U = ctx.U, scene = ctx.scene, bus = ctx.bus;
  const rng = mulberry32(((ctx.seed | 0) ^ 0x5F0F0) >>> 0);
  const uFly = { value: 0 }, uFlying = { value: 0 }, uStreak = { value: 0 };
  let pin = false, wasFly = false, wispAcc = 0; // pin: this particle belongs to the rider, not the world
  const uT = { value: 0 }, uPx = { value: 600 }, uDrift = { value: new THREE.Vector3() };
  const shared = { uT, uPx, uFogDen: U.uFogDen, uNight: U.uNight, uDusk: U.uDusk, uWind: U.uWind, uSunDir: U.uSunDir, uSunCol: U.uSunCol, uSkyTop: U.uSkyTop, uSkyHor: U.uSkyHor };
  const mat = (vs, fs, extra) => new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, vertexShader: vs.replace('TAU_', '6.28318'), fragmentShader: fs, uniforms: { ...shared, ...extra },
    transparent: true, depthWrite: false, depthTest: true, side: THREE.DoubleSide, toneMapped: false, fog: false, forceSinglePass: true,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  });
  const addMesh = (geo, m, order, name) => { const o = new THREE.Mesh(geo, m); o.frustumCulled = false; o.renderOrder = order; o.name = name; o.matrixAutoUpdate = false; o.castShadow = o.receiveShadow = false; scene.add(o); return o; };
  const quad = () => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; };

  // ---------- burst pool ----------
  const data = new Float32Array(POOL * STRIDE);
  for (let i = 0; i < POOL; i++) data[i * STRIDE + 3] = -1e6; // born long ago = dead
  const buf = new THREE.InstancedInterleavedBuffer(data, STRIDE, 1).setUsage(THREE.DynamicDrawUsage);
  const bGeo = quad();
  ['iPos', 'iVel', 'iCol', 'iPar', 'iPhy'].forEach((n, i) => bGeo.setAttribute(n, new THREE.InterleavedBufferAttribute(buf, 4, i * 4)));
  bGeo.setAttribute('iFly', new THREE.InterleavedBufferAttribute(buf, 1, 20));
  const bMat = mat(BURST_VS, BURST_FS, { uFly }), burst = addMesh(bGeo, bMat, 10, 'fx-burst');
  burst.visible = false;
  const rA = { start: 0, count: 0 }, rB = { start: 0, count: 0 };
  let T = 0, cap = TIERS[2].cap, K = 1, cur = 0, fresh = 0, pendStart = 0, pendN = 0, deadAt = 0, delay = 0;

  function emit(x, y, z, vx, vy, vz, life, c, gain, add, s0, s1, kind, drag, grav, wind, extra) {
    const o = cur * STRIDE, b = T + delay;
    data[o] = x; data[o + 1] = y; data[o + 2] = z; data[o + 3] = b;
    data[o + 4] = vx; data[o + 5] = vy; data[o + 6] = vz; data[o + 7] = life;
    data[o + 8] = c[0] * gain; data[o + 9] = c[1] * gain; data[o + 10] = c[2] * gain; data[o + 11] = add;
    data[o + 12] = s0; data[o + 13] = s1; data[o + 14] = kind; data[o + 15] = rng();
    data[o + 16] = drag; data[o + 17] = grav; data[o + 18] = wind; data[o + 19] = extra;
    data[o + 20] = ctx.mode === 'fly' && !pin ? uFly.value + delay * (ctx.fly?.speed || 0) : -1;
    cur = (cur + 1) % cap; fresh++;
    if (b + life > deadAt) deadAt = b + life;
  }
  function flush() { // upload only the slots written since the last real upload
    if (!fresh) return;
    const waiting = buf.updateRanges.length > 0;
    if (!waiting) { pendN = 0; pendStart = ((cur - fresh) % cap + cap) % cap; }
    pendN = Math.min(cap, pendN + fresh); fresh = 0;
    buf.updateRanges.length = 0;
    if (pendN >= cap) { rA.start = 0; rA.count = cap * STRIDE; buf.updateRanges.push(rA); } else {
      const first = Math.min(pendN, cap - pendStart);
      rA.start = pendStart * STRIDE; rA.count = first * STRIDE; buf.updateRanges.push(rA);
      if (pendN > first) { rB.start = 0; rB.count = (pendN - first) * STRIDE; buf.updateRanges.push(rB); }
    }
    buf.needsUpdate = true;
  }
  const nK = (n) => Math.max(1, Math.round(n * K));
  const rs = () => rng() * 2 - 1;
  // disc basis around a normal, kept in plain numbers
  let nx = 0, ny = 0, nz = 1, ux = 1, uy = 0, uz = 0, wx = 0, wy = 1, wz = 0;
  function basis(x, y, z) {
    const l = Math.hypot(x, y, z) || 1; nx = x / l; ny = y / l; nz = z / l;
    if (Math.abs(ny) < 0.95) { const q = Math.hypot(nz, nx); ux = nz / q; uy = 0; uz = -nx / q; } else { ux = 1; uy = 0; uz = 0; const d = nx; ux -= d * nx; uy -= d * ny; uz -= d * nz; const q = Math.hypot(ux, uy, uz); ux /= q; uy /= q; uz /= q; }
    wx = ny * uz - nz * uy; wy = nz * ux - nx * uz; wz = nx * uy - ny * ux;
  }
  // Surface of the water over this place, null on dry ground: the lake of Sky Meadows, the rivers of the new lands.
  const waterTop = (x, z) => (BIG ? waterAt(x, z) : Math.hypot(x - LAKE.x, z - LAKE.z) < LAKE.r ? LAKE.y : null);
  function faceStation(p) { const s = ISLANDS[ctx.station | 0].station; basis(s.x - p.x, 0, s.z - p.z); }

  const WHITE = [1, 1, 1], WARM = [1, 0.8, 0.5], GOLD = [1, 0.6, 0.16], CYAN = [0.3, 0.8, 1], ROSE = [1, 0.32, 0.5], LILAC = [0.66, 0.45, 1],
    DUST = [0.62, 0.5, 0.34], ROCK = [0.5, 0.47, 0.46], CLOUD = [0.95, 0.95, 1], WATER = [0.7, 0.88, 1], GRASS = [0.35, 0.5, 0.12], CREAM = [1, 0.85, 0.68];
  const AMBER = [1, 0.36, 0.05], BLOOMC = [[1, 0.36, 0.05], [1, 0.52, 0.09], [1, 0.74, 0.28]];
  const PETALS = [ROSE, LILAC, CREAM, CYAN], RIDE = [GOLD, CYAN, ROSE, LILAC];

  function hit(pos, score = 5, bull = score >= 10) {
    faceStation(pos);
    const s = clamp(score, 1, 10) / 10, c = BANDS[clamp(((score - 1) / 2) | 0, 0, 4)], calm = ctx.reduced ? 0.5 : 1;
    const x = pos.x + nx * 0.18, y = pos.y + ny * 0.18, z = pos.z + nz * 0.18;
    emit(x, y, z, 0, 0, 0, 0.42 + 0.3 * s, c, (bull ? 1.3 : 1.8 + 2 * s) * calm, 1, 1.2 + 2.6 * s, 0.5, STAR, 0, 0, 0, 0);
    emit(x, y, z, 0, 0, 0, 0.3, WARM, (bull ? 1 : 2) * calm, 1, 0.5, 1.6 + 1.4 * s, GLOW, 0, 0, 0, 0);
    const rings = bull ? 0 : score >= 7 ? 2 : 1; // the flower brings its own
    for (let i = 0; i < rings; i++) { delay = i * 0.09; emit(x, y, z, nx + rs() * 0.12 * i, ny + rs() * 0.12 * i, nz, 0.75 + 0.18 * i, i === 1 ? WARM : c, (1.7 - 0.5 * i) * calm, 1, 0.3, (1.5 + 2.2 * s) * (1 + 0.45 * i), RING, 0, 0, 0, 0.05); }
    delay = 0;
    for (let i = nK(18 + 46 * s); i--;) { // hot streaks thrown back towards the archer and out along the disc
      const a = rng() * TAU, sp = (4 + 12 * rng()) * (0.6 + s), f = 2 + rng() * 7, ca = Math.cos(a) * sp, sa = Math.sin(a) * sp;
      emit(x, y, z, ux * ca + wx * sa + nx * f, uy * ca + wy * sa + ny * f, uz * ca + wz * sa + nz * f, 0.5 + rng() * 0.7, rng() < 0.35 ? WARM : c, 2.2 + 2.5 * rng(), 1, 0.022 + 0.02 * rng(), 0.006, SPARK, 2.6, 6, 0.25, 0.05);
    }
    for (let i = nK(12 + 26 * s); i--;) { // slow embers that the wind takes
      const a = rng() * TAU, sp = 1 + 5 * rng(), ca = Math.cos(a) * sp, sa = Math.sin(a) * sp, f = rng() * 2.5;
      emit(x, y, z, ux * ca + wx * sa + nx * f, uy * ca + wy * sa + 0.6, uz * ca + wz * sa + nz * f, 1.2 + 1.8 * rng(), rng() < 0.3 ? WARM : c, 1.8, 1, 0.05 + 0.05 * rng(), 0.015, GLOW, 2.4, -0.25, 0.8, 0);
    }
    for (let i = nK(4); i--;) emit(x, y, z, rs() * 1.6 + nx, 0.3 + rng(), rs() * 1.6 + nz, 0.9 + 0.5 * rng(), CREAM, 0.7, 0, 0.25, 0.8 + 0.5 * rng(), PUFF, 2.2, -0.2, 0.6, 0.35);
    if (bull) flower(x, y, z);
  }
  function flower(x, y, z) { // gold bloom: strong drag parks each petal on a rose curve, then the wind lifts the whole flower off
    for (let l = 0; l < 3; l++) { const m = [9, 8, 6][l], turn = l * 0.36 + rng() * 0.1; // the flower itself
      for (let i = 0; i < m; i++) { const a = turn + i / m * TAU, ca = Math.cos(a), sa = Math.sin(a); delay = (2 - l) * 0.05; emit(x + nx * 0.06 * l, y + ny * 0.06 * l, z + nz * 0.06 * l, ux * ca + wx * sa, uy * ca + wy * sa, uz * ca + wz * sa, 2.3 - 0.25 * l + 0.3 * rng(), BLOOMC[l], 1.0, 0.38, [1.15, 0.85, 0.52][l], [1.35, 0.98, 0.58][l], BLOOM, nx, ny, nz, [1.32, 1.0, 0.62][l]); } } delay = 0;
    const n = nK(110), D = 5.5;
    for (let i = 0; i < n; i++) {
      const lay = i % 3, R = [3.3, 2.3, 1.25][lay], a = rng() * TAU, lobes = [2.5, 2.5, 4][lay], off = lay === 1 ? Math.PI / 5 : 0;
      const env = 0.3 + 0.7 * Math.pow(Math.abs(Math.cos((a + off) * lobes)), 0.7), r = R * env * Math.sqrt(0.12 + 0.88 * rng()), ca = Math.cos(a) * r * D, sa = Math.sin(a) * r * D;
      const f = (1.1 - 0.4 * r) * D * 0.6 + rs() * 0.5;
      emit(x, y, z, ux * ca + wx * sa + nx * f, uy * ca + wy * sa + ny * f, uz * ca + wz * sa + nz * f, 2.0 + 2.0 * rng(), lay === 2 ? CREAM : lay ? AMBER : GOLD, 0.62, 0.12, 0.13 + 0.05 * rng(), 0.15, PETAL, D, 1.4, 0.75, 0.5 + 0.6 * rng());
    }
    for (let i = nK(60); i--;) { // light dust tracing the petal outline
      const a = rng() * TAU, r = 3.5 * (0.3 + 0.7 * Math.pow(Math.abs(Math.cos(a * 2.5)), 0.7)) * D, ca = Math.cos(a) * r, sa = Math.sin(a) * r;
      emit(x, y, z, ux * ca + wx * sa, uy * ca + wy * sa, uz * ca + wz * sa, 1.2 + 1.6 * rng(), GOLD, 2.4, 1, 0.06, 0.03, GLOW, D, -0.3, 0.8, 0);
    }
    for (let i = 0; i < 2; i++) { delay = 0.1 + 0.16 * i; emit(x, y, z, nx, ny, nz, 1.2, GOLD, 1.1, 1, 0.5, 4.6 + 2.4 * i, RING, 0, 0, 0, 0.035); } delay = 0;
  }
  const MOON = [0.55, 0.9, 1], PEARL = [0.95, 1, 1], AQUA = [0.12, 0.72, 0.9], SPIRIT = [MOON, PEARL, AQUA, LILAC];
  function petals(pos, n = 12) { // the arrow touches a dinosaur: one small spark, ghost() brings the show
    emit(pos.x, pos.y, pos.z, 0, 0, 0, 0.35, WARM, 1.3, 1, 0.3, 0.9, GLOW, 0, 0, 0, 0);
    for (let i = nK(n); i--;) { const a = rng() * TAU, h = rs(), q = Math.sqrt(1 - h * h), sp = 2 + 5 * rng(); emit(pos.x, pos.y, pos.z, Math.cos(a) * q * sp, h * sp + 1, Math.sin(a) * q * sp, 0.4 + 0.5 * rng(), rng() < 0.5 ? WARM : ROSE, 2.2, 1, 0.025, 0.008, SPARK, 2.6, 2, 0.3, 0.04); }
  }
  function ghostBurst(pos, r = 1, kind = '') { // the animal turns to light: soft flash, ring on the ground, petals and motes that climb a spiral
    const R = clamp(r, 0.5, 6), s = Math.sqrt(R), x = pos.x, y = pos.y, z = pos.z, calm = ctx.reduced ? 0.5 : 1, air = kind === 'flyer', g = air ? null : groundY(x, z);
    let base = g === null ? y - R : Math.max(g, waterTop(x, z) ?? g) + 0.12; if (y - base > R * 2.5) base = y - R;
    emit(x, y, z, 0, 0, 0, 0.5, MOON, 0.42 * calm, 1, 1.3 * s, 0.7 * s, GLOW, 0, 0, 0, 0);
    emit(x, y, z, 0, 0, 0, 0.34, PEARL, 1.1 * calm, 1, 1.9 * s, 0.5, STAR, 0, 0, 0, 0);
    emit(x, base, z, 0, 1, 0, 1.5, MOON, 1.3 * calm, 1, 0.4 * s, 3.4 * s, RING, 0, 0, 0, 0.09);
    delay = 0.16; emit(x, base + (y - base) * 0.6, z, 0, 1, 0, 1.7, AQUA, 1.1 * calm, 1, 0.3 * s, 2.5 * s, RING, 0, 0, 0, 0.06); delay = 0;
    const H = y - base + R * 0.4, up = 1.3 + 0.9 * s;
    for (let i = nK(26 + 22 * s); i--;) { const f = rng(); delay = 0.35 * f; // petals, two arms of the spiral
      emit(x, base + H * 0.9 * rng(), z, R * (0.25 + 0.5 * rng()), (i & 1) * Math.PI + f * 3 + rs() * 0.5, up * (0.6 + 0.9 * rng()), 2 + 1.8 * rng(), SPIRIT[(rng() * 4) | 0], 0.8, 0.12, (0.07 + 0.05 * rng()) * s, 0.13 * s, SWIRLP, R * (0.35 + 0.4 * rng()), 1.5 + 1.1 * rng(), 0.3, 0.55 + 0.6 * rng()); }
    for (let i = nK(44 + 40 * s); i--;) { const f = rng(); delay = 0.45 * f; // motes
      emit(x, base + H * rng(), z, R * (0.15 + 0.75 * rng()), (i & 1) * Math.PI + f * 3.4 + rs() * 0.8, up * (0.7 + 1.5 * rng()), 1.6 + 2 * rng(), SPIRIT[(rng() * 3) | 0], 2 * calm, 1, (0.035 + 0.045 * rng()) * s, 0.012, SWIRL, R * 0.5 * rng(), 1.8 + 1.6 * rng(), 0.3, 0); }
    delay = 0;
  }
  function hurt(pos, r = 1, level = 1) { // a big one takes a hit: spark ring and a small burst where it struck, bigger each time, far short of a ghost
    faceStation(pos);
    const g = 0.7 + 0.35 * clamp(level, 1, 4), off = clamp(r * 0.2, 0.2, 0.9), calm = ctx.reduced ? 0.5 : 1;
    const x = pos.x + nx * off, y = pos.y + ny * off, z = pos.z + nz * off; // pulled towards the archer so the hide does not swallow it
    emit(x, y, z, 0, 0, 0, 0.26, GOLD, 0.8 * calm, 1, 0.4 * g, 1.1 * g, GLOW, 0, 0, 0, 0);
    emit(x, y, z, 0, 0, 0, 0.32, GOLD, 1.1 * calm, 1, 1.4 * g, 0.3, STAR, 0, 0, 0, 0);
    for (let i = 0; i < (level > 1 ? 2 : 1); i++) { delay = 0.1 * i; emit(x, y, z, nx, ny, nz, 0.55, i ? CREAM : GOLD, 2 * calm, 1, 0.3, (1.8 - 0.3 * i) * g * (1 + 0.5 * i), RING, 0, 0, 0, 0.07); } delay = 0;
    const n = nK(14 + 14 * level);
    for (let i = 0; i < n; i++) { const a = (i + rng() * 0.6) / n * TAU, sp = (6 + 3 * rng()) * g, ca = Math.cos(a) * sp, sa = Math.sin(a) * sp; // even round the disc, so it reads as a ring
      emit(x, y, z, ux * ca + wx * sa + nx * 1.5, uy * ca + wy * sa + ny * 1.5, uz * ca + wz * sa + nz * 1.5, 0.35 + 0.35 * rng(), rng() < 0.5 ? GOLD : CREAM, 2.4, 1, 0.03 * g, 0.006, SPARK, 3, 3, 0.2, 0.05); }
    for (let i = nK(5 * level); i--;) emit(x, y, z, rs() * 2.5 + nx, rs() * 2 + 0.8, rs() * 2.5 + nz, 0.7 + 0.6 * rng(), rng() < 0.6 ? GOLD : WARM, 1.8 * calm, 1, 0.05 + 0.04 * rng(), 0.012, GLOW, 2.2, -0.2, 0.6, 0);
  }
  function wisp(p, r) { // a live ghost leaves a slow thread of light now and then
    const a = rng() * TAU, d = r * (0.3 + 0.8 * rng()); emit(p.x, p.y + rs() * r * 0.5, p.z, d, a, 0.25 + 0.4 * rng(), 2.2 + 1.6 * rng(), rng() < 0.5 ? MOON : AQUA, 1.2, 1, 0.03 + 0.018 * r, 0.01, SWIRL, 0.2 * r, 0.5 * (rng() < 0.5 ? -1 : 1), 0.4, 0);
  }
  function beaconRise(pos) { // the ground opens: dust and grit, then light climbs with the stone ring
    const x = pos.x, z = pos.z, g = groundY(x, z), y = (g === null ? pos.y : Math.min(g, pos.y)) + 0.15, calm = ctx.reduced ? 0.5 : 1; // admin default: pos may be the ring centre or its foot
    emit(x, y + 1, z, 0, 0, 0, 1.1, GOLD, 1.1 * calm, 1, 2, 6, GLOW, 0, 0, 0, 0);
    for (let i = 0; i < 5; i++) { delay = 0.2 * i; emit(x, y + i * 2.6, z, 0, 1, 0, 1.7, i & 1 ? CYAN : GOLD, (2 - 0.2 * i) * calm, 1, 1, 6.5 - 0.7 * i, RING, 0, 0, 0, 0.07); }
    for (let i = nK(30); i--;) { const a = rng() * TAU, sp = 2 + 5 * rng(), ca = Math.cos(a), sa = Math.sin(a); delay = 0.5 * rng(); emit(x + ca * 2.2, y + 0.8, z + sa * 2.2, ca * sp, 0.6 + 2 * rng(), sa * sp, 1.4 + 1.2 * rng(), rng() < 0.5 ? ROCK : DUST, 0.9, 0, 0.5, 1.6 + 1.2 * rng(), PUFF, 2.6, -0.2, 0.5, 0.5); }
    for (let i = nK(26); i--;) { const a = rng() * TAU, sp = 1 + 3 * rng(); emit(x + Math.cos(a) * 2.4, y, z + Math.sin(a) * 2.4, Math.cos(a) * sp, 4 + 6 * rng(), Math.sin(a) * sp, 1 + 0.7 * rng(), rng() < 0.6 ? ROCK : GRASS, 1, 0, 0.05 + 0.07 * rng(), 0.04, PETAL, 0.5, 9.8, 0.1, 0); }
    for (let i = nK(210); i--;) { const f = rng(); delay = 1.1 * f; const c = i % 3 ? GOLD : i % 2 ? CYAN : CREAM; // the column: a double helix of light, 15 m tall
      if (i % 5) emit(x, y, z, 1.6 + 1.6 * rng(), (i & 1) * Math.PI + f * 5 + rs() * 0.35, 6 + 6 * rng(), 1.8 + 1.4 * rng(), c, 2.6 * calm, 0.55, 0.15 + 0.12 * rng(), 0.05, SWIRL, 0.8 * rng(), 2.2 + 0.8 * rng(), 0.1, 0);
      else emit(x, y, z, 1.8 + 1.4 * rng(), (i & 1) * Math.PI + f * 5, 4 + 5 * rng(), 2.4 + 1.6 * rng(), c, 0.8, 0.12, 0.16, 0.22, SWIRLP, 1.2, 1.8, 0.2, 0.8); }
    delay = 0;
  }
  const wet = (p) => { const g = groundY(p.x, p.z), w = waterTop(p.x, p.z); return w !== null && g !== null && g < w - 0.05; };
  function stomp(pos, big) {
    if (wet(pos)) { const w = waterTop(pos.x, pos.z); tmp.set(pos.x, w, pos.z); splash(tmp, true); emit(pos.x, w + 0.06, pos.z, 0, 1, 0, 1.6, WATER, 0.6, 0.6, 0.4, big ? 5.5 : 2.2, RING, 0, 0, 0, 0.08); return; }
    const b = big ? 1 : 0.4, g = groundY(pos.x, pos.z), y = (g === null ? pos.y : g) + 0.1 + 0.4 * b; // a low ring of dust that rolls outward
    for (let i = nK(big ? 26 : 12); i--;) { const a = rng() * TAU, sp = (5 + 4 * rng()) * b, ca = Math.cos(a), sa = Math.sin(a); emit(pos.x + ca * b, y, pos.z + sa * b, ca * sp, 0.3 + 0.7 * rng(), sa * sp, 1 + 0.9 * rng(), DUST, 0.9, 0, 0.35 * b, (1.1 + 0.8 * rng()) * b, PUFF, 2.8, -0.16, 0.4, 0.38); }
    for (let i = nK(big ? 14 : 6); i--;) { const a = rng() * TAU, sp = (1 + 3 * rng()) * b; emit(pos.x, y, pos.z, Math.cos(a) * sp, 2 + 3 * rng(), Math.sin(a) * sp, 0.6 + 0.5 * rng(), rng() < 0.6 ? GRASS : DUST, 1, 0, 0.03 + 0.04 * rng(), 0.02, PETAL, 0.8, 9.8, 0.1, 0); }
  }
  function dig(pos) {
    const g = groundY(pos.x, pos.z), y = (g === null ? pos.y : g) + 0.06;
    for (let i = nK(4); i--;) emit(pos.x + rs() * 0.15, y, pos.z + rs() * 0.15, rs() * 0.7, 0.5 + 0.6 * rng(), rs() * 0.7, 0.6 + 0.5 * rng(), DUST, 0.85, 0, 0.08, 0.35 + 0.2 * rng(), PUFF, 2.6, -0.1, 0.4, 0.45);
    for (let i = nK(8); i--;) emit(pos.x, y, pos.z, rs() * 1.5, 1.6 + 1.8 * rng(), rs() * 1.5, 0.5 + 0.3 * rng(), rng() < 0.7 ? DUST : GRASS, 0.8, 0, 0.018 + 0.018 * rng(), 0.012, PETAL, 0.6, 9.8, 0.1, 0);
  }
  function dust(pos, big = 1, rock = false) {
    const x = pos.x, y = pos.y + 0.12, z = pos.z, c = rock ? ROCK : DUST;
    for (let i = nK(8 * big); i--;) { const a = rng() * TAU, sp = 0.8 + 2.4 * rng(); emit(x, y, z, Math.cos(a) * sp, 0.4 + 1.6 * rng(), Math.sin(a) * sp, 0.9 + 0.9 * rng(), c, 0.9, 0, 0.12 * big, (0.4 + 0.5 * rng()) * big, PUFF, 3, -0.15, 0.6, 0.55); }
    for (let i = nK(12 * big); i--;) { const a = rng() * TAU, sp = 1 + 3 * rng(); emit(x, y, z, Math.cos(a) * sp, 2 + 3.5 * rng(), Math.sin(a) * sp, 0.6 + 0.6 * rng(), rock ? ROCK : rng() < 0.6 ? GRASS : DUST, 1, 0, 0.025 + 0.03 * rng(), 0.02, PETAL, 0.8, 9.8, 0.15, 0); }
  }
  function splash(pos, big = false) {
    const b = big ? 2 : 1, x = pos.x, z = pos.z, y = Math.max(pos.y, waterTop(x, z) ?? pos.y) + 0.05; // a wader's foot or snout is below the surface
    emit(x, y, z, 0, 1, 0, 0.9 * b, WATER, 0.7, 0.6, 0.15, 1.6 * b, RING, 0, 0, 0, 0.1);
    for (let i = nK(26 * b); i--;) { const a = rng() * TAU, sp = (0.5 + 1.8 * rng()) * b; emit(x, y, z, Math.cos(a) * sp, (2.4 + 3.6 * rng()) * Math.sqrt(b), Math.sin(a) * sp, 0.55 + 0.5 * rng() * b, WATER, 1.1, 0.45, 0.022 + 0.02 * rng(), 0.012, SPARK, 0.5, 9.8, 0.2, 0.035); }
    for (let i = nK(7 * b); i--;) emit(x, y, z, rs() * b, 1 + 1.6 * rng() * b, rs() * b, 0.6 + 0.5 * rng(), CLOUD, 0.8, 0, 0.15, 0.6 * b, PUFF, 2.4, 2, 0.5, 0.3);
  }
  function lavaFlare(pos, big = 1) { // an arrow into the melt: a flash, a spray of hot drops and a puff of smoke
    const x = pos.x, y = pos.y + 0.1, z = pos.z, calm = ctx.reduced ? 0.5 : 1;
    emit(x, y + 0.2, z, 0, 0, 0, 0.55, AMBER, 1.5 * calm, 1, 1.8 * big, 0.5, GLOW, 0, 0, 0, 0);
    emit(x, y, z, 0, 1, 0, 0.9, GOLD, 1.2 * calm, 1, 0.3, 2.4 * big, RING, 0, 0, 0, 0.1);
    for (let i = nK(34 * big); i--;) { const a = rng() * TAU, sp = 0.6 + 2.6 * rng(); emit(x, y, z, Math.cos(a) * sp, 2.5 + 5 * rng(), Math.sin(a) * sp, 0.6 + 0.8 * rng(), rng() < 0.6 ? AMBER : GOLD, 2.4, 1, 0.04 + 0.04 * rng(), 0.01, SPARK, 0.5, 8, 0.2, 0.05); }
    for (let i = nK(7 * big); i--;) emit(x, y + 0.2, z, rs() * 0.8, 1 + 1.4 * rng(), rs() * 0.8, 1.2 + 0.9 * rng(), ROCK, 0.7, 0, 0.2, (0.8 + 0.6 * rng()) * big, PUFF, 2, -0.5, 0.5, 0.3);
  }
  function iceChip(pos, big = 1) { // white chips that skate off, a little frost
    const x = pos.x, y = pos.y + 0.08, z = pos.z;
    emit(x, y, z, 0, 0, 0, 0.3, CLOUD, 1.2, 1, 0.8 * big, 0.2, STAR, 0, 0, 0, 0);
    for (let i = nK(22 * big); i--;) { const a = rng() * TAU, sp = 1 + 3.5 * rng(); emit(x, y, z, Math.cos(a) * sp, 1.5 + 3 * rng(), Math.sin(a) * sp, 0.5 + 0.6 * rng(), WATER, 1.3, 0.4, 0.03 + 0.04 * rng(), 0.02, PETAL, 0.8, 9.8, 0.15, 0); }
    for (let i = nK(6 * big); i--;) { const a = rng() * TAU, sp = 0.6 + 1.4 * rng(); emit(x, y, z, Math.cos(a) * sp, 0.3 + 0.7 * rng(), Math.sin(a) * sp, 0.7 + 0.6 * rng(), CLOUD, 0.9, 0, 0.1, (0.35 + 0.3 * rng()) * big, PUFF, 3, -0.1, 0.6, 0.5); }
  }
  function cloudPuff(pos) {
    if (ctx.mode === 'fly' || ctx.mode === 'hatch') { // hatch: the flyer's birth is the show // an arrow that flew past: a small puff where it went, not a billow from the sea
      for (let i = nK(10); i--;) emit(pos.x, pos.y, pos.z, rs() * 2.5, rs() * 1.5 + 0.5, rs() * 2.5, 0.9 + 0.8 * rng(), CLOUD, 1, 0, 0.2, 1 + rng(), PUFF, 2.4, -0.1, 0.4, 0.4);
      return;
    }
    const x = pos.x, y = Math.max(pos.y, CLOUD_Y) + 21, z = pos.z; // cloud tops billow well above the mean height
    for (let i = nK(26); i--;) { const a = rng() * TAU, sp = 3 + 9 * rng(), up = 6 + 15 * rng() * rng(); emit(x, y, z, Math.cos(a) * sp, up, Math.sin(a) * sp, 2 + 2.2 * rng(), CLOUD, 1.05, 0, 1, 3.5 + 4.5 * rng(), PUFF, 1.7, 1.2, 0.5, 0); }
    emit(x, y + 1.5, z, 0, 1, 0, 1.8, CLOUD, 0.7, 0.8, 1.5, 15, RING, 0, 0, 0, 0.16);
    for (let i = nK(24); i--;) emit(x, y, z, rs() * 6, 6 + 9 * rng(), rs() * 6, 1.2 + 1.4 * rng(), WARM, 1.8, 1, 0.09, 0.03, GLOW, 1.3, 2, 0.6, 0);
  }
  // hatch mode: the shell gives way, a small sparkle in the egg kind's glow (linear rgb, as rules.js ART)
  const HATCH_GLOW = { longneck: [0.12, 1.05, 0.95], runner: [1.3, 0.62, 0.14], flyer: [1, 0.28, 1.1], horn: [0.85, 1.1, 0.16], plate: [1, 0.52, 0.05], rex: [1.5, 0.42, 0.08], raptor: [1.5, 0.5, 0.08], spino: [0.04, 0.36, 1.35] };
  function hatchSparkle(pos, kind) {
    const c = HATCH_GLOW[kind] || GOLD, x = pos.x, y = pos.y + 0.35, z = pos.z, calm = ctx.reduced ? 0.5 : 1;
    emit(x, y, z, 0, 0, 0, 0.4, c, 1.3 * calm, 1, 0.7, 0.15, STAR, 0, 0, 0, 0);
    emit(x, pos.y + 0.05, z, 0, 1, 0, 0.8, c, 1.4 * calm, 1, 0.15, 1.1, RING, 0, 0, 0, 0.08);
    for (let i = nK(22 * calm); i--;) { const a = rng() * TAU, sp = 0.5 + 1.6 * rng(); emit(x, y, z, Math.cos(a) * sp, 0.6 + 2.2 * rng(), Math.sin(a) * sp, 0.6 + 0.7 * rng(), i & 3 ? c : CREAM, 2.2, 1, 0.025 + 0.02 * rng(), 0.006, i % 5 ? GLOW : STAR, 1.8, 1.6, 0.2, 0); }
  }
  const tmp = new THREE.Vector3(), camV = new THREE.Vector3(), camP = new THREE.Vector3(), fwd = new THREE.Vector3(), headV = new THREE.Vector3();
  function release(power) {
    const a = ctx.api.archer; ctx.camera.getWorldDirection(fwd);
    if (a?.muzzle) { const r = a.muzzle(tmp); if (r && r !== tmp) tmp.copy(r); } else tmp.copy(ctx.camera.position).addScaledVector(fwd, 4); // admin default
    basis(fwd.x, fwd.y, fwd.z); const x = tmp.x, y = tmp.y, z = tmp.z, p = 0.4 + 0.6 * power;
    if (ctx.api.armory?.i > 0) { // thrown weapon: only a light puff of dust
      for (let i = nK(5 * p); i--;) emit(x, y, z, nx * 1.4 + rs() * 0.7, 0.2 + rs() * 0.4, nz * 1.4 + rs() * 0.7, 0.45 + 0.4 * rng(), DUST, 0.8, 0, 0.07, 0.35, PUFF, 3, -0.2, 0.8, 0.3);
      return;
    }
    emit(x + nx * 0.5, y + ny * 0.5, z + nz * 0.5, nx, ny, nz, 0.4, WARM, 1.5 * p, 1, 0.08, 0.5 + 0.7 * p, RING, 0, 0, 0, 0.12);
    for (let i = nK(16 * p); i--;) { const an = rng() * TAU, sp = 0.4 + 1.6 * rng(), f = 3 + 9 * rng(), ca = Math.cos(an) * sp, sa = Math.sin(an) * sp; emit(x, y, z, ux * ca + wx * sa + nx * f, uy * ca + wy * sa + ny * f, uz * ca + wz * sa + nz * f, 0.35 + 0.5 * rng(), rng() < 0.5 ? GOLD : CYAN, 2.2, 1, 0.015, 0.005, SPARK, 3.5, 0, 0.3, 0.045); }
    for (let i = nK(4); i--;) emit(x, y, z, nx * 1.6 + rs() * 0.5, 0.2 + rs() * 0.3, nz * 1.6 + rs() * 0.5, 0.5 + 0.4 * rng(), CREAM, 0.35, 0.3, 0.06, 0.32, PUFF, 3, -0.2, 0.8, 0);
  }
  function beaconBurst(pos) {
    faceStation(pos); const x = pos.x, y = pos.y, z = pos.z;
    emit(x, y, z, 0, 0, 0, 0.9, CREAM, ctx.reduced ? 1.5 : 4.5, 1, 7, 2, STAR, 0, 0, 0, 0);
    for (let i = 0; i < 4; i++) { delay = 0.12 * i; emit(x, y, z, nx, ny, nz, 1.4, i & 1 ? CYAN : GOLD, 2.4, 1, 1, 7 + 4 * i, RING, 0, 0, 0, 0.05); } delay = 0;
    for (let i = nK(170); i--;) { const a = rng() * TAU, r = 2.6 + rng() * 0.5, ca = Math.cos(a), sa = Math.sin(a), sp = 3 + 8 * rng(), sw = 7; // born on the ring, spun off along it
      const ox = ux * ca + wx * sa, oy = uy * ca + wy * sa, oz = uz * ca + wz * sa, tx = wx * ca - ux * sa, ty = wy * ca - uy * sa, tz = wz * ca - uz * sa;
      emit(x + ox * r, y + oy * r, z + oz * r, ox * sp + tx * sw, oy * sp + ty * sw, oz * sp + tz * sw, 1 + 1.6 * rng(), RIDE[i & 1], 2.6, 1, i % 3 ? 0.05 : 0.1, 0.02, i % 3 ? SPARK : GLOW, 1.7, -0.4, 0.4, 0.09); }
  }

  // ---------- arrow trail ----------
  const td = new Float32Array(TRAIL_N * 4); for (let i = 0; i < TRAIL_N; i++) td[i * 4 + 3] = -1e6;
  const tBuf = new THREE.InstancedInterleavedBuffer(td, 4, 1).setUsage(THREE.DynamicDrawUsage), tGeo = new THREE.InstancedBufferGeometry();
  { const v = [], ix = []; for (let s = 0; s < 3; s++) { const o = s * 4; v.push(0, -1, s, 0, 1, s, 1, -1, s, 1, 1, s); ix.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); } tGeo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); tGeo.setIndex(ix); }
  ['iA', 'iB', 'iC', 'iD'].forEach((n, i) => tGeo.setAttribute(n, new THREE.InterleavedBufferAttribute(tBuf, 4, i * 4)));
  const uHead = { value: new THREE.Vector3() }, uPower = { value: 1 };
  const look = { uWeapon: { value: 0 }, uCol: { value: new THREE.Color() }, uWidth: { value: 0.1 }, uLines: { value: 1 }, uGap: { value: 0 }, uDash: { value: 0 }, uSmoke: { value: 0 }, uAxis: { value: new THREE.Vector3(0, 0, -1) } };
  const dotC = [0, 0, 0], dotCol = new THREE.Color();
  let dotKind = null, dotAcc = 0; // loose bits of a thrown weapon's trail, null = none
  function setLook() { // read once per throw, so the flight and the ride keep it
    ctx.camera.getWorldDirection(look.uAxis.value).setY(0).normalize();
    const l = ctx.api.armory?.look, t = l?.trail; dotKind = null; dotAcc = 0; look.uWeapon.value = t ? 1 : 0;
    if (!t) return;
    look.uCol.value.set(t.color); look.uWidth.value = t.width; look.uLines.value = clamp(t.lines || 1, 1, 3); look.uGap.value = t.gap || 0; look.uDash.value = t.dash || 0;
    const c = look.uCol.value; look.uSmoke.value = c.r * 0.21 + c.g * 0.72 + c.b * 0.07 < 0.08 ? 1 : 0;
    if (!t.dots) return;
    dotCol.set(t.dots); dotC[0] = dotCol.r; dotC[1] = dotCol.g; dotC[2] = dotCol.b;
    const n = l.trailName || '';
    dotKind = look.uSmoke.value ? 'smoke' : /spark/.test(n) ? 'spark' : /grit/.test(n) ? 'grit' : /puff/.test(n) ? 'puff' : /mist/.test(n) ? 'mist' : 'mote';
  }
  function bits(x, y, z, vel) {
    const vx = vel.x * 0.04 + rs() * 0.8, vy = vel.y * 0.04 + rs() * 0.8, vz = vel.z * 0.04 + rs() * 0.8;
    if (dotKind === 'spark') emit(x, y, z, vx * 2, vy * 2 + 1, vz * 2, 0.35 + 0.35 * rng(), dotC, 2.4, 1, 0.022, 0.006, SPARK, 2, 7, 0.3, 0.035);
    else if (dotKind === 'grit') emit(x, y, z, vx, vy, vz, 0.6 + 0.6 * rng(), dotC, 0.9, 0, 0.04 + 0.04 * rng(), 0.025, PETAL, 0.8, 8, 0.2, 0);
    else if (dotKind === 'puff') emit(x, y, z, vx, vy, vz, 0.7 + 0.7 * rng(), dotC, 0.95, 0, 0.06, 0.16 + 0.14 * rng(), PUFF, 2.6, -0.15, 0.6, 0.6);
    else if (dotKind === 'smoke') emit(x, y, z, vx, vy, vz, 0.8 + 0.8 * rng(), dotC, 1, 0, 0.08, 0.3 + 0.2 * rng(), PUFF, 2.4, -0.5, 0.6, 0.5);
    else if (dotKind === 'mist') emit(x, y, z, vx * 1.4, vy * 1.4, vz * 1.4, 0.6 + 0.8 * rng(), dotC, 0.9, 0.15, 0.035, 0.018, GLOW, 2, 1.2, 0.8, 0);
    else emit(x, y, z, vx, vy, vz, 0.5 + 0.8 * rng(), dotC, 1, 0.1, 0.045 + 0.03 * rng(), 0.015, GLOW, 1.8, 1.5, 0.6, 0);
  }
  const tMat = mat(TRAIL_VS, TRAIL_FS, { uLife: { value: TRAIL_LIFE }, uHead, uPower, ...look }), trail = addMesh(tGeo, tMat, 11, 'fx-trail');
  tGeo.instanceCount = 0; trail.visible = false;
  let tN = 0, tEnd = -1, tDist = 0, tDirty = false; // tN = committed points after the lead + head pair
  const setP = (i, x, y, z, t) => { const o = i * 4; td[o] = x; td[o + 1] = y; td[o + 2] = z; td[o + 3] = t; };
  function trailMove(pos, vel) {
    const x = pos.x, y = pos.y, z = pos.z, v = Math.hypot(vel.x, vel.y, vel.z) || 1;
    if (tN === 0) { for (let i = 0; i < TRAIL_N; i++) setP(i, x, y, z, T); tN = 1; tDist = 0; }
    const d = Math.hypot(x - td[8], y - td[9], z - td[10]);
    if (d > 45) { tN = 0; return; } // teleported: start again next frame
    if (d > 0.7) {
      td.copyWithin(8, 4, (TRAIL_N - 1) * 4); if (tN < TRAIL_N - 3) tN++;
      const steps = Math.min(4, Math.max(1, Math.round(d * 0.7 * K)));
      if (look.uWeapon.value) { // calm: a few dots in the look's colour, never magic sparks
        if (dotKind) { dotAcc += d * K * (dotKind === 'mist' ? 1.6 : dotKind === 'spark' ? 0.35 : dotKind === 'puff' || dotKind === 'smoke' ? 0.55 : 0.8); for (let n = Math.min(4, dotAcc | 0); n-- > 0;) { const f = rng(); bits(td[8] + (x - td[8]) * f, td[9] + (y - td[9]) * f, td[10] + (z - td[10]) * f, vel); } dotAcc %= 1; }
      } else for (let i = 0; i < steps; i++) { const f = rng(); emit(td[8] + (x - td[8]) * f, td[9] + (y - td[9]) * f, td[10] + (z - td[10]) * f, vel.x * 0.05 + rs() * 0.7, vel.y * 0.05 + rs() * 0.7, vel.z * 0.05 + rs() * 0.7, 0.6 + 1.1 * rng(), rng() < 0.6 ? GOLD : CYAN, 2, 1, 0.03 + 0.03 * rng(), 0.01, GLOW, 1.5, 0.2, 0.7, 0); }
    }
    setP(1, x, y, z, T); setP(0, x + vel.x / v * 0.2, y + vel.y / v * 0.2, z + vel.z / v * 0.2, T);
    uHead.value.set(x, y, z); tEnd = T + TRAIL_LIFE; tDirty = true;
  }

  // ---------- ambient ----------
  const aGeo = quad();
  {
    const p = new Float32Array(AMB_MAX * 4), r = new Float32Array(AMB_MAX * 4), g = mulberry32(((ctx.seed | 0) ^ 0xF1EF) >>> 0);
    const fly = [0, 0, 0];
    const rivers = POOLS.filter((q) => q.kind === 'river');
    const placeBig = () => { // one big land: by the herds, before each archer spot, along the river banks, anywhere
      for (let k = 0; k < 40; k++) {
        const w = g(), a = g() * TAU; let cx, cz, rad;
        if (w < 0.35) { const h = HOMES[(g() * HOMES.length) | 0]; cx = h.px; cz = h.pz; rad = 26 * Math.sqrt(g()); }
        else if (w < 0.6) { const s = ISLANDS[(g() * ISLANDS.length) | 0].station; cx = s.x; cz = s.z - Math.cos(s.yaw) * 14; rad = 14 * Math.sqrt(g()); }
        else if (w < 0.85 && rivers.length) { const p = rivers[(g() * rivers.length) | 0]; if (p.pts) { const i = 1 + ((g() * (p.pts.length - 1)) | 0), u = p.pts[i - 1], v = p.pts[i], t = g(); cx = u[0] + (v[0] - u[0]) * t; cz = u[1] + (v[1] - u[1]) * t; rad = u[2] * (0.8 + g()); } else { cx = p.x; cz = p.z; rad = p.r * (0.75 + 0.55 * g()); } }
        else { const L = LANDS[(g() * LANDS.length) | 0]; cx = L.c[0]; cz = L.c[2]; rad = L.R * 0.8 * Math.sqrt(g()); }
        const x = cx + Math.cos(a) * rad, z = cz + Math.sin(a) * rad, y = groundY(x, z);
        if (y === null || poolAt(x, z)?.kind === 'lava') continue;
        fly[0] = x; fly[1] = Math.max(y, waterAt(x, z) ?? y) + 0.5 + 2.2 * g() * g(); fly[2] = z; return;
      }
    };
    const place = () => {
      if (BIG) return placeBig();
      for (let k = 0; k < 40; k++) {
        const w = g(), a = g() * TAU; let cx, cz, rad;
        if (w < 0.3) { cx = HERD_HOME.x; cz = HERD_HOME.z; rad = 26 * Math.sqrt(g()); } else if (w < 0.55) { cx = 0; cz = 16; rad = 14 * Math.sqrt(g()); } else if (w < 0.85) { cx = LAKE.x; cz = LAKE.z; rad = LAKE.r * (0.75 + 0.55 * g()); } else { cx = 6; cz = -238; rad = 16 * Math.sqrt(g()); }
        const x = cx + Math.cos(a) * rad, z = cz + Math.sin(a) * rad, y = groundY(x, z);
        if (y === null) continue;
        const ground = Math.hypot(x - LAKE.x, z - LAKE.z) < LAKE.r ? Math.max(y, LAKE.y) : y;
        fly[0] = x; fly[1] = ground + 0.5 + 2.2 * g() * g(); fly[2] = z; return;
      }
    };
    const pattern = [0, 2, 1, 0, 2, 1, 0, 2, 0, 1];
    for (let i = 0; i < AMB_MAX; i++) {
      const kind = pattern[i % 10], o = i * 4;
      if (kind === 2) { place(); p[o] = fly[0]; p[o + 1] = fly[1]; p[o + 2] = fly[2]; } else { p[o] = g(); p[o + 1] = g(); p[o + 2] = g(); }
      p[o + 3] = kind; for (let j = 0; j < 4; j++) r[o + j] = g();
    }
    aGeo.setAttribute('iPos', new THREE.InstancedBufferAttribute(p, 4)); aGeo.setAttribute('iRnd', new THREE.InstancedBufferAttribute(r, 4));
  }
  const ambient = addMesh(aGeo, mat(AMB_VS, AMB_FS, { uDrift, uGust: U.uGust, uFlying, uStreak }), 9, 'fx-ambient');

  // ---------- fly mode ----------
  function sparkle(x, y, z, r) { // gold glints: the Perfect release, and again where it lands
    const calm = ctx.reduced ? 0.5 : 1;
    emit(x, y, z, 0, 0, 0, 0.45, GOLD, 1.4 * calm, 1, 1.6 * r, 0.3, STAR, 0, 0, 0, 0);
    for (let i = nK(14 * calm); i--;) { const a = rng() * TAU, h = rs(), q = Math.sqrt(1 - h * h), sp = (1.5 + 2.5 * rng()) * r; emit(x, y, z, Math.cos(a) * q * sp, h * sp, Math.sin(a) * q * sp, 0.5 + 0.5 * rng(), rng() < 0.6 ? GOLD : CREAM, 2.4, 1, 0.05 * r, 0.01, i & 3 ? GLOW : STAR, 3, 0, 0, 0); }
  }
  function flyStep(dt) {
    const F = ctx.fly || {}, speed = F.speed > 0 ? F.speed : 0, dz = speed * dt;
    uFly.value += dz; uDrift.value.z = (uDrift.value.z + dz) % DRIFT_WRAP;
    uStreak.value = ctx.reduced ? 0 : speed * Math.min(1, ctx.timeScale ?? 1) * 0.055;
    if (tN > 0) { for (let i = tDirty ? 2 : 0; i < TRAIL_N; i++) td[i * 4 + 2] += dz; tBuf.needsUpdate = true; } // the trail stays in the air behind
    if (ctx.reduced || (F.bullet || 0) > 0.3) return;
    wispAcc += dz * 0.12 * K; // thin cloud wisps passing by, by distance
    while (wispAcc >= 1) {
      wispAcc -= 1; const c = ctx.camera.position, side = rng() < 0.5 ? -1 : 1;
      emit(c.x + side * (4 + 14 * rng()), c.y - 7 + 8 * rng(), c.z - 35 - 30 * rng(), 0, 0, 0, 4, CLOUD, 1, 0.15, 1.4, 3 + 2 * rng(), PUFF, 0, 0, 0, 0.28);
    }
  }
  function onPerfect(pos, r) { if (ctx.mode === 'fly' && ctx.fly?.grade === 'perfect') sparkle(pos.x, pos.y, pos.z, r); }

  // ---------- events ----------
  let riding = false, rideAcc = 0, ringAcc = 0, camInit = false, drawP = 0, moteAcc = 0, wispT = 0, wispI = 0;
  const offs = [], on = (n, f) => { const o = bus?.on?.(n, f); if (typeof o === 'function') offs.push(o); };
  on('draw', (e) => { drawP = e?.power || 0; });
  on('cancel', () => { drawP = 0; });
  on('release', (e) => { drawP = 0; tN = 0; uPower.value = e?.power ?? 1; setLook(); release(uPower.value); });
  on('arrowmove', (e) => { if (e?.pos && e.vel) trailMove(e.pos, e.vel); });
  on('hit', (e) => { if (e?.pos) hit(e.pos, e.score || 1, !!e.bull); });
  on('miss', (e) => { if (!e?.pos) return; const small = ctx.mode === 'hatch'; if (e.surface === 'water') splash(e.pos, !small); else if (e.surface === 'cloud') cloudPuff(e.pos); else if (e.surface === 'lava') lavaFlare(e.pos, small ? 0.6 : 1); else if (e.surface === 'ice') iceChip(e.pos, small ? 0.6 : 1); else dust(e.pos, small ? 0.45 : 1, e.surface === 'rock'); });
  on('hatchopen', (e) => { if (e?.pos) hatchSparkle(e.pos, e.kind); });
  on('dinotouch', (e) => { if (e?.pos) petals(e.pos); });
  on('flygrade', (e) => { const a = ctx.api.archer; if (e?.grade !== 'perfect' || !a?.muzzle) return; const r = a.muzzle(tmp) || tmp; pin = true; sparkle(r.x, r.y, r.z, 0.5); pin = false; });
  on('ghost', (e) => { if (e?.pos) onPerfect(e.pos, 1.6); });
  on('dinohurt', (e) => { if (e?.pos) onPerfect(e.pos, 1.3); });
  const SIZE = { longneck: 5, flyer: 2.2, horn: 2.6, plate: 3, rex: 4, spino: 4.5, raptor: 1.2 }; // when the event brings no radius
  on('ghost', (e) => { if (e?.pos) ghostBurst(e.pos, e.r > 0 ? e.r : SIZE[e.kind] || 0.9, e.kind); });
  on('dinohurt', (e) => { if (e?.pos) hurt(e.pos, e.r > 0 ? e.r : SIZE[e.kind] || 3, e.max - e.left > 0 ? e.max - e.left : 1); });
  on('beaconopen', (e) => { if (e?.pos) beaconRise(e.pos); });
  on('dinocall', (e) => { if (!e?.pos || (e.call !== 'stomp' && e.call !== 'dig')) return; const c = ctx.camera.position, d = Math.hypot(e.pos.x - c.x, e.pos.y - c.y, e.pos.z - c.z); if (e.call === 'stomp') { if (d < 140) stomp(e.pos, !!e.big || e.kind === 'longneck' || e.kind === 'rex'); } else if (d < 45) dig(e.pos); });
  on('splash', (e) => { if (e?.pos) splash(e.pos, !!e.big); });
  on('step', (e) => { // feet: only where it can be seen, and never on the lake (splash does that)
    if (!e?.pos || ctx.tier < 1) return; const p = e.pos, c = ctx.camera.position, d = Math.hypot(p.x - c.x, p.y - c.y, p.z - c.z);
    if (d > (e.big ? 90 : 32) || (BIG ? waterAt(p.x, p.z) !== null : islandAt(p.x, p.z)?.id === 1 && Math.hypot(p.x - LAKE.x, p.z - LAKE.z) < LAKE.r)) return;
    const n = e.big ? 5 : 1; for (let i = 0; i < n; i++) emit(p.x, p.y + 0.08, p.z, rs() * (e.big ? 1.6 : 0.5), 0.3 + 0.4 * rng(), rs() * (e.big ? 1.6 : 0.5), 0.7 + 0.5 * rng(), DUST, 0.8, 0, 0.08, e.big ? 1.1 : 0.32, PUFF, 2.5, -0.1, 0.5, 0);
  });
  on('roar', (e) => { if (!e?.pos) return; const p = e.pos, c = ctx.camera.position; for (let i = 0; i < 3; i++) { delay = 0.22 * i; emit(p.x, p.y, p.z, c.x - p.x, c.y - p.y, c.z - p.z, 1.5, i & 1 ? CYAN : CREAM, 0.7, 1, 0.6, 9 + 3 * i, RING, 0, 0, 0, 0.14); } delay = 0; });
  on('flap', (e) => { if (!e?.pos || ctx.tier < 2) return; const p = e.pos; for (let i = 0; i < 3; i++) emit(p.x + rs() * 4, p.y - 0.4, p.z + rs() * 1.5, rs(), -2.5 - rng(), rs(), 0.8 + 0.4 * rng(), CLOUD, 0.35, 0.4, 0.3, 1.5, PUFF, 1.8, 0, 0.6, 0); });
  on('beacon', (e) => { if (e?.pos) beaconBurst(e.pos); });
  on('ridestart', () => { riding = true; rideAcc = ringAcc = 0; });
  on('rideend', () => { riding = false; const s = ISLANDS[ctx.station | 0].station; tmp.set(s.x, s.y + 0.1, s.z); // light settles where the archer appears
    emit(s.x, s.y + 0.15, s.z, 0, 1, 0, 1.4, GOLD, 1.6, 1, 0.4, 3.6, RING, 0, 0, 0, 0.08);
    for (let i = nK(60); i--;) { const a = rng() * TAU, r = 0.5 + rng() * 0.6; emit(s.x + Math.cos(a) * r, s.y + rng() * 2, s.z + Math.sin(a) * r, -Math.sin(a) * 2.2, 0.8 + 1.8 * rng(), Math.cos(a) * 2.2, 1 + 1.4 * rng(), rng() < 0.5 ? GOLD : CYAN, 2, 1, 0.05, 0.015, GLOW, 1.4, -0.4, 0.3, 0); } });

  function ride(dt) { // a loose tube of light that the camera flies down
    const cam = ctx.camera; if (camV.lengthSq() > 9) fwd.copy(camV).normalize(); else cam.getWorldDirection(fwd);
    basis(fwd.x, fwd.y, fwd.z); const speed = clamp(camV.length(), 12, 70);
    rideAcc += dt * 330 * K;
    while (rideAcc >= 1) {
      rideAcc -= 1; const ahead = speed * (0.35 + 0.75 * rng()), a = rng() * TAU, r = 2.8 + 4.5 * rng() * rng(), ca = Math.cos(a), sa = Math.sin(a), c = RIDE[((a / TAU * 4 + T * 0.8) | 0) & 3], sw = 3.5;
      const px = camP.x + nx * ahead + (ux * ca + wx * sa) * r, py = camP.y + ny * ahead + (uy * ca + wy * sa) * r, pz = camP.z + nz * ahead + (uz * ca + wz * sa) * r;
      const vx = (wx * ca - ux * sa) * sw - nx * 9, vy = (wy * ca - uy * sa) * sw - ny * 9, vz = (wz * ca - uz * sa) * sw - nz * 9;
      if (rng() < 0.7) emit(px, py, pz, vx, vy, vz, 1.3, c, 2.2, 1, 0.036, 0.02, SPARK, 0, 0, 0, 0.22); else emit(px, py, pz, vx * 0.2, vy * 0.2, vz * 0.2, 1.5, c, 2.4, 1, 0.07, 0.03, GLOW, 0, 0, 0.3, 0);
    }
    ringAcc += dt; if (ringAcc > 0.42) { ringAcc = 0; const d = speed * 0.95; emit(camP.x + nx * d, camP.y + ny * d, camP.z + nz * d, nx, ny, nz, 1.25, RIDE[(rng() * 4) | 0], 1.1, 1, 4.5, 8.5, RING, 0, 0, 0, 0.035); }
  }

  const size = new THREE.Vector2(); let bufH = 638, sizeAge = 9;
  function update(dt) {
    dt = dt > 0 ? dt : 0; T += dt;
    if (T > 1800 && T > deadAt && T > tEnd && !riding) { T -= 1800; deadAt = 0; tEnd = -1; for (let i = 0; i < POOL; i++) data[i * STRIDE + 3] = -1e6; tN = 0; fresh = 0; buf.updateRanges.length = 0; buf.needsUpdate = true; } // keep shader time precise in long sessions
    uT.value = T;
    if (++sizeAge > 15) { sizeAge = 0; const r = ctx.renderer; if (r?.getDrawingBufferSize) bufH = r.getDrawingBufferSize(size).y || bufH; }
    const cam = ctx.camera; uPx.value = 0.5 * bufH * cam.projectionMatrix.elements[5];
    const w = U.uWind.value, d = uDrift.value;
    d.x = (d.x + w.x * dt) % DRIFT_WRAP; d.y = (d.y + (w.y || 0) * dt) % DRIFT_WRAP; d.z = (d.z + w.z * dt) % DRIFT_WRAP;
    headV.setFromMatrixPosition(cam.matrixWorld);
    if (camInit && dt > 1e-4) { tmp.copy(headV).sub(camP).divideScalar(dt); if (tmp.lengthSq() < 40000) camV.lerp(tmp, 0.3); } camInit = true; camP.copy(headV);
    if (riding && !ctx.reduced && dt > 0) ride(dt);
    const fly = ctx.mode === 'fly';
    if (fly !== wasFly) { wasFly = fly; reset(); uFly.value = 0; wispAcc = 0; uFlying.value = fly ? 1 : 0; } // nothing carries over between the modes
    if (fly && dt > 0) flyStep(dt);
    if (drawP > 0.45 && !(ctx.api.armory?.i > 0) && ctx.api.archer?.muzzle && dt > 0) { // light gathers at the arrow head on a strong pull
      moteAcc += (fly ? ctx.rdt || dt : dt) * 34 * K * drawP; pin = true;
      while (moteAcc >= 1) { moteAcc -= 1; const r = ctx.api.archer.muzzle(tmp) || tmp, a = rng() * TAU, h = rs(), q = Math.sqrt(1 - h * h), R = 0.35 + 0.35 * rng(), k = -3.2; // drag 3 lets it stop near the tip
        const x = Math.cos(a) * q * R, y = h * R, z = Math.sin(a) * q * R; emit(r.x + x, r.y + y, r.z + z, x * k, y * k, z * k, 0.55, rng() < 0.6 ? GOLD : CYAN, 2 * drawP, 1, 0.012, 0.028, GLOW, 3, 0, 0, 0); }
      pin = false;
    }
    wispT -= dt; if (!fly && wispT < 0) { wispT = ctx.tier < 1 ? 0.3 : 0.12; // one thread at a time, round the ghosts in view range
      const list = ctx.api.dinos?.prey?.(); if (list?.length) for (let i = 0; i < list.length; i++) { const o = list[(wispI = (wispI + 1) % list.length)]; if (o.ghost && o.pos.distanceToSquared(camP) < 12100) { wisp(o.pos, o.r || 1); break; } } }
    flush();
    burst.visible = T < deadAt;
    trail.visible = T < tEnd && tN > 1;
    tGeo.instanceCount = Math.min(tN, TRAIL_N - 3);
    if (tDirty) { tBuf.needsUpdate = true; tDirty = false; }
  }
  function reset() { // drop every burst and trail at once
    for (let i = 0; i < POOL; i++) data[i * STRIDE + 3] = -1e6;
    deadAt = 0; tEnd = -1; tN = 0; fresh = 0; pendN = cap; drawP = 0; moteAcc = 0;
    rA.start = 0; rA.count = cap * STRIDE; buf.updateRanges.length = 0; buf.updateRanges.push(rA); buf.needsUpdate = true; // a pending full upload: flush() then keeps it full
  }
  function setTier(t) {
    const q = TIERS[clamp(t | 0, 0, 3)];
    if (cap !== q.cap) { fresh = 0; buf.updateRanges.length = 0; buf.needsUpdate = true; cap = q.cap; cur %= cap; pendN = cap; }
    K = q.k; bGeo.instanceCount = cap; aGeo.instanceCount = q.amb;
  }
  setTier(ctx.tier ?? 2);
  function dispose() { for (const f of offs) f(); for (const m of [burst, trail, ambient]) { scene.remove(m); m.geometry.dispose(); m.material.dispose(); } }
  return { update, setTier, reset, dispose, hit, petals, dust, splash, cloudPuff, beaconBurst, ghostBurst, hurt, beaconRise, stomp, dig, emit, KIND: { GLOW, SPARK, PETAL, PUFF, RING, STAR, BLOOM, SWIRL, SWIRLP } };
}

// Skyward sky: dome, day cycle, sun and moon, the two lights, and every shared colour in ctx.U. Owner: S.
// ctx.day 0 late golden day, 0.35 sunset, 0.6 dusk, 1 deep night. All colours are LINEAR.
import * as THREE from '../vendor/three.module.js';
import { mulberry32, clamp, lerp, smooth, WORLD, BIG, LANDS } from './layout.js';
import { ATMOS_GLSL, atmosUniforms, atmosInternal } from './atmos.js';

const D2R = Math.PI / 180;

// ---------------------------------------------------------------- shared tiling noise (sky + clouds)
// R puffy billows (rounded tops, sharp creases), G soft fbm, B small billows, A fine wisps. 0..1, tiles at 1.
let noiseTex = null;
export function skyNoise(seed = 7) {
  if (noiseTex) return noiseTex;
  const N = 256, out = new Float32Array(N * N * 4), rnd = mulberry32(seed * 7919 + 13);
  const add = (ch, amp, fn) => { for (let y = 0, i = ch; y < N; y++) for (let x = 0; x < N; x++, i += 4) out[i] += amp * fn(x / N, y / N); };
  const cells = (f) => { // 1 - distance to nearest feature point, squared falloff: a dome per cell
    const px = new Float32Array(f * f), py = new Float32Array(f * f);
    for (let i = 0; i < f * f; i++) { px[i] = 0.12 + 0.76 * rnd(); py[i] = 0.12 + 0.76 * rnd(); }
    return (u, v) => {
      u *= f; v *= f; const xi = Math.floor(u), yi = Math.floor(v); let m = 9;
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
        const k = ((yi + j + f) % f) * f + (xi + i + f) % f, dx = xi + i + px[k] - u, dy = yi + j + py[k] - v, d = dx * dx + dy * dy;
        if (d < m) m = d;
      }
      return 1 - Math.min(1, m);
    };
  };
  const value = (f) => {
    const g = new Float32Array(f * f); for (let i = 0; i < f * f; i++) g[i] = rnd();
    return (u, v) => {
      u *= f; v *= f; const xi = Math.floor(u), yi = Math.floor(v); let a = u - xi, b = v - yi;
      a = a * a * a * (a * (a * 6 - 15) + 10); b = b * b * b * (b * (b * 6 - 15) + 10);
      const x0 = xi % f, x1 = (xi + 1) % f, y0 = (yi % f) * f, y1 = ((yi + 1) % f) * f;
      return lerp(lerp(g[y0 + x0], g[y0 + x1], a), lerp(g[y1 + x0], g[y1 + x1], a), b);
    };
  };
  add(0, 0.56, cells(4)); add(0, 0.27, cells(9)); add(0, 0.17, cells(19));
  for (let o = 0, f = 3, a = 0.52; o < 5; o++, f = f * 2 + (o & 1), a *= 0.5) add(1, a, value(f));
  add(2, 0.6, cells(11)); add(2, 0.4, cells(24));
  for (let o = 0, f = 12, a = 0.52; o < 4; o++, f *= 2, a *= 0.55) add(3, a, value(f));
  for (let ch = 0; ch < 4; ch++) { // stretch each channel to 0..1
    let lo = 9, hi = -9; for (let i = ch; i < out.length; i += 4) { if (out[i] < lo) lo = out[i]; if (out[i] > hi) hi = out[i]; }
    for (let i = ch; i < out.length; i += 4) out[i] = (out[i] - lo) / (hi - lo);
  }
  // Half float with hand-made mips: 8 bit would show as steps on the cloud slopes.
  const half = (a) => { const h = new Uint16Array(a.length); for (let i = 0; i < a.length; i++) h[i] = THREE.DataUtils.toHalfFloat(a[i]); return h; };
  const mips = []; let cur = out, n = N;
  for (;;) {
    mips.push({ data: half(cur), width: n, height: n }); if (n === 1) break;
    const m = n >> 1, nx = new Float32Array(m * m * 4);
    for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) for (let c = 0; c < 4; c++) {
      const i = (y * 2 * n + x * 2) * 4 + c; nx[(y * m + x) * 4 + c] = (cur[i] + cur[i + 4] + cur[i + n * 4] + cur[i + n * 4 + 4]) / 4;
    }
    cur = nx; n = m;
  }
  const t = new THREE.DataTexture(mips[0].data, N, N, THREE.RGBAFormat, THREE.HalfFloatType);
  t.mipmaps = mips; t.generateMipmaps = false; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
  return (noiseTex = t);
}

// ---------------------------------------------------------------- the day, as keys
// el = sun elevation, az = sun azimuth to the right of -Z (degrees). hi/lo = cloud light from above / in the folds.
const KEYS = [
  { d: 0.00, el: 16.0, az: 9,  top: [.050, .165, .470], mid: [.270, .470, .680], hor: [.930, .690, .430], glow: [1.36, .98, .62], fog: [.440, .500, .600], sun: [5.4, 3.75, 2.15], hs: [.80, 1.05, 1.50], hg: [.62, .44, .30], hi: [.40, .48, .66], lo: [.200, .240, .400], den: .00135 },
  { d: 0.18, el: 8.5,  az: 12, top: [.050, .130, .400], mid: [.340, .350, .560], hor: [.930, .540, .300], glow: [1.70, .95, .46], fog: [.450, .420, .520], sun: [5.3, 3.05, 1.35], hs: [.80, .85, 1.35], hg: [.62, .38, .28], hi: [.42, .41, .60], lo: [.190, .190, .360], den: .00150 },
  { d: 0.35, el: 1.8,  az: 16, top: [.035, .062, .260], mid: [.350, .170, .400], hor: [.950, .340, .200], glow: [1.85, .72, .27], fog: [.340, .220, .350], sun: [4.3, 1.90, .78], hs: [.72, .58, 1.10], hg: [.52, .28, .30], hi: [.40, .27, .47], lo: [.140, .110, .270], den: .00165 },
  { d: 0.47, el: -2.6, az: 18, top: [.018, .036, .165], mid: [.170, .085, .275], hor: [.640, .200, .210], glow: [1.20, .34, .16], fog: [.175, .125, .270], sun: [.34, .20, .30], hs: [.44, .42, .92], hg: [.30, .19, .29], hi: [.215, .160, .355], lo: [.075, .068, .190], den: .00165 },
  { d: 0.60, el: -7.0, az: 20, top: [.0085, .021, .092], mid: [.045, .044, .165], hor: [.235, .105, .195], glow: [.420, .155, .175], fog: [.078, .080, .195], sun: [.56, .74, 1.30], hs: [.27, .34, .78], hg: [.15, .13, .24], hi: [.090, .098, .235], lo: [.030, .036, .115], den: .00155 },
  { d: 0.80, el: -14,  az: 22, top: [.0042, .0115, .046], mid: [.0125, .030, .090], hor: [.036, .066, .145], glow: [.105, .140, .240], fog: [.029, .054, .120], sun: [.98, 1.30, 2.10], hs: [.22, .32, .66], hg: [.10, .12, .20], hi: [.050, .075, .165], lo: [.014, .024, .068], den: .00145 },
  { d: 1.00, el: -22,  az: 24, top: [.0034, .0095, .040], mid: [.0100, .026, .080], hor: [.030, .060, .135], glow: [.095, .135, .235], fog: [.025, .049, .112], sun: [1.02, 1.36, 2.20], hs: [.21, .31, .65], hg: [.10, .12, .20], hi: [.048, .074, .165], lo: [.013, .023, .066], den: .00140 },
];
// The new worlds: the same fields, one table each. Fly mode (and Sky Meadows) always use KEYS above.
const K3 = (d, el, az, top, mid, hor, glow, fog, sun, hs, hg, hi, lo, den) => ({ d, el, az, top, mid, hor, glow, fog, sun, hs, hg, hi, lo, den });
const WORLD_KEYS = {
  // dawn gold: low warm sun, peach horizon, dusty rose haze, turquoise above; deep indigo night
  redrock: [
    K3(0.00, 11.5, 15, [.022, .170, .330], [.170, .490, .540], [1.02, .620, .370], [1.75, 1.02, .520], [.540, .380, .410], [6.3, 3.90, 1.95], [.82, 1.20, 1.58], [.78, .40, .26], [.64, .44, .50], [.240, .180, .340], .00105),
    K3(0.18, 7.5, 16, [.025, .125, .310], [.250, .370, .500], [1.02, .470, .285], [1.85, .880, .400], [.500, .320, .400], [6.0, 3.15, 1.42], [.84, 1.02, 1.48], [.72, .35, .25], [.60, .36, .50], [.220, .155, .330], .00115),
    K3(0.35, 1.8, 17, [.020, .064, .235], [.290, .170, .400], [.960, .320, .215], [1.90, .680, .280], [.360, .195, .320], [4.5, 1.90, .80], [.68, .60, 1.08], [.56, .28, .28], [.46, .24, .43], [.160, .100, .270], .00135),
    K3(0.47, -2.6, 18, [.012, .030, .150], [.140, .078, .270], [.620, .190, .200], [1.15, .330, .160], [.170, .110, .260], [.36, .21, .30], [.46, .42, .94], [.32, .19, .28], [.230, .150, .340], [.078, .060, .180], .00135),
    K3(0.60, -7.0, 20, [.0100, .0120, .085], [.040, .030, .160], [.200, .085, .200], [.390, .150, .185], [.070, .060, .180], [.62, .76, 1.34], [.29, .32, .82], [.17, .12, .23], [.090, .082, .230], [.030, .028, .110], .00120),
    K3(0.80, -14, 22, [.0045, .0050, .036], [.013, .014, .082], [.042, .040, .150], [.110, .100, .240], [.030, .034, .112], [1.15, 1.38, 2.15], [.26, .31, .70], [.14, .11, .19], [.056, .056, .170], [.016, .016, .066], .00110),
    K3(1.00, -22, 24, [.0036, .0040, .031], [.010, .012, .072], [.035, .035, .138], [.098, .095, .230], [.026, .031, .105], [1.18, 1.42, 2.22], [.25, .30, .69], [.14, .11, .19], [.054, .055, .168], [.015, .016, .065], .00105),
  ],
  // dusk glow: dark violet and smouldering orange; the land keeps a bright violet sky light and a red bounce from below
  ember: [
    K3(0.00, 11.0, 14, [.026, .022, .105], [.130, .050, .175], [.960, .300, .060], [2.00, .700, .160], [.270, .140, .200], [6.0, 3.20, 1.50], [1.15, 1.10, 1.62], [.92, .34, .20], [.230, .135, .215], [.075, .042, .100], .00110),
    K3(0.18, 7.0, 15, [.020, .015, .084], [.120, .036, .160], [.920, .225, .040], [1.95, .560, .120], [.245, .110, .180], [5.8, 2.70, 1.15], [1.12, 1.00, 1.58], [.90, .30, .19], [.215, .115, .200], [.070, .036, .095], .00120),
    K3(0.35, 1.8, 17, [.013, .009, .062], [.100, .025, .135], [.840, .140, .028], [1.80, .390, .080], [.190, .070, .140], [4.6, 1.65, .72], [.92, .70, 1.32], [.76, .24, .17], [.200, .080, .160], [.060, .027, .082], .00130),
    K3(0.47, -2.6, 18, [.008, .006, .042], [.062, .017, .092], [.500, .080, .030], [1.10, .230, .060], [.118, .043, .100], [.44, .18, .22], [.64, .50, .98], [.56, .18, .12], [.140, .052, .122], [.042, .020, .062], .00130),
    K3(0.60, -7.0, 20, [.0055, .0042, .030], [.030, .012, .058], [.190, .040, .038], [.430, .105, .042], [.062, .028, .080], [.95, .78, 1.24], [.46, .40, .84], [.47, .16, .09], [.072, .035, .094], [.028, .014, .047], .00120),
    K3(0.80, -14, 22, [.0040, .0032, .020], [.012, .008, .040], [.060, .021, .040], [.165, .060, .055], [.034, .023, .066], [1.55, 1.38, 1.98], [.44, .40, .82], [.53, .19, .09], [.052, .033, .086], [.020, .012, .038], .00110),
    K3(1.00, -22, 24, [.0034, .0028, .018], [.010, .007, .036], [.054, .019, .038], [.150, .056, .052], [.031, .022, .063], [1.60, 1.42, 2.04], [.43, .39, .81], [.53, .19, .09], [.050, .031, .082], [.019, .012, .036], .00105),
  ],
  // crisp pale blue and rose, blue shadows; a green-lit night with a bright moon
  frost: [
    K3(0.00, 14.0, -13, [.040, .185, .560], [.250, .520, .840], [.900, .660, .720], [1.40, .960, .880], [.480, .560, .760], [4.5, 3.45, 2.65], [.54, .92, 1.70], [.40, .46, .68], [.620, .620, .780], [.220, .300, .530], .00095),
    K3(0.18, 8.0, -14, [.035, .135, .470], [.350, .420, .750], [.950, .520, .600], [1.70, .840, .700], [.480, .470, .690], [4.6, 2.75, 1.90], [.56, .83, 1.62], [.42, .40, .62], [.640, .500, .720], [.200, .240, .480], .00105),
    K3(0.35, 2.0, -15, [.022, .072, .300], [.280, .230, .550], [.920, .330, .440], [1.75, .640, .500], [.340, .260, .500], [4.0, 1.95, 1.45], [.55, .66, 1.40], [.36, .28, .50], [.500, .300, .580], [.130, .130, .350], .00120),
    K3(0.47, -2.6, -16, [.010, .040, .170], [.110, .115, .340], [.520, .200, .380], [1.00, .330, .380], [.150, .150, .340], [.34, .28, .48], [.40, .52, 1.08], [.26, .24, .40], [.260, .185, .420], [.070, .074, .220], .00120),
    K3(0.60, -7.0, -17, [.0050, .020, .082], [.022, .064, .160], [.110, .140, .260], [.240, .240, .340], [.052, .100, .190], [.95, 1.30, 2.00], [.26, .50, .90], [.16, .22, .34], [.090, .140, .260], [.024, .050, .115], .00110),
    K3(0.80, -14, -18, [.0016, .0075, .028], [.0050, .028, .058], [.018, .078, .110], [.050, .165, .185], [.020, .062, .100], [1.45, 2.00, 2.90], [.24, .56, .78], [.14, .28, .33], [.060, .135, .180], [.014, .040, .075], .00095),
    K3(1.00, -22, -20, [.0013, .0062, .025], [.0042, .024, .052], [.015, .070, .102], [.044, .150, .175], [.017, .056, .094], [1.50, 2.08, 3.00], [.23, .55, .77], [.14, .28, .33], [.058, .130, .175], [.013, .038, .072], .00090),
  ],
};
/** The start value of ctx.day that shows each new world at its best. */
export const WORLD_DAY = { redrock: 0.07, ember: 0.16, frost: 0.05 };
// moon: the disc (towards +z, so the archers looking that way have it); key: where its light comes from (from the side, good both ways). azimuth, elevation // admin default
const WORLD_MOON = { redrock: { disc: [166, 18.5], key: [128, 32] }, ember: { disc: [171, 16.5], key: [-122, 34] }, frost: { disc: [169, 17.5], key: [124, 27] } };
// uAnti: the soft light low in the sky opposite the sun; uUnder: glow on the cloud sea close to the land, [day, night]
const WORLD_EXTRA = {
  redrock: { anti: [.30, .12, .12], under: [[0, 0, 0], [0, 0, 0]], cloudSun: [1.0, .90, .92] },
  ember: { anti: [.14, .022, .045], under: [[.50, .11, .016], [.30, .060, .008]], cloudSun: [.46, .30, .36] },
  frost: { anti: [.16, .10, .20], under: [[0, 0, 0], [.000, .016, .012]], cloudSun: [.90, .92, .96] },
};
const NEW = BIG ? WORLD_KEYS[WORLD.id] : null;
const COLS = ['top', 'mid', 'hor', 'glow', 'fog', 'sun', 'hs', 'hg', 'hi', 'lo'];
const cur = { el: 0, az: 0, den: 0 }; for (const c of COLS) cur[c] = new THREE.Color();
function sampleDay(t, KEYS) {
  let i = 0; while (i < KEYS.length - 2 && t > KEYS[i + 1].d) i++;
  const a = KEYS[i], b = KEYS[i + 1], f = clamp((t - a.d) / (b.d - a.d), 0, 1);
  cur.el = lerp(a.el, b.el, f); cur.az = lerp(a.az, b.az, f); cur.den = lerp(a.den, b.den, f);
  for (const c of COLS) cur[c].setRGB(lerp(a[c][0], b[c][0], f), lerp(a[c][1], b[c][1], f), lerp(a[c][2], b[c][2], f));
  return cur;
}
const dirFrom = (out, az, el) => out.set(Math.sin(az * D2R) * Math.cos(el * D2R), Math.sin(el * D2R), -Math.cos(az * D2R) * Math.cos(el * D2R));
const MOON_AZ = -12, MOON_EL = 21.5; // left of Falls Isle, so the night keeps a lit rim // admin default

/** Live values clouds.js reads. */
export const skyState = {
  under: { value: new THREE.Color(0, 0, 0) }, cloudSun: { value: new THREE.Color(1, 1, 1) },
  hi: { value: new THREE.Color() }, lo: { value: new THREE.Color() }, mid: { value: new THREE.Color() },
  sun: { value: new THREE.Vector3(0, 0.3, -1).normalize() }, moon: { value: dirFrom(new THREE.Vector3(), MOON_AZ, MOON_EL) },
};

const VERT = /* glsl */`
varying vec3 vDir;
void main(){
  vDir = position;
  vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0);
  gl_Position = p.xyww;
}`;

const FRAG = /* glsl */`
precision highp float;
varying vec3 vDir;
uniform sampler2D tN;
uniform float uTime, uNight, uDusk, uStarPx, uQual;
uniform vec3 uSkyTop, uSkyHor, uSkyGlow, skMid, skSun, skMoon, skSunCol;
uniform vec2 skDrift;
${ATMOS_GLSL}
float h31(vec3 p){ p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
vec3 h33(vec3 p){ p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }

float stars(vec3 d, float n, float rare, out float hue){
  vec3 q = d * n, c = floor(q);
  float r = h31(c);
  hue = fract(r * 91.7);
  if (r > rare) return 0.0;
  vec3 o = c + 0.3 + 0.4 * h33(c);
  o = normalize(o) * n; if (any(greaterThan(abs(o - c - 0.5), vec3(0.42)))) return 0.0; // keep whole dots inside their cell
  float mag = pow(fract(r * 517.3), 5.0);
  float px = uStarPx * n;
  float s = px * (0.62 + 0.75 * mag);
  float dd = length(cross(normalize(o), d)) * n;
  float tw = 0.72 + 0.28 * sin(uTime * (1.5 + 5.0 * hue) + r * 6283.0);
  return exp(-dd * dd / (s * s)) * (0.10 + 2.6 * mag) * tw;
}

#ifdef W_NEW
uniform float uNew; // 1 in a new world, 0 while flying
uniform vec3 uAnti;
#define TAP(u) textureLod(tN, u, 0.0) // no mips: around the whole sky the azimuth jumps from 1 to 0
#endif
#ifdef W_FROST
// Three folded curtains round the whole sky, sharp bright foot, long rays upwards. a = azimuth 0..1: every factor on it is whole, so it closes.
vec3 curtains(vec3 d){
  if (d.y < 0.015 || d.y > 0.80) return vec3(0.0);
  float a = atan(d.x, -d.z) * 0.15915494 + 0.5, t = uTime;
  vec3 col = vec3(0.0);
  for (int i = 0; i < 3; i++){
    float f = float(i), dir = i == 1 ? -1.0 : 1.0;
    vec4 n = TAP(vec2(a * (2.0 + f) + dir * t * (0.0042 + 0.0011 * f), 0.17 + 0.31 * f + t * 0.0017));
    float fold = sin(a * 6.2831853 * (7.0 + 3.0 * f) + n.g * 9.0 + dir * t * 0.11);
    float base = 0.076 + 0.084 * f + (n.g - 0.5) * (0.30 + 0.06 * f) + 0.026 * fold;
    float h = d.y - base;
    if (h < -0.02) continue;
    float ray = TAP(vec2(a * (7.0 + 2.0 * f) + n.g * 0.55 + fold * 0.006 - dir * t * 0.0065, 0.61 + 0.13 * f + h * 0.05)).a;
    ray = smoothstep(0.18, 0.92, ray);
    float tall = 0.050 + 0.150 * ray + 0.020 * f;
    float foot = smoothstep(-0.012, 0.014, h);
    float body = foot * exp(-max(h, 0.0) / tall);
    float here = 0.30 + 0.95 * smoothstep(0.28, 0.72, TAP(vec2(a * 2.0 - dir * t * 0.0026 + 0.29 * f, 0.83)).g);
    float k = body * (0.24 + 1.25 * ray * ray) * here * (0.95 - 0.20 * f);
    vec3 c = mix(vec3(0.04, 1.00, 0.40), vec3(0.04, 0.62, 0.72), smoothstep(0.02, 0.09, h));
    c = mix(c, vec3(0.56, 0.12, 1.00), smoothstep(0.06, 0.19, h));
    col += c * k + vec3(0.30, 0.95, 0.55) * foot * exp(-h * h * 2600.0) * here * (0.16 + 0.30 * ray);
  }
  return col * (1.0 - smoothstep(0.50, 0.80, d.y)) * smoothstep(0.015, 0.060, d.y);
}
#endif

vec3 aurora(vec3 d){
  vec3 col = vec3(0.0);
  float n = uQual > 1.5 ? 18.0 : 10.0;
  float dith = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  for (float i = 0.0; i < 18.0; i++){
    if (i >= n) break;
    float k = (i + dith) / n;
    vec2 p = d.xz * (1.0 + 0.85 * k) / (d.y + 0.16);
    vec2 w = texture2D(tN, p * 0.035 + uTime * vec2(0.0011, 0.0004)).ga - 0.5;
    float a = p.y * 0.42 + p.x * 0.10 + w.x * 2.6 + 1.55;
    float line = exp(-a * a * 26.0) + 0.55 * exp(-(a - 0.75) * (a - 0.75) * 40.0);
    float rays = 0.35 + 0.9 * texture2D(tN, vec2(p.x * 0.33 + w.y * 0.25 + uTime * 0.002, 0.37)).a;
    float fall = smoothstep(0.0, 0.08, k) * exp(-k * 2.7);
    col += line * rays * rays * fall * mix(vec3(0.10, 1.0, 0.52), vec3(0.46, 0.22, 0.95), smoothstep(0.12, 0.85, k));
  }
  return col * (10.0 / n) * smoothstep(0.06, 0.26, d.y);
}

void main(){
  vec3 d = normalize(vDir);
  vec3 haze = atmosHaze(d);
  if (d.y < -0.06) { gl_FragColor = vec4(haze, 1.0); return; }
  float y = max(d.y, 0.0);
  float ms = dot(d, skSun), msc = max(ms, 0.0);
  float az = dot(normalize(d.xz + 1e-5), normalize(skSun.xz)) * 0.5 + 0.5;

  // --- air
  vec3 hor = mix(mix(uSkyHor, skMid, 0.55), uSkyHor, az * az);
  vec3 col = mix(hor, skMid, 1.0 - exp(-y * 6.5));
  col = mix(col, uSkyTop, 1.0 - exp(-y * y * 5.2 - y * 0.55));
  // opposite the sun: rose belt over the blue shadow of the world
  float belt = exp(-pow((y - 0.17) * 9.0, 2.0)) * (1.0 - az) * (0.25 + 0.75 * uDusk) * (1.0 - uNight);
  col = mix(col, skMid * vec3(1.55, 0.95, 1.05), belt * 0.6);
  // glow around the sun, wide along the horizon and tight round the disc
  float g = msc * msc; g *= g;
  float low = exp(-y * 5.0);
  col += uSkyGlow * (0.22 * g * low + 0.16 * pow(msc, 24.0) + 0.30 * pow(msc, 180.0)) * (1.0 - uNight * 0.9);
  col = mix(haze, col, smoothstep(-0.015, 0.11, d.y));
#ifdef W_NEW
  // opposite the sun, towards +z, the sky keeps a warm foot of its own
  col += uNew * uAnti * exp(-y * 6.0) * (1.0 - az) * (1.0 - az) * (1.0 - uNight) * smoothstep(-0.01, 0.05, d.y);
#endif

  // --- night things
  float dark = smoothstep(0.12, 0.95, uNight);
  if (dark > 0.001 && d.y > 0.0) {
    float air = smoothstep(0.01, 0.22, d.y);
    float a = uTime * 0.0018, ca = cos(a), sa = sin(a);
    vec3 sd = vec3(d.x, d.y * 0.8 - d.z * 0.6, d.y * 0.6 + d.z * 0.8);
    sd.xy = mat2(ca, -sa, sa, ca) * sd.xy;
    // milky way: a band with dust lanes, leaning up out of the isles
    vec3 pole = normalize(vec3(0.72, -0.30, -0.62));
    float bd = dot(sd, pole);
    vec2 bu = vec2(atan(sd.y, dot(sd, vec3(-0.65, 0.0, -0.76))) * 0.32, bd * 0.55);
    vec4 n1 = texture2D(tN, bu * 0.9 + 0.13), n2 = texture2D(tN, bu * 2.7);
    float band = exp(-bd * bd * 15.0);
    float dust = smoothstep(0.30, 0.72, n1.g * 0.62 + n2.g * 0.38 + 0.34 * exp(-bd * bd * 160.0) * n1.a);
    float mw = band * (0.32 + 0.95 * n2.a * n1.a * 2.0) * (1.0 - 0.80 * dust);
#ifdef W_REDROCK
    mw *= 1.0 + 0.9 * uNew;
#endif
    col += dark * air * mw * mix(vec3(0.060, 0.080, 0.170), vec3(0.210, 0.150, 0.170), exp(-bd * bd * 60.0) * n1.r);
    float h1, h2, h3;
    float s = stars(sd, 34.0, 0.085, h1);
    vec3 st = s * mix(vec3(1.0, 0.72, 0.48), vec3(0.62, 0.78, 1.0), h1);
    st += stars(sd, 78.0, 0.055, h2) * 0.50 * mix(vec3(1.0, 0.86, 0.72), vec3(0.72, 0.84, 1.0), h2);
    st += stars(sd, 130.0, 0.02 + 0.30 * mw, h3) * 0.42 * vec3(0.8, 0.88, 1.0);
    float mk = 1.0 - 0.8 * smoothstep(0.985, 0.9995, dot(d, skMoon));
#ifdef W_REDROCK
    float h4; // the desert's big star field: a dense fine layer and a few great ones
    if (uNew > 0.5) { st *= 1.35; st += stars(sd, 190.0, 0.075, h4) * 0.38 * vec3(0.86, 0.88, 1.0); st += stars(sd, 21.0, 0.035, h4) * 0.9 * mix(vec3(1.0, 0.80, 0.55), vec3(0.70, 0.82, 1.0), h4); }
#endif
    col += st * dark * air * mk * 1.5;
#ifdef W_NEW
    if (uNew < 0.5 && uQual > 0.5) col += aurora(d) * 0.30 * smoothstep(0.55, 1.0, uNight);
#else
    if (uQual > 0.5) col += aurora(d) * 0.30 * smoothstep(0.55, 1.0, uNight);
#endif
    // now and then a falling star
    float slot = floor(uTime / 9.0), ph = fract(uTime / 9.0) * 9.0;
    if (ph < 0.9) {
      vec3 r = h33(vec3(slot, 3.1, 7.7));
      vec3 p0 = normalize(vec3(r.x * 1.6 - 0.8, 0.45 + 0.4 * r.y, -1.0)), v = normalize(vec3(r.z - 0.5, -0.35, 0.05));
      vec3 e = d - p0; float al = dot(e, v), pr = length(e - v * al), head = ph * 0.55;
      float trail = smoothstep(head - 0.22, head, al) * step(al, head);
      col += vec3(0.8, 0.9, 1.0) * trail * exp(-pr * pr / (uStarPx * uStarPx * 2.0)) * (1.0 - ph / 0.9) * 2.0 * dark;
    }
  }

#ifdef W_FROST
  float au = smoothstep(0.08, 0.66, uNight) * uNew;
  if (au > 0.001 && d.y > 0.0) {
    vec3 cu = curtains(d) * au;
    col = col * (1.0 - 0.35 * min(cu.g + cu.b * 0.5, 1.0)) + cu * 0.62;
    col += vec3(0.004, 0.040, 0.028) * au * exp(-y * 3.0);
  }
#endif

  // --- moon
  float mm = dot(d, skMoon);
  if (mm > 0.8 && uNight > 0.01) {
    vec3 mx = normalize(cross(vec3(0.0, 1.0, 0.0), skMoon)), my = cross(skMoon, mx);
#ifdef W_FROST
    float mR = 0.036 + 0.011 * uNew;
#else
    float mR = 0.036;
#endif
    vec2 q = vec2(dot(d, mx), dot(d, my)) / mR;
    float r2 = dot(q, q), aa = uStarPx / mR * 2.0;
    float disc = 1.0 - smoothstep(1.0 - aa, 1.0 + aa, r2);
    float mar = texture2D(tN, q * 0.085 + 0.31).g * 0.65 + texture2D(tN, q * 0.05 + 0.7).r * 0.35;
    float lit = smoothstep(-0.25, 0.55, dot(vec3(q, sqrt(max(0.0, 1.0 - r2))), normalize(vec3(0.55, 0.30, 0.62))));
    vec3 face = vec3(1.22, 1.26, 1.34) * mix(0.34, 1.10, smoothstep(0.34, 0.62, mar)) * (0.05 + 0.95 * lit);
    float up = smoothstep(0.05, 0.6, uNight);
    col = mix(col, max(face, col), disc * up);
    col += vec3(0.30, 0.42, 0.66) * up * (1.0 - disc) * (0.42 * exp(-max(sqrt(r2) - 1.0, 0.0) * 1.5) + 0.20 * pow(mm, 90.0));
  }

  // --- high thin cloud, combed by the wind
  if (d.y > 0.015) {
    vec2 p = d.xz / (d.y + 0.10);
    vec2 dr = skDrift * 0.00042 + uTime * vec2(0.0009, 0.0002);
    vec2 wrp = texture2D(tN, p * 0.021 + dr * 0.6).ga - 0.5;
    vec2 s1 = vec2(p.x * 0.8 + p.y * 0.6, (-p.x * 0.6 + p.y * 0.8)) + wrp * 1.7;
    float f = texture2D(tN, s1 * vec2(0.030, 0.150) + dr).g * 0.62 + texture2D(tN, s1 * vec2(0.085, 0.52) + dr * 1.7).a * 0.38;
    float patchy = smoothstep(0.36, 0.72, texture2D(tN, p * 0.017 + dr * 0.8 + 0.4).g);
    float ci = smoothstep(0.48, 0.90, f) * patchy;
    float rip = texture2D(tN, p * 0.105 + dr * 1.3 + wrp * 0.12).b; // rows of little high puffs
    ci = max(ci, 0.62 * smoothstep(0.42, 0.90, rip) * smoothstep(0.52, 0.80, texture2D(tN, p * 0.024 - dr + 0.77).g));
    ci *= smoothstep(0.015, 0.16, d.y) * (0.80 - 0.32 * uNight) * (0.62 + 0.38 * az);
    vec3 cc = mix(skMid * 1.25 + uSkyHor * 0.22, uSkyHor * 1.05 + uSkyGlow * 0.10, 0.35 + 0.65 * az * exp(-y * 1.2));
    cc += uSkyGlow * (0.34 * pow(msc, 10.0) + 0.5 * pow(msc, 90.0)) * (1.0 - uNight);
    cc += vec3(0.20, 0.27, 0.40) * uNight * (0.12 + 0.9 * pow(max(mm, 0.0), 40.0));
    col = mix(col, cc, ci);
  }

#ifdef W_NEW
  // --- long low banks of cloud all round, their undersides lit
  if (uNew > 0.5 && d.y > 0.0 && d.y < 0.36) {
    float a = atan(d.x, -d.z) * 0.15915494 + 0.5;
    vec2 bu = vec2(a * 3.0 + uTime * 0.00055, d.y * 2.3 + 0.31);
    float warp = TAP(vec2(a * 7.0 - uTime * 0.0009, d.y * 3.0)).a - 0.5;
    bu += vec2(warp * 0.05, warp * 0.035);
    float win = smoothstep(0.012, 0.070, d.y) * (1.0 - smoothstep(0.19, 0.36, d.y));
#ifdef W_EMBER
    float lo = 0.47, cover = 0.94;
    vec3 body = uSkyTop * 1.15 + skMid * 0.22, rim = uSkyGlow * (0.28 + 0.72 * az * az) + uSkyHor * 0.45;
#elif defined(W_REDROCK)
    float lo = 0.56, cover = 0.80;
    vec3 body = skMid * vec3(1.30, 0.78, 0.90), rim = uSkyGlow * (0.20 + 0.75 * az * az) + uSkyHor * vec3(0.95, 0.90, 0.95);
#else
    float lo = 0.58, cover = 0.66;
    vec3 body = mix(skMid, uSkyHor, 0.35) * vec3(0.96, 0.98, 1.10), rim = uSkyHor * 1.18 + uSkyGlow * 0.20 * az;
#endif
    float c0 = smoothstep(lo, lo + 0.13, TAP(bu).g);
    if (c0 > 0.0) {
      float under = smoothstep(lo, lo + 0.13, TAP(bu - vec2(0.0, 0.036)).g);
      vec3 cc = mix(body, rim, clamp((c0 - under) * 1.5, 0.0, 1.0));
      col = mix(col, cc, c0 * win * cover * (1.0 - 0.45 * uNight));
    }
  }
#endif
#ifdef W_EMBER
  // --- the crater breathes: a red glow and lit smoke in the sky towards the middle of the land
  float cl = length(cameraPosition.xz);
  if (uNew > 0.5 && cl > 1.0 && d.y > -0.02) {
    float to = max(dot(d.xz, -cameraPosition.xz) / (cl * max(length(d.xz), 1e-4)), 0.0);
    float t4 = to * to; t4 *= t4;
    if (t4 > 0.003) {
      float smoke = TAP(vec2(d.x * 1.3 + d.z * 0.8 + uTime * 0.0021, d.y * 1.9 - uTime * 0.0075)).g;
      float k = t4 * exp(-y * (5.2 - 3.0 * smoke)) * smoothstep(20.0, 75.0, cl) * (0.35 + 1.3 * smoke * smoke);
      col += vec3(0.78, 0.17, 0.028) * k * (0.22 + 0.55 * smoothstep(0.1, 0.8, uNight));
    }
  }
#endif

  // --- sun
  float ang = acos(clamp(ms, -1.0, 1.0));
  if (ang < 0.5 && skSun.y > -0.09) {
    float R = 0.0215, e = max(uStarPx, 0.0008);
    float disc = 1.0 - smoothstep(R - e, R + e, ang);
    float limb = sqrt(max(0.0, 1.0 - (ang * ang) / (R * R)));
    float sink = smoothstep(-0.022, 0.012, d.y);
    vec3 sc = skSunCol / max(max(skSunCol.r, skSunCol.g), 0.001);
    col = mix(col, sc * mix(5.0, 11.0, limb), disc * sink);
    float a1 = max(ang - R, 0.0);
    col += sc * (0.95 * exp(-a1 * 42.0) + 0.22 * exp(-a1 * 9.0)) * (0.25 + 0.75 * sink) * smoothstep(-0.09, 0.0, skSun.y) * (1.0 - 0.5 * disc);
  }
  gl_FragColor = vec4(clamp(col, 0.0, 20.0), 1.0);
}`;

export function createSky(ctx) {
  const { scene, renderer } = ctx;
  const U = ctx.U;
  const midU = skyState.mid, sunCol = { value: new THREE.Color(1, 0.8, 0.5) };
  const uniforms = Object.assign(atmosUniforms(ctx), {
    tN: { value: skyNoise() }, skMid: midU, skSun: skyState.sun, skMoon: skyState.moon, skSunCol: sunCol,
    uStarPx: { value: 0.0015 }, uQual: { value: 2 }, skDrift: { value: new THREE.Vector2() },
  }, BIG ? { uNew: { value: 1 }, uAnti: { value: new THREE.Color() } } : null);
  const dome = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 3), new THREE.ShaderMaterial({
    name: 'SkyDome', uniforms, defines: BIG ? { W_NEW: 1, ['W_' + WORLD.id.toUpperCase()]: 1 } : {}, vertexShader: VERT, fragmentShader: FRAG, side: THREE.BackSide, depthWrite: false, toneMapped: false,
  }));
  dome.frustumCulled = false; dome.renderOrder = 9; /* last of the opaque list: the costly sky shader only runs where nothing covers it */ dome.name = 'sky'; dome.matrixAutoUpdate = false;
  const vp = new THREE.Vector2();
  dome.onBeforeRender = (r, s, cam) => { // one pixel as an angle, so stars stay one crisp pixel at any size
    const rt = r.getRenderTarget(); const h = rt ? rt.height : r.getDrawingBufferSize(vp).y;
    uniforms.uStarPx.value = 2 / (h * cam.projectionMatrix.elements[5]);
    dome.material.uniformsNeedUpdate = true;
  };
  scene.add(dome);

  // --- lights
  const hemi = new THREE.HemisphereLight(0xffffff, 0x888888, 1);
  const key = new THREE.DirectionalLight(0xffffff, 1);
  key.castShadow = true; // stays on at every tier: switching it would recompile every lit material
  const sh = key.shadow, HALF = 52, DIST = 190;
  Object.assign(sh.camera, { left: -HALF, right: HALF, top: HALF, bottom: -HALF, near: 10, far: 380 });
  sh.camera.updateProjectionMatrix(); sh.mapSize.set(1024, 1024); sh.bias = -0.0004; sh.normalBias = 0.12; sh.radius = BIG ? 0.9 : 1.6; // plain snow and sand show the dots of a wide soft edge
  scene.add(hemi, key, key.target);
  if (renderer) { renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; }

  const glowDir = atmosInternal.atGlowDir.value, cloudCol = atmosInternal.atCloudCol.value;
  const L = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(), T = new THREE.Vector3(), F = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  let tier = 2, frame = 0;
  const extra = BIG ? WORLD_EXTRA[WORLD.id] : null, moons = BIG ? WORLD_MOON[WORLD.id] : null;
  const oldMoon = dirFrom(new THREE.Vector3(), MOON_AZ, MOON_EL), newMoon = moons && dirFrom(new THREE.Vector3(), ...moons.disc), newKey = moons && dirFrom(new THREE.Vector3(), ...moons.key);

  function applyDay() {
    const fresh = BIG && !(ctx.mode === 'fly' && ctx.fly); // fly keeps the old sky in every world
    const t = clamp(ctx.day ?? 0, 0, 1), k = sampleDay(t, fresh ? NEW : KEYS);
    dirFrom(skyState.sun.value, k.az, k.el);
    skyState.moon.value.copy(fresh ? newMoon : oldMoon);
    if (BIG) {
      const night = smooth(0.42, 0.70, t), u = extra.under;
      uniforms.uNew.value = fresh ? 1 : 0; uniforms.uAnti.value.fromArray(extra.anti);
      skyState.under.value.setRGB(lerp(u[0][0], u[1][0], night), lerp(u[0][1], u[1][1], night), lerp(u[0][2], u[1][2], night));
      if (!fresh) skyState.under.value.setRGB(0, 0, 0);
      if (fresh) skyState.cloudSun.value.fromArray(extra.cloudSun); else skyState.cloudSun.value.setRGB(1, 1, 1);
    }
    // key light: the sun, then (while the key is dimmest, just after sunset) it swings over to the moon
    const m = smooth(0.42, 0.56, t);
    U.uSunDir.value.copy(skyState.sun.value).lerp(fresh ? newKey : skyState.moon.value, m).normalize();
    glowDir.copy(skyState.sun.value); if (glowDir.y < 0.02) glowDir.y = 0.02; // the afterglow stays on the sun's side
    glowDir.normalize().lerp(skyState.moon.value, smooth(0.62, 0.85, t) * (fresh ? 0.4 : 1)).normalize(); // new worlds: the moon is behind the sun's side, so the glow only leans to it
    U.uSunCol.value.copy(k.sun);
    U.uSkyTop.value.copy(k.top); U.uSkyHor.value.copy(k.hor); U.uSkyGlow.value.copy(k.glow);
    U.uFogCol.value.copy(k.fog); U.uFogDen.value = k.den;
    U.uNight.value = smooth(0.42, 0.86, t);
    U.uDusk.value = t < 0.4 ? smooth(0.06, 0.36, t) : 1 - smooth(0.44, 0.78, t);
    midU.value.copy(k.mid); skyState.hi.value.copy(k.hi); skyState.lo.value.copy(k.lo);
    cloudCol.copy(k.hi).lerp(k.lo, 0.35); cloudCol.r += k.sun.r * 0.03; cloudCol.g += k.sun.g * 0.03; cloudCol.b += k.sun.b * 0.03;
    sunCol.value.setRGB(1, lerp(0.80, 0.42, smooth(0, 0.36, t)), lerp(0.50, 0.12, smooth(0, 0.36, t)));
    key.color.copy(k.sun); key.intensity = 1; hemi.color.copy(k.hs); hemi.groundColor.copy(k.hg); hemi.intensity = 1;
  }

  function placeKey() {
    // Never lower than 9 degrees: a grazing shadow map is all smear.
    L.copy(U.uSunDir.value); if (L.y < 0.156) { L.y = 0; L.normalize().multiplyScalar(0.9877); L.y = 0.156; } L.normalize();
    F.copy(ctx.focus || T.set(0, 0, 0));
    if (ctx.camera) { ctx.camera.getWorldDirection(T); T.y = 0; if (T.lengthSq() > 1e-6) F.addScaledVector(T.normalize(), HALF * 0.42); }
    X.crossVectors(UP, L).normalize(); Y.crossVectors(L, X);
    const tx = 2 * HALF / sh.mapSize.x, x = Math.round(F.dot(X) / tx) * tx, y = Math.round(F.dot(Y) / tx) * tx, z = Math.round(F.dot(L));
    key.target.position.set(0, 0, 0).addScaledVector(X, x).addScaledVector(Y, y).addScaledVector(L, z);
    key.position.copy(key.target.position).addScaledVector(L, DIST);
  }

  function update(dt) {
    applyDay(); frame++;
    const w = U.uWind.value; uniforms.skDrift.value.x -= w.x * dt; uniforms.skDrift.value.y -= w.z * dt;
    placeKey();
    if (tier === 1) sh.needsUpdate = (frame & 1) === 0; // half rate; matrix and map refresh together, so no wobble
  }
  function setTier(t) {
    tier = t; uniforms.uQual.value = t;
    const size = [256, 1024, 1536, 2048][t] || 1536;
    if (sh.mapSize.x !== size) { sh.mapSize.set(size, size); if (sh.map) { sh.map.dispose(); sh.map = null; } }
    sh.normalBias = 3.0 * 2 * HALF / size; sh.autoUpdate = t >= 2; sh.needsUpdate = true; sh.intensity = t === 0 ? 0 : 0.94;
  }
  setTier(ctx.tier ?? 2); update(0);
  return {
    update, setTier, key, hemi, dome, state: skyState,
    /** true sun disc and moon directions (uSunDir is whichever lights the scene) */
    sunDir: skyState.sun.value, moonDir: skyState.moon.value,
    dispose() { scene.remove(dome, hemi, key, key.target); dome.geometry.dispose(); dome.material.dispose(); if (sh.map) sh.map.dispose(); },
  };
}

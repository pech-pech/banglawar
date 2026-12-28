// Maker F: the picture chain. Linear HDR in, sRGB out exactly once (last lines of COMPOSITE).
// Budget at tier 2: 1 full-screen pass (about 3 texture reads) + small passes at 1/4 size and below (about 2.4 reads
// per screen pixel all together). Tier 1 adds edge smoothing in the same pass. Tier 0 is one pass, one read.
import * as THREE from '../vendor/three.module.js';
import { clamp } from './layout.js';

// div = size of the first bloom level (4 = quarter), mips = bloom levels
const CFG = [
  { msaa: 0, depth: false, div: 0, mips: 0, rays: false, dof: false, fxaa: false },
  { msaa: 0, depth: true, div: 4, mips: 3, rays: true, dof: false, fxaa: true },
  { msaa: 4, depth: true, div: 4, mips: 4, rays: true, dof: false, fxaa: false },
  { msaa: 4, depth: true, div: 2, mips: 6, rays: true, dof: true, fxaa: false },
];

const VS = /* glsl */`out vec2 vUv; void main(){ vUv = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }`;
const HEAD = /* glsl */`precision highp float; in vec2 vUv; layout(location = 0) out vec4 o;
vec3 safe(vec3 c){ return vec3(c.r > 0. ? min(c.r, 48.) : 0., c.g > 0. ? min(c.g, 48.) : 0., c.b > 0. ? min(c.b, 48.) : 0.); } // NaN > 0 is false
float luma(vec3 c){ return dot(c, vec3(.2126, .7152, .0722)); }
`;
const DEPTH = /* glsl */`uniform highp sampler2D tDepth; uniform vec2 uNF; float lin(float d){ return uNF.x * uNF.y / (uNF.y - (uNF.y - uNF.x) * d); }`;

// Bright parts (rgb) and light seen through open sky for the rays (a), in one go. 4 bilinear taps cover the 4x4 block fully.
const BRIGHT = HEAD + DEPTH + /* glsl */`
uniform sampler2D tScene; uniform vec2 uPx; uniform float uThr, uRays; uniform vec3 uSun; uniform float uAspect;
void main(){
  vec4 s = vec4(0.); float sky = 0.;
  for (int i = 0; i < 4; i++) {
    vec2 q = vUv + uPx * vec2(float(i & 1) * 2. - 1., float(i >> 1) * 2. - 1.);
    vec3 c = safe(texture(tScene, q).rgb); float l = max(c.r, max(c.g, c.b));
    float k = clamp(l - uThr + .35, 0., .7); k = k * k / 1.4; vec3 b = c * max(k, l - uThr) / max(l, 1e-4);
    float w = 1. / (1. + l); s += vec4(b, 1.) * w; // one hot pixel cannot flicker the whole glow
    if (uRays > 0.) sky += smoothstep(380., 900., lin(texture(tDepth, q).r)) * min(luma(c), 5.);
  }
  float a = 0.;
  if (uRays > 0.) { vec2 d = (vUv - uSun.xy) * vec2(uAspect, 1.); float r2 = dot(d, d); a = sky * .25 * (.12 + .88 * exp(-r2 * 7.)); a = a * a / (a + .6); }
  o = vec4(s.rgb / s.w, a);
}`;
const DOWN = HEAD + /* glsl */`uniform sampler2D tSrc; uniform vec2 uPx;
void main(){ vec3 c = texture(tSrc, vUv).rgb * 4.;
  c += texture(tSrc, vUv + uPx).rgb + texture(tSrc, vUv - uPx).rgb + texture(tSrc, vUv + vec2(uPx.x, -uPx.y)).rgb + texture(tSrc, vUv - vec2(uPx.x, -uPx.y)).rgb; o = vec4(c * .125, 1.); }`;
const UP = HEAD + /* glsl */`uniform sampler2D tSrc; uniform vec2 uPx; uniform float uGain;
void main(){ vec2 h = uPx; vec3 c = texture(tSrc, vUv + vec2(h.x * 2., 0.)).rgb + texture(tSrc, vUv - vec2(h.x * 2., 0.)).rgb + texture(tSrc, vUv + vec2(0., h.y * 2.)).rgb + texture(tSrc, vUv - vec2(0., h.y * 2.)).rgb;
  c += (texture(tSrc, vUv + h).rgb + texture(tSrc, vUv - h).rgb + texture(tSrc, vUv + vec2(h.x, -h.y)).rgb + texture(tSrc, vUv - vec2(h.x, -h.y)).rgb) * 2.; o = vec4(c * uGain / 12., 0.); }`;
// Radial light smear. Two passes of 7 taps give the look of 49 with no stripes.
const RAYS = HEAD + /* glsl */`uniform sampler2D tSrc; uniform vec3 uSun; uniform float uStep, uFirst;
void main(){ vec2 d = (uSun.xy - vUv) * uStep; float w = 1., s = 0., t = 0.; vec2 p = vUv;
  for (int i = 0; i < 7; i++) { vec4 c = texture(tSrc, p); vec2 e = smoothstep(vec2(-.01), vec2(.03), p) * smoothstep(vec2(-.01), vec2(.03), 1. - p); s += (uFirst > .5 ? c.a : c.r) * w * mix(1., e.x * e.y, uFirst); t += w; w *= .93; p += d; }
  o = vec4(vec3(s / t), 1.); }`;
// Tier 3 only, and only while a shot is being drawn or has landed.
const DOF = HEAD + DEPTH + /* glsl */`uniform sampler2D tScene; uniform vec2 uPx; uniform vec4 uDof; // focus, near amount, far amount, max radius px
float coc(float z){ float f = (z - uDof.x) / z; return f > 0. ? clamp(f * uDof.z, 0., 1.) : clamp(-f * uDof.y, 0., 1.); }
void main(){ float c0 = coc(lin(texture(tDepth, vUv).r)), R = uDof.w; vec3 s = min(safe(texture(tScene, vUv).rgb), 12.); float t = 1.;
  if (c0 > .02) for (int i = 1; i < 17; i++) { float f = float(i), r = sqrt(f / 16.), a = f * 2.39996; vec2 q = vUv + vec2(cos(a), sin(a)) * r * R * c0 * uPx;
    float c = coc(lin(texture(tDepth, q).r)), w = smoothstep(0., .35, c / max(c0, .001) - r * .4); s += min(safe(texture(tScene, q).rgb), 12.) * w; t += w; }
  o = vec4(s / t, c0); }`;

const COMPOSITE = HEAD + /* glsl */`
uniform sampler2D tScene; uniform vec2 uPx; uniform float uAspect, uExpo, uDusk, uNight, uSeed, uChroma; uniform vec4 uWave;
#if LEVEL > 0
uniform sampler2D tBloom, tRays; uniform float uBloom, uRays; uniform vec3 uRayCol;
#endif
#if DOFON
uniform sampler2D tDof; uniform float uDofOn;
#endif
#ifdef FLY
uniform float uStreak;
#endif
float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
vec3 aces(vec3 v){ // Hill fit: film shoulder and toe, bright colours roll to white and not to a flat patch
  const mat3 A = mat3(.59719,.07600,.02840, .35458,.90834,.13383, .04823,.01566,.83777), B = mat3(1.60475,-.10208,-.00327, -.53108,1.10813,-.07276, -.07367,-.00605,1.07602);
  v = A * v; v = (v * (v + .0245786) - .000090537) / (v * (.983729 * v + .4329510) + .238081); return clamp(B * v, 0., 1.); }
#if FXAA
float tl(vec3 c){ float l = luma(c); return l / (1. + l); }
vec3 scene(vec2 uv){ // short edge smoothing on tonemapped luma
  vec3 m = safe(texture(tScene, uv).rgb); float a = tl(safe(texture(tScene, uv - uPx * .5).rgb)), b = tl(safe(texture(tScene, uv + uPx * vec2(.5, -.5)).rgb)), c = tl(safe(texture(tScene, uv + uPx * vec2(-.5, .5)).rgb)), d = tl(safe(texture(tScene, uv + uPx * .5).rgb)), l = tl(m);
  float mn = min(l, min(min(a, b), min(c, d))), mx = max(l, max(max(a, b), max(c, d))); if (mx - mn < max(.02, mx * .1)) return m;
  vec2 g = vec2(-((a + b) - (c + d)), (a + c) - (b + d)); float rd = max((a + b + c + d) * .03, .008); g = clamp(g / (min(abs(g.x), abs(g.y)) + rd), -6., 6.) * uPx;
  vec3 p = .5 * (safe(texture(tScene, uv - g * .1667).rgb) + safe(texture(tScene, uv + g * .1667).rgb)), q = p * .5 + .25 * (safe(texture(tScene, uv - g * .5).rgb) + safe(texture(tScene, uv + g * .5).rgb));
  float lq = tl(q); return lq < mn || lq > mx ? p : q; }
#else
vec3 scene(vec2 uv){ return safe(texture(tScene, uv).rgb); }
#endif
void main(){
  vec2 uv = vUv, cc = vUv - .5; float r2 = dot(cc, cc), ca = uChroma * r2 * 2.;
  if (uWave.w > 0.) { // ripple of bent air running out from a hit
    vec2 d = (uv - uWave.xy) * vec2(uAspect, 1.); float l = length(d), x = (l - uWave.z) / .055, b = exp(-x * x) * uWave.w; uv -= d / max(l, 1e-3) * b * .022 * vec2(1. / uAspect, 1.); ca += b * .4; }
  vec3 c = scene(uv);
#ifdef FLY
  if (uStreak > 0.) { float e = smoothstep(.12, .42, r2) * uStreak; // fly mode: a slight smear toward the centre at the edges, for speed
    if (e > .01) { vec2 q = cc * .022 * e; c = mix(c, (c + safe(texture(tScene, uv - q).rgb) + safe(texture(tScene, uv - q * 2.).rgb)) / 3., min(e * 1.5, 1.)); } }
#endif
  if (ca > .02) { vec2 e = cc * ca * .02; c.r = safe(texture(tScene, uv + e).rgb).r; c.b = safe(texture(tScene, uv - e).rgb).b; }
#if DOFON
  if (uDofOn > 0.) { vec4 f = texture(tDof, uv); c = mix(c, f.rgb, smoothstep(.04, .3, f.a)); }
#endif
#if LEVEL > 0
  vec3 bl = safe(texture(tBloom, uv).rgb); c += bl * uBloom;
  if (uRays > 0.) { float ry = max(texture(tRays, uv).r, 0.) * uRays; c = c * (1. - .22 * min(ry, 1.)) + uRayCol * ry; }
#endif
  // grade, still linear: cool the shadows, warm the lights, stronger around sunset
  c *= uExpo; float l = luma(c), sh = 1. / (1. + l * 7.), hi = l / (l + .55);
  vec3 cool = mix(vec3(.93, 1.0, 1.07), vec3(.84, .99, 1.16), max(uDusk, uNight * .85)), warm = mix(vec3(1.03, 1.0, .955), vec3(1.09, .985, .88), uDusk * (1. - uNight * .7));
  c *= mix(vec3(1.), cool, sh) * mix(vec3(1.), warm, hi); c += vec3(.0012, .0022, .0044) * (1. + 1.6 * uNight) * sh;
  c = mix(vec3(luma(c)), c, 1.08 + .08 * uDusk - .04 * uNight);
  c *= 1. - r2 * mix(.5, .75, max(uNight, uChroma)); // vignette
  c = aces(max(c, 0.) * 1.45);
  c = mix(c * 12.92, 1.055 * pow(max(c, 1e-5), vec3(1. / 2.4)) - .055, step(.0031308, c)); // linear -> sRGB, the only place
  float n = ign(gl_FragCoord.xy + uSeed), n2 = ign(gl_FragCoord.yx + uSeed * 1.7 + 31.); // dither kills bands, a whisper of grain on top
  c += (n + n2 - 1.) * (1.2 + 2.2 * (1. - luma(c))) / 255.;
  o = vec4(c, 1.);
}`;

export function createPost(ctx) {
  const R = ctx.renderer, U = ctx.U, gl = R.getContext();
  const hdr = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
  const type = hdr ? THREE.HalfFloatType : THREE.UnsignedByteType;
  const fsScene = new THREE.Scene(), fsCam = new THREE.Camera(), tri = new THREE.BufferGeometry();
  fsScene.matrixAutoUpdate = false; fsScene.matrixWorldAutoUpdate = false;
  tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const mesh = new THREE.Mesh(tri); mesh.frustumCulled = false; fsScene.add(mesh);
  const v2 = () => new THREE.Vector2();
  const S = { uSun: { value: new THREE.Vector3() }, uAspect: { value: 1 }, uNF: { value: v2() }, uRays: { value: 0 }, tDepth: { value: null } };
  const mk = (fs, uniforms, add = false, defines) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VS, fragmentShader: fs, uniforms, defines: defines || {}, depthTest: false, depthWrite: false, toneMapped: false, fog: false,
    blending: add ? THREE.CustomBlending : THREE.NoBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }); // alpha of level 0 keeps the ray mask
  const mBright = mk(BRIGHT, { tScene: { value: null }, tDepth: S.tDepth, uNF: S.uNF, uPx: { value: v2() }, uThr: { value: 1 }, uRays: S.uRays, uSun: S.uSun, uAspect: S.uAspect });
  const mDown = mk(DOWN, { tSrc: { value: null }, uPx: { value: v2() } });
  const mUp = mk(UP, { tSrc: { value: null }, uPx: { value: v2() }, uGain: { value: 0.8 } }, true);
  const mRays = mk(RAYS, { tSrc: { value: null }, uSun: S.uSun, uStep: { value: 0 }, uFirst: { value: 1 } });
  const mDof = mk(DOF, { tScene: { value: null }, tDepth: S.tDepth, uNF: S.uNF, uPx: { value: v2() }, uDof: { value: new THREE.Vector4() } });
  const C = { tScene: { value: null }, tBloom: { value: null }, tRays: { value: null }, tDof: { value: null }, uPx: { value: v2() }, uAspect: S.uAspect, uExpo: { value: 1 }, uDusk: U.uDusk, uNight: U.uNight, uSeed: { value: 0 }, uChroma: { value: 0 },
    uStreak: { value: 0 }, uWave: { value: new THREE.Vector4(0, 0, 0, 0) }, uBloom: { value: 0 }, uRays: S.uRays, uRayCol: { value: new THREE.Color() }, uDofOn: { value: 0 } };
  const comps = CFG.map((c) => mk(COMPOSITE, C, false, { LEVEL: c.mips ? 1 : 0, FXAA: c.fxaa ? 1 : 0, DOFON: c.dof ? 1 : 0 })); // compiled on first use only

  let flyDof = false, flyComp = null; // fly mode's own composite (soft background + edge streaks), made on first use: hunt never compiles it
  let tier = clamp(ctx.tier ?? 2, 0, 3), W = 0, H = 0, main = null, mips = [], rayA = null, rayB = null, dofT = null, built = -1;
  const small = (w, h) => new THREE.WebGLRenderTarget(Math.max(1, w), Math.max(1, h), { type, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false });
  function free() {
    if (main) { main.depthTexture?.dispose(); main.dispose(); main = null; }
    for (const m of mips) m.dispose(); mips = [];
    rayA?.dispose(); rayB?.dispose(); dofT?.dispose(); rayA = rayB = dofT = null;
    C.tScene.value = C.tBloom.value = C.tRays.value = C.tDof.value = S.tDepth.value = null; built = -1;
  }
  function build() {
    free(); const c = CFG[tier];
    main = new THREE.WebGLRenderTarget(W, H, { type, samples: c.msaa, depthBuffer: true, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false });
    main.texture.name = 'skyward-hdr';
    if (c.depth) { main.depthTexture = new THREE.DepthTexture(W, H, THREE.UnsignedIntType); S.tDepth.value = main.depthTexture; }
    if (c.mips) {
      let w = Math.ceil(W / c.div), h = Math.ceil(H / c.div);
      for (let i = 0; i <= c.mips && Math.min(w, h) >= 2; i++) { mips.push(small(w, h)); w = Math.ceil(w / 2); h = Math.ceil(h / 2); }
      C.tBloom.value = mips[0].texture;
    }
    if (c.rays) { const w = Math.ceil(W / 4), h = Math.ceil(H / 4); rayA = small(w, h); rayB = small(w, h); C.tRays.value = rayB.texture; }
    const fly = flyDof && tier >= 2;
    if (fly) flyComp ||= mk(COMPOSITE, C, false, { LEVEL: 1, FXAA: 0, DOFON: 1, FLY: 1 });
    if (c.dof || fly) { dofT = small(Math.ceil(W / 2), Math.ceil(H / 2)); C.tDof.value = dofT.texture; }
    C.tScene.value = mBright.uniforms.tScene.value = mDof.uniforms.tScene.value = main.texture;
    C.uPx.value.set(1 / W, 1 / H); S.uAspect.value = W / H; built = tier;
    // start compiling every pass now, so the first ray or focus blur does not hitch
    const old = R.getRenderTarget();
    if (c.mips) { R.setRenderTarget(mips[0]); for (const m of c.dof || fly ? [mBright, mDown, mUp, mRays, mDof] : [mBright, mDown, mUp, mRays]) { mesh.material = m; R.compile(fsScene, fsCam); } }
    R.setRenderTarget(null); mesh.material = comps[tier]; R.compile(fsScene, fsCam);
    if (fly) { mesh.material = flyComp; R.compile(fsScene, fsCam); }
    R.setRenderTarget(old);
    mBright.uniforms.uPx.value.set(c.div / 4 / W, c.div / 4 / H); mDof.uniforms.uPx.value.set(1 / W, 1 / H);
  }
  function setSize(w, h, pr = 1) { const a = Math.max(2, Math.floor(w * pr)), b = Math.max(2, Math.floor(h * pr)); if (a !== W || b !== H) { W = a; H = b; built = -1; } }
  function setTier(t) { t = clamp(t | 0, 0, 3); if (t !== tier) { tier = t; built = -1; } }

  /** Fly mode asks for its soft background. Tier 2 and up; builds the extra shaders now, so the first zoom has no hitch. */
  function enableDof(b) { b = !!b; if (b === flyDof) return; flyDof = b; built = -1; if (b && W > 1 && H > 1) build(); }

  const stats = { passes: 0 };
  function pass(m, target, add) { mesh.material = m; R.autoClear = !add; R.setRenderTarget(target); R.render(fsScene, fsCam); stats.passes++; }

  const p4 = new THREE.Vector4(), v3 = new THREE.Vector3(), dbs = v2(), hitP = new THREE.Vector3(), oldClear = new THREE.Color();
  let waveT = 9, waveS = 0, dof = 0, chroma = 0, power = 0, frame = 0;
  const offs = [], on = (n, f) => { const o = ctx.bus?.on?.(n, f); if (typeof o === 'function') offs.push(o); };
  on('hit', (e) => { if (!e?.pos || ctx.reduced) return; hitP.copy(e.pos); waveT = 0; waveS = 0.35 + 0.65 * (e.score || 1) / 10; });
  on('beacon', (e) => { if (!e?.pos || ctx.reduced) return; hitP.copy(e.pos); waveT = 0; waveS = 1.3; });
  on('draw', (e) => { power = e?.power || 0; }); on('release', () => { power = 0; }); on('cancel', () => { power = 0; });
  const tw = (k, d) => { const v = ctx.tw?.(k); return typeof v === 'number' && v === v ? v : d; };

  function render(dt = 0.016) {
    R.getDrawingBufferSize(dbs); // the real canvas wins, so a missed setSize call can never stretch the picture
    if (dbs.x > 1 && dbs.y > 1 && (dbs.x !== W || dbs.y !== H)) { W = dbs.x; H = dbs.y; built = -1; }
    if (W < 2 || H < 2) return;
    if (built !== tier) build();
    const rdt = ctx.rdt > 0 ? ctx.rdt : dt; // screen effects run on real time, also in slow motion
    const cfg = CFG[tier], cam = ctx.camera, oldAuto = R.autoClear, oldInfo = R.info.autoReset, oldTarget = R.getRenderTarget(), night = U.uNight.value, dusk = U.uDusk.value;
    R.info.autoReset = false; R.info.reset(); stats.passes = 0; // draw call and triangle counts cover the whole frame
    cam.updateMatrixWorld();

    // sun on screen, and how strong the rays may be
    let rays = 0;
    if (cfg.rays) {
      const sd = U.uSunDir.value; p4.set(sd.x, sd.y, sd.z, 0).applyMatrix4(cam.matrixWorldInverse); const facing = -p4.z; p4.applyMatrix4(cam.projectionMatrix);
      if (facing > 0.05) { const x = p4.x / p4.w, y = p4.y / p4.w, out = Math.max(Math.abs(x), Math.abs(y)); rays = clamp((1.7 - out) / 0.8, 0, 1) * clamp((facing - 0.05) * 4, 0, 1) * (0.42 + 0.5 * dusk) * (1 - 0.65 * night) * tw('rays', 1); S.uSun.value.set(x * 0.5 + 0.5, y * 0.5 + 0.5, facing); }
      if (rays < 0.004) rays = 0;
      const c = U.uSunCol.value, m = Math.max(c.r, c.g, c.b, 1e-3); C.uRayCol.value.setRGB(0.25 + 0.75 * c.r / m, 0.2 + 0.75 * c.g / m, 0.15 + 0.75 * c.b / m);
    }
    S.uRays.value = rays;
    // focus blur
    const st = ctx.state, fly = flyDof && tier >= 2 && ctx.mode === 'fly' ? ctx.fly : null, bullet = fly && !ctx.reduced ? clamp(fly.bullet || 0, 0, 1) : 0;
    const want = fly ? bullet : cfg.dof && ctx.mode !== 'fly' ? (st === 'impact' ? 1 : st === 'aim' && power > 0.1 ? 0.6 * power : 0) : 0;
    C.uStreak.value = fly && !ctx.reduced ? clamp((fly.speed || 0) / 18, 0, 1.2) * (1 - bullet) * 0.8 : 0;
    dof += (want - dof) * Math.min(1, rdt * 6); if (dof < 0.02) dof = 0;
    main.resolveDepthBuffer = rays > 0 || dof > 0; // skip the depth copy when nothing reads it
    S.uNF.value.set(cam.near, cam.far);
    // slow motion fringe, hit ripple
    const slow = ctx.reduced ? 0 : clamp(1 - (ctx.timeScaleNow ?? ctx.timeScale ?? 1), 0, 1), wantC = ctx.reduced ? 0 : Math.max(fly ? slow * 0.5 : slow, st === 'ride' ? 0.55 : 0);
    chroma += (wantC - chroma) * Math.min(1, rdt * 8); C.uChroma.value = chroma < 0.02 ? 0 : chroma;
    waveT += rdt * 0.75; const w = C.uWave.value; w.w = 0;
    if (waveT < 0.8 && tier > 0) { v3.copy(hitP).applyMatrix4(cam.matrixWorldInverse); if (v3.z < -0.5) { const near = clamp(14 / -v3.z, 0.3, 1.4); v3.applyMatrix4(cam.projectionMatrix); const k = waveT / 0.8; w.set(v3.x * 0.5 + 0.5, v3.y * 0.5 + 0.5, (1 - (1 - k) * (1 - k)) * 0.75 * near, waveS * near * (1 - k) * (1 - k)); } }
    C.uExpo.value = 1 + 0.12 * dusk + 0.4 * night; // admin default, eyes adapt at night
    C.uBloom.value = tw('bloom', 1) * (0.4 + 0.2 * dusk + 0.25 * night) * (cfg.div === 2 ? 0.8 : 1);
    C.uSeed.value = (++frame % 64) * 5.588238;

    // scene
    R.autoClear = true; R.setRenderTarget(main); R.render(ctx.scene, cam);
    // fullscreen work never needs shadows re-rendered or a clear colour
    const sh = R.shadowMap.autoUpdate; R.shadowMap.autoUpdate = false; R.getClearColor(oldClear); const oldA = R.getClearAlpha(); R.setClearColor(0x000000, 0);
    const glow = mips.length > 0 && (C.uBloom.value > 0 || rays > 0);
    if (glow) {
      pass(mBright, mips[0]);
      if (rays > 0) { // before the up passes, reading the mask in alpha
        const u = mRays.uniforms; u.tSrc.value = mips[0].texture; u.uStep.value = 0.8 / 49; u.uFirst.value = 1; u.uStep.value *= 7; pass(mRays, rayA);
        u.tSrc.value = rayA.texture; u.uStep.value = 0.8 / 49; u.uFirst.value = 0; pass(mRays, rayB);
      }
      if (C.uBloom.value > 0) {
        for (let i = 1; i < mips.length; i++) { const s = mips[i - 1]; mDown.uniforms.tSrc.value = s.texture; mDown.uniforms.uPx.value.set(1 / s.width, 1 / s.height); pass(mDown, mips[i]); }
        for (let i = mips.length - 1; i > 0; i--) { const s = mips[i]; mUp.uniforms.tSrc.value = s.texture; mUp.uniforms.uPx.value.set(0.5 / s.width, 0.5 / s.height); mUp.uniforms.uGain.value = i === mips.length - 1 ? 0.7 : 0.82; pass(mUp, mips[i - 1], true); }
      }
    }
    C.uDofOn.value = dof;
    if (dof > 0) {
      const d = mDof.uniforms.uDof.value; let f = 30;
      if (ctx.focus) f = v3.copy(ctx.focus).applyMatrix4(cam.matrixWorldInverse).z * -1;
      if (fly) d.set(Math.max(1.5, f), 0.2 * dof, 1.1 * dof, H * 0.006); else if (st === 'impact') d.set(Math.max(1.5, f), 0.3 * dof, 0.55 * dof, H * 0.0065); else d.set(2.2, 1.6 * dof, 0, H * 0.009); // while aiming only what is right at the lens goes soft, the target stays sharp
      pass(mDof, dofT);
    }
    pass(fly ? flyComp : comps[tier], null);
    R.shadowMap.autoUpdate = sh; R.setClearColor(oldClear, oldA); R.autoClear = oldAuto; R.setRenderTarget(oldTarget); R.info.autoReset = oldInfo;
  }
  function dispose() { free(); tri.dispose(); for (const m of [mBright, mDown, mUp, mRays, mDof, ...comps, ...(flyComp ? [flyComp] : [])]) m.dispose(); for (const f of offs) f(); }
  return { render, setSize, setTier, enableDof, dispose, stats, get target() { return main; } };
}

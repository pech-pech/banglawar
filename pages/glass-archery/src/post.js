// Post processing (owner O). Scene -> HalfFloat target (MSAA, resolved depth) -> light shafts (api.vol) -> bloom -> one film pass.
// Every step is optional: no vol, no half-float, no MSAA, tier 0 all end in the same film pass.
import * as THREE from 'three';
import { OUTDOOR, NEW_WORLD, WORLD } from './layout.js';

const MIPS = 5;
// Optional in WORLD.grade: bloom = share of the normal bloom (1), black = light taken off the darks, for skies that must stay black (0).
// The grade of this level. New worlds: from the WORLD record. low = how much a low camera deepens the darks (night worlds have few to spare).
const n4 = (v) => { const s = String(+v.toFixed(4)); return s.includes('.') ? s : s + '.'; }, v4 = (a) => a.map(n4).join(', ');
const NIGHT = NEW_WORLD && WORLD.sky.mid[1] < 0.2, G = NEW_WORLD ? WORLD.grade : null;
const GRADE = G ? { vig: `${n4(G.vig)} * smoothstep(.35`, low: NIGHT ? '.06' : '.16', sh: v4(G.sh), hl: v4(G.hl), sat: n4(G.sat), exp: ` * ${n4(G.exp)}` }
  : OUTDOOR ? { vig: '.24 * smoothstep(.35', low: '.18', sh: '.88, .98, 1.04', hl: '1.03, 1.0, .95', sat: '1.14', exp: '' }
    : { vig: '.34 * smoothstep(.25', low: '.32', sh: '.66, .72, .98', hl: '1.05, 1.0, .92', sat: '1.08', exp: '' };
const VERT = `in vec3 position; out vec2 vUv; void main(){ vUv = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }`;
const HEAD = /* glsl */`precision highp float; precision highp int; precision highp sampler2D;
in vec2 vUv; out vec4 o;
float lum(vec3 c){ return dot(c, vec3(.2126, .7152, .0722)); }
vec3 safe(vec3 c){ float s = c.r + c.g + c.b; return (s > -1e4 && s < 2e5) ? clamp(c, 0., 60.) : vec3(0.); }   // NaN fails both tests
`;

const PRE = HEAD + /* glsl */`
uniform sampler2D uTex, uVol; uniform vec2 uPx; uniform float uVolOn, uThr;
vec3 tap(vec2 d){ return safe(textureLod(uTex, vUv + d * uPx, 0.).rgb); }
void main(){
  vec3 a = tap(vec2(-1.)), b = tap(vec2(1., -1.)), c = tap(vec2(-1., 1.)), d = tap(vec2(1.));
  float wa = 1. / (1. + lum(a)), wb = 1. / (1. + lum(b)), wc = 1. / (1. + lum(c)), wd = 1. / (1. + lum(d));   // stops fireflies from sparks
  vec3 s = (a * wa + b * wb + c * wc + d * wd) / (wa + wb + wc + wd);
  if (uVolOn > 0.) s += safe(textureLod(uVol, vUv, 0.).rgb) * uVolOn * .6;
  float l = max(s.r, max(s.g, s.b)), k = clamp(l - uThr + .3, 0., .6); k = k * k / 1.2;
  o = vec4(s * max(k, l - uThr) / max(l, 1e-4), 1.);
}`;
const DOWN = HEAD + /* glsl */`
uniform sampler2D uTex; uniform vec2 uPx;
void main(){ vec3 s = textureLod(uTex, vUv, 0.).rgb * 4.;
  s += textureLod(uTex, vUv + uPx * vec2(-1.), 0.).rgb + textureLod(uTex, vUv + uPx * vec2(1.), 0.).rgb + textureLod(uTex, vUv + uPx * vec2(1., -1.), 0.).rgb + textureLod(uTex, vUv + uPx * vec2(-1., 1.), 0.).rgb;
  o = vec4(s / 8., 1.); }`;
const UP = HEAD + /* glsl */`
uniform sampler2D uTex, uAdd; uniform vec2 uPx; uniform float uMix;
#define T(x, y) textureLod(uTex, vUv + uPx * vec2(x, y), 0.).rgb
void main(){ vec3 s = T(-2., 0.) + T(2., 0.) + T(0., -2.) + T(0., 2.) + 2. * (T(-1., -1.) + T(1., -1.) + T(-1., 1.) + T(1., 1.));
  o = vec4(textureLod(uAdd, vUv, 0.).rgb + s / 12. * uMix, 1.); }`;

const COC = /* glsl */`
uniform sampler2D uDepth; uniform mat4 uProjInv; uniform vec2 uFocus;                  // focus distance, strength
float viewZ(vec2 uv){ vec4 p = uProjInv * vec4(uv * 2. - 1., textureLod(uDepth, uv, 0.).r * 2. - 1., 1.); return -p.z / p.w; }
float coc(float z){ return clamp((abs(z - uFocus.x) - uFocus.x * .2) / max(z, .3), 0., 1.) * uFocus.y; }
`;
const DOF = HEAD + COC + /* glsl */`
uniform sampler2D uTex; uniform vec2 uPx;                                              // uPx = blur radius in uv
void main(){
  float zc = viewZ(vUv), cc = coc(zc); vec3 s = safe(textureLod(uTex, vUv, 0.).rgb); float w = 1.;
  for (int i = 1; i <= 22; i++) {
    float r = sqrt(float(i) / 22.), a = float(i) * 2.39996; vec2 uv = vUv + vec2(cos(a), sin(a)) * r * uPx;
    float z = viewZ(uv), c = coc(z), k = smoothstep(r - .15, r + .1, z > zc ? min(c, cc) : c); // a sharp near edge never bleeds out
    vec3 t = safe(textureLod(uTex, uv, 0.).rgb); s += t * k; w += k;
  }
  o = vec4(s / w, 1.);
}`;

const FILM = HEAD + COC + /* glsl */`
uniform sampler2D uTex, uBloom, uVol, uDof;
uniform vec4 uDisc[4], uDiscX[4], uDiscY[4];
uniform mat4 uCamW; uniform vec3 uCam; uniform vec2 uRes, uVolRes, uCtr;
uniform float uBloomK, uVolOn, uSlow, uExp, uSeed, uAspect, uLow;
vec3 shafts(float z){                                                                  // depth-aware upsample
  vec2 p = vUv * uVolRes - .5, f = fract(p); ivec2 b = ivec2(floor(p)), m = ivec2(uVolRes) - 1; vec3 s = vec3(0.); float w = 0.;
  for (int i = 0; i < 4; i++) { ivec2 k = ivec2(i & 1, i >> 1); vec4 t = texelFetch(uVol, clamp(b + k, ivec2(0), m), 0);
    float q = (k.x == 1 ? f.x : 1. - f.x) * (k.y == 1 ? f.y : 1. - f.y) + .02; q *= 1. / (.02 + abs(t.a - z) / (z + .1)); s += t.rgb * q; w += q; }
  return safe(s / max(w, 1e-5));
}
float discMask(vec3 rd, float tm){                                                     // 1 on a standing, visible disc
  float m = 0.;
  for (int i = 0; i < 4; i++) { float on = uDiscY[i].w; if (on < .01) continue;
    vec3 n = cross(uDiscY[i].xyz, uDiscX[i].xyz); float dn = dot(rd, n); if (abs(dn) < .02) continue;
    float t = dot(uDisc[i].xyz - uCam, n) / dn; if (t < 0. || t > tm + .35) continue;
    vec3 q = uCam + rd * t - uDisc[i].xyz; m = max(m, smoothstep(1.06, .98, length(q) / max(uDisc[i].w, .01)) * min(on, 1.)); }
  return m;
}
vec3 curve(vec3 x){ return clamp(x * (2.51 * x + .03) / (x * (2.43 * x + .59) + .14), 0., 1.); }
vec3 film(vec3 c){                                                                     // half per channel, half by luminance: glass keeps its hue
  vec3 a = curve(c); float l = lum(c); vec3 b = c * (curve(vec3(l)).r / max(l, 1e-4)); float over = max(b.r, max(b.g, b.b));
  b = over > 1. ? mix(b / over, vec3(1.), clamp((over - 1.) * .12, 0., .6)) : b; return mix(a, b, .4);
}
float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
void main(){
  vec2 e = vUv - .5; float r2 = dot(e * vec2(min(uAspect, 1.), min(1. / uAspect, 1.)), e * vec2(min(uAspect, 1.), min(1. / uAspect, 1.))) * 4.;
  vec3 c = safe(textureLod(uTex, vUv, 0.).rgb); float disc = 0.;
  if (uSlow > .01) {                                                                   // slow motion: soft zoom blur and a hair of colour split at the rim
    vec2 d = vUv - uCtr; float k = smoothstep(.12, .75, length(d * vec2(uAspect, 1.) / max(uAspect, 1.))) * uSlow; d *= -.022 * k; vec3 s = c, w = vec3(1.);
    float j = hash(gl_FragCoord.xy) * .8;
    for (int i = 1; i <= 6; i++) { float t = (float(i) - j) / 6.; vec3 g = vec3(1.25 - t, .75, .25 + t); s += safe(textureLod(uTex, vUv + d * t, 0.).rgb) * g; w += g; }
    c = s / w;
  }
  if (uVolOn > 0. || uFocus.y > .01) {
    float z = viewZ(vUv);
    if (uFocus.y > .01) c = mix(c, safe(textureLod(uDof, vUv, 0.).rgb), smoothstep(.06, .3, coc(z)));
    if (uVolOn > 0.) {
      vec4 fp = uProjInv * vec4(vUv * 2. - 1., 1., 1.); vec3 vd = normalize(fp.xyz / fp.w);
      float hi = smoothstep(4., 10., uCam.y), m = discMask(normalize(mat3(uCamW) * vd), z / max(-vd.z, 1e-3));
      disc = m * hi; c = c * (1. + .1 * disc) + shafts(z) * uVolOn * (1. - m * mix(.4, .88, hi));   // READABILITY LAW: no veil over a disc
    }
  }
  if (uBloomK > 0.) c += safe(textureLod(uBloom, vUv, 0.).rgb) * uBloomK * (1. - .5 * disc);
  c *= uExp${GRADE.exp} * (1. - ${GRADE.vig}, 1.7, r2));
  // low and into the sun: deepen round a mid pivot, so dusk stone stays dark behind the glass
  if (uLow > 0.) c *= pow(max(lum(c), 1e-4) / .5, uLow * ${GRADE.low}) * (1. - .08 * uLow);
  // grade: teal-violet shade, amber light
  float l = lum(c), sh = 1. - smoothstep(0., .42, l), hl = smoothstep(.45, 1.8, l);
  c *= mix(vec3(1.), vec3(${GRADE.sh}), sh); c += vec3(.0008, .0008, .003) * sh; c *= mix(vec3(1.), vec3(${GRADE.hl}), hl);
  c = max(mix(vec3(lum(c)), c, ${GRADE.sat}), 0.);
${G?.black ? `  c *= smoothstep(0., ${n4(G.black * 4)}, lum(c) + ${n4(G.black)});                   // black point: only the deepest darks sink
` : ''}  c = film(c);
  c = mix(c * 12.92, 1.055 * pow(max(c, vec3(1e-6)), vec3(1. / 2.4)) - .055, step(.0031308, c));
  float n = hash(gl_FragCoord.xy + uSeed) + hash(gl_FragCoord.xy + uSeed + 71.3) - 1.;
  c += n * (1. / 255. + .014 * (1. - lum(c)) * smoothstep(0., .1, lum(c)));
  o = vec4(c, 1.);                                                                     // alpha 1: safe on a canvas with alpha too
}`;

// Asks the driver, not the spec sheet: builds the exact colour + depth pair, blits it, reads the error flag.
function probe(renderer) {
  const gl = renderer.getContext(), has = (n) => { try { return !!gl.getExtension(n); } catch { return false; } };
  const f32 = has('EXT_color_buffer_float'), f16 = has('EXT_color_buffer_half_float');
  const tryIt = (cf, type, df, dtype, want) => {
    const n = want ? Math.min(want, ...[cf, df].map((x) => { const s = gl.getInternalformatParameter(gl.RENDERBUFFER, x, gl.SAMPLES); return s?.length ? Math.max(...[...s].filter((v) => v <= want), 0) : 0; })) : 0;
    if (want && n < 2) return 0;
    for (let i = 0; i < 8 && gl.getError(); i++);
    const S = 8, T = gl.TEXTURE_2D, tex0 = gl.getParameter(gl.TEXTURE_BINDING_2D), rb0 = gl.getParameter(gl.RENDERBUFFER_BINDING), d0 = gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING), r0 = gl.getParameter(gl.READ_FRAMEBUFFER_BINDING);
    const tx = [gl.createTexture(), gl.createTexture()], fb = [gl.createFramebuffer(), gl.createFramebuffer()], rb = [gl.createRenderbuffer(), gl.createRenderbuffer()];
    let ok = true;
    tx.forEach((t, i) => { gl.bindTexture(T, t); gl.texStorage2D(T, 1, i ? df : cf, S, S); gl.texParameteri(T, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(T, gl.TEXTURE_MAG_FILTER, gl.NEAREST); });
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb[0]);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, T, tx[0], 0); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, T, tx[1], 0);
    ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    if (ok && n) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb[1]);
      rb.forEach((r, i) => { gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, i ? df : cf, S, S); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, i ? gl.DEPTH_ATTACHMENT : gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, r); });
      ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
      if (ok) { gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, fb[0]); gl.blitFramebuffer(0, 0, S, S, 0, 0, S, S, gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT, gl.NEAREST); }
    }
    ok = ok && gl.getError() === gl.NO_ERROR;
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, d0); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, r0); gl.bindRenderbuffer(gl.RENDERBUFFER, rb0); gl.bindTexture(T, tex0);
    fb.forEach((x) => gl.deleteFramebuffer(x)); rb.forEach((x) => gl.deleteRenderbuffer(x)); tx.forEach((x) => gl.deleteTexture(x));
    return ok ? Math.max(1, n) : 0;
  };
  const out = { hdr: false, type: THREE.UnsignedByteType, depth: false, depthType: THREE.UnsignedIntType, samples: 0 };
  try {
    if (f32 || f16) for (const [df, dt] of [[gl.DEPTH_COMPONENT24, THREE.UnsignedIntType], [gl.DEPTH_COMPONENT32F, THREE.FloatType], [gl.DEPTH_COMPONENT16, THREE.UnsignedShortType]]) {
      if (!tryIt(gl.RGBA16F, gl.HALF_FLOAT, df, dt, 0)) continue;
      const n = tryIt(gl.RGBA16F, gl.HALF_FLOAT, df, dt, 4);
      if (!out.hdr || n > 1) Object.assign(out, { hdr: true, type: THREE.HalfFloatType, depth: true, depthType: dt, samples: n > 1 ? n : 0 });
      if (n > 1) break;
    }
    if (!out.hdr) { const n = tryIt(gl.RGBA8, gl.UNSIGNED_BYTE, gl.DEPTH_COMPONENT24, THREE.UnsignedIntType, 4); out.samples = n > 1 ? n : 0; }
  } catch (e) { console.warn('[glass] post probe', e); }
  return out;
}

export function createPost(ctx) {
  const { renderer, scene, U } = ctx, caps = probe(renderer);
  const tw = (k, d) => { const v = ctx.tw?.(k); return Number.isFinite(v) ? v : d; };
  let tier = ctx.tier ?? 2, main = null, W = 0, H = 0, slow = 0, deep = 0, dof = 0, tail = 0, focusZ = 12, volBad = false, frame = 0;
  const V2 = () => new THREE.Vector2(), size = V2(), v3 = new THREE.Vector3(), zero = () => ({ value: null });

  const tri = new THREE.BufferGeometry();
  tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const quad = new THREE.Mesh(tri), qcam = new THREE.Camera(); quad.frustumCulled = false;
  const mat = (fragmentShader, uniforms) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VERT, fragmentShader, uniforms, depthTest: false, depthWrite: false, blending: THREE.NoBlending });
  const uDepth = zero(), uProjInv = { value: new THREE.Matrix4() }, uFocus = { value: V2() }, uVol = zero(), uVolOn = { value: 0 };
  const v4s = () => ({ value: [0, 1, 2, 3].map(() => new THREE.Vector4()) });
  const pre = mat(PRE, { uTex: zero(), uVol, uVolOn, uPx: { value: V2() }, uThr: { value: caps.hdr ? 1.05 : 0.8 } });
  const down = mat(DOWN, { uTex: zero(), uPx: { value: V2() } });
  const up = mat(UP, { uTex: zero(), uAdd: zero(), uPx: { value: V2() }, uMix: { value: 1 } });
  const dofM = mat(DOF, { uTex: zero(), uDepth, uProjInv, uFocus, uPx: { value: V2() } });
  const film = mat(FILM, { uTex: zero(), uBloom: zero(), uDof: zero(), uVol, uVolOn, uDepth, uProjInv, uFocus,
    uDisc: U?.uDisc || v4s(), uDiscX: U?.uDiscX || v4s(), uDiscY: U?.uDiscY || v4s(), uCamW: { value: new THREE.Matrix4() }, uCam: { value: new THREE.Vector3() },
    uRes: { value: V2() }, uVolRes: { value: new THREE.Vector2(1, 1) }, uCtr: { value: new THREE.Vector2(0.5, 0.5) },
    uBloomK: { value: 0 }, uSlow: { value: 0 }, uExp: { value: 1.0 }, uSeed: { value: 0 }, uAspect: { value: 1 }, uLow: { value: 0 } });

  // A 1x1 stand-in, so no sampler is ever unbound (some mobile drivers warn or read junk)
  const black = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); black.needsUpdate = true;
  for (const m of [pre, down, up, dofM, film]) for (const k in m.uniforms) if (m.uniforms[k].value === null) m.uniforms[k].value = black;

  const small = () => { const r = new THREE.WebGLRenderTarget(4, 4, { type: caps.type, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); r.texture.generateMipmaps = false; return r; };
  const dn = Array.from({ length: MIPS }, small), us = Array.from({ length: MIPS - 1 }, small), dofT = small();

  const wantSamples = () => (tier >= 2 ? caps.samples : 0), wantDepth = () => tier > 0 && caps.depth;
  function ensure() {
    renderer.getDrawingBufferSize(size); const w = Math.floor(size.x), h = Math.floor(size.y); if (w < 1 || h < 1) return false;
    if (!main || main.samples !== wantSamples() || !!main.depthTexture !== wantDepth()) {
      // new target instead of a mutated one: sample count and depth format of both sides of the resolve always match
      if (main) { main.depthTexture?.dispose(); main.dispose(); }
      main = new THREE.WebGLRenderTarget(w, h, { type: caps.type, samples: wantSamples(), depthBuffer: true, stencilBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, storeMultisampledDepthBuffer: false });
      main.texture.generateMipmaps = false; main.texture.name = 'post.main';
      if (wantDepth()) { const d = new THREE.DepthTexture(w, h, caps.depthType); d.format = THREE.DepthFormat; d.minFilter = d.magFilter = THREE.NearestFilter; main.depthTexture = d; }
      main.resolveDepthBuffer = wantDepth();
      W = 0;
    }
    if (w !== W || h !== H) {
      W = w; H = h; main.setSize(w, h);
      let a = w, b = h;
      for (let i = 0; i < MIPS; i++) { a = Math.max(1, a >> 1); b = Math.max(1, b >> 1); dn[i].setSize(a, b); if (i < MIPS - 1) us[i].setSize(a, b); }
      dofT.setSize(Math.max(1, w >> 1), Math.max(1, h >> 1));
      film.uniforms.uRes.value.set(w, h); film.uniforms.uAspect.value = w / h;
    }
    return true;
  }
  function draw(m, rt) { quad.material = m; renderer.setRenderTarget(rt); renderer.render(quad, qcam); }
  function bloom(tex) {
    pre.uniforms.uTex.value = tex; pre.uniforms.uPx.value.set(1 / W, 1 / H); draw(pre, dn[0]);
    for (let i = 1; i < MIPS; i++) { const s = dn[i - 1]; down.uniforms.uTex.value = s.texture; down.uniforms.uPx.value.set(1 / s.width, 1 / s.height); draw(down, dn[i]); }
    let src = dn[MIPS - 1];
    for (let i = MIPS - 2; i >= 0; i--) {
      up.uniforms.uTex.value = src.texture; up.uniforms.uAdd.value = dn[i].texture; up.uniforms.uPx.value.set(0.5 / src.width, 0.5 / src.height); draw(up, us[i]); src = us[i];
    }
    return src.texture;
  }

  const api = {
    caps,
    get volReady() { return tier > 0 && caps.hdr && caps.depth && !volBad; },   // vol.js swaps to its beams when false
    setTier(t) { tier = t; },                                                  // targets follow on the next frame
    setSize() { ensure(); },                                                   // the drawing buffer is the truth, also checked every frame
    render(dt) {
      const cam = ctx.camera, d = Number.isFinite(dt) ? Math.min(Math.max(dt, 0), 0.1) : 1 / 60;
      const tone = renderer.toneMapping, auto = renderer.autoClear;
      if (!ensure()) return;
      renderer.toneMapping = THREE.NoToneMapping; renderer.autoClear = true;     // a full clear also spares tile GPUs the reload
      try {
        renderer.setRenderTarget(main); renderer.render(scene, cam);

        const k = 1 - Math.exp(-d * 7), ts = ctx.timeScale ?? 1;
        slow += ((tier > 0 && !ctx.reduced && ts < 0.4 ? 1 : 0) - slow) * k;
        deep += ((ts < 0.4 ? 1 : ctx.state === 'end' ? -0.8 : 0) - deep) * (1 - Math.exp(-d * (ts < 0.4 ? 14 : 2.5)));   // the last break: dusk drops so the coloured shards carry the picture
        dof += ((tier >= 3 && caps.depth && !ctx.hold && (ctx.state === 'menu' || ts < 0.3) ? 1 : 0) - dof) * k * 0.6;
        tail += ((ctx.hold ? 1 : 0) - tail) * (1 - Math.exp(-d * 12));                   // tail camera: the arrow is metres away, not twenty: less glow, no zoom blur
        if (ctx.focus) { v3.copy(ctx.focus).applyMatrix4(cam.matrixWorldInverse); if (v3.z < -0.3) focusZ += (-v3.z - focusZ) * k; }

        const f = film.uniforms, depth = main.depthTexture || null;
        uDepth.value = depth || black; uProjInv.value.copy(cam.projectionMatrixInverse);
        f.uCamW.value.copy(cam.matrixWorld); f.uCam.value.setFromMatrixPosition(cam.matrixWorld);
        cam.getWorldDirection(v3); { const y = f.uCam.value.y, t = THREE.MathUtils.smoothstep(y, 3.5, 9); f.uLow.value = U?.uSunDir ? (1 - t) * THREE.MathUtils.clamp(0.35 + v3.dot(U.uSunDir.value), 0, 1) * (1 + 1.25 * deep) : 0; }
        let vol = null;
        if (api.volReady && depth && ctx.api?.vol?.render) try { vol = ctx.api.vol.render(depth, W, H); } catch (e) { volBad = true; console.error('[glass] vol off', e); }
        uVol.value = vol?.texture || black; uVolOn.value = vol ? 1 : 0; if (vol) f.uVolRes.value.set(vol.w, vol.h);

        const bk = tier > 0 ? tw('bloom', 1) * (G?.bloom ?? 1) : 0;
        pre.uniforms.uThr.value = (caps.hdr ? 1.05 : 0.8) + tail * (caps.hdr ? 0.55 : 0.1);
        f.uBloom.value = bk > 0.001 ? bloom(main.texture) : black; f.uBloomK.value = bk * 0.2 * (1 - 0.5 * tail);

        uFocus.value.set(focusZ, depth && dof > 0.02 ? dof : 0);
        if (uFocus.value.y > 0) { const r = 0.009; dofM.uniforms.uTex.value = main.texture; dofM.uniforms.uPx.value.set(r * Math.min(1, H / W), r * Math.min(1, W / H)); draw(dofM, dofT); f.uDof.value = dofT.texture; }

        f.uTex.value = main.texture; f.uSlow.value = !ctx.hold && slow > 0.01 ? slow : 0;
        if (f.uSlow.value && ctx.focus) { v3.copy(ctx.focus).project(cam); if (v3.z < 1) f.uCtr.value.set(THREE.MathUtils.clamp(v3.x * 0.5 + 0.5, 0.2, 0.8), THREE.MathUtils.clamp(v3.y * 0.5 + 0.5, 0.2, 0.8)); }
        frame = (frame + 1) % 64; f.uSeed.value = ctx.reduced ? 0 : frame * 5.17;
        draw(film, null);
      } finally { renderer.setRenderTarget(null); renderer.toneMapping = tone; renderer.autoClear = auto; }
    },
    dispose() { main?.depthTexture?.dispose(); main?.dispose(); dn.concat(us, dofT).forEach((r) => r.dispose()); },
  };

  // Compile everything now: no hitch at the first slow-mo. RawShaderMaterial programs do not depend on the target.
  try { const s = new THREE.Scene(); for (const m of [pre, down, up, dofM, film]) { const q = new THREE.Mesh(tri, m); q.frustumCulled = false; s.add(q); } renderer.compile(s, qcam); } catch (e) { console.warn('[glass] post compile', e); }
  return api;
}

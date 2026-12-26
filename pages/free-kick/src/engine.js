// engine.js: renderer, post chain, frame loop, auto quality, device-loss re-init (contract section 5).
// createEngine is async (it awaits renderer.init()). Read eng.renderer each time: it is replaced after a device loss.
import * as THREE from 'three';
import {
  pass, rtt, renderOutput, uniform, uv, Fn, vec3, vec4, float, mix, dot, smoothstep, max, pow, luminance,
  interleavedGradientNoise, screenCoordinate,
} from 'three/tsl';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { dof } from 'three/addons/tsl/display/DepthOfFieldNode.js';

const TIERS = ['low', 'med', 'high'];
const SOFT_RE = /swiftshader|llvmpipe|softpipe|software|basic render/i;
const BLOOM = { strength: 0.55, radius: 0.45, threshold: 0.92 };
const LOW_RATE_MS = 500;                    // software rule: at most 2 frames a second outside a kick

// lift / gamma / gain work on the tone-mapped picture
const GRADES = {
  match: { lift: [0.004, 0.012, 0.028], gamma: [1.0, 1.01, 1.03], gain: [1.04, 1.01, 0.98], sat: 1.06, vig: 0.34, ca: 0.010 },
  replay: { lift: [0.000, 0.008, 0.020], gamma: [0.94, 0.95, 0.98], gain: [1.08, 1.02, 0.94], sat: 0.88, vig: 0.52, ca: 0.018 },
  menu: { lift: [0.006, 0.014, 0.042], gamma: [0.98, 1.0, 1.06], gain: [0.86, 0.90, 1.0], sat: 0.94, vig: 0.58, ca: 0.008 },
};

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const logged = new Set();
function logOnce(key, e) {
  const k = key + '|' + (e && e.message);
  if (logged.has(k)) return;
  logged.add(k);
  console.error('[fk engine] ' + key, e);
}

export async function createEngine({ canvas, T = {}, settings = {} } = {}) {
  const query = new URLSearchParams(typeof location === 'undefined' ? '' : location.search);
  const forceGL = query.get('gl') === '1' || !!settings.forceGL;
  const qParam = TIERS.includes(query.get('q')) ? query.get('q') : null;
  const motionQuery = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
  const isReduced = () => !!(settings.reducedMotion || (motionQuery && motionQuery.matches));

  async function makeRenderer() {
    const r = new THREE.WebGPURenderer({ canvas, antialias: true, powerPreference: 'high-performance', forceWebGL: forceGL });
    await r.init();
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1;
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFShadowMap; // PCFSoftShadowMap no longer exists in r188
    r.info.autoReset = false;              // post draws several passes: count the whole frame
    return r;
  }

  async function detectSoftware(r) {
    if (query.get('soft') === '0') return false;    // admin default: ?soft=0 / ?soft=1 override for tests
    if (query.get('soft') === '1') return true;
    try {
      if (r.backend.isWebGPUBackend) {
        let info = r.backend.device && r.backend.device.adapterInfo, fallback = false;
        if (!info && navigator.gpu) {
          const ad = await navigator.gpu.requestAdapter();
          if (!ad) return true;
          info = ad.info; fallback = !!ad.isFallbackAdapter;
        }
        if (!info) return false;
        return fallback || !!info.isFallbackAdapter || SOFT_RE.test([info.vendor, info.architecture, info.device, info.description].join(' '));
      }
      const gl = r.backend.gl;
      const x = gl.getExtension('WEBGL_debug_renderer_info');
      return SOFT_RE.test(String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER)));
    } catch (_) { return false; }
  }

  let renderer = await makeRenderer();
  let software = await detectSoftware(renderer);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(52, 1, 0.1, 600);
  camera.position.set(0, 2.4, 31);
  camera.lookAt(0, 1.2, 0);

  /* ------------------------------------------------------------ quality */
  function autoTier() {
    if (software) return 'low';
    const mem = (typeof navigator !== 'undefined' && navigator.deviceMemory) || 8;
    return mem <= 4 ? 'med' : 'high'; // admin default
  }
  function resolveTier(q) {
    if (TIERS.includes(q)) return q;
    return autoTier();
  }
  let quality = qParam || (software ? 'low' : resolveTier(settings.quality));
  let autoScale = 1;                 // 0.6..1, times min(dpr, 2)
  let lowRate = software;

  /* ------------------------------------------------------------ uniforms */
  const g0 = GRADES.match;
  let grade = g0;
  const U = {
    lift: uniform(new THREE.Vector3(...g0.lift)), gamma: uniform(new THREE.Vector3(...g0.gamma)),
    gain: uniform(new THREE.Vector3(...g0.gain)), sat: uniform(g0.sat), vig: uniform(g0.vig), ca: uniform(g0.ca),
    flash: uniform(0), mblur: uniform(0),
    focus: uniform(10), focal: uniform(6), bokeh: uniform(0),
  };
  const gradeV = { lift: new THREE.Vector3(), gamma: new THREE.Vector3(), gain: new THREE.Vector3() };
  let focusStrength = 0, bloomMul = 1;

  /* ------------------------------------------------------------ post chain */
  let post = null, postBroken = false;

  function disposePost() {
    if (!post) return;
    for (const n of post.nodes) { try { n.dispose && n.dispose(); } catch (_) { /* lost device */ } }
    post = null;
  }

  function buildPost() {
    disposePost();
    postBroken = false;
    try {
      const low = quality === 'low';
      const scenePass = pass(scene, camera, { samples: low ? 0 : 4 });
      post = { scenePass, nodes: [scenePass], sharp: null, soft: null, bloom: null };
      if (!low) {
        const b = bloom(scenePass.getTextureNode(), BLOOM.strength * bloomMul, BLOOM.radius, BLOOM.threshold);
        b.setResolutionScale(quality === 'high' ? 0.5 : 0.35);
        post.bloom = b;
        post.nodes.push(b);
      }
      post.sharp = makePipeline(scenePass.getTextureNode());
    } catch (e) { logOnce('post build failed, plain render', e); postBroken = true; }
  }

  function dofPipeline() {
    if (!post.soft) {
      const d = dof(post.scenePass, post.scenePass.getViewZNode(), U.focus, U.focal, U.bokeh);
      const t = rtt(d);
      post.nodes.push(d, t);
      post.soft = makePipeline(t);
    }
    return post.soft;
  }

  function makePipeline(src) {
    const low = quality === 'low';
    const bloomNode = post.bloom;
    const compose = Fn(() => {
      const st = uv();
      const d = st.sub(0.5);
      const r2 = dot(d, d);
      let col;
      if (low) {
        col = src.sample(st).rgb;
      } else {
        const ca = d.mul(r2.mul(U.ca));
        col = vec3(src.sample(st.sub(ca)).r, src.sample(st).g, src.sample(st.add(ca)).b);
        const mb = d.mul(U.mblur.mul(0.035)); // radial smear for fast camera moves; zero offset = no change
        col = col.add(src.sample(st.sub(mb)).rgb).add(src.sample(st.sub(mb.mul(2))).rgb).div(3);
      }
      if (bloomNode) col = col.add(bloomNode.rgb);
      col = col.mul(float(1).sub(smoothstep(0.08, 0.55, r2).mul(U.vig)));
      let c = renderOutput(vec4(col, 1), THREE.ACESFilmicToneMapping, THREE.SRGBColorSpace).rgb;
      c = c.mul(U.gain).add(U.lift.mul(c.oneMinus()));
      c = pow(max(c, vec3(0)), vec3(1).div(U.gamma));
      c = mix(vec3(luminance(c)), c, U.sat);
      c = mix(c, vec3(1, 0.98, 0.94), U.flash);
      c = c.add(interleavedGradientNoise(screenCoordinate.xy).sub(0.5).div(255)); // no banding in the night sky
      return vec4(c, 1);
    });
    const p = new THREE.RenderPipeline(renderer);
    p.outputColorTransform = false; // tone map and sRGB happen inside compose, before the grade
    p.outputNode = compose();
    post.nodes.push(p);
    return p;
  }

  const useDof = () => quality === 'high' && focusStrength > 0.001;

  /* ------------------------------------------------------------ size */
  const resizeFns = [], qualityFns = [], updates = [];
  let w = 0, h = 0, pr = 0;
  const dprCap = () => Math.min((typeof devicePixelRatio === 'number' && devicePixelRatio) || 1, 2);
  const scaleNow = () => (software ? 0.5 : autoScale);

  function resize(force) {
    const nw = Math.max(1, window.innerWidth), nh = Math.max(1, window.innerHeight); // the game canvas is full screen
    const npr = scaleNow() * dprCap();
    if (!force && nw === w && nh === h && npr === pr) return;
    const sizeChanged = nw !== w || nh !== h;
    w = nw; h = nh; pr = npr;
    renderer.setPixelRatio(pr);
    renderer.setSize(w, h);
    U.bokeh.value = focusStrength * 5 * pr;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    if (sizeChanged || force) for (const fn of resizeFns) { try { fn(w, h); } catch (e) { logOnce('onResize', e); } }
  }

  /* ------------------------------------------------------------ stats + auto quality */
  const stats = { fps: 0, ms: 0, p95: 0, drawCalls: 0, tris: 0, scale: scaleNow(), backend: '', quality };
  const backendName = () => (renderer.backend.isWebGPUBackend ? 'webgpu' : 'webgl2');
  const ring = new Float32Array(90), sorted = new Float32Array(90);
  let ringN = 0, ringI = 0, sinceEval = 0, slowFor = 0, fastFor = 0, settle = 3, cpuMs = 8;

  function resetGovernor() { ringN = ringI = 0; slowFor = fastFor = sinceEval = 0; settle = 2; }

  function measure(ms) {
    ring[ringI] = ms; ringI = (ringI + 1) % ring.length; if (ringN < ring.length) ringN++;
    sinceEval += ms / 1000;
    if (sinceEval < 0.5) return;
    const span = sinceEval; sinceEval = 0;
    let sum = 0;
    for (let i = 0; i < sorted.length; i++) { const v = i < ringN ? ring[i] : 0; sorted[i] = v; sum += v; }
    sorted.sort(); // zeros sort to the front
    stats.p95 = sorted[sorted.length - 1 - Math.floor(ringN * 0.05)];
    stats.ms = sum / Math.max(1, ringN);
    stats.fps = stats.ms > 0 ? 1000 / stats.ms : 0;
    if (software || lowRate) return;
    if (settle > 0) { settle -= span; return; }
    const slow = stats.p95 > 20;
    // admin default: on a 60 Hz screen the interval never goes under 12 ms, so spare CPU time counts as fast too
    const fast = stats.p95 < 12 || (stats.p95 < 17.8 && cpuMs < 7);
    slowFor = slow ? slowFor + span : 0;
    fastFor = fast ? fastFor + span : 0;
    if (slowFor >= 2 && autoScale > 0.6) { autoScale = Math.max(0.6, autoScale - 0.1); resize(false); resetGovernor(); }
    else if (fastFor >= 5 && autoScale < 1) { autoScale = Math.min(1, autoScale + 0.1); resize(false); resetGovernor(); }
  }

  /* ------------------------------------------------------------ draw + loop */
  let lost = false, running = false, timeScale = 1, time = 0, last = 0, lastDraw = 0, drawn = false, reinits = 0;

  function draw() {
    if (lost) return;
    renderer.info.reset();
    const t0 = performance.now();
    if (!post && !postBroken) buildPost();
    if (!postBroken) {
      try { (useDof() ? dofPipeline() : post.sharp).render(); }
      catch (e) { logOnce('post render failed, plain render', e); postBroken = true; }
    }
    if (postBroken) renderer.render(scene, camera);
    cpuMs += (performance.now() - t0 - cpuMs) * 0.1;
    drawn = true;
    stats.drawCalls = renderer.info.render.drawCalls;
    stats.tris = renderer.info.render.triangles;
    stats.scale = scaleNow();
    stats.backend = backendName();
    stats.quality = quality;
  }

  function renderOnce() {
    // pass, bloom and DoF run once per node frame: step it so a second draw inside one animation frame is not stale
    const nf = renderer._nodes && renderer._nodes.nodeFrame;
    if (nf) nf.update();
    draw();
  }

  function stepLook(dt) {
    const k = 1 - Math.exp(-dt * 6);
    U.lift.value.lerp(gradeV.lift.fromArray(grade.lift), k);
    U.gamma.value.lerp(gradeV.gamma.fromArray(grade.gamma), k);
    U.gain.value.lerp(gradeV.gain.fromArray(grade.gain), k);
    U.sat.value += (grade.sat - U.sat.value) * k;
    U.vig.value += (grade.vig - U.vig.value) * k;
    U.ca.value += ((isReduced() ? 0 : grade.ca) - U.ca.value) * k;
    U.flash.value = U.flash.value < 0.004 ? 0 : U.flash.value * Math.exp(-dt * 7);
  }

  function frame() {
    const now = performance.now();
    const ms = last ? now - last : 16.7;
    last = now;
    const real = Math.min(ms / 1000, 0.1);
    const dt = real * timeScale * (T.timeScale ?? 1);
    time += dt;
    for (let i = 0; i < updates.length; i++) { try { updates[i](dt, time); } catch (e) { logOnce('onUpdate', e); } }
    stepLook(real);
    if (lowRate) {
      if (now - lastDraw < LOW_RATE_MS) return;
      stats.ms = lastDraw ? now - lastDraw : LOW_RATE_MS;
      stats.fps = 1000 / stats.ms;
      stats.p95 = stats.ms;
    } else if (ms < 500) measure(ms);
    lastDraw = now;
    draw();
  }

  const hidden = () => typeof document !== 'undefined' && document.hidden;
  function loop(on) {
    last = 0; lastDraw = 0;
    renderer.setAnimationLoop(on ? frame : null);
  }
  function start() { if (running) return; running = true; resize(false); if (!hidden() && !lost) loop(true); }
  function stop() { running = false; loop(false); }
  function onVisibility() { if (running && !lost) { loop(!document.hidden); resetGovernor(); } }
  function onWinResize() { resize(false); lastDraw = 0; if (drawn && !running) renderOnce(); }
  document.addEventListener('visibilitychange', onVisibility);
  window.addEventListener('resize', onWinResize);

  /* ------------------------------------------------------------ device loss: one re-init */
  function watchLoss(r) {
    r.onDeviceLost = (info) => { if (r === renderer && !lost) recover(info); };
  }

  async function recover(info) {
    lost = true;
    const gl = !!renderer.backend.isWebGLBackend;
    // listen now: the browser can restore a WebGL context at any moment after the loss event
    const restored = gl ? new Promise((res) => {
      canvas.addEventListener('webglcontextrestored', res, { once: true });
      setTimeout(res, 4000);
    }) : sleep(300);
    console.warn('[fk engine] graphics device lost: ' + (info && info.message));
    loop(false);
    if (reinits >= 1) { console.warn('[fk engine] lost twice, giving up (reload the page)'); return; }
    reinits++;
    const old = renderer;
    // free while the context is still lost: deleting after the restore floods the console with warnings
    disposePost();
    try { Promise.resolve(old.dispose()).catch(() => {}); } catch (_) { /* already gone */ }
    await restored;
    try {
      const next = await makeRenderer();
      next.toneMappingExposure = old.toneMappingExposure;
      renderer = next;
      watchLoss(renderer);
      software = await detectSoftware(renderer);
      lost = false;
      resize(true);
      resetGovernor();
      for (const fn of qualityFns) { try { fn(quality); } catch (e) { logOnce('onQuality', e); } }
      if (running && !hidden()) loop(true);
      else renderOnce();
    } catch (e) { logOnce('re-init failed', e); }
  }
  watchLoss(renderer);

  /* ------------------------------------------------------------ public */
  function setQuality(q, force = false) {
    if (q !== 'auto' && !TIERS.includes(q)) return quality;
    // software rule: stays low unless the URL or an explicit force asks
    const next = software && !force ? (qParam || 'low') : resolveTier(q);
    if (next === quality) return quality;
    quality = stats.quality = next;
    autoScale = 1;
    disposePost();
    resize(false);
    resetGovernor();
    lastDraw = 0;
    for (const fn of qualityFns) { try { fn(quality); } catch (e) { logOnce('onQuality', e); } }
    return quality;
  }

  async function warmup() {
    if (software || lost) return false;
    try {
      if (!post && !postBroken) buildPost();
      if (post) await post.scenePass.compileAsync(renderer);
      else await renderer.compileAsync(scene, camera);
      if (post && quality === 'high') { // build the depth of field shaders too, so the first replay has no hitch
        const keep = focusStrength;
        focusStrength = 1; renderOnce(); focusStrength = keep;
        await sleep(0);
      }
      renderOnce();
      resetGovernor();
      return true;
    } catch (e) { logOnce('warmup', e); return false; }
  }

  let probe = null;
  async function readbackCheck() {
    try {
      if (!probe) {
        const c = document.createElement('canvas'); c.width = c.height = 48;
        probe = c.getContext('2d', { willReadFrequently: true });
      }
      for (let attempt = 0; attempt < 4; attempt++) {
        if (!lost) {
          renderOnce();
          probe.clearRect(0, 0, 48, 48);
          probe.drawImage(canvas, 0, 0, 48, 48); // same task as the draw, so the buffer is still there
          const d = probe.getImageData(0, 0, 48, 48).data;
          let lo = 765, hi = 0;
          for (let i = 0; i < d.length; i += 4) {
            const s = d[i] + d[i + 1] + d[i + 2];
            if (s < lo) lo = s;
            if (s > hi) hi = s;
          }
          if (hi - lo > 12) return true;
        }
        await sleep(150);
      }
    } catch (e) { logOnce('readbackCheck', e); }
    return false;
  }

  const eng = {
    THREE, scene, camera, canvas, stats,
    get renderer() { return renderer; },
    get backend() { return backendName(); },
    get quality() { return quality; },
    get softwareGPU() { return software; },
    get reduced() { return isReduced(); },
    get lost() { return lost; },
    get lowRate() { return lowRate; },
    set lowRate(v) { if (lowRate !== !!v) { lowRate = !!v; lastDraw = 0; resetGovernor(); } },
    get timeScale() { return timeScale; },
    setQuality,
    onUpdate(fn) { updates.push(fn); return () => { const i = updates.indexOf(fn); if (i >= 0) updates.splice(i, 1); }; },
    onResize(fn) { resizeFns.push(fn); try { fn(w, h); } catch (e) { logOnce('onResize', e); } },
    onQuality(fn) { qualityFns.push(fn); },
    start, stop, renderOnce, stepLook, warmup, readbackCheck,
    setTimeScale(s) { timeScale = Math.max(0, +s || 0); },
    post: {
      setFocus(dist, strength) {
        focusStrength = clamp(+strength || 0, 0, 1);
        if (dist > 0) { U.focus.value = dist; U.focal.value = Math.max(2.5, dist * 0.6); }
        U.bokeh.value = focusStrength * 5 * pr;
      },
      // v is a multiplier of the built-in bloom (1 = normal, 0 = off)  // admin default
      setBloom(v) { bloomMul = Math.max(0, +v || 0); if (post && post.bloom) post.bloom.strength.value = BLOOM.strength * bloomMul; },
      setGrade(name) { grade = GRADES[name] || GRADES.match; },
      flash(v = 1) { U.flash.value = clamp(+v || 0, 0, 1) * (isReduced() ? 0.2 : 0.85); },
      setMotionBlur(v) { U.mblur.value = isReduced() ? 0 : clamp(+v || 0, 0, 1); },
    },
    dispose() {
      stop();
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('resize', onWinResize);
      disposePost();
      renderer.dispose();
    },
  };
  resize(true);
  return eng;
}

// Engine (owner E): context object, clock, frame loop, quality governor, test hooks.
// No THREE import here (main.js passes it in), so the pure parts load in plain node.
import * as L from './layout.js';
import { get } from './config.js';
import { save } from './save.js';

/* ------------------------------------------------------------------ pure: quality ladder + governor */

export const QUALITY = ['auto', 'low', 'mid', 'high', 'max'];

/** Steps from cheapest to dearest: pixel ratio first, then tier. lockTier null = tier may move (auto). */
export function buildLadder(quality, dpr, lockTier = null) {
  const cap = (m) => Math.max(0.6, Math.min(dpr || 1, m));
  if (quality === 'max' && lockTier == null) return [{ tier: 3, pr: cap(2.5) }];
  const steps = (tier, list, top) => {
    const m = cap(top), a = list.filter((p) => p < m - 0.05);
    a.push(m); return a.map((pr) => ({ tier, pr }));
  };
  const all = [0.6, 0.75, 0.9, 1.05, 1.25, 1.5, 1.75];
  if (lockTier != null) return steps(lockTier, all, quality === 'max' ? 2.5 : quality === 'auto' ? 1.5 : 2);
  if (quality === 'low') return steps(0, all, 1);
  if (quality === 'mid') return steps(1, all, 1.25);
  if (quality === 'high') return steps(2, all, 2);
  return [...steps(0, [0.6], 0.75), ...steps(1, [0.75], 0.9), ...steps(2, [0.9, 1.05, 1.25], 1.5)];
}

export function nearestStep(ladder, tier, pr) {
  let best = 0, bd = Infinity;
  ladder.forEach((s, i) => { const d = Math.abs(s.tier - tier) * 10 + Math.abs(s.pr - pr); if (d < bd) { bd = d; best = i; } });
  return best;
}

const WIN_N = 45, MIN_N = 24, SETTLE = 2000, BAD_MS = 1000, GOOD_MS = 6000, TRIAL_MS = 6000;

/**
 * Feed it real frame times; it answers with a step {tier, pr} when quality should move, else null.
 * budget = the slower of 60 Hz and the display's own cadence, so a display or battery saver capped at a steady 30
 * is "fine". A cap that starts mid-game looks like slow GPU work, except that lowering quality does not help:
 * then the step is given back and the new cadence is accepted.
 */
export class Governor {
  constructor({ ladder, index = 0, cadence = 1000 / 60, enabled = true, now = 0 }) {
    this.ladder = ladder; this.i = index; this.enabled = enabled && ladder.length > 1;
    this.buf = new Float64Array(WIN_N); this.tmp = new Float64Array(WIN_N);
    this.base = cadence; this.cadence = cadence;
    this.fails = ladder.map(() => 0); this.probe = null; this.trialUntil = -1; this.med = 0;
    this.settle(now);
  }
  get step() { return this.ladder[this.i]; }
  /** Call after load, tab return, resize, any change. */
  settle(now, ms = SETTLE) { this.n = 0; this.p = 0; this.quietUntil = now + ms; this.badAt = this.goodAt = -1; }
  setCadence(ms) { this.base = this.cadence = Math.max(4, Math.min(50, ms)); }
  forget(now) { this.fails.fill(0); this.probe = null; this.trialUntil = -1; this.cadence = this.base; this.settle(now); }
  _to(i, now) {
    const same = this.ladder[i].tier === this.ladder[this.i].tier;
    this.i = i; this.settle(now, same ? 700 : SETTLE); return this.ladder[i];
  }
  push(ms, now, mayRaise = true) {
    if (!this.enabled || now < this.quietUntil || !(ms > 0) || ms > 1000) return null;
    this.buf[this.p] = ms; this.p = (this.p + 1) % WIN_N; if (this.n < WIN_N) this.n++;
    if (this.n < MIN_N) return null;
    const t = this.tmp.subarray(0, this.n); t.set(this.buf.subarray(0, this.n)); t.sort();
    const med = this.med = t[this.n >> 1], p10 = t[Math.floor(this.n * 0.1)], p90 = t[Math.floor(this.n * 0.9)];
    if (med < this.cadence * 0.8 && this.cadence > this.base) this.cadence = this.base;   // cap lifted
    const budget = Math.max(1000 / 60, this.cadence);
    if (this.probe && this.n === WIN_N) {               // did the last step down help?
      const { med: was, from } = this.probe; this.probe = null;
      if (med > was * 0.93 && med < 52 && p90 - p10 < med * 0.15) {
        this.cadence = med; this.fails[from] = Math.max(0, this.fails[from] - 1); return this._to(from, now);
      }
    }
    const bad = med > budget * 1.15, good = med <= budget * 1.08 && p90 <= budget * 1.5;
    if (!bad) this.badAt = -1; else if (this.badAt < 0) this.badAt = now;
    if (!good) this.goodAt = -1; else if (this.goodAt < 0) this.goodAt = now;
    if (bad && !this.probe && now - this.badAt >= BAD_MS && this.i > 0) {
      const from = this.i, steady = p90 - p10 < med * 0.12;
      this.fails[from] += now < this.trialUntil ? 9 : 1;  // a raise that fails is never tried again
      this.trialUntil = -1;
      if (steady && med < 52) this.probe = { med, from };
      return this._to(Math.max(0, from - (med > 40 || (med > budget * 1.7 && !steady) ? 2 : 1)), now);
    }
    if (good && mayRaise && this.i < this.ladder.length - 1) {
      const f = this.fails[this.i + 1];
      if (f < 2 && now - this.goodAt >= GOOD_MS * (f ? 4 : 1)) {
        const s = this._to(this.i + 1, now); this.trialUntil = now + SETTLE + TRIAL_MS; return s;
      }
    }
    return null;
  }
}

/** Slow-mo eases in fast (the break must not be missed) and out softly. */
export function easeScale(cur, target, rdt) {
  const v = cur + (target - cur) * (1 - Math.exp(-rdt * (target < cur ? 22 : target > 1 ? 14 : 6)));
  return Math.abs(v - target) < 0.002 ? target : v;
}

export function createBus() {
  const map = new Map();
  return {
    on(name, fn) {
      if (!map.has(name)) map.set(name, []);
      map.get(name).push(fn);
      return () => { const a = map.get(name), i = a.indexOf(fn); if (i >= 0) a.splice(i, 1); };
    },
    emit(name, data) {
      const a = map.get(name); if (!a) return;
      for (let i = 0, n = a.length; i < n && i < a.length; i++) {
        try { a[i](data); } catch (e) { logOnce('bus ' + name + ' #' + i, e); }
      }
    },
  };
}

const seen = new Set();
export function logOnce(what, e) {
  if (seen.has(what)) return; seen.add(what);
  console.error('[glass] ' + what + ' failed', e);
}

/* ------------------------------------------------------------------ engine */

const ORDER = ['play', 'cam', 'glass', 'cover', 'barriers', 'light', 'sky', 'field', 'fieldset', 'world', 'room', 'arena', 'floor', 'plants', 'props', 'bow', 'looks', 'fx', 'vol', 'audio', 'map', 'ui'];
const STATES = ['menu', 'how', 'settings', 'aim', 'draw', 'flight', 'shatter', 'end', 'regrow'];

const VIEWS = ['top', 'third'];

/** host = the shell's __gaHost when this page is a realm (one world in an iframe), else null: then nothing here changes. */
export function createEngine(THREE, canvas, query, host = null) {
  const forced = query.get('tier') != null && query.get('tier') !== '' && Number.isFinite(+query.get('tier'))
    ? L.clamp(Math.round(+query.get('tier')), 0, 3) : null;
  const still = query.has('still');
  const renderer = new THREE.WebGLRenderer({
    canvas, antialias: false, alpha: false, stencil: false, powerPreference: 'high-performance',
    preserveDrawingBuffer: still || !!navigator.webdriver,        // tests read the canvas back
  });
  const gl = renderer.getContext(), dbg = gl.getExtension('WEBGL_debug_renderer_info');
  const gpu = String((dbg && gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) || gl.getParameter(gl.RENDERER));
  const soft = /SwiftShader|llvmpipe|Software/i.test(gpu);
  renderer.setClearColor(0x05040a, 1);
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;                          // asked for once per frame, see draw()
  renderer.info.autoReset = false;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, L.NEW_WORLD ? 700 : L.BIG ? 320 : 220);   // the new worlds have far mountains and a 600 m sky
  camera.position.set(0, 28.7, 25.7); camera.lookAt(0, 0, 4);      // stand-in until cam.js solves the rest pose for the 22 m yard
  scene.add(camera);

  const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), V4 = (...a) => new THREE.Vector4(...a);
  const px = (...c) => { const t = new THREE.DataTexture(new Uint8Array(c), 1, 1); t.needsUpdate = true; return t; };
  const seedQ = parseInt(query.get('seed'), 10);
  const seed = Number.isFinite(seedQ) ? seedQ >>> 0 : 7;          // admin default: the first yard is always seed 7
  const discs = [[-2.7, -4.0], [2.5, -0.8], [-1.6, 3.6], [3.0, 7.4], [-9, -15], [8, -17], [-4, -24], [5, -36], [-10, -40], [11, -42]]
    .slice(0, L.DISC_COUNT).map(([x, z]) => ({ x, z, up: true }));
  const lit = discs.slice(0, L.NLIT);                             // the shaders know NLIT discs, glass.js picks which
  const bus = createBus(), api = {};
  const ctx = {
    renderer, scene, camera, bus, api, seed, time: 0, rt: 0, tier: 2, w: 1, h: 1, pr: 1,
    reduced: !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
    tw: get, focus: V3(0, L.AH, 0), state: 'menu', timeScale: 1, scale: 1, flight: null, aim: null,
    level: L.LEVEL, view: VIEWS.includes(query.get('view')) ? query.get('view') : save.get('view') === 'third' ? 'third' : 'top',
    host, get run() { return host ? host.run : null; },           // score attack: the shell and its live run (null in classic)
    hold: false,                                                  // play.js owns it: finger held in flight, tail camera wanted
    // placeholder yard so that modules built before play.js have something valid to read
    lit: Int8Array.from({ length: L.NLIT }, (_, i) => i),         // disc id in each slot of uDisc/uDiscX/uDiscY; glass.js writes it
    stage: { seed, R: L.DISC_R, discs, blocks: L.BIG ? L.HALL_WALLS.map((b) => ({ ...b })) : [{ x: 0.2, z: -2.6, w: 0.5, h: 2.2 }, { x: -3.4, z: 1.2, w: 1.9, h: 0.5 }] },
    stats: { fps: 0, p50: 0, p95: 0, calls: 0, tris: 0, tier: 2, pr: 1, gpu, level: L.LEVEL, boot: {} },   // boot: name -> [fetch ms, build ms]
    U: {
      uTime: { value: 0 }, uSunDir: { value: V3(...L.SUN) }, uSunCol: { value: new THREE.Color(6, 3.4, 1.7) },
      uSkyCol: { value: new THREE.Color(0.5, 0.45, 0.9) }, uGndCol: { value: new THREE.Color(0.28, 0.16, 0.14) },
      uFogCol: { value: new THREE.Color(0.30, 0.16, 0.22) }, uFogDen: { value: 0.012 },
      uWinTex: { value: px(255, 225, 190, 255) }, uGlassTex: { value: px(255, 190, 110, 255) },
      uDisc: { value: lit.map((d) => V4(d.x, L.AH, d.z, L.DISC_R)) },
      uDiscX: { value: lit.map((d, i) => V4(1, 0, 0, i)) },
      uDiscY: { value: lit.map(() => V4(0, Math.sin(L.DISC_TILT), -Math.cos(L.DISC_TILT), 1)) },
      uGlow: { value: Array.from({ length: 8 }, () => V4(0, -99, 0, 1)) },
      uGlowCol: { value: Array.from({ length: 8 }, () => V3()) },
      uArrow: { value: V4(L.BOW.x, L.AH, L.BOW.z, 0) }, uHit: { value: V4(0, 1, 0, 99) },
    },
  };
  const U = ctx.U;

  function showView(v) { if (v !== ctx.view) { ctx.view = v; bus.emit('view', { v }); } }
  ctx.setView = (v) => { if (!VIEWS.includes(v)) return ctx.view; save.set('view', v); showView(v); return v; };
  /** Save the pick and load the page again: layout.js bakes the level for the life of the page. False when locked. */
  ctx.goLevel = (id, enter = 'aim') => {
    if (host) return false;                                       // the shell picks the worlds
    if (!L.LEVEL_IDS.includes(id)) return false;
    const open = id === 'hall' || (save.isOpen ? save.isOpen(id) : !!save.get('unlocked', {}).fields);
    if (!open) return false;
    save.set('level', id);
    try { sessionStorage.setItem('ga-enter', enter === 'menu' ? 'menu' : 'aim'); } catch (_) { /* then the menu comes first */ }
    const u = new URL(location.href); u.searchParams.delete('level');
    let kept = false; try { kept = JSON.parse(localStorage.getItem(L.SAVE_KEY)).level === id; } catch (_) { /* no storage */ }
    if (!kept) u.searchParams.set('level', id);                   // nothing can be saved here: the link carries the pick
    if (u.href === location.href) location.reload(); else location.replace(u.href);
    return true;
  };

  /* pooled glows: slots 0 and 1 are held, 2..7 fade out by themselves */
  const col = new THREE.Color(), glows = Array.from({ length: 8 }, () => ({ i: 0, s: 1, t: 9, c: new THREE.Color() }));
  const left = (g) => (g.t >= g.s ? 0 : g.i * (1 - g.t / g.s) ** 2);
  const showGlow = (k) => { const g = glows[k], a = left(g); U.uGlowCol.value[k].set(g.c.r * a, g.c.g * a, g.c.b * a); if (a === 0) U.uGlow.value[k].w = 0; };   // radius 0: shaders skip the slot
  ctx.glow = (pos, color, intensity = 1, radius = 3, seconds = 0.4) => {
    let k = 2; for (let j = 3; j < 8; j++) if (left(glows[j]) < left(glows[k])) k = j;
    const g = glows[k]; g.i = intensity; g.s = Math.max(0.01, seconds); g.t = 0; g.c.set(color);
    U.uGlow.value[k].set(pos.x, pos.y, pos.z, radius); showGlow(k);
  };
  ctx.glowHold = (slot, pos, color, intensity = 1, radius = 3) => {
    col.set(color); U.uGlow.value[slot].set(pos.x, pos.y, pos.z, radius);
    U.uGlowCol.value[slot].set(col.r * intensity, col.g * intensity, col.b * intensity);
  };

  /* arrow, hit and focus uniforms follow the bus */
  let flying = false;
  const focusTo = V3(0, L.AH, 0);
  bus.on('arrowmove', (e) => { flying = true; U.uArrow.value.set(e.pos.x, e.pos.y, e.pos.z, U.uArrow.value.w); focusTo.copy(e.pos); });
  const land = () => { flying = false; };
  bus.on('arrowend', land); bus.on('shotdone', land); bus.on('stage', () => { land(); focusTo.set(0, L.AH, 0); });
  const hit = (e) => { if (e?.pos) { U.uHit.value.set(e.pos.x, e.pos.y, e.pos.z, 0); focusTo.copy(e.pos); } };
  bus.on('break', hit); bus.on('bounce', hit);
  bus.on('ready', () => focusTo.set(0, L.AH, 0));

  /* ---- modules ---- */
  const errs = {};
  const guard = (name, fn, arg) => {
    const m = api[name]; if (!m || typeof m[fn] !== 'function') return false;
    const id = name + '.' + fn;
    if (errs[id] >= 60 && name !== 'play') return false;          // broken for good: stop paying for it
    try { m[fn](arg); errs[id] = 0; return true; } catch (e) { errs[id] = (errs[id] || 0) + 1; logOnce(id, e); return false; }
  };
  function addModule(name, m) { api[name] = m || {}; guard(name, 'setTier', ctx.tier); if (name === 'post') sizeAll(); }

  /* ---- quality ---- */
  let quality = 'auto', gov = null, cadence = 1000 / 60, sizeDirty = true;
  const dpr = () => globalThis.devicePixelRatio || 1;
  function setTier(t) {
    if (t === ctx.tier) return; ctx.tier = ctx.stats.tier = t;
    for (const n in api) guard(n, 'setTier', t);
    bus.emit('tier', { t });
  }
  function applyStep(s) { ctx.pr = ctx.stats.pr = s.pr; sizeDirty = true; setTier(s.tier); }
  function setQuality(q) {
    if (!QUALITY.includes(q)) return; quality = q;
    const ladder = buildLadder(q, dpr(), forced);
    const was = host?.quality?.();                                // the realm before this one already found its step: go on from there
    const index = was && was.q === q ? nearestStep(ladder, was.tier, was.pr) : soft && q === 'auto' ? 0
      : q === 'auto' ? nearestStep(ladder, forced ?? 2, 1.25)
        : q === 'high' ? nearestStep(ladder, forced ?? 2, 1.5) : ladder.length - 1;
    gov = new Governor({ ladder, index, cadence, enabled: !still && q !== 'max', now: performance.now() });
    if (was && was.q === q && was.fails.length === ladder.length) gov.fails = Array.from(was.fails);   // a copy made here: an object of the old realm would keep all of it in memory
    applyStep(gov.step);
  }
  ctx.setQuality = setQuality;
  Object.defineProperty(ctx, 'quality', { get: () => quality, set: setQuality, enumerable: true });
  function sizeAll() {
    sizeDirty = false;
    const w = ctx.w = Math.max(1, innerWidth), h = ctx.h = Math.max(1, innerHeight);
    renderer.setPixelRatio(ctx.pr); renderer.setSize(w, h);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    if (api.post?.setSize) try { api.post.setSize(w, h, ctx.pr); } catch (e) { logOnce('post.setSize', e); }
  }
  addEventListener('resize', () => {
    if (innerWidth === ctx.w && innerHeight === ctx.h) return;
    sizeDirty = true; gov.forget(performance.now());
    if (frozen) draw(0);
  });

  /* ---- one frame ---- */
  let frameNo = 0;
  function tick(dt, rdt) {
    ctx.time += dt; ctx.rt += rdt; U.uTime.value = ctx.time; U.uHit.value.w += dt;
    for (let k = 2; k < 8; k++) { const g = glows[k]; if (g.t < g.s) { g.t += dt; showGlow(k); } }
    const a = U.uArrow.value;
    a.w = L.clamp(a.w + (flying ? dt * 8 : -dt * 3), 0, 1);
    if (!flying && a.w === 0) a.set(L.BOW.x, L.AH, L.BOW.z, 0);
    ctx.focus.lerp(focusTo, 1 - Math.exp(-dt * 8));
    for (let i = 0; i < ORDER.length; i++) guard(ORDER[i], 'update', dt);
  }
  /** Settings or How opened over a live shot: the world holds its breath, the picture stays live. */
  const paused = () => { const s = ctx.state; return (s === 'flight' || s === 'regrow') && !!api.ui?.overlay?.(); };
  function advance(rdt) {
    rdt = Math.min(0.05, rdt);
    if (sizeDirty) sizeAll();
    if (paused()) return;
    ctx.scale = ctx.reduced && !ctx.hold ? Math.max(1, ctx.timeScale)   // reduced motion: no slow motion, but holding still slows the arrow
      : easeScale(ctx.scale, ctx.timeScale, rdt);
    const dt = rdt * ctx.scale, n = Math.min(8, Math.max(1, Math.ceil(dt / 0.05 - 1e-6)));  // fast-forward in safe slices
    for (let i = 0; i < n; i++) tick(Math.min(0.05, dt / n), rdt / n);
  }
  function draw(rdt) {
    if (sizeDirty) sizeAll();
    renderer.info.reset(); camera.updateMatrixWorld();
    guard('world', 'follow'); guard('field', 'follow');                                     // grass patches sit round this frame's camera
    guard('floor', 'renderMirror');
    // Set after the mirror pass: a shadow map drawn for the mirror camera would hold layer 1 objects only.
    const every = ctx.tier >= 2 ? 1 : ctx.tier === 1 ? 2 : 4;
    if (frozen || frameNo % every === 0) renderer.shadowMap.needsUpdate = true;
    frameNo++;
    if (!guard('post', 'render', rdt)) {
      renderer.setRenderTarget(null); renderer.toneMapping = THREE.ACESFilmicToneMapping;
      try { renderer.render(scene, camera); } catch (e) { logOnce('render', e); }
      renderer.toneMapping = THREE.NoToneMapping;
    }
    ctx.stats.calls = renderer.info.render.calls; ctx.stats.tris = renderer.info.render.triangles;
  }

  /* ---- loop ---- */
  let raf = 0, last = 0, frozen = false, lost = false, running = false, dropped = false;
  const times = new Float64Array(180), sorted = new Float64Array(180); let tn = 0, tp = 0;
  function measure(ms) {
    times[tp] = ms; tp = (tp + 1) % times.length; if (tn < times.length) tn++;
    if (tp % (tn < 60 ? 5 : 30)) return;
    const s = sorted.subarray(0, tn); s.set(times.subarray(0, tn)); s.sort();
    let sum = 0; for (let i = 0; i < tn; i++) sum += s[i];
    const st = ctx.stats, r = (v) => Math.round(v * 10) / 10;
    st.fps = r(1000 * tn / sum); st.p50 = r(s[tn >> 1]); st.p95 = r(s[Math.floor(tn * 0.95)]);
  }
  function loop(now) {
    raf = 0; if (!running || frozen || lost || document.hidden) return;
    raf = requestAnimationFrame(loop);
    const ms = last ? now - last : 0; last = now;
    if (ms > 0 && ms < 1000) measure(ms);
    const s = gov.push(ms, now, ctx.state !== 'flight'); if (s) applyStep(s);
    const rdt = ms > 0 ? ms / 1000 : 1 / 60;
    advance(rdt); draw(Math.min(0.05, rdt));
  }
  function kick() { if (raf || !running || frozen || lost || document.hidden) return; last = 0; gov.settle(performance.now()); raf = requestAnimationFrame(loop); }
  document.addEventListener('visibilitychange', () => { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else kick(); });
  canvas.addEventListener('webglcontextlost', (e) => {
    if (dropped) return;                                          // the shell is done with this realm
    e.preventDefault(); lost = true; cancelAnimationFrame(raf); raf = 0;
    if (host) { host.failed(globalThis.__gaRealm, 'The graphics chip dropped the picture.'); return; }
    showError(ctx, 'The graphics chip dropped the picture. Reload to go on.');
  });

  function start(displayMs) {
    if (displayMs > 0) { cadence = displayMs; gov.setCadence(cadence); }
    running = !host;                                              // a realm sleeps until the shell wakes it
    test.booted = test.ready = true; bootDone(); kick();
  }
  /* realm only */
  function wake() { running = true; sizeAll(); kick(); api.audio?.resume?.(); }
  function sleep() { running = false; cancelAnimationFrame(raf); raf = 0; }
  /** The step this realm runs at, as plain numbers: the next realm starts there. */
  const qualityNow = () => ({ q: quality, tier: ctx.tier, pr: ctx.pr, cadence, fails: Array.from(gov.fails) });
  function drop() {
    dropped = true; sleep();
    try { api.audio?.stop?.(); } catch (_) { /* no sound was ever made */ }
    try { gl.getExtension('WEBGL_lose_context')?.loseContext(); } catch (_) { /* already gone */ }
    canvas.width = canvas.height = 1;
  }

  /** Compile every program for the kind of target post.js draws into, so nothing hitches on first sight.
   *  With an object: only its own programs, lit by the scene (a look built during play). */
  async function precompile(obj = scene) {
    scene.traverse((o) => { if (o.isLight) o.layers.enable(1); });   // lights must also reach the mirror pass
    const rt = api.post ? new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }) : null;
    renderer.setRenderTarget(rt);
    try {
      const p = renderer.compileAsync(obj, camera, scene); renderer.setRenderTarget(null);
      await Promise.race([p, new Promise((r) => setTimeout(r, 30000))]);
    } catch (e) { logOnce('precompile', e); }
    renderer.setRenderTarget(null); rt?.dispose();
  }

  ctx.precompile = precompile;

  /** The first draw makes the driver build every pipeline at once: seconds on a weak chip. While another realm is being
   *  played the scene is drawn a few materials at a time, with a gate() before each. more() false = nobody waits: stop. */
  async function warmParts(gate, more, per = 4) {
    const byMat = new Map();
    scene.traverse((o) => { if (!o.material || !o.layers.mask) return; const m = Array.isArray(o.material) ? o.material[0] : o.material; if (!byMat.has(m)) byMat.set(m, []); byMat.get(m).push(o); });
    const groups = [...byMat.values()], all = groups.flat(), masks = all.map((o) => o.layers.mask);
    for (let i = 0; i < groups.length && more() && !dropped; ) {
      await gate('warm' + i); if (dropped) return;
      const t = performance.now();
      const on = new Set(groups.slice(i, i + per).flat());
      all.forEach((o, k) => { o.layers.mask = on.has(o) ? masks[k] : 0; });
      try { draw(F); } finally { all.forEach((o, k) => { o.layers.mask = masks[k]; }); }
      i += per; if (performance.now() - t < 40) per = Math.min(16, per * 2);   // a quick chip gets through in a few steps, none of them huge
    }
  }

  /* ---- window.__test ---- */
  const F = 1 / 60;
  let fakeDrag = null;
  const pointer = (type, x, y) => canvas.dispatchEvent(new PointerEvent(type, {
    pointerId: 1, pointerType: 'mouse', isPrimary: true, button: 0, buttons: type === 'pointerdown' || type === 'pointermove' ? 1 : 0,
    clientX: x, clientY: y, bubbles: true, cancelable: true }));
  const play = (fn, ...a) => { try { return api.play?.[fn]?.(...a); } catch (e) { logOnce('play.' + fn, e); } };
  const ui = (fn, ...a) => { try { return api.ui?.[fn]?.(...a); } catch (e) { logOnce('ui.' + fn, e); } };
  const run = (n, until) => { for (let i = 0; i < n; i++) { if (until?.()) return true; advance(F); } return !!until?.(); };
  const freeze = () => { frozen = true; cancelAnimationFrame(raf); raf = 0; };

  /** The numbers play.js shoots with; RAYS = how finely the test bots look (a far disc is a thin target). */
  const shotOpts = () => ({ bounces: get(L.BIG ? 'bounceBig' : 'bounces'), flightLen: get(L.BIG ? 'flightBig' : 'flightLen'), speed: get('speed') });
  const RAYS = L.BIG ? 960 : 480;
  /** The angle that breaks most discs now (rules.js decides); without rules: straight at a standing disc.
   *  far = metres of free flight wanted before the first break. */
  function bestAngle(k, far = 0) {
    const st = ctx.stage, plan = api.rules?.planShot;
    if (plan) {
      const o = shotOpts(); let best = -Math.PI / 2, n = -1;
      for (let i = 0; i <= RAYS; i++) {
        const a = -Math.PI * (0.03 + 0.94 * i / RAYS), p = plan(st, a, o), h = p.hits;   // the stage's own clock is the release time
        let lids = 0; for (const e of p.events || []) if (e.type === 'lid' || e.type === 'cover') lids++;    // a black lid or plants are no hit, but they must go first
        const v = h.length + lids * 0.6 + (h.length ? h[0].ring * 0.01 - (h[0].at < far ? 10 : 0) : 0); if (v > n) { n = v; best = a; }
      }
      return best;
    }
    const up = st.discs.filter((d) => d.up), d = up[k % (up.length || 1)];
    return d ? Math.atan2(d.z - L.BOW.z, d.x - L.BOW.x) : -Math.PI / 2;
  }
  function toAim() {
    ui('hide'); play('toAim'); play('newStage', ctx.seed);
    run(900, () => ctx.state === 'aim' && (api.cam?.isHome?.() ?? true)); ui('show', 'hud'); run(6);
  }
  let shots = 0, viewBack = null;
  /** Same path as a held finger when play.js offers one, else only the flag and its event. */
  function hold(on) {
    on = !!on; const fn = ['hold', 'setHold'].find((k) => typeof api.play?.[k] === 'function');
    if (fn) play(fn, on); else if (ctx.hold !== on) { ctx.hold = on; bus.emit('hold', { on }); }
    return ctx.hold;
  }
  const firstHit = () => ctx.flight?.hits?.[0]?.at ?? 12;
  const shoot = (far) => { run(240, () => ctx.state === 'aim'); play('shoot', bestAngle(shots++, far)); };
  /** All plants off now: the glass is open, as in the old game. The plants' own picture gets .7 s to follow. */
  function clearCovers() {
    let n = 0; for (const d of ctx.stage.discs) if (d.cover) { d.cover = false; n++; }
    if (n) run(42);
    return n;
  }
  const toOpen = () => { toAim(); clearCovers(); };
  /** The nearest straight shot into plants, or null. */
  function coverAngle() {
    const plan = api.rules?.planShot, o = shotOpts(); let best = null, n = Infinity;
    if (plan) for (let i = 0; i <= RAYS; i++) {
      const a = -Math.PI * (0.03 + 0.94 * i / RAYS), p = plan(ctx.stage, a, o), e = (p.events || []).find((v) => v.type === 'cover');
      if (e && e.at + 40 * p.path.bounces.length - e.ring * 0.05 < n) { n = e.at + 40 * p.path.bounces.length - e.ring * 0.05; best = a; }
    }
    return best;
  }
  const scenes = {
    menu() { play('newStage', ctx.seed); play('toMenu'); ui('show', 'menu'); run(Math.round(get('regrow') * 60) + 60); },
    how() { scenes.menu(); ui('show', 'how'); run(5); },
    settings() { scenes.menu(); ui('show', 'settings'); run(5); },
    aim() { toAim(); run(20); },
    draw() {
      toAim(); const x = ctx.w * 0.5, y = ctx.h * 0.55; fakeDrag = [x, y];
      pointer('pointerdown', x, y);
      for (let i = 1; i <= 12; i++) { pointer('pointermove', x + 3 * i, y + ctx.h * 0.02 * i); run(2); }
      run(20);
    },
    flight() { toOpen(); shoot(); const s = Math.max(2, Math.min(6, firstHit() - 1.5)); run(600, () => !ctx.flight || ctx.flight.s >= s); },
    tail() {                                                       // held in flight, about 5 m before the first break
      toOpen(); shoot(12); const s = Math.max(2.5, firstHit() - 5);
      run(L.BIG ? 1200 : 600, () => !ctx.flight || ctx.flight.s >= s - 6);        // 6 m at half speed: the camera has settled behind the arrow
      hold(true); run(900, () => !ctx.flight || ctx.flight.s >= s);
    },
    third() { viewBack = ctx.view; showView('third'); toAim(); run(40); },   // not saved; the next goto gives the old view back
    shatter() {                                                    // the slow last break when the yard gets cleared, else a plain break
      toOpen(); let broke = 0; const off = bus.on('break', (e) => { broke = e.last ? 2 : 1; });
      for (let k = 0; k < 14 && broke < 2 && ctx.state !== 'end'; k++) {
        broke = 0; shoot(); run(1500, () => broke === 2 || ctx.state === 'end' || (ctx.state === 'aim' && !ctx.flight));
      }
      if (broke < 2) { toOpen(); broke = 0; for (let k = 0; k < 6 && !broke; k++) { shoot(); run(1500, () => broke || (ctx.state === 'aim' && !ctx.flight)); } }
      off(); run(24);
    },
    end() {
      toOpen();
      for (let k = 0; k < 14 && ctx.state !== 'end'; k++) { shoot(); run(1500, () => ctx.state === 'end' || (ctx.state === 'aim' && !ctx.flight)); }
      run(120);
    },
    cover() {                                                      // the plants of the first hit disc, .25 s after the arrow broke them
      toAim(); const a = coverAngle(); if (a === null) return;
      let gone = false; const off = bus.on('cover', () => { gone = true; });
      play('shoot', a); run(1500, () => gone || (ctx.state === 'aim' && !ctx.flight)); off(); run(15);
    },
    regrow() { ui('hide'); play('toAim'); play('newStage', ctx.seed); ui('show', 'hud'); run(Math.round(get('regrow') * 0.45 * 60)); },
  };
  let bootDone, builtDone;
  const boot = new Promise((r) => { bootDone = r; }), built = new Promise((r) => { builtDone = r; });
  const whenUp = (fn) => (test.booted ? fn() : boot.then(fn));     // answers at once when up, else a promise
  const test = {
    /** A promise until every module stands (then true). Shaders may still be warming: goto, step and seed wait for that. */
    ready: built.then(() => true), booted: false, ctx, states: () => STATES.slice(),   // the nine of the layout gate; goto also knows 'tail', 'third' and 'cover'
    /** Fixed 1/60 s frames, only the last is drawn. Leaves the loop frozen. */
    step(n = 1) { return whenUp(() => { freeze(); run(n); draw(F); return ctx.state; }); },
    goto(name) {
      if (!scenes[name]) throw new Error('unknown state ' + name);
      return whenUp(() => {
        freeze();
        if (fakeDrag) { pointer('pointercancel', ...fakeDrag); fakeDrag = null; }
        if (ctx.hold) hold(false);
        if (viewBack) { showView(viewBack); viewBack = null; }
        shots = 0; ctx.time = (Math.floor(ctx.time / 100) + 1) * 100;   // same clock phase on every run
        scenes[name](); draw(F); draw(F);                            // twice: mirror and history buffers settle
        return ctx.state;
      });
    },
    seed(n) { return whenUp(() => { ctx.seed = n >>> 0; play('newStage', ctx.seed); if (frozen) test.step(1); return ctx.stage.seed; }); },
    /** hold(true) in flight = finger held: tail camera. */
    hold, clearCovers, bestAngle: (far = 0) => bestAngle(0, far),
    /** Let the live loop go on after step/goto. */
    run() { frozen = false; kick(); },
  };
  globalThis.__test = test;

  setQuality('auto'); sizeAll();
  Object.assign(api, { engine: { setQuality, get quality() { return quality; }, soft } });
  return { ctx, addModule, modulesUp: () => { test.ready = true; builtDone(); }, advance, draw, start, precompile, warmParts, still, wake, sleep, drop, quality: qualityNow };
}

/** ui.js draws the message; if that is missing too, a plain one. */
export function showError(ctx, msg) {
  try { if (ctx?.api?.ui?.error) { ctx.api.ui.error(msg); return; } } catch (e) { logOnce('ui.error', e); }
  const d = document.createElement('div');
  d.setAttribute('role', 'alert');
  d.style.cssText = 'position:fixed;inset:0;z-index:99;display:grid;place-content:center;justify-items:center;gap:20px;padding:24px;background:#0d0914;color:#f1dfc0;font:18px/1.5 Georgia,serif;text-align:center';
  const p = document.createElement('p'), b = document.createElement('button');
  p.textContent = msg; b.textContent = 'Reload'; b.onclick = () => location.reload();
  b.style.cssText = 'min-height:56px;min-width:160px;background:none;color:inherit;border:1px solid #b98d4a;border-radius:4px;font:inherit';
  d.append(p, b); document.body.append(d);
}

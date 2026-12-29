// Engine spine (owner: E). No static three import, so node tests can load the pure parts.
import { clamp, noise2, mulberry32, ISLANDS, TAU, BIG, WORLD } from './layout.js';
import * as config from './config.js';

/* ------------------------------------------------------------------ pure: quality governor */
export const MANUAL = { low: { tier: 0, pr: 1 }, mid: { tier: 1, pr: 1.25 }, high: { tier: 2, pr: 1.5 }, max: { tier: 3, pr: 2 } };
// Quality ladder, worst to best. Resolution moves first inside a tier, then the tier changes.
const LADDER = [[0, 0.6], [0, 0.75], [0, 0.9], [1, 0.75], [1, 0.9], [1, 1.1], [2, 0.85], [2, 1], [2, 1.25], [2, 1.5], [2, 1.75], [2, 2], [3, 1.75], [3, 2]];
const N = 45;
export function buildLadder(maxPr) {
  const out = [];
  for (const [tier, p] of LADDER) {
    const pr = Math.min(p, Math.max(0.6, maxPr)), l = out[out.length - 1];
    if (!l || l.tier !== tier || l.pr !== pr) out.push({ tier, pr });
  }
  return out;
}
/** Feed frame(ms, hold) once per real frame. Returns true when tier/pr changed. No DOM, no clock, no allocation per frame. */
export class Governor {
  constructor({ maxPr = 2, tier = 2, pr = 1.25, targetMs = 1000 / 60 } = {}) {
    this.auto = true; this.targetMs = targetMs; this.probed = false;
    this.buf = new Float32Array(N); this.tmp = new Float32Array(N);
    this.median = 0; this.p95 = 0; this.p10 = 0;
    this.setMax(maxPr, tier, pr);
  }
  /** New ladder (start, resize to another screen): picks the rung nearest below tier/pr and forgets ceilings. */
  setMax(maxPr, tier = this.tier, pr = this.pr) {
    this.ladder = buildLadder(maxPr);
    this.trial = -1; this.ceiling = this.ladder.length - 1; this.falls = new Uint8Array(this.ladder.length);
    let i = 0; this.ladder.forEach((r, k) => { if (r.tier < tier || (r.tier === tier && r.pr <= pr + 1e-6)) i = k; });
    this._go(i, 2000);
  }
  get tier() { return this.ladder ? this.ladder[this.i].tier : 2; }
  get pr() { return this.ladder ? this.ladder[this.i].pr : 1; }
  /** Drop measurements and look away for ms (load, tab return, tier change). */
  settle(ms = 2000) { this.skip = ms; this.n = 0; this.head = 0; this.age = 0; this.bad = 0; this.good = 0; this.tick = 0; }
  _go(i, ms) { this.i = clamp(i, 0, this.ladder.length - 1); this.settle(ms); }
  _measure() {
    const t = this.tmp, n = this.n; for (let k = 0; k < N; k++) t[k] = k < n ? this.buf[k] : 1e9;
    t.sort(); this.median = t[n >> 1]; this.p95 = t[Math.min(n - 1, Math.floor(n * 0.95))]; this.p10 = t[Math.floor(n * 0.1)];
  }
  frame(ms, hold = false) {
    if (!(ms > 0)) return false;
    if (this.skip > 0) { this.skip -= ms; return false; }
    this.buf[this.head] = ms; this.head = (this.head + 1) % N; if (this.n < N) this.n++;
    this.age += ms;
    // A full window, or on very slow machines one second and 8 frames.
    if (this.n < N && !(this.age > 1000 && this.n >= 8)) return false;
    if (++this.tick % 6 && ms < 60) { if (this.bad > 0) this.bad += ms; if (this.good > 0) this.good += ms; return false; }
    this._measure();
    const T = this.targetMs, m = this.median;
    if (m > T * 1.15) { this.good = 0; this.bad += ms; } else this.bad = 0;
    if (m <= T * 1.06 && this.p95 <= T * 1.5) this.good += ms; else this.good = 0;
    if (!this.auto) return false;
    if (this.bad >= 1000) {
      if (this.i === 0) {
        // At the floor yet perfectly even near 30 fps: the display is capped (battery saver), not slow. Try the start again once with that target.
        if (!this.probed && m < 35 && this.p95 - this.p10 < m * 0.12) { this.probed = true; this.targetMs = m; this.setMax(this.ladder[this.ladder.length - 1].pr, 1, 1.1); return true; }
        this.bad = 0; return false;
      }
      if (++this.falls[this.i] >= 2 || this.trial === this.i) this.ceiling = Math.min(this.ceiling, this.i - 1);
      const from = this.tier; this.trial = -1;
      this._go(this.i - (m > T * 2.6 ? 3 : m > T * 1.7 ? 2 : 1), 500);
      if (this.tier !== from) this.skip = 2000;
      return true;
    }
    if (this.good >= 6000 && this.trial === this.i) this.trial = -1; // upgrade held
    if (this.good >= 6000 && !hold && this.i < this.ceiling) {
      const from = this.tier; this._go(this.i + 1, 500); this.trial = this.i;
      if (this.tier !== from) this.skip = 2000;
      return true;
    }
    return false;
  }
}

/* ------------------------------------------------------------------ pure: day cycle and sway */
/** p 0..1.3 of the cycle -> day 0..1. Forward for 1, then an eased way back (a sunrise). */
export const BACK = 0.3;
export function dayAt(p) { if (p >= 0 && p <= 1) return p; p = ((p % (1 + BACK)) + 1 + BACK) % (1 + BACK); if (p <= 1) return p; const k = (p - 1) / BACK; return 1 - k * k * (3 - 2 * k); }
/** M: no wind in the game. Only a light sway for grass, leaves and clouds is left; it never touches the arrow. */
export const SWAY = 1.8;
/** Sway at time t: out = {x, z, gust}. Speed never above max. */
export function windAt(seed, t, max, out) {
  const s = (seed % 997) * 3.17, a0 = mulberry32(seed ^ 0x51ed)() * TAU;
  const a = a0 + 0.7 * noise2(t * 0.021 + s, 1.5) + 0.12 * noise2(t * 0.13 + s, 7.5);
  const g = clamp(0.5 + 0.9 * noise2(t * 0.16 + s, 21.5) * (0.7 + 0.3 * noise2(t * 0.05, s)), 0, 1);
  const v = max * clamp(0.42 + 0.3 * noise2(t * 0.045 + s, 40.5) + 0.28 * g, 0.06, 1);
  out.x = Math.cos(a) * v; out.z = Math.sin(a) * v; out.gust = g * g * (3 - 2 * g); return out;
}

/* ------------------------------------------------------------------ bus */
/** bus.owner = name of the module being built (main.js), its listeners carry it. bus.mute = Set of names that hear nothing but HEARD (fly mode: the hunt sleeps). */
const HEARD = new Set(['tier', 'resize', 'time', 'weapon']);
export function createBus() {
  const map = new Map();
  const bus = {
    owner: null, mute: null,
    on(name, fn) { let a = map.get(name); if (!a) map.set(name, a = []); const h = { fn, by: bus.owner }; a.push(h); return () => { const i = a.indexOf(h); if (i >= 0) a.splice(i, 1); }; },
    emit(name, data) {
      const a = map.get(name); if (!a) return; const mute = bus.mute && !HEARD.has(name) ? bus.mute : null;
      for (let i = 0; i < a.length; i++) { const h = a[i]; if (mute && h.by && mute.has(h.by)) continue; try { h.fn(data); } catch (e) { logOnce('bus ' + name, e); } }
    },
  };
  return bus;
}
const logged = new Set();
function logOnce(key, e) { const k = key + '|' + (e && e.message); if (logged.has(k)) return; logged.add(k); console.error('[skyward] ' + key + ' failed', e); }

/* ------------------------------------------------------------------ engine (browser) */
const ORDER = ['play', 'cam', 'sky', 'clouds', 'terrain', 'flora', 'water', 'targets', 'archer', 'dinos', 'hatch', 'fight', 'fx', 'audio', 'ui'];
const FLY_ORDER = ['fly', 'sky', 'clouds', 'fx', 'audio', 'ui']; // fly.update runs all parts of fly mode and the archer
export const STATES = ['menu', 'how', 'settings', 'aim', 'draw', 'flight', 'impact', 'aim-falls', 'night'];

export function createEngine(THREE, canvas, query = new URLSearchParams(location.search)) {
  const num = (k, d) => { const s = query.get(k), v = parseFloat(s); return s != null && Number.isFinite(v) ? v : d; };
  const still = query.has('still') && query.get('still') !== '0';
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, stencil: false, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.info.autoReset = false; // post.js draws many passes: count the whole frame
  const gl = renderer.getContext();
  let gpu = ''; try { const x = gl.getExtension('WEBGL_debug_renderer_info'); gpu = String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); } catch { /* hidden by browser */ }
  const software = /swiftshader|llvmpipe|softpipe|software|basic render/i.test(gpu);

  const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), C = (r, g, b) => new THREE.Color().setRGB(r, g, b), U = (value) => ({ value });
  const st = clamp(Math.round(num('station', 0)), 0, ISLANDS.length - 1), s0 = ISLANDS[st].station, ahead = Math.cos(s0.yaw) > 0 ? 1 : -1; // 1: the archer looks -Z
  const bus = createBus();
  const camera = new THREE.PerspectiveCamera(55, 1, 0.15, 1400);
  camera.position.set(s0.x + ahead, s0.y + 2.4, s0.z + ahead * 3.4); camera.rotation.set(0, s0.yaw, 0);

  const sun = V3(0.22, 0.24, -0.95).normalize();
  const ctx = {
    renderer, scene: new THREE.Scene(), camera, bus, config, canvas,
    seed: Math.trunc(num('seed', 1)) >>> 0, time: 0, rt: 0, dt: 0, rdt: 0,
    tier: 2, tw: config.get, still,
    reduced: typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches,
    U: {
      uTime: U(0), uWind: U(V3(2, 0, 0)), uGust: U(0), uSunDir: U(sun), uSunCol: U(C(3.4, 2.5, 1.6)),
      uSkyTop: U(C(0.12, 0.27, 0.6)), uSkyHor: U(C(0.95, 0.6, 0.38)), uSkyGlow: U(C(1.5, 0.8, 0.35)), uFogCol: U(C(0.5, 0.52, 0.68)), uFogDen: U(0.0022),
      uNight: U(0), uDusk: U(0), uHit: U(new THREE.Vector4(0, -999, 0, 99)),
    },
    focus: V3(s0.x, s0.y + 1, s0.z - ahead * 12), state: 'menu', mode: 'hunt', owned: {}, station: st, api: {},
    timeScale: 1, timeScaleNow: 1, day: 0, dayAuto: !still, paused: false, size: { w: 1, h: 1, pr: 1 },
    stats: { fps: 0, p95: 0, calls: 0, tris: 0, tier: 2, pr: 1, gpu, software },
  };
  const { U: UU, api, stats, size } = ctx;

  /* ---- quality */
  const maxPr = () => clamp(window.devicePixelRatio || 1, 0.6, 2);
  const gov = new Governor({ maxPr: maxPr(), tier: software ? 0 : 2, pr: software ? 0.6 : 1.25 });
  let quality = 'auto', locked = null;
  if (query.has('tier')) locked = clamp(Math.round(num('tier', 2)), 0, 3);
  ctx.governor = gov;
  Object.defineProperty(ctx, 'frozen', { get: () => manual, enumerable: true }); // tests step the frames by hand: no real frame times then
  let live = false, manual = false, lost = false, applied = -1;
  function applyQuality() {
    let t, p;
    if (locked != null) { t = locked; p = Math.min(maxPr(), [0.75, 1, 1.25, 2][t]); }
    else if (quality !== 'auto') ({ tier: t, pr: p } = MANUAL[quality]); else { t = gov.tier; p = gov.pr; }
    p = Math.min(p, maxPr());
    gov.auto = quality === 'auto' && locked == null && !still;
    ctx.tier = stats.tier = t;
    if (size.pr !== p) { size.pr = stats.pr = p; resize(true); }
    if (applied !== t) {
      applied = t;
      if (live) for (const k in api) call(k, 'setTier', t);
      bus.emit('tier', { t });
    }
    redrawFrozen();
  }
  ctx.setQuality = (q) => {
    if (q !== 'auto' && !MANUAL[q]) return;
    const was = quality; quality = q; if (live && q !== was) locked = null; // a choice by hand beats ?tier, the saved one at boot does not
    if (q === 'auto' && was !== 'auto') gov.setMax(maxPr(), Math.min(2, ctx.tier), 1.25); else gov.settle();
    applyQuality();
  };
  Object.defineProperty(ctx, 'quality', { get: () => quality, set: ctx.setQuality, enumerable: true });

  let lw = 0, lh = 0, lastMax = maxPr();
  function resize(force) {
    const w = Math.max(1, window.innerWidth), h = Math.max(1, window.innerHeight);
    if (Math.abs(maxPr() - lastMax) > 0.01) { lastMax = maxPr(); gov.setMax(lastMax); if (force !== true) return applyQuality(), resize(true); }
    if (force !== true && w === lw && h === lh) return;
    lw = size.w = w; lh = size.h = h;
    renderer.setPixelRatio(size.pr); renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    call('post', 'setSize', w, h, size.pr);
    bus.emit('resize', size);
    if (force !== true) { gov.settle(); redrawFrozen(); }
  }
  ctx.resize = resize;

  /* ---- safe calls: one bad module never stops the frame */
  const fails = Object.create(null);
  function call(name, fn, a, b, c) {
    const m = api[name]; if (!m || typeof m[fn] !== 'function') return undefined;
    try { return m[fn](a, b, c); } catch (e) { logOnce(name + '.' + fn, e); return undefined; }
  }
  function update(name, dt) {
    const m = api[name]; if (!m || !m.update || fails[name] > 60) return;
    try { m.update(dt); fails[name] = 0; } catch (e) { logOnce(name + '.update', e); if ((fails[name] = (fails[name] || 0) + 1) > 60) { console.error('[skyward] ' + name + ' stopped after 60 bad frames'); if (name === 'fight') call('fight', 'reset'); } } // beasts and camera are given back
  }

  /* ---- day */
  let dayP = 0, dayTold = -1;
  const dayData = { t01: 0 };
  function tellDay(force) { if (force || Math.abs(ctx.day - dayTold) >= 0.004) { dayTold = dayData.t01 = ctx.day; bus.emit('time', dayData); } }
  ctx.setDay = (t) => { t = clamp(+t || 0, 0, 1); dayP = t; ctx.day = t; tellDay(true); redrawFrozen(); };
  ctx.day = dayP = clamp(num('day', 0.1), 0, 1); // admin default: starts in golden light, sunset arrives after about 75 s

  /* ---- hit pulse for grass and friends */
  const mark = (e) => { if (e && e.pos) UU.uHit.value.set(e.pos.x, e.pos.y, e.pos.z, 0); };
  bus.on('hit', mark); bus.on('miss', (e) => { if (e && e.surface === 'ground') mark(e); });

  /* ---- frame */
  const wind = { x: 0, z: 0, gust: 0 };
  function sim(rdt) {
    ctx.rdt = rdt; ctx.rt += rdt;
    const target = clamp(ctx.timeScale, 0.02, 4), k = 1 - Math.exp(-rdt * (target < ctx.timeScaleNow ? 16 : 7));
    ctx.timeScaleNow += (target - ctx.timeScaleNow) * k; if (Math.abs(target - ctx.timeScaleNow) < 1e-3) ctx.timeScaleNow = target;
    const dt = ctx.dt = Math.min(0.05, rdt * ctx.timeScaleNow);
    ctx.time += dt;
    if (ctx.dayAuto && !still) { dayP = (dayP + rdt / (60 * config.get(ctx.mode === 'fly' ? 'flyDayMin' : 'dayMin'))) % (1 + BACK); ctx.day = dayAt(dayP); tellDay(false); }
    windAt(ctx.seed, ctx.time, SWAY, wind);
    UU.uWind.value.set(wind.x, 0, wind.z); UU.uGust.value = wind.gust; UU.uTime.value = ctx.time;
    UU.uHit.value.w = Math.min(99, UU.uHit.value.w + dt);
    const order = ctx.mode === 'fly' ? FLY_ORDER : ORDER;
    for (let i = 0; i < order.length; i++) update(order[i], dt);
    return dt;
  }
  function draw(dt) {
    renderer.info.reset();
    let ok = false; const post = api.post;
    if (post && post.render && !(fails.post > 5)) {
      try { post.render(dt); ok = true; fails.post = 0; } catch (e) { fails.post = (fails.post || 0) + 1; logOnce('post.render', e); }
    }
    if (!ok) { renderer.setRenderTarget(null); renderer.render(ctx.scene, camera); }
    stats.calls = renderer.info.render.calls; stats.tris = renderer.info.render.triangles;
  }
  let redrawQueued = false;
  function redrawFrozen() { // frozen test frames, or a resize while paused, still need one new picture
    if (!live || !(manual || ctx.paused) || redrawQueued || lost) return;
    redrawQueued = true;
    requestAnimationFrame(() => { if (!redrawQueued) return; redrawQueued = false; if (!lost && (manual || ctx.paused)) { draw(sim(1e-4)); } });
  }

  let raf = 0, last = 0, fpsMs = 1000 / 60;
  function tick(now) {
    raf = requestAnimationFrame(tick);
    const gap = last ? now - last : 0; last = now;
    if (manual || ctx.paused || lost) return;
    if (gap > 0) {
      fpsMs += (Math.min(gap, 1000) - fpsMs) * 0.05;
      const changed = gov.frame(gap, ctx.state === 'flight' || ctx.state === 'impact' || ctx.state === 'ride' || ctx.state === 'grab' || (ctx.mode === 'fly' && ctx.fly.bullet > 0.02));
      stats.fps = Math.round(10000 / (gov.median && gov.n ? gov.median : fpsMs)) / 10; stats.p95 = Math.round(gov.p95 * 10) / 10;
      if (changed) applyQuality();
    }
    draw(sim(Math.min(0.05, gap / 1000) * config.get('gameSpeed')));
  }
  function start() { if (!raf) { last = 0; gov.settle(); raf = requestAnimationFrame(tick); } }
  function stop() { cancelAnimationFrame(raf); raf = 0; }
  ctx.pause = (on) => { ctx.paused = !!on; if (!on) { last = 0; gov.settle(); } };
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); else if (live && !lost) start(); });
  window.addEventListener('resize', resize); window.addEventListener('orientationchange', resize);

  /* ---- lost graphics */
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost = true; stop(); fatal(ctx, 'The 3D picture stopped. Tap Reload to go on.'); });

  /* ---- lifecycle used by main.js */
  resize(true); applyQuality();
  function goLive() {
    live = true;
    for (const k in api) call(k, 'setTier', ctx.tier);
    call('post', 'setSize', size.w, size.h, size.pr);
    last = 0; tellDay(true);
    if (BIG && !still && !query.has('day')) { // a new land starts at its own hour, unless the player has fixed the time
      const was = dayP; import('./sky.js').then((m) => { const W = m['WORLD_DAY'], d = typeof W === 'number' ? W : W?.[WORLD.id]; if (ctx.dayAuto && dayP - was < 0.01 && Number.isFinite(d)) ctx.setDay(d); }).catch(() => {});
    }
  }
  /** Build all shaders before the first frame, in the colour space post.js renders in. Never blocks longer than maxMs. */
  async function warm(maxMs = 6000) {
    let rt = null;
    try {
      if (api.post) { rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }); renderer.setRenderTarget(rt); }
      const p = renderer.compileAsync(ctx.scene, camera);
      renderer.setRenderTarget(null);
      await Promise.race([p, new Promise((r) => setTimeout(r, maxMs))]);
    } catch (e) { logOnce('shader warm-up', e); } finally { renderer.setRenderTarget(null); if (rt) rt.dispose(); }
  }

  /* ---- test hooks */
  function step(n = 1, render = true) { manual = true; let dt = 0; for (let i = 0; i < n; i++) dt = sim(1 / 60); if (render && !lost) { redrawQueued = false; draw(dt); } }
  function run() { manual = false; last = 0; gov.settle(); }
  const freeze = () => { manual = true; };
  Object.assign(ctx, { step, run, freeze });
  return { ctx, sim, draw, start, stop, goLive, warm, step, run, freeze, call, gov, windAt };
}

/** Message + reload button. Uses the UI when it has one, else a plain overlay. */
export function fatal(ctx, msg) {
  const ui = ctx && ctx.api && ctx.api.ui;
  if (ui && typeof ui.error === 'function') { try { ui.error(msg); return; } catch (e) { console.error(e); } }
  let d = document.getElementById('sw-fatal');
  if (!d) {
    d = document.createElement('div'); d.id = 'sw-fatal'; d.setAttribute('role', 'alert');
    d.style.cssText = 'position:fixed;inset:0;z-index:99;display:grid;place-content:center;justify-items:center;gap:20px;padding:24px;text-align:center;background:#141a33;color:#fff;font:18px/1.45 system-ui,sans-serif';
    const p = document.createElement('p'), b = document.createElement('button');
    b.textContent = 'Reload'; b.style.cssText = 'min-width:160px;min-height:56px;border:0;border-radius:28px;background:#f3c56b;color:#1a1530;font:600 18px system-ui,sans-serif';
    b.onclick = () => location.reload(); d.append(p, b); document.body.append(d);
  }
  d.firstChild.textContent = msg;
}

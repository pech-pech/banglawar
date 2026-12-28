// Shell of the score attack (owner D): the top page. Every world is one iframe (realm.html running main.js for one level).
// The next realm is built hidden, step by step while the player does nothing, and swapped in behind the curtain.
// Classic levels (?classic=1 or the saved tweak) skip all of this: main.js then runs in the top page as it always did.
import { WORLDS, LEVEL_IDS } from './worlds.js';
import { save } from './save.js';
import { get, apply, diff } from './config.js';
import { createRun } from './run.js';
import { createScoreUI } from './score-ui.js';

const QUIET_MS = 250, REST_CALM = 34, REST_MIN = 80, REST_MAX = 300, NEXT_AFTER = 100, NEXT_AFTER_PLAY = 300, GIVE_UP = 15000, GIVE_UP_BIG = 30000, READY_MAX = 8000;
const STATES = ['menu', 'how', 'settings', 'aim', 'draw', 'flight', 'shatter', 'end', 'regrow'];
const query = new URLSearchParams(location.search), num = (k) => { const n = parseInt(query.get(k), 10); return Number.isFinite(n) ? n >>> 0 : null; };
const build = /^(__|dev$|$)/.test(window.PGS_BUILD || '') ? document.querySelector('meta[name=pgs-build]')?.content || '' : window.PGS_BUILD;
const stamp = /^\w+$/.test(build) && !build.startsWith('__') ? build : '';
const SIZES = ['small', 'big'], lenOf = (size) => get(size === 'big' ? 'lenBig' : 'runLen');
const NO_BIG = 'The big arena did not load. Try again or play Small.', NO_SMALL = 'The small stage did not load. Try again.';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
/** Like wait, but time in the background does not count. */
const seen = async (ms) => { for (let t = 0; t < ms; t += document.hidden ? 0 : 250) await wait(250); };
const frames = (n) => new Promise((r) => { const t = setTimeout(r, 400), f = () => { if (n-- > 0) requestAnimationFrame(f); else { clearTimeout(t); r(); } }; f(); });

apply(save.get('tweaks', {}));
if (query.get('classic') === '1' || (query.get('classic') !== '0' && get('classic') === 1)) {
  const s = document.createElement('script');
  s.type = 'module'; s.src = new URL('./main.js' + new URL(import.meta.url).search, import.meta.url).href;
  document.body.append(s);
} else shell();

function shell() {
  let ui = null, live = null, next = null;      // realm records: { level, size, seed, n, run, frame, realm, state 'load'|'ready'|'failed', done }
  let run = null, coming = null;                // the run on screen; the run that Play starts
  let size = SIZES.find((s) => s === query.get('size')) || (save.get('size') === 'big' ? 'big' : 'small');   // the last picked stage size; ?size= skips the saved one
  let note = '';                                // one line for the menu: why the picked size did not start
  let phase = 'load';                           // load | menu | play | swap | end
  let seedAt = num('seed') ?? (query.has('layoutgate') ? 7 : null), fails = 0, nextTimer = 0, overlayOn = false;
  const stats = { swaps: [], built: [], steps: [], fails: 0 };

  /* ---- runs ---- */
  function newRun(seed, stageSize = size) {
    if (seed == null) { seed = seedAt ?? Math.floor(Math.random() * 4294967296) >>> 0; if (seedAt != null) seedAt = (seedAt + 1) >>> 0; }
    const r = createRun({ seed, cfg: get, size: stageSize }), forced = query.get('level');
    if (LEVEL_IDS.includes(forced)) { const world = r.world; r.world = (n) => (n === 1 ? forced : world(n)); }
    return r;
  }

  /* ---- gate: when may a hidden realm do its next heavy step ---- */
  const queue = [];
  let pump = 0, restAt = 0, restFor = 0, idleAt = 0, fingers = 0, touchAt = -1e9;
  const idle = () => {
    if (closing) return false;                         // nothing heavy while the curtain moves
    if (phase !== 'play' || overlayOn) return true;
    const c = live?.realm?.ctx; if (!c) return true;
    if (c.state === 'menu' || c.state === 'end') return true;
    if (fingers > 0 || c.api.play?.dragging) return false;                    // a finger down is aiming, or about to
    return calm() || (c.state === 'aim' && performance.now() - touchAt >= QUIET_MS);
  };
  /** The glass grows (the timer stands) or the last arrow is down: nobody aims, so the steps may follow each other closely. */
  const calm = () => { const c = live?.realm?.ctx; return !!c && (c.state === 'regrow' || !!c.api.play?.resting); };
  function drain() {
    pump = 0; if (!queue.length) return;
    const now = performance.now();
    // idleMs: how much quiet time this realm has had so far (Copy report, tests)
    const free = phase === 'play' && idle(); if (free && idleAt && next) next.idleMs += now - idleAt; idleAt = free ? now : 0;
    if (held && !swapping) { /* a test drives the realm by hand */ } else if (idle() && (phase !== 'play' || now >= restAt + (calm() ? REST_CALM : restFor))) {
      const { go, name } = queue.shift(), level = next?.level; restAt = Infinity; go();
      // the step runs in this very task's promise jobs: the next task sees how long it blocked
      // a cheap step earns a short rest, a dear one the full
      const playing = phase === 'play'; setTimeout(() => {
        const end = performance.now(), ms = end - now; restAt = end; restFor = Math.max(REST_MIN, Math.min(REST_MAX, ms * 3));
        if (playing) { stats.steps.push({ name, level, ms: Math.round(ms) }); if (stats.steps.length > 120) stats.steps.shift(); }
      }, 0);
    }
    if (queue.length) pump = setTimeout(drain, phase === 'play' ? 20 : 0);
  }
  const gate = (realm, name) => new Promise((go) => { queue.push({ realm, go, name }); if (!pump) pump = setTimeout(drain, 0); });
  function watchTouch(rec) {
    const w = rec.frame.contentWindow, down = new Set(), set = () => { fingers = down.size; touchAt = performance.now(); };
    w.addEventListener('pointerdown', (e) => { down.add(e.pointerId); set(); }, true);
    w.addEventListener('pointermove', (e) => { if (down.has(e.pointerId)) touchAt = performance.now(); }, true);
    for (const n of ['pointerup', 'pointercancel']) w.addEventListener(n, (e) => { down.delete(e.pointerId); set(); }, true);
  }

  /* ---- realms ---- */
  const box = document.createElement('div'); box.id = 'realms'; box.style.cssText = 'position:fixed;inset:0;z-index:0;overflow:hidden';
  const probe = document.createElement('i'); probe.setAttribute('aria-hidden', 'true');
  probe.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)';
  /** An iframe does not get the phone's safe area: hand it over. */
  function insets(rec) {
    const c = getComputedStyle(probe), root = rec?.frame.contentDocument?.documentElement; if (!root) return;
    for (const [k, v] of [['--st', c.paddingTop], ['--sr', c.paddingRight], ['--sb', c.paddingBottom], ['--sl', c.paddingLeft]]) root.style.setProperty(k, v);
  }
  addEventListener('resize', () => { insets(live); insets(next); });
  function make(r, n) {
    const rec = { level: r.world(n), size: r.size, seed: r.stageSeed(n), n, run: r, realm: null, state: 'load', done: null, idleMs: 0, t0: performance.now() };
    rec.wait = new Promise((ok) => { rec.done = (state) => { if (rec.state === 'load') { rec.state = state; ok(state); } }; });
    const q = new URLSearchParams({ level: rec.level, seed: rec.seed, n });
    if (r.size === 'big') q.set('size', 'big');
    for (const k of ['tier', 'still', 'view']) if (query.has(k)) q.set(k, query.get(k));
    if (stamp) q.set('v', stamp);
    const f = rec.frame = document.createElement('iframe');
    f.title = 'Glass Archery'; f.allow = 'autoplay; fullscreen'; f.tabIndex = -1;
    f.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;border:0;opacity:0;pointer-events:none;z-index:0;background:#0d0914';
    f.setAttribute('aria-hidden', 'true');
    f.addEventListener('load', () => insets(rec));
    f.addEventListener('error', () => rec.done('failed'));
    f.src = new URL('realm.html?' + q, document.baseURI).href;
    box.prepend(f);
    return rec;
  }
  const recOf = (realm) => [live, next].find((r) => r && (r.realm === realm || r.frame.contentWindow?.__gaRealm === realm)) || null;
  function drop(rec) {
    if (!rec) return;
    rec.done('failed'); rec.state = 'failed';
    const realm = rec.realm || rec.frame.contentWindow?.__gaRealm;
    for (let i = queue.length - 1; i >= 0; i--) if (queue[i].realm === realm) queue.splice(i, 1);
    try { realm?.drop(); } catch (e) { console.error('[glass] realm drop failed', e); }
    rec.frame.remove(); rec.frame.src = 'about:blank'; rec.realm = null;
    if (next === rec) next = null;
  }
  /** rec is an untouched first stage of run r (or of its twin with the same seed and size). */
  const fits = (rec, r) => !!rec && !rec.dead && !rec.used && rec.n === 1 && rec.size === r.size && rec.level === r.world(1) && rec.seed === r.stageSeed(1);
  /** Build stage n of run r behind the live realm. Never two hidden ones. */
  function prepare(r, n) {
    clearTimeout(nextTimer); nextTimer = 0;
    if (next && next.run === r && next.n === n && next.state !== 'failed') return next;
    drop(next); next = make(r, n);
    return next;
  }
  function soon(ms = NEXT_AFTER) { clearTimeout(nextTimer); nextTimer = held ? 0 : setTimeout(() => { if (!held && phase === 'play' && run && fails < 2) prepare(run, run.stage + 1); }, ms); }
  /** rec comes to the front, the old realm goes with all its memory. */
  function front(rec) {
    const old = live, view = old?.realm?.ctx.view;
    live = rec; if (next === rec) next = null;
    rec.frame.style.opacity = '1'; rec.frame.style.pointerEvents = 'auto'; rec.frame.style.zIndex = '1';
    rec.frame.removeAttribute('aria-hidden'); rec.frame.tabIndex = 0;
    fingers = 0; watchTouch(rec);
    rec.realm.wake(); insets(rec);
    if (old) drop(old);
    try { rec.frame.contentWindow.focus({ preventScroll: true }); } catch (_) { /* not focusable yet */ }
    return view;
  }

  /* ---- stages ---- */
  let swapping = false, closing = false, held = false, pendingClear = false;    // held: __test drives, no realm is built behind its back
  const nameOf = (level) => WORLDS[level]?.name || '';
  function startLive(r, n, seed, view) {
    r.begin(n); live.used = true;
    live.realm.start({ n, seed, view });
  }
  /** Curtain, next world, curtain. When that world does not come, the stage starts in the one that is here. */
  async function swapTo(r, n) {
    if (swapping) return null;
    swapping = true; phase = 'swap'; run = r;
    const was = r, gone = () => run !== was;
    try {
      const t0 = performance.now();
      closing = true;
      await ui.curtain(true, { n, name: nameOf(r.world(n)) });
      closing = false;
      const shut = performance.now();
      live?.realm?.sleep();                            // nobody sees it now: all power to the next one
      const here = live && !live.dead && live.size === r.size;                  // may this stage start in the world that is here?
      let rec = here && fails >= 2 ? null : prepare(r, n), state = 'failed';
      const readyFirst = rec?.state === 'ready';
      const come = () => Promise.race([rec.wait, seen(r.size === 'big' ? GIVE_UP_BIG : GIVE_UP).then(() => 'late')]);
      if (rec) state = await come();
      if (gone()) return null;
      if (state !== 'ready' && !here && live && !live.dead) {      // a Big stage never starts in a Small world or the other way: once more
        stats.fails++; console.warn('[glass] ' + r.size + ' stage ' + n + ' again: ' + (rec.why || state));
        if (state !== 'late') { drop(rec); rec = prepare(r, n); }  // a late one gets more time instead of a new start
        state = await come();
        if (gone()) return null;
        if (state !== 'ready') {
          stats.fails++; drop(rec); note = r.size === 'big' ? NO_BIG : NO_SMALL;
          if (!r.stage) coming = r;                    // nothing of it was played: the same first world for the next try
          run = null; return null;                     // finally: curtain off, menu
        }
      }
      const t1 = performance.now();
      let view;
      if (state === 'ready') { fails = 0; view = front(rec); } else {
        if (rec) { stats.fails++; fails++; drop(rec); console.warn('[glass] stage ' + n + ' stays in this world: ' + (rec.why || state)); }
        if (!live || live.dead) { ui.error('This game needs more graphics memory than the phone gave it. Please reload.'); return null; }
        live.realm.wake(); ui.curtain(true, { n, name: nameOf(live.level) });
      }
      ui.hud(r, { dev: isDev() });
      startLive(r, n, r.stageSeed(n), view);
      await frames(2);
      const t2 = performance.now();
      phase = 'play';
      await ui.curtain(false);
      if (!gone()) soon();                             // the glass still grows for about 2 s: the best time to build
      stats.swaps.push({ n, level: live.level, size: r.size, ready: readyFirst, shut: Math.round(shut - t0), wait: Math.round(t1 - shut), start: Math.round(t2 - t1), total: Math.round(performance.now() - shut) });
      return stats.swaps[stats.swaps.length - 1];
    } finally { swapping = closing = false; if (gone()) { live?.realm?.wake(); ui.curtain(false); host.menu(); } }
  }
  const isDev = () => Object.keys(diff()).length > 0;
  function showMenu() {
    const bests = Object.fromEntries(SIZES.map((s) => [s, save.bestRun(lenOf(s), s)]));
    ui.menu({ best: bests[size], bests, size, note, dev: isDev() });
  }

  const host = window.__gaHost = {
    get run() { return run; }, get size() { return size; },
    gate, busy: () => phase === 'play', quality: () => (live?.realm?.ctx ? live.realm.quality() : null),
    progress(realm, p, label) { if (phase === 'load' && !(next && live)) ui.progress(p, label); },
    ready(realm) { const r = recOf(realm); if (r && (realm.size || 'small') !== r.size) host.failed(realm, 'The world came in the wrong size.'); else if (r) { r.realm = realm; r.done('ready'); if (r === next) stats.built.push({ n: r.n, level: r.level, size: r.size, s: Math.round((performance.now() - r.t0) / 100) / 10, idle: Math.round(r.idleMs / 100) / 10 }); } },
    failed(realm, msg) {
      const r = recOf(realm); if (!r) return;
      r.why = msg; r.done('failed');
      if (r !== live) { r.state = 'failed'; return; }
      r.dead = true;                                   // the live one lost its picture: same stage again in a new realm
      if (run && phase === 'play') { run.pause(); swapTo(run, run.stage); } else if (phase === 'menu' || phase === 'end') prepare(coming, 1);
    },
    /** want = 'small' | 'big'; left out: the last picked size. */
    play(want) {
      if (swapping || phase === 'load' || !coming) return;
      if (SIZES.includes(want)) { size = want; save.set('size', size); }
      if (coming.size !== size) coming = newRun(coming.seed, size);               // same seed, so the same worlds; prepare() drops the other hidden one
      const r = coming; coming = null; fails = 0; note = '';
      if (fits(live, r)) {   // its world is the menu's background: no curtain
        if (next && next.run !== r) drop(next);
        live.run = run = r; phase = 'play'; ui.hud(r, { dev: isDev() }); startLive(r, 1, live.seed); soon(NEXT_AFTER_PLAY);
      } else swapTo(r, 1);
    },
    menu() {
      run = null; if (swapping) return;                // swapTo sees that and comes back here
      clearTimeout(nextTimer); phase = 'menu'; pendingClear = false;
      try { live?.realm?.toMenu(); } catch (e) { console.error('[glass] toMenu failed', e); }
      showMenu(); line();
    },
    cleared() { if (!run) return; if (held) { pendingClear = true; return; } swapTo(run, run.stage + 1); },
    async over() {
      const r = run; if (!r) return;
      phase = 'end'; clearTimeout(nextTimer);
      if (!held) await ui.timeUp();
      if (run !== r) return;
      const s = r.summary(), old = save.bestRun(s.length, r.size), best = save.setBestRun(s.length, s.score, r.size);
      ui.over(s, { best, isBest: s.score > old }); line();
    },
    overlay(on) { overlayOn = !!on; ui.hidden(overlayOn); if (on) run?.pause(); },
    settings() { live?.realm?.settings(); },
    tweaks() {
      apply(save.get('tweaks', {}));
      if (coming && coming.time !== lenOf(coming.size)) {   // the length is fixed when a run is made: same run, new clock
        const was = coming; coming = newRun(was.seed, was.size);
        for (const rec of [live, next]) if (rec?.run === was) rec.run = coming;
      }
      if (phase === 'menu') showMenu(); else if (phase === 'play' && run) ui.hud(run, { dev: isDev() });   // the DEV badge at once
    },
    report() {
      const c = live?.realm?.ctx, s = c?.stats || {};
      return JSON.stringify({
        game: 'glass-archery', mode: 'score', build: window.PGS_BUILD || 'dev', run: run ? { ...run.summary(), size: run.size, barriers: run.barriers } : null, best: save.bestRun(run?.summary().length ?? lenOf(size), run?.size ?? size), size: live?.size, phase, stage: run?.stage, hits: run?.hits,
        level: live?.level, seed: live?.realm?.ctx.seed, view: c?.view, look: c?.api?.looks?.id, swaps: stats.swaps.slice(-12), built: stats.built.slice(-12), slowestStep: Math.max(0, ...stats.steps.map((s) => s.ms)), slowSteps: stats.steps.slice().sort((a, b) => b.ms - a.ms).slice(0, 6), fails: stats.fails,
        stats: { fps: s.fps, p50: s.p50, p95: s.p95, tier: s.tier, pr: s.pr, gpu: s.gpu, calls: s.calls, tris: s.tris, screen: innerWidth + 'x' + innerHeight, dpr: devicePixelRatio || 1 },
        shots: run?.logs || [], tweaksChanged: diff(),
      });
    },
  };
  /** The run after this one: its first world is built behind the menu or the end card, so Play has nothing to wait for. */
  function line() { if (!coming) coming = newRun(); if (!held && !fits(live, coming)) prepare(coming, 1); }

  /* ---- boot ---- */
  ui = createScoreUI(host);
  ui.progress(0, 'Lighting the lamps');
  document.getElementById('gl')?.remove(); document.getElementById('ui')?.remove();
  document.body.append(box, probe);
  document.body.style.touchAction = 'none';
  const test = makeTest();
  boot();
  async function boot() {
    coming = newRun();
    for (let i = 0; i < 2; i++) {
      if (i && size === 'big') { size = 'small'; note = NO_BIG; coming = newRun(coming.seed); }   // this phone cannot hold Big: the menu comes up with Small
      const rec = prepare(coming, 1), state = await rec.wait;
      if (state === 'ready') { front(rec); phase = 'menu'; showMenu(); test.booted = true; bootDone(); return; }
      if (i) { ui.error(rec.why || 'The world did not load. Please reload.'); return; }
      drop(rec);
    }
  }

  /* ---- window.__test: the layout gate and the e2e tests drive the live realm through this ---- */
  var bootDone;                                        // set inside makeTest, which runs before boot()
  function makeTest() {
    const booted = new Promise((r) => { bootDone = r; }), whenUp = (fn) => booted.then(fn);
    const inner = () => live.frame.contentWindow.__test;
    const hold = () => { held = true; clearTimeout(nextTimer); };
    /** An in-game state needs a run: the fixed one, with an empty clock, unless one is on. */
    function ensure() {
      if (run && phase === 'play' && run.phase !== 'over') return;
      run = newRun(7, live.size); coming ??= newRun(); phase = 'play';
      ui.hud(run, { dev: isDev() }); run.begin(1); live.used = true;
      live.realm.start({ n: 1, seed: run.stageSeed(1) });
    }
    const t = {
      booted: false, ready: null, states: () => STATES.slice(), host, stats,
      get ctx() { return live?.realm?.ctx || null; }, get realm() { return live?.realm || null; }, get next() { return next && { n: next.n, level: next.level, size: next.size, state: next.state }; },
      goto: (name) => whenUp(async () => {
        if (!STATES.includes(name) && !['tail', 'third', 'cover'].includes(name)) throw new Error('unknown state ' + name);
        hold(); overlayOn && inner().goto('menu');
        if (name === 'menu' || name === 'how' || name === 'settings') {
          run = null; phase = 'menu'; showMenu(); await inner().goto(name === 'settings' ? 'settings' : 'menu');
          if (name === 'how') ui.how();
          return name;
        }
        run = name === 'end' ? null : run; ensure();
        if (name !== 'end') { await inner().goto(name); return live.realm.ctx.state; }
        await inner().goto('aim');                     // a full run's worth of numbers on the card, then the clock runs out
        const sizes = ['big', 'medium', 'small', 'medium'];
        for (let n = 1; n <= 9; n++) { run.begin(n); for (let k = 0; k < 4; k++) { run.shot(); run.hit({ size: sizes[k], bull: (n + k) % 3 === 0, moving: k < 2, disc: k }); } }
        run.begin(10); run.resume(); run.tick(1e6); await inner().step(2);
        return live.realm.ctx.state;
      }),
      step: (n = 1) => whenUp(() => { hold(); return inner().step(n); }),
      seed: (n) => whenUp(() => inner().seed(n)),
      hold: (on) => inner().hold(on), clearCovers: () => inner().clearCovers(), bestAngle: (far = 0) => inner().bestAngle(far),
      /** The loops run again after goto/step; a stage cleared meanwhile moves on now. */
      run() { held = false; inner().run(); if (phase === 'play') soon(); if (pendingClear) { pendingClear = false; host.cleared(); } },
      /** Next stage now, whatever stands. Resolves with its times when the curtain is open. */
      swap: () => whenUp(async () => {
        ensure(); while (swapping) await wait(50);
        pendingClear = false; const was = held;
        const s = await swapTo(run, run.stage + 1);
        if (was) { await inner().step(1); }
        return s;
      }),
    };
    // the first realm's modules stand, or READY_MAX went by: goto, step and seed wait for the boot themselves
    t.ready = Promise.race([booted, wait(READY_MAX)]).then(() => true);
    window.__test = t;
    return t;
  }
}

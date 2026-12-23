// War Table shell (CONTRACT section 9). Builds `app`, routes screens by run.phase, autosaves.
// Screens live in ../ui/index.js. Modules are imported dynamically so a broken file shows a message, not a blank page.

const root = document.getElementById('app');
const over = document.getElementById('overlay');
const build = window.PGS_BUILD
  || document.querySelector('meta[name=pgs-build]')?.content
  || 'dev';

let markReady;
let seedBase = 1;
window.__test = {
  ready: new Promise((res) => { markReady = res; }),
  states: () => STATES.slice(),
  goto: async (name) => { await window.__test.ready; await gotoState(name); },
  seed: (n) => { seedBase = n >>> 0; },
};
const STATES = ['start', 'draft-first', 'draft-selected', 'draft-last', 'kingdom',
  'battle-mid', 'battle-end', 'result', 'end', 'settings'];

let M = null;          // loaded modules
let SCREENS = null;
let app = null;
let lastError = '';
let screenOff = null;  // screen object whose leave() is still owed
let overlayOff = null;
let dirty = false;     // screen needs a redraw when the overlay closes
let skipPop = 0;       // popstate events caused by our own history.back()
let pushLater = false; // overlay opened while such a back was still pending

// ---------- errors ----------

function errorText(err) {
  return String((err && (err.stack || err.message)) || err);
}

function showError(el, err, inOverlay) {
  lastError = errorText(err);
  console.error(err);
  el.textContent = '';
  const box = document.createElement('div');
  box.id = 'app-error';
  box.style.cssText = 'margin:16px;padding:16px;border:1px solid #e07f41;border-radius:10px;background:#0e0907;' +
    'color:#fff4e0;font:15px system-ui,sans-serif;overflow-wrap:anywhere';
  const head = document.createElement('p');
  head.textContent = 'Something went wrong on this screen.';
  const msg = document.createElement('p');
  msg.style.cssText = 'font-size:12px;opacity:.8';
  msg.textContent = String((err && err.message) || err).slice(0, 200);
  const button = (id, label, onClick) => {
    const b = document.createElement('button');
    b.id = id;
    b.type = 'button';
    b.textContent = label;
    b.style.cssText = 'min-height:56px;padding:0 18px;margin:6px 8px 0 0;border:1px solid #e07f41;border-radius:10px;' +
      'background:transparent;color:#fff4e0;font:600 15px system-ui,sans-serif';
    b.addEventListener('click', () => onClick(b));
    return b;
  };
  box.append(head, msg, button('copy-report', 'Copy report', async (b) => {
    b.textContent = (await copyReport()) ? 'Copied' : 'Copy failed';
  }));
  if (app) {
    box.append(inOverlay
      ? button('error-close', 'Close', () => app.act.close())
      // Drops the saved war: a run that cannot be drawn would otherwise come back on every load.
      : button('error-reset', 'Back to start', () => resetToStart()));
  }
  el.append(box);
}

function resetToStart() {
  try { app.store.clearRun(); } catch (_) {}
  app.run = null;
  app.unlockInfo = null;
  app.screen = 'start';
  lastError = '';
  dropOverlay();
  render();
}

// ---------- rendering ----------

function leave(screen) {
  try { screen?.leave?.(); } catch (e) { console.error(e); }
}

function render() {
  leave(screenOff);
  screenOff = null;
  dirty = false;
  try {
    const s = SCREENS[app.screen];
    if (!s) throw new Error('No screen: ' + app.screen);
    screenOff = s;
    s.render(root, app);
  } catch (e) {
    showError(root, e, false);
  }
}

function renderOverlay() {
  leave(overlayOff);
  overlayOff = null;
  // Kingdom and Settings cover everything: hide the screen behind them from taps and readers.
  root.style.visibility = app.overlay ? 'hidden' : '';
  if (!app.overlay) {
    over.hidden = true;
    over.textContent = '';
    return;
  }
  over.hidden = false;
  try {
    const s = SCREENS[app.overlay.name];
    if (!s) throw new Error('No overlay: ' + app.overlay.name);
    overlayOff = s;
    s.render(over, app);
  } catch (e) {
    showError(over, e, true);
  }
}

// ---------- overlay + browser back ----------

function hasEntry() {
  return !!(history.state && history.state.wtOverlay);
}

function pushEntry() {
  if (skipPop) pushLater = true;
  else if (!hasEntry()) history.pushState({ wtOverlay: 1 }, '');
}

// Close without touching the screen underneath.
function dropOverlay() {
  if (!app.overlay) return;
  app.overlay = null;
  renderOverlay();
  if (pushLater) pushLater = false;
  else if (hasEntry() && !skipPop) {
    skipPop++;
    history.back();
  }
}

function afterClose() {
  if (dirty) render();
}

window.addEventListener('popstate', () => {
  if (!app) return;
  if (skipPop) {
    skipPop--;
    if (pushLater) { pushLater = false; history.pushState({ wtOverlay: 1 }, ''); }
    return;
  }
  if (app.overlay) {
    app.overlay = null;
    renderOverlay();
    afterClose();
  }
});

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && app?.overlay) app.act.close();
});

// ---------- double tap guard ----------
// A second tap on the same spot right after an act would land on the next screen's button
// (#battle-next then #result-next sit in the same place). Swallow only that tap. admin default: 350 ms, 40 px.

let tap = { t: -1e9, x: 0, y: 0 };
let guard = null;
let swallowing = false;

function near(a, e) {
  return Math.abs(a.x - e.clientX) < 40 && Math.abs(a.y - e.clientY) < 40;
}

window.addEventListener('pointerdown', (e) => {
  swallowing = !!guard && performance.now() - guard.t < 350 && near(guard, e);
  if (swallowing) { e.stopPropagation(); e.preventDefault(); }
}, true);
window.addEventListener('pointerup', (e) => {
  if (swallowing) e.stopPropagation();
}, true);
window.addEventListener('click', (e) => {
  if (e.detail === 0) return; // keyboard or script click
  if (guard && performance.now() - guard.t < 350 && near(guard, e)) {
    e.stopPropagation();
    e.preventDefault();
    return;
  }
  tap = { t: performance.now(), x: e.clientX, y: e.clientY };
}, true);

function armGuard() {
  const now = performance.now();
  if (now - tap.t < 1000) guard = { t: now, x: tap.x, y: tap.y };
}

// ---------- report ----------

function reportText() {
  let text;
  try {
    text = M.report.buildReport(app.run, { build, cfg: app.run?.cfg || app.cfg, store: app.store });
  } catch (e) {
    text = 'War Table report\nbuild ' + build + '\nseed ' + (app?.run?.seedText || '-') +
      '\nreport failed: ' + errorText(e);
  }
  return lastError ? text + '\nerror: ' + lastError : text;
}

async function copyReport() {
  const text = reportText();
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (_) {}
  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.style.cssText = 'position:fixed;left:-9999px;top:0';
    document.body.append(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    return ok;
  } catch (_) {
    return false;
  }
}

// ---------- app ----------

function makeApp() {
  const { config, save, unlocks, cards, lords, view, run: engine, rng } = M;
  let storage = null;
  try { storage = window.localStorage; } catch (_) {}
  const store = save.makeStore(storage);

  const fullCfg = (c) => ({ ...config.defaultCfg(), ...(c || {}) });
  const marks = () => (typeof store.marks === 'function' ? store.marks() : store.marks) || 0;
  const unlocked = (cfg = a.cfg) => unlocks.unlockedFrom(marks(), cfg);
  const autosave = () => { try { if (a.run) store.saveRun(a.run); } catch (e) { console.error(e); } };

  const a = {
    run: null,
    store,
    cfg: fullCfg(store.cfg()),
    build,
    screen: 'start',
    overlay: null,
    unlockInfo: null,
    view,
    tags: cards.TAGS || ['BLADE', 'GUARD', 'BOW', 'BEAST', 'LORE'],
    defs: config.CFG_DEFS,
    isDev: () => config.isDev(a.cfg) || !!(a.run && config.isDev(a.run.cfg)),
    marks,
    unlocks: () => unlocked(),
    track: () => {
      const have = marks();
      return unlocks.TRACK.map((row) => ({
        ...row,
        done: have >= row.marks,
        name: ({ card: cards.CARD, lord: lords.LORD, modifier: unlocks.MODIFIERS })[row.type]?.[row.id]?.name || row.id,
      }));
    },
  };

  // Run one act; an engine throw shows the error box instead of dying silently.
  const safe = (fn) => (...args) => {
    try {
      return fn(...args);
    } catch (e) {
      showError(a.overlay ? over : root, e, !!a.overlay);
      return undefined;
    }
  };

  function go(screen) {
    armGuard();
    a.screen = screen;
    lastError = '';
    dropOverlay();
    render();
  }

  function start({ modifierId, seedText, replay }) {
    const cfg = { ...a.cfg };
    const open = unlocked(cfg);
    // admin default: a modifier that is not unlocked is ignored.
    const mod = modifierId && (open.modifiers || []).includes(modifierId) ? modifierId : null;
    const seed = seedText || rng.seedToText((Math.random() * 0x100000000) >>> 0);
    a.run = engine.createRun({ seedText: seed, cfg, unlocks: open, modifierId: mod, replay });
    a.unlockInfo = null;
    autosave();
    go(a.run.phase);
  }

  // Engine step for the current run: skipped in the wrong phase, saved and redrawn only if it moved.
  function step(phase, fn) {
    const run = a.run;
    if (!run || run.phase !== phase) return;
    const before = run.phase + run.round + '.' + run.pickNo;
    a.run = fn(run) || run;
    if (a.run.phase + a.run.round + '.' + a.run.pickNo === before) return;
    if (a.run.phase === 'end' && !a.run.unlockInfo) {
      // Saved on the run so a reload on the end screen neither loses it nor awards twice.
      a.run.unlockInfo = unlocks.awardRun(store, a.run);
      a.unlockInfo = a.run.unlockInfo;
    }
    autosave();
    go(a.run.phase);
  }

  function setCfg(cfg) {
    const wasDev = a.isDev();
    const beatOnly = Object.keys({ ...a.cfg, ...cfg }).every((k) => k === 'beatMs' || a.cfg[k] === cfg[k]);
    a.cfg = cfg;
    store.setCfg(cfg);
    // beatMs applies now; everything else applies to the next new run.
    if (a.run && a.run.cfg.beatMs !== cfg.beatMs) {
      a.run.cfg.beatMs = cfg.beatMs;
      autosave();
    }
    if (!beatOnly || a.isDev() !== wasDev) dirty = true;
    refresh();
  }

  // After a settings change: redraw the overlay if one is open, else the screen.
  function refresh() {
    if (a.overlay) renderOverlay();
    else render();
  }

  a.act = {
    newRun: safe((opts = {}) => start({ modifierId: opts.modifierId, seedText: opts.seedText, replay: false })),
    sameSeed: safe(() => {
      if (a.run) start({ seedText: a.run.seedText, modifierId: a.run.modifierId, replay: true });
    }),
    continueRun: safe(() => {
      const run = a.run || loadSaved(store);
      if (!run) return;
      a.run = run;
      a.unlockInfo = run.unlockInfo || null;
      go(run.phase);
    }),
    pick: safe((index) => step('draft', (run) => engine.pickCard(run, index))),
    endBattle: safe(() => step('battle', (run) => engine.endBattle(run))),
    next: safe(() => step('result', (run) => engine.nextRound(run))),
    home: safe(() => {
      if (a.run && a.run.phase === 'end') {
        store.clearRun();
        a.run = null;
        a.unlockInfo = null;
      }
      go('start');
    }),
    open: safe((name, arg) => {
      a.overlay = { name, arg };
      pushEntry();
      renderOverlay();
    }),
    close: safe(() => {
      if (!a.overlay) return;
      dropOverlay();
      afterClose();
    }),
    setCfg: safe((key, val) => {
      const def = config.CFG_DEFS.find((d) => d.key === key);
      const n = Number(val);
      if (!def || val === '' || !Number.isFinite(n)) return;
      setCfg({ ...a.cfg, [key]: Math.min(def.max, Math.max(def.min, n)) });
    }),
    resetCfg: safe(() => setCfg(config.defaultCfg())),
    savePreset: safe((name) => {
      if (!name) return;
      store.savePreset(name, { ...a.cfg });
      refresh();
    }),
    loadPreset: safe((name) => {
      const p = store.presets().find((x) => x.name === name);
      if (p) setCfg(fullCfg(p.cfg));
    }),
    deletePreset: safe((name) => {
      store.deletePreset(name);
      refresh();
    }),
    presetCode: safe((name) => config.encodePreset(name || 'preset', a.cfg)),
    importPreset: (code) => {
      try {
        const p = config.decodePreset(String(code || '').trim());
        if (!p) return false;
        setCfg(fullCfg(p.cfg));
        return true;
      } catch (e) {
        console.error(e);
        return false;
      }
    },
    copyReport,
    setPref: safe((k, v) => {
      store.setPrefs({ ...store.prefs(), [k]: v });
      dirty = true;
      refresh();
    }),
  };
  return a;
}

function loadSaved(store) {
  try {
    const run = store.loadRun();
    return run && run.v === 1 && ['draft', 'battle', 'result', 'end'].includes(run.phase) ? run : null;
  } catch (e) {
    console.error(e);
    return null;
  }
}

// ---------- test hook ----------
// Builds each state from a seeded run with default cfg. Never writes the player's save or marks.

async function gotoState(name) {
  if (!STATES.includes(name)) throw new Error('Unknown state: ' + name);
  const { config, save, unlocks, run: engine, rng } = M;
  const cfg = config.defaultCfg();
  const mem = new Map();
  const memStore = save.makeStore({
    getItem: (k) => (mem.has(k) ? mem.get(k) : null),
    setItem: (k, v) => mem.set(k, String(v)),
    removeItem: (k) => mem.delete(k),
  });
  let run = engine.createRun({ seedText: rng.seedToText(seedBase), cfg, unlocks: unlocks.unlockedFrom(0, cfg) });
  const draftTo = (pickNo) => {
    while (run.phase === 'draft' && run.pickNo < pickNo) run = engine.pickCard(run, engine.autoPick(run));
  };
  const toBattle = () => {
    while (run.phase === 'draft') run = engine.pickCard(run, engine.autoPick(run));
  };

  dropOverlay();
  lastError = '';
  guard = null;
  app.unlockInfo = null;
  let screen = 'draft';
  if (name === 'start' || name === 'settings') screen = 'start';
  else if (name === 'draft-last') draftTo(cfg.picks);
  else if (name === 'kingdom') draftTo(4);
  else if (name === 'battle-mid' || name === 'battle-end') { toBattle(); screen = 'battle'; }
  else if (name === 'result') { toBattle(); run = engine.endBattle(run); screen = 'result'; }
  else if (name === 'end') {
    while (run.phase !== 'end') {
      toBattle();
      run = engine.nextRound(engine.endBattle(run));
    }
    run.unlockInfo = app.unlockInfo = unlocks.awardRun(memStore, run);
    screen = 'end';
  }
  app.run = screen === 'start' ? null : run;
  app.screen = screen;
  render();

  if (name === 'draft-selected') {
    (await import('../ui/draft.js')).select(0);
  } else if (name === 'battle-mid' || name === 'battle-end') {
    const last = M.view.battleView(run).log.steps.length - 1;
    (await import('../ui/battle.js')).seek(name === 'battle-mid' ? Math.floor(last / 2) : last);
  } else if (name === 'kingdom' || name === 'settings') {
    // No history entry here: the hook must be able to jump between states.
    app.overlay = { name, arg: name === 'kingdom' ? 0 : undefined };
    renderOverlay();
  }
  await new Promise((res) => requestAnimationFrame(() => res()));
}

// ---------- boot ----------

async function boot() {
  const names = ['rng', 'cards', 'lords', 'config', 'save', 'unlocks', 'report', 'run', 'view'];
  const [ui, ...mods] = await Promise.all([
    import('../ui/index.js'),
    ...names.map((n) => import('./' + n + '.js')),
  ]);
  M = Object.fromEntries(names.map((n, i) => [n, mods[i]]));
  SCREENS = ui.SCREENS;
  app = makeApp();
  const saved = loadSaved(app.store);
  if (saved) {
    app.run = saved;
    app.unlockInfo = saved.unlockInfo || null;
    app.screen = saved.phase;
  }
  render();
}

boot().catch((e) => showError(root, e, false)).finally(() => markReady());

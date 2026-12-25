/* Pincushion core (M1, contract pc-1): run loop, lab, ctx, canvas, HUD, menu, perk/end overlays, saves, __test. */
(function () {
  'use strict';
  var BOW = window.BOW = window.BOW || {};

  var pal = BOW.pal = {
    sky: '#BFE8FF', skyFar: '#E3F5FF', grass: '#7BD389', grassDark: '#5BB56B', lane: '#9BE09F', sand: '#F6E7B4', wood: '#B9793F',
    woodDark: '#8A5428', ink: '#1F2A44', white: '#FFFFFF', ringGold: '#FFD23F', ringRed: '#EF4B4B', ringBlue: '#3FA7F5',
    ringBlack: '#2B2D42', ringWhite: '#FFFFFF', accent: '#FF7A00', bad: '#D7263D', good: '#1FA35C', calm: '#1FA35C', panel: '#FFFFFF', panelInk: '#1F2A44'
  };

  var SAVE_KEY = 'bow-pincushion-v1';
  var STAGE_END_DELAY = 0.7;
  var WATCHDOG = 6;
  var LAB_ARROWS = 99;
  var LAB_STAGES = 12;
  var LAB_LINES = 20;
  var EDGE = 24;                 // px: touches starting this close to a side edge belong to Android back

  BOW.COMMON_TWEAKS = [
    { key: 'arrows', label: 'Arrows per stage', min: 3, max: 10, step: 1, def: 5 },
    { key: 'quotaMul', label: 'Quota x', min: 0.3, max: 1.2, step: 0.05, def: 0.6 },
    { key: 'quotaGrow', label: 'Quota grow / stage', min: 0, max: 0.15, step: 0.01, def: 0.06 },
    { key: 'startStage', label: 'Start stage', min: 1, max: 12, step: 1, def: 1 }
  ];
  BOW.CORE_PERK = { id: 'quiver', name: 'Quiver', desc: '+1 arrow each stage', max: 1 };
  BOW.game = BOW.game || null;
  BOW.ctx = null;
  BOW.shots = BOW.shots || [];
  BOW.labLog = BOW.labLog || [];

  BOW.mulberry32 = function (seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  BOW.ringScore = function (d, r) {
    if (!(r > 0) || !(d <= r)) return 0;
    return Math.max(1, 10 - Math.floor(d / r * 10));
  };

  BOW.drawTarget = function (g, x, y, r, alpha) {
    if (!(r > 0)) return;
    var cols = [pal.ringWhite, pal.ringBlack, pal.ringBlue, pal.ringRed, pal.ringGold];
    g.save();
    g.globalAlpha *= alpha == null ? 1 : alpha;
    g.lineWidth = Math.max(0.5, r * 0.018);
    g.strokeStyle = pal.ink;
    for (var i = 0; i < cols.length; i++) {
      g.beginPath();
      g.arc(x, y, r * (1 - i * 0.2), 0, Math.PI * 2);
      g.fillStyle = cols[i];
      g.fill();
      g.stroke();
    }
    g.beginPath();
    g.arc(x, y, Math.max(1, r * 0.055), 0, Math.PI * 2);
    g.fillStyle = pal.ringGold;
    g.fill();
    g.stroke();
    g.restore();
  };

  /* ---------- state ---------- */
  var screen = 'menu';          // 'menu' | 'how' | 'play' | 'perk' | 'end' (lab runs in 'play' with run.lab)
  var run = null;               // private run data
  var pops = [];
  var els = {};
  var cv = null, g = null, W = 0, H = 0, dpr = 1;
  var booted = false, reduced = false, lastT = 0, hudSig = '', settingsWas = false;
  var pointerId = null;
  var endOpenedAt = 0;
  var warned = {};
  var nextSeed = Date.now() % 100000; // admin default: default seed value only

  function warn(where, e) {
    if (warned[where]) return;
    warned[where] = true;
    try { console.error('[bow] ' + where, e); } catch (_) {}
  }
  function now() { return window.performance && performance.now ? performance.now() : Date.now(); }
  function settingsOpen() {
    try { return !!(BOW.settings && BOW.settings.isOpen && BOW.settings.isOpen()); } catch (e) { warn('settings.isOpen', e); return false; }
  }
  function defOf(key) {
    var lists = [BOW.COMMON_TWEAKS, (BOW.game && BOW.game.tweaks) || []];
    for (var i = 0; i < lists.length; i++)
      for (var j = 0; j < lists[i].length; j++) if (lists[i][j].key === key) return lists[i][j].def;
    return undefined;
  }
  function tw(key) {
    var v;
    try { if (BOW.settings && BOW.settings.tw) v = BOW.settings.tw(key); } catch (e) { warn('settings.tw', e); }
    return typeof v === 'number' && isFinite(v) ? v : defOf(key);
  }

  BOW.pop = function (x, y, text, color) {
    pops.push({ x: x, y: y, text: String(text), color: color || pal.ink, age: 0 });
    if (pops.length > 30) pops.shift();
  };

  /* ---------- saves ---------- */
  var memSave = {};
  BOW.save = {
    get: function () {
      try {
        var raw = localStorage.getItem(SAVE_KEY);
        if (raw) { var o = JSON.parse(raw); if (o && typeof o === 'object') return o; }
      } catch (_) {}
      return Object.assign({}, memSave);
    },
    set: function (obj) {
      var cur = BOW.save.get();
      var out = Object.assign({}, cur, obj || {});
      ['best', 'bestStage'].forEach(function (k) {
        var v = Math.max(+cur[k] || 0, +(obj && obj[k]) || 0);
        if (v) out[k] = v;
      });
      memSave = out;
      try { localStorage.setItem(SAVE_KEY, JSON.stringify(out)); } catch (_) {}
      return out;
    }
  };

  /* ---------- run ---------- */
  function stageRng(seed, stage) { return BOW.mulberry32((seed ^ Math.imul(stage, 0x9E3779B1)) >>> 0); }
  function perkRng(seed, stage) { return BOW.mulberry32((seed ^ 0xA5A5A5A5 ^ Math.imul(stage, 7919)) >>> 0); }

  function makeRun(seed, lab) {
    var r = {
      seed: seed, stage: 1, startStage: 1, arrows: 0, score: 0, quota: 0, total: 0, t: 0, lab: !!lab,
      perks: {}, pending: [], nextId: 1, endPending: false, endTimer: 0
    };
    var ctx = {
      g: g,
      rng: stageRng(seed, 1),      // re-made at every stage start
      lab: r.lab,
      reduced: reduced,
      perk: function (id) { return r.perks[id] || 0; },
      tw: tw,
      canFire: function () { return ctx === BOW.ctx && ctx.arrows > 0 && !ctx.paused && !r.endPending; },
      fire: function () {           // -> arrow id (>= 1), 0 = refused
        if (!ctx.canFire()) return 0;
        if (!r.lab) ctx.arrows--;
        var id = r.nextId++;
        r.pending.push({ id: id, age: 0 });
        return id;
      },
      refund: function (n) {
        n = Math.floor(+n) || 0;
        if (ctx !== BOW.ctx || r.lab || n <= 0 || screen !== 'play') return;
        ctx.arrows += n;
        r.endPending = false;       // a refund during the end delay reopens the stage
        r.endTimer = 0;
      },
      shot: function (id, points, info) {
        if (ctx !== BOW.ctx) return;
        var at = -1;
        for (var i = 0; i < r.pending.length; i++) if (r.pending[i].id === id) { at = i; break; }
        if (at < 0) return;         // late, unknown or repeat id
        r.pending.splice(at, 1);
        var p = typeof points === 'number' && isFinite(points) && points > 0 ? points : 0;
        ctx.score += p;
        ctx.total += p;
        BOW.shots.push({ stage: ctx.stage, pts: p, info: info || {} });
        if (BOW.shots.length > 500) BOW.shots.shift();
        if (r.lab) labLine(info && info.text != null ? String(info.text) : 'pts ' + p);
        else BOW.save.set({ best: ctx.total });
      }
    };
    ['seed', 'stage', 'arrows', 'score', 'quota', 'total', 't'].forEach(function (k) {
      Object.defineProperty(ctx, k, { enumerable: true, get: function () { return r[k]; }, set: function (v) { r[k] = v; } });
    });
    Object.defineProperty(ctx, 'W', { enumerable: true, get: function () { return W; } });
    Object.defineProperty(ctx, 'H', { enumerable: true, get: function () { return H; } });
    Object.defineProperty(ctx, 'paused', { enumerable: true, get: function () { return screen !== 'play' || settingsOpen(); } });
    r.ctx = ctx;
    return r;
  }

  function labLine(text) {
    BOW.labLog.push(text);
    while (BOW.labLog.length > LAB_LINES) BOW.labLog.shift();
    if (els.labline) els.labline.textContent = text;
  }

  function computeQuota() {
    var c = run.ctx, par = 0;
    if (run.lab) { c.quota = 0; return; }
    try { par = +BOW.game.par(c.stage, c) || 0; } catch (e) { warn('game.par', e); }
    c.quota = Math.max(0, Math.ceil(tw('arrows') * par * (tw('quotaMul') + tw('quotaGrow') * (c.stage - 1)) - 1e-9));
  }

  function beginStage() {
    var c = run.ctx;
    c.rng = stageRng(c.seed, c.stage);
    c.arrows = run.lab ? LAB_ARROWS : Math.round(tw('arrows')) + c.perk('quiver');
    c.score = 0;
    run.pending = [];
    run.endPending = false;
    run.endTimer = 0;
    pointerId = null;
    pops.length = 0;
    screen = 'play';
    showOnly(null);
    updateHud(true);              // HUD / lab bar height must be settled before measuring the canvas
    resize();
    computeQuota();
    try { BOW.game.stage(c); } catch (e) { warn('game.stage', e); }
    updateHud(true);
  }

  function stopRun() {
    if (run && BOW.game && BOW.game.stop) { try { BOW.game.stop(run.ctx); } catch (e) { warn('game.stop', e); } }
    run = null;
    BOW.ctx = null;
    pointerId = null;
    pops.length = 0;
  }

  function pickSeed(seed) {
    var s = seed == null || seed === '' || !isFinite(+seed) ? nextSeed : Math.floor(+seed);
    s = s >>> 0;
    nextSeed = s;
    if (els.seed) els.seed.value = String(s);
    return s;
  }
  function newRun(seed, lab) {
    stopRun();
    BOW.shots.length = 0;
    run = makeRun(seed, lab);
    BOW.ctx = run.ctx;
  }

  BOW.startRun = function (seed) {
    if (!BOW.game) return;
    newRun(pickSeed(seed), false);
    run.ctx.stage = run.startStage = Math.max(1, Math.round(tw('startStage') || 1));
    beginStage();
  };

  function clampStage(n) { return Math.min(LAB_STAGES, Math.max(1, Math.round(+n) || 1)); }

  BOW.startLab = function (stage) {
    if (!BOW.game) return;
    newRun(pickSeed(els.seed ? els.seed.value : nextSeed), true);
    run.ctx.stage = run.startStage = clampStage(stage == null ? tw('startStage') : stage); // admin default
    BOW.labLog.length = 0;
    if (els.labline) els.labline.textContent = 'Lab: shoot to see the result here';
    beginStage();
  };

  // Lab stepper / reset: rebuild a stage board with a fresh stage rng. Pending arrows are dropped.
  function labGo(stage) {
    if (!run || !run.lab || run.ctx.paused) return;
    if (pointerId !== null && BOW.game.cancel) { try { BOW.game.cancel(run.ctx); } catch (e) { warn('game.cancel', e); } }
    run.ctx.stage = clampStage(stage);
    beginStage();
  }

  BOW.toMenu = function () {
    stopRun();
    screen = 'menu';
    if (els.how) els.how.classList.add('hidden');
    refreshMenu();
    showOnly('menu');
    updateHud(true);
  };

  BOW.state = function () {
    if (settingsOpen()) return 'settings';
    return screen === 'play' && run && run.lab ? 'lab' : screen;
  };

  BOW.registerGame = function (game) { BOW.game = game; if (booted) buildMenu(); };

  /* ---------- DOM ---------- */
  // Inserted first in <head> so css/base.css and settings styles override it.
  var CSS = [
    '.hidden{display:none!important}',
    ':where(#app){display:flex;flex-direction:column;position:fixed;inset:0}',
    ':where(#stage){position:relative;flex:1 1 auto;min-height:0}',
    '#cv{position:absolute;left:0;top:0;width:100%;height:100%;display:block;touch-action:none;-webkit-user-select:none;user-select:none}',
    ':where(.ov){position:fixed;inset:0;z-index:10;display:flex;overflow:auto;padding:12px;box-sizing:border-box;background:rgba(31,42,68,.55)}',
    ':where(.ov .card){margin:auto;width:100%;max-width:420px;box-sizing:border-box}',
    '#hud{display:flex;align-items:center;gap:8px;min-height:56px;font:14px/1.2 system-ui,sans-serif;color:#1F2A44}',
    '#hud .h-id{flex:0 0 auto;padding-left:8px}',
    '#hud .h-name,#hud .h-seed{font-size:12px;opacity:.75;white-space:nowrap}',
    '#hud .h-stage{font-size:16px;font-weight:700;white-space:nowrap}',
    '#hud .h-mid{flex:1 1 0;min-width:0}',
    '#hud .h-score{font-weight:700;white-space:nowrap}',
    '#hud .h-bar{height:8px;margin:3px 0;border-radius:4px;background:#E3F5FF;overflow:hidden}',
    '#hud .h-fill{height:100%;width:0;background:#FF7A00}',
    '#hud .h-fill.done{background:#1FA35C}',
    '#hud .h-pips{display:flex;flex-wrap:wrap;gap:3px;min-height:12px}',
    '#hud .h-pip{width:5px;height:12px;border-radius:2px;background:#B9793F}',
    '#hud .h-pip.used{opacity:.2}',
    '#hud .h-tot{flex:0 0 auto;text-align:right;font-weight:700;white-space:nowrap}',
    '#hud .h-gear{flex:0 0 56px;display:flex;flex-direction:column;align-items:center}',
    '#gear{width:56px;height:56px;min-width:56px;padding:0;border:0;background:transparent;color:#1F2A44;cursor:pointer}',
    '#dev{margin-top:-14px;font-size:12px;font-weight:700;padding:0 6px;border-radius:8px;background:#FF7A00;color:#1F2A44;pointer-events:none}',
    '#hud .h-inf{display:flex;align-items:center;gap:6px;font-size:14px;font-weight:700}',
    '#hud .h-inf b{font-size:28px;line-height:1}',
    '#hud .h-lab{flex:1 0 100%;order:9;display:flex;gap:6px;padding:0 0 6px}',
    '#hud .h-lab .lab-btn{flex:1 1 0;min-width:0;min-height:56px;padding:0 4px}',
    ':where(#labline){flex:0 0 auto;min-height:36px;padding:4px 8px;box-sizing:border-box;background:#fff;color:#1F2A44;font:13px/1.25 system-ui,sans-serif}'
  ].join('\n');

  var GEAR_SVG = '<svg width="28" height="28" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2">' +
    '<circle cx="12" cy="12" r="3.2"/><circle cx="12" cy="12" r="7.2"/>' +
    '<path d="M12 1.5v3M12 19.5v3M1.5 12h3M19.5 12h3M4.6 4.6l2.1 2.1M17.3 17.3l2.1 2.1M19.4 4.6l-2.1 2.1M6.7 17.3l-2.1 2.1"/></svg>';

  function el(tag, attrs, parent, text) {
    var e = document.createElement(tag);
    if (attrs) for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (text != null) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }
  function need(id, tag, parent, cls) {
    var e = document.getElementById(id);
    if (!e) e = el(tag, { id: id }, parent);
    if (cls) e.classList.add(cls);
    return e;
  }
  function button(parent, id, label, primary, fn) {
    var b = el('button', { type: 'button', 'class': primary ? 'btn primary' : 'btn' }, parent, label);
    if (id) b.id = id;
    b.style.minHeight = '56px';
    b.addEventListener('click', fn);
    return b;
  }

  function ensureDom() {
    var st = el('style', { 'data-bow-core': '1' });
    st.textContent = CSS;
    document.head.insertBefore(st, document.head.firstChild);
    var app = need('app', 'div', document.body);
    els.hud = need('hud', 'div', app);
    var stage = need('stage', 'div', app);
    els.labline = need('labline', 'div', app, 'hidden');
    if (els.labline.parentNode !== stage.parentNode || els.labline.nextElementSibling !== stage) stage.parentNode.insertBefore(els.labline, stage);
    els.labline.setAttribute('aria-live', 'polite');
    cv = need('cv', 'canvas', stage);
    g = cv.getContext('2d');
    els.menu = need('menu', 'div', document.body, 'ov');
    els.perk = need('perk', 'div', document.body, 'ov');
    els.end = need('end', 'div', document.body, 'ov');
    buildHud();
  }

  function buildHud() {
    var h = els.hud;
    h.textContent = '';
    var id = el('div', { 'class': 'h-id' }, h);
    els.hName = el('div', { 'class': 'h-name' }, id, 'Pincushion');
    els.hStage = el('div', { 'class': 'h-stage' }, id);
    els.hSeed = el('div', { 'class': 'h-seed' }, id);
    var mid = el('div', { 'class': 'h-mid' }, h);
    els.hNorm = el('div', null, mid);
    els.hInf = el('div', { 'class': 'h-inf hidden' }, mid);
    el('b', null, els.hInf, '\u221e');
    el('span', null, els.hInf, 'arrows');
    mid = els.hNorm;
    els.hScore = el('div', { 'class': 'h-score' }, mid);
    var bar = el('div', { 'class': 'h-bar' }, mid);
    els.hFill = el('div', { 'class': 'h-fill' }, bar);
    els.hPips = el('div', { 'class': 'h-pips' }, mid);
    els.hTot = el('div', { 'class': 'h-tot' }, h);
    var gw = el('div', { 'class': 'h-gear' }, h);
    var gear = el('button', { type: 'button', id: 'gear', 'aria-label': 'Settings' }, gw);
    gear.innerHTML = GEAR_SVG;
    gear.addEventListener('click', openSettings);
    els.dev = el('span', { id: 'dev', 'class': 'pill hidden' }, gw, 'DEV');
    els.hLab = el('div', { 'class': 'h-lab hidden' }, h);
    function labButton(bid, label, aria, fn) {
      var b = button(els.hLab, bid, label, false, fn);
      b.classList.add('lab-btn');
      if (aria) b.setAttribute('aria-label', aria);
      return b;
    }
    els.labPrev = labButton('lab-prev', '\u25c0', 'Previous stage', function () { if (run) labGo(run.ctx.stage - 1); });
    els.labNext = labButton('lab-next', '\u25b6', 'Next stage', function () { if (run) labGo(run.ctx.stage + 1); });
    labButton('lab-reset', 'Reset', 'Reset board', function () { if (run) labGo(run.ctx.stage); });
    labButton('lab-menu', 'Menu', null, function () { if (run && run.lab) BOW.toMenu(); });
    hudSig = '';
  }

  function openSettings() {
    try { if (BOW.settings && BOW.settings.open) BOW.settings.open(); } catch (e) { warn('settings.open', e); }
  }

  function updateHud(force) {
    var dev = false;
    try { dev = !!(BOW.settings && BOW.settings.changedCount && BOW.settings.changedCount() > 0); } catch (e) { warn('settings.changedCount', e); }
    els.dev.classList.toggle('hidden', !dev);
    var c = run && run.ctx;
    var lab = !!(c && c.lab);
    var sig = c ? [lab, c.stage, c.score, c.quota, c.arrows, c.total, c.seed, c.perk('quiver')].join('|') : 'none';
    if (!force && sig === hudSig) return;
    hudSig = sig;
    els.hName.textContent = lab ? 'LAB' : 'Pincushion';
    els.hNorm.classList.toggle('hidden', lab);
    els.hTot.classList.toggle('hidden', lab);
    els.hInf.classList.toggle('hidden', !lab);
    els.hLab.classList.toggle('hidden', !lab);
    if (els.labline) els.labline.classList.toggle('hidden', !lab);
    if (lab) {
      els.labPrev.disabled = c.stage <= 1;
      els.labNext.disabled = c.stage >= LAB_STAGES;
    }
    els.hStage.textContent = c ? 'Stage ' + c.stage : '';
    els.hSeed.textContent = c ? 'Seed ' + c.seed : '';
    els.hScore.textContent = c ? 'Score ' + c.score + ' / ' + c.quota : '';
    els.hFill.style.width = (c ? Math.min(100, c.quota ? c.score / c.quota * 100 : 100) : 0) + '%';
    els.hFill.classList.toggle('done', !!c && c.score >= c.quota);
    els.hTot.textContent = c ? 'Total ' + c.total : '';
    els.hPips.textContent = '';
    if (c && !lab) {
      var n = Math.max(c.arrows, Math.round(tw('arrows')) + c.perk('quiver'));
      for (var i = 0; i < n; i++) el('span', { 'class': i < c.arrows ? 'h-pip' : 'h-pip used' }, els.hPips);
      els.hPips.setAttribute('aria-label', c.arrows + ' arrows left');
    }
  }

  function showOnly(name) {
    ['menu', 'perk', 'end'].forEach(function (k) {
      if (els[k]) els[k].classList.toggle('hidden', k !== name);
    });
  }

  function buildMenu() {
    var game = BOW.game || {};
    els.menu.textContent = '';
    var card = el('div', { 'class': 'card' }, els.menu);
    el('h1', null, card, game.name || 'Pincushion');
    el('p', null, card, (game.view || 'Face-on wall') + '. ' + (game.blurb || ''));
    var play = button(card, 'play', 'Play', true, function () { BOW.startRun(els.seed.value); });
    play.style.width = '100%';
    play.style.minHeight = '64px';
    var labBtn = button(card, 'lab', 'Lab: practice', false, function () { BOW.startLab(); });
    labBtn.style.width = '100%';
    labBtn.style.minHeight = '64px';
    var row = el('div', { 'class': 'row' }, card);
    button(row, 'how-btn', 'How to play', false, function () { toggleHow(); });
    button(row, 'settings-btn', 'Settings', false, openSettings);
    els.how = el('div', { id: 'how', 'class': 'hidden' }, card);
    var ul = el('ul', null, els.how);
    (game.how || []).forEach(function (line) { el('li', null, ul, line); });
    var sr = el('div', { 'class': 'row' }, card);
    el('label', { 'for': 'seed' }, sr, 'Seed').style.alignSelf = 'center';
    els.seed = el('input', { id: 'seed', type: 'number', inputmode: 'numeric', min: '0', step: '1' }, sr);
    els.seed.style.cssText = 'min-height:56px;font-size:18px;width:9em;box-sizing:border-box';
    els.seed.value = String(nextSeed);
    els.seed.addEventListener('change', function () {
      if (els.seed.value !== '' && isFinite(+els.seed.value)) nextSeed = Math.floor(+els.seed.value) >>> 0;
    });
    els.best = el('p', { id: 'best' }, card);
    el('span', { 'data-pgs-build': '' }, card, window.PGS_BUILD ? 'build ' + window.PGS_BUILD : '').style.fontSize = '12px';
    refreshMenu();
  }

  function refreshMenu() {
    if (els.seed) els.seed.value = String(nextSeed);
    if (els.best) els.best.textContent = 'Best score: ' + (BOW.save.get().best || 0);
  }

  function toggleHow(on) {
    var show = on == null ? screen !== 'how' : on;
    screen = show ? 'how' : 'menu';
    els.how.classList.toggle('hidden', !show);
  }

  /* ---------- perk / end ---------- */
  function perkPicks() { // up to 3 not-maxed, from the perk stream (never the board stream)
    var c = run.ctx;
    var pool = ((BOW.game && BOW.game.perks) || []).slice();
    if (c.stage + 1 >= 4) pool.push(BOW.CORE_PERK); // admin default: Quiver usable from stage 4
    pool = pool.filter(function (p) { return c.perk(p.id) < (p.max == null ? 1 : p.max); });
    var rng = perkRng(c.seed, c.stage);
    var out = [];
    while (pool.length && out.length < 3) out.push(pool.splice(Math.floor(rng() * pool.length), 1)[0]);
    return out;
  }

  function nextStage() {
    run.ctx.stage++;
    beginStage();
  }

  function showPerk() {
    var c = run.ctx, mine = run;
    BOW.save.set({ best: c.total, bestStage: c.stage });
    var picks = perkPicks();
    if (!picks.length) { nextStage(); return; }
    screen = 'perk';
    run.endPending = true;
    els.perk.textContent = '';
    var card = el('div', { 'class': 'card' }, els.perk);
    el('h2', null, card, 'Stage ' + c.stage + ' clear');
    el('p', null, card, 'Score ' + c.score + ' / ' + c.quota + '. Pick one perk.');
    picks.forEach(function (p) {
      var have = c.perk(p.id);
      var b = button(card, null, '', false, function () {
        if (screen !== 'perk' || run !== mine) return;
        run.perks[p.id] = (run.perks[p.id] || 0) + 1;
        nextStage();
      });
      b.setAttribute('data-perk', p.id);
      b.style.cssText = 'display:block;width:100%;min-height:72px;margin:8px 0;text-align:left;white-space:normal';
      el('strong', null, b, p.name + (have ? ' (' + (have + 1) + ')' : ''));
      el('div', null, b, p.desc);
    });
    showOnly('perk');
    updateHud(true);
  }

  function perkList() {
    var all = ((BOW.game && BOW.game.perks) || []).concat([BOW.CORE_PERK]);
    var out = all.filter(function (p) { return run.perks[p.id]; }).map(function (p) {
      return p.name + (run.perks[p.id] > 1 ? ' x' + run.perks[p.id] : '');
    });
    return out.length ? out.join(', ') : 'none';
  }

  function showEnd() {
    var c = run.ctx, seed = c.seed, mine = run;
    screen = 'end';
    run.endPending = true;
    var save = BOW.save.set({ best: c.total });
    endOpenedAt = now();
    els.end.textContent = '';
    var card = el('div', { 'class': 'card' }, els.end);
    el('h2', null, card, 'Run over');
    el('p', null, card, 'Stage ' + c.stage + ': ' + c.score + ' / ' + c.quota);
    el('p', null, card, 'Stages cleared: ' + (c.stage - run.startStage));
    el('p', null, card, 'Total: ' + c.total);
    el('p', null, card, 'Best: ' + Math.max(save.best || 0, c.total));
    el('p', null, card, 'Perks: ' + perkList());
    el('p', null, card, 'Seed ' + seed).style.fontSize = '12px';
    function guarded(fn) {
      return function () { if (screen === 'end' && run === mine && now() - endOpenedAt >= 600) fn(); };
    }
    var row = el('div', { 'class': 'row' }, card);
    row.style.flexWrap = 'wrap';
    button(row, 'retry', 'Retry', true, guarded(function () { BOW.startRun(seed); }));
    button(row, 'newseed', 'New seed', false, guarded(function () {
      var s = Date.now() % 100000;
      BOW.startRun(s === seed ? (s + 1) % 100000 : s);
    }));
    button(row, 'menu-btn', 'Menu', false, guarded(BOW.toMenu));
    var rep = button(row, 'end-report', 'Copy report', false, guarded(function () {
      try {
        if (BOW.settings && BOW.settings.copy && BOW.settings.report) {
          Promise.resolve(BOW.settings.copy(BOW.settings.report(c))).then(function (ok) {
            if (ok !== false) rep.textContent = 'Report copied';
          });
        }
      } catch (e) { warn('settings.report', e); }
    }));
    showOnly('end');
    updateHud(true);
  }

  /* ---------- canvas, loop, pointer ---------- */
  function resize() {
    if (!cv) return;
    var w = cv.clientWidth, h = cv.clientHeight;
    if (!w || !h) { w = window.innerWidth; h = Math.max(100, window.innerHeight - (els.hud ? els.hud.offsetHeight : 56)); }
    var d = Math.min(2, window.devicePixelRatio || 1);
    var bw = Math.round(w * d), bh = Math.round(h * d);
    W = w; H = h; dpr = d;
    if (cv.width !== bw || cv.height !== bh) { cv.width = bw; cv.height = bh; }
  }

  function step(dt) {
    var open = settingsOpen();
    if (settingsWas && !open && run && screen === 'play') computeQuota(); // admin default: quota follows tweaks live
    settingsWas = open;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!run) {
      g.fillStyle = pal.sky;
      g.fillRect(0, 0, W, H);
    } else {
      var mine = run, c = run.ctx;
      if (!c.paused) {
        c.t += dt;
        for (var i = 0; i < mine.pending.length; i++) mine.pending[i].age += dt;
      }
      g.save();
      try { BOW.game.frame(dt, c); } catch (e) { warn('game.frame', e); }
      g.restore();
      if (run === mine && !c.paused) {
        while (mine.pending.length && mine.pending[0].age > WATCHDOG) c.shot(mine.pending[0].id, 0, { watchdog: true, text: 'no result' });
        if (!mine.lab && c.arrows <= 0 && !mine.pending.length) {
          if (!mine.endPending) { mine.endPending = true; mine.endTimer = 0; }
          else {
            mine.endTimer += dt;
            if (mine.endTimer >= STAGE_END_DELAY - 1e-9) { if (c.score >= c.quota) showPerk(); else showEnd(); }
          }
        }
      }
    }
    drawPops(dt);
    updateHud(false);
  }

  function drawPops(dt) {
    if (!pops.length) return;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.save();
    g.font = 'bold 22px system-ui, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineJoin = 'round';
    g.lineWidth = 4;
    g.strokeStyle = pal.white;
    for (var i = pops.length - 1; i >= 0; i--) {
      var p = pops[i];
      p.age += dt;
      var k = p.age / 0.9;
      if (k >= 1) { pops.splice(i, 1); continue; }
      var y = p.y - (reduced ? 0 : 36 * (1 - (1 - k) * (1 - k)));
      g.globalAlpha = k < 0.6 ? 1 : (1 - k) / 0.4;
      g.strokeText(p.text, p.x, y);
      g.fillStyle = p.color;
      g.fillText(p.text, p.x, y);
    }
    g.restore();
  }

  function loop(ts) {
    requestAnimationFrame(loop);
    var dt = lastT ? Math.min(0.05, Math.max(0, (ts - lastT) / 1000)) : 0;
    lastT = ts;
    step(dt);
  }

  // type: 'down' | 'move' | 'up' | 'cancel'. One pointer only. pointercancel / lost capture call
  // game.cancel(ctx) (drop draw, no shot), never up. down/move/up get the event time in ms.
  function pointer(type, e) {
    var c = run && run.ctx;
    if (type === 'down') {
      if (!c || c.paused || pointerId !== null || e.button > 0) return;
      var x0 = e.clientX - cv.getBoundingClientRect().left;
      if (x0 < EDGE || x0 > W - EDGE) return;
      pointerId = e.pointerId;
      try { cv.setPointerCapture(e.pointerId); } catch (_) {}
    } else {
      if (pointerId !== e.pointerId) return;
      if (type !== 'move') pointerId = null;
      // up and cancel are delivered even when paused so the game never sticks in a draw (fire() refuses then)
      if (!c || (type === 'move' && c.paused)) return;
    }
    if (e.cancelable) e.preventDefault();
    try {
      if (type === 'cancel') { if (BOW.game.cancel) BOW.game.cancel(c); return; }
      var r = cv.getBoundingClientRect();
      BOW.game[type](e.clientX - r.left, e.clientY - r.top, c, e.timeStamp);
    } catch (err) { warn('game.' + type, err); }
  }

  BOW.boot = function () {
    if (booted) return;
    booted = true;
    try { reduced = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (_) {}
    ensureDom();
    try { if (BOW.settings && BOW.settings.init) BOW.settings.init(); } catch (e) { warn('settings.init', e); }
    buildMenu();
    screen = 'menu';
    showOnly('menu');
    resize();
    window.addEventListener('resize', resize);
    if (window.visualViewport) window.visualViewport.addEventListener('resize', resize);
    if (window.ResizeObserver) new ResizeObserver(resize).observe(cv);
    cv.addEventListener('pointerdown', function (e) { pointer('down', e); });
    cv.addEventListener('pointermove', function (e) { pointer('move', e); });
    cv.addEventListener('pointerup', function (e) { pointer('up', e); });
    cv.addEventListener('pointercancel', function (e) { pointer('cancel', e); });
    cv.addEventListener('lostpointercapture', function (e) { pointer('cancel', e); }); // after a real up the id is already cleared
    updateHud(true);
    requestAnimationFrame(loop);
  };

  /* ---------- test hook ---------- */
  function closeSettings() {
    try { if (settingsOpen() && BOW.settings.close) BOW.settings.close(); } catch (e) { warn('settings.close', e); }
  }
  function goto(name) {
    if (name === 'settings') openSettings();
    else {
      closeSettings();
      if (name === 'menu') BOW.toMenu();
      else if (name === 'how') { BOW.toMenu(); toggleHow(true); }
      else if (name === 'lab') BOW.startLab(6);
      else if (name === 'play' || name === 'aim' || name === 'flight') {
        BOW.startRun(nextSeed);
        var hook = name === 'aim' ? '__debugAim' : name === 'flight' ? '__debugFlight' : null;
        if (hook && run && BOW.game[hook]) BOW.game[hook](run.ctx);
      } else if (name === 'perk' || name === 'end') {
        if (!run || run.lab || screen !== 'play') BOW.startRun(nextSeed);
        if (run) {
          if (name === 'perk') { run.ctx.score = Math.max(run.ctx.score, run.ctx.quota); showPerk(); }
          else showEnd();
        }
      } else return Promise.reject(new Error('unknown state ' + name));
    }
    return new Promise(function (res) { requestAnimationFrame(function () { res(true); }); });
  }

  window.__test = {
    ready: true,
    states: function () { return ['menu', 'how', 'settings', 'play', 'aim', 'flight', 'perk', 'end', 'lab']; },
    goto: goto,
    seed: function (n) { nextSeed = (Math.floor(+n) || 0) >>> 0; if (els.seed) els.seed.value = String(nextSeed); },
    game: function () { return BOW.game ? BOW.game.id : null; },
    ctx: function () { return BOW.ctx; },
    fast: function (n) { for (var i = 0; i < n; i++) step(1 / 60); }
  };
})();

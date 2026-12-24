/* Ricochet Range core (bow-ricochet-1): window.BOW, run frame, HUD, overlays, tweaks, test hook. */
(function () {
  'use strict';
  var SAVE_KEY = 'bow-ricochet-v1';
  var SLUG = 'bow-ricochet';
  var WATCHDOG_S = 6;
  var END_DELAY_S = 0.8; // admin default: let the last pops show before the overlay
  var END_GUARD_MS = 600;
  var QUIVER_FROM_STAGE = 4;

  var pal = { sky: '#BFE8FF', grass: '#7BD389', ground: '#5BB56B', sand: '#F6E7B4', wood: '#B9793F', ink: '#1F2A44',
    white: '#FFFFFF', ringGold: '#FFD23F', ringRed: '#EF4B4B', ringBlue: '#3FA7F5', ringBlack: '#2B2D42',
    ringWhite: '#FFFFFF', accent: '#FF7A00', bad: '#D7263D', good: '#1FA35C' };

  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function drawTarget(g, x, y, r, opts) {
    var o = opts || {};
    var sq = o.squashY == null ? 1 : o.squashY;
    var cols = [pal.ringWhite, pal.ringBlack, pal.ringBlue, pal.ringRed, pal.ringGold];
    g.save();
    g.globalAlpha *= o.alpha == null ? 1 : o.alpha;
    g.translate(x, y);
    g.scale(1, sq);
    for (var i = 0; i < 5; i++) {
      g.beginPath();
      g.arc(0, 0, r * (5 - i) / 5, 0, Math.PI * 2);
      g.fillStyle = cols[i];
      g.fill();
      if (i === 0) { g.lineWidth = 1.5; g.strokeStyle = pal.ink; g.stroke(); }
    }
    g.restore();
  }

  function ringScore(d, r) {
    if (!(r > 0) || d > r) return 0;
    return Math.max(1, Math.min(10, 10 - Math.floor(d / r * 10)));
  }

  // (x, y) is the tip
  function drawArrow(g, x, y, angle, len) {
    var L = len || 36;
    g.save();
    g.translate(x, y);
    g.rotate(angle);
    g.lineCap = 'round';
    g.strokeStyle = pal.wood; g.lineWidth = 3.5;
    g.beginPath(); g.moveTo(-L, 0); g.lineTo(-6, 0); g.stroke();
    g.fillStyle = pal.ink;
    g.beginPath(); g.moveTo(0, 0); g.lineTo(-10, -5.5); g.lineTo(-10, 5.5); g.closePath(); g.fill();
    g.fillStyle = pal.white; g.strokeStyle = pal.ink; g.lineWidth = 1;
    for (var s = -1; s <= 1; s += 2) {
      g.beginPath();
      g.moveTo(-L + 11, 0); g.lineTo(-L + 3, 6 * s); g.lineTo(-L - 3, 6 * s); g.lineTo(-L + 3, 0);
      g.closePath(); g.fill(); g.stroke();
    }
    g.restore();
  }

  var pops = [];
  function pop(x, y, text, color) {
    pops.push({ x: x, y: y, text: String(text), color: color || pal.ink, t: 0 });
    if (pops.length > 40) pops.shift();
  }

  var games = [];
  function registerGame(game) { games.push(game); }

  var COMMON = [
    { key: 'arrows', label: 'Arrows per stage', min: 3, max: 10, step: 1, def: 5 },
    { key: 'quotaMul', label: 'Quota multiplier', min: 0.3, max: 1.2, step: 0.05, def: 0.6 },
    { key: 'quotaStep', label: 'Quota ramp per stage', min: 0, max: 0.15, step: 0.01, def: 0.06 },
    { key: 'startStage', label: 'Start stage', min: 1, max: 12, step: 1, def: 1 }
  ];
  var QUIVER = { id: 'quiver', name: 'Quiver', desc: '+1 arrow every stage', max: 1 };

  // ---- state ----
  var save = { tweaks: {}, presets: {}, best: 0 };
  var game = null;
  var run = null; // { seed, stage, startStage, arrows, score, total, quota, base, perks, shots, flights, endT, rng, perkRng }
  var overlay = null; // 'perk' | 'end' | null
  var settingsOpen = false;
  var howOpen = false;
  var seedText = '';
  var testSeed = null;
  var endShownAt = 0;
  var el = {};
  var cv, g2d, W = 0, H = 0, dpr = 1;
  var last = 0;
  var pointer = null;
  var booted = false;

  // ---- storage ----
  function loadSave() {
    try {
      var s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
      if (s && typeof s === 'object') {
        save.tweaks = s.tweaks && typeof s.tweaks === 'object' ? s.tweaks : {};
        save.presets = s.presets && typeof s.presets === 'object' ? s.presets : {};
        save.best = +s.best || 0;
      }
    } catch (_) {}
  }
  function store() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (_) {} }

  // ---- tweaks ----
  function allDefs() { return COMMON.concat((game && game.tweaks) || []); }
  function findDef(key) {
    var d = allDefs();
    for (var i = 0; i < d.length; i++) if (d[i].key === key) return d[i];
    return null;
  }
  function fixVal(def, v) {
    v = Number(v);
    if (!isFinite(v)) return def.def;
    v = Math.min(def.max, Math.max(def.min, v));
    var step = def.step || 1;
    v = def.min + Math.round((v - def.min) / step) * step;
    return Math.min(def.max, +v.toFixed(4));
  }
  function tw(key) {
    var d = findDef(key);
    if (!d) return undefined;
    return Object.prototype.hasOwnProperty.call(save.tweaks, key) ? fixVal(d, save.tweaks[key]) : d.def;
  }
  function changedTweaks() {
    var out = {};
    allDefs().forEach(function (d) { var v = tw(d.key); if (v !== d.def) out[d.key] = v; });
    return out;
  }
  function cleanTweaks(obj) {
    var out = {};
    allDefs().forEach(function (d) {
      if (obj && Object.prototype.hasOwnProperty.call(obj, d.key)) {
        var v = fixVal(d, obj[d.key]);
        if (v !== d.def) out[d.key] = v;
      }
    });
    return out;
  }
  function setTweak(key, v) {
    var d = findDef(key);
    if (!d) return;
    v = fixVal(d, v);
    if (v === d.def) delete save.tweaks[key]; else save.tweaks[key] = v;
    tweaksChanged();
  }
  function tweaksChanged() {
    store();
    if (run) run.quota = quotaFor(run.base);
    paintDev();
    paintHud();
  }
  function paintDev() {
    var dev = Object.keys(changedTweaks()).length > 0;
    var list = document.querySelectorAll('.devbadge');
    for (var i = 0; i < list.length; i++) list[i].hidden = !dev;
  }

  // ---- ctx ----
  var ctx = {
    get g() { return g2d; },
    get W() { return W; },
    get H() { return H; },
    rng: function () { return run ? run.rng() : 0.5; },
    get stage() { return run ? run.stage : 1; },
    get arrows() { return run ? run.arrows : 0; },
    get paused() { return !!overlay || settingsOpen || !run; },
    perk: function (id) { return (run && run.perks[id]) || 0; },
    tw: tw,
    canFire: function () { return !!run && run.arrows > 0 && run.endT === null && !ctx.paused; },
    fire: function () {
      if (!ctx.canFire()) return false;
      run.arrows--;
      run.flights.push({ age: 0 });
      paintHud();
      return true;
    },
    shot: function (points, info) {
      if (!run || !run.flights.length) return;
      run.flights.shift();
      var p = Math.max(0, Math.round(Number(points) || 0));
      run.score += p;
      run.total += p;
      run.shots.push({ stage: run.stage, pts: p, info: info || {} });
      if (run.shots.length > 60) run.shots.shift();
      if (run.arrows === 0 && !run.flights.length) run.endT = 0;
      paintHud();
    }
  };

  // ---- run ----
  function quotaFor(base) {
    var par = 0;
    try { par = Number(game.par(run.stage, ctx)) || 0; } catch (e) { console.error(e); }
    return Math.ceil(base * par * (tw('quotaMul') + tw('quotaStep') * (run.stage - 1)) - 1e-9);
  }
  function parseSeed(text) {
    var t = String(text || '').trim();
    if (!t) return ((Date.now() % 999983) + 1) >>> 0;
    if (/^\d{1,9}$/.test(t)) return Number(t) >>> 0;
    var h = 2166136261;
    for (var i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619);
    return h >>> 0;
  }
  function callGame(fn) {
    if (game && game[fn]) { try { game[fn](ctx); } catch (e) { console.error(e); } }
  }
  function cancelDrag() {
    if (pointer === null) return;
    pointer = null;
    if (run) callGame('cancel');
  }
  function leaveRun() {
    cancelDrag();
    if (run) callGame('stop');
    run = null;
    pops.length = 0;
  }
  function startRun(seed) {
    if (!game) return;
    leaveRun();
    var s = tw('startStage');
    run = { seed: seed >>> 0, stage: s, startStage: s, arrows: 0, score: 0, total: 0, quota: 0, base: 0,
      perks: {}, shots: [], flights: [], endT: null,
      rng: null, perkRng: mulberry32((seed ^ 0x9E3779B9) >>> 0) };
    overlay = null;
    settingsOpen = false;
    render();
    beginStage();
  }
  function beginStage() {
    cancelDrag();
    // per-stage stream: a stage layout does not depend on earlier shots or perk picks
    run.rng = mulberry32((run.seed + run.stage * 7919) >>> 0);
    run.base = tw('arrows');
    run.arrows = run.base + (run.perks.quiver || 0);
    run.score = 0;
    run.flights = [];
    run.endT = null;
    pops.length = 0;
    run.quota = quotaFor(run.base);
    render();
    fit();
    try { game.stage(ctx); } catch (e) { console.error(e); }
  }
  function finishStage() {
    if (run.score >= run.quota) openPerk(); else openEnd();
  }
  function openPerk() {
    cancelDrag();
    var all = (game.perks || []).concat(run.stage >= QUIVER_FROM_STAGE ? [QUIVER] : []);
    var pool = all.filter(function (p) { return (run.perks[p.id] || 0) < (p.max || 1); });
    var picks = [];
    while (pool.length && picks.length < 3) picks.push(pool.splice(Math.floor(run.perkRng() * pool.length), 1)[0]);
    overlay = 'perk';
    var card = h('div', { class: 'card' }, [
      h('h2', {}, 'Stage ' + run.stage + ' cleared'),
      h('p', {}, run.score + ' of ' + run.quota + ' points. Pick one perk.')
    ]);
    picks.forEach(function (p) {
      card.appendChild(btn('', function () { pickPerk(p.id); }, { class: 'perkbtn', 'data-perk': p.id },
        [h('b', {}, p.name), h('span', {}, p.desc)]));
    });
    if (!picks.length) card.appendChild(btn('Next stage', function () { pickPerk(null); }, { class: 'go' }));
    el.perk.replaceChildren(card);
    el.perk.scrollTop = 0;
    render();
  }
  function pickPerk(id) {
    if (overlay !== 'perk') return;
    if (id) run.perks[id] = (run.perks[id] || 0) + 1;
    run.stage++;
    overlay = null;
    beginStage();
  }
  function perkList() {
    var all = ((game && game.perks) || []).concat([QUIVER]);
    var out = all.filter(function (p) { return run.perks[p.id]; }).map(function (p) {
      return p.name + (run.perks[p.id] > 1 ? ' x' + run.perks[p.id] : '');
    });
    return out.length ? out.join(', ') : 'none';
  }
  function openEnd() {
    cancelDrag();
    overlay = 'end';
    endShownAt = performance.now();
    var newBest = run.total > save.best;
    if (newBest) { save.best = run.total; store(); }
    var note = h('div', { class: 'small', id: 'endNote' });
    var guard = function (fn) { return function () { if (performance.now() - endShownAt >= END_GUARD_MS) fn(); }; };
    el.end.replaceChildren(h('div', { class: 'card' }, [
      h('h2', {}, 'Run over'),
      h('p', {}, 'Stage ' + run.stage + ': ' + run.score + ' of ' + run.quota + ' points.'),
      h('p', {}, 'Stages cleared: ' + (run.stage - run.startStage)),
      h('p', {}, 'Total points: ' + run.total),
      h('p', {}, 'Best: ' + save.best + (newBest ? ' (new)' : '')),
      h('p', {}, 'Perks: ' + perkList()),
      btn('Retry (same seed)', guard(function () { startRun(run.seed); }), { class: 'go', id: 'retry' }),
      h('div', { class: 'row' }, [
        btn('New seed', guard(function () { seedText = ''; startRun(parseSeed('')); }), { id: 'newseed' }),
        btn('Menu', guard(toMenu), { id: 'tomenu' })
      ]),
      btn('Copy report', guard(function () { copy(reportText(), note); }), { id: 'endReport' }),
      note
    ]));
    el.end.scrollTop = 0;
    render();
  }
  function toMenu() {
    leaveRun();
    overlay = null;
    settingsOpen = false;
    buildMenu();
    render();
  }

  // ---- report / clipboard ----
  function reportText() {
    return JSON.stringify({ game: SLUG, build: window.PGS_BUILD || 'dev',
      seed: run ? run.seed : null, stage: run ? run.stage : null, total: run ? run.total : 0,
      perks: run ? run.perks : {}, tweaksChanged: changedTweaks(), shots: run ? run.shots.slice(-60) : [] });
  }
  function copy(text, note) {
    function fallback() {
      var ta = h('textarea', { rows: '4', readonly: 'readonly', 'aria-label': 'Copy this text' });
      ta.value = text;
      note.replaceChildren(h('p', {}, 'Copy this text:'), ta);
      try { ta.focus(); ta.select(); } catch (_) {}
    }
    try {
      navigator.clipboard.writeText(text).then(function () { note.textContent = 'Copied.'; }, fallback);
    } catch (_) { fallback(); }
  }

  // ---- DOM helpers ----
  function h(tag, attrs, kids) {
    var n = document.createElement(tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (kids != null) {
      if (Array.isArray(kids)) kids.forEach(function (c) { if (c) n.appendChild(c); });
      else n.textContent = String(kids);
    }
    return n;
  }
  function btn(label, fn, attrs, kids) {
    var a = { type: 'button' };
    for (var k in attrs) a[k] = attrs[k];
    var b = h('button', a, kids || label);
    b.addEventListener('click', fn);
    return b;
  }
  function devBadge() { return h('span', { class: 'devbadge', hidden: '' }, 'DEV'); }

  // ---- menu ----
  function buildMenu() {
    var card = h('div', { class: 'card' });
    var icon = h('canvas', { width: '144', height: '144', style: 'width:72px;height:72px;align-self:center', 'aria-hidden': 'true' });
    var ig = icon.getContext('2d');
    ig.scale(2, 2);
    drawTarget(ig, 36, 36, 34);
    drawArrow(ig, 38, 36, -0.6, 36);
    card.appendChild(icon);
    card.appendChild(h('div', { class: 'head' }, [h('h1', { style: 'flex:1' }, (game && game.name) || 'Ricochet Range'), devBadge()]));
    card.appendChild(h('p', { class: 'small' }, (game && game.view) || 'Top-down'));
    card.appendChild(h('p', {}, (game && game.blurb) || 'Game file missing.'));
    var how = h('ol', { id: 'howList' }, ((game && game.how) || []).map(function (t) { return h('li', {}, t); }));
    how.hidden = !howOpen;
    var howBtn = btn('How to play', function () {
      howOpen = !howOpen;
      how.hidden = !howOpen;
      howBtn.setAttribute('aria-expanded', String(howOpen));
    }, { id: 'howBtn', 'aria-expanded': String(howOpen) });
    card.appendChild(howBtn);
    card.appendChild(how);
    var seed = h('input', { type: 'text', id: 'seed', inputmode: 'numeric', autocomplete: 'off', placeholder: 'blank = new' });
    seed.value = seedText;
    seed.addEventListener('input', function () { seedText = seed.value; });
    card.appendChild(h('label', { class: 'field' }, [h('span', {}, 'Seed'), seed]));
    var play = btn('Play', function () { startRun(parseSeed(seedText)); }, { class: 'go', id: 'playBtn' });
    play.disabled = !game;
    card.appendChild(play);
    card.appendChild(btn('Settings', openSettings, { id: 'settingsBtn' }));
    card.appendChild(h('p', { class: 'small' }, 'Best: ' + save.best));
    card.appendChild(h('span', { class: 'small', 'data-pgs-build': '' }, 'build ' + (window.PGS_BUILD || 'dev')));
    el.menu.replaceChildren(card);
  }

  // ---- settings ----
  var twRows = {};
  function paintRows() {
    allDefs().forEach(function (d) {
      var r = twRows[d.key];
      if (!r) return;
      var v = tw(d.key);
      r.input.value = String(v);
      r.out.textContent = String(v);
      r.row.classList.toggle('changed', v !== d.def);
    });
  }
  function tweakRow(d) {
    var id = 'tw-' + d.key;
    var out = h('output', { for: id });
    var input = h('input', { type: 'range', id: id, min: d.min, max: d.max, step: d.step });
    var row = h('div', { class: 'tw', 'data-key': d.key }, [
      h('div', { class: 'lab' }, [h('label', { for: id }, d.label), out]),
      input,
      btn('Reset', function () { setTweak(d.key, d.def); paintRows(); }, { 'aria-label': 'Reset ' + d.label })
    ]);
    input.addEventListener('input', function () { setTweak(d.key, input.value); paintRows(); });
    twRows[d.key] = { row: row, input: input, out: out };
    return row;
  }
  function applySet(obj) {
    save.tweaks = cleanTweaks(obj);
    tweaksChanged();
    paintRows();
  }
  function buildSettings() {
    twRows = {};
    var note = h('div', { class: 'small', id: 'setNote', 'aria-live': 'polite' });
    var list = h('div', { id: 'presetList', style: 'display:flex;flex-direction:column;gap:8px' });
    var name = h('input', { type: 'text', id: 'presetName', maxlength: '24', autocomplete: 'off', placeholder: 'Preset name', 'aria-label': 'Preset name' });
    var paste = h('textarea', { id: 'pasteCode', rows: '2', placeholder: 'Paste preset code', 'aria-label': 'Paste preset code' });
    function paintPresets() {
      var names = Object.keys(save.presets);
      list.replaceChildren.apply(list, names.map(function (n) {
        return h('div', { class: 'presetrow' }, [
          h('span', {}, n),
          btn('Load', function () { applySet(save.presets[n]); note.textContent = 'Loaded ' + n + '.'; }, { 'data-load': n }),
          btn('Delete', function () { delete save.presets[n]; store(); paintPresets(); note.textContent = 'Deleted ' + n + '.'; }, { 'data-del': n })
        ]);
      }));
    }
    var card = h('div', { class: 'card' }, [
      h('div', { class: 'head' }, [h('h2', {}, 'Tweak menu'), devBadge(), btn('Close', closeSettings, { id: 'setClose' })]),
      h('h3', {}, 'Common')
    ].concat(COMMON.map(tweakRow), [h('h3', {}, (game && game.name) || 'Game')], ((game && game.tweaks) || []).map(tweakRow), [
      btn('Reset all', function () { applySet({}); note.textContent = 'All tweaks reset.'; }, { id: 'resetAll' }),
      h('h3', {}, 'Presets'),
      name,
      h('div', { class: 'row' }, [
        btn('Save preset', function () {
          var n = name.value.trim() || 'Preset ' + (Object.keys(save.presets).length + 1);
          Object.defineProperty(save.presets, n, { value: changedTweaks(), enumerable: true, writable: true, configurable: true });
          store();
          paintPresets();
          note.textContent = 'Saved ' + n + '.';
        }, { id: 'presetSave' }),
        btn('Copy report', function () { copy(reportText(), note); }, { id: 'setReport' })
      ]),
      note,
      list,
      btn('Copy preset code', function () { copy(JSON.stringify(changedTweaks()), note); }, { id: 'copyCode' }),
      paste,
      btn('Apply', function () {
        try {
          var o = JSON.parse(paste.value);
          if (!o || typeof o !== 'object' || Array.isArray(o)) throw new Error('bad');
          applySet(o);
          note.textContent = 'Code applied.';
        } catch (_) { note.textContent = 'That code is not valid.'; }
      }, { id: 'applyCode' }),
      btn('Close', closeSettings, {})
    ]));
    el.settings.replaceChildren(card);
    paintPresets();
    paintRows();
  }
  function openSettings() {
    cancelDrag();
    settingsOpen = true;
    buildSettings();
    el.settings.scrollTop = 0;
    render();
  }
  function closeSettings() {
    settingsOpen = false;
    render();
  }

  // ---- HUD / visibility ----
  function paintHud() {
    if (!run || !el.hud) return;
    el.hName.textContent = game.name;
    el.hStage.textContent = 'Stage ' + run.stage;
    el.hScore.textContent = 'Score ' + run.score + ' / ' + run.quota;
    el.hSeed.textContent = 'seed ' + run.seed;
    el.hBar.style.width = (run.quota > 0 ? Math.min(100, run.score / run.quota * 100) : 100) + '%';
    el.hBar.classList.toggle('full', run.score >= run.quota);
    el.hPips.setAttribute('aria-label', run.arrows + ' arrows left');
    if (el.hPips.childElementCount !== run.arrows) {
      var kids = [];
      for (var i = 0; i < run.arrows; i++) kids.push(document.createElement('i'));
      el.hPips.replaceChildren.apply(el.hPips, kids);
    }
  }
  function render() {
    el.hud.hidden = !run;
    el.hud.style.visibility = overlay || settingsOpen ? 'hidden' : '';
    el.menu.hidden = !!run || settingsOpen;
    el.perk.hidden = overlay !== 'perk' || settingsOpen;
    el.end.hidden = overlay !== 'end' || settingsOpen;
    el.settings.hidden = !settingsOpen;
    paintDev();
    paintHud();
  }

  // ---- canvas / loop ----
  function fit() {
    var w = cv.clientWidth, hh = cv.clientHeight;
    var d = Math.min(2, window.devicePixelRatio || 1);
    if (!w || !hh) return;
    var bw = Math.round(w * d), bh = Math.round(hh * d);
    W = w; H = hh; dpr = d;
    if (cv.width !== bw || cv.height !== bh) { cv.width = bw; cv.height = bh; }
    g2d.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function drawPops(dt) {
    var still = false;
    try { still = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) {}
    for (var i = pops.length - 1; i >= 0; i--) {
      var p = pops[i];
      p.t += dt;
      if (p.t > 0.9) { pops.splice(i, 1); continue; }
      var size = still ? 20 : 20 + 8 * Math.max(0, 1 - p.t / 0.2);
      var y = still ? p.y : p.y - 40 * p.t;
      g2d.save();
      g2d.globalAlpha = still ? 1 : Math.min(1, (0.9 - p.t) / 0.3);
      g2d.font = '800 ' + size + 'px system-ui, sans-serif';
      g2d.textAlign = 'center';
      g2d.textBaseline = 'middle';
      g2d.lineJoin = 'round';
      g2d.lineWidth = 4;
      g2d.strokeStyle = pal.white;
      g2d.strokeText(p.text, p.x, y);
      g2d.fillStyle = p.color;
      g2d.fillText(p.text, p.x, y);
      g2d.restore();
    }
  }
  function step(dt) {
    if (!run) return;
    fit();
    if (!ctx.paused) {
      for (var i = 0; i < run.flights.length; i++) run.flights[i].age += dt;
    }
    try { game.frame(dt, ctx); } catch (e) { console.error(e); }
    drawPops(ctx.paused ? 0 : dt);
    if (!run || ctx.paused) return;
    while (run.flights.length && run.flights[0].age >= WATCHDOG_S) ctx.shot(0, { watchdog: true });
    if (run.endT !== null) {
      run.endT += dt;
      if (run.endT >= END_DELAY_S) finishStage();
    }
  }
  function loop(t) {
    var dt = last ? Math.min(0.05, Math.max(0, (t - last) / 1000)) : 0;
    last = t;
    step(dt);
    requestAnimationFrame(loop);
  }

  // ---- pointer ----
  function send(fn, e) {
    var r = cv.getBoundingClientRect();
    try { if (game[fn]) game[fn](e.clientX - r.left, e.clientY - r.top, ctx); } catch (err) { console.error(err); }
  }
  function bindPointer() {
    cv.addEventListener('pointerdown', function (e) {
      if (!run || ctx.paused || pointer !== null || e.button > 0) return;
      e.preventDefault();
      pointer = e.pointerId;
      try { cv.setPointerCapture(e.pointerId); } catch (_) {}
      send('down', e);
    });
    cv.addEventListener('pointermove', function (e) {
      if (!run || e.pointerId !== pointer || ctx.paused) return;
      send('move', e);
    });
    cv.addEventListener('pointerup', function (e) {
      if (e.pointerId !== pointer) return;
      pointer = null; // before the implicit lostpointercapture, so it is not seen as a cancel
      if (run) send('up', e);
    });
    function cancel(e) { if (e.pointerId === pointer) cancelDrag(); }
    cv.addEventListener('pointercancel', cancel);
    cv.addEventListener('lostpointercapture', cancel);
    cv.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  }

  // ---- test hook ----
  var STATES = ['menu', 'how', 'settings', 'play', 'perk', 'end'];
  function goto(name) {
    return new Promise(function (resolve) {
      if (STATES.indexOf(name) < 0) throw new Error('unknown state ' + name);
      var seed = testSeed === null ? 1 : testSeed;
      howOpen = name === 'how';
      toMenu();
      if (name === 'settings') openSettings();
      else if (name === 'play' || name === 'perk' || name === 'end') {
        startRun(seed);
        if (name === 'perk') { run.score = run.quota; openPerk(); }
        if (name === 'end') openEnd();
        step(0);
      }
      resolve();
    });
  }

  function boot() {
    if (booted) return;
    booted = true;
    ['hud', 'hName', 'hStage', 'hScore', 'hSeed', 'hBar', 'hPips', 'menu', 'perk', 'end', 'settings', 'gear'].forEach(function (id) {
      el[id] = document.getElementById(id);
    });
    cv = document.getElementById('cv');
    g2d = cv.getContext('2d');
    game = games[0] || null;
    loadSave();
    el.gear.addEventListener('click', openSettings);
    bindPointer();
    window.addEventListener('resize', fit);
    if (window.visualViewport) window.visualViewport.addEventListener('resize', fit);
    buildMenu();
    render();
    fit();
    requestAnimationFrame(loop);
    window.__test = {
      ready: true,
      states: function () { return STATES.slice(); },
      goto: goto,
      seed: function (n) { testSeed = n >>> 0; seedText = String(testSeed); },
      game: function () { return game && game.id; },
      ctx: function () { return ctx; },
      fast: function (n) { for (var i = 0; i < n; i++) step(1 / 60); }
    };
  }

  window.BOW = { pal: pal, mulberry32: mulberry32, drawTarget: drawTarget, ringScore: ringScore, drawArrow: drawArrow,
    pop: pop, registerGame: registerGame, boot: boot };
})();

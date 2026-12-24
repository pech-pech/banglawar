/* Longdraw core: run frame, HUD, overlays, tweak menu, presets, report, __test. Classic script, no deps. */
(function () {
  'use strict';

  var LD = window.LD = window.LD || {};

  LD.pal = {
    sky: '#BFE8FF', skyLow: '#E3F5FF', hill: '#A8DDB5', grass: '#7BD389', ground: '#5BB56B', sand: '#F6E7B4',
    wood: '#B9793F', ink: '#1F2A44', white: '#FFFFFF', ringGold: '#FFD23F', ringRed: '#EF4B4B',
    ringBlue: '#3FA7F5', ringBlack: '#2B2D42', ringWhite: '#FFFFFF', accent: '#FF7A00', bad: '#D7263D', good: '#1FA35C'
  };

  LD.mulberry32 = function (seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  /* ---------- drawing helpers ---------- */
  LD.drawTarget = function (g, x, y, r, opts) {
    var sx = opts && opts.squashX != null ? opts.squashX : 1;
    var alpha = opts && opts.alpha != null ? opts.alpha : 1;
    var p = LD.pal;
    var bands = [p.ringWhite, p.ringBlack, p.ringBlue, p.ringRed, p.ringGold];
    g.save();
    g.globalAlpha *= alpha;
    g.strokeStyle = p.ink;
    g.lineWidth = 1;
    for (var i = 0; i < 5; i++) {
      var rr = r * (1 - i * 0.2);
      g.beginPath();
      g.ellipse(x, y, Math.max(0.5, rr * sx), Math.max(0.5, rr), 0, 0, Math.PI * 2);
      g.fillStyle = bands[i];
      g.fill();
      g.stroke();
    }
    g.restore();
  };

  LD.ringScore = function (d, r) {
    if (d > r) return 0;
    return Math.max(1, 10 - Math.floor(d / r * 10));
  };

  LD.drawArrow = function (g, x, y, angle, len) {
    var p = LD.pal;
    var head = Math.max(5, len * 0.18);
    var half = Math.max(2.5, len * 0.08);
    g.save();
    g.translate(x, y);
    g.rotate(angle);
    g.lineCap = 'round';
    g.strokeStyle = p.wood;
    g.lineWidth = Math.max(2, len * 0.06);
    g.beginPath();
    g.moveTo(-len, 0);
    g.lineTo(-head * 0.7, 0);
    g.stroke();
    g.fillStyle = p.ink;
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(-head, -half);
    g.lineTo(-head, half);
    g.closePath();
    g.fill();
    var f = len * 0.22;
    for (var s = -1; s <= 1; s += 2) {
      g.fillStyle = s < 0 ? p.accent : p.white;
      g.strokeStyle = p.ink;
      g.lineWidth = 0.75;
      g.beginPath();
      g.moveTo(-len + f, 0);
      g.lineTo(-len, s * half * 1.3);
      g.lineTo(-len - f * 0.35, s * half * 1.3);
      g.lineTo(-len + f * 0.35, 0);
      g.closePath();
      g.fill();
      g.stroke();
    }
    g.restore();
  };

  var pops = [];
  LD.pop = function (x, y, text, color) {
    pops.push({ x: x, y: y, text: String(text), color: color || LD.pal.ink, t: 0 });
  };

  function drawPops(g, dt, advance) {
    for (var i = pops.length - 1; i >= 0; i--) {
      var p = pops[i];
      if (advance) p.t += dt;
      if (p.t >= 0.9) { pops.splice(i, 1); continue; }
      var k = p.t / 0.9;
      g.save();
      g.globalAlpha = k < 0.6 ? 1 : (1 - k) / 0.4;
      g.font = 'bold ' + Math.round(20 + 6 * Math.max(0, 1 - p.t / 0.15)) + 'px system-ui, sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      var x = Math.min(Math.max(p.x, 24), ctx.W - 24);
      var y = p.y - 34 * k;
      g.lineWidth = 4;
      g.lineJoin = 'round';
      g.strokeStyle = LD.pal.white;
      g.strokeText(p.text, x, y);
      g.fillStyle = p.color;
      g.fillText(p.text, x, y);
      g.restore();
    }
  }

  /* ---------- state ---------- */
  var SAVE_KEY = 'bow-longdraw-v1';
  var COMMON = [
    { key: 'arrows', label: 'Arrows per stage', min: 3, max: 10, step: 1, def: 5 },
    { key: 'quotaMul', label: 'Quota multiplier', min: 0.3, max: 1.2, step: 0.05, def: 0.6 },
    { key: 'quotaRamp', label: 'Quota ramp per stage', min: 0, max: 0.15, step: 0.01, def: 0.06 },
    { key: 'startStage', label: 'Start stage (new run)', min: 1, max: 12, step: 1, def: 1 }
  ];
  var QUIVER = { id: 'quiver', name: 'Quiver', desc: '+1 arrow each stage', max: 1 };
  var NOGAME = {
    id: 'longdraw', name: 'Longdraw', view: 'Side view', blurb: 'Game failed to load.', how: [], tweaks: [], perks: [],
    missing: true, par: function () { return 5; }, stage: function () {}, frame: function () {},
    down: function () {}, move: function () {}, up: function () {}, stop: function () {}
  };

  var game = null;
  LD.registerGame = function (g) { game = g; };

  var save = { best: 0, presets: {}, tweaks: {} };
  var seed = 1;
  var run = null;            // current run or null
  var screen = 'menu';       // menu | how | settings | perk | end | play
  var settingsFrom = 'menu';
  var endShownAt = 0;
  var els = {};
  var pointer = null;        // {id}
  var dpr = 1;
  var hudSig = '';
  var booted = false;

  var ctx = {
    g: null, W: 0, H: 0, stage: 1, arrows: 0,
    rng: function () { return run ? run.rng() : 0.5; },
    get paused() { return screen !== 'play'; },
    perk: function (id) { return run && run.perks[id] || 0; },
    tw: function (key) {
      if (save.tweaks[key] != null) return save.tweaks[key];
      var d = tweakDef(key);
      return d ? d.def : undefined;
    },
    canFire: function () { return !!run && ctx.arrows > 0 && screen === 'play' && run.endT === null; },
    fire: function () {
      if (!ctx.canFire()) return false;
      ctx.arrows--;
      run.flying.push(0);
      return true;
    },
    shot: function (points, info) {
      if (!run || !run.flying.length) return;   // late call after watchdog or a new stage
      run.flying.shift();
      record(points, info);
    }
  };

  function record(points, info) {
    var pts = Number(points);
    if (!isFinite(pts) || pts < 0) pts = 0;
    run.score += pts;
    run.total += pts;
    run.shots.push({ stage: ctx.stage, pts: pts, info: info || null });
    if (run.shots.length > 60) run.shots.shift();
  }

  /* ---------- tweaks + save ---------- */
  function allTweaks() { return COMMON.concat(game.tweaks || []); }
  function tweakDef(key) {
    var list = game ? allTweaks() : COMMON;
    for (var i = 0; i < list.length; i++) if (list[i].key === key) return list[i];
    return null;
  }
  function clampTw(d, v) {
    v = Math.round((v - d.min) / d.step) * d.step + d.min;
    v = Math.min(d.max, Math.max(d.min, v));
    return Math.round(v * 10000) / 10000;
  }
  function setTweak(key, v) {
    var d = tweakDef(key);
    v = Number(v);
    if (!d || !isFinite(v)) return false;
    v = clampTw(d, v);
    if (Math.abs(v - d.def) < 1e-9) delete save.tweaks[key];
    else save.tweaks[key] = v;
    return true;
  }
  function changed() {
    var o = {};
    allTweaks().forEach(function (d) { if (save.tweaks[d.key] != null) o[d.key] = save.tweaks[d.key]; });
    return o;
  }
  function applyValues(obj) {
    // presets and codes hold non-default values only: reset first. Returns count applied.
    save.tweaks = {};
    var n = 0;
    Object.keys(obj).forEach(function (k) {
      if (typeof obj[k] === 'number' && setTweak(k, obj[k])) n++;
    });
    persist();
    return n;
  }
  function isObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
  function loadSave() {
    try {
      var s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
      if (isObj(s)) {
        if (isFinite(s.best)) save.best = Number(s.best);
        if (isObj(s.presets)) save.presets = s.presets;
        if (isObj(s.tweaks)) Object.keys(s.tweaks).forEach(function (k) { setTweak(k, s.tweaks[k]); });
      }
    } catch (e) { /* storage blocked or corrupt: run with defaults */ }
  }
  function persist() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* ignore */ }
  }
  function saveBest() {
    if (run && run.total > save.best) { save.best = run.total; persist(); }
  }

  /* ---------- run frame ---------- */
  function hashSeed(a, b) {
    return (Math.imul(a >>> 0, 2654435761) ^ Math.imul((b + 1) >>> 0, 40503)) >>> 0;
  }
  function quota() {
    var par = Number(game.par(ctx.stage, ctx)) || 0;
    return Math.max(1, Math.ceil(ctx.tw('arrows') * par * (ctx.tw('quotaMul') + ctx.tw('quotaRamp') * (ctx.stage - 1)) - 1e-9));
  }
  function quitRun() {
    if (!run) return;
    saveBest();
    cancelPointer();
    try { game.stop(ctx); } catch (e) { console.error(e); }
    run = null;
    pops.length = 0;
    ctx.arrows = 0;
  }
  function newRun(startStage) {
    quitRun();
    run = { seed: seed, rng: LD.mulberry32(seed), score: 0, total: 0, perks: {}, shots: [], flying: [], endT: null, cleared: 0 };
    beginStage(startStage || ctx.tw('startStage'));
  }
  function beginStage(n) {
    ctx.stage = n;
    ctx.arrows = ctx.tw('arrows') + ctx.perk('quiver');
    run.score = 0;
    run.flying = [];
    run.endT = null;
    pops.length = 0;
    hide();
    game.stage(ctx);
    updateHud();
  }
  function finishStage() {
    cancelPointer();
    saveBest();
    if (run.score >= quota()) {
      run.cleared++;
      showPerk();
    } else {
      showEnd();
    }
  }
  function perkPicks() {
    var pool = (game.perks || []).filter(function (p) { return ctx.perk(p.id) < (p.max || 1); });
    if (ctx.stage >= 4 && ctx.perk('quiver') < 1) pool.push(QUIVER); // admin default: stage just cleared >= 4
    var r = LD.mulberry32(hashSeed(run.seed, ctx.stage));
    var out = [];
    while (pool.length && out.length < 3) out.push(pool.splice(Math.floor(r() * pool.length), 1)[0]);
    return out;
  }

  function step(dt) {
    var live = screen === 'play' && !!run;
    var g = ctx.g;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (run) {
      g.save();
      try { game.frame(dt, ctx); } catch (e) { console.error(e); }
      g.restore();
      drawPops(g, dt, live);
    } else {
      backdrop(g);
    }
    if (live && screen === 'play') {
      // 6 s shot watchdog, counted in unpaused game time
      for (var i = 0; i < run.flying.length; i++) run.flying[i] += dt;
      while (run.flying.length && run.flying[0] >= 6) {
        run.flying.shift();
        record(0, { t: 6, watchdog: true });
      }
      if (ctx.arrows <= 0 && !run.flying.length) {
        if (run.endT === null) run.endT = 0;
        run.endT += dt;
        if (run.endT >= 0.7) finishStage();
      }
    }
    updateHud();
  }

  function backdrop(g) {
    var W = ctx.W, H = ctx.H, p = LD.pal;
    g.fillStyle = p.sky;
    g.fillRect(0, 0, W, H);
    g.fillStyle = p.ground;
    g.fillRect(0, H * 0.82, W, H * 0.18);
  }

  var lastT = 0;
  function loop(t) {
    requestAnimationFrame(loop);
    var dt = lastT ? Math.min(0.05, Math.max(0, (t - lastT) / 1000)) : 1 / 60;
    lastT = t;
    step(dt);
  }

  function resize() {
    var w = Math.max(1, els.stage.clientWidth), h = Math.max(1, els.stage.clientHeight);
    var d = Math.min(2, window.devicePixelRatio || 1);
    if (w === ctx.W && h === ctx.H && d === dpr) return;
    ctx.W = w; ctx.H = h; dpr = d;
    els.cv.width = Math.round(w * d);
    els.cv.height = Math.round(h * d);
  }

  /* ---------- input ---------- */
  // A cancelled drag never calls up(): the game drops the draw in cancel(ctx) if it has one.
  function cancelPointer() {
    if (!pointer) return;
    var id = pointer.id;
    pointer = null;
    if (typeof game.cancel === 'function') {
      try { game.cancel(ctx); } catch (e) { console.error(e); }
    }
    try { els.cv.releasePointerCapture(id); } catch (e) { /* already gone */ }
  }
  function local(e) {
    var r = els.cv.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }
  function bindInput() {
    var cv = els.cv;
    cv.addEventListener('pointerdown', function (e) {
      if (pointer || !run || screen !== 'play' || e.button > 0) return;
      e.preventDefault();
      var p = local(e);
      pointer = { id: e.pointerId };
      try { cv.setPointerCapture(e.pointerId); } catch (err) { /* synthetic event */ }
      game.down(p.x, p.y, ctx);
    });
    cv.addEventListener('pointermove', function (e) {
      if (!pointer || e.pointerId !== pointer.id) return;
      var p = local(e);
      game.move(p.x, p.y, ctx);
    });
    cv.addEventListener('pointerup', function (e) {
      if (!pointer || e.pointerId !== pointer.id) return;
      pointer = null;
      var p = local(e);
      game.up(p.x, p.y, ctx);
    });
    function lost(e) {
      if (pointer && e.pointerId === pointer.id) cancelPointer();
    }
    cv.addEventListener('pointercancel', lost);
    cv.addEventListener('lostpointercapture', lost);   // after pointerup, pointer is already null
    cv.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  }

  /* ---------- DOM helpers ---------- */
  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      if (k === 'text') n.textContent = attrs[k];
      else if (k === 'class') n.className = attrs[k];
      else if (k === 'onclick') n.addEventListener('click', attrs[k]);
      else n.setAttribute(k, attrs[k]);
    });
    (kids || []).forEach(function (c) { if (c) n.appendChild(c); });
    return n;
  }
  function btn(label, id, fn, cls) {
    var attrs = { type: 'button', class: 'ld-btn' + (cls ? ' ' + cls : ''), text: label, onclick: fn };
    if (id) attrs.id = id;
    return el('button', attrs);
  }

  /* ---------- HUD ---------- */
  function buildHud() {
    var h = els.hud;
    h.textContent = '';
    els.hStage = el('b', { id: 'ld-stage' });
    els.hSeed = el('span', { id: 'ld-seed' });
    els.hScore = el('b', { id: 'ld-score' });
    els.hPips = el('span', { id: 'ld-pips', role: 'img' });
    els.hFill = el('i', { id: 'ld-fill' });
    els.hDev = el('span', { id: 'ld-dev', text: 'DEV' });
    els.hDev.hidden = true;
    var gear = btn('', 'ld-gear', function () {
      if (screen === 'play') showSettings();
    }, 'ld-gear');
    gear.setAttribute('aria-label', 'Settings');
    gear.innerHTML = '<svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true"><circle cx="12" cy="12" r="6.5" fill="none" stroke="#1F2A44" stroke-width="3"/><path d="M12 1.5v4M12 18.5v4M1.5 12h4M18.5 12h4M4.6 4.6l2.8 2.8M16.6 16.6l2.8 2.8M19.4 4.6l-2.8 2.8M7.4 16.6l-2.8 2.8" stroke="#1F2A44" stroke-width="3"/></svg>';
    h.appendChild(el('div', { class: 'ld-h-left' }, [el('span', { text: 'Longdraw' }), els.hStage, els.hSeed]));
    h.appendChild(el('div', { class: 'ld-h-mid' }, [
      el('div', { class: 'ld-h-row' }, [els.hScore, els.hPips]),
      el('div', { class: 'ld-bar' }, [els.hFill])
    ]));
    h.appendChild(els.hDev);
    h.appendChild(gear);
    hudSig = '';
  }
  function updateHud() {
    var dev = Object.keys(changed()).length > 0;
    var q = run ? quota() : 0;
    var sig = run ? [ctx.stage, run.score, q, ctx.arrows, ctx.perk('quiver'), ctx.tw('arrows'), run.seed, dev].join() : 'none,' + dev;
    if (sig === hudSig) return;
    hudSig = sig;
    els.hDev.hidden = !dev;
    els.hud.classList.toggle('ld-idle', !run);
    if (!run) return;
    els.hStage.textContent = 'Stage ' + ctx.stage;
    els.hSeed.textContent = '#' + run.seed;
    els.hScore.textContent = run.score + ' / ' + q;
    els.hScore.classList.toggle('ld-met', run.score >= q);
    els.hFill.style.width = Math.min(100, run.score / q * 100) + '%';
    var total = Math.max(ctx.arrows, ctx.tw('arrows') + ctx.perk('quiver'));
    els.hPips.textContent = '';
    for (var i = 0; i < total; i++) els.hPips.appendChild(el('i', { class: i < ctx.arrows ? 'on' : '' }));
    els.hPips.setAttribute('aria-label', ctx.arrows + ' arrows left');
  }

  /* ---------- overlays ---------- */
  function show(name, panel) {
    screen = name;
    var o = els.overlay;
    o.textContent = '';
    o.className = 'ld-ov ld-ov-' + name;
    o.appendChild(panel);
    o.hidden = false;
  }
  function hide() {
    screen = 'play';
    els.overlay.hidden = true;
    els.overlay.textContent = '';
  }

  function buildStamp() {
    var s = el('span', { 'data-pgs-build': '', class: 'ld-build' });
    if (window.PGS_BUILD) s.textContent = window.PGS_BUILD;
    return s;
  }

  function showMenu(how) {
    quitRun();
    var seedInput = el('input', { id: 'ld-seedin', type: 'number', inputmode: 'numeric', min: '0', value: String(seed) });
    function readSeed() {
      var v = parseInt(seedInput.value, 10);
      if (isFinite(v)) seed = v >>> 0;
    }
    seedInput.addEventListener('input', readSeed);
    var play = btn('Play', 'ld-play', function () { readSeed(); newRun(); }, 'ld-primary ld-big');
    if (game.missing) play.disabled = true;
    var howBtn = btn(how ? 'Hide how to play' : 'How to play', 'ld-how', function () { showMenu(!how); });
    var panel = el('div', { class: 'ld-panel ld-center' }, [
      el('h1', { text: 'Longdraw' }),
      el('p', { class: 'ld-view', text: (game.view || 'Side view') }),
      el('p', { text: game.blurb || '' }),
      play,
      howBtn,
      how ? el('ol', { class: 'ld-howlist' }, (game.how || []).map(function (t) { return el('li', { text: t }); })) : null,
      el('label', { class: 'ld-field' }, [el('span', { text: 'Seed' }), seedInput]),
      btn('Settings', 'ld-settings', function () { readSeed(); showSettings(); }),
      el('p', { class: 'ld-small', text: 'Best ' + save.best }),
      buildStamp()
    ]);
    show(how ? 'how' : 'menu', panel);
  }

  // perk and end screens keep their contents while settings is closed back onto them
  function showPerk() {
    var picks = perkPicks();
    function next(p) {
      if (p) run.perks[p.id] = ctx.perk(p.id) + 1;
      beginStage(ctx.stage + 1);
    }
    var cards = picks.map(function (p) {
      return el('button', { type: 'button', class: 'ld-btn ld-perk', 'data-perk': p.id, onclick: function () { next(p); } }, [
        el('b', { text: p.name + (ctx.perk(p.id) ? ' (owned ' + ctx.perk(p.id) + ')' : '') }),
        el('span', { text: p.desc })
      ]);
    });
    if (!cards.length) cards = [btn('Next stage', 'ld-next', function () { next(null); }, 'ld-primary')];
    show('perk', el('div', { class: 'ld-panel' }, [
      el('h2', { text: 'Stage ' + ctx.stage + ' cleared' }),
      el('p', { text: 'Score ' + run.score + ' / ' + quota() + (picks.length ? '. Pick one perk.' : '.') })
    ].concat(cards)));
  }

  function showEnd() {
    endShownAt = performance.now();
    function armed(fn) { return function () { if (performance.now() - endShownAt >= 600) fn(); }; }
    var owned = Object.keys(run.perks).map(function (id) {
      var p = (game.perks || []).concat(QUIVER).filter(function (x) { return x.id === id; })[0];
      return (p ? p.name : id) + (run.perks[id] > 1 ? ' x' + run.perks[id] : '');
    }).join(', ') || 'none';
    var out = copyArea();
    show('end', el('div', { class: 'ld-panel ld-center' }, [
      el('h2', { text: 'Run over' }),
      el('p', { text: 'Stage ' + ctx.stage + ': ' + run.score + ' / ' + quota() }),
      el('p', { class: 'ld-stat', text: 'Stages cleared ' + run.cleared }),
      el('p', { class: 'ld-stat', text: 'Run total ' + run.total }),
      el('p', { text: 'Best ' + save.best + ' · Seed ' + run.seed }),
      el('p', { text: 'Perks: ' + owned }),
      btn('Retry (same seed)', 'ld-retry', armed(function () { seed = run.seed; newRun(); }), 'ld-primary'),
      btn('New seed', 'ld-newseed', armed(function () {
        seed = Math.floor(LD.mulberry32(hashSeed(run.seed, Date.now() >>> 0))() * 1000000);
        newRun();
      })),
      btn('Menu', 'ld-menu', armed(function () { showMenu(); })),
      btn('Copy report', 'ld-report', armed(function () { copyText(report(), out); })),
      out.box
    ]));
  }

  function copyArea() {
    var ta = el('textarea', { class: 'ld-out', id: 'ld-out', readonly: '', rows: '4', 'aria-label': 'Copy text' });
    var msg = el('p', { class: 'ld-small', id: 'ld-msg', role: 'status' });
    var box = el('div', {}, [msg, ta]);
    ta.hidden = true;
    return { box: box, ta: ta, msg: msg };
  }
  function copyText(text, out) {
    out.ta.value = text;
    function fallback() {
      out.ta.hidden = false;
      out.ta.focus();
      out.ta.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { /* manual copy */ }
      out.msg.textContent = ok ? 'Copied.' : 'Select the text below and copy it.';
      out.ta.scrollIntoView({ block: 'nearest' });
    }
    try {
      navigator.clipboard.writeText(text).then(function () { out.msg.textContent = 'Copied.'; }, fallback);
    } catch (e) { fallback(); }
  }
  function report() {
    return JSON.stringify({
      game: 'longdraw', build: window.PGS_BUILD || null, seed: run ? run.seed : seed,
      stage: run ? ctx.stage : 0, total: run ? run.total : 0, best: save.best,
      perks: run ? run.perks : {}, tweaksChanged: changed(), shots: run ? run.shots : []
    });
  }

  function showSettings() {
    if (screen !== 'settings') settingsFrom = screen === 'how' ? 'menu' : screen;
    screen = 'settings';
    cancelPointer();
    renderSettings();
  }

  function renderSettings(note, keepName) {
    var old = els.overlay.querySelector('.ld-settings-panel');
    var scroll = old ? old.scrollTop : 0;
    var out = copyArea();

    function row(d) {
      var val = el('b', { class: 'ld-val' });
      var input = el('input', { type: 'range', min: String(d.min), max: String(d.max), step: String(d.step), id: 'tw-' + d.key });
      function label() {
        val.textContent = String(ctx.tw(d.key));
        val.classList.toggle('ld-mod', save.tweaks[d.key] != null);
      }
      var reset = btn('Reset', 'rs-' + d.key, function () {
        setTweak(d.key, d.def);
        persist();
        input.value = String(ctx.tw(d.key));
        label();
      }, 'ld-reset');
      reset.setAttribute('aria-label', 'Reset ' + d.label);
      input.value = String(ctx.tw(d.key));
      label();
      input.addEventListener('input', function () {
        setTweak(d.key, input.value);
        persist();
        label();
      });
      return el('div', { class: 'ld-row' }, [
        el('label', { class: 'ld-row-label', for: 'tw-' + d.key }, [el('span', { text: d.label }), val]),
        el('div', { class: 'ld-row-ctl' }, [input, reset])
      ]);
    }

    var name = el('input', { id: 'ld-pname', type: 'text', maxlength: '24', placeholder: 'Preset name', 'aria-label': 'Preset name' });
    if (keepName) name.value = keepName;
    var paste = el('textarea', { id: 'ld-paste', rows: '3', placeholder: 'Paste preset code', 'aria-label': 'Paste preset code' });

    var list = Object.keys(save.presets).map(function (n) {
      return el('div', { class: 'ld-preset', 'data-preset': n }, [
        el('span', { text: n }),
        btn('Load', '', function () { applyValues(save.presets[n] || {}); renderSettings('Loaded ' + n); }, 'ld-load'),
        btn('Delete', '', function () { delete save.presets[n]; persist(); renderSettings('Deleted ' + n); }, 'ld-del')
      ]);
    });

    function close() {
      if (run && settingsFrom === 'play') hide();
      else if (run && settingsFrom === 'perk') showPerk();
      else if (run && settingsFrom === 'end') showEnd();
      else showMenu();
    }

    var gameTw = game.tweaks || [];
    var panel = el('div', { class: 'ld-panel ld-settings-panel' }, [
      el('h2', { text: 'Settings' }),
      btn('Close', 'ld-close', close, 'ld-primary'),
      el('p', { class: 'ld-small', text: 'Changes apply live. Arrows count from the next stage.' }),
      el('h3', { text: 'Run' })
    ].concat(COMMON.map(row), [
      gameTw.length ? el('h3', { text: 'Game' }) : null
    ], gameTw.map(row), [
      btn('Reset all', 'ld-resetall', function () { save.tweaks = {}; persist(); renderSettings('All tweaks reset'); }),
      el('h3', { text: 'Presets' }),
      name,
      btn('Save preset', 'ld-psave', function () {
        var n = name.value.trim();
        if (!n || n === '__proto__') { renderSettings('Type a preset name first'); return; }
        save.presets[n] = changed();
        persist();
        renderSettings('Saved ' + n, n);
      })
    ], list, [
      btn('Copy preset code', 'ld-pcopy', function () { copyText(JSON.stringify(changed()), out); }),
      paste,
      btn('Apply code', 'ld-papply', function () {
        var obj = null;
        try { obj = JSON.parse(paste.value); } catch (e) { /* bad code */ }
        if (!isObj(obj)) { out.msg.textContent = 'That is not a preset code.'; return; }
        var count = applyValues(obj);
        renderSettings('Applied ' + count + ' value' + (count === 1 ? '' : 's'));
      }),
      btn('Copy report', 'ld-report', function () { copyText(report(), out); }),
      out.box,
      run ? btn('Quit to menu', 'ld-quit', function () { showMenu(); }) : null
    ]));
    if (note) out.msg.textContent = note;
    show('settings', panel);
    panel.scrollTop = scroll;
  }

  /* ---------- test hook ---------- */
  var STATES = ['menu', 'how', 'settings', 'play', 'perk', 'end', 'play-s5'];
  window.__test = {
    ready: false,
    states: function () { return STATES.slice(); },
    goto: function (name) {
      if (name === 'menu') showMenu();
      else if (name === 'how') showMenu(true);
      else if (name === 'settings') { if (screen !== 'settings') showSettings(); }
      else if (name === 'play') newRun();
      else if (name === 'play-s5') newRun(5);
      else if (name === 'perk' || name === 'end') {
        if (!run || screen !== 'play') newRun();
        ctx.arrows = 0;
        run.flying = [];
        run.score = name === 'perk' ? quota() : 0;
        finishStage();
      } else return false;
      step(0);
      return true;
    },
    seed: function (n) { seed = n >>> 0; return seed; },
    ctx: function () { return ctx; },
    fast: function (n) { for (var i = 0; i < n; i++) step(1 / 60); }
  };

  LD.boot = function () {
    if (booted) return;
    booted = true;
    if (!game) game = NOGAME;
    els.hud = document.getElementById('hud');
    els.stage = document.getElementById('stage');
    els.cv = document.getElementById('cv');
    els.overlay = document.getElementById('overlay');
    ctx.g = els.cv.getContext('2d');
    seed = Date.now() % 1000000; // admin default: fresh seed per load, editable in the menu
    loadSave();
    buildHud();
    resize();
    window.addEventListener('resize', resize);
    if (window.visualViewport) window.visualViewport.addEventListener('resize', resize);
    if (window.ResizeObserver) new ResizeObserver(resize).observe(els.stage);
    bindInput();
    showMenu();
    window.__test.ready = true;
    requestAnimationFrame(loop);
  };
})();

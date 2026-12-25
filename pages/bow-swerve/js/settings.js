/* Swerve settings: Tweak menu, presets, preset code, Copy report, Recalibrate, DEV badge. Exposes window.BOW.settings */
(function () {
  'use strict';
  var BOW = window.BOW = window.BOW || {};
  var TWEAK_KEY = 'bow-swerve-tweaks-v1';
  var PRESET_KEY = 'bow-swerve-presets-v1';

  var root = null, els = {}, rows = {}, opened = false;

  function isNum(v) { return typeof v === 'number' && isFinite(v); }
  function load(key, fallback) {
    try {
      var v = JSON.parse(localStorage.getItem(key));
      return v && typeof v === 'object' ? v : fallback;
    } catch (e) { return fallback; }
  }
  function store(key, v) { try { localStorage.setItem(key, JSON.stringify(v)); return true; } catch (e) { return false; } }

  var values = load(TWEAK_KEY, {});                    // overrides only
  var presets = load(PRESET_KEY, []);                  // [{name, values}]
  if (!Array.isArray(presets)) presets = [];

  function defs() {
    var out = [];
    function add(section, list) {
      if (!Array.isArray(list)) return;
      list.forEach(function (d) {
        if (d && d.key) out.push({ section: section, key: d.key, label: d.label || d.key, min: d.min, max: d.max, step: d.step, def: d.def });
      });
    }
    add('Run', BOW.COMMON_TWEAKS);
    add('Swerve', BOW.game && BOW.game.tweaks);
    return out;
  }
  function findDef(key) {
    var all = defs();
    for (var i = 0; i < all.length; i++) if (all[i].key === key) return all[i];
    return null;
  }
  function decimals(step) { var s = String(step); var i = s.indexOf('.'); return i < 0 ? 0 : s.length - i - 1; }
  function fit(d, v) {
    if (isNum(d.step) && d.step > 0) {
      var base = isNum(d.min) ? d.min : 0;
      v = Number((base + Math.round((v - base) / d.step) * d.step).toFixed(Math.max(decimals(d.step), decimals(base))));
    }
    if (isNum(d.min) && v < d.min) v = d.min;
    if (isNum(d.max) && v > d.max) v = d.max;
    return v;
  }
  function own(key) { return Object.prototype.hasOwnProperty.call(values, key) && isNum(values[key]); }

  function tw(key) {
    var d = findDef(key);
    if (own(key)) return d ? fit(d, values[key]) : values[key];
    return d ? d.def : 0; // admin default: unknown key -> 0
  }
  function changed() {
    var out = {};
    defs().forEach(function (d) {
      var v = tw(d.key);
      if (own(d.key) && Math.abs(v - d.def) > 1e-9) out[d.key] = v;
    });
    return out;
  }
  function changedCount() { return Object.keys(changed()).length; }

  function put(key, v) {
    v = Number(v);
    if (!isNum(v)) return;
    var d = findDef(key);
    if (d) v = fit(d, v);
    if (d && Math.abs(v - d.def) < 1e-9) delete values[key];
    else values[key] = v;
  }
  function commit() {
    store(TWEAK_KEY, values);
    refresh();
  }
  function set(key, v) { put(key, v); commit(); }
  function resetAll() { values = {}; commit(); }

  // Replace all tweaks with a {key:number} map. false (nothing changed) if it holds no usable entry.
  function applyMap(map) {
    if (!map || typeof map !== 'object' || Array.isArray(map)) return false;
    var keys = Object.keys(map);
    var good = keys.filter(function (k) { return findDef(k) && isNum(map[k]); });
    if (keys.length && !good.length) return false;
    values = {};
    good.forEach(function (k) { put(k, map[k]); });
    commit();
    return true;
  }

  function report(ctx) {
    var r = { game: 'bow-swerve', build: 'dev', seed: null, stage: null, lab: false, total: 0, best: 0, calib: null,
      perks: {}, tweaksChanged: {}, shots: [], ua: '', canvas: '' };
    try {
      ctx = ctx || BOW.ctx || null;
      var meta = document.querySelector('meta[name="pgs-build"]');
      r.build = window.PGS_BUILD || (meta && meta.content) || 'dev';
    } catch (e) {}
    try {
      if (ctx) { r.seed = ctx.seed; r.stage = ctx.stage; r.total = ctx.total; r.lab = !!ctx.lab; }
    } catch (e) {}
    try {
      var s = BOW.save && BOW.save.get();
      r.best = (s && s.best) || 0;
      r.calib = s && isNum(s.calib) ? s.calib : null;
    } catch (e) {}
    try {
      if (ctx && ctx.perk) {
        var list = ((BOW.game && BOW.game.perks) || []).concat(BOW.CORE_PERK ? [BOW.CORE_PERK] : []);
        list.forEach(function (p) { var n = ctx.perk(p.id); if (n) r.perks[p.id] = n; });
      }
    } catch (e) {}
    try { r.tweaksChanged = changed(); } catch (e) {}
    try {
      r.shots = (BOW.shots || []).slice(-60).map(function (x) { return { stage: x.stage, pts: x.pts, info: x.info }; });
    } catch (e) {}
    try { r.ua = window.screen.width + 'x' + window.screen.height; } catch (e) {}
    try {
      var cv = document.getElementById('cv'); // admin default: canvas size in CSS px
      if (cv) r.canvas = cv.clientWidth + 'x' + cv.clientHeight;
    } catch (e) {}
    try { return JSON.stringify(r); } catch (e) { r.shots = []; return JSON.stringify(r); }
  }

  /* ---------- DOM ---------- */
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function button(text, cls, onTap) {
    var b = el('button', 'btn' + (cls ? ' ' + cls : ''), text);
    b.type = 'button';
    b.addEventListener('click', function (e) { try { onTap(e); } catch (err) { say('Something went wrong'); } });
    return b;
  }
  function say(msg) { if (els.status) els.status.textContent = msg; }

  // :where() has zero specificity so css/base.css wins; #settings rules are layout this overlay depends on.
  function injectStyle() {
    if (document.getElementById('settings-style')) return;
    var st = el('style');
    st.id = 'settings-style';
    st.textContent = [
      ':where(#settings,#copybox){position:fixed;inset:0;z-index:50;display:flex;align-items:center;justify-content:center;background:rgba(31,42,68,.6);font-family:system-ui,sans-serif;color:#1F2A44}',
      ':where(#settings,#copybox) :where(.card){background:#fff;border-radius:16px;padding:16px}',
      ':where(#settings,#copybox) :where(.btn){border:0;border-radius:12px;background:#E3F5FF;color:#1F2A44;font-weight:700;font-size:15px;padding:0 14px}',
      ':where(#settings,#copybox) :where(.btn.primary){background:#FF7A00}',
      ':where(#settings) :where(.pill){background:#E3F5FF;border-radius:999px;padding:4px 10px;font-weight:700}',
      '#settings.hidden{display:none!important}',
      '#settings{padding:max(8px,env(safe-area-inset-top)) max(8px,env(safe-area-inset-right)) max(8px,env(safe-area-inset-bottom)) max(8px,env(safe-area-inset-left));box-sizing:border-box}',
      '#settings .card,#copybox .card{box-sizing:border-box;width:min(440px,100%);max-height:100%;overflow-x:hidden;overflow-y:auto;overscroll-behavior:contain;touch-action:pan-y;text-align:left}',
      '#settings .card{padding-top:0}',
      '#settings .btn,#copybox .btn{min-height:56px;min-width:56px;margin:0;cursor:pointer}',
      '#settings .btn:disabled{opacity:.35}',
      '#settings .head{position:sticky;top:0;z-index:1;background:#fff;display:flex;align-items:center;justify-content:space-between;gap:8px;padding:12px 0 8px}',
      '#settings h2{margin:0;font-size:22px}',
      '#settings h3{margin:16px 0 4px;font-size:16px}',
      '#settings .row{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:8px 0}',
      '#settings .row>.grow{flex:1 1 120px;min-width:0}',
      '#settings .slider-row{display:block;min-height:56px;margin:0 0 6px}',
      '#settings .slider-row .row{flex-wrap:nowrap;margin:0}',
      '#settings .slider-row label{font-size:14px}',
      '#settings .slider-row .pill{font-size:14px;font-variant-numeric:tabular-nums}',
      '#settings .slider-row.on .pill{background:#FF7A00}',
      '#settings input[type=range]{display:block;width:100%;height:56px;margin:0;touch-action:pan-y;accent-color:#FF7A00}',
      '#settings input[type=text],#settings textarea,#copybox textarea{box-sizing:border-box;width:100%;min-height:56px;border:2px solid #1F2A44;border-radius:12px;padding:10px;font-size:16px;background:#fff;color:#1F2A44;font-family:inherit;user-select:text;-webkit-user-select:text}',
      '#settings .status{min-height:18px;margin:6px 0 0;font-size:13px;font-weight:700}',
      '#copybox{z-index:60;padding:12px;box-sizing:border-box}',
      '#copybox textarea{height:200px;margin:8px 0}'
    ].join('\n');
    (document.head || document.documentElement).appendChild(st);
  }

  function makeRow(d) {
    var wrap = el('div', 'slider-row');
    wrap.setAttribute('data-key', d.key);
    var top = el('div', 'row');
    var label = el('label', 'grow', d.label);
    label.htmlFor = 'tw-' + d.key;
    var val = el('span', 'pill');
    var reset = button('Reset', 'reset', function () { set(d.key, d.def); });
    reset.setAttribute('aria-label', 'Reset ' + d.label);
    var input = el('input');
    input.type = 'range';
    input.id = 'tw-' + d.key;
    input.min = d.min; input.max = d.max; input.step = d.step;
    input.addEventListener('input', function () { try { set(d.key, input.value); } catch (e) {} });
    top.appendChild(label); top.appendChild(val); top.appendChild(reset);
    wrap.appendChild(top); wrap.appendChild(input);
    rows[d.key] = { def: d, wrap: wrap, input: input, val: val, reset: reset };
    return wrap;
  }

  function buildRows() {
    rows = {};
    els.tweaks.textContent = '';
    var section = null;
    defs().forEach(function (d) {
      if (d.section !== section) { section = d.section; els.tweaks.appendChild(el('h3', null, section)); }
      els.tweaks.appendChild(makeRow(d));
    });
  }

  function refresh() {
    try {
      var n = changedCount();
      var badge = document.getElementById('dev');
      if (badge) badge.classList.toggle('hidden', !n);
      Object.keys(rows).forEach(function (k) {
        var r = rows[k], v = tw(k), on = Math.abs(v - r.def.def) > 1e-9;
        if (Number(r.input.value) !== v) r.input.value = v;
        r.val.textContent = v.toFixed(decimals(r.def.step));
        r.reset.disabled = !on;
        r.wrap.classList.toggle('on', on);
      });
      if (els.resetAll) els.resetAll.textContent = 'Reset all' + (n ? ' (' + n + ' changed)' : '');
    } catch (e) {}
  }

  function renderPresets() {
    els.list.textContent = '';
    if (!presets.length) els.list.appendChild(el('div', 'row', 'No saved presets yet'));
    presets.forEach(function (p, i) {
      if (!p) return;
      var row = el('div', 'row preset-item');
      row.appendChild(el('span', 'grow', String(p.name)));
      row.appendChild(button('Load', 'load', function () {
        say(applyMap(p.values) ? 'Loaded ' + p.name : 'Preset could not be loaded');
      }));
      row.appendChild(button('Delete', 'del', function () {
        presets.splice(i, 1);
        store(PRESET_KEY, presets);
        renderPresets();
        say('Deleted ' + p.name);
      }));
      els.list.appendChild(row);
    });
  }

  function savePreset() {
    var name = els.name.value.trim();
    if (!name) {
      var n = presets.length + 1;
      while (presets.some(function (p) { return p && p.name === 'Preset ' + n; })) n++;
      name = 'Preset ' + n;
    }
    var entry = { name: name, values: changed() };
    var i = presets.findIndex(function (p) { return p && p.name === name; });
    if (i < 0) presets.push(entry); else presets[i] = entry;
    var ok = store(PRESET_KEY, presets);
    els.name.value = '';
    renderPresets();
    say(ok ? 'Saved ' + name : 'Saved for this visit only');
  }

  function applyCode() {
    var map = null;
    try { map = JSON.parse(els.code.value.trim()); } catch (e) {}
    if (applyMap(map)) { els.code.value = ''; say('Code applied'); }
    else say('That code is not valid');
  }

  function copyBox(text) {
    var old = document.getElementById('copybox');
    if (old) old.remove();
    var box = el('div', 'ov'); box.id = 'copybox';
    var card = el('div', 'card');
    card.appendChild(el('div', null, 'Select all, then copy:'));
    var ta = el('textarea');
    ta.readOnly = true; ta.value = text;
    card.appendChild(ta);
    function selectAll() { try { ta.focus(); ta.select(); ta.setSelectionRange(0, text.length); } catch (e) {} }
    var row = el('div');
    row.style.cssText = 'display:flex;gap:8px';
    row.appendChild(button('Select all', '', selectAll));
    row.appendChild(button('Close', 'primary', function () { box.remove(); }));
    card.appendChild(row);
    box.appendChild(card);
    document.body.appendChild(box);
    selectAll();
  }

  // Resolves true when on the clipboard, false when the manual-copy box was shown.
  function copy(text) {
    text = String(text);
    injectStyle();
    function fallback() { try { copyBox(text); } catch (e) {} return false; }
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        return navigator.clipboard.writeText(text).then(function () { return true; }, fallback);
      }
    } catch (e) {}
    return Promise.resolve(fallback());
  }
  function copyAndSay(text, what) {
    copy(text).then(function (ok) { say(ok ? what + ' copied' : 'Copy it from the box'); });
  }

  function init() {
    try {
      if (root) return;
      injectStyle();
      root = el('div', 'ov hidden'); root.id = 'settings';
      root.setAttribute('role', 'dialog');
      root.setAttribute('aria-label', 'Tweak menu');
      var card = els.card = el('div', 'card');

      var head = el('div', 'head');
      head.appendChild(el('h2', null, 'Tweaks'));
      var close_ = button('Close', 'primary', close); close_.id = 'settings-close';
      head.appendChild(close_);
      card.appendChild(head);

      els.tweaks = el('div');
      card.appendChild(els.tweaks);
      var recal = button('Recalibrate thumb', 'grow', function () {
        close();
        if (BOW.game && BOW.game.recalibrate) BOW.game.recalibrate();
      });
      recal.id = 'recal';
      var rc = el('div', 'row'); rc.appendChild(recal);
      card.appendChild(rc);
      els.resetAll = button('Reset all', '', function () { resetAll(); say('All back to default'); });
      els.resetAll.id = 'reset-all';
      var r0 = el('div', 'row'); els.resetAll.classList.add('grow'); r0.appendChild(els.resetAll);
      card.appendChild(r0);

      card.appendChild(el('h3', null, 'Presets'));
      els.name = el('input'); els.name.type = 'text'; els.name.id = 'preset-name';
      els.name.placeholder = 'Preset name'; els.name.maxLength = 30; els.name.setAttribute('aria-label', 'Preset name');
      card.appendChild(els.name);
      var r1 = el('div', 'row');
      var save = button('Save preset', 'primary grow', savePreset); save.id = 'preset-save';
      var rep = button('Copy report', 'grow', function () { copyAndSay(report(BOW.ctx), 'Report'); }); rep.id = 'report';
      r1.appendChild(save); r1.appendChild(rep);
      card.appendChild(r1);
      // status sits by the preset buttons, where the actions are
      els.status = el('div', 'status'); els.status.setAttribute('aria-live', 'polite');
      card.appendChild(els.status);
      els.list = el('div'); els.list.id = 'preset-list';
      card.appendChild(els.list);

      card.appendChild(el('h3', null, 'Preset code'));
      var r2 = el('div', 'row');
      var cp = button('Copy preset code', 'grow', function () { copyAndSay(JSON.stringify(changed()), 'Code'); }); cp.id = 'code-copy';
      r2.appendChild(cp);
      card.appendChild(r2);
      els.code = el('textarea'); els.code.id = 'code-paste'; els.code.rows = 3;
      els.code.placeholder = 'Paste code here'; els.code.setAttribute('aria-label', 'Paste code');
      card.appendChild(els.code);
      var r3 = el('div', 'row');
      var ap = button('Apply', 'grow', applyCode); ap.id = 'code-apply';
      r3.appendChild(ap);
      card.appendChild(r3);

      root.appendChild(card);
      document.body.appendChild(root);
    } catch (e) { root = null; }
  }

  function open() {
    try {
      init();
      if (!root) return;
      buildRows();          // game may have registered after init
      renderPresets();
      say('');
      refresh();
      root.classList.remove('hidden');
      els.card.scrollTop = 0;
      opened = true;
    } catch (e) {}
  }
  function close() {
    opened = false;
    try {
      if (root) root.classList.add('hidden');
      var box = document.getElementById('copybox');
      if (box) box.remove();
      if (document.activeElement && root && root.contains(document.activeElement)) document.activeElement.blur();
    } catch (e) {}
  }
  function isOpen() { return opened; }

  BOW.settings = {
    init: init, open: open, close: close, isOpen: isOpen,
    tw: tw, defs: defs, changed: changed, changedCount: changedCount,
    set: set, resetAll: resetAll, report: report, copy: copy
  };
})();

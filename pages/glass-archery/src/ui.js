// UI (owner U): load bar, menu, how, HUD, end card, settings, tweak menu. DOM only, all inside #ui.
import * as cfg from './config.js';
import { save, parseCode } from './save.js';
import { DISC_COUNT, BOW, AH } from './layout.js';

const QUALITY = [['auto', 'Auto'], ['low', 'Low'], ['mid', 'Mid'], ['high', 'High'], ['max', 'Max']];
const IN_GAME = new Set(['regrow', 'aim', 'flight']);
const LEVELS = [['hall', 'Glass hall', 'dusk class'], ['fields', 'Green fields', 'morning class']];
const LOCK_HINT = `Break all ${DISC_COUNT} glass in the hall`;
const RIDE_HINTS = 4;   // "Hold to ride the arrow" is shown at most this often

const svg = (body, box = '0 0 24 24', cls = '') => `<svg class="${cls}" viewBox="${box}" aria-hidden="true">${body}</svg>`;
const ICON = {
  gear: svg('<g fill="none" stroke="currentColor" stroke-width="1.3"><circle cx="12" cy="12" r="3.2"/><circle cx="12" cy="12" r="7.2"/><path d="M12 1.8v3M12 19.2v3M1.8 12h3M19.2 12h3M4.8 4.8l2.1 2.1M17.1 17.1l2.1 2.1M19.2 4.8l-2.1 2.1M6.9 17.1l-2.1 2.1"/></g>'),
  arrow: svg('<path d="M6 1l4 7H7v20l3 6H7.5L6 31l-1.5 3H2l3-6V8H2z" fill="currentColor"/>', '0 0 12 36', 'arrowmark'),
  pip: svg('<g class="glass"><circle cx="12" cy="12" r="10"/></g><g fill="none" stroke="currentColor" stroke-width="1.1"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="4"/><path d="M12 2v6M12 16v6M2 12h6M16 12h6M5 5l4.2 4.2M14.8 14.8L19 19M19 5l-4.2 4.2M9.2 14.8L5 19"/></g><path class="crack" d="M5 3l7 8-3 2 8 8" fill="none" stroke="currentColor" stroke-width="1.4"/>'),
  star: svg('<path d="M20 2l4.6 12.2L38 15l-10.4 8.4L31 36l-11-7-11 7 3.400-12.600L2 15l13.400-.8z"/><path class="facet" d="M20 2v27M38 15L9 36M2 15l29 21M15.4 14.2L20 29l4.600-14.800" />', '0 0 40 38'),
};
// level card pictures, in the same engraved line as the crest
const art = (body) => `<svg class="lvart" viewBox="0 0 120 60" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round">${body}</g></svg>`;
const LEVEL_ART = {
  hall: art('<path d="M10 56V26L60 4l50 22v30M4 56h112"/><path d="M16 29L60 10l44 19" stroke-width=".6"/><circle cx="60" cy="27" r="9"/><circle cx="60" cy="27" r="3"/><path d="M60 18v18M51 27h18M54 21l12 12M66 21L54 33" stroke-width=".6"/><path d="M22 52V37q6-9 12 0v15zM86 52V37q6-9 12 0v15zM28 31v21M92 31v21M46 52v-7q4-6 8 0v7M66 52v-7q4-6 8 0v7"/>'),
  fields: art('<circle cx="30" cy="17" r="7"/><path d="M30 4v3M17 17h3M21 8l2 2M39 8l-2 2M36 25l10 16M28 28l3 17M41 21l18 10" stroke-width=".6"/><path d="M4 42q26-16 52-5t60-6"/><path d="M76 45V21q9-15 18 0v24M80 45V23q5-9 10 0v22M85 14v31M72 45h26" /><path d="M4 56h112M12 56q0-7-4-11M14 56q1-9 6-13M30 56q-1-6-5-9M33 56q1-8 5-10M54 56q0-7-4-10M57 56q2-7 6-9M102 56q-1-7-5-11M106 56q1-8 6-12"/>'),
};
const PADLOCK = svg('<path d="M7 11V8a5 5 0 0 1 10 0v3" fill="none" stroke="currentColor" stroke-width="1.6"/><rect x="4.5" y="11" width="15" height="11" rx="2" fill="#1c1138" stroke="currentColor" stroke-width="1.4"/><path d="M12 15v3.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>', '0 0 24 24', 'padlock');
// the view button shows where it takes you
const VIEW_ICON = {
  top: svg('<g fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round"><rect x="5" y="2" width="14" height="20" rx="1"/><circle cx="9.5" cy="7" r="2"/><circle cx="14.5" cy="9.5" r="2"/><path d="M8 18q4-3.500 8 0M8 18h8M12 19.500V13.500M10.500 15l1.500-1.500 1.500 1.500"/></g>'),
  third: svg('<g fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round"><path d="M2 22L8.500 9h7L22 22" stroke-width=".8"/><circle cx="12" cy="5.500" r="3"/><circle cx="12" cy="5.500" r=".6"/><path d="M5 18q7-7 14 0M5 18l7 1.500 7-1.500M12 22.500V11M10.500 12.500L12 11l1.500 1.500"/></g>'),
};
const HOW_ART = `<svg class="howart" viewBox="0 0 280 190" role="img" aria-label="Drag back and let go. The arrow bounces off the wall into a glass disc.">
<g fill="none" stroke="#d9b46a" stroke-linecap="round" stroke-linejoin="round">
<path d="M34 182V14H246v168" stroke-width="1.4"/><path d="M28 182V8H252v174" stroke-width=".6" opacity=".6"/>
<g stroke-width="1.2"><circle cx="92" cy="50" r="22"/><circle cx="92" cy="50" r="13"/><circle cx="92" cy="50" r="4" fill="#ffc24a"/><path d="M92 28v18M92 54v18M70 50h18M96 50h18"/></g>
<path d="M108 144q32-22 64 0" stroke-width="3"/><path d="M108 144l32 5 32-5" stroke-width=".8"/>
<path class="runeline" d="M140 136L244 82 110 55" stroke="#6ff2e0" stroke-width="3.2" stroke-dasharray=".1 10"/>
<circle cx="244" cy="82" r="6" stroke="#6ff2e0" stroke-width="1.2"/>
</g>
<g class="finger"><path d="M140 146v26" stroke="#f4e4bd" stroke-width="1.2" stroke-dasharray="3 4"/><circle cx="140" cy="172" r="9" fill="rgba(244,228,189,.25)" stroke="#f4e4bd" stroke-width="1.4"/></g>
</svg>`;

export function createUI(ctx) {
  const root = document.getElementById('ui');
  const api = () => ctx.api || {};
  const play = () => api().play;
  const el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; };
  const $ = (sel, from = root) => from.querySelector(sel);
  const loadScreen = $('#s-load') || root.appendChild(el('<section id="s-load" class="screen"><div class="loadbox"><h1>Glass Archery</h1><div class="bar"><i></i></div><p id="loadLabel"></p></div></section>'));
  const crest = $('.crest', loadScreen)?.outerHTML || '';
  const sysReduced = (() => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } })();

  // ---- DOM ----
  const menu = el(`<section id="s-menu" class="screen" aria-label="Menu">
    <header class="masthead">${crest}<h1>Glass Archery</h1><p class="school"><span>Wrenlight School</span><i></i><span>dusk class</span></p></header>
    <nav class="menunav">
      <div class="levels">${LEVELS.map(([id, name]) => `<button type="button" class="level" data-act="level" data-v="${id}">${LEVEL_ART[id]}<b>${name}</b><span></span></button>`).join('')}</div>
      <button type="button" class="btn primary" data-act="play">Play</button>
      <div class="pair"><button type="button" class="btn" data-act="how">How to play</button><button type="button" class="btn" data-act="settings">Settings</button></div>
      <p class="motto">Mend what you break</p>
      <p class="build" ${/^(__|$)/.test(window.PGS_BUILD || '') ? '>build dev' : `data-pgs-build>build ${window.PGS_BUILD}`}</p>
    </nav>
  </section>`);
  const how = el(`<section id="s-how" class="screen sheet" role="dialog" aria-label="How to play">
    <div class="panel">
      <h2>The first lesson</h2>
      ${HOW_ART}
      <ol class="lines">
        <li>Drag back anywhere, then let go. The rune line shows your first bounce.</li>
        <li>Every bounce off a wall or screen raises the multiplier.</li>
        <li>Break all the glass. Each spare arrow earns a bonus.</li>
        <li>Hold in flight to ride behind the arrow.</li>
        <li>Tap in flight to skip ahead.</li>
        <li>The view button swaps: from above, or behind the bow.</li>
      </ol>
      <button type="button" class="btn primary" data-act="back">Got it</button>
    </div>
  </section>`);
  const hud = el(`<section id="s-hud" class="screen" aria-label="Score">
    <div class="hudbar">
      <div class="pips" role="img"></div>
      <div class="score"><b id="hScore">0</b><span>score</span></div>
      <div class="quiver" role="img">${ICON.arrow}<b id="hArrows">4</b></div>
      <div class="hudbtns"><button type="button" class="gear viewbtn" data-act="view"></button>
      <button type="button" class="gear" data-act="settings" aria-label="Settings">${ICON.gear}</button></div>
    </div>
    <span class="devbadge" hidden>DEV</span>
    <div class="multchip" aria-hidden="true" hidden></div>
    <p class="ridehint" hidden>Hold to ride the arrow</p>
    <div class="hint" hidden>
      <svg viewBox="0 0 44 64" aria-hidden="true"><path d="M22 14v34" fill="none" stroke="#d9b46a" stroke-width="1.2" stroke-dasharray="2 5"/><circle cx="22" cy="14" r="9" fill="none" stroke="#d9b46a" stroke-width="1"/><g class="finger"><circle cx="22" cy="14" r="7" fill="#f4e4bd"/></g></svg>
      <p>Drag back, then let go</p>
    </div>
  </section>`);
  const end = el(`<section id="s-end" class="screen" role="dialog" aria-label="Result">
    <div class="panel endcard">
      <h2 id="endTitle"></h2>
      <div class="stars" role="img">${ICON.star}${ICON.star}${ICON.star}</div>
      <p class="bigscore" id="endScore">0</p>
      <p class="unlocked" role="status" hidden>Green fields open</p>
      <dl><div><dt>Best</dt><dd id="endBest">0</dd></div><div><dt id="endSpareL">Spare bonus</dt><dd id="endSpare">0</dd></div></dl>
      <div class="endbtns"><button type="button" class="btn primary" data-act="gofields" hidden>Go to green fields</button><button type="button" class="btn primary" data-act="newglass">New glass</button>
      <div class="pair"><button type="button" class="btn" data-act="sameglass">Same glass</button><button type="button" class="btn" data-act="menu">Menu</button></div></div>
    </div>
  </section>`);
  const settings = el(`<section id="s-settings" class="screen" role="dialog" aria-label="Settings">
    <header class="sethead"><h2>Settings</h2><span class="devbadge" hidden>DEV</span><button type="button" class="btn" data-act="back">Close</button></header>
    <div class="scroll"><div class="column">
      <h3>Picture</h3>
      <div class="seg" role="group" aria-label="Quality">${QUALITY.map(([v, l]) => `<button type="button" data-act="quality" data-v="${v}">${l}</button>`).join('')}</div>
      <h3>View</h3>
      <div class="seg two" role="group" aria-label="View"><button type="button" data-act="setview" data-v="top">From above</button><button type="button" data-act="setview" data-v="third">Behind bow</button></div>
      <h3>Sound and feel</h3>
      <button type="button" class="btn toggle" data-act="sound" aria-pressed="true"><span>Sound</span><i></i></button>
      <label class="slide"><span>Volume</span><input type="range" id="volume" min="0" max="1" step="0.05"></label>
      <button type="button" class="btn toggle" data-act="reduced" aria-pressed="false"><span>Reduced motion</span><i></i></button>
      <button type="button" class="btn toggle" data-act="haptics" aria-pressed="true"><span>Haptics</span><i></i></button>
      <h3>Choose a glass</h3>
      <div class="pair seedrow"><input type="text" id="seed" inputmode="numeric" autocomplete="off" maxlength="10" aria-label="Seed" placeholder="Seed number"><button type="button" class="btn" data-act="playseed">Play seed</button></div>
      <h3>Tweak menu</h3>
      <div id="tweaks"></div>
      <button type="button" class="btn" data-act="resetall">Reset all</button>
      <h3>Presets</h3>
      <div class="pair seedrow"><input type="text" id="presetName" maxlength="24" autocomplete="off" aria-label="Preset name" placeholder="Preset name"><button type="button" class="btn" data-act="presetsave">Save</button></div>
      <div id="presets"></div>
      <button type="button" class="btn" data-act="copycode">Copy preset code</button>
      <textarea id="pasteCode" rows="2" aria-label="Paste preset code" placeholder="Paste preset code"></textarea>
      <button type="button" class="btn" data-act="applycode">Apply code</button>
      <h3>For the workshop</h3>
      <button type="button" class="btn" data-act="report">Copy report</button>
      <div id="note" aria-live="polite"></div>
      <button type="button" class="btn" data-act="menu" id="setMenu">Back to menu</button>
      <p class="build" ${/^(__|$)/.test(window.PGS_BUILD || '') ? '>build dev' : `data-pgs-build>build ${window.PGS_BUILD}`}</p>
    </div></div>
  </section>`);
  const dragSvg = el('<svg id="drag" aria-hidden="true" style="display:none"><circle class="zone" r="40"/><line class="shadow"/><line class="pull"/><circle class="tip" r="11"/></svg>');
  const pops = el('<div id="pops" aria-hidden="true"></div>');
  root.append(hud, dragSvg, pops, menu, end, how, settings);
  const screens = { load: loadScreen, menu, how, hud, end, settings };

  // ---- tweaks ----
  const rows = new Map();
  {
    const box = $('#tweaks', settings);
    const groups = new Map();
    for (const d of cfg.TWEAKS) {
      if (!groups.has(d.group)) {
        const g = el(`<div class="group"><button type="button" class="grouphead" data-act="group" aria-expanded="false"><span></span><em></em></button><div class="groupbody" hidden></div></div>`);
        $('span', g).textContent = d.group;
        box.append(g);
        groups.set(d.group, g);
      }
      const row = el(`<div class="tw" data-key="${d.key}"><label for="tw-${d.key}"></label><output for="tw-${d.key}"></output><input type="range" id="tw-${d.key}" min="${d.min}" max="${d.max}" step="${d.step}"><button type="button" class="reset" data-act="reset" data-key="${d.key}">↺</button></div>`);
      $('label', row).textContent = d.label;
      $('button', row).setAttribute('aria-label', 'Reset ' + d.label);
      $('input', row).addEventListener('input', (e) => { cfg.set(d.key, e.target.value); });
      $('.groupbody', groups.get(d.group)).append(row);
      rows.set(d.key, { row, input: $('input', row), out: $('output', row), group: groups.get(d.group), d });
    }
  }
  const clean = (obj) => {
    const o = {};
    for (const d of cfg.TWEAKS) if (obj && Object.hasOwn(obj, d.key) && Number.isFinite(+obj[d.key])) o[d.key] = +obj[d.key];
    return o;
  };
  function paintTweaks() {
    const changed = cfg.diff();
    for (const [key, r] of rows) {
      const v = cfg.get(key);
      if (+r.input.value !== v) r.input.value = v;
      r.out.textContent = String(v);
      r.row.classList.toggle('changed', key in changed);
    }
    for (const g of root.querySelectorAll('#tweaks .group')) {
      const n = g.querySelectorAll('.tw.changed').length;
      $('em', g).textContent = n ? n + ' changed' : '';
    }
    for (const b of root.querySelectorAll('.devbadge')) b.hidden = !Object.keys(changed).length;
  }
  function applyTweaks(obj) {
    const o = clean(obj);
    for (const d of cfg.TWEAKS) d.key in o ? cfg.set(d.key, o[d.key]) : cfg.reset(d.key);
  }
  applyTweaks(save.get('tweaks', {}));
  cfg.onChange(() => { save.set('tweaks', cfg.diff()); paintTweaks(); });

  // ---- presets ----
  function paintPresets() {
    const list = $('#presets', settings);
    const presets = save.get('presets', {});
    list.replaceChildren(...Object.keys(presets).map((n) => {
      const r = el('<div class="preset"><span></span><button type="button" class="btn" data-act="presetload">Load</button><button type="button" class="btn" data-act="presetdel">Delete</button></div>');
      $('span', r).textContent = n;
      for (const b of r.querySelectorAll('button')) b.dataset.name = n;
      return r;
    }));
  }
  const note = (t) => { $('#note', settings).textContent = t; const n = $('#note', settings); if (t) n.scrollIntoView?.({ block: 'nearest' }); };

  // ---- report / clipboard ----
  function report() {
    const s = ctx.stats || {};
    const session = typeof play()?.session === 'function' ? play().session() : play()?.session;
    const shots = session?.shots || [];
    return JSON.stringify({
      game: 'glass-archery', build: window.PGS_BUILD || 'dev', seed: ctx.stage?.seed ?? ctx.seed ?? null,
      level: ctx.level || 'hall', view: ctx.view || 'top', unlocked: save.get('unlocked', {}),
      best: Object.fromEntries(LEVELS.map(([id]) => [id, save.best(id)])),
      stats: { fps: s.fps, p50: s.p50, p95: s.p95, tier: s.tier ?? ctx.tier, pr: s.pr, gpu: s.gpu, calls: s.calls, tris: s.tris,
        screen: innerWidth + 'x' + innerHeight, dpr: window.devicePixelRatio || 1 },
      session: session ? { ...session, shots: undefined } : null,
      shots: Array.isArray(shots) ? shots.slice(-40) : [],
      tweaksChanged: cfg.diff(),
    });
  }
  function copy(text, done) {
    const fallback = () => {
      const ta = el('<textarea rows="4" readonly aria-label="Copy this text"></textarea>');
      ta.value = text;
      $('#note', settings).replaceChildren(el('<p>Copy this text:</p>'), ta);
      ta.focus(); ta.select();
      ta.scrollIntoView?.({ block: 'nearest' });
    };
    try { navigator.clipboard.writeText(text).then(() => note(done), fallback); } catch (_) { fallback(); }
  }

  // ---- settings values ----
  const pref = {
    quality: save.get('quality', 'auto'), sound: save.get('sound', true), volume: save.get('volume', 0.8),
    reduced: save.get('reduced', sysReduced), haptics: save.get('haptics', true),
  };
  let audioSeen = null;
  function applyAudio() {
    const a = api().audio;
    if (!a) return;
    audioSeen = a;
    a.setVolume?.(pref.volume);
    a.setMuted?.(!pref.sound);
  }
  function applyPref(key) {
    if (key === 'sound' || key === 'volume') applyAudio();
    if (key === 'reduced') { ctx.reduced = !!pref.reduced; document.documentElement.classList.toggle('calm', !!pref.reduced); }
    if (key === 'quality') ctx.quality = pref.quality; // the engine's setter rebuilds its quality ladder
  }
  function setPref(key, v) { pref[key] = v; save.set(key, v); applyPref(key); paintPrefs(); }
  function paintPrefs() {
    for (const b of settings.querySelectorAll('[data-act=quality]')) b.setAttribute('aria-pressed', String(b.dataset.v === pref.quality));
    for (const k of ['sound', 'reduced', 'haptics']) $(`[data-act=${k}]`, settings).setAttribute('aria-pressed', String(!!pref[k]));
    $('#volume', settings).value = pref.volume;
  }
  $('#volume', settings).addEventListener('input', (e) => setPref('volume', +e.target.value));
  ctx.quality = pref.quality;
  if (save.get('reduced') !== undefined) ctx.reduced = !!pref.reduced;
  document.documentElement.classList.toggle('calm', !!(ctx.reduced ?? pref.reduced));
  const buzz = (p) => { if (pref.haptics && navigator.userActivation?.hasBeenActive !== false) try { navigator.vibrate?.(p); } catch (_) {} };

  // ---- levels and view ----
  const level = ctx.level === 'fields' ? 'fields' : 'hall';
  const cls = LEVELS.find(([id]) => id === level)[2];
  for (const s of root.querySelectorAll('.school span:last-child')) s.textContent = cls;
  function paintLevels() {
    for (const b of menu.querySelectorAll('.level')) {
      const id = b.dataset.v, open = save.isOpen(id) || id === level;
      b.classList.toggle('locked', !open);
      b.classList.toggle('live', id === level);
      if (id === level) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
      const n = save.best(id);
      $('span', b).innerHTML = open ? (n ? `Best ${n}` : 'No score yet') : PADLOCK + LOCK_HINT;
    }
  }
  function paintView() {
    const third = ctx.view === 'third', to = third ? 'top' : 'third';
    hud.classList.toggle('topview', !third);      // from above the bow sits low on the screen: css lifts the hint clear of it
    const b = $('.viewbtn', hud);
    b.innerHTML = VIEW_ICON[to];
    b.setAttribute('aria-label', third ? 'View: from above' : 'View: behind bow');
    for (const s of settings.querySelectorAll('[data-act=setview]')) s.setAttribute('aria-pressed', String(s.dataset.v === (third ? 'third' : 'top')));
  }
  const setView = (v) => { ctx.setView?.(v); paintView(); };

  // ---- screens ----
  let current = 'load', back = 'menu', endData = null, endAt = 0, pendingEnd = null;
  function show(name, data) {
    if (name === 'draw' || name === 'shatter' || IN_GAME.has(name)) name = 'hud';
    if (!screens[name]) return;
    if (name === 'how' || name === 'settings') {
      if (current !== 'how' && current !== 'settings') back = current === 'load' ? 'menu' : current;
    }
    if (name === 'end') {
      if (data) endData = data;
      paintEnd();
      if (current !== 'end') endAt = performance.now();
    }
    if (name === 'menu') paintLevels();
    if (name === 'hud' || name === 'settings') paintView();
    if (name === 'settings') { paintPrefs(); paintTweaks(); paintPresets(); $('#note', settings).textContent = ''; $('#setMenu', settings).hidden = back === 'menu'; }
    if (name === 'menu') { back = 'menu'; pendingEnd = null; }
    const changed = current !== name;
    current = name;
    for (const [k, s] of Object.entries(screens)) {
      const on = k === name;
      s.classList.toggle('on', on);
      s.inert = !on;
    }
    if (changed && name === 'settings') $('.scroll', settings).scrollTop = 0;
    if (changed && name !== 'hud') drag(null);
    if (name === 'hud') paintHud();
  }
  function hide() {
    current = 'none';
    for (const s of Object.values(screens)) { s.classList.remove('on'); s.inert = true; }
    drag(null);
  }
  function goBack() {
    if (pendingEnd) { const d = pendingEnd; pendingEnd = null; show('end', d); return; }
    show(back === 'how' || back === 'settings' ? 'menu' : back);
  }
  function error(msg) {
    let e = $('#s-error');
    if (!e) {
      e = el('<section id="s-error" class="screen on" role="alertdialog"><div class="panel"><h2>The lantern went out</h2><p></p><button type="button" class="btn primary">Reload</button></div></section>');
      $('button', e).addEventListener('click', () => location.reload());
      root.append(e);
    }
    hide();
    $('p', e).textContent = msg || 'Something went wrong.';
  }
  let loadTimer = 0;
  function progress(v, label) {
    const p = Math.max(0, Math.min(1, +v || 0));
    $('.bar i', loadScreen).style.transform = `scaleX(${p})`;
    $('.bar', loadScreen).setAttribute('aria-valuenow', String(Math.round(p * 100)));
    if (label) $('#loadLabel', loadScreen).textContent = label;
    clearTimeout(loadTimer);
    if (p >= 1) loadTimer = setTimeout(() => { if (current === 'load') show('menu'); }, 900);
  }

  // ---- HUD ----
  const h = { discs: [], arrows: cfg.get('arrows'), score: 0, mult: 1 };
  let hudSig = '', shot = false;
  function setHud(v = {}) {
    if (v.discs !== undefined) h.discs = Array.isArray(v.discs) ? v.discs.map((d) => (typeof d === 'object' ? d.up !== false : !!d)) : Array.from({ length: 4 }, (_, i) => i < v.discs);
    for (const k of ['arrows', 'score', 'mult']) if (Number.isFinite(v[k])) h[k] = v[k];
    paintHud();
  }
  function paintHud() {
    const sig = h.discs.join() + '|' + h.arrows + '|' + h.score;
    if (sig === hudSig) return;
    hudSig = sig;
    const pips = $('.pips', hud);
    if (pips.childElementCount !== h.discs.length) pips.innerHTML = ICON.pip.repeat(h.discs.length);
    h.discs.forEach((up, i) => pips.children[i].classList.toggle('down', !up));
    pips.setAttribute('aria-label', h.discs.filter(Boolean).length + ' glasses standing');
    $('#hScore', hud).textContent = h.score;
    $('#hArrows', hud).textContent = h.arrows;
    $('.quiver', hud).setAttribute('aria-label', h.arrows + ' arrows left');
  }

  // ---- world-space labels ----
  function project(p) {
    const c = ctx.camera;
    if (!c || !p) return null;
    const v = c.matrixWorldInverse.elements, m = c.projectionMatrix.elements;
    const x = v[0] * p.x + v[4] * p.y + v[8] * p.z + v[12], y = v[1] * p.x + v[5] * p.y + v[9] * p.z + v[13], z = v[2] * p.x + v[6] * p.y + v[10] * p.z + v[14];
    const w = m[3] * x + m[7] * y + m[11] * z + m[15];
    if (!(w > 0)) return null;
    return { x: ((m[0] * x + m[4] * y + m[8] * z + m[12]) / w * 0.5 + 0.5) * innerWidth, y: (0.5 - (m[1] * x + m[5] * y + m[9] * z + m[13]) / w * 0.5) * innerHeight };
  }
  /* From above, the bow's height on the screen follows the aspect: the hint goes under it when there is room, else over it. */
  const hintEl = $('.hint', hud), bowAt = { x: BOW.x, y: AH, z: BOW.z }; let hintB = -1;
  hintEl.classList.add('wait');
  function placeHint() {
    if (hintEl.hidden || ctx.view === 'third' || ctx.state !== 'aim') return;
    const q = project(bowAt); if (!q) return;
    const h = hintEl.offsetHeight || 56, b = Math.round(innerHeight - q.y > 40 + h + 22 ? 14 : innerHeight - q.y + 42);
    if (Math.abs(b - hintB) > 3) { hintB = b; hintEl.style.setProperty('--hb', b + 'px'); }
    hintEl.classList.remove('wait');
  }
  const inX = (x, m) => Math.max(m, Math.min(innerWidth - m, x));
  const inY = (y) => Math.max(92, Math.min(innerHeight - 30, y));
  function pop(text, worldPos, big) {
    if (/^\s*[x×]\s*\d/.test(String(text))) return; // the multiplier chip already says it
    const q = project(worldPos) || { x: innerWidth / 2, y: innerHeight * 0.4 };
    const p = el('<b class="pop"></b>');
    p.textContent = text;
    if (big) p.classList.add('big');
    p.style.left = inX(q.x, big ? 120 : 50) + 'px';
    p.style.top = inY(q.y) + 'px';
    pops.append(p);
    while (pops.childElementCount > 6) pops.firstChild.remove();
    setTimeout(() => p.remove(), 1100);
  }
  const chip = $('.multchip', hud);
  let chipMult = 1;
  function follow(pos, mult) {
    const q = mult > 1 ? project(pos) : null;
    if (!q) { if (!chip.hidden) chip.hidden = true; chipMult = 1; return; }
    if (mult !== chipMult) {
      chipMult = mult;
      chip.textContent = '×' + +mult.toFixed(2);
      chip.hidden = false;
      chip.classList.remove('bump'); void chip.offsetWidth; chip.classList.add('bump');
    }
    chip.style.transform = `translate(${inX(q.x + 26, 40)}px, ${inY(q.y - 34)}px)`;
  }

  // ---- drag line ----
  const [zone, shadow, line, tip] = dragSvg.children;
  let dragging = false;
  function drag(d) {
    dragging = !!d;
    dragSvg.style.display = d ? '' : 'none';
    $('.hint', hud).hidden = shot || dragging;
    if (!d) return;
    const r = dragSvg.getBoundingClientRect();
    const sx = d.sx - r.left, sy = d.sy - r.top, x = d.x - r.left, y = d.y - r.top;
    dragSvg.classList.toggle('ok', !!d.ok);
    zone.setAttribute('cx', sx); zone.setAttribute('cy', sy); zone.setAttribute('r', cfg.get('pullMin'));
    for (const l of [shadow, line]) { l.setAttribute('x1', sx); l.setAttribute('y1', sy); l.setAttribute('x2', x); l.setAttribute('y2', y); }
    tip.setAttribute('cx', x); tip.setAttribute('cy', y);
  }

  // ---- end card ----
  function paintEnd() {
    const d = endData || {};
    const win = !!d.win, stars = d.stars || 0, score = d.score ?? h.score;
    const lv = d.level || level;
    const best = d.best ?? Math.max(score, save.best(lv));
    const opened = !!d.unlocked;
    $('.unlocked', end).hidden = !opened;
    $('[data-act=gofields]', end).hidden = !opened;
    $('[data-act=newglass]', end).classList.toggle('primary', !opened);
    end.classList.toggle('opened', opened);
    const per = cfg.get('spareBonus'), spare = win ? h.arrows : 0;
    $('#endTitle', end).textContent = win ? 'Every glass broken' : 'The quiver is empty';
    end.classList.toggle('lost', !win);
    [...end.querySelectorAll('.stars svg')].forEach((s, i) => s.classList.toggle('lit', i < stars));
    $('.stars', end).setAttribute('aria-label', stars + ' of 3 stars');
    $('#endScore', end).textContent = score;
    $('#endBest', end).textContent = d.isBest ? best + ' new' : best;
    $('#endSpareL', end).textContent = 'Spare bonus';
    $('#endSpare', end).textContent = '+' + (d.spareBonus ?? spare * per);
  }

  // ---- actions ----
  // play.toAim resumes a half-played round and grows new glass when the last one is finished
  function startPlay() { show('hud'); play()?.toAim?.(); }
  function newRound(same, seed) {
    endData = null; pendingEnd = null;
    show('hud');
    if (same) play()?.retry?.(); else if (seed === undefined) play()?.newStage?.(); else play()?.newStage?.(seed);
  }
  const acts = {
    play: startPlay,
    level: (b) => {
      const id = b.dataset.v;
      if (id === level) return;
      if (save.isOpen(id)) { ctx.goLevel?.(id, 'menu'); return; }
      b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake');
      buzz(30);
    },
    gofields: () => ctx.goLevel?.('fields', 'aim'),
    view: () => setView(ctx.view === 'third' ? 'top' : 'third'),
    setview: (b) => setView(b.dataset.v),
    how: () => show('how'),
    settings: () => show('settings'),
    back: goBack,
    menu: () => { show('menu'); play()?.toMenu?.(); },
    newglass: () => newRound(false),
    sameglass: () => newRound(true),
    quality: (b) => setPref('quality', b.dataset.v),
    sound: () => setPref('sound', !pref.sound),
    reduced: () => setPref('reduced', !pref.reduced),
    haptics: () => { setPref('haptics', !pref.haptics); buzz(20); },
    playseed: () => {
      const raw = $('#seed', settings).value.trim();
      if (!/^\d{1,10}$/.test(raw)) { note('A seed is a whole number.'); return; }
      newRound(false, Number(raw) >>> 0);
      if (ctx.state === 'menu') play()?.toAim?.();
    },
    group: (b) => { const open = b.getAttribute('aria-expanded') !== 'true'; b.setAttribute('aria-expanded', String(open)); b.nextElementSibling.hidden = !open; },
    reset: (b) => cfg.reset(b.dataset.key),
    resetall: () => { cfg.reset(); note('All tweaks reset.'); },
    presetsave: () => {
      const presets = save.get('presets', {});
      const name = $('#presetName', settings).value.trim() || 'Preset ' + (Object.keys(presets).length + 1);
      Object.defineProperty(presets, name, { value: cfg.diff(), enumerable: true, writable: true, configurable: true });
      save.set('presets', presets); paintPresets(); note('Saved ' + name + '.');
    },
    presetload: (b) => { applyTweaks(save.get('presets', {})[b.dataset.name]); note('Loaded ' + b.dataset.name + '.'); },
    presetdel: (b) => { const p = save.get('presets', {}); delete p[b.dataset.name]; save.set('presets', p); paintPresets(); note('Deleted ' + b.dataset.name + '.'); },
    copycode: () => copy(JSON.stringify(cfg.diff()), 'Preset code copied.'),
    applycode: () => { const o = parseCode($('#pasteCode', settings).value); if (!o) { note('That code is not valid.'); return; } applyTweaks(o); note('Code applied.'); },
    report: () => copy(report(), 'Report copied.'),
  };
  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]');
    if (!b || !root.contains(b)) return;
    // the end card ignores taps for its first second, so a late flight tap never skips it
    if (end.contains(b) && performance.now() - endAt < 1000) return;
    ctx.bus?.emit('ui', { name: b.dataset.act });
    acts[b.dataset.act]?.(b);
  });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && (current === 'settings' || current === 'how')) goBack(); });

  // ---- bus ----
  const bus = ctx.bus;
  const fromStage = () => { h.discs = (ctx.stage?.discs || []).map((d) => d.up !== false); };
  bus?.on('stage', () => { fromStage(); h.score = 0; h.mult = 1; h.arrows = cfg.get('arrows'); follow(null, 1); paintHud(); });
  bus?.on('release', () => { shot = true; h.arrows = Math.max(0, h.arrows - 1); drag(null); paintHud(); });
  bus?.on('break', (e) => { if (h.discs[e.disc] !== undefined) h.discs[e.disc] = false; h.score += e.pts || 0; paintHud(); buzz(e.last ? [30, 40, 70] : 18); });
  bus?.on('bounce', () => buzz(7));
  bus?.on('arrowmove', (e) => follow(e.pos, e.mult));
  bus?.on('arrowend', () => follow(null, 1));
  // hold = the tail camera: the HUD steps back; the hint teaches it in the first flights only
  const ride = $('.ridehint', hud);
  const rideOff = () => { ride.hidden = true; };
  const holdOff = () => { rideOff(); hud.classList.remove('holding'); };
  bus?.on('release', () => {
    const n = Number(save.get('rideShown', 0)) || 0;
    if (save.get('rideDone') || n >= RIDE_HINTS) return;
    save.set('rideShown', n + 1);
    ride.hidden = false;
  });
  bus?.on('hold', (e) => {
    const on = !!e?.on;
    hud.classList.toggle('holding', on);
    if (on) { rideOff(); save.set('rideDone', true); }
  });
  bus?.on('arrowend', holdOff);
  bus?.on('state', ({ s }) => { if (s === 'aim' || s === 'menu' || s === 'end' || s === 'regrow') holdOff(); });
  bus?.on('view', paintView);
  bus?.on('end', (d) => {
    if (d?.unlocked) save.unlock('fields');
    endData = { ...d };
    if (current === 'settings' || current === 'how') pendingEnd = endData; else show('end', endData);
  });
  bus?.on('state', ({ s }) => {
    hud.classList.toggle('flying', s === 'flight');
    if (s !== 'flight') follow(null, 1);
    const overlay = current === 'settings' || current === 'how';
    if (s === 'menu') { if (!overlay) show('menu'); }
    else if (IN_GAME.has(s)) { if (current === 'load' || current === 'menu' || current === 'end' || current === 'none') show('hud'); }
    else if (s === 'end') { if (!overlay) show('end'); }
  });

  fromStage();
  paintTweaks();
  paintPrefs();
  paintLevels();
  paintView();
  show('load');

  return {
    progress, pop, drag, show, hide, error, setHud, save,
    screen: () => current,
    overlay: () => current === 'settings' || current === 'how',
    report,
    update() {
      if (!audioSeen && api().audio) applyAudio();
      // play is the truth for discs and arrows when it exposes them
      const d = ctx.stage?.discs;
      if (d) {
        if (h.discs.length !== d.length) fromStage();
        for (let i = 0; i < d.length; i++) if (d[i].up === false) h.discs[i] = false; // 'stage' raises them again
      }
      if (current === 'hud') { paintHud(); placeHint(); }
    },
    setTier() {},
  };
}
export default createUI;

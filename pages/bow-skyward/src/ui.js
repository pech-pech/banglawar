// Screens, HUD and settings. Plain DOM over the canvas; only reads the game through ctx.
import * as config from './config.js';
import * as save from './save.js';
import { ISLANDS, WORLD, WORLDS, BIG, K } from './layout.js';
import { savePick, LAND_K } from './worlds/pick.js';
import { labelOf } from './kinds.js';

const S = save.data;
const RING = 'M12 3.5a8.5 8.5 0 1 0 0 17a8.5 8.5 0 1 0 0-17z';
const icon = (d, cls = '') => `<svg class="sk-ic ${cls}" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const GEAR = icon('<circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M18.7 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1"/>');
const GHOST = icon('<path d="M5 20V11a7 7 0 0 1 14 0v9l-2.4-2-2.3 2-2.3-2-2.3 2-2.3-2z"/><path d="M9.6 10.6v1.2M14.4 10.6v1.2"/>');
const DRAWING = `<svg class="sk-gesture" viewBox="0 0 200 150" role="img" aria-label="Drag down, then let go">
  <path class="sk-g-arc" d="M22 58 Q 100 -14 172 40"/>
  <g class="sk-g-target"><circle cx="175" cy="45" r="11"/><circle cx="175" cy="45" r="4"/></g>
  <path class="sk-g-path" d="M100 62 V128 M90 116 L100 130 L110 116"/>
  <g class="sk-g-finger"><circle cx="100" cy="62" r="17"/><circle cx="100" cy="62" r="7"/></g></svg>`;

// the little pictures on the world cards, drawn here in code (no files)
const scene = (id, top, low, body) => `<svg viewBox="0 8 120 44" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false"><defs><linearGradient id="wg-${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${low}"/></linearGradient></defs><rect width="120" height="56" fill="url(#wg-${id})"/>${body}</svg>`;
const ART = {
  sky: scene('sky', '#3F6FC4', '#F7C58A', '<circle cx="97" cy="14" r="7" fill="#FFF0C2"/>'
    + '<path d="M12 26h42l-8 9-7 12-6-8-9 4-6-10z" fill="#6B4A5A"/><path d="M10 27q22-13 46 0l-2 3H12z" fill="#7FB45A"/><path d="M43 29v27" stroke="#E8F6FF" stroke-width="3"/>'
    + '<path d="M68 33h34l-7 7-8 10-8-7-7-2z" fill="#5C4560"/><path d="M66 34q18-11 38 0l-2 2H68z" fill="#93C266"/><path d="M26 22l4-10 4 10zM84 28l3-8 3 8z" fill="#2F6B4A"/>'
    + '<path d="M0 52q12-8 26-2 14-8 30 0 18-9 34 0 16-7 30-1v7H0z" fill="#FFF4EA" opacity=".85"/>'),
  redrock: scene('redrock', '#7C4A86', '#FFC36B', '<circle cx="60" cy="25" r="9" fill="#FFE9B0"/>'
    + '<path d="M0 31h16l5-6h22l5 9 4 22H0z" fill="#B4492F"/><path d="M68 56l4-24 7-3 3-9h20l4 11h14v25z" fill="#8F3328"/>'
    + '<path d="M0 37h49M0 45h50M71 38h49M69 47h51" stroke="#E98A4C" stroke-width="2" opacity=".8"/><path d="M50 56q6-12 10-16l4 6-1 10z" fill="#4FA3B8"/>'
    + '<path d="M22 27C24 11 40 11 42 27h-5c-1-9-9-9-10 0z" fill="#9C3D2B"/><path d="M106 31V15M106 24h-5v-6M106 21h5v-6" stroke="#2F5A3C" stroke-width="3.5" stroke-linecap="round" fill="none"/>'),
  ember: scene('ember', '#221338', '#D4563C', '<path d="M54 13q-9-7 2-11M66 12q10-5 2-12" stroke="#C9A9C0" stroke-width="4" stroke-linecap="round" fill="none" opacity=".55"/>'
    + '<path d="M14 56l33-38h26l33 38z" fill="#2A1822"/><ellipse cx="60" cy="18.5" rx="13" ry="3.6" fill="#FFB23E"/>'
    + '<path d="M55 19l-3 11 5 8-6 18M67 20l6 12-3 9 7 15" stroke="#FF7A2E" stroke-width="2.2" fill="none"/>'
    + '<path d="M0 47q20-6 34 1t30 1q26-9 56 0v7H0z" fill="#120D16"/><path d="M13 49q-5-9-10-9 8-3 10 9 1-13 8-13-6 4-8 13 5-7 11-6-8 1-11 6zM100 49q-4-8-9-8 7-3 9 8 2-11 8-11-5 4-8 11z" fill="#E2503F"/>'),
  frost: scene('frost', '#0B1538', '#35608C', '<path d="M-4 20C20 2 40 30 66 12s40-6 58-10" stroke="#57F0B4" stroke-width="6" fill="none" opacity=".6"/><path d="M-4 28C24 12 46 36 74 20s34-4 50-9" stroke="#8C7CF0" stroke-width="4" fill="none" opacity=".55"/>'
    + '<path d="M0 46l24-24 14 14 18-20 26 30 14-14 24 22v2H0z" fill="#9DBBDD"/><path d="M24 22l8 8-5-1-4 4-5-3zM56 16l10 12-7-2-5 4-5-4z" fill="#F4FBFF"/>'
    + '<path d="M0 45q30-7 62 2t58-3v12H0z" fill="#E3F1FB"/><path d="M76 49c1-19 22-19 24 0h-6c-1-10-11-10-12 0z" fill="#8FD3EE"/>'
    + '<path d="M16 50l6-18 6 18zM29 51l5-13 5 13z" fill="#1F5C78"/>'),
};

function el(tag, attrs, ...kids) {
  const n = document.createElement(tag);
  for (const k in attrs || {}) {
    const v = attrs[k];
    if (k === 'class') n.className = v;
    else if (k === 'text') n.textContent = v;
    else if (k === 'html') n.innerHTML = v;
    else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (v !== false && v != null) n.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat(Infinity)) if (c != null && c !== false) n.append(c);
  return n;
}
const btn = (text, id, onclick, cls = '') => el('button', { type: 'button', id, class: 'sk-btn ' + cls, onclick, text });
const dayName = (t) => (t < 0.2 ? 'Golden day' : t < 0.5 ? 'Sunset' : t < 0.8 ? 'Dusk' : 'Night');

export function createUI(ctx) {
  const root = document.getElementById('ui') || document.body.appendChild(el('div', { id: 'ui' }));
  root.textContent = '';
  save.load();

  const TWEAKS = config.TWEAKS || [];
  const tw = (k) => (ctx.tw ? ctx.tw(k) : config.get?.(k));
  const changed = () => ({ ...(config.diff?.() || {}) });
  // World and land size act on Load world only. Their live values are always the running world; the choice waits here.
  const running = () => ({ worldPick: WORLDS.indexOf(WORLD), landSize: K });
  let pending = running();
  const pinWorld = () => { const r = running(); for (const k in r) config.set?.(k, r[k]); };
  const presetValues = () => { // what a preset or a code holds: the live tweaks, and the chosen world and land size
    const d = changed();
    delete d.worldPick; delete d.landSize;
    if (pending.worldPick !== 0 || pending.worldPick !== running().worldPick) d.worldPick = pending.worldPick;
    if (pending.landSize !== 1) d.landSize = pending.landSize;
    return d;
  };
  const emit = (name, data) => ctx.bus?.emit(name, data);
  const applyValues = (obj) => { // presets and codes hold non-default values only: reset first
    config.reset?.();
    pending = running();
    let n = 0;
    for (const d of TWEAKS) {
      const v = obj[d.key];
      if (typeof v !== 'number' || !Number.isFinite(v)) continue;
      const c = Math.min(d.max, Math.max(d.min, v));
      if (d.key in pending) pending[d.key] = d.key === 'worldPick' ? Math.round(c) : Math.round(c * 100) / 100; else config.set?.(d.key, c);
      n++;
    }
    pinWorld();
    keepTweaks();
    return n;
  };
  const keepTweaks = () => { const d = changed(); delete d.worldPick; delete d.landSize; S.tweaks = d; save.persist(); };
  applyValues(S.tweaks);
  config.onChange?.(() => { keepTweaks(); refreshBadges(); });

  /* ---------- settings that live outside the tweak list ---------- */
  const url = new URLSearchParams(location.search);
  // Read by dinos.js, which is built after this: a new mix at every opening, the same one when a ?seed asks for a fixed scene.
  if (url.has('seed')) ctx.mixPlay = 0; else { ctx.mixPlay = ++S.plays; save.persist(); }
  const motionQuery = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  let audioSeen = null;
  function applyAudio() {
    const a = ctx.api?.audio;
    if (!a) return;
    audioSeen = a;
    a.setVolume?.(S.volume);
    a.setMuted?.(!S.sound);
  }
  function applyQuality() { ctx.quality = S.quality; } // the engine's setter takes it from here
  function applyDay() {
    ctx.dayAuto = S.dayAuto;
    if (!S.dayAuto && !url.has('day') && !url.has('still')) ctx.setDay?.(S.day);
  }
  function applyReduced() {
    const r = S.reduced ?? !!motionQuery?.matches;
    ctx.reduced = r;
    document.documentElement.classList.toggle('sk-reduced', r);
  }
  applyReduced();
  applyQuality();
  applyDay();

  /* ---------- layers ---------- */
  const hud = el('div', { class: 'sk-hud', hidden: true });
  const overlay = el('div', { class: 'sk-overlay', hidden: true });
  const pops = el('div', { class: 'sk-pops', 'aria-hidden': 'true' });
  const veil = el('div', { class: 'sk-veil' });

  const barFill = el('i');
  const loadLabel = el('p', { text: 'Loading', role: 'status' });
  const loading = el('div', { class: 'sk-load' }, el('h1', { class: 'sk-title', text: 'Skyward' }), el('div', { class: 'sk-bar' }, barFill), loadLabel);
  // Sky grab: cinematic bars and the skip line. scene.js finds it and sets `on`, then `tip`; screens and the veil cover it.
  const bars = el('div', { id: 'sk-bars', 'aria-hidden': 'true' }, el('i'), el('i'), el('span', { text: 'Tap to skip' }));
  root.append(hud, pops, bars, loading, overlay, veil);

  const huntText = el('b', { text: '0/3' });
  const huntChip = el('div', { class: 'sk-chip sk-hunt', role: 'img', 'aria-label': 'Dinosaurs hit' }, el('span', { class: 'sk-hunt-ic', html: GHOST }), huntText);
  const lastText = el('b', { text: '' });
  const streakText = el('span', { text: '' });
  const last = el('div', { class: 'sk-chip sk-last', hidden: true }, el('span', { class: 'sk-ring', html: icon(`<path d="${RING}"/><circle cx="12" cy="12" r="3"/>`) }), lastText, streakText);
  const dev = el('span', { class: 'sk-dev', text: 'DEV', hidden: true });
  const fps = el('span', { class: 'sk-fps', hidden: true });
  const gear = el('button', { type: 'button', class: 'sk-gear', 'aria-label': 'Settings', html: GEAR, onclick: () => show('settings') });
  const hint = el('div', { class: 'sk-hint' + (WORLD.id === 'frost' ? ' sk-on-snow' : ''), hidden: true }, el('div', { html: DRAWING }), el('b', { text: 'Drag down, then let go' }), el('span', { text: 'Slide back up to cancel' }));
  const beaconArrow = el('span', { class: 'sk-beacon-arrow', html: icon('<path d="M12 3l8 16-8-4.5L4 19z"/>') });
  const beaconText = el('span', { class: 'sk-beacon-text' });
  const beacon = el('div', { class: 'sk-beacon', hidden: true }, beaconArrow, beaconText);
  hud.append(
    el('div', { class: 'sk-top' },
      el('div', { class: 'sk-left' }, huntChip, last),
      el('div', { class: 'sk-right' }, fps, dev, gear)),
    hint, beacon);

  /* ---------- another world: keep the pick, say where we go, load the page again ---------- */
  let travelling = false;
  let keptLand = LAND_K; // the saved land size; Sky Meadows runs at 1 whatever it is
  function travel(w, land) {
    travelling = true;
    clearTimeout(fadeTimer);
    veil.replaceChildren(el('b', { text: w.name }), el('span', { text: 'Loading world' }));
    veil.setAttribute('role', 'status');
    veil.style.transitionDuration = '0.25s';
    veil.classList.add('sk-dark', 'sk-travel');
    setTimeout(() => {
      const u = new URL(location.href);
      u.searchParams.delete('world'); u.searchParams.delete('land');
      let kept = false;
      try { kept = JSON.parse(localStorage.getItem('bow-skyward-world'))?.id === w.id; } catch { /* no store */ }
      if (!kept) { u.searchParams.set('world', w.id); if (land != null && land !== 1) u.searchParams.set('land', land); } // private mode: the address carries it
      history.replaceState(history.state, '', u);
      location.reload();
    }, 450);
  }
  function pickWorld(w) {
    if (travelling || w === WORLD) return;
    savePick(w.id, keptLand);
    travel(w, keptLand);
  }
  function loadWorld() { // the Load world button of the tweak menu
    const w = WORLDS[pending.worldPick] || WORLD, land = pending.landSize;
    if (travelling) return true;
    keptLand = land;
    if (w === WORLD && (!BIG || land === K)) { savePick(w.id, land); return false; }
    savePick(w.id, land);
    travel(w, land);
    return true;
  }
  const worldCards = () => el('div', { class: 'sk-worlds', role: 'group', 'aria-label': 'World' }, WORLDS.map((w) =>
    el('button', { type: 'button', id: 'sk-world-' + w.id, class: 'sk-world', 'aria-pressed': String(w === WORLD), 'aria-label': `${w.name}. ${w.line}`, onclick: () => pickWorld(w) },
      el('span', { class: 'sk-wpic', html: ART[w.id] }), el('b', { text: w.name }), el('small', { text: w.line }))));

  /* ---------- weapon picker (look only: aim and flight never read it) ---------- */
  const armory = () => ctx.api?.armory;
  const weaponBtn = el('button', { type: 'button', id: 'sk-weapon', class: 'sk-weapon', hidden: true,
    onclick: () => armory()?.pick(true) });
  hud.append(weaponBtn);
  const pickTitle = el('b');
  const pickNote = el('small');
  const useBtn = el('button', { type: 'button', id: 'sk-use', class: 'sk-use', text: 'Use', onclick: () => closePicker() });
  const grid = el('div', { class: 'sk-weapons', role: 'group', 'aria-label': 'Weapon' });
  const looks = el('div', { class: 'sk-looks', role: 'group', 'aria-label': 'Look' });
  const drawer = el('div', { id: 'sk-pick', class: 'sk-drawer', role: 'dialog', 'aria-label': 'Weapons', tabindex: -1 },
    el('div', { class: 'sk-dhead' }, el('div', null, pickTitle, pickNote), useBtn), grid, looks);
  const picker = el('div', { class: 'sk-picker', hidden: true, onclick: (e) => { if (e.target === picker) closePicker(); } }, drawer);
  let pics = {}, picsBusy = false, picsAsked = false;
  const lastLook = [];
  async function loadPics() {
    if (picsBusy) return;
    picsAsked = picsBusy = true;
    try {
      const got = await (await import('./weapons.js')).thumbs(ctx);
      if (got && Object.keys(got).length) { pics = got; drawWeapon(); if (!picker.hidden) renderPicker(); }
    } catch (err) { console.warn('weapon pictures', err); } // names stand in
    picsBusy = false;
  }
  // picture of weapon w in look k, or the name while there is none
  const face = (w, k, name) => {
    const src = pics[w.id + k];
    return src ? el('img', { src, alt: '', draggable: 'false' }) : el('span', { text: name });
  };
  function drawWeapon() {
    const a = armory();
    if (!a) return;
    weaponBtn.replaceChildren(face(a.def, a.j, a.def.name));
    weaponBtn.setAttribute('aria-label', `Change weapon. Now: ${a.def.name}, ${a.look.name}`);
  }
  function choose(i, k) {
    const a = armory();
    if (a?.set(i, k)) renderPicker();
  }
  const cell = (i, k, pressed, label, kids) => el('button', { type: 'button', 'data-w': i, 'data-k': k,
    'aria-pressed': String(pressed), 'aria-label': label, onclick: () => choose(i, k) }, kids);
  function renderPicker() {
    const a = armory();
    if (!a) return;
    const held = drawer.contains(document.activeElement) ? document.activeElement : null;
    const hw = held?.dataset.w, hg = held?.parentNode;
    lastLook[a.i] = a.j;
    pickTitle.textContent = a.def.name;
    const note = String(a.def.note || '').replace(/\.$/, '');
    pickNote.textContent = `${note}. Trail: ${String(a.look.trailName || '').toLowerCase()}`;
    grid.replaceChildren(...a.list.map((w, i) => {
      const k = i === a.i ? a.j : w.looks[lastLook[i]] ? lastLook[i] : 0;
      return cell(i, k, i === a.i, w.name, face(w, k, w.name));
    }));
    looks.replaceChildren(...a.def.looks.map((l, k) => {
      const src = pics[a.def.id + k];
      return cell(a.i, k, k === a.j, `${a.def.name}, ${l.name}`,
        [src ? el('img', { src, alt: '', draggable: 'false' }) : null, el('span', { text: l.name })]);
    }));
    looks.classList.toggle('sk-one', a.def.looks.length === 1);
    if (hw != null) (hg === grid ? grid.querySelector(`[data-w="${hw}"]`) : looks.querySelector(`[data-k="${held.dataset.k}"]`))?.focus();
  }

  // Back closes the drawer: one history entry while it is open, taken away again when it closes any other way.
  let backPending = false;
  const pushBack = () => { if (!history.state?.skPick) history.pushState({ skPick: true }, ''); };
  function onPop() {
    if (backPending) { backPending = false; if (!picker.hidden) pushBack(); return; }
    if (!picker.hidden) closePicker();
  }
  addEventListener('popstate', onPop);
  function closePicker() { if (armory()?.picking) armory().pick(false); }
  function onPicking(open) {
    if (open === !picker.hidden) return;
    const hadFocus = picker.contains(document.activeElement);
    picker.hidden = !open;
    hud.classList.toggle('sk-picking', open);
    if (open) {
      pops.textContent = '';
      if (!Object.keys(pics).length) loadPics();
      renderPicker();
      drawer.scrollTop = 0;
      drawer.focus({ preventScroll: true });
      if (!backPending) pushBack();
    } else {
      if (history.state?.skPick && !backPending) { backPending = true; history.back(); }
      weaponBtn.hidden = ctx.state !== 'aim';
      if (hadFocus && hatching()) focusHatchWeapon();
      else if (hadFocus) (flying() ? document.getElementById('fh-weapon') : weaponBtn.hidden ? null : weaponBtn)?.focus({ preventScroll: true });
    }
  }

  // hatchhud.js may show its button again only on its next frame, so ask a second time
  function focusHatchWeapon() {
    const go = () => { const b = document.getElementById('hh-weapon'); b?.focus({ preventScroll: true }); return !!b && document.activeElement === b; };
    if (!go()) setTimeout(() => { if (hatching() && !screen && picker.hidden) go(); }, 120);
  }

  /* ---------- session record (for the report) ---------- */
  pops.before(picker);
  const session = { shots: 0, hits: 0, bestRing: 0, longestHit: 0, streak: 0 };
  const shots = [];
  const kinds = {}; // arrows that hit and ghosts made, per kind of dinosaur
  const tally = (kind) => (kinds[kind] ||= { hits: 0, ghosts: 0 });
  let shot = null;
  const buzz = (p) => { if (S.haptics) try { navigator.vibrate?.(p); } catch { /* not allowed yet */ } };
  const record = (o) => {
    if (!shot) return;
    Object.assign(shot, o);
    shot = null;
  };
  let lastTimer = 0;
  function clearLast() { clearTimeout(lastTimer); last.hidden = true; last.classList.remove('sk-gone', 'sk-bump', 'sk-bull'); }
  function setLast(text, bull) {
    lastText.textContent = text;
    streakText.textContent = session.streak > 1 ? 'Streak ' + session.streak : '';
    last.classList.toggle('sk-bull', !!bull);
    last.hidden = false; last.classList.remove('sk-gone');
    clearTimeout(lastTimer); lastTimer = setTimeout(() => { last.classList.add('sk-gone'); lastTimer = setTimeout(clearLast, 500); }, 3000); // shows, then gets out of the way
    last.classList.remove('sk-bump'); void last.offsetWidth; last.classList.add('sk-bump');
  }
  const on = (n, fn) => ctx.bus?.on(n, fn);
  const flying = () => ctx.mode === 'fly'; // fly mode sends the same events: the hunt session and HUD ignore them
  const hatching = () => ctx.mode === 'hatch'; // the same for hatch mode, which runs on the hunt engine
  const onHunt = (n, fn) => on(n, (e) => { if (!flying() && !hatching()) fn(e); });
  onHunt('release', (e) => {
    session.shots++;
    shot = { n: session.shots, station: ctx.station | 0, power: +(+e?.power || 0).toFixed(2), result: 'flying' };
    shots.push(shot);
    if (shots.length > 40) shots.shift();
    if (!S.hintDone) { S.hintDone = true; save.persist(); }
    hint.hidden = true;
    buzz(12);
  });
  onHunt('hit', (e) => {
    session.hits++;
    session.streak++;
    session.bestRing = Math.max(session.bestRing, e.score | 0);
    session.longestHit = Math.max(session.longestHit, Math.round(e.dist || 0));
    record({ result: 'hit', score: e.score, id: e.id, dist: Math.round(e.dist || 0) });
    setLast(e.bull ? 'Bullseye ' + e.score : 'Ring ' + e.score, e.bull);
    buzz(e.bull ? [20, 40, 45] : 28);
  });
  onHunt('miss', (e) => { session.streak = 0; record({ result: 'miss ' + (e?.surface || '') }); setLast('Miss'); });
  onHunt('beacon', (e) => { record({ result: 'beacon', to: e?.to }); buzz([15, 30, 15, 30, 60]); });
  onHunt('ghost', (e) => {
    const m = Math.round(e.dist || 0);
    session.hits++; session.streak++; session.longestHit = Math.max(session.longestHit, m);
    record({ result: 'ghost', who: e.who, dist: m });
    const k = tally(e.kind); k.hits++; k.ghosts++;
    setLast(labelOf(e.kind) + ' ' + m + ' m', e.left === 0);
    huntChip.classList.remove('sk-bump'); void huntChip.offsetWidth; huntChip.classList.add('sk-bump');
    buzz(e.left === 0 ? [20, 40, 45] : 28);
  });
  onHunt('dinohurt', (e) => {
    const m = Math.round(e.dist || 0);
    session.hits++; session.streak++; session.longestHit = Math.max(session.longestHit, m);
    record({ result: 'hurt', who: e.who, dist: m });
    tally(e.kind).hits++;
    setLast(`${labelOf(e.kind)} ${e.max - e.left}/${e.max}`);
    buzz(20);
  });
  onHunt('beaconopen', () => ui.pop('Beacon is open'));
  onHunt('cancel', () => { shot = null; });
  on('picking', (e) => onPicking(!!e?.on));
  on('weapon', () => { drawWeapon(); if (!picker.hidden) renderPicker(); });
  on('state', (e) => {
    const s = e?.s ?? e?.state ?? ctx.state;
    root.classList.toggle('sk-grab', s === 'grab'); // both HUDs fade out for the pterosaur
    if (s === 'menu' && !screen) show('menu');
    else if (s !== 'menu' && (screen === 'menu' || screen === 'how' || (s === 'fly' && screen === 'load' && booted))) hide();
  });

  /* ---------- screens ---------- */
  let screen = 'load';
  let from = 'hud'; // where Settings returns to: 'menu', 'hud' or 'fly'
  let booted = false; // the first load bar ends on the menu; later ones (fly mode) do not

  function setState(s) {
    if (ctx.state === s) return;
    ctx.state = s;
    emit('state', { s });
  }
  function mount(name, panel) {
    closePicker();
    root.classList.add('sk-screen');
    screen = name;
    loading.hidden = true;
    hud.hidden = true;
    pops.textContent = '';
    overlay.className = 'sk-overlay sk-ov-' + name;
    overlay.replaceChildren(panel);
    overlay.hidden = false;
  }
  function hide() {
    closePicker();
    root.classList.remove('sk-screen');
    screen = null;
    loading.hidden = true;
    overlay.hidden = true;
    overlay.replaceChildren();
    const fly = flying();
    hud.hidden = fly || hatching();
    hint.hidden = S.hintDone;
    if (fly) ctx.pause?.(false);
    if (ctx.state === 'menu') setState(fly ? 'fly' : 'aim');
    refreshBadges();
    frame();
  }
  function show(name) {
    if (audioSeen !== ctx.api?.audio) applyAudio();
    if (name !== 'load') booted = true;
    if ((name === 'menu' || name === 'how') && flying()) { ctx.pause?.(false); ctx.api?.fly?.leave?.(); }
    if (name === 'menu' || name === 'how') leaveHatch();
    if (name === 'menu') { mount('menu', menuPanel()); setState('menu'); ctx.api?.cam?.set?.('menu'); }
    else if (name === 'how') { mount('how', howPanel()); setState('menu'); }
    else if (name === 'settings') {
      if (screen !== 'settings') from = screen === 'menu' || screen === 'how' ? 'menu' : flying() ? 'fly' : hatching() ? 'hatch' : 'hud';
      renderSettings();
      if (from === 'fly') ctx.pause?.(true);
    } else if (name === 'load') { screen = 'load'; root.classList.add('sk-screen'); loading.hidden = false; hud.hidden = true; overlay.hidden = true; }
    else hide();
    emit('ui', { name });
  }
  function play() {
    booted = true;
    applyAudio();
    ctx.api?.audio?.resume?.();
    applyDay();
    hide();
    if (ctx.api?.play?.start) ctx.api.play.start(ctx.station);
    else ctx.api?.cam?.set?.('aim');
    emit('ui', { name: 'play' });
  }
  // Fly and Hatch are fetched on their first tap: load bar, then the mode.
  function startMode(name, start, label, failText) {
    if (!start) return;
    applyAudio();
    ctx.api?.audio?.resume?.();
    if (!ctx.api?.[name]) { barFill.style.transform = 'scaleX(0.04)'; loadLabel.textContent = label; show('load'); }
    const fail = (e) => { console.error(`[skyward] ${name} mode failed`, e); show('menu'); ui.pop(failText); };
    try { Promise.resolve(start()).then(() => { if (screen) hide(); emit('ui', { name }); }, fail); } catch (e) { fail(e); }
  }
  const fly = () => startMode('fly', ctx.startFly, 'Calling your cloud', 'Could not start flying');
  const hatch = () => startMode('hatch', ctx.startHatch, 'Warming the eggs', 'Could not start hatching');
  // leave() goes back through the menu state, which lands here again: once is enough
  let leaving = false;
  function leaveHatch() {
    if (leaving || !hatching()) return;
    leaving = true;
    try { ctx.api?.hatch?.leave?.(); } finally { leaving = false; }
  }
  function leaveFlight() {
    ctx.pause?.(false);
    ctx.api?.fly?.leave?.();
    show('menu');
  }
  const buildStamp = () => el('span', { 'data-pgs-build': '', class: 'sk-build', text: window.PGS_BUILD ? 'build ' + window.PGS_BUILD : '' });

  const modeRow = (cls = '') => el('div', { class: 'sk-trio ' + cls },
    btn('Hunt', 'sk-play', play, 'sk-primary'), btn('Fly', 'sk-fly', fly, 'sk-primary'), btn('Hatch', 'sk-hatch', hatch, 'sk-primary'));

  function menuPanel() {
    return el('div', { class: 'sk-menu' },
      el('header', null, el('h1', { class: 'sk-title', text: 'Skyward' }), el('p', { class: 'sk-sub', text: 'A bow above the clouds' })),
      el('nav', null,
        worldCards(),
        el('p', { class: 'sk-flynote', text: 'Hunt and Hatch use this world. Fly has its own islands.' }),
        modeRow(),
        el('div', { class: 'sk-pair' }, btn('How to play', 'sk-howbtn', () => show('how')), btn('Settings', 'sk-setbtn', () => show('settings'))),
        buildStamp()));
  }
  function howPanel() {
    const big = Math.round(tw('bigHits') || 1);
    const taps = Math.round(tw('hatchTaps') || 3);
    return el('div', { class: 'sk-card sk-how' },
      el('h2', { text: 'How to play' }),
      el('div', { html: DRAWING }),
      el('ol', null,
        el('li', { text: 'Drag down, then let go to let fly.' + (big > 1 ? ` The two biggest need ${big} hits.` : '') }),
        el('li', { text: 'Swipe left or right to look around.' }),
        el('li', { text: 'Hit a dinosaur and it turns into a ghost. The pointer shows the next one. Big ones fight when they meet.' }),
        el('li', { text: 'After 3 ghosts the beacon rises. Hit it to fly to ' + (BIG ? 'the next spot.' : 'the other island.') })),
      // one block for both, so the wide two column layout in ui.css keeps one place for the extra modes
      el('section', { style: 'display: flex; flex-direction: column; gap: inherit' },
        el('h3', { text: 'Fly' }),
        el('ul', null,
          el('li', { text: 'Ride the cloud. Drag sideways to steer.' }),
          el('li', { text: 'Tap a dinosaur to slow time.' }),
          el('li', { text: 'Drag to draw, then let go when the ring is tight.' })),
        el('h3', { text: 'Hatch' }),
        el('ul', null,
          el('li', { text: taps > 1 ? `Tap the egg ${taps} times to crack it open.` : 'Tap the egg to crack it open.' }),
          el('li', { text: 'Shoot: where it lands, that dinosaur is born. Shoot the sky for a flyer.' }),
          el('li', { text: 'Want another kind? Tap New egg.' }))),
      modeRow('sk-go'),
      btn('Back', 'sk-back', () => show('menu')));
  }

  /* ---------- settings ---------- */
  let tweaksOpen = false;
  let dayInput = null, dayValue = null;

  function toggle(label, id, value, fn) {
    const b = el('button', { type: 'button', id, class: 'sk-switch', role: 'switch', 'aria-checked': String(!!value) }, el('span', { text: label }), el('i'));
    b.addEventListener('click', () => {
      const v = b.getAttribute('aria-checked') !== 'true';
      b.setAttribute('aria-checked', String(v));
      fn(v);
    });
    return b;
  }
  function slider(id, label, min, max, step, value, fn) {
    return el('input', { type: 'range', id, min, max, step, value, 'aria-label': label, oninput: (e) => fn(+e.target.value) });
  }

  const moveNote = () => { const r = running(); return pending.worldPick !== r.worldPick || pending.landSize !== r.landSize ? '. Press Load world to change the world.' : ''; };

  function renderSettings(note, keepName) {
    const old = overlay.querySelector('.sk-settings');
    const scroll = screen === 'settings' && old ? old.scrollTop : 0;

    const msg = el('p', { class: 'sk-note', id: 'sk-msg', role: 'status', text: note || '' });
    const out = el('textarea', { class: 'sk-field', id: 'sk-out', readonly: true, rows: 4, 'aria-label': 'Copy text', hidden: true });
    const copy = (text) => {
      out.value = text;
      const fallback = () => {
        out.hidden = false;
        out.focus(); out.select();
        let ok = false;
        try { ok = document.execCommand('copy'); } catch { /* copy by hand */ }
        msg.textContent = ok ? 'Copied.' : 'Select the text below and copy it.';
        out.scrollIntoView({ block: 'nearest' });
      };
      try { navigator.clipboard.writeText(text).then(() => { msg.textContent = 'Copied.'; }, fallback); } catch { fallback(); }
    };

    const quality = el('div', { class: 'sk-seg', role: 'radiogroup', 'aria-label': 'Quality' }, save.QUALITIES.map((q) =>
      el('button', { type: 'button', role: 'radio', id: 'q-' + q, 'aria-checked': String(S.quality === q), text: q[0].toUpperCase() + q.slice(1),
        onclick: () => { save.set('quality', q); applyQuality(); renderSettings(); } })));

    const day = S.dayAuto ? ctx.day ?? S.day : S.day;
    dayValue = el('b', { text: dayName(day) });
    let autoSwitch = null;
    dayInput = slider('sk-day', 'Time of day', 0, 1, 0.01, day, (v) => {
      S.day = v; S.dayAuto = false; save.persist();
      autoSwitch.setAttribute('aria-checked', 'false');
      ctx.dayAuto = false;
      ctx.setDay?.(v);
      dayValue.textContent = dayName(v);
    });
    autoSwitch = toggle('Time moves on its own', 'sk-dayauto', S.dayAuto, (v) => {
      S.dayAuto = v; S.day = +dayInput.value; save.persist(); applyDay();
    });

    const waits = (d) => { // world and land size: chosen here, used by Load world
      const world = d.key === 'worldPick';
      const val = el('b');
      const input = slider('tw-' + d.key, d.label, d.min, d.max, world ? 1 : 0.05, pending[d.key], (v) => { pending[d.key] = v; label(); });
      const label = () => {
        const v = pending[d.key], words = world ? WORLDS[v].name : String(v);
        val.textContent = words;
        input.setAttribute('aria-valuetext', words);
        val.classList.toggle('sk-mod', v !== running()[d.key]);
      };
      label();
      const reset = btn('Reset', 'rs-' + d.key, () => { pending[d.key] = world ? running().worldPick : d.def; input.value = pending[d.key]; label(); }, 'sk-small');
      reset.setAttribute('aria-label', 'Reset ' + d.label);
      return el('div', { class: 'sk-row' }, el('label', { for: 'tw-' + d.key }, el('span', { text: d.label }), val), el('div', null, input, reset));
    };
    const row = (d) => {
      if (d.key === 'worldPick' || d.key === 'landSize') return waits(d);
      if (d.min === 0 && d.max === 1 && d.step === 1) { // on/off values read better as a switch
        const sw = toggle(d.label, 'tw-' + d.key, !!tw(d.key), (v) => { config.set?.(d.key, +v); keepTweaks(); refreshBadges(); });
        const back = btn('Reset', 'rs-' + d.key, () => { config.set?.(d.key, d.def); keepTweaks(); sw.setAttribute('aria-checked', String(!!d.def)); refreshBadges(); }, 'sk-small');
        back.setAttribute('aria-label', 'Reset ' + d.label);
        return el('div', { class: 'sk-row sk-flag' }, sw, back);
      }
      const val = el('b');
      const input = slider('tw-' + d.key, d.label, d.min, d.max, d.step, tw(d.key), (v) => { config.set?.(d.key, v); keepTweaks(); label(); });
      const label = () => {
        val.textContent = String(+(+tw(d.key)).toFixed(3));
        val.classList.toggle('sk-mod', d.key in changed());
      };
      label();
      const reset = btn('Reset', 'rs-' + d.key, () => { config.set?.(d.key, d.def); keepTweaks(); input.value = tw(d.key); label(); refreshBadges(); }, 'sk-small');
      reset.setAttribute('aria-label', 'Reset ' + d.label);
      return el('div', { class: 'sk-row' }, el('label', { for: 'tw-' + d.key }, el('span', { text: d.label }), val), el('div', null, input, reset));
    };
    const groups = new Map();
    for (const d of TWEAKS) {
      if (!groups.has(d.group)) groups.set(d.group, []);
      groups.get(d.group).push(d);
    }

    const name = el('input', { type: 'text', id: 'sk-pname', class: 'sk-field', maxlength: 24, placeholder: 'Preset name', 'aria-label': 'Preset name' });
    name.value = keepName || '';
    const paste = el('textarea', { id: 'sk-paste', class: 'sk-field', rows: 2, placeholder: 'Paste preset code', 'aria-label': 'Paste preset code' });
    const presets = Object.keys(S.presets).map((n) => el('div', { class: 'sk-preset' },
      el('span', { text: n }),
      btn('Load', null, () => { applyValues(S.presets[n] || {}); renderSettings('Loaded ' + n + moveNote()); }, 'sk-small'),
      btn('Delete', null, () => { delete S.presets[n]; save.persist(); renderSettings('Deleted ' + n); }, 'sk-small')));

    const tweaks = el('details', { class: 'sk-tweaks', ontoggle: (e) => { tweaksOpen = e.target.open; } },
      el('summary', { id: 'sk-tweaksbtn', text: 'Tweak menu' }),
      [...groups].map(([g, list]) => [el('h4', { text: String(g || 'Game') }), list.map(row), g === 'World' && [
        el('p', { class: 'sk-note', text: 'World and land size change when you press Load world. The page loads again.' }),
        btn('Load world', 'sk-loadworld', () => { if (!loadWorld()) renderSettings('That world is already loaded.'); })]]),
      btn('Reset all', 'sk-resetall', () => {
        config.reset?.(); pending = running(); pinWorld(); pending.landSize = 1; keepTweaks();
        if (!BIG) savePick(WORLD.id, keptLand = 1); // no big land runs: forget a saved size at once
        renderSettings(BIG && K !== 1 ? 'All tweaks reset. Press Load world to set the land size back.' : 'All tweaks reset');
      }),
      el('h4', { text: 'Presets' }),
      name,
      btn('Save preset', 'sk-psave', () => {
        const n = name.value.trim();
        if (!n || n === '__proto__') { renderSettings('Type a preset name first'); return; }
        S.presets[n] = presetValues();
        save.persist();
        renderSettings('Saved ' + n, n);
      }),
      presets,
      btn('Copy preset code', 'sk-pcopy', () => copy(JSON.stringify(presetValues()))),
      paste,
      btn('Apply code', 'sk-papply', () => {
        let obj = null;
        try { obj = JSON.parse(paste.value); } catch { /* not a code */ }
        if (!obj || typeof obj !== 'object' || Array.isArray(obj)) { msg.textContent = 'That is not a preset code.'; msg.scrollIntoView({ block: 'nearest' }); return; }
        const count = applyValues(obj);
        renderSettings('Applied ' + count + (count === 1 ? ' value' : ' values') + moveNote());
      }));
    tweaks.open = tweaksOpen;

    const close = () => (from === 'menu' ? show('menu') : hide());
    const quit = from === 'fly' ? btn('Leave flight', 'sk-leave', leaveFlight) : from === 'hud' ? btn('Main menu', 'sk-quit', () => show('menu'))
      : from === 'hatch' ? [btn('Clear world', 'sk-clear', () => { ctx.api?.hatch?.clear?.(); hide(); }), btn('Leave Hatch', 'sk-leave', () => show('menu'))] : null;
    const panel = el('div', { class: 'sk-card sk-settings' },
      el('div', { class: 'sk-head' }, el('h2', { text: 'Settings' }), btn('Done', 'sk-close', close, 'sk-primary sk-small')),
      msg,
      el('h3', { text: 'Quality' }), quality,
      el('p', { class: 'sk-note', text: 'Auto keeps it smooth first, then pretty.' }),
      el('h3', null, el('span', { text: 'Time of day' }), dayValue), dayInput, autoSwitch,
      el('h3', { text: 'Sound and feel' }),
      toggle('Sound', 'sk-sound', S.sound, (v) => { save.set('sound', v); applyAudio(); }),
      el('div', { class: 'sk-vol' }, el('span', { text: 'Volume' }), slider('sk-volume', 'Volume', 0, 1, 0.05, S.volume, (v) => { save.set('volume', v); applyAudio(); })),
      toggle('Less motion', 'sk-reduced', ctx.reduced, (v) => { save.set('reduced', v); applyReduced(); }),
      toggle('Vibration', 'sk-haptics', S.haptics, (v) => { save.set('haptics', v); buzz(20); }),
      tweaks,
      btn('Copy report', 'sk-report', () => copy(report())),
      out,
      quit,
      buildStamp());
    mount('settings', panel);
    panel.scrollTop = scroll;
  }

  function report() {
    const st = ctx.stats || {};
    const p = ctx.api?.play;
    const played = typeof p?.stats === 'function' ? p.stats() : p?.stats;
    return JSON.stringify({
      world: WORLD.name, landSize: K, spot: ctx.station | 0,
      game: 'bow-skyward', mode: ctx.mode || 'hunt', fly: ctx.api?.fly?.report?.(), hatch: ctx.api?.hatch?.report?.(), build: window.PGS_BUILD || null, seed: ctx.seed ?? null,
      weapon: armory() ? `${armory().def.id}/${armory().look.name}` : 'bow',
      stats: { fps: st.fps, p95: st.p95, tier: st.tier ?? ctx.tier, pr: st.pr, gpu: st.gpu, calls: st.calls, tris: st.tris, load: st.load, screen: [innerWidth, innerHeight], dpr: devicePixelRatio },
      settings: { quality: S.quality, day: ctx.day, dayAuto: S.dayAuto, sound: S.sound, reduced: ctx.reduced },
      session: { ...session, ...(played || {}) }, fight: ctx.api?.fight?.report?.(), shots, tweaksChanged: changed(),
      mix: { play: ctx.mixPlay | 0, visits: ctx.api?.dinos?.mixes || [] }, kinds,
    });
  }

  /* ---------- live HUD ---------- */
  const text = (n, v) => { if (n._v !== v) { n._v = v; n.textContent = v; } };
  const screenPos = { x: 0, y: 0, vx: 0, vy: 0, front: false };
  function project(px, py, pz) { // world -> CSS px, without allocating
    const cam = ctx.camera;
    if (!cam) return false;
    const v = cam.matrixWorldInverse.elements, p = cam.projectionMatrix.elements;
    const x = v[0] * px + v[4] * py + v[8] * pz + v[12];
    const y = v[1] * px + v[5] * py + v[9] * pz + v[13];
    const z = v[2] * px + v[6] * py + v[10] * pz + v[14];
    const w = p[3] * x + p[7] * y + p[11] * z + p[15];
    screenPos.vx = x; screenPos.vy = y; screenPos.front = w > 0;
    if (w !== 0) {
      screenPos.x = ((p[0] * x + p[4] * y + p[8] * z + p[12]) / w * 0.5 + 0.5) * innerWidth;
      screenPos.y = (0.5 - (p[1] * x + p[5] * y + p[9] * z + p[13]) / w * 0.5) * innerHeight;
    }
    return true;
  }
  function refreshBadges() { dev.hidden = Object.keys(changed()).length === 0; }

  let beaconHalf = 0;
  function frameBeacon() {
    const here = ISLANDS[ctx.station | 0].station, g = ctx.api?.hunt?.goal?.(); // next dinosaur, or the beacon once enough are ghosts
    if (!g?.pos) { beacon.hidden = true; return; }
    const bx = g.pos.x, by = g.pos.y + (g.kind === 'dino' ? g.r : 0), bz = g.pos.z;
    if (ctx.state !== 'aim' || !project(bx, by, bz)) { beacon.hidden = true; return; }
    beacon.hidden = false;
    const W = innerWidth, H = innerHeight;
    const inside = screenPos.front && screenPos.x > 28 && screenPos.x < W - 28 && screenPos.y > 84 && screenPos.y < H - 40;
    let x = screenPos.x, y = screenPos.y - (g.kind === 'dino' ? 24 : 40), a = Math.PI; // on screen: a small marker above the goal, pointing down
    if (!inside) {
      let dx = screenPos.vx, dy = -screenPos.vy;
      if (Math.abs(dx) < 1e-3 && Math.abs(dy) < 1e-3) dy = 1;
      const rx = W / 2 - 52, ry = H / 2 - 116, k = 1 / Math.max(Math.abs(dx) / rx, Math.abs(dy) / Math.max(60, ry));
      x = W / 2 + dx * k; y = H / 2 + dy * k; a = Math.atan2(dx, -dy);
    }
    beacon.classList.toggle('sk-on', inside);
    const m = Math.round(Math.hypot(g.pos.x - here.x, g.pos.y - here.y - 1.5, bz - here.z)) + ' m';
    // a big one says how many arrows it still needs; the others how far and how many ghosts are still wanted
    const label = g.kind !== 'dino' ? 'Beacon ' + m : g.max > 1 ? `${labelOf(g.prey)} ${g.hp} more hit${g.hp > 1 ? 's' : ''}` : `Dino ${m} \u00b7 ${g.left} left`;
    if (beaconText._v !== label) { text(beaconText, label); beaconHalf = beaconText.offsetWidth / 2; } // measured only when the words change
    const edge = Math.max(64, beaconHalf + 8); // long names stay on the glass
    x = Math.min(W - edge, Math.max(edge, x)); y = Math.min(H - 56, Math.max(108, y));
    if (!weaponBtn.hidden && y < 170) x = Math.min(x, W - Math.max(136, beaconHalf + 76)); // keep clear of the weapon button
    beacon.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`;
    beaconArrow.style.transform = `rotate(${a.toFixed(2)}rad)`;
  }

  function frame() {
    if (audioSeen !== ctx.api?.audio) applyAudio();
    if (!picsAsked && screen !== 'load' && ctx.renderer && armory()) { drawWeapon(); loadPics(); }
    if (!picker.hidden && ctx.state !== (flying() ? 'fly' : 'aim')) closePicker();
    if (screen === 'settings' && S.dayAuto && dayInput && ctx.day != null && document.activeElement !== dayInput) {
      dayInput.value = ctx.day; text(dayValue, dayName(ctx.day));
    }
    if (screen === 'load' && booted && ctx.state === 'fly') hide();
    if (screen) return;
    if (flying() || hatching()) { hud.hidden = true; return; } // flyhud.js draws the flight, hatchhud.js the eggs
    hud.hidden = false;
    if (ctx.state === 'grab') return; // left as it was, so it fades as one piece
    const H = ctx.api?.hunt; if (H) { text(huntText, Math.min(H.hits, H.need) + '/' + H.need); huntChip.classList.toggle('sk-bull', H.open); }
    const want = !!tw('showFps');
    fps.hidden = !want;
    if (want) text(fps, Math.round(ctx.stats?.fps || 0) + ' fps');
    hint.hidden = S.hintDone || ctx.state !== 'aim' || !!ctx.api?.play?.drawing;
    weaponBtn.hidden = !armory() || ctx.state !== 'aim' || !picker.hidden;
    if (!weaponBtn.hidden && !weaponBtn.firstChild) drawWeapon();
    frameBeacon();
  }
  const loop = () => { frame(); raf = requestAnimationFrame(loop); };
  let raf = requestAnimationFrame(loop);
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !picker.hidden) closePicker();
    else if (e.key === 'Escape' && screen === 'settings') (from === 'menu' ? show('menu') : hide());
  });
  motionQuery?.addEventListener?.('change', applyReduced);

  let fadeTimer = 0;
  const ui = {
    update() {}, setTier() {},
    dispose() { cancelAnimationFrame(raf); removeEventListener('popstate', onPop); root.textContent = ''; },
    progress(p, label) {
      barFill.style.transform = `scaleX(${Math.min(1, Math.max(0, p || 0))})`;
      if (label) loadLabel.textContent = String(label);
      if (booted) { if (p < 1 && screen !== 'load') show('load'); return; } // the caller hides it when the flight is ready
      if (p >= 1 && screen === 'load') { booted = true; show('menu'); }
    },
    /** The load bar again, for things fetched later (fly mode). */
    loading(on, label) {
      if (on) { if (screen !== 'load') { barFill.style.transform = 'scaleX(0.04)'; show('load'); } if (label) loadLabel.textContent = String(label); }
      else if (screen === 'load' && booted) hide();
    },
    pop(str, worldPos) {
      if (screen || hatching()) return;
      let x = innerWidth / 2, y = innerHeight * 0.24;
      if (worldPos && project(worldPos.x, worldPos.y, worldPos.z) && screenPos.front) { x = screenPos.x; y = screenPos.y; }
      const n = el('span', { class: 'sk-pop', text: String(str) });
      n.style.left = Math.min(innerWidth - 70, Math.max(70, x)) + 'px';
      n.style.top = Math.min(innerHeight - 60, Math.max(100, y)) + 'px';
      pops.append(n);
      setTimeout(() => n.remove(), 1500);
      while (pops.childElementCount > 6) pops.firstChild.remove();
    },
    fade(onOff, sec = 0.4) {
      if (travelling) return; // the veil of the world change stays
      clearTimeout(fadeTimer);
      veil.style.transitionDuration = sec + 's';
      veil.classList.toggle('sk-dark', !!onOff);
      if (onOff) fadeTimer = setTimeout(() => veil.classList.remove('sk-dark'), (sec + 4) * 1000); // never stay dark for good
    },
    show, hide, report,
    weaponFace() { const a = armory(); return a ? face(a.def, a.j, a.def.name) : null; }, // picture (or name) for the fly HUD's weapon button
    reset() { closePicker(); clearLast(); pops.textContent = ''; }, // a fresh scene starts with a clean HUD
    get screen() { return screen; },
    error(msg) {
      mount('error', el('div', { class: 'sk-card sk-error', role: 'alert' },
        el('h2', { text: 'Something went wrong' }),
        el('p', { text: String(msg || 'The game stopped.') }),
        btn('Reload', 'sk-reload', () => location.reload(), 'sk-primary')));
    },
  };
  return ui;
}

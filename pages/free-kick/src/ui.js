// Floodlight Free Kick: screen router over the live stadium. Owner: ui.
import * as kit from './ui-kit.js';
import { coreScreens } from './ui-core.js';
import { careerScreens } from './ui-career.js';
import { lifeScreens } from './ui-life.js';
import { rankScreens, rankBadge } from './ui-rank.js';
import { rankupScreens } from './ui-rankup.js';
import { treeScreens } from './ui-trees.js';
import { drillScreens } from './ui-drills.js';
import { createHud } from './hud.js';

const { el, svgIcon, fmtMoney, btn } = kit;
// screens that never show the career strip
const NO_STRIP = new Set(['load', 'title', 'settings', 'howto', 'pause', 'unlocks', 'tweaks', 'quality', 'qualityNote', 'careerEnd', 'rankUp', 'signature', 'classPick']);

export function createUI({ root, onAct = () => {}, onUi = () => {}, T, save }) {
  const screens = { ...coreScreens, ...careerScreens, ...lifeScreens, ...rankScreens, ...rankupScreens, ...treeScreens, ...drillScreens };
  let cur = null;      // { name, el, vm }
  let lastProgress = null;
  let over = null;     // { name, el, last }
  let stripEl = null, stripVM = null;
  const toasts = el('div', { class: 'toasts', attrs: { role: 'status', 'aria-live': 'polite' } });

  const settings = () => (save && save.get('settings', {})) || {};
  const reduced = () => !!settings().reducedMotion || (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);
  function applyPrefs(s = settings()) {
    root.classList.toggle('reduced', !!s.reducedMotion);
    document.documentElement.classList.toggle('reduced', !!s.reducedMotion);
    root.classList.toggle('left', s.hand === 'left');
  }

  function command(cmd, payload) {
    if (over && (cmd === 'back' || cmd === 'close')) { userClose(); return; }
    if (cmd === 'setSetting' && payload) {
      if (payload.key === 'reducedMotion') { root.classList.toggle('reduced', !!payload.value); document.documentElement.classList.toggle('reduced', !!payload.value); }
      if (payload.key === 'hand') root.classList.toggle('left', payload.value === 'left');
    }
    onUi(cmd, payload);
  }

  const hud = createHud(root, { onUi: command, T });

  function build(name, vm, extra) {
    const make = screens[name];
    const ctx = { act: (n, p) => onAct(n, p), ui: command, kit, extra, T, save };
    let node;
    try {
      node = make ? make(vm || {}, ctx) : null;
    } catch (err) {
      console.error('screen ' + name, err);
    }
    if (!node) {
      node = el('div', { class: 'screen' }, el('div', { class: 'head' }, el('h2', { text: 'This screen did not load' })),
        el('div', { class: 'scroll' }), el('div', { class: 'foot' }, btn({ label: 'Back', icon: 'back', onClick: () => command('back') })));
    }
    node.classList.add('screen', 's-' + name);
    if (coreScreens[name]) node.classList.add('core');
    node.dataset.screen = name;
    return node;
  }

  const focusables = (n) => [...n.querySelectorAll('button:not(:disabled)')];
  function focusAt(n, i) {
    const list = focusables(n);
    const t = list[Math.max(0, Math.min(i, list.length - 1))];
    if (t) t.focus({ preventScroll: true, focusVisible: false });
  }

  function retire(node, instant) {
    if (instant || reduced()) { node.remove(); return; }
    node.classList.remove('enter');
    node.classList.add('leaving');
    node.setAttribute('inert', '');
    node.removeAttribute('data-screen');
    setTimeout(() => node.remove(), 150);
  }

  function show(name, vm, extra) {
    root.querySelector(':scope > #s-load')?.remove(); // static load screen from index.html
    closeOverlay();
    const old = cur;
    if (!name || name === 'hud' || name === 'none') { // clear to the 3D view + HUD
      if (old) retire(old.el);
      cur = null;
      drawStrip();
      return null;
    }
    const same = old && old.name === name;
    const scroll = same ? old.el.querySelector('.scroll')?.scrollTop : 0;
    const focusI = same ? focusables(old.el).indexOf(document.activeElement) : -1;
    const node = build(name, vm, extra);
    cur = { name, el: node, vm };
    if (old) retire(old.el, same);
    if (!same && !reduced()) node.classList.add('enter');
    root.insertBefore(node, toasts.parentNode === root ? toasts : null);
    drawStrip();
    if (lastProgress && lastProgress.p < 1) progress(lastProgress.p, lastProgress.label);
    const sc = node.querySelector('.scroll');
    if (sc && scroll) sc.scrollTop = scroll;
    focusAt(node, Math.max(0, focusI));
    return node;
  }

  function openOverlay(name, vm) {
    const last = over ? over.last : document.activeElement;
    const same = !!over && over.name === name; // a rebuild (a node was bought): keep the place
    const scroll = same ? over.el.querySelector('.scroll')?.scrollTop || 0 : 0;
    const focusI = same ? focusables(over.el).indexOf(document.activeElement) : 0;
    if (over) { over.el.remove(); over = null; }
    const node = build(name, vm);
    const wrap = el('div', { class: 'overlay', attrs: { role: 'dialog', 'aria-modal': 'true', 'aria-label': name } }, node);
    root.insertBefore(wrap, toasts.parentNode === root ? toasts : null);
    over = { name, el: wrap, last };
    root.classList.add('has-overlay');
    if (cur) cur.el.setAttribute('inert', '');
    const sc = node.querySelector('.scroll');
    if (sc && scroll) sc.scrollTop = scroll;
    focusAt(node, Math.max(0, focusI));
    return node;
  }

  /** Closed by the player: main hears it, so the screen below can show new numbers. */
  function userClose() {
    const name = over.name;
    closeOverlay();
    onUi('overlayClosed', { name });
  }

  function closeOverlay() {
    if (!over) return;
    const { el: wrap, last } = over;
    over = null;
    root.classList.remove('has-overlay');
    wrap.remove();
    if (cur) cur.el.removeAttribute('inert');
    if (last && last.isConnected) last.focus({ preventScroll: true, focusVisible: false });
  }

  function drawStrip() {
    const on = !!(stripVM && cur && !NO_STRIP.has(cur.name));
    root.classList.toggle('has-strip', on);
    if (!on) { stripEl?.remove(); stripEl = null; return; }
    const s = stripVM;
    const club = (typeof s.club === 'string' ? s.club : s.club?.name) || 'Free agent';
    const colors = s.colors || s.club?.colors || [];
    const line = [el('em', { text: fmtMoney(s.money) }), el('span', { text: `Form ${s.form ?? 0}/${s.formMax ?? 0}` })];
    const words = el('div', { class: 'strip-words' }, el('b', { text: club }), el('span', { class: 'strip-line' }, line));
    const style = colors[0] ? { '--c1': colors[0] } : null;
    // With a rank the club block is a button to the rank card.
    const block = s.rank
      ? el('button', { class: 'strip-club strip-rank', style, attrs: { type: 'button', 'aria-label': 'Rank card' }, on: { click: () => command('openRank') } },
        el('span', { class: 'strip-badge', attrs: { 'aria-hidden': 'true' } }, rankBadge(s.rank.n, 30)), words)
      : el('div', { class: 'strip-club', style }, words);
    const next = el('div', { class: 'strip', attrs: { role: 'group', 'aria-label': 'Career status' } },
      el('div', { class: 'strip-in' },
        block,
        el('button', { class: 'btn btn--icon', attrs: { type: 'button', 'aria-label': s.points > 0 ? `Profile, ${s.points} skill ${s.points === 1 ? 'point' : 'points'} to spend` : 'Profile' }, on: { click: () => command('openProfile') } },
          svgIcon('body', 26), s.points > 0 ? el('span', { class: 'dot', text: String(s.points), attrs: { 'aria-hidden': 'true' } }) : null),
        el('button', { class: 'btn btn--icon', attrs: { type: 'button', 'aria-label': 'Luck deck' }, on: { click: () => command('openDeck') } }, svgIcon('deck', 26)),
        el('button', { class: 'btn btn--icon', attrs: { type: 'button', 'aria-label': 'Settings' }, on: { click: () => command('openSettings') } }, svgIcon('gear', 26))));
    if (stripEl) stripEl.replaceWith(next); else root.append(next);
    stripEl = next;
  }

  function setStrip(vm) { stripVM = vm || null; drawStrip(); }

  function toast(text, kind) {
    const t = el('div', { class: ['toast', kind], text });
    toasts.append(t);
    while (toasts.children.length > 3) toasts.firstChild.remove();
    setTimeout(() => t.remove(), 2600);
  }

  function progress(p, label) {
    const f = Math.max(0, Math.min(1, +p || 0));
    root.querySelectorAll('[data-load-bar]').forEach((b) => {
      b.firstElementChild.style.width = (f * 100).toFixed(0) + '%';
      b.setAttribute('aria-valuenow', (f * 100).toFixed(0));
    });
    if (label) root.querySelectorAll('[data-load-label]').forEach((n) => { n.textContent = label; });
    root.querySelectorAll('.title-load').forEach((n) => { n.hidden = f >= 1; });
    lastProgress = { p: f, label };
  }

  root.append(toasts);
  applyPrefs();
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (over) userClose();
    else if (cur && ['settings', 'howto', 'unlocks', 'pause'].includes(cur.name)) command('back');
  });

  return {
    show, hud, toast, setStrip, openOverlay, closeOverlay, progress, applyPrefs,
    get current() { return cur ? cur.name : null; },
    get overlay() { return over ? over.name : null; },
    get loadState() { return lastProgress; },
  };
}

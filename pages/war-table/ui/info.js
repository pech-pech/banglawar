// Long press on a card shows an enlarged popup of it. Styles are in css/card.css.
import { h, tagChips, linkIcon } from './common.js';
import { figure } from './figures.js';

const HOLD_MS = 450;
const SLOP = 10;
let pop = null;

// Calls fn after a still press, and swallows the click that the same press would fire.
export function longPress(el, fn) {
  let timer = 0;
  let held = false;
  let x = 0;
  let y = 0;
  const cancel = () => { clearTimeout(timer); timer = 0; };
  el.classList.add('holdable');
  el.addEventListener('pointerdown', (e) => {
    cancel();
    held = false;
    if (!e.isPrimary || e.button !== 0) return;
    x = e.clientX; y = e.clientY;
    timer = setTimeout(() => { if (!el.isConnected) return; held = true; fn(); }, HOLD_MS);
  });
  el.addEventListener('pointermove', (e) => {
    if (timer && Math.hypot(e.clientX - x, e.clientY - y) > SLOP) cancel();
  });
  for (const type of ['pointerup', 'pointercancel', 'pointerleave']) el.addEventListener(type, cancel);
  el.addEventListener('contextmenu', (e) => e.preventDefault());
  el.addEventListener('click', (e) => {
    if (!held || e.detail === 0) return; // keyboard clicks still work
    held = false;
    e.preventDefault();
    e.stopImmediatePropagation();
  }, true);
}

function role(card) {
  if (card.kind === 'TROOP') return 'Troop line: the newest pick stands in front.';
  if (card.kind === 'RELIC') return 'Fires once at the start of battle.';
  // Himeji's rule overrides the usual tower pace.
  const pace = /every beat/.test(card.text) ? 'every beat' : 'every 2nd beat';
  return `Stands behind your troops and fires ${pace}.`;
}

const stat = (label, n) => h('div', { class: 'info-stat' }, h('b', {}, String(n)), h('span', {}, label));
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

export function closeInfo() {
  if (!pop) return;
  pop.remove();
  pop = null;
}

export function showInfo(card) {
  closeInfo();
  // Only a press that starts on the popup closes it, so releasing the long press does not.
  let pressed = false;
  const shut = h('button', { type: 'button', class: 'info-close', 'aria-label': 'Close', onclick: closeInfo }, '✕');
  pop = h('div', {
    id: 'card-info', role: 'dialog', 'aria-modal': 'true', 'aria-label': card.name,
    onpointerdown: () => { pressed = true; },
    onclick: (e) => { if (pressed || e.detail === 0) closeInfo(); },
    oncontextmenu: (e) => e.preventDefault(),
  },
  h('div', { class: 'info-panel' },
    shut,
    h('div', { class: 'info-fig', html: figure(card.id) }),
    h('div', { class: 'info-kind' }, card.kind),
    h('h2', { class: 'info-name' }, card.name),
    tagChips(card.tags),
    h('div', { class: 'info-stats' }, card.kind === 'RELIC'
      ? stat('POWER', card.power)
      : [stat('ATK', card.atk), stat('HP', card.hp)]),
    h('p', { class: 'info-rule' }, card.text || ''),
    (card.pairs || []).map((p) => h('p', { class: 'info-pair', 'data-pair': p.id },
      h('span', { html: linkIcon() }),
      h('span', {}, `Pairs with ${p.withName}${p.owned ? ' (you own it)' : ''}: ${p.text}`))),
    h('p', { class: 'info-meta' }, `${card.culture} · ${cap(card.source)}`),
    h('p', { class: 'info-role' }, role(card))));
  document.body.append(pop);
  shut.focus({ preventScroll: true });
}

// Capture phase, so Escape closes the popup and not the sheet under it.
window.addEventListener('keydown', (e) => {
  if (!pop || e.key !== 'Escape') return;
  e.stopPropagation();
  closeInfo();
}, true);

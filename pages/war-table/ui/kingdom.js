// Kingdom sheet (overlay). arg = seat; tabs switch between the four kingdoms.
import { h, miniCard, tagIcon, meander, linkIcon } from './common.js';
import { longPress, showInfo, closeInfo } from './info.js';

let lastOverlay = null; // a new overlay object = a fresh open
let tab = 0;
let scrollTop = 0;
const shown = new Set(); // cards whose rule is showing

export function leave() { closeInfo(); }

// active named pairs; nothing at all when there are none
function pairList(pairs) {
  if (!pairs.length) return [];
  return [
    h('h2', { class: 'meta-h' }, `Pairs · ${pairs.length}`),
    h('ul', { class: 'pair-rows' }, pairs.map((p) => h('li', {},
      h('span', { class: 'pair-ic', html: linkIcon() }),
      h('b', { class: 'nm' }, p.name),
      h('span', { class: 'small' }, p.text || '')))),
  ];
}

export function render(root, app) {
  closeInfo();
  if (app.overlay !== lastOverlay) {
    lastOverlay = app.overlay;
    tab = app.overlay?.arg ?? 0;
    scrollTop = 0;
    shown.clear();
  }
  const views = [0, 1, 2, 3].map((s) => app.view.kingdomView(app.run, s));
  const v = views[tab];
  const scroll = h('div', { class: 'scroll', onscroll: (e) => { scrollTop = e.currentTarget.scrollTop; } });

  const group = (title, cards, key) => [
    h('h2', { class: 'meta-h' }, `${title} · ${cards.length}`),
    cards.length === 0
      ? h('p', { class: 'small empty' }, 'None yet.')
      : h('div', { class: 'cards' }, cards.map((card, i) => {
        const k = `${tab}:${key}:${card.id}:${i}`;
        const el = miniCard(card, () => {
          if (shown.has(k)) shown.delete(k); else shown.add(k);
          el.setAttribute('aria-expanded', String(el.classList.toggle('open')));
        });
        longPress(el, () => showInfo(card));
        el.classList.toggle('open', shown.has(k));
        el.setAttribute('aria-expanded', String(shown.has(k)));
        return el;
      })),
  ];

  scroll.append(
    h('ul', { class: 'tag-rows' }, v.tags.map((t) => h('li', { class: t.tier > 0 ? 'on' : '' },
      h('span', { class: 'tag-name', html: tagIcon(t.tag) }, t.tag),
      h('b', {}, t.next == null ? String(t.n) : `${t.n}/${t.next}`),
      h('span', { class: 'effect' }, t.effect || '')))),
    ...pairList(v.pairs || []),
    ...[group('Troops', v.troops, 't'), group('Towers', v.towers, 'w'), group('Relics', v.relics, 'r')].flat());

  root.innerHTML = '';
  root.append(h('div', { class: 'sheet meta kingdom' },
    h('header', { class: 'head' },
      h('h1', {}, tab === 0 ? 'My kingdom' : v.name),
      h('span', { class: 'head-right' }, `${v.count} ${v.count === 1 ? 'card' : 'cards'}`),
      h('button', { type: 'button', class: 'close', 'aria-label': 'Close', onclick: () => app.act.close() }, '✕')),
    h('nav', { class: 'tabs' }, views.map((k, s) => h('button', {
      type: 'button', class: s === tab ? 'tab sel' : 'tab', 'aria-pressed': String(s === tab),
      onclick: () => { tab = s; scrollTop = 0; render(root, app); },
    }, s === 0 ? 'Mine' : k.name))),
    meander(),
    scroll));
  scroll.scrollTop = scrollTop;
}

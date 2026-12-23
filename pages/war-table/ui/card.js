// ALL card-face drawing (with css/card.css). Tall figure cards (look L1).
import { h, tagChips, meander, linkIcon } from './common.js';
import { figure } from './figures.js';
import { longPress, showInfo } from './info.js';

const medal = (side, label, n) => h('div', { class: `card-med med-${side}`, 'aria-label': `${label} ${n}` }, String(n));

export function cardFace(card, { selected = false, onclick, onTake } = {}) {
  const relic = card.kind === 'RELIC';
  const ready = card.pairReady || [];
  const el = h('div', {
    class: `card card-${card.kind.toLowerCase()}${selected ? ' sel' : ''}`,
    'data-index': card.index, role: 'button', tabindex: '0',
    'aria-pressed': selected ? 'true' : 'false',
    onclick: () => { if (onclick) onclick(card.index); },
    // admin default: Enter/Space act like a tap
    onkeydown: (e) => {
      if (e.target !== e.currentTarget || (e.key !== 'Enter' && e.key !== ' ')) return;
      e.preventDefault(); if (onclick) onclick(card.index);
    },
  },
  h('div', { class: 'card-stage' },
    h('div', { class: 'card-fig', html: figure(card.id) }),
    relic ? null : medal('l', 'attack', card.atk),
    relic ? medal('r', 'power', card.power) : medal('r', 'health', card.hp),
    h('div', { class: 'card-kind' }, card.kind),
    ready.length ? h('span', {
      class: 'card-link', role: 'img', 'aria-label': `Completes pair: ${ready.join(', ')}`,
      title: ready.join(', '), html: linkIcon(),
    }) : null),
  h('div', { class: 'card-band' },
    h('div', { class: 'card-name' }, card.name),
    tagChips(card.tags)),
  h('div', { class: 'card-rule' }, card.text || ''),
  selected ? h('button', {
    id: 'take', type: 'button',
    onclick: (e) => { e.stopPropagation(); if (onTake) onTake(card.index); },
  }, h('span', {}, 'tap again'), h('span', {}, 'to take')) : null);
  longPress(el, () => showInfo(card));
  return el;
}

// Pack order, 4 over 3; smaller packs split into two even rows (3 or fewer: one row).
export function cardGrid(cards, selectedIndex, onTap, onTake) {
  const grid = h('div', { id: 'draft-cards' });
  const per = cards.length <= 3 ? cards.length : Math.ceil(cards.length / 2);
  for (let i = 0; i < cards.length; i += per) {
    if (i) grid.append(meander(10));
    grid.append(h('div', { class: 'card-row' }, cards.slice(i, i + per)
      .map((c) => cardFace(c, { selected: c.index === selectedIndex, onclick: onTap, onTake }))));
  }
  return grid;
}

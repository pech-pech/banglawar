// ALL card-face drawing (with css/card.css). Stand-in frieze look: the final card layout is M's pick, not made yet.
import { h, tagChips, numText } from './common.js';
import { figure } from './figures.js';

const KINDS = ['TROOP', 'TOWER', 'RELIC'];

export function cardFace(card, { selected = false, onclick, onTake } = {}) {
  const art = h('div', { class: 'card-art' }, h('div', { class: 'card-fig', html: figure(card.id) }));
  if (selected) {
    art.append(h('button', {
      id: 'take', type: 'button',
      onclick: (e) => { e.stopPropagation(); if (onTake) onTake(card.index); },
    }, h('span', {}, 'tap again to'), h('b', {}, 'TAKE')));
  }
  return h('div', {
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
  h('div', { class: 'card-body' },
    art,
    h('div', { class: 'card-info' },
      h('div', { class: 'card-name' }, card.name),
      tagChips(card.tags),
      h('div', { class: 'card-rule' }, card.text || '')),
    h('div', { class: 'card-kind' }, card.kind),
    h('div', { class: 'card-num' }, numText(card))));
}

// Grouped TROOP, TOWER, RELIC; any mix of 7 down to 2 cards shares the height, so nothing scrolls.
export function cardGrid(cards, selectedIndex, onTap, onTake) {
  const grid = h('div', { id: 'draft-cards' });
  for (const kind of KINDS) {
    const list = cards.filter((c) => c.kind === kind);
    if (!list.length) continue;
    const group = h('div', { class: 'card-group' });
    // rows this group needs at 2 and at 3 columns (card.css picks one by width)
    group.style.setProperty('--r2', Math.ceil(list.length / 2));
    group.style.setProperty('--r3', Math.ceil(list.length / 3));
    for (const c of list) group.append(cardFace(c, { selected: c.index === selectedIndex, onclick: onTap, onTake }));
    grid.append(group);
  }
  return grid;
}

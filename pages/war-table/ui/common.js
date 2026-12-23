// Shared DOM helpers for all War Table screens.
import { figure } from './figures.js';

export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === false || v === null || v === undefined) continue;
    if (k === 'class') el.className = v;
    else if (k === 'id') el.id = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2).toLowerCase(), v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  // admin default: arrays of children are flattened
  for (const c of children.flat(Infinity)) {
    if (c === false || c === null || c === undefined) continue;
    el.append(c);
  }
  return el;
}

export const TAG_SHAPE = { BLADE: 'triangle', GUARD: 'square', BOW: 'diamond', BEAST: 'circle', LORE: 'star' };

const SHAPES = {
  triangle: (c) => `<path d="M7 1L13.4 13H.6Z" fill="${c}"/>`,
  square: (c) => `<path d="M1.5 1.5H12.5V12.5H1.5Z" fill="var(--acc)" stroke="${c}" stroke-width="2.2"/>`,
  diamond: (c) => `<path d="M7 .8L13.2 7 7 13.2 .8 7Z" fill="none" stroke="${c}" stroke-width="2"/>`,
  circle: (c) => `<circle cx="7" cy="7" r="5.6" fill="${c}"/><circle cx="7" cy="7" r="2.4" fill="var(--acc)"/>`,
  star: (c) => `<path d="M7 .3L8.9 4.9 13.8 5.3 10.1 8.5 11.2 13.4 7 10.8 2.8 13.4 3.9 8.5 .2 5.3 5.1 4.9Z" fill="var(--acc)" stroke="${c}" stroke-width="1.2"/>`,
};

export function tagIcon(tag, size = 14) {
  const shape = SHAPES[TAG_SHAPE[tag]];
  if (!shape) return '';
  return `<svg class="tag-icon" width="${size}" height="${size}" viewBox="0 0 14 14" aria-hidden="true">${shape(`var(--c-${tag})`)}</svg>`;
}

export function tagChips(tags) {
  return h('div', { class: 'tags' }, (tags || []).map((t) => h('span', { html: tagIcon(t) }, t)));
}

const GEAR = '<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path fill="var(--band-fg)" fill-rule="evenodd" d="M10 1h4l.6 3 2 .9 2.6-1.7 2.8 2.8-1.7 2.6.9 2 3 .6v4l-3 .6-.9 2 1.7 2.6-2.8 2.8-2.6-1.7-2 .9-.6 3h-4l-.6-3-2-.9-2.6 1.7-2.8-2.8 1.7-2.6-.9-2-3-.6v-4l3-.6.9-2-1.7-2.6 2.8-2.8 2.6 1.7 2-.9zM12 8a4 4 0 100 8 4 4 0 000-8z"/></svg>';

// two chain links: the named-pair mark (a shape, so it reads without colour)
export const linkIcon = (w = 18) => `<svg class="link-icon" width="${w}" height="${(w * 2) / 3}" viewBox="0 0 18 12" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><rect x="1.2" y="2.5" width="10" height="7" rx="3.5"/><rect x="6.8" y="2.5" width="10" height="7" rx="3.5"/></svg>`;

export function header(app, title, rightText = '') {
  return h('header', { class: 'head' },
    h('h1', {}, title),
    rightText !== '' && rightText != null && h('span', { class: 'head-right' }, rightText),
    h('button', { id: 'gear', type: 'button', 'aria-label': 'Settings', html: GEAR, onclick: () => app.act.open('settings') }),
    app.isDev() && h('span', { id: 'dev-badge' }, 'DEV'));
}

function band(cls, height, width, d, paint) {
  return h('div', {
    class: cls,
    'aria-hidden': 'true',
    html: `<svg width="100%" height="${height}" viewBox="0 0 ${width} 12" preserveAspectRatio="xMinYMid slice"><path d="${d}" ${paint}/></svg>`,
  });
}

export function meander(height = 12) {
  let d = '';
  for (let x = 1; x < 960; x += 12) d += `M${x} 11V1h8v8h-4V5M${x} 11h12`;
  return band('meander', height, 960, d, 'fill="none" stroke="var(--mfg)" stroke-width="1.6"');
}

export function zigzag() {
  let d = '';
  for (let x = 0; x < 950; x += 19) d += `M${x} 12l9.5-12 9.5 12z`;
  return band('zigzag', 10, 950, d, 'fill="var(--band)"');
}

export function numText(card) {
  return card.kind === 'RELIC' ? String(card.power) : `${card.atk}/${card.hp}`;
}

export function miniCard(card, onclick) {
  const attrs = { class: 'mini', 'data-id': card.id };
  if (onclick) Object.assign(attrs, { type: 'button', onclick });
  return h(onclick ? 'button' : 'div', attrs,
    h('span', { class: 'art', html: figure(card.id) }),
    h('span', { class: 'body' },
      h('div', { class: 'kind' }, card.kind),
      h('div', { class: 'nm' }, card.name),
      tagChips(card.tags),
      card.text ? h('div', { class: 'rule' }, card.text) : null),
    h('span', { class: 'num' }, numText(card)));
}

export function btn(label, onclick, { id, ghost } = {}) {
  return h('button', { type: 'button', class: ghost ? 'btn ghost' : 'btn', id, onclick }, label);
}

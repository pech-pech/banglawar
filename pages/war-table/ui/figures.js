// Card and lord silhouettes. The drawings live in fig1-4.js.
import { FIG as A } from './fig1.js';
import { FIG as B } from './fig2.js';
import { FIG as C } from './fig3.js';
import { FIG as D } from './fig4.js';

const ALL = { ...A, ...B, ...C, ...D };
const SHIELD = '<path d="M26 8H70V36Q70 56 48 68Q26 56 26 36Z" fill="var(--ink)"/><path d="M48 14V60M32 30H64" fill="none" stroke="var(--gnd)" stroke-width="2"/>';

const wrap = (inner) => `<svg class="fig" viewBox="0 0 96 72" width="100%" height="100%" aria-hidden="true">${inner}</svg>`;

export function figure(cardId) {
  return wrap(Object.hasOwn(ALL, cardId) ? ALL[cardId] : SHIELD);
}

export function lordFigure(lordId) {
  return figure(lordId);
}

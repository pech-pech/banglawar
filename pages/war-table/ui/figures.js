// Card and lord silhouettes. The drawings live in fig1-4.js.
import { FIG as A } from './fig1.js';
import { FIG as B } from './fig2.js';
import { FIG as C } from './fig3.js';
import { FIG as D } from './fig4.js';

const ALL = { ...A, ...B, ...C, ...D };
const SHIELD = '<path d="M26 8H70V36Q70 56 48 68Q26 56 26 36Z" fill="var(--ink)"/><path d="M48 14V60M32 30H64" fill="none" stroke="var(--gnd)" stroke-width="2"/>';

const wrap = (inner) => `<svg class="fig" viewBox="0 0 96 72" width="100%" height="100%" aria-hidden="true">${inner}</svg>`;

// Levy: a plain spearman, no crest, small round shield
const LEVY = '<path d="M64 68L56 2" fill="none" stroke="var(--ink)" stroke-width="2" stroke-linecap="round"/><path d="M56 1l-2.5 10 6-1z" fill="var(--ink)"/><path d="M37 24Q36 10 47 10Q58 10 57 24L52 25L50 19L47 28L40 28Z" fill="var(--ink)"/><path d="M38 30L56 30L61 38L57 52H39Z" fill="var(--ink)"/><path d="M40 52L35 68H42L47 55M49 55L53 68H60L55 52Z" fill="var(--ink)"/><circle cx="41" cy="41" r="12" fill="var(--ink)" stroke="var(--gnd)" stroke-width="2"/><circle cx="41" cy="41" r="4" fill="var(--gnd)"/>';

export function figure(cardId) {
  return wrap(Object.hasOwn(ALL, cardId) ? ALL[cardId] : cardId === 'levy' ? LEVY : SHIELD);
}

export function lordFigure(lordId) {
  return figure(lordId);
}

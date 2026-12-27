// Training ground (hub) and drill result (drillEnd) screens, fk-4 contract sections 4 and 6. Pure views: (vm, ctx) -> element.
import { el, btn, meter, svgIcon } from './ui-kit.js';

const SVGNS = 'http://www.w3.org/2000/svg';
// Medals differ by shape and letter as well as colour.
const MEDAL = {
  bronze: { word: 'Bronze', letter: 'B', colour: '#d8925a', shape: 'M20 4a16 16 0 1 0 .01 0Z' },
  silver: { word: 'Silver', letter: 'S', colour: '#d3dbe6', shape: 'M20 3l15 8.500v17L20 37 5 28.500v-17Z' },
  gold: { word: 'Gold', letter: 'G', colour: '#f2b84b', shape: 'M20 1l5.500 6.500 8.500-.5-.5 8.500L40 21l-6.500 5.500.5 8.500-8.500-.5L20 40l-5.500-5.500-8.500.5.5-8.500L0 21l6.500-5.500L6 7l8.500.5Z' },
};

function svg(tag, attrs, ...kids) {
  const n = document.createElementNS(SVGNS, tag);
  for (const k in attrs) n.setAttribute(k, attrs[k]);
  n.append(...kids);
  return n;
}

function medal(id, size) {
  const m = MEDAL[id];
  const letter = svg('text', { x: 20, y: 21, 'text-anchor': 'middle', 'dominant-baseline': 'central', class: 'dr-letter' });
  letter.textContent = m ? m.letter : '';
  return svg('svg', { viewBox: '-1 -1 42 43', width: size, height: size, class: `dr-medal ${m ? id : 'none'}`, role: 'img', 'aria-label': m ? `${m.word} medal` : 'No medal' },
    svg('path', m
      ? { d: m.shape, fill: m.colour, stroke: '#0a1220', 'stroke-width': 1 }
      : { d: 'M20 4a16 16 0 1 0 .01 0Z', fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-dasharray': '4 4' }),
    letter);
}

// one act per half second: a double tap cannot act twice
let last = 0;
const once = (fn) => () => { const now = Date.now(); if (now - last < 500) return; last = now; fn(); };

const head = (title, ...kids) => el('header', { class: 'head dr-head' }, el('p', { class: 'tab teal', text: 'Training ground' }), el('h1', { text: title }), ...kids);
const points = (n) => (n > 0 ? `${n} free ${n === 1 ? 'point' : 'points'}` : 'No free points');
const treesBtn = (n, ctx) => btn({ label: 'Skill trees', sub: points(n), id: 'dr-trees', onClick: () => ctx.ui('openTrees') });
const level = (n, xp, need) => meter(xp, need, { label: `Kicker level ${n}` });

function row(d, ctx) {
  const x = d.xp || {};
  const meta = [(d.feeds || []).join(' and '), `${x.bronze} to ${x.gold} xp`, d.last ? 'same as last, less xp' : ''].filter(Boolean).join(', ');
  return el('button', { class: 'dr-row glass', attrs: { type: 'button', 'data-id': d.id }, on: { click: once(() => ctx.act('drill', { id: d.id })) } },
    el('span', { class: 'dr-icon' }, svgIcon(d.icon || 'ball', 28)),
    el('span', { class: 'dr-words' },
      el('b', { text: d.name }),
      el('span', { text: d.text }),
      el('small', { text: meta })),
    medal(d.best, 40));
}

function hub(vm, ctx) {
  return el('div', { class: 'screen dr dr-hub' },
    head('Pick a drill', level(vm.level, vm.xp, vm.need), vm.medalText ? el('p', { class: 'dr-note', text: vm.medalText }) : null),
    el('div', { class: 'scroll' }, el('div', { class: 'dr-list' }, (vm.drills || []).map((d) => row(d, ctx)))),
    el('div', { class: 'foot' },
      treesBtn(vm.points, ctx),
      btn({ label: 'To the map', kind: 'main', id: 'dr-map', onClick: once(() => ctx.act('leave')) })));
}

const HIT = (v) => (v >= 1 ? ['hit', 'Hit', 'M9 16.500l5 5 9-11'] : v > 0 ? ['half', 'Half', 'M16 4a12 12 0 0 0 0 24Z'] : ['miss', 'Miss', 'M11 11l10 10M21 11L11 21']);
function pip(v, i) {
  const [cls, word, d] = HIT(v);
  return el('li', { class: `dr-pip ${cls}`, attrs: { 'aria-label': `Kick ${i + 1}: ${word}` } },
    svg('svg', { viewBox: '0 0 32 32', width: 40, height: 40, 'aria-hidden': 'true' },
      svg('circle', { cx: 16, cy: 16, r: 14 }),
      svg('path', { d })),
    el('span', { text: word }));
}

function drillEnd(vm, ctx) {
  const x = vm.xp || {};
  const hits = vm.hits || [];
  const got = MEDAL[vm.medal];
  const best = MEDAL[vm.best];
  return el('div', { class: 'screen dr dr-end' },
    head(vm.name),
    el('div', { class: 'scroll' },
      el('div', { class: 'dr-result' },
        medal(vm.medal, 112),
        el('h2', { text: got ? `${got.word} medal` : 'No medal' }),
        el('p', { class: 'dr-note', text: vm.newBest ? 'New best.' : best ? `Best so far: ${best.word.toLowerCase()}.` : 'No medal on record yet.' }),
        vm.line ? el('p', { class: 'dr-line', text: vm.line }) : null),
      el('section', { class: 'panel glass' },
        el('ul', { class: 'dr-pips' }, hits.map(pip)),
        el('p', { class: 'dr-note', text: `Score ${vm.score} of ${hits.length}` })),
      el('section', { class: 'panel glass' },
        el('div', { class: 'dr-gain' }, el('b', { text: `+${x.gain} xp` }), x.up ? el('em', { text: 'Level up' }) : null),
        level(x.lv, x.xp, x.need),
        x.repeat ? el('p', { class: 'dr-note', text: 'Same drill as last time, so less xp.' }) : null)),
    el('div', { class: 'foot' },
      vm.points > 0 ? treesBtn(vm.points, ctx) : null,
      btn({ label: 'To the map', kind: 'main', id: 'dr-continue', onClick: once(() => ctx.act('continue')) })));
}

export const drillScreens = { hub, drillEnd };

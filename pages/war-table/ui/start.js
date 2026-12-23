// Start screen: frieze, lords, how to play, unlock track.
import { h, header, meander, zigzag, btn } from './common.js';
import { figure, lordFigure } from './figures.js';

const LORDS = [['hatshepsut', 'Hatshepsut'], ['genghis', 'Genghis Khan'], ['medb', 'Queen Medb'], ['boudica', 'Boudica']];
const FRIEZE = ['alexander', 'thor', 'spartans', 'minotaur', 'trojan-horse'];
const UNLOCK_NAME = { fenrir: 'Fenrir', boudica: 'Boudica', siege: 'Siege Season' };
const UNLOCK_KIND = { card: 'Card', lord: 'Lord', modifier: 'War rule' };
const HOW = [
  'Take one card, pass the pack on. Six picks a round.',
  'Your kingdom fights a rival lord on its own.',
  'Three rounds. Top the table to win the title.',
];

let siege = false;

const art = (cls, svg) => h('span', { class: cls, html: svg });

export function render(root, app) {
  const marks = app.marks();
  const open = app.unlocks() || {};
  const hasSiege = (open.modifiers || []).includes('siege');
  if (!hasSiege) siege = false;
  const lordOpen = (id) => id !== 'boudica' || (open.lords || []).includes(id);
  const track = app.track() || [];
  const need = (id) => track.find((t) => t.id === id)?.marks;

  const toggle = hasSiege && h('button', {
    type: 'button', class: siege ? 'start-mod sel' : 'start-mod', 'aria-pressed': String(siege),
    onclick: (e) => {
      siege = !siege;
      e.currentTarget.classList.toggle('sel', siege);
      e.currentTarget.setAttribute('aria-pressed', String(siege));
      e.currentTarget.lastChild.textContent = siege ? 'on' : 'off';
    },
  }, h('span', {}, 'Siege Season'), h('b', {}, siege ? 'on' : 'off'));

  root.innerHTML = '';
  root.append(h('div', { class: 'screen meta start' },
    header(app, 'War Table'),
    meander(),
    h('div', { class: 'scroll' },
      h('div', { class: 'frieze', 'aria-hidden': 'true' }, FRIEZE.map((id) => art('frieze-fig', figure(id)))),
      zigzag(),
      h('h2', { class: 'meta-h' }, 'The lords'),
      h('div', { class: 'lords' }, LORDS.map(([id, name]) => h('div', { class: lordOpen(id) ? 'lord' : 'lord locked' },
        art('lord-fig', lordFigure(id)),
        h('div', { class: 'nm' }, name),
        !lordOpen(id) && h('div', { class: 'small' }, `at ${need(id) ?? 3} marks`)))),
      h('h2', { class: 'meta-h' }, 'How to play'),
      h('ol', { class: 'how' }, HOW.map((line) => h('li', {}, line))),
      h('h2', { class: 'meta-h' }, `Unlocks · ${marks} ${marks === 1 ? 'mark' : 'marks'}`),
      h('ul', { class: 'track' }, track.map((t) => {
        const got = marks >= t.marks || (open[`${t.type}s`] || []).includes(t.id);
        return h('li', { class: got ? 'got' : '' },
          h('b', { class: 'mark' }, got ? '✓' : String(t.marks)),
          art('track-fig', t.type === 'lord' ? lordFigure(t.id) : figure(t.id)),
          h('span', { class: 'track-name' }, h('span', { class: 'nm' }, UNLOCK_NAME[t.id] || t.id), h('span', { class: 'small' }, UNLOCK_KIND[t.type])),
          h('span', { class: 'small' }, got ? 'open' : `${t.marks} ${t.marks === 1 ? 'mark' : 'marks'}`));
      })),
      h('p', { class: 'small hint' }, 'A mark for each battle won, two more for the title.')),
    h('div', { class: 'actions' },
      toggle,
      app.store.loadRun() && btn('Continue', () => app.act.continueRun(), { id: 'continue' }),
      btn('New war', () => app.act.newRun(siege ? { modifierId: 'siege' } : undefined), { id: 'new-war', ghost: !!app.store.loadRun() }),
      h('span', { class: 'build', 'data-pgs-build': '' }, app.build || ''))));
}

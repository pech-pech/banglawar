// Battle result: your outcome, the other battle, the league table. No recap of why.
import { h, header, meander, btn } from './common.js';
import { lordFigure } from './figures.js';

const WORD = { win: 'WON', loss: 'LOST', draw: 'DRAW' };

export function table(rows) {
  return h('table', { class: 'league' },
    h('thead', {}, h('tr', {}, ['#', 'Lord', 'W', 'D', 'L', 'Pts'].map((t) => h('th', {}, t)))),
    h('tbody', {}, rows.map((r) => h('tr', { class: r.isYou ? 'sel' : '' },
      h('td', {}, String(r.place)), h('td', { class: 'who' }, r.name),
      h('td', {}, String(r.w)), h('td', {}, String(r.d)), h('td', {}, String(r.l)),
      h('td', { class: 'pts' }, String(r.pts))))));
}

export function render(root, app) {
  const v = app.view.resultView(app.run);
  const o = v.other;
  root.innerHTML = '';
  root.append(h('div', { class: 'screen meta result' },
    header(app, `Round ${v.round}`),
    meander(),
    h('div', { class: 'scroll' },
      h('div', { class: v.won === 'win' ? 'verdict sel' : 'verdict' },
        h('span', { class: 'verdict-fig', html: lordFigure(v.foe.lordId) }),
        h('div', {},
          h('div', { class: 'word' }, WORD[v.won]),
          h('div', { class: 'vs' }, `vs ${v.foe.name}`),
          h('div', { class: 'gain' }, `+${v.pts} ${v.pts === 1 ? 'point' : 'points'}`))),
      h('p', { class: 'other' }, o.winnerName
        ? `${o.winnerName} beat ${o.winnerName === o.aName ? o.bName : o.aName}`
        : `${o.aName} and ${o.bName} drew`),
      h('h2', { class: 'meta-h' }, 'League'),
      table(v.standings)),
    h('div', { class: 'actions' },
      btn('Their kingdom', () => app.act.open('kingdom', v.foe.seat), { ghost: true }),
      btn(v.isLast ? 'Final standings' : 'Next round', () => app.act.next(), { id: 'result-next' }))));
}

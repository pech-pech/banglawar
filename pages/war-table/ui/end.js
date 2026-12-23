// End of the war: place, rounds, standings, unlocks, report.
import { h, header, meander, btn } from './common.js';
import { figure, lordFigure } from './figures.js';
import { table } from './result.js';

const PLACE = ['', '1st', '2nd', '3rd', '4th'];
const WORD = { win: 'Won', loss: 'Lost', draw: 'Drew' };
let copied = null; // seed whose report was copied

export function render(root, app) {
  const v = app.view.endView(app.run, app.unlockInfo);
  const key = v.seedText;
  if (copied !== key) copied = null;

  const copy = async () => {
    let ok = false;
    try { ok = await app.act.copyReport(); } catch { ok = false; }
    if (ok) copied = key;
    const el = root.querySelector('#copy-report');
    if (el) el.textContent = ok ? 'Copied' : 'Copy failed';
  };

  const won = v.rounds.filter((r) => r.won === 'win').length;
  const lost = v.rounds.filter((r) => r.won === 'loss').length;

  root.innerHTML = '';
  root.append(h('div', { class: 'screen meta end' },
    header(app, 'The war is over'),
    meander(),
    h('div', { class: 'scroll' },
      h('div', { class: v.title ? 'verdict sel' : 'verdict' },
        h('div', {},
          h('div', { class: 'word' }, v.title ? 'Title won' : `${PLACE[v.place] || v.place} place`),
          h('div', { class: 'gain' }, `${v.pts} ${v.pts === 1 ? 'point' : 'points'} · ${won} won, ${lost} lost`))),
      h('ul', { class: 'rounds' }, v.rounds.map((r) => h('li', {},
        h('span', {}, `Round ${r.round}`), h('b', {}, WORD[r.won]), h('span', {}, `vs ${r.foe?.name ?? r.foe}`)))),
      h('h2', { class: 'meta-h' }, 'Standings'),
      table(v.standings),
      v.unlocked.length > 0 && h('h2', { class: 'meta-h' }, 'Unlocked'),
      v.unlocked.length > 0 && h('div', { class: 'unlocked' }, v.unlocked.map((u) => h('div', { class: 'unlock sel' },
        h('span', { class: 'track-fig', html: u.type === 'lord' ? lordFigure(u.id) : figure(u.id) }),
        h('div', { class: 'nm' }, u.name)))),
      h('p', { class: 'next' }, v.next
        ? `Next: ${v.next.name || 'unlock'} in ${v.next.need} ${v.next.need === 1 ? 'mark' : 'marks'}`
        : 'Everything is unlocked.'),
      h('p', { class: 'small seed' }, `Seed ${v.seedText}`),
      btn(copied ? 'Copied' : 'Copy report', copy, { id: 'copy-report', ghost: true })),
    h('div', { class: 'actions row' },
      btn('Same seed', () => app.act.sameSeed(), { id: 'same-seed', ghost: true }),
      btn('New war', () => app.act.newRun(), { id: 'new-war' }))));
}
